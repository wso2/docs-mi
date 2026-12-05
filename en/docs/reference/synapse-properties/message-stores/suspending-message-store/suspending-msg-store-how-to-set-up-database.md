# Set Up the Table and the Datasource

At the end of this guide a node of WSO2 Micro Integrator has found the shared table of the suspending message store and logs that its database side is on. More than one node needs this. One node with a store that has `registry` set to `none` does not.

## What the table is

More than one node needs one relational database that every node can reach. The nodes do not have to be clustered for it. They share only this database.

The table is one table, `SUSPEND_CALLBACK_TABLE`. It has the columns `ID`, `GROUP_ID`, `STORE_NAME`, `CORRELATION_KEY`, `CONTENT_TYPE`, `HEADERS`, `PAYLOAD` and `CREATED_AT`. The primary key is `ID`. There is no other index, and none must be added. Every read and every delete of the store goes by the `ID`. On Oracle the database itself adds one index for each of the two large text columns. That is expected.

The table holds one row for each callback that reached a node which does not hold its flow, from the moment it is written to the moment the node of the flow takes it. A parked flow has no row. The parked message is never in the database, it stays in the memory of its node. With no callback on its way the table is empty.

## Steps

1. Create a database and a user for the store. On MySQL:

    ```sql
    CREATE DATABASE <DB_NAME>;
    CREATE USER '<DB_USER>'@'%' IDENTIFIED BY '<DB_PASSWORD>';
    GRANT SELECT, INSERT, DELETE ON <DB_NAME>.* TO '<DB_USER>'@'%';
    ```

    The store runs only select, insert and delete on this table. It runs no update. On PostgreSQL the user also needs the right to use the sequence of the `ID` column.

