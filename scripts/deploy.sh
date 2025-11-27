#!/bin/bash

echo "=========================================="
echo "Deploy WM Locação"
echo "=========================================="
echo ""

# Configurações
SERVER_USER="root"
SERVER_HOST="194.163.146.42"
SERVER_PATH="/var/www/wmlocacao"
LOCAL_BUILD_PATH="dist"

# Cores para output
GREEN='\033[0;32m'
BLUE='\033[0;34m'
RED='\033[0;31m'
NC='\033[0m' # No Color

# 1. Build da aplicação
echo -e "${BLUE}1. Fazendo build da aplicação...${NC}"
npm run build

if [ $? -ne 0 ]; then
    echo -e "${RED}✗ Erro no build!${NC}"
    exit 1
fi
echo -e "${GREEN}✓ Build concluído${NC}"
echo ""

# 2. Backup dos arquivos atuais no servidor
echo -e "${BLUE}2. Fazendo backup dos arquivos atuais...${NC}"
ssh ${SERVER_USER}@${SERVER_HOST} "cd ${SERVER_PATH} && tar -czf backup-$(date +%Y%m%d-%H%M%S).tar.gz *.html *.js *.css assets/ 2>/dev/null || true"
echo -e "${GREEN}✓ Backup concluído${NC}"
echo ""

# 3. Limpar arquivos antigos (exceto backups e configurações)
echo -e "${BLUE}3. Limpando arquivos antigos...${NC}"
ssh ${SERVER_USER}@${SERVER_HOST} "cd ${SERVER_PATH} && find . -maxdepth 1 -type f \( -name '*.html' -o -name '*.js' -o -name '*.css' \) -delete && rm -rf assets/ 2>/dev/null || true"
echo -e "${GREEN}✓ Limpeza concluída${NC}"
echo ""

# 4. Transferir novos arquivos
echo -e "${BLUE}4. Transferindo arquivos para o servidor...${NC}"
scp -r ${LOCAL_BUILD_PATH}/* ${SERVER_USER}@${SERVER_HOST}:${SERVER_PATH}/
echo -e "${GREEN}✓ Transferência concluída${NC}"
echo ""

# 5. Copiar configuração do Nginx
echo -e "${BLUE}5. Atualizando configuração do Nginx...${NC}"
scp nginx_config ${SERVER_USER}@${SERVER_HOST}:${SERVER_PATH}/
ssh ${SERVER_USER}@${SERVER_HOST} "sudo cp ${SERVER_PATH}/nginx_config /etc/nginx/sites-available/wmlocacao && sudo ln -sf /etc/nginx/sites-available/wmlocacao /etc/nginx/sites-enabled/wmlocacao"
echo -e "${GREEN}✓ Configuração atualizada${NC}"
echo ""

# 6. Testar e recarregar Nginx
echo -e "${BLUE}6. Testando e recarregando Nginx...${NC}"
ssh ${SERVER_USER}@${SERVER_HOST} "sudo nginx -t && sudo systemctl reload nginx"
echo -e "${GREEN}✓ Nginx recarregado${NC}"
echo ""

# 7. Verificar status
echo -e "${BLUE}7. Verificando status do servidor...${NC}"
ssh ${SERVER_USER}@${SERVER_HOST} "sudo systemctl status nginx --no-pager | head -n 5"
echo ""

echo "=========================================="
echo -e "${GREEN}✓ Deploy concluído com sucesso!${NC}"
echo "=========================================="
echo ""
echo "Acesse: https://wmlocacao.store"
