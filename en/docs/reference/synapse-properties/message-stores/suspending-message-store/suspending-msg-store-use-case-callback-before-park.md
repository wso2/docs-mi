# A Callback That Comes Before the Flow Has Parked

A fast backend can send its callback before the flow that called it has reached the store mediator. On WSO2 Micro Integrator that callback is not lost and not refused. It is kept, and the flow takes it when it parks.

<a href="{{base_path}}/assets/img/reference/suspending-message-store/suspend-store-early-callback.png"><img src="{{base_path}}/assets/img/reference/suspending-message-store/suspend-store-early-callback.png" title="The callback comes before the flow has parked, it is written as one entry, and the first poll after the park takes it" width="800" alt="The callback comes before the flow has parked, it is written as one entry, and the first poll after the park takes it"/></a>

## What happens

With registry database, a callback that comes before its flow has parked is an entry like any other.

1. The flow calls the backend. It has not parked yet.
2. The callback reaches a node. No flow with that key is parked there, so the node writes the callback as one entry to the shared table and answers the sender when the entry is committed.
3. The flow parks.
4. The first poll after the park takes the entry. The node deletes it and continues the flow with its content.

With registry none there is no table. A callback that finds no flow is kept in the memory of its node for the grace period, and a flow that parks in that time takes it.

The integration has nothing to configure for this case. The two flows are the ones of the [first use case]({{base_path}}/reference/synapse-properties/message-stores/suspending-message-store/suspending-msg-store-use-case-answer-on-callback/).

## The parameters that matter

| Parameter | Use |
| --- | --- |
| `grace` | how long a callback that no flow has taken is kept. A flow that parks later than this does not find its callback, and it ends by its timeout |
| `poll_interval` | with registry database, how often a node reads the open entries. The default is 200 ms |

## The measured outcome

A callback before the park is one of our function tests. It ran on three nodes with MySQL and passed. The test checks that the flow continues with the payload of the callback. It gives no time.

## What to keep in mind

1. The early callback goes through the table, also when it reached the node of its flow. So it waits for a poll of that node.
2. When no flow parks within the grace period, the callback ends in the not found sequence with `EXPIRED_EVENT`, see [a callback with no flow]({{base_path}}/reference/synapse-properties/message-stores/suspending-message-store/suspending-msg-store-use-case-callback-with-no-flow/).
