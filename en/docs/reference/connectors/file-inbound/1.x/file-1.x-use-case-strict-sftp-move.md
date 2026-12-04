# A move after processing on a strict SFTP server

A flow moved each file to a done folder after processing. The SFTP server answered a generic failure, and not "no such file", when it was asked for a name that does not exist. The move failed every time, and the endpoint went into a loop of new connections. Now the endpoint reads such an answer right, and the move goes on.

<img src="{{base_path}}/assets/img/integrate/connectors/file/1.x/file-uc-strict-sftp-move.png" title="When the SFTP server answers a generic failure for a name that does not exist, the look is tried once more on a fresh channel, a second generic failure on a live connection counts the name as missing, and the move to the done folder goes on." width="800" alt="When the SFTP server answers a generic failure for a name that does not exist, the look is tried once more on a fresh channel, a second generic failure on a live connection counts the name as missing, and the move to the done folder goes on."/>

## The shape

The endpoint polls the folder `/data/orders/in` on the SFTP server every second. After a good flow it moves the file to `/data/orders/done`. Before the move it looks for the name of the file in the done folder. The name is not there yet, and a strict server answers the look with a generic failure.

Now a look that fails fast with any answer other than "no such file" is tried once more on a fresh channel. Fast means within 5 s. When the server again answers with the generic failure on a live connection, the name counts as missing, and the move goes on. A look that failed slowly is not tried again. A failure that comes from a broken connection is never read as missing.

No parameter turns this on or off. The artifacts below are a plain move flow, and the same flow works on a server that answers "no such file".

## The artifacts

The inbound endpoint. It polls every second, moves a processed file to the done folder and a failed file to the failed folder.

```xml
<inboundEndpoint xmlns="http://ws.apache.org/ns/synapse" name="OrdersIn" sequence="ProcessOrder" onError="OrderFault" suspend="false" class="org.wso2.carbon.inbound.vfs.VFSConsumer">
    <parameters>
        <parameter name="interval">1000</parameter>
        <parameter name="sequential">true</parameter>
        <parameter name="transport.vfs.FileURI">sftp://fileuser:{wso2:vault-lookup('sftp_password')}@files.example.com:22/data/orders/in</parameter>
        <parameter name="transport.vfs.ContentType">application/octet-stream</parameter>
        <parameter name="transport.vfs.Locking">disable</parameter>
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
| `sequential` | true | One thread takes the files one after the other. This is the default. |
| `transport.vfs.FileURI` | `/data/orders/in` on `files.example.com` | The folder to poll, with the user and the password of the server in the address. |
| `transport.vfs.ContentType` | `application/octet-stream` | The content type that picks the message builder. With it the ending of the file name does not choose the builder. |
| `transport.vfs.Locking` | disable | Locking is off. Only `disable` turns it off. The default is enable. |
| `transport.vfs.ActionAfterProcess`, `transport.vfs.MoveAfterProcess` | MOVE, `/data/orders/done` | After a good flow the file moves to the done folder. Before the move the endpoint looks for the name in that folder. The default is DELETE. |
| `transport.vfs.ActionAfterFailure`, `transport.vfs.MoveAfterFailure` | MOVE, `/data/orders/failed` | After a failed flow the file moves to the failed folder. The default is DELETE, and it removes a failed file. |
| `transport.vfs.FailOnErrorCode` | true | A flow that ends with an error code on the message fails the file, also when the fault sequence handled the fault. The default is false. |

Replace `fileuser`, `files.example.com` and the port with your user and your server. The password in each address is a vault lookup of the alias `sftp_password`, so it is not in the CApp. Put the alias with the password under `[secrets]` in `deployment.toml`, run `bin/ciphertool.sh -Dconfigure`, and restart WSO2 Integrator: MI. A working endpoint logs no address at the default log level. A log line that holds the address, for example the WARN of a failed connect, shows `***` in place of the password. The user name is not masked, also when it comes from the vault. A password with special characters needs its URL encoded form in an address, see the [reference]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-reference/).

Create the folders `in`, `done` and `failed` on the server first. A move into a folder that does not exist fails, because `transport.vfs.CreateFolder` is false by default.

The sequence. It logs the name of each file.

```xml
<sequence xmlns="http://ws.apache.org/ns/synapse" name="ProcessOrder">
    <log level="custom">
        <property name="order" expression="get-property('transport','FILE_NAME')"/>
    </log>
    <drop/>
</sequence>
```

The fault sequence. It logs the name of the file and the error.

```xml
<sequence xmlns="http://ws.apache.org/ns/synapse" name="OrderFault">
    <log level="custom">
        <property name="orderFailed" expression="get-property('transport','FILE_NAME')"/>
        <property name="ERROR_CODE" expression="get-property('ERROR_CODE')"/>
        <property name="ERROR_MESSAGE" expression="get-property('ERROR_MESSAGE')"/>
    </log>
    <drop/>
</sequence>
```

## The parameters that matter

| Parameter | Default | Use |
| --- | --- | --- |
| `transport.vfs.FailOnErrorCode` | false | True here, so that a file whose flow ended with an error code moves to the failed folder, also when the fault sequence handled the fault. |
| `transport.vfs.ActionAfterProcess` | DELETE | MOVE sends a processed file to the done folder. The move does the look that a strict server answers with a generic failure |
| `transport.vfs.MoveAfterProcess` | none | the done folder. MOVE with no folder fails the deploy |
| `transport.vfs.ActionAfterFailure` | DELETE | MOVE keeps a failed file. DELETE removes it |
| `transport.vfs.MoveAfterFailure` | none | the failed folder |
| `transport.vfs.CreateFolder` | false | with false the done folder and the failed folder must exist. With true a missing move folder is created |
| `transport.vfs.Locking` | enable | disable in this example, as in our run, with one node on the folder. Leave it out when more than one node polls the folder |
| `interval` | none | 1000 ms in this example, as in our run |

## The log lines

Each file logs one line of the sequence, for example `order = order-1.txt`. The move logs no WARN and no ERROR, also when the server gave the generic failure. In our run the endpoint logged no ERROR line.

The retry on a fresh channel and the rule that reads the name as missing log at DEBUG only, on the logger `org.wso2.org.apache.commons.vfs2.provider.sftp.SftpFileObject`. Set that logger to DEBUG to see one line for each retry and one line for each name that the retry found missing.

## The health words

The endpoint stays OK, status word `active`. A generic failure that the rule reads as missing is not an error, so it does not count as a transport fault. In our run the endpoint on the strict server showed OK with 20 files done, no file failed and no transport fault.

## Measured

We ran the move on a server that answers this way and on ProFTPD. On each server 20 of 20 files reached the done folder with no error line. The first server gave the endpoint 40 such answers for the names in the done folder, two for each file, the first look and the retry.

## Where to go next

The [how to guide on moving processed and failed files]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-how-to-move-processed-and-failed/) sets the actions, the date folders and `transport.vfs.FailOnErrorCode`. The [how to guide on remote folders]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-how-to-poll-remote-folders/) gives the address forms of SFTP, FTP and SMB2 and the use of the secure vault. The sections on the endpoint and schedule, on the actions after processing and on the lock of the [file inbound reference]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-reference/) have every parameter of this page. Read [several nodes on one folder]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-use-case-several-nodes/) before you poll the folder from more than one node.
