# Create a Unit Test Suite

Once you have developed an integration solution, WSO2 Integrator: MI VS Code Extension allows you to build unit tests for the following:

- Test [mediation sequences]({{base_path}}/develop/creating-artifacts/creating-reusable-sequences) and [REST apis]({{base_path}}/develop/creating-artifacts/creating-an-api) with multiple test cases.
- Test the artifacts with [registry resources]({{base_path}}/develop/creating-artifacts/creating-registry-resources).
- Test the artifacts with [Connectors]({{base_path}}/develop/creating-artifacts/adding-connectors).
- Test the artifacts that call [data services]({{base_path}}/develop/creating-artifacts/data-services/creating-data-services) through the [Data Service Call mediator]({{base_path}}/reference/mediators/dss-mediator), with or without a database.

    !!! Note
         [Scheduled triggers]({{base_path}}/develop/creating-artifacts/creating-scheduled-task) are not supported by the Unit Testing framework.

## Create Unit Test Suite

1. [Download and install]({{base_path}}/install-and-setup/install/installing-mi) the WSO2 Integrator: MI server and on your computer.
2. Launch Visual Studio Code with the [WSO2 Integrator: MI Extension installed]({{base_path}}/develop/mi-for-vscode/install-wso2-mi-for-vscode).
3. Select the **Testing** extension from the left side panel to view the **Test Explorer**.
4. Click on **Add New Test Suite** in the **Test Explorer**.
   
    <img src="{{base_path}}/assets/img/develop/unit-tests/add-test-suite.png" alt="add test suite" width="700">
   
5. Specify a name for the unit test suite. 
6. Then, select the artifact type that you want to test in order to get the list of artifacts for the selected type.

    !!! Note
         You can only select one sequence or API artifact per unit test suite.

