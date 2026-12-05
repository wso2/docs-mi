# Configure a Cluster

At the end of this guide two or more nodes of WSO2 Micro Integrator run the same suspending message store, a request parks on one node, and its callback is taken on any node.

<a href="{{base_path}}/assets/img/reference/suspending-message-store/suspend-store-cluster.png"><img src="{{base_path}}/assets/img/reference/suspending-message-store/suspend-store-cluster.png" title="The callback reaches node 2, node 2 writes one entry to the shared table, node 1 polls the table, deletes the entry and continues its flow" width="800" alt="The callback reaches node 2, node 2 writes one entry to the shared table, node 1 polls the table, deletes the entry and continues its flow"/></a>

The nodes do not have to be clustered. They share only the database of the store.

## Steps

1. Create the table once and add the datasource and the section `[suspend_store]` to `<MI_HOME>/conf/deployment.toml` on every node. [Set up the table and the datasource]({{base_path}}/reference/synapse-properties/message-stores/suspending-message-store/suspending-msg-store-how-to-set-up-database/) has the steps.

    ```toml
    [[datasource]]
    id = "SUSPEND_STORE_DB"
    url = "jdbc:mysql://<DB_HOST>:3306/<DB_NAME>?rewriteBatchedStatements=true"
    username = "<DB_USER>"
    password = "<DB_PASSWORD>"
    driver = "com.mysql.cj.jdbc.Driver"
    pool_options.maxActive = 50
    pool_options.maxWait = 60000
    pool_options.testOnBorrow = true

    [suspend_store]
    datasource = "SUSPEND_STORE_DB"
    ```

2. Give every node of one service the same `group_id`. Nodes see the callbacks of each other only inside one group. The default is `default`. Two services that share a database set different groups.

3. Keep `max_trigger_payload` the same on all nodes of a group, because a node sizes its reads from its own value.

4. Set `registry` to `database` in the store.

    ```xml
    <parameter name="registry">database</parameter>
    ```

5. Put the store and the flows that use it in one CAR, and deploy that CAR on every node.

6. On one machine the nodes need different ports. An untouched installation listens for HTTP on port 8290. On the second node set the offset to 11, it then listens on 8291.

    ```toml
    [server]
    hostname = "localhost"
    offset = 11
    ```

7. Start the nodes.

## Verify

Each node logs this line when it has found the table:

```text
Suspend store services registered in group [default], poll interval 200 ms, write wait 2000 ms
```

Each node logs one line for each store when the CAR is deployed. With the sample of the [quick start]({{base_path}}/reference/synapse-properties/message-stores/suspending-message-store/suspending-msg-store-quick-start/):

```text
Suspending store [PENDING_REQUESTS] initialised, registry database, timeout 30000 ms
```

Then send a request to one node and its callback to the other. [A callback that reaches another node]({{base_path}}/reference/synapse-properties/message-stores/suspending-message-store/suspending-msg-store-use-case-callback-on-another-node/#try-it-with-the-sample) has the two commands and the answers. The client gets status 200 with the payload of the callback, and the table is empty again after it:

```sql
SELECT COUNT(*) FROM SUSPEND_CALLBACK_TABLE;
-- 0
```

## What to keep in mind

1. A node that has the store with registry database and no `datasource` key refuses every suspend on that store, with an ERROR line that says that no datasource is configured for suspending stores.
2. The backend can send a callback to any node. A deployment that routes every callback to the node of its flow needs no table, and its stores can have registry none. With registry none on several nodes, a callback that reaches the wrong node is lost.
3. We tested the same key parked in two groups on one database. The callback was taken by the node of its own group, and the flow of the other group was not touched.
4. Inside one group an entry that names a store a node does not have is left to the nodes that have it. When no node has the store, the entry is removed after 10 minutes with a warning line and no sequence.
5. Take a node out of the load balancer before you stop it or redeploy the CAR on it, see [stop a node safely]({{base_path}}/reference/synapse-properties/message-stores/suspending-message-store/suspending-msg-store-how-to-stop-node/).

## Undo

Undeploy the CAR on every node. Flows that are parked at that moment end through the destroy sequence. Then take the section `[suspend_store]` and the datasource out of `deployment.toml`.
