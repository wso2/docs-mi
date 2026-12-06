# Send one file to several targets

At the end of this guide each file of a folder is written to three targets, two SFTP servers and a local folder. When one target is down, the other two are still written, the error sequence of that target logs the error, and the source file waits in a failed folder.

## Steps

1. Create the folders `/data/orders/in`, `/data/orders/done`, `/data/orders/failed` and `/data/archive` on the node, and the folder `/outbound` on both SFTP servers.
2. Create the three connections. `target_a` is the SFTP server `files.example.com`. `target_b` is the SFTP server `backup.example.com` on port 2222. `target_c` is the local folder `/data/archive`. The passwords are vault lookups, as in the [file connector example]({{base_path}}/reference/connectors/file-connector/7.x/file-connector-example/). Store the alias first. Put `sftp_password` under `[secrets]` in the `deployment.toml` of the server, with the password in square brackets, for example `sftp_password = "[password]"`. Run `bin/ciphertool.sh -Dconfigure`, which encrypts the entry, and restart the server. See [encrypting plain text]({{base_path}}/install-and-setup/setup/security/encrypting-plain-text/).

    ```xml
    <localEntry xmlns="http://ws.apache.org/ns/synapse" key="target_a">
        <file.init>
            <connectionType>SFTP</connectionType>
            <name>target_a</name>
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
    | `name` | target_a | A unique name for the connection. |
    | `host` | `files.example.com` | The host name of the server. |
    | `port` | 22 | The port of the server. |
    | `username` | fileuser | The user name. |
    | `password` | `{wso2:vault-lookup('sftp_password')}` | The password, here a vault lookup, so it is not in the CApp. |
    | `workingDir` | `/outbound` | The folder that the paths of the operations are relative to. |

    ```xml
    <localEntry xmlns="http://ws.apache.org/ns/synapse" key="target_b">
        <file.init>
            <connectionType>SFTP</connectionType>
            <name>target_b</name>
            <host>backup.example.com</host>
            <port>2222</port>
            <username>fileuser</username>
            <password>{wso2:vault-lookup('sftp_password')}</password>
            <workingDir>/outbound</workingDir>
        </file.init>
    </localEntry>
    ```

    | Field | Value | What it does |
    | --- | --- | --- |
    | `connectionType` | SFTP | The connection works with an SFTP server. |
    | `name` | target_b | A unique name for the connection. |
    | `host` | `backup.example.com` | The host name of the server. |
    | `port` | 2222 | The port of the server. |
    | `username` | fileuser | The user name. |
    | `password` | `{wso2:vault-lookup('sftp_password')}` | The password, here a vault lookup, so it is not in the CApp. |
    | `workingDir` | `/outbound` | The folder that the paths of the operations are relative to. |

    ```xml
    <localEntry xmlns="http://ws.apache.org/ns/synapse" key="target_c">
        <file.init>
            <connectionType>LOCAL</connectionType>
            <name>target_c</name>
            <workingDir>/data/archive</workingDir>
        </file.init>
    </localEntry>
    ```

    | Field | Value | What it does |
    | --- | --- | --- |
    | `connectionType` | LOCAL | The connection works on the local disk of the server. |
    | `name` | target_c | A unique name for the connection. |
    | `workingDir` | `/data/archive` | The folder that the paths of the operations are relative to. |

3. Create the sequence of the endpoint. It logs the file, keeps its path under the folder of each connection, and calls the first write.

    ```xml
    <sequence xmlns="http://ws.apache.org/ns/synapse" name="OrdersToTargets">
        <log level="custom">
            <property name="received" expression="get-property('transport','FILE_NAME')"/>
        </log>
        <property name="targetPath" expression="fn:concat('/', get-property('transport','FILE_NAME'))"/>
        <sequence key="WriteTargetA"/>
    </sequence>
    ```

4. Create one write sequence and one error sequence for each target. A failed write is a fault, and a fault never comes back to the next mediator of the same sequence. In one plain sequence the first failed write ends the flow, and the later targets are not written. So each write has its own sequence with its own error sequence, and both call the next write. `overwriteBody` false keeps the body for the next write. The error sequence leaves `ERROR_CODE` on the message.

    ```xml
    <sequence xmlns="http://ws.apache.org/ns/synapse" name="WriteTargetA" onError="WriteTargetAFailed">
        <file.write configKey="target_a">
            <filePath>{$ctx:targetPath}</filePath>
            <mimeType>Automatic</mimeType>
            <writeMode>Overwrite</writeMode>
            <responseVariable>writeA</responseVariable>
            <overwriteBody>false</overwriteBody>
        </file.write>
        <log level="custom">
            <property name="writtenTarget" value="A"/>
        </log>
        <sequence key="WriteTargetB"/>
    </sequence>
    ```

    | Field of the write | Value | What it does |
    | --- | --- | --- |
    | `configKey` | target_a | The connection to use, the key of its local entry. |
    | `filePath` | `{$ctx:targetPath}` | The file to write, relative to `workingDir`. The property `targetPath` holds `/` and the name of the source file. |
    | `mimeType` | Automatic | The type that picks the formatter of a body write. This is the default. |
    | `writeMode` | Overwrite | A target of the same name is replaced. This is the default. |
    | `responseVariable` | writeA | The variable that gets the result. |
    | `overwriteBody` | false | The result does not replace the body, so the body stays for the next write. It is held whole in memory. |

    ```xml
    <sequence xmlns="http://ws.apache.org/ns/synapse" name="WriteTargetAFailed">
        <log level="custom">
            <property name="failedTarget" value="A"/>
            <property name="ERROR_CODE" expression="get-property('ERROR_CODE')"/>
            <property name="ERROR_MESSAGE" expression="get-property('ERROR_MESSAGE')"/>
        </log>
        <sequence key="WriteTargetB"/>
    </sequence>
    ```

    ```xml
    <sequence xmlns="http://ws.apache.org/ns/synapse" name="WriteTargetB" onError="WriteTargetBFailed">
        <file.write configKey="target_b">
            <filePath>{$ctx:targetPath}</filePath>
            <mimeType>Automatic</mimeType>
            <writeMode>Overwrite</writeMode>
            <responseVariable>writeB</responseVariable>
            <overwriteBody>false</overwriteBody>
        </file.write>
        <log level="custom">
            <property name="writtenTarget" value="B"/>
        </log>
        <sequence key="WriteTargetC"/>
    </sequence>
    ```

    | Field of the write | Value | What it does |
    | --- | --- | --- |
    | `configKey` | target_b | The connection to use, the key of its local entry. |
    | `filePath` | `{$ctx:targetPath}` | The file to write, relative to `workingDir`. The property `targetPath` holds `/` and the name of the source file. |
    | `mimeType` | Automatic | The type that picks the formatter of a body write. This is the default. |
    | `writeMode` | Overwrite | A target of the same name is replaced. This is the default. |
    | `responseVariable` | writeB | The variable that gets the result. |
    | `overwriteBody` | false | The result does not replace the body, so the body stays for the next write. It is held whole in memory. |

    ```xml
    <sequence xmlns="http://ws.apache.org/ns/synapse" name="WriteTargetBFailed">
        <log level="custom">
            <property name="failedTarget" value="B"/>
            <property name="ERROR_CODE" expression="get-property('ERROR_CODE')"/>
            <property name="ERROR_MESSAGE" expression="get-property('ERROR_MESSAGE')"/>
        </log>
        <sequence key="WriteTargetC"/>
    </sequence>
    ```

    ```xml
    <sequence xmlns="http://ws.apache.org/ns/synapse" name="WriteTargetC" onError="WriteTargetCFailed">
        <file.write configKey="target_c">
            <filePath>{$ctx:targetPath}</filePath>
            <mimeType>Automatic</mimeType>
            <writeMode>Overwrite</writeMode>
            <responseVariable>writeC</responseVariable>
            <overwriteBody>false</overwriteBody>
        </file.write>
        <log level="custom">
            <property name="writtenTarget" value="C"/>
        </log>
        <drop/>
    </sequence>
    ```

    | Field of the write | Value | What it does |
    | --- | --- | --- |
    | `configKey` | target_c | The connection to use, the key of its local entry. |
    | `filePath` | `{$ctx:targetPath}` | The file to write, relative to `workingDir`. The property `targetPath` holds `/` and the name of the source file. |
    | `mimeType` | Automatic | The type that picks the formatter of a body write. This is the default. |
    | `writeMode` | Overwrite | A target of the same name is replaced. This is the default. |
    | `responseVariable` | writeC | The variable that gets the result. |
    | `overwriteBody` | false | The result does not replace the body, so the body stays for the next write. It is held whole in memory. |

    ```xml
    <sequence xmlns="http://ws.apache.org/ns/synapse" name="WriteTargetCFailed">
        <log level="custom">
            <property name="failedTarget" value="C"/>
            <property name="ERROR_CODE" expression="get-property('ERROR_CODE')"/>
            <property name="ERROR_MESSAGE" expression="get-property('ERROR_MESSAGE')"/>
        </log>
        <drop/>
    </sequence>
    ```

5. Create the fault sequence of the endpoint. It runs for a fault outside the write sequences.

    ```xml
    <sequence xmlns="http://ws.apache.org/ns/synapse" name="OrdersTargetsFault">
        <log level="custom">
            <property name="failed" expression="get-property('transport','FILE_NAME')"/>
            <property name="ERROR_CODE" expression="get-property('ERROR_CODE')"/>
            <property name="ERROR_MESSAGE" expression="get-property('ERROR_MESSAGE')"/>
        </log>
        <drop/>
    </sequence>
    ```

6. Create the endpoint. `transport.vfs.FailOnErrorCode` true sends the file to the action after failure when the flow ended with an error code, also when an error sequence handled the fault. Keep the writes on the flow of the poll, as here. The endpoint does not see a fault inside a clone or an iterate, or after a call that does not block.

    ```xml
    <inboundEndpoint xmlns="http://ws.apache.org/ns/synapse" name="OrdersToTargetsIn" class="org.wso2.carbon.inbound.vfs.VFSConsumer" sequence="OrdersToTargets" onError="OrdersTargetsFault" suspend="false">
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
    | `transport.vfs.ContentType` | `application/octet-stream` | The content type that picks the message builder. The file is read as a binary body. |
    | `transport.vfs.ActionAfterProcess`, `transport.vfs.MoveAfterProcess` | MOVE, `done` | After a good flow the file moves to `done`. The default is DELETE. |
    | `transport.vfs.ActionAfterFailure`, `transport.vfs.MoveAfterFailure` | MOVE, `failed` | After a failed flow the file moves to `failed`. The default is DELETE, and it removes a failed file. |
    | `transport.vfs.FailOnErrorCode` | true | A flow that ends with an error code on the message fails the file, also when the fault sequence handled the fault. The default is false. |

