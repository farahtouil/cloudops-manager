# 1. VPC & Single-AZ Public Subnet
resource "aws_vpc" "main" {
  cidr_block           = "10.0.0.0/16"
  enable_dns_support   = true
  enable_dns_hostnames = true

  tags = {
    Name = "cloudops-manager-vpc"
  }
}

resource "aws_internet_gateway" "igw" {
  vpc_id = aws_vpc.main.id

  tags = {
    Name = "cloudops-manager-igw"
  }
}

resource "aws_subnet" "public" {
  vpc_id                  = aws_vpc.main.id
  cidr_block              = "10.0.1.0/24"
  availability_zone       = var.availability_zone
  map_public_ip_on_launch = true

  tags = {
    Name = "cloudops-manager-public-${var.availability_zone}"
  }
}

resource "aws_route_table" "public" {
  vpc_id = aws_vpc.main.id

  route {
    cidr_block = "0.0.0.0/0"
    gateway_id = aws_internet_gateway.igw.id
  }

  tags = {
    Name = "cloudops-manager-public-rt"
  }
}

resource "aws_route_table_association" "public" {
  subnet_id      = aws_subnet.public.id
  route_table_id = aws_route_table.public.id
}

# 2. Security Group (SSH + HTTP/HTTPS via Nginx only; 3000, 4000 & 5432 stay private)
resource "aws_security_group" "cloudops" {
  name        = "cloudops-manager-sg"
  description = "Allow SSH (22), HTTP (80), and HTTPS (443) to Nginx reverse proxy"
  vpc_id      = aws_vpc.main.id

  ingress {
    description = "SSH"
    from_port   = 22
    to_port     = 22
    protocol    = "tcp"
    cidr_blocks = [var.allowed_ssh_cidr]
  }

  ingress {
    description = "HTTP (Nginx)"
    from_port   = 80
    to_port     = 80
    protocol    = "tcp"
    cidr_blocks = ["0.0.0.0/0"]
  }

  ingress {
    description = "HTTPS (Nginx)"
    from_port   = 443
    to_port     = 443
    protocol    = "tcp"
    cidr_blocks = ["0.0.0.0/0"]
  }

  egress {
    from_port   = 0
    to_port     = 0
    protocol    = "-1"
    cidr_blocks = ["0.0.0.0/0"]
  }

  tags = {
    Name = "cloudops-manager-sg"
  }
}

# 3. SSH Key Pair & Latest Ubuntu 24.04 LTS AMI
resource "aws_key_pair" "deployer" {
  key_name   = "cloudops-manager-key"
  public_key = var.ssh_public_key
}

data "aws_ami" "ubuntu" {
  most_recent = true
  owners      = ["099720109947"] # Canonical

  filter {
    name   = "name"
    values = ["ubuntu/images/hvm-ssd-noble-24.04-amd64-server-*"]
  }

  filter {
    name   = "virtualization-type"
    values = ["hvm"]
  }
}

# 4. Elastic IP (allocated before EC2 so user_data knows the fixed public IP)
resource "aws_eip" "app" {
  domain = "vpc"

  tags = {
    Name = "cloudops-manager-eip"
  }
}

# 5. EC2 Instance + EBS gp3 Volume in the single AZ
resource "aws_instance" "app" {
  ami                    = data.aws_ami.ubuntu.id
  instance_type          = var.instance_type
  subnet_id              = aws_subnet.public.id
  availability_zone      = var.availability_zone
  vpc_security_group_ids = [aws_security_group.cloudops.id]
  key_name               = aws_key_pair.deployer.key_name

  root_block_device {
    volume_type           = "gp3"
    volume_size           = var.ebs_volume_size
    encrypted             = true
    delete_on_termination = true
  }

  user_data = templatefile("${path.module}/user_data.sh.tftpl", {
    public_ip         = aws_eip.app.public_ip
    git_repo_url      = var.git_repo_url
    git_branch        = var.git_branch
    postgres_password = var.postgres_password
    jwt_secret        = var.jwt_secret
  })

  tags = {
    Name = "cloudops-manager-ec2"
  }
}

resource "aws_eip_association" "app" {
  instance_id   = aws_instance.app.id
  allocation_id = aws_eip.app.id
}
