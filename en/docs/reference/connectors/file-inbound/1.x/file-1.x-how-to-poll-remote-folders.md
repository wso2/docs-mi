# Poll an SFTP, an FTP and an SMB2 folder

At the end of this guide three endpoints poll a folder on an SFTP, an FTP and an SMB2 server, and each moves a processed file to a done folder on the same server.

## Steps

1. Create the folders `/data/orders/in`, `/data/orders/done` and `/data/orders/failed` on each server. On SMB2, `data` is the share. The user needs write permission on the polled folder, because the endpoint writes a lock file next to each file that it takes. A move into a folder that does not exist fails, because `transport.vfs.CreateFolder` is false by default.
2. Create the sequence that logs each file and the fault sequence. All three endpoints share them.

    ```xml
    <sequence xmlns="http://ws.apache.org/ns/synapse" name="remoteFlow">
        <log level="custom">
            <property name="orders" value="file received"/>
            <property name="endpoint" expression="get-property('inbound.endpoint.name')"/>
            <property name="file" expression="get-property('transport','FILE_NAME')"/>
        </log>
        <drop/>
    </sequence>
    ```

    ```xml
    <sequence xmlns="http://ws.apache.org/ns/synapse" name="remoteFault">
        <log level="custom">
            <property name="orders" value="flow failed"/>
            <property name="endpoint" expression="get-property('inbound.endpoint.name')"/>
            <property name="file" expression="get-property('transport','FILE_NAME')"/>
            <property name="ERROR_CODE" expression="get-property('ERROR_CODE')"/>
            <property name="ERROR_MESSAGE" expression="get-property('ERROR_MESSAGE')"/>
        </log>
        <drop/>
    </sequence>
    ```

3. Create the SFTP endpoint. The address carries the user, the password, the host and the port. Replace `PASSWORD` with the password of `fileuser`. Percent encode a special character of the user name or the password, for example `%40` for `@`.

    ```xml
    <inboundEndpoint xmlns="http://ws.apache.org/ns/synapse" name="ordersSftp" sequence="remoteFlow" onError="remoteFault" suspend="false" class="org.wso2.carbon.inbound.vfs.VFSConsumer">
        <parameters>
            <parameter name="interval">5000</parameter>
            <parameter name="transport.vfs.FileURI">sftp://fileuser:PASSWORD@files.example.com:22/data/orders/in</parameter>
            <parameter name="transport.vfs.FileNamePattern">.*\.csv</parameter>
            <parameter name="transport.vfs.ContentType">application/octet-stream</parameter>
            <parameter name="transport.vfs.ActionAfterProcess">MOVE</parameter>
            <parameter name="transport.vfs.MoveAfterProcess">sftp://fileuser:PASSWORD@files.example.com:22/data/orders/done</parameter>
            <parameter name="transport.vfs.ActionAfterFailure">MOVE</parameter>
            <parameter name="transport.vfs.MoveAfterFailure">sftp://fileuser:PASSWORD@files.example.com:22/data/orders/failed</parameter>
            <parameter name="transport.vfs.FailOnErrorCode">true</parameter>
        </parameters>
    </inboundEndpoint>
    ```

    | Parameter | Value | What it does |
    | --- | --- | --- |
    | `interval` | 5000 | The time between two polls, in ms. |
    | `transport.vfs.FileURI` | `sftp://fileuser:PASSWORD@files.example.com:22/data/orders/in` | The folder to poll, with the user, the password, the host and the port of the SFTP server. |
    | `transport.vfs.FileNamePattern` | `.*\.csv` | A regular expression that a file name must match. Only a name that ends in `.csv` is taken. |
    | `transport.vfs.ContentType` | `application/octet-stream` | The content type that picks the message builder. The file is taken as binary content. |
    | `transport.vfs.ActionAfterProcess` | MOVE | After a good flow the file moves. The default is DELETE. |
    | `transport.vfs.MoveAfterProcess` | `sftp://fileuser:PASSWORD@files.example.com:22/data/orders/done` | The folder for the move after a good flow, on the same server. |
    | `transport.vfs.ActionAfterFailure` | MOVE | After a failed flow the file moves. The default is DELETE, and it removes a failed file. |
    | `transport.vfs.MoveAfterFailure` | `sftp://fileuser:PASSWORD@files.example.com:22/data/orders/failed` | The folder for the move after a failed flow, on the same server. |
    | `transport.vfs.FailOnErrorCode` | true | A flow that ends with an error code on the message fails the file, also when the fault sequence handled the fault. The default is false. |

    For a login with a key, leave the password out of the address, `sftp://fileuser@files.example.com:22/data/orders/in`. Add the parameter `transport.vfs.SFTPIdentities` with the path of the private key file, and `transport.vfs.SFTPIdentityPassPhrase` when the key has a passphrase. The moves on the same server use the same key. By default the endpoint does not check the host key of the server. Add `?transport.vfs.StrictHostKeyChecking=yes` to each address of the endpoint, the polled folder and the two move folders, to check it against the known hosts file of the user that runs the server.

