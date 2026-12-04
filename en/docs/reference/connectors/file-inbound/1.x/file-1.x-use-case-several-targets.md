# One file to several targets

A flow wrote each file to three servers. When one server was down, the user wanted the other two written, the error flow called, and the source file kept. This page shows the flow that does all three.

<img src="{{base_path}}/assets/img/integrate/connectors/file/1.x/file-uc-several-targets.png" title="Each write sits in its own small sequence with its own error sequence and both paths call the next write, so with nothing listening on the second target the first and the third target still held the file." width="800" alt="Each write sits in its own small sequence with its own error sequence and both paths call the next write, so with nothing listening on the second target the first and the third target still held the file."/>

## The shape

A failed write is a fault, and a fault never comes back to the next mediator of the same sequence. In a plain sequence the first failed write ends the flow, and the later targets are not written. So put each write in its own small sequence with its own error sequence, and let both paths call the next write. Keep the writes on the flow of the poll. `transport.vfs.FailOnErrorCode` sees the message only when the flow gives the poll thread back. A fault inside a clone, an iterate, a scatter gather or a foreach with a collection is on a copy of the message and is not seen. A fault after a call that does not block is not seen either. Set `overwriteBody` to false on each write, so the body stays for the next one.

Set `transport.vfs.FailOnErrorCode` to true on the endpoint. The error code of a failed write stays on the message, so the source file takes the action after failure. The section on what happens to the source file when a write fails, on the [parallel processing page]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-parallel-processing/), says what the default does instead.

In this example the endpoint polls a local folder. Target A and target B are SFTP servers, and target C is a local folder. The sequence of the endpoint sets the three paths and calls `WriteA`. `WriteA` and its error sequence `WriteAFailed` both call `WriteB`. `WriteB` and `WriteC` have the same shape. `WriteC` and `WriteCFailed` both call `WritesDone`, which logs the end of the flow.

## The artifacts

The inbound endpoint. A processed file moves to the done folder, and a file whose flow ended with an error code moves to the failed folder.

```xml
<inboundEndpoint xmlns="http://ws.apache.org/ns/synapse" name="OrdersIn" sequence="ProcessOrder" onError="OrderFault" suspend="false" class="org.wso2.carbon.inbound.vfs.VFSConsumer">
    <parameters>
        <parameter name="interval">5000</parameter>
        <parameter name="sequential">true</parameter>
        <parameter name="transport.vfs.FileURI">file:///data/orders/in</parameter>
        <parameter name="transport.vfs.ContentType">application/octet-stream</parameter>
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
| `interval` | 5000 | The time between two polls, in ms. |
| `sequential` | true | One thread takes the files one after the other. This is the default. |
| `transport.vfs.FileURI` | `file:///data/orders/in` | The folder to poll. |
| `transport.vfs.ContentType` | `application/octet-stream` | The content type that picks the message builder. With it the ending of the file name does not choose the builder. |
| `transport.vfs.ActionAfterProcess`, `transport.vfs.MoveAfterProcess` | MOVE, `file:///data/orders/done` | After a good flow the file moves to the done folder. The default is DELETE. |
| `transport.vfs.ActionAfterFailure`, `transport.vfs.MoveAfterFailure` | MOVE, `file:///data/orders/failed` | After a failed flow the file moves to the failed folder. The default is DELETE, and it removes a failed file. |
| `transport.vfs.FailOnErrorCode` | true | A flow that ends with the property `ERROR_CODE` on the message fails the file, also when an error sequence handled the fault. The default is false. |

Create the folders `in`, `done` and `failed` first, and the copy folder of each target, `/data/orders/copy-a` on target A, `/data/orders/copy-b` on target B and `/data/orders/copy-c` on target C. A move into a folder that does not exist fails, because `transport.vfs.CreateFolder` is false by default.

The connections of the three targets. Target B is a second SFTP server that listens on port 2222.

```xml
<localEntry xmlns="http://ws.apache.org/ns/synapse" key="TargetA">
    <file.init>
        <connectionType>SFTP</connectionType>
        <name>TargetA</name>
        <host>files-a.example.com</host>
        <port>22</port>
        <username>fileuser</username>
        <password>{wso2:vault-lookup('sftp_password')}</password>
        <userDirIsRoot>false</userDirIsRoot>
        <workingDir>data</workingDir>
    </file.init>
</localEntry>
```

| Field | Value | What it does |
| --- | --- | --- |
| `name` | TargetA | A unique name for the connection. |
| `connectionType` | SFTP | The connection works on an SFTP server. |
| `host` | `files-a.example.com` | The host name of the server. |
| `port` | 22 | The port. |
| `username` | fileuser | The user name. |
| `password` | `{wso2:vault-lookup('sftp_password')}` | The password, a vault lookup of the alias `sftp_password`. |
| `userDirIsRoot` | false | With true a path is relative to the home folder of the user. False is the default. |
| `workingDir` | data | The folder that the paths of the operations are relative to. |

