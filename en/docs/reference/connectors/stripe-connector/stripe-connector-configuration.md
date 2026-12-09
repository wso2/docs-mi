# Set up the Stripe Connector

Before you use the Stripe connector operations, get an API key from Stripe and initialize the connector in your integration.

## Get the API key

The Stripe API authenticates requests using the secret API key of your Stripe account.

1. Sign in to the [Stripe Dashboard](https://dashboard.stripe.com/).
2. Go to **Developers** > **API keys**.
3. Copy the **Secret key**.

    Use the test mode secret key (which starts with `sk_test_`) while you develop and test your integration. Test mode requests do not move real money.

For more information, see [API keys](https://docs.stripe.com/keys) in the Stripe documentation.

## Initialize the connector

Add the `<stripe.init>` element to your configuration before you carry out any other Stripe operation.

```xml
<stripe.init>
    <apiUrl>https://api.stripe.com</apiUrl>
    <apiVersion>v1</apiVersion>
    <apiKey>{$ctx:apiKey}</apiKey>
</stripe.init>
```

The `init` operation supports the following parameters.

<table>
    <tr>
        <th>Parameter Name</th>
        <th>Description</th>
        <th>Required</th>
    </tr>
    <tr>
        <td><code>apiUrl</code></td>
        <td>The base URL of the Stripe API. For example, <code>https://api.stripe.com</code>.</td>
        <td>Yes</td>
    </tr>
    <tr>
        <td><code>apiVersion</code></td>
        <td>The version of the Stripe API. For example, <code>v1</code>.</td>
        <td>Yes</td>
    </tr>
    <tr>
        <td><code>apiKey</code></td>
        <td>The secret API key of your Stripe account. The connector sends it as a bearer token in the <code>Authorization</code> header.</td>
        <td>Yes</td>
    </tr>
    <tr>
        <td><code>blocking</code></td>
        <td>Set to <code>true</code> to call the Stripe API using a blocking call.</td>
        <td>No</td>
    </tr>
</table>

!!! note
    Some operations use Stripe API parameters from older versions of the Stripe API, such as <code>account_balance</code> and <code>tax_percent</code>. Stripe applies the API version that is set for your account. If a request fails because a parameter is not supported, check the [API upgrades](https://docs.stripe.com/upgrades) in the Stripe documentation.

## What's next

* [Stripe Connector Reference]({{base_path}}/reference/connectors/stripe-connector/stripe-connector-reference/)
