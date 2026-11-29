# Set the lock timing for long flows

At the end of this guide the lock stale age of a flow is longer than the longest time one file is in work, so no second node takes over a file that is still in work.

## Steps

1. Find the longest time one file can be in work. Count the transfer of the largest file, the whole sequence with its slowest backend call and its retries, and the move at the end.

2. Set `transport.vfs.LockStaleAge` to at least twice that time. The default is 900000 ms, 15 minutes. The endpoint below is for a flow whose longest file takes 15 minutes, so it gets 1800000 ms, 30 minutes. A value below 60000 ms is raised to 60000 ms with one warning at deploy. Replace `PASSWORD` with the password of `fileuser` in its URL encoded form.

    ```xml
    <inboundEndpoint xmlns="http://ws.apache.org/ns/synapse" name="OrdersIn" sequence="OrdersProcess" onError="OrdersError" suspend="false" class="org.wso2.carbon.inbound.vfs.VFSConsumer">
        <parameters>
            <parameter name="sequential">true</parameter>
            <parameter name="interval">1000</parameter>
            <parameter name="transport.vfs.FileURI">sftp://fileuser:PASSWORD@files.example.com:22/data/orders/in</parameter>
            <parameter name="transport.vfs.FileNamePattern">.*\.dat</parameter>
            <parameter name="transport.vfs.ContentType">application/octet-stream</parameter>
            <parameter name="transport.vfs.ActionAfterProcess">MOVE</parameter>
            <parameter name="transport.vfs.MoveAfterProcess">sftp://fileuser:PASSWORD@files.example.com:22/data/orders/done</parameter>
            <parameter name="transport.vfs.ActionAfterFailure">MOVE</parameter>
            <parameter name="transport.vfs.MoveAfterFailure">sftp://fileuser:PASSWORD@files.example.com:22/data/orders/failed</parameter>
            <parameter name="transport.vfs.FailOnErrorCode">true</parameter>
            <parameter name="transport.vfs.LockStaleAge">1800000</parameter>
        </parameters>
    </inboundEndpoint>
    ```

    | Parameter | Value | What it does |
    | --- | --- | --- |
    | `sequential` | true | One thread takes the files one after the other. This is the default. |
    | `interval` | 1000 | The time between two polls, in ms. |
    | `transport.vfs.FileURI` | `sftp://fileuser:PASSWORD@files.example.com:22/data/orders/in` | The folder to poll, with the user name and the password in the address. |
    | `transport.vfs.FileNamePattern` | `.*\.dat` | A regular expression that a file name must match. Here a name that ends in `.dat` is taken. |
    | `transport.vfs.ContentType` | `application/octet-stream` | The content type that picks the message builder. With this binary type any file can be taken. |
    | `transport.vfs.ActionAfterProcess`, `transport.vfs.MoveAfterProcess` | MOVE, `done` | After a good flow the file moves to `done`. The default is DELETE. |
    | `transport.vfs.ActionAfterFailure`, `transport.vfs.MoveAfterFailure` | MOVE, `failed` | After a failed flow the file moves to `failed`. The default is DELETE, and it removes a failed file. |
    | `transport.vfs.FailOnErrorCode` | true | A flow that ends with an error code on the message fails the file, also when the fault sequence handled the fault. The default is false. |
    | `transport.vfs.LockStaleAge` | 1800000 | The age after which a lock of another node counts as stale, in ms. Here 30 minutes, twice the longest time of one file. The default is 900000, 15 minutes. |

    The sequence stands for your flow. Here it only logs the name of each file. The error sequence logs the error code.

    ```xml
    <sequence xmlns="http://ws.apache.org/ns/synapse" name="OrdersProcess">
        <log level="custom">
            <property name="orders" expression="get-property('transport','FILE_NAME')"/>
        </log>
        <drop/>
    </sequence>
    ```

    ```xml
    <sequence xmlns="http://ws.apache.org/ns/synapse" name="OrdersError">
        <log level="custom">
            <property name="orders" value="flow failed"/>
            <property name="file" expression="get-property('transport','FILE_NAME')"/>
            <property name="ERROR_CODE" expression="get-property('ERROR_CODE')"/>
            <property name="ERROR_MESSAGE" expression="get-property('ERROR_MESSAGE')"/>
        </log>
        <drop/>
    </sequence>
    ```

