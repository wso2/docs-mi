# Migration from the VFS transport

This page is for a flow that runs on the VFS transport and moves to file inbound 1.0.0 and file connector 7.0.0 on WSO2 Integrator: MI. A proxy service with `transport.vfs.*` parameters becomes a file inbound endpoint. A `vfs:` endpoint becomes a write of the file connector. Most parameter names stay the same. This page lists only what changes. The [file inbound reference]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-reference/) and the [file connector reference]({{base_path}}/reference/connectors/file-connector/7.x/file-connector-config/) list every parameter with its default.

<img src="{{base_path}}/assets/img/integrate/connectors/file/1.x/file-migration.png" title="A proxy service with transport.vfs parameters becomes a file inbound endpoint and a vfs endpoint becomes a write of the file connector, under two rules: one kind of poller per folder and one version per node." width="800" alt="A proxy service with transport.vfs parameters becomes a file inbound endpoint and a vfs endpoint becomes a write of the file connector, under two rules: one kind of poller per folder and one version per node."/>

## Before you start

One folder is polled by the VFS transport or by the file inbound, never by both. Stop the proxy service on every node before the file inbound starts on that folder. On Kubernetes scale the old deployment down first, or use the recreate strategy. The VFS transport reads the lock of the file inbound the wrong way and can delete a live lock, and it does not skip the record files of the file inbound. A file can then be processed twice, this is a failure.

One node runs one version of the file inbound and one version of the file connector. All applications of a node move to the new versions together. Mixed versions on one node are not supported. The node keeps the library of the application that was deployed first, and every later application runs on it. An application with 1.0.0 that is deployed while one with the earlier version is still deployed fails at deploy and does not poll. Remove every application of the earlier version from the node before the first new one is deployed.

Size the connection pool of the file connector for your workers, and set `transport.vfs.FailOnErrorCode` to true or let the fault pass, or a file can end in the processed folder with no target file written.

A write that waits longer than `maxWaitTime`, 10000 ms by default, for a free connection fails with 700110 FILE:POOL_BUSY. With `transport.vfs.FailOnErrorCode` at its default, false, a fault that the fault sequence handles counts as success, as on the VFS transport, and the source file takes the action after process. Keep the pool within the login limit of the file server too. A pool above that limit gets connection errors, 700101, when the server drops logins. The [parallel processing page]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-parallel-processing/) shows how to size the pool and both ways to keep the file.

The `smb://` scheme is SMB1. WSO2 Integrator: MI does not support SMB1 for the file inbound and the file connector. A flow on `smb://` moves to `smb2://`.

Two designer defaults changed for a newly made artifact. An existing artifact keeps its value. `transport.vfs.ActionAfterProcess` and `transport.vfs.ActionAfterFailure` of the file inbound are DELETE in place of MOVE, so set `transport.vfs.ActionAfterFailure` to MOVE with a failure folder to keep a failed file. `createParentDirectories` of the connector move is false in place of true, so a move into a missing parent folder fails unless you set it to true.

## Lock release

On the VFS transport `transport.vfs.AutoLockRelease` is false by default, so the lock of a dead node stays until an operator removes it. On the file inbound it is true. Another node releases a lock that is older than `transport.vfs.LockStaleAge`, 900000 ms by default, which is 15 minutes. A flow on more than one node whose files can be in work for longer than that must follow [lock timing]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-operations/#lock-timing) before the move, or a file can be processed twice.

## Listener to file inbound

The table has only the parameters whose name, default or meaning changes.

