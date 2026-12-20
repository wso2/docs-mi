# A callback that comes before the flow has parked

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

## The artifacts

The sample of the [quick start]({{base_path}}/reference/synapse-properties/message-stores/suspending-message-store/suspending-msg-store-quick-start/) cannot show this case, because its stand in for the backend never sends a callback. So the sample runs here on two nodes with one line changed: its endpoint calls a test backend on port 7290, and the test backend sends the callback by itself. These are the artifacts as we ran them.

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

Send one request to node1. The header `X-Backend-Mode: early` makes the test backend send the callback at once, to node2, before it answers the call of the flow.

```bash
curl -s -X POST http://localhost:8290/sample/orders -H 'Content-Type: application/json' -H 'X-Correlation-Id: g-1' -H 'X-Backend-Mode: early' -H "X-Backend-Callback-Url: http://localhost:8291/sample/callback" -d '{"order":"G-1"}'
```

## What the client gets

The request answers after about 0.6 s with the payload of the callback.

```text
{"key":"g-1","result":{"key": "g-1", "status": "COMPLETED", "at": "<time>"}}
```

The terminal of the test backend shows that node2 answered the callback with 200 before the backend sent its 202 to the flow.

```text
<time> request key=g-1, callback at once to http://localhost:8291/sample/callback, the 202 is held back 500 ms
<time> callback key=g-1 to=http://localhost:8291/sample/callback status=200
<time> acked key=g-1
```

Node2 held no flow for the key, so it wrote the callback as one entry. The flow parked on node1 after the 202, and the first poll of node1 after the park took the entry. One row came and went, and the table is empty again after it.

## What to keep in mind

1. The early callback goes through the table, also when it reached the node of its flow. So it waits for a poll of that node.
2. When no flow parks within the grace period, the callback ends in the not found sequence with `EXPIRED_EVENT`, see [a callback with no flow]({{base_path}}/reference/synapse-properties/message-stores/suspending-message-store/suspending-msg-store-use-case-callback-with-no-flow/).

## The parameters that matter

| Parameter | Use |
| --- | --- |
| `grace` | how long a callback that no flow has taken is kept. A flow that parks later than this does not find its callback, and it ends by its timeout |
| `poll_interval` | with registry database, how often a node reads the open entries. The default is 200 ms |

## The result on the test bench

A callback before the park is one of our function tests. It ran on three nodes with MySQL and passed. The test checks that the flow continues with the payload of the callback. It gives no time.
