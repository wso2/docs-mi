# Large files with flat memory

A flow moves large files, and the memory of the server must not grow with the size of a file. A binary file under `application/octet-stream` goes from the source to the target as a stream when the write does not keep the body. An append with a content adds the new bytes at the end of the target, in place, and reads no old content without `appendPosition`.

<img src="{{base_path}}/assets/img/integrate/connectors/file/1.x/file-large-files.png" title="A file of 700 MB went from the source through the server to the target as a stream with the memory held after garbage collection flat at about 98 MB, and an append onto a file of 2 GB read no old byte." width="800" alt="A file of 700 MB went from the source through the server to the target as a stream with the memory held after garbage collection flat at about 98 MB, and an append onto a file of 2 GB read no old byte."/>

## The shape

The inbound endpoint polls `/data/large/in` on the local disk, with `transport.vfs.Streaming` true and the content type `application/octet-stream`. Under `application/octet-stream` the builder gets the stream of the file, with `transport.vfs.Streaming` true and with false, so the file is not read into memory first. The sequence writes the body to `/archive/large/out` on an SFTP server, under the same name, through the connection `OrdersSftp`. The write sets `overwriteBody` true, so the body is not kept after the write. The file is streamed from the source to the target, and the memory of the server does not grow with the size of the file.

The write that creates the target goes to a temp file first, and one commit step makes it the target. A reader of the target folder never sees a partial target.

The second flow is an API that appends one line to `/archive/large/log/daily.log`. The write has a content and `writeMode` Append. It adds the new bytes at the end of the target, in place, and reads no old content without `appendPosition`. An append without `appendPosition` does not use a temp file, and it creates a missing target.

Create the folder `/data/large/in` before the deploy. The writes create the folders `out` and `log`, and the endpoint creates the failure folder.

## The artifacts

The connection, a local entry.

```xml
<localEntry xmlns="http://ws.apache.org/ns/synapse" key="OrdersSftp">
    <file.init>
        <connectionType>SFTP</connectionType>
        <name>OrdersSftp</name>
        <host>files.example.com</host>
        <port>22</port>
        <username>fileuser</username>
        <password>{wso2:vault-lookup('sftp_password')}</password>
        <workingDir>/archive/large</workingDir>
        <userDirIsRoot>false</userDirIsRoot>
        <strictHostKeyChecking>false</strictHostKeyChecking>
    </file.init>
</localEntry>
```

| Field | Value | What it does |
| --- | --- | --- |
| `connectionType` | SFTP | The connection works on an SFTP server. |
| `name` | OrdersSftp | A unique name for the connection. It shows in the log line of the pool and in the health. |
| `host` | `files.example.com` | The host name of the server. |
| `port` | 22 | The port of the server. |
| `username` | fileuser | The user name. |
| `password` | `{wso2:vault-lookup('sftp_password')}` | The password, from the alias `sftp_password` of the secure vault. |
| `workingDir` | `/archive/large` | The folder that the paths of the operations are relative to. |
| `userDirIsRoot` | false | A path is absolute from the root of the server. With true a path is relative to the home folder of the user. False is the default. |
| `strictHostKeyChecking` | false | The host key of the server is not checked against the known hosts. False is the default. |

The password is a vault lookup, so it is not in the CApp. The alias `sftp_password` must exist in the vault before the deploy. The guide to [poll an SFTP, an FTP and an SMB2 folder]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-how-to-poll-remote-folders/) shows the secure vault.

The inbound endpoint.

```xml
<inboundEndpoint xmlns="http://ws.apache.org/ns/synapse" name="LargeOrdersInbound" sequence="LargeOrdersSeq" onError="LargeOrdersFault" suspend="false" class="org.wso2.carbon.inbound.vfs.VFSConsumer">
    <parameters>
        <parameter name="interval">5000</parameter>
        <parameter name="sequential">true</parameter>
        <parameter name="transport.vfs.FileURI">file:///data/large/in</parameter>
        <parameter name="transport.vfs.ContentType">application/octet-stream</parameter>
        <parameter name="transport.vfs.Streaming">true</parameter>
        <parameter name="transport.vfs.ActionAfterProcess">DELETE</parameter>
        <parameter name="transport.vfs.ActionAfterFailure">MOVE</parameter>
        <parameter name="transport.vfs.MoveAfterFailure">file:///data/large/failed</parameter>
        <parameter name="transport.vfs.CreateFolder">true</parameter>
        <parameter name="transport.vfs.FailOnErrorCode">true</parameter>
    </parameters>
</inboundEndpoint>
```

