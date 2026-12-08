# FHIR Repository Connector Reference

The following operations allow you to work with the FHIR Repository connector. Click an operation name to see parameter details and samples on how to use it.

---

## Initialize the connector

Add the `<fhirrepository.init>` element to your configuration before you carry out any other FHIR Repository connector operation. For the parameters of the `init` operation and the required server configuration, see [Set up the FHIR Repository Connector]({{base_path}}/reference/connectors/fhir-repository-connector/fhir-repository-connector-configuration/).

You can use Synapse expressions as the values of the operation parameters, as shown in the following example.

```xml
<fhirrepository.readById>
    <resourceType>{$ctx:uri.var.resource}</resourceType>
    <id>{$ctx:query.param.id}</id>
    <urlRewrite>true</urlRewrite>
</fhirrepository.readById>
```

The samples on this page use a fault sequence named `FhirRepositoryFaultSequence`. For details on this sequence, see [Error Handling in the FHIR Repository Connector]({{base_path}}/reference/connectors/fhir-repository-connector/fhir-repository-connector-error-handling/).

The `urlRewrite` parameter of each operation specifies whether to replace the FHIR repository URL in the response with the server URL that you configured as `base_url` in the `deployment.toml` file. If you omit this parameter, the URL is not rewritten.

---

## Operations

??? note "batch"
    The `batch` operation creates a new FHIR bundle. It posts the FHIR bundle in the request payload to the base URL of the FHIR repository.
    <table>
        <tr>
            <th>Parameter Name</th>
            <th>Description</th>
            <th>Required</th>
        </tr>
        <tr>
            <td><code>urlRewrite</code></td>
            <td>Whether to rewrite the FHIR repository URL in the response.</td>
            <td>No</td>
        </tr>
    </table>

    **Sample configuration**

    ```xml
    <api context="/r4" name="FHIRRepositoryConnectorAPI" xmlns="http://ws.apache.org/ns/synapse">
        <resource faultSequence="FhirRepositoryFaultSequence" methods="POST">
            <inSequence>
                <fhirrepository.init/>
                <fhirrepository.batch>
                    <urlRewrite>true</urlRewrite>
                </fhirrepository.batch>
                <respond/>
            </inSequence>
        </resource>
    </api>
    ```

    **Sample request**

    You can use `application/fhir+json` or `application/json` as the content type.

    ```bash
    curl -v -X POST http://localhost:8290/r4 -d @bundle.json -H "Content-Type: application/fhir+json"
    ```

    The following is a sample payload (`bundle.json`).

    ```json
    {
      "resourceType": "Bundle",
      "type": "batch",
      "entry": [
        {
          "fullUrl": "urn:uuid:5586f623-1391-40e9-a8cc-ed32cf5b607d",
          "resource": {
            "resourceType": "Patient",
            "name": [
              {
                "use": "official",
                "family": "Chri",
                "given": ["Jewella"]
              }
            ],
            "gender": "male",
            "birthDate": "2019-01-15"
          },
          "request": {
            "method": "POST",
            "url": "Patient"
          }
        }
      ]
    }
    ```

    **Sample response**

    ```json
    {
      "resourceType": "Bundle",
      "type": "batch-response",
      "entry": [
        {
          "resource": {
            "resourceType": "Patient",
            "id": "4789a72c-4975-4175-8664-385317d067c9",
            "meta": {
              "versionId": "1",
              "lastUpdated": "2022-02-10T09:35:11.782+00:00"
            },
            "name": [
              {
                "use": "official",
                "family": "Chri",
                "given": ["Jewella"]
              }
            ],
            "gender": "male",
            "birthDate": "2019-01-15"
          },
          "response": {
            "status": "201",
            "location": "https://my-fhir-server.com/Patient/4789a72c-4975-4175-8664-385317d067c9/_history/1",
            "etag": "W/\"1\"",
            "lastModified": "2022-02-10T09:35:11+00:00"
          }
        }
      ]
    }
    ```

