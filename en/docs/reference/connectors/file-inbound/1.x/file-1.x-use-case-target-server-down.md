# A target server that is down for some minutes

A flow writes files to a server through a connection of the file connector, and the server stops answering for some minutes. The flows that write there must not hold their threads through the outage, and no file may be lost. Earlier versions of the connector already suspended a connection after a failure. Now the suspension is a circuit breaker with a trial. After the open time one call tries the server, and every other call is refused at once until it ends.

<img src="{{base_path}}/assets/img/integrate/connectors/file/1.x/file-recovery.png" title="When a file server stops answering, the call ends at its time limit, the connection is dropped and the next poll starts on a fresh connection, and the breaker of a connector connection fails each call at once while it is open." width="800" alt="When a file server stops answering, the call ends at its time limit, the connection is dropped and the next poll starts on a fresh connection, and the breaker of a connector connection fails each call at once while it is open."/>

## The shape

An inbound endpoint polls a local folder. Its sequence writes each file to an SFTP server through the connection `OrdersTarget`. When the write works, the endpoint moves the file to a done folder. When the write fails, the endpoint moves the file to a failed folder. So a file whose write was refused waits in that folder and can be sent again.

At the defaults the breaker opens with the first call that fails with a transport error or a timeout. Only these count, so a missing file or a refused permission does not open it. On a server that gives no answer, a call ends with 700101 at its time limit. That is about 120 s for a call on a pooled connection, and the connect timeout of 30 s for a call that opens a new connection. A server that refuses the connection fails the call at once.

While the breaker is open, a call is refused at once with 700109, as the first step of its attempt, before any lock and before the pool. It takes no pooled connection and returns in milliseconds. After the open time, `suspendInitialDuration`, 1000 ms by default, the next call of a flow is the trial. The connector sends no call of its own. While the trial runs, every other call is refused at once with 700109 too, so only one flow thread at a time waits on the server. A call on the same file path as the trial call can first wait up to 10 s for the local lock of that path in WSO2 Integrator: MI. A trial that reaches the server closes the breaker. A trial that fails opens it again. The open time then grows by `suspendProgressionFactor` up to `suspendMaximumDuration`, 300000 ms. At the default factor of 1.0 it stays 1 s.

Until the first call has failed the breaker is closed. In that time each new call takes a connection of the pool and waits for its time limit, and when the pool is in use the next calls wait `maxWaitTime` and end with 700110.

The breaker belongs to one connection. Flows that use other connections go on.

| Time, at the defaults, one write per second, on a server that gives no answer | What happens |
| --- | --- |
| 0 s | The server stops answering. The write in flight on a pooled connection waits. |
| from 1 s | Each new write opens a new connection and waits for the connect timeout. When the pool is in use, the next writes wait `maxWaitTime`, 10 s, and end with 700110. |
| about 30 s | The first new connection ends with 700101 at the connect timeout of 30 s. The breaker opens for 1 s, with the WARN `Circuit breaker tripped after 1 failures`. |
| the next second | Every write on this connection ends at once with 700109. |
| after the open time | The next write is the trial. While it runs, every other write ends at once with 700109. |
| about 120 s | The write that was in flight on the pooled connection ends with 700101. |
| 30 s after a trial starts | The trial ends with 700101 at the connect timeout, because it opens a new connection. The breaker opens again for 1 s, with the WARN `Connection failed in HALF_OPEN state`. So one trial runs about every 32 s. |
| the server answers again | The next trial works, and the breaker closes. Every write goes through. |

## The artifacts

The connection. It sets no field of the breaker, so the breaker runs with the defaults. The password is a vault lookup, so it is not in the CApp, see [encrypting secrets]({{base_path}}/install-and-setup/setup/security/encrypting-plain-text/). The paths of the writes are relative to `workingDir`.

```xml
<localEntry xmlns="http://ws.apache.org/ns/synapse" key="OrdersTarget">
    <file.init>
        <name>OrdersTarget</name>
        <connectionType>SFTP</connectionType>
        <host>files.example.com</host>
        <port>22</port>
        <username>fileuser</username>
        <password>{wso2:vault-lookup('sftp_password')}</password>
        <workingDir>data/orders/out</workingDir>
    </file.init>
</localEntry>
```

