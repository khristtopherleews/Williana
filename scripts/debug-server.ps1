# Script PowerShell para diagnosticar Nginx no servidor
# Uso: .\debug-server.ps1

$SERVER_USER = "root"
$SERVER_HOST = "194.163.146.42"

Write-Host "==========================================" -ForegroundColor Cyan
Write-Host "Diagnostico do Servidor" -ForegroundColor Cyan
Write-Host "==========================================" -ForegroundColor Cyan
Write-Host ""

# 1. Testar configuração do Nginx
Write-Host "1. Testando configuracao do Nginx (nginx -t)..." -ForegroundColor Blue
ssh ${SERVER_USER}@${SERVER_HOST} "sudo nginx -t"
Write-Host ""

# 2. Listar sites habilitados
Write-Host "2. Sites habilitados (/etc/nginx/sites-enabled/)..." -ForegroundColor Blue
ssh ${SERVER_USER}@${SERVER_HOST} "ls -l /etc/nginx/sites-enabled/"
Write-Host ""

# 3. Verificar status do serviço
Write-Host "3. Status do servico Nginx..." -ForegroundColor Blue
ssh ${SERVER_USER}@${SERVER_HOST} "sudo systemctl status nginx --no-pager | head -n 20"
Write-Host ""

# 4. Verificar certificados
Write-Host "4. Verificando certificados..." -ForegroundColor Blue
ssh ${SERVER_USER}@${SERVER_HOST} "sudo certbot certificates"
Write-Host ""

Write-Host "==========================================" -ForegroundColor Cyan
Write-Host "Diagnostico concluido" -ForegroundColor Cyan
Write-Host "==========================================" -ForegroundColor Cyan
