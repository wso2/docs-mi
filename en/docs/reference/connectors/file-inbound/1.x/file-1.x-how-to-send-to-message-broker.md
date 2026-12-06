# Send files to a message broker and back

At the end of this guide a file dropped into a folder is published to a queue and moved, and each message of that queue is written back to a file and only then acknowledged.

The guide uses the Solace inbound endpoint and connector 2.x. Install the Solace inbound endpoint, the Solace connector and the Solace client first, as the [Solace install guide]({{base_path}}/reference/connectors/solace-connector/2.x/solace-2.x-how-to-install-and-deploy/) says. The rule of both flows is the same. The publish or the file write is a blocking step before the flow ends, so that the file inbound moves the file, and the broker inbound settles the message, on the real result of that step.

## Steps

### Step 1: Create the queue and the two connections

On the broker create the queue `Q.orders`. Pattern A of step 4 needs no redelivery setting on the queue. Create the folders `/data/orders/out`, `/data/orders/published` and `/data/orders/failed` on the SFTP server. The write of step 3 creates its own folder.

```xml
<localEntry xmlns="http://ws.apache.org/ns/synapse" key="SOLACE_CONN">
    <solace.init>
        <connectionType>SOLACE</connectionType>
        <name>SOLACE_CONN</name>
        <host>tcp://broker.example.com:55555</host>
        <vpnName>default</vpnName>
        <authenticationScheme>BASIC</authenticationScheme>
        <username>integration</username>
        <password>{wso2:vault-lookup('solace.password')}</password>
    </solace.init>
</localEntry>
```

| Field | Value | What it does |
| --- | --- | --- |
| `connectionType` | SOLACE | A connection of the Solace connector. |
| `name` | SOLACE_CONN | The name of the connection. |
| `host` | `tcp://broker.example.com:55555` | The broker, `tcps` for TLS. |
| `vpnName` | default | The Message VPN. |
| `authenticationScheme` | BASIC | The login with a user name and a password. |
| `username`, `password` | integration, a vault lookup | The client user name and its password. The password supports Secure Vault expressions. |

```xml
<localEntry xmlns="http://ws.apache.org/ns/synapse" key="ORDERS_SFTP">
    <file.init>
        <connectionType>SFTP</connectionType>
        <name>ORDERS_SFTP</name>
        <host>files.example.com</host>
        <port>22</port>
        <username>fileuser</username>
        <password>{wso2:vault-lookup('sftp_password')}</password>
        <userDirIsRoot>false</userDirIsRoot>
        <workingDir>/</workingDir>
    </file.init>
</localEntry>
```

| Field | Value | What it does |
| --- | --- | --- |
| `connectionType` | SFTP | The connection works on an SFTP server. |
| `name` | ORDERS_SFTP | A unique name for the connection. |
| `host`, `port` | `files.example.com`, 22 | The host name of the server and the port. |
| `username`, `password` | `fileuser`, a vault lookup | The user name and the password. |
| `userDirIsRoot` | false | A path is not relative to the home folder of the user. This is the default. |
| `workingDir` | `/` | The folder that the paths of the operations are relative to. |

Both passwords are vault lookups, so they are not in the CApp. Put each alias under `[secrets]` in `deployment.toml`, run `bin/ciphertool.sh -Dconfigure`, and restart the server before the deploy.

### Step 2: Create the file to queue flow

The sequence publishes the file and waits for the acknowledgement of the broker. `solace.publishMessage` with `deliveryMode` PERSISTENT does that, because `waitForAck` is true by default. The application message id comes from the transport headers `FILE_PATH`, `FILE_LENGTH` and `LAST_MODIFIED` and the host, so that a consumer can find a repeat.

