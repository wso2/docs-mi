# Quick start

In about fifteen minutes you build a file flow on local folders. You drop a file into a folder. A file inbound endpoint picks it up, and a sequence writes it to a target folder with the file connector. Then the endpoint moves the source file to a done folder. A broken file goes to a failed folder, and the health of the endpoint counts both. At the end you switch on workers, so that several files are processed at a time. The flow needs no file server.

<img src="{{base_path}}/assets/img/integrate/connectors/file/1.x/file-quick-start.png" title="A file dropped into a local source folder is picked up by the file inbound endpoint, processed by a sequence and written to a target folder by the file connector, then the source is moved to a done folder, and a broken file goes to a failed folder." width="800" alt="A file dropped into a local source folder is picked up by the file inbound endpoint, processed by a sequence and written to a target folder by the file connector, then the source is moved to a done folder, and a broken file goes to a failed folder."/>

## Before you start

1. WSO2 Integrator: MI 4.6.0 and the MI for VS Code extension. The health block of step 7 comes with the update level of WSO2 Integrator: MI 4.6.0 that carries this work.
2. Three local folders, and a server user that can read and write them.

```bash
mkdir -p /data/orders/in /data/orders/done /data/orders/failed
```

The endpoint polls `in`. It moves a processed file to `done` and a failed file to `failed`. Create these folders first. A move into a folder that does not exist fails, because `transport.vfs.CreateFolder` is false by default. The connector writes to `out`, and the write makes that folder itself when it is missing.

## Step 1, the project and the two dependencies

Create an integration project, see [create an integration project]({{base_path}}/develop/create-integration-project/). The file inbound is not built into WSO2 Integrator: MI. Add the file inbound and the file connector to the pom of the project.

```xml
<dependency>
    <groupId>org.wso2.integration.inbound</groupId>
    <artifactId>mi-inbound-file</artifactId>
    <version>1.0.0</version>
    <type>zip</type>
</dependency>
<dependency>
    <groupId>org.wso2.integration.connector</groupId>
    <artifactId>mi-connector-file</artifactId>
    <version>7.0.0</version>
    <type>zip</type>
</dependency>
```

## Step 2, the connection

The connector writes through a connection, a local entry. This connection works on the local disk. The file paths of its operations are relative to `workingDir`, here `/data/orders`.

```xml
<localEntry xmlns="http://ws.apache.org/ns/synapse" key="orders">
    <file.init>
        <name>orders</name>
        <connectionType>LOCAL</connectionType>
        <workingDir>/data/orders</workingDir>
    </file.init>
</localEntry>
```

| Field | Value | What it does |
| --- | --- | --- |
| `name` | orders | The name of the connection. It shows in the log line of the pool and in the health. |
| `connectionType` | LOCAL | The connection works on the local disk of the server. |
| `workingDir` | `/data/orders` | The folder that the paths of the operations are relative to. |

Each operation takes a connection from the pool of the connection, also on the local disk. The pool holds up to 8 connections by default. An operation waits at most 10 s for a free one, and then fails with 700110, `FILE:POOL_BUSY`.

## Step 3, the sequence and the fault sequence

```xml
<sequence xmlns="http://ws.apache.org/ns/synapse" name="ProcessOrder">
    <log level="custom">
        <property name="order" value="received"/>
        <property name="file" expression="get-property('transport','FILE_NAME')"/>
    </log>
    <file.write configKey="orders">
        <filePath>{fn:concat('/out/', get-property('transport','FILE_NAME'))}</filePath>
        <writeMode>Overwrite</writeMode>
        <responseVariable>orderWrite</responseVariable>
        <overwriteBody>false</overwriteBody>
    </file.write>
    <log level="custom">
        <property name="order" value="written"/>
        <property name="file" expression="get-property('transport','FILE_NAME')"/>
    </log>
</sequence>
```

| Field of the write | Value | What it does |
| --- | --- | --- |
| `configKey` | orders | The connection to write through, the key of its local entry. |
| `filePath` | `{fn:concat('/out/', get-property('transport','FILE_NAME'))}` | The target file, relative to `workingDir`. Here it is `out` with the name of the source file. |
| `writeMode` | Overwrite | A target of the same name is replaced. |
| `responseVariable` | orderWrite | The variable that gets the result of the write. |
| `overwriteBody` | false | The result does not replace the body, so the body stays on the message. |

The sequence logs the file, writes the message body to `out` under the name of the source file, and logs again. The transport header `FILE_NAME` holds the name of the source file.

The write keeps the defaults of the connector. It writes the content to a temporary file in the folder `.part` inside `out`. When the content is complete, one rename gives the file its name. So a reader of `out` never sees a half written file. The write takes a lock for that rename. Every write names `responseVariable` and `overwriteBody`. With `overwriteBody` false the body stays on the message, and it is held whole in memory. Do not do that for a large file, see [process a large file with streaming]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-how-to-stream-large-file/).

