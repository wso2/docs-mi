# Epic Connector Reference

The following operations allow you to work with the Epic connector. Click an operation name to see parameter details and samples on how to use it.

---

## Initialize the connector

Add the `<epicFhirR4.init>` element to your configuration before you carry out any other Epic operation. For the parameters of the `init` operation, see [Set up the Epic Connector]({{base_path}}/reference/connectors/epic-connector/epic-connector-configuration/).

## Common parameters

The following parameters are common to the `create`, `readById`, `update`, and search operations.

- `enableUrlRewrite`: Whether to replace the base URL in the response payload. The value can be `True` or `False`.
- `baseUrl`: The URL to replace in the response payload when `enableUrlRewrite` is `True`. If you do not set this parameter, the base URL of the `init` operation is used.
- `serverUrl`: The public server URL to use in the response payload when `enableUrlRewrite` is `True`.

Search parameters that support ranges, such as dates and counts, have a `<parameter>SearchBy` parameter. Set it to `Value` (the default) to search by the value of the `<parameter>` parameter, or to `Range` to search by the values of the `<parameter>LowerBound` and `<parameter>UpperBound` parameters. For example, use `dateSearchBy`, `date`, `dateLowerBound`, and `dateUpperBound` to search by date.

Use the `additionalSearchParameters` parameter of a search operation to pass search parameters that the operation does not cover.

---

## Operations

??? note "create"
    The `create` operation creates a new resource in the Epic system.
    <table>
        <tr>
            <th>Parameter Name</th>
            <th>Description</th>
            <th>Required</th>
        </tr>
        <tr>
            <td><code>type</code></td>
            <td>The type of the resource to be created.</td>
            <td>Yes</td>
        </tr>
    </table>

    **Sample configuration**

    ```xml
    <epicFhirR4.create>
        <type>Patient</type>
    </epicFhirR4.create>
    ```

??? note "getCapabilityStatement"
    The `getCapabilityStatement` operation retrieves the CapabilityStatement resource from the Epic system.

    **Sample configuration**

    ```xml
    <epicFhirR4.getCapabilityStatement/>
    ```

??? note "readById"
    The `readById` operation retrieves a resource by its ID from the Epic system.
    <table>
        <tr>
            <th>Parameter Name</th>
            <th>Description</th>
            <th>Required</th>
        </tr>
        <tr>
            <td><code>type</code></td>
            <td>The type of the resource.</td>
            <td>Yes</td>
        </tr>
        <tr>
            <td><code>id</code></td>
            <td>The logical Id of the resource.</td>
            <td>Yes</td>
        </tr>
    </table>

    **Sample configuration**

    ```xml
    <epicFhirR4.readById>
        <type>Patient</type>
        <id>{$ctx:patientId}</id>
    </epicFhirR4.readById>
    ```

??? note "searchAccount"
    The `searchAccount` operation searches for account resources in the Epic system.
    <table>
        <tr>
            <th>Parameter Name</th>
            <th>Description</th>
            <th>Required</th>
        </tr>
        <tr>
            <td><code>id</code></td>
            <td>FHIR resource IDs for the desired resources. If <code>_id</code> is used in a search, all other parameters will be ignored.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>countSearchBy</code></td>
            <td>Number of results per page search parameter.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>countUpperBound</code></td>
            <td>Upper bound for the number of results per page.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>countLowerBound</code></td>
            <td>Lower bound for the number of results per page.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>count</code></td>
            <td>Number of results per page.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>additionalSearchParameters</code></td>
            <td>Additional search parameters not covered by other parameters.</td>
            <td>No</td>
        </tr>
    </table>

??? note "searchAdverseEvent"
    The `searchAdverseEvent` operation searches for adverse event resources in the Epic system.
    <table>
        <tr>
            <th>Parameter Name</th>
            <th>Description</th>
            <th>Required</th>
        </tr>
        <tr>
            <td><code>seriousness</code></td>
            <td>Refine a search for AdverseEvent resources by seriousness of the event. Serious and Non-serious are the only supported values.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>study</code></td>
            <td>Search for AdverseEvent resources for a specified study ID.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>subject</code></td>
            <td>Search for AdverseEvent resources for a specified patient ID.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>actuality</code></td>
            <td>The actuality of the adverse event (e.g., actual, potential).</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>category</code></td>
            <td>The category of the adverse event (e.g., product problem, medication error).</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>dateSearchBy</code></td>
            <td>Date-related search parameter.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>dateUpperBound</code></td>
            <td>Upper bound for date search.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>dateLowerBound</code></td>
            <td>Lower bound for date search.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>date</code></td>
            <td>The date when the adverse event occurred.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>event</code></td>
            <td>The specific event that occurred.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>location</code></td>
            <td>Location where the adverse event occurred.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>recorder</code></td>
            <td>Person or device recording the adverse event.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>resultingcondition</code></td>
            <td>Condition that resulted from the adverse event.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>severity</code></td>
            <td>The severity of the adverse event (e.g., mild, moderate, severe).</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>substance</code></td>
            <td>The substance involved in the adverse event.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>id</code></td>
            <td>FHIR resource IDs for the desired resources. If <code>_id</code> is used in a search, all other parameters will be ignored.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>countSearchBy</code></td>
            <td>Number of results per page search parameter.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>countUpperBound</code></td>
            <td>Upper bound for the number of results per page.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>countLowerBound</code></td>
            <td>Lower bound for the number of results per page.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>count</code></td>
            <td>Number of results per page.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>additionalSearchParameters</code></td>
            <td>Additional search parameters not covered by other parameters.</td>
            <td>No</td>
        </tr>
    </table>

??? note "searchAllergyIntolerance"
    The `searchAllergyIntolerance` operation searches for allergy intolerance resources in the Epic system.
    <table>
        <tr>
            <th>Parameter Name</th>
            <th>Description</th>
            <th>Required</th>
        </tr>
        <tr>
            <td><code>clinicalStatus</code></td>
            <td>The clinical status of the allergy or intolerance (e.g., active, inactive).</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>patient</code></td>
            <td>The patient for whom the allergy or intolerance is recorded.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>asserter</code></td>
            <td>The source of the information about the allergy or intolerance.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>category</code></td>
            <td>Category of the allergy or intolerance (e.g., food, medication).</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>code</code></td>
            <td>The code for the allergy or intolerance.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>criticality</code></td>
            <td>The criticality of the allergy or intolerance (e.g., high, low).</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>dateSearchBy</code></td>
            <td>Date-related search parameter.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>dateUpperBound</code></td>
            <td>Upper bound for date search.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>dateLowerBound</code></td>
            <td>Lower bound for date search.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>date</code></td>
            <td>Date the allergy or intolerance was recorded or updated.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>identifier</code></td>
            <td>Unique identifier for the allergy or intolerance.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>lastDateSearchBy</code></td>
            <td>Last date-related search parameter.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>lastDateUpperBound</code></td>
            <td>Upper bound for last date search.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>lastDateLowerBound</code></td>
            <td>Lower bound for last date search.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>lastDate</code></td>
            <td>The last occurrence date of the allergy or intolerance.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>manifestation</code></td>
            <td>Clinical symptoms or manifestations of the allergy or intolerance.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>onsetSearchBy</code></td>
            <td>Onset date-related search parameter.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>onsetUpperBound</code></td>
            <td>Upper bound for onset date search.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>onsetLowerBound</code></td>
            <td>Lower bound for onset date search.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>onset</code></td>
            <td>The date or period when the allergy or intolerance first manifested.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>recorder</code></td>
            <td>Person or device recording the allergy or intolerance.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>route</code></td>
            <td>The route of exposure to the allergen (e.g., inhalation, ingestion).</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>severity</code></td>
            <td>The severity of the allergy or intolerance (e.g., mild, moderate, severe).</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>type</code></td>
            <td>The type of the allergy or intolerance (e.g., allergy, intolerance).</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>verificationStatus</code></td>
            <td>The verification status of the allergy or intolerance (e.g., confirmed, unconfirmed).</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>id</code></td>
            <td>FHIR resource IDs for the desired resources. If <code>_id</code> is used in a search, all other parameters will be ignored.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>countSearchBy</code></td>
            <td>Number of results per page search parameter.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>countUpperBound</code></td>
            <td>Upper bound for the number of results per page.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>countLowerBound</code></td>
            <td>Lower bound for the number of results per page.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>count</code></td>
            <td>Number of results per page.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>additionalSearchParameters</code></td>
            <td>Additional search parameters not covered by other parameters.</td>
            <td>No</td>
        </tr>
    </table>

??? note "searchAppointment"
    The `searchAppointment` operation searches for appointment resources in the Epic system.
    <table>
        <tr>
            <th>Parameter Name</th>
            <th>Description</th>
            <th>Required</th>
        </tr>
        <tr>
            <td><code>dateSearchBy</code></td>
            <td>Date-related search parameter.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>dateUpperBound</code></td>
            <td>Upper bound for date search.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>dateLowerBound</code></td>
            <td>Lower bound for date search.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>date</code></td>
            <td>Date of the appointment.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>identifier</code></td>
            <td>Unique identifier for the appointment.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>patient</code></td>
            <td>Search for Appointment resources for a specified patient ID.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>serviceCategory</code></td>
            <td>Search on the type of appointment. Enter <code>surgery</code> for scheduled surgery appointments, and <code>appointment</code> for all other types of appointments.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>status</code></td>
            <td>The status of the appointment (e.g., booked, cancelled).</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>actor</code></td>
            <td>The practitioner or patient involved in the appointment.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>appointmentType</code></td>
            <td>The type of appointment (e.g., follow-up, consultation).</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>basedOn</code></td>
            <td>The referral or request that the appointment is based on.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>location</code></td>
            <td>The location where the appointment takes place.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>partStatus</code></td>
            <td>The status of the participant in the appointment (e.g., accepted, declined).</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>practitioner</code></td>
            <td>The practitioner who is responsible for the appointment.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>reasonCode</code></td>
            <td>The reason for the appointment, coded using standard codes.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>reasonReference</code></td>
            <td>A reference to the condition or other reason for the appointment.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>serviceType</code></td>
            <td>The type of service being offered in the appointment (e.g., general practice, surgery).</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>slot</code></td>
            <td>The slot in which the appointment is scheduled.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>specialty</code></td>
            <td>The specialty of the practitioner involved in the appointment.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>supportingInfo</code></td>
            <td>Additional information supporting the appointment.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>id</code></td>
            <td>FHIR resource IDs for the desired resources. If <code>_id</code> is used in a search, all other parameters will be ignored.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>countSearchBy</code></td>
            <td>Number of results per page search parameter.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>countUpperBound</code></td>
            <td>Upper bound for the number of results per page.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>countLowerBound</code></td>
            <td>Lower bound for the number of results per page.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>count</code></td>
            <td>Number of results per page.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>additionalSearchParameters</code></td>
            <td>Additional search parameters not covered by other parameters.</td>
            <td>No</td>
        </tr>
    </table>

??? note "searchBinary"
    The `searchBinary` operation searches for binary resources in the Epic system.
    <table>
        <tr>
            <th>Parameter Name</th>
            <th>Description</th>
            <th>Required</th>
        </tr>
        <tr>
            <td><code>id</code></td>
            <td>FHIR resource IDs for the desired resources. If <code>_id</code> is used in a search, all other parameters will be ignored.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>countSearchBy</code></td>
            <td>Number of results per page search parameter.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>countUpperBound</code></td>
            <td>Upper bound for the number of results per page.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>countLowerBound</code></td>
            <td>Lower bound for the number of results per page.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>count</code></td>
            <td>Number of results per page.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>additionalSearchParameters</code></td>
            <td>Additional search parameters not covered by other parameters.</td>
            <td>No</td>
        </tr>
    </table>

??? note "searchBodyStructure"
    The `searchBodyStructure` operation searches for body structure resources in the Epic system.
    <table>
        <tr>
            <th>Parameter Name</th>
            <th>Description</th>
            <th>Required</th>
        </tr>
        <tr>
            <td><code>location</code></td>
            <td>Refine a search for BodyStructure resources by identifier. Enter using the structure <code>[system]|[search string]</code>.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>morphology</code></td>
            <td>Refine a search for BodyStructure resources by morphology (e.g., anatomical structure).</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>patient</code></td>
            <td>Search for BodyStructure resources for a specified patient ID. You can use <code>patient</code> or <code>subject</code> equivalently, but they cannot be used at the same time for different references.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>subject</code></td>
            <td>Search for BodyStructure resources for a specified patient ID. You can use <code>patient</code> or <code>subject</code> equivalently, but they cannot be used at the same time for different references.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>id</code></td>
            <td>FHIR resource IDs for the desired resources. If <code>_id</code> is used in a search, all other parameters will be ignored.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>countSearchBy</code></td>
            <td>Number of results per page search parameter.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>countUpperBound</code></td>
            <td>Upper bound for the number of results per page.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>countLowerBound</code></td>
            <td>Lower bound for the number of results per page.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>count</code></td>
            <td>Number of results per page.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>additionalSearchParameters</code></td>
            <td>Additional search parameters not covered by other parameters.</td>
            <td>No</td>
        </tr>
    </table>

??? note "searchCarePlan"
    The `searchCarePlan` operation searches for care plan resources in the Epic system.
    <table>
        <tr>
            <th>Parameter Name</th>
            <th>Description</th>
            <th>Required</th>
        </tr>
        <tr>
            <td><code>activityDateSearchBy</code></td>
            <td>Search based on the date of the activity.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>activityDateUpperBound</code></td>
            <td>Upper bound for the activity date search.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>activityDateLowerBound</code></td>
            <td>Lower bound for the activity date search.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>activityDate</code></td>
            <td>The specific date for the activity.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>category</code></td>
            <td>Search for CarePlans of the given type. This is a required search parameter.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>encounter</code></td>
            <td>Search for CarePlan resources associated with a specified encounter ID.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>partOf</code></td>
            <td>Search for CarePlans that are part of another CarePlan or plan.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>patient</code></td>
            <td>Search for CarePlan resources using a specified patient ID. You can use <code>patient</code> or <code>subject</code> equivalently, but they cannot be used at the same time for different references.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>status</code></td>
            <td>Search for CarePlan resources based on their status (e.g., active, completed).</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>subject</code></td>
            <td>Search for CarePlan resources using a specified patient ID. You can use <code>patient</code> or <code>subject</code> equivalently, but they cannot be used at the same time for different references.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>activityCode</code></td>
            <td>Search for CarePlans based on the code of the activity.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>activityReference</code></td>
            <td>Search for CarePlans based on a reference to an activity.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>basedOn</code></td>
            <td>Search for CarePlans based on the plan that they are based on.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>careTeam</code></td>
            <td>Search for CarePlans that involve a specified care team.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>condition</code></td>
            <td>Search for CarePlans based on a related condition.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>dateSearchBy</code></td>
            <td>Search based on the date field criteria.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>dateUpperBound</code></td>
            <td>Upper bound for the date search.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>dateLowerBound</code></td>
            <td>Lower bound for the date search.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>date</code></td>
            <td>The specific date for the search.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>goal</code></td>
            <td>Search for CarePlans related to a specified goal.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>identifier</code></td>
            <td>Search for CarePlans based on a specified identifier.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>instantiatesCanonical</code></td>
            <td>Search for CarePlans that instantiate a specified canonical resource.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>intent</code></td>
            <td>Search for CarePlans based on their intent (e.g., proposal, plan).</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>performer</code></td>
            <td>Search for CarePlans involving a specific performer.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>replaces</code></td>
            <td>Search for CarePlans that replace a specified plan.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>id</code></td>
            <td>FHIR resource IDs for the desired resources. If <code>_id</code> is used in a search, all other parameters will be ignored.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>countSearchBy</code></td>
            <td>Number of results per page search parameter.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>countUpperBound</code></td>
            <td>Upper bound for the number of results per page.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>countLowerBound</code></td>
            <td>Lower bound for the number of results per page.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>count</code></td>
            <td>Number of results per page.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>additionalSearchParameters</code></td>
            <td>Additional search parameters not covered by other parameters.</td>
            <td>No</td>
        </tr>
    </table>