3. Use the same value on every node, on every endpoint of the folder, and in `lockStaleAge` on each connection of the file connector that locks files of the folder. A node with a shorter stale age takes over the live locks of the others, and a file is processed twice.

4. Keep the clocks of all nodes in sync with a time service. The age of a lock is read against the clock of the node that looks at it. A difference of a few seconds does no harm.

5. For a flow with no upper limit for the time of one file, set `transport.vfs.AutoLockRelease` to false on every endpoint of the folder and `autoLockRelease` to false on each connection that locks files of the folder, instead of a long stale age. No lock of another node is then released on its own. After a hard death of a node an operator checks that the node is down and deletes the lock file of each file that the node held, as the operations page describes. The warning and `locksHeldLong` still come at half the stale age, 7.5 minutes at the default. A stale age of `-1` switches the release and this warning off.

6. Create the folders `in`, `done` and `failed` under `/data/orders`, and deploy the three artifacts on every node.

## Verify

Drop `order-1.dat` into `/data/orders/in`. It is processed and moved to `/data/orders/done`.

Read the health block of the endpoint in the management API, as the guide to [read the health and set alerts]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-how-to-read-health-and-alerts/) shows. `locksHeldLong` counts the locks held for more than half the stale age, and `locksTakenOver` counts the locks of this node that another party took over. Both stay 0 while every file is done within half the stale age. A file that is in work for more than 180 s with no byte read from the source, for example while the flow waits on a backend, shows the endpoint DOWN with the status `failed` and one ERROR line `Health changed to DOWN`. This is no fault. Nothing acts on that state, the file is not interrupted and its lock stays. The state is OK again when the file ends. A node checks the age of its locks when a poll starts and when it releases a lock. A poll ends only when every file that it took is done, with workers too. So no poll starts while a file is in work, and the warning comes at the next release of a lock of the endpoint. With workers that is when another file of the same poll ends, or when the file itself ends. For one slow file the warning comes only when the file ends, so it is no early signal. When the lock was taken over before the file ended, the warning does not come at all, and the takeover line comes, on SFTP after a warning that the lock file could not be read. So the measure of step 1 is what counts. Each count of `locksTakenOver` is a file that was probably processed twice. Put an alert on the two warnings of the lock timing section of the [operations page]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-operations/) too.

This is what the setting prevents. We ran two nodes on one SFTP folder with a flow that kept a file in work for longer than the stale age. At a stale age of 60 s with a file in work for 150 s, and at the default of 15 minutes with a file in work for 960 s, the second node took the lock over and processed the same file a second time. The lock is not renewed while a file is in work.

A long stale age has a price. After a hard death of a node, a file that the node held waits for the stale age before another node takes it. With 1800000 ms that is up to 30 minutes. A node that stops in the normal way waits for its file, up to the graceful shutdown timeout of the server, 180 s by default. A file that ends in that time is finished and its lock is removed. A file that is still in work is cut and keeps its lock. That lock waits for the stale age, also on the same node after its restart.

## Undo

Remove `transport.vfs.LockStaleAge` from the endpoint and `lockStaleAge` from the connections to go back to 900000 ms on every node at the same time. Remove `transport.vfs.AutoLockRelease` and `autoLockRelease` to go back to true.

## Where to go next

The [use case of several nodes on one folder]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-use-case-several-nodes/) shows where a long flow meets the lock. The lock timing section of the [operations page]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-operations/) gives the rule in full, with the operator step after a node death. The section on the lock in the [inbound reference]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-reference/) lists every lock parameter, and the [connector reference]({{base_path}}/reference/connectors/file-connector/7.x/file-connector-config/) has `lockStaleAge` among the fields common to all connection types.
