# Suspending message store

A client sends a request and waits for the result. The backend accepts the request and sends the result later, as a separate callback. With a suspending message store in WSO2 Micro Integrator the flow of the client waits for that callback with no thread held and with the client connection open. When the callback comes, on any node, the flow continues with the payload of the callback and answers its own client.

<a href="{{base_path}}/assets/img/reference/suspending-message-store/suspend-store-idea.png"><img src="{{base_path}}/assets/img/reference/suspending-message-store/suspend-store-idea.png" title="The client sends a request, the flow calls the backend and parks, the callback comes later, the flow continues and answers the client" width="800" alt="The client sends a request, the flow calls the backend and parks, the callback comes later, the flow continues and answers the client"/></a>

!!! info
    The suspending message store comes with U2 update level 4.4.0.81 of WSO2 Micro Integrator 4.4.0. Update the pack to this level or a later one to use it.

## The problem

Some backends do not answer with the result. They answer with an accept, and they send the result later with a second request. This second request is the callback. So one transaction has two HTTP exchanges that do not know each other. The first is the request of the client, which must get the result. The second is the callback of the backend, which brings it.

Something has to keep the first flow and its client connection until the callback comes, find the flow that belongs to a callback, and hand it the payload. The suspending message store does these three things.

## What the store gives

The store is a new type of message store, and the [Store mediator]({{base_path}}/reference/mediators/store-mediator/) has one new attribute for it.

1. A flow parks with no thread. `<store messageStore="X"/>` on a store of this type keeps the message and the place in the flow in the memory of the node. No thread is held and the client connection stays open. A park runs no database statement.
2. A callback continues the flow. `<store messageStore="X" action="resume"/>` on the same store, from any flow on any node, continues the parked flow from the mediator after the store. The payload of the callback is the message. The parked flow answers its own client.
3. Every parked flow has one end. A callback resumes it, or its timeout passes, or its store is destroyed. For the last two the store runs a sequence that you write, and that sequence decides what the client gets.
4. A callback with no flow has a place. It runs a sequence of its own with the reason in a property, so the integration can log it or record it.
5. More than one node shares one database table. Only a callback that reaches a node which does not hold its flow writes one row. Every node polls the table, and the node that holds the flow takes the row and continues the flow.
6. A graceful shutdown lets the parked flows finish first.
7. The memory has a bound. `max.entries` limits the parked flows of a store on a node.

<a href="{{base_path}}/assets/img/reference/suspending-message-store/suspend-store-outcomes.png"><img src="{{base_path}}/assets/img/reference/suspending-message-store/suspend-store-outcomes.png" title="A parked flow ends by a resume, by its timeout or by the destroy of its store, in exactly one of the three ways" width="800" alt="A parked flow ends by a resume, by its timeout or by the destroy of its store, in exactly one of the three ways"/></a>

## What we measured

Each line below is one test. The [performance page]({{base_path}}/reference/synapse-properties/message-stores/suspending-message-store/suspending-msg-store-performance/) has the full tables.

| What ran | Outcome in our test |
| --- | --- |
| One node, 2000 requests a second for 180 s, each callback after 2 s on the node of its flow | all 360000 requests answered with the payload of their callback, the store added 10 ms at the median and 192 ms at the 99th percentile, the database saw no insert, no delete and no commit |
| Three nodes, 600 requests a second for 180 s, two of three callbacks on another node | all 108000 requests answered, the store added 168 ms at the median and 378 ms at the 99th percentile, 96 commits a second on the database |
| Three nodes, 1200 requests a second for 150 s, two of three callbacks on another node | all 180000 requests answered, the store added 279 ms at the median and 733 ms at the 99th percentile, 82 commits a second on the database |
| Three nodes, 200 requests a second, one node stopped and started again under the load | all 6633 flows that parked on the node that stopped were answered |
| 5000 flows parked on one node with a heap of 2 GB | a flow that calls a backend before the store takes about 76 KB of heap while it is parked, at a payload of 1 KB |

Everything ran on one laptop class machine: the nodes, the database, the backend of the test and the load clients. The numbers are not a rate for a server.

## The terms

These words come back on every page.

