# Script PowerShell para deploy no servidor VPS
# Uso: .\deploy.ps1

$SERVER_USER = "root"
$SERVER_HOST = "194.163.146.42"
$SERVER_PATH = "/var/www/wmlocacao"
$LOCAL_BUILD_PATH = "dist"

Write-Host "==========================================" -ForegroundColor Cyan
Write-Host "Deploy WM Loca" + [char]0x00E7 + [char]0x00E3 + "o" -ForegroundColor Cyan
Write-Host "==========================================" -ForegroundColor Cyan
Write-Host ""

# Verificar se o SSH está disponível
if (!(Get-Command ssh -ErrorAction SilentlyContinue)) {
    Write-Host "X SSH não está instalado!" -ForegroundColor Red
    Write-Host "Por favor, instale o OpenSSH Client" -ForegroundColor Yellow
    exit 1
}

# 1. Build já foi feito, verificar se existe
if (!(Test-Path $LOCAL_BUILD_PATH)) {
    Write-Host "X Pasta dist não encontrada. Execute 'npm run build' primeiro!" -ForegroundColor Red
    exit 1
}
Write-Host "OK Build encontrado" -ForegroundColor Green
Write-Host ""

# 2. Backup dos arquivos atuais no servidor
Write-Host "2. Fazendo backup dos arquivos atuais..." -ForegroundColor Blue
$backupDate = Get-Date -Format "yyyyMMdd-HHmmss"
ssh ${SERVER_USER}@${SERVER_HOST} "cd ${SERVER_PATH}; tar -czf backup-${backupDate}.tar.gz *.html *.js *.css assets/ 2>/dev/null; true"
Write-Host "OK Backup concluido" -ForegroundColor Green
Write-Host ""

# 3. Limpar arquivos antigos
Write-Host "3. Limpando arquivos antigos..." -ForegroundColor Blue
ssh ${SERVER_USER}@${SERVER_HOST} "cd ${SERVER_PATH}; find . -maxdepth 1 -type f \( -name '*.html' -o -name '*.js' -o -name '*.css' \) -delete; rm -rf assets/ 2>/dev/null; true"
Write-Host "OK Limpeza concluida" -ForegroundColor Green
Write-Host ""

# 4. Transferir novos arquivos
Write-Host "4. Transferindo arquivos para o servidor..." -ForegroundColor Blue
scp -r ${LOCAL_BUILD_PATH}/* ${SERVER_USER}@${SERVER_HOST}:${SERVER_PATH}/
Write-Host "OK Transferencia concluida" -ForegroundColor Green
Write-Host ""

# 5. Copiar configuração do Nginx
Write-Host "5. Atualizando configuracao do Nginx..." -ForegroundColor Blue
scp nginx_config ${SERVER_USER}@${SERVER_HOST}:${SERVER_PATH}/
ssh ${SERVER_USER}@${SERVER_HOST} "sudo cp ${SERVER_PATH}/nginx_config /etc/nginx/sites-available/wmlocacao; sudo ln -sf /etc/nginx/sites-available/wmlocacao /etc/nginx/sites-enabled/wmlocacao"
Write-Host "OK Configuracao atualizada" -ForegroundColor Green
Write-Host ""

# 6. Testar e recarregar Nginx
Write-Host "6. Testando e recarregando Nginx..." -ForegroundColor Blue
ssh ${SERVER_USER}@${SERVER_HOST} "sudo nginx -t; sudo systemctl reload nginx"
Write-Host "OK Nginx recarregado" -ForegroundColor Green
Write-Host ""

# 7. Verificar status
Write-Host "7. Verificando status do servidor..." -ForegroundColor Blue
ssh ${SERVER_USER}@${SERVER_HOST} "sudo systemctl status nginx --no-pager | head -n 5"
Write-Host ""

Write-Host "==========================================" -ForegroundColor Green
Write-Host "OK Deploy concluido com sucesso!" -ForegroundColor Green
Write-Host "==========================================" -ForegroundColor Green
Write-Host ""
Write-Host "Acesse: https://wmlocacao.store" -ForegroundColor Cyan
