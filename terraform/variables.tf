variable "project_id" {
  description = "The Google Cloud Project ID"
  type        = string
}

variable "region" {
  description = "The GCP Region to deploy resources"
  type        = string
  default     = "us-central1"
}

variable "repository_id" {
  description = "Artifact Registry Repository Name"
  type        = string
  default     = "pickles-repo"
}

variable "backend_jwt_secret" {
  description = "JWT Secret Key for the backend API"
  type        = string
  default     = "super_secret_jwt_key_12345"
  sensitive   = true
}

variable "deploy_cloud_sql" {
  description = "Set to true to provision a Google Cloud SQL MySQL instance"
  type        = bool
  default     = false
}

variable "db_password" {
  description = "Password for Cloud SQL Database root user"
  type        = string
  default     = "secret_root_password"
  sensitive   = true
}
