# File connector 7.x reference

Every connection field and every operation of the file connector 7.0.0, with its default as shipped. The names are the ones in the artifact XML. The VS Code forms show the same fields with display names.

The Default column gives the value that the connector uses when the field is not in the XML. Where the designer fills in another value for a new connection or operation, the row says so.

## Connection

A connection is one of five types: LOCAL, FTP, FTPS, SFTP and SMB2. `smb2://` is the SMB protocol of Windows shares. The SMB1 protocol is not supported.

A value that can not work fails the init of the connection with an error that names the field. Examples are a field that must be true or false with any other text, a number that does not parse, and the values that the rows below name.

### Common to all connection types

| Parameter | Default | Unit | Meaning |
| --- | --- | --- | --- |
| `name` | none, required | | A unique name for the connection. |
| `connectionType` | none, required | | `LOCAL`, `FTP`, `FTPS`, `SFTP` or `SMB2`. |
| `workingDir` | none | | The folder that the paths of the operations are relative to. |
| `maxActiveConnections` | 8 | count | The most connections of the pool, in use and idle. It holds for every connection type. |
| `maxIdleConnections` | 8 | count | The most idle connections that the pool keeps. |
| `maxWaitTime` | 10000 | ms | How long an operation waits for a free connection. When the wait runs out, the operation fails with 700110. A value of 0 or less takes 10000 with one WARN. |
| `evictionCheckInterval` | 60000 | ms | How often the pool looks for idle connections to close. |
| `minEvictionTime` | 300000 | ms | How long a connection must be idle before the pool closes it. |
| `exhaustedAction` | `WHEN_EXHAUSTED_BLOCK` | | Fixed. An operation waits for a free connection, up to `maxWaitTime`. Another value has no effect. |
| `streamIdleTimeout` | 60000 | ms | Two jobs. A stream of a streamed read that nobody reads for this time is ended. And a read with `enableLock` true keeps its lock for this time after the read, so the next step of the message works on the file that was read. Must be more than 0. |
| `autoLockRelease` | true | | With true a lock of another party that is older than `lockStaleAge` is released. With false it stays until someone deletes it. |
| `lockStaleAge` | 900000 | ms | The age after which a lock of another party counts as stale, 15 minutes by default. -1 means never. A value from 0 to 59999 is raised to 60000. Use the same value on every node and every inbound endpoint that locks files of the same folder. After a node dies inside a write, its lock on the target file counts as held until it is this old. A write in that time fails with 700106, and the first write after that time takes the lock over. When a flow that starts at a file inbound endpoint writes to another folder through this connection, set this value shorter than `transport.vfs.LockStaleAge` of that endpoint, by more than the longest time a flow takes from the pick of a file to the start of its write. Keep it longer than the longest single write. Then the lock of the target is stale when the endpoint takes the source file again, see [where a file can come twice]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-delivery-guarantee/#where-a-file-can-come-twice). |
| `useTempFolder` | true | | With true the temp file of an atomic write is in a sub folder of the target folder. With false it is in the target folder. |
| `tempFolderName` | `.part` | | The name of that sub folder. A path separator, `.` or `..` fails the init. |
| `tempFileSuffix` | `.part` | | The end of a temp name. A temp name is the target name, a dot, a token of 14 letters and digits, and the suffix, for example `a.csv.0t9k2m17f3k9q2.part`. The value must start with a dot, have a character after it and hold no path separator. |
| `fileCacheEnabled` | false | | With true each file system keeps a cache of up to 100 file objects. |
| `suspendOnConnectionFailure` | true | | Turns on the breaker of the connection. With false the pool, the wait and the retry rule stay. |
| `retriesBeforeSuspension` | 0 | count | The breaker opens when the failed operations in a row are more than this number. Only transport errors and timeouts count as failures. |
| `suspendInitialDuration` | 1000 | ms | The first time the breaker stays open. Must be 0 or more. |
| `suspendProgressionFactor` | 1.0 | | The factor for each next open time. A decimal number of 1 or more. |
| `suspendMaximumDuration` | 300000 | ms | The longest open time. Must be at least `suspendInitialDuration`. |
| `fileLockScheme` | `Local` | | Deprecated. `Local` and `Cluster` both use the lock on the share. Another value fails the init. |
| `maxFailureRetryCount` | not set | | Deprecated. No effect, one WARN at init when set. |

