# Stripe Connector Reference

The following operations allow you to work with the Stripe connector. Click an operation name to see parameter details and samples on how to use it.

---

## Initialize the connector

Add the `<stripe.init>` element to your configuration before you carry out any other Stripe operation. For the parameters of the `init` operation, see [Set up the Stripe Connector]({{base_path}}/reference/connectors/stripe-connector/stripe-connector-configuration/).

```xml
<stripe.init>
    <apiUrl>https://api.stripe.com</apiUrl>
    <apiVersion>v1</apiVersion>
    <apiKey>{$ctx:apiKey}</apiKey>
</stripe.init>
```

The response of each operation is the JSON response of the Stripe API.

---

## Account

??? note "retrieveAccountDetails"
    The `retrieveAccountDetails` operation retrieves the details of your Stripe account. For more information, see the [Stripe API documentation](https://docs.stripe.com/api/accounts/retrieve).

    **Sample configuration**

    ```xml
    <stripe.retrieveAccountDetails/>
    ```

## Balance

??? note "getCurrentAccountBalance"
    The `getCurrentAccountBalance` operation retrieves the current balance of your Stripe account. For more information, see the [Stripe API documentation](https://docs.stripe.com/api/balance/balance_retrieve).

    **Sample configuration**

    ```xml
    <stripe.getCurrentAccountBalance/>
    ```

??? note "getListOfBalanceHistory"
    The `getListOfBalanceHistory` operation returns a list of the transactions that have contributed to the balance of your Stripe account. For more information, see the [Stripe API documentation](https://docs.stripe.com/api/balance_transactions/list).
    <table>
        <tr>
            <th>Parameter Name</th>
            <th>Description</th>
            <th>Required</th>
        </tr>
        <tr>
            <td><code>currency</code></td>
            <td>Only return transactions in this currency. Use a three-letter ISO currency code in lowercase.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>source</code></td>
            <td>Only return transactions related to this source ID, such as a charge ID.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>transfer</code></td>
            <td>Only return transactions related to this transfer ID.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>type</code></td>
            <td>Only return transactions of this type. For example, <code>charge</code>.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>limit</code></td>
            <td>The number of objects to return. The value can range from 1 to 100.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>startingAfter</code></td>
            <td>A cursor for pagination. The ID of the object after which the list starts.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>endingBefore</code></td>
            <td>A cursor for pagination. The ID of the object before which the list ends.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>createdGT</code></td>
            <td>Return objects where the created timestamp is after this Unix timestamp.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>createdGTE</code></td>
            <td>Return objects where the created timestamp is after or equal to this Unix timestamp.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>createdLT</code></td>
            <td>Return objects where the created timestamp is before this Unix timestamp.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>createdLTE</code></td>
            <td>Return objects where the created timestamp is before or equal to this Unix timestamp.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>availableOnGT</code></td>
            <td>Return objects where the available on timestamp is after this Unix timestamp.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>availableOnGTE</code></td>
            <td>Return objects where the available on timestamp is after or equal to this Unix timestamp.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>availableOnLT</code></td>
            <td>Return objects where the available on timestamp is before this Unix timestamp.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>availableOnLTE</code></td>
            <td>Return objects where the available on timestamp is before or equal to this Unix timestamp.</td>
            <td>No</td>
        </tr>
    </table>

    **Sample configuration**

    ```xml
    <stripe.getListOfBalanceHistory>
        <limit>3</limit>
        <type>charge</type>
    </stripe.getListOfBalanceHistory>
    ```

??? note "retrieveBalanceTransaction"
    The `retrieveBalanceTransaction` operation retrieves a balance transaction. For more information, see the [Stripe API documentation](https://docs.stripe.com/api/balance_transactions/retrieve).
    <table>
        <tr>
            <th>Parameter Name</th>
            <th>Description</th>
            <th>Required</th>
        </tr>
        <tr>
            <td><code>transactionId</code></td>
            <td>The ID of the balance transaction.</td>
            <td>Yes</td>
        </tr>
    </table>

    **Sample configuration**

    ```xml
    <stripe.retrieveBalanceTransaction>
        <transactionId>txn_1MiN3gLkdIwHu7ixxapQrznl</transactionId>
    </stripe.retrieveBalanceTransaction>
    ```

## Cards

??? note "createCardForCustomer"
    The `createCardForCustomer` operation adds a card to a customer using a card token. For more information, see the [Stripe API documentation](https://docs.stripe.com/api/cards/create).
    <table>
        <tr>
            <th>Parameter Name</th>
            <th>Description</th>
            <th>Required</th>
        </tr>
        <tr>
            <td><code>customerId</code></td>
            <td>The ID of the customer.</td>
            <td>Yes</td>
        </tr>
        <tr>
            <td><code>tokenId</code></td>
            <td>The ID of the card token to add. For example, a token that you created with the <code>createTokenForCard</code> operation.</td>
            <td>Yes</td>
        </tr>
    </table>

    !!! note
        This operation always sends the request to <code>https://api.stripe.com/v1</code>, regardless of the <code>apiUrl</code> and <code>apiVersion</code> values of the <code>init</code> operation.

    **Sample configuration**

    ```xml
    <stripe.createCardForCustomer>
        <customerId>cus_XXXXXXXXXXXXX</customerId>
        <tokenId>tok_abc</tokenId>
    </stripe.createCardForCustomer>
    ```

??? note "getAllCards"
    The `getAllCards` operation returns a list of the payment sources of a customer. For more information, see the [Stripe API documentation](https://docs.stripe.com/api/cards/list).
    <table>
        <tr>
            <th>Parameter Name</th>
            <th>Description</th>
            <th>Required</th>
        </tr>
        <tr>
            <td><code>customerId</code></td>
            <td>The ID of the customer.</td>
            <td>Yes</td>
        </tr>
        <tr>
            <td><code>limit</code></td>
            <td>The number of objects to return. The value can range from 1 to 100.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>startingAfter</code></td>
            <td>A cursor for pagination. The ID of the object after which the list starts.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>endingBefore</code></td>
            <td>A cursor for pagination. The ID of the object before which the list ends.</td>
            <td>No</td>
        </tr>
    </table>

    **Sample configuration**

    ```xml
    <stripe.getAllCards>
        <customerId>cus_NffrFeUfNV2Hib</customerId>
        <limit>3</limit>
    </stripe.getAllCards>
    ```

??? note "retrieveCard"
    The `retrieveCard` operation retrieves a card of a customer. For more information, see the [Stripe API documentation](https://docs.stripe.com/api/cards/retrieve).
    <table>
        <tr>
            <th>Parameter Name</th>
            <th>Description</th>
            <th>Required</th>
        </tr>
        <tr>
            <td><code>customerId</code></td>
            <td>The ID of the customer.</td>
            <td>Yes</td>
        </tr>
        <tr>
            <td><code>cardId</code></td>
            <td>The ID of the card.</td>
            <td>Yes</td>
        </tr>
    </table>

    **Sample configuration**

    ```xml
    <stripe.retrieveCard>
        <customerId>cus_NffrFeUfNV2Hib</customerId>
        <cardId>card_1MvoiELkdIwHu7ixOeFGbN9D</cardId>
    </stripe.retrieveCard>
    ```

## Charges

??? note "createCharge"
    The `createCharge` operation creates a charge to a card or a customer. For more information, see the [Stripe API documentation](https://docs.stripe.com/api/charges/create).
    <table>
        <tr>
            <th>Parameter Name</th>
            <th>Description</th>
            <th>Required</th>
        </tr>
        <tr>
            <td><code>amount</code></td>
            <td>The amount to charge, in the smallest currency unit. For example, <code>100</code> to charge 1.00 USD.</td>
            <td>Yes</td>
        </tr>
        <tr>
            <td><code>currency</code></td>
            <td>The three-letter ISO currency code, in lowercase. For example, <code>usd</code>.</td>
            <td>Yes</td>
        </tr>
        <tr>
            <td><code>tokenId</code></td>
            <td>The ID of the payment source to charge, such as a card token.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>customer</code></td>
            <td>The ID of the customer to charge. If you set this parameter, the card details are not sent.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>description</code></td>
            <td>A description of the charge.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>receiptEmail</code></td>
            <td>The email address to send the receipt of the charge to.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>capture</code></td>
            <td>Whether to capture the charge immediately. Set to <code>false</code> to authorize the charge and capture it later.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>statementDescriptor</code></td>
            <td>The text that appears on the card statement of the customer.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>applicationFee</code></td>
            <td>The fee to apply to the charge, for Stripe Connect platforms.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>metadata</code></td>
            <td>A JSON object of key-value pairs to attach to the object. For example, <code>{"orderId":"6735"}</code>. Pass this value using an expression, such as <code>{$ctx:metadata}</code>.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>cardNumber</code></td>
            <td>The card number, as a string without any separators.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>expMonth</code></td>
            <td>The expiration month of the card, as two digits.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>expYear</code></td>
            <td>The expiration year of the card, as two or four digits.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>cvc</code></td>
            <td>The card security code.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>name</code></td>
            <td>The full name of the cardholder.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>addressLine1</code></td>
            <td>Address line 1 of the billing address.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>addressLine2</code></td>
            <td>Address line 2 of the billing address.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>city</code></td>
            <td>The city of the billing address.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>zip</code></td>
            <td>The ZIP or postal code of the billing address.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>state</code></td>
            <td>The state of the billing address.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>country</code></td>
            <td>The country of the billing address.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>shippingName</code></td>
            <td>The name of the recipient.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>shippingPhone</code></td>
            <td>The phone number of the recipient.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>shippingAddressLine1</code></td>
            <td>Address line 1 of the shipping address.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>shippingAddressLine2</code></td>
            <td>Address line 2 of the shipping address.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>shippingAddressCity</code></td>
            <td>The city of the shipping address.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>shippingAddressState</code></td>
            <td>The state of the shipping address.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>shippingAddressPostalCode</code></td>
            <td>The postal code of the shipping address.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>shippingAddressCountry</code></td>
            <td>The country of the shipping address.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>trackingNumber</code></td>
            <td>The tracking number of the shipment.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>carrier</code></td>
            <td>The delivery service that shipped the order.</td>
            <td>No</td>
        </tr>
    </table>

    !!! note
        Stripe accepts raw card details only if your Stripe account is enabled to send them through the API. Otherwise, create a token using Stripe.js or Stripe Elements, and use the token ID instead.

    **Sample configuration**

    ```xml
    <stripe.createCharge>
        <amount>2000</amount>
        <currency>usd</currency>
        <tokenId>tok_abc</tokenId>
        <description>Charge for order 6735</description>
        <metadata>{$ctx:metadata}</metadata>
    </stripe.createCharge>
    ```

??? note "getAllCharges"
    The `getAllCharges` operation returns a list of charges. For more information, see the [Stripe API documentation](https://docs.stripe.com/api/charges/list).
    <table>
        <tr>
            <th>Parameter Name</th>
            <th>Description</th>
            <th>Required</th>
        </tr>
        <tr>
            <td><code>customerId</code></td>
            <td>Only return charges of this customer ID.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>source</code></td>
            <td>Only return charges of this source type.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>limit</code></td>
            <td>The number of objects to return. The value can range from 1 to 100.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>startingAfter</code></td>
            <td>A cursor for pagination. The ID of the object after which the list starts.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>endingBefore</code></td>
            <td>A cursor for pagination. The ID of the object before which the list ends.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>createdGT</code></td>
            <td>Return objects where the created timestamp is after this Unix timestamp.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>createdGTE</code></td>
            <td>Return objects where the created timestamp is after or equal to this Unix timestamp.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>createdLT</code></td>
            <td>Return objects where the created timestamp is before this Unix timestamp.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>createdLTE</code></td>
            <td>Return objects where the created timestamp is before or equal to this Unix timestamp.</td>
            <td>No</td>
        </tr>
    </table>

    **Sample configuration**

    ```xml
    <stripe.getAllCharges>
        <customerId>cus_NffrFeUfNV2Hib</customerId>
        <limit>3</limit>
    </stripe.getAllCharges>
    ```

??? note "retrieveCharge"
    The `retrieveCharge` operation retrieves a charge. For more information, see the [Stripe API documentation](https://docs.stripe.com/api/charges/retrieve).
    <table>
        <tr>
            <th>Parameter Name</th>
            <th>Description</th>
            <th>Required</th>
        </tr>
        <tr>
            <td><code>chargeId</code></td>
            <td>The ID of the charge.</td>
            <td>Yes</td>
        </tr>
    </table>

    **Sample configuration**

    ```xml
    <stripe.retrieveCharge>
        <chargeId>ch_3MmlLrLkdIwHu7ix0snN0B15</chargeId>
    </stripe.retrieveCharge>
    ```

## Customers

??? note "createCustomer"
    The `createCustomer` operation creates a customer. For more information, see the [Stripe API documentation](https://docs.stripe.com/api/customers/create).
    <table>
        <tr>
            <th>Parameter Name</th>
            <th>Description</th>
            <th>Required</th>
        </tr>
        <tr>
            <td><code>source</code></td>
            <td>The ID of a card token to attach to the customer as the default payment source.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>email</code></td>
            <td>The email address of the customer.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>description</code></td>
            <td>A description of the customer.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>accountBalance</code></td>
            <td>The starting account balance of the customer, in the smallest currency unit.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>businessVatId</code></td>
            <td>The VAT identification number of the customer.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>coupon</code></td>
            <td>The ID of a coupon to apply to the customer.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>plan</code></td>
            <td>The ID of the plan to subscribe the customer to.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>quantity</code></td>
            <td>The quantity to apply to the subscription, if you set the <code>plan</code> parameter.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>taxPercent</code></td>
            <td>The tax percentage to apply to the subscription.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>trialEnd</code></td>
            <td>The Unix timestamp at which the trial period of the subscription ends.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>metadata</code></td>
            <td>A JSON object of key-value pairs to attach to the object. For example, <code>{"orderId":"6735"}</code>. Pass this value using an expression, such as <code>{$ctx:metadata}</code>.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>cardNumber</code></td>
            <td>The card number, as a string without any separators.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>expMonth</code></td>
            <td>The expiration month of the card, as two digits.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>expYear</code></td>
            <td>The expiration year of the card, as two or four digits.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>cvc</code></td>
            <td>The card security code.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>name</code></td>
            <td>The full name of the cardholder.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>addressLine1</code></td>
            <td>Address line 1 of the billing address.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>addressLine2</code></td>
            <td>Address line 2 of the billing address.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>city</code></td>
            <td>The city of the billing address.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>zip</code></td>
            <td>The ZIP or postal code of the billing address.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>state</code></td>
            <td>The state of the billing address.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>country</code></td>
            <td>The country of the billing address.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>currency</code></td>
            <td>The currency of the card.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>defaultForCurrency</code></td>
            <td>Whether the card is the default for its currency.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>shippingName</code></td>
            <td>The name of the recipient.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>shippingPhone</code></td>
            <td>The phone number of the recipient.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>shippingAddressLine1</code></td>
            <td>Address line 1 of the shipping address.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>shippingAddressLine2</code></td>
            <td>Address line 2 of the shipping address.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>shippingAddressCity</code></td>
            <td>The city of the shipping address.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>shippingAddressState</code></td>
            <td>The state of the shipping address.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>shippingAddressPostalCode</code></td>
            <td>The postal code of the shipping address.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>shippingAddressCountry</code></td>
            <td>The country of the shipping address.</td>
            <td>No</td>
        </tr>
    </table>

    !!! note
        Stripe accepts raw card details only if your Stripe account is enabled to send them through the API. Otherwise, create a token using Stripe.js or Stripe Elements, and use the token ID instead.

    **Sample configuration**

    ```xml
    <stripe.createCustomer>
        <source>tok_visa</source>
        <email>jenny.rosen@example.com</email>
        <description>Test customer</description>
        <metadata>{$ctx:metadata}</metadata>
    </stripe.createCustomer>
    ```

??? note "deleteCustomer"
    The `deleteCustomer` operation permanently deletes a customer. For more information, see the [Stripe API documentation](https://docs.stripe.com/api/customers/delete).
    <table>
        <tr>
            <th>Parameter Name</th>
            <th>Description</th>
            <th>Required</th>
        </tr>
        <tr>
            <td><code>customerId</code></td>
            <td>The ID of the customer.</td>
            <td>Yes</td>
        </tr>
    </table>

    **Sample configuration**

    ```xml
    <stripe.deleteCustomer>
        <customerId>cus_NffrFeUfNV2Hib</customerId>
    </stripe.deleteCustomer>
    ```

??? note "getAllCustomers"
    The `getAllCustomers` operation returns a list of customers. For more information, see the [Stripe API documentation](https://docs.stripe.com/api/customers/list).
    <table>
        <tr>
            <th>Parameter Name</th>
            <th>Description</th>
            <th>Required</th>
        </tr>
        <tr>
            <td><code>limit</code></td>
            <td>The number of objects to return. The value can range from 1 to 100.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>startingAfter</code></td>
            <td>A cursor for pagination. The ID of the object after which the list starts.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>endingBefore</code></td>
            <td>A cursor for pagination. The ID of the object before which the list ends.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>createdGT</code></td>
            <td>Return objects where the created timestamp is after this Unix timestamp.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>createdGTE</code></td>
            <td>Return objects where the created timestamp is after or equal to this Unix timestamp.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>createdLT</code></td>
            <td>Return objects where the created timestamp is before this Unix timestamp.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>createdLTE</code></td>
            <td>Return objects where the created timestamp is before or equal to this Unix timestamp.</td>
            <td>No</td>
        </tr>
    </table>

    **Sample configuration**

    ```xml
    <stripe.getAllCustomers>
        <limit>3</limit>
    </stripe.getAllCustomers>
    ```

??? note "retrieveCustomer"
    The `retrieveCustomer` operation retrieves a customer. For more information, see the [Stripe API documentation](https://docs.stripe.com/api/customers/retrieve).
    <table>
        <tr>
            <th>Parameter Name</th>
            <th>Description</th>
            <th>Required</th>
        </tr>
        <tr>
            <td><code>customerId</code></td>
            <td>The ID of the customer.</td>
            <td>Yes</td>
        </tr>
    </table>

    **Sample configuration**

    ```xml
    <stripe.retrieveCustomer>
        <customerId>cus_NffrFeUfNV2Hib</customerId>
    </stripe.retrieveCustomer>
    ```

## Invoices

??? note "createInvoice"
    The `createInvoice` operation creates an invoice for a customer. For more information, see the [Stripe API documentation](https://docs.stripe.com/api/invoices/create).
    <table>
        <tr>
            <th>Parameter Name</th>
            <th>Description</th>
            <th>Required</th>
        </tr>
        <tr>
            <td><code>customerId</code></td>
            <td>The ID of the customer to bill.</td>
            <td>Yes</td>
        </tr>
        <tr>
            <td><code>description</code></td>
            <td>A description of the invoice.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>subscription</code></td>
            <td>The ID of the subscription to invoice.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>statementDescriptor</code></td>
            <td>The text that appears on the card statement of the customer.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>applicationFee</code></td>
            <td>The fee to apply to the invoice, for Stripe Connect platforms.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>taxPercent</code></td>
            <td>The tax percentage to apply to the invoice.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>metadata</code></td>
            <td>A JSON object of key-value pairs to attach to the object. For example, <code>{"orderId":"6735"}</code>. Pass this value using an expression, such as <code>{$ctx:metadata}</code>.</td>
            <td>No</td>
        </tr>
    </table>

    **Sample configuration**

    ```xml
    <stripe.createInvoice>
        <customerId>cus_NffrFeUfNV2Hib</customerId>
        <description>Invoice for order 6735</description>
    </stripe.createInvoice>
    ```

??? note "getAllInvoices"
    The `getAllInvoices` operation returns a list of invoices. For more information, see the [Stripe API documentation](https://docs.stripe.com/api/invoices/list).
    <table>
        <tr>
            <th>Parameter Name</th>
            <th>Description</th>
            <th>Required</th>
        </tr>
        <tr>
            <td><code>customer</code></td>
            <td>Only return invoices of this customer ID.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>limit</code></td>
            <td>The number of objects to return. The value can range from 1 to 100.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>startingAfter</code></td>
            <td>A cursor for pagination. The ID of the object after which the list starts.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>endingBefore</code></td>
            <td>A cursor for pagination. The ID of the object before which the list ends.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>dateGT</code></td>
            <td>Return objects where the date timestamp is after this Unix timestamp.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>dateGTE</code></td>
            <td>Return objects where the date timestamp is after or equal to this Unix timestamp.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>dateLT</code></td>
            <td>Return objects where the date timestamp is before this Unix timestamp.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>dateLTE</code></td>
            <td>Return objects where the date timestamp is before or equal to this Unix timestamp.</td>
            <td>No</td>
        </tr>
    </table>

    **Sample configuration**

    ```xml
    <stripe.getAllInvoices>
        <customer>cus_NffrFeUfNV2Hib</customer>
        <limit>3</limit>
    </stripe.getAllInvoices>
    ```

??? note "payInvoice"
    The `payInvoice` operation pays an invoice. For more information, see the [Stripe API documentation](https://docs.stripe.com/api/invoices/pay).
    <table>
        <tr>
            <th>Parameter Name</th>
            <th>Description</th>
            <th>Required</th>
        </tr>
        <tr>
            <td><code>invoiceId</code></td>
            <td>The ID of the invoice.</td>
            <td>Yes</td>
        </tr>
    </table>

    **Sample configuration**

    ```xml
    <stripe.payInvoice>
        <invoiceId>in_1MtHbELkdIwHu7ixl4OzzPMv</invoiceId>
    </stripe.payInvoice>
    ```

??? note "retrieveInvoice"
    The `retrieveInvoice` operation retrieves an invoice. For more information, see the [Stripe API documentation](https://docs.stripe.com/api/invoices/retrieve).
    <table>
        <tr>
            <th>Parameter Name</th>
            <th>Description</th>
            <th>Required</th>
        </tr>
        <tr>
            <td><code>invoiceId</code></td>
            <td>The ID of the invoice.</td>
            <td>Yes</td>
        </tr>
    </table>

    **Sample configuration**

    ```xml
    <stripe.retrieveInvoice>
        <invoiceId>in_1MtHbELkdIwHu7ixl4OzzPMv</invoiceId>
    </stripe.retrieveInvoice>
    ```

??? note "retrieveInvoicesLineItems"
    The `retrieveInvoicesLineItems` operation returns the line items of an invoice. For more information, see the [Stripe API documentation](https://docs.stripe.com/api/invoices/invoice_lines).
    <table>
        <tr>
            <th>Parameter Name</th>
            <th>Description</th>
            <th>Required</th>
        </tr>
        <tr>
            <td><code>invoiceId</code></td>
            <td>The ID of the invoice.</td>
            <td>Yes</td>
        </tr>
        <tr>
            <td><code>customer</code></td>
            <td>The ID of the customer.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>subscription</code></td>
            <td>The ID of the subscription.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>limit</code></td>
            <td>The number of objects to return. The value can range from 1 to 100.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>startingAfter</code></td>
            <td>A cursor for pagination. The ID of the object after which the list starts.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>endingBefore</code></td>
            <td>A cursor for pagination. The ID of the object before which the list ends.</td>
            <td>No</td>
        </tr>
    </table>

    **Sample configuration**

    ```xml
    <stripe.retrieveInvoicesLineItems>
        <invoiceId>in_1MtHbELkdIwHu7ixl4OzzPMv</invoiceId>
        <limit>3</limit>
    </stripe.retrieveInvoicesLineItems>
    ```

## Refunds

??? note "getAllRefunds"
    The `getAllRefunds` operation returns a list of refunds. For more information, see the [Stripe API documentation](https://docs.stripe.com/api/refunds/list).
    <table>
        <tr>
            <th>Parameter Name</th>
            <th>Description</th>
            <th>Required</th>
        </tr>
        <tr>
            <td><code>limit</code></td>
            <td>The number of objects to return. The value can range from 1 to 100.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>startingAfter</code></td>
            <td>A cursor for pagination. The ID of the object after which the list starts.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>endingBefore</code></td>
            <td>A cursor for pagination. The ID of the object before which the list ends.</td>
            <td>No</td>
        </tr>
    </table>

    **Sample configuration**

    ```xml
    <stripe.getAllRefunds>
        <limit>3</limit>
    </stripe.getAllRefunds>
    ```

## Tokens

??? note "createPIIToken"
    The `createPIIToken` operation creates a token for personally identifiable information (PII). For more information, see the [Stripe API documentation](https://docs.stripe.com/api/tokens/create_pii).
    <table>
        <tr>
            <th>Parameter Name</th>
            <th>Description</th>
            <th>Required</th>
        </tr>
        <tr>
            <td><code>personalIdNumber</code></td>
            <td>The personal ID number.</td>
            <td>Yes</td>
        </tr>
    </table>

    **Sample configuration**

    ```xml
    <stripe.createPIIToken>
        <personalIdNumber>000000000</personalIdNumber>
    </stripe.createPIIToken>
    ```

??? note "createTokenForBankAccount"
    The `createTokenForBankAccount` operation creates a token for a bank account. For more information, see the [Stripe API documentation](https://docs.stripe.com/api/tokens/create_bank_account).
    <table>
        <tr>
            <th>Parameter Name</th>
            <th>Description</th>
            <th>Required</th>
        </tr>
        <tr>
            <td><code>country</code></td>
            <td>The country of the bank account, as a two-letter ISO code.</td>
            <td>Yes</td>
        </tr>
        <tr>
            <td><code>currency</code></td>
            <td>The currency of the bank account, as a three-letter ISO code.</td>
            <td>Yes</td>
        </tr>
        <tr>
            <td><code>routingNumber</code></td>
            <td>The routing number of the bank account.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>accountNumber</code></td>
            <td>The account number of the bank account.</td>
            <td>Yes</td>
        </tr>
        <tr>
            <td><code>accountHolderName</code></td>
            <td>The name of the person or business that owns the bank account.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>accountHolderType</code></td>
            <td>The type of the account holder. The value can be <code>individual</code> or <code>company</code>.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>customer</code></td>
            <td>The ID of the customer to create the token for. This requires Stripe Connect.</td>
            <td>No</td>
        </tr>
    </table>

    **Sample configuration**

    ```xml
    <stripe.createTokenForBankAccount>
        <country>US</country>
        <currency>usd</currency>
        <routingNumber>110000000</routingNumber>
        <accountNumber>000123456789</accountNumber>
        <accountHolderName>Jenny Rosen</accountHolderName>
        <accountHolderType>individual</accountHolderType>
    </stripe.createTokenForBankAccount>
    ```

??? note "createTokenForCard"
    The `createTokenForCard` operation creates a token for a card. For more information, see the [Stripe API documentation](https://docs.stripe.com/api/tokens/create_card).
    <table>
        <tr>
            <th>Parameter Name</th>
            <th>Description</th>
            <th>Required</th>
        </tr>
        <tr>
            <td><code>cardNumber</code></td>
            <td>The card number, as a string without any separators.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>expMonth</code></td>
            <td>The expiration month of the card, as two digits.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>expYear</code></td>
            <td>The expiration year of the card, as two or four digits.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>cvc</code></td>
            <td>The card security code.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>name</code></td>
            <td>The full name of the cardholder.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>addressLine1</code></td>
            <td>Address line 1 of the billing address.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>addressLine2</code></td>
            <td>Address line 2 of the billing address.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>city</code></td>
            <td>The city of the billing address.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>zip</code></td>
            <td>The ZIP or postal code of the billing address.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>state</code></td>
            <td>The state of the billing address.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>country</code></td>
            <td>The country of the billing address.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>currency</code></td>
            <td>The currency of the card, for cards used as payout destinations.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>customer</code></td>
            <td>The ID of the customer to create the token for. This requires Stripe Connect.</td>
            <td>No</td>
        </tr>
    </table>

    !!! note
        Stripe accepts raw card details only if your Stripe account is enabled to send them through the API. Otherwise, create a token using Stripe.js or Stripe Elements, and use the token ID instead.

    **Sample configuration**

    ```xml
    <stripe.createTokenForCard>
        <cardNumber>4242424242424242</cardNumber>
        <expMonth>12</expMonth>
        <expYear>2030</expYear>
        <cvc>123</cvc>
        <name>Jenny Rosen</name>
    </stripe.createTokenForCard>
    ```

??? note "retrieveToken"
    The `retrieveToken` operation retrieves a token. For more information, see the [Stripe API documentation](https://docs.stripe.com/api/tokens/retrieve).
    <table>
        <tr>
            <th>Parameter Name</th>
            <th>Description</th>
            <th>Required</th>
        </tr>
        <tr>
            <td><code>tokenId</code></td>
            <td>The ID of the token.</td>
            <td>Yes</td>
        </tr>
    </table>

    !!! note
        This operation always sends the request to <code>https://api.stripe.com/v1</code>, regardless of the <code>apiUrl</code> and <code>apiVersion</code> values of the <code>init</code> operation.

    **Sample configuration**

    ```xml
    <stripe.retrieveToken>
        <tokenId>tok_XXXXXXXXXXXXXXXXX</tokenId>
    </stripe.retrieveToken>
    ```

## Transfers

??? note "getTransfers"
    The `getTransfers` operation returns a list of transfers. For more information, see the [Stripe API documentation](https://docs.stripe.com/api/transfers/list).
    <table>
        <tr>
            <th>Parameter Name</th>
            <th>Description</th>
            <th>Required</th>
        </tr>
        <tr>
            <td><code>status</code></td>
            <td>Only return transfers that have this status.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>recipient</code></td>
            <td>Only return transfers to this recipient ID.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>limit</code></td>
            <td>The number of objects to return. The value can range from 1 to 100.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>startingAfter</code></td>
            <td>A cursor for pagination. The ID of the object after which the list starts.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>endingBefore</code></td>
            <td>A cursor for pagination. The ID of the object before which the list ends.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>createdGT</code></td>
            <td>Return objects where the created timestamp is after this Unix timestamp.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>createdGTE</code></td>
            <td>Return objects where the created timestamp is after or equal to this Unix timestamp.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>createdLT</code></td>
            <td>Return objects where the created timestamp is before this Unix timestamp.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>createdLTE</code></td>
            <td>Return objects where the created timestamp is before or equal to this Unix timestamp.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>dateGT</code></td>
            <td>Return objects where the date timestamp is after this Unix timestamp.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>dateGTE</code></td>
            <td>Return objects where the date timestamp is after or equal to this Unix timestamp.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>dateLT</code></td>
            <td>Return objects where the date timestamp is before this Unix timestamp.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>dateLTE</code></td>
            <td>Return objects where the date timestamp is before or equal to this Unix timestamp.</td>
            <td>No</td>
        </tr>
    </table>

    **Sample configuration**

    ```xml
    <stripe.getTransfers>
        <limit>3</limit>
    </stripe.getTransfers>
    ```