??? note "searchCareTeam"
    The `searchCareTeam` operation searches for care team resources in the Epic system.
    <table>
        <tr>
            <th>Parameter Name</th>
            <th>Description</th>
            <th>Required</th>
        </tr>
        <tr>
            <td><code>patient</code></td>
            <td>Search for CareTeam resources using a specified patient ID. You can use <code>patient</code> or <code>subject</code> equivalently, but they cannot be used at the same time for different references.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>status</code></td>
            <td>Refine a search based on the CareTeam's status. Currently only <code>active</code> is supported.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>subject</code></td>
            <td>Search for CareTeam resources using a specified patient ID. You can use <code>patient</code> or <code>subject</code> equivalently, but they cannot be used at the same time for different references.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>category</code></td>
            <td>Search for CareTeam resources by category or type (e.g., multidisciplinary, specialty).</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>dateSearchBy</code></td>
            <td>Search based on the date field criteria.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>dateUpperBound</code></td>
            <td>Upper bound for the date search.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>dateLowerBound</code></td>
            <td>Lower bound for the date search.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>date</code></td>
            <td>The specific date for the search.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>encounter</code></td>
            <td>Search for CareTeam resources associated with a specific encounter ID.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>identifier</code></td>
            <td>Search for CareTeam resources based on a specified identifier.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>participant</code></td>
            <td>Search for CareTeam resources based on a specified participant ID.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>id</code></td>
            <td>FHIR resource IDs for the desired resources. If <code>_id</code> is used in a search, all other parameters will be ignored.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>countSearchBy</code></td>
            <td>Number of results per page search parameter.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>countUpperBound</code></td>
            <td>Upper bound for the number of results per page.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>countLowerBound</code></td>
            <td>Lower bound for the number of results per page.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>count</code></td>
            <td>Number of results per page.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>additionalSearchParameters</code></td>
            <td>Additional search parameters not covered by other parameters.</td>
            <td>No</td>
        </tr>
    </table>

??? note "searchCommunication"
    The `searchCommunication` operation searches for communication resources in the Epic system.
    <table>
        <tr>
            <th>Parameter Name</th>
            <th>Description</th>
            <th>Required</th>
        </tr>
        <tr>
            <td><code>basedOn</code></td>
            <td>Search for Communication resources based on the related <code>basedOn</code> reference.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>category</code></td>
            <td>Refine a search to include only Communication resources with the given categories.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>encounter</code></td>
            <td>Refine a search to include Communication resources from only the encounters provided.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>partOf</code></td>
            <td>Search for Communication resources related to a specific part of another resource.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>patient</code></td>
            <td>Search for Communication resources for a specified patient ID. You can use <code>patient</code> or <code>subject</code> equivalently, but they cannot be used at the same time for different references.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>subject</code></td>
            <td>Search for Communication resources for a specified patient ID. You can use <code>patient</code> or <code>subject</code> equivalently, but they cannot be used at the same time for different references.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>identifier</code></td>
            <td>Search for Communication resources based on a specified identifier.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>instantiatesCanonical</code></td>
            <td>Search for Communication resources that are instantiated based on the given canonical reference.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>medium</code></td>
            <td>Search for Communication resources based on the communication medium (e.g., email, phone).</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>receivedSearchBy</code></td>
            <td>Search based on the criteria for the received date.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>receivedUpperBound</code></td>
            <td>Upper bound for the received date search.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>receivedLowerBound</code></td>
            <td>Lower bound for the received date search.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>received</code></td>
            <td>Specific received date for the search.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>recipient</code></td>
            <td>Search for Communication resources by recipient ID.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>sender</code></td>
            <td>Search for Communication resources by sender ID.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>sentSearchBy</code></td>
            <td>Search based on the criteria for the sent date.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>sentUpperBound</code></td>
            <td>Upper bound for the sent date search.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>sentLowerBound</code></td>
            <td>Lower bound for the sent date search.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>sent</code></td>
            <td>Specific sent date for the search.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>status</code></td>
            <td>Search for Communication resources by status (e.g., completed, in-progress).</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>id</code></td>
            <td>FHIR resource IDs for the desired resources. If <code>_id</code> is used in a search, all other parameters will be ignored.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>countSearchBy</code></td>
            <td>Number of results per page search parameter.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>countUpperBound</code></td>
            <td>Upper bound for the number of results per page.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>countLowerBound</code></td>
            <td>Lower bound for the number of results per page.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>count</code></td>
            <td>Number of results per page.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>additionalSearchParameters</code></td>
            <td>Additional search parameters not covered by other parameters.</td>
            <td>No</td>
        </tr>
    </table>

??? note "searchCondition"
    The `searchCondition` operation searches for condition resources in the Epic system.
    <table>
        <tr>
            <th>Parameter Name</th>
            <th>Description</th>
            <th>Required</th>
        </tr>
        <tr>
            <td><code>abatementDateSearchBy</code></td>
            <td>Search based on the criteria for the abatement date.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>abatementDateUpperBound</code></td>
            <td>Search for Conditions with a specified upper bound for the abatement date.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>abatementDateLowerBound</code></td>
            <td>Search for Conditions with a specified lower bound for the abatement date.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>abatementDate</code></td>
            <td>Search for Conditions with a specific abatement date.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>category</code></td>
            <td>Search for Condition resources by category.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>clinicalStatus</code></td>
            <td>Refine a search by clinical status. Only <code>inactive</code>, <code>resolved</code>, and <code>active</code> are supported for health concerns and problem list items. Only <code>inactive</code> and <code>active</code> are supported for infections.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>code</code></td>
            <td>Search for Conditions with a specific code.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>encounter</code></td>
            <td>Search for Condition resources for specific encounters.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>onsetDateSearchBy</code></td>
            <td>Search based on the criteria for the onset date.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>onsetDateUpperBound</code></td>
            <td>Search for Conditions with a specified upper bound for the onset date.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>onsetDateLowerBound</code></td>
            <td>Search for Conditions with a specified lower bound for the onset date.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>onsetDate</code></td>
            <td>Search for Conditions with a specific onset date.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>patient</code></td>
            <td>Search for Condition resources for a specified patient ID. You can use <code>patient</code> or <code>subject</code> equivalently, but they cannot be used at the same time for different references.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>recordedDateSearchBy</code></td>
            <td>Search based on the criteria for the recorded date.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>recordedDateUpperBound</code></td>
            <td>Search for Conditions with a specified upper bound for the recorded date.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>recordedDateLowerBound</code></td>
            <td>Search for Conditions with a specified lower bound for the recorded date.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>recordedDate</code></td>
            <td>Search for Conditions with a specific recorded date.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>subject</code></td>
            <td>Search for Condition resources for a specified patient ID. You can use <code>patient</code> or <code>subject</code> equivalently, but they cannot be used at the same time for different references.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>abatementString</code></td>
            <td>Search for Conditions with a specific abatement string.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>asserter</code></td>
            <td>Search for Conditions based on the asserter (e.g., practitioner, organization).</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>bodySite</code></td>
            <td>Search for Conditions based on the body site affected.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>evidence</code></td>
            <td>Search for Conditions based on the evidence provided.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>evidenceDetail</code></td>
            <td>Search for Conditions based on detailed evidence.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>identifier</code></td>
            <td>Search for Conditions with a specific identifier.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>onsetInfo</code></td>
            <td>Search for Conditions based on onset information.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>severity</code></td>
            <td>Search for Conditions based on severity.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>stage</code></td>
            <td>Search for Conditions based on the stage of the condition.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>verificationStatus</code></td>
            <td>Search for Conditions based on the verification status.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>id</code></td>
            <td>FHIR resource IDs for the desired resources. If <code>_id</code> is used in a search, all other parameters will be ignored.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>countSearchBy</code></td>
            <td>Number of results per page search parameter.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>countUpperBound</code></td>
            <td>Upper bound for the number of results per page.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>countLowerBound</code></td>
            <td>Lower bound for the number of results per page.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>count</code></td>
            <td>Number of results per page.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>additionalSearchParameters</code></td>
            <td>Additional search parameters not covered by other parameters.</td>
            <td>No</td>
        </tr>
    </table>

??? note "searchConsent"
    The `searchConsent` operation searches for consent resources in the Epic system.
    <table>
        <tr>
            <th>Parameter Name</th>
            <th>Description</th>
            <th>Required</th>
        </tr>
        <tr>
            <td><code>category</code></td>
            <td>Search for Consent resources by category.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>patient</code></td>
            <td>Search for Consent resources for a specified patient ID. You can use <code>patient</code> or <code>subject</code> equivalently, but they cannot be used at the same time for different references.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>status</code></td>
            <td>Search for Consent resources by status.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>subject</code></td>
            <td>Search for Consent resources for a specified patient ID. You can use <code>patient</code> or <code>subject</code> equivalently, but they cannot be used at the same time for different references.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>action</code></td>
            <td>Search for Consent resources based on action.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>actor</code></td>
            <td>Search for Consent resources based on actor.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>consentor</code></td>
            <td>Search for Consent resources based on the consentor.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>data</code></td>
            <td>Search for Consent resources based on data.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>dateSearchBy</code></td>
            <td>Search based on the criteria for the date.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>dateUpperBound</code></td>
            <td>Search for Consent resources with a specified upper bound for the date.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>dateLowerBound</code></td>
            <td>Search for Consent resources with a specified lower bound for the date.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>date</code></td>
            <td>Search for Consent resources with a specific date.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>identifier</code></td>
            <td>Search for Consent resources with a specific identifier.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>organization</code></td>
            <td>Search for Consent resources associated with a specific organization.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>periodSearchBy</code></td>
            <td>Search based on the criteria for the period.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>periodUpperBound</code></td>
            <td>Search for Consent resources with a specified upper bound for the period.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>periodLowerBound</code></td>
            <td>Search for Consent resources with a specified lower bound for the period.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>period</code></td>
            <td>Search for Consent resources with a specific period.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>purpose</code></td>
            <td>Search for Consent resources based on purpose.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>scope</code></td>
            <td>Search for Consent resources based on scope.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>securityLabel</code></td>
            <td>Search for Consent resources based on security labels.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>sourceReference</code></td>
            <td>Search for Consent resources based on source reference.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>id</code></td>
            <td>FHIR resource IDs for the desired resources. If <code>_id</code> is used in a search, all other parameters will be ignored.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>countSearchBy</code></td>
            <td>Number of results per page search parameter.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>countUpperBound</code></td>
            <td>Upper bound for the number of results per page.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>countLowerBound</code></td>
            <td>Lower bound for the number of results per page.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>count</code></td>
            <td>Number of results per page.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>additionalSearchParameters</code></td>
            <td>Additional search parameters not covered by other parameters.</td>
            <td>No</td>
        </tr>
    </table>

??? note "searchContract"
    The `searchContract` operation searches for contract resources in the Epic system.
    <table>
        <tr>
            <th>Parameter Name</th>
            <th>Description</th>
            <th>Required</th>
        </tr>
        <tr>
            <td><code>id</code></td>
            <td>FHIR resource IDs for the desired resources. If <code>_id</code> is used in a search, all other parameters will be ignored.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>countSearchBy</code></td>
            <td>Number of results per page search parameter.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>countUpperBound</code></td>
            <td>Upper bound for the number of results per page.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>countLowerBound</code></td>
            <td>Lower bound for the number of results per page.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>count</code></td>
            <td>Number of results per page.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>additionalSearchParameters</code></td>
            <td>Additional search parameters not covered by other parameters.</td>
            <td>No</td>
        </tr>
    </table>

??? note "searchCoverage"
    The `searchCoverage` operation searches for coverage resources in the Epic system.
    <table>
        <tr>
            <th>Parameter Name</th>
            <th>Description</th>
            <th>Required</th>
        </tr>
        <tr>
            <td><code>beneficiary</code></td>
            <td>Search for Coverage resource for a specific patient ID. You can use "patient" or "beneficiary" equivalently, but they cannot be used at the same time for different references.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>patient</code></td>
            <td>Search for Coverage resource for a specific patient ID. You can use "patient" or "beneficiary" equivalently, but they cannot be used at the same time for different references.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>classType</code></td>
            <td>Coverage class type.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>classValue</code></td>
            <td>Coverage class value.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>dependent</code></td>
            <td>Coverage dependent.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>identifier</code></td>
            <td>Coverage identifier.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>payor</code></td>
            <td>Coverage payor.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>policyHolder</code></td>
            <td>Coverage policy holder.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>status</code></td>
            <td>Coverage status.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>subscriber</code></td>
            <td>Coverage subscriber.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>type</code></td>
            <td>Coverage type.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>id</code></td>
            <td>FHIR resource IDs for the desired resources. If <code>_id</code> is used in a search, all other parameters will be ignored.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>countSearchBy</code></td>
            <td>Number of results per page search parameter.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>countUpperBound</code></td>
            <td>Upper bound for the number of results per page.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>countLowerBound</code></td>
            <td>Lower bound for the number of results per page.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>count</code></td>
            <td>Number of results per page.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>additionalSearchParameters</code></td>
            <td>Additional search parameters not covered by other parameters.</td>
            <td>No</td>
        </tr>
    </table>

