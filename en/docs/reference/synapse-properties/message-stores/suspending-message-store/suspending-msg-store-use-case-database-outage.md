# A database outage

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

## The artifacts

The sample of the [quick start]({{base_path}}/reference/synapse-properties/message-stores/suspending-message-store/suspending-msg-store-quick-start/) on two nodes, with one line changed: its endpoint calls a test backend on port 7290, and the test backend sends the callback by itself, to the node and after the wait that each request sets. These are the artifacts as we ran them.

=== "API"
    ```xml
    <api xmlns="http://ws.apache.org/ns/synapse" name="SuspendResumeSampleApi" context="/sample">
        <resource methods="POST" uri-template="/orders" faultSequence="SampleFaultSeq">
            <inSequence>
                <property name="CORRELATION_ID" expression="$trp:X-Correlation-Id"/>
                <filter source="boolean($ctx:CORRELATION_ID)" regex="false">
                    <then>
                        <property name="CORRELATION_ID" expression="get-property('MessageID')"/>
                    </then>
                    <else/>
                </filter>
                <header name="X-Correlation-Id" scope="transport" expression="$ctx:CORRELATION_ID"/>
                <call>
                    <endpoint key="CoreSystemEndpoint"/>
                </call>
                <store messageStore="PENDING_REQUESTS"/>
                <payloadFactory media-type="json">
                    <format>{"key":"$1","result":$2}</format>
                    <args>
                        <arg evaluator="xml" expression="$ctx:CORRELATION_ID"/>
                        <arg evaluator="json" expression="$"/>
                    </args>
                </payloadFactory>
                <respond/>
            </inSequence>
        </resource>
        <resource methods="POST" uri-template="/callback" faultSequence="SampleFaultSeq">
            <inSequence>
                <property name="CORRELATION_ID" expression="$trp:X-Correlation-Id"/>
                <store messageStore="PENDING_REQUESTS" action="resume"/>
                <payloadFactory media-type="json">
                    <format>{"ack":true}</format>
                    <args/>
                </payloadFactory>
                <respond/>
            </inSequence>
        </resource>
        <resource methods="POST" uri-template="/local/orders" faultSequence="SampleFaultSeq">
            <inSequence>
                <property name="CORRELATION_ID" expression="$trp:X-Correlation-Id"/>
                <filter source="boolean($ctx:CORRELATION_ID)" regex="false">
                    <then>
                        <property name="CORRELATION_ID" expression="get-property('MessageID')"/>
                    </then>
                    <else/>
                </filter>
                <header name="X-Correlation-Id" scope="transport" expression="$ctx:CORRELATION_ID"/>
                <call>
                    <endpoint key="CoreSystemEndpoint"/>
                </call>
                <store messageStore="PENDING_REQUESTS_LOCAL"/>
                <payloadFactory media-type="json">
                    <format>{"key":"$1","result":$2}</format>
                    <args>
                        <arg evaluator="xml" expression="$ctx:CORRELATION_ID"/>
                        <arg evaluator="json" expression="$"/>
                    </args>
                </payloadFactory>
                <respond/>
            </inSequence>
        </resource>
        <resource methods="POST" uri-template="/local/callback" faultSequence="SampleFaultSeq">
            <inSequence>
                <property name="CORRELATION_ID" expression="$trp:X-Correlation-Id"/>
                <store messageStore="PENDING_REQUESTS_LOCAL" action="resume"/>
                <payloadFactory media-type="json">
                    <format>{"ack":true}</format>
                    <args/>
                </payloadFactory>
                <respond/>
            </inSequence>
        </resource>
        <resource methods="POST" uri-template="/core" faultSequence="SampleFaultSeq">
            <inSequence>
                <payloadFactory media-type="json">
                    <format>{"accepted":true}</format>
                    <args/>
                </payloadFactory>
                <property name="HTTP_SC" value="202" scope="axis2"/>
                <respond/>
            </inSequence>
        </resource>
    </api>
    ```
