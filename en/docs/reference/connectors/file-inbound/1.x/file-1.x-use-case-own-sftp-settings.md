# An SFTP server with its own settings

Each SFTP server has its own needs. One server offers only an ED25519 host key. One answers slowly, and its flows need timeouts of their own. One keeps its file names in a charset that is not `UTF-8`. Each file inbound endpoint and each file connector connection carries its own SFTP settings, so a flow fits its server and the other flows keep theirs.

<img src="{{base_path}}/assets/img/integrate/connectors/file/1.x/file-uc-own-settings.png" title="A file inbound endpoint and a file connector connection each carry their own SFTP timeouts, SSH algorithm lists and file name encoding, against a server that offers only an ED25519 host key." width="800" alt="A file inbound endpoint and a file connector connection each carry their own SFTP timeouts, SSH algorithm lists and file name encoding, against a server that offers only an ED25519 host key."/>

## The shape

The inbound endpoint polls `/data/orders/in` on `files.example.com`. The sequence writes each file under the same name to `/data/orders/out`, through the connection `OrdersSftp`.

The endpoint sets `transport.vfs.SFTPSessionTimeout`, `transport.vfs.SFTPKeepAliveCount` and `transport.vfs.SFTPConnectTimeout`. The connection sets `sftpSessionTimeout`, `sftpKeepAliveCount` and `sftpConnectionTimeout`. Here both use a session timeout of 10 s, a keep alive count of 2 and a connect timeout of 7 s. A request that gets no reply then ends after the session timeout times the keep alive count plus 1, which is 30 s. A connect ends after 7 s.

Both read the file names of the server as `ISO-8859-1`. The endpoint has `fileNameEncoding=ISO-8859-1` in its address, and the connection has `sftpFileNameEncoding`. Without the option a name that is not in `UTF-8` is not taken, and the endpoint logs a warning that names the option, at most once in 5 minutes.

ED25519 host keys work with no setting. The SSH algorithm lists are set per endpoint and per connection too. On the endpoint they are `transport.vfs.SFTPKeyExchangeAlgorithms`, `transport.vfs.SFTPHostKeyAlgorithms`, `transport.vfs.SFTPCiphers`, `transport.vfs.SFTPMacs` and `transport.vfs.SFTPPubkeyAcceptedAlgorithms`. On the connection they are `sftpKeyExchangeAlgorithms`, `sftpHostKeyAlgorithms`, `sftpCiphers`, `sftpMacs` and `sftpPubkeyAcceptedAlgorithms`. Leave them out to keep the defaults of the SSH client.

The password is a vault lookup of one alias, `sftp_password`, in the address of the endpoint and in the connection, so it is not in the CApp. Put the alias with the password under `[secrets]` in `deployment.toml`, run `bin/ciphertool.sh -Dconfigure`, and restart the server. At the start the server asks for the key store password, or it reads the password from the file `password-tmp` in its home folder and removes the file. A working endpoint logs no address at the default log level. A log line that holds the address, for example the WARN of a failed connect, shows `***` in place of the password. The user name is not masked, also when it comes from the vault. The guide to [poll an SFTP, an FTP and an SMB2 folder]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-how-to-poll-remote-folders/) shows the secure vault.

Create the folder `/data/orders/in` on the server before the deploy. The write creates the folder `out`, and the endpoint creates the failure folder.

## The artifacts

The connection, a local entry.

