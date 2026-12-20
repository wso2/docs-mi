# A callback that reaches another node

On more than one node of WSO2 Micro Integrator the backend cannot know which node holds the flow of its callback. With a store that has registry set to database it does not have to know. Any node takes the callback, and the node that holds the flow continues it once. In our test three nodes answered 1200 requests a second for 150 s with two of three callbacks on another node, and the database ran 82 commits a second.

<a href="{{base_path}}/assets/img/reference/suspending-message-store/suspend-store-other-node.png"><img src="{{base_path}}/assets/img/reference/suspending-message-store/suspend-store-other-node.png" title="The callback reaches node 2, node 2 writes one entry to the shared table, node 1 polls the table, deletes the entry and continues its flow" width="800" alt="The callback reaches node 2, node 2 writes one entry to the shared table, node 1 polls the table, deletes the entry and continues its flow"/></a>

## The shape

The nodes share one database table, `SUSPEND_CALLBACK_TABLE`. They share nothing else, and they do not have to be clustered for it. The callback flow reads the key and looks for it on its own node first.

1. The flow is parked on this node. The node takes it in memory and continues it at once with the payload of the callback. No statement runs.
2. The flow is not on this node. The node writes the callback as one entry to the table and waits for the commit, at most the write wait. The write wait is the key `write_wait`, 2000 ms by default. Then the callback flow goes on and answers its caller. Every node that uses the table reads its open entries each poll interval. The poll interval is the key `poll_interval`, 200 ms by default. The node that holds the flow deletes the entry and continues the flow with its content. The delete decides between nodes, so one entry continues one flow once.
3. No node holds the flow. Each node waits until it has itself seen the entry open for the grace period. Then one node deletes it and runs the not found sequence of the store once, see [a callback with no flow]({{base_path}}/reference/synapse-properties/message-stores/suspending-message-store/suspending-msg-store-use-case-callback-with-no-flow/).
4. The entry cannot be written within the write wait, or the write fails. The callback is refused through the fault sequence of the callback flow. The store never answers with success for a callback it did not keep.

A suspend runs no statement. A parked flow has no row. The parked message is never in the database, it stays in the memory of its node. With no callback on its way the table is empty.

One writer thread for each node commits the statements of all callers that wait in one transaction. So the number of commits does not grow with the rate.

## The artifacts

The sample of the [quick start]({{base_path}}/reference/synapse-properties/message-stores/suspending-message-store/suspending-msg-store-quick-start/) on two nodes, node1 on port 8290 and node2 on port 8291, as we ran it.

