provider "aws" {
  region = "us-east-1"
}

# 1. Create ECR Repository to store Docker images
resource "aws_ecr_repository" "app_repo" {
  name = "my-custom-app"
}

# 2. Use a module to simplify EKS creation
module "eks" {
  source  = "terraform-aws-modules/eks/aws"
  version = "~> 19.0"

  cluster_name    = "my-pipeline-cluster"
  cluster_version = "1.27"

  vpc_id     = module.vpc.vpc_id
  subnet_ids = module.vpc.private_subnets

  eks_managed_node_groups = {
    nodes = {
      min_size     = 1
      max_size     = 3
      desired_size = 2
      instance_types = ["t3.medium"]
    }
  }
}