```xml
<localEntry xmlns="http://ws.apache.org/ns/synapse" key="OrdersSftp">
    <file.init>
        <connectionType>SFTP</connectionType>
        <name>OrdersSftp</name>
        <host>files.example.com</host>
        <port>22</port>
        <username>fileuser</username>
        <password>{wso2:vault-lookup('sftp_password')}</password>
        <workingDir>/data/orders</workingDir>
        <userDirIsRoot>false</userDirIsRoot>
        <strictHostKeyChecking>false</strictHostKeyChecking>
        <sftpSessionTimeout>10000</sftpSessionTimeout>
        <sftpKeepAliveCount>2</sftpKeepAliveCount>
        <sftpConnectionTimeout>7000</sftpConnectionTimeout>
        <sftpFileNameEncoding>ISO-8859-1</sftpFileNameEncoding>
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
| `workingDir` | `/data/orders` | The folder that the paths of the operations are relative to. |
| `userDirIsRoot` | false | A path is absolute from the root of the server. With true a path is relative to the home folder of the user. False is the default. |
| `strictHostKeyChecking` | false | The host key of the server is not checked against the known hosts. False is the default. |
| `sftpSessionTimeout` | 10000 | The session timeout, in ms. A request that gets no reply ends after this time times the keep alive count plus 1. |
| `sftpKeepAliveCount` | 2 | The keep alive messages that may go unanswered before the session ends. |
| `sftpConnectionTimeout` | 7000 | The bound of the connect, in ms. |
| `sftpFileNameEncoding` | `ISO-8859-1` | The charset of the file names on the server. An unknown charset gives one WARN and keeps `UTF-8`. |

The inbound endpoint.

```xml
<inboundEndpoint xmlns="http://ws.apache.org/ns/synapse" name="OrdersSftpInbound" sequence="OrdersSftpSeq" onError="OrdersSftpFault" suspend="false" class="org.wso2.carbon.inbound.vfs.VFSConsumer">
    <parameters>
        <parameter name="interval">5000</parameter>
        <parameter name="sequential">true</parameter>
        <parameter name="transport.vfs.FileURI">sftp://fileuser:{wso2:vault-lookup('sftp_password')}@files.example.com:22/data/orders/in?fileNameEncoding=ISO-8859-1</parameter>
        <parameter name="transport.vfs.ContentType">application/octet-stream</parameter>
        <parameter name="transport.vfs.SFTPUserDirIsRoot">false</parameter>
        <parameter name="transport.vfs.SFTPSessionTimeout">10000</parameter>
        <parameter name="transport.vfs.SFTPKeepAliveCount">2</parameter>
        <parameter name="transport.vfs.SFTPConnectTimeout">7000</parameter>
        <parameter name="transport.vfs.ActionAfterProcess">DELETE</parameter>
        <parameter name="transport.vfs.ActionAfterFailure">MOVE</parameter>
        <parameter name="transport.vfs.MoveAfterFailure">sftp://fileuser:{wso2:vault-lookup('sftp_password')}@files.example.com:22/data/orders/failed?fileNameEncoding=ISO-8859-1</parameter>
        <parameter name="transport.vfs.CreateFolder">true</parameter>
        <parameter name="transport.vfs.FailOnErrorCode">true</parameter>
    </parameters>
</inboundEndpoint>
```

| Parameter | Value | What it does |
| --- | --- | --- |
| `interval` | 5000 | The time between two polls, in ms. |
| `sequential` | true | One thread takes the files one after the other. This is the default. |
| `transport.vfs.FileURI` | `sftp://fileuser:{wso2:vault-lookup('sftp_password')}@files.example.com:22/data/orders/in?fileNameEncoding=ISO-8859-1` | The folder to poll. The password comes from the alias `sftp_password`. `fileNameEncoding` in the query is the charset of the file names on the server, `UTF-8` by default. |
| `transport.vfs.ContentType` | `application/octet-stream` | The file is read as a binary body, and the write gives the target the same bytes. |
| `transport.vfs.SFTPUserDirIsRoot` | false | A path is absolute from the root of the server. With true a path is relative to the home folder of the user. |
| `transport.vfs.SFTPSessionTimeout` | 10000 | The SFTP session timeout, in ms. A request that gets no reply ends after this time times the keep alive count plus 1. |
| `transport.vfs.SFTPKeepAliveCount` | 2 | The keep alive messages that may go unanswered before the session ends. |
| `transport.vfs.SFTPConnectTimeout` | 7000 | The bound of the SFTP connect, in ms. |
| `transport.vfs.ActionAfterProcess` | DELETE | After a good flow the file is deleted. This is the default. |
| `transport.vfs.ActionAfterFailure` | MOVE | After a failed flow the file is moved. The default is DELETE, and it removes a failed file. |
| `transport.vfs.MoveAfterFailure` | `sftp://fileuser:{wso2:vault-lookup('sftp_password')}@files.example.com:22/data/orders/failed?fileNameEncoding=ISO-8859-1` | The folder for MOVE after failure, with the same charset for the names. |
| `transport.vfs.CreateFolder` | true | A missing move folder is created. With false a missing move folder fails the move. |
| `transport.vfs.FailOnErrorCode` | true | A flow that ends with an error code on the message fails the file, also when the fault sequence handled the fault. So a file whose write failed goes to the failure folder. |

