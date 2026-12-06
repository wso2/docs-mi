# Throughput with workers

One file inbound endpoint processes several files at a time. The poller lists the folder and hands each file to a worker. Each worker runs the whole flow for its file and then moves or deletes it. Two parameters switch it on. The [parallel processing page]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-parallel-processing/) explains the model and the sizing. This page gives a working flow for it.

<img src="{{base_path}}/assets/img/integrate/connectors/file/1.x/file-workers.png" title="The poller lists the folder and hands one file to each of N workers. Each worker runs the sequence and then the action after process or after failure" width="800" alt="The poller lists the folder and hands one file to each of N workers. Each worker runs the sequence and then the action after process or after failure"/>

## The shape

The poller lists the folder on its own connection. For each file it takes the lock and gives the file to a free worker. A worker reads the file on its own connection, runs the sequence, and runs the action after process or the action after failure on the real result of the sequence. When all workers are busy, the poller waits for a free one. It never takes more files than the workers can hold.

The file lock, the owner check before a move and the fail record work the same as with one file after the other. A file is processed once.

The flow of this page calls a backend for each file and waits for the answer. The time per file is about the time of the flow divided by the number of workers, as long as the file server and the backend can serve that many calls at once. The gain comes from the waiting time. While one worker waits for the backend, the other workers go on.

## The artifacts

The inbound endpoint. `sequential` false hands the files to the worker pool, and `transport.vfs.WorkerPoolSize` sets the number of workers. The password in the address is a vault lookup of the alias `sftp_password`, so it is not in the CApp. Put the alias under `[secrets]` in `deployment.toml`, run `bin/ciphertool.sh -Dconfigure`, and restart the server, see [encrypting secrets]({{base_path}}/install-and-setup/setup/security/encrypting-plain-text/). A working endpoint logs no address at the default log level. A log line that holds the address, for example the WARN of a failed connect, shows `***` in place of the password. The user name is not masked, also when it comes from the vault. Create the folders `in`, `done` and `failed` before the deploy.

```xml
<inboundEndpoint xmlns="http://ws.apache.org/ns/synapse" name="OrdersWorkersIn" sequence="CallOrderBackend" onError="OrderFault" suspend="false" class="org.wso2.carbon.inbound.vfs.VFSConsumer">
    <parameters>
        <parameter name="interval">1000</parameter>
        <parameter name="sequential">false</parameter>
        <parameter name="transport.vfs.WorkerPoolSize">4</parameter>
        <parameter name="transport.vfs.FileURI">sftp://fileuser:{wso2:vault-lookup('sftp_password')}@files.example.com:22/data/orders/in</parameter>
        <parameter name="transport.vfs.FileNamePattern">.*\.dat</parameter>
        <parameter name="transport.vfs.ContentType">application/octet-stream</parameter>
        <parameter name="transport.vfs.Streaming">true</parameter>
        <parameter name="transport.vfs.ActionAfterProcess">MOVE</parameter>
        <parameter name="transport.vfs.MoveAfterProcess">sftp://fileuser:{wso2:vault-lookup('sftp_password')}@files.example.com:22/data/orders/done</parameter>
        <parameter name="transport.vfs.ActionAfterFailure">MOVE</parameter>
        <parameter name="transport.vfs.MoveAfterFailure">sftp://fileuser:{wso2:vault-lookup('sftp_password')}@files.example.com:22/data/orders/failed</parameter>
        <parameter name="transport.vfs.FailOnErrorCode">true</parameter>
    </parameters>
</inboundEndpoint>
```

| Parameter | Value | What it does |
| --- | --- | --- |
| `interval` | 1000 | The time between two polls, in ms. |
| `sequential` | false | The files of a poll go to a pool of workers. |
| `transport.vfs.WorkerPoolSize` | 4 | The number of workers. 4 is the default, and the value must be 1 or more. It is read only with `sequential` false. |
| `transport.vfs.FileURI` | `sftp://fileuser:{wso2:vault-lookup('sftp_password')}@files.example.com:22/data/orders/in` | The folder to poll. The user, the password, the host and the port are in the address. |
| `transport.vfs.FileNamePattern` | `.*\.dat` | Only a name that ends in `.dat` is taken. |
| `transport.vfs.ContentType` | `application/octet-stream` | The content type that picks the message builder. When it is not set, a name that does not end in `xml` or `txt` goes to the SOAP builder. |
| `transport.vfs.Streaming` | true | With true a builder that takes a data source, as for `text/plain`, gets the file as a stream. Under `application/octet-stream` the builder gets the stream of the file with true and with false. |
| `transport.vfs.ActionAfterProcess`, `transport.vfs.MoveAfterProcess` | MOVE, `done` | After a good flow the file moves to `done`. The default is DELETE. |
| `transport.vfs.ActionAfterFailure`, `transport.vfs.MoveAfterFailure` | MOVE, `failed` | After a failed flow the file moves to `failed`. The default is DELETE, and it removes a failed file. |
| `transport.vfs.FailOnErrorCode` | true | A flow that ends with an error code on the message fails the file, also when the fault sequence handled the fault. |

