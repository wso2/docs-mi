# File inbound 1.0.0 and file connector 7.0.0: what is new

File inbound 1.0.0 and file connector 7.0.0 are the new versions of the file inbound endpoint and the file connector for WSO2 Integrator: MI. Together they replace the VFS transport for file flows. One endpoint can now process several files at a time. Every call to a remote file server has a time limit. A flow recovers from a server failure with no restart. Each endpoint and each connection reports its health.

An endpoint that replaces a VFS proxy keeps the `transport.vfs` parameter names. The [migration page]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-migration-from-vfs-transport/) lists the defaults and the payload forms that differ.

## Start here

| You want to | Go to |
| --- | --- |
| Build a first flow in about fifteen minutes | [Quick start]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-quick-start/) |
| See what a flow gains from workers | [Parallel processing with workers]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-parallel-processing/) |
| Watch endpoints and connections | [Observability]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-use-case-observability/) |
| See one flow shape with its artifacts and its measured result | [Use cases]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-use-cases/) |
| Do one task step by step | [How to guides]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-how-to-guides/) |
| Move a flow from the VFS transport | [Migration from the VFS transport]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-migration-from-vfs-transport/) |
| Know what is promised for each file | [Delivery guarantee]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-delivery-guarantee/) |
| Run it in production | [Operations]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-operations/) and [Troubleshooting and known limits]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-troubleshooting/) |
| Look up a parameter | [File inbound reference]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-reference/) and [File connector reference]({{base_path}}/reference/connectors/file-connector/7.x/file-connector-config/) |

## Parallel processing with workers

This is the main change. The VFS transport processes one file after the other. With `sequential` set to false, the file inbound hands the files of a poll to a pool of workers, and each worker runs the whole flow for one file.

<img src="{{base_path}}/assets/img/integrate/connectors/file/1.x/file-what-is-new.png" title="The VFS transport processes the files of a poll one after the other, while file inbound 1.0.0 with a worker pool processes them at the same time." width="800" alt="The VFS transport processes the files of a poll one after the other, while file inbound 1.0.0 with a worker pool processes them at the same time."/>

We measured it with a flow that spends 100 ms of work on each file, on 400 files of 1 KB, on one node. The numbers are the mean of two rounds.

| Protocol | VFS transport | 4 workers | 8 workers |
| --- | --- | --- | --- |
| SFTP | 113.4 ms per file | 28.6 ms per file, 4.0 times faster | 14.6 ms per file, 7.8 times faster |
| SMB2 | 138.1 ms per file | 50.3 ms per file, 2.7 times faster | 37.0 ms per file, 3.7 times faster |

Every file was processed once in every run. The gain grows with the work a flow does per file, because the workers wait on the backend at the same time. The [parallel processing page]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-parallel-processing/) shows how to switch it on and how to size it.

Read more: [the use case with its artifacts]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-use-case-workers-throughput/) and [how to process files in parallel]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-how-to-process-in-parallel/).

## A server failure no longer holds a flow

On SFTP, FTP, FTPS and SMB2 every remote call has a time limit: the connect, the login, each read, each write and each rename. A server that stops answering is found within the limit, the connection is dropped, and the next poll starts on a fresh connection. No restart is needed.

Read more: [an SFTP server that stops answering]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-use-case-sftp-stops-answering/) and [how to set the timeouts]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-how-to-set-timeouts/).

## A circuit breaker on every connection

The file connector keeps a pool of connections and a circuit breaker for each connection. Earlier versions of the connector already suspended a connection after a failure. In 7.0.0 the suspension is a circuit breaker with a trial: after the open time one call tries the server, and every other call is refused at once until it ends. When a target server goes down, the first call fails, at its time limit when the server gives no answer, and the breaker opens. From then on a new call to that server fails at once with a clear error code. It takes no connection from the pool and it does not wait for the time limit. Only one call at a time, the trial, waits on the server. The breaker is per connection, so calls to other servers are not touched.

| State | What a call does |
| --- | --- |
| Closed | It goes to the server |
| Open | It fails at once with the error code 700109 |
| Trial | After the open time, 1 second by default, the next call tries the server. If it works, the breaker closes. If it fails, the breaker opens again. While the trial runs, every other call fails at once |

Until the first call has failed the breaker is closed. In that time each new call takes a connection of the pool and waits for its time limit, and when the pool is in use the next calls wait `maxWaitTime` and end with 700110. Calls that already waited for a connection when the breaker opened still try the server once. So the first minute of an outage can hold as many callers as the pool has connections. After that the breaker protects the node for the rest of the outage.

While the server is down, the health of the connection shows DOWN while a trial call runs and BREAKER_OPEN between two trials. On a server that gives no answer a trial runs for 30 s, so the connection shows DOWN most of the time. On a server that refuses the connection a trial ends at once, so the connection shows BREAKER_OPEN nearly all the time. From the first failed call on, the key `breakerState` of the health block shows OPEN or HALF_OPEN. The connector logs one warning each time the breaker opens. When the server is back, the next trial closes the breaker. No restart and no operator step is needed.

We made an SFTP server give no answer for 5 minutes while a flow wrote one file per second through one connection, with the defaults.

| What we measured | Result |
| --- | --- |
| The breaker opened | 31 s after the server went silent |
| Calls refused by the open breaker | 259, in a median of 30 ms |
| Trial calls | from 93 s after the server went silent, one at a time, one every 32 s, each ended at the connect timeout of 30 s |
| The first minute | up to 19 calls were open at the same time, 8 on a connection and 11 in the wait for a free one, and 19 calls ended with 700110. Seven calls that already waited for a connection still tried the server and ended between 61 s and 67 s |
| After the server answered again | the first write passed 0.7 s later |
| A second flow on a second connection | wrote all of its 540 files with no delay |
| Files | every write that answered success had its file, and no file was written twice |

