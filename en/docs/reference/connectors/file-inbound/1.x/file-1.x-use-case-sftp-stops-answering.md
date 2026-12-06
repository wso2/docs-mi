# An SFTP server that stops answering

A flow polled an SFTP server. The network dropped the connection with no reset, and the next call waited with no end. Every file flow on the node waited behind it until a restart. Now each endpoint has its own connections, and every SFTP call has a time limit with no setting. The dead connection is dropped, the next call opens a new one, and no restart is needed.

<img src="{{base_path}}/assets/img/integrate/connectors/file/1.x/file-recovery.png" title="When a file server stops answering, the call ends at its time limit, the connection is dropped and the next poll starts on a fresh connection, and the breaker of a connector connection fails each call at once while it is open." width="800" alt="When a file server stops answering, the call ends at its time limit, the connection is dropped and the next poll starts on a fresh connection, and the breaker of a connector connection fails each call at once while it is open."/>

## The shape

The endpoint polls a folder on an SFTP server. It runs the sequence for each file, and then it moves the file to a done folder or to a failed folder. The endpoint holds its own connections to the server. No other endpoint uses them. So an endpoint that waits on a frozen server does not hold a second endpoint on the same node.

Every SFTP call has a time limit, the connect, the login, each read, each write and each rename. A call ends after the session timeout times the keep alive count plus one. With the defaults of 30 s and 3 that is 120 s. The connect has its own limit, 30 s by default. When a call ends at its limit, the dead connection is dropped, and the next call opens a new one. Nothing has to be set for this.

A read that ends with a transport error leaves the file in the folder, and a later poll reads it again. When 3 reads of the same file ended with a transport error, the file takes the action after failure. With the default action, DELETE, the file is then deleted unread. So the artifacts below set MOVE with a failed folder.

## The artifacts

The inbound endpoint. It sets no time limit, so the defaults apply. The password in the address is a vault lookup of the alias `sftp_password`, so it is not in the CApp. Put the alias under `[secrets]` in `deployment.toml`, run `bin/ciphertool.sh -Dconfigure`, and restart the server, see [encrypting secrets]({{base_path}}/install-and-setup/setup/security/encrypting-plain-text/). A working endpoint logs no address at the default log level. A log line that holds the address, for example the WARN of a failed connect, shows `***` in place of the password. The user name is not masked, also when it comes from the vault. Create the folders `in`, `done` and `failed` before the deploy. A move into a folder that does not exist fails.

```xml
<inboundEndpoint xmlns="http://ws.apache.org/ns/synapse" name="OrdersSftpIn" sequence="ProcessOrder" onError="OrderFault" suspend="false" class="org.wso2.carbon.inbound.vfs.VFSConsumer">
    <parameters>
        <parameter name="interval">5000</parameter>
        <parameter name="transport.vfs.FileURI">sftp://fileuser:{wso2:vault-lookup('sftp_password')}@files.example.com:22/data/orders/in</parameter>
        <parameter name="transport.vfs.ContentType">application/octet-stream</parameter>
        <parameter name="transport.vfs.ActionAfterProcess">MOVE</parameter>
        <parameter name="transport.vfs.MoveAfterProcess">sftp://fileuser:{wso2:vault-lookup('sftp_password')}@files.example.com:22/data/orders/done</parameter>
        <parameter name="transport.vfs.ActionAfterFailure">MOVE</parameter>
        <parameter name="transport.vfs.MoveAfterFailure">sftp://fileuser:{wso2:vault-lookup('sftp_password')}@files.example.com:22/data/orders/failed</parameter>
        <parameter name="transport.vfs.FailOnErrorCode">true</parameter>
    </parameters>
</inboundEndpoint>
```

| Parameter | Value | What it does |
| --- | --- | --- |
| `interval` | 5000 | The time between two polls, in ms. |
| `transport.vfs.FileURI` | `sftp://fileuser:{wso2:vault-lookup('sftp_password')}@files.example.com:22/data/orders/in` | The folder to poll. The user, the password, the host and the port are in the address. |
| `transport.vfs.ContentType` | `application/octet-stream` | The content type that picks the message builder. When it is not set, a name that does not end in `xml` or `txt` goes to the SOAP builder. |
| `transport.vfs.ActionAfterProcess`, `transport.vfs.MoveAfterProcess` | MOVE, `done` | After a good flow the file moves to `done`. The default is DELETE. |
| `transport.vfs.ActionAfterFailure`, `transport.vfs.MoveAfterFailure` | MOVE, `failed` | After a failed flow the file moves to `failed`. The default is DELETE, and it removes a failed file. |
| `transport.vfs.FailOnErrorCode` | true | A flow that ends with an error code on the message fails the file, also when the fault sequence handled the fault. The default is false. |

