# Configuration reference

Every parameter of a suspending message store of WSO2 Micro Integrator, the two lines in the flows, and every key of `deployment.toml`, with its default and its range.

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

| Parameter&nbsp;of&nbsp;the&nbsp;store | Meaning |
| --- | --- |
| `correlation.property` | Name of the message context property that holds the key. Both flows set it before the store. The key must be new for every wait. It is ASCII letters, digits and the characters dot, underscore, colon, at sign, slash and hyphen, 1 to 255 characters. |
| `timeout` | Milliseconds a flow may stay parked. The store looks for timeouts at a fixed interval, a tenth of the timeout, at least 500 ms and at most 5 s. So the timeout sequence runs up to one interval after the timeout. That holds only while fewer flows time out in one interval than the worker pool has free permits. With more, the rest waits, see [the limit on many timeouts at the same time]({{base_path}}/reference/synapse-properties/message-stores/suspending-message-store/suspending-msg-store-operations-guide/#many-timeouts-at-the-same-time). |
| `onTimeout.sequence` | Runs on the parked message when the timeout passes. It decides what the client gets. |
| `onNotFound.sequence` | Runs on a new message when no flow took the callback. It has no client to answer. The message has the payload and the transport headers of the callback, the key under the correlation property, the store name in `SUSPEND_STORE` and the reason in `SUSPEND_REASON`. A property or a variable of the callback flow is not there, so put a value that the sequence needs in the payload or in a header of the callback before the store. |
| `onDestroy.sequence` | Runs on every parked message when the store is destroyed. When it is left out, `onTimeout.sequence` runs. It has to finish on the thread that runs it, a non blocking call inside it is not supported. |
| `max.entries` | Upper bound of parked flows of this store on one node. Beyond it a suspend is refused through the fault sequence. |
| `grace` | Milliseconds a callback that no flow has taken is kept. |
| `headers` | `keep` continues with the transport headers of the parked message. `replace` takes only the headers of the callback, and of a header that repeats only the first value. In both, `Content-Length`, `Transfer-Encoding`, `Connection` and `Host` are dropped, and the content type follows the payload of the callback. |
| `registry` | `database` for more than one node. `none` for one node, or for nodes where every callback is routed to the node of its flow. |

Every parameter is required except `onDestroy.sequence`. None has a default.

Three of the parameters name an outcome sequence. An outcome sequence is a sequence that the store runs when a wait does not end by a resume: `onTimeout.sequence` when no callback came, `onDestroy.sequence` when the store is destroyed, and `onNotFound.sequence` for a callback that no flow took. The correlation key is the value of the property that `correlation.property` names. It names one wait. The grace period is the value of `grace`.

## The reasons in SUSPEND_REASON

The not found sequence reads the reason from the property `SUSPEND_REASON`.

| Reason | When |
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

A callback that the store refuses for its payload goes to the fault sequence of the callback flow as well, with the reason in the property `ERROR_MESSAGE`. The node does not write the line above for it. [The payload of a callback](#the-payload-of-a-callback) has the rules.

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

More than one node needs a datasource and the section `[suspend_store]` in `<MI_HOME>/conf/deployment.toml` on every node. A node that runs only stores with registry none needs neither. The nodes that use one table are connected only through it, and a callback is matched by the store name and the correlation key on every node that uses the table. So all nodes that use one table must deploy the same stores.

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

| Key&nbsp;in&nbsp;deployment.toml | Default | Range | Meaning |
| --- | --- | --- | --- |
| `datasource` | none | | The id of the datasource of the shared table. Without it only stores with registry none work on the node. |
| `poll_interval` | 200 ms | 10 to 60000 | How often a node reads the open entries of the table. |
| `write_wait` | 2000 ms | 100 to 60000 | How long a callback waits for its entry to be written. |
| `max_trigger_payload` | 1048576 bytes | 1024 to 8388608 | Upper bound of the payload of a callback with its headers. |
| `drain_timeout` | 60000 ms | 0 to 3600000 | How long a graceful shutdown waits for parked flows. |

A value that is not a number or is outside its range logs one warning that names the key, and the default is used. `max_trigger_payload` has to be the same on all nodes that share the table, because a node sizes its reads from its own value.

The poll interval is `poll_interval`. The write wait is `write_wait`. The drain is the wait of a graceful shutdown for the parked flows, and `drain_timeout` is its bound.

The section with every key written out. The five keys below `datasource` are at their default.

```toml
[suspend_store]
datasource = "SUSPEND_STORE_DB"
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

The resumed flow runs on the worker pool of the Micro Integrator. The store hands every resume to it through a fixed number of permits, the maximum size of the pool. When no permit is free, a callback that arrives on the node of its flow runs the resumed flow on its own thread, and the node writes the `running inline` line. The answer to the callback then waits until the resumed flow ends or reaches a non blocking call. A callback that arrives through the table waits for the next poll, and for further polls while no permit is free. The pool has two keys under `[mediation]`.

| Key | When it is not set | What it is |
| --- | --- | --- |
| `synapse.core_threads` | 20 | the number of threads the pool keeps |
| `synapse.max_threads` | 100 | the maximum size of the pool |

We ran every test with the default pool and did not test a larger one. [Size the store]({{base_path}}/reference/synapse-properties/message-stores/suspending-message-store/suspending-msg-store-how-to-size/#the-worker-pool-and-its-permits) says when the pool matters.

## The headers of the resumed flow

`headers` set to `keep` continues with the transport headers of the parked message. `replace` continues with the headers of the callback only, and none of the parked message is kept. Of a header that the callback has more than once, `replace` carries only the first value. In both, `Content-Length`, `Transfer-Encoding`, `Connection` and `Host` are dropped, and the content type follows the payload of the callback.

## The payload of a callback

The store takes the payload of a callback as the callback flow holds it at the store mediator with `action="resume"`. The parked flow continues with that payload as its message. A callback that the store refuses for its payload goes to the fault sequence of the callback flow, and nothing is kept. [Troubleshooting]({{base_path}}/reference/synapse-properties/message-stores/suspending-message-store/suspending-msg-store-troubleshooting/) has the reason of each refusal with what to do.

### JSON or XML

The message type of the callback flow at the store decides if the payload is JSON or XML, because the Micro Integrator writes a message in its message type when it sends it. The content type counts only when the flow has no message type. The store reads the type in lower case and without its parameters.

| Family | Types |
| --- | --- |
| JSON | `application/json` and every type that ends with `+json` |
| XML | `application/xml`, `text/xml`, `application/soap+xml` and every type that ends with `+xml` |

Every other type is refused, and the reason names the type. So `text/plain`, `text/json`, `application/octet-stream` and a form post, `application/x-www-form-urlencoded`, are refused.

A payload factory sets the type of the body it builds. So a callback flow that builds a new body with a payload factory resumes the parked flow with that body and its type. A JSON callback that a mediator changed or replaced through its XML form, for example an enrich with an XPath target or a script that sets the body with `setPayloadXML`, resumes with that form written as JSON, as the Micro Integrator would send it.

A body with no content is refused as empty. An XML body must have one element at the top. A body with more than one is refused. The same holds for a JSON callback that a mediator changed through its XML form. The store keeps the element with the namespace declarations that are in scope on it, so a prefix inside a value still resolves after the resume. A declaration of the SOAP envelope namespace is the exception. It is not carried, so a prefix inside a value that points to that namespace resolves by the declarations of the parked message. A name with no prefix inside a value takes the default namespace of the parked message, when the envelope or the body of the parked message declares one and the callback declares none. An `xml:lang` that is set on the envelope or on the body of a SOAP callback, and not on the payload element, is not carried.

### What the parked flow continues with

The parked flow continues with the payload of the callback in its type. Its content type is the type that the store read, without parameters, and its charset is UTF 8.

What ran in the parked flow before the store does not change this. A call before the store, blocking or not, with or without a source or a target on a property or a variable, leaves nothing that changes the payload after the resume.

### The charset of a JSON callback

The store reads a JSON callback in the charset that its content type names at the store, and in UTF 8 when it names none. `US-ASCII` counts as UTF 8. Send callbacks as UTF 8.

A JSON callback is refused in these cases, and the reason names the charset.

1. The content type names a charset that the Micro Integrator does not know.
2. The body is not valid in the charset, or the text read in that charset is not JSON. A sender that names a wrong charset gives this. So does a mediator that changes the content type of a callback in another charset before the store. This case holds only for an object or an array.
3. The content type names a charset other than UTF 8, and the body holds text outside ASCII that is valid UTF 8. The store cannot tell if that is UTF 8 text, for example a new body that a mediator wrote, or text of the named charset.
4. A mediator worked on the XML form of a callback in another charset, for example an enrich with an XPath target, or gave it an XML type. To build the XML form of a JSON body the Micro Integrator reads it as UTF 8, so text of the other charset is lost in it. The same holds when a mediator read a callback in another charset as UTF 8 and lost characters of it.
5. The body is a single JSON value that is not an object or an array, for example a string, and the content type names a charset other than UTF 8. For such a body the Micro Integrator builds the XML form in every case, and reads the body as UTF 8 for it, so text of the other charset is lost as in case 4.

A single JSON value that is labelled UTF 8, or has no charset, and holds bytes that are not valid UTF 8 is not refused. It resumes with the replacement character in place of those bytes, as the Micro Integrator would send it.

Cases 3, 4 and 5 need text outside ASCII. Text that is only ASCII is not refused for them. When a callback must come in another charset, do not change its body or its content type before the store.

Case 3 also refuses two kinds of callback that no mediator changed. UTF 8 text sent under a content type that names another charset is refused when it holds text outside ASCII. Short text in a charset such as `GBK`, `EUC-KR` or `Shift_JIS` can happen to be valid UTF 8, and is then refused too. Send callbacks as UTF 8.

The store has no rule for the charset of an XML callback. When the Micro Integrator builds the body, it reads the callback in its own charset.

### A callback with no type, a form post and a GET

A POST with no `Content-Type` header gets the content type `application/octet-stream` from the Micro Integrator, which keeps its body as bytes. The store refuses it, and the reason names `application/octet-stream`. A body kept as bytes is refused in both families, also when the callback flow only sets the message type to JSON. The same holds for a callback of another type that the Micro Integrator keeps as bytes, for example `application/pdf`, whose flow only sets the message type to JSON or XML. The reason then names `application/octet-stream`. When the callback flow builds a body before the store, for example with a payload factory, the parked flow resumes with that body.

A form post, of the type `application/x-www-form-urlencoded`, is refused. When the Micro Integrator builds a form body it sets the message type to that type, so the reason names `application/x-www-form-urlencoded`.

A callback flow that sets the property `messageType` with the scope `axis2` to `application/xml` before the store resumes the parked flow with the XML form of the fields. With `application/json` the parked flow resumes with the same fields as JSON. For example the form body below

```text
status=COMPLETED
```

resumes the parked flow with this payload when the flow sets `application/xml`, and with `{"xformValues":{"status":"COMPLETED"}}` when it sets `application/json`.

```xml
<xformValues><status>COMPLETED</status></xformValues>
```

A GET carries no body, to an API and to a proxy service, with or without a query. The store refuses it as empty.

### SOAP

A `text/xml` callback resumes the parked flow as a SOAP 1.1 message, and an `application/soap+xml` callback as a SOAP 1.2 message. Where the parked message has the other version, the store converts its envelope. The SOAP header blocks of the parked message are kept in both cases. Of a SOAP callback the store keeps the element in its body and not its header blocks. With any other type the parked message keeps its SOAP version.

A `text/xml` callback with no `SOAPAction` header is read by the Micro Integrator as plain XML. The body of the resumed flow is then the whole envelope that was sent. With a `SOAPAction` header it is read as SOAP, and the body is the payload of the envelope.

A callback whose body is a SOAP fault, the `Fault` element of SOAP 1.1 or SOAP 1.2, is refused with the reason `Callback trigger for key [<key>] refused, the body is a SOAP fault`. The parked flow keeps waiting, and it ends by its timeout sequence when no other callback comes. A callback flow that has to pass a failure on turns the fault into a normal element before the store, for example with a payload factory that writes its own element with the code and the reason of the fault.

### The size of a callback

`max_trigger_payload` is the upper bound of a callback. It counts the payload as the store keeps it, in UTF 8, and every header name and value of the callback, in UTF 8. The headers include the ones that the Micro Integrator adds itself, for example `activityid`, 46 bytes, which it adds when the request has none. So a callback whose payload and sent headers come exactly to the bound can still be refused. The count can differ from the bytes that were sent, for example for a callback in another charset. A callback over the bound is refused before anything is written.
