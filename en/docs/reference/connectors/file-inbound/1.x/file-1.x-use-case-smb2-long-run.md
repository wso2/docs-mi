# An SMB2 share over a long run

SMB2 flows stopped polling after some days. The count of connections to the server grew, and a write that timed out left its file open on the server. Now each endpoint and each connection has its own SMB2 clients, and each client closes with its endpoint or its connection. A write that times out does not leave its file open.

<img src="{{base_path}}/assets/img/integrate/connectors/file/1.x/file-uc-smb2-long-run.png" title="Each file inbound endpoint and each file connector connection has its own SMB2 clients that close with it, and over 60 s on each of four shapes the counts of sessions, tree connects and sockets stayed flat." width="800" alt="Each file inbound endpoint and each file connector connection has its own SMB2 clients that close with it, and over 60 s on each of four shapes the counts of sessions, tree connects and sockets stayed flat."/>

## The shape

The endpoint polls the folder `orders/in` on the share `data` every 2 s. The sequence writes each file to the folder `orders/out` on the same share, through the connection `SharedOrders`. Then the endpoint deletes the source file.

The endpoint and the connection each hold their own SMB2 clients. A second endpoint on a second share gets clients of its own too. When the endpoint is undeployed, its clients close. When the connection goes with its CApp, its clients close too.

The connection sets `smb2WriteTimeout` to 10 s, as in our run. A write that gets no answer from the server for that time fails with 700101, `FILE:CONNECTION_ERROR`, and leaves no open file on the server. The endpoint sets `transport.vfs.FailOnErrorCode` to true, so a file whose write failed takes the action after failure and waits in the failed folder.

## The artifacts

The inbound endpoint.

```xml
<inboundEndpoint xmlns="http://ws.apache.org/ns/synapse" name="OrdersIn" sequence="ProcessOrder" onError="OrderFault" suspend="false" class="org.wso2.carbon.inbound.vfs.VFSConsumer">
    <parameters>
        <parameter name="interval">2000</parameter>
        <parameter name="sequential">true</parameter>
        <parameter name="transport.vfs.FileURI">smb2://fileuser:{wso2:vault-lookup('smb2_password')}@files.example.com:445/data/orders/in</parameter>
        <parameter name="transport.vfs.ContentType">application/octet-stream</parameter>
        <parameter name="transport.vfs.ActionAfterProcess">DELETE</parameter>
        <parameter name="transport.vfs.ActionAfterFailure">MOVE</parameter>
        <parameter name="transport.vfs.MoveAfterFailure">smb2://fileuser:{wso2:vault-lookup('smb2_password')}@files.example.com:445/data/orders/failed</parameter>
        <parameter name="transport.vfs.FailOnErrorCode">true</parameter>
    </parameters>
</inboundEndpoint>
```

| Parameter | Value | What it does |
| --- | --- | --- |
| `interval` | 2000 | The time between two polls, in ms. |
| `sequential` | true | One thread takes the files one after the other. This is the default. |
| `transport.vfs.FileURI` | `orders/in` on the share `data` of `files.example.com` | The folder to poll, with the user and the password of the server in the address. |
| `transport.vfs.ContentType` | `application/octet-stream` | The content type that picks the message builder. With it the ending of the file name does not choose the builder. |
| `transport.vfs.ActionAfterProcess` | DELETE | After a good flow the file is deleted. This is the default. |
| `transport.vfs.ActionAfterFailure`, `transport.vfs.MoveAfterFailure` | MOVE, `orders/failed` | After a failed flow the file moves to the failed folder. The default is DELETE, and it removes a failed file. |
| `transport.vfs.FailOnErrorCode` | true | A flow that ends with the property `ERROR_CODE` on the message fails the file, also when an error sequence handled the fault. The default is false. |

Replace `fileuser`, `files.example.com` and the port with your user and your server. The endpoint connects to port 445 when the address has none. The password in each address is a vault lookup of the alias `smb2_password`, so it is not in the CApp. Put the alias with the password under `[secrets]` in `deployment.toml`, run `bin/ciphertool.sh -Dconfigure`, and restart the server. A working endpoint logs no address at the default log level. A log line that holds the address, for example the WARN of a failed connect, shows `***` in place of the password. The user name is not masked, also when it comes from the vault. A password with special characters needs its URL encoded form in an address, see the [reference]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-reference/).

The connection. Its working folder is the share.

```xml
<localEntry xmlns="http://ws.apache.org/ns/synapse" key="SharedOrders">
    <file.init>
        <connectionType>SMB2</connectionType>
        <name>SharedOrders</name>
        <host>files.example.com</host>
        <port>445</port>
        <username>fileuser</username>
        <password>{wso2:vault-lookup('smb2_password')}</password>
        <workingDir>data</workingDir>
        <smb2WriteTimeout>10000</smb2WriteTimeout>
    </file.init>
</localEntry>
```

| Field | Value | What it does |
| --- | --- | --- |
| `name` | SharedOrders | A unique name for the connection. |
| `connectionType` | SMB2 | The connection works on an SMB2 share. |
| `host` | `files.example.com` | The host name of the server. |
| `port` | 445 | The port. On SMB2 the connector uses this port. |
| `username` | fileuser | The user name. |
| `password` | `{wso2:vault-lookup('smb2_password')}` | The password, a vault lookup of the alias `smb2_password`. |
| `workingDir` | data | The folder that the paths of the operations are relative to. Here it is the share. |
| `smb2WriteTimeout` | 10000 | The write timeout, in ms. A write that gets no answer for this time fails. When it is not set, the library default of 60000 holds. |