```xml
<sequence xmlns="http://ws.apache.org/ns/synapse" name="PublishOrder">
    <property name="fileId" expression="concat('files.example.com', get-property('transport', 'FILE_PATH'), ':', get-property('transport', 'FILE_LENGTH'), ':', get-property('transport', 'LAST_MODIFIED'))"/>
    <solace.publishMessage configKey="SOLACE_CONN">
        <destinationType>QUEUE</destinationType>
        <destinationName>Q.orders</destinationName>
        <deliveryMode>PERSISTENT</deliveryMode>
        <dmqEligible>true</dmqEligible>
        <applicationMessageId>{$ctx:fileId}</applicationMessageId>
        <responseVariable>published</responseVariable>
        <overwriteBody>false</overwriteBody>
    </solace.publishMessage>
    <log level="custom">
        <property name="orders" value="published"/>
        <property name="file" expression="get-property('transport', 'FILE_NAME')"/>
    </log>
    <drop/>
</sequence>
```

| Field of the publish | Value | What it does |
| --- | --- | --- |
| `configKey` | SOLACE_CONN | The connection to publish through, the key of its local entry. |
| `destinationType`, `destinationName` | QUEUE, Q.orders | The message goes to the queue Q.orders. |
| `deliveryMode` | PERSISTENT | Guaranteed delivery. With it `waitForAck` is true by default, so the publish waits for the acknowledgement of the broker. |
| `dmqEligible` | true | A message that a consumer rejects reaches the dead message queue of the queue, when the queue has one. Without it the broker discards a rejected message. |
| `applicationMessageId` | `{$ctx:fileId}` | The application message id of the message, here the stable id of the file. |
| `responseVariable` | published | The variable that gets the result of the publish. The result carries `ackStatus`. |
| `overwriteBody` | false | The result does not replace the body. |

```xml
<sequence xmlns="http://ws.apache.org/ns/synapse" name="PublishFault">
    <log level="custom">
        <property name="orders" value="publish failed"/>
        <property name="file" expression="get-property('transport', 'FILE_NAME')"/>
        <property name="ERROR_CODE" expression="get-property('ERROR_CODE')"/>
        <property name="ERROR_MESSAGE" expression="get-property('ERROR_MESSAGE')"/>
    </log>
    <drop/>
</sequence>
```

```xml
<inboundEndpoint xmlns="http://ws.apache.org/ns/synapse" name="OrdersOut" class="org.wso2.carbon.inbound.vfs.VFSConsumer" sequence="PublishOrder" onError="PublishFault" suspend="false">
    <parameters>
        <parameter name="interval">1000</parameter>
        <parameter name="transport.vfs.FileURI">sftp://fileuser:{wso2:vault-lookup('sftp_password')}@files.example.com:22/data/orders/out</parameter>
        <parameter name="transport.vfs.ContentType">text/plain</parameter>
        <parameter name="transport.vfs.ActionAfterProcess">MOVE</parameter>
        <parameter name="transport.vfs.MoveAfterProcess">sftp://fileuser:{wso2:vault-lookup('sftp_password')}@files.example.com:22/data/orders/published</parameter>
        <parameter name="transport.vfs.ActionAfterFailure">MOVE</parameter>
        <parameter name="transport.vfs.MoveAfterFailure">sftp://fileuser:{wso2:vault-lookup('sftp_password')}@files.example.com:22/data/orders/failed</parameter>
        <parameter name="transport.vfs.FailOnErrorCode">true</parameter>
    </parameters>
</inboundEndpoint>
```

| Parameter | Value | What it does |
| --- | --- | --- |
| `interval` | 1000 | The time between two polls, in ms. |
| `transport.vfs.FileURI` | `/data/orders/out` on `files.example.com` | The folder to poll. |
| `transport.vfs.ContentType` | `text/plain` | The file is read as text. |
| `transport.vfs.ActionAfterProcess`, `transport.vfs.MoveAfterProcess` | MOVE, `published` | After a good flow the file moves to `published`. The default is DELETE. |
| `transport.vfs.ActionAfterFailure`, `transport.vfs.MoveAfterFailure` | MOVE, `failed` | After a failed flow the file moves to `failed`. The default is DELETE, and it removes a failed file. |
| `transport.vfs.FailOnErrorCode` | true | A flow that ends with an error code on the message fails the file, also when the fault sequence handled the fault. |

