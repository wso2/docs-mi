# Poll sub folders and keep the folder structure

At the end of this guide one endpoint polls a folder with all its sub folders, and each file moves to the same sub folder under the done folder or the failed folder.

## Steps

1. Create the folders `/data/orders/in`, `/data/orders/done` and `/data/orders/failed`. Keep `done` and `failed` outside the polled folder. The endpoint keeps no list of processed files, so a move folder inside the polled tree would be polled again.
2. Create the sequence and the fault sequence. The sequence logs the transport header `RELATIVE_PATH`, which holds the sub folder of the file, for example `/east`. It is empty for a file in the polled folder itself. `FILE_NAME` holds the name of the file without its folder. A file whose name starts with `bad` is marked as failed. The sequence sets the property `ERROR_CODE` in the transport scope, and any text in it fails the file, as on the VFS transport. An empty value is no error code. This mark fails the file with `transport.vfs.FailOnErrorCode` true and false. The parameter is for a fault of the flow that the fault sequence handled.

    ```xml
    <sequence xmlns="http://ws.apache.org/ns/synapse" name="treeFlow">
        <log level="custom">
            <property name="orders" value="file received"/>
            <property name="file" expression="get-property('transport','FILE_NAME')"/>
            <property name="relative_path" expression="get-property('transport','RELATIVE_PATH')"/>
        </log>
        <filter source="get-property('transport','FILE_NAME')" regex="bad.*">
            <then>
                <property name="ERROR_CODE" value="1" scope="transport"/>
            </then>
        </filter>
        <drop/>
    </sequence>
    ```

    ```xml
    <sequence xmlns="http://ws.apache.org/ns/synapse" name="treeFault">
        <log level="custom">
            <property name="orders" value="flow failed"/>
            <property name="file" expression="get-property('transport','FILE_NAME')"/>
            <property name="ERROR_CODE" expression="get-property('ERROR_CODE')"/>
            <property name="ERROR_MESSAGE" expression="get-property('ERROR_MESSAGE')"/>
        </log>
        <drop/>
    </sequence>
    ```

3. Create the endpoint. `/*` at the end of the address polls the sub folders, at every level below the folder. The pattern applies to the names of the files, so a sub folder is polled also when its name does not match the pattern. The endpoint does not poll into a sub folder whose name ends in `.lock` or `.fail`. It also does not poll into the temp folder `.part`, where the file connector writes a file before it renames it.

    ```xml
    <inboundEndpoint xmlns="http://ws.apache.org/ns/synapse" name="ordersTree" sequence="treeFlow" onError="treeFault" suspend="false" class="org.wso2.carbon.inbound.vfs.VFSConsumer">
        <parameters>
            <parameter name="interval">1000</parameter>
            <parameter name="transport.vfs.FileURI">file:///data/orders/in/*</parameter>
            <parameter name="transport.vfs.FileNamePattern">.*\.csv</parameter>
            <parameter name="transport.vfs.ContentType">text/plain</parameter>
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
    | `interval` | 1000 | The time between two polls, in ms. |
    | `transport.vfs.FileURI` | `file:///data/orders/in/*` | The folder to poll. `/*` at the end polls its sub folders too. |
    | `transport.vfs.FileNamePattern` | `.*\.csv` | A regular expression that a file name must match. Only a name that ends in `.csv` is taken. |
    | `transport.vfs.ContentType` | `text/plain` | The content type that picks the message builder. The file is read as text. |
    | `transport.vfs.ActionAfterProcess` | MOVE | After a good flow the file moves. The default is DELETE. |
    | `transport.vfs.MoveAfterProcess` | `file:///data/orders/done` | The folder for the move after a good flow. The file keeps its sub folder under it. |
    | `transport.vfs.ActionAfterFailure` | MOVE | After a failed flow the file moves. The default is DELETE, and it removes a failed file. |
    | `transport.vfs.MoveAfterFailure` | `file:///data/orders/failed` | The folder for the move after a failed flow. The file keeps its sub folder under it. |
    | `transport.vfs.FailOnErrorCode` | true | A flow that ends with an error code on the message fails the file, also when the fault sequence handled the fault. The default is false. |

    A move keeps the relative path of the file under the move folder, with or without `/*` at the end of the move address. It creates a missing sub folder there, also when `transport.vfs.CreateFolder` is false. With `transport.vfs.CreateFolder` false, the default, the move folder itself must exist. The same address form works for an SFTP, an FTP or an SMB2 folder, see the [guide on remote folders]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-how-to-poll-remote-folders/).

4. Build the CAR and deploy it.

## Verify

Save `a.csv` in `/data/orders/in/east`, `bad.csv` in `/data/orders/in/west` and `c.csv` in `/data/orders/in`. The sequence logs `orders = file received, file = a.csv, relative_path = /east`. Then `a.csv` is in `/data/orders/done/east`, `c.csv` is in `/data/orders/done`, and `bad.csv` is in `/data/orders/failed/west`. The folder `east` under `done` and the folder `west` under `failed` were made by the moves. The endpoint logs no line for the failed file at the default level.

An expression can also read the header as `$trp:RELATIVE_PATH`.

## Undo

Remove the CAR. The moved files stay under `done` and `failed` with their sub folders.

## Where to go next

The [use case of a share mounted as a local folder]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-use-case-mounted-share/) polls a share mounted as a local folder, with sub folders, and moves a failed file under its relative path. The section actions after processing of the [file inbound reference]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-reference/) has the move parameters, and the [guide on moves]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-how-to-move-processed-and-failed/) adds date folders and the fail on error code switch.
