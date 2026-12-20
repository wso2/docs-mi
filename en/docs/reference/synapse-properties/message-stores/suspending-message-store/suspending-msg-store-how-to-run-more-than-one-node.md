# Run the store on more than one node

At the end of this guide two or more nodes of WSO2 Micro Integrator run the same suspending message store, a request parks on one node, and its callback is taken on any node.

<a href="{{base_path}}/assets/img/reference/suspending-message-store/suspend-store-other-node.png"><img src="{{base_path}}/assets/img/reference/suspending-message-store/suspend-store-other-node.png" title="The callback reaches node 2, node 2 writes one entry to the shared table, node 1 polls the table, deletes the entry and continues its flow" width="800" alt="The callback reaches node 2, node 2 writes one entry to the shared table, node 1 polls the table, deletes the entry and continues its flow"/></a>

The nodes do not have to be clustered. They are individual nodes, connected only through the table of the store. A callback is matched by the store name and the correlation key on every node that uses that table. So all nodes that use one table must deploy the same stores.

## Steps

1. Create the table once and add the datasource and the section `[suspend_store]` to `<MI_HOME>/conf/deployment.toml` on every node. [Set up the table and the datasource]({{base_path}}/reference/synapse-properties/message-stores/suspending-message-store/suspending-msg-store-how-to-set-up-database/) has the steps.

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

2. Keep `max_trigger_payload` the same on all nodes that share the table, because a node sizes its reads from its own value.

3. Set `registry` to `database` in the store.

    ```xml
    <parameter name="registry">database</parameter>
    ```

4. Put the store and the flows that use it in one CAR, and deploy that CAR on every node. The sample of the [quick start]({{base_path}}/reference/synapse-properties/message-stores/suspending-message-store/suspending-msg-store-quick-start/) is such a CAR. These are its artifacts as we ran them. Its store `PENDING_REQUESTS` has registry database.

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

    ```bash
    cp <YOUR_CAR_FILE> <MI_HOME>/repository/deployment/server/carbonapps/
    ```

5. On one machine the nodes need different ports. An untouched installation listens for HTTP on port 8290. Leave node1 as it is. On node2 set the offset to 11, it then listens on 8291.

    ```toml
    [server]
    hostname = "localhost"
    offset = 11
    ```

6. Start the nodes. The endpoint of the sample calls `http://localhost:8290/sample/core`. That is node1, so node1 is the stand in for the backend of both nodes and has to run.

7. Send a request to node1 and its callback to node2, within 30 s. Use a new key. A key is never used again.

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

## Verify

Each node logs this line when it has found the table:

```text
Suspend store services registered in group [default], poll interval 200 ms, write wait 2000 ms
```

Each node logs one line for each store when the CAR is deployed. With the sample:

```text
Suspending store [PENDING_REQUESTS] initialised, registry database, timeout 30000 ms
Suspending store [PENDING_REQUESTS_LOCAL] initialised, registry none, timeout 30000 ms
```

The callback of step 7 gets `{"ack":true}`. The client gets status 200 with the payload of the callback:

```text
{"key":"cross-1","result":{"status":"COMPLETED","reference":"R-B1"}}
```

The table is empty again after it:

```sql
SELECT COUNT(*) FROM SUSPEND_CALLBACK_TABLE;
-- 0
```

[A callback that reaches another node]({{base_path}}/reference/synapse-properties/message-stores/suspending-message-store/suspending-msg-store-use-case-callback-on-another-node/) explains each step of this callback.

## What to keep in mind

1. A node that has the store with registry database and no `datasource` key refuses every suspend on that store, with an ERROR line that says that no datasource is configured for suspending stores.
2. The backend can send a callback to any node. A deployment that routes every callback to the node of its flow needs no table, and its stores can have registry none. With registry none on several nodes, a callback that reaches the wrong node is lost.
3. Each node decides alone about an entry that names a store it does not have with registry database. It removes the entry 10 minutes after it first saw it, with a warning line and no sequence, also when another node has the store. So nodes that share the table must have the same stores. Where they can not, keep the grace period below 10 minutes, see [a node removes an entry for a store it does not have]({{base_path}}/reference/synapse-properties/message-stores/suspending-message-store/suspending-msg-store-operations-guide/#a-node-removes-an-entry-for-a-store-it-does-not-have).
4. Take a node out of the load balancer before you stop it or redeploy the CAR on it, and before a redeploy let its parked flows end, see [stop a node safely]({{base_path}}/reference/synapse-properties/message-stores/suspending-message-store/suspending-msg-store-how-to-stop-node/). With registry none the callbacks of the flows parked on the node must still reach it until those flows have ended.

## Undo

Undeploy the CAR on every node. Flows that are parked at that moment end through the destroy sequence. Then take the section `[suspend_store]` and the datasource out of `deployment.toml`.
