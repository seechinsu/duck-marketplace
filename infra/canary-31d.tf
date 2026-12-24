# Builds the shared name prefix for this project. Creates no resources.

locals {
  canary_31d_prefix = "duck-marketplace"
}

output "canary_31d_prefix" {
  description = "The shared name prefix for this project."
  value       = local.canary_31d_prefix
}