| Parameter | Value | What it does |
| --- | --- | --- |
| `interval` | 5000 | The time between two polls, in ms. |
| `sequential` | true | One thread takes the files one after the other. This is the default. |
| `transport.vfs.FileURI` | `file:///data/large/in` | The folder to poll, on the local disk. |
| `transport.vfs.ContentType` | `application/octet-stream` | The file is read as a binary body, and the write gives the target the same bytes. |
| `transport.vfs.Streaming` | true | With true a builder that takes a data source, as for `text/plain`, gets the file as a stream. Under `application/octet-stream` the builder gets the stream of the file with true and with false. It changes nothing in this flow. |
| `transport.vfs.ActionAfterProcess` | DELETE | After a good flow the file is deleted. This is the default. |
| `transport.vfs.ActionAfterFailure` | MOVE | After a failed flow the file is moved. The default is DELETE, and it removes a failed file. |
| `transport.vfs.MoveAfterFailure` | `file:///data/large/failed` | The folder for MOVE after failure. |
| `transport.vfs.CreateFolder` | true | A missing move folder is created. With false a missing move folder fails the move. |
| `transport.vfs.FailOnErrorCode` | true | A flow that ends with an error code on the message fails the file, also when the fault sequence handled the fault. |

The sequence. Nothing after the write reads the body.

```xml
<sequence xmlns="http://ws.apache.org/ns/synapse" name="LargeOrdersSeq">
    <log level="custom">
        <property name="LARGE_FILE" expression="get-property('transport','FILE_NAME')"/>
    </log>
    <file.write configKey="OrdersSftp">
        <filePath>{fn:concat('/out/', get-property('transport','FILE_NAME'))}</filePath>
        <responseVariable>written</responseVariable>
        <overwriteBody>true</overwriteBody>
    </file.write>
    <log level="custom">
        <property name="LARGE_FILE_WRITTEN" expression="get-property('transport','FILE_NAME')"/>
    </log>
</sequence>
```

| Field of the write | Value | What it does |
| --- | --- | --- |
| `configKey` | OrdersSftp | The connection to write through, the key of its local entry. |
| `filePath` | `{fn:concat('/out/', get-property('transport','FILE_NAME'))}` | The target file, relative to `workingDir`. Here it is `out` with the name of the source file. |
| `responseVariable` | written | A write must name it. With `overwriteBody` true the result goes to the body, and this variable holds no result payload. |
| `overwriteBody` | true | The result replaces the body, and the body is not kept. With false and no `enableStreaming` the body is held whole in memory. |

The fault sequence.

```xml
<sequence xmlns="http://ws.apache.org/ns/synapse" name="LargeOrdersFault">
    <log level="custom">
        <property name="LARGE_FILE_FAILED" expression="get-property('transport','FILE_NAME')"/>
        <property name="ERROR_CODE" expression="get-property('ERROR_CODE')"/>
        <property name="ERROR_MESSAGE" expression="get-property('ERROR_MESSAGE')"/>
    </log>
    <drop/>
</sequence>
```

The API of the append.

```xml
<api xmlns="http://ws.apache.org/ns/synapse" name="OrdersAppendApi" context="/orders">
    <resource methods="POST" uri-template="/append">
        <inSequence>
            <file.write configKey="OrdersSftp">
                <filePath>/log/daily.log</filePath>
                <contentOrExpression>closing line of the daily batch</contentOrExpression>
                <writeMode>Append</writeMode>
                <appendNewLine>true</appendNewLine>
                <responseVariable>result</responseVariable>
                <overwriteBody>false</overwriteBody>
            </file.write>
            <payloadFactory media-type="json" template-type="default">
                <format>{"success":${vars.result.payload.success}}</format>
            </payloadFactory>
            <respond/>
        </inSequence>
        <faultSequence>
            <payloadFactory media-type="json" template-type="default">
                <format>{"success":false,"code":${properties.synapse.ERROR_CODE},"message":"${properties.synapse.ERROR_MESSAGE}"}</format>
            </payloadFactory>
            <property name="HTTP_SC" value="500" scope="axis2"/>
            <respond/>
        </faultSequence>
    </resource>
</api>
```

