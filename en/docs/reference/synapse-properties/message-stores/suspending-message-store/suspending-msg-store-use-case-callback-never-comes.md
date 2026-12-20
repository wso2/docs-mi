# A callback that never comes

The backend accepted the request and then sends no callback. A parked flow does not wait without an end. When the timeout of the store passes, the timeout sequence runs on the parked message and decides what the client gets. With the sample of the quick start on WSO2 Micro Integrator the client got status 504 after the timeout of 30 s and up to 3 s more.

<a href="{{base_path}}/assets/img/reference/suspending-message-store/suspend-store-outcomes.png"><img src="{{base_path}}/assets/img/reference/suspending-message-store/suspend-store-outcomes.png" title="A parked flow ends by a resume, by its timeout or by the destroy of its store, in exactly one of the three ways" width="800" alt="A parked flow ends by a resume, by its timeout or by the destroy of its store, in exactly one of the three ways"/></a>

## What happens

1. The flow parks. The parameter `timeout` of the store says how many milliseconds it may stay parked.
2. The store looks for timeouts at a fixed interval. The interval is a tenth of the timeout, at least 500 ms and at most 5 s.
3. At the first look after the timeout the store runs `onTimeout.sequence` on the parked message. So the sequence runs up to one interval after the timeout.
4. The sequence answers the client. It is an outcome sequence: a sequence that the store runs when a wait does not end by a resume.
5. A callback that comes after that finds no flow. It is answered with success and ends in the not found sequence, see [a callback with no flow]({{base_path}}/reference/synapse-properties/message-stores/suspending-message-store/suspending-msg-store-use-case-callback-with-no-flow/).

A timeout means that the result of the backend is not known. It does not mean that the transaction failed. The timeout sequence must not report the transaction as failed and must not start it again.

## The artifacts

The sample of the [quick start]({{base_path}}/reference/synapse-properties/message-stores/suspending-message-store/suspending-msg-store-quick-start/) on a node with the shared table, as we ran it. Its stand in for the backend never sends a callback. So a request ends this way when nobody sends the callback by hand.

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

The store `PENDING_REQUESTS` names the timeout sequence.

```xml
<parameter name="timeout">30000</parameter>
<parameter name="onTimeout.sequence">PendingTimeoutSeq</parameter>
```

The timeout sequence of the sample, PendingTimeoutSeq, answers 504 with the key.

The node has the datasource of the table and the section `[suspend_store]` in `<MI_HOME>/conf/deployment.toml`. [Set up the table and the datasource]({{base_path}}/reference/synapse-properties/message-stores/suspending-message-store/suspending-msg-store-how-to-set-up-database/) has the steps.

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

Build the CAR of the project, copy it to the node and start the node. The endpoint of the sample calls `http://localhost:8290/sample/core`, which is this same node.

```bash
cp <YOUR_CAR_FILE> <MI_HOME>/repository/deployment/server/carbonapps/
```

Send one request and no callback.

```bash
curl -i -X POST http://localhost:8290/sample/orders \
  -H 'Content-Type: application/json' -H 'X-Correlation-Id: timeout-1' \
  -d '{"order":"C-1"}'
```

## What the client gets

After the timeout of 30 s, and up to 3 s more for the next look of the store, the client gets status 504 with this body. That answer comes from PendingTimeoutSeq.

```text
{"error":"TIMEOUT","key":"timeout-1"}
```

The node logs one line for the flow.

```text
Suspending store [PENDING_REQUESTS] timed out key [timeout-1] after 30000 ms, running PendingTimeoutSeq
```

## What to do

1. Give the client, or the load balancer in front of the nodes, a timeout of its own. After an outage of a backend many parked flows reach their timeout together, and a client can then wait far longer than the timeout of the store. Do not take the timeout of the store as the longest wait of a client.
2. Treat a timeout as a result that is not known. The timeout sequence must not report the transaction as failed and must not start it again.
3. Keep the timeout of the store below the socket timeout of the transport and below the timeout of the client.

The operations guide has the details of [many timeouts at the same time]({{base_path}}/reference/synapse-properties/message-stores/suspending-message-store/suspending-msg-store-operations-guide/#many-timeouts-at-the-same-time).

## The parameters that matter

| Parameter | Use |
| --- | --- |
| `timeout` | milliseconds a flow may stay parked. It has to be below the socket timeout of the transport and below the timeout of the client |
| `onTimeout.sequence` | runs on the parked message when the timeout passes. It decides what the client gets |
| `onDestroy.sequence` | runs on every parked message when the store is destroyed. When it is left out, `onTimeout.sequence` runs |

## The log lines

One INFO line for each flow that times out.

```text
Suspending store [<store>] timed out key [<key>] after <n> ms, running <sequence>
```

When the timeout sequence is not deployed, the store answers the client with 503 and no body and writes this WARN line.

```text
Suspending store [<store>] timed out key [<key>], no outcome sequence deployed, answering 503
```

When the timeout sequence throws an error, the node writes this ERROR line. Correct the sequence.

```text
Suspending store [<store>] outcome sequence [<sequence>] failed for key [<key>]
```

## The result on the test bench

With the sample, a request with no callback was answered after the timeout of 30 s, and up to 3 s more for the next look of the store. The client got status 504 with `{"error":"TIMEOUT","key":"..."}`. The node logged one line that starts with `Suspending store [PENDING_REQUESTS] timed out key`.

Many timeouts at the same time are answered slowly. At each look the store starts the timeout sequence only for as many flows as the worker pool has free permits, 100 in all when the pool is not set, and it leaves the rest for the next look. In our test 5000 flows with a timeout of 60 s reached their timeout within the same 10 s. The node ran the timeout sequence for 24 to 57 of them a second, and the timeout sequence of the last one ran about 105 s after its timeout was due. The clients of that test had closed their connections before, so the test shows the delay and no answer.
