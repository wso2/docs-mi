# File connector 7.x example

File connector 7.0.0 works with files on the local disk and on an SFTP, FTP, FTPS or SMB2 server. This example builds the flow of the 6.x example with the defaults of 7.x, and adds a move. The last section lists what changed against the 6.x example.

## What you build

An API named `FileConnector` with the context `/fileConnector` and three resources.

- `/create` writes the content of the request to a file.
- `/read` checks that the file exists, and returns its content or a 404 reply.
- `/archive` moves the file into an archive folder that may not exist yet.

## Set up the integration project

Follow the steps in the [create integration project]({{base_path}}/develop/create-integration-project/) guide. Add the file connector to the project. In the pom it is this dependency.

```xml
<dependency>
    <groupId>org.wso2.integration.connector</groupId>
    <artifactId>mi-connector-file</artifactId>
    <version>7.0.0</version>
    <type>zip</type>
</dependency>
```

Create the API `FileConnector` with the context `/fileConnector`.

## The connection

Create a local file connection named `local_file_connection`. The source view shows the values of 7.x that matter for this example. They are the defaults, so you can leave them out.

```xml
<localEntry xmlns="http://ws.apache.org/ns/synapse" key="local_file_connection">
    <file.init>
        <connectionType>LOCAL</connectionType>
        <name>local_file_connection</name>
        <workingDir>/</workingDir>
        <maxActiveConnections>8</maxActiveConnections>
        <maxWaitTime>10000</maxWaitTime>
        <fileCacheEnabled>false</fileCacheEnabled>
        <useTempFolder>true</useTempFolder>
        <tempFolderName>.part</tempFolderName>
        <tempFileSuffix>.part</tempFileSuffix>
    </file.init>
</localEntry>
```

Each operation takes a connection from the pool of the connection, also for the local disk. The pool holds up to 8 connections. An operation waits at most 10 s for a free one, and then fails with 700110, `FILE:POOL_BUSY`. With `fileCacheEnabled` false the connector keeps no cache of file objects between operations.

## Create a file

Add a resource with the URI template `/create` and the method POST. The request carries `filePath`, where the file goes, and `inputContent`, what the file holds.

```json
{
    "filePath": "/home/user/test/doc/create.txt",
    "inputContent": "This is a test file"
}
```

??? note "Source view of the create resource"
    ```xml
    <resource methods="POST" uri-template="/create">
        <inSequence>
            <file.write configKey="local_file_connection">
                <filePath>{${payload.filePath}}</filePath>
                <contentOrExpression>${payload.inputContent}</contentOrExpression>
                <encoding>UTF-8</encoding>
                <mimeType>Automatic</mimeType>
                <compress>false</compress>
                <writeMode>Overwrite</writeMode>
                <enableStreaming>false</enableStreaming>
                <appendNewLine>false</appendNewLine>
                <enableLock>true</enableLock>
                <atomicWrite>true</atomicWrite>
                <updateLastModified>true</updateLastModified>
                <maxRetries>1</maxRetries>
                <diskShareAccessMask>MAXIMUM_ALLOWED</diskShareAccessMask>
                <responseVariable>file_write_1</responseVariable>
                <overwriteBody>true</overwriteBody>
            </file.write>
            <respond/>
        </inSequence>
        <faultSequence>
        </faultSequence>
    </resource>
    ```

What the write does with these values.

- `atomicWrite` is true. The content goes to a temporary file in the folder `.part` inside the target folder. When the content is complete, one rename makes it `create.txt`. A reader of the folder never sees a half written file. The empty folder `.part` stays.
- `enableLock` is true. The write takes a lock on the target for the rename, so two writers never commit the same file at the same moment.
- `maxRetries` is 1. A transport error that comes within 5 s is tried once more at once, on a fresh connection.
- `overwriteBody` is true, as the designer sets it for a new write. The result of the write replaces the body, and `respond` returns it. A write must name `overwriteBody`. A write with no value is refused. Set it to false when a later step needs the content. The body is then held whole in memory, so do not do that for a large file.
- `updateLastModified` is true. The write gives the file the time of its source, from `lastModified` or from the transport header `LAST_MODIFIED`. This API has neither, so the file keeps the time of the write.

## Read a file

Add a resource with the URI template `/read` and the method POST. The request carries `filePath`.

??? note "Source view of the read resource"
    ```xml
    <resource methods="POST" uri-template="/read">
        <inSequence>
            <file.checkExist configKey="local_file_connection">
                <path>{${payload.filePath}}</path>
                <maxRetries>1</maxRetries>
                <diskShareAccessMask>MAXIMUM_ALLOWED</diskShareAccessMask>
                <responseVariable>file_checkExist_1</responseVariable>
                <overwriteBody>false</overwriteBody>
            </file.checkExist>
            <filter xpath="${vars.file_checkExist_1.payload.fileExists}">
                <then>
                    <file.read configKey="local_file_connection">
                        <path>{${payload.filePath}}</path>
                        <readMode>Complete File</readMode>
                        <enableStreaming>false</enableStreaming>
                        <enableLock>false</enableLock>
                        <maxRetries>1</maxRetries>
                        <diskShareAccessMask>MAXIMUM_ALLOWED</diskShareAccessMask>
                        <responseVariable>file_read_1</responseVariable>
                        <overwriteBody>true</overwriteBody>
                    </file.read>
                </then>
                <else>
                    <payloadFactory media-type="json" template-type="default">
                        <format>{"message" : "File ${payload.filePath} does not exist."}</format>
                    </payloadFactory>
                    <property name="HTTP_SC" scope="axis2" type="STRING" value="404"/>
                </else>
            </filter>
            <respond/>
        </inSequence>
        <faultSequence>
        </faultSequence>
    </resource>
    ```

