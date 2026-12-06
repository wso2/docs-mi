# Upgrade from the earlier file inbound and file connector

At the end of this guide a node that ran file inbound 0.9.3 or 0.9.4 and file connector 6.0.9 runs file inbound 1.0.0 and file connector 7.0.0, with no file left behind by the old version.

## Steps

### Step 1: Plan one version per node

One node runs one version of the file inbound endpoint and one version of the file connector. All applications of a node move together. Mixed versions on one node are not supported. The node keeps the library of the application that was deployed first, and every later application runs on it. An application with 1.0.0 that is deployed while one with the earlier version is still deployed fails at deploy and does not poll. Remove every application of the earlier version from the node before the first new one is deployed.

### Step 2: Clear the pending failures

Do this per polled folder before the upgrade. Look for files with a `.fail` record next to them, and for entries in the list of failed moves of the old version, by default `repository/conf/vfs-move-failed-records.properties`. Handle each such file by hand and remove its record. The new version never reads the old list. A file that is only in that list, with no `.fail` record, is taken as a new file after the upgrade and its flow runs again. While that list is still there and not empty, each endpoint logs the WARN `The inbound no longer uses the old failed record list.` at deploy. A file from before the upgrade that has a `.fail` record stays skipped, with one WARN and the flag `LEGACY_MARKER` in the health block, until someone handles it.

### Step 3: Stop the old nodes first

One folder is polled by one kind of poller. File inbound 0.9.3 next to 1.0.0 on one folder is not allowed. The older versions read the new lock wrong and can delete a live lock. They also do not skip the staging names `<file>.fail.<token>.next`, so they can take such a file as a business file. Stop the old nodes before the new ones start. On Kubernetes scale the old deployment down first, or use the recreate strategy.

### Step 4: Change the versions in every project of the node

Set `mi-inbound-file` to 1.0.0 and `mi-connector-file` to 7.0.0 in the pom of each project. The install guide shows both dependencies.

### Step 5: Check each endpoint

An existing artifact keeps the values that it carries. A newly made one gets DELETE for `transport.vfs.ActionAfterProcess` and `transport.vfs.ActionAfterFailure` in the designer. With DELETE a failed file is removed, so set `transport.vfs.ActionAfterFailure` to MOVE with a failure folder. Create the folders `/data/orders/in`, `/data/orders/done` and `/data/orders/failed` before the deploy. A move into a missing folder fails. This is an endpoint in the form that 0.9.3 reads, with MOVE after failure.

```xml
<inboundEndpoint xmlns="http://ws.apache.org/ns/synapse" name="OrdersIn" class="org.wso2.carbon.inbound.vfs.VFSConsumer" sequence="OrdersSeq" onError="OrdersFault" suspend="false">
    <parameters>
        <parameter name="interval">5000</parameter>
        <parameter name="transport.vfs.FileURI">sftp://fileuser:{wso2:vault-lookup('sftp_password')}@files.example.com:22/data/orders/in</parameter>
        <parameter name="transport.vfs.ContentType">application/octet-stream</parameter>
        <parameter name="transport.vfs.ReconnectTimeout">30000</parameter>
        <parameter name="transport.vfs.ActionAfterProcess">MOVE</parameter>
        <parameter name="transport.vfs.MoveAfterProcess">sftp://fileuser:{wso2:vault-lookup('sftp_password')}@files.example.com:22/data/orders/done</parameter>
        <parameter name="transport.vfs.ActionAfterFailure">MOVE</parameter>
        <parameter name="transport.vfs.MoveAfterFailure">sftp://fileuser:{wso2:vault-lookup('sftp_password')}@files.example.com:22/data/orders/failed</parameter>
    </parameters>
</inboundEndpoint>
```

| Parameter | Value | What it does |
| --- | --- | --- |
| `interval` | 5000 | The time between two polls, in ms. |
| `transport.vfs.FileURI` | `/data/orders/in` on `files.example.com` | The folder to poll. |
| `transport.vfs.ContentType` | `application/octet-stream` | The content type that picks the message builder. |
| `transport.vfs.ReconnectTimeout` | 30000 | The wait between two tries to reach the polled folder. A bare number of 1000 or more is read as milliseconds, with one WARN at deploy that asks for a unit. Step 8 writes `30s`. |
| `transport.vfs.ActionAfterProcess`, `transport.vfs.MoveAfterProcess` | MOVE, `done` | After a good flow the file moves to `done`. The default is DELETE. |
| `transport.vfs.ActionAfterFailure`, `transport.vfs.MoveAfterFailure` | MOVE, `failed` | After a failed file the file moves to `failed`. The default is DELETE, and it removes a failed file. A fault that the fault sequence handled does not fail the file unless `transport.vfs.FailOnErrorCode` is true, a parameter that 1.0.0 adds. |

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
        <property name="orders" value="flow failed"/>
        <property name="file" expression="get-property('transport', 'FILE_NAME')"/>
        <property name="ERROR_CODE" expression="get-property('ERROR_CODE')"/>
        <property name="ERROR_MESSAGE" expression="get-property('ERROR_MESSAGE')"/>
    </log>
    <drop/>
