# Script PowerShell para forçar geração de SSL
# Uso: .\force-ssl-renew.ps1

$SERVER_USER = "root"
$SERVER_HOST = "194.163.146.42"

Write-Host "==========================================" -ForegroundColor Cyan
Write-Host "Forcando geracao de SSL" -ForegroundColor Cyan
Write-Host "==========================================" -ForegroundColor Cyan
Write-Host ""

# 1. Parar Nginx
Write-Host "1. Parando Nginx..." -ForegroundColor Blue
ssh ${SERVER_USER}@${SERVER_HOST} "sudo systemctl stop nginx"
Write-Host "OK Nginx parado" -ForegroundColor Green
Write-Host ""

# 2. Gerar certificado (com output verbose)
Write-Host "2. Gerando certificado..." -ForegroundColor Blue
ssh ${SERVER_USER}@${SERVER_HOST} "sudo certbot certonly --standalone -d wmlocacao.store -d www.wmlocacao.store --non-interactive --agree-tos --email contato@wmlocacao.store --verbose"
Write-Host "OK Tentativa de geracao concluida" -ForegroundColor Green
Write-Host ""

# 3. Verificar se foi criado
Write-Host "3. Verificando certificado criado..." -ForegroundColor Blue
ssh ${SERVER_USER}@${SERVER_HOST} "ls -l /etc/letsencrypt/live/wmlocacao.store/"
Write-Host ""

# 4. Reiniciar Nginx
Write-Host "4. Reiniciando Nginx..." -ForegroundColor Blue
ssh ${SERVER_USER}@${SERVER_HOST} "sudo systemctl start nginx; sudo systemctl status nginx --no-pager | head -n 5"
Write-Host "OK Nginx reiniciado" -ForegroundColor Green
Write-Host ""

Write-Host "==========================================" -ForegroundColor Cyan
Write-Host "Processo concluido" -ForegroundColor Cyan
Write-Host "==========================================" -ForegroundColor Cyan
