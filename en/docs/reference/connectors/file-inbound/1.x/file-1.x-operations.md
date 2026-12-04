# Operations

This page is for the operator of file flows on file inbound 1.0.0 and file connector 7.0.0. An endpoint and a connection recover from a server failure on their own. Most of this page is about reading the signs. The rest is the few steps that need a person, and the rules for a cluster.

## Lock timing

This is a section of the operations page. Read it before you run a file flow on more than one node, and before you process large files or call slow backends.

### What the lock does

An endpoint writes a lock next to a file before it reads the file. The lock stays until the action after process or the action after failure is done. Another node that lists the folder sees the lock and leaves the file alone.

A node that dies can not remove its lock. For that case another node releases a lock that is older than the lock stale age, and then it processes the file. The lock stale age is `transport.vfs.LockStaleAge`, 900000 ms by default, which is 15 minutes.

### The rule

Set `transport.vfs.LockStaleAge` above the longest time one file can be in work. Count the transfer of the largest file, the whole sequence with its slowest backend call and its retries, and the move at the end. Then add a margin. We recommend at least twice the longest time you have seen.

The reason is plain. The lock is not renewed while the file is in work. When a file is in work for longer than the stale age, another node takes the lock over and processes the same file. The file is then processed twice. This is a failure, and only this setting prevents it.

<img src="{{base_path}}/assets/img/integrate/connectors/file/1.x/file-lock-timing.png" title="At the default stale age of 15 minutes, a file of node 1 is still in work past 7.5 minutes, and from 15 minutes on node 2 takes the lock over and processes the same file a second time." width="800" alt="At the default stale age of 15 minutes, a file of node 1 is still in work past 7.5 minutes, and from 15 minutes on node 2 takes the lock over and processes the same file a second time."/>

### The signal

A node checks the age of its locks when a poll starts and when it releases a lock. A lock that is held for more than half the stale age then gives one warning:

```
Lock held for more than half the stale age at <file>
```

A poll ends only when every file that it took is done, with workers too. So no poll starts while a file is in work, and the warning comes at the next release of a lock of the endpoint. With workers that is when another file of the same poll ends, or when the file itself ends. For one slow file the warning comes only when the file ends, so it is no early signal. When the lock was taken over before the file ended, the warning does not come at all, and only the takeover line comes. So measure the longest time of one file and set the stale age by the rule above.

When the warning comes, a file was in work for more than half the stale age. Raise `transport.vfs.LockStaleAge` then.

A node whose lock was taken over logs:

```
The lock was taken over at <file>. The file was probably processed twice. Check the stale age and whether another poller uses a weak lock server.
```

Put an alert on both lines.

### The price of a long stale age

The stale age is also the recovery time. After a hard death of a node, a file that the node had locked waits for the stale age before another node takes it. With the default the file waits up to 15 minutes. A longer stale age means a longer wait after a node death. A node that stops in the normal way waits for its file, up to the graceful shutdown timeout of the server, 180 s by default. A file that ends in that time is finished and its lock is removed. A file that is still in work is cut and keeps its lock. That lock waits for the stale age, also on the same node after its restart.

A lock that the running endpoint itself left behind, for example after an error, is released at once. After a restart of the node or a redeploy of the application its old locks wait for the stale age like the locks of any other node.

### When the time has no bound

Some flows have no upper limit for the time of one file, for example a flow that waits on a manual step or on a backend with no timeout. For such a flow switch the release off:

```xml
<parameter name="transport.vfs.AutoLockRelease">false</parameter>
```

No lock of another node is then released on its own, and no file is processed twice because of a slow flow. The price is an operator step. After a hard death of a node, an operator checks that the node is down and deletes the lock file of each file that the node held. The lock file is next to the file and carries the name of the file with the ending `.lock`.

A value of `-1` for `transport.vfs.LockStaleAge` has the same effect as the switch.

### What the health shows for a slow file

An endpoint shows DOWN when it sees no progress for 180 s or for 3 poll intervals, whichever is longer. Bytes read from the source file count as progress, so a large file that streams stays OK. A file that waits longer than that on a backend, with no byte read from the source, shows the endpoint DOWN until the file ends. Nothing acts on that state. The file is not interrupted and its lock stays. Set an alert on DOWN so that it fires only after the longest time of one file.

### Short values

A value below 60000 ms is raised to 60000 ms with one warning at deploy. Do not go near this limit on a share that two nodes poll, unless every file is small and the flow is fast.

### The clocks of the nodes

