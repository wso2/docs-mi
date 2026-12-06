# Set the timeouts of an endpoint and a connection

At the end of this guide an SFTP inbound endpoint and an SFTP connection of the file connector have their own time limits, and the log shows which limits the connection uses.

## Steps

1. Learn the rule before you change a value. On SFTP a request that gets no reply ends after the session timeout times the keep alive count plus 1. With the defaults of 30000 ms and 3 that is 120 s. A connect ends at the connect timeout, 30000 ms by default. Every SFTP call has a limit with no setting, so set a value only when a flow needs a shorter or a longer limit.

2. Set the limits of the connection in `sftpSessionTimeout`, `sftpKeepAliveCount` and `sftpConnectionTimeout`. This connection ends a request with no reply after 10 s times 3, which is 30 s, and a connect after 7 s. Replace the vault alias with your own. Store the alias first. Put `sftp_password` under `[secrets]` in the `deployment.toml` of the server, with the password in square brackets, for example `sftp_password = "[password]"`. Run `bin/ciphertool.sh -Dconfigure`, which encrypts the entry, and restart the server. See [encrypting plain text]({{base_path}}/install-and-setup/setup/security/encrypting-plain-text/).

    ```xml
    <localEntry xmlns="http://ws.apache.org/ns/synapse" key="OrdersTarget">
        <file.init>
            <name>OrdersTarget</name>
            <connectionType>SFTP</connectionType>
            <host>files.example.com</host>
            <port>22</port>
            <username>fileuser</username>
            <password>{wso2:vault-lookup('sftp_password')}</password>
            <workingDir>/data/orders</workingDir>
            <sftpSessionTimeout>10000</sftpSessionTimeout>
            <sftpKeepAliveCount>2</sftpKeepAliveCount>
            <sftpConnectionTimeout>7000</sftpConnectionTimeout>
        </file.init>
    </localEntry>
    ```

    | Field | Value | What it does |
    | --- | --- | --- |
    | `name` | OrdersTarget | A unique name for the connection. |
    | `connectionType` | SFTP | The type of the connection, here SFTP. |
    | `host` | `files.example.com` | The host name of the server. |
    | `port` | 22 | The port of the server. |
    | `username` | fileuser | The user name. |
    | `password` | `{wso2:vault-lookup('sftp_password')}` | The password, here a lookup in the secure vault. |
    | `workingDir` | `/data/orders` | The folder that the paths of the operations are relative to. |
    | `sftpSessionTimeout` | 10000 | The session timeout, in ms. The library default is 30000. |
    | `sftpKeepAliveCount` | 2 | The keep alive messages that may go unanswered before the session ends. The library default is 3. |
    | `sftpConnectionTimeout` | 7000 | The bound of the connect, in ms. The library default is 30000. |

3. Set the limits of the endpoint in `transport.vfs.SFTPSessionTimeout`, `transport.vfs.SFTPKeepAliveCount` and `transport.vfs.SFTPConnectTimeout`. This endpoint sets only the session timeout. Then the keep alive count is 1 and the connect timeout is the session timeout, so a request with no reply ends after 20 s. The same option can stand in the query of the FileURI, and the parameter wins. Replace `PASSWORD` with the password of `fileuser` in its URL encoded form.

    ```xml
    <inboundEndpoint xmlns="http://ws.apache.org/ns/synapse" name="OrdersIn" sequence="OrdersProcess" onError="OrdersError" suspend="false" class="org.wso2.carbon.inbound.vfs.VFSConsumer">
        <parameters>
            <parameter name="interval">2000</parameter>
            <parameter name="transport.vfs.FileURI">sftp://fileuser:PASSWORD@files.example.com:22/data/orders/in</parameter>
            <parameter name="transport.vfs.ContentType">application/octet-stream</parameter>
            <parameter name="transport.vfs.SFTPSessionTimeout">10000</parameter>
            <parameter name="transport.vfs.ActionAfterProcess">DELETE</parameter>
            <parameter name="transport.vfs.ActionAfterFailure">MOVE</parameter>
            <parameter name="transport.vfs.MoveAfterFailure">sftp://fileuser:PASSWORD@files.example.com:22/data/orders/failed</parameter>
            <parameter name="transport.vfs.FailOnErrorCode">true</parameter>
        </parameters>
    </inboundEndpoint>
    ```

    | Parameter | Value | What it does |
    | --- | --- | --- |
    | `interval` | 2000 | The time between two polls, in ms. |
    | `transport.vfs.FileURI` | `sftp://fileuser:PASSWORD@files.example.com:22/data/orders/in` | The folder to poll, with the user name and the password in the address. |
    | `transport.vfs.ContentType` | `application/octet-stream` | The content type that picks the message builder. With this binary type any file can be taken. |
    | `transport.vfs.SFTPSessionTimeout` | 10000 | The SFTP session timeout, in ms. A request that gets no reply ends after this time times the keep alive count plus 1. With only this value set the keep alive count is 1 and the connect timeout is 10000. |
    | `transport.vfs.ActionAfterProcess` | DELETE | After a good flow the file is deleted. This is the default. |
    | `transport.vfs.ActionAfterFailure`, `transport.vfs.MoveAfterFailure` | MOVE, `failed` | After a failed flow the file moves to `failed`. The default is DELETE, and it removes a failed file. |
    | `transport.vfs.FailOnErrorCode` | true | A flow that ends with an error code on the message fails the file, also when the fault sequence handled the fault. The default is false. |

    The sequence writes each file to the folder `out` through the connection, and the error sequence logs the code of a failed write.

    ```xml
    <sequence xmlns="http://ws.apache.org/ns/synapse" name="OrdersProcess">
        <log level="custom">
            <property name="orders" value="file received"/>
            <property name="file" expression="get-property('transport','FILE_NAME')"/>
        </log>
        <property name="target" expression="fn:concat('/out/', get-property('transport','FILE_NAME'))"/>
        <file.write configKey="OrdersTarget">
            <filePath>{$ctx:target}</filePath>
            <writeMode>Overwrite</writeMode>
            <responseVariable>written</responseVariable>
            <overwriteBody>false</overwriteBody>
        </file.write>
        <log level="custom">
            <property name="orders" value="written"/>
            <property name="file" expression="get-property('transport','FILE_NAME')"/>
        </log>
        <drop/>
    </sequence>
    ```

    | Field of the write | Value | What it does |
    | --- | --- | --- |
    | `configKey` | OrdersTarget | The connection to write through, the key of its local entry. |
    | `filePath` | `{$ctx:target}` | The file to write, relative to `workingDir`. The property `target` holds `/out/` with the name of the source file. |
    | `writeMode` | Overwrite | A target of the same name is replaced. |
    | `responseVariable` | written | The variable that gets the result of the write. |
    | `overwriteBody` | false | The result does not replace the body. The body is then held whole in memory, so a large file needs true. |

    ```xml
    <sequence xmlns="http://ws.apache.org/ns/synapse" name="OrdersError">
        <log level="custom">
            <property name="orders" value="write failed"/>
            <property name="file" expression="get-property('transport','FILE_NAME')"/>
            <property name="ERROR_CODE" expression="get-property('ERROR_CODE')"/>
            <property name="ERROR_MESSAGE" expression="get-property('ERROR_MESSAGE')"/>
        </log>
        <drop/>
    </sequence>
    ```

