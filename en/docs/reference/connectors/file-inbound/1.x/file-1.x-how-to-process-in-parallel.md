# Process files in parallel with workers

At the end of this guide one file inbound endpoint processes up to 8 files at a time. Each worker writes its file to an SFTP server through the file connector, and a file whose write failed is kept in a failed folder.

## Steps

1. Choose the number of workers. At best the time per file is the time of the flow divided by the number of workers. We measured that on SFTP with a flow of 100 ms per file. There 4 workers were 4.0 times faster than the VFS transport and 8 workers 7.8 times. On SMB2 the gain was 2.7 and 3.7 times. On FTP 8 workers gave the same time as 4. A flow that does little per file gains little. Start with 4, measure, and raise the number while the time per file still falls. This guide uses 8.
2. Create the folders `/data/orders/in`, `/data/orders/done` and `/data/orders/failed` on the node, and the folder `/outbound/orders` on the SFTP server.
3. Create the connection of the file connector. Each worker takes a connection from the pool of this connection while it writes. Set `maxActiveConnections` to at least the number of workers of all endpoints that write through the connection. The default is 8. A write that waits longer than `maxWaitTime`, 10 s by default, for a free connection fails with 700110, `FILE:POOL_BUSY`. The SFTP server must allow that many logins of the user at the same time. The password is a vault lookup, as in the [file connector example]({{base_path}}/reference/connectors/file-connector/7.x/file-connector-example/). Before the deploy, put the alias under `[secrets]` in `deployment.toml` with the password in square brackets, run `bin/ciphertool.sh -Dconfigure`, and restart the server, see [encrypting plain text]({{base_path}}/install-and-setup/setup/security/encrypting-plain-text/).

    ```xml
    <localEntry xmlns="http://ws.apache.org/ns/synapse" key="orders_sftp_pool">
        <file.init>
            <connectionType>SFTP</connectionType>
            <name>orders_sftp_pool</name>
            <host>files.example.com</host>
            <port>22</port>
            <username>fileuser</username>
            <password>{wso2:vault-lookup('sftp_password')}</password>
            <workingDir>/outbound</workingDir>
            <maxActiveConnections>8</maxActiveConnections>
            <maxWaitTime>10000</maxWaitTime>
        </file.init>
    </localEntry>
    ```

    | Field | Value | What it does |
    | --- | --- | --- |
    | `connectionType` | SFTP | The connection works with an SFTP server. |
    | `name` | orders_sftp_pool | A unique name for the connection. |
    | `host` | `files.example.com` | The host name of the server. |
    | `port` | 22 | The port of the server. |
    | `username` | fileuser | The user name. |
    | `password` | `{wso2:vault-lookup('sftp_password')}` | The password, here a vault lookup, so it is not in the CApp. |
    | `workingDir` | `/outbound` | The folder that the paths of the operations are relative to. |
    | `maxActiveConnections` | 8 | The most connections of the pool, in use and idle. Set it to at least the number of workers that write through the connection. 8 is the default. |
    | `maxWaitTime` | 10000 | How long an operation waits for a free connection, in ms. When the wait runs out, the operation fails with 700110. 10000 is the default. |

4. Create the sequence and the fault sequence. The sequence writes each file under its own name to `/outbound/orders`. The fault sequence logs the name of the file, the error code and the message.

    ```xml
    <sequence xmlns="http://ws.apache.org/ns/synapse" name="WriteOrder">
        <log level="custom">
            <property name="received" expression="get-property('transport','FILE_NAME')"/>
        </log>
        <property name="target" expression="fn:concat('/orders/', get-property('transport','FILE_NAME'))"/>
        <file.write configKey="orders_sftp_pool">
            <filePath>{$ctx:target}</filePath>
            <writeMode>Overwrite</writeMode>
            <responseVariable>writeResult</responseVariable>
            <overwriteBody>false</overwriteBody>
        </file.write>
        <log level="custom">
            <property name="written" expression="get-property('transport','FILE_NAME')"/>
        </log>
        <drop/>
    </sequence>
    ```

    | Field of the write | Value | What it does |
    | --- | --- | --- |
    | `configKey` | orders_sftp_pool | The connection to use, the key of its local entry. |
    | `filePath` | `{$ctx:target}` | The file to write, relative to `workingDir`. The property `target` holds `/orders/` and the name of the source file. |
    | `writeMode` | Overwrite | A target of the same name is replaced. This is the default. |
    | `responseVariable` | writeResult | The variable that gets the result. |
    | `overwriteBody` | false | The result does not replace the body. The body stays on the message and is held whole in memory. |

    ```xml
    <sequence xmlns="http://ws.apache.org/ns/synapse" name="WriteOrderFault">
        <log level="custom">
            <property name="failed" expression="get-property('transport','FILE_NAME')"/>
            <property name="ERROR_CODE" expression="get-property('ERROR_CODE')"/>
            <property name="ERROR_MESSAGE" expression="get-property('ERROR_MESSAGE')"/>
        </log>
        <drop/>
    </sequence>
    ```