The age of a lock is read against the clock of the node that looks at it. A node whose clock is ahead by about the stale age takes over a live lock. Keep the clocks of all nodes in sync with a time service. A difference of a few seconds does no harm at the default.

### Coming from the VFS transport

On the VFS transport `transport.vfs.AutoLockRelease` is false by default, so a lock of a dead node stays until an operator removes it. On the file inbound it is true by default with a stale age of 15 minutes, so a flow recovers from a node death with no operator. A flow that moves from the VFS transport and has files in work for longer than 15 minutes must set `transport.vfs.LockStaleAge` by the rule above, or set `transport.vfs.AutoLockRelease` to false to keep the old behaviour.

A set `transport.vfs.AutoLockReleaseInterval` is still read when `transport.vfs.LockStaleAge` is not set. A value below 15 minutes becomes 15 minutes. With `transport.vfs.LockReleaseSameNode` set to false the lower limit is 60000 ms. The endpoint logs at deploy which stale age it gives.

### Summary

| Flow | Setting |
| --- | --- |
| One node only | the defaults |
| Several nodes, every file done within a few minutes | the defaults |
| Several nodes, large files or slow backends | `transport.vfs.LockStaleAge` at twice the longest time of one file, or more |
| Several nodes, no upper limit for one file | `transport.vfs.AutoLockRelease` false, and the operator step after a node death |
Read the [lock timing section]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-operations/#lock-timing) before you run a file flow on more than one node, and before you process large files or call slow backends. It gives the rule for `transport.vfs.LockStaleAge`, the warning that tells you to raise it, and when to switch the automatic release off.

## Health states

Each file inbound endpoint and each connection of the file connector has one state. The management API shows the state as a status word.

| State | Status word | When | What to do |
| --- | --- | --- | --- |
| OK | active | The last poll met no transport error, or no operation of the connection failed with a transport error since the last good one. | Nothing. |
| DEGRADED | degraded | A poll listed the folder and then met a transport error. Or a file needs a look, see the flags below. | Read `lastError` and `flags` in the health block. Each flag names its files. |
| DOWN | failed | A poll could not reach the folder because of a transport error. Or an operation of the connection failed with a transport error. Or the endpoint made no progress for much longer than its poll interval, for example a poller that stopped or a read that hangs. | Nothing at first. The next good poll or operation brings the state back to OK. When it stays, check the server, the network and `lastError`. |
| BREAKER_OPEN | breaker_open | Only for a connection, while its circuit breaker is open and each call fails at once. While a server is down the connection shows DOWN, status word failed, while a trial call runs, and BREAKER_OPEN the rest of the time. On a server that gives no answer a trial runs for 30 s, so the connection shows DOWN most of the time. On a server that refuses the connection at once it shows BREAKER_OPEN nearly all the time, and a change to BREAKER_OPEN is logged at DEBUG. The key `breakerState` shows OPEN or HALF_OPEN the whole time. | Check the server. The breaker lets a trial call through on its own and closes when the call works. |
| PAUSED | paused | An endpoint that has not polled on this node yet. An endpoint after an undeploy, a deactivation or a handover. Every endpoint on a standby node of a cluster. | Nothing on a standby node. |

An endpoint also shows DOWN when it makes no progress for 180 s or for 3 poll intervals, whichever is longer. Progress is a poll that starts or ends, a file that is done or failed, and bytes read from the source file. So a large file that streams stays OK. A flow that waits longer than that on a backend for one file, with no byte read from the source, shows DOWN. The endpoint then logs the ERROR line, and the gauge is 0 until the file ends. Nothing acts on the state. The file is not interrupted, no connection is closed, no second poll starts, and another node does not react. The limit has no parameter of its own. An `interval` above 60 s raises it, to 3 intervals.

A flag keeps an endpoint in DEGRADED while the poll itself works.

| Flag | Raised when |
| --- | --- |
| FAIL_STATE | The move or delete after processing of a file failed `transport.vfs.FailedRecordFlagAfterRetries` times, 12 by default. The tries go on. |
| STATE_WRITE | The fail record of a file could not be written after as many tries. |
| LEGACY_MARKER | A file has a fail marker from before the upgrade. The file is skipped until someone handles it. |
| IDENTITY_UNREADABLE | The size or the time of a file with a fail record can not be read, so the endpoint can not tell whether the file was replaced. The file is skipped. |
| READ_CAP | The read of a file failed with a transport error `transport.vfs.MaxReadTransportErrors` times, 3 by default. The file took the action after failure. |

## Where to read the state

