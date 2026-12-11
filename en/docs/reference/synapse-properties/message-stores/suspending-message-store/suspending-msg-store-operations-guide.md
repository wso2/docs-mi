# Operations guide

What an operator of a suspending message store of WSO2 Micro Integrator watches, what each log line means, and the limits with what to do about each. Read the limits before you go to production.

## What to watch

| Watch | Why | Where |
| --- | --- | --- |
| The line `Suspend store services registered` at the start of each node | the database side is on, the node has found the table | the log of the node |
| The count of `SUSPEND_CALLBACK_TABLE` and the age of its oldest entry | an entry that gets older than the grace period is removed, and its flow ends by its timeout | the database. The age is the current time minus the lowest `CREATED_AT`, a time in milliseconds on the clock of the node that wrote the entry |
| The line `Suspend store poll left <n> callbacks for the next tick, no free dispatch permit` | a node that writes it again and again is at the bound of its worker pool | the log of the node |
| Lines with `EXPIRED_EVENT` | a callback found no flow. For a flow that still waited this is a loss | the log of the node, and your not found sequence |
| Lines with `timed out key` | no callback came in time, or it was lost | the log of the node, and your timeout sequence |
| WARN lines that start with `Suspend store poll failed` or `Suspend store writer` | the database could not be reached | the log of the node |
| The heap of each node | a parked flow costs heap, see [size the store]({{base_path}}/reference/synapse-properties/message-stores/suspending-message-store/suspending-msg-store-how-to-size/) | your monitoring |

## The threads

A parked flow has no thread. A node with the database side on has two threads that work on the table, `suspend-store-writer` and `suspend-store-poll`. Every node that has a suspending store deployed has the thread `suspend-store-sweeper`, which finds the timeouts of the stores.

The sweeper thread runs on every node that has a suspending store deployed, also when the `datasource` key is absent. A store with registry none needs it for its timeout. Without the `datasource` key the node opens no connection to any database for the store, writes no line that starts with `Suspend store`, and starts neither the writer nor the poll.

## The log lines

The lines below are written at the normal log level. A park and a resume write no line at that level. A resume through the table writes no line at all.