??? note "searchDevice"
    The `searchDevice` operation searches for device resources in the Epic system.
    <table>
        <tr>
            <th>Parameter Name</th>
            <th>Description</th>
            <th>Required</th>
        </tr>
        <tr>
            <td><code>deviceName</code></td>
            <td>A string that will match the <code>Device.deviceName.name</code> field. Not case sensitive.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>manufacturer</code></td>
            <td>Manufacturer of the device.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>model</code></td>
            <td>Model number of the device.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>patient</code></td>
            <td>The patient in whom this device is implanted. This is a required parameter.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>udiCarrier</code></td>
            <td>The UDI barcode string - matches static UDI.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>udiDi</code></td>
            <td>The UDI device identifier (DI).</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>identifier</code></td>
            <td>Device identifier.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>location</code></td>
            <td>Location of the device.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>organization</code></td>
            <td>Organization associated with the device.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>status</code></td>
            <td>Status of the device.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>type</code></td>
            <td>Type of the device.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>id</code></td>
            <td>FHIR resource IDs for the desired resources. If <code>_id</code> is used in a search, all other parameters will be ignored.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>countSearchBy</code></td>
            <td>Number of results per page search parameter.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>countUpperBound</code></td>
            <td>Upper bound for the number of results per page.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>countLowerBound</code></td>
            <td>Lower bound for the number of results per page.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>count</code></td>
            <td>Number of results per page.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>additionalSearchParameters</code></td>
            <td>Additional search parameters not covered by other parameters.</td>
            <td>No</td>
        </tr>
    </table>

??? note "searchDeviceRequest"
    The `searchDeviceRequest` operation searches for device request resources in the Epic system.
    <table>
        <tr>
            <th>Parameter Name</th>
            <th>Description</th>
            <th>Required</th>
        </tr>
        <tr>
            <td><code>patient</code></td>
            <td>Search for DeviceRequest resource for a specified patient ID.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>status</code></td>
            <td>Search for a DeviceRequest based on a device request status.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>authoredOnSearchBy</code></td>
            <td>Search parameter for the authoredOn date field.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>authoredOnUpperBound</code></td>
            <td>Upper bound for searching DeviceRequests by the authoredOn date.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>authoredOnLowerBound</code></td>
            <td>Lower bound for searching DeviceRequests by the authoredOn date.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>authoredOn</code></td>
            <td>Search for DeviceRequests by the authoredOn date.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>basedOn</code></td>
            <td>Search for DeviceRequests based on other resources.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>code</code></td>
            <td>Search for DeviceRequests by code.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>device</code></td>
            <td>Search for DeviceRequests related to a specific device.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>encounter</code></td>
            <td>Search for DeviceRequests related to a specific encounter.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>eventDateSearchBy</code></td>
            <td>Search parameter for the eventDate field.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>eventDateUpperBound</code></td>
            <td>Upper bound for searching DeviceRequests by the eventDate.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>eventDateLowerBound</code></td>
            <td>Lower bound for searching DeviceRequests by the eventDate.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>eventDate</code></td>
            <td>Search for DeviceRequests by the eventDate.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>groupIdentifier</code></td>
            <td>Search for DeviceRequests by group identifier.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>identifier</code></td>
            <td>Search for DeviceRequests by identifier.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>instantiatesCanonical</code></td>
            <td>Search for DeviceRequests by canonical instantiation.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>insurance</code></td>
            <td>Search for DeviceRequests by insurance coverage.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>intent</code></td>
            <td>Search for DeviceRequests by intent.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>performer</code></td>
            <td>Search for DeviceRequests by performer.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>priorRequest</code></td>
            <td>Search for DeviceRequests by prior request.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>requester</code></td>
            <td>Search for DeviceRequests by requester.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>subject</code></td>
            <td>Search for DeviceRequests related to a specific subject.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>id</code></td>
            <td>FHIR resource IDs for the desired resources. If <code>_id</code> is used in a search, all other parameters will be ignored.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>countSearchBy</code></td>
            <td>Number of results per page search parameter.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>countUpperBound</code></td>
            <td>Upper bound for the number of results per page.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>countLowerBound</code></td>
            <td>Lower bound for the number of results per page.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>count</code></td>
            <td>Number of results per page.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>additionalSearchParameters</code></td>
            <td>Additional search parameters not covered by other parameters.</td>
            <td>No</td>
        </tr>
    </table>

??? note "searchDeviceUseStatement"
    The `searchDeviceUseStatement` operation searches for device use statement resources in the Epic system.
    <table>
        <tr>
            <th>Parameter Name</th>
            <th>Description</th>
            <th>Required</th>
        </tr>
        <tr>
            <td><code>patient</code></td>
            <td>Search for DeviceUseStatement resources for a specified patient ID. You can use "patient" or "subject" equivalently, but they cannot be used at the same time for different references.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>subject</code></td>
            <td>Search for DeviceUseStatement resources for a specified patient ID. You can use "patient" or "subject" equivalently, but they cannot be used at the same time for different references.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>device</code></td>
            <td>Search for DeviceUseStatement resources related to a specific device.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>identifier</code></td>
            <td>Search for DeviceUseStatement resources by identifier.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>id</code></td>
            <td>FHIR resource IDs for the desired resources. If <code>_id</code> is used in a search, all other parameters will be ignored.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>countSearchBy</code></td>
            <td>Number of results per page search parameter.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>countUpperBound</code></td>
            <td>Upper bound for the number of results per page.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>countLowerBound</code></td>
            <td>Lower bound for the number of results per page.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>count</code></td>
            <td>Number of results per page.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>additionalSearchParameters</code></td>
            <td>Additional search parameters not covered by other parameters.</td>
            <td>No</td>
        </tr>
    </table>

??? note "searchDiagnosticReport"
    The `searchDiagnosticReport` operation searches for diagnostic report resources in the Epic system.
    <table>
        <tr>
            <th>Parameter Name</th>
            <th>Description</th>
            <th>Required</th>
        </tr>
        <tr>
            <td><code>category</code></td>
            <td>Refine a search for DiagnosticReport resources by category.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>code</code></td>
            <td>Refine a search for DiagnosticReport resources by code.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>dateSearchBy</code></td>
            <td>Refine a search for DiagnosticReport resources by specifying a date or date range.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>dateUpperBound</code></td>
            <td>Refine a search by specifying the upper bound of a date or date range that a DiagnosticReport was resulted or recorded. Enter dates in ISO format (YYYY[-MM[-DD[THH:MM[:SS][TZ]]]]). Local server time is assumed if time zone information is not included.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>dateLowerBound</code></td>
            <td>Refine a search by specifying the lower bound of a date or date range that a DiagnosticReport was resulted or recorded. Enter dates in ISO format (YYYY[-MM[-DD[THH:MM[:SS][TZ]]]]). Local server time is assumed if time zone information is not included.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>date</code></td>
            <td>Refine a search by specifying a date or date range that a DiagnosticReport was resulted or recorded. Enter dates in ISO format (YYYY[-MM[-DD[THH:MM[:SS][TZ]]]]). Local server time is assumed if time zone information is not included.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>identifier</code></td>
            <td>Refine search by specifying an identifier, such as the internal order ID or the accession number.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>patient</code></td>
            <td>Search for DiagnosticReport resources for a specified patient ID. You can use "patient" or "subject" equivalently, but they cannot be used at the same time for different references.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>subject</code></td>
            <td>Search for DiagnosticReport resources for a specified patient ID. You can use "patient" or "subject" equivalently, but they cannot be used at the same time for different references.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>basedOn</code></td>
            <td>Refine a search by specifying the request or order this report is based on.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>conclusion</code></td>
            <td>Refine a search by specifying the conclusion of the diagnostic report.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>encounter</code></td>
            <td>Refine a search by specifying the encounter associated with the diagnostic report.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>issuedSearchBy</code></td>
            <td>Refine a search for DiagnosticReport resources by the issued date.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>issuedUpperBound</code></td>
            <td>Upper bound for the issued date of the diagnostic report.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>issuedLowerBound</code></td>
            <td>Lower bound for the issued date of the diagnostic report.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>issued</code></td>
            <td>Search for DiagnosticReport resources by the issued date.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>media</code></td>
            <td>Refine a search by specifying the media used in the diagnostic report.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>performer</code></td>
            <td>Refine a search by specifying the performer of the diagnostic report.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>result</code></td>
            <td>Refine a search by specifying the result of the diagnostic report.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>resultsInterpreter</code></td>
            <td>Refine a search by specifying the results interpreter.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>specimen</code></td>
            <td>Refine a search by specifying the specimen associated with the diagnostic report.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>status</code></td>
            <td>Refine a search by specifying the status of the diagnostic report.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>id</code></td>
            <td>FHIR resource IDs for the desired resources. If <code>_id</code> is used in a search, all other parameters will be ignored.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>countSearchBy</code></td>
            <td>Number of results per page search parameter.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>countUpperBound</code></td>
            <td>Upper bound for the number of results per page.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>countLowerBound</code></td>
            <td>Lower bound for the number of results per page.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>count</code></td>
            <td>Number of results per page.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>additionalSearchParameters</code></td>
            <td>Additional search parameters not covered by other parameters.</td>
            <td>No</td>
        </tr>
    </table>

??? note "searchDocumentReference"
    The `searchDocumentReference` operation searches for document reference resources in the Epic system.
    <table>
        <tr>
            <th>Parameter Name</th>
            <th>Description</th>
            <th>Required</th>
        </tr>
        <tr>
            <td><code>author</code></td>
            <td>Refine a search for DocumentReference resources by specifying a Reference corresponding to the author of the document.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>category</code></td>
            <td>Refine a search for DocumentReference resources by category.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>dateSearchBy</code></td>
            <td>Refine a search by specifying a date or date range that corresponds to the document creation time.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>dateUpperBound</code></td>
            <td>Upper bound for the date range of document creation time in ISO format (YYYY[-MM[-DD[THH:MM[:SS][TZ]]]]]).</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>dateLowerBound</code></td>
            <td>Lower bound for the date range of document creation time in ISO format (YYYY[-MM[-DD[THH:MM[:SS][TZ]]]]]).</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>date</code></td>
            <td>Refine a search by specifying a date or date range for document creation time in ISO format.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>docstatus</code></td>
            <td>Refine a search by specifying a docStatus. By default, all docStatuses are returned.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>encounter</code></td>
            <td>Search for DocumentReference resources for a specific internal or external encounter.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>patient</code></td>
            <td>Search for DocumentReference resources for a specified patient ID. You can use "patient" or "subject" equivalently, but they cannot be used at the same time for different references.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>periodSearchBy</code></td>
            <td>Refine a search for a given set of DocumentReferences by specifying a period of service documentation.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>periodUpperBound</code></td>
            <td>Upper bound for the date range of the service documentation time in ISO format (YYYY[-MM[-DD]]).</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>periodLowerBound</code></td>
            <td>Lower bound for the date range of the service documentation time in ISO format (YYYY[-MM[-DD]]).</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>period</code></td>
            <td>Refine a search by specifying a date or date range for the service documentation time in ISO format.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>status</code></td>
            <td>Refine a search by specifying the status of the document.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>subject</code></td>
            <td>Search for DocumentReference resources for a specified patient ID. You can use "patient" or "subject" equivalently, but they cannot be used at the same time for different references.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>type</code></td>
            <td>Refine a search by specifying a type code to return only documents of that type. Use format: <code>type=<code></code> to search all supported systems or <code>type=<system>|<code></code> to refine the search.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>authenticator</code></td>
            <td>Refine a search by specifying the authenticator.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>contenttype</code></td>
            <td>Refine a search by specifying the content type.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>custodian</code></td>
            <td>Refine a search by specifying the custodian.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>description</code></td>
            <td>Refine a search by specifying the description of the document.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>event</code></td>
            <td>Refine a search by specifying the event related to the document.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>facility</code></td>
            <td>Refine a search by specifying the facility associated with the document.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>format</code></td>
            <td>Refine a search by specifying the format of the document.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>identifier</code></td>
            <td>Refine a search by specifying an identifier for the document.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>language</code></td>
            <td>Refine a search by specifying the language of the document.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>related</code></td>
            <td>Refine a search by specifying related resources.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>relatesto</code></td>
            <td>Refine a search by specifying relationships to other documents.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>relation</code></td>
            <td>Refine a search by specifying the relation type.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>securityLabel</code></td>
            <td>Refine a search by specifying the security label.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>setting</code></td>
            <td>Refine a search by specifying the setting in which the document was created.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>id</code></td>
            <td>FHIR resource IDs for the desired resources. If <code>_id</code> is used in a search, all other parameters will be ignored.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>countSearchBy</code></td>
            <td>Number of results per page search parameter.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>countUpperBound</code></td>
            <td>Upper bound for the number of results per page.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>countLowerBound</code></td>
            <td>Lower bound for the number of results per page.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>count</code></td>
            <td>Number of results per page.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>additionalSearchParameters</code></td>
            <td>Additional search parameters not covered by other parameters.</td>
            <td>No</td>
        </tr>
    </table>

??? note "searchEncounter"
    The `searchEncounter` operation searches for encounter resources in the Epic system.
    <table>
        <tr>
            <th>Parameter Name</th>
            <th>Description</th>
            <th>Required</th>
        </tr>
        <tr>
            <td><code>class</code></td>
            <td>Refine a search for Encounter resources by class. By default, all classes are returned.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>dateSearchBy</code></td>
            <td>Refine a search for Encounter resources by date. Enter dates in ISO format (YYYY[-MM[-DD[THH:MM[:SS][TZ]]]]]).</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>dateUpperBound</code></td>
            <td>Upper bound for the date range of Encounter resources in ISO format (YYYY[-MM[-DD[THH:MM[:SS][TZ]]]]]).</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>dateLowerBound</code></td>
            <td>Lower bound for the date range of Encounter resources in ISO format (YYYY[-MM[-DD[THH:MM[:SS][TZ]]]]]).</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>date</code></td>
            <td>Refine a search for Encounter resources by date. Enter dates in ISO format (YYYY[-MM[-DD[THH:MM[:SS][TZ]]]]]).</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>identifier</code></td>
            <td>Search for Encounter resources by encounter identifier in the format <code><code system>|<code></code>.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>onlyscannable</code></td>
            <td>Refine a search to scannable encounters only. Use a value of "true" to only return scannable encounters. Can only be used when the application is launched from Hyperspace.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>patient</code></td>
            <td>Search for Encounter resources for a specified patient ID. You can use "patient" or "subject" equivalently, but they cannot be used at the same time for different references.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>subject</code></td>
            <td>Search for Encounter resources for a specified patient ID. You can use "patient" or "subject" equivalently, but they cannot be used at the same time for different references.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>account</code></td>
            <td>Refine a search for Encounter resources by account.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>appointment</code></td>
            <td>Refine a search for Encounter resources by appointment.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>basedOn</code></td>
            <td>Refine a search by specifying the encounter that is based on.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>diagnosis</code></td>
            <td>Refine a search for Encounter resources by diagnosis.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>episodeOfCare</code></td>
            <td>Refine a search for Encounter resources by episode of care.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>location</code></td>
            <td>Refine a search for Encounter resources by location.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>locationPeriodSearchBy</code></td>
            <td>Refine a search by specifying a date or date range for the location period.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>locationPeriodUpperBound</code></td>
            <td>Upper bound for the date range of the location period in ISO format (YYYY[-MM[-DD]]).</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>locationPeriodLowerBound</code></td>
            <td>Lower bound for the date range of the location period in ISO format (YYYY[-MM[-DD]]).</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>locationPeriod</code></td>
            <td>Refine a search by specifying a date or date range for the location period in ISO format.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>partOf</code></td>
            <td>Refine a search for Encounter resources that are part of another encounter.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>participant</code></td>
            <td>Refine a search for Encounter resources by participant.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>participantType</code></td>
            <td>Refine a search by specifying the type of participant.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>practitioner</code></td>
            <td>Refine a search for Encounter resources by practitioner.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>reasonCode</code></td>
            <td>Refine a search by specifying the reason code for the encounter.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>reasonReference</code></td>
            <td>Refine a search by specifying the reason reference for the encounter.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>serviceProvider</code></td>
            <td>Refine a search for Encounter resources by service provider.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>specialArrangement</code></td>
            <td>Refine a search by specifying any special arrangements for the encounter.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>status</code></td>
            <td>Refine a search for Encounter resources by status.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>type</code></td>
            <td>Refine a search for Encounter resources by type.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>id</code></td>
            <td>FHIR resource IDs for the desired resources. If <code>_id</code> is used in a search, all other parameters will be ignored.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>countSearchBy</code></td>
            <td>Number of results per page search parameter.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>countUpperBound</code></td>
            <td>Upper bound for the number of results per page.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>countLowerBound</code></td>
            <td>Lower bound for the number of results per page.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>count</code></td>
            <td>Number of results per page.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>additionalSearchParameters</code></td>
            <td>Additional search parameters not covered by other parameters.</td>
            <td>No</td>
        </tr>
    </table>