The sequence. It logs one line for each file. Put your own flow in its place.

```xml
<sequence xmlns="http://ws.apache.org/ns/synapse" name="ProcessOrder">
    <log level="custom">
        <property name="orders" value="file received"/>
        <property name="file" expression="get-property('transport','FILE_NAME')"/>
    </log>
    <drop/>
</sequence>
```

The fault sequence. It logs the error code and the error message of a failed flow.

```xml
<sequence xmlns="http://ws.apache.org/ns/synapse" name="OrderFault">
    <log level="custom">
        <property name="orders" value="file failed"/>
        <property name="file" expression="get-property('transport','FILE_NAME')"/>
        <property name="ERROR_CODE" expression="get-property('ERROR_CODE')"/>
        <property name="ERROR_MESSAGE" expression="get-property('ERROR_MESSAGE')"/>
    </log>
    <drop/>
</sequence>
```

A second endpoint on another server is the same artifact with its own name and its own address. It gets its own connections too.

## The parameters that matter

| Parameter | Default | Use |
| --- | --- | --- |
| `transport.vfs.SFTPSessionTimeout` | not set, the library default is 30000 ms | the session timeout. A call that gets no reply ends after this time times the keep alive count plus 1 |
| `transport.vfs.SFTPKeepAliveCount` | not set, the library default is 3 | the keep alive messages that may go unanswered before the session ends |
| `transport.vfs.SFTPConnectTimeout` | not set, the library default is 30000 ms | the limit of the connect |
| `transport.vfs.MaxReadTransportErrors` | 3 | the reads of one file that may end with a transport error before the file takes the action after failure |
| `transport.vfs.ActionAfterFailure`, `transport.vfs.MoveAfterFailure` | DELETE, none | MOVE with a failed folder keeps a file whose reads failed |
| `sftpSessionTimeout`, `sftpKeepAliveCount`, `sftpConnectionTimeout` of a file connector connection | not sent, the library defaults 30000 ms, 3 and 30000 ms | the same limits for a connection of the file connector |

Set the three endpoint values together, or not at all. When an endpoint sets only the session timeout, the keep alive count becomes 1 and the connect timeout becomes the session timeout.

## The log lines

The endpoint logs no line for a file that works, at the default log level. The line you see is the line of the sequence, one for each file.

```
orders = file received, file = order-1.txt
```

A poll that can not reach the folder because of a transport error changes the health of the endpoint to DOWN, and that change is an ERROR line of the endpoint. The grep table of the [operations page]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-operations/) lists the lines to watch.

## The health words

While a poll can not reach the folder, the endpoint shows DOWN, status word failed. The next good poll brings it back to OK, status word active. The key `lastError` of the health block holds the last error with its time. The gauge `wso2_integration_service_up` of the endpoint is 0 while it is DOWN.

A file whose reads failed 3 times raises the flag READ_CAP. The flag keeps the endpoint in DEGRADED, status word degraded, while the polls themselves work.

## Measured

We dropped the connection of a read at the defaults. The read failed after 115 s, within the limit of 120 s, and the next two reads worked on a new connection. No restart was needed.

In another run one endpoint waited on a frozen server while a second endpoint on the same node went on with its work.

## Where to go next

The how to guide [set the timeouts of an endpoint and a connection]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-how-to-set-timeouts/) gives the steps to change the limits. The section Bounds of the connection of the [reference]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-reference/) lists every limit of an endpoint with its default, and the SFTP section of the [connector reference]({{base_path}}/reference/connectors/file-connector/7.x/file-connector-config/) lists the fields of a connection. The [observability page]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-use-case-observability/) shows how to read the health and set alerts. A poller that stops with no error at all is the [hanging poller use case]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-use-case-hanging-poller/).