| Level | Line | Meaning |
| --- | --- | --- |
| INFO | `Suspend store services registered in group [<group>], poll interval <n> ms, write wait <n> ms` | The database side is on. The node has found the table, and its writer and its poll run. |
| INFO | `Suspending store [<store>] initialised, registry <mode>, timeout <n> ms` | The store is deployed. |
| ERROR | `Suspend store table is missing or unreachable, <cause>, retrying every 5000 ms` | Check the URL, the user and that the script was run. The cause is the class name of the error, its SQL state and its vendor code, see [the cause of a database error](#the-cause-of-a-database-error). The node tries again by itself every 5 s, no restart is needed. Until then every suspend on a store with registry database is refused. |
| WARN | `Suspend store key [<key>] is not a number, using the default <n>` | A key of `[suspend_store]` has a bad value. The default is used. |
| WARN | `Suspend store key [<key>] with value <n> is outside <min> to <max>, using the default <n>` | The same for a value outside its range. |
| WARN | `Suspending store [<store>] refused key [<key>], <reason>` | A suspend or a callback was refused. The reason is one of: store draining, capacity reached, duplicate key, empty continuation stack, registry failure, key missing, key invalid. |
| ERROR | `Suspending store [<store>] cannot use the database registry, <cause>. The operation is refused` | A store with registry database on a node whose database side is not on. With no `datasource` key the cause says that no datasource is configured for suspending stores. The cause can say the same although a datasource is configured, while the first check of the table at the start still waits for the database. A node with no `datasource` key writes no line at its start, only this line at each refusal. |
| ERROR | `Suspending store [<store>] could not keep the callback for key [<key>], <cause>. The callback is refused` | The entry of a callback was not written. The cause is the class name of the database error, its SQL state and its vendor code, or `the entry was not written within <n> ms` when the write wait passed. The answer to the sender carries the same sentence. The sender has to send the callback again. |
| INFO | `Suspending store [<store>] timed out key [<key>] after <n> ms, running <sequence>` | No callback came within the timeout. The timeout sequence answers the client. |
| INFO | `Suspending store [<store>] no parked flow for key [<key>], reason <reason>, running <sequence>` | A callback found no flow. The not found sequence runs. |
| INFO | `Suspending store [<store>] destroying key [<key>], running <sequence>` | The store was undeployed or the server stops, and the destroy sequence answers a parked flow. |
| WARN | `Suspending store [<store>] timed out key [<key>], no outcome sequence deployed, answering 503` | The timeout sequence is not deployed. The store answers the client with 503 and no body. The same line exists for a destroy. |
| WARN | `Suspend store poll failed, <cause>` | The node could not read the table. The cause is the class name of the error, its SQL state and its vendor code, see [the cause of a database error](#the-cause-of-a-database-error). It tries again after 1 s. The entries stay in the table until then. |
| WARN | `Suspend store writer could not write <n> statements, <cause>` | The database could not be reached, or the result of one transaction is not known. The cause is the class name of the error, its SQL state and its vendor code, see [the cause of a database error](#the-cause-of-a-database-error). Every caller of it got the error. The line names a count and no key. |
| WARN | `Suspend store writer rolled back a transaction of <n> statements, <cause>, running each alone` | One statement of a shared transaction failed. The cause is the class name of the error, its SQL state and its vendor code, see [the cause of a database error](#the-cause-of-a-database-error). Each caller then got its own result or its own error. Nothing is lost by this line. |
| WARN | `Suspend store writer got the count <n> for a delete in a batch, deletes run one by one from now on` | The driver did not return an exact count for each delete of a batch. The node sends its deletes one by one until it is started again. We did not see this line on any of the five databases. |
| WARN | `Suspend store poll left <n> callbacks for the next tick, no free dispatch permit` | A poll found more callbacks in the table than the node has free permits. The entries wait for the next poll, and for further polls while no permit is free. Nothing is lost by this line. A node that writes it again and again is at the bound of its worker pool, see [the worker pool and its permits]({{base_path}}/reference/synapse-properties/message-stores/suspending-message-store/suspending-msg-store-how-to-size/#the-worker-pool-and-its-permits). |
| WARN | `Suspending store [<store>] does not know the outcome of the claim of the callback entry of key [<key>], <cause>, nothing runs without a confirmed claim` | The database failed while the node took an entry. The cause is the class name of the error, its SQL state and its vendor code, or `the delete was not confirmed within <n> ms`. The flow stays parked and the next poll tries again. When the delete had in fact been committed, the callback is lost and the flow ends by its timeout. |
| WARN | `Suspending store [<store>] found the callback entry of key [<key>] already taken, the flow keeps waiting` | The entry was gone at the delete. The flow stays parked. |
| WARN | `Suspending store [<store>] named by a callback entry for key [<key>] is not deployed on this node, entry removed` | An entry named a store that this node does not have with registry database, and it was open for 10 minutes after this node first saw it. The node does not check the other nodes, and no sequence runs for it, see [a node removes an entry for a store it does not have]({{base_path}}/reference/synapse-properties/message-stores/suspending-message-store/suspending-msg-store-operations-guide/#a-node-removes-an-entry-for-a-store-it-does-not-have). |
| FATAL | `Suspending store [<store>] executor refused the job for key [<key>] after its callback entry was deleted, the callback is lost` | The worker pool refused the resumed flow. The flow ends by its timeout. The worker pool of the Micro Integrator has no queue length by default and then refuses no job, so this needs a shutdown or a queue length that somebody has set. |
| WARN | `Suspending store [<store>] has no free dispatch permit for key [<key>], running inline` | The resumed flow ran on the callback thread. The answer to the callback waited until the resumed flow ended or reached a non blocking call. Nothing is lost. |
| WARN | `Suspending store [<store>] put back <n> claims, no free dispatch permit` | More flows reached their timeout than the worker pool had free permits. The rest is answered at a later look, so later than the timeout. See [the limit on many timeouts at the same time]({{base_path}}/reference/synapse-properties/message-stores/suspending-message-store/suspending-msg-store-operations-guide/#many-timeouts-at-the-same-time). |
| WARN | `Suspend store could not clean up a database resource after an operation, <cause>` | Can come when a connection is lost. The cause is the class name of the error, its SQL state and its vendor code, see [the cause of a database error](#the-cause-of-a-database-error). On Oracle it came with every operation that failed on a lost connection, 40 lines in our test. No action is needed. |
| ERROR | `Suspending store [<store>] outcome sequence [<sequence>] failed for key [<key>]` | A timeout, destroy or not found sequence threw an error. Correct the sequence. |
| ERROR | `Suspending store [<store>] could not look up the sequence [<sequence>] for key [<key>], it is treated as not deployed` | The lookup of a timeout, destroy or not found sequence failed, for example for a sequence from the registry that cannot be built. The store goes on as for a sequence that is not deployed. Correct the sequence. |
| INFO | `Starting to drain suspended flows before shutdown, bound <n> ms` | A graceful shutdown began. |
| INFO | `Suspending store [<store>] draining with <n> active flows` | The store drains. The number is an upper bound, see [the limits]({{base_path}}/reference/synapse-properties/message-stores/suspending-message-store/suspending-msg-store-operations-guide/#the-number-of-active-flows-in-the-drain-line-is-an-upper-bound). |
| INFO | `Suspending store [<store>] drain complete` | No flow of the store is parked or running. |
| INFO | `Drain of suspended flows complete` | The shutdown goes on. |
| WARN | `Drain of suspended flows ended at the bound` | The drain timeout passed. The flows that are left end through the destroy sequence. |

## The cause of a database error

Where a line of the table names a database cause, the cause reads `Suspend store database operation failed, <class>, SQL state <state>, vendor code <code>`. It is the class name of the error of the driver, its SQL state and its vendor code, for example `BatchUpdateException, SQL state 22021, vendor code 0` for an insert that PostgreSQL refused, or `CommunicationsException, SQL state 08S01, vendor code 0` for a lost connection on MySQL. Look the state and the code up in the documents of your database. The store writes no text of the driver into a line. We checked this form of the cause on PostgreSQL and MySQL. On SQL Server, Oracle and DB2 the lines have the same form, and we did not check it there.

## See every step of one flow

Turn on two DEBUG loggers in `<MI_HOME>/conf/log4j2.properties`: `org.apache.synapse.message.store.impl.suspend` and `org.wso2.micro.integrator.initializer.suspend`. Take them out after the test, they write several lines for every flow.

## The limits and what to do

### A parked flow lives in the memory of one node

It is lost when the node ends, with the client connection. Nothing is stored that could continue it on another node. A callback for such a flow is still accepted by another node, and its not found sequence runs after the grace period with `EXPIRED_EVENT`.

What to do: record the transaction in the not found sequence for your own reconciliation. The store does not start a transaction again.

### The key must be new for every wait

The key must be new for every wait and never used again. A late callback for a key continues whatever flow waits under that key at that moment, so with a key that comes again the answer of an old request can reach a new client. While two flows wait with the same key, the second is refused on the same node. On two nodes it is not seen: the first callback continues one of the two and the other ends by its timeout.

What to do: use the message id of the request, or a value made for that wait, which the backend sends back in its callback. A business key that can come again is not a key.

### A refused suspend after a backend call answers 500

A refusal is a fault of the flow, and the fault sequence of the flow decides the answer. The store asks for 503 when it drains, when it is full and when it cannot use the database. But after a call to a backend the Micro Integrator sets the status of a failed flow to 500 before the fault sequence runs. We tested both cases with a full store: a flow with no call before the store answered 503, and a flow with a call before the store answered 500. For a key that is already parked on the node the store asks for no status, so the fault sequence alone decides. The client never gets the accept status of the backend for a refused suspend.

What to do: a fault sequence that wants another status sets it, for example with `<property name="HTTP_SC" value="503" scope="axis2"/>`. We did not test a fault sequence that sets the status after a backend call. Keep one thing in mind. In this shape of flow the backend was already called, so a client that tries again on 503 calls the backend a second time.

### A callback with no flow is answered with success

A callback with no flow is answered with success as soon as its entry is written. Its not found sequence runs later, after the grace period, on one node, and not always on the node that took the callback. In our test it ran 2.2 s after the callback with a grace period of 2 s. The same holds for a second callback for a flow that has already continued.

What to do: do not expect an error status for such a callback. Handle it in the not found sequence.

### A refused callback can still have been written

The caller of a callback gives up after `write_wait`, but the writer may already hold the entry, and then it is written when the database answers. The flow continues from it. We saw this with a database that was paused for 20 s, for three of three flows.

What to do: the sender should send a refused callback again. The flow continues once. The second callback finds no flow and ends in the not found sequence with `EXPIRED_EVENT`. So the integration can see one resume and one `EXPIRED_EVENT` for the same key, and that is not an error.

The answer to a refused callback and its log line hold the cause as a class name, an SQL state and a vendor code. The store writes no text of the driver, no statement and no value of a callback into a log line or into an answer. We tested that with an insert that the database refused, on PostgreSQL and on MySQL, with a marker in the payload and in a header of the callback. No marker was in any log line or in the body of any answer.

One advice comes from that test. A callback API should not send the transport headers of the request back from its fault sequence. The callback resource of the sample sends the headers of the request back on every answer, so take the sample as a sample of the store and not of the headers of an answer. We did not test a fault sequence that takes the headers out.

### A lost connection during a commit can lose callbacks

When the connection to the database is lost while a commit of the writer is in flight, the node does not know the result. It starts nothing without a confirmed delete. When the database had in fact taken the delete, the entries are gone, and the callbacks of that one transaction are lost. Those flows end by their timeout. The node writes the claim line with the unknown outcome for each key. A longer grace period does not help against this.

We measured it with a test that closes every connection of the store from the database side every 3 s, while 20 flows a second run for 30 s with every callback on the other node. On MySQL, with a grace period of 10 s, 17 of 600 flows ended this way. With a grace period of 2 s, 2 of 600 did. The same test on the four other databases, with a grace period of 10 s: 2 of 600 on PostgreSQL, 2 of 600 on SQL Server, none on Oracle and none on DB2. A later run of the test on two databases gave 4 of 600 on MySQL and none on PostgreSQL.

What to do: the timeout sequence must treat the result of the backend as not known. It must not report the transaction as failed and must not start it again.

### A removal with a result that is not known runs no not found sequence

A node removes an entry that nobody took after the grace period and then runs the not found sequence. When the result of that removal is not known, no not found sequence runs for it, and the entry can be gone all the same. When the writer fails, its line `Suspend store writer could not write <n> statements` is the only trace, and it names a count and no key. When the poll stops waiting for the delete after 10 s and the writer commits it later, there is no line at all. When a node stops right after its poll removed an entry, the not found sequence does not start for that entry, and there is no line either. A flow that waited for that entry ends by its timeout. For a waiting flow this needs two things at once: the node of the flow takes the entry later than the grace period, and the database fails or is slow at the moment of the removal. In our last runs of the test with closed connections no flow ended this way.

What to do: keep the grace period above its lower bound, and watch for the line of the writer. A late commit leaves no line, so do not take the not found sequence as a full record of the callbacks that no flow took.

### The grace period has a lower bound

A callback that its node takes later than the grace period can be lost, because another node may have removed the entry by then. After a lost connection a node is away from the database for 1.2 to 1.5 s. We measured that on five databases, with the poll interval of 200 ms: 1.3 to 1.5 s on MySQL in seven rounds, and 1.2 to 1.5 s on PostgreSQL, SQL Server, Oracle and DB2 in five rounds on two nodes each. So the grace period must be clearly above that time plus one poll interval.

Our test nodes ran with a grace period of 2000 ms. That left about 0.5 s to spare, and in one run of 600 flows with 11 rounds of closed connections no flow lost its entry. One run does not show how it holds on a slower database. The grace period also has to stay above the time a callback needs to reach its flow through the table under load, which grows with a backlog.

What to do: start with a grace period of 5000 ms. That is about three times the lower bound we measured. Our tests ran with 2000 ms and with 10000 ms. Only the sample, with a few requests by hand, ran with 5000 ms. Then size it in your own environment: it must stay clearly above the time a callback needs to reach its flow through the table at your rate, at the 99th percentile. A longer grace period has a price: the not found sequence of a callback with no flow runs later, and such entries stay longer in the table.

### Oracle: the first insert after a database start can take longer than the write wait

On an Oracle database that had started about a minute before, the first callback through the table was refused after 2.1, 2.3 and 2.1 s, three times out of three, with the write wait of 2000 ms. The insert itself took longer. The flows continued 3.0, 3.5 and 2.8 s after the callback was sent. So the entry of a refused callback is still written and its flow continues. On a database that was up for 8 minutes the first callback into a new table was answered after 0.7 s, and every later insert was fast. A change of the script did not change it. The time goes into the database.

What to do: the sender sends the refused callback again. We did not test a higher `write_wait` against it.

### Drivers without a network timeout

The store sets a network timeout of 10 s on its connections, so a read on a dead connection ends. A driver older than JDBC 4.1 does not have that call, and some drivers answer that they do not support it. The store then leaves the connection as it is and goes on. It writes one DEBUG line each time it takes such a connection. Then the socket timeout of the datasource is the only bound for a connection that hangs. The drivers of our tests on MySQL, PostgreSQL, SQL Server, Oracle and DB2 all took the network timeout. The MySQL driver of our test nodes was Connector/J 8.0.30.

What to do: set a socket timeout of the driver on the datasource in every case. Our test nodes ran with no socket timeout of the driver.

### MySQL needs rewriteBatchedStatements=true

The writer sends its inserts and its deletes as batches. The MySQL driver sends a batch as one round trip only with the option `rewriteBatchedStatements=true` in the URL of the datasource. Without it every statement of a batch goes alone. Nothing breaks then, but the store holds its rate only with a database about 1 ms away or closer. We did not run the nodes without the option. The statement about the rate comes from a run of the database part alone. The store does not read or check the URL.

What to do: add the option.

### The store parks a copy of the message

That costs heap for one shape of flow. A flow with a call before the store, the usual shape, parks the answer of the backend. For it the copy adds nothing. A flow with no call before the store parks the request of the client, and the request and its copy are both in the heap while the flow is parked. We measured both shapes with 5000 flows parked on one node with a heap of 2 GB. A flow with a call before the store took 76.1 KB at a payload of 1 KB and 81.5 KB at 10 KB. A flow with no call before the store took 116.9 KB at 1 KB and 160.3 KB at 10 KB.

What to do: size the heap and `max.entries` from the shape of your flow.

### The number of active flows in the drain line is an upper bound

A flow whose resume waits for a worker thread is counted twice for that moment. The drain itself waits correctly. It ends only when no flow is parked and no resume is waiting or running.

What to do: do not read the number as an exact count.

### A node removes an entry for a store it does not have

Each node decides alone about an entry in the table that names a store it does not have with registry database. It removes the entry 10 minutes after it first saw it, with a warning line and no sequence. It does not check whether another node has the store. So when the nodes that share the table do not have the same stores, a store with a grace period above 10 minutes can lose a callback before its own grace period ends, and its not found sequence does not run for it.

What to do: deploy the same stores with registry database on all nodes that share the table. Where they can not have the same stores, keep the grace period of every store below 10 minutes.

### A redeploy of a store ends its parked flows

An undeploy, a redeploy or a rename destroys the store, and the destroy sequence runs on every parked message. That includes a flow whose callback has arrived but whose resume has not started when the bounded wait of the destroy is over. Its callback is dropped and the client gets the answer of the destroy sequence. A flow that was parked under the old deployment is never continued inside the sequences of the new one. Keep the store and the flows that use it in one CAR for this reason.

A callback for an old key that comes after the redeploy ends in the not found sequence after the grace period. With registry none the callbacks kept in memory run the not found sequence with `STORE_GONE`. While the API is absent during a redeploy, new requests get 404, as for any API that is redeployed. In our test at 200 requests a second with a redeploy on one of three nodes, 229 of 24000 requests did not get 200, all of them in the 2.8 s around the redeploy.

One more case belongs to the instant the undeploy of the API starts. A request that is inside its call to the backend at that instant can be answered with the accept status of the backend and no body. Its flow finds no API after the call, the store is not reached and nothing is parked. Its callback then finds no flow and ends in the not found sequence. This is how the Micro Integrator continues a call, and no suspend is refused on this path. The valid run of the test above had no such request. Two runs on a machine that was behind its load had 135 and 95.

What to do: before you redeploy the CAR, take the node out of the load balancer and let its parked flows end, see [redeploy a CAR]({{base_path}}/reference/synapse-properties/message-stores/suspending-message-store/suspending-msg-store-how-to-stop-node/#redeploy-a-car). With registry none the callbacks of those flows must still reach the node. And a caller must not read an accept status with no body as a result.

### A graceful shutdown drains first

Before the transport stops, every store starts to drain. A new suspend is refused. Callbacks are still taken and the poll goes on, so the callbacks of the flows parked here that reach other nodes still arrive. The drain waits until no flow is parked or in resume, at most `drain_timeout`. What is left then ends through the destroy sequence. A node that is killed drains nothing.

After the drain the pass through listener of the Micro Integrator waits until no request is in flight, and it keeps serving the connections that are still open. A client that keeps its connections open and goes on sending holds the node up, and the node refuses each of these requests after its backend call. In our runs this wait was 2.0 s on a machine that kept up with its load and about 40 s on a machine that did not. [A rolling restart with parked flows]({{base_path}}/reference/synapse-properties/message-stores/suspending-message-store/suspending-msg-store-use-case-rolling-restart/) has the numbers.

What to do: take a node out of the load balancer before it is stopped, so that no new request reaches it while it stops. We did not test with a load balancer in front of the nodes.

### A node without processor time loses callbacks to the grace period

When a node does not get the processor time its load needs, its poll falls behind, callbacks wait in the table longer than the grace period, another node removes them, and those flows end by their timeout. We saw it twice, both times when the machine of the test was out of processor time, with a grace period of 2000 ms.

In a run at 600 requests a second the processor of the machine slowed, and the backend of the test then took nearly all processor time of the machine. The oldest entry in the table became 8808 ms old. 292 flows had their callback accepted in time and still ended by their timeout, and 83 callbacks were refused after the write wait.

In a longer run at 1200 requests a second the processor of the machine slowed for the last 20 s. The table grew to 3198 entries and the oldest became 4709 ms old. 6148 flows ended by their timeout in those 20 s. For 4592 of them the callback itself came after the timeout, because the backend of the test was slow too. 1556 flows had their callback accepted in time and still ended by their timeout. All 1556 entries were younger than 5000 ms when they were removed. Their callbacks came about 3 s late and the timeout of the store was 5000 ms, so this does not prove that a grace period of 5000 ms would have saved them.

In both runs no answer had a wrong or a missing payload and no key had two ends.

What to do: give a node the processor time its rate needs, and keep the grace period clearly above the age the oldest entry reaches at your rate. Watch the line `Suspend store poll left <n> callbacks for the next tick, no free dispatch permit`, and the count of the table with the age of its oldest entry.

### Many timeouts at the same time

Many timeouts at the same time are answered slowly. The store looks for timeouts at a fixed interval: a tenth of the timeout, at least 500 ms and at most 5 s. At each look it starts the timeout sequence only for as many flows as the worker pool has free permits, 100 in all when the pool is not set, and it leaves the rest for the next look. For a look that leaves flows behind the node writes the line `Suspending store [<store>] put back <n> claims, no free dispatch permit`.

In our test 5000 flows with a timeout of 60 s reached their timeout within the same 10 s. The node ran the timeout sequence for 24 to 57 of them a second, and the timeout sequence of the last one ran about 105 s after its timeout was due. The clients of that test had closed their connections before, so the test shows the delay and no answer. So after an outage of a backend, when many parked flows reach their timeout together, a client can wait far longer than the timeout of the store.

What to do: give the client, or the load balancer in front of the nodes, a timeout of its own. Do not take the timeout of the store as the longest wait of a client.

## More points in short

1. The payload of a callback must be JSON or XML when it reaches the store. Another type fails the callback flow and nothing is kept, see [the payload of a callback]({{base_path}}/reference/synapse-properties/message-stores/suspending-message-store/suspending-msg-store-configuration-reference/#the-payload-of-a-callback).
2. The callback flow learns only that its callback was accepted. It does not learn the outcome of the resume.
3. A callback on another node waits at least until the next poll of the node that holds the flow. While that node has no free permit, it waits for further polls, and there is no fixed upper bound. On our test nodes with an empty table the client had its answer 103 to 270 ms after the callback was sent, in ten flows one after the other, 106 ms at the median.
4. A timeout means the result of the backend is not known. It does not mean the transaction failed.
5. After the resume the store no longer protects the client. The rest of the flow owns the connection, as after any non blocking call.
6. With registry none on several nodes, a callback that reaches the wrong node is lost. Only registry database has the table for it.
7. When the database is down, suspends go on and callbacks on the node of their flow go on. A callback on another node is refused, and the callback sent again after the outage continues the flow. The nodes go on by themselves when the database is back, no restart is needed.
