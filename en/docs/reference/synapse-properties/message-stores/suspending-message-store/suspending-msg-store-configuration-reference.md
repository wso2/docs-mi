# Configuration reference

Every parameter of a suspending message store of WSO2 Integrator: MI, the two lines in the flows, and every key of `deployment.toml`, with its default and its range.

## The store

```xml
<messageStore xmlns="http://ws.apache.org/ns/synapse" name="PENDING_REQUESTS" class="org.apache.synapse.message.store.impl.suspend.SuspendMessageStore">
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

The class is `org.apache.synapse.message.store.impl.suspend.SuspendMessageStore`. The values above are the ones of the sample. They are for a person with two terminals and are not a recommendation.

## The parameters of a store

| <span style="display:inline-block;min-width:180px">Parameter</span> | Meaning |
| --- | --- |
| `correlation.property` | Name of the message context property that holds the key. Both flows set it before the store. The key must be new for every wait. It is ASCII letters, digits and the characters dot, underscore, colon, at sign, slash and hyphen, 1 to 255 characters. |
| `timeout` | Milliseconds a flow may stay parked. The store looks for timeouts at a fixed interval, a tenth of the timeout, at least 500 ms and at most 5 s. So the timeout sequence runs up to one interval after the timeout. That holds only while fewer flows time out in one interval than the worker pool has free permits. With more, the rest waits, see [the limit on many timeouts at the same time]({{base_path}}/reference/synapse-properties/message-stores/suspending-message-store/suspending-msg-store-operations-guide/#many-timeouts-at-the-same-time). |
| `onTimeout.sequence` | Runs on the parked message when the timeout passes. It decides what the client gets. |
| `onNotFound.sequence` | Runs on the callback message when no flow took the callback. It has no client to answer. The key is under the correlation property, the store name is in `SUSPEND_STORE` and the reason is in `SUSPEND_REASON`. |
| `onDestroy.sequence` | Runs on every parked message when the store is destroyed. When it is left out, `onTimeout.sequence` runs. It has to finish on the thread that runs it, a non blocking call inside it is not supported. |
| `max.entries` | Upper bound of parked flows of this store on one node. Beyond it a suspend is refused through the fault sequence. |
| `grace` | Milliseconds a callback that no flow has taken is kept. |
| `headers` | `keep` continues with the transport headers of the parked message. `replace` takes the headers of the callback. In both, `Content-Length`, `Transfer-Encoding`, `Connection` and `Host` are dropped, and the content type follows the payload of the callback. |
| `registry` | `database` for more than one node. `none` for one node, or for nodes where every callback is routed to the node of its flow. |

Every parameter is required except `onDestroy.sequence`. None has a default.

Three of the parameters name an outcome sequence. An outcome sequence is a sequence that the store runs when a wait does not end by a resume: `onTimeout.sequence` when no callback came, `onDestroy.sequence` when the store is destroyed, and `onNotFound.sequence` for a callback that no flow took. The correlation key is the value of the property that `correlation.property` names. It names one wait. The grace period is the value of `grace`.

## The reasons in SUSPEND_REASON

The not found sequence reads the reason from the property `SUSPEND_REASON`.

| <span style="display:inline-block;min-width:125px">Reason</span> | When |
| --- | --- |
| `EXPIRED_EVENT` | No flow took the callback within the grace period. With registry database this is the only reason. |
| `DUPLICATE` | Registry none only. The flow of the key is being taken at that moment, or a callback for the key is already kept. |
| `NOT_FOUND` | Registry none only. The node already keeps as many callbacks with no flow as `max.entries` allows. |
| `STORE_GONE` | Registry none only. The store was destroyed while it kept the callback in memory. |

## The two lines in the flows

```xml
<!-- the flow that waits, after the call to the backend -->
<store messageStore="PENDING_REQUESTS"/>
<respond/>

