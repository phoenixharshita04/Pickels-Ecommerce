param (
    [Parameter(Mandatory=$true)]
    [string]$ProjectID,

    [Parameter(Mandatory=$false)]
    [string]$Region = "us-central1",

    [Parameter(Mandatory=$false)]
    [string]$RepoName = "pickles-repo",

    [Parameter(Mandatory=$false)]
    [string]$JwtSecret = "super_secret_jwt_key_12345"
)

$ErrorActionPreference = "Stop"

Write-Host "🚀 Starting GCP Deployment for Shanti Pickles & Foods" -ForegroundColor Cyan

# 1. Verification
Write-Host "🔍 Checking gcloud installation..." -ForegroundColor Gray
if (-not (Get-Command gcloud -ErrorAction SilentlyContinue)) {
    Write-Error "gcloud CLI is not found. Please install Google Cloud SDK and add it to your PATH."
}

# Ensure correct project is set
Write-Host "🎯 Setting gcloud project to $ProjectID..." -ForegroundColor Gray
gcloud config set project $ProjectID

# 2. Configure Docker authentication
Write-Host "🔐 Configuring docker auth for GCP..." -ForegroundColor Gray
gcloud auth configure-docker "$Region-docker.pkg.dev" --quiet

# 3. Create Artifact Registry Repository if not exists
Write-Host "📦 Ensuring Artifact Registry Repository exists..." -ForegroundColor Gray
$repoExists = gcloud artifacts repositories list --regions=$Region --filter="name:projects/$ProjectID/locations/$Region/repositories/$RepoName" --format="value(name)"
if (-not $repoExists) {
    Write-Host "Creating repository $RepoName..." -ForegroundColor Yellow
    gcloud artifacts repositories create $RepoName --repository-format=docker --location=$Region --description="Docker repository for Shanti Pickles"
} else {
    Write-Host "Repository $RepoName already exists." -ForegroundColor Green
}

# Image Paths
$BackendImage = "$Region-docker.pkg.dev/$ProjectID/$RepoName/pickles-backend:latest"
$FrontendImage = "$Region-docker.pkg.dev/$ProjectID/$RepoName/pickles-frontend:latest"

# 4. Build & Push Backend
Write-Host "🏗️ Building Backend Docker image..." -ForegroundColor Cyan
docker build -t $BackendImage ./server

Write-Host "📤 Pushing Backend image to Artifact Registry..." -ForegroundColor Cyan
docker push $BackendImage

# 5. Build & Push Frontend
Write-Host "🏗️ Building Frontend Docker image..." -ForegroundColor Cyan
docker build -t $FrontendImage ./web

Write-Host "📤 Pushing Frontend image to Artifact Registry..." -ForegroundColor Cyan
docker push $FrontendImage

# 6. Deploy Backend to Cloud Run
Write-Host "🚀 Deploying Backend API to Cloud Run..." -ForegroundColor Cyan
gcloud run deploy pickles-backend `
    --image=$BackendImage `
    --region=$Region `
    --platform=managed `
    --allow-unauthenticated `
    --set-env-vars="NODE_ENV=production,JWT_SECRET=$JwtSecret"

# Get backend URL
Write-Host "🔗 Fetching Backend Service URL..." -ForegroundColor Gray
$BackendUrl = gcloud run services describe pickles-backend --platform=managed --region=$Region --format="value(status.url)"
Write-Host "Backend URL: $BackendUrl" -ForegroundColor Green

# 7. Deploy Frontend to Cloud Run
Write-Host "🚀 Deploying Frontend Web App to Cloud Run..." -ForegroundColor Cyan
gcloud run deploy pickles-frontend `
    --image=$FrontendImage `
    --region=$Region `
    --platform=managed `
    --allow-unauthenticated `
    --set-env-vars="BACKEND_URL=$BackendUrl"

# Get frontend URL
$FrontendUrl = gcloud run services describe pickles-frontend --platform=managed --region=$Region --format="value(status.url)"

Write-Host "`n🎉 Deployment Completed Successfully!" -ForegroundColor Green
Write-Host "──────────────────────────────────────────────────────" -ForegroundColor Gray
Write-Host "Frontend URL: $FrontendUrl" -ForegroundColor Green
Write-Host "Backend URL:  $BackendUrl" -ForegroundColor Green
Write-Host "──────────────────────────────────────────────────────" -ForegroundColor Gray