The sequence. It writes the file under its own name through the connection.

```xml
<sequence xmlns="http://ws.apache.org/ns/synapse" name="OrdersSftpSeq">
    <log level="custom">
        <property name="ORDER" expression="get-property('transport','FILE_NAME')"/>
    </log>
    <file.write configKey="OrdersSftp">
        <filePath>{fn:concat('/out/', get-property('transport','FILE_NAME'))}</filePath>
        <writeMode>Overwrite</writeMode>
        <responseVariable>written</responseVariable>
        <overwriteBody>true</overwriteBody>
    </file.write>
    <log level="custom">
        <property name="ORDER_WRITTEN" expression="get-property('transport','FILE_NAME')"/>
    </log>
</sequence>
```

| Field of the write | Value | What it does |
| --- | --- | --- |
| `configKey` | OrdersSftp | The connection to write through, the key of its local entry. |
| `filePath` | `{fn:concat('/out/', get-property('transport','FILE_NAME'))}` | The target file, relative to `workingDir`. Here it is `out` with the name of the source file. |
| `writeMode` | Overwrite | A target of the same name is replaced. This is the default. |
| `responseVariable` | written | A write must name it. With `overwriteBody` true the result goes to the body, and this variable holds no result payload. |
| `overwriteBody` | true | The result replaces the body. No step after the write reads the body here. |

The fault sequence. A write that fails ends here, and with `transport.vfs.FailOnErrorCode` true the source file goes to the failure folder.

```xml
<sequence xmlns="http://ws.apache.org/ns/synapse" name="OrdersSftpFault">
    <log level="custom">
        <property name="ORDER_FAILED" expression="get-property('transport','FILE_NAME')"/>
        <property name="ERROR_CODE" expression="get-property('ERROR_CODE')"/>
        <property name="ERROR_MESSAGE" expression="get-property('ERROR_MESSAGE')"/>
    </log>
    <drop/>
</sequence>
```

## The parameters that matter

| Where | Parameter | Value here | Use |
| --- | --- | --- | --- |
| endpoint | `transport.vfs.SFTPSessionTimeout` | 10000 | The session timeout in ms. A request that gets no reply ends after this time times the keep alive count plus 1. |
| endpoint | `transport.vfs.SFTPKeepAliveCount` | 2 | The keep alive messages that may go unanswered before the session ends. |
| endpoint | `transport.vfs.SFTPConnectTimeout` | 7000 | The bound of the connect, in ms. |
| endpoint | `fileNameEncoding` in the address | `ISO-8859-1` | The charset of the file names on the server. The default is `UTF-8`. The failure address carries it too. |
| endpoint | `transport.vfs.FailOnErrorCode` | true | A file whose write failed takes the action after failure, so it waits in the failure folder. |
| connection | `sftpSessionTimeout`, `sftpKeepAliveCount`, `sftpConnectionTimeout` | 10000, 2, 7000 | The same bounds for the operations of the connector. |
| connection | `sftpFileNameEncoding` | `ISO-8859-1` | The charset of the file names. An unknown charset gives one WARN and keeps `UTF-8`. The option `fileNameEncoding` in a path of an operation wins. |
| connection | `strictHostKeyChecking` | false | As in our run. With true the host key of the server is checked against the known hosts. |

