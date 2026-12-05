# A Callback with No Flow, or a Second Callback

A callback can come for a key that no flow waits for. The flow has already timed out, or it was lost with its node, or the backend sent the callback twice, or the key is wrong. On WSO2 Micro Integrator such a callback is not dropped in silence. It is kept for the grace period, and then the not found sequence of the store runs once, with the key and the reason. In our test the sequence ran 2.2 s after the callback with a grace period of 2 s.

<a href="{{base_path}}/assets/img/reference/suspending-message-store/suspend-store-not-found.png"><img src="{{base_path}}/assets/img/reference/suspending-message-store/suspend-store-not-found.png" title="A callback with no flow is written as one entry, every node polls, and after the grace period one node deletes the entry and runs the not found sequence once" width="800" alt="A callback with no flow is written as one entry, every node polls, and after the grace period one node deletes the entry and runs the not found sequence once"/></a>

## What happens

With registry database.

1. The callback reaches a node. No flow with that key is parked on it.
2. The node writes the callback as one entry to the shared table and answers the sender with success as soon as the entry is written.
3. Every node reads the open entries each poll interval. No node holds a flow for the key.
4. Each node waits until it has itself seen the entry open for the grace period. The grace period is the parameter `grace` of the store: how long a callback that no flow has taken is kept.
5. Then one node deletes the entry and runs `onNotFound.sequence` once. It is not always the node that took the callback.

The same holds for a second callback for a flow that has already continued.

The not found sequence runs on the callback message. It has no client to answer. The key is under the correlation property, the store name is in `SUSPEND_STORE` and the reason is in `SUSPEND_REASON`.

## The artifacts

The store names the sequence and the grace period.

```xml
<parameter name="onNotFound.sequence">CallbackNotFoundSeq</parameter>
<parameter name="grace">5000</parameter>
```

The not found sequence of the sample logs the key, the reason and the store.

```xml
<sequence xmlns="http://ws.apache.org/ns/synapse" name="CallbackNotFoundSeq">
    <log level="custom">
        <property name="CALLBACK_WITH_NO_FLOW" expression="$ctx:CORRELATION_ID"/>
        <property name="REASON" expression="$ctx:SUSPEND_REASON"/>
        <property name="STORE" expression="$ctx:SUSPEND_STORE"/>
    </log>
</sequence>
```

## The reasons in SUSPEND_REASON

| Reason | When |
| --- | --- |
| `EXPIRED_EVENT` | No flow took the callback within the grace period. With registry database this is the only reason. |
| `DUPLICATE` | Registry none only. The flow of the key is being taken at that moment, or a callback for the key is already kept. |
| `NOT_FOUND` | Registry none only. The node already keeps as many callbacks with no flow as `max.entries` allows. |
| `STORE_GONE` | Registry none only. The store was destroyed while it kept the callback in memory. |

With registry none there is no table. A callback that finds no flow is kept in the memory of its node for the grace period, and a flow that parks in that time takes it.

## The log lines

One INFO line for each callback that ends this way.

```text
Suspending store [<store>] no parked flow for key [<key>], reason <reason>, running <sequence>
```

With the sample, a callback with a key that no request used was answered with `{"ack":true}`. After the grace period of 5 s one of the two nodes, not always the one that was called, logged these two lines. The second line is the log mediator of CallbackNotFoundSeq.

```text
Suspending store [PENDING_REQUESTS] no parked flow for key [<key>], reason EXPIRED_EVENT, running CallbackNotFoundSeq
CALLBACK_WITH_NO_FLOW = <key>, REASON = EXPIRED_EVENT, STORE = PENDING_REQUESTS
```

## The measured outcome

In our test the not found sequence ran 2.2 s after the callback, with a grace period of 2 s. Our function tests on three nodes included two callbacks for one flow and 2000 callbacks with no flow, and they passed. In the four load runs on three nodes no callback of a waiting flow ended in the not found sequence.

## What to do

1. Do not expect an error status for such a callback. It is answered with success. Handle it in the not found sequence.
2. Record the transaction in the not found sequence for your own reconciliation. The store does not start a transaction again.
3. Expect one resume and one `EXPIRED_EVENT` for the same key in one case. A callback that was refused after the write wait can still have been written, and the flow continues from it. The same callback sent again then finds no flow. That is not an error, see [the limit on a refused callback]({{base_path}}/reference/synapse-properties/message-stores/suspending-message-store/suspending-msg-store-operations-guide/#a-refused-callback-can-still-have-been-written).

## What to keep in mind

1. A longer grace period has a price. The not found sequence of a callback with no flow runs later, and such entries stay longer in the table. The open entries are the rate of callbacks with no flow times the grace period.
2. An entry that names a store which no node of the group has is removed after 10 minutes with a warning line, and no sequence runs for it.
3. When the answer of the database to the delete of step 5 is lost, the node runs no sequence, and the entry can be gone all the same. See [the limit on a removal with a lost answer]({{base_path}}/reference/synapse-properties/message-stores/suspending-message-store/suspending-msg-store-operations-guide/#a-removal-with-a-lost-answer-runs-no-not-found-sequence).