=== "API"
    ```xml
    <api xmlns="http://ws.apache.org/ns/synapse" name="SuspendResumeSampleApi" context="/sample">
        <resource methods="POST" uri-template="/orders" faultSequence="SampleFaultSeq">
            <inSequence>
                <property name="CORRELATION_ID" expression="$trp:X-Correlation-Id"/>
                <filter source="boolean($ctx:CORRELATION_ID)" regex="false">
                    <then>
                        <property name="CORRELATION_ID" expression="get-property('MessageID')"/>
                    </then>
                    <else/>
                </filter>
                <header name="X-Correlation-Id" scope="transport" expression="$ctx:CORRELATION_ID"/>
                <call>
                    <endpoint key="CoreSystemEndpoint"/>
                </call>
                <store messageStore="PENDING_REQUESTS"/>
                <payloadFactory media-type="json">
                    <format>{"key":"$1","result":$2}</format>
                    <args>
                        <arg evaluator="xml" expression="$ctx:CORRELATION_ID"/>
                        <arg evaluator="json" expression="$"/>
                    </args>
                </payloadFactory>
                <respond/>
            </inSequence>
        </resource>
        <resource methods="POST" uri-template="/callback" faultSequence="SampleFaultSeq">
            <inSequence>
                <property name="CORRELATION_ID" expression="$trp:X-Correlation-Id"/>
                <store messageStore="PENDING_REQUESTS" action="resume"/>
                <payloadFactory media-type="json">
                    <format>{"ack":true}</format>
                    <args/>
                </payloadFactory>
                <respond/>
            </inSequence>
        </resource>
        <resource methods="POST" uri-template="/local/orders" faultSequence="SampleFaultSeq">
            <inSequence>
                <property name="CORRELATION_ID" expression="$trp:X-Correlation-Id"/>
                <filter source="boolean($ctx:CORRELATION_ID)" regex="false">
                    <then>
                        <property name="CORRELATION_ID" expression="get-property('MessageID')"/>
                    </then>
                    <else/>
                </filter>
                <header name="X-Correlation-Id" scope="transport" expression="$ctx:CORRELATION_ID"/>
                <call>
                    <endpoint key="CoreSystemEndpoint"/>
                </call>
                <store messageStore="PENDING_REQUESTS_LOCAL"/>
                <payloadFactory media-type="json">
                    <format>{"key":"$1","result":$2}</format>
                    <args>
                        <arg evaluator="xml" expression="$ctx:CORRELATION_ID"/>
                        <arg evaluator="json" expression="$"/>
                    </args>
                </payloadFactory>
                <respond/>
            </inSequence>
        </resource>
        <resource methods="POST" uri-template="/local/callback" faultSequence="SampleFaultSeq">
            <inSequence>
                <property name="CORRELATION_ID" expression="$trp:X-Correlation-Id"/>
                <store messageStore="PENDING_REQUESTS_LOCAL" action="resume"/>
                <payloadFactory media-type="json">
                    <format>{"ack":true}</format>
                    <args/>
                </payloadFactory>
                <respond/>
            </inSequence>
        </resource>
        <resource methods="POST" uri-template="/core" faultSequence="SampleFaultSeq">
            <inSequence>
                <payloadFactory media-type="json">
                    <format>{"accepted":true}</format>
                    <args/>
                </payloadFactory>
                <property name="HTTP_SC" value="202" scope="axis2"/>
                <respond/>
            </inSequence>
        </resource>
    </api>
    ```
=== "Message stores"
    ```xml
    <messageStore xmlns="http://ws.apache.org/ns/synapse" name="PENDING_REQUESTS" class="org.apache.synapse.message.store.impl.suspend.SuspendMessageStore">
        <parameter name="correlation.property">CORRELATION_ID</parameter>
        <parameter name="timeout">30000</parameter>
        <parameter name="onTimeout.sequence">PendingTimeoutSeq</parameter>
        <parameter name="onNotFound.sequence">CallbackNotFoundSeq</parameter>
        <parameter name="onDestroy.sequence">PendingDestroySeq</parameter>
        <parameter name="max.entries">1000</parameter>
        <parameter name="grace">5000</parameter>
        <parameter name="headers">keep</parameter>
        <parameter name="registry">database</parameter>
    </messageStore>
    ```
    ```xml
    <messageStore xmlns="http://ws.apache.org/ns/synapse" name="PENDING_REQUESTS_LOCAL" class="org.apache.synapse.message.store.impl.suspend.SuspendMessageStore">
        <parameter name="correlation.property">CORRELATION_ID</parameter>
        <parameter name="timeout">30000</parameter>
        <parameter name="onTimeout.sequence">PendingTimeoutSeq</parameter>
        <parameter name="onNotFound.sequence">CallbackNotFoundSeq</parameter>
        <parameter name="onDestroy.sequence">PendingDestroySeq</parameter>
        <parameter name="max.entries">1000</parameter>
        <parameter name="grace">5000</parameter>
        <parameter name="headers">keep</parameter>
        <parameter name="registry">none</parameter>
    </messageStore>
    ```
=== "Timeout sequence"
    ```xml
    <sequence xmlns="http://ws.apache.org/ns/synapse" name="PendingTimeoutSeq">
        <payloadFactory media-type="json">
            <format>{"error":"TIMEOUT","key":"$1"}</format>
            <args>
                <arg evaluator="xml" expression="$ctx:CORRELATION_ID"/>
            </args>
        </payloadFactory>
        <property name="HTTP_SC" value="504" scope="axis2"/>
        <respond/>
    </sequence>
    ```
