#!/bin/bash

echo "=========================================="
echo "Verificação de SSL e Configuração do Servidor"
echo "=========================================="
echo ""

# Verificar status do Nginx
echo "1. Status do Nginx:"
sudo systemctl status nginx --no-pager | head -n 10
echo ""

# Verificar certificados SSL
echo "2. Certificados SSL:"
if [ -d "/etc/letsencrypt/live/wmlocacao.store" ]; then
    echo "✓ Diretório de certificados existe"
    sudo certbot certificates
else
    echo "✗ Diretório de certificados NÃO encontrado"
fi
echo ""

# Verificar portas abertas
echo "3. Portas em uso:"
sudo netstat -tlnp | grep -E ':(80|81|443|3001)'
echo ""

# Verificar configuração ativa do Nginx
echo "4. Configuração ativa do Nginx:"
sudo nginx -t
echo ""

# Verificar firewall
echo "5. Status do Firewall (UFW):"
sudo ufw status
echo ""

# Verificar conectividade HTTPS
echo "6. Teste de conectividade HTTPS:"
curl -I https://wmlocacao.store 2>&1 | head -n 5
echo ""

echo "=========================================="
echo "Verificação concluída!"
echo "=========================================="