<img src="{{base_path}}/assets/img/integrate/connectors/file/1.x/file-health.png" title="Each file inbound endpoint and each connector connection has one of five health states, which an operator reads in the log, in the management API and in Prometheus." width="800" alt="Each file inbound endpoint and each connector connection has one of five health states, which an operator reads in the log, in the management API and in Prometheus."/>

### The log

Each health line of an endpoint starts with `[inbound:<name>]`, and each health line of a connection with `[connection:<name>]`. A change to DOWN is logged as an ERROR, and a change to DEGRADED as a WARN. The line carries the whole health block:

```
[inbound:OrdersIn] Health changed to DOWN. {state=DOWN, lastSuccess=<time>, lastError={time=<time>, kind=<kind>, text=<text>}, ...}
```

A change back to OK, a change to PAUSED or to BREAKER_OPEN, and the summary of each interval are logged at DEBUG. The connector logs the opening of a breaker as a WARN, `Circuit breaker tripped after <n> failures. Switching to OPEN state.` The breaker lines come from the logger `org.wso2.integration.connector.core.pool.CircuitBreaker` and do not name the connection. Each failed call also logs one ERROR of its operation, which names it.

### The management API

The health block comes with the update level of WSO2 Integrator: MI 4.6.0 that carries this work. See [working with the management API]({{base_path}}/observe-and-manage/working-with-management-api/) for the login.

| Call | What it gives |
| --- | --- |
| `GET /management/inbound-endpoints` | the status word of each endpoint |
| `GET /management/inbound-endpoints?inboundEndpointName=<name>` | the status word and the health block of one endpoint |
| `GET /management/connectors` | in the entry of the file connector, a list `connections` with the name, the status word and the health block of each connection |

The main keys of the health block:

| Key | Meaning |
| --- | --- |
| `state` | the state of the table above |
| `lastSuccess`, `lastError` | the time of the last good poll or operation, and the last error with its time, kind and text |
| `filesDone`, `filesFailed` | files, or operations of a connection, that worked and that failed |
| `transportFaults` | transport errors |
| `lockContention` | locks that another party held when this endpoint or connection asked for them |
| `locksHeldLong` | locks held for more than half the stale age |
| `locksTakenOver` | locks of this node that another party took over. Each one is a file that was probably processed twice |
| `lateThreads` | threads of a stopped endpoint that still ran when the stop bound ran out |
| `failStatesPending`, `stateWritesPending` | fail records whose move or delete is still owed, and fail records that wait to be written |
| `flags` | the flags of the table above, each with a count and the files |
| `breakerState`, `openSessions` | the breaker of a connection, and the open sessions to the server |

### Prometheus

On every update level, each endpoint and each connection has the gauge `wso2_integration_service_up`. Its labels are `service_name`, the name of the endpoint or the connection, and `service_type`, `file-inbound` or `file-connection`. The gauge is 0 while the state is DOWN or BREAKER_OPEN. In every other state, PAUSED included, it is above 0. It then holds the time in seconds at which it last turned up, as the server sets it for every service. So an alert checks for 0.

The update level that carries this work adds these metrics, with the labels `kind`, `INBOUND` or `CONNECTION`, and `name`.

| Metric | Type | Meaning |
| --- | --- | --- |
| `wso2_integration_file_state` | gauge | 1 for the current state and 0 for the others, with a third label `state` |
| `wso2_integration_file_last_success_seconds` | gauge | the time of the last good poll or operation |
| `wso2_integration_file_files_total`, `wso2_integration_file_failures_total` | counter | files or operations that worked and that failed |
| `wso2_integration_file_transport_faults_total` | counter | transport errors |
| `wso2_integration_file_lock_contention_total` | counter | locks that another party held |
| `wso2_integration_file_fail_states_pending`, `wso2_integration_file_fail_states_flagged` | gauge | fail records still owed, and those that reached the flag threshold |
| `wso2_integration_file_open_sessions` | gauge | open sessions to the server |

[Setting up Grafana based observability on a VM]({{base_path}}/observe-and-manage/setting-up-cloud-native-observability-on-a-vm/) shows how to scrape the server.

## After a node death

A node that dies hard, for example by a kill or a power loss, can not remove its locks. A file that it held waits for the lock stale age, 15 minutes by default, before another node takes it. While the file waits, no line at the default log level names it. The counter `lockContention` grows, and the state stays OK. The file is late and not lost. When the node died during the flow, or after the flow and before its move or delete, the other node runs the flow again for that file. The lock timing section explains the price of a long stale age.

After a restart of the node or a redeploy of the application, its old locks wait for the stale age like the lock of any other node. Only a lock that the running endpoint itself left behind after an error is released at once.