=== "Destroy sequence"
    ```xml
    <sequence xmlns="http://ws.apache.org/ns/synapse" name="PendingDestroySeq">
        <payloadFactory media-type="json">
            <format>{"error":"DESTROYED","key":"$1"}</format>
            <args>
                <arg evaluator="xml" expression="$ctx:CORRELATION_ID"/>
            </args>
        </payloadFactory>
        <property name="HTTP_SC" value="503" scope="axis2"/>
        <respond/>
    </sequence>
    ```
=== "Not found sequence"
    ```xml
    <sequence xmlns="http://ws.apache.org/ns/synapse" name="CallbackNotFoundSeq">
        <log level="custom">
            <property name="CALLBACK_WITH_NO_FLOW" expression="$ctx:CORRELATION_ID"/>
            <property name="REASON" expression="$ctx:SUSPEND_REASON"/>
            <property name="STORE" expression="$ctx:SUSPEND_STORE"/>
        </log>
    </sequence>
    ```
=== "Fault sequence"
    ```xml
    <sequence xmlns="http://ws.apache.org/ns/synapse" name="SampleFaultSeq">
        <filter source="boolean($axis2:HTTP_SC)" regex="false">
            <then>
                <property name="HTTP_SC" value="500" scope="axis2"/>
            </then>
            <else/>
        </filter>
        <payloadFactory media-type="json">
            <format>{"error":"FAULT","key":"$1","message":"$2"}</format>
            <args>
                <arg evaluator="xml" expression="$ctx:CORRELATION_ID"/>
                <arg evaluator="xml" expression="$ctx:ERROR_MESSAGE"/>
            </args>
        </payloadFactory>
        <respond/>
    </sequence>
    ```
=== "Endpoint"
    ```xml
    <endpoint xmlns="http://ws.apache.org/ns/synapse" name="CoreSystemEndpoint">
        <address uri="http://localhost:8290/sample/core">
            <timeout>
                <duration>10000</duration>
                <responseAction>fault</responseAction>
            </timeout>
            <suspendOnFailure>
                <errorCodes>-1</errorCodes>
                <initialDuration>0</initialDuration>
                <progressionFactor>1.0</progressionFactor>
                <maximumDuration>0</maximumDuration>
            </suspendOnFailure>
            <markForSuspension>
                <errorCodes>-1</errorCodes>
            </markForSuspension>
        </address>
    </endpoint>
    ```

The store `PENDING_REQUESTS` has `registry` set to `database`.

```xml
<parameter name="registry">database</parameter>
```

Every node has the datasource of the table and the section `[suspend_store]` in `<MI_HOME>/conf/deployment.toml`. [Set up the table and the datasource]({{base_path}}/reference/synapse-properties/message-stores/suspending-message-store/suspending-msg-store-how-to-set-up-database/) has the steps and the script for each database.

```toml
[[datasource]]
id = "SUSPEND_STORE_DB"
url = "jdbc:mysql://<DB_HOST>:3306/<DB_NAME>?rewriteBatchedStatements=true"
username = "<DB_USER>"
password = "<DB_PASSWORD>"
driver = "com.mysql.cj.jdbc.Driver"
pool_options.maxActive = 50
pool_options.maxWait = 60000
pool_options.testOnBorrow = true

[suspend_store]
datasource = "SUSPEND_STORE_DB"
```

On one machine the two nodes need different ports. An untouched installation listens for HTTP on port 8290. Leave node1 as it is. On node2 set the offset to 11, it then listens on 8291.

```toml
[server]
hostname = "localhost"
offset = 11
```

[Run the store on more than one node]({{base_path}}/reference/synapse-properties/message-stores/suspending-message-store/suspending-msg-store-how-to-run-more-than-one-node/) has the steps.

Build the CAR of the project, copy it to both nodes and start them. The endpoint of the sample calls `http://localhost:8290/sample/core`. That is node1, so node1 is the stand in for the backend of both nodes and has to run.

```bash
cp <YOUR_CAR_FILE> <MI_HOME>/repository/deployment/server/carbonapps/
```

Use a new key. A key is never used again.

Terminal 1, the request to node1.

```bash
curl -i -X POST http://localhost:8290/sample/orders \
  -H 'Content-Type: application/json' -H 'X-Correlation-Id: cross-1' \
  -d '{"order":"B-1"}'
```

