# Several nodes on one folder

Two nodes polled one SFTP folder. Both went for the same files, and every poll made a new login. The server saw a loop of connections, and the files came in slowly. Now each node takes a lock next to a file before it reads the file. A file that the other node holds is skipped with no error, and the connection stays open for the next poll. In a cluster of WSO2 Integrator: MI with the coordination database, the endpoint polls on one node only.

<img src="{{base_path}}/assets/img/integrate/connectors/file/1.x/file-two-nodes.png" title="Node 1 writes the lock next to the file and then reads the file, and node 2 sees the lock and leaves the file alone." width="800" alt="Node 1 writes the lock next to the file and then reads the file, and node 2 sees the lock and leaves the file alone."/>

## The shape

The same CApp runs on every node. Each node has the same endpoint on the same folder. Nothing in the artifacts names a node.

|  | Without cluster coordination | With cluster coordination |
| --- | --- | --- |
| Who polls | every node | one node. The endpoint on the other nodes shows PAUSED |
| What keeps two nodes off one file | the lock next to the file | one poller, and the lock |
| What to set | nothing more | the cluster coordination of the server, with the data source `WSO2_COORDINATION_DB` and the tables of the coordinated task delete barrier |

An endpoint writes a lock next to a file before it reads the file. The lock has the name of the file with the ending `.lock`, and it names the host and the address of the node that wrote it. The lock stays until the action after process or the action after failure is done. Another node that lists the folder sees the lock and skips the file with no error. Its connection stays open for the next poll. Locking is on by default.

The lock is exclusive on SMB2, on a local path and on an SFTP server that supports hard links. On FTP, on FTPS and on an SFTP server with no hard links, each endpoint logs once that the server has no exclusive lock create. There two nodes can, in rare cases, both take one file, so poll such a folder from one node, or from a cluster with the coordination database.

A node that dies can not remove its lock. Another node releases a lock that is older than the lock stale age, 15 minutes by default, and then it processes the file. The lock is not renewed while the file is in work. So a file that is in work for longer than the lock stale age can also be taken by a second node. Read the section Lock timing of the [operations page]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-operations/) before you poll one folder from several nodes.

## The artifacts

Deploy the same three artifacts on every node. The cluster mode is in the configuration of the server, see the section Clusters of the [operations page]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-operations/). The `coordination` parameter of the endpoint does not give it on WSO2 Integrator: MI 4.6.0.

The inbound endpoint. It deletes a file after a flow that worked and moves a failed file to the failed folder. `transport.vfs.LockStaleAge` is set to its default here, to show the value that must be the same on every node. The password in the address is a vault lookup of the alias `sftp_password`, so it is not in the CApp. Put the alias under `[secrets]` in `deployment.toml`, run `bin/ciphertool.sh -Dconfigure`, and restart the server, see [encrypting secrets]({{base_path}}/install-and-setup/setup/security/encrypting-plain-text/). A working endpoint logs no address at the default log level. A log line that holds the address, for example the WARN of a failed connect, shows `***` in place of the password. The user name is not masked, also when it comes from the vault. Create the folders `in` and `failed` before the deploy.

```xml
<inboundEndpoint xmlns="http://ws.apache.org/ns/synapse" name="OrdersSharedIn" sequence="ProcessOrder" onError="OrderFault" suspend="false" class="org.wso2.carbon.inbound.vfs.VFSConsumer">
    <parameters>
        <parameter name="interval">1000</parameter>
        <parameter name="transport.vfs.FileURI">sftp://fileuser:{wso2:vault-lookup('sftp_password')}@files.example.com:22/data/orders/in</parameter>
        <parameter name="transport.vfs.FileNamePattern">.*\.txt</parameter>
        <parameter name="transport.vfs.ContentType">application/octet-stream</parameter>
        <parameter name="transport.vfs.LockStaleAge">900000</parameter>
        <parameter name="transport.vfs.ActionAfterProcess">DELETE</parameter>
        <parameter name="transport.vfs.ActionAfterFailure">MOVE</parameter>
        <parameter name="transport.vfs.MoveAfterFailure">sftp://fileuser:{wso2:vault-lookup('sftp_password')}@files.example.com:22/data/orders/failed</parameter>
        <parameter name="transport.vfs.FailOnErrorCode">true</parameter>
    </parameters>
</inboundEndpoint>
```