| VFS transport | File inbound | What changes |
| --- | --- | --- |
| `transport.PollInterval` | `interval`, or `cronExpression` | The transport value is in seconds, or in milliseconds with the suffix `ms`. `interval` is in milliseconds. A transport value of 5 is an `interval` of 5000 |
| `transport.vfs.Locking` | The same name | On by default in both. The value set for the whole transport in the server configuration does not reach the file inbound. Each endpoint reads its own value, and only `disable` turns the lock off |
| `transport.vfs.AutoLockRelease` | The same name | False on the transport, true on the file inbound. See lock release above |
| `transport.vfs.AutoLockReleaseInterval` | `transport.vfs.LockStaleAge` | The old name is deprecated. It is still read when `transport.vfs.LockStaleAge` is not set. It is raised to at least 900000 ms, or to at least 60000 ms with `transport.vfs.LockReleaseSameNode` false, so a transport flow with an interval below 15 minutes gets 15 minutes. The endpoint logs at deploy which stale age it gives |
| `transport.vfs.ReconnectTimeout` | The same name | The transport reads a bare number as seconds. The file inbound reads a bare number below 1000 as seconds and a bare number of 1000 or more as milliseconds, with one WARN. Write the unit, for example `30s` or `1000s` |
| `transport.vfs.FailedRecordNextRetryDuration` | The same name | 3000 ms and a fixed wait on the transport. 30000 ms on the file inbound, and the wait doubles after each failed try up to 30 minutes |
| `transport.vfs.FailedRecordsFileName`, `transport.vfs.FailedRecordsFileDestination`, `transport.vfs.MoveFailedRecordTimestampFormat` | Deprecated | The local list file is gone. A failed move or delete is kept in a record next to the file on the share. One WARN at deploy when set |
| `transport.vfs.FileProcessCount` with `transport.vfs.FileProcessInterval` | The same names | When both are above 0, the file inbound applies both. The transport ignores the count then. Check the count of a flow that sets both |
| `transport.vfs.FileNamePattern` | The same name | A pattern that does not compile fails the deploy |
| `transport.vfs.IsMounted` | The same name | The transport reads it from the query of each address. The file inbound also takes it as an endpoint parameter, and that value applies to the source only. For a move target on a mounted volume, keep it in the query of the move address |
| `transport.vfs.SFTPIdentities`, `transport.vfs.SFTPIdentityPassPhrase`, `transport.vfs.SFTPUserDirIsRoot` | The same names | For a move target a value in the query of the move address wins over the endpoint parameter. On the transport the endpoint parameter wins |
| `transport.vfs.ReplyFileURI`, `transport.vfs.ReplyFileName` | The same names | `<respond/>` writes the reply file with the sender of the file inbound. No VFS transport sender is needed. See the respond line below |
| `transport.vfs.ResolveHostsDynamically`, `transport.vfs.ActionAfterErrors`, `transport.vfs.MoveAfterErrors`, `transport.vfs.DistributedLock`, `transport.vfs.DistributedTimeout`, `transport.vfs.ClusterAware` | Ignored | One WARN at deploy when set. Every new connection resolves the host name. The lock on the share replaces the distributed lock |
| A value with `{wso2:vault-decrypt('...')}` | The same form | Decrypted at deploy with the keystore settings of the `vfs` transport receiver. Keep that receiver in the server configuration. A value that can not be decrypted fails the deploy |

The file inbound has parameters that the transport does not have, for example `sequential`, `transport.vfs.WorkerPoolSize`, `transport.vfs.FailOnErrorCode`, `transport.vfs.StopTimeout` and the timeouts per endpoint. The [file inbound reference]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-reference/) has them all.

## Sender to file connector

| VFS transport sender | File connector | What changes |
| --- | --- | --- |
| The `vfs:` address | A connection for the server, and `filePath` on the write | The server is fixed per connection. The path can be an expression |
| `transport.vfs.Append` | `writeMode` Append | The same behaviour. The write adds the new bytes at the end |
| `transport.vfs.Locking` | `enableLock`, true by default | A write in place holds the lock for the whole write. A write through a temporary file holds it only around the rename |
| `transport.vfs.MaxRetryCount` and `transport.vfs.ReconnectTimeout` | `maxRetries`, 1 by default | The sender tries to reach the target 3 times, 30 s apart. It does not try a write again that failed after that. The connector retries once at once on a fresh connection, and only after a transport error that came fast, not after a timeout. A longer wait belongs to a queue with redelivery |
| `transport.vfs.UpdateLastModified` | `updateLastModified`, true by default, and `lastModified` | The write carries the time of the source file. On SFTP a refused time is a WARN and the write succeeds |
| `transport.vfs.CreateFolder` | No parameter | The write creates a missing parent folder |
| `transport.vfs.SubFolderTimestampFormat` | No parameter | Add the date to the `filePath` expression |
| `transport.vfs.SendFileSynchronously` | No parameter | The lock per file and the size of the pool take its place |
| No temporary name | `atomicWrite`, true by default | The content goes to a temporary file in the `.part` subfolder of the target folder and is renamed when it is complete. A reader never sees a half written file |
| SFTP `userDirIsRoot`, true by default | `userDirIsRoot`, false by default | A path that was relative to the home folder of the user needs `userDirIsRoot` true on the connection, or the full path |
| Endpoint suspension | The circuit breaker of the connection | It counts only transport errors. An open breaker fails a call with 700109. While the server is down, the health of the connection shows DOWN while a trial call runs and BREAKER_OPEN the rest of the time. A change to BREAKER_OPEN is logged at DEBUG |

A failover group or a forwarding message processor of `vfs:` endpoints has no parameter on the connector. The [page on file flows with a message broker]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-flows-with-message-broker/) shows the patterns that replace them.

## Other changes for the file inbound

Clear the pending failures before the upgrade, per polled folder. Look for files with a `.fail` record next to them, and for entries in the list of failed moves of the old version, by default `repository/conf/vfs-move-failed-records.properties`. Handle each such file by hand and remove its record. The file inbound never reads the old list. A file from before the upgrade that has a `.fail` record stays skipped, with one WARN and a flag in the health entry, until someone handles it.

A `transport.vfs.FileSizeLimit` of 0 takes only empty files, as on the VFS transport, and the endpoint logs one WARN at deploy. Use `-1` for no limit, which is the default. The released file inbound 0.9.3 took every file at 0.

