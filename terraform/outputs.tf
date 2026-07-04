output "backend_url" {
  description = "The URL of the backend API service"
  value       = google_cloud_run_v2_service.backend.uri
}

output "frontend_url" {
  description = "The URL of the frontend Web service"
  value       = google_cloud_run_v2_service.frontend.uri
}

output "artifact_registry_repo" {
  description = "The Artifact Registry repository URI"
  value       = "${var.region}-docker.pkg.dev/${var.project_id}/${var.repository_id}"
}

output "cloud_sql_connection_name" {
  description = "The database connection name for Cloud SQL (if enabled)"
  value       = var.deploy_cloud_sql ? google_sql_database_instance.mysql_instance[0].connection_name : "N/A"
}
