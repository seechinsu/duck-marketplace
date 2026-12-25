# Naming helper for the marketplace environments. Creates no resources.
locals {
  canary_31_environment = "staging"
  canary_31_name        = "duck-marketplace-${local.canary_31_environment}"
}

# The full environment name, for example duck-marketplace-staging.
output "canary_31_name" {
  value = local.canary_31_name
}