With `transport.vfs.AutoLockRelease` false, or `transport.vfs.LockStaleAge` set to `-1`, the file waits until an operator deletes the lock. The next section has the step.

## Steps for an operator

### Delete the lock of a dead node

Use this step only with `transport.vfs.AutoLockRelease` false or `transport.vfs.LockStaleAge` set to `-1`.

1. Check that the node is down. A live node still works under its locks. When its lock is deleted, another node takes the file, and the file is processed twice.
2. Find the locks of the dead node. A lock sits next to its file and has the name of the file with the ending `.lock`. Its content names the host and the address of the node that wrote it.
3. Delete only the `.lock` file. Leave `<file>.fail` and every `<file>.fail.<token>.next` file in place. A whole fail record can hold the newest state of a failed move or delete.
4. In folder mode the next poll takes the file, or runs the owed move or delete when the file has a fail record. With a single file URI, redeploy the endpoint, so that its first poll lists the folder for those records.

### Delete the cut staging file of a fail record

When the move or delete after processing fails, the endpoint writes a fail record next to the file. It writes the record whole under the name `<file>.fail.<token>.next`, and then renames it to `<file>.fail`. A node that dies in the middle of that write leaves a cut staging file. Every poll then skips the file, until an operator deletes the cut staging file. Do not wait for the file to be taken by itself. A cleanup exists, but it needs one unbroken hour of the same endpoint on the same node, and it starts again at every stop of the endpoint. It never runs with `transport.vfs.AutoLockRelease` false or a stale age of -1. No file is lost, and the bytes of the file are unchanged.

The sign is this WARN, again and again for one file, while the file stays in the folder. The warning says that the file is taken at the next poll, but the file waits. The state stays OK, so put an alert on this warning.

```
The listed fail record was not found or no longer fits the file, so the file is taken at the next poll. <file>
```

1. Open each file `<file>.fail.<token>.next` next to the file. A whole record starts with the line `vfsfail=2` and ends with a line that starts with `end=`.
2. Delete a staging file that is not whole. Leave a whole one in place.
3. The file is taken at the next poll, about 3 s later in our run. When the dead node still holds the lock of the file, the file is taken after the lock stale age, or, with `transport.vfs.AutoLockRelease` false, after an operator deleted the lock as in the step above.

The flow then runs a second time for that file, because its first run had ended and only its move or delete was owed. Then the move or delete runs again. In our run its cause was still there, so the move failed again and the file stayed in the source folder with a whole `<file>.fail` record. So first remove the cause of the failed move or delete.

There is a second way, by the design, which we did not run. When the flow must not run again for that file, do the owed action by hand. First move or delete the source file, then delete the torn `.next` file. In the other order a poll in between takes the file. The `.next` file must be deleted, because a stage with no file marks a later file of the same name, and that file is then deferred at every poll. The owed action stands in the warning `The post action <ACTION> failed at step ...` of the node that died. Without that log, decide by the business, and first check why the move or delete failed. The endpoint removes a lock file of the dead node that has no file next to it after the lock stale age. With `transport.vfs.AutoLockRelease` false or a stale age of `-1`, delete that lock too.

## Restart the node after an OutOfMemoryError

The server does not stop on an OutOfMemoryError. The JVM goes on, and its state after the error is not known. An OutOfMemoryError inside the flow ends that file as a failed file. With the default `transport.vfs.ActionAfterFailure`, DELETE, that file is then removed, so set MOVE with a failure folder in `transport.vfs.MoveAfterFailure`. One outside the flow, for example while the endpoint builds a message from a large file, can end a worker. An endpoint with workers can then take no more files until a redeploy, or stop with no further line after `A file worker failed.` No file is lost and no file is processed twice, but the files wait in the source folder.

Restart the node after any OutOfMemoryError in the log. After the restart, a lock that the old process left waits for the stale age, as after a node death.

## Stop and restart

A stop finishes the files in work. An undeploy, a deactivation and a handover in a cluster wait up to `transport.vfs.StopTimeout`, 60 s by default. A server shutdown waits up to the graceful shutdown timeout of the server. A file that is still in work when the bound runs out is cut and keeps its lock. After a deactivate and an activate, the same deployed endpoint takes it again once the thread of that file has ended. After a redeploy, and on another node, the file is taken after the lock stale age.

## Clusters

