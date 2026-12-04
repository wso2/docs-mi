# File flows with a message broker

Two flow shapes join a file share and a message broker. In the first, the file inbound reads a file and the flow publishes it to a queue. In the second, the inbound endpoint of the broker receives a message and the flow writes it with the file connector. This page gives each as a short flow, with the parameters that matter and what happens on a fault.

The examples use the Solace inbound endpoint and connector 2.x. For another broker, use the settings of its inbound endpoint that give the same behaviour. The [delivery guarantee page]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-delivery-guarantee/) states the guarantee, its conditions and every case where a file or a message can come twice.

## The rule for both directions

Run the publish or the file write as a blocking step, before the flow ends. Use the connector operations and blocking calls up to that step. Then the file inbound runs its action after process, and the broker inbound settles the message, on the real result of the step.

## File to queue

1. The file inbound takes a file under its lock and runs the sequence.
2. The sequence publishes the file and waits for the acknowledgement of the broker. With Solace that is `solace.publishMessage` with `deliveryMode` PERSISTENT, where `waitForAck` is true by default.
3. The sequence ends, and the inbound moves or deletes the file on that result.

A non blocking call before the publish lets the inbound move or delete the file before the publish is known, and a fault after it is not seen.

| Parameter | Value | Why |
| --- | --- | --- |
| `transport.vfs.ActionAfterFailure` | MOVE, with `transport.vfs.MoveAfterFailure` | the default is DELETE, which removes a file whose publish failed |
| `transport.vfs.FailOnErrorCode` | true, or a fault sequence that lets the fault pass | by default a fault that the fault sequence handled counts as success, and the file takes the action after process with nothing published |
| `applicationMessageId` of the publish | the stable id below | a consumer can find a repeat |

```xml
<inboundEndpoint name="OrdersOut" class="org.wso2.carbon.inbound.vfs.VFSConsumer" sequence="PublishOrder" onError="PublishFault" suspend="false">
    <parameters>
        <parameter name="transport.vfs.FileURI">sftp://user@files.example.com/orders/out</parameter>
        <parameter name="interval">1000</parameter>
        <parameter name="transport.vfs.ActionAfterProcess">MOVE</parameter>
        <parameter name="transport.vfs.MoveAfterProcess">sftp://user@files.example.com/orders/published</parameter>
        <parameter name="transport.vfs.ActionAfterFailure">MOVE</parameter>
        <parameter name="transport.vfs.MoveAfterFailure">sftp://user@files.example.com/orders/failed</parameter>
        <parameter name="transport.vfs.FailOnErrorCode">true</parameter>
    </parameters>
</inboundEndpoint>
```

What happens on a fault:

| Fault | What happens |
| --- | --- |
| The publish fails | The file takes the action after failure. Move it back to the source folder to publish it again. |
| The broker does not acknowledge in time | The message can be on the queue although the step failed. A file published again from the failed folder then comes twice. |
| The move or delete after a good publish fails | The endpoint writes a fail record next to the file on the share and tries the move or delete again with a growing wait. The file is not published again. |
| The node dies after the publish and before the move or delete | The file is taken again after the lock stale age and published again. |

The stable id. The flow sets the application message id from the transport headers `FILE_PATH`, `FILE_LENGTH` and `LAST_MODIFIED`, plus the host and the share:

```xml
<property name="fileId" expression="concat('files.example.com', get-property('transport', 'FILE_PATH'), ':', get-property('transport', 'FILE_LENGTH'), ':', get-property('transport', 'LAST_MODIFIED'))"/>
<solace.publishMessage configKey="SOLACE_CONN">
    <destinationType>QUEUE</destinationType>
    <destinationName>Q.orders</destinationName>
    <deliveryMode>PERSISTENT</deliveryMode>
    <applicationMessageId>{$ctx:fileId}</applicationMessageId>
    <responseVariable>published</responseVariable>
    <overwriteBody>false</overwriteBody>
</solace.publishMessage>
```

The id is a correlation value. It tells two deliveries apart only when the producer of the files never delivers two files with the same path, size and time, and the time has the precision of the protocol. A consumer that drops messages on this id owns that assumption.

## Queue to file

1. The broker inbound gives the message to the sequence. With Solace, `solace.autoAck` is false.
2. The sequence writes the file with a file connector operation.
3. On success the sequence acknowledges the message, with `solace.acknowledgeMessage`.
4. On an error the fault sequence reads `ERROR_CODE` of the connector and settles the message by the table below.

With the default `solace.autoAck` true, the message is acknowledged when the injection returns. A write that fails then loses the message.

