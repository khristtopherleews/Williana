# Script PowerShell para executar correção SSL no servidor remoto
# Uso: .\run-fix-ssl.ps1

$SERVER_USER = "root"
$SERVER_HOST = "194.163.146.42"
$SSH_PASSWORD = "Ok0hX@u8pekti2Uh"

Write-Host "==========================================" -ForegroundColor Cyan
Write-Host "Executando correção SSL no servidor" -ForegroundColor Cyan
Write-Host "==========================================" -ForegroundColor Cyan
Write-Host ""

# Verificar se o SSH está disponível
if (!(Get-Command ssh -ErrorAction SilentlyContinue)) {
    Write-Host "✗ SSH não está instalado!" -ForegroundColor Red
    Write-Host "Por favor, instale o OpenSSH Client" -ForegroundColor Yellow
    exit 1
}

# 1. Copiar script para o servidor
Write-Host "1. Copiando script para o servidor..." -ForegroundColor Blue
scp scripts/fix-ssl.sh ${SERVER_USER}@${SERVER_HOST}:/tmp/
Write-Host ""

# 2. Executar script no servidor
Write-Host "2. Executando correção SSL..." -ForegroundColor Blue
ssh ${SERVER_USER}@${SERVER_HOST} "chmod +x /tmp/fix-ssl.sh && /tmp/fix-ssl.sh"
Write-Host ""

Write-Host "==========================================" -ForegroundColor Green
Write-Host "Correção SSL concluída!" -ForegroundColor Green
Write-Host "==========================================" -ForegroundColor Green
