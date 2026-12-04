# Troubleshooting and known limits

This page lists the known limits of file inbound 1.0.0 and file connector 7.0.0 on WSO2 Integrator: MI. Each block says what you see, why it happens and what to do. No file is lost in any of them. Some of them delay a file or run its flow a second time, and the block says so.

## A file in work longer than the lock stale age is processed twice

Two nodes poll one folder. A file stays in work on the first node for longer than the lock stale age, for example a large file on a slow link or a long flow. Then the second node processes the same file. The file ends once in the done folder, but its flow ran twice. The first node logs this line.

```
The lock was taken over at <file>. The file was probably processed twice.
```

The lock of a file is not renewed while the file is in work. After the lock stale age, 15 minutes by default, another node treats the lock as the lock of a dead node and takes it over. The VFS transport does not do this at its defaults, because its automatic lock release is off by default.

Set `transport.vfs.LockStaleAge` above the longest time one file can be in work, or set `transport.vfs.AutoLockRelease` to false. The [lock timing section]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-operations/#lock-timing) gives the rule, the two warnings and the price of each setting.

## A file next to a `.next` file is not taken after a node died

After a node died, a file stays in the source folder and the polls do not take it. Next to it is a file with a name like `orders.csv.fail.0t9k2m17f3k9q2.next`, for the file `orders.csv`. The log repeats this WARN for the file every 5 minutes.

```
The listed fail record was not found or no longer fits the file, so the file is taken at the next poll.
```

The warning says that the file is taken at the next poll, but the file waits until an operator deletes the `.next` file. Do not wait for the file to be taken by itself. A cleanup exists, but it needs one unbroken hour of the same endpoint on the same node, and it starts again at every stop of the endpoint. It never runs with `transport.vfs.AutoLockRelease` false or a stale age of -1. The health of the endpoint stays OK, so put an alert on this warning. No file is lost, and the bytes of the file are unchanged.

When the move or delete after processing fails, the endpoint writes a small record next to the file, the fail record. It writes the record first under the `.next` name. Here the node died while it wrote that record, and the record was left half written. A `.next` file marks its file as one with a fail record, and a half written record can not be read. So while the `.next` file is there, every poll leaves the file alone. This needs a node death inside the short time of the record write, after a failed move or delete.

Delete the `.next` file that is not whole. A whole record starts with the line `vfsfail=2` and ends with a line that starts with `end=`. Leave a whole one in place. The file is then taken at the next poll, about 3 s later in our run. When the dead node still holds the lock of the file, the file is taken after the lock stale age. With `transport.vfs.AutoLockRelease` false, also delete the lock file of the dead node. The flow then runs a second time for that file, because its first run had ended and only its move or delete was owed. Then the move or delete runs again. In our run its cause was still there, so the move failed again and the file stayed in the source folder with a whole `<file>.fail` record. So first remove the cause of the failed move or delete. This is the case of a node that dies between the flow and the move, which the [delivery guarantee page]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-delivery-guarantee/) lists. The [operations page]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-operations/) has the operator steps.

There is a second way, by the design, which we did not run. When the flow must not run again for that file, do the owed action by hand. First move or delete the source file, then delete the torn `.next` file. In the other order a poll in between takes the file. The `.next` file must be deleted, because a stage with no file marks a later file of the same name, and that file is then deferred at every poll. The owed action stands in the warning `The post action <ACTION> failed at step ...` of the node that died. Without that log, decide by the business, and first check why the move or delete failed. The endpoint removes a lock file of the dead node that has no file next to it after the lock stale age. With `transport.vfs.AutoLockRelease` false or a stale age of `-1`, delete that lock too.

## A fail record waits while another program holds the file

The move or delete after processing fails, and the log shows the WARN `The post action ... failed at step ...` with `STATUS_SHARING_VIOLATION`. Then the log shows the WARN `The fail state write is pending for <file>`, and the health of the endpoint shows `stateWritesPending` above 0. The file stays in the source folder. After the other program lets go, the fail record is written at the next retry, which can be a minute or more later, and then the move or delete runs. The file is processed once.

Another program, for example a virus scanner or a backup agent, opened the file in a mode that lets nobody else read it. An SMB2 share allows such a mode. The fail record holds a fingerprint of the file content, so the endpoint reads the file before it writes the record. Until the program lets go, the record waits in the memory of the node. The node keeps the lock of the file in that time, so no other node takes the file. If the node dies in that time, no record is on the share. After the lock stale age another node takes the file and runs its flow a second time.

Keep such programs away from the folders that an endpoint polls, or let them open files in a mode that allows read. Watch for the WARN and for `stateWritesPending`. A value that stays above 0 means that a record still waits.

## A connector write on SMB2 takes longer than on the VFS transport

In our measurement on an SMB2 share, a write of the file connector with the default settings took about 1.5 times as long as the same write of the VFS transport. Every file was written right.