=== "Message stores"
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
    ```xml
    <messageStore xmlns="http://ws.apache.org/ns/synapse" name="PENDING_REQUESTS_LOCAL" class="org.apache.synapse.message.store.impl.suspend.SuspendMessageStore">
        <parameter name="correlation.property">CORRELATION_ID</parameter>
        <parameter name="timeout">30000</parameter>
        <parameter name="onTimeout.sequence">PendingTimeoutSeq</parameter>
        <parameter name="onNotFound.sequence">CallbackNotFoundSeq</parameter>
        <parameter name="onDestroy.sequence">PendingDestroySeq</parameter>
        <parameter name="max.entries">1000</parameter>
        <parameter name="grace">5000</parameter>
        <parameter name="headers">keep</parameter>
        <parameter name="registry">none</parameter>
    </messageStore>
    ```
=== "Timeout sequence"
    ```xml
    <sequence xmlns="http://ws.apache.org/ns/synapse" name="PendingTimeoutSeq">
        <payloadFactory media-type="json">
            <format>{"error":"TIMEOUT","key":"$1"}</format>
            <args>
                <arg evaluator="xml" expression="$ctx:CORRELATION_ID"/>
            </args>
        </payloadFactory>
        <property name="HTTP_SC" value="504" scope="axis2"/>
        <respond/>
    </sequence>
    ```
=== "Destroy sequence"
    ```xml
    <sequence xmlns="http://ws.apache.org/ns/synapse" name="PendingDestroySeq">
        <payloadFactory media-type="json">
            <format>{"error":"DESTROYED","key":"$1"}</format>
            <args>
                <arg evaluator="xml" expression="$ctx:CORRELATION_ID"/>
            </args>
        </payloadFactory>
        <property name="HTTP_SC" value="503" scope="axis2"/>
        <respond/>
    </sequence>
    ```
=== "Not found sequence"
    ```xml
    <sequence xmlns="http://ws.apache.org/ns/synapse" name="CallbackNotFoundSeq">
        <log level="custom">
            <property name="CALLBACK_WITH_NO_FLOW" expression="$ctx:CORRELATION_ID"/>
            <property name="REASON" expression="$ctx:SUSPEND_REASON"/>
            <property name="STORE" expression="$ctx:SUSPEND_STORE"/>
        </log>
    </sequence>
    ```
=== "Fault sequence"
    ```xml
    <sequence xmlns="http://ws.apache.org/ns/synapse" name="SampleFaultSeq">
        <filter source="boolean($axis2:HTTP_SC)" regex="false">
            <then>
                <property name="HTTP_SC" value="500" scope="axis2"/>
            </then>
            <else/>
        </filter>
        <payloadFactory media-type="json">
            <format>{"error":"FAULT","key":"$1","message":"$2"}</format>
            <args>
                <arg evaluator="xml" expression="$ctx:CORRELATION_ID"/>
                <arg evaluator="xml" expression="$ctx:ERROR_MESSAGE"/>
            </args>
        </payloadFactory>
        <respond/>
    </sequence>
    ```
=== "Endpoint"
    ```xml
    <endpoint xmlns="http://ws.apache.org/ns/synapse" name="CoreSystemEndpoint">
        <address uri="http://localhost:7290/core">
            <timeout>
                <duration>10000</duration>
                <responseAction>fault</responseAction>
            </timeout>
            <suspendOnFailure>
                <errorCodes>-1</errorCodes>
                <initialDuration>0</initialDuration>
                <progressionFactor>1.0</progressionFactor>
                <maximumDuration>0</maximumDuration>
            </suspendOnFailure>
            <markForSuspension>
                <errorCodes>-1</errorCodes>
            </markForSuspension>
        </address>
    </endpoint>
    ```