A connection that changes `tempFolderName` or `tempFileSuffix` needs the same values on every inbound endpoint that polls the target folder.

The breaker has three states. Closed lets every operation through. Open refuses each operation at once with 700109. After the open time one trial operation runs. When it works the breaker closes. When it fails the breaker opens again for the next open time. Each trial holds one caller for its full bound. On a server that gives no answer the trial opens a new connection and ends at the connect timeout of 30 s, so with the defaults one trial starts about every 32 s. While a trial runs, every other operation is refused at once with 700109. A wait for a free connection that runs out, and an operation that the breaker refuses, do not count as failures. While the server is down, the health of the connection shows DOWN, status word failed, while a trial call runs, and BREAKER_OPEN, status word breaker_open, the rest of the time. On a server that gives no answer a trial runs for 30 s, so with a write every second the connection shows DOWN nearly all the time. On a server that refuses the connection at once, or with few writes, it shows BREAKER_OPEN nearly all the time. A change to BREAKER_OPEN is logged at DEBUG, so the line `Health changed to DOWN` may not come. The key `breakerState` of the health block shows OPEN or HALF_OPEN the whole time. The gauge `wso2_integration_service_up` is 0 in both states, so an alert on the gauge is right. The breaker lines of the log come from the logger `org.wso2.integration.connector.core.pool.CircuitBreaker` and do not name the connection. Each failed call also logs one ERROR of its operation.

### Common to remote connections

| Parameter | Default | Unit | Meaning |
| --- | --- | --- | --- |
| `host` | none, required | | The host name of the server. |
| `port` | none, required | | The port. The designer fills in 22 for SFTP and 445 for SMB2. On SMB2 the connector uses this port. |
| `username` | none | | The user name. |
| `password` | none | | The password. |
| `encodePassword` | false | | Set true when the password has special characters. A password with a character that breaks the server address, and `encodePassword` false, fails the init. |
| `userDirIsRoot` | false | | With true a path is relative to the home folder of the user. |

### FTP and FTPS

| Parameter | Default | Unit | Meaning |
| --- | --- | --- | --- |
| `isPassive` | true | | Passive mode. |
| `ftpConnectionTimeout` | not sent, library default 30000 | ms | The bound of the connect. |
| `ftpSocketTimeout` | not sent, library default 60000 | ms | The read timeout of the control connection. |
| `ftpDataTimeout` | not sent, library default 60000 | ms | The read timeout of a data connection. |
| `ftpTransferType` | `BINARY` | | `BINARY` or `ASCII`, read without regard to case. |
| `retryCount` | 5 | count | The tries of a connect. A connect is tried again only after a failure that came within 5 s. |
| `writeStallTimeout` | not sent, library default 60000 | ms | The longest time a write may make no progress. 0 turns the check off. |

FTPS only:

| Parameter | Default | Unit | Meaning |
| --- | --- | --- | --- |
| `keyStorePath`, `keyStorePassword`, `keyPassword` | not set | | The key store for a client certificate, its password and the key password. |
| `trustStorePath`, `trustStorePassword` | not set | | The trust store and its password. A configured trust store decides which server is trusted. With no trust store any server certificate with valid dates is accepted. |
| `implicitModeEnabled` | false | | true for implicit FTPS, else explicit. |
| `channelProtectionLevel` | not set, the designer sets `P` | | The protection of the data channel: `P`, `C`, `S` or `E`. With `C` the data channel stays clear. |

FTPS on JDK 17 and later needs no option that opens a package of the JDK. A TLS 1.2 FTPS server that requires session reuse, and whose session tickets the JDK drops, needs `-Djdk.tls.client.enableSessionTicketExtension=false` on the JVM. That choice holds for the whole JVM.

