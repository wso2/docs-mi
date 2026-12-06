# Process a large file with streaming

At the end of this guide a file inbound endpoint takes a file of 700 MB and writes it to an SFTP server with the file connector. The memory of the server does not grow with the size of the file.

## Steps

1. Create the folders `/data/orders/in`, `/data/orders/done` and `/data/orders/failed` on the node, and the folder `/outbound` on the SFTP server.
2. Create the connection of the file connector. The password is a vault lookup, as in the [file connector example]({{base_path}}/reference/connectors/file-connector/7.x/file-connector-example/). Store the alias first. Put `sftp_password` under `[secrets]` in the `deployment.toml` of the server, with the password in square brackets, for example `sftp_password = "[password]"`. Run `bin/ciphertool.sh -Dconfigure`, which encrypts the entry, and restart the server. See [encrypting plain text]({{base_path}}/install-and-setup/setup/security/encrypting-plain-text/).

    ```xml
    <localEntry xmlns="http://ws.apache.org/ns/synapse" key="large_orders_sftp">
        <file.init>
            <connectionType>SFTP</connectionType>
            <name>large_orders_sftp</name>
            <host>files.example.com</host>
            <port>22</port>
            <username>fileuser</username>
            <password>{wso2:vault-lookup('sftp_password')}</password>
            <workingDir>/outbound</workingDir>
        </file.init>
    </localEntry>
    ```

    | Field | Value | What it does |
    | --- | --- | --- |
    | `connectionType` | SFTP | The connection works with an SFTP server. |
    | `name` | large_orders_sftp | A unique name for the connection. |
    | `host` | `files.example.com` | The host name of the server. |
    | `port` | 22 | The port of the server. |
    | `username` | fileuser | The user name. |
    | `password` | `{wso2:vault-lookup('sftp_password')}` | The password, here a vault lookup, so it is not in the CApp. |
    | `workingDir` | `/outbound` | The folder that the paths of the operations are relative to. |

3. Create the sequence and the fault sequence. `enableStreaming` true on the write reads a binary body under `application/octet-stream` once and writes it with no copy in memory. No body is kept after the write, so no later step of the flow can read it. `overwriteBody` true puts the result of the write in place of the body. With false on a write that is not streamed the body is held whole in memory, and a large file can fail there. The two log mediators read the transport headers `FILE_NAME` and `FILE_LENGTH`, not the body.

    ```xml
    <sequence xmlns="http://ws.apache.org/ns/synapse" name="StreamLargeOrder">
        <log level="custom">
            <property name="received" expression="get-property('transport','FILE_NAME')"/>
            <property name="size" expression="get-property('transport','FILE_LENGTH')"/>
        </log>
        <file.write configKey="large_orders_sftp">
            <filePath>{fn:concat('/', get-property('transport','FILE_NAME'))}</filePath>
            <enableStreaming>true</enableStreaming>
            <responseVariable>writeResult</responseVariable>
            <overwriteBody>true</overwriteBody>
        </file.write>
        <log level="custom">
            <property name="written" expression="get-property('transport','FILE_NAME')"/>
        </log>
    </sequence>
    ```

    | Field of the write | Value | What it does |
    | --- | --- | --- |
    | `configKey` | large_orders_sftp | The connection to use, the key of its local entry. |
    | `filePath` | `{fn:concat('/', get-property('transport','FILE_NAME'))}` | The file to write, relative to `workingDir`. Here it is the name of the source file in `/outbound`. |
    | `enableStreaming` | true | A binary body under `application/octet-stream` is read once and written with no copy in memory, and no body is kept. The default is false. |
    | `responseVariable` | writeResult | The variable that gets the result. |
    | `overwriteBody` | true | The result replaces the body. A write that is not streamed needs true for a large file. |

    ```xml
    <sequence xmlns="http://ws.apache.org/ns/synapse" name="LargeOrderFault">
        <log level="custom">
            <property name="failed" expression="get-property('transport','FILE_NAME')"/>
            <property name="ERROR_CODE" expression="get-property('ERROR_CODE')"/>
            <property name="ERROR_MESSAGE" expression="get-property('ERROR_MESSAGE')"/>
        </log>
        <drop/>
    </sequence>
    ```

4. Create the endpoint. `transport.vfs.ContentType` `application/octet-stream` gives the body the type that the streamed write needs. With MOVE after failure a file that failed waits in the failed folder. With the default DELETE a large file that a write could not hold in memory is removed.

    ```xml
    <inboundEndpoint xmlns="http://ws.apache.org/ns/synapse" name="LargeOrdersIn" class="org.wso2.carbon.inbound.vfs.VFSConsumer" sequence="StreamLargeOrder" onError="LargeOrderFault" suspend="false">
        <parameters>
            <parameter name="interval">5000</parameter>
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
    | `transport.vfs.FileURI` | `file:///data/orders/in` | The folder to poll. |
    | `transport.vfs.ContentType` | `application/octet-stream` | The content type that picks the message builder. The file is read as a binary body, the type that the streamed write needs. |
    | `transport.vfs.ActionAfterProcess`, `transport.vfs.MoveAfterProcess` | MOVE, `done` | After a good flow the file moves to `done`. The default is DELETE. |
    | `transport.vfs.ActionAfterFailure`, `transport.vfs.MoveAfterFailure` | MOVE, `failed` | After a failed flow the file moves to `failed`. The default is DELETE, and it removes a failed file. |
    | `transport.vfs.FailOnErrorCode` | true | A flow that ends with an error code on the message fails the file, also when the fault sequence handled the fault. The default is false. |

5. Deploy the CApp as in the guide [install and deploy]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-how-to-install-and-deploy/). Put a file of 700 MB named `big-order.bin` in `/data/orders/in`. Deliver it whole. Write it to a folder outside `/data/orders/in` on the same disk and rename it into `/data/orders/in`.

## Verify

The log shows `received = big-order.bin, size = 734003200` and then `written = big-order.bin`. The file is in `/data/orders/done`, and `/outbound/big-order.bin` on the server has the same 734003200 bytes. While the write runs, the server shows no partial `big-order.bin`. The content goes to a temp file in `/outbound/.part`, and one commit step gives it its name.

On our test bench a file of 700 MB went through this flow on a heap of 1024 MB. The memory held after garbage collection stayed flat at about 98 MB, the heap in use stayed below 300 MB, and the bytes on the server were the bytes of the file.

Under `application/octet-stream` the builder gets the stream of the file with `transport.vfs.Streaming` true and with false. A second flow set `transport.vfs.Streaming` true and a write with `enableStreaming` at its default and `overwriteBody` true, and the memory stayed flat in the same way on our bench.

## Undo

Remove the CApp. Delete `big-order.bin` from `/data/orders/done` and from `/outbound` on the server. The write left the empty folder `/outbound/.part` on the server. Delete it and the folders of step 1 when nothing else uses them.

## Where to go next

The use case [large files with flat memory]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-use-case-large-files/) has the measured results, also for an append onto a large file. The write section of the [file connector reference]({{base_path}}/reference/connectors/file-connector/7.x/file-connector-config/) describes `enableStreaming` and `overwriteBody`. The section on the endpoint and schedule of the [file inbound reference]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-reference/) describes `transport.vfs.ContentType` and `transport.vfs.Streaming`.
