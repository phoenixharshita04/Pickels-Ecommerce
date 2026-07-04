# Google Cloud Platform (GCP) Deployment Guide

This guide walks you through deploying the Shanti Pickles e-commerce application (Frontend and Backend) to Google Cloud Platform.

## GCP Architecture Overview
- **Frontend:** Containerized Vite + React app served via Nginx. Deployed on **GCP Cloud Run**. Uses dynamic environment variable substitution to route API calls directly to the backend.
- **Backend:** Node.js Express API. Deployed on **GCP Cloud Run**. Relies on environment variables for credentials.
- **Database:** Connects to either **TiDB Cloud** (existing setup) or a **GCP Cloud SQL for MySQL** instance.
- **Artifact Registry:** Hosts Docker container images for deployment.
- **Cloud Build:** Handles continuous integration and continuous deployment (CI/CD) pipelines directly from repository triggers.

---

## 🛠️ Prerequisites & Local Setup

1. **Google Cloud SDK:** Install the [Google Cloud SDK (gcloud CLI)](https://cloud.google.com/sdk/docs/install).
2. **Docker:** Make sure Docker Desktop is installed and running on your machine.
3. **Terraform:** Install [Terraform CLI](https://developer.hashicorp.com/terraform/downloads) if you plan to provision resources using IaC.

### 1. Authenticate with GCP
Open PowerShell or command prompt and log into your Google Account:
```powershell
gcloud auth login
```

### 2. Set Your GCP Project
Configure the CLI to target your specific GCP project:
```powershell
gcloud config set project YOUR_PROJECT_ID
```
*(Replace `YOUR_PROJECT_ID` with your actual GCP Project ID)*

### 3. Enable Required APIs
Enable the necessary GCP API services for Cloud Run, Artifact Registry, Cloud Build, and Cloud SQL:
```powershell
gcloud services enable run.googleapis.com \
                       artifactregistry.googleapis.com \
                       cloudbuild.googleapis.com \
                       sqladmin.googleapis.com
```

---

## 🚀 Option A: Direct Deployment via PowerShell Script

We've provided a PowerShell script ([gcp-deploy.ps1](file:///c:/Users/Robin/OneDrive/Desktop/PICKELS/gcp-deploy.ps1)) that builds Docker containers locally, pushes them to Artifact Registry, and deploys them to Cloud Run.

Run this script from the project root:
```powershell
.\gcp-deploy.ps1 -ProjectID "YOUR_PROJECT_ID" -Region "us-central1"
```

The script will automatically:
1. Configure Docker CLI to authenticate with Google Artifact Registry.
2. Create the container repository `pickles-repo` if it doesn't exist.
3. Build and upload the Backend container.
4. Deploy the Backend and capture its generated Cloud Run URL.
5. Build and upload the Frontend container.
6. Deploy the Frontend, feeding the Backend's URL into its environment variables dynamically.
7. Print out your live URLs!

---

## 🏛️ Option B: Provisioning Infrastructure via Terraform

Terraform scripts are located in the [terraform/](file:///c:/Users/Robin/OneDrive/Desktop/PICKELS/terraform) directory.

### 1. Configure Variables
Create a file named `terraform/terraform.tfvars` to supply your configuration inputs:
```hcl
project_id         = "YOUR_PROJECT_ID"
region             = "us-central1"
repository_id      = "pickles-repo"
backend_jwt_secret = "your_production_jwt_secret_key"
deploy_cloud_sql   = true  # Set to true to create a GCP Cloud SQL database, false to stick with TiDB Cloud
db_password        = "your_strong_db_password"
```

### 2. Initialize and Apply Terraform
Navigate to the terraform directory (manually in terminal) and run:
```powershell
# Initialize providers
terraform init

# Plan changes to verify what will be created
terraform plan

# Apply infrastructure provision
terraform apply
```

### 3. Deploy Containers to Provisioned Infrastructure
After Terraform finishes provisioning, run the [gcp-deploy.ps1](file:///c:/Users/Robin/OneDrive/Desktop/PICKELS/gcp-deploy.ps1) script or configure a Cloud Build trigger. Terraform sets up the Artifact Registry and placeholder Cloud Run resources, which you then overwrite with your actual application image builds.

---

## 🔄 Option C: CI/CD via Cloud Build Triggers

To set up automatic deployments whenever you push to GitHub:

1. Connect your GitHub repository to GCP Cloud Build under **Triggers** in the GCP Console.
2. Select **Cloud Build configuration file (yaml)** as the build configuration.
3. Specify `cloudbuild.yaml` as the path.
4. Add the following User-Defined Substitutions (variables) in the Trigger settings:
   - `_REGION`: E.g. `us-central1`
   - `_REPO`: E.g. `pickles-repo`
   - `_JWT_SECRET`: E.g. `your_secret`
5. Cloud Build will read [cloudbuild.yaml](file:///c:/Users/Robin/OneDrive/Desktop/PICKELS/cloudbuild.yaml) and automatically build and deploy both services sequentially upon every code push.

---

## 💾 Database Migration and Seeding

If you deployed GCP Cloud SQL or need to reset the schema on your production database:
1. Ensure the backend environment has database connection variables populated (`DB_HOST`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`, or `MYSQL_SOCKET` for socket connections).
2. Query the `/api/seed` route on the backend service URL once deployment completes:
   ```
   GET https://<your-pickles-backend-url>/api/seed
   ```
3. This triggers the schema instantiation (`schema.sql`) and populates it with the default initial products/store data (`seed.sql`).

---

## 🧼 Cleanup

To delete all resources created by Terraform, run:
```powershell
terraform destroy
```
*(Warning: This will delete the database instance and all associated data).*