??? note "searchEpisodeOfCare"
    The `searchEpisodeOfCare` operation searches for episode of care resources in the Epic system.
    <table>
        <tr>
            <th>Parameter Name</th>
            <th>Description</th>
            <th>Required</th>
        </tr>
        <tr>
            <td><code>patient</code></td>
            <td>Search for EpisodeOfCare resources for a specified patient ID.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>status</code></td>
            <td>Refine a search for EpisodeOfCare resources by status. Active, finished, and cancelled are the only supported statuses.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>type</code></td>
            <td>Refine a search for EpisodeOfCare resources by type.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>careManager</code></td>
            <td>Refine a search for EpisodeOfCare resources by care manager.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>condition</code></td>
            <td>Refine a search for EpisodeOfCare resources by condition.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>dateSearchBy</code></td>
            <td>Refine a search by specifying how the date should be used in the query.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>dateUpperBound</code></td>
            <td>Upper bound for the date range of EpisodeOfCare resources.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>dateLowerBound</code></td>
            <td>Lower bound for the date range of EpisodeOfCare resources.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>date</code></td>
            <td>Refine a search for EpisodeOfCare resources by date.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>identifier</code></td>
            <td>Search for EpisodeOfCare resources by identifier.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>incomingReferral</code></td>
            <td>Refine a search for EpisodeOfCare resources by incoming referral.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>organization</code></td>
            <td>Refine a search for EpisodeOfCare resources by organization.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>id</code></td>
            <td>FHIR resource IDs for the desired resources. If <code>_id</code> is used in a search, all other parameters will be ignored.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>countSearchBy</code></td>
            <td>Number of results per page search parameter.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>countUpperBound</code></td>
            <td>Upper bound for the number of results per page.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>countLowerBound</code></td>
            <td>Lower bound for the number of results per page.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>count</code></td>
            <td>Number of results per page.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>additionalSearchParameters</code></td>
            <td>Additional search parameters not covered by other parameters.</td>
            <td>No</td>
        </tr>
    </table>

??? note "searchExplanationOfBenefit"
    The `searchExplanationOfBenefit` operation searches for explanation of benefit resources in the Epic system.
    <table>
        <tr>
            <th>Parameter Name</th>
            <th>Description</th>
            <th>Required</th>
        </tr>
        <tr>
            <td><code>createdSearchBy</code></td>
            <td>Refine a search by specifying how the creation date should be used in the query.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>createdUpperBound</code></td>
            <td>Upper bound for the creation date of ExplanationOfBenefit resources. Enter dates in ISO format (YYYY[-MM[-DD[THH:MM[:SS][TZ]]]]). Local server time is assumed if time zone information is not included.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>createdLowerBound</code></td>
            <td>Lower bound for the creation date of ExplanationOfBenefit resources. Enter dates in ISO format (YYYY[-MM[-DD[THH:MM[:SS][TZ]]]]). Local server time is assumed if time zone information is not included.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>created</code></td>
            <td>Refine a search for ExplanationOfBenefit resources by creation date. Enter dates in ISO format (YYYY[-MM[-DD[THH:MM[:SS][TZ]]]]). Local server time is assumed if time zone information is not included.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>patient</code></td>
            <td>Search for ExplanationOfBenefit resources for a specified patient ID. You can use "patient" or "subject" equivalently, but they cannot be used at the same time for different references.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>use</code></td>
            <td>Refine a search for ExplanationOfBenefit by use. By default, the search returns all uses. Use of claim and preauthorization are supported.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>careTeam</code></td>
            <td>Refine a search for ExplanationOfBenefit resources by care team.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>claim</code></td>
            <td>Refine a search for ExplanationOfBenefit resources by claim.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>coverage</code></td>
            <td>Refine a search for ExplanationOfBenefit resources by coverage.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>detailUdi</code></td>
            <td>Refine a search for ExplanationOfBenefit resources by detail UDI.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>disposition</code></td>
            <td>Refine a search for ExplanationOfBenefit resources by disposition.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>encounter</code></td>
            <td>Refine a search for ExplanationOfBenefit resources by encounter.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>enterer</code></td>
            <td>Refine a search for ExplanationOfBenefit resources by enterer.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>facility</code></td>
            <td>Refine a search for ExplanationOfBenefit resources by facility.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>identifier</code></td>
            <td>Refine a search for ExplanationOfBenefit resources by identifier.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>itemUdi</code></td>
            <td>Refine a search for ExplanationOfBenefit resources by item UDI.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>payee</code></td>
            <td>Refine a search for ExplanationOfBenefit resources by payee.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>procedureUdi</code></td>
            <td>Refine a search for ExplanationOfBenefit resources by procedure UDI.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>provider</code></td>
            <td>Refine a search for ExplanationOfBenefit resources by provider.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>status</code></td>
            <td>Refine a search for ExplanationOfBenefit resources by status.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>subdetailUdi</code></td>
            <td>Refine a search for ExplanationOfBenefit resources by subdetail UDI.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>id</code></td>
            <td>FHIR resource IDs for the desired resources. If <code>_id</code> is used in a search, all other parameters will be ignored.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>countSearchBy</code></td>
            <td>Number of results per page search parameter.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>countUpperBound</code></td>
            <td>Upper bound for the number of results per page.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>countLowerBound</code></td>
            <td>Lower bound for the number of results per page.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>count</code></td>
            <td>Number of results per page.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>additionalSearchParameters</code></td>
            <td>Additional search parameters not covered by other parameters.</td>
            <td>No</td>
        </tr>
    </table>

??? note "searchFamilyMemberHistory"
    The `searchFamilyMemberHistory` operation searches for family member history resources in the Epic system.
    <table>
        <tr>
            <th>Parameter Name</th>
            <th>Description</th>
            <th>Required</th>
        </tr>
        <tr>
            <td><code>patient</code></td>
            <td>Required: the patient whose family history you'd like to search.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>code</code></td>
            <td>Refine a search for FamilyMemberHistory resources by code.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>dateSearchBy</code></td>
            <td>Refine a search by specifying how the date should be used in the query.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>dateUpperBound</code></td>
            <td>Upper bound for the date of FamilyMemberHistory resources. Enter dates in ISO format (YYYY[-MM[-DD[THH:MM[:SS][TZ]]]]). Local server time is assumed if time zone information is not included.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>dateLowerBound</code></td>
            <td>Lower bound for the date of FamilyMemberHistory resources. Enter dates in ISO format (YYYY[-MM[-DD[THH:MM[:SS][TZ]]]]). Local server time is assumed if time zone information is not included.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>date</code></td>
            <td>Refine a search for FamilyMemberHistory resources by date. Enter dates in ISO format (YYYY[-MM[-DD[THH:MM[:SS][TZ]]]]). Local server time is assumed if time zone information is not included.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>identifier</code></td>
            <td>Refine a search for FamilyMemberHistory resources by identifier.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>instantiatesCanonical</code></td>
            <td>Refine a search for FamilyMemberHistory resources by canonical URL.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>relationship</code></td>
            <td>Refine a search for FamilyMemberHistory resources by relationship.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>sex</code></td>
            <td>Refine a search for FamilyMemberHistory resources by sex.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>status</code></td>
            <td>Refine a search for FamilyMemberHistory resources by status.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>id</code></td>
            <td>FHIR resource IDs for the desired resources. If <code>_id</code> is used in a search, all other parameters will be ignored.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>countSearchBy</code></td>
            <td>Number of results per page search parameter.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>countUpperBound</code></td>
            <td>Upper bound for the number of results per page.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>countLowerBound</code></td>
            <td>Lower bound for the number of results per page.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>count</code></td>
            <td>Number of results per page.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>additionalSearchParameters</code></td>
            <td>Additional search parameters not covered by other parameters.</td>
            <td>No</td>
        </tr>
    </table>

??? note "searchFlag"
    The `searchFlag` operation searches for flag resources in the Epic system.
    <table>
        <tr>
            <th>Parameter Name</th>
            <th>Description</th>
            <th>Required</th>
        </tr>
        <tr>
            <td><code>category</code></td>
            <td>Refine a search for Flag resources by category.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>encounter</code></td>
            <td>Refine a search for Flag resources by encounter.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>patient</code></td>
            <td>Search for Flag resources for a specified patient ID. You can use "patient" or "subject" equivalently, but they cannot be used at the same time for different references.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>status</code></td>
            <td>Refine a search for Flag resources by status.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>subject</code></td>
            <td>Search for Flag resources for a specified patient ID. You can use "patient" or "subject" equivalently, but they cannot be used at the same time for different references.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>author</code></td>
            <td>Refine a search for Flag resources by author.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>dateSearchBy</code></td>
            <td>Refine a search by specifying how the date should be used in the query.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>dateUpperBound</code></td>
            <td>Upper bound for the date of Flag resources. Enter dates in ISO format (YYYY[-MM[-DD[THH:MM[:SS][TZ]]]]). Local server time is assumed if time zone information is not included.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>dateLowerBound</code></td>
            <td>Lower bound for the date of Flag resources. Enter dates in ISO format (YYYY[-MM[-DD[THH:MM[:SS][TZ]]]]). Local server time is assumed if time zone information is not included.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>date</code></td>
            <td>Refine a search for Flag resources by date. Enter dates in ISO format (YYYY[-MM[-DD[THH:MM[:SS][TZ]]]]). Local server time is assumed if time zone information is not included.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>identifier</code></td>
            <td>Refine a search for Flag resources by identifier.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>id</code></td>
            <td>FHIR resource IDs for the desired resources. If <code>_id</code> is used in a search, all other parameters will be ignored.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>countSearchBy</code></td>
            <td>Number of results per page search parameter.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>countUpperBound</code></td>
            <td>Upper bound for the number of results per page.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>countLowerBound</code></td>
            <td>Lower bound for the number of results per page.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>count</code></td>
            <td>Number of results per page.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>additionalSearchParameters</code></td>
            <td>Additional search parameters not covered by other parameters.</td>
            <td>No</td>
        </tr>
    </table>

??? note "searchGoal"
    The `searchGoal` operation searches for goal resources in the Epic system.
    <table>
        <tr>
            <th>Parameter Name</th>
            <th>Description</th>
            <th>Required</th>
        </tr>
        <tr>
            <td><code>category</code></td>
            <td>Refines a search by Goal category.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>lifecycleStatus</code></td>
            <td>Refines a search based on Goal lifecycle status.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>patient</code></td>
            <td>Search for Patient resources for a specific patient ID. You can use "patient" or "subject" equivalently but they can't be used at the same time for different references.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>subject</code></td>
            <td>Search for Patient resources for a specific patient ID. You can use "patient" or "subject" equivalently but they can't be used at the same time for different references.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>achievementStatus</code></td>
            <td>Refine a search for Goal resources by achievement status.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>identifier</code></td>
            <td>Refine a search for Goal resources by identifier.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>startDateSearchBy</code></td>
            <td>Refine a search by specifying how the start date should be used in the query.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>startDateUpperBound</code></td>
            <td>Upper bound for the start date of Goal resources. Enter dates in ISO format (YYYY[-MM[-DD[THH:MM[:SS][TZ]]]]). Local server time is assumed if time zone information is not included.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>startDateLowerBound</code></td>
            <td>Lower bound for the start date of Goal resources. Enter dates in ISO format (YYYY[-MM[-DD[THH:MM[:SS][TZ]]]]). Local server time is assumed if time zone information is not included.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>startDate</code></td>
            <td>Refine a search for Goal resources by start date. Enter dates in ISO format (YYYY[-MM[-DD[THH:MM[:SS][TZ]]]]). Local server time is assumed if time zone information is not included.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>targetDateSearchBy</code></td>
            <td>Refine a search by specifying how the target date should be used in the query.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>targetDateUpperBound</code></td>
            <td>Upper bound for the target date of Goal resources. Enter dates in ISO format (YYYY[-MM[-DD[THH:MM[:SS][TZ]]]]). Local server time is assumed if time zone information is not included.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>targetDateLowerBound</code></td>
            <td>Lower bound for the target date of Goal resources. Enter dates in ISO format (YYYY[-MM[-DD[THH:MM[:SS][TZ]]]]). Local server time is assumed if time zone information is not included.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>targetDate</code></td>
            <td>Refine a search for Goal resources by target date. Enter dates in ISO format (YYYY[-MM[-DD[THH:MM[:SS][TZ]]]]). Local server time is assumed if time zone information is not included.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>id</code></td>
            <td>FHIR resource IDs for the desired resources. If <code>_id</code> is used in a search, all other parameters will be ignored.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>countSearchBy</code></td>
            <td>Number of results per page search parameter.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>countUpperBound</code></td>
            <td>Upper bound for the number of results per page.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>countLowerBound</code></td>
            <td>Lower bound for the number of results per page.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>count</code></td>
            <td>Number of results per page.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>additionalSearchParameters</code></td>
            <td>Additional search parameters not covered by other parameters.</td>
            <td>No</td>
        </tr>
    </table>