7. Deploy the CApp as in the guide [install and deploy]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-how-to-install-and-deploy/). Put a file, for example `order-1.bin`, in `/data/orders/in`.

## Verify

With all three servers up, the file is in `/outbound` on both SFTP servers, in `/data/archive` and in `/data/orders/done`. The log has a `writtenTarget` line for each target.

Stop the server of `target_b` so that nothing listens on its port and its open sessions end, and put the next file, `order-2.bin`. The log shows `writtenTarget = A`. Then the connection of `target_b` opens its circuit breaker with the WARN `Circuit breaker tripped after 1 failures. Switching to OPEN state.` This is the line of the first failed write of a connection, and it does not name the connection. The connector logs one ERROR that starts with `Could not connect to SFTP server at`, and the error sequence logs `failedTarget = B, ERROR_CODE = 700101, ERROR_MESSAGE = FILE:CONNECTION_ERROR`. The flow goes on with `writtenTarget = C`. At the end the endpoint logs one ERROR that ends with `The flow ended with ERROR_CODE 700101.` The file is in `/data/orders/failed`, and target A and target C hold it byte for byte. A later file that fails while the server is still down logs the WARN `Connection failed in HALF_OPEN state. Switching to OPEN state.` instead. A write in the first second after a failed one is refused with 700109, `FILE:CONNECTION_SUSPENDED`, and logs no breaker line. On our test bench a file of 64 KB ended in the failed folder this way, with target A and target C written, while nothing listened on the second target. It was not the first failed write of its connection, so its breaker line was the WARN `Connection failed in HALF_OPEN state. Switching to OPEN state.`

When the server is back, move the file from `/data/orders/failed` to `/data/orders/in`. A write with `Overwrite` under the same name replaces the copies on target A and target C with the same content.

## Undo

Remove the CApp. The copies in the targets stay. The folders of step 1 and the files in `done` and `failed` stay too.

## Where to go next

The use case [one file to several targets]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-use-case-several-targets/) shows the measured run and the plain form that stops at the first failed write. The section on what happens to the source file when a write fails of the [parallel processing page]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-parallel-processing/) says what the default of `transport.vfs.FailOnErrorCode` does instead. The parameters are in the section on the actions after processing of the [file inbound reference]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-reference/) and in the write section of the [file connector reference]({{base_path}}/reference/connectors/file-connector/7.x/file-connector-config/). For a target that is down for minutes, the guide [handle a target outage]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-how-to-handle-target-outage/) sets the breaker of the connection.