<!-- the callback flow -->
<store messageStore="PENDING_REQUESTS" action="resume"/>
<respond/>
```

The attribute `action` is absent or `resume`. Without it the store mediator parks the flow: the store keeps the message and the place in the flow, no thread is held, and the client connection stays open. With `action="resume"` the store mediator continues the parked flow that waits under the key, from the mediator after its store mediator, with the payload of the callback as the message.

`action="resume"` against a store that is not a suspending message store is a deployment error. The store and the flows that use it go in one CAR.

## The reasons of a refusal

A suspend or a callback that the store refuses goes to the fault sequence of its flow, and the node writes one WARN line with the reason.

```text
Suspending store [<store>] refused key [<key>], <reason>
```

The reason is one of: store draining, capacity reached, duplicate key, empty continuation stack, registry failure, key missing, key invalid.

## What the store does not support

1. A message processor. A message processor cannot be attached to a suspending message store. The store gives out no message producer and no message consumer. So a message processor that names the store cannot work, and the node writes this ERROR line.

    ```text
    Suspending store [<store>] does not support message producers or consumers, a message processor cannot be attached to it
    ```

2. The `sequence` attribute of the Store mediator. A Store mediator that names a suspending message store and has the `sequence` attribute is refused with the error below. The check runs when the flow is deployed, when the mediator is initialised and each time the mediator runs. A mediator that reads the name of the store from the message is checked only when it runs.

    ```text
    Store mediator sequence attribute is not supported with the suspending store [<store>]
    ```

3. Two parameters of other message stores, `store.producer.guaranteed.delivery.enable` and `store.failover.message.store.name`. A suspending message store that has one of them fails when it is deployed, with this error.

    ```text
    Suspending store [<store>] parameter [<name>] is not supported on a suspending store
    ```

4. The management of single messages. A parked flow cannot be taken out of the store by hand. An operation that removes a message or clears the store is refused with the error below, where the operation is `remove` or `clear`, and the parked flows stay as they are. An operation that reads one message gets nothing, and the list of all messages is empty. The size of the store is the number of flows that are parked on the node.

    ```text
    Suspending store [<store>] does not support the administrative operation [<operation>]
    ```

## The keys in deployment.toml

More than one node needs a datasource and the section `[suspend_store]` in `<MI_HOME>/conf/deployment.toml` on every node. A node that runs only stores with registry none needs neither.

```toml
[[datasource]]
id = "SUSPEND_STORE_DB"
url = "jdbc:mysql://<DB_HOST>:3306/<DB_NAME>?rewriteBatchedStatements=true"
username = "<DB_USER>"
password = "<DB_PASSWORD>"
driver = "com.mysql.cj.jdbc.Driver"
pool_options.maxActive = 50
pool_options.maxWait = 60000
pool_options.testOnBorrow = true

[suspend_store]
datasource = "SUSPEND_STORE_DB"
```

The keys of `[suspend_store]`.

| <span style="display:inline-block;min-width:170px">Key</span> | Default | Range | Meaning |
| --- | --- | --- | --- |
| `datasource` | none | | The id of the datasource of the shared table. Without it only stores with registry none work on the node. |
| `group_id` | default | | Nodes see the callbacks of each other only inside one group. Services that share a database set different groups. |
| `poll_interval` | 200 ms | 10 to 60000 | How often a node reads the open entries of the table. |
| `write_wait` | 2000 ms | 100 to 60000 | How long a callback waits for its entry to be written. |
| `max_trigger_payload` | 1048576 bytes | 1024 to 8388608 | Upper bound of the payload of a callback with its headers. |
| `drain_timeout` | 60000 ms | 0 to 3600000 | How long a graceful shutdown waits for parked flows. |

A value that is not a number or is outside its range logs one warning that names the key, and the default is used. `max_trigger_payload` has to be the same on all nodes of a group, because a node sizes its reads from its own value.

The poll interval is `poll_interval`. The write wait is `write_wait`. The drain is the wait of a graceful shutdown for the parked flows, and `drain_timeout` is its bound.

The section with every key written out. The five keys below `datasource` are at their default.

```toml
[suspend_store]
datasource = "SUSPEND_STORE_DB"
group_id = "default"
poll_interval = 200
write_wait = 2000
max_trigger_payload = 1048576
drain_timeout = 60000
```

## What the datasource needs

1. Finite waits. Set a maximum wait for a connection from the pool, and a connect timeout and a socket timeout of the driver. The example above sets the first and leaves the two timeouts of the driver out. Set them in the URL of the datasource, the way the driver of your database documents it. We did not test the URL with those two timeouts set.
2. On MySQL, `rewriteBatchedStatements=true` in the URL. See [the limit on MySQL]({{base_path}}/reference/synapse-properties/message-stores/suspending-message-store/suspending-msg-store-operations-guide/#mysql-needs-rewritebatchedstatementstrue).
3. Two connections for each node. The store takes at most two connections of the pool at a time, one for its writer and one for its poll. The pool options of the example are the ones our test nodes ran with. We did not test a smaller pool.

The store sets a time limit of 5 s on every statement and a network timeout of 10 s on its connections where the driver supports that.

## The worker pool

The resumed flow runs on the worker pool of the server. The store hands every resume to it through a fixed number of permits, the maximum size of the pool. The pool has two keys under `[mediation]`.

| Key | When it is not set | What it is |
| --- | --- | --- |
| `synapse.core_threads` | 20 | the number of threads the pool keeps |
| `synapse.max_threads` | 100 | the maximum size of the pool |

We ran every test with the default pool and did not test a larger one. [Size the store]({{base_path}}/reference/synapse-properties/message-stores/suspending-message-store/suspending-msg-store-how-to-size/#the-worker-pool-and-its-permits) says when the pool matters.

## The headers of the resumed flow

`headers` set to `keep` continues with the transport headers of the parked message. `replace` takes the headers of the callback. In both, `Content-Length`, `Transfer-Encoding`, `Connection` and `Host` are dropped, and the content type follows the payload of the callback.

## The payload of a callback

The payload of a callback must be JSON or XML. Another content type fails the callback flow and nothing is kept. The payload with its headers has an upper bound, `max_trigger_payload`. It counts the bytes of the payload and of every header name and value of the callback, in UTF 8. A callback over it is refused before anything is written.
