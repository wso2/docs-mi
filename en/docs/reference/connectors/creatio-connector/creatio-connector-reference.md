# Creatio Connector Reference

The following operations allow you to work with the Creatio connector. Click an operation name to see the parameters and a sample configuration.

Before you carry out these operations, initialize the connector with the `init` operation. For more information, see [Set up the Creatio Connector]({{base_path}}/reference/connectors/creatio-connector/creatio-connector-configuration/).

The operations call the Creatio OData 4 API (`/0/odata/<object>`). The create and update operations send the current message payload to Creatio as the request body, so set the payload to a JSON object with the fields of the Creatio object before you call these operations. The operations return the response of the Creatio API as the message payload.

## Contacts

??? note "contactCreate"
    The `contactCreate` operation creates a contact in Creatio using the fields in the message payload. Creatio responds with HTTP status code 201 and the created contact, including its `Id`.

    This operation does not have parameters.

    **Sample configuration**

    ```xml
    <creatiocrm.contactCreate/>
    ```

    **Sample request**

    ```json
    {
        "Name": "John Smith",
        "Email": "john.smith@example.com",
        "MobilePhone": "+1 206 480 3801",
        "JobTitle": "Sales Manager"
    }
    ```

??? note "contactGet"
    The `contactGet` operation retrieves a contact by its ID.

    <table>
        <tr>
            <th>Parameter Name</th>
            <th>Description</th>
            <th>Required</th>
        </tr>
        <tr>
            <td><code>id</code></td>
            <td>The ID of the contact to retrieve.</td>
            <td>Yes</td>
        </tr>
    </table>

    **Sample configuration**

    ```xml
    <creatiocrm.contactGet>
        <id>{$ctx:id}</id>
    </creatiocrm.contactGet>
    ```

??? note "contactUpdate"
    The `contactUpdate` operation updates the fields of a contact with the fields in the message payload. Fields that are not in the payload are not changed. Creatio responds with HTTP status code 204 and an empty body.

    <table>
        <tr>
            <th>Parameter Name</th>
            <th>Description</th>
            <th>Required</th>
        </tr>
        <tr>
            <td><code>id</code></td>
            <td>The ID of the contact to update.</td>
            <td>Yes</td>
        </tr>
    </table>

    **Sample configuration**

    ```xml
    <creatiocrm.contactUpdate>
        <id>{$ctx:id}</id>
    </creatiocrm.contactUpdate>
    ```

    **Sample request**

    ```json
    {
        "JobTitle": "Head of Sales"
    }
    ```

??? note "contactDelete"
    The `contactDelete` operation deletes a contact. Creatio responds with HTTP status code 204 and an empty body.

    <table>
        <tr>
            <th>Parameter Name</th>
            <th>Description</th>
            <th>Required</th>
        </tr>
        <tr>
            <td><code>id</code></td>
            <td>The ID of the contact to delete.</td>
            <td>Yes</td>
        </tr>
    </table>

    **Sample configuration**

    ```xml
    <creatiocrm.contactDelete>
        <id>{$ctx:id}</id>
    </creatiocrm.contactDelete>
    ```

## Accounts

??? note "accountCreate"
    The `accountCreate` operation creates a account in Creatio using the fields in the message payload. Creatio responds with HTTP status code 201 and the created account, including its `Id`.

    This operation does not have parameters.

    **Sample configuration**

    ```xml
    <creatiocrm.accountCreate/>
    ```

    **Sample request**

    ```json
    {
        "Name": "API Test",
        "Code": "73",
        "Phone": "+1 206 480 3801",
        "AdditionalPhone": "+1 206 480 4495",
        "Web": "www.infocom-global.com",
        "Address": "48 Pilgrim Street"
    }
    ```

??? note "accountGet"
    The `accountGet` operation retrieves a account by its ID.

    <table>
        <tr>
            <th>Parameter Name</th>
            <th>Description</th>
            <th>Required</th>
        </tr>
        <tr>
            <td><code>id</code></td>
            <td>The ID of the account to retrieve.</td>
            <td>Yes</td>
        </tr>
    </table>

    **Sample configuration**

    ```xml
    <creatiocrm.accountGet>
        <id>{$ctx:id}</id>
    </creatiocrm.accountGet>
    ```