=== "Test backend"
    ```python
    import argparse, http.client, itertools, json, threading, time
    from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
    from urllib.parse import urlsplit

    ARGS = None
    TURN = itertools.count()
    LOCK = threading.Lock()
    COUNT = {"requests": 0, "callbacks_200": 0, "callbacks_refused": 0, "callbacks_no_answer": 0, "callbacks_sent_again": 0}

    def log(text):
        t = time.time()
        print("%s.%03d %s" % (time.strftime("%H:%M:%S", time.localtime(t)), int(t * 1000) % 1000, text), flush=True)

    def count(name):
        with LOCK:
            COUNT[name] += 1

    def callback(url, key, attempt=1):
        u = urlsplit(url)
        body = json.dumps({"key": key, "status": "COMPLETED", "at": time.strftime("%H:%M:%S")}).encode()
        try:
            c = http.client.HTTPConnection(u.hostname, u.port, timeout=15)
            c.request("POST", u.path, body=body, headers={"Content-Type": "application/json", "X-Correlation-Id": key})
            r = c.getresponse(); r.read(); c.close()
            what = "status=%d" % r.status
            count("callbacks_200" if r.status == 200 else "callbacks_refused")
            if r.status == 200:
                log("callback key=%s to=%s %s" % (key, url, what)); return
        except Exception as e:
            what = "NO ANSWER %s" % e
            count("callbacks_no_answer")
        if attempt < ARGS.tries:
            count("callbacks_sent_again")
            log("callback key=%s to=%s %s, sent again in 1 s, try %d of %d" % (key, url, what, attempt + 1, ARGS.tries))
            t = threading.Timer(1.0, callback, args=(url, key, attempt + 1)); t.daemon = True; t.start()
        else:
            log("callback key=%s to=%s %s, given up after %d tries" % (key, url, what, attempt))

    class Handler(BaseHTTPRequestHandler):
        protocol_version = "HTTP/1.1"
        def log_message(self, *a):
            pass
        def read_body(self):
            if "chunked" in (self.headers.get("Transfer-Encoding") or "").lower():
                data = b""
                while True:
                    size = int(self.rfile.readline().split(b";")[0].strip() or b"0", 16)
                    if size == 0:
                        while self.rfile.readline().strip():
                            pass
                        return data
                    data += self.rfile.read(size); self.rfile.readline()
            n = int(self.headers.get("Content-Length") or 0)
            return self.rfile.read(n) if n else b""
        def answer(self, status, obj):
            data = json.dumps(obj).encode()
            self.send_response(status)
            self.send_header("Content-Type", "application/json")
            self.send_header("Content-Length", str(len(data)))
            self.end_headers(); self.wfile.write(data)
        def do_GET(self):
            with LOCK:
                snap = dict(COUNT)
            self.answer(200, snap)
        def do_POST(self):
            self.read_body()
            h = self.headers
            key = h.get("X-Correlation-Id") or "no-key"
            mode = (h.get("X-Backend-Mode") or "normal").lower()
            delay = float(h.get("X-Backend-Delay-Ms") or ARGS.delay * 1000) / 1000.0
            url = h.get("X-Backend-Callback-Url") or (ARGS.callbacks[next(TURN) % len(ARGS.callbacks)] if ARGS.callbacks else None)
            count("requests")
            if mode == "none" or not url:
                log("request key=%s, no callback" % key)
            elif mode == "early":
                log("request key=%s, callback at once to %s, the 202 is held back 500 ms" % (key, url))
                threading.Thread(target=callback, args=(url, key), daemon=True).start()
                time.sleep(0.5)
            else:
                log("request key=%s, callback in %.1f s to %s" % (key, delay, url))
                t = threading.Timer(delay, callback, args=(url, key)); t.daemon = True; t.start()
            self.answer(202, {"accepted": True, "key": key})
            log("acked key=%s" % key)

    def main():
        global ARGS
        ap = argparse.ArgumentParser(description="test backend: 202 at once, the callback later")
        ap.add_argument("--port", type=int, default=7290)
        ap.add_argument("--delay", type=float, default=17.0, help="seconds before the callback, default 17")
        ap.add_argument("--callbacks", nargs="*", default=[], help="callback URLs, used in turn")
        ap.add_argument("--tries", type=int, default=5, help="how often a callback is sent until it is answered with 200, default 5")
        ARGS = ap.parse_args()
        ThreadingHTTPServer.request_queue_size = 512
        srv = ThreadingHTTPServer(("127.0.0.1", ARGS.port), Handler)
        srv.daemon_threads = True
        log("test backend on port %d, delay %.1f s, callbacks in turn to %s" % (ARGS.port, ARGS.delay, ARGS.callbacks or "nobody"))
        try:
            srv.serve_forever()
        except KeyboardInterrupt:
            pass

    if __name__ == "__main__":
        main()
    ```

