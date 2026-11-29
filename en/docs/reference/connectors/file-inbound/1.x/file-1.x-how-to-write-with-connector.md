# Write a file with the connector

At the end of this guide an API writes one file in three ways. It creates the file, replaces it, and adds a line at its end. A reader of the folder never sees a half written file from a create or a replace.

## Steps

1. Create the folder `/data/orders/out` and a local connection to it. The paths of the operations are relative to `workingDir`. The last three fields are the defaults of the atomic write. A create or a replace writes the content to a temp file in the sub folder `.part` of the target folder, and one commit step gives it the target name. A temp name is the target name, a dot, a token of 14 letters and digits, and `.part`. For an SFTP, FTP or SMB2 server only the connection changes. The [file connector example]({{base_path}}/reference/connectors/file-connector/7.x/file-connector-example/) shows it for an SFTP server.

    ```xml
    <localEntry xmlns="http://ws.apache.org/ns/synapse" key="orders_out_files">
        <file.init>
            <connectionType>LOCAL</connectionType>
            <name>orders_out_files</name>
            <workingDir>/data/orders/out</workingDir>
            <useTempFolder>true</useTempFolder>
            <tempFolderName>.part</tempFolderName>
            <tempFileSuffix>.part</tempFileSuffix>
        </file.init>
    </localEntry>
    ```

    | Field | Value | What it does |
    | --- | --- | --- |
    | `connectionType` | LOCAL | The connection works on the local disk of the server. |
    | `name` | orders_out_files | A unique name for the connection. |
    | `workingDir` | `/data/orders/out` | The folder that the paths of the operations are relative to. |
    | `useTempFolder` | true | The temp file of an atomic write is in a sub folder of the target folder. This is the default. |
    | `tempFolderName` | `.part` | The name of that sub folder. This is the default. |
    | `tempFileSuffix` | `.part` | The end of a temp name. This is the default. |

2. Create the fault sequence of the API. It logs the error code and the message, and it answers 500 with the code.

    ```xml
    <sequence xmlns="http://ws.apache.org/ns/synapse" name="OrderFileFault">
        <log level="custom">
            <property name="ERROR_CODE" expression="get-property('ERROR_CODE')"/>
            <property name="ERROR_MESSAGE" expression="get-property('ERROR_MESSAGE')"/>
        </log>
        <payloadFactory media-type="json">
            <format>{"success":false,"code":"$1"}</format>
            <args>
                <arg evaluator="xml" expression="get-property('ERROR_CODE')"/>
            </args>
        </payloadFactory>
        <property name="HTTP_SC" value="500" scope="axis2"/>
        <respond/>
    </sequence>
    ```

