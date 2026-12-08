# Error Handling in the FHIR Repository Connector

If an error occurs in the FHIR Repository connector, the connector throws a Synapse exception, which triggers the fault sequence of your API resource.

## Fault sequence

The following fault sequence creates a FHIR `OperationOutcome` resource from the error details and responds with it.

```xml
<?xml version="1.0" encoding="UTF-8"?>
<sequence name="FhirRepositoryFaultSequence" trace="disable" xmlns="http://ws.apache.org/ns/synapse">
    <log level="custom">
        <property expression="$ctx:_OH_PROP_FHIR_ERROR_DETAIL_CODE" name="_OH_PROP_FHIR_ERROR_DETAIL_CODE"/>
        <property expression="$ctx:_OH_PROP_FHIR_ERROR_DETAIL_DISPLAY" name="_OH_PROP_FHIR_ERROR_DETAIL_DISPLAY"/>
    </log>
    <fhirOperationOutcome.create>
        <objectId>FAULT_RESPONSE_OBJ</objectId>
        <issue.severity>{$ctx:_OH_PROP_FHIR_ERROR_SEVERITY_}</issue.severity>
        <issue.details.coding.system>{$ctx:_OH_PROP_FHIR_ERROR_DETAIL_SYSTEM_}</issue.details.coding.system>
        <issue.details.coding.code>{$ctx:_OH_PROP_FHIR_ERROR_DETAIL_CODE_}</issue.details.coding.code>
        <issue.details.coding.display>{$ctx:_OH_PROP_FHIR_ERROR_DETAIL_DISPLAY_}</issue.details.coding.display>
        <issue.diagnostics>{$ctx:_OH_PROP_FHIR_ERROR_DIAGNOSTICS_}</issue.diagnostics>
        <issue.code>{$ctx:_OH_PROP_FHIR_ERROR_CODE_}</issue.code>
    </fhirOperationOutcome.create>
    <fhirBase.serialize>
        <objectId>FAULT_RESPONSE_OBJ</objectId>
    </fhirBase.serialize>
    <respond/>
</sequence>
```

!!! note
    - Set this sequence as the fault sequence of each API resource that uses the connector.
    - The `fhirOperationOutcome.create` and `fhirBase.serialize` operations in this sample are not part of the FHIR Repository connector. Add the connectors that provide these operations to your project, or replace them with your own error response.

## Error properties

The connector populates the following properties according to the error that occurs.

### _OH_PROP_FHIR_ERROR_SEVERITY

Indicates whether the issue is a variation from successful processing. This property can have the following values.

| Code        | Display     | Definition                                                                                                                                      |
|-------------|-------------|-------------------------------------------------------------------------------------------------------------------------------------------------|
| `fatal`       | Fatal       | The issue caused the action to fail and no further checking could be performed.                                                                 |
| `error`       | Error       | The issue is sufficiently important to cause the action to fail.                                                                                |
| `warning`     | Warning     | The issue is not important enough to cause the action to fail, but may cause it to be performed suboptimally or in a way that is not as desired. |
| `information` | Information | The issue has no relation to the degree of success of the action.                                                                                |

### _OH_PROP_FHIR_ERROR_CODE

Describes the type of the issue. The system that creates an `OperationOutcome` chooses the most applicable code from the IssueType value set, and may also provide its own code for the error in the details element. This property can have the following values.

| Code    | Display                  | Definition                                                                                                                                                                                                  |
|---------|--------------------------|-------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|
| `invalid` | Invalid Content          | The content is invalid against the specification or a profile.                                                                                                                                                      |
| `login`   | Login Required           | The client needs to initiate an authentication process.                                                                                                                                                     |

### _OH_PROP_FHIR_ERROR_DETAIL_CODE

A symbol in the syntax defined by the system. The symbol may be a predefined code or an expression in a syntax defined by the coding system.

For example, if the code is `invalid`, this property is `Invalid Content`.

### _OH_PROP_FHIR_ERROR_DETAIL_SYSTEM

The identification of the code system that defines the meaning of the symbol in the code.

For example, `https://healthcare.wso2.org/CodeSystem/operation-outcome`.

### _OH_PROP_FHIR_ERROR_DETAIL_DISPLAY

A representation of the meaning of the code in the system, following the rules of the system.

For example, if the resource ID is missing in the integration, this property is `Invalid resource Id`.

### _OH_PROP_FHIR_ERROR_DIAGNOSTICS

Additional diagnostic information about the issue.

For example, if the resource ID is missing in the integration, this property is `Operation was not attempted because the resource Id is not presented`.

For more details, see the [OperationOutcome resource](https://www.hl7.org/fhir/operationoutcome.html#resource) in the FHIR specification.