| Term | Meaning |
| --- | --- |
| Callback | The second request, which the backend sends when it has the result. |
| Correlation key | A value that names one wait. The flow that waits sets it in a property before the store. The backend gets it with the call and sends it back with the callback. The callback flow sets it in the same property before its store mediator. The key must be new for every wait. |
| Park | The store keeps the message and the place in the flow in the memory of the node. No thread is held. The client connection stays open. |
| Resume | A callback with the key of a parked flow continues that flow from the mediator after the store, with the payload of the callback. |
| Outcome sequence | A sequence that the store runs when a wait does not end by a resume. There is one for a timeout, one for a destroy and one for a callback with no flow. |
| Registry | The parameter of a store that says where a callback goes that does not find its flow on the node it reached. `database` is the shared table, for more than one node. `none` is the memory of the node, for one node. |
| Grace period | How long a callback that no flow has taken is kept. After it the not found sequence runs. |
| Poll interval | How often a node reads the open entries of the shared table. |
| Write wait | How long a callback waits for its entry to be written to the shared table. After it the callback is refused. |
| Drain | At a graceful shutdown the node first waits until its parked flows have ended, for a time that has a bound. |

## What it costs

1. Heap. A parked flow costs memory and no thread. A flow that calls a backend before the store took about 76 KB while it was parked, at a payload of 1 KB. The number of parked flows is the rate times the mean wait, see [size the store]({{base_path}}/reference/synapse-properties/message-stores/suspending-message-store/suspending-msg-store-how-to-size/).
2. A parked flow lives in the memory of one node. It is lost when the node ends, with the client connection. Nothing is stored that could continue it on another node.
3. More than one node needs one relational database that every node can reach, with one table. A node holds at most two connections to it. A callback that reaches another node costs one insert, one read and one delete, and it reaches its flow later than a callback on the node of the flow. On our test nodes with an empty table the client had its answer 103 to 270 ms after the callback was sent.
4. Rules for the integration. The key must be new for every wait. The payload of a callback must be JSON or XML. A timeout means the result of the backend is not known. The client needs a timeout of its own.

The [operations guide]({{base_path}}/reference/synapse-properties/message-stores/suspending-message-store/suspending-msg-store-operations-guide/#the-limits-and-what-to-do) tells every limit with what to do about it.

## When to use it and when not

Use it when all of these hold.

1. The client must get the result on the connection of its request.
2. The backend sends the result as a callback, and it can send back a key that the integration gave it.
3. It is acceptable that a wait is lost with its node. The integration then reconciles the transaction in its own way.

Do not use it in these cases.

1. The wait must survive the end of a node. A parked flow is not stored anywhere.
2. No value is new for every wait. A business key that can come again is not a key.
3. The payload of the callback cannot reach the store as JSON or XML.
4. The client does not wait for the result. Then the flow can answer at once, and nothing has to be parked.

## Where to go next

| Page | What it has |
| --- | --- |
| [Quick start]({{base_path}}/reference/synapse-properties/message-stores/suspending-message-store/suspending-msg-store-quick-start/) | one node, one request and one callback, in a few minutes |
| [Use cases]({{base_path}}/reference/synapse-properties/message-stores/suspending-message-store/suspending-msg-store-use-cases/) | seven shapes, each with its flow, a sample to run and the measured outcome |
| [How to guides]({{base_path}}/reference/synapse-properties/message-stores/suspending-message-store/suspending-msg-store-how-to-guides/) | set up the table and the datasource, run the store on more than one node, size the store, stop a node safely |
| [Performance]({{base_path}}/reference/synapse-properties/message-stores/suspending-message-store/suspending-msg-store-performance/) | what we measured under load, and on what machine |
| [Configuration reference]({{base_path}}/reference/synapse-properties/message-stores/suspending-message-store/suspending-msg-store-configuration-reference/) | every store parameter and every key of `deployment.toml` |
| [Operations guide]({{base_path}}/reference/synapse-properties/message-stores/suspending-message-store/suspending-msg-store-operations-guide/) | the log lines, what to watch, the limits |
| [Troubleshooting]({{base_path}}/reference/synapse-properties/message-stores/suspending-message-store/suspending-msg-store-troubleshooting/) | symptom, cause and what to do |
