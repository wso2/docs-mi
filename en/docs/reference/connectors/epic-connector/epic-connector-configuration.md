# Set up the Epic Connector

Before you use the Epic connector operations, register an Epic app and initialize the connector in your integration.

## Prerequisites

You need an Epic account and an Epic app. To create an Epic app in the sandbox, see [Registering an app](https://fhir.epic.com/Documentation?docId=epiconfhirrequestprocess&section=devclient) in the Epic on FHIR documentation.

## Initialize the connector

Add the `<epicFhirR4.init>` element to your configuration before you carry out any other Epic operation. To authenticate with the Epic system, you need the client ID and the private key of your Epic app, as well as the base URL and the token endpoint of the Epic system.

```xml
<epicFhirR4.init>
    <base>https://fhir.epic.com/interconnect-fhir-oauth/api/FHIR/R4</base>
    <tokenEndpoint>https://fhir.epic.com/interconnect-fhir-oauth/oauth2/token</tokenEndpoint>
    <clientId>{$ctx:clientId}</clientId>
    <privateKey>{$ctx:privateKey}</privateKey>
</epicFhirR4.init>
```

The `init` operation supports the following parameters.

<table>
    <tr>
        <th>Parameter Name</th>
        <th>Description</th>
        <th>Required</th>
    </tr>
    <tr>
        <td><code>base</code></td>
        <td>The service root URL of the Epic FHIR API. For the sandbox, use <code>https://fhir.epic.com/interconnect-fhir-oauth/api/FHIR/R4</code>.</td>
        <td>Yes</td>
    </tr>
    <tr>
        <td><code>tokenEndpoint</code></td>
        <td>The OAuth 2.0 token endpoint of the Epic system. For the sandbox, use <code>https://fhir.epic.com/interconnect-fhir-oauth/oauth2/token</code>.</td>
        <td>No</td>
    </tr>
    <tr>
        <td><code>clientId</code></td>
        <td>The client ID of the Epic app.</td>
        <td>No</td>
    </tr>
    <tr>
        <td><code>privateKey</code></td>
        <td>The private key of the Epic app.</td>
        <td>No</td>
    </tr>
    <tr>
        <td><code>keyStore</code></td>
        <td>The name of the keystore in which the private key is stored. Use this parameter instead of <code>privateKey</code>.</td>
        <td>No</td>
    </tr>
    <tr>
        <td><code>keyStorePass</code></td>
        <td>The password of the keystore.</td>
        <td>No</td>
    </tr>
    <tr>
        <td><code>privateKeyAlias</code></td>
        <td>The alias of the private key in the keystore.</td>
        <td>No</td>
    </tr>
    <tr>
        <td><code>accessToken</code></td>
        <td>An access token that authorizes the app to access the Epic FHIR API.</td>
        <td>No</td>
    </tr>
    <tr>
        <td><code>enableUrlRewrite</code></td>
        <td>Whether to replace the base URL in the response payload. The value can be <code>True</code> or <code>False</code>. The default value is <code>False</code>.</td>
        <td>No</td>
    </tr>
    <tr>
        <td><code>baseUrl</code></td>
        <td>The URL to replace in the response payload when <code>enableUrlRewrite</code> is <code>True</code>. If you do not set this parameter, the value of <code>base</code> is used.</td>
        <td>No</td>
    </tr>
    <tr>
        <td><code>serverUrl</code></td>
        <td>The public server URL to use in the response payload when <code>enableUrlRewrite</code> is <code>True</code>.</td>
        <td>No</td>
    </tr>
</table>

## What's next

* [Epic Connector Reference]({{base_path}}/reference/connectors/epic-connector/epic-connector-reference/)
