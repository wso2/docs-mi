# Set up the FHIR Repository Connector

Before you use the FHIR Repository connector operations, configure the server URL in the `deployment.toml` file and initialize the connector in your integration.

## Configure the FHIR server URL

Configure the `base_url` parameter in the `<MI_HOME>/conf/deployment.toml` file to point to the external-facing URL of the FHIR server that you are building with WSO2 Integrator: MI. When URL rewriting is enabled, the connector uses this value to replace the references to the FHIR repository URL in the responses.

```toml
[healthcare.fhir]
base_url = "https://my-fhir-server.com"
```

Configure this parameter to a meaningful value even if you do not need URL rewriting. It does not have to be a valid domain if you do not plan to mask the FHIR repository URL references in the responses.

## Initialize the connector

Add the `<fhirrepository.init>` element to your configuration before you carry out any other FHIR Repository connector operation. The `init` operation authenticates with the FHIR server using OAuth 2.0 and grants access to the FHIR repository.

The `init` operation supports the following parameters.

<table>
    <tr>
        <th>Parameter Name</th>
        <th>Description</th>
        <th>Required</th>
    </tr>
    <tr>
        <td><code>repositoryType</code></td>
        <td>The type of the FHIR repository. Use <code>Azure</code> for the Azure FHIR repository and <code>Other</code> for any other FHIR repository. The value must match one of these values exactly.</td>
        <td>Yes</td>
    </tr>
    <tr>
        <td><code>base</code></td>
        <td>The FHIR service root URL of the FHIR repository.</td>
        <td>Yes</td>
    </tr>
    <tr>
        <td><code>clientId</code></td>
        <td>The client ID of the registered application.</td>
        <td>Required if <code>accessToken</code> is not given.</td>
    </tr>
    <tr>
        <td><code>clientSecret</code></td>
        <td>The client secret of the registered application.</td>
        <td>Required if <code>accessToken</code> is not given.</td>
    </tr>
    <tr>
        <td><code>tokenEndpoint</code></td>
        <td>The token endpoint of the FHIR server.</td>
        <td>Required if <code>accessToken</code> is not given.</td>
    </tr>
    <tr>
        <td><code>accessToken</code></td>
        <td>The access token to use when <code>clientId</code>, <code>clientSecret</code>, and <code>tokenEndpoint</code> are not given.</td>
        <td>No</td>
    </tr>
</table>

You need to provide either `repositoryType`, `base`, `clientId`, `clientSecret`, and `tokenEndpoint`, or `repositoryType`, `base`, and `accessToken`.

### FHIR repository with an access token or with no security

If the FHIR server only requires an OAuth 2.0 access token, set the `accessToken` parameter to the token. If the FHIR server has no security, set the `accessToken` parameter to a dummy value.

```xml
<fhirrepository.init>
    <repositoryType>Other</repositoryType>
    <base>https://hapi.fhir.org/baseR5</base>
    <accessToken>notneeded</accessToken>
</fhirrepository.init>
```

### Azure FHIR repository

```xml
<fhirrepository.init>
    <repositoryType>Azure</repositoryType>
    <base>https://xxxxxxxxx.fhir.azurehealthcareapis.com</base>
    <clientId>xxxxxxxxx</clientId>
    <clientSecret>xxxxxxxxx</clientSecret>
    <tokenEndpoint>https://login.microsoftonline.com/xxxxxxxxx/oauth2/token</tokenEndpoint>
</fhirrepository.init>
```

### FHIR repository secured with OAuth 2.0

To connect to any other FHIR repository that is secured with OAuth 2.0, use the same configuration as for the Azure FHIR repository, and set `repositoryType` to `Other`.

### Configure the connection in the deployment.toml file

Instead of adding the parameter values to the `init` operation, you can configure them in the `deployment.toml` file. You still need to add the `init` operation to your configuration without parameters.

```xml
<fhirrepository.init/>
```

Add the parameter values under the `[healthcare.fhir.repository]` configuration header.

```toml
[healthcare.fhir.repository]
repositoryType = "<FHIR repository type>"
base = "<FHIR service root URL of the FHIR repository>"
clientId = "<client ID>"
clientSecret = "<client secret>"
tokenEndpoint = "<token endpoint>"
```

If you set a parameter in both places, the value in the `init` operation is used.

## Configure the message builder and formatter for the patch operation

If you plan to use the `patch` operation, add the following message formatter and message builder to the `deployment.toml` file.

```toml
[[custom_message_formatters]]
class = "org.apache.synapse.commons.json.JsonStreamFormatter"
content_type = "application/json-patch+json"

[[custom_message_builders]]
class = "org.apache.synapse.commons.json.JsonStreamBuilder"
content_type = "application/json-patch+json"
```

## What's next

* [FHIR Repository Connector Reference]({{base_path}}/reference/connectors/fhir-repository-connector/fhir-repository-connector-reference/)
* [Error Handling in the FHIR Repository Connector]({{base_path}}/reference/connectors/fhir-repository-connector/fhir-repository-connector-error-handling/)
