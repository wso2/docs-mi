# How to guides

Each guide is one task with numbered steps, the complete artifacts, and what the log and the health show when the step worked. Every guide ends with how to verify and how to undo.

| Guide | Task |
| --- | --- |
| 1 | [Install the file inbound and the file connector in a project and deploy them]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-how-to-install-and-deploy/) |
| 2 | [Poll an SFTP, an FTP and an SMB2 folder, with a key, a password or the secure vault]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-how-to-poll-remote-folders/) |
| 3 | [Poll sub folders and keep the folder structure in the moves]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-how-to-poll-sub-folders/) |
| 4 | [Move processed and failed files, with date folders and the fail on error code switch]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-how-to-move-processed-and-failed/) |
| 5 | [Process files in parallel with workers and size the connector pool]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-how-to-process-in-parallel/) |
| 6 | [Write a file with the connector, as a new file, a replacement or an append, with the atomic write and the lock]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-how-to-write-with-connector/) |
| 7 | [Process a large file with streaming]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-how-to-stream-large-file/) |
| 8 | [Send one file to several targets]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-how-to-send-to-several-targets/) |
| 9 | [Run on two nodes, with the cluster coordination and without it]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-how-to-run-on-two-nodes/) |
| 10 | [Set the lock timing for long flows]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-how-to-set-lock-timing/) |
| 11 | [Set the timeouts of an endpoint and a connection]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-how-to-set-timeouts/) |
| 12 | [Handle a target outage with the breaker settings and the fault sequence]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-how-to-handle-target-outage/) |
| 13 | [Read the health and set alerts from the log, Prometheus and the management API]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-how-to-read-health-and-alerts/) |
| 14 | [Recover a file after a node death]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-how-to-recover-after-node-death/) |
| 15 | [Send files to a message broker and back]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-how-to-send-to-message-broker/) |
| 16 | [Migrate a VFS proxy service step by step]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-how-to-migrate-vfs-proxy/) |
| 17 | [Upgrade from the earlier file inbound and file connector]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-how-to-upgrade/) |

The guides assume the [quick start]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-quick-start/) worked on your server. Every parameter is in the [file inbound reference]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-reference/) and the [file connector reference]({{base_path}}/reference/connectors/file-connector/7.x/file-connector-config/).

## Where to go next

The [use cases]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-use-cases/) show one flow shape each, with its artifacts and its measured result. The [observability page]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-use-case-observability/) shows how to read the health of endpoints and connections. The [troubleshooting page]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-troubleshooting/) lists the known limits, each with what to do.