2. Run the script for your database type once, as a user that can create tables.

    === "MySQL"
        ```sql
        CREATE TABLE IF NOT EXISTS SUSPEND_CALLBACK_TABLE (
          ID              BIGINT NOT NULL AUTO_INCREMENT,
          GROUP_ID        VARCHAR(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_bin NOT NULL,
          STORE_NAME      VARCHAR(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_bin NOT NULL,
          CORRELATION_KEY VARCHAR(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_bin NOT NULL,
          CONTENT_TYPE    VARCHAR(255) CHARACTER SET utf8mb4 NOT NULL,
          HEADERS         MEDIUMTEXT CHARACTER SET utf8mb4,
          PAYLOAD         MEDIUMTEXT CHARACTER SET utf8mb4,
          CREATED_AT      BIGINT NOT NULL,
          PRIMARY KEY (ID)
        ) ENGINE=InnoDB;
        ```
    === "PostgreSQL"
        ```sql
        CREATE TABLE IF NOT EXISTS SUSPEND_CALLBACK_TABLE (
          ID              BIGSERIAL NOT NULL,
          GROUP_ID        VARCHAR(255) COLLATE "C" NOT NULL,
          STORE_NAME      VARCHAR(255) COLLATE "C" NOT NULL,
          CORRELATION_KEY VARCHAR(255) COLLATE "C" NOT NULL,
          CONTENT_TYPE    VARCHAR(255) NOT NULL,
          HEADERS         TEXT,
          PAYLOAD         TEXT,
          CREATED_AT      BIGINT NOT NULL,
          PRIMARY KEY (ID)
        );
        ```
    === "SQL Server"
        ```sql
        IF NOT EXISTS (SELECT * FROM sys.objects WHERE object_id = OBJECT_ID(N'[dbo].[SUSPEND_CALLBACK_TABLE]') AND type in (N'U'))
        CREATE TABLE SUSPEND_CALLBACK_TABLE (
          ID              BIGINT IDENTITY (1,1) NOT NULL,
          GROUP_ID        VARCHAR(255) COLLATE Latin1_General_CS_AS NOT NULL,
          STORE_NAME      VARCHAR(255) COLLATE Latin1_General_CS_AS NOT NULL,
          CORRELATION_KEY VARCHAR(255) COLLATE Latin1_General_CS_AS NOT NULL,
          CONTENT_TYPE    VARCHAR(255) NOT NULL,
          HEADERS         NVARCHAR(MAX),
          PAYLOAD         NVARCHAR(MAX),
          CREATED_AT      BIGINT NOT NULL,
          PRIMARY KEY (ID)
        );
        ```
    === "Oracle"
        ```sql
        CREATE TABLE SUSPEND_CALLBACK_TABLE (
          ID              NUMBER(19) GENERATED ALWAYS AS IDENTITY (START WITH 1 INCREMENT BY 1) NOT NULL,
          GROUP_ID        VARCHAR2(255) NOT NULL,
          STORE_NAME      VARCHAR2(255) NOT NULL,
          CORRELATION_KEY VARCHAR2(255) NOT NULL,
          CONTENT_TYPE    VARCHAR2(255) NOT NULL,
          HEADERS         CLOB,
          PAYLOAD         CLOB,
          CREATED_AT      NUMBER(19) NOT NULL,
          PRIMARY KEY (ID)
        );
        ```
    === "Oracle RAC"
        ```sql
        CREATE TABLE SUSPEND_CALLBACK_TABLE (
          ID              NUMBER(19) GENERATED ALWAYS AS IDENTITY (START WITH 1 INCREMENT BY 1) NOT NULL,
          GROUP_ID        VARCHAR2(255) NOT NULL,
          STORE_NAME      VARCHAR2(255) NOT NULL,
          CORRELATION_KEY VARCHAR2(255) NOT NULL,
          CONTENT_TYPE    VARCHAR2(255) NOT NULL,
          HEADERS         CLOB,
          PAYLOAD         CLOB,
          CREATED_AT      NUMBER(19) NOT NULL,
          PRIMARY KEY (ID)
        );
        ```
    === "DB2"
        ```sql
        CREATE TABLE SUSPEND_CALLBACK_TABLE (
          ID              BIGINT NOT NULL GENERATED ALWAYS AS IDENTITY (START WITH 1, INCREMENT BY 1),
          GROUP_ID        VARCHAR(255) NOT NULL,
          STORE_NAME      VARCHAR(255) NOT NULL,
          CORRELATION_KEY VARCHAR(255) NOT NULL,
          CONTENT_TYPE    VARCHAR(255) NOT NULL,
          HEADERS         CLOB(16M),
          PAYLOAD         CLOB(16M),
          CREATED_AT      BIGINT NOT NULL,
          PRIMARY KEY (ID)
        );
        ```

3. Check the table. On MySQL:

    ```sql
    SHOW TABLES;
    -- SUSPEND_CALLBACK_TABLE
    SELECT COUNT(*) FROM SUSPEND_CALLBACK_TABLE;
    -- 0
    ```

4. Copy the JDBC driver of the database to `<MI_HOME>/lib`, as for any datasource.

