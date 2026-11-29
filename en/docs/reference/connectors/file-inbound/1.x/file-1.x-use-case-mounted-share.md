# A share mounted as a local folder

A flow polled a Windows share through a CIFS mount, as a local path. The same file names came back again and again. The open files on the mount grew with each file, and some names stayed stuck.

Now the endpoint closes every file that it opens on the mount. A name can come back as soon as its earlier file is gone.

<img src="{{base_path}}/assets/img/integrate/connectors/file/1.x/file-uc-mounted-share.png" title="The file inbound endpoint polls a Windows share through a CIFS mount as a local path and closes every file that it opens on the mount, and a file that the flow failed is moved whole to a failure folder outside the mount." width="800" alt="The file inbound endpoint polls a Windows share through a CIFS mount as a local path and closes every file that it opens on the mount, and a file that the flow failed is moved whole to a failure folder outside the mount."/>

## The shape

The share is mounted on the server of WSO2 Integrator: MI at `/mnt/orders`. The inbound endpoint polls `/mnt/orders/in` and its sub folders with a `file://` address. It writes a lock file next to each file before it reads the file. Then it runs the sequence and deletes the file, and the name is free for the next file.

The sequence logs the name of each file. It rejects a file whose content starts with `FAIL`. For such a file it sets the property `ERROR_CODE` in the transport scope. The endpoint then takes the action after failure, as the VFS transport does. The file is moved whole to `/data/orders/failed` on the local disk, outside the mount, and it keeps its sub folder there. So `in/east/order-2.xml` becomes `failed/east/order-2.xml`.

A fault in the sequence runs the fault sequence. With `transport.vfs.FailOnErrorCode` true, a file whose flow ends with `ERROR_CODE` on the message takes the action after failure too, also when the fault sequence handled the fault.

A local path has no time limit in the JVM. A call on a hung mount ends only by the mount options of the operating system.

Create the folder `/mnt/orders/in` before the deploy. The endpoint creates the failure folder itself.

## The artifacts

The inbound endpoint. The address ends with `/*`, so the sub folders are polled too.

```xml
<inboundEndpoint xmlns="http://ws.apache.org/ns/synapse" name="OrdersMount" sequence="OrdersMountSeq" onError="OrdersMountFault" suspend="false" class="org.wso2.carbon.inbound.vfs.VFSConsumer">
    <parameters>
        <parameter name="interval">1000</parameter>
        <parameter name="sequential">true</parameter>
        <parameter name="transport.vfs.FileURI">file:///mnt/orders/in/*</parameter>
        <parameter name="transport.vfs.FileNamePattern">.*\.xml</parameter>
        <parameter name="transport.vfs.ContentType">text/plain</parameter>
        <parameter name="transport.vfs.ActionAfterProcess">DELETE</parameter>
        <parameter name="transport.vfs.ActionAfterFailure">MOVE</parameter>
        <parameter name="transport.vfs.MoveAfterFailure">file:///data/orders/failed</parameter>
        <parameter name="transport.vfs.CreateFolder">true</parameter>
        <parameter name="transport.vfs.FailOnErrorCode">true</parameter>
        <parameter name="transport.vfs.Locking">enable</parameter>
        <parameter name="transport.vfs.AutoLockRelease">true</parameter>
    </parameters>
</inboundEndpoint>
```

| Parameter | Value | What it does |
| --- | --- | --- |
| `interval` | 1000 | The time between two polls, in ms. |
| `sequential` | true | One thread takes the files one after the other. This is the default. |
| `transport.vfs.FileURI` | `file:///mnt/orders/in/*` | The folder to poll, on the mount. `/*` at the end polls its sub folders too. |
| `transport.vfs.FileNamePattern` | `.*\.xml` | Only a name that ends in `.xml` is taken. |
| `transport.vfs.ContentType` | `text/plain` | The file is read as text, so the sequence can look at its content. |
| `transport.vfs.ActionAfterProcess` | DELETE | After a good flow the file is deleted. This is the default. |
| `transport.vfs.ActionAfterFailure` | MOVE | After a failed flow the file is moved. The default is DELETE, and it removes a failed file. |
| `transport.vfs.MoveAfterFailure` | `file:///data/orders/failed` | The folder for MOVE after failure, on the local disk outside the mount. The file keeps its sub folder there. |
| `transport.vfs.CreateFolder` | true | A missing move folder is created. With false a missing move folder fails the move. |
| `transport.vfs.FailOnErrorCode` | true | A flow that ends with an error code on the message fails the file, also when the fault sequence handled the fault. |
| `transport.vfs.Locking` | enable | Locking is on. This is the default. The polled folder needs write permission. |
| `transport.vfs.AutoLockRelease` | true | A lock that is older than the stale age is released, and the file is taken. This is the default. |

