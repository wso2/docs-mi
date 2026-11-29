# Install and deploy the file inbound and the file connector

At the end of this guide both artifacts are in your project, and a CAR with one file inbound endpoint and one file connector connection runs on WSO2 Integrator: MI 4.6.0.

## Steps

1. Open the integration project in VS Code with the WSO2 Integrator: MI extension, or create one. Add both artifacts to the pom of the project. They are released together. One node runs one version of the file inbound and one version of the file connector, so use the same versions in every project that you deploy on a node.

    ```xml
    <dependency>
        <groupId>org.wso2.integration.inbound</groupId>
        <artifactId>mi-inbound-file</artifactId>
        <version>1.0.0</version>
        <type>zip</type>
    </dependency>
    <dependency>
        <groupId>org.wso2.integration.connector</groupId>
        <artifactId>mi-connector-file</artifactId>
        <version>7.0.0</version>
        <type>zip</type>
    </dependency>
    ```

2. Create the connection of the connector, a local entry. This one writes to the local disk. The paths of its operations are relative to `workingDir`.

    ```xml
    <localEntry xmlns="http://ws.apache.org/ns/synapse" key="ordersOut">
        <file.init>
            <connectionType>LOCAL</connectionType>
            <name>ordersOut</name>
            <workingDir>/data/orders</workingDir>
        </file.init>
    </localEntry>
    ```

    | Field | Value | What it does |
    | --- | --- | --- |
    | `name` | ordersOut | A unique name for the connection. It shows in the log line of the pool and in the health. |
    | `connectionType` | LOCAL | The connection works on the local disk of the server. |
    | `workingDir` | `/data/orders` | The folder that the paths of the operations are relative to. |

3. Create the sequence that writes each file to the folder `out` through the connection, and the fault sequence that logs the error. The result of the write goes to the variable `written`, and the body stays as it was.

    ```xml
    <sequence xmlns="http://ws.apache.org/ns/synapse" name="ordersFlow">
        <log level="custom">
            <property name="orders" value="file received"/>
            <property name="file" expression="get-property('transport','FILE_NAME')"/>
        </log>
        <property name="target" expression="concat('/out/', get-property('transport','FILE_NAME'))"/>
        <file.write configKey="ordersOut">
            <filePath>{$ctx:target}</filePath>
            <mimeType>Automatic</mimeType>
            <writeMode>Overwrite</writeMode>
            <responseVariable>written</responseVariable>
            <overwriteBody>false</overwriteBody>
        </file.write>
        <log level="custom">
            <property name="orders" value="file written"/>
            <property name="file" expression="get-property('transport','FILE_NAME')"/>
        </log>
        <drop/>
    </sequence>
    ```

    | Field of the write | Value | What it does |
    | --- | --- | --- |
    | `configKey` | ordersOut | The connection to write through, the key of its local entry. |
    | `filePath` | `{$ctx:target}` | The file to write, relative to `workingDir`. The property `target` holds `/out/` with the name of the source file. |
    | `mimeType` | Automatic | The type that picks the formatter of the body write. With Automatic, the default, the message type decides. |
    | `writeMode` | Overwrite | A target of the same name is replaced. |
    | `responseVariable` | written | The variable that gets the result of the write. |
    | `overwriteBody` | false | The result does not replace the body, so the body stays on the message. The body is then held whole in memory. |

    ```xml
    <sequence xmlns="http://ws.apache.org/ns/synapse" name="ordersFault">
        <log level="custom">
            <property name="orders" value="flow failed"/>
            <property name="file" expression="get-property('transport','FILE_NAME')"/>
            <property name="ERROR_CODE" expression="get-property('ERROR_CODE')"/>
            <property name="ERROR_MESSAGE" expression="get-property('ERROR_MESSAGE')"/>
        </log>
        <drop/>
    </sequence>
    ```