The address uses the vault alias `sftp_password` of the connection. A working endpoint logs no address at the default log level. A log line that holds the address, for example the WARN of a failed connect, shows `***` in place of the password. The user name is not masked, also when it comes from the vault. `transport.vfs.FailOnErrorCode` true makes a failed publish fail the file, so the file moves to the failed folder. Without it a fault that the fault sequence handled counts as success, and the file moves on with nothing published. The default of `transport.vfs.ActionAfterFailure` is DELETE, which removes a file whose publish failed.

### Step 3: Create the queue to file flow

The broker inbound runs with `solace.autoAck` false. With the default true the message is acknowledged when the injection returns, and a write that fails loses the message. The sequence appends one line per message and puts the message id in the line, because an append can repeat a line. Then it acknowledges.

```xml
<sequence xmlns="http://ws.apache.org/ns/synapse" name="WriteOrder">
    <property name="line" expression="concat(get-property('solace.applicationMessageId'), ' ', string($body))"/>
    <file.write configKey="ORDERS_SFTP">
        <filePath>/data/orders/received/orders.txt</filePath>
        <contentOrExpression>{$ctx:line}</contentOrExpression>
        <writeMode>Append</writeMode>
        <appendNewLine>true</appendNewLine>
        <responseVariable>written</responseVariable>
        <overwriteBody>false</overwriteBody>
    </file.write>
    <log level="custom">
        <property name="orders" value="written"/>
    </log>
    <solace.acknowledgeMessage>
        <responseVariable>acked</responseVariable>
        <overwriteBody>false</overwriteBody>
    </solace.acknowledgeMessage>
    <drop/>
</sequence>
```

| Field of the write | Value | What it does |
| --- | --- | --- |
| `configKey` | ORDERS_SFTP | The connection to write through, the key of its local entry. |
| `filePath` | `/data/orders/received/orders.txt` | The file to write. |
| `contentOrExpression` | `{$ctx:line}` | The content, here the message id and the body of the message. |
| `writeMode` | Append | The content is added to the end. A missing file is created. |
| `appendNewLine` | true | A line end is added after the content. |
| `responseVariable` | written | The variable that gets the result of the write. |
| `overwriteBody` | false | The result does not replace the body. |

| Field of the acknowledgement | Value | What it does |
| --- | --- | --- |
| `responseVariable` | acked | The variable that gets the response. It carries `mode` and `settled`. |
| `overwriteBody` | false | The response does not replace the body. |

The fault sequence reads `ERROR_CODE` of the connector. 700101, 700106, 700109 and 700110 mean that the server failed, the lock was busy, the breaker is open or no connection of the pool was free in time. The message is nacked FAILED, and the pattern gives the retry. Any other code is an error that a retry can not fix. The message is nacked REJECTED, and the log line names the error. A rejected message reaches the dead message queue only when the queue has one and the message is DMQ eligible. Otherwise the broker discards it. Give `Q.orders` a dead message queue and add `<dmqEligible>true</dmqEligible>` to the publish of step 2. An append gives no 700111, so two branches are enough here.

```xml
<sequence xmlns="http://ws.apache.org/ns/synapse" name="WriteFault">
    <log level="custom">
        <property name="orders" value="write failed"/>
        <property name="ERROR_CODE" expression="get-property('ERROR_CODE')"/>
        <property name="ERROR_MESSAGE" expression="get-property('ERROR_MESSAGE')"/>
    </log>
    <filter source="get-property('ERROR_CODE')" regex="^7001(01|06|09|10)$">
        <then>
            <solace.nackMessage>
                <outcomeType>FAILED</outcomeType>
                <responseVariable>nacked</responseVariable>
                <overwriteBody>false</overwriteBody>
            </solace.nackMessage>
        </then>
        <else>
            <solace.nackMessage>
                <outcomeType>REJECTED</outcomeType>
                <responseVariable>nacked</responseVariable>
                <overwriteBody>false</overwriteBody>
            </solace.nackMessage>
        </else>
    </filter>
    <drop/>
</sequence>
```