The test backend answers every request with 202 at once and sends the result later as a callback, to the callback URLs of its command line in turn. Three headers of a request change that for the one request. `X-Backend-Delay-Ms` is the wait before the callback. `X-Backend-Callback-Url` is the URL that gets the callback. `X-Backend-Mode` set to `none` sends no callback, and set to `early` sends the callback at once and holds the 202 back for 500 ms. The flow of the sample sends these headers on to the backend with its call. A callback that is not answered with 200 is sent again after 1 s, up to 5 times in all. The test backend needs Python 3 and nothing else.

Every node has the datasource of the table and the section `[suspend_store]` in `<MI_HOME>/conf/deployment.toml`. [Set up the table and the datasource]({{base_path}}/reference/synapse-properties/message-stores/suspending-message-store/suspending-msg-store-how-to-set-up-database/) has the steps.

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

On one machine the two nodes need different ports. Leave node1 as it is, it listens on 8290. On node2 set the offset to 11, it then listens on 8291.

```toml
[server]
hostname = "localhost"
offset = 11
```

Build the CAR of the project, copy it to both nodes and start them. Save the tab Test backend as `test_backend.py` and start it in a terminal of its own. It writes one line for each request and each callback.

```bash
cp <YOUR_CAR_FILE> <MI_HOME>/repository/deployment/server/carbonapps/
```

```bash
python3 test_backend.py --port 7290 --delay 17 --callbacks http://localhost:8290/sample/callback http://localhost:8291/sample/callback
```

Two flows park on node1. The flow with the key `h-1` gets its callback on node1 after 8 s. The flow with the key `h-2` gets no callback from the test backend, you send it by hand to node2. Each answer goes to a file.

```bash
curl -s -X POST http://localhost:8290/sample/orders -H 'Content-Type: application/json' -H 'X-Correlation-Id: h-1' -H 'X-Backend-Delay-Ms: 8000' -H "X-Backend-Callback-Url: http://localhost:8290/sample/callback" -d '{"order":"H-1"}' > h1.txt &
curl -s -X POST http://localhost:8290/sample/orders -H 'Content-Type: application/json' -H 'X-Correlation-Id: h-2' -H 'X-Backend-Mode: none' -d '{"order":"H-2"}' > h2.txt &
```

One second later stop the database. Then send the callback of `h-2` to node2.

```bash
curl -s -i -X POST http://localhost:8291/sample/callback -H 'Content-Type: application/json' -H 'X-Correlation-Id: h-2' -d '{"status":"COMPLETED","try":1}'
```

The callback of `h-1` comes 8 s after its request. Read the answer of `h-1` after that, while the database is still down. Then start the database again, wait until it answers, and wait 3 s more. Send the callback of `h-2` again, within the timeout of 30 s of its flow, and read the answer of `h-2`.

```bash
cat h1.txt
```

```bash
curl -s -i -X POST http://localhost:8291/sample/callback -H 'Content-Type: application/json' -H 'X-Correlation-Id: h-2' -d '{"status":"COMPLETED","try":2}'
wait; cat h2.txt
```

## What the clients get

The flow `h-1` answers while the database is down. Its callback reached the node of its flow and used no database.

```text
{"key":"h-1","result":{"key": "h-1", "status": "COMPLETED", "at": "<time>"}}
```

The first callback of `h-2` reached the other node and is refused with status 500. The cause is the class name of the database error, its SQL state and its vendor code.

```text
{"error":"FAULT","key":"h-2","message":"Suspending store [PENDING_REQUESTS] could not keep the callback for key [h-2], Suspend store database operation failed, CommunicationsException, SQL state 08S01, vendor code 0. The callback is refused"}
```

The second callback of `h-2`, after the database is back, gets status 200 and `{"ack":true}`. The flow `h-2` then answers with its payload.

```text
{"key":"h-2","result":{"status":"COMPLETED","try":2}}
```

Node2 logs an ERROR line and a WARN line for the refused callback, here without the time, the level and the class name.

```text
Suspending store [PENDING_REQUESTS] could not keep the callback for key [h-2], Suspend store database operation failed, CommunicationsException, SQL state 08S01, vendor code 0. The callback is refused
Suspending store [PENDING_REQUESTS] refused key [h-2], registry failure
```

While the database was down each node wrote a WARN line of the poll about once a second, of this form.

```text
Suspend store poll failed, Suspend store database operation failed, CommunicationsException, SQL state 08S01, vendor code 0
```

No node was started again.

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

## The result on the test bench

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