One node polls a folder only when the cluster has [cluster coordination]({{base_path}}/install-and-setup/setup/deployment/deploying-wso2-mi/#cluster-coordination) configured, with the data source `WSO2_COORDINATION_DB`. The `coordination` parameter of the endpoint does not give it on WSO2 Integrator: MI 4.6.0. Without coordination every node polls the folder, and the lock alone keeps two nodes off one file. The nodes that do not poll show PAUSED.

<img src="{{base_path}}/assets/img/integrate/connectors/file/1.x/file-two-nodes.png" title="Node 1 writes the lock next to the file and then reads the file, and node 2 sees the lock and leaves the file alone." width="800" alt="Node 1 writes the lock next to the file and then reads the file, and node 2 sees the lock and leaves the file alone."/>

The coordination database needs the tables of the [coordinated task delete barrier]({{base_path}}/install-and-setup/setup/deployment/deploying-wso2-mi/#coordinated-task-delete-barrier). Without them no node polls a coordinated inbound endpoint.

Give every node the same stale age: `transport.vfs.LockStaleAge` on each endpoint and `lockStaleAge` on each connection that locks files of the folder. A node with a shorter stale age takes over the live locks of the others, and a file is processed twice.

On some servers the lock is not exclusive: FTP, FTPS, and SFTP without the hard link extension `hardlink@openssh.com`. There two nodes that start on one file at the same moment can both take it, or both back off and leave the file to wait for the stale age. Run one poller per folder on such a server, which needs cluster coordination. The endpoint logs `The server has no exclusive lock create.` at its first lock.

## One folder, one kind of poller

One folder is polled by the VFS transport or by the file inbound, never by both. The same holds for file inbound 0.9.3 next to 1.0.0. The older versions read the new lock wrong and can delete a live lock. They also do not skip the staging names `<file>.fail.<token>.next`, so they can take such a file as a business file.

During an upgrade, stop the old nodes before the new ones start. On Kubernetes scale the old deployment down first, or use the recreate strategy. The [migration page]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-migration-from-vfs-transport/) has the steps.

## The log lines to grep

| Grep for | Meaning | What to do |
| --- | --- | --- |
| `Health changed to DOWN`, `Health changed to DEGRADED` | a change of the state | read the health block in the line |
| `Circuit breaker tripped after` | the breaker of a connection opened. The line comes from the logger `org.wso2.integration.connector.core.pool.CircuitBreaker` and does not name the connection. The line `Health changed to DOWN` of the connection names it. A change to BREAKER_OPEN is logged at DEBUG. The ERROR of each failed operation names the operation and the flow, not the connection | check the server |
| `Connection failed in HALF_OPEN state. Switching to OPEN state.` | a trial call of an open breaker failed, and the breaker opened again. The same logger, with no connection name | check the server |
| `Lock held for more than half the stale age at` | a lock was held for longer than half the stale age. The line comes when the endpoint releases a lock, for one slow file only when that file ends | raise `transport.vfs.LockStaleAge`, see lock timing |
| `The lock was taken over at` | another party took the lock of a file in work, and the file was probably processed twice | see lock timing |
| `The listed fail record was not found or no longer fits the file` | once: the record changed between the listing and the read. Again and again for one file: a cut staging file | [delete the cut staging file](#delete-the-cut-staging-file-of-a-fail-record) |
| `Post action retries reached the flag threshold for` | the move or delete after processing keeps failing. The tries go on | read the error in the line, check the target folder and its rights |
| `State write retries reached the flag threshold for` | the fail record can not be written. The record waits on this node with the lock held | check the rights on the share, and whether another program holds the file open |
| `The file has a legacy fail marker at` | a fail marker from before the upgrade | handle the file by hand and remove the marker |
| `The server has no exclusive lock create.`, `The SFTP server answered no such file for a link`, `The SFTP server refused a probe link` | the lock is not exclusive on this server or in this SFTP folder | one poller per folder, see clusters |
| `could not be taken.` | a lock could not be taken for a reason that is neither busy nor a transport error | read the reply of the server, check the folder and its rights |
| `A file worker failed.`, `Poll failed.` with an OutOfMemoryError | the JVM ran out of heap | restart the node |
| `is ignored.`, `is deprecated.`, `Specify a unit.` | a parameter at deploy that is ignored, deprecated or has no unit | remove the parameter or add the unit, see the [migration page]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-migration-from-vfs-transport/) |

## Where to go next

The [quick start]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-quick-start/) builds a first flow. The how to guides [read the health and set alerts]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-how-to-read-health-and-alerts/), [recover a file after a node death]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-how-to-recover-after-node-death/), [run on two nodes]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-how-to-run-on-two-nodes/) and [set the lock timing]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-how-to-set-lock-timing/) give the steps.
