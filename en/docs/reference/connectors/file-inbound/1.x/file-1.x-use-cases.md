# Use cases

Each use case page shows one flow shape and what you need to build it, with complete artifacts. Pick the page that matches the flow you are building. The [what is new page]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-what-is-new/) gives the overview.

| Use case | What you get |
| --- | --- |
| [1 An SFTP server that stops answering]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-use-case-sftp-stops-answering/) | every call ends within its time limit, the next call opens a new connection, no restart |
| [2 A target server that is down for some minutes]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-use-case-target-server-down/) | a circuit breaker with a trial per connection, calls refused at once while it is open, the flows on other connections go on |
| [3 Throughput with workers]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-use-case-workers-throughput/) | the files of a poll processed at the same time by a pool of workers |
| [4 Several nodes on one folder]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-use-case-several-nodes/) | a lock next to each file, so two nodes do not take one file, and one poller in a cluster |
| [5 A move after processing on a strict SFTP server]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-use-case-strict-sftp-move/) | the move works where the server answers a generic failure for a name that does not exist |
| [6 One file to several targets]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-use-case-several-targets/) | the other targets written and the source file kept when one target fails |
| [7 A poller that hangs with no error]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-use-case-hanging-poller/) | the endpoint shows DOWN, and it comes back on its own |
| [8 An SMB2 share over a long run]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-use-case-smb2-long-run/) | own SMB2 clients for each endpoint and each connection that close with it, flat counts of sessions, no open file after a write that timed out |
| [9 A share mounted as a local folder]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-use-case-mounted-share/) | every file opened on the mount closed again, a name taken again as soon as its earlier file is gone, a failed file moved whole outside the mount |
| [10 An SFTP server with its own settings]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-use-case-own-sftp-settings/) | the timeouts, the SSH algorithm lists and the file name charset of that server, per endpoint and per connection |
| [11 A connection change with no restart]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-use-case-connection-change/) | a redeploy with new connection values, no restart of the server |
| [12 Large files with flat memory]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-use-case-large-files/) | a streamed file and an append that do not grow the memory with the file size |
| [13 Observability]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-use-case-observability/) | what an operator reads in the log, in Prometheus and in the management API, and what to alert on |

Pages 1 to 12 also show the parameters that matter, the log lines, the health words and the result measured on our test bench.

## Where to go next

The [quick start]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-quick-start/) builds a first flow on local folders. The [how to guides]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-how-to-guides/) give one task each, with numbered steps and complete artifacts. The [what is new page]({{base_path}}/reference/connectors/file-inbound/1.x/file-1.x-what-is-new/) says what changed against the VFS transport.
