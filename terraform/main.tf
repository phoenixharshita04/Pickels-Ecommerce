terraform {
  required_version = ">= 1.0.0"
  required_providers {
    google = {
      source  = "hashicorp/google"
      version = "~> 5.0"
    }
  }
}

provider "google" {
  project = var.project_id
  region  = var.region
}

# =========================================================================
# Artifact Registry
# =========================================================================
resource "google_artifact_registry_repository" "pickles_repo" {
  location      = var.region
  repository_id = var.repository_id
  description   = "Docker registry for Shanti Pickles images"
  format        = "DOCKER"
}

# =========================================================================
# (Optional) Cloud SQL MySQL Database
# =========================================================================
resource "google_sql_database_instance" "mysql_instance" {
  count            = var.deploy_cloud_sql ? 1 : 0
  name             = "pickles-mysql-instance"
  database_version = "MYSQL_8_0"
  region           = var.region

  settings {
    tier = "db-f1-micro" # Smallest size for development/testing cost efficiency
    
    ip_configuration {
      ipv4_enabled = true
    }
  }

  deletion_protection = false
}

resource "google_sql_database" "mysql_db" {
  count    = var.deploy_cloud_sql ? 1 : 0
  name     = "shanti_pickles"
  instance = google_sql_database_instance.mysql_instance[0].name
}

resource "google_sql_user" "mysql_user" {
  count    = var.deploy_cloud_sql ? 1 : 0
  name     = "root"
  instance = google_sql_database_instance.mysql_instance[0].name
  password = var.db_password
}

# =========================================================================
# Cloud Run Services
# =========================================================================

# 1. Backend API Service
resource "google_cloud_run_v2_service" "backend" {
  name     = "pickles-backend"
  location = var.region
  ingress  = "INGRESS_TRAFFIC_ALL"

  template {
    containers {
      image = "${var.region}-docker.pkg.dev/${var.project_id}/${var.repository_id}/pickles-backend:latest"
      
      ports {
        container_port = 5000
      }

      env {
        name  = "NODE_ENV"
        value = "production"
      }
      env {
        name  = "JWT_SECRET"
        value = var.backend_jwt_secret
      }

      # Inject DB connection environment variables if Cloud SQL is enabled
      dynamic "env" {
        for_each = var.deploy_cloud_sql ? [1] : []
        content {
          name  = "DB_USER"
          value = "root"
        }
      }
      dynamic "env" {
        for_each = var.deploy_cloud_sql ? [1] : []
        content {
          name  = "DB_PASSWORD"
          value = var.db_password
        }
      }
      dynamic "env" {
        for_each = var.deploy_cloud_sql ? [1] : []
        content {
          name  = "DB_NAME"
          value = "shanti_pickles"
        }
      }
      dynamic "env" {
        for_each = var.deploy_cloud_sql ? [1] : []
        content {
          name  = "MYSQL_SOCKET"
          value = "/cloudsql/${var.project_id}:${var.region}:${google_sql_database_instance.mysql_instance[0].name}"
        }
      }

      # Mount Cloud SQL connection socket inside container
      dynamic "volume_mounts" {
        for_each = var.deploy_cloud_sql ? [1] : []
        content {
          name       = "cloudsql"
          mount_path = "/cloudsql"
        }
      }
    }

    dynamic "volumes" {
      for_each = var.deploy_cloud_sql ? [1] : []
      content {
        name = "cloudsql"
        cloud_sql_instance {
          instances = [google_sql_database_instance.mysql_instance[0].connection_name]
        }
      }
    }
  }

  # Allow external updates (e.g. from CI/CD pipeline pushes) without Terraform trying to rollback container tag
  lifecycle {
    ignore_changes = [
      template[0].containers[0].image
    ]
  }

  depends_on = [
    google_artifact_registry_repository.pickles_repo
  ]
}

# Allow unauthenticated (public) access to Backend API
resource "google_cloud_run_v2_service_iam_member" "backend_public" {
  project  = google_cloud_run_v2_service.backend.project
  location = google_cloud_run_v2_service.backend.location
  name     = google_cloud_run_v2_service.backend.name
  role     = "roles/run.invoker"
  member   = "allUsers"
}

# 2. Frontend React/Nginx Service
resource "google_cloud_run_v2_service" "frontend" {
  name     = "pickles-frontend"
  location = var.region
  ingress  = "INGRESS_TRAFFIC_ALL"

  template {
    containers {
      image = "${var.region}-docker.pkg.dev/${var.project_id}/${var.repository_id}/pickles-frontend:latest"
      
      # Default Port Nginx listens inside Nginx container
      ports {
        container_port = 8080
      }

      # Dynamically inject backend URL URL for Nginx proxy routing
      env {
        name  = "BACKEND_URL"
        value = google_cloud_run_v2_service.backend.uri
      }
    }
  }

  lifecycle {
    ignore_changes = [
      template[0].containers[0].image
    ]
  }

  depends_on = [
    google_artifact_registry_repository.pickles_repo,
    google_cloud_run_v2_service.backend
  ]
}

# Allow unauthenticated (public) access to Frontend Web application
resource "google_cloud_run_v2_service_iam_member" "frontend_public" {
  project  = google_cloud_run_v2_service.frontend.project
  location = google_cloud_run_v2_service.frontend.location
  name     = google_cloud_run_v2_service.frontend.name
  role     = "roles/run.invoker"
  member   = "allUsers"
}
