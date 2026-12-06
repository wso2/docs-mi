# Performance

What the suspending message store of WSO2 Integrator: MI did under load in our tests. The numbers come first, then how to read them, then how they were taken.

!!! note
    Everything ran on one laptop class machine: the three nodes, the database, the backend of the test and the load clients. A run counts only when the machine started it cool, because a hot laptop slows its processor down. The numbers are not a rate for a server.

## Three nodes, two of three callbacks on another node

The requests go to the three nodes in turn. The backend of the test sends each callback after 2 s, to the three nodes in turn, so two of three callbacks reach another node and go through the shared table.

<img src="{{base_path}}/assets/img/reference/suspending-message-store/suspend-store-performance.png" title="On three nodes the database commits a second stay between 82 and 100 from 200 to 1200 requests a second, and the time the store adds grows from 157 to 279 ms at the median" width="800" alt="On three nodes the database commits a second stay between 82 and 100 from 200 to 1200 requests a second, and the time the store adds grows from 157 to 279 ms at the median"/>

| Requests a second | Length of the run | Requests, all answered | Time the store adds, median | Time the store adds, 99th percentile |
| --- | --- | --- | --- | --- |
| 200 | 180 s | 36000 | 157 ms | 364 ms |
| 300 | 180 s | 54000 | 156 ms | 363 ms |
| 600 | 180 s | 108000 | 168 ms | 378 ms |
| 1200 | 150 s | 180000 | 279 ms | 733 ms |

| Requests a second | Commits a second | Rows for each commit | Oldest entry in the table, 99th percentile and highest |
| --- | --- | --- | --- |
| 200 | 91 | 2.9 | 374 ms and 713 ms |
| 300 | 100 | 4.0 | 376 ms and 407 ms |
| 600 | 96 | 8.2 | 398 ms and 755 ms |
| 1200 | 82 | 19 | 886 ms and 1486 ms |

How to read the two tables.

1. The time the store adds is the time of the client minus the 2 s of the callback, over all flows, those through the table and those on the node of the flow together. It also holds the way from the request to the accept of the backend.
2. A row is one entry written or one entry deleted.
3. The commits stay near 100 a second while the rate grows six times, because the writer puts more rows into each commit. One writer thread for each node commits the statements of all callers that wait in one transaction.
4. The oldest entry in the table has to stay below the grace period of the store, which was 2000 ms in these runs. An entry that gets older is removed, and its flow ends by its timeout.

More from the same four runs.

| Requests a second | Callbacks through the table | Callbacks on the node of the flow | Entries in the table, median and highest | Processor of one node |
| --- | --- | --- | --- | --- |
| 200 | 24012 | 11988 | 22 and 91 | about a quarter of one core |
| 300 | 35995 | 18005 | 34 and 72 | 36 to 37 percent of one core |
| 600 | 71850 | 36150 | 70 and 245 | about half a core |
| 1200 | 119960 | 60040 | 238 and 687 | about one core |

In each of the four runs every node held two connections to the database, no callback of a waiting flow ended in the not found sequence, and every entry that was written was taken by the node of its flow. No node wrote a warning of the store, but for the lines with no free dispatch permit at 1200 requests a second.

At 1200 requests a second, which is 400 resumes a second for each node, the nodes wrote 601 lines `Suspend store poll left <n> callbacks for the next tick, no free dispatch permit` in 150 s, about one a second on each node. Nothing was lost. The line means that the node is at the bound of its permits and that callbacks wait longer in the table. [Size the store]({{base_path}}/reference/synapse-properties/message-stores/suspending-message-store/suspending-msg-store-how-to-size/#the-worker-pool-and-its-permits) explains it.

## One node, every callback on the node of its flow

| Requests a second | Length of the run | Requests, all answered | Time the store adds, median | Time the store adds, 99th percentile | Statements and commits |
| --- | --- | --- | --- | --- | --- |
| 500 | 180 s | 90000 | 1 ms | 7 ms | none |
| 1000 | 180 s | 180000 | 1 ms | 9 ms | none |
| 2000 | 180 s | 360000 | 10 ms | 192 ms | none |

The table stayed empty and the database saw no insert, no delete and no commit. The node held one connection, the one of the poll, because the writer had no work. It used about 0.8 of a core at 500 requests a second, about 1.7 cores at 1000 and about 5.8 cores at 2000.

## The heap of a parked flow

| Shape of the flow | Payload of 1 KB | Payload of 10 KB |
| --- | --- | --- |
| A call to a backend before the store | 76.1 KB | 81.5 KB |
| No call before the store | 116.9 KB | 160.3 KB |

We measured both shapes with 5000 flows parked on one node with a heap of 2 GB, after two full collections. The two values at a payload of 10 KB are corrected by exact counts of flows of the run before that were still ending.

## A run that the machine did not hold

A longer run at 1200 requests a second was offered for 180 s. For 160 s every request was answered, but for 486 that our own test tools lost when one process of the test backend ended. Then the processor of the laptop slowed from about 3060 MHz to about 800 MHz for 20 s, and 6148 flows ended by their timeout in those 20 s. No answer had a wrong or a missing payload, no key had two ends, the table was empty when the clients ended, and the nodes answered the next request with no restart. The operations guide tells what happens on [a node without processor time]({{base_path}}/reference/synapse-properties/message-stores/suspending-message-store/suspending-msg-store-operations-guide/#a-node-without-processor-time-loses-callbacks-to-the-grace-period).

## How the numbers were taken

All numbers on this page were measured on version 4.4.0 of the server.

A run is clean when no request failed, every answer carried the payload of its callback, no callback was lost and no flow ran twice. Every run in the tables above is clean.

1. The stores had a timeout of 5000 ms and a grace period of 2000 ms, and every key of `[suspend_store]` was at its default.
2. The database was MySQL 8.0.46.
3. Each row is one run at a fixed rate, for the time in the table. We did not search for the highest rate.
4. Every counted run started after a wait until the machine was cool.
5. The runs at 200 and 300 requests a second used three backend processes and three load clients, and the power profile balanced of the machine. The runs at 600 and 1200 requests a second and the runs on one node used a changed test backend, with six backend processes and six load clients, and the power profile performance.
6. The worker pool of the nodes was the default pool. We did not test a larger one.

## What our tests do not show

The rate on several nodes with a real network between the nodes and the database. Our nodes, the database and the load client ran on one machine. Measure the target rate and the whole transaction through the real path in your own environment, and size the grace period from the time a callback needs there.

## The other tests

The store was also tested for function, for a database that is down or slow, for lost connections on five databases, for the drain, the destroy and the redeploy, and for compatibility with the other stores of the server. The use case pages give the outcome of the test that belongs to each. The unit tests of the store and of the store mediator are 249 tests with no failure. They cover the races of two actors on one parked flow and the failure paths of the writer and of the poll.