4. Create the FTP endpoint. The query `vfs.passive=true` turns on passive mode. Put it in each address of the endpoint.

    ```xml
    <inboundEndpoint xmlns="http://ws.apache.org/ns/synapse" name="ordersFtp" sequence="remoteFlow" onError="remoteFault" suspend="false" class="org.wso2.carbon.inbound.vfs.VFSConsumer">
        <parameters>
            <parameter name="interval">5000</parameter>
            <parameter name="transport.vfs.FileURI">ftp://fileuser:PASSWORD@files.example.com:21/data/orders/in?vfs.passive=true</parameter>
            <parameter name="transport.vfs.FileNamePattern">.*\.csv</parameter>
            <parameter name="transport.vfs.ContentType">application/octet-stream</parameter>
            <parameter name="transport.vfs.ActionAfterProcess">MOVE</parameter>
            <parameter name="transport.vfs.MoveAfterProcess">ftp://fileuser:PASSWORD@files.example.com:21/data/orders/done?vfs.passive=true</parameter>
            <parameter name="transport.vfs.ActionAfterFailure">MOVE</parameter>
            <parameter name="transport.vfs.MoveAfterFailure">ftp://fileuser:PASSWORD@files.example.com:21/data/orders/failed?vfs.passive=true</parameter>
            <parameter name="transport.vfs.FailOnErrorCode">true</parameter>
        </parameters>
    </inboundEndpoint>
    ```

    | Parameter | Value | What it does |
    | --- | --- | --- |
    | `interval` | 5000 | The time between two polls, in ms. |
    | `transport.vfs.FileURI` | `ftp://fileuser:PASSWORD@files.example.com:21/data/orders/in?vfs.passive=true` | The folder to poll on the FTP server. The query `vfs.passive=true` turns on passive mode. |
    | `transport.vfs.FileNamePattern` | `.*\.csv` | A regular expression that a file name must match. Only a name that ends in `.csv` is taken. |
    | `transport.vfs.ContentType` | `application/octet-stream` | The content type that picks the message builder. The file is taken as binary content. |
    | `transport.vfs.ActionAfterProcess` | MOVE | After a good flow the file moves. The default is DELETE. |
    | `transport.vfs.MoveAfterProcess` | `ftp://fileuser:PASSWORD@files.example.com:21/data/orders/done?vfs.passive=true` | The folder for the move after a good flow, on the same server. |
    | `transport.vfs.ActionAfterFailure` | MOVE | After a failed flow the file moves. The default is DELETE, and it removes a failed file. |
    | `transport.vfs.MoveAfterFailure` | `ftp://fileuser:PASSWORD@files.example.com:21/data/orders/failed?vfs.passive=true` | The folder for the move after a failed flow, on the same server. |
    | `transport.vfs.FailOnErrorCode` | true | A flow that ends with an error code on the message fails the file, also when the fault sequence handled the fault. The default is false. |