??? note "searchGroup"
    The `searchGroup` operation searches for group resources in the Epic system.
    <table>
        <tr>
            <th>Parameter Name</th>
            <th>Description</th>
            <th>Required</th>
        </tr>
        <tr>
            <td><code>id</code></td>
            <td>FHIR resource IDs for the desired resources. If <code>_id</code> is used in a search, all other parameters will be ignored.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>countSearchBy</code></td>
            <td>Number of results per page search parameter.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>countUpperBound</code></td>
            <td>Upper bound for the number of results per page.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>countLowerBound</code></td>
            <td>Lower bound for the number of results per page.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>count</code></td>
            <td>Number of results per page.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>additionalSearchParameters</code></td>
            <td>Additional search parameters not covered by other parameters.</td>
            <td>No</td>
        </tr>
    </table>

??? note "searchImagingStudy"
    The `searchImagingStudy` operation searches for imaging study resources in the Epic system.
    <table>
        <tr>
            <th>Parameter Name</th>
            <th>Description</th>
            <th>Required</th>
        </tr>
        <tr>
            <td><code>identifier</code></td>
            <td>Search for ImagingStudy resources by a study's identifier. Must be in the format <code><code system>|<code></code> or <code><ID Type>|<ID></code>.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>patient</code></td>
            <td>Search for ImagingStudy resources for a specified patient ID. Can be used interchangeably with <code>subject</code>.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>subject</code></td>
            <td>Search for ImagingStudy resources for a specified patient ID. Can be used interchangeably with <code>patient</code>.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>basedon</code></td>
            <td>Search for ImagingStudy resources based on the reference resource.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>bodysite</code></td>
            <td>Search for ImagingStudy resources based on the body site.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>dicomClass</code></td>
            <td>Search for ImagingStudy resources by DICOM class.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>encounter</code></td>
            <td>Search for ImagingStudy resources associated with a specific encounter.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>endpoint</code></td>
            <td>Search for ImagingStudy resources by endpoint reference.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>instance</code></td>
            <td>Search for ImagingStudy resources by instance reference.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>interpreter</code></td>
            <td>Search for ImagingStudy resources by interpreter reference.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>modality</code></td>
            <td>Search for ImagingStudy resources by modality.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>performer</code></td>
            <td>Search for ImagingStudy resources by performer reference.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>reason</code></td>
            <td>Search for ImagingStudy resources by reason.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>referrer</code></td>
            <td>Search for ImagingStudy resources by referrer reference.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>series</code></td>
            <td>Search for ImagingStudy resources by series.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>startedSearchBy</code></td>
            <td>Refine search for ImagingStudy resources by start date.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>startedUpperBound</code></td>
            <td>Upper bound for the start date of ImagingStudy resources.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>startedLowerBound</code></td>
            <td>Lower bound for the start date of ImagingStudy resources.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>started</code></td>
            <td>Search for ImagingStudy resources by start date.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>status</code></td>
            <td>Search for ImagingStudy resources by status.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>id</code></td>
            <td>FHIR resource IDs for the desired resources. If <code>_id</code> is used in a search, all other parameters will be ignored.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>countSearchBy</code></td>
            <td>Number of results per page search parameter.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>countUpperBound</code></td>
            <td>Upper bound for the number of results per page.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>countLowerBound</code></td>
            <td>Lower bound for the number of results per page.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>count</code></td>
            <td>Number of results per page.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>additionalSearchParameters</code></td>
            <td>Additional search parameters not covered by other parameters.</td>
            <td>No</td>
        </tr>
    </table>

??? note "searchImmunization"
    The `searchImmunization` operation searches for immunization resources in the Epic system.
    <table>
        <tr>
            <th>Parameter Name</th>
            <th>Description</th>
            <th>Required</th>
        </tr>
        <tr>
            <td><code>dateSearchBy</code></td>
            <td>Refine search by vaccine administration date.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>dateUpperBound</code></td>
            <td>Upper bound for the vaccine administration date. Enter dates in ISO format.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>dateLowerBound</code></td>
            <td>Lower bound for the vaccine administration date. Enter dates in ISO format.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>date</code></td>
            <td>Vaccine administration date. Enter dates in ISO format.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>patient</code></td>
            <td>Search for Immunization resources for a specified patient ID.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>status</code></td>
            <td>Refine a search for Immunization resources by status.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>identifier</code></td>
            <td>Search for Immunization resources by identifier.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>location</code></td>
            <td>Search for Immunization resources by location.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>lotNumber</code></td>
            <td>Search for Immunization resources by lot number.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>manufacturer</code></td>
            <td>Search for Immunization resources by manufacturer.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>performer</code></td>
            <td>Search for Immunization resources by performer.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>reaction</code></td>
            <td>Search for Immunization resources by reaction.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>reactionDateSearchBy</code></td>
            <td>Refine search by reaction date.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>reactionDateUpperBound</code></td>
            <td>Upper bound for the reaction date. Enter dates in ISO format.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>reactionDateLowerBound</code></td>
            <td>Lower bound for the reaction date. Enter dates in ISO format.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>reactionDate</code></td>
            <td>Reaction date. Enter dates in ISO format.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>reasonCode</code></td>
            <td>Search for Immunization resources by reason code.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>reasonReference</code></td>
            <td>Search for Immunization resources by reason reference.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>series</code></td>
            <td>Search for Immunization resources by series.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>statusReason</code></td>
            <td>Search for Immunization resources by status reason.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>targetDisease</code></td>
            <td>Search for Immunization resources by target disease.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>vaccineCode</code></td>
            <td>Search for Immunization resources by vaccine code.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>id</code></td>
            <td>FHIR resource IDs for the desired resources. If <code>_id</code> is used in a search, all other parameters will be ignored.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>countSearchBy</code></td>
            <td>Number of results per page search parameter.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>countUpperBound</code></td>
            <td>Upper bound for the number of results per page.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>countLowerBound</code></td>
            <td>Lower bound for the number of results per page.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>count</code></td>
            <td>Number of results per page.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>additionalSearchParameters</code></td>
            <td>Additional search parameters not covered by other parameters.</td>
            <td>No</td>
        </tr>
    </table>

??? note "searchImmunizationRecommendation"
    The `searchImmunizationRecommendation` operation searches for immunization recommendation resources in the Epic system.
    <table>
        <tr>
            <th>Parameter Name</th>
            <th>Description</th>
            <th>Required</th>
        </tr>
        <tr>
            <td><code>patient</code></td>
            <td>The FHIR id of a patient whose immunization recommendations you'd like to obtain. Only one of either patient or subject needs to be specified.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>dateSearchBy</code></td>
            <td>Refine search by date.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>dateUpperBound</code></td>
            <td>Upper bound for the date. Enter dates in ISO format (YYYY[-MM[-DD[THH:MM[:SS][TZ]]]]).</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>dateLowerBound</code></td>
            <td>Lower bound for the date. Enter dates in ISO format (YYYY[-MM[-DD[THH:MM[:SS][TZ]]]]).</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>date</code></td>
            <td>Date for the immunization recommendation. Enter dates in ISO format (YYYY[-MM[-DD[THH:MM[:SS][TZ]]]]).</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>identifier</code></td>
            <td>Search for ImmunizationRecommendation resources by identifier.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>information</code></td>
            <td>Search for ImmunizationRecommendation resources by information.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>status</code></td>
            <td>Refine a search for ImmunizationRecommendation resources by status.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>support</code></td>
            <td>Search for ImmunizationRecommendation resources by support.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>targetDisease</code></td>
            <td>Search for ImmunizationRecommendation resources by target disease.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>vaccineType</code></td>
            <td>Search for ImmunizationRecommendation resources by vaccine type.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>id</code></td>
            <td>FHIR resource IDs for the desired resources. If <code>_id</code> is used in a search, all other parameters will be ignored.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>countSearchBy</code></td>
            <td>Number of results per page search parameter.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>countUpperBound</code></td>
            <td>Upper bound for the number of results per page.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>countLowerBound</code></td>
            <td>Lower bound for the number of results per page.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>count</code></td>
            <td>Number of results per page.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>additionalSearchParameters</code></td>
            <td>Additional search parameters not covered by other parameters.</td>
            <td>No</td>
        </tr>
    </table>

??? note "searchList"
    The `searchList` operation searches for list resources in the Epic system.
    <table>
        <tr>
            <th>Parameter Name</th>
            <th>Description</th>
            <th>Required</th>
        </tr>
        <tr>
            <td><code>code</code></td>
            <td>Refine a search for List resources by list type. Accepted values include "medications," "allergies," "immunizations," "problems," "pedigree-list," "hospital-problems," and "patients."</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>encounter</code></td>
            <td>Refine a search for List resources by encounter.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>identifier</code></td>
            <td>Refine a search for List resource by internal identifier. Only applies to the Patient List sub-resource.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>patient</code></td>
            <td>Refine a search for List resources by patient. You can use "patient" or "subject" equivalently, but not at the same time with different references.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>subject</code></td>
            <td>Refine a search for List resources by patient. You can use "patient" or "subject" equivalently, but not at the same time with different references.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>dateSearchBy</code></td>
            <td>Refine search by date.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>dateUpperBound</code></td>
            <td>Upper bound for the date. Enter dates in ISO format (YYYY[-MM[-DD[THH:MM[:SS][TZ]]]]).</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>dateLowerBound</code></td>
            <td>Lower bound for the date. Enter dates in ISO format (YYYY[-MM[-DD[THH:MM[:SS][TZ]]]]).</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>date</code></td>
            <td>Date for the list resource. Enter dates in ISO format (YYYY[-MM[-DD[THH:MM[:SS][TZ]]]]).</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>emptyReason</code></td>
            <td>Search for List resources by the reason why the list is empty.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>item</code></td>
            <td>Search for List resources by item.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>notes</code></td>
            <td>Search for List resources by notes.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>source</code></td>
            <td>Search for List resources by source.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>status</code></td>
            <td>Refine a search for List resources by status.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>title</code></td>
            <td>Search for List resources by title.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>id</code></td>
            <td>FHIR resource IDs for the desired resources. If <code>_id</code> is used in a search, all other parameters will be ignored.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>countSearchBy</code></td>
            <td>Number of results per page search parameter.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>countUpperBound</code></td>
            <td>Upper bound for the number of results per page.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>countLowerBound</code></td>
            <td>Lower bound for the number of results per page.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>count</code></td>
            <td>Number of results per page.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>additionalSearchParameters</code></td>
            <td>Additional search parameters not covered by other parameters.</td>
            <td>No</td>
        </tr>
    </table>

??? note "searchLocation"
    The `searchLocation` operation searches for location resources in the Epic system.
    <table>
        <tr>
            <th>Parameter Name</th>
            <th>Description</th>
            <th>Required</th>
        </tr>
        <tr>
            <td><code>type</code></td>
            <td>Search for Location resources with a specified location type.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>address</code></td>
            <td>Search for Location resources by address.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>addressCity</code></td>
            <td>Search for Location resources by city in the address.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>addressCountry</code></td>
            <td>Search for Location resources by country in the address.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>addressPostalcode</code></td>
            <td>Search for Location resources by postal code in the address.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>addressState</code></td>
            <td>Search for Location resources by state in the address.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>addressUse</code></td>
            <td>Search for Location resources by the use of the address.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>endpoint</code></td>
            <td>Search for Location resources by endpoint.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>identifier</code></td>
            <td>Search for Location resources by identifier.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>name</code></td>
            <td>Search for Location resources by name.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>operationalStatus</code></td>
            <td>Search for Location resources by operational status.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>organization</code></td>
            <td>Search for Location resources by organization.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>partof</code></td>
            <td>Search for Location resources by part of a larger location.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>status</code></td>
            <td>Search for Location resources by status.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>id</code></td>
            <td>FHIR resource IDs for the desired resources. If <code>_id</code> is used in a search, all other parameters will be ignored.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>countSearchBy</code></td>
            <td>Number of results per page search parameter.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>countUpperBound</code></td>
            <td>Upper bound for the number of results per page.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>countLowerBound</code></td>
            <td>Lower bound for the number of results per page.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>count</code></td>
            <td>Number of results per page.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>additionalSearchParameters</code></td>
            <td>Additional search parameters not covered by other parameters.</td>
            <td>No</td>
        </tr>
    </table>

??? note "searchMeasure"
    The `searchMeasure` operation searches for measure resources in the Epic system.
    <table>
        <tr>
            <th>Parameter Name</th>
            <th>Description</th>
            <th>Required</th>
        </tr>
        <tr>
            <td><code>id</code></td>
            <td>FHIR resource IDs for the desired resources. If <code>_id</code> is used in a search, all other parameters will be ignored.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>countSearchBy</code></td>
            <td>Number of results per page search parameter.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>countUpperBound</code></td>
            <td>Upper bound for the number of results per page.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>countLowerBound</code></td>
            <td>Lower bound for the number of results per page.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>count</code></td>
            <td>Number of results per page.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>additionalSearchParameters</code></td>
            <td>Additional search parameters not covered by other parameters.</td>
            <td>No</td>
        </tr>
    </table>

??? note "searchMeasureReport"
    The `searchMeasureReport` operation searches for measure report resources in the Epic system.
    <table>
        <tr>
            <th>Parameter Name</th>
            <th>Description</th>
            <th>Required</th>
        </tr>
        <tr>
            <td><code>epicGroupId</code></td>
            <td>Identifier for the group in the EPIC system.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>patient</code></td>
            <td>Refine search for MeasureReport resources by patient.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>subject</code></td>
            <td>Refine search for MeasureReport resources by subject.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>dateSearchBy</code></td>
            <td>Specify the date parameter for the search.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>dateUpperBound</code></td>
            <td>Upper bound for the date search parameter.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>dateLowerBound</code></td>
            <td>Lower bound for the date search parameter.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>date</code></td>
            <td>Date parameter for the search.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>evaluatedResource</code></td>
            <td>Refine search for MeasureReport resources by evaluated resource.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>identifier</code></td>
            <td>Refine search for MeasureReport resources by identifier.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>measure</code></td>
            <td>Refine search for MeasureReport resources by measure.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>periodSearchBy</code></td>
            <td>Specify the period parameter for the search.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>periodUpperBound</code></td>
            <td>Upper bound for the period search parameter.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>periodLowerBound</code></td>
            <td>Lower bound for the period search parameter.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>period</code></td>
            <td>Period parameter for the search.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>reporter</code></td>
            <td>Refine search for MeasureReport resources by reporter.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>status</code></td>
            <td>Refine search for MeasureReport resources by status.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>id</code></td>
            <td>FHIR resource IDs for the desired resources. If <code>_id</code> is used in a search, all other parameters will be ignored.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>countSearchBy</code></td>
            <td>Number of results per page search parameter.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>countUpperBound</code></td>
            <td>Upper bound for the number of results per page.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>countLowerBound</code></td>
            <td>Lower bound for the number of results per page.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>count</code></td>
            <td>Number of results per page.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>additionalSearchParameters</code></td>
            <td>Additional search parameters not covered by other parameters.</td>
            <td>No</td>
        </tr>
    </table>