| Parameter | Value | What it does |
| --- | --- | --- |
| `interval` | 1000 | The time between two polls, in ms. |
| `transport.vfs.FileURI` | `sftp://fileuser:{wso2:vault-lookup('sftp_password')}@files.example.com:22/data/orders/in` | The folder to poll. The user, the password, the host and the port are in the address. |
| `transport.vfs.FileNamePattern` | `.*\.txt` | Only a name that ends in `.txt` is taken. |
| `transport.vfs.ContentType` | `application/octet-stream` | The content type that picks the message builder. When it is not set, a name that does not end in `xml` or `txt` goes to the SOAP builder. |
| `transport.vfs.LockStaleAge` | 900000 | The age in ms after which a lock of another node counts as stale, 15 minutes. This is the default. Give every node the same value. |
| `transport.vfs.ActionAfterProcess` | DELETE | After a good flow the file is deleted. This is the default. |
| `transport.vfs.ActionAfterFailure`, `transport.vfs.MoveAfterFailure` | MOVE, `failed` | After a failed flow the file moves to `failed`. The default is DELETE, and it removes a failed file. |
| `transport.vfs.FailOnErrorCode` | true | A flow that ends with an error code on the message fails the file, also when the fault sequence handled the fault. The default is false. |

The sequence. It logs one line for each file. Put your own flow in its place.

```xml
<sequence xmlns="http://ws.apache.org/ns/synapse" name="ProcessOrder">
    <log level="custom">
        <property name="orders" value="file received"/>
        <property name="file" expression="get-property('transport','FILE_NAME')"/>
    </log>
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

## The parameters that matter

| Parameter | Default | Use |
| --- | --- | --- |
| `transport.vfs.Locking` | enable | locking is on. Only `disable` turns it off. The polled folder needs write permission |
| `transport.vfs.LockStaleAge` | 900000 ms | the age after which a lock of another node counts as stale. The same value on every node, above the longest time one file can be in work |
| `transport.vfs.AutoLockRelease` | true | with false a lock of a dead node stays until an operator deletes it |
| `lockStaleAge` of a file connector connection that locks files of the folder | 900000 ms | the same value as the endpoints |
| `coordination` | true | accepted for earlier configurations. It has no effect on WSO2 Integrator: MI 4.6.0 |

Give every node the same stale age. A node with a shorter stale age takes over a lock of another node once the lock is older than its own age. A file that is still in work is then processed twice.

## The log lines

A file that the other node holds is skipped with no line at the default log level. The lines you see are the lines of the sequence. Each file gives one line, on the node that took it. On a folder that two nodes poll, a node can also log a WARN in a healthy run. On SFTP it starts with `Unknown file system error.` and names a lock file, when the node reads the lock of the other node at the moment that node removes it. On SMB2 it is `The lock was left at <file>`. Both came in our run, in which every file was processed once. These lines alone are no fault. Check that each file was processed once and that no line `The lock was taken over at` came.

```
orders = file received, file = order-01.txt
```

On a server where the lock is not exclusive, the endpoint logs one WARN at its first lock. A lock held for more than half the stale age gives one WARN when the endpoint releases a lock, for one slow file only when that file ends, and not at all when the lock was taken over before. A node whose lock was taken over logs one WARN. The section Lock timing and the grep table of the [operations page]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-operations/) give these lines. Put an alert on them.

## The health words

Without cluster coordination the endpoint shows OK, status word active, on every node that polls. The key `lockContention` of the health block counts the locks that another party held when this endpoint asked for them, so it grows on a node that skips the files of the other node. With cluster coordination the endpoint on the nodes that do not poll shows PAUSED, status word paused. The gauge `wso2_integration_service_up` is above 0 in PAUSED, so a standby node raises no alert.

## Measured

We measured on the release build. We ran two nodes with no cluster on one folder, with 50 files each on a local folder, on SFTP and on SMB2. Every file was processed once. On the local folder one node took all 50 files, and the two nodes never met on one file. On FTP the lock is not exclusive, so we let one node poll the FTP folder. It polled its 50 files, and every file was processed once. On SFTP each node held at most one session, and the server saw three logins in the whole run. In a two node cluster the first node polled 27 times, the second node did not poll, and each of 50 files arrived once.

## Where to go next

The how to guides [run on two nodes, with the cluster coordination and without it]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-how-to-run-on-two-nodes/) and [set the lock timing for long flows]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-how-to-set-lock-timing/) give the steps. The section Lock of the [reference]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-reference/) lists the lock parameters and the three rules that release a lock. The [operations page]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-operations/) has the cluster rules and the step after a node death. The [observability page]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-use-case-observability/) shows how to read the health of each node.