### SFTP

| Parameter | Default | Unit | Meaning |
| --- | --- | --- | --- |
| `sftpSessionTimeout` | not sent, library default 30000 | ms | The session timeout. |
| `sftpConnectionTimeout` | not sent, library default 30000 | ms | The bound of the connect. |
| `sftpKeepAliveCount` | not sent, library default 3 | count | The keep alive messages that may go unanswered before the session ends. |
| `strictHostKeyChecking` | false | | With true the host key of the server is checked against the known hosts. |
| `privateKeyFilePath` | not set | | The private key file for login with a key. |
| `privateKeyPassword` | not set | | The passphrase of the private key. |
| `setAvoidPermission` | true | | With true the connector does not check the mode bits of a file, and the server decides. |
| `sftpPathFromRoot` | false | | With true a path is absolute from the root of the server. |
| `sftpPoolConnectionAgedTimeout` | not set | s | When set, the pool is replaced after this age. The connection keeps its locks and its breaker. An operation that waits for a connection at the moment of the change fails once with 700101. |
| `sftpKeyExchangeAlgorithms`, `sftpHostKeyAlgorithms`, `sftpCiphers`, `sftpMacs`, `sftpPubkeyAcceptedAlgorithms` | JSch defaults | | Comma separated lists of algorithms for this connection. |
| `sftpFileNameEncoding` | `UTF-8` | | The charset of the file names on the server. An unknown charset gives one WARN and keeps `UTF-8`. The option `fileNameEncoding` in a path of an operation wins. |
| `writeStallTimeout` | not sent, library default 60000 | ms | The longest time a write may make no progress. 0 turns the check off. |

The SFTP bounds follow one order. The connection value wins. Then comes the system property, `vfs.sftp.timeout.default`, `vfs.sftp.keepAliveCount.default` or `vfs.sftp.connectTimeout.default`. Then a value derived from the connection: when the connection sets only a session timeout, the keep alive count is 1, and the connect timeout is the session timeout. Then the library default. With the defaults a request that gets no reply ends after 120 s. A connection that still carries 150000 and 100000 from an earlier release keeps those values, because a value on the connection wins.

### SMB2

| Parameter | Default | Unit | Meaning |
| --- | --- | --- | --- |
| `enableEncryption` | false | | true to encrypt the traffic. |
| `smb2ReadTimeout`, `smb2WriteTimeout`, `smb2TransactTimeout` | not sent, library default 60000 each | ms | The read, write and transact timeouts. |
| `smb2DfsEnabled` | true | | With true the client follows DFS paths. DFS, the Distributed File System of Windows, lets one share name point to folders on other servers. Set false for a server that does not use DFS. |
| `writeStallTimeout` | not sent, library default 60000 | ms | The longest time a write may make no progress. 0 turns the check off. |

The socket timeout of SMB2 stays 0 and has no field, because a socket timeout ends a healthy idle connection.

## Fields of every operation

| Parameter | Default | Unit | Meaning |
| --- | --- | --- | --- |
| `configKey` | none, required | | The connection to use, the attribute `configKey` of the operation element. |
| `responseVariable` | none, required | | The variable that gets the result. An operation with no `responseVariable` is refused. With `overwriteBody` true the result goes to the body, and this variable holds no result payload. |
| `overwriteBody` | false | | With true the result replaces the message body. For write see the row there. |
| `maxRetries` | 1 | count | The retries of the operation. Only a transport error is retried, at once, on a fresh connection, and only when the failure came within 5 s. Once a delete, a rename or the source delete of a move was sent, a retry makes no second such call. It only looks at the result. |
| `diskShareAccessMask` | `MAXIMUM_ALLOWED` | | SMB2. The access mask, as a comma separated list of SMBJ access mask names. |

Fields that several operations share:

