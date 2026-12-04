# Delivery guarantee of file flows

This page states what the file inbound 1.0.0 and the file connector 7.0.0 promise for each file. It gives the conditions, where a file can come twice, where a file can be lost, and what you do about each.

## The guarantee

Inside the conditions below, every file that a file inbound endpoint takes is processed. Each file is processed once, except in the cases under [Where a file can come twice](#where-a-file-can-come-twice). Most of them need a node, a share or a connection to fail at one moment. This is an at least once guarantee. A file is never skipped, and it can come twice in the cases listed.

Processed means that the sequence ran for the file, and that the endpoint then ran the action after process or the action after failure on the real result of the sequence. A file whose flow failed is processed too. It takes the action after failure.

<img src="{{base_path}}/assets/img/integrate/connectors/file/1.x/file-lifecycle.png" title="A file is polled, locked, read and run through the sequence, then it takes the action after process or the action after failure, and a failed move or delete leaves a fail record on the share." width="800" alt="A file is polled, locked, read and run through the sequence, then it takes the action after process or the action after failure, and a failed move or delete leaves a fail record on the share."/>

A file that is processed twice is a failure, even when it happens once. So this page names every case we know, with the sign it leaves, so that you can match a duplicate in production to one case. Outside the conditions the guarantee does not hold, and a file can be lost or processed twice.

## The conditions

1. The file server is SFTP, an SMB2 or SMB3 share through `smb2://`, a local path or a mount. FTP and FTPS are best effort, see [FTP and FTPS](#ftp-and-ftps). The `smb://` scheme is not supported.
2. Locking stays on, which is the default. `transport.vfs.LockStaleAge` is longer than the longest time one file can be in work, and it is the same on every node and on every connector connection that locks files of the folder (`lockStaleAge`). The clocks of all nodes are in sync. The [lock timing section]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-operations/#lock-timing) gives the rule.
3. The flow delivers the file before it gives the thread back, with a call with `blocking="true"` or with a connector operation. The endpoint takes its action when the thread comes back. It does not see a fault after a non blocking call, or a fault in a branch that runs on a copy of the message, as in an iterate, a scatter gather, a foreach over a collection or a clone that runs its branches in parallel.
4. A fault fails the file, and a failed file is kept. By default a fault that the onError sequence handled counts as success, and the file takes the action after process although the delivery failed. Set `transport.vfs.FailOnErrorCode` to true, or let the fault pass, as the [parallel processing page]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-parallel-processing/#what-happens-to-the-source-file-when-a-write-fails) explains. The default action after failure is DELETE, as on the VFS transport. Set `transport.vfs.ActionAfterFailure` to MOVE, so that a failed file waits in the folder of `transport.vfs.MoveAfterFailure`.
5. The action after process is MOVE or DELETE. The endpoint keeps no list of processed files, so a file that stays in the source folder is taken again at the next poll.
6. One folder is polled by the file inbound only, not by the VFS transport or an older file inbound at the same time. For an upgrade, stop the old nodes before the new nodes start, as the [migration page]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-migration-from-vfs-transport/) shows.
7. The lock is exclusive on the server. On SFTP this needs the hard link extension `hardlink@openssh.com`. Without it the endpoint logs `The server has no exclusive lock create.` once, and the folder needs one active poller. That is one node, or a cluster with coordination through the `WSO2_COORDINATION_DB` data source, with one endpoint on the folder. The `coordination` parameter does not give one poller. A mount that two nodes poll gives an exclusive create to every client.
8. The producer delivers each file whole. It writes under another name and renames the file into place, or it holds the `.lock` of the file while it writes. Where it can not, set `transport.vfs.MinimumAge` or `transport.vfs.CheckSizeInterval` longer than the longest pause of the producer. Both depend on time, so a producer that pauses longer can still deliver a part of a file.
9. The producer uses unique names, honours the `.lock`, or reuses a name only after the endpoint removed the old file. The endpoint knows a file by its name, size and modified time. No delivered file has a name that ends in `.lock` or `.fail`. The endpoint keeps such names, and the names of its temporary files, for itself and never takes such a file.
10. A connector write into a folder that an endpoint polls keeps `enableLock` and `atomicWrite` at true, the defaults. A connector move or delete of files whose producer reuses names sets `enableLock` to true. A flow that reads a file with the connector with `enableLock` true, and then moves, deletes or writes that file, starts each step within `streamIdleTimeout` of the step before, 60000 ms by default.
11. The file server does not delete, move or archive a file because it was read. The endpoint and the connector can read a file more than once.

A flow that takes messages from a broker and writes files has conditions on the broker side too. See [File flows with a message broker]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-flows-with-message-broker/).

## Where a file can come twice

Inside the conditions a file is processed a second time only in these cases.