5. Add a datasource and the section of the store to `<MI_HOME>/conf/deployment.toml`. Put your own values in the four placeholders, and your port in the URL when the database does not listen on 3306.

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

    The example is for MySQL. For another database use the URL and the driver class of that database, as the pages on setting up [PostgreSQL]({{base_path}}/install-and-setup/setup/databases/setting-up-postgresql/), [SQL Server]({{base_path}}/install-and-setup/setup/databases/setting-up-mssql/), [Oracle]({{base_path}}/install-and-setup/setup/databases/setting-up-oracle/) and [IBM DB2]({{base_path}}/install-and-setup/setup/databases/setting-up-ibm-db2/) show them. The key `datasource` of `[suspend_store]` names the id of the datasource. The other keys have defaults, see the [configuration reference]({{base_path}}/reference/synapse-properties/message-stores/suspending-message-store/suspending-msg-store-configuration-reference/#the-keys-in-deploymenttoml).

6. Start the node.

## Verify

When the database side is on, the node logs this line:

```text
Suspend store services registered in group [default], poll interval 200 ms, write wait 2000 ms
```

When the line is missing, look for a line that starts with `Suspend store table is missing or unreachable`. It names the cause. Check the URL, the user and that the script was run. The node tries again every 5 s by itself, and no restart is needed.

## What each script does at a second run

The MySQL, PostgreSQL and SQL Server scripts create the table only when it is missing. A second run ends with no error and changes nothing. The Oracle and DB2 scripts are a plain create. A second run ends with the error of the database that the name exists, `ORA-00955` on Oracle and `SQL0601N` on DB2, and changes nothing.

The Oracle RAC script has the same content as the Oracle script. We ran it on one Oracle database and not on a RAC.

## Unicode

The database must store Unicode, because a callback payload can hold any character.

| Database | What to do | What our test database had |
| --- | --- | --- |
| MySQL | nothing. The script sets `utf8mb4` on every text column itself, so the default character set of the schema does not matter | a schema with the default character set latin1 |
| PostgreSQL | create the database of the table so that it stores Unicode | the encoding `UTF8` |
| Oracle | create the database of the table so that it stores Unicode | the character set `AL32UTF8` |
| DB2 | create the database of the table so that it stores Unicode | the code set UTF 8 |
| SQL Server | nothing. The script uses `NVARCHAR(MAX)` for the headers and the payload | no setting of its own |

On each of the five databases a payload with characters of 4 bytes in UTF 8 came back equal.

## What the datasource needs

1. Finite waits. Set a maximum wait for a connection from the pool, and a connect timeout and a socket timeout of the driver. The example above sets the first and leaves the two timeouts of the driver out. Set them in the URL of the datasource, the way the driver of your database documents it. We did not test the URL with those two timeouts set.
2. On MySQL, `rewriteBatchedStatements=true` in the URL. The writer sends its inserts and its deletes as batches, and the MySQL driver sends a batch as one round trip only with this option.
3. Two connections for each node. The store takes at most two connections of the pool at a time, one for its writer and one for its poll. The pool options of the example are the ones our test nodes ran with. We did not test a smaller pool.

## The rights we tested

On MySQL we ran the sample with a database user that had only select, insert and delete, and everything worked. On the other databases the user of our tests also had the update right, so a user with only these three rights is not tested there.

## A database you already have

A cluster that already has a coordination database can keep the table in that same database. We tested that. Use a second datasource entry with its own id and the URL of the coordination database, so the store has a pool of its own. We did not test a `datasource` key that names `WSO2_COORDINATION_DB` itself, and we do not recommend it.

Do not give the datasource of the store the id `WSO2_COORDINATION_DB` on a node that is not clustered. That id turns cluster coordination on.

The rows are short lived. They do not have to survive a crash of the database. A database that is used only for this table can run with relaxed flush settings. That is advice for the deployment, the store does not depend on it. We did not test relaxed settings.

## The databases we tested

MySQL 8.0.46, PostgreSQL 16.13, SQL Server 2022, Oracle Free 23.26 and DB2 11.5.9. On PostgreSQL, SQL Server, Oracle and DB2 one test with 18 parts ran on two nodes: the script and a second run of it, resume on the same node and on another node, the timeout, a key of 255 characters, two keys that differ only in case, twenty callbacks at once, 1200 callbacks with no flow, payloads of 60 KiB, 1 MiB and the largest size, a payload with characters of 4 bytes, and a callback over the limit. PostgreSQL, SQL Server and DB2 passed all 18. Oracle passed 17, and the eighteenth is [the limit on the first insert after a database start]({{base_path}}/reference/synapse-properties/message-stores/suspending-message-store/suspending-msg-store-operations-guide/#oracle-the-first-insert-after-a-database-start-can-take-longer-than-the-write-wait).

## Undo

Take the section `[suspend_store]` and the datasource out of `deployment.toml` and start the node again. Without the `datasource` key the node opens no connection to any database for the store, writes no line that starts with `Suspend store`, and starts neither the writer nor the poll. Then only stores with registry none work on the node. The table can stay, nothing reads it then. It is empty when no callback is on its way.