| Parameter | Default | Unit | Meaning |
| --- | --- | --- | --- |
| `retryDelay` | 0 | ms | Deprecated. Accepted, no effect. |
| `enableLock` | false, true on write | | The lock on the share, a file with the name of the target and `.lock` at the end. See each operation. |
| `atomicWrite` | true | | With true the content goes to a temp file, and one commit step makes it the target. A reader never sees a partial target. With false the write is in place. |
| `timeBetweenSizeCheck` | not set | ms | When set, the size of the source is read twice with this wait. A source that changed, or a check that fails, counts as not stable, and the operation fails with 700108. |
| `fileFilterType` | `ant` or `regex`, as the operation says | | How `includeFiles` and `excludeFiles` are read. Another value fails with 700107. |
| `includeFiles`, `excludeFiles` | not set | | Patterns of file names to take and to leave. |
| `maxFileAge` | not set | | Only files younger than this. A number with an optional unit `d`, `h`, `m` or `s`. A bare number is milliseconds. A value that does not parse fails with 700107. |
| `minFileAge` | not set | | Only files older than this. The same format as `maxFileAge`. |

read, listFiles, move, copy, delete, mergeFiles, compress and fetchDirectoryContent skip lock files, fail records of the inbound endpoint and temp names. They skip a file under a live lock of another party too.

The lock wait. An operation that finds a busy lock tries 2 more times, 5 s apart, so it waits 10 s at most. Then it fails with 700106.

## Operations

### write

Writes content or the message body to a file.

| Parameter | Default | Unit | Meaning |
| --- | --- | --- | --- |
| `filePath` | none, required | | The file to write. |
| `contentOrExpression` | not set | | The content. When it is not set the message body is written. |
| `mimeType` | `Automatic` | | The type that picks the formatter of a body write: `Automatic`, `text/plain`, `application/xml`, `application/binary`, `application/octet-stream`, `application/json` or `text/xml`. `application/binary` takes a base64 content and writes the decoded bytes. `application/octet-stream` writes a content as it is given. The type holds for this write alone. |
| `writeMode` | `Overwrite` | | `Overwrite` replaces the target. `Append` adds to the end and creates a missing file. `Create New` never replaces a target and fails with 700103 when one is there. |
| `appendPosition` | not set | | With `Append`, the position to insert at. The insert goes through a temp file and a replacing rename. On a server with no replacing rename it fails, and the old file stays. |
| `encoding` | `UTF-8` | | The charset of a given content. |
| `compress` | false | | With true the content is written as a zip. Only with `Overwrite` and `Create New`. |
| `appendNewLine` | false | | With true a line end is added after the content. |
| `enableStreaming` | false | | With true a binary body under `application/octet-stream` is read once and written with no copy in memory, and no body is kept. Under another type the formatter of that type writes the body. |
| `enableLock` | true | | With `Append` and with a write in place, the lock is held for the whole write. With an atomic write the lock is taken for the commit step only, and a lock of another party on the target makes the write wait. False turns the lock off for every kind of write. A reader can then see a partial target of a write in place. |
| `atomicWrite` | true | | See the shared fields. `Append` and `appendPosition` do not use it. |
| `updateLastModified` | true | | With true the target gets the time of the source. The time comes from `lastModified`, else from the transport header `LAST_MODIFIED`. With neither, nothing is set. A server that refuses the time gives one WARN, and the write still counts. |
| `lastModified` | not set | ms | The source time, as epoch milliseconds. |
| `updateFilePermission` | not set | | A permission to set after the write, for example `644`. Local and SFTP only. |
| `overwriteBody` | required here, the designer sets true | | A write must name a value. With true the result replaces the body, so a step after the write no longer has the content. Set false on a write whose body is needed after it. The body is then held whole in memory, so a large file needs true. |

Result: `success` and `writtenBytes`.

### read

Reads a file, or the first matching file of a folder.