??? note "searchMedia"
    The `searchMedia` operation searches for media resources in the Epic system.
    <table>
        <tr>
            <th>Parameter Name</th>
            <th>Description</th>
            <th>Required</th>
        </tr>
        <tr>
            <td><code>id</code></td>
            <td>FHIR resource IDs for the desired resources. If <code>_id</code> is used in a search, all other parameters will be ignored.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>countSearchBy</code></td>
            <td>Number of results per page search parameter.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>countUpperBound</code></td>
            <td>Upper bound for the number of results per page.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>countLowerBound</code></td>
            <td>Lower bound for the number of results per page.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>count</code></td>
            <td>Number of results per page.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>additionalSearchParameters</code></td>
            <td>Additional search parameters not covered by other parameters.</td>
            <td>No</td>
        </tr>
    </table>

??? note "searchMedication"
    The `searchMedication` operation searches for medication resources in the Epic system.
    <table>
        <tr>
            <th>Parameter Name</th>
            <th>Description</th>
            <th>Required</th>
        </tr>
        <tr>
            <td><code>id</code></td>
            <td>FHIR resource IDs for the desired resources. If <code>_id</code> is used in a search, all other parameters will be ignored.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>countSearchBy</code></td>
            <td>Number of results per page search parameter.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>countUpperBound</code></td>
            <td>Upper bound for the number of results per page.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>countLowerBound</code></td>
            <td>Lower bound for the number of results per page.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>count</code></td>
            <td>Number of results per page.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>additionalSearchParameters</code></td>
            <td>Additional search parameters not covered by other parameters.</td>
            <td>No</td>
        </tr>
    </table>

??? note "searchMedicationAdministration"
    The `searchMedicationAdministration` operation searches for medication administration resources in the Epic system.
    <table>
        <tr>
            <th>Parameter Name</th>
            <th>Description</th>
            <th>Required</th>
        </tr>
        <tr>
            <td><code>context</code></td>
            <td>Refine a search for MedicationAdministration resources with one or more linked references.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>effectiveTimeSearchBy</code></td>
            <td>Search for MedicationAdministration resources by a specified date or date range for the administration.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>effectiveTimeUpperBound</code></td>
            <td>Upper bound for the date or range of dates for the administration.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>effectiveTimeLowerBound</code></td>
            <td>Lower bound for the date or range of dates for the administration.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>effectiveTime</code></td>
            <td>Date or range of dates for the administration.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>patient</code></td>
            <td>Search for MedicationAdministration resources for a specified patient ID.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>performer</code></td>
            <td>Refine a search by one or more associated references.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>request</code></td>
            <td>Refine a search by associated reference.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>status</code></td>
            <td>Refine a search by one or more statuses.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>subject</code></td>
            <td>Search for MedicationAdministration resources for a specified patient ID.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>code</code></td>
            <td>Refine a search by medication code.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>device</code></td>
            <td>Refine a search by device.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>identifier</code></td>
            <td>Refine a search by internal identifier.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>medication</code></td>
            <td>Refine a search by medication.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>reasonGiven</code></td>
            <td>Refine a search by reason for administration.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>reasonNotGiven</code></td>
            <td>Refine a search by reason for not administering.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>id</code></td>
            <td>FHIR resource IDs for the desired resources. If <code>_id</code> is used in a search, all other parameters will be ignored.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>countSearchBy</code></td>
            <td>Number of results per page search parameter.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>countUpperBound</code></td>
            <td>Upper bound for the number of results per page.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>countLowerBound</code></td>
            <td>Lower bound for the number of results per page.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>count</code></td>
            <td>Number of results per page.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>additionalSearchParameters</code></td>
            <td>Additional search parameters not covered by other parameters.</td>
            <td>No</td>
        </tr>
    </table>

??? note "searchMedicationDispense"
    The `searchMedicationDispense` operation searches for medication dispense resources in the Epic system.
    <table>
        <tr>
            <th>Parameter Name</th>
            <th>Description</th>
            <th>Required</th>
        </tr>
        <tr>
            <td><code>patient</code></td>
            <td>Search for MedicationDispense resources for a specified patient ID. You can use <code>patient</code> or <code>subject</code> equivalently, but not at the same time for different references.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>subject</code></td>
            <td>Search for MedicationDispense resources for a specified patient ID. You can use <code>patient</code> or <code>subject</code> equivalently, but not at the same time for different references.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>code</code></td>
            <td>Refine a search by medication code.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>context</code></td>
            <td>Refine a search by context.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>destination</code></td>
            <td>Refine a search by destination.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>identifier</code></td>
            <td>Refine a search by internal identifier.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>medication</code></td>
            <td>Refine a search by medication.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>performer</code></td>
            <td>Refine a search by performer.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>prescription</code></td>
            <td>Refine a search by associated prescription.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>receiver</code></td>
            <td>Refine a search by receiver.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>responsibleparty</code></td>
            <td>Refine a search by responsible party.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>status</code></td>
            <td>Refine a search by status.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>type</code></td>
            <td>Refine a search by type.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>whenhandedoverSearchBy</code></td>
            <td>Search for MedicationDispense resources by the date or range of dates when handed over.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>whenhandedoverUpperBound</code></td>
            <td>Upper bound for the date or range of dates when handed over.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>whenhandedoverLowerBound</code></td>
            <td>Lower bound for the date or range of dates when handed over.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>whenhandedover</code></td>
            <td>Date or range of dates when handed over.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>whenpreparedSearchBy</code></td>
            <td>Search for MedicationDispense resources by the date or range of dates when prepared.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>whenpreparedUpperBound</code></td>
            <td>Upper bound for the date or range of dates when prepared.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>whenpreparedLowerBound</code></td>
            <td>Lower bound for the date or range of dates when prepared.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>whenprepared</code></td>
            <td>Date or range of dates when prepared.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>id</code></td>
            <td>FHIR resource IDs for the desired resources. If <code>_id</code> is used in a search, all other parameters will be ignored.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>countSearchBy</code></td>
            <td>Number of results per page search parameter.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>countUpperBound</code></td>
            <td>Upper bound for the number of results per page.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>countLowerBound</code></td>
            <td>Lower bound for the number of results per page.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>count</code></td>
            <td>Number of results per page.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>additionalSearchParameters</code></td>
            <td>Additional search parameters not covered by other parameters.</td>
            <td>No</td>
        </tr>
    </table>

??? note "searchMedicationRequest"
    The `searchMedicationRequest` operation searches for medication request resources in the Epic system.
    <table>
        <tr>
            <th>Parameter Name</th>
            <th>Description</th>
            <th>Required</th>
        </tr>
        <tr>
            <td><code>category</code></td>
            <td>Refine a search for MedicationRequest resources by category. By default, the search returns all categories. Categories of inpatient, outpatient, community, and discharge are supported.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>dateSearchBy</code></td>
            <td>Refine a search by date or range of dates for when the medication was activated.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>dateUpperBound</code></td>
            <td>Upper bound for the date or range of dates for when the medication was activated.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>dateLowerBound</code></td>
            <td>Lower bound for the date or range of dates for when the medication was activated.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>date</code></td>
            <td>Date or range of dates for when the medication was activated.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>intent</code></td>
            <td>Refine a search by one or more intents.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>patient</code></td>
            <td>Search for MedicationRequest resources for a specified patient ID. You can use <code>patient</code> or <code>subject</code> equivalently, but not at the same time for different references.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>status</code></td>
            <td>Refine a search by one or more statuses.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>subject</code></td>
            <td>Search for MedicationRequest resources for a specified patient ID. You can use <code>patient</code> or <code>subject</code> equivalently, but not at the same time for different references.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>authoredonSearchBy</code></td>
            <td>Refine a search by date or range of dates when the request was authored.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>authoredonUpperBound</code></td>
            <td>Upper bound for the date or range of dates when the request was authored.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>authoredonLowerBound</code></td>
            <td>Lower bound for the date or range of dates when the request was authored.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>authoredon</code></td>
            <td>Date or range of dates when the request was authored.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>code</code></td>
            <td>Refine a search by medication code.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>encounter</code></td>
            <td>Refine a search by associated encounter.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>identifier</code></td>
            <td>Refine a search by internal identifier.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>intendedDispenser</code></td>
            <td>Refine a search by intended dispenser.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>intendedPerformer</code></td>
            <td>Refine a search by intended performer.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>intendedPerformertype</code></td>
            <td>Refine a search by intended performer type.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>medication</code></td>
            <td>Refine a search by medication.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>priority</code></td>
            <td>Refine a search by priority.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>requester</code></td>
            <td>Refine a search by requester.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>id</code></td>
            <td>FHIR resource IDs for the desired resources. If <code>_id</code> is used in a search, all other parameters will be ignored.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>countSearchBy</code></td>
            <td>Number of results per page search parameter.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>countUpperBound</code></td>
            <td>Upper bound for the number of results per page.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>countLowerBound</code></td>
            <td>Lower bound for the number of results per page.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>count</code></td>
            <td>Number of results per page.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>additionalSearchParameters</code></td>
            <td>Additional search parameters not covered by other parameters.</td>
            <td>No</td>
        </tr>
    </table>

??? note "searchNutritionOrder"
    The `searchNutritionOrder` operation searches for nutrition order resources in the Epic system.
    <table>
        <tr>
            <th>Parameter Name</th>
            <th>Description</th>
            <th>Required</th>
        </tr>
        <tr>
            <td><code>patient</code></td>
            <td>Search for NutritionOrder resources for the specified patient ID.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>additive</code></td>
            <td>Refine a search by additive ingredients.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>datetimeSearchBy</code></td>
            <td>Refine a search by date or range of dates when the nutrition order was requested or modified.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>datetimeUpperBound</code></td>
            <td>Upper bound for the date or range of dates when the nutrition order was requested or modified.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>datetimeLowerBound</code></td>
            <td>Lower bound for the date or range of dates when the nutrition order was requested or modified.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>datetime</code></td>
            <td>Date or range of dates when the nutrition order was requested or modified.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>encounter</code></td>
            <td>Refine a search by associated encounter.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>formula</code></td>
            <td>Refine a search by the formula used in the nutrition order.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>identifier</code></td>
            <td>Refine a search by internal identifier.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>instantiatesCanonical</code></td>
            <td>Refine a search by canonical URL that this nutrition order is based on.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>oraldiet</code></td>
            <td>Refine a search by oral diet details.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>provider</code></td>
            <td>Refine a search by the provider of the nutrition order.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>status</code></td>
            <td>Refine a search by status of the nutrition order.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>supplement</code></td>
            <td>Refine a search by supplement details.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>id</code></td>
            <td>FHIR resource IDs for the desired resources. If <code>_id</code> is used in a search, all other parameters will be ignored.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>countSearchBy</code></td>
            <td>Number of results per page search parameter.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>countUpperBound</code></td>
            <td>Upper bound for the number of results per page.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>countLowerBound</code></td>
            <td>Lower bound for the number of results per page.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>count</code></td>
            <td>Number of results per page.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>additionalSearchParameters</code></td>
            <td>Additional search parameters not covered by other parameters.</td>
            <td>No</td>
        </tr>
    </table>

??? note "searchObservation"
    The `searchObservation` operation searches for observation resources in the Epic system.
    <table>
        <tr>
            <th>Parameter Name</th>
            <th>Description</th>
            <th>Required</th>
        </tr>
        <tr>
            <td><code>basedOn</code></td>
            <td>Refine a search for Observation resources by specifying a Reference associated with the Observation.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>category</code></td>
            <td>Refine a search for Observation resources by category or SNOMED code. Categories include various types like laboratory, vital-signs, etc., and SNOMED codes are also supported.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>code</code></td>
            <td>Refine a search for Observation resources by LOINC code, SNOMED code, flowsheet row IDs, or SmartData Identifiers.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>dateSearchBy</code></td>
            <td>Refine a search by date or date range that an Observation was resulted or recorded.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>dateUpperBound</code></td>
            <td>Upper bound for the date or date range when the Observation was resulted or recorded.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>dateLowerBound</code></td>
            <td>Lower bound for the date or date range when the Observation was resulted or recorded.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>date</code></td>
            <td>Date or range of dates when the Observation was resulted or recorded.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>focus</code></td>
            <td>Refine a search for Observation resources by specifying a Reference associated with the Observation.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>issuedSearchBy</code></td>
            <td>Refine a search by date or date range that an Observation was made available.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>issuedUpperBound</code></td>
            <td>Upper bound for the date or date range that an Observation was made available.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>issuedLowerBound</code></td>
            <td>Lower bound for the date or date range that an Observation was made available.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>issued</code></td>
            <td>Date or range of dates when the Observation was made available.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>patient</code></td>
            <td>Search for Observation resources for a specified patient ID.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>subject</code></td>
            <td>Search for Observation resources for a specified patient ID.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>comboCode</code></td>
            <td>Refine a search by combo code.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>comboDataAbsentReason</code></td>
            <td>Refine a search by data absent reason for combo.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>comboValueConcept</code></td>
            <td>Refine a search by combo value concept.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>componentCode</code></td>
            <td>Refine a search by component code.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>componentDataAbsentReason</code></td>
            <td>Refine a search by data absent reason for component.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>componentValueConcept</code></td>
            <td>Refine a search by component value concept.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>dataAbsentReason</code></td>
            <td>Refine a search by reason data is absent.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>derivedFrom</code></td>
            <td>Refine a search by resources that this Observation is derived from.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>device</code></td>
            <td>Refine a search by device used in the observation.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>encounter</code></td>
            <td>Refine a search by associated encounter.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>hasMember</code></td>
            <td>Refine a search by Observation resources that are part of a larger set of Observations.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>identifier</code></td>
            <td>Refine a search by internal identifier.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>method</code></td>
            <td>Refine a search by method used in the Observation.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>partOf</code></td>
            <td>Refine a search by Observation resources that are part of another Observation.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>performer</code></td>
            <td>Refine a search by performer of the Observation.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>specimen</code></td>
            <td>Refine a search by specimen used in the Observation.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>status</code></td>
            <td>Refine a search by status of the Observation.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>valueConcept</code></td>
            <td>Refine a search by value concept of the Observation.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>valueDateSearchBy</code></td>
            <td>Refine a search by date or date range for the value of the Observation.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>valueDateUpperBound</code></td>
            <td>Upper bound for the date or date range of the Observation value.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>valueDateLowerBound</code></td>
            <td>Lower bound for the date or date range of the Observation value.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>valueDate</code></td>
            <td>Date or range of dates for the Observation value.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>valueString</code></td>
            <td>Refine a search by string value of the Observation.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>id</code></td>
            <td>FHIR resource IDs for the desired resources. If <code>_id</code> is used in a search, all other parameters will be ignored.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>countSearchBy</code></td>
            <td>Number of results per page search parameter.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>countUpperBound</code></td>
            <td>Upper bound for the number of results per page.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>countLowerBound</code></td>
            <td>Lower bound for the number of results per page.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>count</code></td>
            <td>Number of results per page.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>additionalSearchParameters</code></td>
            <td>Additional search parameters not covered by other parameters.</td>
            <td>No</td>
        </tr>
    </table>