```xml
<sequence xmlns="http://ws.apache.org/ns/synapse" name="OrderFault">
    <log level="custom">
        <property name="order" value="failed"/>
        <property name="file" expression="get-property('transport','FILE_NAME')"/>
        <property name="ERROR_CODE" expression="get-property('ERROR_CODE')"/>
        <property name="ERROR_MESSAGE" expression="get-property('ERROR_MESSAGE')"/>
    </log>
    <drop/>
</sequence>
```

The fault sequence runs when the sequence ends with a fault, for example a write that failed. It logs the error code and the error message. By default a fault that the fault sequence handled counts as success, and the file takes the action after process. Then the file is in `done` and nothing was written. Step 4 sets `transport.vfs.FailOnErrorCode` to true, so that such a file goes to `failed`. The [delivery guarantee page]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-delivery-guarantee/) explains why.

## Step 4, the inbound endpoint

```xml
<inboundEndpoint xmlns="http://ws.apache.org/ns/synapse" name="OrdersIn" sequence="ProcessOrder" onError="OrderFault" suspend="false" class="org.wso2.carbon.inbound.vfs.VFSConsumer">
    <parameters>
        <parameter name="interval">1000</parameter>
        <parameter name="sequential">true</parameter>
        <parameter name="transport.vfs.FileURI">file:///data/orders/in</parameter>
        <parameter name="transport.vfs.FileNamePattern">.*\.xml</parameter>
        <parameter name="transport.vfs.ContentType">application/xml</parameter>
        <parameter name="transport.vfs.ActionAfterProcess">MOVE</parameter>
        <parameter name="transport.vfs.MoveAfterProcess">file:///data/orders/done</parameter>
        <parameter name="transport.vfs.ActionAfterFailure">MOVE</parameter>
        <parameter name="transport.vfs.MoveAfterFailure">file:///data/orders/failed</parameter>
        <parameter name="transport.vfs.FailOnErrorCode">true</parameter>
    </parameters>
</inboundEndpoint>
```

An endpoint of this inbound names the class `org.wso2.carbon.inbound.vfs.VFSConsumer`. An endpoint with `protocol="file"` is the inbound that is built into the server, not this one.

| Parameter | Value | What it does |
| --- | --- | --- |
| `interval` | 1000 | The time between two polls, in ms. |
| `sequential` | true | One file after the other. This is the default. Step 9 changes it. |
| `transport.vfs.FileURI` | `file:///data/orders/in` | The folder to poll. |
| `transport.vfs.FileNamePattern` | `.*\.xml` | Only a name that ends in `.xml` is taken. |
| `transport.vfs.ContentType` | `application/xml` | The file is read as an XML document. |
| `transport.vfs.ActionAfterProcess`, `transport.vfs.MoveAfterProcess` | MOVE, `done` | After a good flow the file moves to `done`. The default is DELETE. |
| `transport.vfs.ActionAfterFailure`, `transport.vfs.MoveAfterFailure` | MOVE, `failed` | After a failed flow the file moves to `failed`. The default is DELETE, and it removes a failed file. |
| `transport.vfs.FailOnErrorCode` | true | A flow that ends with an error code on the message fails the file, also when the fault sequence handled the fault. |

Locking is on by default. While a file is in work, a lock file with the name of the file and the ending `.lock` is next to it. So the endpoint needs write permission on `in`. The endpoint never takes a file whose name ends in `.lock` or `.fail`.

## Step 5, deploy

Build the CAR and copy it into the carbonapps folder of the server, or run the project from VS Code, see the section build and run of [deploy artifacts]({{base_path}}/develop/deploy-artifacts/). The log shows the local entry, the two sequences and the inbound endpoint as deployed, with no ERROR. The line of the endpoint holds `Inbound Endpoint named 'OrdersIn' has been deployed from file`.

## Step 6, drop a file

Write the file under a name that the pattern does not take, then rename it. So the endpoint never takes a half written file.

```bash
echo '<order><id>1001</id><item>book</item><quantity>2</quantity></order>' > /data/orders/in/order-1001.tmp
mv /data/orders/in/order-1001.tmp /data/orders/in/order-1001.xml
```

At the next poll the log shows these lines. The time and the logger at the start of each line are left out here.

```
{inboundendpoint:OrdersIn} order = received, file = order-1001.xml
Creating connection pool for orders
{inboundendpoint:OrdersIn} order = written, file = order-1001.xml
```

The pool line comes only with the first operation on the connection. The connection logs one more line with its wait times. Then `in` is empty. `done` holds `order-1001.xml`. `out` holds `order-1001.xml` with the same order in it, and the empty folder `.part` of the write.

## Step 7, read the health

The management API gives the health of the endpoint. It needs a token from its login resource, see [working with the management API]({{base_path}}/observe-and-manage/working-with-management-api/).

```bash
TOKEN=$(curl -sk -u admin:<password> https://localhost:9164/management/login \
  | sed -n 's/.*"AccessToken"[[:space:]]*:[[:space:]]*"\([^"]*\)".*/\1/p')
curl -sk -H "Authorization: Bearer $TOKEN" \
  'https://localhost:9164/management/inbound-endpoints?inboundEndpointName=OrdersIn'
```

