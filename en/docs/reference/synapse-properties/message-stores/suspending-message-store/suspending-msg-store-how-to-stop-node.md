# Stop a Node Safely

At the end of this guide a node of WSO2 Micro Integrator that holds parked flows is stopped, and its parked flows have ended by their callbacks and not by the stop.

<a href="{{base_path}}/assets/img/reference/suspending-message-store/suspend-store-drain.png"><img src="{{base_path}}/assets/img/reference/suspending-message-store/suspend-store-drain.png" title="After the stop signal the node drains its parked flows, then the listeners stop, then the node stops" width="800" alt="After the stop signal the node drains its parked flows, then the listeners stop, then the node stops"/></a>

## Steps

1. Take the node out of the load balancer, so that no new request reaches it. The callbacks of the flows that are parked on this node still arrive through the table when they reach another node.

2. Stop the node in the graceful way, see [Running the Micro Integrator Runtime]({{base_path}}/install-and-setup/install/running-the-mi/). Do not kill the process. A node that is killed drains nothing.

3. Wait for the drain. The node waits until no flow is parked or in resume, at most `drain_timeout`, 60000 ms by default.

4. On Kubernetes set the termination grace period of the pod, `terminationGracePeriodSeconds`, above `drain_timeout` and the time of the destroy together. That field is in seconds, and `drain_timeout` is in milliseconds.

## Verify

The log of the node has these lines in this order.

```text
Starting to drain suspended flows before shutdown, bound <n> ms
Suspending store [<store>] draining with <n> active flows
Suspending store [<store>] drain complete
Drain of suspended flows complete
```

The number of active flows in the second line is an upper bound. When the node writes the line below instead of the last one, the drain timeout passed and the flows that were left ended through the destroy sequence.

```text
Drain of suspended flows ended at the bound
```

In our test at 200 requests a second on three nodes the drain of the node that stopped took 1.2 s, and all 6633 flows that parked on it were answered. [A rolling restart with parked flows]({{base_path}}/reference/synapse-properties/message-stores/suspending-message-store/suspending-msg-store-use-case-rolling-restart/) has the whole run.

## Why the load balancer comes first

After the drain the pass through listener of the Micro Integrator waits until no request is in flight, and it keeps serving the connections that are still open. A client that keeps its connections open and goes on sending holds the node up. In that time the node refuses every new request, each after the flow has already called the backend, and the callbacks of those requests find no flow. In our runs with no load balancer this wait was 2.0 s on a machine that kept up with its load and about 40 s on a machine that did not. We did not test with a load balancer in front of the nodes.

## Redeploy a CAR

An undeploy, a redeploy or a rename of a store is not a drain. It destroys the store, and the destroy sequence runs on every parked message. Take the node out of the load balancer before you redeploy the CAR.

## Undo

Start the node again and put it back into the load balancer.
