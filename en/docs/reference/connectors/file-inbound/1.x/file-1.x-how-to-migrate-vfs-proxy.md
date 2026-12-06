# Migrate a VFS proxy service step by step

At the end of this guide one proxy service of the VFS transport is replaced by one file inbound endpoint and one write of the file connector, and a file of a good flow goes the same way as before. A file whose write failed now moves to the failed folder. The proxy moved it to the done folder.

The guide uses local folders. The steps are the same for an SFTP, FTP or SMB2 proxy. Only the addresses and the connection type change.

## Steps

### Step 1: Stop the proxy on every node

One folder is polled by the VFS transport or by the file inbound, never by both. Stop the proxy service on every node before the file inbound starts on that folder. On Kubernetes scale the old deployment down first, or use the recreate strategy. The VFS transport reads the lock of the file inbound the wrong way and with `transport.vfs.AutoLockRelease` true it can delete a live lock, and it does not skip the record files of the file inbound. A file can then be processed twice, this is a failure.

One node runs one version of the file inbound and one version of the file connector. All applications of a node move to the new versions together.

Clear the pending failures of the folder. Look for entries in the list of failed moves of the transport, by default `repository/conf/vfs-move-failed-records.properties`. Handle each such file by hand. The file inbound never reads that list.

### Step 2: Read the proxy

This is the proxy of the guide. It polls `/data/orders/in` every 5 s, writes each file to `/data/orders/out` under its own name with the VFS sender, and moves the source to the done or the failed folder.

```xml
<proxy xmlns="http://ws.apache.org/ns/synapse" name="OrdersProxy" transports="vfs" startOnLoad="true">
    <target>
        <inSequence>
            <log level="custom">
                <property name="orders" value="file received"/>
                <property name="file" expression="get-property('transport', 'FILE_NAME')"/>
            </log>
            <property name="OUT_ONLY" value="true"/>
            <property name="transport.vfs.ReplyFileName" expression="get-property('transport', 'FILE_NAME')" scope="transport"/>
            <property name="ClientApiNonBlocking" scope="axis2" action="remove"/>
            <send>
                <endpoint>
                    <address uri="vfs:file:///data/orders/out"/>
                </endpoint>
            </send>
        </inSequence>
        <faultSequence>
            <log level="custom">
                <property name="orders" value="file failed"/>
                <property name="file" expression="get-property('transport', 'FILE_NAME')"/>
                <property name="ERROR_CODE" expression="get-property('ERROR_CODE')"/>
                <property name="ERROR_MESSAGE" expression="get-property('ERROR_MESSAGE')"/>
            </log>
            <drop/>
        </faultSequence>
    </target>
    <parameter name="transport.vfs.FileURI">file:///data/orders/in</parameter>
    <parameter name="transport.PollInterval">5</parameter>
    <parameter name="transport.vfs.ContentType">text/plain</parameter>
    <parameter name="transport.vfs.FileNamePattern">.*\.txt</parameter>
    <parameter name="transport.vfs.ActionAfterProcess">MOVE</parameter>
    <parameter name="transport.vfs.MoveAfterProcess">file:///data/orders/done</parameter>
    <parameter name="transport.vfs.ActionAfterFailure">MOVE</parameter>
    <parameter name="transport.vfs.MoveAfterFailure">file:///data/orders/failed</parameter>
</proxy>
```

### Step 3: Create the connection

The `vfs:` address becomes a connection and the `filePath` of a write. The server is fixed per connection, and the path can be an expression.

```xml
<localEntry xmlns="http://ws.apache.org/ns/synapse" key="ORDERS_LOCAL">
    <file.init>
        <connectionType>LOCAL</connectionType>
        <name>ORDERS_LOCAL</name>
        <workingDir>/</workingDir>
    </file.init>
</localEntry>
```

| Field | Value | What it does |
| --- | --- | --- |
| `connectionType` | LOCAL | The connection works on the local disk of the server. |
| `name` | ORDERS_LOCAL | A unique name for the connection. |
| `workingDir` | `/` | The folder that the paths of the operations are relative to. |

On SFTP the transport takes a path relative to the home folder of the user by default. The connector has `userDirIsRoot` false by default. Such a path needs `userDirIsRoot` true on the connection, or the full path.

### Step 4: Create the sequence and the fault sequence

The write takes the place of the `send`. The three properties before the `send` served the VFS sender. The write names the file in `filePath` and needs none of them. A write of the body takes the formatter of its message type, as the VFS sender does. By default the write goes to a temporary file in the `.part` sub folder of the target folder and is renamed when it is complete, so a reader never sees a half written file.

```xml
<sequence xmlns="http://ws.apache.org/ns/synapse" name="OrdersSeq">
    <log level="custom">
        <property name="orders" value="file received"/>
        <property name="file" expression="get-property('transport', 'FILE_NAME')"/>
    </log>
    <property name="target" expression="concat('/data/orders/out/', get-property('transport', 'FILE_NAME'))"/>
    <file.write configKey="ORDERS_LOCAL">
        <filePath>{$ctx:target}</filePath>
        <writeMode>Overwrite</writeMode>
        <responseVariable>written</responseVariable>
        <overwriteBody>false</overwriteBody>
    </file.write>
    <drop/>
</sequence>
```

| Field of the write | Value | What it does |
| --- | --- | --- |
| `configKey` | ORDERS_LOCAL | The connection to write through, the key of its local entry. |
| `filePath` | `{$ctx:target}` | The file to write, here `/data/orders/out` with the name of the source file. |
| `writeMode` | Overwrite | A target of the same name is replaced. This is the default. |
| `responseVariable` | written | The variable that gets the result of the write. |
| `overwriteBody` | false | The result does not replace the body, so the body stays on the message. |

