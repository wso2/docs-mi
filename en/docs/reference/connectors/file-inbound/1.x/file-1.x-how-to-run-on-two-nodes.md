# Run on two nodes

At the end of this guide two nodes of WSO2 Integrator: MI share one folder, and each file is processed once. With cluster coordination one node polls the folder. Without it both nodes poll, and the lock next to each file keeps them off one file.

## Steps

1. Choose the mode by the server of the folder. The lock is exclusive on SMB2, on a local path and on an SFTP server with the hard link extension `hardlink@openssh.com`. There both modes work. A share that both nodes mount must give an exclusive create to every client. On FTP, FTPS and SFTP without that extension the lock is not exclusive. Two nodes that start on one file at the same moment can both take it, so let one node poll such a folder, or use cluster coordination so that one node polls it.

2. Create the folders `in` and `failed` under `/data/orders` on the server. An endpoint with no poll folder logs the WARN `The poll root is absent.`

3. Create the inbound endpoint, the sequence and the error sequence. Replace `PASSWORD` with the password of `fileuser` in its URL encoded form, or put it in the secure vault as the guide to [poll an SFTP, an FTP and an SMB2 folder]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-how-to-poll-remote-folders/) shows. Deploy the same CApp on both nodes.

    ```xml
    <inboundEndpoint xmlns="http://ws.apache.org/ns/synapse" name="OrdersIn" sequence="OrdersProcess" onError="OrdersError" suspend="false" class="org.wso2.carbon.inbound.vfs.VFSConsumer">
        <parameters>
            <parameter name="sequential">true</parameter>
            <parameter name="interval">1000</parameter>
            <parameter name="transport.vfs.FileURI">sftp://fileuser:PASSWORD@files.example.com:22/data/orders/in</parameter>
            <parameter name="transport.vfs.ContentType">application/octet-stream</parameter>
            <parameter name="transport.vfs.FileNamePattern">order-.*\.bin</parameter>
            <parameter name="transport.vfs.ActionAfterProcess">DELETE</parameter>
            <parameter name="transport.vfs.ActionAfterFailure">MOVE</parameter>
            <parameter name="transport.vfs.MoveAfterFailure">sftp://fileuser:PASSWORD@files.example.com:22/data/orders/failed</parameter>
            <parameter name="transport.vfs.FailOnErrorCode">true</parameter>
        </parameters>
    </inboundEndpoint>
    ```

    | Parameter | Value | What it does |
    | --- | --- | --- |
    | `sequential` | true | One thread takes the files one after the other. This is the default. |
    | `interval` | 1000 | The time between two polls, in ms. |
    | `transport.vfs.FileURI` | `sftp://fileuser:PASSWORD@files.example.com:22/data/orders/in` | The shared folder to poll, with the user name and the password in the address. |
    | `transport.vfs.ContentType` | `application/octet-stream` | The content type that picks the message builder. With this binary type any file can be taken. |
    | `transport.vfs.FileNamePattern` | `order-.*\.bin` | A regular expression that a file name must match. Here a name like `order-1.bin` is taken. |
    | `transport.vfs.ActionAfterProcess` | DELETE | After a good flow the file is deleted. This is the default. |
    | `transport.vfs.ActionAfterFailure`, `transport.vfs.MoveAfterFailure` | MOVE, `failed` | After a failed flow the file moves to `failed`. The default is DELETE, and it removes a failed file. |
    | `transport.vfs.FailOnErrorCode` | true | A flow that ends with an error code on the message fails the file, also when the fault sequence handled the fault. The default is false. |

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

4. Give every node the same lock stale age. Leave `transport.vfs.LockStaleAge` at its default on every endpoint of the folder, or set one value everywhere. Use the same value in `lockStaleAge` on each connection of the file connector that locks files of the folder. A node with a shorter stale age takes over a lock of another node once the lock is older than its own age. A file that is still in work is then processed twice.

5. For the mode without coordination, start both nodes. Nothing more is needed. Every node polls the folder.

6. For the mode with coordination, configure cluster coordination on both nodes with the data source `WSO2_COORDINATION_DB`, as the section on cluster coordination of [deploying WSO2 Integrator: MI]({{base_path}}/install-and-setup/setup/deployment/deploying-wso2-mi/) shows. The coordination database also needs the tables of the coordinated task delete barrier. The standard cluster script of the same page creates them, and a database of an older cluster needs them added. Without them no node polls a coordinated inbound endpoint. The `coordination` parameter of the endpoint does not give one poller on WSO2 Integrator: MI 4.6.0.


## Verify

Drop `order-1.bin`, `order-2.bin` and `order-3.bin` into `/data/orders/in`. The node that takes a file logs its name once, for example `orders = order-1.bin`, and then the file is gone.

Without coordination every node polls, so such lines can come on both nodes. With few files one node can take them all. A file that the other node holds is skipped with no error, and the connection stays open for the next poll. On a folder that two nodes poll, a node can also log a WARN in a healthy run. On SFTP it starts with `Unknown file system error.` and names a lock file, when the node reads the lock of the other node at the moment that node removes it. On SMB2 it is `The lock was left at <file>`. Both came in our run, in which every file was processed once. These lines alone are no fault. Check that each file was processed once and that no line `The lock was taken over at` came. We ran two nodes with no cluster on one folder, with 50 files each on a local folder, on SFTP and on SMB2. Every file was processed once. On the local folder one node took all 50 files, and the two nodes never met on one file. On FTP the lock is not exclusive, so we let one node poll the FTP folder. It polled its 50 files, and every file was processed once. On SFTP each node held at most one session, and the server saw three logins in the whole run.

With coordination only one node logs the lines. On the other node the endpoint shows the status word paused in the management API. In our two node cluster the first node polled 27 times, the second node did not poll, and each of 50 files arrived once.

On a server whose lock is not exclusive the endpoint logs one warning at its first lock. The table of log lines to grep on the [operations page]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-operations/) names it.

After a hard death of a node, for example a kill or a power loss, a file that the node held waits for the lock stale age, 15 minutes by default, before the other node takes it. The file is late and not lost. When the node died after its flow had delivered the file and before the delete, the other node processes the file a second time.

## Undo

Stop the second node and undeploy the CApp there. A node that stops in the normal way waits for its file, up to the graceful shutdown timeout of the server, 180 s by default. A file that ends in that time is finished and its lock is removed. A file that is still in work is cut and keeps its lock. That lock waits for the stale age, also on the same node after its restart. To leave the mode with coordination, remove the cluster coordination from both nodes.

## Where to go next

The [use case of several nodes on one folder]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-use-case-several-nodes/) has the measured runs. The section on clusters of the [operations page]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-operations/) gives the rules, and the guide to [set the lock timing]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-how-to-set-lock-timing/) gives the stale age for long flows. The section on the lock in the [inbound reference]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-reference/) lists the lock parameters.
