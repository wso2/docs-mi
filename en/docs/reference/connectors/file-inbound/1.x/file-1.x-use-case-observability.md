# Observability

Each file inbound endpoint and each connection of the file connector has one health state. An operator reads it in three places. The log has a line for each change. Prometheus has a gauge for each endpoint and each connection. The management API has the status word and the health block. This page builds one endpoint and one connection, and shows where to read the health of each, what the words mean and what to alert on.

<img src="{{base_path}}/assets/img/integrate/connectors/file/1.x/file-health.png" title="Each file inbound endpoint and each connector connection has one of five health states, which an operator reads in the log, in the management API and in Prometheus." width="800" alt="Each file inbound endpoint and each connector connection has one of five health states, which an operator reads in the log, in the management API and in Prometheus."/>

## The shape

The endpoint `orders` polls the folder `/data/orders/in` on an SFTP server every 5 s. For each file the sequence `ordersFlow` writes the file to `/data/orders/out` through the connection `ordersTarget` of the file connector. The endpoint then moves the source file to `/data/orders/done`. When the write fails, the fault sequence `ordersFault` logs the error, and the endpoint moves the source file to `/data/orders/failed`.

The endpoint and the connection each have their own health. The endpoint has it from its deploy, and it shows PAUSED until its first poll. The connection has it from its first call. Before that call the entry of the file connector in the management API has no list of connections.

A failure shows where it happens. When a poll can not reach the folder because of a transport error, the endpoint goes to DOWN. When the target server does not answer a write, the connection goes to DOWN and its circuit breaker opens. [A target server that is down for some minutes]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-use-case-target-server-down/) has the time line of such an outage.

## The artifacts

The project needs the file inbound and the file connector as dependencies, see [how to install and deploy]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-how-to-install-and-deploy/). Create the folders `in`, `out`, `done` and `failed` under `/data/orders` on the server before you deploy.

The inbound endpoint.

```xml
<inboundEndpoint xmlns="http://ws.apache.org/ns/synapse" name="orders" sequence="ordersFlow" onError="ordersFault" suspend="false" class="org.wso2.carbon.inbound.vfs.VFSConsumer">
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
| `transport.vfs.FileURI` | `/data/orders/in` on `files.example.com`, port 22, user `fileuser` | The folder to poll. The password is a vault lookup, see below. |
| `transport.vfs.ContentType` | `application/octet-stream` | The content type that picks the message builder. The file is read as binary content. |
| `transport.vfs.ActionAfterProcess`, `transport.vfs.MoveAfterProcess` | MOVE, `/data/orders/done` | After a good flow the file moves to `done`. The default is DELETE. |
| `transport.vfs.ActionAfterFailure`, `transport.vfs.MoveAfterFailure` | MOVE, `/data/orders/failed` | After a failed flow the file moves to `failed`. The default is DELETE, and it removes a failed file. |
| `transport.vfs.FailOnErrorCode` | true | A flow that ends with an error code on the message fails the file, also when the fault sequence handled the fault. The default is false. |

The sequence logs the name of the file, writes the file through the connection and ends the flow.

```xml
<sequence xmlns="http://ws.apache.org/ns/synapse" name="ordersFlow">
    <log level="custom">
        <property name="orders" value="file received"/>
        <property name="file" expression="get-property('transport','FILE_NAME')"/>
    </log>
    <property name="target" expression="concat('/data/orders/out/', get-property('transport','FILE_NAME'))"/>
    <file.write configKey="ordersTarget">
        <filePath>{$ctx:target}</filePath>
        <writeMode>Overwrite</writeMode>
        <responseVariable>written</responseVariable>
        <overwriteBody>false</overwriteBody>
    </file.write>
    <drop/>
</sequence>
```

| Field of the write | Value | What it does |
| --- | --- | --- |
| `configKey` | ordersTarget | The connection to write through, the key of its local entry. |
| `filePath` | `{$ctx:target}` | The file to write. The property `target` holds `/data/orders/out/` with the name of the source file. The connection sets no `workingDir`, so this is the full path on the server. |
| `writeMode` | Overwrite | A target of the same name is replaced. |
| `responseVariable` | written | The variable that gets the result of the write, `success` and `writtenBytes`. |
| `overwriteBody` | false | The result does not replace the body, so the body stays on the message. |

The fault sequence logs the error code and the error message.

```xml
<sequence xmlns="http://ws.apache.org/ns/synapse" name="ordersFault">
    <log level="custom">
        <property name="orders" value="write failed"/>
        <property name="file" expression="get-property('transport','FILE_NAME')"/>
        <property name="ERROR_CODE" expression="get-property('ERROR_CODE')"/>
        <property name="ERROR_MESSAGE" expression="get-property('ERROR_MESSAGE')"/>
    </log>
    <drop/>
