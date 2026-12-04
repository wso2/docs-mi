# Read the health and set alerts

At the end of this guide you read the health of a file inbound endpoint and of a connection in the log, in the management API and in Prometheus, you have alerts on the signs that need a person, and you have seen one alert fire on a test server.

## Steps

1. Read the log. Each health line of an endpoint starts with `[inbound:<name>]`, and each health line of a connection with `[connection:<name>]`. The breaker lines of a connection come from the logger `org.wso2.integration.connector.core.pool.CircuitBreaker` and do not name the connection. A change to DOWN is logged as an ERROR, and a change to DEGRADED as a WARN. The line carries the whole health block. A change back to OK, to PAUSED or to BREAKER_OPEN is logged at DEBUG.

2. Call the management API with an admin user. [Working with the management API]({{base_path}}/observe-and-manage/working-with-management-api/) explains the login. The port is 9164 on a default server. The health block of a file endpoint and the list `connections` come with the update level that carries this work.

    ```bash
    TOKEN=$(curl -sk -u admin:admin https://localhost:9164/management/login \
      | sed -n 's/.*"AccessToken"[[:space:]]*:[[:space:]]*"\([^"]*\)".*/\1/p')
    curl -sk -H "Authorization: Bearer $TOKEN" https://localhost:9164/management/inbound-endpoints
    curl -sk -H "Authorization: Bearer $TOKEN" \
      'https://localhost:9164/management/inbound-endpoints?inboundEndpointName=OrdersIn'
    curl -sk -H "Authorization: Bearer $TOKEN" https://localhost:9164/management/connectors
    ```

    The first call gives the status word of each endpoint. The second gives the status word and the health block of one endpoint. The third gives, in the entry of the file connector, a list `connections` with the name, the status word and the health block of each connection. This is the health block of an endpoint whose poll made no progress, as the server returned it in our run.

    ```json
    {
      "failStatesFlagged": 0,
      "breakerState": "CLOSED",
      "lateThreads": 0,
      "lastError": {},
      "locksTakenOver": 0,
      "filesFailed": 0,
      "stateWritesPending": 0,
      "flags": {},
      "inferredMoves": 0,
      "failStatesPending": 0,
      "stateWritesFlagged": 0,
      "lastSuccess": 1795933707819,
      "locksHeldLong": 0,
      "transportFaults": 0,
      "filesDone": 1,
      "openSessions": 0,
      "state": "DOWN",
      "lockContention": 0,
      "status": "failed"
    }
    ```

    The status word is active for OK, degraded for DEGRADED, failed for DOWN, breaker_open for BREAKER_OPEN and paused for PAUSED. The [operations page]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-operations/) explains each state and the main keys.

3. Scrape the metrics of the server as [setting up Grafana based observability on a VM]({{base_path}}/observe-and-manage/setting-up-cloud-native-observability-on-a-vm/) shows. On every update level each endpoint and each connection has the gauge `wso2_integration_service_up`. Its labels are `service_name`, the name of the endpoint or the connection, and `service_type`, `file-inbound` or `file-connection`. The gauge is 0 while the state is DOWN or BREAKER_OPEN. In every other state, PAUSED included, it is above 0. It then holds the time in seconds at which the service last turned up, not 1. So an alert tests for 0. The update level that carries this work adds `wso2_integration_file_state` and the other metrics of the operations page.

4. Set the alerts. Alert on the gauge when it is 0.

    ```text
    wso2_integration_service_up{service_type=~"file-inbound|file-connection"} == 0
    ```

    An endpoint shows DOWN after no progress for 180 s, or for 3 poll intervals when the interval is above 60 s. A flow that waits longer than that on one file, with no byte read from the source, shows DOWN from then until the file ends, also when the flow is healthy. So alert on the gauge at 0, or on DOWN, only when it lasts longer than the longest time of one file of that flow, for example with a `for:` clause in the alert rule.

    The gauge of a connection stays 0 until the next call works. The connector sends no call of its own, so with no traffic the alert stays on after the server is back.

    In the log, alert on each change to DOWN and on the warnings of the table of log lines to grep on the operations page. Some of them come while the state stays OK, so only an alert on the line shows them. One is the fail record warning that comes again and again for one file. Put an alert on the warning of a lock that another party took over too. It means that a file was probably processed twice. A connection whose server refuses at once shows BREAKER_OPEN nearly all the time, and no line `Health changed to DOWN` comes for it. For a connection alert on the gauge and on the warning `Circuit breaker tripped after`. For a flow with such slow files the line also comes for a healthy file.

