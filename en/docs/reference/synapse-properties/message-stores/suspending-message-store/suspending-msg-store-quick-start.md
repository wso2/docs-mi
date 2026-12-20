# Quick start

In a few minutes one node of WSO2 Micro Integrator takes a request, calls a backend, parks the flow and answers the client when you send the callback. Then you let one request time out. The node needs no database for this page.

<a href="{{base_path}}/assets/img/reference/suspending-message-store/suspend-store-idea.png"><img src="{{base_path}}/assets/img/reference/suspending-message-store/suspend-store-idea.png" title="The client sends a request, the flow calls the backend and parks, the callback comes later, the flow continues and answers the client" width="800" alt="The client sends a request, the flow calls the backend and parks, the callback comes later, the flow continues and answers the client"/></a>

!!! info
    The suspending message store comes with U2 update level 4.4.0.81 of WSO2 Micro Integrator 4.4.0. Update the pack to this level or a later one to use it.

## Before you start

1. WSO2 Micro Integrator 4.4.0 at U2 update level 4.4.0.81 or later. See [Updating WSO2 Micro Integrator]({{base_path}}/install-and-setup/setup/updating-mi/).
2. curl and three terminals, one for the node and two for the commands.

## Step 1, the artifacts

Create an [integration project]({{base_path}}/develop/create-integration-project/) with the artifacts below. They are the artifacts of the sample that we ran step by step on our test nodes.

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

What each artifact is.

| Artifact | What it is |
| --- | --- |
| SuspendResumeSampleApi | The API with the context `/sample` |
| PENDING_REQUESTS_LOCAL | A suspending store with registry set to none, for one node with no database. This page uses it |
| PENDING_REQUESTS | A suspending store with registry set to database, for more than one node. The [second use case]({{base_path}}/reference/synapse-properties/message-stores/suspending-message-store/suspending-msg-store-use-case-callback-on-another-node/) uses it |
| PendingTimeoutSeq | Answers 504 when no callback comes in 30 s |
| PendingDestroySeq | Answers 503 when the store is undeployed or the server stops |
| CallbackNotFoundSeq | Logs a callback that no flow took, with the reason |
| SampleFaultSeq | The fault sequence of the API |
| CoreSystemEndpoint | Points to the stand in for the backend, `http://localhost:8290/sample/core` |

The resources of the API.

| Resource | Role |
| --- | --- |
| `POST /sample/local/orders` | The flow that waits, on PENDING_REQUESTS_LOCAL |
| `POST /sample/local/callback` | The callback flow, on PENDING_REQUESTS_LOCAL |
| `POST /sample/orders` | The flow that waits, on PENDING_REQUESTS |
| `POST /sample/callback` | The callback flow, on PENDING_REQUESTS |
| `POST /sample/core` | A stand in for the backend. It answers 202 at once and sends no callback |

You send the callback yourself with curl, so you can see each step. Both stores have a timeout of 30 s and a grace period of 5 s. These values are for a person who sends the requests by hand. They are not a recommendation.

## Step 2, read the two flows

The flow that waits has one store mediator after the call to the backend. The callback flow has the same store mediator with `action="resume"`.

```xml
<!-- the flow that waits, after the call to the backend -->
<store messageStore="PENDING_REQUESTS_LOCAL"/>

<!-- the callback flow -->
<store messageStore="PENDING_REQUESTS_LOCAL" action="resume"/>
```

Both flows set the property `CORRELATION_ID` before the store. The store definition names that property in `correlation.property`. Its value is the correlation key, the value that names one wait. The sample reads the key from the header `X-Correlation-Id`. The flow that waits takes the message id when the header is absent, and it sends the key to the backend in the same header. A real backend sends the key back with its callback.

The mediators after the first store mediator run when the flow continues. At that moment the message is the payload of the callback. So the payloadFactory mediator after the store builds the answer of the client from the callback.

## Step 3, deploy and start

Build the CAR of the project and copy it to the node. See [Deploy the artifacts]({{base_path}}/develop/deploy-artifacts/) for the ways to build and deploy.

```bash
cp <YOUR_CAR_FILE> <MI_HOME>/repository/deployment/server/carbonapps/
```

Start the node. The command runs in the foreground and holds its terminal.

```bash
<MI_HOME>/bin/micro-integrator.sh
```

The log is `<MI_HOME>/repository/logs/wso2carbon.log`. The node logs one line for each store.

```text
Suspending store [PENDING_REQUESTS] initialised, registry database, timeout 30000 ms
Suspending store [PENDING_REQUESTS_LOCAL] initialised, registry none, timeout 30000 ms
```

An untouched installation listens for HTTP on port 8290. The endpoint of the sample calls `http://localhost:8290/sample/core`, which is this same node.

## Step 4, one request and one callback

Terminal 1, the request. The command does not return, the flow is parked.

```bash
curl -i -X POST http://localhost:8290/sample/local/orders \
  -H 'Content-Type: application/json' -H 'X-Correlation-Id: demo-1' \
  -d '{"order":"A-100"}'
```

Terminal 2, the callback, within 30 s.

```bash
curl -i -X POST http://localhost:8290/sample/local/callback \
  -H 'Content-Type: application/json' -H 'X-Correlation-Id: demo-1' \
  -d '{"status":"COMPLETED","reference":"R-1"}'
```

Terminal 2 gets `{"ack":true}`. Terminal 1 returns at that moment with status 200 and this body:

```text
{"key":"demo-1","result":{"status":"COMPLETED","reference":"R-1"}}
```

The node took the flow in its own memory and continued it with the payload of the callback. No database was used.

!!! note
    The resources `/sample/orders` and `/sample/callback` use the store with registry database. On this node, which has no datasource, they answer with status 500 and the message that no datasource is configured for suspending stores. That is expected. They work on a node with the datasource, see the [second use case]({{base_path}}/reference/synapse-properties/message-stores/suspending-message-store/suspending-msg-store-use-case-callback-on-another-node/).

## Step 5, let a request time out

Use a new key. A key is never used again.

```bash
curl -i -X POST http://localhost:8290/sample/local/orders \
  -H 'Content-Type: application/json' -H 'X-Correlation-Id: demo-2' \
  -d '{"order":"A-101"}'
```

Send no callback. After the timeout of 30 s, and up to 3 s more for the next look of the store, the client gets status 504 with `{"error":"TIMEOUT","key":"..."}`. That answer comes from PendingTimeoutSeq. The node logs one line that starts with `Suspending store [PENDING_REQUESTS_LOCAL] timed out key`.

A timeout means that the result of the backend is not known. It does not mean that the transaction failed.

## What the sample is not

The callback resource of the sample sends the transport headers of the request back on every answer, on a 200 too. In our run a header we had added to the callback, `X-Correlation-Id`, `Host` and `Accept` came back to the sender of the callback. The answer to the waiting client carried no header of the callback. So take the sample as a sample of the store, and not as a sample of the headers of an answer.

## Undo

Delete the CAR from the carbonapps folder. Flows that are parked at that moment end through PendingDestroySeq.

## Where to go next

1. The same request with the callback on another node: [a callback that reaches another node]({{base_path}}/reference/synapse-properties/message-stores/suspending-message-store/suspending-msg-store-use-case-callback-on-another-node/).
2. The table and the datasource for more than one node: [set up the table and the datasource]({{base_path}}/reference/synapse-properties/message-stores/suspending-message-store/suspending-msg-store-how-to-set-up-database/).
3. Every parameter of the store: [configuration reference]({{base_path}}/reference/synapse-properties/message-stores/suspending-message-store/suspending-msg-store-configuration-reference/).
