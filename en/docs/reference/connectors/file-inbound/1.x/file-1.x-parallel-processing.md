# Parallel processing with workers

One file inbound endpoint can process several files at a time. The endpoint lists the folder, takes the files of the poll, and hands each file to a worker. Each worker runs the whole flow for its file and then moves or deletes it. Two parameters switch it on.

<img src="{{base_path}}/assets/img/integrate/connectors/file/1.x/file-workers.png" title="The poller lists the folder and hands one file to each of N workers. Each worker runs the sequence and then the action after process or after failure" width="800" alt="The poller lists the folder and hands one file to each of N workers. Each worker runs the sequence and then the action after process or after failure"/>

## The shape

The poller lists the folder on its own connection. For each file it takes the lock and gives the file to a free worker. A worker reads the file on its own connection, runs the sequence, and runs the action after process or the action after failure on the real result of the sequence. When all workers are busy, the poller waits for a free one. It never takes more files than the workers can hold.

The file lock, the owner check before a move and the fail record work the same as with one file after the other. A file is processed once.

## How to switch it on

```xml
<inboundEndpoint xmlns="http://ws.apache.org/ns/synapse" name="OrdersIn" class="org.wso2.carbon.inbound.vfs.VFSConsumer" sequence="ProcessOrder" onError="OrderFault" suspend="false">
    <parameters>
        <parameter name="transport.vfs.FileURI">sftp://user@files.example.com/orders/in</parameter>
        <parameter name="interval">1000</parameter>
        <parameter name="sequential">false</parameter>
        <parameter name="transport.vfs.WorkerPoolSize">8</parameter>
        <parameter name="transport.vfs.ActionAfterProcess">MOVE</parameter>
        <parameter name="transport.vfs.MoveAfterProcess">sftp://user@files.example.com/orders/done</parameter>
        <parameter name="transport.vfs.ActionAfterFailure">MOVE</parameter>
        <parameter name="transport.vfs.MoveAfterFailure">sftp://user@files.example.com/orders/failed</parameter>
    </parameters>
</inboundEndpoint>
```

| Parameter | Default | Use |
| --- | --- | --- |
| sequential | true | false hands the files to the worker pool |
| transport.vfs.WorkerPoolSize | 4 | the number of workers. It is read only with sequential false. It must be 1 or more |

## The model

The time per file is about the time of the flow divided by the number of workers, as long as the file server and the backend can serve that many calls at once. The gain comes from the waiting time. While one worker waits for a backend or a file server, the other workers go on.

A flow that does little per file gains little. A flow that calls a backend, transforms a large payload or writes to a second server gains the most. Start with 4 workers, measure, and raise the number while the time per file still falls.

## Size the connections

An endpoint with workers holds up to 1 plus `transport.vfs.WorkerPoolSize` connections to the source server, on each node that polls. It holds the same number to a move target on another server. Check that the file server allows that many logins for the user. An SSH server, for example, limits the logins that are open at the same time.

When the sequence writes through the file connector, each worker also takes a connection from the pool of the connector connection. Set `maxActiveConnections` of that connection to at least the number of workers of all endpoints that write through it. The default is 8.

A pool that is smaller than the number of workers is a real risk and not only a slow down. A write that waits longer than `maxWaitTime`, 10 s by default, fails with the error code 700110, FILE:POOL_BUSY. Then the fault sequence decides what happens to the source file. Read the next section before you run workers against a small pool.

## What happens to the source file when a write fails

By default the file inbound treats a fault that the fault sequence handled as success, as the VFS transport does. A fault sequence that only logs the error ends the flow with no error, and the source file takes the action after process. The file is then in the processed folder and the target was never written.

Choose one of the two for every flow that must not lose a write, and set `transport.vfs.ActionAfterFailure` to MOVE so that a failed file is kept.

1. Set `transport.vfs.FailOnErrorCode` to true on the endpoint. A file whose flow ends with an error code on the message takes the action after failure. The switch does not see a fault after a non blocking call, and it does not see a fault inside a clone or an iterate mediator.
2. Let the fault pass. A fault sequence that does not handle the error leaves the file with the action after failure.

## Ordering

Workers process the files of a poll at the same time, so the order in which the files finish is not the order of the listing. A flow that must process files in order keeps `sequential` at true.

## Measured

A flow that spends 100 ms of work on each file, 400 files of 1 KB, one node, the mean of two rounds per protocol. Every file was processed once in every run.

| Protocol | VFS transport | 4 workers | 8 workers |
| --- | --- | --- | --- |
| SFTP | 113.4 ms per file | 28.6 ms per file, 4.0 times faster | 14.6 ms per file, 7.8 times faster |
| SMB2 | 138.1 ms per file | 50.3 ms per file, 2.7 times faster | 37.0 ms per file, 3.7 times faster |

On FTP the gain is smaller. In one round 4 workers were 1.36 times faster than the VFS transport, and 8 workers gave the same time as 4.