4. For the other protocols use these names. A value that is not set is not sent, and the library default applies, 30000 ms for a connect and 60000 ms for the others. The SMB2 connect has a fixed limit of 5000 ms.

    | Protocol | Endpoint parameters | Connection fields |
    | --- | --- | --- |
    | FTP, FTPS | `transport.vfs.FTPConnectTimeout`, `transport.vfs.FTPSocketTimeout`, `transport.vfs.FTPDataTimeout` | `ftpConnectionTimeout`, `ftpSocketTimeout`, `ftpDataTimeout` |
    | SMB2 | `transport.vfs.SMB2ReadTimeout`, `transport.vfs.SMB2WriteTimeout`, `transport.vfs.SMB2TransactTimeout` | `smb2ReadTimeout`, `smb2WriteTimeout`, `smb2TransactTimeout` |
    | A write to SFTP, FTP, FTPS or SMB2 that makes no progress | `transport.vfs.WriteStallTimeout` | `writeStallTimeout` |

    A local folder and a mount have no bound in the JVM. Bound a hung mount with the mount options of the operating system.

5. Create the folders `in`, `out` and `failed` under `/data/orders`, and deploy the four artifacts in one CApp.

## Verify

Drop a file into `/data/orders/in`. It is written to `/data/orders/out`. At its first operation the connection logs one INFO line with the limits it uses.

```
Connection OrdersTarget borrowWait=10000 lockWait=10000 fastFailure=5000 sftp: connect timeout 7000 from ENDPOINT, session timeout 10000 from ENDPOINT, keep alive count 2 from ENDPOINT, write stall timeout 60000 from DEFAULT
```

`from ENDPOINT` means that the connection sets the value. `from DEFAULT` means the library default. `borrowWait` is `maxWaitTime`, the longest wait for a free connection of the pool. When it runs out, the operation fails with 700110.

With the values of this connection, a read on a stalled server ended with 700101 after 30.1 s, and a connect to a server that never sent its banner ended after 7.1 s. An endpoint with a session timeout of 10000 ms in its address ended a read on a stalled server with a transport error 20.0 s after the server stopped answering. The file is tried again. When 3 reads of the same file ended with a transport error, it takes the action after failure. At the defaults a read on a connection that went silent failed after 115 s, and the next two reads worked on a new connection with no restart. An SMB2 connection with `smb2WriteTimeout` at 10000 ms failed a frozen write of 50 MB with 700101 after 12 to 15 s.

## Undo

Remove the parameters and the fields and deploy the CApp again. The library defaults apply again, and the INFO line of the connection shows `from DEFAULT` for each value. A connection that still carries `sftpSessionTimeout` 150000 and `sftpConnectionTimeout` 100000 from an earlier release keeps those values, because a value on the connection wins. Remove them too to get the defaults.

## Where to go next

The [use case of an SFTP server that stops answering]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-use-case-sftp-stops-answering/) shows the limits during an outage, and the [use case of an SFTP server with its own settings]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-use-case-own-sftp-settings/) shows more values per endpoint and per connection. The section on the bounds of the connection in the [inbound reference]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-reference/) gives the order of the SFTP values, with the system properties. The SFTP section of the [connector reference]({{base_path}}/reference/connectors/file-connector/7.x/file-connector-config/) gives the same for a connection.
