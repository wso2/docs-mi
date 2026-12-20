# Use cases

Each use case page shows one shape of a flow that waits for a callback on a suspending message store of WSO2 Micro Integrator, and a sample of it that you can run. Pick the page that matches the flow you are building.

| Use case | What you get |
| --- | --- |
| [1 Answer a client on a later callback]({{base_path}}/reference/synapse-properties/message-stores/suspending-message-store/suspending-msg-store-use-case-answer-on-callback/) | the flow waits with no thread held and answers its own client with the payload of the callback |
| [2 A callback that reaches another node]({{base_path}}/reference/synapse-properties/message-stores/suspending-message-store/suspending-msg-store-use-case-callback-on-another-node/) | the callback is taken on any node, and the node that holds the flow continues it once |
| [3 A callback that never comes]({{base_path}}/reference/synapse-properties/message-stores/suspending-message-store/suspending-msg-store-use-case-callback-never-comes/) | the timeout sequence answers the client, and the result of the backend stays not known |
| [4 A callback with no flow, or a second callback]({{base_path}}/reference/synapse-properties/message-stores/suspending-message-store/suspending-msg-store-use-case-callback-with-no-flow/) | the not found sequence runs once, with the key and the reason |
| [5 A callback that comes before the flow has parked]({{base_path}}/reference/synapse-properties/message-stores/suspending-message-store/suspending-msg-store-use-case-callback-before-park/) | the callback is kept, and the flow takes it when it parks |
| [6 A rolling restart with parked flows]({{base_path}}/reference/synapse-properties/message-stores/suspending-message-store/suspending-msg-store-use-case-rolling-restart/) | a node that stops lets its parked flows finish first |
| [7 A database outage]({{base_path}}/reference/synapse-properties/message-stores/suspending-message-store/suspending-msg-store-use-case-database-outage/) | parks and callbacks on the node of the flow go on, the nodes recover with no restart |

Every page has the artifacts of its sample, the commands to run it and what you see. The use cases 1 to 4 run the sample of the [quick start]({{base_path}}/reference/synapse-properties/message-stores/suspending-message-store/suspending-msg-store-quick-start/) with the shared table. The use cases 5 to 7 change one line of it, so that a test backend sends the callback by itself. Where it helps, a page also shows the parameters that matter, the log lines and the result measured on the test bench.

The numbers on these pages come from our tests. Every page names the nodes, the rate and where the callback went. The nodes, the database, the backend of the test and the load clients ran on one laptop class machine, so no number is a rate for a server.
