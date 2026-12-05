# Answer a Client on a Later Callback

A client sends a request and keeps its connection open. The flow calls a backend that only accepts the request. The flow parks, and when the backend sends the callback the flow continues and answers the client with the payload of the callback. No thread is held while the flow waits. In our test one node of WSO2 Micro Integrator answered 2000 such requests a second for 180 s, and the store added 10 ms at the median.

<a href="{{base_path}}/assets/img/reference/suspending-message-store/suspend-store-idea.png"><img src="{{base_path}}/assets/img/reference/suspending-message-store/suspend-store-idea.png" title="The client sends a request, the flow calls the backend and parks, the callback comes later, the flow continues and answers the client" width="800" alt="The client sends a request, the flow calls the backend and parks, the callback comes later, the flow continues and answers the client"/></a>

## The shape

1. The flow that waits sets the correlation key in a property. The correlation key is a value that names this one wait.
2. The flow calls the backend and sends the key with the call. The backend answers with an accept.
3. The flow reaches the store mediator. The store parks the flow: it keeps the message and the place in the flow in the memory of the node, under the key. No thread is held. The client connection stays open. No database statement runs.
4. The backend sends the callback, the second request that brings the result, with the key.
5. The callback flow sets the key in the same property and reaches its store mediator with `action="resume"`.
6. The node takes the parked flow in memory and continues it at once, from the mediator after the store, with the payload of the callback as the message. The callback flow goes on and answers the backend.
7. The continued flow answers the client.

This page is the case where the callback reaches the node that holds the flow. On one node that is every callback. The [second use case]({{base_path}}/reference/synapse-properties/message-stores/suspending-message-store/suspending-msg-store-use-case-callback-on-another-node/) is the callback on another node.

## The artifacts

The store. Every parameter is required except `onDestroy.sequence`, and none has a default.

```xml
<messageStore name="PENDING_REQUESTS" class="org.apache.synapse.message.store.impl.suspend.SuspendMessageStore">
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

The values above are the ones of the sample. They are for a person with two terminals and are not a recommendation. `registry` is `none` for one node and `database` for more than one node.

The two lines in the flows.

```xml
<!-- the flow that waits, after the call to the backend -->
<store messageStore="PENDING_REQUESTS"/>
<respond/>

<!-- the callback flow -->
<store messageStore="PENDING_REQUESTS" action="resume"/>
<respond/>
```

The store and the flows that use it go in one CAR. The [quick start]({{base_path}}/reference/synapse-properties/message-stores/suspending-message-store/suspending-msg-store-quick-start/) has the whole sample.

## The parameters that matter

| Parameter&nbsp;of&nbsp;the&nbsp;store | Use |
| --- | --- |
| `correlation.property` | the property that both flows set before the store. Its value is the key |
| `timeout` | how long a flow may stay parked, in milliseconds. Keep it below the socket timeout of the transport and below the timeout of the client |
| `max.entries` | the upper bound of parked flows of this store on one node. Beyond it a suspend is refused through the fault sequence |
| `headers` | `keep` continues with the transport headers of the parked message, `replace` takes the headers of the callback |

The [configuration reference]({{base_path}}/reference/synapse-properties/message-stores/suspending-message-store/suspending-msg-store-configuration-reference/) has every parameter.

## The key

The key must be new for every wait and never used again. Use the message id of the request, or a value made for that wait, which the backend sends back in its callback. A business key that can come again is not a key. A late callback for a key continues whatever flow waits under that key at that moment. So with a key that comes again the answer of an old request can reach a new client.

The key is ASCII letters, digits and the characters dot, underscore, colon, at sign, slash and hyphen, 1 to 255 characters.

## The log lines

A park and a resume write no line at the normal log level. To see every step of one flow, turn on two DEBUG loggers in `<MI_HOME>/conf/log4j2.properties`: `org.apache.synapse.message.store.impl.suspend` and `org.wso2.micro.integrator.initializer.suspend`. Take them out after the test, they write several lines for every flow.

A suspend that the store refuses writes one WARN line with the store, the key and the reason.

```text
Suspending store [<store>] refused key [<key>], <reason>
```

## The measured outcome

One node. Every callback reaches the node of its flow. The backend of the test sends each callback after 2 s.

| Requests a second | Length of the run | Requests, all answered | Time the store adds, median | Time the store adds, 99th percentile | Statements and commits |
| --- | --- | --- | --- | --- | --- |
| 500 | 180 s | 90000 | 1 ms | 7 ms | none |
| 1000 | 180 s | 180000 | 1 ms | 9 ms | none |
| 2000 | 180 s | 360000 | 10 ms | 192 ms | none |

The time the store adds is the time of the client minus the 2 s of the callback. In each run no request failed, every answer carried the payload of its callback, no callback was lost and no flow ran twice. The stores had a timeout of 5000 ms and a grace period of 2000 ms. The node used about 0.8 of a processor core at 500 requests a second, about 1.7 cores at 1000 and about 5.8 cores at 2000. Everything ran on one laptop class machine, so the numbers are not a rate for a server.

In a second test fifty flows with the callback on the node of the flow ran no insert, no delete and no commit.

A parked flow of this shape took about 76 KB of heap at a payload of 1 KB and about 82 KB at 10 KB. We measured that with 5000 flows parked on one node with a heap of 2 GB.

Our function tests also ran the store inside a nested sequence, inside a foreach and inside a scatter gather, and with a store name read from the message. All passed.

## What to keep in mind

1. After the resume the store no longer protects the client. The rest of the flow owns the connection, as after any non blocking call.
2. The resumed flow runs on the worker pool of the Micro Integrator, the one that clone and iterate use. A blocking call after the store holds a worker thread for its time.
3. The payload of a callback must be JSON or XML. Another content type fails the callback flow and nothing is kept.
4. The callback flow learns only that its callback was accepted. It does not learn the outcome of the resume.
5. A suspend can be refused, for example when the store is full. A refusal is a fault of the flow, and the fault sequence of the flow decides the answer. After a call to a backend the client gets 500 unless the fault sequence sets a status, see [the limit on a refused suspend]({{base_path}}/reference/synapse-properties/message-stores/suspending-message-store/suspending-msg-store-operations-guide/#a-refused-suspend-after-a-backend-call-answers-500).