5. Create the endpoint. `sequential` false hands the files of a poll to the workers, and `transport.vfs.WorkerPoolSize` sets their number. `transport.vfs.FailOnErrorCode` true sends a file whose flow ended with an error code to the action after failure, also when the fault sequence handled the fault. Without it a failed write ends with the file in the done folder and no target. The switch does not see a fault after a call that does not block, or a fault inside a clone or an iterate.

    ```xml
    <inboundEndpoint xmlns="http://ws.apache.org/ns/synapse" name="OrdersWorkersIn" class="org.wso2.carbon.inbound.vfs.VFSConsumer" sequence="WriteOrder" onError="WriteOrderFault" suspend="false">
        <parameters>
            <parameter name="interval">1000</parameter>
            <parameter name="sequential">false</parameter>
            <parameter name="transport.vfs.WorkerPoolSize">8</parameter>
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
    | `interval` | 1000 | The time between two polls, in ms. |
    | `sequential` | false | The files of a poll go to a pool of workers. The default is true, one thread takes the files one after the other. |
    | `transport.vfs.WorkerPoolSize` | 8 | The number of workers. It is read only with `sequential` false. The default is 4. |
    | `transport.vfs.FileURI` | `file:///data/orders/in` | The folder to poll. |
    | `transport.vfs.ContentType` | `application/octet-stream` | The content type that picks the message builder. The file is read as a binary body. |
    | `transport.vfs.ActionAfterProcess`, `transport.vfs.MoveAfterProcess` | MOVE, `done` | After a good flow the file moves to `done`. The default is DELETE. |
    | `transport.vfs.ActionAfterFailure`, `transport.vfs.MoveAfterFailure` | MOVE, `failed` | After a failed flow the file moves to `failed`. The default is DELETE, and it removes a failed file. |
    | `transport.vfs.FailOnErrorCode` | true | A flow that ends with an error code on the message fails the file, also when the fault sequence handled the fault. The default is false. |

    This endpoint polls a local folder. An endpoint on a remote folder also holds up to 1 plus the number of workers connections to that server, on each node that polls.

6. Deploy the CApp as in the guide [install and deploy]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-how-to-install-and-deploy/). Put 12 files, `order-01.bin` to `order-12.bin`, in `/data/orders/in`.

## Verify

The 12 files are in `/data/orders/done` and in `/outbound/orders` on the server. For each file the log shows a line like `received = order-01.bin` and then a line like `written = order-01.bin`. The workers finish the files in any order, so the written lines can come in another order than the names. A flow that must process files in order keeps `sequential` at true.

A file in `/data/orders/failed` has a line of the fault sequence with its `ERROR_CODE`. The code 700110 means that the pool is too small for the workers, or that the writes hold their connections for long. We ran 12 workers on a pool of 8 against an SFTP server that stopped answering for 15 s. The first 8 writes held their connections through the pause. The other 4 waited the 10 s of `maxWaitTime` and ended with 700110. With `transport.vfs.FailOnErrorCode` true these 4 files went to the failed folder, and the other 8 files reached the server. In a second run with the default, again 4 files ended with 700110. They went to the done folder with no target.

## Undo

Set `sequential` to true, or remove it and `transport.vfs.WorkerPoolSize`, and deploy again. The endpoint then takes the files one after the other. An undeploy waits up to `transport.vfs.StopTimeout`, 60 s by default, for the files in work.

## Where to go next

The use case [throughput with workers]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-use-case-workers-throughput/) shows what we measured with workers. The [parallel processing page]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-parallel-processing/) explains the model and the size of the connections. The endpoint parameters are in the [file inbound reference]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-reference/). The pool fields are in the connection section of the [file connector reference]({{base_path}}/reference/connectors/file-connector/7.x/file-connector-config/).
