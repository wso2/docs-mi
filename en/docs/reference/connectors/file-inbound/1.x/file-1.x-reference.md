# File inbound endpoint reference

Every parameter of the file inbound endpoint 1.0.0, with its default as shipped. The names are the ones in the artifact XML. The VS Code forms show the same parameters with display names.

Some rules hold for every parameter.

1. A number that does not parse, or that is below its minimum, fails the deploy with an error that names the parameter.
2. A true or false parameter that earlier releases already had reads any other text as false, with one WARN at deploy. A true or false parameter that is new in 1.0.0 (`transport.vfs.MaskHeaderPassword`, `transport.vfs.FailOnErrorCode`, `transport.vfs.SMB2DfsEnabled`) fails the deploy on any other text.
3. A value of the form `{wso2:vault-decrypt('<cipher text>')}` is decrypted at deploy, in any parameter, with the key store settings of the `vfs` transport receiver. A value that can not be decrypted fails the deploy.
4. A user name or a password with special characters needs its URL encoded form in a URI.
5. An empty value of an optional parameter counts as not set.

## Endpoint and schedule

| Parameter | Default | Unit | Meaning |
| --- | --- | --- | --- |
| `sequence` | none, required | | The sequence that gets each file. An endpoint with no sequence name fails the deploy. |
| `onError` | none | | The sequence that runs when the injecting sequence ends with a fault. The designer form asks for it. An endpoint without it still deploys and polls. |
| `interval` | none | ms | The time between two polls. Set `interval` or `cronExpression`. When both are set, `interval` wins. |
| `cronExpression` | none | | A cron expression for the polls, for example `0 0/2 * * * ?`. Used only when `interval` is not set. |
| `sequential` | true | | With true one thread takes the files one after the other. With false the files of a poll go to a pool of workers. See the [parallel processing page]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-parallel-processing/). |
| `transport.vfs.WorkerPoolSize` | 4 | count | The number of workers. Read only with `sequential` false. At least 1. An endpoint holds up to 1 plus this number of connections to the source server, per node that polls. |
| `coordination` | true | | Accepted for earlier configurations. It has no effect on WSO2 Integrator: MI 4.6.0. One poller per cluster comes from the cluster configuration of the server. |
| `transport.vfs.FileURI` | none, required | | The folder or the single file to poll. Add `/*` at the end of a folder to poll its sub folders too. Connection options can follow as a query, see [URI options](#uri-options). A single file gets the same lock and fail state as a folder. |
| `transport.vfs.FileNamePattern` | not set | | A regular expression that a file name must match, for example `.*\.xml`. A folder with no pattern is polled in full. A pattern that does not compile fails the deploy. |
| `transport.vfs.ContentType` | not set | | The content type that picks the message builder, for example `text/xml` or `application/json`. A charset can follow, for example `text/xml; charset=ISO-8859-1`. The builders read the file in that charset, and a later write of the body writes in it again. When it is not set, a name that ends in `xml` is read as `text/xml`, a name that ends in `txt` as `text/plain`, and any other file goes to the SOAP builder. |
| `transport.vfs.Streaming` | false | | With true a builder that takes a data source, as for `text/plain`, gets the file as a stream. Under `application/octet-stream` the builder gets the stream of the file with true and with false. |
| `transport.vfs.Build` | false | | With true the message is built before the sequence starts. |

## Throttling and order

| Parameter | Default | Unit | Meaning |
| --- | --- | --- | --- |
| `transport.vfs.FileProcessCount` | not set | count | The most files that one poll takes. Only files that passed the filters and got their lock count. |
| `transport.vfs.FileProcessInterval` | not set | ms | A wait after each file that a poll takes. 0 means no wait. |
| `transport.vfs.FileSortAttribute` | not set | | `Name`, `Size` or `Lastmodifiedtimestamp`. With no value or `NONE` the files are taken in the order of the listing. |
| `transport.vfs.FileSortAscending` | true | | The direction of the sort. |

## Filters

| Parameter | Default | Unit | Meaning |
| --- | --- | --- | --- |
| `transport.vfs.FileSizeLimit` | -1 | bytes | Only files up to this size are taken, a file of exactly the limit too. -1 means no limit. 0 takes only empty files, with one WARN at deploy. |
| `transport.vfs.MinimumAge` | not set | s | A file is taken only when its last change is older than this. |
| `transport.vfs.MaximumAge` | not set | s | A file is taken only when its last change is younger than this. |
| `transport.vfs.CheckSizeInterval` | not set | ms | The upload check. When set, the endpoint reads a digest of the whole file, waits this long, and reads it again. A file that changed in between is left for the next poll. The check is off when not set. |
| `transport.vfs.CheckSizeIgnoreEmpty` | false | | With true an empty file is skipped. It does not turn the upload check on or off. |

The age filters and the upload check are a heuristic. A writer that pauses for longer than the wait can still be seen as done.

## Actions after processing

| Parameter | Default | Unit | Meaning |
| --- | --- | --- | --- |
| `transport.vfs.ActionAfterProcess` | DELETE | | `DELETE`, `MOVE` or `NONE`, after the sequence ended with success. Any other text is read as DELETE, with one WARN at deploy. |
| `transport.vfs.MoveAfterProcess` | none | | The folder URI for MOVE after success. MOVE with no target fails the deploy. |
| `transport.vfs.ActionAfterFailure` | DELETE | | `DELETE`, `MOVE` or `NONE`, after the sequence failed. |
| `transport.vfs.MoveAfterFailure` | none | | The folder URI for MOVE after failure. MOVE with no target fails the deploy. |
| `transport.vfs.MoveAfterFailedMove` | not set | | A second folder. When it is set, the next try after a failed move moves the file to this folder and does not repeat the first move. This holds for a failed move after process too. |
| `transport.vfs.FailOnErrorCode` | false | | With false a fault that the error sequence handles leaves the file processed, as on the VFS transport. With true a file whose flow ends with the property `ERROR_CODE` on the message takes the action after failure, also when the error sequence handled the fault. A flow that recovers from an error then removes `ERROR_CODE`. A fault after a non blocking call is not seen, so a call whose fault must decide the file needs `blocking` true. A fault in a branch of a scatter gather, a foreach with a collection, an iterate or a clone that runs its branches in parallel is on a copy of the message and is not seen either. |
| `transport.vfs.MoveTimestampFormat` | not set | | A date pattern, for example `yyyyMMddHHmmss`. The formatted time goes in front of the file name of a moved file, with no separator. |
| `transport.vfs.SubFolderTimestampFormat` | not set | | A date pattern. Only the MoveAfterProcess target gets a dated sub folder, joined to the folder name with no separator. The folder is created only with `transport.vfs.CreateFolder` true. |
| `transport.vfs.CreateFolder` | false | | With true a missing move folder is created. With false a missing move folder fails the move. Read from the move URI query first, then from this parameter, then from the FileURI query. |
| `transport.vfs.UpdateLastModified` | true | | With true a moved file keeps the time of the source. A server that refuses the time gives one WARN, and the move still counts. |
| `transport.vfs.IsMounted` | false | | Set true when the polled folder is a bind mount volume. With true a move copies the file and deletes the source, and it does not rename. The parameter holds for the polled folder. For a move target, put `transport.vfs.IsMounted=true` in the query of the move URI. |

When sub folders are polled, a move keeps the relative path of the file under the move folder, and it creates a missing sub folder there. The transport header `RELATIVE_PATH` holds that path, in the form `/a`, and it is empty for a file in the polled folder.

The SFTP options `transport.vfs.SFTPIdentities`, `transport.vfs.SFTPIdentityPassPhrase` and `transport.vfs.SFTPUserDirIsRoot` apply to a move target too. For a move target the query of the move URI wins, then the endpoint parameter, then the query of the FileURI. `transport.vfs.IsMounted` is the exception: a move target reads it only from the query of the move URI.

## Reply file

| Parameter | Default | Unit | Meaning |
| --- | --- | --- | --- |
| `transport.vfs.ReplyFileURI` | not set | | The folder where `<respond/>` in the sequence writes a reply file. |
| `transport.vfs.ReplyFileName` | `response.xml` | | The name of the reply file. A transport header `transport.vfs.ReplyFileName` on the message wins over this parameter. |
| `transport.vfs.Append` | false | | With true the reply is appended to an existing reply file, under its lock. |
| `transport.vfs.MaskHeaderPassword` | false | | With true the transport headers `FILE_URI` and `transport.vfs.ReplyFileURI` show the address with the password masked. By default both hold the full address with the password, as on the VFS transport. A call that forwards transport headers to a backend then sends the password too. |

## Connect retry and stop

| Parameter | Default | Unit | Meaning |
| --- | --- | --- | --- |
| `transport.vfs.MaxRetryCount` | 3 | count | The tries to reach the polled folder in one poll. After the last one the poll ends with an ERROR and the next poll tries again. |
| `transport.vfs.ReconnectTimeout` | 30 s | s or ms | The wait between two of those tries. The value takes the suffix `s` or `ms`, for example `30s`. A bare number below 1000 is read as seconds, and a bare number of 1000 or more as milliseconds. Every bare number gives one WARN at deploy that asks for a unit. |
| `transport.vfs.StopTimeout` | 60 s | s or ms | The longest wait for the files in work at undeploy, deactivate and handover to another node. A bare number is seconds, and the suffix `ms` gives milliseconds. A stop sends no polite goodbye to the server. It closes the connections, also after a clean wait. At server shutdown the wait is the graceful shutdown timer of the server. |
| `transport.vfs.MaxReadTransportErrors` | 3 | count | When this many reads of the same file ended with a transport error, the file takes the action after failure, and the health entry flags it. With the default action after failure, DELETE, the file is then deleted unread. Set `transport.vfs.ActionAfterFailure` to MOVE to keep it. At least 1. |

## Lock

The endpoint writes a lock file next to each file that it takes, before it reads the file. The lock file has the name of the file with `.lock` at the end. Another node, or another endpoint, that sees the lock leaves the file alone. Read the [lock timing section]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-operations/#lock-timing) before you run on more than one node.

| Parameter | Default | Unit | Meaning |
| --- | --- | --- | --- |
| `transport.vfs.Locking` | enable | | Locking is on. Only `disable` turns it off. The polled folder needs write permission. |
| `transport.vfs.AutoLockRelease` | true | | With true a lock of another node that is older than the stale age is released, and the file is taken. With false such a lock stays until someone deletes it. |
| `transport.vfs.LockStaleAge` | 900000 | ms | The age after which a lock of another node counts as stale, 15 minutes by default. -1 means never. A value from 0 to 59999 is raised to 60000 with one WARN. Set it above the longest time one file can be in work. |
| `transport.vfs.LockReleaseSameNode` | true | | Used only to read a set `transport.vfs.AutoLockReleaseInterval`, see the table below. It has no effect when `transport.vfs.LockStaleAge` is set. |
| `transport.vfs.AutoLockReleaseInterval` | not set | ms | Deprecated. It is read only when `transport.vfs.LockStaleAge` is not set. |

Three rules decide when a lock is released.

1. A lock that this deployed endpoint still holds is never released.
2. A lock with the instance id of this deployed endpoint that no thread holds is released at once, also with `transport.vfs.AutoLockRelease` false. A redeploy or a restart gives a new instance id.
3. Any other lock is released only with `transport.vfs.AutoLockRelease` true, after the stale age.

A node checks the age of its locks when a poll starts and when it releases a lock. A lock held for more than half the stale age then gives one WARN. A poll ends only when every file that it took is done, so for one slow file the WARN comes only when the file ends, and not at all when the lock was taken over before. The lock is not renewed while the file is in work.

What a set `transport.vfs.AutoLockReleaseInterval` gives when `transport.vfs.LockStaleAge` is not set:

| `AutoLockReleaseInterval` | `LockReleaseSameNode` | Stale age | Log |
| --- | --- | --- | --- |
| -1 | any | never | none |
| any other value | true | the larger of the value and 900000 | one WARN at deploy with both numbers |
| any other value | false | the larger of the value and 60000 | one WARN at deploy that names the risk of a duplicate |

When `transport.vfs.LockStaleAge` is set, it wins, and a set `transport.vfs.AutoLockReleaseInterval` gives one WARN.

## Fail state

A failed post action, for example a move that the server refused, is written as a fail record next to the file, with the name of the file and `.fail` at the end. The endpoint tries the action again later. It skips the file until then.

| Parameter | Default | Unit | Meaning |
| --- | --- | --- | --- |
| `transport.vfs.FailedRecordNextRetryDuration` | 30000 | ms | The first wait before the action is tried again. The wait doubles with each try, up to 30 minutes. The tries do not stop. |
| `transport.vfs.FailedRecordFlagAfterRetries` | 12 | count | After this many failed tries the file is flagged with one ERROR and a flag in the health entry. At the defaults that is after about 3.5 hours. At least 1. |

## Temp names

A file connector that writes into the polled folder writes to a temp name first. The endpoint skips these names. The two values must match the connection of every connector that writes into the polled tree.

| Parameter | Default | Unit | Meaning |
| --- | --- | --- | --- |
| `transport.vfs.TempFolderName` | `.part` | | The sub folder that the connector writes its temp files to. The endpoint does not poll into it. A value with a path separator, an empty value, `.` or `..` fails the deploy. |
| `transport.vfs.TempFileSuffix` | `.part` | | The end of a temp name. A temp name is the target name, a dot, a token of 14 letters and digits, and the suffix, for example `a.csv.0t9k2m17f3k9q2.part`. A business file that only ends in `.part` is still taken. The value must start with a dot, have a character after it, hold no path separator, and not end in `.lock`, `.fail` or `.next`. |

The endpoint also skips every name that ends in `.lock` and every fail record.

## Bounds of the connection

None of these has a default in the endpoint. A value that is not set is not sent, and the file system library applies its own default. Each value is a number of 0 or more.

| Parameter | Library default | Unit | Meaning |
| --- | --- | --- | --- |
| `transport.vfs.SFTPSessionTimeout` | 30000 | ms | The SFTP session timeout. A request that gets no reply ends after this time times the keep alive count plus 1. |
| `transport.vfs.SFTPKeepAliveCount` | 3 | count | The keep alive messages that may go unanswered before the session ends. |
| `transport.vfs.SFTPConnectTimeout` | 30000 | ms | The bound of the SFTP connect. |
| `transport.vfs.FTPConnectTimeout` | 30000 | ms | The bound of the FTP and FTPS connect. |
| `transport.vfs.FTPSocketTimeout` | 60000 | ms | The read timeout of the FTP control connection. |
| `transport.vfs.FTPDataTimeout` | 60000 | ms | The read timeout of an FTP data connection. |
| `transport.vfs.SMB2ReadTimeout` | 60000 | ms | The SMB2 read timeout. |
| `transport.vfs.SMB2WriteTimeout` | 60000 | ms | The SMB2 write timeout. |
| `transport.vfs.SMB2TransactTimeout` | 60000 | ms | The SMB2 transact timeout. |
| `transport.vfs.WriteStallTimeout` | 60000 | ms | The longest time a write to SFTP, FTP, FTPS or SMB2 may make no progress. 0 turns the check off. |

The SFTP bounds follow one order. The endpoint value wins. Then comes the system property, `vfs.sftp.timeout.default`, `vfs.sftp.keepAliveCount.default` or `vfs.sftp.connectTimeout.default`. Then a value derived from the endpoint: when the endpoint sets only a session timeout, the keep alive count is 1, and the connect timeout is the session timeout. Then the library default. With the defaults a request that gets no reply ends after 120 s. A system property that is negative or not a number is ignored with one WARN.

A local folder and a mount have no bound in the JVM. Use the mount options of the operating system to bound a hung mount.

## Protocol options

| Parameter | Default | Unit | Meaning |
| --- | --- | --- | --- |
| `transport.vfs.AvoidPermissionCheck` | true | | SFTP. With true the endpoint does not check the mode bits of a file before a rename, and the server decides. With false the check runs, and it needs the user id from the server. |
| `transport.vfs.SFTPIdentities` | not set | | SFTP. The path of the private key file. |
| `transport.vfs.SFTPIdentityPassPhrase` | not set | | SFTP. The passphrase of the private key. |
| `transport.vfs.SFTPUserDirIsRoot` | not set | | SFTP. With true a path is relative to the home folder of the user. |
| `transport.vfs.SFTPKeyExchangeAlgorithms` | JSch default | | SFTP. A comma separated list of key exchange algorithms for this endpoint. |
| `transport.vfs.SFTPHostKeyAlgorithms` | JSch default | | SFTP. The host key algorithms. |
| `transport.vfs.SFTPCiphers` | JSch default | | SFTP. The ciphers. |
| `transport.vfs.SFTPMacs` | JSch default | | SFTP. The message authentication codes. |
| `transport.vfs.SFTPPubkeyAcceptedAlgorithms` | JSch default | | SFTP. The public key algorithms that the client offers for login. |
| `vfs.passive` | not set | | FTP and FTPS. true for passive mode. |
| `vfs.implicit` | not set | | FTPS. true for implicit mode, else explicit. |
| `vfs.protection` | not set | | FTPS. The protection of the data channel: `P`, `C`, `S` or `E`. With `C` the data channel stays clear. |
| `vfs.ssl.keystore`, `vfs.ssl.kspassword`, `vfs.ssl.keypassword` | not set | | FTPS. The key store, its password and the key password. |
| `vfs.ssl.truststore`, `vfs.ssl.tspassword` | not set | | FTPS. The trust store and its password. A configured trust store decides which server is trusted. With no trust store any server certificate with valid dates is accepted. |
| `filetype` | BINARY | | FTP and FTPS. `BINARY` or `ASCII`, read without regard to case. `transport.vfs.fileType` is the same parameter. |
| `vfs.EncryptionEnabled` | not set | | SMB2. true to encrypt the traffic. |
| `vfs.diskShareAccessMask` | `MAXIMUM_ALLOWED` | | SMB2. The access mask for the share, as a comma separated list of SMBJ access mask names. |
| `transport.vfs.SMB2DfsEnabled` | true | | SMB2. With true the client follows DFS paths. DFS, the Distributed File System of Windows, lets one share name point to folders on other servers. Set false for a server that does not use DFS. It can also be a query option of a URI. |

FTPS on JDK 17 and later needs no option that opens a package of the JDK. A TLS 1.2 FTPS server that requires session reuse, and whose session tickets the JDK drops, needs `-Djdk.tls.client.enableSessionTicketExtension=false` on the JVM. That choice holds for the whole JVM.

## URI options

These go in the query of `transport.vfs.FileURI` or of a move URI, separated by `&`.

| Option | Scheme | Meaning |
| --- | --- | --- |
| `sftpPathFromRoot` | SFTP | true makes the path absolute from the root of the server, for example `sftp://user:password@host/var/in?sftpPathFromRoot=true`. |
| `transport.vfs.StrictHostKeyChecking` | SFTP | `yes` checks the host key of the server against the known hosts. The default is `no`. |
| `timeout` | SFTP | The session timeout in ms. A parameter `transport.vfs.SFTPSessionTimeout` wins. |
| `connectTimeout` | SFTP | The connect timeout in ms. 0 is kept as no bound. A parameter `transport.vfs.SFTPConnectTimeout` wins. |
| `keepAliveCount` | SFTP | The keep alive count. A parameter `transport.vfs.SFTPKeepAliveCount` wins. |
| `fileNameEncoding` | SFTP | The charset of the file names on the server. The default is `UTF-8`. |
| `proxyType`, `proxyServer`, `proxyPort`, `proxyUsername`, `proxyPassword` | SFTP, FTP | A proxy for the connection. |
| `transport.vfs.ConnectTimeout` | FTP, FTPS | Sets the connect timeout and the socket timeout to one value, in ms. |
| Any parameter of the [protocol options](#protocol-options) or the [bounds](#bounds-of-the-connection) | all | The same meaning. An endpoint parameter wins over the query of the FileURI. |

On SMB2 the port of the `smb2://` address is used, and 445 when the address has none.

## Deprecated and ignored parameters

| Parameter | What happens |
| --- | --- |
| `transport.vfs.AutoLockReleaseInterval` | Deprecated. See the [lock](#lock) section. |
| `transport.vfs.FailedRecordsFileName`, `transport.vfs.FailedRecordsFileDestination`, `transport.vfs.MoveFailedRecordTimestampFormat` | Deprecated. One WARN each at deploy when set. The fail state is a record next to the file, and the old list file is never read, written or deleted. |
| `transport.vfs.ResolveHostsDynamically` | Ignored, with one WARN at deploy. Every new connection resolves the host name. |
| `transport.vfs.waitTimeBeforeRead` | Ignored, with one WARN at deploy that points to `transport.vfs.MinimumAge`. |
| `transport.vfs.DistributedLock`, `transport.vfs.DistributedTimeout` | Ignored, with one WARN at deploy that points to `transport.vfs.LockStaleAge`. |
| `transport.vfs.ActionAfterErrors`, `transport.vfs.MoveAfterErrors`, `transport.vfs.ClusterAware` | Ignored, with one WARN at deploy when set. |
| `coordination` | Accepted, with no effect on WSO2 Integrator: MI 4.6.0. |

