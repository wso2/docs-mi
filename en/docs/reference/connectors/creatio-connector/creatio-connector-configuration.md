# Set up the Creatio Connector

Before you use the Creatio connector operations, set up access to your Creatio instance and initialize the connector in your integration.

## Prerequisites

- A Creatio instance, for example, `https://mycompany.creatio.com`.
- The username and password of a Creatio user that has permission to access the objects that you want to manage. The connector uses these credentials to log in to Creatio through the [AuthService.svc web service](https://academy.creatio.com/guides/dev/development-on-creatio-platform/integrations-and-api/authentication/authentication-basics/references/authservice-svc).

If your Creatio instance uses a certificate that is not signed by a public certificate authority, import the certificate of the Creatio server to the client truststore of the Micro Integrator.

```bash
keytool -importcert -file <certificate_file> -keystore <MI_HOME>/repository/resources/security/client-truststore.jks -alias "creatio"
```

## Initialize the connector

Add the `<creatiocrm.init>` element to your configuration before you carry out any other Creatio operation.

```xml
<creatiocrm.init>
    <hostName>https://mycompany.creatio.com</hostName>
    <username>{$ctx:username}</username>
    <password>{$ctx:password}</password>
    <timeout>10000</timeout>
</creatiocrm.init>
```

The `init` operation supports the following parameters.

<table>
    <tr>
        <th>Parameter Name</th>
        <th>Description</th>
        <th>Required</th>
    </tr>
    <tr>
        <td><code>hostName</code></td>
        <td>The URL of the Creatio instance, including the protocol, for example, <code>https://mycompany.creatio.com</code>. Do not add a trailing slash.</td>
        <td>Yes</td>
    </tr>
    <tr>
        <td><code>username</code></td>
        <td>The username of the Creatio user.</td>
        <td>Yes</td>
    </tr>
    <tr>
        <td><code>password</code></td>
        <td>The password of the Creatio user.</td>
        <td>Yes</td>
    </tr>
    <tr>
        <td><code>timeout</code></td>
        <td>The timeout for the calls to Creatio, in milliseconds. The default value is <code>10000</code>.</td>
        <td>No</td>
    </tr>
</table>

When you carry out an operation, the connector logs in to Creatio with the given credentials, and then sends the request with the session cookies and the `BPMCSRF` header that Creatio returns. You do not need to call a separate operation to log in.

!!! note
    The connector also provides the `authSession` operation, which logs in to Creatio and sets the session headers on the message. You can use this operation if you want to log in explicitly before you carry out the other operations.

    ```xml
    <creatiocrm.authSession/>
    ```

## What's next

* [Creatio Connector Reference]({{base_path}}/reference/connectors/creatio-connector/creatio-connector-reference/)
