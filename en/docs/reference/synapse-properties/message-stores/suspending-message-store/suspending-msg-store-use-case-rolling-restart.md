# A Rolling Restart with Parked Flows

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

## The configuration

The key is in the section `[suspend_store]` of `<MI_HOME>/conf/deployment.toml`.

```toml
[suspend_store]
drain_timeout = 60000
```

The destroy sequence of the sample answers 503 with the key. It has to finish on the thread that runs it. A non blocking call inside it is not supported.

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

On Kubernetes a rolling update drains each pod. The termination grace period of the pod, `terminationGracePeriodSeconds`, must be above `drain_timeout` and the time of the destroy together. That field is in seconds, and `drain_timeout` is in milliseconds.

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

## The measured outcome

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

## What to do

1. Take a node out of the load balancer before it is stopped, so that no new request reaches it while it stops. [Stop a node safely]({{base_path}}/reference/synapse-properties/message-stores/suspending-message-store/suspending-msg-store-how-to-stop-node/) has the steps.
2. Set the termination grace period of the pod, `terminationGracePeriodSeconds`, above `drain_timeout` and the time of the destroy together.
3. Write the fault sequence of the flow that waits for the refused suspend. After a call to a backend the client gets 500 unless the fault sequence sets a status, and a client that tries again calls the backend a second time.

## A redeploy is not a drain

An undeploy, a redeploy or a rename of a store destroys it, and the destroy sequence runs on every parked message. Nothing waits for the callbacks. In our test at 200 requests a second with a redeploy on one of three nodes, 229 of 24000 requests did not get 200, all of them in the 2.8 s around the redeploy. Take a node out of the load balancer before you redeploy the CAR, see [the limit on a redeploy]({{base_path}}/reference/synapse-properties/message-stores/suspending-message-store/suspending-msg-store-operations-guide/#a-redeploy-of-a-store-ends-its-parked-flows).