??? note "accountUpdate"
    The `accountUpdate` operation updates the fields of a account with the fields in the message payload. Fields that are not in the payload are not changed. Creatio responds with HTTP status code 204 and an empty body.

    <table>
        <tr>
            <th>Parameter Name</th>
            <th>Description</th>
            <th>Required</th>
        </tr>
        <tr>
            <td><code>id</code></td>
            <td>The ID of the account to update.</td>
            <td>Yes</td>
        </tr>
    </table>

    **Sample configuration**

    ```xml
    <creatiocrm.accountUpdate>
        <id>{$ctx:id}</id>
    </creatiocrm.accountUpdate>
    ```

    **Sample request**

    ```json
    {
        "Web": "www.example.com"
    }
    ```

??? note "accountDelete"
    The `accountDelete` operation deletes a account. Creatio responds with HTTP status code 204 and an empty body.

    <table>
        <tr>
            <th>Parameter Name</th>
            <th>Description</th>
            <th>Required</th>
        </tr>
        <tr>
            <td><code>id</code></td>
            <td>The ID of the account to delete.</td>
            <td>Yes</td>
        </tr>
    </table>

    **Sample configuration**

    ```xml
    <creatiocrm.accountDelete>
        <id>{$ctx:id}</id>
    </creatiocrm.accountDelete>
    ```

## Cases

??? note "caseCreate"
    The `caseCreate` operation creates a case in Creatio using the fields in the message payload. Creatio responds with HTTP status code 201 and the created case, including its `Id`.

    This operation does not have parameters.

    **Sample configuration**

    ```xml
    <creatiocrm.caseCreate/>
    ```

    **Sample request**

    ```json
    {
        "Number": "SR00000045",
        "RegisteredOn": "2021-07-16T11:00:00Z",
        "Subject": "Consultation on functionality",
        "Symptoms": "Comparison of different DBMS in accordance with the customer's needs",
        "AccountId": "1234567-1fe9-4ca9-bc30-1234567890987",
        "ContactId": "001234567-2feb-4545-b233-1234567890987"
    }
    ```

??? note "caseGet"
    The `caseGet` operation retrieves a case by its ID.

    <table>
        <tr>
            <th>Parameter Name</th>
            <th>Description</th>
            <th>Required</th>
        </tr>
        <tr>
            <td><code>id</code></td>
            <td>The ID of the case to retrieve.</td>
            <td>Yes</td>
        </tr>
    </table>

    **Sample configuration**

    ```xml
    <creatiocrm.caseGet>
        <id>{$ctx:id}</id>
    </creatiocrm.caseGet>
    ```

??? note "caseUpdate"
    The `caseUpdate` operation updates the fields of a case with the fields in the message payload. Fields that are not in the payload are not changed. Creatio responds with HTTP status code 204 and an empty body.

    <table>
        <tr>
            <th>Parameter Name</th>
            <th>Description</th>
            <th>Required</th>
        </tr>
        <tr>
            <td><code>id</code></td>
            <td>The ID of the case to update.</td>
            <td>Yes</td>
        </tr>
    </table>

    **Sample configuration**

    ```xml
    <creatiocrm.caseUpdate>
        <id>{$ctx:id}</id>
    </creatiocrm.caseUpdate>
    ```

    **Sample request**

    ```json
    {
        "Notes": "The customer was contacted."
    }
    ```

??? note "caseDelete"
    The `caseDelete` operation deletes a case. Creatio responds with HTTP status code 204 and an empty body.

    <table>
        <tr>
            <th>Parameter Name</th>
            <th>Description</th>
            <th>Required</th>
        </tr>
        <tr>
            <td><code>id</code></td>
            <td>The ID of the case to delete.</td>
            <td>Yes</td>
        </tr>
    </table>

    **Sample configuration**

    ```xml
    <creatiocrm.caseDelete>
        <id>{$ctx:id}</id>
    </creatiocrm.caseDelete>
    ```
