# Shared tags for Duck Marketplace infrastructure; declares no resources.
locals {
  canary_31c_tags = {
    managed_by = "terraform"
    project    = "duck-marketplace"
  }
}

output "canary_31c_tags" {
  value = local.canary_31c_tags
}
