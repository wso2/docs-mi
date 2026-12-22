# Deploy WSO2 Integrator: MI and Integration Control Plane (ICP) on OpenShift Using Helm

This guide shows how to deploy WSO2 Integrator: MI and the Integration Control Plane (ICP) on an OpenShift cluster with the official WSO2 Helm charts. MI and ICP are exposed with OpenShift Routes, and MI is connected to ICP.

## Before you begin

- Ensure you have an active [WSO2 Subscription](https://wso2.com/subscription). If you don't have a subscription, sign up for a [WSO2 Free Trial Subscription](https://wso2.com/free-trial-subscription).

    !!! Note
        You need an active subscription to use the updated Docker images of WSO2 Integrator: MI with your Helm resources. Otherwise, you can use the community version of the Docker images, which do not include product updates.

- Install [Git](https://git-scm.com/book/en/v2/Getting-Started-Installing-Git), [Docker](https://www.docker.com), [Helm](https://helm.sh/docs/intro/install/) 3, and the [OpenShift CLI (oc)](https://docs.redhat.com/en/documentation/openshift_container_platform/latest/html/cli_tools/openshift-cli-oc).

- Set up an OpenShift cluster and log in with `oc login`. You do not need an extra Ingress controller: the Helm charts create OpenShift Routes, which use the cluster's built-in router.

- Have a container registry that the cluster can pull images from, such as the OpenShift internal registry.

## Step 1 - Get the Helm resources

You can find the official WSO2 Integrator: MI Helm charts repository at: <a target="_blank" href="https://github.com/wso2/helm-mi">https://github.com/wso2/helm-mi</a>

1. Open a terminal and go to the location where you want to save the local copy.

2. Clone the repository and check out the branch for your MI version:

    ```bash
    git clone https://github.com/wso2/helm-mi.git
    cd helm-mi
    git checkout 4.7.x
    ```

    !!! note
        The `4.7.x` branch includes Helm resources that are compatible with WSO2 Integrator: MI 4.7.0 and ICP 2.1.0.

Let's refer to the root folder of the cloned repository as `<HELM_HOME>` throughout this guide.

## Step 2 - Prepare the Docker images

By default, OpenShift runs each pod with the `restricted-v2` Security Context Constraint (SCC). It assigns a random, non-root user ID that belongs to the root group (GID 0). The WSO2 images run as user `10802`, and many of their files belong to group `wso2`. A random user ID cannot write to these files, so WSO2 Integrator: MI fails at startup with `Permission denied`.

Choose one of the following options.

| Option | What you do | When to use |
|---|---|---|
| **A. Allow user 10802** | Use the image as it is. A cluster administrator grants the `nonroot-v2` SCC to the namespace's service account. | Simplest. You have cluster-admin rights, or your administrator allows `nonroot-v2`. |
| **B. Make the image work with any user ID** | Add one layer to the image, so that the root group owns all files. Pods run with the default `restricted-v2` SCC. | You cannot change SCCs, or your policy requires `restricted-v2`. |

### Build the integration image

Build the Docker image of your integration project as usual, for example, with the [MI for VS Code extension]({{base_path}}/develop/generate-docker-image/). Build it for the CPU architecture of your cluster nodes (usually `linux/amd64`).

If you chose option A, this image is ready to use.

### Option B - Add the OpenShift layer

!!! warning
    Do not add these lines to the `Dockerfile` of your integration project. The build adds its own configuration files **after** the lines in that `Dockerfile`, so those files would still belong to group `wso2`.

Create a separate `Dockerfile` that starts from the image you built, and build a new image from it:

```Docker
FROM <YOUR_INTEGRATION_IMAGE>:<TAG>

USER root
RUN chgrp -R 0 /home/wso2carbon && chmod -R g=u /home/wso2carbon
USER 10802
```

For the Integration Control Plane, use the same approach:

```Docker
FROM wso2/wso2-integration-control-plane:2.1.0-alpine

USER root
RUN chgrp -R 0 /home/wso2carbon && chmod -R g=u /home/wso2carbon
USER 10802
```

Push the images to a registry that the cluster can pull from. For an example with the OpenShift internal registry, see the [Red Hat OpenShift section of the MI Helm chart examples](https://github.com/wso2/helm-mi/blob/main/mi/EXAMPLES.md#red-hat-openshift).

!!! tip
    Use a new tag for every build. The charts use `pullPolicy: IfNotPresent`, so a reused tag can leave nodes running the old image.

## Step 3 - Deploy MI and ICP

### Prepare the namespace and host names

1. Create the namespace:

    ```bash
    oc get namespace <NAMESPACE> || oc create namespace <NAMESPACE>
    ```

2. If you chose option A, grant the `nonroot-v2` SCC to the default service account of the namespace. This needs cluster-admin rights.

    ```bash
    oc adm policy add-scc-to-user nonroot-v2 -z default -n <NAMESPACE>
    ```

3. Choose host names for MI and ICP. The host names must resolve to the OpenShift router. The simplest choice is a name under the cluster's apps domain. To find it, run:

    ```bash
    oc get ingresses.config/cluster -o jsonpath='{.spec.domain}'
    ```

    For example, if the domain is `apps.mycluster.example.com`, use `mi.apps.mycluster.example.com` for MI and `icp.apps.mycluster.example.com` for ICP.

### OpenShift settings for the charts

Both charts need the following settings on OpenShift:

| Value | Setting | Why |
|---|---|---|
| `wso2.openshift.enabled` | `true` | Creates OpenShift Routes. |
| `wso2.gatewayAPI.enabled` | `false` | The charts use the Gateway API by default. OpenShift Routes are used instead. |
| `wso2.deployment.securityContext.apparmor` | `false` | OpenShift nodes use SELinux, not AppArmor. If AppArmor is on, OpenShift rejects the pods. |
| `wso2.deployment.securityContext.enableRunAsUser` | `false` for option B. Keep the default (`true`) for option A. | With option B, OpenShift assigns the user ID. |
| `wso2.deployment.securityContext.enableRunAsGroup` (MI only) | `false` for option B. Keep the default (`true`) for option A. | Same as above. |
| `wso2.deployment.hostname` | Your host name | Used as the host of the Routes. |
| `containerRegistry`, `wso2.deployment.image.repository`, `wso2.deployment.image.tag` | Your image | The image is `<containerRegistry>/<repository>:<tag>`. |

The Routes use `reencrypt` TLS termination, so the router verifies the certificate of the pod. This is the only supported termination. The MI chart includes the CA of the default MI 4.7.0 certificate. If your image uses your own keystore, see [Use your own MI keystore](#use-your-own-mi-keystore).

The commands below are for option B. For option A, leave out the `enableRunAsUser` and `enableRunAsGroup` lines.

### Deploy ICP

Run the following command from `<HELM_HOME>`:

```bash
helm install <ICP_RELEASE_NAME> icp -n <NAMESPACE> \
  --set containerRegistry="<REGISTRY>" \
  --set wso2.deployment.image.repository="<ICP_REPOSITORY>" \
  --set wso2.deployment.image.tag="<ICP_TAG>" \
  --set wso2.openshift.enabled=true \
  --set wso2.gatewayAPI.enabled=false \
  --set wso2.deployment.hostname="<ICP_HOSTNAME>" \
  --set wso2.deployment.securityContext.apparmor=false \
  --set wso2.deployment.securityContext.enableRunAsUser=false \
  --set-string wso2.config.frontendJwtHMACSecret="$(openssl rand -hex 24)"
```

`frontendJwtHMACSecret` is the key that ICP uses to sign login tokens. If it is not set, every login fails with `Error generating JWT token`.

!!! note
    On later `helm upgrade` commands, add `--reuse-values` and leave out the `frontendJwtHMACSecret` line. If you set this line again, ICP gets a new key and users must log in again. If you leave out `--reuse-values`, the key is empty and every login fails.

### Register MI in ICP

Before you deploy MI, register it in ICP:

1. Open `https://<ICP_HOSTNAME>/` and sign in. The default user name and password are `admin` and `admin`. Change them for production use.
2. Create a project.
3. In the project, create an integration of type MI.
4. Generate the secret for the environment you deploy to (for example, `dev`), and copy the generated configuration. It has the `environment`, `project`, `integration`, and `secret` values that you use in the next step. For details, see [Connect an MI-based Integration to ICP]({{base_path}}/install-and-setup/install/connecting-an-integration-to-icp/).

### Deploy MI

Run the following command from `<HELM_HOME>`:

```bash
helm install <MI_RELEASE_NAME> mi -n <NAMESPACE> \
  --set containerRegistry="<REGISTRY>" \
  --set wso2.deployment.image.repository="<MI_REPOSITORY>" \
  --set wso2.deployment.image.tag="<MI_TAG>" \
  --set wso2.openshift.enabled=true \
  --set wso2.gatewayAPI.enabled=false \
  --set wso2.deployment.hostname="<MI_HOSTNAME>" \
  --set wso2.deployment.securityContext.apparmor=false \
  --set wso2.deployment.securityContext.enableRunAsUser=false \
  --set wso2.deployment.securityContext.enableRunAsGroup=false \
  --set wso2.config.icp.enabled=true \
  --set wso2.config.icp.environment="<ICP_ENVIRONMENT>" \
  --set wso2.config.icp.project="<ICP_PROJECT>" \
  --set wso2.config.icp.integration="<ICP_INTEGRATION>" \
  --set-string wso2.config.icp.secret="<ICP_SECRET>" \
  --set wso2.config.icp.icpUrl="https://cloud-<ICP_RELEASE_NAME>:9445" \
  --set wso2.config.icp.sslVerify=false \
  --set 'wso2.config.icp.managementUrl=https://$env{POD_IP}:9164'
```

- `<ICP_ENVIRONMENT>`, `<ICP_PROJECT>`, `<ICP_INTEGRATION>`, and `<ICP_SECRET>` are the `environment`, `project`, `integration`, and `secret` values from the configuration that ICP generated. Use the project and integration handles, not their display names.
- `icpUrl` is the ICP Service inside the cluster. Its name is `cloud-<ICP_RELEASE_NAME>`.
- `sslVerify=false` is needed because the default ICP certificate is issued to `localhost`, so MI cannot verify it by host name. For production, use an ICP certificate that is valid for the ICP Service name, and set `sslVerify` to `true`. The ICP Helm chart cannot set this certificate yet, so you must add it to the ICP image or deployment yourself. If a private CA issued that certificate, MI must also trust the CA. Create a secret with the CA certificate in the `ca.crt` key **before** you run `helm install`, and add `--set wso2.config.icp.caCertSecretName=<SECRET_NAME>`:

    ```bash
    oc create secret generic <SECRET_NAME> --from-file=ca.crt=<PATH_TO_ICP_CA_CERT> -n <NAMESPACE>
    ```

- `managementUrl` is the address that ICP uses to call each MI pod. Keep `$env{POD_IP}` as it is, inside single quotes: MI fills in the pod IP at startup.

!!! Tip
    - You can use an image digest instead of a tag: `--set wso2.deployment.image.digest=<digest>`.
    - For all configurable options, see [Configure Helm charts for WSO2 Integrator: MI]({{base_path}}/install-and-setup/setup/deployment/configuring-helm-charts/).

### Use your own MI keystore

If your image uses your own keystore, the router must trust your MI certificate. Otherwise, the MI Routes return `503`. Give the CA in one of these ways:

- Add `--set-file wso2.openshift.route.tls.destinationCACertificate=<PATH_TO_MI_CA_CERT>` to the `helm install` command.
- If you use `wso2.deployment.JKSSecretName`, add a `ca.crt` key to that secret. Create the secret **before** you run `helm install`.

## Step 4 - Verify and test the deployment

It may take up to 1 minute for all pods to reach the `Running` state.

1. Check the pods:

    ```bash
    oc get pods -n <NAMESPACE>
    ```

    Example output:

    ```
    NAME                         READY   STATUS    RESTARTS   AGE
    cloud-icp-5c6d9dcbb5-wqc8j   1/1     Running   0          7m28s
    cloud-mi-b7ffb76b9-882vx     1/1     Running   0          5m37s
    ```

2. Check the Routes:

    ```bash
    oc get route -n <NAMESPACE>
    ```

    Example output:

    ```
    NAME                  HOST/PORT                        PATH          SERVICES    PORT                 TERMINATION          WILDCARD
    cloud-icp             icp.apps.mycluster.example.com   /             cloud-icp   9446                 reencrypt/Redirect   None
    cloud-mi              mi.apps.mycluster.example.com    /             cloud-mi    pass-through-https   reencrypt/Redirect   None
    cloud-mi-management   mi.apps.mycluster.example.com    /management   cloud-mi    management           reencrypt/Redirect   None
    ```

3. Invoke the integration:

    ```bash
    curl https://<MI_HOSTNAME>/<API_CONTEXT>/<RESOURCE>
    ```

4. Open `https://<ICP_HOSTNAME>/` and sign in. Open your project and integration. The MI pod is listed as a runtime with the status `RUNNING`, together with its deployed artifacts.

!!! note
    The `cloud-mi-management` Route makes the MI management API reachable from outside the cluster. If you do not need it, restrict or remove that Route.

## Troubleshooting

| What you see | Cause | Fix |
|---|---|---|
| `helm install` fails with `namespaces "envoy-gateway" not found` | The Gateway API is on (chart default). | Set `wso2.gatewayAPI.enabled=false` and `wso2.openshift.enabled=true`. |
| Many pods are created and fail. Events show `Cannot enforce AppArmor: AppArmor is not enabled on the host`. | AppArmor is on. | Set `wso2.deployment.securityContext.apparmor=false`. |
| The MI pod restarts with `Permission denied` (for example, on `conf/axis2/axis2.xml`). | The pod runs with a random user ID, but the image files belong to group `wso2`. | Use option A or option B in [Step 2](#step-2-prepare-the-docker-images). |
| The MI Routes return `503`. | The router does not trust the MI certificate. | See [Use your own MI keystore](#use-your-own-mi-keystore). |
| ICP login fails with `Error generating JWT token`. | `wso2.config.frontendJwtHMACSecret` is empty. | Set it (see [Deploy ICP](#deploy-icp)). |
| MI does not appear in ICP. | Wrong ICP secret, project, integration or environment. | Check the `wso2.config.icp` values and the MI pod logs. |
| The pod shows `ImagePullBackOff`. | Wrong registry, repository or tag. | Check `containerRegistry`, `wso2.deployment.image.repository` and `wso2.deployment.image.tag`. |