</sequence>
```

The connection.

```xml
<localEntry xmlns="http://ws.apache.org/ns/synapse" key="ordersTarget">
    <file.init>
        <connectionType>SFTP</connectionType>
        <name>ordersTarget</name>
        <host>files.example.com</host>
        <port>22</port>
        <username>fileuser</username>
        <password>{wso2:vault-lookup('sftp_password')}</password>
    </file.init>
</localEntry>
```

| Field | Value | What it does |
| --- | --- | --- |
| `connectionType` | SFTP | The connection works on an SFTP server. |
| `name` | ordersTarget | The name of the connection. It shows in the log lines and in the health of the connection. |
| `host` | files.example.com | The host name of the server. |
| `port` | 22 | The port of the server. |
| `username` | fileuser | The user name. |
| `password` | `{wso2:vault-lookup('sftp_password')}` | The password, here a vault lookup, so it is not in the CApp. |

The endpoint sets `transport.vfs.FailOnErrorCode` to true. A failed write then leaves its error code on the message, and the source file takes the action after failure. With the default false, a fault that the fault sequence handled counts as success, and the source file goes to the done folder with no target written.

The connection sets no breaker field, so the defaults hold. The breaker opens with the first call that fails with a transport error or a timeout, and its open time is 1 s.

Both passwords are the vault lookup of the alias `sftp_password`, in the three addresses of the endpoint and in the connection. So no password is in the CApp. Put the alias under `[secrets]` in `deployment.toml`, run `bin/ciphertool.sh -Dconfigure`, and restart the server. See [encrypting plain text]({{base_path}}/install-and-setup/setup/security/encrypting-plain-text/). A working endpoint logs no address at the default log level. A log line that holds the address, for example the WARN of a failed connect, shows `***` in place of the password. The user name is not masked, also when it comes from the vault.

## Read the log

Each health line of an endpoint starts with `[inbound:<name>]`, and each health line of a connection with `[connection:<name>]`. A change to DOWN is logged as an ERROR, and a change to DEGRADED as a WARN. The line carries the whole health block.

Every other change, and a summary every 10 s, go to the logger `org.wso2.vfs.shared.health.EndpointHealth` at DEBUG. To see them, add `fileHealth` to the `loggers` line of `conf/log4j2.properties` and add these two lines. [Configuring logs]({{base_path}}/observe-and-manage/classic-observability-logs/configuring-log4j2-properties/) explains the file.

```properties
logger.fileHealth.name = org.wso2.vfs.shared.health.EndpointHealth
logger.fileHealth.level = DEBUG
```

With that logger at DEBUG, the flow of this page logs these lines after the deploy and the first file. Each line goes on with the health block.

```
[inbound:orders] Health changed to PAUSED.
[inbound:orders] Health changed to OK.
[connection:ordersTarget] Health changed to OK.
```

The order of the last two lines can differ.

The connector logs its circuit breaker at the default level. The breaker lines come from the logger `org.wso2.integration.connector.core.pool.CircuitBreaker` and do not name the connection. Each failed call also logs one ERROR of its operation. To find the connection, read its line `Health changed to DOWN`, which starts with `[connection:<name>]`.

An outage of a target server shows these lines.

| Grep for | Level | Meaning |
| --- | --- | --- |
| `Circuit breaker tripped after` | WARN | The breaker of a connection opened after a failed call. |
| `Health changed to DOWN` | ERROR | The endpoint or the connection that the line names is DOWN. |
| `Switching circuit breaker to HALF_OPEN state after open duration expired.` | INFO | The open time is over. The next call is the trial. |
| `Connection failed in HALF_OPEN state. Switching to OPEN state.` | WARN | The trial call failed, and the breaker opened again. |

Other lines to grep.

| Grep for | Level | Meaning |
| --- | --- | --- |
| `Health changed to DEGRADED` | WARN | A poll met a transport error after the listing, or a file needs a look. Read `flags` in the line. |
| `Lock held for more than half the stale age at` | WARN | A lock was held for longer than half the stale age. The line comes when the endpoint releases a lock, for one slow file only when that file ends. |
| `The lock was taken over at` | WARN | Another party took the lock of a file in work. The file was probably processed twice. |
| `The listed fail record was not found or no longer fits the file` | WARN | A single line means that the record changed between the listing and the read. The same line again and again for one file means a cut staging file. |
| `Post action retries reached the flag threshold for` | ERROR | The move or delete after processing keeps failing. The tries go on. |
| `State write retries reached the flag threshold for` | ERROR | The fail record of a file can not be written. |

The [operations page]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-operations/) lists every line to grep, with what to do.

## Read Prometheus

On every update level, each endpoint and each connection has the gauge `wso2_integration_service_up`. Its labels are `service_name`, the name of the endpoint or the connection, and `service_type`, `file-inbound` or `file-connection`. The gauge is 0 while the state is DOWN or BREAKER_OPEN. In every other state, PAUSED included, it is above 0. It then holds the time in seconds at which it last turned up, as the server sets it for every service. So an alert checks for 0. For this page that is the series with `service_name` `orders` and `service_type` `file-inbound`, and the series with `service_name` `ordersTarget` and `service_type` `file-connection`.

The update level that carries this work adds these metrics, with the labels `kind`, `INBOUND` or `CONNECTION`, and `name`.

| Metric | Type | Meaning |
| --- | --- | --- |
| `wso2_integration_file_state` | gauge | 1 for the current state and 0 for the others, with a third label `state` |
| `wso2_integration_file_last_success_seconds` | gauge | the time of the last good poll or operation |
| `wso2_integration_file_files_total`, `wso2_integration_file_failures_total` | counter | files or operations that worked and that failed |
| `wso2_integration_file_transport_faults_total` | counter | transport errors |
| `wso2_integration_file_lock_contention_total` | counter | locks that another party held |
| `wso2_integration_file_fail_states_pending`, `wso2_integration_file_fail_states_flagged` | gauge | fail records still owed, and those that reached the flag threshold |
| `wso2_integration_file_open_sessions` | gauge | open sessions to the server |

[Setting up Grafana based observability on a VM]({{base_path}}/observe-and-manage/setting-up-cloud-native-observability-on-a-vm/) shows how to set up Prometheus and scrape the server.

## Read the management API

The health block comes with the update level of WSO2 Integrator: MI 4.6.0 that carries this work. The status word is then the word of the health state. Below that update level the answer has no health block, and the status word is active from the deploy. Get a token with the login of [working with the management API]({{base_path}}/observe-and-manage/working-with-management-api/). On a default server the port is 9164.

```bash
curl -k -H "Authorization: Bearer $TOKEN" "https://localhost:9164/management/inbound-endpoints?inboundEndpointName=orders"
curl -k -H "Authorization: Bearer $TOKEN" "https://localhost:9164/management/connectors"
```

| Call | What it gives |
| --- | --- |
| `GET /management/inbound-endpoints` | the status word of each endpoint |
| `GET /management/inbound-endpoints?inboundEndpointName=orders` | the endpoint, with the status word in `status` and the health block in `health` |
| `GET /management/connectors` | in the entry of the file connector, a list `connections` with `name`, `status` and `health` of each connection |

The `status` of the connector entry itself says whether the connector is enabled. The health of a connection is in its own entry of `connections`.

These are the main keys of the health block.

| Key | Meaning |
| --- | --- |
| `state` | the state, see the health words below |
| `lastSuccess`, `lastError` | the time of the last good poll or operation, and the last error with its time, kind and text |
| `filesDone`, `filesFailed` | files, or operations of a connection, that worked and that failed |
| `transportFaults` | transport errors |
| `lockContention` | locks that another party held when this endpoint or connection asked for them |
| `locksHeldLong` | locks held for more than half the stale age |
| `locksTakenOver` | locks of this node that another party took over. Each one is a file that was probably processed twice |
| `lateThreads` | threads of a stopped endpoint that still ran when the stop bound ran out |
| `failStatesPending`, `stateWritesPending` | fail records whose move or delete is still owed, and fail records that wait to be written |
| `flags` | the flags of an endpoint, each with a count and the files |
| `breakerState` | the breaker of a connection, CLOSED, OPEN or HALF_OPEN |
| `openSessions` | the open sessions to the server |

## The health words

### Of an endpoint

| State | Status word | When | What to do |
| --- | --- | --- | --- |
| OK | active | The last poll met no transport error. | Nothing. |
| DEGRADED | degraded | A poll listed the folder and then met a transport error. Or a flag is set, see the table of flags. | Read `lastError` and `flags`. Each flag names its files. |
| DOWN | failed | A poll could not reach the folder because of a transport error. Or the endpoint made no progress for 180 s or 3 poll intervals, whichever is longer, for example a poller that stopped or a read that hangs. At the interval of 5 s of this page that is 180 s. | Nothing at first. The next good poll brings the state back to OK. When it stays, check the server, the network and `lastError`. |
| PAUSED | paused | The endpoint has not polled on this node yet. Or it was undeployed, deactivated or handed over. Every endpoint on a standby node of a cluster shows it. | Nothing on a standby node. |

An endpoint also shows DOWN when it makes no progress for 180 s or for 3 poll intervals, whichever is longer. Progress is a poll that starts or ends, a file that is done or failed, and bytes read from the source file. So a large file that streams stays OK. A flow that waits longer than that on a backend for one file, with no byte read from the source, shows DOWN. The endpoint then logs the ERROR line, and the gauge is 0 until the file ends. Nothing acts on the state. The file is not interrupted, no connection is closed, no second poll starts, and another node does not react. The limit has no parameter of its own. An `interval` above 60 s raises it, to 3 intervals.

A flag keeps an endpoint in DEGRADED while the poll itself works.

| Flag | Raised when |
| --- | --- |
| FAIL_STATE | The move or delete after processing of a file failed `transport.vfs.FailedRecordFlagAfterRetries` times, 12 by default. The tries go on. |
| STATE_WRITE | The fail record of a file could not be written after as many tries. |
| LEGACY_MARKER | A file has a fail marker from before the upgrade. The file is skipped until someone handles it. |
| IDENTITY_UNREADABLE | The size or the time of a file with a fail record can not be read, so the endpoint can not tell whether the file was replaced. The file is skipped. |
| READ_CAP | The read of a file failed with a transport error `transport.vfs.MaxReadTransportErrors` times, 3 by default. The file took the action after failure. |

### Of a connection

A connection shows three states.

| State | Status word | When |
| --- | --- | --- |
| OK | active | No operation failed with a transport error since the last good one. |
| DOWN | failed | An operation failed with a transport error, and the breaker is not open, for example while a trial call runs. On a server that gives no answer this is the state most of the time. |
| BREAKER_OPEN | breaker_open | The breaker is open and no trial call runs. Each call then fails at once with 700109. On a server that refuses the connection at once this is the state nearly all the time, and the change is logged at DEBUG. |

The key `breakerState` tells more than the state. It shows CLOSED while the breaker lets every call through. While the server is down it shows OPEN or HALF_OPEN the whole time. At the defaults, on a server that gives no answer, the breaker is open for 1 s and in the trial for about 30 s of every 32 s. So the status word reads failed most of the time, and breaker_open only for a moment. On a server that refuses the connection at once each trial ends at once, so the status word reads breaker_open nearly all the time. The gauge `wso2_integration_service_up` is 0 in both states. When the server answers again, the next trial closes the breaker, and the state comes back to OK.

## What to alert on

| Alert on | Why | Then |
| --- | --- | --- |
| `wso2_integration_service_up` is 0 | The endpoint or the connection is DOWN or BREAKER_OPEN. That covers a folder that a poll can not reach, a poller that hangs with no error, and a target server behind an open breaker. | Read `lastError`. It is empty for a poller that hangs. The state comes back to OK on its own when the server works again. |
| `Health changed to DEGRADED` | A DEGRADED endpoint keeps the gauge above 0, so the gauge does not show it. | Read `flags`. Each flag names its files. |
| `Lock held for more than half the stale age at` | A poll ends only when every file that it took is done, with workers too. So no poll starts while a file is in work, and the warning comes at the next release of a lock of the endpoint. With workers that is when another file of the same poll ends, or when the file itself ends. For one slow file the warning comes only when the file ends, so it is no early signal. When the lock was taken over before the file ended, the warning does not come at all, and only the takeover line comes. | Measure the longest time of one file and set `transport.vfs.LockStaleAge` by the rule of the lock timing section of the operations page. |
| `The lock was taken over at` | A file was probably processed twice. `locksTakenOver` counts these. | Read the lock timing section of the operations page. |
| `The listed fail record was not found or no longer fits the file`, again and again for one file | A cut staging file of a fail record blocks the file. The state stays OK, so the gauge does not show it. The warning comes again every 5 minutes. | Delete the cut staging file, as the operations page describes. |

This PromQL expression selects each file endpoint and each connection that is down.

```text
wso2_integration_service_up{service_type=~"file-inbound|file-connection"} == 0
```

On the update level that carries this work, `wso2_integration_file_state` with the label `state` DEGRADED is 1 for a DEGRADED endpoint, so an alert can use it in place of the warning.

## Good to know

PAUSED counts as up on the gauge. A deactivated endpoint, and every endpoint on a standby node, keep the gauge above 0.

After a hard death of a node, a file that the node held waits for the lock stale age, 15 minutes by default. While it waits, no line at the default log level names it. The counter `lockContention` grows, and the state stays OK. The file is late, not lost and not processed twice.

An endpoint and a connection recover from a server failure on their own. The next good poll or operation brings the state back to OK.

On an older update level of WSO2 Integrator: MI 4.6.0 the same CApp deploys and runs. A change to DOWN or to DEGRADED is in the log, and Prometheus shows one gauge per endpoint and per connection.

## Where to go next

The [how to guide on reading the health and setting alerts]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-how-to-read-health-and-alerts/) gives the steps to read the health and to set the alerts. The [operations page]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-operations/) has every log line to grep, the lock timing and the steps for an operator. The [inbound reference]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-reference/) and the [connector reference]({{base_path}}/reference/connectors/file-connector/7.x/file-connector-config/) describe every parameter of the endpoint and of the connection, the breaker settings included.