5. Test the alert on a test server. The sequence below holds any file whose name starts with `hold` for 240 s, the way a backend call that hangs would. Deploy the three artifacts in one CApp, and create the folders `in` and `failed` under `/data/orders`.

    ```xml
    <inboundEndpoint xmlns="http://ws.apache.org/ns/synapse" name="OrdersIn" sequence="OrdersProcess" onError="OrdersError" suspend="false" class="org.wso2.carbon.inbound.vfs.VFSConsumer">
        <parameters>
            <parameter name="interval">5000</parameter>
            <parameter name="transport.vfs.FileURI">file:///data/orders/in</parameter>
            <parameter name="transport.vfs.ContentType">application/octet-stream</parameter>
            <parameter name="transport.vfs.ActionAfterProcess">DELETE</parameter>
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
    | `transport.vfs.ContentType` | `application/octet-stream` | The content type that picks the message builder. With this binary type any file can be taken. |
    | `transport.vfs.ActionAfterProcess` | DELETE | After a good flow the file is deleted. This is the default. |
    | `transport.vfs.ActionAfterFailure`, `transport.vfs.MoveAfterFailure` | MOVE, `failed` | After a failed flow the file moves to `failed`. The default is DELETE, and it removes a failed file. |
    | `transport.vfs.FailOnErrorCode` | true | A flow that ends with an error code on the message fails the file, also when the fault sequence handled the fault. The default is false. |

    ```xml
    <sequence xmlns="http://ws.apache.org/ns/synapse" name="OrdersProcess">
        <log level="custom">
            <property name="orders" value="file received"/>
            <property name="file" expression="get-property('transport','FILE_NAME')"/>
        </log>
        <filter source="get-property('transport','FILE_NAME')" regex="hold.*">
            <then>
                <script language="js">java.lang.Thread.sleep(240000);</script>
                <log level="custom">
                    <property name="orders" value="hold ended"/>
                </log>
            </then>
        </filter>
        <drop/>
    </sequence>
    ```

    ```xml
    <sequence xmlns="http://ws.apache.org/ns/synapse" name="OrdersError">
        <log level="custom">
            <property name="orders" value="flow failed"/>
            <property name="file" expression="get-property('transport','FILE_NAME')"/>
            <property name="ERROR_CODE" expression="get-property('ERROR_CODE')"/>
            <property name="ERROR_MESSAGE" expression="get-property('ERROR_MESSAGE')"/>
        </log>
        <drop/>
    </sequence>
    ```

## Verify

Drop `order-1.txt` into `/data/orders/in`. The file is processed and deleted, and the endpoint shows status active.

Drop `hold-1.txt`. The poll makes no progress, and no error comes. When a poll makes no progress for 180 s or for 3 poll intervals, whichever is longer, the state goes to DOWN. In our run the line came 185 s after the last success.

```
[inbound:OrdersIn] Health changed to DOWN.
```

The management API then shows status failed, the gauge `wso2_integration_service_up` of the endpoint is 0, and `wso2_integration_file_state` with the state DOWN is 1. The time of the last success stays in the gauge `wso2_integration_file_last_success_seconds`. When the hold ends and the file is done, the state comes back to OK. In our run that was 60 s after the DOWN. The gauge leaves 0, and the API shows status active again. The gauge is 0 for about 50 to 60 s in this test, so an alert rule fires only with no `for:` clause or a shorter one.

## Undo

Undeploy the test CApp and remove the folders. Reading the log, the API and the metrics changes nothing.

## Where to go next

The [use case on observability]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-use-case-observability/) shows the health of a flow in one place, and the [use case of a poller that hangs]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-use-case-hanging-poller/) has the measured case behind the test. The [operations page]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-operations/) has the health states, the keys, the metrics and the table of log lines to grep, with what to do for each.