3. Create the API. Each resource takes `filePath` and `inputContent` from the request and writes the content with a line end after it.

    `Create New` never replaces a file. When the file is there, the write fails with 700103, `FILE:FILE_ALREADY_EXISTS`. `Overwrite` replaces the file. `Append` adds the content at the end and creates a missing file. An append writes in place and reads no old content, so it does not use the atomic write.

    `enableLock` true takes a lock next to the target, a file with the name of the target and `.lock` at the end. A create or a replace holds the lock for the commit step only. An append holds it for the whole write. A write that finds the lock of another writer tries 2 more times, 5 s apart, and then fails with 700106, `FILE:FILE_LOCKING_ERROR`. Keep the lock on where two writers can write the same file, or where a file inbound reads the folder. `overwriteBody` true puts the result of the write in the body, and `respond` returns it.

    ```xml
    <api xmlns="http://ws.apache.org/ns/synapse" name="OrderFiles" context="/orderfiles">
        <resource methods="POST" uri-template="/create" faultSequence="OrderFileFault">
            <inSequence>
                <file.write configKey="orders_out_files">
                    <filePath>{${payload.filePath}}</filePath>
                    <contentOrExpression>${payload.inputContent}</contentOrExpression>
                    <writeMode>Create New</writeMode>
                    <appendNewLine>true</appendNewLine>
                    <atomicWrite>true</atomicWrite>
                    <enableLock>true</enableLock>
                    <responseVariable>writeResult</responseVariable>
                    <overwriteBody>true</overwriteBody>
                </file.write>
                <respond/>
            </inSequence>
        </resource>
        <resource methods="POST" uri-template="/replace" faultSequence="OrderFileFault">
            <inSequence>
                <file.write configKey="orders_out_files">
                    <filePath>{${payload.filePath}}</filePath>
                    <contentOrExpression>${payload.inputContent}</contentOrExpression>
                    <writeMode>Overwrite</writeMode>
                    <appendNewLine>true</appendNewLine>
                    <atomicWrite>true</atomicWrite>
                    <enableLock>true</enableLock>
                    <responseVariable>writeResult</responseVariable>
                    <overwriteBody>true</overwriteBody>
                </file.write>
                <respond/>
            </inSequence>
        </resource>
        <resource methods="POST" uri-template="/append" faultSequence="OrderFileFault">
            <inSequence>
                <file.write configKey="orders_out_files">
                    <filePath>{${payload.filePath}}</filePath>
                    <contentOrExpression>${payload.inputContent}</contentOrExpression>
                    <writeMode>Append</writeMode>
                    <appendNewLine>true</appendNewLine>
                    <enableLock>true</enableLock>
                    <responseVariable>writeResult</responseVariable>
                    <overwriteBody>true</overwriteBody>
                </file.write>
                <respond/>
            </inSequence>
        </resource>
    </api>
    ```

    The write of `/create` sets these fields.

    | Field of the write | Value | What it does |
    | --- | --- | --- |
    | `configKey` | orders_out_files | The connection to use, the key of its local entry. |
    | `filePath` | `{${payload.filePath}}` | The file to write, from the field `filePath` of the request. It is relative to `workingDir`. |
    | `contentOrExpression` | `${payload.inputContent}` | The content, from the field `inputContent` of the request. When it is not set, the message body is written. |
    | `writeMode` | Create New | A target is never replaced. When one is there, the write fails with 700103. |
    | `appendNewLine` | true | A line end is added after the content. |
    | `atomicWrite` | true | The content goes to a temp file, and one commit step makes it the target. A reader never sees a partial target. This is the default. |
    | `enableLock` | true | The lock is taken for the commit step only. A lock of another party on the target makes the write wait. This is the default. |
    | `responseVariable` | writeResult | A write must name it. With `overwriteBody` true the result goes to the body, and this variable holds no result payload. |
    | `overwriteBody` | true | The result replaces the body, so `respond` returns it. |

    The write of `/replace` sets these fields.

    | Field of the write | Value | What it does |
    | --- | --- | --- |
    | `configKey` | orders_out_files | The connection to use, the key of its local entry. |
    | `filePath` | `{${payload.filePath}}` | The file to write, from the field `filePath` of the request. It is relative to `workingDir`. |
    | `contentOrExpression` | `${payload.inputContent}` | The content, from the field `inputContent` of the request. When it is not set, the message body is written. |
    | `writeMode` | Overwrite | The target is replaced. This is the default. |
    | `appendNewLine` | true | A line end is added after the content. |
    | `atomicWrite` | true | The content goes to a temp file, and one commit step makes it the target. A reader never sees a partial target. This is the default. |
    | `enableLock` | true | The lock is taken for the commit step only. A lock of another party on the target makes the write wait. This is the default. |
    | `responseVariable` | writeResult | A write must name it. With `overwriteBody` true the result goes to the body, and this variable holds no result payload. |
    | `overwriteBody` | true | The result replaces the body, so `respond` returns it. |

    The write of `/append` sets these fields. `atomicWrite` is not set, because an append does not use it.

    | Field of the write | Value | What it does |
    | --- | --- | --- |
    | `configKey` | orders_out_files | The connection to use, the key of its local entry. |
    | `filePath` | `{${payload.filePath}}` | The file to write, from the field `filePath` of the request. It is relative to `workingDir`. |
    | `contentOrExpression` | `${payload.inputContent}` | The content, from the field `inputContent` of the request. When it is not set, the message body is written. |
    | `writeMode` | Append | The content is added at the end of the file. A missing file is created. |
    | `appendNewLine` | true | A line end is added after the content. |
    | `enableLock` | true | The lock is held for the whole write. This is the default. |
    | `responseVariable` | writeResult | A write must name it. With `overwriteBody` true the result goes to the body, and this variable holds no result payload. |
    | `overwriteBody` | true | The result replaces the body, so `respond` returns it. |

4. Deploy the CApp as in the guide [install and deploy]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-how-to-install-and-deploy/). Create the file twice, then replace it, then append to it.

    ```bash
    curl -X POST http://localhost:8290/orderfiles/create -H "Content-Type: application/json" -d '{"filePath": "/order-1.txt", "inputContent": "first line"}'
    curl -X POST http://localhost:8290/orderfiles/create -H "Content-Type: application/json" -d '{"filePath": "/order-1.txt", "inputContent": "first line"}'
    curl -X POST http://localhost:8290/orderfiles/replace -H "Content-Type: application/json" -d '{"filePath": "/order-1.txt", "inputContent": "second line"}'
    curl -X POST http://localhost:8290/orderfiles/append -H "Content-Type: application/json" -d '{"filePath": "/order-1.txt", "inputContent": "third line"}'
    ```

## Verify

The first call answers with `success` true and `writtenBytes`, and `/data/orders/out/order-1.txt` holds `first line`. The second call answers 500 with the code 700103 and leaves the file as it was. The log shows one ERROR of the connector with the text `The target file already exists`, and then the line of the fault sequence `ERROR_CODE = 700103, ERROR_MESSAGE = FILE:FILE_ALREADY_EXISTS`. The first such failure after a server start also gives one WARN before the ERROR, `[connection:orders_out_files] Unknown file system error.` with the same text. It belongs to the refused write. After the replace the file holds `second line`. After the append it holds `second line` and `third line`, each on its own line. The folder holds `order-1.txt` and the empty folder `.part`, which `ls -a` shows. The connector keeps that folder for the next writes.

A flow that runs again repeats its write. A replace under the same name writes the same content again. An append can add the same line twice, so put a message id in the line, or write one file per message.

## Undo

Remove the CApp. Delete the folder `/data/orders/out` with `order-1.txt` and the empty folder `.part` in it.

## Where to go next

The use case [a connection change with no restart]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-use-case-connection-change/) shows how a changed connection of the connector takes effect at a redeploy. The [file connector reference]({{base_path}}/reference/connectors/file-connector/7.x/file-connector-config/) lists every field of the write in its write section. Its connection section has the fields of the temp folder and the lock, and its section on the fields of every operation explains the lock wait. The [file connector example]({{base_path}}/reference/connectors/file-connector/7.x/file-connector-example/) adds a read and a move on the same kind of connection.
