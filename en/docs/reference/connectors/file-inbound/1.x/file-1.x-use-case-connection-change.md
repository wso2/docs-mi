# A connection change with no restart

A user changed a connection of the file connector, for example its working folder, and deployed the CApp again. The old values stayed until the server was restarted.

Now a changed connection takes effect at the redeploy, with no restart. The next operation works with the new values.

<img src="{{base_path}}/assets/img/integrate/connectors/file/1.x/file-uc-connection-change.png" title="A changed file connector connection takes effect when the CApp is deployed again, with no restart, so the next write went to the new working folder, and a wrong password made the next write fail with 700101." width="800" alt="A changed file connector connection takes effect when the CApp is deployed again, with no restart, so the next write went to the new working folder, and a wrong password made the next write fail with 700101."/>

## The shape

An API writes the body of each request to a file on an SFTP server, through the connection `OrdersSftp`. The connection is a local entry in the same CApp. The name of the file comes from the query parameter `name`, and its path is joined to the working folder of the connection. So `name=order-1.txt` writes `/data/orders/a/order-1.txt`.

To change the connection, edit the local entry and deploy the CApp again. At the redeploy the local entry is undeployed and deployed again. The next operation creates a new connection pool with the new values, and the connection logs its bounds again. The server keeps running.

A wrong password in the changed connection fails the next operation with 700101. The ERROR of the operation shows the address of the server with `***` in place of the password. No line of the log holds the password, neither the right one nor the wrong one.

## The artifacts

The connection, a local entry. The working folder is `/data/orders/a`.

```xml
<localEntry xmlns="http://ws.apache.org/ns/synapse" key="OrdersSftp">
    <file.init>
        <connectionType>SFTP</connectionType>
        <name>OrdersSftp</name>
        <host>files.example.com</host>
        <port>22</port>
        <username>fileuser</username>
        <password>{wso2:vault-lookup('sftp_password')}</password>
        <workingDir>/data/orders/a</workingDir>
        <userDirIsRoot>false</userDirIsRoot>
        <strictHostKeyChecking>false</strictHostKeyChecking>
    </file.init>
</localEntry>
```

| Field | Value | What it does |
| --- | --- | --- |
| `connectionType` | SFTP | The connection works on an SFTP server. |
| `name` | OrdersSftp | A unique name for the connection. It shows in the log line of the pool and in the health. |
| `host` | `files.example.com` | The host name of the server. |
| `port` | 22 | The port of the server. |
| `username` | fileuser | The user name. |
| `password` | `{wso2:vault-lookup('sftp_password')}` | The password, from the alias `sftp_password` of the secure vault. |
| `workingDir` | `/data/orders/a` | The folder that the paths of the operations are relative to. |
| `userDirIsRoot` | false | A path is absolute from the root of the server. With true a path is relative to the home folder of the user. False is the default. |
| `strictHostKeyChecking` | false | The host key of the server is not checked against the known hosts. False is the default. |

The password is a vault lookup, so it is not in the CApp. The alias `sftp_password` must exist in the vault before the deploy. The guide to [poll an SFTP, an FTP and an SMB2 folder]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-how-to-poll-remote-folders/) shows the secure vault.

The API.

```xml
<api xmlns="http://ws.apache.org/ns/synapse" name="OrdersApi" context="/orders">
    <resource methods="POST" uri-template="/write">
        <inSequence>
            <property name="orderPath" expression="concat('/', get-property('query.param.name'))"/>
            <file.write configKey="OrdersSftp">
                <filePath>{$ctx:orderPath}</filePath>
                <writeMode>Overwrite</writeMode>
                <responseVariable>written</responseVariable>
                <overwriteBody>false</overwriteBody>
            </file.write>
            <payloadFactory media-type="json">
                <format>{"success":true,"code":0}</format>
                <args/>
            </payloadFactory>
            <respond/>
        </inSequence>
        <faultSequence>
            <payloadFactory media-type="json">
                <format>{"success":false,"code":$1}</format>
                <args>
                    <arg evaluator="xml" expression="get-property('ERROR_CODE')"/>
                </args>
            </payloadFactory>
            <property name="HTTP_SC" value="500" scope="axis2"/>
            <respond/>
        </faultSequence>
    </resource>
</api>
```