The password of the connection is a vault lookup of the same alias. See [encrypting plain text]({{base_path}}/install-and-setup/setup/security/encrypting-plain-text/).

Create the folders `orders/in`, `orders/failed` and `orders/out` on the share first. A move into a folder that does not exist fails, because `transport.vfs.CreateFolder` is false by default.

The sequence. It logs the name of the file and writes the file to the out folder.

```xml
<sequence xmlns="http://ws.apache.org/ns/synapse" name="ProcessOrder">
    <log level="custom">
        <property name="order" expression="get-property('transport','FILE_NAME')"/>
    </log>
    <property name="outPath" expression="concat('/orders/out/', get-property('transport','FILE_NAME'))"/>
    <file.write configKey="SharedOrders">
        <filePath>{$ctx:outPath}</filePath>
        <writeMode>Overwrite</writeMode>
        <responseVariable>orderWrite</responseVariable>
        <overwriteBody>false</overwriteBody>
    </file.write>
    <drop/>
</sequence>
```

| Field of the write | Value | What it does |
| --- | --- | --- |
| `configKey` | SharedOrders | The connection to write through, the key of its local entry. |
| `filePath` | `{$ctx:outPath}` | The file to write, relative to `workingDir`. The property `outPath` holds `/orders/out/` with the name of the source file. |
| `writeMode` | Overwrite | A target of the same name is replaced. |
| `responseVariable` | orderWrite | The variable that gets the result of the write. |
| `overwriteBody` | false | The result does not replace the body, so the body stays on the message. The body is then held whole in memory. |

The fault sequence. A write that failed ends here. It logs the name of the file and the error.

```xml
<sequence xmlns="http://ws.apache.org/ns/synapse" name="OrderFault">
    <log level="custom">
        <property name="orderFailed" expression="get-property('transport','FILE_NAME')"/>
        <property name="ERROR_CODE" expression="get-property('ERROR_CODE')"/>
        <property name="ERROR_MESSAGE" expression="get-property('ERROR_MESSAGE')"/>
    </log>
    <drop/>
</sequence>
```

## The parameters that matter

| Parameter | Default | Use |
| --- | --- | --- |
| `smb2WriteTimeout` of the connection | not sent, library default 60000 | ms. 10000 here, as in our run. A write that gets no answer for this time fails |
| `smb2ReadTimeout`, `smb2TransactTimeout` of the connection | not sent, library default 60000 each | ms. The read and the transact timeouts |
| `port` of the connection | none, required | the port of the server. On SMB2 the connector uses this port |
| `transport.vfs.SMB2WriteTimeout`, `transport.vfs.SMB2ReadTimeout`, `transport.vfs.SMB2TransactTimeout` of the endpoint | 60000 each | ms. The same timeouts for the endpoint |
| `transport.vfs.FailOnErrorCode` | false | true here, so the source file of a failed write moves to the failed folder. With false it takes the action after process, and here that deletes it |
| `interval` | none | 2000 ms here, as in our run |

## The log lines

Each file logs one line of the sequence, for example `order = order-1.txt`.

A wrong share or folder does not fill the log. An endpoint on a folder that does not exist logs one WARN that says that the poll root is absent. In our run 30 polls gave that one WARN, not one line for each poll. An endpoint on a share that does not exist tries 3 times, 30 s apart. It logs one WARN for each try that is tried again, and then one ERROR that says that it could not resolve the poll root.

A write that timed out logs two ERROR lines that name the path it wrote to, one of the message formatter and one of the write. The breaker of the connection opens with one WARN, and the fault sequence gets 700101 and `FILE:CONNECTION_ERROR`.

## The health words

The endpoint shows OK, status word `active`, while it polls. After a write that timed out, the connection showed BREAKER_OPEN or DOWN in our run, and OK again after the next write worked. The gauge `wso2_integration_service_up` of the connection is 0 in both states.

Over a long run, watch `openSessions` in the health block of each endpoint and each connection, and the gauge `wso2_integration_file_open_sessions`. They count the open sessions to the server.

## Measured

We watched four shapes for 60 s each, with a poll interval of 2 s. They were a share that does not exist, a folder that does not exist, a folder that was deleted and made again, and two endpoints on two shares. The endpoint on the missing share started only two polls in that time, because each poll waits for its connect tries. The counts of sessions, tree connects and sockets stayed flat, one session per endpoint at most and none for the missing share. After the undeploy every count was back at its start within 15 s.

Then we froze the connection to the server after 5 MB of a 50 MB write, with `smb2WriteTimeout` set to 10 s. The write failed with 700101 after 12 to 15 s. When the connection came back the server showed no open file, and the next write worked in under one second.

## Where to go next

The [how to guide on remote folders]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-how-to-poll-remote-folders/) gives the SMB2 address and the use of the secure vault. The [how to guide on writing with the connector]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-how-to-write-with-connector/) explains the write modes, the atomic write and the lock. The SMB2 section of the [file connector reference]({{base_path}}/reference/connectors/file-connector/7.x/file-connector-config/) and the section on the bounds of the connection in the [file inbound reference]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-reference/) have the timeouts. The [observability page]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-use-case-observability/) reads the health of endpoints and connections. The [troubleshooting page]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-troubleshooting/) has the known limits on SMB2.
