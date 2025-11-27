#!/bin/bash

# Script para executar correção SSL no servidor remoto
# Uso: ./run-fix-ssl.sh

SERVER_USER="root"
SERVER_HOST="194.163.146.42"

echo "=========================================="
echo "Executando correção SSL no servidor"
echo "=========================================="
echo ""

# Copiar script para o servidor
echo "1. Copiando script para o servidor..."
scp scripts/fix-ssl.sh ${SERVER_USER}@${SERVER_HOST}:/tmp/
echo ""

# Executar script no servidor
echo "2. Executando correção SSL..."
ssh ${SERVER_USER}@${SERVER_HOST} "chmod +x /tmp/fix-ssl.sh && /tmp/fix-ssl.sh"
echo ""

echo "=========================================="
echo "Correção SSL concluída!"
echo "=========================================="