The sequence. It logs the name, and it rejects a file whose content starts with `FAIL`.

```xml
<sequence xmlns="http://ws.apache.org/ns/synapse" name="OrdersMountSeq">
    <log level="custom">
        <property name="ORDER" expression="get-property('transport','FILE_NAME')"/>
    </log>
    <filter xpath="starts-with($body/*[1], 'FAIL')">
        <then>
            <log level="custom">
                <property name="ORDER_REJECTED" expression="get-property('transport','FILE_NAME')"/>
            </log>
            <property name="ERROR_CODE" value="REJECTED" scope="transport"/>
        </then>
    </filter>
    <drop/>
</sequence>
```

The fault sequence.

```xml
<sequence xmlns="http://ws.apache.org/ns/synapse" name="OrdersMountFault">
    <log level="custom">
        <property name="ORDER_FAILED" expression="get-property('transport','FILE_NAME')"/>
        <property name="ERROR_CODE" expression="get-property('ERROR_CODE')"/>
        <property name="ERROR_MESSAGE" expression="get-property('ERROR_MESSAGE')"/>
    </log>
    <drop/>
</sequence>
```

## The parameters that matter

| Parameter | Value here | Use |
| --- | --- | --- |
| `transport.vfs.FileURI` | `file:///mnt/orders/in/*` | The folder on the mount. `/*` at the end polls its sub folders too. |
| `interval` | 1000 | The time between two polls, in ms. |
| `transport.vfs.ContentType` | `text/plain` | The file is read as text, so the sequence can look at its content. |
| `transport.vfs.ActionAfterProcess` | DELETE | A processed file is deleted, and its name is free for the next file. |
| `transport.vfs.ActionAfterFailure` and `transport.vfs.MoveAfterFailure` | MOVE and `file:///data/orders/failed` | A failed file is moved whole to a folder outside the mount. The move keeps the sub folder of the file and creates it when it is missing. |
| `transport.vfs.CreateFolder` | true | A missing failure folder is created. With false a missing move folder fails the move. |
| `transport.vfs.FailOnErrorCode` | true | A file whose flow ends with `ERROR_CODE` on the message takes the action after failure, also when the fault sequence handled the fault. |
| `transport.vfs.Locking` and `transport.vfs.AutoLockRelease` | enable and true | The defaults. The lock file goes next to the file on the mount, so the mount must be writable. |

## The log lines

The sequence logs one line for each file, and one more line for a file that it rejects. These are the lines of two files, `order-1.xml` in the polled folder and `order-2.xml` in the sub folder `east`, whose content starts with `FAIL`.

```
{inboundendpoint:OrdersMount} ORDER = order-1.xml
{inboundendpoint:OrdersMount} ORDER = order-2.xml
{inboundendpoint:OrdersMount} ORDER_REJECTED = order-2.xml
```

The endpoint logs no WARN and no ERROR for a file that the sequence rejects through `ERROR_CODE`. The line of the sequence is the line to watch.

## The health words

The endpoint shows OK, status word active, while its polls work. A rejected file counts in `filesFailed` of the health block, and the state stays OK. In our run the health summary of the endpoint showed `filesDone` 199 and `filesFailed` 1 after the 200 files.

A hung mount gives no error, because a local path has no time limit in the JVM. The endpoint still shows DOWN, status word failed, when a poll makes no progress for 180 s or for 3 scan intervals, whichever is longer. It then logs one ERROR line, and the gauge `wso2_integration_service_up` is 0.

## Measured

We put 200 files over 50 names on the mount, each name four times, in the polled folder and in four sub folders. A name came again only after its earlier file was gone. Every file arrived once and none was left. After each 100 files the node held no open file on the mount, and the Samba share of the run showed no open file. A file that the flow failed was moved whole to a failure folder outside the mount, under its sub folder, and the next file of the same name was taken.

The share of the run was a Samba share, mounted with SMB 3.1.1 and the options `actimeo=0`, `nobrl`, `nohandlecache`, `noserverino`, `mfsymlinks`, `closetimeo=0` and `noperm`. The endpoint of the run polled every 10 ms, and it had no `transport.vfs.IsMounted`.

## Where to go next

The guide to [poll sub folders and keep the folder structure]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-how-to-poll-sub-folders/) and the guide to [move processed and failed files]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-how-to-move-processed-and-failed/) give the steps. The [file inbound reference]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-reference/) lists every parameter of this page in its sections on the endpoint and schedule, on the actions after processing and on the lock. The use case of [a poller that hangs with no error]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-use-case-hanging-poller/) shows the rule that finds a hung poll, and the [observability page]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-use-case-observability/) shows where to read the health.