??? note "connect"
    The `connect` operation proxies a FHIR repository so that any type of FHIR API request is routed to it. Use this operation to expose a FHIR server as a FHIR API through the integration layer in a controlled manner.

    The operation sends the request to the FHIR repository with the same HTTP method, and with the request path that follows the API context. Use the correct HTTP method, headers, and the full resource path in the request.
    <table>
        <tr>
            <th>Parameter Name</th>
            <th>Description</th>
            <th>Required</th>
        </tr>
        <tr>
            <td><code>urlRewrite</code></td>
            <td>Whether to rewrite the FHIR repository URL in the response.</td>
            <td>No</td>
        </tr>
    </table>

    **Sample configuration**

    ```xml
    <api context="/r4" name="FHIRRepositoryConnectorAPI" xmlns="http://ws.apache.org/ns/synapse">
        <resource faultSequence="FhirRepositoryFaultSequence" methods="DELETE POST PUT PATCH GET">
            <inSequence>
                <fhirrepository.init/>
                <fhirrepository.connect>
                    <urlRewrite>true</urlRewrite>
                </fhirrepository.connect>
                <respond/>
            </inSequence>
        </resource>
    </api>
    ```

    **Sample requests**

    The following request retrieves patients by name.

    ```bash
    curl -v -X GET "http://localhost:8290/r4/Patient?name=Nisini"
    ```

    The following request creates a new patient resource.

    ```bash
    curl -v -X POST http://localhost:8290/r4/Patient -H "Content-Type: application/json" -d @data.json
    ```

    The following request updates an existing patient resource by its ID.

    ```bash
    curl -v -X PUT http://localhost:8290/r4/Patient/0e906902-a4b6-4bd7-83cf-0bd6a5968baa -H "Content-Type: application/json" -d @data.json
    ```

    The following request deletes a patient resource.

    ```bash
    curl -v -X DELETE http://localhost:8290/r4/Patient/b3aa84ff-2958-4525-8cb1-82512f6bb145
    ```

    The following request updates an existing resource by posting a set of changes to it.

    ```bash
    curl -v -X PATCH http://localhost:8290/r4/Patient/94f24813-9fe7-4191-a9dc-733909a6d591 -H "Content-Type: application/json-patch+json" -d @patch.json
    ```

    The following is a sample payload (`patch.json`).

    ```json
    [
      {
        "op": "replace",
        "path": "/birthDate",
        "value": "1999-09-16"
      }
    ]
    ```

    !!! note
        - Use `application/json-patch+json` as the content type of patch requests, and configure the message builder and formatter as described in [Set up the FHIR Repository Connector]({{base_path}}/reference/connectors/fhir-repository-connector/fhir-repository-connector-configuration/#configure-the-message-builder-and-formatter-for-the-patch-operation).
        - The Azure FHIR server supports only JSON patches.

??? note "create"
    The `create` operation creates a new resource with a server-assigned ID. It posts the resource in the request payload to the FHIR repository.
    <table>
        <tr>
            <th>Parameter Name</th>
            <th>Description</th>
            <th>Required</th>
        </tr>
        <tr>
            <td><code>resourceType</code></td>
            <td>The type of the resource. For example, <code>Patient</code>.</td>
            <td>Yes</td>
        </tr>
        <tr>
            <td><code>urlRewrite</code></td>
            <td>Whether to rewrite the FHIR repository URL in the response.</td>
            <td>No</td>
        </tr>
    </table>

    **Sample configuration**

    ```xml
    <api context="/r4" name="FHIRRepositoryConnectorAPI" xmlns="http://ws.apache.org/ns/synapse">
        <resource faultSequence="FhirRepositoryFaultSequence" methods="POST">
            <inSequence>
                <fhirrepository.init/>
                <fhirrepository.create>
                    <resourceType>Patient</resourceType>
                    <urlRewrite>true</urlRewrite>
                </fhirrepository.create>
                <respond/>
            </inSequence>
        </resource>
    </api>
    ```

    **Sample request**

    ```bash
    curl -v -X POST http://localhost:8290/r4 -H "Content-Type: application/json" -d @data.json
    ```

??? note "delete"
    The `delete` operation deletes a resource.
    <table>
        <tr>
            <th>Parameter Name</th>
            <th>Description</th>
            <th>Required</th>
        </tr>
        <tr>
            <td><code>resourceType</code></td>
            <td>The type of the resource. For example, <code>Patient</code>.</td>
            <td>Yes</td>
        </tr>
        <tr>
            <td><code>id</code></td>
            <td>The logical ID of the resource. For example, <code>61db4f41-2a28-4647-914c-72f3558bcaaf</code>.</td>
            <td>Yes</td>
        </tr>
        <tr>
            <td><code>urlRewrite</code></td>
            <td>Whether to rewrite the FHIR repository URL in the response.</td>
            <td>No</td>
        </tr>
    </table>

    **Sample configuration**

    ```xml
    <api context="/r4" name="FHIRRepositoryConnectorAPI" xmlns="http://ws.apache.org/ns/synapse">
        <resource faultSequence="FhirRepositoryFaultSequence" methods="DELETE">
            <inSequence>
                <fhirrepository.init/>
                <fhirrepository.delete>
                    <resourceType>Patient</resourceType>
                    <id>8e76bd23-e065-4921-b90d-6116d3a0dbe2</id>
                </fhirrepository.delete>
                <respond/>
            </inSequence>
        </resource>
    </api>
    ```

    **Sample request**

    ```bash
    curl -v -X DELETE http://localhost:8290/r4
    ```

??? note "getCapabilityStatement"
    The `getCapabilityStatement` operation retrieves the capability statement of the FHIR server.
    <table>
        <tr>
            <th>Parameter Name</th>
            <th>Description</th>
            <th>Required</th>
        </tr>
        <tr>
            <td><code>urlRewrite</code></td>
            <td>Whether to rewrite the FHIR repository URL in the response.</td>
            <td>No</td>
        </tr>
    </table>

    **Sample configuration**

    ```xml
    <api context="/r4" name="FHIRRepositoryConnectorAPI" xmlns="http://ws.apache.org/ns/synapse">
        <resource faultSequence="FhirRepositoryFaultSequence" methods="GET">
            <inSequence>
                <fhirrepository.init/>
                <fhirrepository.getCapabilityStatement>
                    <urlRewrite>true</urlRewrite>
                </fhirrepository.getCapabilityStatement>
                <respond/>
            </inSequence>
        </resource>
    </api>
    ```

    **Sample request**

    ```bash
    curl -v -X GET http://localhost:8290/r4
    ```

??? note "patch"
    The `patch` operation updates an existing resource by posting a set of changes to it. Use `application/json-patch+json` as the content type, and configure the message builder and formatter as described in [Set up the FHIR Repository Connector]({{base_path}}/reference/connectors/fhir-repository-connector/fhir-repository-connector-configuration/#configure-the-message-builder-and-formatter-for-the-patch-operation).
    <table>
        <tr>
            <th>Parameter Name</th>
            <th>Description</th>
            <th>Required</th>
        </tr>
        <tr>
            <td><code>resourceType</code></td>
            <td>The type of the resource. For example, <code>Patient</code>.</td>
            <td>Yes</td>
        </tr>
        <tr>
            <td><code>id</code></td>
            <td>The logical ID of the resource. For example, <code>61db4f41-2a28-4647-914c-72f3558bcaaf</code>.</td>
            <td>Yes</td>
        </tr>
        <tr>
            <td><code>urlRewrite</code></td>
            <td>Whether to rewrite the FHIR repository URL in the response.</td>
            <td>No</td>
        </tr>
    </table>

    **Sample configuration**

    ```xml
    <api context="/r4" name="FHIRRepositoryConnectorAPI" xmlns="http://ws.apache.org/ns/synapse">
        <resource faultSequence="FhirRepositoryFaultSequence" methods="PATCH">
            <inSequence>
                <fhirrepository.init/>
                <fhirrepository.patch>
                    <resourceType>Patient</resourceType>
                    <id>5fdd5542-721e-4704-882d-912279af6b3a</id>
                    <urlRewrite>true</urlRewrite>
                </fhirrepository.patch>
                <respond/>
            </inSequence>
        </resource>
    </api>
    ```

    **Sample request**

    ```bash
    curl -v -X PATCH http://localhost:8290/r4 -H "Content-Type: application/json-patch+json" -d @patch.json
    ```

??? note "readById"
    The `readById` operation retrieves a resource using its ID.
    <table>
        <tr>
            <th>Parameter Name</th>
            <th>Description</th>
            <th>Required</th>
        </tr>
        <tr>
            <td><code>resourceType</code></td>
            <td>The type of the resource. For example, <code>Patient</code>.</td>
            <td>Yes</td>
        </tr>
        <tr>
            <td><code>id</code></td>
            <td>The logical ID of the resource. For example, <code>61db4f41-2a28-4647-914c-72f3558bcaaf</code>.</td>
            <td>Yes</td>
        </tr>
        <tr>
            <td><code>urlRewrite</code></td>
            <td>Whether to rewrite the FHIR repository URL in the response.</td>
            <td>No</td>
        </tr>
    </table>

    **Sample configuration**

    ```xml
    <api context="/r4" name="FHIRRepositoryConnectorAPI" xmlns="http://ws.apache.org/ns/synapse">
        <resource faultSequence="FhirRepositoryFaultSequence" methods="GET">
            <inSequence>
                <fhirrepository.init/>
                <fhirrepository.readById>
                    <resourceType>Patient</resourceType>
                    <id>5fdd5542-721e-4704-882d-912279af6b3a</id>
                    <urlRewrite>true</urlRewrite>
                </fhirrepository.readById>
                <respond/>
            </inSequence>
        </resource>
    </api>
    ```

    **Sample request**

    ```bash
    curl -v -X GET http://localhost:8290/r4
    ```

??? note "search"
    The `search` operation searches resources using query parameters.
    <table>
        <tr>
            <th>Parameter Name</th>
            <th>Description</th>
            <th>Required</th>
        </tr>
        <tr>
            <td><code>resourceType</code></td>
            <td>The type of the resource. For example, <code>Patient</code>.</td>
            <td>Yes</td>
        </tr>
        <tr>
            <td><code>queryParameters</code></td>
            <td>The search parameters and their values. For example, <code>name=Sandamini</code>.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>urlRewrite</code></td>
            <td>Whether to rewrite the FHIR repository URL in the response.</td>
            <td>No</td>
        </tr>
    </table>

    **Sample configuration**

    ```xml
    <api context="/r4" name="FHIRRepositoryConnectorAPI" xmlns="http://ws.apache.org/ns/synapse">
        <resource faultSequence="FhirRepositoryFaultSequence" methods="GET">
            <inSequence>
                <fhirrepository.init/>
                <fhirrepository.search>
                    <resourceType>Patient</resourceType>
                    <queryParameters>name=Nisini</queryParameters>
                    <urlRewrite>true</urlRewrite>
                </fhirrepository.search>
                <respond/>
            </inSequence>
        </resource>
    </api>
    ```

    **Sample request**

    ```bash
    curl -v -X GET http://localhost:8290/r4
    ```

??? note "update"
    The `update` operation updates an existing resource by its ID.
    <table>
        <tr>
            <th>Parameter Name</th>
            <th>Description</th>
            <th>Required</th>
        </tr>
        <tr>
            <td><code>resourceType</code></td>
            <td>The type of the resource. For example, <code>Patient</code>.</td>
            <td>Yes</td>
        </tr>
        <tr>
            <td><code>id</code></td>
            <td>The logical ID of the resource. For example, <code>61db4f41-2a28-4647-914c-72f3558bcaaf</code>.</td>
            <td>Yes</td>
        </tr>
        <tr>
            <td><code>urlRewrite</code></td>
            <td>Whether to rewrite the FHIR repository URL in the response.</td>
            <td>No</td>
        </tr>
    </table>

    **Sample configuration**

    ```xml
    <api context="/r4" name="FHIRRepositoryConnectorAPI" xmlns="http://ws.apache.org/ns/synapse">
        <resource faultSequence="FhirRepositoryFaultSequence" methods="PUT">
            <inSequence>
                <fhirrepository.init/>
                <fhirrepository.update>
                    <resourceType>Patient</resourceType>
                    <id>5fdd5542-721e-4704-882d-912279af6b3a</id>
                    <urlRewrite>true</urlRewrite>
                </fhirrepository.update>
                <respond/>
            </inSequence>
        </resource>
    </api>
    ```

    **Sample request**

    ```bash
    curl -v -X PUT http://localhost:8290/r4 -H "Content-Type: application/json" -d @data.json
    ```

??? note "vread"
    The `vread` operation reads the state of a specific version of a resource.
    <table>
        <tr>
            <th>Parameter Name</th>
            <th>Description</th>
            <th>Required</th>
        </tr>
        <tr>
            <td><code>resourceType</code></td>
            <td>The type of the resource. For example, <code>Patient</code>.</td>
            <td>Yes</td>
        </tr>
        <tr>
            <td><code>id</code></td>
            <td>The logical ID of the resource. For example, <code>61db4f41-2a28-4647-914c-72f3558bcaaf</code>.</td>
            <td>Yes</td>
        </tr>
        <tr>
            <td><code>versionId</code></td>
            <td>The version ID of the resource.</td>
            <td>Yes</td>
        </tr>
        <tr>
            <td><code>urlRewrite</code></td>
            <td>Whether to rewrite the FHIR repository URL in the response.</td>
            <td>No</td>
        </tr>
    </table>

    **Sample configuration**

    ```xml
    <api context="/r4" name="FHIRRepositoryConnectorAPI" xmlns="http://ws.apache.org/ns/synapse">
        <resource faultSequence="FhirRepositoryFaultSequence" methods="GET">
            <inSequence>
                <fhirrepository.init/>
                <fhirrepository.vread>
                    <resourceType>Patient</resourceType>
                    <id>5fdd5542-721e-4704-882d-912279af6b3a</id>
                    <versionId>1</versionId>
                    <urlRewrite>true</urlRewrite>
                </fhirrepository.vread>
                <respond/>
            </inSequence>
        </resource>
    </api>
    ```

    **Sample request**

    ```bash
    curl -v -X GET http://localhost:8290/r4
    ```
