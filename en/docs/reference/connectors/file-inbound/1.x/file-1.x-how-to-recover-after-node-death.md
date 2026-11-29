# Recover a file after a node death

At the end of this guide a file that a dead node left in the source folder is processed again, and its move or delete runs again.

## Steps

### Step 1: Deploy the same endpoint on every node

Two parameters decide the recovery. `transport.vfs.AutoLockRelease` true lets another node release the lock of a dead node. `transport.vfs.LockStaleAge` is the age after which that lock counts as stale, 900000 ms by default, which is 15 minutes. Give every node the same stale age. A node with a shorter stale age takes over the live locks of the others, and a file is processed twice.

```xml
<sequence xmlns="http://ws.apache.org/ns/synapse" name="OrdersSeq">
    <log level="custom">
        <property name="orders" value="file received"/>
        <property name="file" expression="get-property('transport', 'FILE_NAME')"/>
    </log>
    <drop/>
</sequence>
```

```xml
<sequence xmlns="http://ws.apache.org/ns/synapse" name="OrdersFault">
    <log level="custom">
        <property name="orders" value="file failed"/>
        <property name="file" expression="get-property('transport', 'FILE_NAME')"/>
        <property name="ERROR_CODE" expression="get-property('ERROR_CODE')"/>
        <property name="ERROR_MESSAGE" expression="get-property('ERROR_MESSAGE')"/>
    </log>
    <drop/>
</sequence>
```