Terminal 2, the callback to node2.

```bash
curl -i -X POST http://localhost:8291/sample/callback \
  -H 'Content-Type: application/json' -H 'X-Correlation-Id: cross-1' \
  -d '{"status":"COMPLETED","reference":"R-B1"}'
```

## What the client gets

Node2 does not hold the flow. It writes the callback as one entry to the table and answers `{"ack":true}` when the entry is committed. Node1 reads the open entries every 200 ms, deletes the entry and continues its flow. Terminal 1 gets status 200 with the payload of the callback:

```text
{"key":"cross-1","result":{"status":"COMPLETED","reference":"R-B1"}}
```

With this sample the client had its answer 171 ms after the callback was sent in one run, and 358 ms in another run, which had other work on the machine. The table is empty again after it.

```sql
SELECT COUNT(*) FROM SUSPEND_CALLBACK_TABLE;
-- 0
```

## What it costs

A flow whose callback reaches its own node costs no statement. A flow whose callback reaches another node costs one insert, one read and one delete. With no routing and an even spread over x nodes, x minus 1 out of x callbacks reach another node. A node holds at most two connections to the database, one for its writer and one for its poll. A callback on another node holds its transport thread until its entry is committed, at most the write wait.

## What to keep in mind

1. The grace period has a lower bound. A callback that its node takes later than the grace period can be lost, because another node may have removed the entry by then. Start with a grace period of 5000 ms, see [the limit on the grace period]({{base_path}}/reference/synapse-properties/message-stores/suspending-message-store/suspending-msg-store-operations-guide/#the-grace-period-has-a-lower-bound).
2. While two flows wait with the same key, the second is refused on the same node. On two nodes it is not seen: the first callback continues one of the two and the other ends by its timeout. So the key must be new for every wait.
3. A parked flow is lost with its node. A callback for such a flow is still accepted by another node, and its not found sequence runs after the grace period.
4. With registry none on several nodes, a callback that reaches the wrong node is lost. Only registry database has the table for it.
5. A callback that is refused should be sent again by its sender, see [a database outage]({{base_path}}/reference/synapse-properties/message-stores/suspending-message-store/suspending-msg-store-use-case-database-outage/).

## The log lines

Neither node writes a log line for this at the normal level. A resume through the table writes no line at all. When the database side is on, each node logs this line at its start:

```text
Suspend store services registered in group [default], poll interval 200 ms, write wait 2000 ms
```

## The result on the test bench

Three nodes. The requests go to the three nodes in turn. The backend of the test sends each callback after 2 s, to the three nodes in turn, so two of three callbacks reach another node and go through the table.

| Requests a second | Length of the run | Requests, all answered | Time the store adds, median | Time the store adds, 99th percentile | Commits a second | Rows for each commit | Oldest entry in the table, 99th percentile and highest |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 200 | 180 s | 36000 | 157 ms | 364 ms | 91 | 2.9 | 374 ms and 713 ms |
| 300 | 180 s | 54000 | 156 ms | 363 ms | 100 | 4.0 | 376 ms and 407 ms |
| 600 | 180 s | 108000 | 168 ms | 378 ms | 96 | 8.2 | 398 ms and 755 ms |
| 1200 | 150 s | 180000 | 279 ms | 733 ms | 82 | 19 | 886 ms and 1486 ms |

The time the store adds is the time of the client minus the 2 s of the callback, over all flows, those through the table and those on the node of the flow together. A row is one entry written or one entry deleted. The commits stay near 100 a second while the rate grows six times, because the writer puts more rows into each commit. The [performance page]({{base_path}}/reference/synapse-properties/message-stores/suspending-message-store/suspending-msg-store-performance/) has the conditions and the chart. Everything ran on one laptop class machine, so the numbers are not a rate for a server.

Three smaller tests.

1. On our test nodes with an empty table the client had its answer 103 to 270 ms after the callback was sent, in ten flows one after the other, 106 ms at the median.
2. Twenty callbacks at the same instant on another node were forty statements in three commits in one run and in four commits in another.
3. Fifty flows with the callback on the node of the flow ran no insert, no delete and no commit.
