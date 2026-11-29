# A poller that hangs with no error

A poller stopped and logged nothing. The monitoring saw no error, and the files piled up in the folder until someone looked. Now the endpoint finds such a stop by itself and reports it.

<img src="{{base_path}}/assets/img/integrate/connectors/file/1.x/file-uc-hanging-poller.png" title="When a poll makes no progress for 180 s or 3 scan intervals, whichever is longer, the endpoint goes to DOWN with no error from the server, and in our run it showed DOWN 185 s after its last success." width="800" alt="When a poll makes no progress for 180 s or 3 scan intervals, whichever is longer, the endpoint goes to DOWN with no error from the server, and in our run it showed DOWN 185 s after its last success."/>

## The shape

Each endpoint keeps the time of its last successful poll. When a poll makes no progress for 180 s or for 3 scan intervals, whichever is longer, the health of the endpoint goes to DOWN. The rule needs no error from the server. The endpoint logs one ERROR line, and its Prometheus gauge shows it down.

The 180 s has no setting. On SFTP at the defaults a call that gets no answer ends after 120 s with an error, so a dead server is found before this rule. The rule finds what has no such limit, for example a flow that waits in the sequence, or a server call whose limit is set longer than the rule.

## The artifacts

These artifacts show the rule on a local folder. The sequence holds the flow for 240 s on a file whose name starts with `sleep`, as a flow that hangs. Remove the filter for a real flow.

The inbound endpoint. It polls every 5 s, deletes a processed file and moves a failed file to the failed folder.

```xml
<inboundEndpoint xmlns="http://ws.apache.org/ns/synapse" name="OrdersIn" sequence="ProcessOrder" onError="OrderFault" suspend="false" class="org.wso2.carbon.inbound.vfs.VFSConsumer">
    <parameters>
        <parameter name="interval">5000</parameter>
        <parameter name="sequential">true</parameter>
        <parameter name="transport.vfs.FileURI">file:///data/orders/in</parameter>
        <parameter name="transport.vfs.ContentType">application/octet-stream</parameter>
        <parameter name="transport.vfs.ActionAfterProcess">DELETE</parameter>
        <parameter name="transport.vfs.ActionAfterFailure">MOVE</parameter>
        <parameter name="transport.vfs.MoveAfterFailure">file:///data/orders/failed</parameter>
        <parameter name="transport.vfs.FailOnErrorCode">true</parameter>
    </parameters>
</inboundEndpoint>
```

| Parameter | Value | What it does |
| --- | --- | --- |
| `interval` | 5000 | The time between two polls, in ms. |
| `sequential` | true | One thread takes the files one after the other. This is the default. |
| `transport.vfs.FileURI` | `file:///data/orders/in` | The folder to poll. |
| `transport.vfs.ContentType` | `application/octet-stream` | The content type that picks the message builder. With it the ending of the file name does not choose the builder. |
| `transport.vfs.ActionAfterProcess` | DELETE | After a good flow the file is deleted. This is the default. |
| `transport.vfs.ActionAfterFailure`, `transport.vfs.MoveAfterFailure` | MOVE, `file:///data/orders/failed` | After a failed flow the file moves to the failed folder. The default is DELETE, and it removes a failed file. |
| `transport.vfs.FailOnErrorCode` | true | A flow that ends with an error code on the message fails the file, also when the fault sequence handled the fault. The default is false. |

Create the folders `in` and `failed` first. A move into a folder that does not exist fails, because `transport.vfs.CreateFolder` is false by default.

The sequence. It logs the name of each file, and holds the flow on a file whose name starts with `sleep`.

```xml
<sequence xmlns="http://ws.apache.org/ns/synapse" name="ProcessOrder">
    <log level="custom">
        <property name="order" expression="get-property('transport','FILE_NAME')"/>
    </log>
    <filter source="get-property('transport','FILE_NAME')" regex="sleep.*">
        <then>
            <script language="js">java.lang.Thread.sleep(240000);</script>
            <log level="custom">
                <property name="hold" value="ended"/>
            </log>
        </then>
    </filter>
    <drop/>
</sequence>
```

