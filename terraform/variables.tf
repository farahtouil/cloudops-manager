variable "aws_region" {
  description = "AWS region to deploy into"
  type        = string
  default     = "us-east-1"
}

variable "availability_zone" {
  description = "Single Availability Zone for the VPC subnet, EC2, and EBS volume"
  type        = string
  default     = "us-east-1a"
}

variable "instance_type" {
  description = "EC2 instance type (t3.small recommended for building Next.js & NestJS Docker images)"
  type        = string
  default     = "t3.small"
}

variable "ebs_volume_size" {
  description = "Root EBS gp3 volume size in GB (stores OS, Docker images, and PostgreSQL data)"
  type        = number
  default     = 25
}

variable "allowed_ssh_cidr" {
  description = "CIDR block allowed to SSH (port 22). Restrict to your IP in production, e.g. 1.2.3.4/32"
  type        = string
  default     = "0.0.0.0/0"
}

variable "ssh_public_key" {
  description = "Your SSH public key string (e.g. contents of ~/.ssh/id_ed25519.pub)"
  type        = string
}

variable "git_repo_url" {
  description = "HTTPS URL of your GitHub repository containing docker-compose.yml"
  type        = string
}

variable "git_branch" {
  description = "Git branch to deploy"
  type        = string
  default     = "main"
}

variable "postgres_password" {
  description = "PostgreSQL password for the cloudops user"
  type        = string
  sensitive   = true
  default     = "cloudops_secret_change_me"
}

variable "jwt_secret" {
  description = "JWT signing secret for the NestJS backend"
  type        = string
  sensitive   = true
}