```xml
<sequence xmlns="http://ws.apache.org/ns/synapse" name="OrdersFault">
    <log level="custom">
        <property name="orders" value="file failed"/>
        <property name="file" expression="get-property('transport', 'FILE_NAME')"/>
        <property name="ERROR_CODE" expression="get-property('ERROR_CODE')"/>
        <property name="ERROR_MESSAGE" expression="get-property('ERROR_MESSAGE')"/>
    </log>
    <drop/>
</sequence>
```

The VFS sender tries to reach the target 3 times, 30 s apart. It does not try a write again that failed after that. The connector retries once at once on a fresh connection, and only after a transport error that came fast, not after a timeout. A longer wait belongs to a queue with redelivery.

### Step 5: Create the inbound endpoint

Most parameter names stay. `transport.PollInterval` is in seconds, `interval` in milliseconds, so 5 becomes 5000. Create the folders `/data/orders/in`, `/data/orders/done` and `/data/orders/failed` before the deploy. A move into a missing folder fails.

```xml
<inboundEndpoint xmlns="http://ws.apache.org/ns/synapse" name="OrdersIn" class="org.wso2.carbon.inbound.vfs.VFSConsumer" sequence="OrdersSeq" onError="OrdersFault" suspend="false">
    <parameters>
        <parameter name="interval">5000</parameter>
        <parameter name="transport.vfs.FileURI">file:///data/orders/in</parameter>
        <parameter name="transport.vfs.ContentType">text/plain</parameter>
        <parameter name="transport.vfs.FileNamePattern">.*\.txt</parameter>
        <parameter name="transport.vfs.ActionAfterProcess">MOVE</parameter>
        <parameter name="transport.vfs.MoveAfterProcess">file:///data/orders/done</parameter>
        <parameter name="transport.vfs.ActionAfterFailure">MOVE</parameter>
        <parameter name="transport.vfs.MoveAfterFailure">file:///data/orders/failed</parameter>
        <parameter name="transport.vfs.FailOnErrorCode">true</parameter>
    </parameters>
</inboundEndpoint>
```

| Parameter | Value | What it does |
| --- | --- | --- |
| `interval` | 5000 | The time between two polls, in ms. It takes the place of `transport.PollInterval` 5. |
| `transport.vfs.FileURI` | `file:///data/orders/in` | The folder to poll. |
| `transport.vfs.ContentType` | `text/plain` | The file is read as text. |
| `transport.vfs.FileNamePattern` | `.*\.txt` | Only a name that ends in `.txt` is taken. |
| `transport.vfs.ActionAfterProcess`, `transport.vfs.MoveAfterProcess` | MOVE, `done` | After a good flow the file moves to `done`. The default is DELETE. |
| `transport.vfs.ActionAfterFailure`, `transport.vfs.MoveAfterFailure` | MOVE, `failed` | After a failed flow the file moves to `failed`. The default is DELETE, and it removes a failed file. |
| `transport.vfs.FailOnErrorCode` | true | A flow that ends with an error code on the message fails the file, also when the fault sequence handled the fault. |

Set `transport.vfs.FailOnErrorCode` to true, or let the fault pass. With its default, false, a fault that the fault sequence handles counts as success, as on the VFS transport, and the file can end in the done folder with no target file written. With workers, also size the connection pool, see the parallel processing page.

The lock release differs. `transport.vfs.AutoLockRelease` is false on the transport and true on the file inbound. Another node releases a lock that is older than `transport.vfs.LockStaleAge`, 900000 ms by default. A flow on more than one node whose files can be in work for longer than that follows the lock timing rule before the move, or a file can be processed twice.

### Step 6: Check the other parameters of your proxy

A bare `transport.vfs.ReconnectTimeout` below 1000 is read as seconds and one of 1000 or more as milliseconds, with one WARN. The transport reads every bare number as seconds, so a bare 1000 or more changes its meaning. Write the unit, for example `30s`. `transport.vfs.FailedRecordsFileName`, `transport.vfs.FailedRecordsFileDestination` and `transport.vfs.MoveFailedRecordTimestampFormat` are deprecated. `transport.vfs.Append` on the sender becomes `writeMode` Append. `transport.vfs.SubFolderTimestampFormat` on the sender has no parameter, add the date to the `filePath` expression. A flow that already uses file connector 6.x and tests for the error code 700104 changes to the code of the cause. The migration page has every row.

### Step 7: Deploy and drop a file

Deploy the CApp of the connection, the two sequences and the inbound endpoint. Put a file `order-1001.txt` with the text `order-1001` into `/data/orders/in`.

## Verify

The log shows the file.

```
{inboundendpoint:OrdersIn} orders = file received, file = order-1001.txt
```

The file is in `/data/orders/done`. `/data/orders/out/order-1001.txt` holds `order-1001`, as the proxy wrote it. A folder `.part` appears in `/data/orders/out` and stays. It holds only temporary files.

## Undo

Undeploy the CApp on every node before the proxy starts again, since one folder takes one kind of poller. A file with a fail record next to it needs a look by hand first, because the VFS transport does not skip the record files of the file inbound. Look for a `.lock` file next to a source file too. The proxy skips such a file and logs nothing at the default level. Delete the lock when no node works on the file.

## Where to go next

The [migration page]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-migration-from-vfs-transport/) lists every parameter whose name, default or meaning changes. The [file inbound reference]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-reference/) and the [file connector reference]({{base_path}}/reference/connectors/file-connector/7.x/file-connector-config/) list every parameter with its default. The [parallel processing page]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-parallel-processing/) sizes the workers and the pool, and the [operations page]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-operations/) has the lock timing rule.