| Field | Value | What it does |
| --- | --- | --- |
| `name` | OrdersTarget | The name of the connection. It shows in the log line of the pool and in the health. |
| `connectionType` | SFTP | The connection works on an SFTP server. |
| `host` | files.example.com | The host name of the server. |
| `port` | 22 | The port of the server. |
| `username` | fileuser | The user name of the login. |
| `password` | `{wso2:vault-lookup('sftp_password')}` | The password of the login, here a vault lookup of the alias `sftp_password`. |
| `workingDir` | `data/orders/out` | The folder that the paths of the operations are relative to. |

The inbound endpoint. So that a file whose write was refused can be sent again, set `transport.vfs.FailOnErrorCode` to true on the inbound endpoint, and `transport.vfs.ActionAfterFailure` to MOVE with a failure folder. The file then waits in that folder. Create the folders `in`, `done` and `failed` before the deploy.

```xml
<inboundEndpoint xmlns="http://ws.apache.org/ns/synapse" name="OrdersIn" sequence="WriteOrder" onError="WriteOrderFault" suspend="false" class="org.wso2.carbon.inbound.vfs.VFSConsumer">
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
| `transport.vfs.ContentType` | `application/octet-stream` | The content type that picks the message builder. When it is not set, a name that does not end in `xml` or `txt` goes to the SOAP builder. |
| `transport.vfs.ActionAfterProcess`, `transport.vfs.MoveAfterProcess` | MOVE, `done` | After a good flow the file moves to `done`. The default is DELETE. |
| `transport.vfs.ActionAfterFailure`, `transport.vfs.MoveAfterFailure` | MOVE, `failed` | After a failed flow the file moves to `failed`. The default is DELETE, and it removes a failed file. |
| `transport.vfs.FailOnErrorCode` | true | A flow that ends with an error code on the message fails the file, also when the fault sequence handled the fault. |

The sequence. It writes the file under its own name. `overwriteBody` false keeps the body of the message, and the result goes into the variable `written`.

```xml
<sequence xmlns="http://ws.apache.org/ns/synapse" name="WriteOrder">
    <log level="custom">
        <property name="orders" value="file received"/>
        <property name="file" expression="get-property('transport','FILE_NAME')"/>
    </log>
    <property name="target" expression="fn:concat('/', get-property('transport','FILE_NAME'))"/>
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
| `filePath` | `{$ctx:target}` | The target file, relative to `workingDir`. The property `target` holds `/` and the name of the source file. |
| `writeMode` | Overwrite | A target of the same name is replaced. |
| `responseVariable` | written | The variable that gets the result of the write. |
| `overwriteBody` | false | The result does not replace the body, so the body stays on the message. |

The fault sequence. A failed write is a fault, so the flow ends here. The sequence logs the error code, and the code stays on the message. With `transport.vfs.FailOnErrorCode` true the file then takes the action after failure.

```xml
<sequence xmlns="http://ws.apache.org/ns/synapse" name="WriteOrderFault">
    <log level="custom">
        <property name="orders" value="write failed"/>
        <property name="file" expression="get-property('transport','FILE_NAME')"/>
        <property name="ERROR_CODE" expression="get-property('ERROR_CODE')"/>
        <property name="ERROR_MESSAGE" expression="get-property('ERROR_MESSAGE')"/>
    </log>
    <drop/>
</sequence>
```

## The parameters that matter

| Parameter | Default | Use |
| --- | --- | --- |
| `suspendOnConnectionFailure` | true | turns on the breaker of the connection |
| `retriesBeforeSuspension` | 0 | the breaker opens when the failed calls in a row are more than this number. Only transport errors and timeouts count |
| `suspendInitialDuration` | 1000 ms | the first open time |
| `suspendProgressionFactor` | 1.0 | the factor for each next open time |
| `suspendMaximumDuration` | 300000 ms | the longest open time |
| `maxActiveConnections` | 8 | the connections of the pool, in use and idle |
| `maxWaitTime` | 10000 ms | the wait for a free connection. When it runs out, the call ends with 700110 |
| `transport.vfs.FailOnErrorCode` | false | on the endpoint. With true a file whose flow ends with `ERROR_CODE` on the message takes the action after failure |
| `transport.vfs.ActionAfterFailure`, `transport.vfs.MoveAfterFailure` | DELETE, none | MOVE with a failed folder keeps the file whose write failed |