| Case | What happens | Sign and what you do |
| --- | --- | --- |
| A node dies during a file | The node dies after the flow delivered the file and before the move or the delete ended. Its lock stays. Another node, or the same node after its restart, takes the file after the stale age, 15 minutes by default, and processes it again | No line names the file. With `transport.vfs.AutoLockRelease` false the file waits for an operator, see [lock timing]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-operations/#lock-timing) |
| A node dies inside a write of the file connector | The lock of the dead node stays on the target file. It counts as held until it is as old as the `lockStaleAge` of the connection, 15 minutes by default. The endpoint takes the source file again after its own stale age, and the flow runs again from its start, so a backend that the flow calls before the write gets the request again. When the lock of the target is not stale yet at that time, the write fails with 700106. When that fault fails the file, see condition 4, the file takes the action after failure. With MOVE it waits in the folder of `transport.vfs.MoveAfterFailure`. With NONE the endpoint takes it again at every poll, and each try runs the whole flow. With the default DELETE the file is removed although nothing was written | The error code 700106, FILE:FILE_LOCKING_ERROR, for the file. Set the `lockStaleAge` of the connection shorter than `transport.vfs.LockStaleAge` of the endpoint, as the row `lockStaleAge` of the [connection parameters]({{base_path}}/reference/connectors/file-connector/7.x/file-connector-config/) says. Then the lock of the target is stale when the endpoint takes the file again |
| A file is in work longer than the stale age | Another node takes the lock over and processes the file. The first node runs no move or delete for it | `The lock was taken over at <file>. The file was probably processed twice.` Raise `transport.vfs.LockStaleAge` by the rule in [lock timing]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-operations/#lock-timing) |
| A stop runs out of time | An undeploy, a deactivate or a handover waits up to `transport.vfs.StopTimeout`, 60 s by default, for the files in work. A server shutdown waits for the graceful shutdown timeout of the server, and not at all when graceful shutdown is off. A file that is not done by then is cut, and its lock stays. After a deactivate and an activate the same endpoint processes the file again once its thread has ended. After a redeploy, or on another node, the file is processed again after the lock stale age | `[inbound:<name>] destroy completed in <n> ms with <k> files left in flight.`, or the same with `pause`, where k is above 0. Set the stop timeout above the longest time of one file |
| The move or the delete after processing fails, and the share refuses the fail record too | The record of the owed action waits in the memory of the node. A restart of the node in that time, or a share that stays down longer than the stale age, leads to a second processing. The same holds while another program, such as a virus scanner or a backup agent, holds the file open with a mode that denies read. The record is written only at the next retry after that program lets go, which can be a minute or more later, so the window is longer than the hold | `The fail state write is pending for <file>`, and `stateWritesPending` above 0 in health. Avoid a restart of the node while it is above 0 |
| The modified time of a waiting file changes | A file whose move failed waits in the folder with its record. When its modified time changes, it counts as a new file | `The listed fail record was not found or no longer fits the file, so the file is taken at the next poll.` Do not touch the files in a polled folder |
| An upgrade from the VFS transport with failed moves left | The file inbound does not read the list of failed moves that the VFS transport kept in a local file. A file named there that is still in the folder is processed again | `The inbound no longer uses the old failed record list.` Handle these files before the upgrade, see the [migration page]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-migration-from-vfs-transport/) |
| A connector operation ends with 700111 | The connection was cut after the server did the step and before its reply. A move with `overwrite` false can leave the file under the target name and the source name, and an endpoint that polls the source folder takes the source name again. A flow that runs the operation again can write the target a second time | The error code 700111, FILE:OUTCOME_UNCLEAR. Look at both names on the server before any retry. When the target is complete, remove the source name |

The [troubleshooting page]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-troubleshooting/) lists a few more cases. Each of them needs two or more rare faults at the same moment.

## What a repeat does

A write with OVERWRITE under a name that comes from the source file replaces the target with the same content. A reader that took the first copy already sees the file a second time.

An APPEND can repeat a line. Put a message id in the line, or write one file per message.

The endpoint can not make a backend drop a repeat. A backend that must not act twice can drop it by a key. The headers `FILE_PATH`, `FILE_LENGTH` and `LAST_MODIFIED` give such a key. It tells two deliveries apart only when the producer never delivers two files with the same path, size and modified time.

## Where a file can be lost

Inside the conditions we know one case. With `transport.vfs.ActionAfterProcess` DELETE, a delete whose reply was lost is tried again later. A new file that arrives in that time under the same name, with the same size and the same modified time, is deleted and never processed. Use unique names, or do not reuse a name within the retry time.

Outside the conditions a file can be lost in these cases.

1. A fault that the onError sequence handled, with the default of `transport.vfs.FailOnErrorCode`. The file takes the action after process and nothing was delivered. See condition 4.
2. A failed file with the default action after failure, DELETE. See condition 4. This includes a file whose read broke the connection 3 times in a row, which is removed unread (`transport.vfs.MaxReadTransportErrors`), and a large file that a connector write with `overwriteBody` false could not hold in memory.
3. A fault after a non blocking call. The file took its action before the call ended. See condition 3.
4. Two pollers on a server where the lock is not exclusive, with reused names. A late poller can delete a new delivery unread. See condition 7.
5. A server that removes a file after a read. See condition 11.
6. A connector step that comes later than `streamIdleTimeout` after the read, while a producer replaces the file in that gap. The move or the delete then works on a delivery that was never read, and the operation logs `The stream lease of <path> reached streamIdleTimeout`. See condition 10.
7. An update level of WSO2 Integrator: MI 4.6.0 before the one that carries this work. There a text file can be lost when a connector operation that does not read the body runs before the write. The [troubleshooting page]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-troubleshooting/) gives two ways around it.

## FTP and FTPS

On FTP and FTPS the guarantee is best effort, as on the VFS transport. The protocol has no call that creates a file only when it does not exist yet, so the lock is not exclusive. Two pollers, or a writer that does not honour the lock, can both act on one file. With a reused name a late poller can delete a new delivery unread. A server that hides a lock or a record from its listing, and gives no time for it, makes it look gone. On FTP run one poller per folder, use one account on all nodes, and use unique names.

## Known limits

The [troubleshooting page]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-troubleshooting/) lists the known limits of this release, each with what you see and what to do. A few of them can process a file twice when two rare faults meet. Others make a file wait, for example for the stale age after a node dies.

## Where to go next

The [quick start]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-quick-start/) builds a first flow that keeps a failed file. The how to guides [move processed and failed files]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-how-to-move-processed-and-failed/), [set the lock timing]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-how-to-set-lock-timing/) and [run on two nodes]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-how-to-run-on-two-nodes/) give the steps for the conditions.