A `<respond/>` that runs after a non blocking call writes no reply file. It logs the ERROR "The reply needs mediation on the injecting thread." On the VFS transport a proxy with an out sequence got its late reply file. The file inbound ends a file when the injecting thread returns, and `transport.vfs.FailOnErrorCode` does not see a fault after a non blocking call either. Use `blocking="true"` on a call whose reply or fault must decide the file.

With `transport.vfs.ActionAfterProcess` DELETE, a delete whose reply was lost is tried again from the record on the share. A new file that arrives under the same name before that retry, with the same size and the same modified time, is deleted and never processed. No log line names it. This is a failure. Use unique file names, or do not use a file name again within the retry time.

## Other changes for the file connector

A write of the body takes the formatter of its message type, as the VFS transport sender does. A flow that wants the SOAP envelope in the file sets the message type `text/xml`. In a flow that a REST API started, `text/xml` is taken as plain XML and the write gives only the payload, the same as on the VFS transport sender. File connector 6.x wrote the envelope for every streamed write of a body that is not binary. File connector 7.0.0 does not.

The `mimeType` of a write holds for that write alone. After a write that keeps the body, the message type of before the write is back, so a reply or a respond after the write goes out under that type. A flow that sets the `messageType` property, as on the VFS transport, keeps that type for the steps after the write.

On SFTP an append onto a file that the connection user does not own writes the bytes, keeps the time of the write, and logs one WARN "Could not set time on" with the path. The VFS transport sender does the same with its own WARN. On SMB2, when the share user can not set the time of the file, for example a file of another Unix user on Samba, the server fails the close after the bytes are written and the write returns 700108. Do not append again on that error, or the bytes are in the file twice.

With `compress` true, a write in Append mode with a content writes the content as it is. Compress has no effect there. A write in Append mode of the body puts a ZIP stream after the old bytes of the file, as file connector 6.x did.

## New time limits

On an undeploy, a deactivate or a handover, the file inbound waits up to `transport.vfs.StopTimeout`, 60 s by default, for the files in work. A file whose flow takes longer is cut, and its lock stays. The file is then processed a second time, this is a failure. After a deactivate and an activate the same endpoint processes it again once its thread has ended. After a redeploy, or on another node, that comes after the lock stale age. Set `transport.vfs.StopTimeout` above the longest time one file can be in work. At server shutdown the graceful shutdown timeout of the server takes its place.

On FTP and FTPS the socket timeout and the data timeout are 60 s by default, and the connect timeout is 30 s. The VFS transport sets none of them by default. A server that stays silent for longer than 60 s in a call or a transfer now fails that call. For such a server set `transport.vfs.FTPSocketTimeout` and `transport.vfs.FTPDataTimeout` on the file inbound, or `ftpSocketTimeout` and `ftpDataTimeout` on the connection.

A streamed read of the connector, with `enableStreaming` true, keeps its stream open until the flow reads the body. A stream that nobody reads for `streamIdleTimeout`, 60000 ms by default, is ended, and the step that reads it later fails with "The stream idle limit was reached". A flow that waits longer before it uses the body raises `streamIdleTimeout` on the connection.

## Error codes of the file connector

The error code 700104 FILE:RETRY_EXHAUSTED is no longer given. Up to file connector 6.x a failed read, write, copy, delete or list ended with this code after its retries, whatever the cause. From 7.0.0 a failure gives the code of its cause. Search your flows for 700104 and FILE:RETRY_EXHAUSTED, and filter on the codes below.

| Cause | Code |
| --- | --- |
| A transport error or a timeout | 700101 FILE:CONNECTION_ERROR |
| The source path is missing | 700102 FILE:ILLEGAL_PATH |
| The target exists and may not be replaced | 700103 FILE:FILE_ALREADY_EXISTS |
| Access denied | 700105 FILE:ACCESS_DENIED |
| The lock is busy after the wait | 700106 FILE:FILE_LOCKING_ERROR |
| A bad parameter | 700107 FILE:INVALID_CONFIGURATION |
| Any other error of the operation | 700108 FILE:OPERATION_ERROR |
| The circuit breaker of the connection is open | 700109 FILE:CONNECTION_SUSPENDED |
| No free connection within `maxWaitTime` | 700110 FILE:POOL_BUSY |
| A delete, a move, a rename or a CREATE_NEW write whose result is not known | 700111 FILE:OUTCOME_UNCLEAR |

## Where to go next

The [lock timing section]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-operations/#lock-timing) sets the stale age for files that are in work for a long time. The [parallel processing page]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-parallel-processing/) sizes the workers and the pool. The [delivery guarantee page]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-delivery-guarantee/) lists every case where a file can come twice. The [troubleshooting page]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-troubleshooting/) has the known limits of this release. The [quick start]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-quick-start/) builds a first flow on the new versions, and the how to guides [migrate a VFS proxy service step by step]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-how-to-migrate-vfs-proxy/) and [upgrade from the earlier file inbound and file connector]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-how-to-upgrade/) give the steps.