The answer holds the endpoint with its parameters and a block `health`. After the file of step 6 these keys read as follows.

| Key | After step 6 | Meaning |
| --- | --- | --- |
| `status` | active | The status word of the state. |
| `state` | OK | The last poll met no transport error. |
| `filesDone` | 1 | Files whose flow worked. |
| `filesFailed` | 0 | Files whose flow failed. |
| `lastSuccess` | a time in ms | The time of the last good poll. |
| `lastError` | `{}` | No error so far. |

Before its first poll the endpoint shows the state PAUSED, with the status word paused. Below that update level the answer has no health block, and the status word is active from the deploy. The [observability page]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-use-case-observability/) explains the other keys and the states.

## Step 8, make it fail

Drop a file that is not XML.

```bash
echo 'This is not XML.' > /data/orders/in/bad.tmp
mv /data/orders/in/bad.tmp /data/orders/in/bad.xml
```

Before the sequence starts, the endpoint reads the start of the file to make the message. Here the first character is not XML, so that read fails. The log shows one ERROR of the endpoint, and the stack trace follows it.

```
[inbound:OrdersIn] File mediation failed for file:///data/orders/in/bad.xml.
[inbound:OrdersIn] org.apache.axiom.om.OMException: com.ctc.wstx.exc.WstxUnexpectedCharException: Unexpected character 'T' (code 84) in prolog; expected '<'
```

Neither sequence logs a line for this file, because it failed before the sequence. The file moves to `failed` as it is. Read the health again. `filesFailed` is 1, and `lastError` holds the time, the kind and the text `File mediation failed.` The kind reads TRANSPORT also for a file that failed in the flow, with no server at fault. The state stays OK, because the poll reached the folder. A failed file is not a fault of the folder.

A file that starts as XML and breaks later passes this first read and reaches the sequence. The endpoint reads the rest of the file only when the flow reads the body, because `transport.vfs.Build` is false by default.

## Step 9, switch on workers

Change the endpoint of step 4 in two places, then deploy again. Set `sequential` to false, and add the parameter `transport.vfs.WorkerPoolSize`.

| Parameter | Value | What it does |
| --- | --- | --- |
| `sequential` | false | The files of a poll go to a pool of workers. |
| `transport.vfs.WorkerPoolSize` | 4 | The number of workers. 4 is the default, and the value must be 1 or more. It is read only with `sequential` false. |

Then drop eight files.

```bash
for i in 1 2 3 4 5 6 7 8; do
  echo "<order><id>200$i</id><item>book</item><quantity>1</quantity></order>" > /data/orders/in/order-200$i.tmp
  mv /data/orders/in/order-200$i.tmp /data/orders/in/order-200$i.xml
done
```

The endpoint hands each file to a free worker, and each worker runs the whole flow for its file. The lines of different files can mix in the log, and the files can finish in any order. All eight end in `done` and in `out`. A flow that must keep the order of the files keeps `sequential` at true.

Each worker takes a connection from the pool of the connection when it writes. Keep the workers of all endpoints that write through one connection at or below `maxActiveConnections` of that connection, 8 by default. A write that waits longer than 10 s for a connection fails with 700110, `FILE:POOL_BUSY`. With `transport.vfs.FailOnErrorCode` true that file goes to `failed`. The [parallel processing page]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-parallel-processing/) explains the model.

## Undo

Undeploy the CAR, or remove it from the carbonapps folder. The endpoint finishes the files in work, waits at most `transport.vfs.StopTimeout`, 60 s by default, and stops. It logs one line with the time the stop took and the number of files left in flight. Then delete the folder `/data/orders`.

## The same flow on a file server

On SFTP, FTP or SMB2 the flow stays the same, and only the addresses change. The endpoint takes the server in `transport.vfs.FileURI`, for example `sftp://fileuser:<password>@files.example.com/orders/in`, `ftp://fileuser:<password>@files.example.com/orders/in` or `smb2://fileuser:<password>@files.example.com/<share>/orders/in`, and the two move folders take the same form. The connection takes `connectionType` SFTP, FTP or SMB2 with the host, the port, the user and the password, and the operations stay as they are. Percent encode a special character of the user name or the password, for example `%40` for `@`. On SMB2 the endpoint connects to port 445 when the address has none. On FTP the delivery guarantee is best effort. Keep the password out of the CApp with the secure vault. The guide [poll an SFTP, an FTP and an SMB2 folder]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-how-to-poll-remote-folders/) gives the address forms, the key and password login and the secure vault, and the guide [poll sub folders]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-how-to-poll-sub-folders/) adds the folders below `in`.

## Where to go next

The [what is new page]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-what-is-new/) says what changed against the VFS transport. [Parallel processing with workers]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-parallel-processing/) explains step 9 and gives the measured gain. The [use cases]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-use-cases/) show one flow shape each, with its artifacts and its measured result. The [how to guides]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-how-to-guides/) give one task each, with numbered steps and complete artifacts. [Observability]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-use-case-observability/) shows how to read the health of endpoints and connections in the log, in the management API and in Prometheus.