Write each message under a name that stays the same when the broker sends the message again, for example from the property `solace.applicationMessageId`, with `writeMode` Overwrite, the default. Keep `enableLock` and `atomicWrite` on, both true by default. A repeat then replaces the file with the same content. An Append can repeat a line, so put a message id in the line, or write one file per message.

| `ERROR_CODE` | Meaning | Settle |
| --- | --- | --- |
| 700101 `FILE:CONNECTION_ERROR`, 700109 `FILE:CONNECTION_SUSPENDED`, 700106 `FILE:FILE_LOCKING_ERROR`, 700110 `FILE:POOL_BUSY` | the server failed, the breaker is open, the lock is busy, or no connection of the pool was free in time | nack FAILED. The pattern gives the retry |
| 700111 `FILE:OUTCOME_UNCLEAR`, or 700102 `FILE:ILLEGAL_PATH` on a move | the result is not known, or the source of the move is gone | check the target with `file.checkExist`. When the file is there and its name belongs to this message alone, acknowledge. Else end in an error path that an operator sees. When the check fails with a code of the first row, nack FAILED |
| any other code | an error that a retry can not fix | end in an error path that an operator sees, for example nack REJECTED, which reaches the dead message queue only when the queue has one and the message is DMQ eligible. Never nack FAILED |

A flow that goes asynchronous before the file step is outside both patterns. There `solace.settlementTimeout` must cover the time from that point to the settlement. In a blocking flow it plays no part.

## The two patterns

<img src="{{base_path}}/assets/img/integrate/connectors/file/1.x/file-broker-patterns.png" title="In pattern A the inbound retries a failed file step in place, in pattern B form a the broker sends the message again at once, and in form b the inbound waits its back off and rolls back before the broker sends the message again after its delay." width="800" alt="In pattern A the inbound retries a failed file step in place, in pattern B form a the broker sends the message again at once, and in form b the inbound waits its back off and rolls back before the broker sends the message again after its delay."/>

| | Pattern A, the default | Pattern B, form a | Pattern B, form b |
| --- | --- | --- | --- |
| Use it when | one queue feeds one target | one queue feeds several targets, and the others must keep flowing | one queue feeds several targets, and the order counts more than the flow of the others |
| Inbound parameters | `solace.autoAck` false | `solace.autoAck` false, `solace.maxRedeliveries` 0 | `solace.autoAck` false, `solace.transacted` true |
| On a failed file step | the inbound retries in place, 1 s to 60 s apart, with no limit | the inbound settles FAILED at once, and the broker sends the message again at once | the inbound waits its back off, 1 s doubling up to 60 s, rolls back, and the broker sends the message again after its delay |
| Order | kept | not kept | kept |
| A dead target | holds only its own queue | the others keep flowing, but slower while the failed messages cycle | the other messages of the queue wait behind the failed one |
| On the broker | nothing special | no delayed redelivery on the queue, and a dead message queue with DMQ eligible messages, or an unlimited redelivery count | delayed redelivery on the queue, and a dead message queue with DMQ eligible messages, or an unlimited redelivery count |

All three keep the default of one worker, `solace.concurrentConsumers` 1. The kept order of pattern A and form b needs it. Pattern A uses the other defaults of the Solace inbound endpoint as well, `solace.maxRedeliveries` `-1` and `solace.redelivery.initialDelay`, `solace.redelivery.progression` and `solace.redelivery.maxDelay` at 1000, 2.0 and 60000.

Pattern A:

```xml
<parameter name="solace.autoAck">false</parameter>
```

Pattern B form a:

```xml
<parameter name="solace.autoAck">false</parameter>
<parameter name="solace.maxRedeliveries">0</parameter>
```

Pattern B form b:

```xml
<parameter name="solace.autoAck">false</parameter>
<parameter name="solace.transacted">true</parameter>
```

The two forms of pattern B can not be mixed. The broker refuses a consumer with no transaction on a queue with delayed redelivery. For pattern B, size the redelivery count of the queue for the longest outage you plan for, or set it unlimited with an alert on the dead message queue. In form a each redelivery comes at once, so the count goes fast. Without a dead message queue the broker discards a message at its limit. The [Solace operations guide]({{base_path}}/reference/connectors/solace-connector/2.x/solace-2.x-operations-guide/) has the queue settings of a transacted queue.

While the breaker of the file connection is open, each retry fails at once with 700109 and does not wait for the time limit of the server. Under pattern B each such redelivery uses one count.

## When the file step runs twice

The file step can run again for one message: a later step fails after a good write, the acknowledgement is lost after a good write, or a drain ends during a write, `solace.drainTimeout` 30000 ms by default. Each case and its bound is on the [delivery guarantee page]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-delivery-guarantee/). With a stable name and Overwrite, a repeat leaves the same file.