The default write is a safe write. It takes a lock on the share, writes the file under a temporary name, and renames it when it is complete. On a share that is not case sensitive, as a Samba share is with its default settings, the server reads the whole folder to look up a name. The safe write makes more such lookups than the write of the VFS transport. Most of the extra time is the lock.

Where only one writer writes a target file, set `enableLock` to false on the write. In our measurement the write then took about 0.85 times as long as on the VFS transport, so it was faster. The temporary name and the rename stay, so a reader still never sees a half written file. Keep `enableLock` true where two writers can write the same file, or where a write can replace a file that a file inbound reads at that moment. Setting `useTempFolder` to false gave no gain in our measurement. For more throughput, process files in parallel with [workers]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-parallel-processing/).

## Copy, compress, unzip and split take longer than on file connector 6.0.9

In our measurement on SFTP, the operations copy, compress, unzip and split took longer per call than on file connector 6.0.9. Every call worked, and every output was right.

Each output is now written in the safe way. The connector takes a lock on the share, writes the output under a temporary name, by default in the `.part` folder, and renames it when it is complete. It also looks at the files more often. File connector 6.0.9 wrote each output with no lock and no temporary name. So each call sends more requests to the server. The time is in these requests, not in waits.

No action is needed. A flow that needs more throughput processes files in parallel with [workers]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-parallel-processing/).

## Workers bring less gain on FTP

On FTP, workers speed up a flow less than on SFTP and SMB2. In our measurement more than 4 workers gave no further gain. The [parallel processing page]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-parallel-processing/) has the measured numbers.

In our measurement the FTP commands of the workers ran mostly one at a time. So the workers overlap the work of the flow, but not the file steps on the server.

Use 4 workers on FTP. Where a flow needs high throughput, SFTP and SMB2 gain more from workers.

## A move into a large done folder is slow on SMB2

On an SMB2 share that is not case sensitive, the move of each file into the done folder, the folder of `transport.vfs.MoveAfterProcess`, takes longer as that folder fills up. The VFS transport shows the same.

For each new name in a folder, the server reads the whole folder to check whether the name is there with other upper and lower case letters. The more files the done folder holds, the longer each move takes.

Keep the done folder small. Move older files out of it on a schedule, or let the endpoint move files into dated folders with `transport.vfs.SubFolderTimestampFormat`. The [reference page]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-reference/) describes the parameter. Where the server allows it, use a share that is case sensitive.

## Each target folder keeps a `.part` folder

A folder named `.part` appears in each folder that the file connector writes to, and it stays there. It holds only temporary files.

By default the connector writes a file under a temporary name in this folder and renames it into the target folder when it is complete. So a reader never sees a half written file. The connector makes the folder once and keeps it, so later writes need no call to make it.

A file inbound that polls the target folder skips the `.part` folder, as long as its `transport.vfs.TempFolderName` is the same as the `tempFolderName` of the connection. Both are `.part` by default. Let other readers of the folder skip it too. To keep the temporary file in the target folder itself, set `useTempFolder` to false on the [connection]({{base_path}}/reference/connectors/file-connector/7.x/file-connector-config/). The temporary file then has a name that ends in `.part`. A file inbound skips such names when its `transport.vfs.TempFileSuffix` is the same as the `tempFileSuffix` of the connection.

## A write under the JSON message type fails for an empty body

A write of the file connector fails with an error, and no target file is left. The message type is JSON, and the body is one that the JSON formatter can not write, for example an empty body. The message type is JSON when an HTTP request carries the header `Accept: application/json`, or when the flow sets it. A read of line 2 of a file that has one line, for example, gives an empty body.

The write uses the formatter of the message type, as the VFS transport does, and the JSON formatter can not write such a body. Earlier versions fail here too. The VFS transport and file connector 6.0.9 leave an empty or cut file in the target. File connector 7.0.0 leaves no file.

Before the write, set the property `messageType` in the axis2 scope to the type of the body, so that the formatter of that type writes it. Check that a body is not empty before you write it as JSON, for example after a read of lines. So that the source file is kept when the write fails, set `transport.vfs.FailOnErrorCode` to true or let the fault pass, and set `transport.vfs.ActionAfterFailure` to MOVE.

## A WARN on a lock file in a healthy two node run

Two nodes poll one folder, every file is processed once, and still a node logs a WARN now and then. On SFTP the line starts with `Unknown file system error.` and goes on with `Could not read from` and the name of a lock file, `<file>.lock`, `because it is not a file.` On SMB2 the line is `The lock was left at <file>`.

The first line comes when a node reads the lock of the other node at the moment that node removes it. Both lines came in our run of two nodes on one folder, in which every file was processed once.

These lines alone are no fault. Check that each file was processed once, for example in the log of your flow, and that no line `The lock was taken over at` came. Then nothing needs to be done.

## Where to go next

The [quick start]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-quick-start/) builds a first flow. The how to guides [recover a file after a node death]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-how-to-recover-after-node-death/), [handle a target outage]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-how-to-handle-target-outage/) and [set the timeouts]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-how-to-set-timeouts/) give the steps for these cases.