7. Select the artifact to which you want to write the test cases.

    !!! Note
         You can also [use AI to generate a Unit Test Suite]({{base_path}}/develop/creating-unit-test-suite/#generate-unit-test-suite-using-ai) for the selected artifact.

8. To add a new test case to the test suite, click on **Add test case**.

    <img src="{{base_path}}/assets/img/develop/unit-tests/add-test-case.png" alt="add test case" width="700">
   
9. Enter the following information:

    1. Enter a name for the test case.
   
        !!! Note
             For APIs, you also need to specify the **Resource Path** and **Resource Method** in this section. The **Resource Path** indicates the URL mapping of the API resource. If the URL mapping consists some parameter(s), replace those with values. Also the **Resource Method** indicates the REST method of the resource.

    2. Update the **Input Payload and Properties** section:

        - **Input Payload**: The input payload of the test case. This can be **JSON**, **XML**, or **plain text**.
        - **Input properties**: The input properties of the test case. There are three types of properties allowed in unit testing: **Synapse($ctx), Axis2($axis2)**, and **Transport($trp)** properties.
       
        <img src="{{base_path}}/assets/img/develop/unit-tests/add-property.png" alt="add property" width="700">
       
        !!! Note
             For sequences, the test suite allows to add all type of properties with the value. But for APIs you are only allowed to add transport properties.
   
        <img src="{{base_path}}/assets/img/develop/unit-tests/new-property.png" alt="new property" width="700">

    3. In the **Assertions** section, you can add multiple assertions belonging to two types. **AssertEquals** to check the whether the mediated result and expected values are equal. **AssertNotNull** to check whether the mediated result is not null.

         <img src="{{base_path}}/assets/img/develop/unit-tests/add-assertion.png" alt="add assertion" width="700">

    4. Fill the following information for each assertion.

         - **Assertion Type**: Type of the assertion.
         - **Assertion**: Item that you want to assert.
             -   **Payload**: assert the payload
             -   **Status Code**: assert status code of the service
             -   **Transport Header**: assert a transport property

            !!! Note
                When **Assertion** is set to Transport Header, an additional field called **Transport Header** will be displayed to enter the header name

            -   **HTTP Version**: assert http version of the service

         - **Expected Value**: Expected value for the assertion (only when Assertion Type is set to **Assert Equals**). Type can be a **JSON**, **XML** or a **plain text**.
         - **Error Message**: Error message to print when the assertion is failed.

         <img src="{{base_path}}/assets/img/develop/unit-tests/new-assertion.png" alt="new assertion" width="700">
       
    6. Once you have added the properties and assertions, click on **Create** to save the unit test case.
    
        <img src="{{base_path}}/assets/img/develop/unit-tests/test-case-completed.png" alt="completed test case" width="700">
   
10. To add a mock service to the test suite, click on **Add mock service**.

     <img src="{{base_path}}/assets/img/develop/unit-tests/add-mock-service.png" alt="add mock service" width="700">
   
11. You can use a mock service to simulate the actual endpoint. If you have an already created mock service, select the mock service from the list existing mock services as shown below or [create a new mock service]({{base_path}}/develop/creating-unit-test-suite/#create-mock-service).
   
     <img src="{{base_path}}/assets/img/develop/unit-tests/existing-mock-service.png" alt="existing mock service" width="700">

12. Once the required information is completed, click on **Create**.

    <img src="{{base_path}}/assets/img/develop/unit-tests/test-suite-completed.png" alt="completed test suite" width="700">

## Create Mock Service

1. To create a new Mock Service, click **Add New**.

    <img src="{{base_path}}/assets/img/develop/unit-tests/new-mock-service.png" alt="add mock service" width="700">

2. Enter the following information:
    - **Name of the Mock Service**: A name for the mock service.
    - **Mocking Endpoint Name**: Endpoint name which wants to mock.
    - **Mock Service Port**: Port for the mock service.
    - **Mock Service Context**: Main context for the service starts with '/'.

3. Add multiple resources for the mock service as needed. To add multiple resources click the **Add mock service resource** button.

    <img src="{{base_path}}/assets/img/develop/unit-tests/add-mock-service-resource.png" alt="add mock resource" width="700">

4. Enter the following information for the mock resource:

    - **Service Sub Context**: Sub context of the resource starts with '/'.
    - **Service Method**: REST method type of the resource.

5. Fill the **Expected request to resource** section if you want to mock an endpoint based on the coming request headers or payload.

    - **Header Name**: Expected request header name.
    - **Header Value**: Expected request header value.
    - **Expected Request Payload**: Expected request payload to the service.

    !!! Info
         Entered request headers/payload must be matched with the request to send the response this mock service.

6. Fill the **Expected response from resource** section to get a response from the service.
        
    - **Response Status Code**: Response status code of the mock service.
    - **Header Name**: Response request header name.
    - **Header Value**: Response request header value.
    - **Expected Response Payload**: Expected response payload from the service.

7. Once the required information is completed in the **Mock Resource Configuration** page, click on **Submit**.

    <img src="{{base_path}}/assets/img/develop/unit-tests/mock-resource-completed.png" alt="completed mock resource" width="700">

8. Review the information given and  click on **Create** to complete the mock service creation.

    <img src="{{base_path}}/assets/img/develop/unit-tests/mock-service-completed.png" alt="completed mock service" width="700">

!!! Info
     Please note that the mock service **should have a sub context** with '/' defined, and additional sub contexts should be defined after that.
     
     - If you are trying to mock an endpoint `http://petstore.com/pets` where the mock service context is `/pet`, the sub-context should be `/`.
     - If you are trying to mock an endpoint `http://petstore.com/pets/id` where the mock service context is `/pet`, the sub-context should be `/id`.

## Test Integrations that Call Data Services

When an API or a sequence invokes a data service using the [Data Service Call mediator]({{base_path}}/reference/mediators/dss-mediator), the data service must be available while the test suite runs. You can provide it in two ways:

- [Add the data service as a supportive artifact](#add-a-data-service-as-a-supportive-artifact). The data service runs its real queries, so the test suite needs a database.
- [Mock the data service](#mock-a-data-service). The data service returns the responses you define, so the test suite does not need a database.

The examples in this section use the following API, which reads and adds students using the `StudentDataService` data service.

```xml
<api xmlns="http://ws.apache.org/ns/synapse" name="StudentAPI" context="/students">
    <resource methods="GET" uri-template="/">
        <inSequence>
            <dataServiceCall serviceName="StudentDataService">
                <source type="inline"/>
                <operations type="single">
                    <operation name="getStudents"/>
                </operations>
                <target type="body"/>
            </dataServiceCall>
            <respond/>
        </inSequence>
    </resource>
    <resource methods="POST" uri-template="/">
        <inSequence>
            <dataServiceCall serviceName="StudentDataService">
                <source type="inline"/>
                <operations type="single">
                    <operation name="addStudent">
                        <param name="Name" expression="json-eval($.name)" evaluator="json"/>
                        <param name="Age" expression="json-eval($.age)" evaluator="json"/>
                    </operation>
                </operations>
                <target type="body"/>
            </dataServiceCall>
            <respond/>
        </inSequence>
        <faultSequence>
            <property name="HTTP_SC" value="500" scope="axis2"/>
            <respond/>
        </faultSequence>
    </resource>
</api>
```

The `StudentDataService` data service defines the `getStudents` and `addStudent` operations. The `addStudent` operation has `returnRequestStatus="true"`, so it returns the request status when the insert succeeds.

### Add a data service as a supportive artifact

A data service that the tested artifact calls cannot be the test artifact of the suite. Add it as a supportive artifact instead. If the data service uses a [data source]({{base_path}}/develop/creating-artifacts/data-services/creating-datasources) of the project, add the data source as a supportive artifact as well.

1. Open the unit test suite of the artifact that calls the data service.

    <!-- TODO: Add image - Update Unit Test Suite page of the StudentAPI test suite (suggested file: assets/img/develop/unit-tests/data-service-test-suite.png) -->

2. In the **Supportive Artifacts** section, add the data service.

    <!-- TODO: Add image - Selecting the StudentDataService data service as a supportive artifact (suggested file: assets/img/develop/unit-tests/add-data-service-supportive-artifact.png) -->

3. If the data service uses a data source of the project, add the data source as a supportive artifact.

    <!-- TODO: Add image - Selecting the data source as a supportive artifact (suggested file: assets/img/develop/unit-tests/add-data-source-supportive-artifact.png) -->

4. Click **Update** to save the unit test suite.

The supportive artifacts are added to the unit test suite file in the `src/test/wso2mi` directory of the project as follows.

```xml
<unit-test>
    <artifacts>
        <test-artifact>
            <artifact>src/main/wso2mi/artifacts/apis/StudentAPI.xml</artifact>
        </test-artifact>
        <supportive-artifacts>
            <artifact>src/main/wso2mi/artifacts/data-services/StudentDataService.dbs</artifact>
            <artifact>src/main/wso2mi/artifacts/data-sources/StudentDataSource.xml</artifact>
        </supportive-artifacts>
        <registry-resources/>
        <connector-resources/>
    </artifacts>
    <test-cases>
        ...
    </test-cases>
</unit-test>
```

When the test suite runs, the data sources are deployed first, followed by the other supportive artifacts, regardless of the order in which they are listed. All of them are undeployed when the test suite completes.

!!! Note
    - A data service that is not mocked runs its real queries. The database must be reachable from the server that runs the tests, and the JDBC driver of the database must be available in the `<MI_HOME>/lib` directory of that server.
    - The test cases change the data in the database, as a real call would. Use a test database, and design the test cases so that they do not depend on data that other test cases change.
    - A data service or a data source with the same name, or a data source with the same JNDI name, must not already be deployed in the server that runs the tests. Such a supportive artifact is not deployed and the test suite fails.

### Mock a data service

You can mock a data service to test the artifact that calls it without a database. You define the response of each data service operation in a mock service of the `dataservice` type. You can return a different response depending on the params of the call, and you can return an error to test how the artifact handles a failure.

!!! Note
    Only data service operations can be mocked. Data service resources cannot be mocked. If an artifact calls a data service resource over HTTP through a named endpoint, mock that endpoint instead, as explained in [Create Mock Service](#create-mock-service).

!!! Info
    A mocked data service is mocked as a whole. When a mock is defined for a data service, the data service is deployed without its data source configurations, queries, and event triggers. Every operation of the data service returns the mocked responses:

    - You cannot mock some operations of a data service and send the other operations to the database.
    - An operation that is not mocked fails with an error stating that it is not mocked. It does not access the database.
    - Event triggers of the data service are not triggered.

    As the database is not accessed, a mocked data service does not need a database or a JDBC driver. You do not need to add the data source of a mocked data service as a supportive artifact.

1. Add the data service as a supportive artifact, as explained in [Add a data service as a supportive artifact](#add-a-data-service-as-a-supportive-artifact).

    !!! Note
        A data service mock is applied only to a data service that is a supportive artifact of the test suite. If the data service is not a supportive artifact, the mock is not used, and only a warning is logged.

2. In the **Mock Services** section of the unit test suite, click **Add mock service**, and then click **Add New**.

    <!-- TODO: Add image - Adding a new mock service to the StudentAPI test suite (suggested file: assets/img/develop/unit-tests/add-data-service-mock.png) -->

3. Select **Data Service** as the type of the mock service, and select the data service to mock.

    <!-- TODO: Add image - Mock service form with the Data Service type and the StudentDataService data service selected (suggested file: assets/img/develop/unit-tests/new-data-service-mock.png) -->

4. Add a mocked operation for each data service operation that the test cases call, and enter the following information:

    - **Operation Name**: Name of the data service operation.
    - **Expected Params**: Name and value of each param that the call must have to receive this response. Leave the params empty to use this response for any call to the operation that does not match another mocked response of it.
    - **Response**: The response of the operation. This can be a payload, an error, or empty.

    <!-- TODO: Add image - Mocked operation form of the addStudent operation (suggested file: assets/img/develop/unit-tests/data-service-mock-operation.png) -->

5. Once all the operations are added, click **Create** to save the mock service.

    <!-- TODO: Add image - Completed data service mock of StudentDataService (suggested file: assets/img/develop/unit-tests/data-service-mock-completed.png) -->

The mock service is saved in the `src/test/resources/mock-services` directory of the project, and the test suite refers to it in its `mock-services` section. The following mock service mocks the operations of `StudentDataService`.

```xml
<mock-service>
    <service-name>StudentDataService</service-name>
    <type>dataservice</type>
    <operations>
        <!-- Any call to getStudents returns these students -->
        <operation>
            <name>getStudents</name>
            <response>
                <payload><![CDATA[<students xmlns="http://ws.wso2.org/dataservice"><student><Name>John</Name><Age>21</Age></student><student><Name>Jane</Name><Age>22</Age></student></students>]]></payload>
            </response>
        </operation>

        <!-- addStudent for kamal (23) succeeds without a result -->
        <operation>
            <name>addStudent</name>
            <request>
                <params>
                    <param name="Name">kamal</param>
                    <param name="Age">23</param>
                </params>
            </request>
        </operation>

        <!-- addStudent for alibaba (66) fails -->
        <operation>
            <name>addStudent</name>
            <request>
                <params>
                    <param name="Name">alibaba</param>
                    <param name="Age">66</param>
                </params>
            </request>
            <response>
                <error>Duplicate entry 'alibaba' for key 'students.PRIMARY'</error>
            </response>
        </operation>

        <!-- addStudent for any other student -->
        <operation>
            <name>addStudent</name>
            <response>
                <payload><![CDATA[<addResult xmlns="http://ws.wso2.org/dataservice"><status>ADDED</status></addResult>]]></payload>
            </response>
        </operation>
    </operations>
</mock-service>
```

```xml
<unit-test>
    <artifacts>
        ...
    </artifacts>
    <test-cases>
        ...
    </test-cases>
    <mock-services>
        <mock-service>src/test/resources/mock-services/StudentDataServiceMock.xml</mock-service>
    </mock-services>
</unit-test>
```

With this mock service, the test cases of `StudentAPI` receive the following responses.

| Request to `StudentAPI` | Mocked response used | Response of `StudentAPI` |
|---|---|---|
| `GET /students` | The `getStudents` response | The two mocked students |
| `POST /students` with `{"name":"kamal","age":23}` | The `addStudent` response for kamal | `{"REQUEST_STATUS":"SUCCESSFUL"}` |
| `POST /students` with `{"name":"alibaba","age":66}` | The `addStudent` error for alibaba | Status code `500` from the fault sequence |
| `POST /students` with `{"name":"nimal","age":30}` | The `addStudent` response without params | `{"addResult":{"status":"ADDED"}}` |

#### How a call is matched with a mocked response

- A mocked response with params is used only when the call has exactly the same params: every param of the call must be in the mocked response with the same value, and every param of the mocked response must be in the call. A param that is left out of a mocked response must be left out of the call too.
- Param values are compared as text, exactly as they are written in the mock. Do not add spaces or line breaks around a value, and write a value as the data service receives it. For example, `23` does not match `23.0`.
- The names of the params are the names of the params of the data service operation.
- A mocked operation without a `request` element is used for any call that does not match another mocked response of the operation. Each operation can have only one such response. Note that an empty `request` element is different: it matches only a call without params.
- If a call does not match any mocked response and the operation has no mocked response without a `request` element, the call fails. The error lists the params of the call, for example, `No mock matched operation addStudent of data service StudentDataService for params {Name=sunil, Age=40}`.
- An array param is written as `{a,b}`, or as one `item` element per item when an item contains a comma.

    ```xml
    <param name="Names">
        <item>Silva, John</item>
        <item>Perera, Jane</item>
    </param>
    ```

#### Mocked responses

- **Payload**: The `payload` element contains the XML that the operation returns, with a single root element. The payload is returned as it is written, and it is not validated against the result definition of the data service. To return the same response as the data service, use the element names of its result and the namespace of the data service (`http://ws.wso2.org/dataservice` by default).
- **Error**: The `error` element contains an error message. The operation fails with a data service fault with this message, and the fault sequence of the artifact is executed. In the fault sequence, the `ERROR_MESSAGE` property contains the general message of a data service fault (`DataService exception occurred while accessing the dataservice to do the operation`). The mocked message is part of the stack trace in the `ERROR_DETAIL` property, and it is printed in the server logs. Use the status code or the payload set by the fault sequence in the assertions.
- **Empty**: A mocked operation without a `response` element succeeds without a result. If the operation has `returnRequestStatus="true"`, it returns the `SUCCESSFUL` request status.

A mocked response cannot have both a payload and an error. If a mock service is not valid, the test suite is not deployed, and the result of the test suite shows the reason.

!!! Note
    - If [batch requests]({{base_path}}/learn/examples/data-integration/batch-requesting) are enabled for the data service, mock the operation, not its batch request (for example, mock `addStudent`, not `addStudent_batch_req`). Each entry of a batch call is matched with the mocked responses of the operation.
    - Optional params of `UPDATE` queries can be left out of a call to a mocked operation, but their validators are not applied.

## Update Unit Test Suite

1. Switch to the **Testing** extension from the left side panel of the VS Code to view the **Test Explorer** in which the existing test suites will be listed.
2. Click on the **Diagram** icon which is on the right side of any given unit test suite in order to update it by following the steps similar to its creation process.
   
    <img src="{{base_path}}/assets/img/develop/unit-tests/update-test.png" alt="update test" width="700">

## Run Unit Test Suite

1. Switch to the **Testing** extension from the left side panel of the VS Code to view the **Test Explorer** in which the existing test suites will be listed.
2. Click on the **Run** icon which is on the right side of any given unit test suite in order to run it and get the test results.
   
    <img src="{{base_path}}/assets/img/develop/unit-tests/run-test.png" alt="run test" width="700">

!!! Note
    Additionally, the tests automatically run when executing `mvn clean install`. If you want to run unit tests with your configured server, follow the steps:

    1. Run a separate WSO2 Integrator: MI Instance in unit testing mode. To start the server in unit testing mode, you can pass the argument `-DsynapseTest` as below. If you want to change the synapse testing port, you can pass the `-DsynapseTestPort=<new Port>` argument. Default port is `9008`. It is recommended running on a new MI server without any previously deployed integrations to avoid conflicts.
    
        `sh micro-integrator.sh -DsynapseTest`

    2. Navigate to the integration project location and run the following command.

        `mvn clean install -DtestServerType=remote -DtestServerHost=localhost -DtestServerPort=9008 -P test`

## View unit test coverage

After running unit tests, the framework automatically calculates and displays **line coverage** based on the mediators executed during test execution. The coverage percentage indicates the proportion of mediators in your integration artifacts (APIs, sequences, templates) that were executed at least once during the test run.

When you run unit tests, a coverage summary is displayed in the console output showing:

- **Test Suite Coverage**: Overall coverage percentage for the main artifact being tested
- **Supportive Artifact Coverage**: Individual coverage percentages for any supportive artifacts used (sequences, templates, registry resources)

For a detailed coverage report, review the JSON report generated at `<project-name>/target/unit-test-report.json`. This detailed report provides granular information about which specific mediators were covered and which were not, helping you identify gaps in your test coverage.

!!! Tip
    Aim for high coverage percentages to ensure your integration logic is thoroughly tested. If you notice low coverage for certain artifacts, consider adding additional test cases to exercise untested mediators.

## Generate unit test suite using AI

1. In the **Create New Unit Test** page, give a test suite name, select the artifact type and the artifact to be used for the test suite.
2. Click **Generate Unit Tests with AI** and wait until the AI service responds with the generated test suite and test cases.

    <img src="{{base_path}}/assets/img/develop/unit-tests/generate-test-suite.png" alt="generate test suite" width="700">

!!! Note
    AI services require a signed-in [WSO2 Integrator Copilot]({{base_path}}/develop/mi-for-vscode/wso2-integrator-copilot/overview) account. You will be prompted to sign in if you haven't already.

## Generate Unit Test Case using AI

!!! Note
    Adding a test case using AI, is only available for test suites that have already been created.

1. In the **Update Unit Test** page, click on **Add Test Case**.

    <img src="{{base_path}}/assets/img/develop/unit-tests/add-test-case-ai.png" alt="add test case AI" width="700">

2. Click on **Generate Test Case with AI**. Input fields are not required to be filled.

    <img src="{{base_path}}/assets/img/develop/unit-tests/generate-test-case.png" alt="generate test case" width="700">

3. Fill the **Test Case Description** explaining the test case that needs to be added.

4. Click on **Generate**. Wait for the AI service to respond with the generated test case.

    <img src="{{base_path}}/assets/img/develop/unit-tests/generate-test-case-description.png" alt="generate test case description" width="700">

!!! Note
    The newly generated test will be added to the existing test suite as a new test case.