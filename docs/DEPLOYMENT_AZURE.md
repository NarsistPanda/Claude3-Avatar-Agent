# Azure Cloud Deployment Guide

## Table of Contents

1. [Overview](#overview)
2. [Prerequisites](#prerequisites)
3. [Architecture on Azure](#architecture-on-azure)
4. [Deployment Steps](#deployment-steps)
5. [Azure Services Configuration](#azure-services-configuration)
6. [Scaling & High Availability](#scaling--high-availability)
7. [Monitoring & Diagnostics](#monitoring--diagnostics)
8. [Cost Optimization](#cost-optimization)
9. [Security & Compliance](#security--compliance)

---

## Overview

This guide covers deploying the n8n AI Agent with Azure Avatar TTS on Microsoft Azure cloud infrastructure, leveraging Azure's managed services for scalability, reliability, and security.

### Deployment Options

1. **Azure Container Instances (ACI)** - Simple, serverless containers
2. **Azure Kubernetes Service (AKS)** - Full orchestration (recommended for production)
3. **Azure App Service** - PaaS deployment
4. **Azure Container Apps** - Serverless containers with auto-scaling

This guide focuses on **AKS deployment** for production workloads.

---

## Prerequisites

### Required Tools

1. **Azure CLI**
   ```bash
   curl -sL https://aka.ms/InstallAzureCLIDeb | sudo bash
   az --version
   ```

2. **kubectl**
   ```bash
   az aks install-cli
   kubectl version --client
   ```

3. **Helm** (optional, for advanced deployments)
   ```bash
   curl https://raw.githubusercontent.com/helm/helm/main/scripts/get-helm-3 | bash
   helm version
   ```

4. **Docker**
   ```bash
   curl -fsSL https://get.docker.com -o get-docker.sh
   sudo sh get-docker.sh
   ```

### Azure Subscription

- Active Azure subscription
- Appropriate permissions (Contributor or Owner role)
- Resource quota for:
  - Container Instances or AKS
  - Azure Container Registry
  - Azure Cognitive Services
  - Azure Storage
  - Azure Virtual Network

---

## Architecture on Azure

```
                    ┌─────────────────────────────────┐
                    │     Azure Front Door / CDN      │
                    │    (Global Load Balancing)      │
                    └────────────┬────────────────────┘
                                 │
                    ┌────────────┴────────────────────┐
                    │    Application Gateway + WAF    │
                    │      (Regional LB + Security)   │
                    └────────────┬────────────────────┘
                                 │
        ┌────────────────────────┼────────────────────────┐
        │      Azure Kubernetes Service (AKS)             │
        │                                                  │
        │  ┌──────────────┐  ┌──────────────┐            │
        │  │  Agent App   │  │  Agent App   │ (Replicas) │
        │  │  Container   │  │  Container   │            │
        │  └──────┬───────┘  └──────┬───────┘            │
        │         │                  │                    │
        │  ┌──────┴──────────────────┴───────┐           │
        │  │      Internal Load Balancer      │           │
        │  └──────┬───────────────────────────┘           │
        │         │                                        │
        │  ┌──────┴─────┬──────────┬──────────┐          │
        │  │            │          │          │          │
        │  ▼            ▼          ▼          ▼          │
        │ ChromaDB  Outlook MCP SharePoint OneDrive     │
        │  Pod       Pod        Pod        Pod           │
        └──────────────────────────────────────────────────┘
                    │          │          │
        ┌───────────┴──────────┴──────────┴───────────┐
        │          Azure Managed Services              │
        │                                              │
        │  - Azure Cognitive Services (Speech/Avatar) │
        │  - Azure Storage (Persistent Volumes)       │
        │  - Azure Key Vault (Secrets)                │
        │  - Azure Monitor (Logging/Metrics)          │
        │  - Azure SQL / Cosmos DB (optional)         │
        └──────────────────────────────────────────────┘
```

---

## Deployment Steps

### Step 1: Setup Azure Resources

#### 1.1 Login to Azure

```bash
# Login
az login

# Set subscription
az account set --subscription "Your-Subscription-Name"

# Verify
az account show
```

#### 1.2 Create Resource Group

```bash
# Define variables
RESOURCE_GROUP="rg-ai-avatar-agent"
LOCATION="eastus"

# Create resource group
az group create \
  --name $RESOURCE_GROUP \
  --location $LOCATION
```

#### 1.3 Create Azure Container Registry (ACR)

```bash
ACR_NAME="craiavataragent"  # Must be globally unique

az acr create \
  --resource-group $RESOURCE_GROUP \
  --name $ACR_NAME \
  --sku Standard \
  --location $LOCATION

# Enable admin access (for development)
az acr update -n $ACR_NAME --admin-enabled true

# Get credentials
az acr credential show --name $ACR_NAME
```

### Step 2: Build and Push Docker Images

```bash
# Login to ACR
az acr login --name $ACR_NAME

# Build and push main app
docker build -t $ACR_NAME.azurecr.io/agent-app:latest .
docker push $ACR_NAME.azurecr.io/agent-app:latest

# Build and push MCP servers
cd docker/mcp-servers

docker build -f Dockerfile.outlook -t $ACR_NAME.azurecr.io/outlook-mcp:latest .
docker push $ACR_NAME.azurecr.io/outlook-mcp:latest

docker build -f Dockerfile.sharepoint -t $ACR_NAME.azurecr.io/sharepoint-mcp:latest .
docker push $ACR_NAME.azurecr.io/sharepoint-mcp:latest

docker build -f Dockerfile.onedrive -t $ACR_NAME.azurecr.io/onedrive-mcp:latest .
docker push $ACR_NAME.azurecr.io/onedrive-mcp:latest

cd ../..

# Verify images
az acr repository list --name $ACR_NAME --output table
```

### Step 3: Create Azure Kubernetes Service (AKS)

```bash
AKS_NAME="aks-ai-avatar-agent"
NODE_COUNT=3
NODE_SIZE="Standard_D4s_v3"  # 4 vCPU, 16 GB RAM

# Create AKS cluster
az aks create \
  --resource-group $RESOURCE_GROUP \
  --name $AKS_NAME \
  --node-count $NODE_COUNT \
  --node-vm-size $NODE_SIZE \
  --enable-managed-identity \
  --attach-acr $ACR_NAME \
  --enable-addons monitoring \
  --network-plugin azure \
  --generate-ssh-keys \
  --location $LOCATION

# Get credentials
az aks get-credentials \
  --resource-group $RESOURCE_GROUP \
  --name $AKS_NAME

# Verify connection
kubectl get nodes
```

### Step 4: Setup Azure Storage for Persistent Volumes

```bash
STORAGE_ACCOUNT="staiavataragent"  # Must be globally unique

# Create storage account
az storage account create \
  --resource-group $RESOURCE_GROUP \
  --name $STORAGE_ACCOUNT \
  --location $LOCATION \
  --sku Standard_LRS

# Create file shares for persistent data
STORAGE_KEY=$(az storage account keys list \
  --resource-group $RESOURCE_GROUP \
  --account-name $STORAGE_ACCOUNT \
  --query "[0].value" -o tsv)

az storage share create \
  --name chromadb-data \
  --account-name $STORAGE_ACCOUNT \
  --account-key $STORAGE_KEY

az storage share create \
  --name n8n-data \
  --account-name $STORAGE_ACCOUNT \
  --account-key $STORAGE_KEY
```

### Step 5: Create Azure Key Vault for Secrets

```bash
KEY_VAULT_NAME="kv-ai-avatar-agent"  # Must be globally unique

# Create Key Vault
az keyvault create \
  --name $KEY_VAULT_NAME \
  --resource-group $RESOURCE_GROUP \
  --location $LOCATION

# Add secrets
az keyvault secret set --vault-name $KEY_VAULT_NAME --name "AZURE-SPEECH-KEY" --value "your-key"
az keyvault secret set --vault-name $KEY_VAULT_NAME --name "OPENAI-API-KEY" --value "your-key"
az keyvault secret set --vault-name $KEY_VAULT_NAME --name "MICROSOFT-CLIENT-SECRET" --value "your-secret"

# Enable AKS to access Key Vault
# (Using Azure AD Pod Identity or Workload Identity - recommended)
```

### Step 6: Deploy to AKS

#### 6.1 Create Kubernetes Namespace

```bash
kubectl create namespace ai-avatar-agent
kubectl config set-context --current --namespace=ai-avatar-agent
```

#### 6.2 Create Kubernetes Secrets

Create `k8s-secrets.yaml`:
```yaml
apiVersion: v1
kind: Secret
metadata:
  name: agent-secrets
  namespace: ai-avatar-agent
type: Opaque
stringData:
  AZURE_SPEECH_KEY: "your-azure-speech-key"
  AZURE_SPEECH_REGION: "eastus"
  OPENAI_API_KEY: "your-openai-key"
  MICROSOFT_CLIENT_ID: "your-client-id"
  MICROSOFT_CLIENT_SECRET: "your-client-secret"
  MICROSOFT_TENANT_ID: "your-tenant-id"
```

Apply:
```bash
kubectl apply -f k8s-secrets.yaml
```

#### 6.3 Create Persistent Volume Claims

Create `k8s-pvc.yaml`:
```yaml
apiVersion: v1
kind: PersistentVolumeClaim
metadata:
  name: chromadb-pvc
  namespace: ai-avatar-agent
spec:
  accessModes:
    - ReadWriteOnce
  storageClassName: default
  resources:
    requests:
      storage: 50Gi
---
apiVersion: v1
kind: PersistentVolumeClaim
metadata:
  name: n8n-pvc
  namespace: ai-avatar-agent
spec:
  accessModes:
    - ReadWriteOnce
  storageClassName: default
  resources:
    requests:
      storage: 20Gi
```

Apply:
```bash
kubectl apply -f k8s-pvc.yaml
```

#### 6.4 Deploy Applications

Create `k8s-deployment.yaml`:
```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: agent-app
  namespace: ai-avatar-agent
spec:
  replicas: 3
  selector:
    matchLabels:
      app: agent-app
  template:
    metadata:
      labels:
        app: agent-app
    spec:
      containers:
      - name: agent-app
        image: craiavataragent.azurecr.io/agent-app:latest
        ports:
        - containerPort: 3000
        env:
        - name: PORT
          value: "3000"
        - name: NODE_ENV
          value: "production"
        - name: CHROMA_HOST
          value: "chromadb-service"
        - name: CHROMA_PORT
          value: "8000"
        envFrom:
        - secretRef:
            name: agent-secrets
        resources:
          requests:
            memory: "2Gi"
            cpu: "1000m"
          limits:
            memory: "4Gi"
            cpu: "2000m"
        livenessProbe:
          httpGet:
            path: /health
            port: 3000
          initialDelaySeconds: 30
          periodSeconds: 10
        readinessProbe:
          httpGet:
            path: /health
            port: 3000
          initialDelaySeconds: 10
          periodSeconds: 5
---
apiVersion: v1
kind: Service
metadata:
  name: agent-app-service
  namespace: ai-avatar-agent
spec:
  type: LoadBalancer
  selector:
    app: agent-app
  ports:
  - protocol: TCP
    port: 80
    targetPort: 3000
---
apiVersion: apps/v1
kind: Deployment
metadata:
  name: chromadb
  namespace: ai-avatar-agent
spec:
  replicas: 1
  selector:
    matchLabels:
      app: chromadb
  template:
    metadata:
      labels:
        app: chromadb
    spec:
      containers:
      - name: chromadb
        image: chromadb/chroma:latest
        ports:
        - containerPort: 8000
        env:
        - name: IS_PERSISTENT
          value: "TRUE"
        volumeMounts:
        - name: chromadb-storage
          mountPath: /chroma/chroma
        resources:
          requests:
            memory: "2Gi"
            cpu: "500m"
          limits:
            memory: "4Gi"
            cpu: "1000m"
      volumes:
      - name: chromadb-storage
        persistentVolumeClaim:
          claimName: chromadb-pvc
---
apiVersion: v1
kind: Service
metadata:
  name: chromadb-service
  namespace: ai-avatar-agent
spec:
  selector:
    app: chromadb
  ports:
  - protocol: TCP
    port: 8000
    targetPort: 8000
---
apiVersion: apps/v1
kind: Deployment
metadata:
  name: outlook-mcp
  namespace: ai-avatar-agent
spec:
  replicas: 2
  selector:
    matchLabels:
      app: outlook-mcp
  template:
    metadata:
      labels:
        app: outlook-mcp
    spec:
      containers:
      - name: outlook-mcp
        image: craiavataragent.azurecr.io/outlook-mcp:latest
        ports:
        - containerPort: 8001
        envFrom:
        - secretRef:
            name: agent-secrets
        resources:
          requests:
            memory: "512Mi"
            cpu: "250m"
          limits:
            memory: "1Gi"
            cpu: "500m"
---
apiVersion: v1
kind: Service
metadata:
  name: outlook-mcp-service
  namespace: ai-avatar-agent
spec:
  selector:
    app: outlook-mcp
  ports:
  - protocol: TCP
    port: 8001
    targetPort: 8001
```

Apply:
```bash
kubectl apply -f k8s-deployment.yaml
```

#### 6.5 Verify Deployment

```bash
# Check pods
kubectl get pods -n ai-avatar-agent

# Check services
kubectl get services -n ai-avatar-agent

# Get external IP
kubectl get service agent-app-service -n ai-avatar-agent

# Check logs
kubectl logs -f deployment/agent-app -n ai-avatar-agent
```

---

## Azure Services Configuration

### Azure Cognitive Services (Speech)

```bash
SPEECH_SERVICE_NAME="cog-speech-ai-avatar"

# Create Cognitive Services account
az cognitiveservices account create \
  --name $SPEECH_SERVICE_NAME \
  --resource-group $RESOURCE_GROUP \
  --kind SpeechServices \
  --sku S0 \
  --location $LOCATION

# Get keys
az cognitiveservices account keys list \
  --name $SPEECH_SERVICE_NAME \
  --resource-group $RESOURCE_GROUP
```

### Azure Application Insights

```bash
# Create Application Insights
az monitor app-insights component create \
  --app ai-avatar-agent-insights \
  --location $LOCATION \
  --resource-group $RESOURCE_GROUP

# Get instrumentation key
az monitor app-insights component show \
  --app ai-avatar-agent-insights \
  --resource-group $RESOURCE_GROUP \
  --query instrumentationKey -o tsv
```

### Azure Front Door (CDN & Global LB)

```bash
FRONTDOOR_NAME="fd-ai-avatar-agent"

# Create Front Door profile
az afd profile create \
  --profile-name $FRONTDOOR_NAME \
  --resource-group $RESOURCE_GROUP \
  --sku Premium_AzureFrontDoor

# Add endpoint (use AKS service IP)
# Configure via Azure Portal for advanced settings
```

---

## Scaling & High Availability

### Horizontal Pod Autoscaler (HPA)

```yaml
apiVersion: autoscaling/v2
kind: HorizontalPodAutoscaler
metadata:
  name: agent-app-hpa
  namespace: ai-avatar-agent
spec:
  scaleTargetRef:
    apiVersion: apps/v1
    kind: Deployment
    name: agent-app
  minReplicas: 3
  maxReplicas: 10
  metrics:
  - type: Resource
    resource:
      name: cpu
      target:
        type: Utilization
        averageUtilization: 70
  - type: Resource
    resource:
      name: memory
      target:
        type: Utilization
        averageUtilization: 80
```

Apply:
```bash
kubectl apply -f hpa.yaml
```

### Cluster Autoscaler

```bash
# Enable cluster autoscaler
az aks update \
  --resource-group $RESOURCE_GROUP \
  --name $AKS_NAME \
  --enable-cluster-autoscaler \
  --min-count 3 \
  --max-count 10
```

### Availability Zones

```bash
# Create AKS with availability zones
az aks create \
  --resource-group $RESOURCE_GROUP \
  --name $AKS_NAME \
  --zones 1 2 3 \
  --node-count 3 \
  --enable-managed-identity \
  --attach-acr $ACR_NAME
```

---

## Monitoring & Diagnostics

### Azure Monitor Integration

```bash
# Enable container insights
az aks enable-addons \
  --resource-group $RESOURCE_GROUP \
  --name $AKS_NAME \
  --addons monitoring
```

### Log Analytics Queries

```kusto
// View application logs
ContainerLog
| where ContainerName == "agent-app"
| order by TimeGenerated desc
| take 100

// CPU usage
Perf
| where ObjectName == "K8SContainer"
| where CounterName == "cpuUsageNanoCores"
| summarize avg(CounterValue) by bin(TimeGenerated, 5m), InstanceName
```

### Alerts

Create alert for high CPU:
```bash
az monitor metrics alert create \
  --name "High CPU Alert" \
  --resource-group $RESOURCE_GROUP \
  --scopes $(az aks show -g $RESOURCE_GROUP -n $AKS_NAME --query id -o tsv) \
  --condition "avg Percentage CPU > 80" \
  --window-size 5m \
  --evaluation-frequency 1m
```

---

## Cost Optimization

### Estimated Monthly Costs (USD)

| Service | Configuration | Estimated Cost |
|---------|--------------|----------------|
| AKS (3 nodes) | Standard_D4s_v3 | ~$420 |
| Azure Storage | 100 GB | ~$5 |
| Cognitive Services | Speech S0 | ~$1/hour used |
| Application Gateway | v2 WAF | ~$270 |
| Container Registry | Standard | ~$20 |
| **Total** | | **~$715 + usage** |

### Cost Saving Tips

1. **Use Azure Reserved Instances** - Save up to 72%
2. **Auto-shutdown** - Schedule dev/test environments
3. **Right-size VMs** - Monitor and adjust
4. **Use spot instances** - For non-critical workloads
5. **Enable autoscaling** - Scale down during low usage
6. **Review unused resources** - Delete regularly

```bash
# Check costs
az consumption usage list --start-date 2024-01-01 --end-date 2024-01-31
```

---

## Security & Compliance

### Network Security

```bash
# Create Network Security Group
az network nsg create \
  --resource-group $RESOURCE_GROUP \
  --name nsg-aks

# Add rules
az network nsg rule create \
  --resource-group $RESOURCE_GROUP \
  --nsg-name nsg-aks \
  --name AllowHTTPS \
  --priority 100 \
  --direction Inbound \
  --access Allow \
  --protocol Tcp \
  --destination-port-ranges 443
```

### Azure Policy

```bash
# Assign policy (e.g., require HTTPS)
az policy assignment create \
  --name "Require HTTPS" \
  --scope $(az group show -n $RESOURCE_GROUP --query id -o tsv) \
  --policy "/providers/Microsoft.Authorization/policyDefinitions/..."
```

### Managed Identity

```bash
# Enable managed identity for AKS
az aks update \
  --resource-group $RESOURCE_GROUP \
  --name $AKS_NAME \
  --enable-managed-identity
```

---

## Disaster Recovery

### Backup Strategy

```bash
# Backup AKS configuration
az aks show --resource-group $RESOURCE_GROUP --name $AKS_NAME > aks-config-backup.json

# Backup Kubernetes resources
kubectl get all --all-namespaces -o yaml > k8s-resources-backup.yaml
```

### Multi-Region Deployment

Deploy to secondary region:
```bash
SECONDARY_LOCATION="westus"

# Replicate resources in secondary region
az group create --name rg-ai-avatar-agent-dr --location $SECONDARY_LOCATION

# Setup Traffic Manager for failover
az network traffic-manager profile create \
  --name tm-ai-avatar-agent \
  --resource-group $RESOURCE_GROUP \
  --routing-method Priority
```

---

## Appendix

### Useful Azure CLI Commands

```bash
# Get AKS credentials
az aks get-credentials --resource-group $RESOURCE_GROUP --name $AKS_NAME

# Scale deployment
kubectl scale deployment agent-app --replicas=5 -n ai-avatar-agent

# Update image
kubectl set image deployment/agent-app agent-app=craiavataragent.azurecr.io/agent-app:v2 -n ai-avatar-agent

# Rollback deployment
kubectl rollout undo deployment/agent-app -n ai-avatar-agent

# View costs
az consumption usage list
```

### Support Resources

- [Azure Documentation](https://docs.microsoft.com/azure)
- [AKS Best Practices](https://docs.microsoft.com/azure/aks/best-practices)
- [Azure Architecture Center](https://docs.microsoft.com/azure/architecture)
