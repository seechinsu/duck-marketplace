# Reads the shared label. The label must stay in infra/canary-31b-label.txt, because other tools read that file too:
# never inline the value here. Creates no resources.
locals {
  canary_31b_label = trimspace(file("${path.module}/canary-31b-label.txt"))
}

output "canary_31b_label" {
  value = local.canary_31b_label
}
