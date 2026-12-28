output "public_ip" {
  description = "Fixed Elastic IP of the EC2 instance"
  value       = aws_eip.app.public_ip
}

output "frontend_url" {
  description = "CloudOps Manager URL (via Nginx reverse proxy on port 80)"
  value       = "http://${aws_eip.app.public_ip}"
}

output "backend_api_url" {
  description = "NestJS REST API URL (via Nginx reverse proxy)"
  value       = "http://${aws_eip.app.public_ip}/api"
}

output "ssh_command" {
  description = "SSH command to inspect the EC2 instance"
  value       = "ssh ubuntu@${aws_eip.app.public_ip}"
}
