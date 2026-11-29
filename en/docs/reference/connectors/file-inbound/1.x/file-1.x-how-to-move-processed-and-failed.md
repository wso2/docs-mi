# Move processed and failed files

At the end of this guide a processed file moves to a done folder, and a file whose write failed moves to a failed folder, also when the fault sequence handled the fault.

## Steps

1. Create the folders `/data/orders/in`, `/data/orders/done` and `/data/orders/failed`. A move into a folder that does not exist fails, because `transport.vfs.CreateFolder` is false by default. With true the endpoint creates a missing move folder.
2. Create the connection of the file connector.

    ```xml
    <localEntry xmlns="http://ws.apache.org/ns/synapse" key="moveTarget">
        <file.init>
            <connectionType>LOCAL</connectionType>
            <name>moveTarget</name>
            <workingDir>/data/orders</workingDir>
        </file.init>
    </localEntry>
    ```

    | Field | Value | What it does |
    | --- | --- | --- |
    | `name` | moveTarget | A unique name for the connection. It shows in the log line of the pool and in the health. |
    | `connectionType` | LOCAL | The connection works on the local disk of the server. |
    | `workingDir` | `/data/orders` | The folder that the paths of the operations are relative to. |

3. Create the sequence and the fault sequence. The write uses the mode `Create New`, which never replaces a target. A file whose name is already in `out` fails with 700103, `FILE:FILE_ALREADY_EXISTS`. The fault sequence logs the error and ends the flow, so it handles the fault.

    ```xml
    <sequence xmlns="http://ws.apache.org/ns/synapse" name="moveFlow">
        <log level="custom">
            <property name="orders" value="file received"/>
            <property name="file" expression="get-property('transport','FILE_NAME')"/>
        </log>
        <property name="target" expression="concat('/out/', get-property('transport','FILE_NAME'))"/>
        <file.write configKey="moveTarget">
            <filePath>{$ctx:target}</filePath>
            <mimeType>Automatic</mimeType>
            <writeMode>Create New</writeMode>
            <responseVariable>written</responseVariable>
            <overwriteBody>false</overwriteBody>
        </file.write>
        <log level="custom">
            <property name="orders" value="file written"/>
            <property name="file" expression="get-property('transport','FILE_NAME')"/>
        </log>
        <drop/>
    </sequence>
    ```

    | Field of the write | Value | What it does |
    | --- | --- | --- |
    | `configKey` | moveTarget | The connection to write through, the key of its local entry. |
    | `filePath` | `{$ctx:target}` | The file to write, relative to `workingDir`. The property `target` holds `/out/` with the name of the source file. |
    | `mimeType` | Automatic | The type that picks the formatter of the body write. With Automatic, the default, the message type decides. |
    | `writeMode` | Create New | A target of the same name is never replaced. The write fails with 700103 when one is there. |
    | `responseVariable` | written | The variable that gets the result of the write. |
    | `overwriteBody` | false | The result does not replace the body, so the body stays on the message. The body is then held whole in memory. |

    ```xml
    <sequence xmlns="http://ws.apache.org/ns/synapse" name="moveFault">
        <log level="custom">
            <property name="orders" value="flow failed"/>
            <property name="file" expression="get-property('transport','FILE_NAME')"/>
            <property name="ERROR_CODE" expression="get-property('ERROR_CODE')"/>
            <property name="ERROR_MESSAGE" expression="get-property('ERROR_MESSAGE')"/>
        </log>
        <drop/>
    </sequence>
    ```