??? note "searchOrganization"
    The `searchOrganization` operation searches for organization resources in the Epic system.
    <table>
        <tr>
            <th>Parameter Name</th>
            <th>Description</th>
            <th>Required</th>
        </tr>
        <tr>
            <td><code>id</code></td>
            <td>FHIR resource IDs for the desired resources. If <code>_id</code> is used in a search, all other parameters will be ignored.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>countSearchBy</code></td>
            <td>Number of results per page search parameter.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>countUpperBound</code></td>
            <td>Upper bound for the number of results per page.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>countLowerBound</code></td>
            <td>Lower bound for the number of results per page.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>count</code></td>
            <td>Number of results per page.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>additionalSearchParameters</code></td>
            <td>Additional search parameters not covered by other parameters.</td>
            <td>No</td>
        </tr>
    </table>

??? note "searchPatient"
    The `searchPatient` operation searches for patient resources in the Epic system.
    <table>
        <tr>
            <th>Parameter Name</th>
            <th>Description</th>
            <th>Required</th>
        </tr>
        <tr>
            <td><code>address</code></td>
            <td>Search for Patient resources using an address string.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>addressCity</code></td>
            <td>Search for Patient resources using the city for a patient's home address.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>addressPostalcode</code></td>
            <td>Search for Patient resources using the postal code for a patient's home address.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>addressState</code></td>
            <td>Search for Patient resources using the state for a patient's home address.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>birthdateSearchBy</code></td>
            <td>Search for Patient resources by date of birth.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>birthdateUpperBound</code></td>
            <td>Search for Patient resources using a date of birth in ISO format (YYYY-MM-DD).</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>birthdateLowerBound</code></td>
            <td>Search for Patient resources using a date of birth in ISO format (YYYY-MM-DD).</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>birthdate</code></td>
            <td>Search for Patient resources using a date of birth in ISO format (YYYY-MM-DD).</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>docType</code></td>
            <td>Search for Patient resources using Singapore document type.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>family</code></td>
            <td>Search for Patient resources by family (last) name.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>gender</code></td>
            <td>Search for Patient resources using gender codes: female, male, other, or unknown.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>given</code></td>
            <td>Search for Patient resources by given (first) name.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>identifier</code></td>
            <td>Search for Patient resources by a patient's identifier.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>legalSex</code></td>
            <td>Search for Patient resources using gender codes: female, male, nonbinary, x, other, or unknown.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>name</code></td>
            <td>Search for Patient resources by a patient's name.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>ownName</code></td>
            <td>Search for Patient resources by patient's own last name.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>ownPrefix</code></td>
            <td>Search for Patient resources by patient's own last name prefix.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>partnerName</code></td>
            <td>Search for Patient resources by patient's spouse's last name.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>partnerPrefix</code></td>
            <td>Search for Patient resources by patient's spouse's last name prefix.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>telecom</code></td>
            <td>Search for Patient resources using a patient's home phone number, cell phone number, or email address.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>active</code></td>
            <td>Search for active or inactive Patient resources.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>addressCountry</code></td>
            <td>Search for Patient resources using the country in the address.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>addressUse</code></td>
            <td>Search for Patient resources using the address use (e.g., home, work).</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>deathDateSearchBy</code></td>
            <td>Search for Patient resources by death date.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>deathDateUpperBound</code></td>
            <td>Search for Patient resources using a death date in ISO format (YYYY-MM-DD).</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>deathDateLowerBound</code></td>
            <td>Search for Patient resources using a death date in ISO format (YYYY-MM-DD).</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>deathDate</code></td>
            <td>Search for Patient resources using a death date in ISO format (YYYY-MM-DD).</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>email</code></td>
            <td>Search for Patient resources using email address.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>generalPractitioner</code></td>
            <td>Search for Patient resources by general practitioner.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>language</code></td>
            <td>Search for Patient resources by language.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>link</code></td>
            <td>Search for Patient resources using the link.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>organization</code></td>
            <td>Search for Patient resources by organization.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>phone</code></td>
            <td>Search for Patient resources using phone number.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>phonetic</code></td>
            <td>Search for Patient resources using phonetic representation of names.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>id</code></td>
            <td>FHIR resource IDs for the desired resources. If <code>_id</code> is used in a search, all other parameters will be ignored.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>countSearchBy</code></td>
            <td>Number of results per page search parameter.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>countUpperBound</code></td>
            <td>Upper bound for the number of results per page.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>countLowerBound</code></td>
            <td>Lower bound for the number of results per page.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>count</code></td>
            <td>Number of results per page.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>additionalSearchParameters</code></td>
            <td>Additional search parameters not covered by other parameters.</td>
            <td>No</td>
        </tr>
    </table>

    **Sample configuration**

    ```xml
    <epicFhirR4.searchPatient>
        <family>Lin</family>
        <given>Derrick</given>
        <birthdate>1973-06-03</birthdate>
    </epicFhirR4.searchPatient>
    ```

??? note "searchPractitioner"
    The `searchPractitioner` operation searches for practitioner resources in the Epic system.
    <table>
        <tr>
            <th>Parameter Name</th>
            <th>Description</th>
            <th>Required</th>
        </tr>
        <tr>
            <td><code>address</code></td>
            <td>Any part of an address (street, city, etc.) where a practitioner can be visited.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>addressCity</code></td>
            <td>The city where a practitioner can be visited.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>addressPostalcode</code></td>
            <td>The zip code where a practitioner can be found.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>addressState</code></td>
            <td>The state where a practitioner can be found.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>family</code></td>
            <td>A practitioner's family (last) name.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>given</code></td>
            <td>A practitioner's given (first) name.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>identifier</code></td>
            <td>A practitioner's identifier in the format <code><code system>|<code></code>.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>name</code></td>
            <td>Any part of a practitioner's name. For full names, format should be first last.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>active</code></td>
            <td>Search for active or inactive Practitioner resources.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>addressCountry</code></td>
            <td>The country where a practitioner can be found.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>addressUse</code></td>
            <td>The use of the address (e.g., home, work).</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>communication</code></td>
            <td>Search for Practitioner resources using communication details.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>email</code></td>
            <td>Search for Practitioner resources using email address.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>gender</code></td>
            <td>Search for Practitioner resources using gender codes.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>phone</code></td>
            <td>Search for Practitioner resources using phone number.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>phonetic</code></td>
            <td>Search for Practitioner resources using phonetic representation of names.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>telecom</code></td>
            <td>Search for Practitioner resources using telephone or other contact details.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>id</code></td>
            <td>FHIR resource IDs for the desired resources. If <code>_id</code> is used in a search, all other parameters will be ignored.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>countSearchBy</code></td>
            <td>Number of results per page search parameter.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>countUpperBound</code></td>
            <td>Upper bound for the number of results per page.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>countLowerBound</code></td>
            <td>Lower bound for the number of results per page.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>count</code></td>
            <td>Number of results per page.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>additionalSearchParameters</code></td>
            <td>Additional search parameters not covered by other parameters.</td>
            <td>No</td>
        </tr>
    </table>

??? note "searchPractitionerRole"
    The `searchPractitionerRole` operation searches for practitioner role resources in the Epic system.
    <table>
        <tr>
            <th>Parameter Name</th>
            <th>Description</th>
            <th>Required</th>
        </tr>
        <tr>
            <td><code>email</code></td>
            <td>Refine a search for a PractitionerRole by entering a valid email address. Code system is ignored.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>identifier</code></td>
            <td>Search for PractitionerRoles using identifiers. A code system is required. The code must be prepended with URN:OID. Some codes may need to be URL encoded prior to query.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>location</code></td>
            <td>Search for PractitionerRoles using a Location ID. Only the first instance of this parameter is respected.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>organization</code></td>
            <td>Search for PractitionerRoles using an Organization ID. Only the first instance of this parameter is respected.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>phone</code></td>
            <td>Refine a search for a PractitionerRole by entering a valid phone number. Code system is ignored.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>practitioner</code></td>
            <td>Search for PractitionerRoles for a specified Practitioner ID. Only the first instance of this parameter is respected.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>role</code></td>
            <td>Refine a search for a PractitionerRole by entering a valid role. System must be included.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>specialty</code></td>
            <td>Search for PractitionerRoles for a given specialty. A code system is required. Depending on the organization, NUCC may be supported.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>telecom</code></td>
            <td>Refine a search for a PractitionerRole for a specific telecom. System must be specified as either 'phone' or 'email'.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>active</code></td>
            <td>Search for active or inactive PractitionerRole resources.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>dateSearchBy</code></td>
            <td>Refine a search by date criteria.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>dateUpperBound</code></td>
            <td>Refine a search by specifying an upper date boundary.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>dateLowerBound</code></td>
            <td>Refine a search by specifying a lower date boundary.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>date</code></td>
            <td>Refine a search by specifying a date.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>endpoint</code></td>
            <td>Refine a search using endpoint details.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>service</code></td>
            <td>Refine a search using service details.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>id</code></td>
            <td>FHIR resource IDs for the desired resources. If <code>_id</code> is used in a search, all other parameters will be ignored.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>countSearchBy</code></td>
            <td>Number of results per page search parameter.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>countUpperBound</code></td>
            <td>Upper bound for the number of results per page.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>countLowerBound</code></td>
            <td>Lower bound for the number of results per page.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>count</code></td>
            <td>Number of results per page.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>additionalSearchParameters</code></td>
            <td>Additional search parameters not covered by other parameters.</td>
            <td>No</td>
        </tr>
    </table>

??? note "searchProcedure"
    The `searchProcedure` operation searches for procedure resources in the Epic system.
    <table>
        <tr>
            <th>Parameter Name</th>
            <th>Description</th>
            <th>Required</th>
        </tr>
        <tr>
            <td><code>category</code></td>
            <td>Refine a search for Procedure resources by category. Only the following values are supported: 103693007 (diagnostic procedures), 387713003 (surgical procedures), 9632001 (nursing procedures, Netherlands only), and 225317005 or freedom-restricting-intervention (restricting intervention, Netherlands only).</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>code</code></td>
            <td>Refine a search for Procedure based on code.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>dateSearchBy</code></td>
            <td>Refine a search by date criteria.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>dateUpperBound</code></td>
            <td>Refine a search for Procedure resources by specifying a date or date range that a Procedure was resulted. Enter dates in ISO format (YYYY[-MM[-DD]]).</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>dateLowerBound</code></td>
            <td>Refine a search for Procedure resources by specifying a date or date range that a Procedure was resulted. Enter dates in ISO format (YYYY[-MM[-DD]]).</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>date</code></td>
            <td>Refine a search for Procedure resources by specifying a date or date range that a Procedure was resulted. Enter dates in ISO format (YYYY[-MM[-DD]]).</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>identifier</code></td>
            <td>Refine a search for Procedure by identifier.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>patient</code></td>
            <td>Search for Procedure resources for a specified patient ID. You can use "patient" or "subject" equivalently, but they cannot be used at the same time for different references.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>subject</code></td>
            <td>Search for Procedure resources for a specified patient ID. You can use "patient" or "subject" equivalently, but they cannot be used at the same time for different references.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>basedOn</code></td>
            <td>Refine a search based on the related request or plan.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>encounter</code></td>
            <td>Refine a search based on the associated encounter.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>instantiatesCanonical</code></td>
            <td>Refine a search based on canonical reference.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>location</code></td>
            <td>Refine a search based on the location where the procedure was performed.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>partOf</code></td>
            <td>Refine a search based on related procedures or activities.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>performer</code></td>
            <td>Refine a search based on the performer of the procedure.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>reasonCode</code></td>
            <td>Refine a search based on the reason code for the procedure.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>reasonReference</code></td>
            <td>Refine a search based on the reference to the reason for the procedure.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>status</code></td>
            <td>Refine a search based on the status of the procedure.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>id</code></td>
            <td>FHIR resource IDs for the desired resources. If <code>_id</code> is used in a search, all other parameters will be ignored.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>countSearchBy</code></td>
            <td>Number of results per page search parameter.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>countUpperBound</code></td>
            <td>Upper bound for the number of results per page.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>countLowerBound</code></td>
            <td>Lower bound for the number of results per page.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>count</code></td>
            <td>Number of results per page.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>additionalSearchParameters</code></td>
            <td>Additional search parameters not covered by other parameters.</td>
            <td>No</td>
        </tr>
    </table>

??? note "searchQuestionnaire"
    The `searchQuestionnaire` operation searches for questionnaire resources in the Epic system.
    <table>
        <tr>
            <th>Parameter Name</th>
            <th>Description</th>
            <th>Required</th>
        </tr>
        <tr>
            <td><code>id</code></td>
            <td>FHIR resource IDs for the desired resources. If <code>_id</code> is used in a search, all other parameters will be ignored.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>countSearchBy</code></td>
            <td>Number of results per page search parameter.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>countUpperBound</code></td>
            <td>Upper bound for the number of results per page.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>countLowerBound</code></td>
            <td>Lower bound for the number of results per page.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>count</code></td>
            <td>Number of results per page.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>additionalSearchParameters</code></td>
            <td>Additional search parameters not covered by other parameters.</td>
            <td>No</td>
        </tr>
    </table>

??? note "searchQuestionnaireResponse"
    The `searchQuestionnaireResponse` operation searches for questionnaire response resources in the Epic system.
    <table>
        <tr>
            <th>Parameter Name</th>
            <th>Description</th>
            <th>Required</th>
        </tr>
        <tr>
            <td><code>encounter</code></td>
            <td>Search for QuestionnaireResponses by encounter.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>patient</code></td>
            <td>Search for QuestionnaireResponses for a specified patient. You can also use "subject" equivalently.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>subject</code></td>
            <td>Search for QuestionnaireResponses for a specified patient or research subject. You can use "patient" equivalently if subject references a patient.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>author</code></td>
            <td>Search for QuestionnaireResponses by the author.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>authoredSearchBy</code></td>
            <td>Refine search by authored date.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>authoredUpperBound</code></td>
            <td>Upper bound for the authored date range.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>authoredLowerBound</code></td>
            <td>Lower bound for the authored date range.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>authored</code></td>
            <td>Refine search by authored date.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>basedOn</code></td>
            <td>Search for QuestionnaireResponses based on the related resources.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>identifier</code></td>
            <td>Search for QuestionnaireResponses using an identifier.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>partOf</code></td>
            <td>Search for QuestionnaireResponses as part of another resource.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>questionnaire</code></td>
            <td>Search for QuestionnaireResponses related to a specific Questionnaire.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>source</code></td>
            <td>Search for QuestionnaireResponses by the source.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>status</code></td>
            <td>Search for QuestionnaireResponses by status.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>id</code></td>
            <td>FHIR resource IDs for the desired resources. If <code>_id</code> is used in a search, all other parameters will be ignored.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>countSearchBy</code></td>
            <td>Number of results per page search parameter.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>countUpperBound</code></td>
            <td>Upper bound for the number of results per page.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>countLowerBound</code></td>
            <td>Lower bound for the number of results per page.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>count</code></td>
            <td>Number of results per page.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>additionalSearchParameters</code></td>
            <td>Additional search parameters not covered by other parameters.</td>
            <td>No</td>
        </tr>
    </table>