5. Create the SMB2 endpoint. The first part of the path is the share. With no port in the address the endpoint connects to 445. The scheme `smb://` is SMB1, which is not supported.

    ```xml
    <inboundEndpoint xmlns="http://ws.apache.org/ns/synapse" name="ordersSmb2" sequence="remoteFlow" onError="remoteFault" suspend="false" class="org.wso2.carbon.inbound.vfs.VFSConsumer">
        <parameters>
            <parameter name="interval">5000</parameter>
            <parameter name="transport.vfs.FileURI">smb2://fileuser:PASSWORD@files.example.com:445/data/orders/in</parameter>
            <parameter name="transport.vfs.FileNamePattern">.*\.csv</parameter>
            <parameter name="transport.vfs.ContentType">application/octet-stream</parameter>
            <parameter name="transport.vfs.ActionAfterProcess">MOVE</parameter>
            <parameter name="transport.vfs.MoveAfterProcess">smb2://fileuser:PASSWORD@files.example.com:445/data/orders/done</parameter>
            <parameter name="transport.vfs.ActionAfterFailure">MOVE</parameter>
            <parameter name="transport.vfs.MoveAfterFailure">smb2://fileuser:PASSWORD@files.example.com:445/data/orders/failed</parameter>
            <parameter name="transport.vfs.FailOnErrorCode">true</parameter>
        </parameters>
    </inboundEndpoint>
    ```

    | Parameter | Value | What it does |
    | --- | --- | --- |
    | `interval` | 5000 | The time between two polls, in ms. |
    | `transport.vfs.FileURI` | `smb2://fileuser:PASSWORD@files.example.com:445/data/orders/in` | The share `data` and the folder to poll on the SMB2 server. |
    | `transport.vfs.FileNamePattern` | `.*\.csv` | A regular expression that a file name must match. Only a name that ends in `.csv` is taken. |
    | `transport.vfs.ContentType` | `application/octet-stream` | The content type that picks the message builder. The file is taken as binary content. |
    | `transport.vfs.ActionAfterProcess` | MOVE | After a good flow the file moves. The default is DELETE. |
    | `transport.vfs.MoveAfterProcess` | `smb2://fileuser:PASSWORD@files.example.com:445/data/orders/done` | The folder for the move after a good flow, on the same server. |
    | `transport.vfs.ActionAfterFailure` | MOVE | After a failed flow the file moves. The default is DELETE, and it removes a failed file. |
    | `transport.vfs.MoveAfterFailure` | `smb2://fileuser:PASSWORD@files.example.com:445/data/orders/failed` | The folder for the move after a failed flow, on the same server. |
    | `transport.vfs.FailOnErrorCode` | true | A flow that ends with an error code on the message fails the file, also when the fault sequence handled the fault. The default is false. |

6. To keep the password out of the artifact, use an alias of the secure vault in its place. Put the alias under `[secrets]` in the `deployment.toml` of the server, with the password in square brackets, for example `orders_sftp = "[password]"`. Run `bin/ciphertool.sh -Dconfigure`. It asks for the password of the primary keystore and encrypts the entry. Restart the server. The server now asks for the keystore password at each start. For a start in the background, put that password in a file named `password-tmp` in the home folder of the server. The server reads the file and removes it. Then write the address of the polled folder with a lookup of the alias, `sftp://fileuser:{wso2:vault-lookup('orders_sftp')}@files.example.com:22/data/orders/in`. The user name can be an alias as well, `sftp://{wso2:vault-lookup('orders_user')}:{wso2:vault-lookup('orders_sftp')}@files.example.com:22/data/orders/in`. The endpoint resolves a lookup in every one of its parameters, so write the two move addresses in the same form. The lookup puts the stored value into the address as it is, so store a password with a special character in its percent encoded form, also a `$` as `%24` and a backslash as `%5C`. A connection of the file connector takes the lookup in its field, `<password>{wso2:vault-lookup('orders_sftp')}</password>`. With a percent encoded value in the vault, leave `encodePassword` of the connection out. A working endpoint logs no address at the default log level. A log line that holds the address, for example the WARN of a failed connect, shows `***` in place of the password. The user name is not masked, also when it comes from the vault. No log line holds the clear password.
7. Build the CAR and deploy it.

## Verify

Save `a.csv` in `/data/orders/in` on the SFTP server, `b.csv` on the FTP server and `c.csv` on the SMB2 share. Each endpoint logs its file, for example `orders = file received, endpoint = ordersSftp, file = a.csv`. Each file is then in `/data/orders/done` on its own server. A server that the endpoint can not reach makes the poll end with the ERROR `Could not resolve the poll root.` after `transport.vfs.MaxRetryCount` tries, 3 by default, with a wait of `transport.vfs.ReconnectTimeout`, 30 s by default, between two tries. A later poll tries again. After a failed poll the endpoint skips polls for a wait that starts at the interval and doubles up to 5 minutes, and the same ERROR line comes at most once in 5 minutes.

## Undo

Remove the CAR. Each endpoint waits up to `transport.vfs.StopTimeout`, 60 s by default, for the files in work, and then closes its connections. The files in the done folders stay on the servers. The alias stays in `deployment.toml`.

## Where to go next

The [use case of an SFTP server with its own settings]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-use-case-own-sftp-settings/) gives one endpoint the settings that its SFTP server needs. The [use case of an SMB2 share over a long run]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-use-case-smb2-long-run/) polls an SMB2 share for a long time. The [file inbound reference]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-reference/) lists every option of the address and of the endpoint, in the sections protocol options, URI options and bounds of the connection.
