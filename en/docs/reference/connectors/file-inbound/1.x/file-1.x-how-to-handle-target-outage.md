# Handle a target outage

At the end of this guide a flow writes each file to a target server through a connection of the file connector, a file whose write fails waits in a failed folder, and you know what the connection does while the server is down.

## Steps

1. Create the connection to the target server. The five breaker fields stand at their defaults, so you see them. At these values the breaker opens with the first call that fails with a transport error or a timeout. It stays open for 1 s, and then the next call of a flow is the trial call. A missing file or a refused permission does not open it. Replace the vault alias with your own. Store the alias first. Put `sftp_password` under `[secrets]` in the `deployment.toml` of the server, with the password in square brackets, for example `sftp_password = "[password]"`. Run `bin/ciphertool.sh -Dconfigure`, which encrypts the entry, and restart the server. See [encrypting plain text]({{base_path}}/install-and-setup/setup/security/encrypting-plain-text/).

    ```xml
    <localEntry xmlns="http://ws.apache.org/ns/synapse" key="OrdersTarget">
        <file.init>
            <name>OrdersTarget</name>
            <connectionType>SFTP</connectionType>
            <host>files.example.com</host>
            <port>22</port>
            <username>fileuser</username>
            <password>{wso2:vault-lookup('sftp_password')}</password>
            <workingDir>/data/orders</workingDir>
            <setAvoidPermission>true</setAvoidPermission>
            <maxWaitTime>10000</maxWaitTime>
            <suspendOnConnectionFailure>true</suspendOnConnectionFailure>
            <retriesBeforeSuspension>0</retriesBeforeSuspension>
            <suspendInitialDuration>1000</suspendInitialDuration>
            <suspendProgressionFactor>1.0</suspendProgressionFactor>
            <suspendMaximumDuration>300000</suspendMaximumDuration>
        </file.init>
    </localEntry>
    ```

    | Field | Value | What it does |
    | --- | --- | --- |
    | `name` | OrdersTarget | A unique name for the connection. |
    | `connectionType` | SFTP | The type of the connection, here SFTP. |
    | `host` | `files.example.com` | The host name of the server. |
    | `port` | 22 | The port of the server. |
    | `username` | fileuser | The user name. |
    | `password` | `{wso2:vault-lookup('sftp_password')}` | The password, here a lookup in the secure vault. |
    | `workingDir` | `/data/orders` | The folder that the paths of the operations are relative to. |
    | `setAvoidPermission` | true | The connector does not check the mode bits of a file, and the server decides. This is the default. |
    | `maxWaitTime` | 10000 | How long an operation waits for a free connection, in ms. When the wait runs out, the operation fails with 700110. This is the default. |
    | `suspendOnConnectionFailure` | true | Turns on the breaker of the connection. This is the default. |
    | `retriesBeforeSuspension` | 0 | The breaker opens when the failed operations in a row are more than this number. Only transport errors and timeouts count as failures. This is the default. |
    | `suspendInitialDuration` | 1000 | The first time the breaker stays open, in ms. This is the default. |
    | `suspendProgressionFactor` | 1.0 | The factor for each next open time. At 1.0 the open time stays the same. This is the default. |
    | `suspendMaximumDuration` | 300000 | The longest open time, in ms. This is the default. |

2. Create the sequence. It writes each file to the folder `out` of the target through the connection.

    ```xml
    <sequence xmlns="http://ws.apache.org/ns/synapse" name="OrdersProcess">
        <log level="custom">
            <property name="orders" value="file received"/>
            <property name="file" expression="get-property('transport','FILE_NAME')"/>
        </log>
        <property name="target" expression="fn:concat('/out/', get-property('transport','FILE_NAME'))"/>
        <file.write configKey="OrdersTarget">
            <filePath>{$ctx:target}</filePath>
            <writeMode>Overwrite</writeMode>
            <responseVariable>written</responseVariable>
            <overwriteBody>false</overwriteBody>
        </file.write>
        <log level="custom">
            <property name="orders" value="written"/>
            <property name="file" expression="get-property('transport','FILE_NAME')"/>
        </log>
        <drop/>
    </sequence>
    ```

    | Field of the write | Value | What it does |
    | --- | --- | --- |
    | `configKey` | OrdersTarget | The connection to write through, the key of its local entry. |
    | `filePath` | `{$ctx:target}` | The file to write, relative to `workingDir`. The property `target` holds `/out/` with the name of the source file. |
    | `writeMode` | Overwrite | A target of the same name is replaced. |
    | `responseVariable` | written | The variable that gets the result of the write. |
    | `overwriteBody` | false | The result does not replace the body. The body is then held whole in memory, so a large file needs true. |

3. Create the error sequence. A failed write is a fault, so the flow comes here. The sequence logs the error code of the write.

    ```xml
    <sequence xmlns="http://ws.apache.org/ns/synapse" name="OrdersError">
        <log level="custom">
            <property name="orders" value="write failed"/>
            <property name="file" expression="get-property('transport','FILE_NAME')"/>
            <property name="ERROR_CODE" expression="get-property('ERROR_CODE')"/>
            <property name="ERROR_MESSAGE" expression="get-property('ERROR_MESSAGE')"/>
        </log>
        <drop/>
    </sequence>
    ```