```xml
<inboundEndpoint xmlns="http://ws.apache.org/ns/synapse" name="OrdersQueueIn" class="org.wso2.carbon.inbound.solace.SolaceEventListener" sequence="WriteOrder" onError="WriteFault" suspend="false">
    <parameters>
        <parameter name="inbound.behavior">eventBased</parameter>
        <parameter name="sequential">true</parameter>
        <parameter name="coordination">true</parameter>
        <parameter name="solace.host">tcp://broker.example.com:55555</parameter>
        <parameter name="solace.vpnName">default</parameter>
        <parameter name="solace.authenticationScheme">BASIC</parameter>
        <parameter name="solace.username">integration</parameter>
        <parameter name="solace.password">{wso2:vault-lookup('solace.password')}</parameter>
        <parameter name="solace.destinationType">QUEUE</parameter>
        <parameter name="solace.destinationName">Q.orders</parameter>
        <parameter name="solace.contentType">text/plain</parameter>
        <parameter name="solace.autoAck">false</parameter>
    </parameters>
</inboundEndpoint>
```

| Parameter | Value | What it does |
| --- | --- | --- |
| `inbound.behavior` | eventBased | The mode of the Solace inbound endpoint. Keep `eventBased`. |
| `sequential` | true | One message after the other. It is forced to true when `solace.autoAck` is false. |
| `coordination` | true | One node consumes at a time in a cluster. |
| `solace.host` | `tcp://broker.example.com:55555` | The broker. |
| `solace.vpnName` | default | The Message VPN. |
| `solace.authenticationScheme` | BASIC | The login with a user name and a password. |
| `solace.username`, `solace.password` | integration, a vault lookup | The client user name and its password. |
| `solace.destinationType`, `solace.destinationName` | QUEUE, Q.orders | The queue to consume. |
| `solace.contentType` | `text/plain` | The content type the body is read with. It wins over the type the message declares. |
| `solace.autoAck` | false | The sequence settles each message. The default true acknowledges when the injection returns. |

### Step 4: Choose the pattern

The endpoint above is pattern A. It keeps the other defaults of the Solace inbound endpoint. A failed write is retried in place after a wait of 1 s that doubles up to 60 s, with no limit, and the order is kept. Pattern B suits one queue that feeds several targets. Change only the parameters of the broker inbound.

| Pattern | Parameters of the broker inbound | On a failed write | Order |
| --- | --- | --- | --- |
| A, the default | `solace.autoAck` false | the inbound retries in place | kept |
| B, form a | `solace.autoAck` false, `solace.maxRedeliveries` 0 | the inbound settles FAILED at once, and the broker sends the message again at once | not kept |
| B, form b | `solace.autoAck` false, `solace.transacted` true | the inbound waits its back off and rolls back, and the broker sends the message again after its delay | kept |

All three keep one worker, `solace.concurrentConsumers` 1. Form a needs a queue with no delayed redelivery, form b a queue with delayed redelivery. Both need a dead message queue with DMQ eligible messages, or an unlimited redelivery count. The two forms can not be mixed.

To switch `OrdersQueueIn` to form a, add the parameter `solace.maxRedeliveries` with the value 0 after `solace.autoAck` and deploy the endpoint again. For form b, add `solace.transacted` with the value true in the same place, on a queue with delayed redelivery.

### Step 5: Deploy and send a file

Deploy the CApp. Put a file `order-1001.txt` with the text `order-1001` into `/data/orders/out`.

## Verify

The log shows the publish and then the write.

```
{inboundendpoint:OrdersOut} orders = published, file = order-1001.txt
```

```
orders = written
```

The file is in `/data/orders/published`. `/data/orders/received/orders.txt` has one line that starts with the application message id and ends with `order-1001`. The queue `Q.orders` is empty.

## Undo

Remove the CApp from the server. Messages left on `Q.orders` stay on the broker until you purge the queue. The files and the lines that the flows wrote stay where they are. Delete the queue and the folders when you do not need them, and remove the two aliases from `[secrets]`.

## Where to go next

The [page on file flows with a message broker]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-flows-with-message-broker/) has what happens on each fault and the limits of the stable id. The [delivery guarantee page]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-delivery-guarantee/) lists every case where a file or a message can come twice. The [file inbound reference]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-reference/) has the parameters of the file inbound in its section Actions after processing, and the [file connector reference]({{base_path}}/reference/connectors/file-connector/7.x/file-connector-config/) has the write operation and the error codes.
