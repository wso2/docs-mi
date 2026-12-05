# A Callback That Never Comes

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

The store names the sequence.

```xml
<parameter name="timeout">30000</parameter>
<parameter name="onTimeout.sequence">PendingTimeoutSeq</parameter>
```

The timeout sequence of the sample answers 504 with the key.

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

## The measured outcome

With the sample, a request with no callback was answered after the timeout of 30 s, and up to 3 s more for the next look of the store. The client got status 504 with `{"error":"TIMEOUT","key":"..."}`. The node logged one line that starts with `Suspending store [PENDING_REQUESTS] timed out key`.

Many timeouts at the same time are answered slowly. At each look the store starts the timeout sequence only for as many flows as the worker pool has free permits, 100 in all when the pool is not set, and it leaves the rest for the next look. In our test 5000 flows with a timeout of 60 s reached their timeout within the same 10 s. The node ran the timeout sequence for 24 to 57 of them a second, and the timeout sequence of the last one ran about 105 s after its timeout was due. The clients of that test had closed their connections before, so the test shows the delay and no answer.

## What to do

1. Give the client, or the load balancer in front of the nodes, a timeout of its own. After an outage of a backend many parked flows reach their timeout together, and a client can then wait far longer than the timeout of the store. Do not take the timeout of the store as the longest wait of a client.
2. Treat a timeout as a result that is not known. The timeout sequence must not report the transaction as failed and must not start it again.
3. Keep the timeout of the store below the socket timeout of the transport and below the timeout of the client.

The operations guide has the details of [many timeouts at the same time]({{base_path}}/reference/synapse-properties/message-stores/suspending-message-store/suspending-msg-store-operations-guide/#many-timeouts-at-the-same-time).