</sequence>
```

The password in the address is a vault lookup of the alias `sftp_password`, set up under `[secrets]` in `deployment.toml` with `bin/ciphertool.sh -Dconfigure` and a restart. Then check these changes against each endpoint.

| Parameter | What to check |
| --- | --- |
| `transport.vfs.ReconnectTimeout` | It takes a unit, `s` or `ms`. A bare number below 1000 is seconds, and a bare number of 1000 or more is milliseconds, with one WARN. A bare 500 that was meant as milliseconds becomes 500 s |
| `transport.vfs.Locking` | It is on. A `.lock` file appears next to each file in work, and the polled folder needs write permission |
| `transport.vfs.MinimumAge`, `transport.vfs.MaximumAge` | They flip. A file is taken when it is older than MinimumAge and younger than MaximumAge |
| `transport.vfs.FileSizeLimit` | A limit of 0 takes only empty files, with one WARN. Set `-1` for no limit |
| An `smb2://` address | The endpoint dials the port of the address, and 445 when the address has none. A wrong port that was not noticed before now fails at the first connection |
| Any parameter | A deploy fails on a number that does not parse, a `transport.vfs.FileNamePattern` that does not compile, and MOVE with no move target. The error names the parameter |

### Step 6: Check each flow of the connector

A newly made move gets `createParentDirectories` false in the designer, so a move into a missing parent folder fails unless you set it to true. The error code 700104 `FILE:RETRY_EXHAUSTED` is no longer given. A failure gives the code of its cause, for example 700101 for a transport error or a timeout. Search your flows for 700104 and `FILE:RETRY_EXHAUSTED`. An operation that waits longer than `maxWaitTime`, 10000 ms by default, for a free connection fails with 700110. A write takes a lock by default. A new or replaced file goes through a temporary file in the `.part` folder. An append writes in place. The connector is known by its library name. When two applications on a node carry it, the undeploy of the first one ends the file connections of the other. Run one application per connector on a node.

### Step 7: Deploy and read the warnings

Deploy the CApps. A deploy time warning starts with `[inbound:<name>]` and names the parameter. Most hold `is ignored.`, `is deprecated.` or `Specify a unit.` Others hold `It is read as false.`, `DELETE is taken.`, `gives a stale age of` or `so only empty files are taken`. The endpoint of step 5 gives this one, because its `transport.vfs.ReconnectTimeout` has no unit.

```
[inbound:OrdersIn] transport.vfs.ReconnectTimeout 30000 was read as 30000 ms. Specify a unit.
```

A file that still has a fail marker of the old version is skipped, and the endpoint logs this WARN once for it. The line ends with the address of the file.

```
[inbound:OrdersIn] The file has a legacy fail marker at
```

Handle that file by hand and remove the marker.

### Step 8: Fix the warnings and deploy again

Remove each parameter that the deploy named as ignored or deprecated, and add the unit where the deploy asked for one. In the endpoint of step 5 set `transport.vfs.ReconnectTimeout` to `30s`. The wait stays 30 s. Deploy the endpoint again.

## Verify

The deploy shows no deploy time warning of the kinds that step 7 lists. The health block of each endpoint has no flag `LEGACY_MARKER`. The WARN of the legacy fail marker comes once for a file, at the first deploy of the new version, so its absence later shows nothing. A new file moves to the done folder as before.

## Undo

Deploy the earlier applications again, with the earlier versions and the artifacts as they were before step 8. The earlier version reads `transport.vfs.ReconnectTimeout` only as a bare number of milliseconds and does not parse `30s`. Stop every node of the new version before an old node starts on the folder, since one folder takes one kind of poller. Handle every file with a fail record by hand before the old version starts, as before the upgrade. The new version rewrote the old fail records in its own format.

## Where to go next

The [what is new page]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-what-is-new/) explains the new behaviour. The [install guide]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-how-to-install-and-deploy/) adds both dependencies to a project. The [file inbound reference]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-reference/) has every parameter, with the old ones in its section Deprecated and ignored parameters, and the [file connector reference]({{base_path}}/reference/connectors/file-connector/7.x/file-connector-config/) has the error codes. The [migration page]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-migration-from-vfs-transport/) covers a flow that still runs on the VFS transport.