The fault sequence. It logs the name of the file and the error.

```xml
<sequence xmlns="http://ws.apache.org/ns/synapse" name="OrderFault">
    <log level="custom">
        <property name="orderFailed" expression="get-property('transport','FILE_NAME')"/>
        <property name="ERROR_CODE" expression="get-property('ERROR_CODE')"/>
        <property name="ERROR_MESSAGE" expression="get-property('ERROR_MESSAGE')"/>
    </log>
    <drop/>
</sequence>
```

To see the rule, put a file `order-1.txt` into the folder, and after it a file `sleep-1.txt`. The first file passes. The second file holds the poll.

## The parameters that matter

| Parameter | Default | Use |
| --- | --- | --- |
| `interval` | none | 5000 ms here. The rule waits the larger of 180 s and 3 intervals, so 180 s here. With an interval of 120000 ms it waits 360 s |
| `sequential` | true | true here, as in our run. One thread takes the files one after the other, so a flow that hangs holds the poll |
| `transport.vfs.SFTPSessionTimeout` | 30000 | ms. A request that gets no reply ends after this time times the keep alive count plus 1, so after 120 s at the defaults. Our second run set 300 s, so that a listing could hang longer than the rule |

## The log lines

Each file logs one line of the sequence, `order = order-1.txt` and `order = sleep-1.txt`. When the rule fires, the endpoint logs `[inbound:OrdersIn] Health changed to DOWN.` as an ERROR. The line carries the whole health block with the time of the last success. In our run no ERROR came before it, and the last error in the block was empty, `lastError={}`.

When the held flow ends, the sequence logs `hold = ended`. The change back to OK is logged at DEBUG only.

## The health words

While the poll hangs, the endpoint shows DOWN, status word `failed`. The gauge `wso2_integration_service_up` of the endpoint is 0. With the update level of WSO2 Integrator: MI 4.6.0 that carries this work, the call `GET /management/inbound-endpoints?inboundEndpointName=OrdersIn` of the management API returns the status word and the health block with the state DOWN, the gauge `wso2_integration_file_state` with the label `state` DOWN is 1, and `wso2_integration_file_last_success_seconds` keeps the time of the last success. In our run the endpoint went back to OK when the held flow ended. The health is published every 10 s, so the log line and the gauge can show a change up to 10 s late.

## A slow flow looks the same

A flow that is slow but works shows the same health. When one file waits on a backend for longer than 180 s or 3 scan intervals, whichever is longer, and no byte is read from the source, the endpoint shows DOWN, logs the ERROR line, and the gauge is 0. A large file that streams stays OK, because each byte read from the source counts as progress. Nothing acts on the state. The file is not interrupted, no connection is closed, no second poll starts, and another node does not react. The limit has no parameter of its own. An `interval` above 60 s raises it, to 3 intervals.

A slow flow ends. Its file is then done or failed, and the state comes back to OK. A flow that hangs does not end, so the state stays DOWN. The time of the last success in the health block, and in the gauge `wso2_integration_file_last_success_seconds`, tells how long the endpoint has gone without a good poll. Compare it with the longest time that one file of the flow can take.

## Measured

At the defaults, with a flow that hung for 240 s, the endpoint showed DOWN 185 s after its last success. No error came before it. A listing that got no answer from the server showed DOWN after 185 s as well, although the session timeout of that endpoint was set to 300 s. The time of the last success stayed in the gauge. The [operations page]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-operations/) has the health states.

## Where to go next

The [observability page]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-use-case-observability/) reads every health word and gauge of an endpoint. The [how to guide on health and alerts]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-how-to-read-health-and-alerts/) sets an alert on the log line, on Prometheus and on the management API. The section on the bounds of the connection in the [file inbound reference]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-reference/) has the session timeout and the other limits of an endpoint. A server that stops answering is the case of [an SFTP server that stops answering]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-use-case-sftp-stops-answering/).