```xml
<localEntry xmlns="http://ws.apache.org/ns/synapse" key="TargetB">
    <file.init>
        <connectionType>SFTP</connectionType>
        <name>TargetB</name>
        <host>files-b.example.com</host>
        <port>2222</port>
        <username>fileuser</username>
        <password>{wso2:vault-lookup('sftp_password')}</password>
        <userDirIsRoot>false</userDirIsRoot>
        <workingDir>data</workingDir>
    </file.init>
</localEntry>
```

| Field | Value | What it does |
| --- | --- | --- |
| `name` | TargetB | A unique name for the connection. |
| `connectionType` | SFTP | The connection works on an SFTP server. |
| `host` | `files-b.example.com` | The host name of the server. |
| `port` | 2222 | The port. |
| `username` | fileuser | The user name. |
| `password` | `{wso2:vault-lookup('sftp_password')}` | The password, a vault lookup of the alias `sftp_password`. |
| `userDirIsRoot` | false | With true a path is relative to the home folder of the user. False is the default. |
| `workingDir` | data | The folder that the paths of the operations are relative to. |

```xml
<localEntry xmlns="http://ws.apache.org/ns/synapse" key="TargetC">
    <file.init>
        <connectionType>LOCAL</connectionType>
        <name>TargetC</name>
        <workingDir>/data</workingDir>
    </file.init>
</localEntry>
```

| Field | Value | What it does |
| --- | --- | --- |
| `name` | TargetC | A unique name for the connection. |
| `connectionType` | LOCAL | The connection works on the local disk of the server. |
| `workingDir` | `/data` | The folder that the paths of the operations are relative to. |

Replace the host names and `fileuser` with your servers and your user. The password is a vault lookup of the alias `sftp_password`, so it is not in the CApp. See [encrypting plain text]({{base_path}}/install-and-setup/setup/security/encrypting-plain-text/).

The sequence of the endpoint. It logs the name of the file, sets one path for each target and calls the first write.

```xml
<sequence xmlns="http://ws.apache.org/ns/synapse" name="ProcessOrder">
    <log level="custom">
        <property name="order" expression="get-property('transport','FILE_NAME')"/>
    </log>
    <property name="pathA" expression="concat('/orders/copy-a/', get-property('transport','FILE_NAME'))"/>
    <property name="pathB" expression="concat('/orders/copy-b/', get-property('transport','FILE_NAME'))"/>
    <property name="pathC" expression="concat('/orders/copy-c/', get-property('transport','FILE_NAME'))"/>
    <sequence key="WriteA"/>
</sequence>
```

The first write and its error sequence. The error sequence logs the target and the error and then calls the next write.

```xml
<sequence xmlns="http://ws.apache.org/ns/synapse" name="WriteA" onError="WriteAFailed">
    <file.write configKey="TargetA">
        <filePath>{$ctx:pathA}</filePath>
        <mimeType>Automatic</mimeType>
        <writeMode>Overwrite</writeMode>
        <responseVariable>writeA</responseVariable>
        <overwriteBody>false</overwriteBody>
    </file.write>
    <sequence key="WriteB"/>
</sequence>
```

| Field of the write | Value | What it does |
| --- | --- | --- |
| `configKey` | TargetA | The connection to write through, the key of its local entry. |
| `filePath` | `{$ctx:pathA}` | The file to write, relative to `workingDir`. The property `pathA` holds `/orders/copy-a/` with the name of the source file. |
| `mimeType` | Automatic | The type that picks the formatter of a body write. The type holds for this write alone. |
| `writeMode` | Overwrite | A target of the same name is replaced. |
| `responseVariable` | writeA | The variable that gets the result of the write. |
| `overwriteBody` | false | The result does not replace the body, so the body stays for the next write. The body is then held whole in memory. |

`WriteB` and `WriteC` differ from `WriteA` only in their connection, `TargetB` and `TargetC`, in their target, `pathB` and `pathC`, and in their response variable, `writeB` and `writeC`.

```xml
<sequence xmlns="http://ws.apache.org/ns/synapse" name="WriteAFailed">
    <log level="custom">
        <property name="failedTarget" value="A"/>
        <property name="ERROR_CODE" expression="get-property('ERROR_CODE')"/>
        <property name="ERROR_MESSAGE" expression="get-property('ERROR_MESSAGE')"/>
    </log>
    <sequence key="WriteB"/>
</sequence>
```

The second write and its error sequence.

```xml
<sequence xmlns="http://ws.apache.org/ns/synapse" name="WriteB" onError="WriteBFailed">
    <file.write configKey="TargetB">
        <filePath>{$ctx:pathB}</filePath>
        <mimeType>Automatic</mimeType>
        <writeMode>Overwrite</writeMode>
        <responseVariable>writeB</responseVariable>
        <overwriteBody>false</overwriteBody>
    </file.write>
    <sequence key="WriteC"/>
</sequence>
```

