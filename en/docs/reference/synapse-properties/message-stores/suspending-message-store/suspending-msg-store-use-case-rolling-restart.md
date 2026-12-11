# A rolling restart with parked flows

A node of WSO2 Micro Integrator that is stopped has parked flows, and each of them has a client that waits. A graceful shutdown does not cut them off. The node drains first: it waits until its parked flows have ended, and only then its listeners stop. In our test at 200 requests a second on three nodes, one node was stopped and started again under the load, and all 6633 flows that parked on it were answered.

<a href="{{base_path}}/assets/img/reference/suspending-message-store/suspend-store-drain.png"><img src="{{base_path}}/assets/img/reference/suspending-message-store/suspend-store-drain.png" title="After the stop signal the node drains its parked flows, then the listeners stop, then the node stops" width="800" alt="After the stop signal the node drains its parked flows, then the listeners stop, then the node stops"/></a>

## What happens

1. The node gets the stop signal. Before the transport stops, every suspending store starts to drain.
2. A new suspend is refused. The refusal is a fault of the flow, and the fault sequence decides the answer.
3. Callbacks are still taken and the poll goes on. So the callbacks of the flows parked here still arrive, also the ones that reach other nodes.
4. The drain waits until no flow is parked or in resume, at most `drain_timeout`. The default is 60000 ms.
5. What is left then ends through the destroy sequence, `onDestroy.sequence`, or through `onTimeout.sequence` when the destroy sequence is left out.
6. Then the pass through listener of the Micro Integrator waits until no request is in flight, and it keeps serving the connections that are still open. This wait is the behaviour of the listener of the Micro Integrator, not of the store.

A node that is killed drains nothing. Its parked flows are lost with their client connections. A callback for such a flow is still accepted by another node, and its not found sequence runs after the grace period with `EXPIRED_EVENT`.

## The artifacts

The sample of the [quick start]({{base_path}}/reference/synapse-properties/message-stores/suspending-message-store/suspending-msg-store-quick-start/) on two nodes, with one line changed: its endpoint calls a test backend on port 7290, and the test backend sends the callback by itself, after a wait that each request sets. These are the artifacts as we ran them.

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

In our run the section had one key more, so that the drain ends after 10 s and not after 60 s.