| Field of the write | Value | What it does |
| --- | --- | --- |
| `configKey` | OrdersSftp | The connection to write through, the key of its local entry. |
| `filePath` | `{$ctx:orderPath}` | The target file, relative to `workingDir`. Here it is `/` and the query parameter `name`. |
| `writeMode` | Overwrite | A target of the same name is replaced. This is the default. |
| `responseVariable` | written | The variable that gets the result of the write. |
| `overwriteBody` | false | The result does not replace the body, so the body stays on the message. |

Then run three steps.

Step 1. Deploy the CApp and call the API.

```bash
curl -X POST -H 'Content-Type: text/plain' -d 'hello order one' \
  'http://localhost:8290/orders/write?name=order-1.txt'
```

The answer is `{"success":true,"code":0}`, and `order-1.txt` is in `/data/orders/a`.

Step 2. Change the working folder. Set `workingDir` to `/data/orders/b` in the local entry, build the CApp, and copy it over the old one in `<MI_HOME>/repository/deployment/server/carbonapps`. Keep the name and the version of the CApp. Then call the API with `name=order-2.txt`. The file is in `/data/orders/b`, not in `/data/orders/a`.

Step 3. Change the password to a value that can not log in. Replace the vault lookup in `password` with `WRONG_PASSWORD`, keep `workingDir` at `/data/orders/b`, and deploy the CApp again in the same way. Then call the API with `name=order-3.txt`. The answer is HTTP 500 with `{"success":false,"code":700101}`, and no folder has `order-3.txt`. Put the vault lookup back and deploy again to end the step.

## The parameters that matter

| Parameter | Value here | Use |
| --- | --- | --- |
| `workingDir` | `/data/orders/a`, then `/data/orders/b` | The folder that the paths of the operations are relative to. A change takes effect at the redeploy. |
| `password` | a vault lookup | A wrong value fails the next operation with 700101, and the log shows `***` in its place. |
| `filePath` of the write | `/` and the query parameter `name` | Joined to the working folder. |
| `overwriteBody` of the write | false | The body stays after the write, and the result goes to the variable `written`. |

## The log lines

The first operation after a deploy creates the pool of the connection, and the connection logs its bounds. With no SFTP timeouts set, every bound comes from the defaults.

```
Creating connection pool for OrdersSftp@carbon.super
Connection OrdersSftp borrowWait=10000 lockWait=10000 fastFailure=5000 sftp: connect timeout 30000 from DEFAULT, session timeout 30000 from DEFAULT, keep alive count 3 from DEFAULT, write stall timeout 60000 from DEFAULT
```

At a redeploy the local entry deployer logs that `OrdersSftp` was undeployed and then deployed. The next operation logs these two lines again. After a change of the working folder or of the password the two lines read the same as before.

## The health words

A redeploy removes the health entry of the connection. The first operation after the redeploy creates it again. The state is OK, the counters are 0, and `breakerState` is CLOSED.

A wrong password is a transport error. At the defaults the breaker of the connection opens with the first operation that fails with a transport error, and in our run it opened at this first failed write. The connection then shows BREAKER_OPEN, status word breaker_open. It shows DOWN, status word failed, only while a trial call runs. Fix the password and deploy the CApp again.

## Measured

We changed the working folder of a connection and deployed again. The next write went to the new folder. A redeploy with a wrong password made the next write fail with 700101, and no password showed in the log.

Each new CApp kept the name and the version of the first one, and it was copied over the deployed file in place. The server was not restarted. The second file was in the new folder and not in the old one. Neither the right password nor the wrong one was in any line of the log or the console.

## Where to go next

The guide to [install and deploy the file inbound and the file connector]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-how-to-install-and-deploy/) shows the deploy of a CApp, and the guide to [write a file with the connector]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-how-to-write-with-connector/) gives the steps of the write. The [file connector reference]({{base_path}}/reference/connectors/file-connector/7.x/file-connector-config/) lists every field of a connection. The use case of [a target server that is down for some minutes]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-use-case-target-server-down/) explains the breaker, and the [observability page]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-use-case-observability/) shows where to read the health of a connection.