Our advice for a server that can be down for minutes is a longer `suspendInitialDuration` and a `suspendProgressionFactor` above 1. Then trials come less often, and fewer callers pay the wait.

## The log lines

The breaker logs one WARN each time it opens. The first opening logs this line. The number in it is `retriesBeforeSuspension` plus 1, so it is 1 at the default.

```
Circuit breaker tripped after 1 failures. Switching to OPEN state.
```

When the open time is over, the next call starts the trial, with one INFO line.

```
Switching circuit breaker to HALF_OPEN state after open duration expired.
```

A trial that fails opens the breaker again, with one WARN.

```
Connection failed in HALF_OPEN state. Switching to OPEN state.
```

These lines come from the logger `org.wso2.integration.connector.core.pool.CircuitBreaker` and do not name the connection. The line `Health changed to DOWN` of the connection does, when it comes. The ERROR of the failed operation names the operation and the flow. Each failed call logs one ERROR of its operation. For a server that refuses the connection, that ERROR starts with `Could not connect to SFTP server at`.

The fault sequence logs the code of the failed write. A write that tried the server and failed gives this line. A write that the breaker refused gives the code 700109 and the message `FILE:CONNECTION_SUSPENDED` instead.

```
orders = write failed, file = order-1.txt, ERROR_CODE = 700101, ERROR_MESSAGE = FILE:CONNECTION_ERROR
```

The endpoint then logs one ERROR for the file, which ends with the code, and moves the file to the failed folder.

```
The flow ended with ERROR_CODE 700101.
```

## The health words

While the server is down, the health of the connection shows DOWN, status word failed, while a trial call runs, and BREAKER_OPEN, status word breaker_open, the rest of the time. On a server that gives no answer a trial runs for 30 s, so with a write every second the connection shows DOWN nearly all the time. On a server that refuses the connection at once, or with few writes, it shows BREAKER_OPEN nearly all the time. A change to BREAKER_OPEN is logged at DEBUG, so the line `Health changed to DOWN` may not come. The key `breakerState` of the health block shows OPEN or HALF_OPEN the whole time. The gauge `wso2_integration_service_up` is 0 in both states, so an alert on the gauge is right. The health block of a connection is in the entry of the file connector of `GET /management/connectors`.

## Measured

We measured on the release build. We cut the open connections to an SFTP server with no reply. In three such windows the call ended with 700101 after about 120 s, for example 120.17 s and 120.14 s. A next call inside the open time ended with 700109 in 0.02 s, and a next call after the open time went through on a new connection. The merge appended once.

We made an SFTP server give no answer for 5 minutes while a flow wrote one file per second through one connection, with the defaults. The breaker opened 31 s after the server went silent. Seven calls that already waited for a connection still tried the server and ended with 700101 between 61 s and 67 s. From 93 s on one call at a time tried the server, one trial every 32 s that ended at the connect timeout of 30 s. 259 other calls ended with 700109 in a median of 30 ms. The first write passed 0.7 s after the server answered again. Every write that answered success had its file, and no file was written twice. A second flow on a second connection wrote all of its 540 files with no delay.

In the first minute of that run up to 19 calls were open at the same time, 8 on a connection and 11 in the wait for a free one, and 19 calls ended with 700110 after `maxWaitTime`, because the pool was in use.

## Where to go next

The how to guide [handle a target outage]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-how-to-handle-target-outage/) gives the steps for the breaker settings and the fault sequence. The [connector reference]({{base_path}}/reference/connectors/file-connector/7.x/file-connector-config/) lists the fields of the breaker and the pool in its section on the fields common to all connection types, and the codes in its section Errors. The section Actions after processing of the [reference]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-reference/) has `transport.vfs.FailOnErrorCode` and the actions after failure. The [observability page]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-use-case-observability/) shows how to read the health of a connection and set alerts. A flow that writes one file to several servers is the [several targets use case]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-use-case-several-targets/).
