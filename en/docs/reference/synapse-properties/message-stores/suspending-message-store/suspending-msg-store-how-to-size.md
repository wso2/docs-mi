# Size the store

This guide gives the rules to size a suspending message store of WSO2 Micro Integrator: the parked flows, the heap, the database, the timeouts and the worker pool. Each rule says what it is based on.

## Steps

1. Count the parked flows. The number of parked flows is the rate times the mean wait. For example, at 500 requests a second and a mean wait of 10 s about 5000 flows are parked over all nodes at one time. A node holds its share.

2. Set `max.entries` above the share of a node, with room for uneven load, and so that it fits the heap of the node.

3. Size the heap from the shape of your flow.

    | Shape of the flow | Heap for each parked flow at a payload of 1 KB | At 10 KB |
    | --- | --- | --- |
    | A call to a backend before the store | about 76 KB | about 82 KB |
    | No call before the store | about 117 KB | about 160 KB |

    We measured these with 5000 flows parked on one node with a heap of 2 GB. A flow with a call before the store parks the answer of the backend. A flow with no call before the store parks the request of the client, and the request and its copy are both in the heap while the flow is parked.

4. Count the statements. A flow whose callback reaches its own node costs no statement. A flow whose callback reaches another node costs one insert, one read and one delete. With no routing and an even spread over x nodes, x minus 1 out of x callbacks reach another node. The commits are shared, so they do not grow with that rate.

5. Count the connections. Two for each node at most.

6. Set the grace period. Start with 5000 ms. Then check it in your own environment: it must stay clearly above the time a callback needs to reach its flow through the table at your rate, at the 99th percentile. The table holds two kinds of entries. A callback on its way to the node of its flow stays until that node takes it. In our test at 1200 requests a second, with two of three callbacks through the table, the table held 238 entries at the median and 687 at the highest, and every entry was taken by the node of its flow. A callback with no flow stays for the grace period, so these entries are the rate of callbacks with no flow times the grace period.

7. Set the timeout of the store below the socket timeout of the transport and below the timeout of the client. That is the responsibility of the user. The timeout of the client is still the one that bounds its wait.

8. Check `write_wait`. A callback on another node holds its transport thread until its entry is committed, at most this long. The default is 2000 ms.

9. Check `drain_timeout`. On Kubernetes a rolling update drains each pod. The termination grace period of the pod, `terminationGracePeriodSeconds`, must be above the drain, the destroy, the wait of the listener after the drain and the wait for requests in service together. The drain takes at most `drain_timeout`. [Stop a node safely]({{base_path}}/reference/synapse-properties/message-stores/suspending-message-store/suspending-msg-store-how-to-stop-node/) gives the bounds of the two waits and what we measured.

10. Check `max_trigger_payload`. It counts the bytes of the payload and of every header name and value of the callback, in UTF 8. A callback over it is refused before anything is written. The default is 1048576 and the largest value is 8388608. A callback of the largest size was written and read back equal on PostgreSQL, SQL Server, Oracle and DB2.

11. Check the worker pool. The resumed flow runs on the worker pool of the Micro Integrator, the one that clone and iterate use. A blocking call after the store holds a worker thread for its time.

## Verify

Watch three things under your own load.

1. The count of the table and the age of its oldest entry. That age is the current time minus the lowest `CREATED_AT` of the table, a time in milliseconds on the clock of the node that wrote the entry. It has to stay clearly below the grace period.
2. The line with no free dispatch permit, see [the worker pool and its permits](#the-worker-pool-and-its-permits). A node that writes it again and again is at the bound of its worker pool.
3. The not found sequence. A callback of a flow that still waits must not end in it.

## The grace period

The grace period is how long a callback that no flow has taken is kept. It has a lower bound. A callback that its node takes later than the grace period can be lost, because another node may have removed the entry by then.

After a lost connection a node is away from the database for 1.2 to 1.5 s. So the grace period must be clearly above that time plus one poll interval. We recommend 5000 ms as the start value. That is about three times the lower bound we measured. Our tests ran with 2000 ms and with 10000 ms. Only the sample, with a few requests by hand, ran with 5000 ms.

In our load test on three nodes the oldest entry in the table was 755 ms old at the most up to 600 requests a second and 1486 ms at 1200, against the grace period of 2000 ms of the test stores.

A longer grace period has a price: the not found sequence of a callback with no flow runs later, and such entries stay longer in the table. When the nodes that share the table do not all have the same stores, keep the grace period below 10 minutes, see [a node removes an entry for a store it does not have]({{base_path}}/reference/synapse-properties/message-stores/suspending-message-store/suspending-msg-store-operations-guide/#a-node-removes-an-entry-for-a-store-it-does-not-have).

## The worker pool and its permits

The store hands every resume to the worker pool of the Micro Integrator through a fixed number of permits. That number is the maximum size of the pool, 100 when it is not set. The pool has two keys under `[mediation]` in `deployment.toml`.

| Key | When it is not set | What it is |
| --- | --- | --- |
| `synapse.core_threads` | 20 | the number of threads the pool keeps |
| `synapse.max_threads` | 100 | the maximum size of the pool |

A resume from the table holds its permit from before the node takes the entry until the resumed flow has ended. When a poll finds more entries than free permits, the node writes this line. A callback that arrives through the table waits for the next poll, and for further polls while no permit is free.

```text
Suspend store poll left <n> callbacks for the next tick, no free dispatch permit
```

At 1200 requests a second on three nodes, which is 400 resumes a second for each node, the nodes wrote 601 lines with no free dispatch permit in 150 s, about one a second on each node. Nothing was lost. The store added 279 ms at the median, against 168 ms at 600 requests a second, where the line did not come once. So the line by itself is not an error. It means that the node is at the bound of its permits and that callbacks wait longer in the table, which uses up the room under the grace period.

When no permit is free, a callback that arrives on the node of its flow runs the resumed flow on its own thread, and the node writes this line. The answer to the callback then waits until the resumed flow ends or reaches a non blocking call.

```text
Suspending store [<store>] has no free dispatch permit for key [<key>], running inline
```

A node that is meant to take more than about 400 resumes a second can need a larger worker pool. We ran every test with the default pool and did not test a larger one.

## What our tests do not show

The rate on several nodes with a real network between the nodes and the database. Our nodes, the database and the load client ran on one machine. Measure the target rate and the whole transaction through the real path in your own environment, and size the grace period from the time a callback needs there.

## Undo

Every value of this guide is a parameter of the store or a key of `deployment.toml`. Put the old value back, deploy the CAR again or start the node again.