4. Create the inbound endpoint. `transport.vfs.FailOnErrorCode` is true, so a file whose flow ends with an error code takes the action after failure, also when the error sequence handled the fault. With the default, false, the file would count as processed and go to the done folder with no target written. The action after failure is MOVE, so the file waits in the failed folder.

    ```xml
    <inboundEndpoint xmlns="http://ws.apache.org/ns/synapse" name="OrdersIn" sequence="OrdersProcess" onError="OrdersError" suspend="false" class="org.wso2.carbon.inbound.vfs.VFSConsumer">
        <parameters>
            <parameter name="interval">1000</parameter>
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
    | `transport.vfs.FileURI` | `file:///data/orders/in` | The folder to poll. |
    | `transport.vfs.ContentType` | `application/octet-stream` | The content type that picks the message builder. With this binary type any file can be taken. |
    | `transport.vfs.ActionAfterProcess`, `transport.vfs.MoveAfterProcess` | MOVE, `done` | After a good flow the file moves to `done`. The default is DELETE. |
    | `transport.vfs.ActionAfterFailure`, `transport.vfs.MoveAfterFailure` | MOVE, `failed` | After a failed flow the file moves to `failed`. The default is DELETE, and it removes a failed file. |
    | `transport.vfs.FailOnErrorCode` | true | A file whose flow ends with the property `ERROR_CODE` on the message takes the action after failure, also when the error sequence handled the fault. The default is false. |

5. Create the folders `in`, `done` and `failed` under `/data/orders`, and the folder `out` on the target. Deploy the four artifacts in one CApp.

## Verify

Stop the target server and drop `order-1.txt` into `/data/orders/in`. A server that refuses the connection fails the call at once with 700101. The connector logs one warning from the logger `org.wso2.integration.connector.core.pool.CircuitBreaker`. The line does not name the connection.

```
Circuit breaker tripped after 1 failures. Switching to OPEN state.
```

This line is that of the first failed write. A later write that tries the server again logs the WARN `Connection failed in HALF_OPEN state. Switching to OPEN state.` A write that comes within the open time of 1 s, for example the next file of the same poll, is refused at once, and the error sequence logs 700109. A write that comes later is the trial call.

The error sequence logs the code, and the file moves to `/data/orders/failed`.

```
orders = write failed, file = order-1.txt, ERROR_CODE = 700101, ERROR_MESSAGE = FILE:CONNECTION_ERROR
```

A refused write has the code 700109, `FILE:CONNECTION_SUSPENDED`, and its file goes to the failed folder too. Each failed call also logs one ERROR of its operation. It names the operation and the flow, not the connection. For a server that refuses the connection, its text starts with `Could not connect to SFTP server at`. The endpoint logs one more ERROR for the file, `File mediation failed for <address>. The flow ended with ERROR_CODE 700101.`

A server that gives no answer is slower. A call on a pooled connection ends with 700101 after about 120 s. A call that opens a new connection ends at the connect timeout of 30 s. We made an SFTP server give no answer for 5 minutes while a flow wrote one file per second through one connection, with the defaults. Until the first call had failed the breaker was closed. In that first minute up to 19 calls were open at the same time, 8 on a connection and 11 in the wait for a free one, and 19 calls ended with 700110 after `maxWaitTime`, because the pool was in use. The breaker opened 31 s after the server went silent. Seven calls that already waited for a connection still tried the server and ended with 700101 between 61 s and 67 s. From 93 s on one call at a time tried the server, one trial every 32 s that ended at the connect timeout of 30 s. 259 other calls ended with 700109 in a median of 30 ms. The first write passed 0.7 s after the server answered again. No file was written twice.

While the server is down, the health of the connection shows DOWN, status word failed, while a trial call runs, and BREAKER_OPEN, status word breaker_open, the rest of the time. On a server that gives no answer a trial runs for 30 s, so with a write every second the connection shows DOWN nearly all the time. On a server that refuses the connection at once, or with few writes, it shows BREAKER_OPEN nearly all the time. From the first failed call on, the key `breakerState` shows OPEN or HALF_OPEN. A change to BREAKER_OPEN is logged at DEBUG. On a server that refuses the connection at once the line `Health changed to DOWN` does not come, so at the default log level the log has no health line of the connection. The gauge `wso2_integration_service_up` is 0 in both states, so put the alert on the gauge.

When the server answers again, the next trial closes the breaker. Move the files from `/data/orders/failed` back to `/data/orders/in`. The endpoint takes them at the next poll.

For a server that can be down for minutes, raise `suspendInitialDuration` and set `suspendProgressionFactor` above 1. Then trials come less often, and fewer callers pay the wait.

## Undo

Remove `transport.vfs.FailOnErrorCode` from the endpoint to go back to the default, false. The five breaker fields are at their defaults, so removing them changes nothing. `suspendOnConnectionFailure` false turns the breaker off. The pool, the wait for a free connection and the retry rule then stay.

## Where to go next

The [use case of a target server that is down]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-use-case-target-server-down/) has the time line of an outage. The [connector reference]({{base_path}}/reference/connectors/file-connector/7.x/file-connector-config/) describes the breaker in its section on the fields common to all connection types, and its section on errors lists every code. The section on the actions after processing in the [inbound reference]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-reference/) describes `transport.vfs.FailOnErrorCode`.