Read more: [a target server that is down for some minutes]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-use-case-target-server-down/), [how to handle a target outage]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-how-to-handle-target-outage/), [the breaker settings in the connector reference]({{base_path}}/reference/connectors/file-connector/7.x/file-connector-config/) and [observability]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-use-case-observability/).

<img src="{{base_path}}/assets/img/integrate/connectors/file/1.x/file-recovery.png" title="When a file server stops answering, the call ends at its time limit, the connection is dropped and the next poll starts on a fresh connection, and the breaker of a connector connection fails each call at once while it is open." width="800" alt="When a file server stops answering, the call ends at its time limit, the connection is dropped and the next poll starts on a fresh connection, and the breaker of a connector connection fails each call at once while it is open."/>

## No file is taken twice and no half written file is seen

An endpoint takes a lock on the share before it reads a file, and it checks that it still owns the lock before every move and every delete. Two nodes that poll one folder never process the same file at the same time, as long as no file is in work for longer than the lock stale age. The [operations page]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-operations/) has the rule for that time.

When a move after processing fails, the endpoint writes a small record next to the file on the share. Every node sees the record, and it survives a restart. The move is tried again with a growing wait, and the file is not processed a second time.

The connector writes a new file or a replaced file under a temporary name and renames it when it is complete. A reader of the target folder never sees a half written file. An append writes in place.

<img src="{{base_path}}/assets/img/integrate/connectors/file/1.x/file-atomic-write.png" title="The file connector writes a new or a replaced file under a temporary name and renames it when it is complete, so a reader of the target folder never sees a half written file." width="800" alt="The file connector writes a new or a replaced file under a temporary name and renames it when it is complete, so a reader of the target folder never sees a half written file."/>

Read more: [the delivery guarantee]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-delivery-guarantee/), [several nodes on one folder]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-use-case-several-nodes/) and [how to set the lock timing]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-how-to-set-lock-timing/).

## Large files with flat memory

A binary file under `application/octet-stream` goes from the source to the target as a stream when the write does not keep the body, and the memory of the server does not grow with the size of the file. An append adds to the end of the target and does not read the old content.

| What we ran | Result |
| --- | --- |
| A file of 700 MB through the inbound and a connector write as a stream, on a heap of 1 GB | written whole. The memory held after garbage collection stayed flat at about 98 MB, and the heap in use stayed below 300 MB of the 1 GB |
| An append onto a file of 2 GB | no old byte was read, the heap stayed at about 98 MB |

<img src="{{base_path}}/assets/img/integrate/connectors/file/1.x/file-large-files.png" title="A file of 700 MB went from the source through the server to the target as a stream with the memory held after garbage collection flat at about 98 MB, and an append onto a file of 2 GB read no old byte." width="800" alt="A file of 700 MB went from the source through the server to the target as a stream with the memory held after garbage collection flat at about 98 MB, and an append onto a file of 2 GB read no old byte."/>

Read more: [large files with flat memory]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-use-case-large-files/) and [how to process a large file with streaming]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-how-to-stream-large-file/).

## Health for every endpoint and every connection

Each file inbound endpoint and each connector connection has a state: OK, DEGRADED, DOWN, BREAKER_OPEN or PAUSED. A poller that stopped shows as DOWN and comes back to OK on its own. A standby node of a cluster shows PAUSED. A change to DOWN or to DEGRADED is logged at the default log level. The state is also in Prometheus and in the management API.

Read more: [observability]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-use-case-observability/) and [how to read the health and set alerts]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-how-to-read-health-and-alerts/).

## VFS transport against the new versions

| Topic | VFS transport | File inbound 1.0.0 and file connector 7.0.0 |
| --- | --- | --- |
| Files of one poll | one after the other | one after the other by default, or in parallel with a worker pool |
| Sub folders | not polled | polled when the file URI ends with `/*`, and a move keeps the folder structure |
| Undeploy, deactivate, handover | the file in work is cut | the file in work is finished within the stop timeout |
| A failed move after processing | a list in a local file of one node | a record on the share that every node sees and that survives a restart |
| A dead node's lock | stays until an operator removes it, by default | released after the lock stale age, 15 minutes by default |
| Write to a target | written in place | written under a temporary name and renamed, by default |
| Retry | the connect to the target is tried 3 times, 30 s apart | one retry at once on a fresh connection when the failure came fast. After a timeout there is no retry and the fault sequence decides |
| A failing target server | endpoint suspension | a circuit breaker per connection, shown in health |
| Settings per endpoint | many are set for the whole server | timeouts, SSH algorithms and SMB2 options are set per endpoint and per connection |
| Health | not shown | a state, counters and the last error per endpoint and per connection |

## Versions and the server level

Both artifacts run on WSO2 Integrator: MI 4.6.0. They are released together. The health block in the management API and the full set of Prometheus metrics come with the update level of WSO2 Integrator: MI 4.6.0 that carries this work. On an older update level the same CApp deploys and runs, a change to DOWN or to DEGRADED is in the log, and Prometheus shows one gauge per endpoint and per connection.

Do not mix versions on one node. One node runs one version of the file inbound and one version of the file connector, and all applications of a node move to the new versions together. Mixed versions on one node are not supported.

One folder is polled by the VFS transport or by the file inbound, never by both.

## Where to go next

The [parallel processing page]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-parallel-processing/) shows the worker pool with a full example. The [use case page]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-use-cases/) shows one flow shape each with its parameters and its measured result. The [migration page]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-migration-from-vfs-transport/) lists what changes for a flow on the VFS transport. The [operations page]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-operations/) has the lock timing, the health states and the steps for an operator. The [how to guides]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-how-to-guides/) give one task each, with numbered steps and complete artifacts.