4. Create the inbound endpoint. The class names the file inbound. An endpoint with `protocol="file"` is the inbound that is built into the server, not this one. With `transport.vfs.FailOnErrorCode` true a file whose write failed goes to the failure folder, also when the fault sequence handled the fault.

    ```xml
    <inboundEndpoint xmlns="http://ws.apache.org/ns/synapse" name="ordersIn" sequence="ordersFlow" onError="ordersFault" suspend="false" class="org.wso2.carbon.inbound.vfs.VFSConsumer">
        <parameters>
            <parameter name="interval">5000</parameter>
            <parameter name="transport.vfs.FileURI">file:///data/orders/in</parameter>
            <parameter name="transport.vfs.FileNamePattern">.*\.csv</parameter>
            <parameter name="transport.vfs.ContentType">application/octet-stream</parameter>
            <parameter name="transport.vfs.ActionAfterProcess">MOVE</parameter>
            <parameter name="transport.vfs.MoveAfterProcess">file:///data/orders/done</parameter>
            <parameter name="transport.vfs.ActionAfterFailure">MOVE</parameter>
            <parameter name="transport.vfs.MoveAfterFailure">file:///data/orders/failed</parameter>
            <parameter name="transport.vfs.FailOnErrorCode">true</parameter>
        </parameters>
    </inboundEndpoint>
    ```

    | Parameter | Value | What it does |
    | --- | --- | --- |
    | `interval` | 5000 | The time between two polls, in ms. |
    | `transport.vfs.FileURI` | `file:///data/orders/in` | The folder to poll. |
    | `transport.vfs.FileNamePattern` | `.*\.csv` | A regular expression that a file name must match. Only a name that ends in `.csv` is taken. |
    | `transport.vfs.ContentType` | `application/octet-stream` | The content type that picks the message builder. The file is taken as binary content, and a write of the body writes the same bytes. |
    | `transport.vfs.ActionAfterProcess` | MOVE | After a good flow the file moves. The default is DELETE. |
    | `transport.vfs.MoveAfterProcess` | `file:///data/orders/done` | The folder for the move after a good flow. |
    | `transport.vfs.ActionAfterFailure` | MOVE | After a failed flow the file moves. The default is DELETE, and it removes a failed file. |
    | `transport.vfs.MoveAfterFailure` | `file:///data/orders/failed` | The folder for the move after a failed flow. |
    | `transport.vfs.FailOnErrorCode` | true | A flow that ends with `ERROR_CODE` on the message takes the action after failure, also when the fault sequence handled the fault. The default is false. |

5. Create the folders `/data/orders/in`, `/data/orders/done` and `/data/orders/failed`. A move into a folder that does not exist fails, because `transport.vfs.CreateFolder` is false by default. The write creates the folder `out` when it is missing.
6. Build the CAR and deploy it in your WSO2 Integrator: MI, as any other CAR.

## Verify

The log shows both artifacts as libraries of the CAR, then the endpoint. The lines start as shown.

```
Synapse Library named '{org.wso2.integration.inbound}fileInbound' has been deployed
Synapse Library named '{org.wso2.carbon.connector}file' has been deployed
Starting the inbound endpoint [ordersIn]
Inbound Endpoint named 'ordersIn' has been deployed
```

When another CAR on the node already carries the same libraries, the two library lines read `is deployed already` in place of `has been deployed`.

Save a file `a.csv` in `/data/orders/in`. The sequence logs `orders = file received, file = a.csv`. The connection logs `Creating connection pool for ordersOut` when the first write uses it, not at deploy. The file is then in `/data/orders/out`, and the source is in `/data/orders/done`.

The call `GET /management/inbound-endpoints?inboundEndpointName=ordersIn` of the management API shows the endpoint with its status word. On the update level of WSO2 Integrator: MI 4.6.0 that carries this work the answer has the health block, and the status word is `paused` until the endpoint starts its first poll on this node and `active` after a good poll. Below that update level the answer has no health block and the status word is `active` from the deploy, so it says nothing about a poll. The call needs the token of the login resource of the management API.

## Undo

Remove the CAR from the server. The endpoint waits up to `transport.vfs.StopTimeout`, 60 s by default, for the files in work, and then closes its connections. The files in `out`, `done` and `failed` stay.

## Where to go next

The [quick start]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-quick-start/) builds the same kind of flow step by step and makes it fail on purpose. The [file inbound reference]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-reference/) has every parameter of the endpoint, and the [file connector reference]({{base_path}}/reference/connectors/file-connector/7.x/file-connector-config/) every field of the connection and of the write. The [use cases]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-use-cases/) show one flow shape each with its artifacts, and the [observability page]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-use-case-observability/) reads the health of the endpoint and the connection.