| Field of the write | Value | What it does |
| --- | --- | --- |
| `configKey` | OrdersSftp | The connection to write through, the key of its local entry. |
| `filePath` | `/log/daily.log` | The target file, relative to `workingDir`. |
| `contentOrExpression` | closing line of the daily batch | The content to write. When it is not set the message body is written. |
| `writeMode` | Append | The content is added to the end of the target, and a missing file is created. |
| `appendNewLine` | true | A line end is added after the content. |
| `responseVariable` | result | The variable that gets the result of the write. The answer of the API reads `success` from it. |
| `overwriteBody` | false | The result does not replace the body, so the body stays on the message. |

Call the API to append the line.

```bash
curl -X POST -H 'Content-Type: text/plain' -d 'close' 'http://localhost:8290/orders/append'
```

The answer is `{"success":true}`.

## The parameters that matter

| Where | Parameter | Value here | Use |
| --- | --- | --- | --- |
| endpoint | `transport.vfs.Streaming` | true | With true a builder that takes a data source, as for `text/plain`, gets the file as a stream. Under `application/octet-stream` the builder gets the stream of the file with true and with false. It changes nothing in this flow. |
| endpoint | `transport.vfs.ContentType` | `application/octet-stream` | The file is a binary body. A binary body under this type is written as the same bytes. |
| write | `overwriteBody` | true | The result replaces the body, and the body is not kept. With false and no `enableStreaming` the body is held whole in memory. |
| write | `enableStreaming` | not set | Not needed here. By the code, with true a binary body under `application/octet-stream` is read once and written with no copy in memory, also with `overwriteBody` false. We measured it only together with `overwriteBody` true. |
| append | `writeMode` and `contentOrExpression` | Append and one line | Adds the content at the end of the target and creates a missing file. |
| append | `appendNewLine` | true | Adds a line end after the content. |
| endpoint | `transport.vfs.ActionAfterFailure`, `transport.vfs.MoveAfterFailure`, `transport.vfs.FailOnErrorCode` | MOVE, `file:///data/large/failed`, true | A file whose flow failed waits in the failure folder. With the default, DELETE, it would be removed. |

## The log lines

The sequence logs the name before and after the write. These are the lines of one file, `big-1.bin`.

```
{inboundendpoint:LargeOrdersInbound} LARGE_FILE = big-1.bin
{inboundendpoint:LargeOrdersInbound} LARGE_FILE_WRITTEN = big-1.bin
```

## The health words

The health states do not cover the memory of the server, so watch the heap of the JVM. An OutOfMemoryError inside the flow ends that file as a failed file, and with MOVE after failure the file waits in the failure folder. The server does not stop on an OutOfMemoryError, and its state after the error is not known. Restart the node after any OutOfMemoryError.

## Measured

| What we ran | Result |
| --- | --- |
| A file of 700 MB under `application/octet-stream` from the inbound endpoint through a connector write with `overwriteBody` true, on a heap of 1024 MB, once with `transport.vfs.Streaming` true and once with `enableStreaming` true | written whole, the memory held after garbage collection stayed flat at about 98 MB, and the heap in use stayed below 300 MB of the 1 GB |
| An append with a content onto a target of 2 GiB, on SFTP, SMB2, FTP, a mounted share and a local folder | no read of the old content seen, the write in place, the heap after a full garbage collection was 98 to 100 MB before and after the append |

## Where to go next

The guide to [process a large file with streaming]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-how-to-stream-large-file/) and the guide to [write a file with the connector]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-how-to-write-with-connector/) give the steps. The [file inbound reference]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-reference/) lists `transport.vfs.Streaming` in its section on the endpoint and the schedule, and the [file connector reference]({{base_path}}/reference/connectors/file-connector/7.x/file-connector-config/) lists every field of the write. The [operations page]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-operations/) says what to do after an OutOfMemoryError, and the [observability page]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-use-case-observability/) shows where to read the health.