| Parameter | Default | Unit | Meaning |
| --- | --- | --- | --- |
| `path` | none, required | | The file or the folder. |
| `filePattern` | not set | | For a folder, the pattern of the file to read. |
| `readMode` | `Complete File` | | `Complete File`, `Starting From Line`, `Up To Line`, `Between Lines`, `Specific Line` or `Metadata Only`. |
| `startLineNum`, `endLineNum`, `lineNum` | 0 | | The lines for the line modes. |
| `contentType` | not set | | The type of the message that the read makes. When it is not set, the type comes from the file name. A file whose type is not known becomes `application/octet-stream`. |
| `encoding` | not set | | The charset that a later write of the body uses. When it is not set, the charset of the content type is used, and `UTF-8` when the type names none. A JSON type keeps `UTF-8`. A text file is decoded in the charset of its content type first. An unknown charset fails with 700108. |
| `enableStreaming` | false | | With true the connection and the lock stay with the stream until it is read to its end. The type must have a builder that can stream: `application/binary` and the text types do, `application/octet-stream` does not and fails with 700108. A second streamed read of the same file before the first body was read fails with 700106. |
| `enableLock` | false | | With true the read takes its own lock on the file and keeps it for `streamIdleTimeout` after the read. With false the read looks at the lock of another party and takes none of its own. |
| `metadataOutputFormat` | `default` | | The time format of the metadata: `default`, `simple`, `detailed`, `iso8601` or `unix`. |
| `fileFilterType` and the filter fields | `ant` | | See the shared fields. |

Result: the content of the file as the body or in the variable, and the file attributes. After a read into the body the message type and the content type are those of the file.

### move

Moves a file or a folder.

| Parameter | Default | Unit | Meaning |
| --- | --- | --- | --- |
| `sourcePath` | none, required | | The file or the folder to move. |
| `targetPath` | none, required | | The target folder. |
| `createParentDirectories` | false | | With true a missing parent folder of the target is created. |
| `includeParent` | false | | For a folder, true moves the folder itself, false moves its content. |
| `overwrite` | false | | With false an existing target is refused with 700103. The move then takes the lock of the target name. With true the target is replaced. |
| `renameTo` | not set | | A new name for the moved file. |
| `filePattern` | not set | | For a folder, a regular expression of the files to move. A move of a single file ignores it. |
| `isSourceMounted`, `isTargetMounted` | false | | Set true for a mounted path. |
| `enableLock` | false | | With true the move takes its own lock on the source. With false it looks at the lock of another party and refuses, and takes none of its own. A move with `overwrite` true takes its target with no look at a lock. |
| `updateLastModified` | true | | With true the target keeps the time of the source. |
| `fileFilterType` and the filter fields | `ant` | | See the shared fields. A file that does not match stays in the source, listed in `filesLeft` with the reason `FILTERED`. |

Result: `success`, `filesMoved`, `filesLeft` with `name` and `reason` for each file that stayed, `targetComplete`, and `inferred`. `inferred` true means that the reply of the server was lost and the retry found the source gone and the target complete. It comes with one WARN.

### copy

Copies a file or a folder.

| Parameter | Default | Unit | Meaning |
| --- | --- | --- | --- |
| `sourcePath` | none, required | | The file or the folder to copy. |
| `targetPath` | none, required | | The target folder. |
| `sourceFilePattern` | not set | | For a folder, a regular expression of the files to copy. |
| `includeParent` | false | | For a folder, true copies the folder itself, false copies its content. |
| `overwrite` | false | | With false an existing target is refused with 700103. |
| `renameTo` | not set | | A new name for the copy. |
| `enableLock` | false | | With true the copy takes its own lock on the source. |
| `atomicWrite` | true | | See the shared fields. |
| `fileFilterType` and the filter fields | `ant` | | See the shared fields. |

Result: `success`, `targetComplete`, and `filesLeft` with `name` and `reason`.

### rename

Renames a file or a folder in its folder.

| Parameter | Default | Unit | Meaning |
| --- | --- | --- | --- |
| `path` | none, required | | The file or the folder. |
| `renameTo` | none, required | | The new name. |
| `overwrite` | false | | With false an existing file with the new name is refused with 700103, and the rename takes the lock of the new name. With true it is replaced. |