??? note "searchRelatedPerson"
    The `searchRelatedPerson` operation searches for related person resources in the Epic system.
    <table>
        <tr>
            <th>Parameter Name</th>
            <th>Description</th>
            <th>Required</th>
        </tr>
        <tr>
            <td><code>id</code></td>
            <td>FHIR resource IDs for the desired resources. If <code>_id</code> is used in a search, all other parameters will be ignored.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>countSearchBy</code></td>
            <td>Number of results per page search parameter.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>countUpperBound</code></td>
            <td>Upper bound for the number of results per page.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>countLowerBound</code></td>
            <td>Lower bound for the number of results per page.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>count</code></td>
            <td>Number of results per page.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>additionalSearchParameters</code></td>
            <td>Additional search parameters not covered by other parameters.</td>
            <td>No</td>
        </tr>
    </table>

??? note "searchRequestGroup"
    The `searchRequestGroup` operation searches for request group resources in the Epic system.
    <table>
        <tr>
            <th>Parameter Name</th>
            <th>Description</th>
            <th>Required</th>
        </tr>
        <tr>
            <td><code>id</code></td>
            <td>FHIR resource IDs for the desired resources. If <code>_id</code> is used in a search, all other parameters will be ignored.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>countSearchBy</code></td>
            <td>Number of results per page search parameter.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>countUpperBound</code></td>
            <td>Upper bound for the number of results per page.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>countLowerBound</code></td>
            <td>Lower bound for the number of results per page.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>count</code></td>
            <td>Number of results per page.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>additionalSearchParameters</code></td>
            <td>Additional search parameters not covered by other parameters.</td>
            <td>No</td>
        </tr>
    </table>

??? note "searchResearchStudy"
    The `searchResearchStudy` operation searches for research study resources in the Epic system.
    <table>
        <tr>
            <th>Parameter Name</th>
            <th>Description</th>
            <th>Required</th>
        </tr>
        <tr>
            <td><code>identifier</code></td>
            <td>Search for the ResearchStudy resource for a specified study code or NCT number.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>status</code></td>
            <td>Search for the ResearchStudy resource for a specified status.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>category</code></td>
            <td>Search for the ResearchStudy resource by category.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>dateSearchBy</code></td>
            <td>Refine search by date or date range.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>dateUpperBound</code></td>
            <td>Upper bound for the date range search.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>dateLowerBound</code></td>
            <td>Lower bound for the date range search.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>date</code></td>
            <td>Date or date range for the search.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>focus</code></td>
            <td>Search by the focus of the research study.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>keyword</code></td>
            <td>Search by keyword associated with the research study.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>location</code></td>
            <td>Search for the ResearchStudy resource by location.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>partof</code></td>
            <td>Search for the ResearchStudy resource as part of another study.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>principalinvestigator</code></td>
            <td>Search by the principal investigator of the research study.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>protocol</code></td>
            <td>Search by the protocol associated with the research study.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>site</code></td>
            <td>Search by the site of the research study.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>sponsor</code></td>
            <td>Search by the sponsor of the research study.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>title</code></td>
            <td>Search by the title of the research study.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>id</code></td>
            <td>FHIR resource IDs for the desired resources. If <code>_id</code> is used in a search, all other parameters will be ignored.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>countSearchBy</code></td>
            <td>Number of results per page search parameter.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>countUpperBound</code></td>
            <td>Upper bound for the number of results per page.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>countLowerBound</code></td>
            <td>Lower bound for the number of results per page.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>count</code></td>
            <td>Number of results per page.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>additionalSearchParameters</code></td>
            <td>Additional search parameters not covered by other parameters.</td>
            <td>No</td>
        </tr>
    </table>

??? note "searchResearchSubject"
    The `searchResearchSubject` operation searches for research subject resources in the Epic system.
    <table>
        <tr>
            <th>Parameter Name</th>
            <th>Description</th>
            <th>Required</th>
        </tr>
        <tr>
            <td><code>patient</code></td>
            <td>Search for the ResearchSubject resources related to a specified patient.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>status</code></td>
            <td>Search for the ResearchSubject resources for a specified status.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>study</code></td>
            <td>Search for the ResearchSubject resources related to a specified study.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>dateSearchBy</code></td>
            <td>Refine search by date or date range.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>dateUpperBound</code></td>
            <td>Upper bound for the date range search.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>dateLowerBound</code></td>
            <td>Lower bound for the date range search.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>date</code></td>
            <td>Date or date range for the search.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>identifier</code></td>
            <td>Search for the ResearchSubject resources by identifier.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>id</code></td>
            <td>FHIR resource IDs for the desired resources. If <code>_id</code> is used in a search, all other parameters will be ignored.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>countSearchBy</code></td>
            <td>Number of results per page search parameter.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>countUpperBound</code></td>
            <td>Upper bound for the number of results per page.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>countLowerBound</code></td>
            <td>Lower bound for the number of results per page.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>count</code></td>
            <td>Number of results per page.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>additionalSearchParameters</code></td>
            <td>Additional search parameters not covered by other parameters.</td>
            <td>No</td>
        </tr>
    </table>

??? note "searchServiceRequest"
    The `searchServiceRequest` operation searches for service request resources in the Epic system.
    <table>
        <tr>
            <th>Parameter Name</th>
            <th>Description</th>
            <th>Required</th>
        </tr>
        <tr>
            <td><code>authoredSearchBy</code></td>
            <td>A date parameter to filter by authored dates.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>authoredUpperBound</code></td>
            <td>Upper bound of the authored date to refine the search.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>authoredLowerBound</code></td>
            <td>Lower bound of the authored date to refine the search.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>authored</code></td>
            <td>Authored date to refine the search.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>category</code></td>
            <td>Refine a search for ServiceRequests of a particular category.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>code</code></td>
            <td>Refine a search for ServiceRequest based on code.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>encounter</code></td>
            <td>Search for ServiceRequest resources for specific encounters.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>identifier</code></td>
            <td>Refine a search for ServiceRequest by identifier.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>onlyscannable</code></td>
            <td>Refine a search for ServiceRequest resources to scannable only.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>patient</code></td>
            <td>Search ServiceRequest resources for a specified patient ID.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>requester</code></td>
            <td>Refine a search for ServiceRequest resources by individual making the request.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>status</code></td>
            <td>Refine a search for ServiceRequest resources by status.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>subject</code></td>
            <td>Search ServiceRequest resources for a specified patient ID.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>basedOn</code></td>
            <td>Plan/proposal/order fulfilled by this request.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>bodySite</code></td>
            <td>Where on the subject is the procedure (e.g. location) to be performed.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>instantiatesCanonical</code></td>
            <td>Instantiates FHIR protocol or definition.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>intent</code></td>
            <td>Refine a search for ServiceRequests with a specific intent.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>occurrenceSearchBy</code></td>
            <td>A date parameter to filter by occurrence dates.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>occurrenceUpperBound</code></td>
            <td>Upper bound of the occurrence date to refine the search.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>occurrenceLowerBound</code></td>
            <td>Lower bound of the occurrence date to refine the search.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>occurrence</code></td>
            <td>Occurrence date to refine the search.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>performer</code></td>
            <td>Who is responsible for fulfilling the request.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>performerType</code></td>
            <td>The type of performer requested.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>priority</code></td>
            <td>The priority of the request.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>replaces</code></td>
            <td>What request replaces.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>requisition</code></td>
            <td>Composite request this is part of.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>specimen</code></td>
            <td>Specimen to be tested.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>id</code></td>
            <td>FHIR resource IDs for the desired resources. If <code>_id</code> is used in a search, all other parameters will be ignored.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>countSearchBy</code></td>
            <td>A number parameter to filter by count.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>countUpperBound</code></td>
            <td>Number of results per page.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>countLowerBound</code></td>
            <td>Number of results per page.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>count</code></td>
            <td>Number of results per page.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>additionalSearchParameters</code></td>
            <td>Additional search parameters not covered by other parameters.</td>
            <td>No</td>
        </tr>
    </table>

??? note "searchSpecimen"
    The `searchSpecimen` operation searches for specimen resources in the Epic system.
    <table>
        <tr>
            <th>Parameter Name</th>
            <th>Description</th>
            <th>Required</th>
        </tr>
        <tr>
            <td><code>id</code></td>
            <td>FHIR resource IDs for the desired resources. If <code>_id</code> is used in a search, all other parameters will be ignored.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>countSearchBy</code></td>
            <td>A number parameter to filter by count.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>countUpperBound</code></td>
            <td>Number of results per page.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>countLowerBound</code></td>
            <td>Number of results per page.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>count</code></td>
            <td>Number of results per page.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>additionalSearchParameters</code></td>
            <td>Additional search parameters not covered by other parameters.</td>
            <td>No</td>
        </tr>
    </table>

??? note "searchSubstance"
    The `searchSubstance` operation searches for substance resources in the Epic system.
    <table>
        <tr>
            <th>Parameter Name</th>
            <th>Description</th>
            <th>Required</th>
        </tr>
        <tr>
            <td><code>id</code></td>
            <td>FHIR resource IDs for the desired resources. If <code>_id</code> is used in a search, all other parameters will be ignored.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>countSearchBy</code></td>
            <td>A number parameter to filter by count.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>countUpperBound</code></td>
            <td>Number of results per page.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>countLowerBound</code></td>
            <td>Number of results per page.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>count</code></td>
            <td>Number of results per page.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>additionalSearchParameters</code></td>
            <td>Additional search parameters not covered by other parameters.</td>
            <td>No</td>
        </tr>
    </table>

??? note "searchTask"
    The `searchTask` operation searches for task resources in the Epic system.
    <table>
        <tr>
            <th>Parameter Name</th>
            <th>Description</th>
            <th>Required</th>
        </tr>
        <tr>
            <td><code>code</code></td>
            <td>Specify <code>community-resource</code> for CRRN tasks, <code>episode-checklist</code> for Episode Checklist tasks. When nothing is specified, all valid tasks are returned.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>encounter</code></td>
            <td>Further refine the search for a task by specifying the encounter associated with the task.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>focus</code></td>
            <td>The focus of the task.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>patient</code></td>
            <td>Search for Task resources for a specified patient ID. You can use <code>patient</code> or <code>subject</code> equivalently, but they cannot be used at the same time for different references.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>status</code></td>
            <td>Restrict the search for tasks based on task status.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>subject</code></td>
            <td>Search for Task resources for a specified patient ID. You can use <code>patient</code> or <code>subject</code> equivalently, but they cannot be used at the same time for different references.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>authoredOnSearchBy</code></td>
            <td>A date parameter to search by authoredOn.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>authoredOnUpperBound</code></td>
            <td>Refine a search for tasks by specifying the upper bound of the authoredOn date.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>authoredOnLowerBound</code></td>
            <td>Refine a search for tasks by specifying the lower bound of the authoredOn date.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>authoredOn</code></td>
            <td>Refine a search for tasks by specifying the authoredOn date.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>basedOn</code></td>
            <td>The plan, proposal or order that is fulfilled in whole or in part by this Task.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>businessStatus</code></td>
            <td>The business status of the task.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>groupIdentifier</code></td>
            <td>A shared identifier for all tasks that are part of the same group.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>identifier</code></td>
            <td>An identifier for the task.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>intent</code></td>
            <td>Indicates the level of authority/intentionality associated with the Task and where the Task fits into the workflow chain.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>modifiedSearchBy</code></td>
            <td>A date parameter to search by modified.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>modifiedUpperBound</code></td>
            <td>Refine a search for tasks by specifying the upper bound of the modified date.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>modifiedLowerBound</code></td>
            <td>Refine a search for tasks by specifying the lower bound of the modified date.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>modified</code></td>
            <td>Refine a search for tasks by specifying the modified date.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>owner</code></td>
            <td>Individual responsible for the task.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>partOf</code></td>
            <td>Search for tasks that are part of a larger task.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>performer</code></td>
            <td>Search for tasks by performer.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>periodSearchBy</code></td>
            <td>A date parameter to search by period.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>periodUpperBound</code></td>
            <td>Refine a search for tasks by specifying the upper bound of the period date.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>periodLowerBound</code></td>
            <td>Refine a search for tasks by specifying the lower bound of the period date.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>period</code></td>
            <td>Refine a search for tasks by specifying the period date.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>priority</code></td>
            <td>The priority of the task.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>requester</code></td>
            <td>The creator of the task.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>id</code></td>
            <td>FHIR resource IDs for the desired resources. If <code>_id</code> is used in a search, all other parameters will be ignored.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>countSearchBy</code></td>
            <td>A number parameter to filter by count.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>countUpperBound</code></td>
            <td>Number of results per page.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>countLowerBound</code></td>
            <td>Number of results per page.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>count</code></td>
            <td>Number of results per page.</td>
            <td>No</td>
        </tr>
        <tr>
            <td><code>additionalSearchParameters</code></td>
            <td>Additional search parameters not covered by other parameters.</td>
            <td>No</td>
        </tr>
    </table>

??? note "update"
    The `update` operation updates resources in the Epic system. If you set the `versionId` parameter, the connector sends it in the `If-Match` header of the request.
    <table>
        <tr>
            <th>Parameter Name</th>
            <th>Description</th>
            <th>Required</th>
        </tr>
        <tr>
            <td><code>type</code></td>
            <td>The type of the resource.</td>
            <td>Yes</td>
        </tr>
        <tr>
            <td><code>id</code></td>
            <td>The id of the resource.</td>
            <td>Yes</td>
        </tr>
        <tr>
            <td><code>versionId</code></td>
            <td>The version-specific identifier of the resource. This value changes when the resource is updated, patched, or deleted.</td>
            <td>No</td>
        </tr>
    </table>

    **Sample configuration**

    ```xml
    <epicFhirR4.update>
        <type>Patient</type>
        <id>{$ctx:patientId}</id>
        <versionId>{$ctx:versionId}</versionId>
    </epicFhirR4.update>
    ```