```xml
<sequence xmlns="http://ws.apache.org/ns/synapse" name="WriteBFailed">
    <log level="custom">
        <property name="failedTarget" value="B"/>
        <property name="ERROR_CODE" expression="get-property('ERROR_CODE')"/>
        <property name="ERROR_MESSAGE" expression="get-property('ERROR_MESSAGE')"/>
    </log>
    <sequence key="WriteC"/>
</sequence>
```

The third write and its error sequence. Both call `WritesDone`.

```xml
<sequence xmlns="http://ws.apache.org/ns/synapse" name="WriteC" onError="WriteCFailed">
    <file.write configKey="TargetC">
        <filePath>{$ctx:pathC}</filePath>
        <mimeType>Automatic</mimeType>
        <writeMode>Overwrite</writeMode>
        <responseVariable>writeC</responseVariable>
        <overwriteBody>false</overwriteBody>
    </file.write>
    <sequence key="WritesDone"/>
</sequence>
```

```xml
<sequence xmlns="http://ws.apache.org/ns/synapse" name="WriteCFailed">
    <log level="custom">
        <property name="failedTarget" value="C"/>
        <property name="ERROR_CODE" expression="get-property('ERROR_CODE')"/>
        <property name="ERROR_MESSAGE" expression="get-property('ERROR_MESSAGE')"/>
    </log>
    <sequence key="WritesDone"/>
</sequence>
```

The end of the flow. It logs the error code that is still on the message.

```xml
<sequence xmlns="http://ws.apache.org/ns/synapse" name="WritesDone">
    <log level="custom">
        <property name="writesDone" expression="get-property('transport','FILE_NAME')"/>
        <property name="ERROR_CODE" expression="get-property('ERROR_CODE')"/>
    </log>
    <drop/>
</sequence>
```

The fault sequence of the endpoint. It runs for a fault outside the three writes.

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
| `transport.vfs.FailOnErrorCode` | false | true here. A file whose flow ends with an error code on the message takes the action after failure, also when an error sequence handled the fault. With false such a file takes the action after process |
| `transport.vfs.ActionAfterFailure` | DELETE | MOVE keeps the source file of a failed write in the failed folder, so that it can be sent again |
| `transport.vfs.MoveAfterFailure` | none | the failed folder |
| `onError` of each write sequence | not set | the error sequence of that write. It logs and calls the next write |
| `overwriteBody` of each write | required, the designer sets true | false, so the body stays for the next write. The body is then held whole in memory |
| `writeMode` | `Overwrite` | `Overwrite` replaces the target |

## The log lines

When target B refuses the connection, the error sequence of the second write logs `failedTarget = B, ERROR_CODE = 700101, ERROR_MESSAGE = FILE:CONNECTION_ERROR`. The write itself logs one ERROR that names the server. It starts with `Could not connect to SFTP server at`. The breaker of the connection `TargetB` opens with the WARN `Circuit breaker tripped after 1 failures. Switching to OPEN state.` At the defaults the breaker opens with the first call that fails with a transport error. That line does not name the connection. These lines are those of the first failed write. A later write that tries the server again logs the WARN `Connection failed in HALF_OPEN state. Switching to OPEN state.` A write that comes while the breaker is open is refused at once, and its error sequence logs 700109.

The end of the flow logs `writesDone = order-1.bin, ERROR_CODE = 700101`, so the error code is still on the message. Then the endpoint logs one ERROR for the source file. Its text ends with `The flow ended with ERROR_CODE 700101.` The file moves to the failed folder.

## The health words

In our run the connection of the refused target showed BREAKER_OPEN, status word `breaker_open`, from its first failed write on. A server that refuses the connection fails each call at once, so a trial of the breaker does not hold the flow. The gauge `wso2_integration_service_up` of that connection is 0 in this state. The connections of target A and target C stayed OK, status word `active`.

## Measured

We wrote a 64 KB file to three targets, with nothing listening on the second. The first and the third target held the file byte for byte, and the error sequence of the second write logged 700101, `FILE:CONNECTION_ERROR`. With `transport.vfs.FailOnErrorCode` true the source file took the action after failure. In the plain form with one sequence the third target was not written.

## Where to go next

The [how to guide on sending one file to several targets]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-how-to-send-to-several-targets/) builds this flow step by step, and the [how to guide on writing with the connector]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-how-to-write-with-connector/) explains the write modes, the atomic write and the lock. The section on the write operation in the [file connector reference]({{base_path}}/reference/connectors/file-connector/7.x/file-connector-config/) has every field of a write, and the section on the actions after processing in the [file inbound reference]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-reference/) has `transport.vfs.FailOnErrorCode`. A target that is down for minutes is the case of [a target server that is down for some minutes]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-use-case-target-server-down/). The [observability page]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-use-case-observability/) shows how to read the health of each connection.
