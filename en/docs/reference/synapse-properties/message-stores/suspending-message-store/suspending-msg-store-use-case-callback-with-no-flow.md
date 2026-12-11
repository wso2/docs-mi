# A callback with no flow, or a second callback

A callback can come for a key that no flow waits for. The flow has already timed out, or it was lost with its node, or the backend sent the callback twice, or the key is wrong. On WSO2 Integrator: MI such a callback is not dropped in silence. It is kept for the grace period, and then the not found sequence of the store runs once, with the key and the reason. In our test the sequence ran 2.2 s after the callback with a grace period of 2 s.

<img src="{{base_path}}/assets/img/reference/suspending-message-store/suspend-store-not-found.png" title="A callback with no flow is written as one entry, every node polls, and after the grace period one node deletes the entry and runs the not found sequence once" width="800" alt="A callback with no flow is written as one entry, every node polls, and after the grace period one node deletes the entry and runs the not found sequence once"/>

## What happens

With registry database.

1. The callback reaches a node. No flow with that key is parked on it.
2. The node writes the callback as one entry to the shared table and answers the sender with success as soon as the entry is written.
3. Every node reads the open entries each poll interval. No node holds a flow for the key.
4. Each node waits until it has itself seen the entry open for the grace period. The grace period is the parameter `grace` of the store: how long a callback that no flow has taken is kept.
5. Then one node deletes the entry and runs `onNotFound.sequence` once. It is not always the node that took the callback.

The same holds for a second callback for a flow that has already continued.

The not found sequence runs on a new message, not on the message of the callback flow. It has no client to answer. The message has the payload and the transport headers of the callback, the key under the correlation property, the store name in `SUSPEND_STORE` and the reason in `SUSPEND_REASON`. A property or a variable of the callback flow is not there. Put a value that the sequence needs, for example the id of the transaction, in the payload or in a header of the callback before the store.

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

The store `PENDING_REQUESTS` names the sequence and the grace period.

```xml
<parameter name="onNotFound.sequence">CallbackNotFoundSeq</parameter>
<parameter name="grace">5000</parameter>
```

The not found sequence of the sample, CallbackNotFoundSeq, logs the key, the reason and the store.

Every node has the datasource of the table and the section `[suspend_store]` in `<MI_HOME>/conf/deployment.toml`. [Set up the table and the datasource]({{base_path}}/reference/synapse-properties/message-stores/suspending-message-store/suspending-msg-store-how-to-set-up-database/) has the steps.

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

On one machine the two nodes need different ports. Leave node1 as it is, it listens on 8290. On node2 set the offset to 11, it then listens on 8291.

```toml
[server]
hostname = "localhost"
offset = 11
```

Build the CAR of the project, copy it to both nodes and start them.

```bash
cp <YOUR_CAR_FILE> <MI_HOME>/repository/deployment/server/carbonapps/
```

Send a callback with a key that no request used, to node2.

```bash
curl -i -X POST http://localhost:8291/sample/callback \
  -H 'Content-Type: application/json' -H 'X-Correlation-Id: nobody-1' \
  -d '{"status":"COMPLETED"}'
```

## What the sender of the callback gets

The callback is answered with `{"ack":true}`. After the grace period of 5 s one of the two nodes, not always the one that was called, logs these two lines. The second line is the log mediator of CallbackNotFoundSeq.

```text
Suspending store [PENDING_REQUESTS] no parked flow for key [nobody-1], reason EXPIRED_EVENT, running CallbackNotFoundSeq
CALLBACK_WITH_NO_FLOW = nobody-1, REASON = EXPIRED_EVENT, STORE = PENDING_REQUESTS
```

The table is empty again after it.

## The reasons in SUSPEND_REASON

| <span style="display:inline-block;min-width:125px">Reason</span> | When |
| --- | --- |
| `EXPIRED_EVENT` | No flow took the callback within the grace period. With registry database this is the only reason. |
| `DUPLICATE` | Registry none only. The flow of the key is being taken at that moment, or a callback for the key is already kept. |
| `NOT_FOUND` | Registry none only. The node already keeps as many callbacks with no flow as `max.entries` allows. |
| `STORE_GONE` | Registry none only. The store was destroyed while it kept the callback in memory. |

With registry none there is no table. A callback that finds no flow is kept in the memory of its node for the grace period, and a flow that parks in that time takes it.

## What to do

1. Do not expect an error status for such a callback. It is answered with success. Handle it in the not found sequence.
2. Record the transaction in the not found sequence for your own reconciliation. The store does not start a transaction again.
3. Expect one resume and one `EXPIRED_EVENT` for the same key in one case. A callback that was refused after the write wait can still have been written, and the flow continues from it. The same callback sent again then finds no flow. That is not an error, see [the limit on a refused callback]({{base_path}}/reference/synapse-properties/message-stores/suspending-message-store/suspending-msg-store-operations-guide/#a-refused-callback-can-still-have-been-written).

## What to keep in mind

1. A longer grace period has a price. The not found sequence of a callback with no flow runs later, and such entries stay longer in the table. The entries of such callbacks are the rate of callbacks with no flow times the grace period.
2. A node removes an entry that names a store it does not have with registry database 10 minutes after it first saw it, with a warning line and no sequence, also when another node has the store. So all nodes that share the table must deploy the same stores, or the grace period must stay below 10 minutes.
3. When the result of the delete of step 5 is not known, no sequence runs, and the entry can be gone all the same. A failed write leaves the line of the writer, and a late commit leaves no line. See [the limit on a removal with a result that is not known]({{base_path}}/reference/synapse-properties/message-stores/suspending-message-store/suspending-msg-store-operations-guide/#a-removal-with-a-result-that-is-not-known-runs-no-not-found-sequence).

## The parameters that matter

| <span style="display:inline-block;min-width:165px">Parameter</span> | Use |
| --- | --- |
| `grace` | how long a callback that no flow has taken is kept. After it the not found sequence runs |
| `onNotFound.sequence` | runs once, on a new message with the payload and the headers of a callback that no flow took |

## The log lines

One INFO line for each callback that ends this way.

```text
Suspending store [<store>] no parked flow for key [<key>], reason <reason>, running <sequence>
```

## The result on the test bench

In our test the not found sequence ran 2.2 s after the callback, with a grace period of 2 s. Our function tests on three nodes included two callbacks for one flow and 2000 callbacks with no flow, and they passed. In the four load runs on three nodes no callback of a waiting flow ended in the not found sequence.