Each bound follows one order. The value of the endpoint or of the connection wins. Then comes the system property, `vfs.sftp.timeout.default`, `vfs.sftp.keepAliveCount.default` or `vfs.sftp.connectTimeout.default`. Then a value derived from the endpoint or the connection. When it sets only a session timeout, the keep alive count is 1, and the connect timeout is the session timeout. Then the library default, 30 s, 3 and 30 s, so a request with no reply ends after 120 s at the defaults.

## The log lines

The sequence logs the name before and after the write. The connection logs its bounds at INFO the first time an operation uses it, with the source of each value. ENDPOINT means the value set on the connection. These are the lines of one file, `order-1.txt`.

```
{inboundendpoint:OrdersSftpInbound} ORDER = order-1.txt
Connection OrdersSftp borrowWait=10000 lockWait=10000 fastFailure=5000 sftp: connect timeout 7000 from ENDPOINT, session timeout 10000 from ENDPOINT, keep alive count 2 from ENDPOINT, write stall timeout 60000 from DEFAULT
{inboundendpoint:OrdersSftpInbound} ORDER_WRITTEN = order-1.txt
```

The endpoint logs the bounds of each new session at DEBUG, through the logger `org.wso2.org.apache.commons.vfs2.provider.sftp.SftpClientFactory`, with the source of each value, for example ENDPOINT, DERIVED or DEFAULT.

A file name that can not be decoded is not taken. The endpoint then logs a WARN for the folder, at most once in 5 minutes. The WARN says that a name in the folder could not be decoded as `UTF-8`, and it gives `fileNameEncoding=ISO-8859-1` as an example. It does not name the file.

## The health words

Each endpoint and each connection has its own health entry, so a slow server shows on its own flow only. A request that ends at its bound is a transport error. The endpoint counts it in `transportFaults`, and `lastError` names the kind TRANSPORT. A connection whose operation failed with a transport error opens its breaker. It shows BREAKER_OPEN, status word breaker_open, and DOWN, status word failed, only while a trial call runs. It shows OK again when an operation works.

## Measured

Against a server with only an ED25519 host key, the endpoint took its file, and the connector wrote and read a file. A connection with a session timeout of 10 s and a keep alive count of 2 ended a read on a stalled server after 30.1 s. A connection with a connect timeout of 7 s ended a connect to a server that never sent its banner after 7.1 s.

A file named `café.txt` in Latin 1 was taken with the option in the address of the endpoint. Without it the file stayed, with one warning. A connection with `sftpFileNameEncoding` set to `ISO-8859-1` listed, read and wrote the same name.

An endpoint that set only a session timeout of 10 s, in its address, ended a read on a stalled server after 20.0 s. With only the session timeout set, the keep alive count is 1, so the bound is 10 s times 2. After that read the health summary of the endpoint showed `transportFaults` 1 and a `lastError` of the kind TRANSPORT.

## Where to go next

The guide to [poll an SFTP, an FTP and an SMB2 folder]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-how-to-poll-remote-folders/) shows the address forms, the key and password login and the secure vault. The guide to [set the timeouts of an endpoint and a connection]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-how-to-set-timeouts/) and the guide to [write a file with the connector]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-how-to-write-with-connector/) give the steps. The [file inbound reference]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-reference/) lists the endpoint parameters in its sections on the bounds of the connection, the protocol options and the URI options. The [file connector reference]({{base_path}}/reference/connectors/file-connector/7.x/file-connector-config/) lists the SFTP fields of a connection. The use case of [an SFTP server that stops answering]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-use-case-sftp-stops-answering/) shows the bound at the defaults, and the [observability page]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-use-case-observability/) shows where to read the health.