The read sets `overwriteBody` to true, so the content of the file becomes the body. The designer sets false for a new read. With `enableLock` false the read writes no lock of its own. The read names no `encoding`, so the charset of the content type decides, and `UTF-8` when the type names none.

## Move a file into an archive folder

Add a resource with the URI template `/archive` and the method POST. The request carries `filePath` and `archiveFolder`.

??? note "Source view of the archive resource"
    ```xml
    <resource methods="POST" uri-template="/archive">
        <inSequence>
            <file.move configKey="local_file_connection">
                <sourcePath>{${payload.filePath}}</sourcePath>
                <targetPath>{${payload.archiveFolder}}</targetPath>
                <createParentDirectories>true</createParentDirectories>
                <overwrite>false</overwrite>
                <maxRetries>1</maxRetries>
                <diskShareAccessMask>MAXIMUM_ALLOWED</diskShareAccessMask>
                <responseVariable>file_move_1</responseVariable>
                <overwriteBody>true</overwriteBody>
            </file.move>
            <respond/>
        </inSequence>
        <faultSequence>
        </faultSequence>
    </resource>
    ```

`targetPath` is a folder, and the file keeps its name. The designer sets `createParentDirectories` to false for a new move. A move into a folder that does not exist then fails with 700102, `FILE:ILLEGAL_PATH`. Set it to true when the archive folder, or a folder above it, may not exist yet. With `overwrite` false a file of the same name in the archive folder is not replaced.

## Deploy and test

To deploy and run the project, see the [build and run]({{base_path}}/develop/deploy-artifacts/#build-and-run) guide. Use a folder that exists on your machine in `filePath`.

Create the file.

```bash
curl -X POST http://localhost:8290/fileConnector/create \
  -H "Content-Type: application/json" \
  -d '{"filePath": "/home/user/test/doc/create.txt", "inputContent": "This is a test file"}'
```

The reply has `success` true and `writtenBytes`, the number of bytes written. The folder holds `create.txt` and the empty folder `.part`.

Read the file.

```bash
curl -X POST http://localhost:8290/fileConnector/read \
  -H "Content-Type: application/json" \
  -d '{"filePath": "/home/user/test/doc/create.txt"}'
```

The reply is the content of the file, `This is a test file`.

Move the file into a folder that does not exist yet.

```bash
curl -X POST http://localhost:8290/fileConnector/archive \
  -H "Content-Type: application/json" \
  -d '{"filePath": "/home/user/test/doc/create.txt", "archiveFolder": "/home/user/test/archive/2026/11"}'
```

The reply has `success` true. The move made the folders, and `create.txt` is in `/home/user/test/archive/2026/11`.

## Use an SFTP server

Only the connection changes. It keeps the key `local_file_connection`, so the operations stay as they are.

```xml
<localEntry xmlns="http://ws.apache.org/ns/synapse" key="local_file_connection">
    <file.init>
        <connectionType>SFTP</connectionType>
        <name>local_file_connection</name>
        <host>sftp.example.com</host>
        <port>22</port>
        <username>user</username>
        <password>{wso2:vault-lookup('sftp_password')}</password>
        <userDirIsRoot>false</userDirIsRoot>
        <workingDir>/</workingDir>
    </file.init>
</localEntry>
```

The password is a vault lookup, so it is not in the CApp. See [encrypting plain text]({{base_path}}/install-and-setup/setup/security/encrypting-plain-text/). The connection sends no SFTP timeouts by default. The session timeout is then 30 s, the keep alive count 3 and the connect timeout 30 s, so a dead connection is found after 120 s. A connection made with 6.x can carry `sftpSessionTimeout` 150000 and `sftpConnectionTimeout` 100000 as its own values. Remove them, or the connection keeps them.

## What changed against the 6.x example

| Setting | 6.x | 7.x |
| --- | --- | --- |
| `enableLock` on a write | false | true |
| `atomicWrite` on a write | not there, the write was in place | true, a temporary file and one rename |
| `maxRetries` | 0 | 1, one retry at once after a fast transport error |
| `retryDelay` | 0 | no effect, left out of the example |
| `maxWaitTime` of the connection | not set, a wait with no end | 10000 ms |
| The pool for a local connection | one shared handler, no limit | up to 8 connections |
| `fileCacheEnabled` | true | false |
| `timeBetweenSizeCheck` and `updateFilePermission` | 1000 and 644 in the example | not set |
| `createParentDirectories` on a move | true for a new move | false for a new move |
| SFTP session timeout | 150000 ms | not sent, 30 s |
| SFTP connect timeout | 100000 ms, never applied | not sent, 30 s |

## Where to go next

The [file connector reference]({{base_path}}/reference/connectors/file-connector/7.x/file-connector-config/) has every operation, field, result and error code. The [use case page]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-use-cases/) shows flows that use the connector with the file inbound.