```xml
<inboundEndpoint xmlns="http://ws.apache.org/ns/synapse" name="OrdersIn" class="org.wso2.carbon.inbound.vfs.VFSConsumer" sequence="OrdersSeq" onError="OrdersFault" suspend="false">
    <parameters>
        <parameter name="sequential">true</parameter>
        <parameter name="interval">5000</parameter>
        <parameter name="transport.vfs.FileURI">sftp://fileuser:{wso2:vault-lookup('sftp_password')}@files.example.com:22/data/orders/in</parameter>
        <parameter name="transport.vfs.ContentType">application/octet-stream</parameter>
        <parameter name="transport.vfs.AutoLockRelease">true</parameter>
        <parameter name="transport.vfs.LockStaleAge">900000</parameter>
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
| `sequential` | true | One thread takes the files one after the other. This is the default. |
| `interval` | 5000 | The time between two polls, in ms. |
| `transport.vfs.FileURI` | `/data/orders/in` on `files.example.com` | The folder to poll. |
| `transport.vfs.ContentType` | `application/octet-stream` | The content type that picks the message builder. |
| `transport.vfs.AutoLockRelease` | true | A lock of another node that is older than the stale age is released, and the file is taken. This is the default. |
| `transport.vfs.LockStaleAge` | 900000 | The age after which a lock of another node counts as stale, in ms, 15 minutes. This is the default. |
| `transport.vfs.ActionAfterProcess`, `transport.vfs.MoveAfterProcess` | MOVE, `done` | After a good flow the file moves to `done`. The default is DELETE. |
| `transport.vfs.ActionAfterFailure`, `transport.vfs.MoveAfterFailure` | MOVE, `failed` | After a failed flow the file moves to `failed`. The default is DELETE, and it removes a failed file. |
| `transport.vfs.FailOnErrorCode` | true | A flow that ends with an error code on the message fails the file, also when the fault sequence handled the fault. The default is false. |

The password in the address is a vault lookup of the alias `sftp_password`. Put the alias under `[secrets]` in `deployment.toml`, run `bin/ciphertool.sh -Dconfigure`, and restart the server. A working endpoint logs no address at the default log level. A log line that holds the address, for example the WARN of a failed connect, shows `***` in place of the password. The user name is not masked, also when it comes from the vault. Create the folders `/data/orders/in`, `/data/orders/done` and `/data/orders/failed` before the deploy. A move into a missing folder fails.

### Step 2: Wait for the lock stale age

A node that dies hard, for example by a kill or a power loss, can not remove its locks. A file that it held waits for the lock stale age, and then another node takes it. While the file waits, no line at the default log level names it. The counter `lockContention` of the health block grows, and the state stays OK. The file is late and not lost. When the node died during the flow, or after the flow and before its move or delete, the other node runs the flow again for that file. A restart of the dead node does not free its old locks sooner.

### Step 3: Delete the lock of the dead node when nothing releases it

This step is only for an endpoint with `transport.vfs.AutoLockRelease` false or `transport.vfs.LockStaleAge` set to `-1`. There the file waits until you delete the lock.

First check that the node is down. A live node still works under its locks. When its lock is deleted, another node takes the file, and the file is processed twice. A lock sits next to its file and has the name of the file with the ending `.lock`. Its content names the host and the address of the node that wrote it. Delete only the `.lock` file. Leave `<file>.fail` and every `<file>.fail.<token>.next` file in place. In folder mode the next poll takes the file. With a single file URI, first undeploy the endpoint, then delete the lock, then deploy it again, so that its first poll lists the folder.

### Step 4: Look for a cut staging file

When the move or delete after processing fails, the endpoint writes a fail record next to the file. It writes the record whole under the name `<file>.fail.<token>.next`, and then renames it to `<file>.fail`. A node that dies in the middle of that write leaves a cut staging file. Every poll then skips the file. The sign is this WARN for one file, again about every 5 minutes. It starts only when the lock of the dead node is gone, so after the lock stale age, or after you deleted the lock as in step 3. The first line ends with the address of the file. Each repeat has `(skipped <count>)` after it.

```
[inbound:OrdersIn] The listed fail record was not found or no longer fits the file, so the file is taken at the next poll.
```

The warning says that the file is taken at the next poll, but the file waits. The state stays OK, so put an alert on this warning. Do not wait for the file to be taken by itself. A cleanup exists, but it needs one unbroken hour of the same endpoint on the same node, and it starts again at every stop of the endpoint. It never runs with `transport.vfs.AutoLockRelease` false or a stale age of `-1`.

Open each file `<file>.fail.<token>.next` next to the file. A whole record starts with the line `vfsfail=2` and ends with a line that starts with `end=`. Leave a whole one in place.

### Step 5: Delete the cut staging file, or do the owed action by hand

The first way lets the flow run again. Delete the staging file that is not whole. The file is taken at the next poll, about 3 s later in our run. The flow then runs a second time for that file, because its first run had ended and only its move or delete was owed. Then the move or delete runs again. In our run its cause was still there, so the move failed again and the file stayed in the source folder with a whole `<file>.fail` record. So first remove the cause of the failed move or delete. When the dead node still holds the lock of the file, the file is taken after the lock stale age, or after you deleted the lock as in step 3.

The second way is by the design, and we did not run it. Use it when the flow must not run again for that file. First move or delete the source file, then delete the cut staging file. In the other order a poll in between takes the file. The staging file must go, because a staging file with no file marks a later file of the same name, and that file is then deferred at every poll. The owed action stands in the warning `The post action <ACTION> failed at step ...` of the node that died. The target folder of a move stands in the cause text of that line. Without that log, decide by the business, and first check why the move or delete failed. The endpoint removes a lock of the dead node that has no file next to it after the lock stale age. With `transport.vfs.AutoLockRelease` false or a stale age of `-1`, delete that lock too.

## Verify

The file is in the done folder, or in the failed folder when the second run of the flow failed, or where you moved it by hand. When the move fails again, the node logs the WARN `The post action MOVE failed at step ...` and `<file>.fail` stays next to the file. No file named after it is left in the source folder, no `.lock`, no `.fail` and no `.next` file. The WARN of step 4 stops for that file. With the first way the sequence logs the file a second time.

## Undo

The steps change no setting of the endpoint. A deleted lock or a deleted staging file is not needed again. To process a file once more, move it from the done folder back into the source folder.

## Where to go next

The [use case on several nodes]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-use-case-several-nodes/) shows two nodes on one folder. The [operations page]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-operations/) has the health states, the operator steps and the section on lock timing. The [file inbound reference]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-reference/) lists the lock parameters in its section Lock and the fail record in its section Fail state. For the health block and the alerts, see the [observability use case]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-use-case-observability/).