```toml
[suspend_store]
datasource = "SUSPEND_STORE_DB"
drain_timeout = 10000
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

A graceful stop. Six flows park on node1. Three get their callback after 4 s, their keys start with `j-fast`. Three get it after 25 s, their keys start with `j-slow`. All callbacks go to node2, so they reach node1 through the table while it drains. One second after the requests node1 gets the stop signal. `<PID_OF_NODE1>` is the process id of node1.

```bash
for k in 1 2 3; do curl -s -X POST http://localhost:8290/sample/orders -H 'Content-Type: application/json' -H "X-Correlation-Id: j-fast-$k" -H 'X-Backend-Delay-Ms: 4000' -H "X-Backend-Callback-Url: http://localhost:8291/sample/callback" -d '{"order":"J"}' -w ' status %{http_code}' > j_fast_$k.txt & done
for k in 1 2 3; do curl -s -X POST http://localhost:8290/sample/orders -H 'Content-Type: application/json' -H "X-Correlation-Id: j-slow-$k" -H 'X-Backend-Delay-Ms: 25000' -H "X-Backend-Callback-Url: http://localhost:8291/sample/callback" -d '{"order":"J"}' -w ' status %{http_code}' > j_slow_$k.txt & done
sleep 1; kill <PID_OF_NODE1>
wait; for f in j_fast_*.txt j_slow_*.txt; do echo "$(basename $f .txt): $(cat $f)"; done
```

Start node1 again before the next run.

A kill. Three flows park on node1, their callbacks go to node2 after 6 s. Two seconds after the requests node1 is killed.

```bash
for k in 1 2 3; do ( curl -s -X POST http://localhost:8290/sample/orders -H 'Content-Type: application/json' -H "X-Correlation-Id: k-$k" -H 'X-Backend-Delay-Ms: 6000' -H "X-Backend-Callback-Url: http://localhost:8291/sample/callback" -d '{"order":"K"}' -w ' status %{http_code}'; echo " curl exit code $?" ) > k_$k.txt 2>&1 & done
sleep 2; kill -9 <PID_OF_NODE1>
wait; for k in 1 2 3; do echo "k-$k: $(cat k_$k.txt)"; done
```

## What the clients get

After the graceful stop the three fast flows answer with their result and status 200. The three slow flows answer when the drain ends at its bound of 10 s, through the destroy sequence, with status 503.

```text
j_fast_1: {"key":"j-fast-1","result":{"key": "j-fast-1", "status": "COMPLETED", "at": "<time>"}} status 200
j_fast_2: {"key":"j-fast-2","result":{"key": "j-fast-2", "status": "COMPLETED", "at": "<time>"}} status 200
j_fast_3: {"key":"j-fast-3","result":{"key": "j-fast-3", "status": "COMPLETED", "at": "<time>"}} status 200
j_slow_1: {"error":"DESTROYED","key":"j-slow-1"} status 503
j_slow_2: {"error":"DESTROYED","key":"j-slow-2"} status 503
j_slow_3: {"error":"DESTROYED","key":"j-slow-3"} status 503
```

The log of node1, here without the time, the level and the class name. The drain ended at its bound of 10 s, and the three slow flows were destroyed.

```text
Starting to drain suspended flows before shutdown, bound 10000 ms
Suspending store [PENDING_REQUESTS] draining with 6 active flows
Suspending store [PENDING_REQUESTS_LOCAL] draining with 0 active flows
Drain of suspended flows ended at the bound
Suspending store [PENDING_REQUESTS] destroying key [j-slow-1], running PendingDestroySeq
Suspending store [PENDING_REQUESTS] destroying key [j-slow-2], running PendingDestroySeq
Suspending store [PENDING_REQUESTS] destroying key [j-slow-3], running PendingDestroySeq
Suspending store [PENDING_REQUESTS] drain complete
Suspending store [PENDING_REQUESTS_LOCAL] drain complete
```

The test backend still sends the three slow callbacks, 25 s after the requests. Node2 accepts them. Their flows are gone, so after the grace period node2 runs the not found sequence for each, with the reason `EXPIRED_EVENT`.

After the kill the three clients have no answer. Their connections are lost.

```text
k-1:  status 000 curl exit code 52
k-2:  status 000 curl exit code 52
k-3:  status 000 curl exit code 52
```

The test backend still sends the three callbacks after 6 s, and node2 answers each with 200. After the grace period node2 logs these two lines for each key.

```text
Suspending store [PENDING_REQUESTS] no parked flow for key [<key>], reason EXPIRED_EVENT, running CallbackNotFoundSeq
CALLBACK_WITH_NO_FLOW = <key>, REASON = EXPIRED_EVENT, STORE = PENDING_REQUESTS
```

The table is empty after both runs.

## What to do

1. Take a node out of the load balancer before it is stopped, so that no new request reaches it while it stops. [Stop a node safely]({{base_path}}/reference/synapse-properties/message-stores/suspending-message-store/suspending-msg-store-how-to-stop-node/) has the steps.
2. Set the termination grace period of the pod, `terminationGracePeriodSeconds`, above the drain, the destroy, the wait of the listener and the wait for requests in service together, see [the parameters that matter](#the-parameters-that-matter).
3. Write the fault sequence of the flow that waits for the refused suspend. After a call to a backend the client gets 500 unless the fault sequence sets a status, and a client that tries again calls the backend a second time.

## A redeploy is not a drain

An undeploy, a redeploy or a rename of a store destroys it, and the destroy sequence runs on every parked message. Nothing waits for the callbacks. In our test at 200 requests a second with a redeploy on one of three nodes, 229 of 24000 requests did not get 200, all of them in the 2.8 s around the redeploy. Before you redeploy the CAR, take the node out of the load balancer and let its parked flows end, see [redeploy a CAR]({{base_path}}/reference/synapse-properties/message-stores/suspending-message-store/suspending-msg-store-how-to-stop-node/#redeploy-a-car) and [the limit on a redeploy]({{base_path}}/reference/synapse-properties/message-stores/suspending-message-store/suspending-msg-store-operations-guide/#a-redeploy-of-a-store-ends-its-parked-flows).

## The parameters that matter

The key is in the section `[suspend_store]` of `<MI_HOME>/conf/deployment.toml`.

```toml
[suspend_store]
drain_timeout = 60000
```

The destroy sequence of the sample, PendingDestroySeq, answers 503 with the key. It has to finish on the thread that runs it. A non blocking call inside it is not supported.

On Kubernetes a rolling update drains each pod. The termination grace period of the pod, `terminationGracePeriodSeconds`, must be above the drain, the destroy, the wait of the listener and the wait for requests in service together. The drain takes at most `drain_timeout`. After the drain the pass through listener of the Micro Integrator waits until no request is in flight, at most the socket timeout of the HTTP transport and about 3 s more. The socket timeout is `socket_timeout` in `[transport.http]`, 180000 ms by default. Then the node waits at most about 60 s more for requests that are still in service. In our runs the wait of the listener was 2.0 s and about 40 s, see [the result on the test bench](#the-result-on-the-test-bench). That field is in seconds, and the keys are in milliseconds.

## The log lines

```text
Starting to drain suspended flows before shutdown, bound <n> ms
Suspending store [<store>] draining with <n> active flows
Suspending store [<store>] drain complete
Drain of suspended flows complete
```

When the drain timeout passes, the node writes this WARN line, and for each flow that is left the destroy line.

```text
Drain of suspended flows ended at the bound
Suspending store [<store>] destroying key [<key>], running <sequence>
```

The number of active flows in the draining line is an upper bound. A flow whose resume waits for a worker thread is counted twice for that moment. The drain itself waits correctly. It ends only when no flow is parked and no resume is waiting or running.

## The result on the test bench

Three nodes with MySQL, a load of 200 requests a second over the three nodes that went on while one node was stopped and started again. We did not test with a load balancer in front of the nodes, so the stopping node kept getting requests.

| What | In the run on a machine that kept up with its load |
| --- | --- |
| Flows that were parked on the node that stopped | 6633, all answered |
| Time of the drain | 1.2 s |
| Wait of the listener after the drain | 2.0 s, with 5 requests in flight |
| Stop signal to the end of the node | 4.0 s |
| New requests that the stopping node refused with 500 | 138, each after the flow had already called the backend |
| Callbacks of such requests that ended in the not found sequence | 99 |
| Requests after the restart of the node | worked |

Three more runs were on a machine that did not keep up with its load. In such a run the drain took 0.8 s, the draining line named 88 active flows, and every parked flow was answered. But the client kept its connections open and went on sending, and the node stayed up about 40 s after its drain. In that time it refused every new request with 500, 3169 of them, each after the flow had already called the backend. The callbacks of those requests found no flow and ended in the not found sequence.

So in our runs the wait of the listener was 2.0 s on a machine that kept up with its load and about 40 s on a machine that did not. In both cases every request that still reaches the node is refused after its backend call.