`transport.vfs.FailOnErrorCode` true makes a file whose flow ends with an error code take the action after failure, also when the fault sequence handled the fault. Without it a fault that the fault sequence handles leaves the file processed. The section on what happens to the source file when a write fails, on the [parallel processing page]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-parallel-processing/), explains the two choices.

The sequence. The call is blocking, so the worker waits for the answer, and the file takes its action on the result of the whole flow. A fault after a non blocking call is not seen by the endpoint.

```xml
<sequence xmlns="http://ws.apache.org/ns/synapse" name="CallOrderBackend">
    <log level="custom">
        <property name="orders" value="file received"/>
        <property name="file" expression="get-property('transport','FILE_NAME')"/>
    </log>
    <call blocking="true">
        <endpoint>
            <address uri="http://backend.example.com/orders"/>
        </endpoint>
    </call>
    <drop/>
</sequence>
```

The fault sequence. It logs the error code and the error message of a failed flow.

```xml
<sequence xmlns="http://ws.apache.org/ns/synapse" name="OrderFault">
    <log level="custom">
        <property name="orders" value="file failed"/>
        <property name="file" expression="get-property('transport','FILE_NAME')"/>
        <property name="ERROR_CODE" expression="get-property('ERROR_CODE')"/>
        <property name="ERROR_MESSAGE" expression="get-property('ERROR_MESSAGE')"/>
    </log>
    <drop/>
</sequence>
```

For 8 workers change only `transport.vfs.WorkerPoolSize` to 8.

## The parameters that matter

| Parameter | Default | Use |
| --- | --- | --- |
| `sequential` | true | false hands the files to the worker pool |
| `transport.vfs.WorkerPoolSize` | 4 | the number of workers. It is read only with `sequential` false. It must be 1 or more |
| `transport.vfs.FailOnErrorCode` | false | true, so that a flow that ends with an error code fails its file |
| `maxActiveConnections` of a file connector connection | 8 | when the sequence writes through the connector, at least the number of workers of all endpoints that write through that connection |

An endpoint with workers holds up to 1 plus `transport.vfs.WorkerPoolSize` connections to the source server, on each node that polls. It holds the same number to a move target on another server. Check that the file server allows that many logins for the user.

A pool of a connector connection that is smaller than the number of workers is a real risk and not only a slow down. A write that waits longer than `maxWaitTime`, 10 s by default, fails with the error code 700110, `FILE:POOL_BUSY`. The section Size the connections of the [parallel processing page]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-parallel-processing/) shows how to size them.

Workers process the files of a poll at the same time, so the order in which the files finish is not the order of the listing. A flow that must process files in order keeps `sequential` at true.

## The log lines

The endpoint logs no line for a file that works, at the default log level, also with workers. The lines you see are the lines of the sequence, one for each file. With workers they come in any order.

```
orders = file received, file = order-01.dat
```

The grep table of the [operations page]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-operations/) lists the lines of the endpoint to watch, among them the line of a worker that ended after an OutOfMemoryError.

## The health words

The endpoint shows OK, status word active, while its polls work. The keys `filesDone` and `filesFailed` of the health block count the files that worked and the files that failed. The [observability page]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-use-case-observability/) has the other keys and the metrics.

## Measured

A flow that spends 100 ms of work on each file, 400 files of 1 KB, one node, the mean of two rounds per protocol. The work was a blocking call to a backend that answered after 100 ms, as in the flow above. Every file was processed once in every run.

| Protocol | VFS transport | 4 workers | 8 workers |
| --- | --- | --- | --- |
| SFTP | 113.4 ms per file | 28.6 ms per file, 4.0 times faster | 14.6 ms per file, 7.8 times faster |
| SMB2 | 138.1 ms per file | 50.3 ms per file, 2.7 times faster | 37.0 ms per file, 3.7 times faster |

On FTP the gain is smaller. In one round 4 workers were 1.36 times faster than the VFS transport, and 8 workers gave the same time as 4.

## Where to go next

The how to guide [process files in parallel with workers]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-how-to-process-in-parallel/) gives the steps. The [parallel processing page]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-parallel-processing/) has the model, the sizing and the choices for a failed write. The section Endpoint and schedule of the [reference]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-reference/) lists `sequential` and `transport.vfs.WorkerPoolSize`, and the [connector reference]({{base_path}}/reference/connectors/file-connector/7.x/file-connector-config/) lists the fields of the pool. The [observability page]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-use-case-observability/) shows how to watch the endpoint.