Result: `success`, `targetComplete` and `inferred`, as for move.

### delete

Deletes a file, or the matching files of a folder.

| Parameter | Default | Unit | Meaning |
| --- | --- | --- | --- |
| `path` | none, required | | The file or the folder. |
| `matchingPattern` | not set | | An older form of `includeFiles`, a regular expression. |
| `enableLock` | false | | With true the delete takes its own lock. With false it looks at the lock of another party and refuses, and takes none of its own. A producer that reuses file names needs true here, or unique names. |
| `fileFilterType` and the filter fields | `regex` | | See the shared fields. |

A file that is already missing is a success with 0 deleted files. A folder delete removes the files one by one, and a file that was not deleted stays.

Result: `success`, `numOfDeletedFiles`, and `filesLeft` with `name` and `reason`.

### listFiles

Lists the files of a folder.

| Parameter | Default | Unit | Meaning |
| --- | --- | --- | --- |
| `directoryPath` | none, required | | The folder. |
| `matchingPattern` | not set | | An older form of `includeFiles`, a regular expression. |
| `recursive` | false | | With true sub folders are listed too. |
| `subDirectoryMaxDepth` | no limit | count | The depth of sub folders with `recursive` true. |
| `responseFormat` | `Hierarchical` | | `Hierarchical` or `Flat`. |
| `sortingAttribute` | `Name` | | `Name`, `Size` or `LastModifiedTime`. |
| `sortingOrder` | `Ascending` | | `Ascending` or `Descending`. |
| `includeSystemFiles` | false | | With true lock files, fail records and temp names are in the result too. |
| `appendFileAttributes` | false | | With true each entry carries its attributes. |
| `fileFilterType` and the filter fields | `regex` | | See the shared fields. |

Result: `success` and `fileList`.

### fetchDirectoryContent

Lists a folder into a property. It is kept for earlier flows. Use listFiles for new flows.

| Parameter | Default | Unit | Meaning |
| --- | --- | --- | --- |
| `directoryPath` | none, required | | The folder. |
| `matchingPattern` | `*.*` | | The pattern of the files. |
| `recursive` | false | | With true sub folders are listed too. |
| `sortingAttribute`, `sortingOrder` | `Name`, `Ascending` | | The order of the list. |
| `resultPropertyName` | not set | | The property that gets the list. |

### mergeFiles

Merges the files of a folder into one file.

| Parameter | Default | Unit | Meaning |
| --- | --- | --- | --- |
| `sourceDirectoryPath` | none, required | | The folder with the parts. |
| `targetFilePath` | none, required | | The merged file. |
| `filePattern` | not set | | The pattern of the parts. |
| `sortingAttribute`, `sortingOrder` | `Name`, `Ascending` | | The order of the merge. Files with the same value are ordered by name. |
| `writeMode` | `Overwrite` | | `Overwrite` or `Append`. |
| `atomicWrite` | true | | See the shared fields. |
| `fileFilterType` and the filter fields | `ant` | | See the shared fields. |

Result: `success`, and `detail` with `numberOfMergedFiles` and `totalWrittenBytes`.

### splitFile

Splits a file into parts.

| Parameter | Default | Unit | Meaning |
| --- | --- | --- | --- |
| `sourceFilePath` | none, required | | The file to split. |
| `targetDirectory` | none, required | | The folder for the parts. |
| `splitMode` | `Chunk Size` | | `Chunk Size`, `Line Count` or `XPATH Expression`. |
| `chunkSize` | not set | bytes | The size of a part. A value that is not a positive number fails with 700107. The parts hold exactly the bytes of the input. |
| `lineCount` | not set | count | The lines per part. |
| `xpathExpression` | not set | | The XPath that splits an XML file. |
| `atomicWrite` | true | | See the shared fields. |

Result: `success` and the number of parts, `numberOfSplits`.

### compress

Compresses a file or a folder into a zip file.

