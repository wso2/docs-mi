# A Database Outage

The shared table is the only thing the nodes of WSO2 Micro Integrator share for this store. When its database is down, the store does not stop. A suspend runs no statement, so new requests still park. A callback that reaches the node of its flow still continues it. Only a callback that reaches another node is refused, and the same callback sent again after the outage continues its flow. The nodes go on by themselves when the database is back. No restart is needed.

<a href="{{base_path}}/assets/img/reference/suspending-message-store/suspend-store-database-outage.png"><img src="{{base_path}}/assets/img/reference/suspending-message-store/suspend-store-database-outage.png" title="With the database down a new request still parks, a callback on the node of its flow still continues it, and a callback on another node is refused" width="800" alt="With the database down a new request still parks, a callback on the node of its flow still continues it, and a callback on another node is refused"/></a>

## What happens

| What comes | With the database down |
| --- | --- |
| A new request | It parks. A suspend runs no statement, so a database that is slow or down does not delay or refuse it |
| A callback on the node of its flow | It continues the flow in memory. No statement runs |
| A callback on another node | Its entry cannot be written within the write wait, or the write fails. The callback is refused through the fault sequence of the callback flow. The store never answers with success for a callback it did not keep |
| An entry that was already in the table | It stays in the table. The poll of each node fails and tries again after 1 s |

The write wait is the key `write_wait`: how long a callback waits for its entry to be written, 2000 ms by default.

## The log lines

A callback that could not be kept. The answer to the sender carries the same sentence.

```text
Suspending store [<store>] could not keep the callback for key [<key>], <cause>. The callback is refused
```

The cause is the class name of the database error, its SQL state and its vendor code, or `the entry was not written within <n> ms` when the write wait passed. The store writes no text of the driver, no statement and no value of a callback into a log line or into an answer.

The poll and the writer of each node.

```text
Suspend store poll failed, <cause>
Suspend store writer could not write <n> statements, <cause>
```

A node that starts while the database refuses the connection writes this line every 5 s. It tries again by itself, and no restart is needed. Until then every suspend on a store with registry database is refused.

```text
Suspend store table is missing or unreachable, <cause>, retrying every 5000 ms
```

## The measured outcome

Test nodes with MySQL, two nodes in each test.

1. With the database stopped, a callback on the node of its flow was answered. A callback on the other node was refused, and the answer and the log line named the class, the SQL state and the vendor code. The same callback sent again after the start of the database continued its flow, with no restart of a node.
2. With the database paused for 20 s, the refused callbacks had in fact been written when the database answered again, and their flows continued from them. That was so for three of three flows. The callback sent again then found no flow and ended in the not found sequence with `EXPIRED_EVENT`.
3. After a lost connection a node is away from the database for 1.2 to 1.5 s. We measured that on five databases, with the poll interval of 200 ms: 1.3 to 1.5 s on MySQL in seven rounds, and 1.2 to 1.5 s on PostgreSQL, SQL Server, Oracle and DB2 in five rounds on two nodes each.
4. Connections closed under load. The test closes every connection of the store from the database side every 3 s, while 20 flows a second run for 30 s with every callback on the other node. The table below has the flows that ended by their timeout and not by their callback. No flow continued twice.

| Database | Grace period | Flows that ended by their timeout |
| --- | --- | --- |
| MySQL | 10 s | 17 of 600 |
| MySQL | 2 s | 2 of 600 |
| PostgreSQL | 10 s | 2 of 600 |
| SQL Server | 10 s | 2 of 600 |
| Oracle | 10 s | none of 600 |
| DB2 | 10 s | none of 600 |

A later run of the same test gave 4 of 600 on MySQL and none of 600 on PostgreSQL.

## Why a flow can still end by its timeout

When the connection to the database is lost while a commit of the writer is in flight, the node does not know the result. It starts nothing without a confirmed delete. When the database had in fact taken the delete, the entries are gone, and the callbacks of that one transaction are lost. Those flows end by their timeout. The node writes this line for each key.

```text
Suspending store [<store>] does not know the outcome of the claim of the callback entry of key [<key>], <cause>, nothing runs without a confirmed claim
```

A longer grace period does not help against this.

## What to do

1. The sender of a callback should send a refused callback again. The flow continues once.
2. The timeout sequence must treat the result of the backend as not known. It must not report the transaction as failed and must not start it again.
3. Set finite waits on the datasource: a maximum wait for a connection from the pool, and a connect timeout and a socket timeout of the driver. See [what the datasource needs]({{base_path}}/reference/synapse-properties/message-stores/suspending-message-store/suspending-msg-store-configuration-reference/#what-the-datasource-needs).
4. Keep the grace period clearly above the time a node is away after a lost connection plus one poll interval. Start with 5000 ms.

## What to keep in mind

A node that starts while its database takes the connection and does not answer is a special case. In our test on MySQL, with the database paused, the node wrote no line of the store for 150 s, because the MySQL driver has no time limit while it opens a connection unless the URL sets one. In that time a suspend on a store with registry database was refused with 500, and the text of the refusal said that no datasource is configured for suspending stores, although one was. When the database answered again, the node wrote the registered line within 135 ms, with no restart.