4. Create the endpoint with an action after process and an action after failure. Each action is `DELETE`, `MOVE` or `NONE`, and both are DELETE by default. A MOVE with no folder fails the deploy. With NONE the file stays, and the endpoint takes it again at the next poll, because it keeps no list of processed files.

    ```xml
    <inboundEndpoint xmlns="http://ws.apache.org/ns/synapse" name="ordersMove" sequence="moveFlow" onError="moveFault" suspend="false" class="org.wso2.carbon.inbound.vfs.VFSConsumer">
        <parameters>
            <parameter name="interval">5000</parameter>
            <parameter name="transport.vfs.FileURI">file:///data/orders/in</parameter>
            <parameter name="transport.vfs.FileNamePattern">.*\.csv</parameter>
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
    | `transport.vfs.FileURI` | `file:///data/orders/in` | The folder to poll. |
    | `transport.vfs.FileNamePattern` | `.*\.csv` | A regular expression that a file name must match. Only a name that ends in `.csv` is taken. |
    | `transport.vfs.ContentType` | `application/octet-stream` | The content type that picks the message builder. The file is taken as binary content, and a write of the body writes the same bytes. |
    | `transport.vfs.ActionAfterProcess` | MOVE | After a good flow the file moves. The default is DELETE. |
    | `transport.vfs.MoveAfterProcess` | `file:///data/orders/done` | The folder for the move after a good flow. |
    | `transport.vfs.ActionAfterFailure` | MOVE | After a failed flow the file moves. The default is DELETE, and it removes a failed file. |
    | `transport.vfs.MoveAfterFailure` | `file:///data/orders/failed` | The folder for the move after a failed flow. |
    | `transport.vfs.FailOnErrorCode` | true | A flow that ends with `ERROR_CODE` on the message takes the action after failure, also when the fault sequence handled the fault. The default is false. |

    `transport.vfs.FailOnErrorCode` decides what a handled fault means. With false, the default, a fault that the fault sequence handled counts as success, as on the VFS transport, and the file goes to `done` with no target written. With true, a flow that ends with `ERROR_CODE` on the message takes the action after failure. A flow that recovers from an error must remove `ERROR_CODE`. The switch does not see a fault after a non blocking call. It does not see a fault in a branch of a scatter gather, a foreach with a collection, an iterate, or a clone that runs its branches in parallel either.

5. To add a date, set `transport.vfs.MoveTimestampFormat` to a date pattern, for example `yyyyMMddHHmmss`. The time goes in front of the name of a moved file, with no separator. `transport.vfs.SubFolderTimestampFormat` gives only the move after process a dated folder, joined to the folder name with no separator. With `file:///data/orders/done/` and `yyyyMMdd` the file goes to a folder like `/data/orders/done/20261129`. With the `file:///data/orders/done` of step 4, which has no slash at the end, the folder is `/data/orders/done20261129`. The dated folder is created only with `transport.vfs.CreateFolder` true.
6. Build the CAR and deploy it.

## Verify

Save a file `b.csv` in `/data/orders/out` first. Then save `a.csv` and `b.csv` in `/data/orders/in`. `a.csv` is written to `out` and moves to `done`. The write of `b.csv` fails. The connector logs one ERROR with the text `The target file already exists`, and the fault sequence logs `orders = flow failed, file = b.csv, ERROR_CODE = 700103, ERROR_MESSAGE = FILE:FILE_ALREADY_EXISTS`. The endpoint logs an ERROR that ends with `The flow ended with ERROR_CODE 700103.`, and `b.csv` moves to `failed`. With `transport.vfs.FailOnErrorCode` false the same `b.csv` moves to `done`.

When a move fails, for example because the server refuses it, the endpoint writes a fail record with the name of the file and `.fail` next to it. It skips the file and tries the move again, first after 30 s, then with a wait that doubles up to 30 minutes. When `transport.vfs.MoveAfterFailedMove` is set, the next try moves the file to that second folder and does not repeat the first move. This holds for a failed move after process too.

## Undo

Remove the CAR. The files stay in `out`, `done` and `failed`. To process a failed file again, fix the cause and move it back into `in`.

## Where to go next

The [use case of a move on a strict SFTP server]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-use-case-strict-sftp-move/) moves the files after processing on a strict SFTP server. The [file inbound reference]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-reference/) has every move parameter in the sections actions after processing and fail state. The [parallel processing page]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-parallel-processing/) says in its section on failed writes what to choose when workers write through a small pool.