| Parameter | Default | Unit | Meaning |
| --- | --- | --- | --- |
| `sourceDirectoryPath` | none, required | | The file or the folder. |
| `targetFilePath` | none, required | | The zip file. |
| `includeSubDirectories` | true | | With true sub folders go in too. |
| `subDirectoryMaxDepth` | no limit | count | The depth of sub folders. |
| `atomicWrite` | true | | See the shared fields. |
| `fileFilterType` and the filter fields | `ant` | | See the shared fields. |

Result: `success` and `NumberOfFilesAdded`.

### unzip

Extracts a zip file into a folder.

| Parameter | Default | Unit | Meaning |
| --- | --- | --- | --- |
| `sourceFilePath` | none, required | | The zip file. |
| `targetDirectory` | none, required | | The folder. |
| `fileNameEncoding` | `UTF-8` | | The charset of the names inside the zip. |
| `includeFileNames` | false | | With true the result lists the extracted files. |
| `atomicWrite` | true | | See the shared fields. |

Result: `success`, and the names of the files with `includeFileNames` true. A cut archive fails the operation.

### exploreZipFile

Lists the content of a zip file.

| Parameter | Default | Unit | Meaning |
| --- | --- | --- | --- |
| `zipFilePath` | none, required | | The zip file. |
| `fileNameEncoding` | `UTF-8` | | The charset of the names inside the zip. |

Result: `success` and `zipFileContent`.

### createDirectory

| Parameter | Default | Unit | Meaning |
| --- | --- | --- | --- |
| `directoryPath` | none, required | | The folder to create. |
| `autoCreate` | false | | With true missing parent folders are created. |
| `permissions` | not set, the designer sets `755` | | The permission of the new folder, in octal. |

Result: `success`.

### checkExist

| Parameter | Default | Unit | Meaning |
| --- | --- | --- | --- |
| `path` | none, required | | The file or the folder. |

Result: `success` and `fileExists`.

## Errors

A failed operation sets `ERROR_CODE` and `ERROR_MESSAGE` on the message, and the result has `success` false and `error` with `code`, `message` and `detail`.

| Outcome | `ERROR_CODE` | `ERROR_MESSAGE` | Retried | Breaker |
| --- | --- | --- | --- | --- |
| Transport error or timeout | 700101 | `FILE:CONNECTION_ERROR` | by the retry rule | failure, after the retry |
| Source missing | 700102 | `FILE:ILLEGAL_PATH` | no | success |
| Target exists and may not be replaced | 700103 | `FILE:FILE_ALREADY_EXISTS` | no | success |
| Access denied | 700105 | `FILE:ACCESS_DENIED` | no | success |
| Lock busy after the wait | 700106 | `FILE:FILE_LOCKING_ERROR` | no | success |
| Bad parameter | 700107 | `FILE:INVALID_CONFIGURATION` | no | not counted |
| Any other application error: a source that is not stable, a busy file, a refusal of the server, a content that can not be read | 700108 | `FILE:OPERATION_ERROR` | no | success |
| Breaker open | 700109 | `FILE:CONNECTION_SUSPENDED` | no | not counted |
| No free connection within `maxWaitTime` | 700110 | `FILE:POOL_BUSY` | no | not counted |
| A delete, move, rename or `Create New` commit that may have worked, and a retry could not settle it | 700111 | `FILE:OUTCOME_UNCLEAR` | the looks were the retry | failure, or success when the looks reached the server |

700104 `FILE:RETRY_EXHAUSTED` is no longer produced. A flow that tests for it must change.

What 700111 means for each operation. After a lost reply of a delete, the source gone is a success, and a file under the name is 700111 with nothing deleted. After a lost reply of a rename or the rename of a move, the source gone and a complete target is a success with `inferred` true, and a file under the source name is 700111 with nothing moved. After a lost reply of the source delete of a move, the source gone is a success, and a file under the source name is 700111 with `targetComplete` true. A folder operation applies the rule to each file, lists an unclear file in `filesLeft` with the reason `UNCLEAR`, and ends with 700111. A result with 700111 never claims that a file was deleted or moved when the looks did not show it.
