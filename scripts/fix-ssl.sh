#!/bin/bash

echo "=========================================="
echo "Correção de SSL e HTTPS"
echo "=========================================="
echo ""

# 1. Instalar/Atualizar Certbot se necessário
echo "1. Verificando Certbot..."
if ! command -v certbot &> /dev/null; then
    echo "Instalando Certbot..."
    sudo apt update
    sudo apt install -y certbot python3-certbot-nginx
else
    echo "✓ Certbot já instalado"
fi
echo ""

# 2. Parar Nginx temporariamente para renovação
echo "2. Parando Nginx temporariamente..."
sudo systemctl stop nginx
echo ""

# 3. Renovar/Obter certificados SSL
echo "3. Renovando certificados SSL..."
sudo certbot certonly --standalone -d wmlocacao.store -d www.wmlocacao.store --non-interactive --agree-tos --email contato@wmlocacao.store --force-renewal
echo ""

# 4. Configurar renovação automática
echo "4. Configurando renovação automática..."
sudo systemctl enable certbot.timer
sudo systemctl start certbot.timer
echo ""

# 5. Configurar firewall para HTTPS
echo "5. Configurando firewall..."
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp
sudo ufw allow 81/tcp
echo "✓ Portas 80, 81 e 443 liberadas"
echo ""

# 6. Copiar configuração do Nginx
echo "6. Atualizando configuração do Nginx..."
sudo cp /var/www/wmlocacao/nginx_config /etc/nginx/sites-available/wmlocacao
sudo ln -sf /etc/nginx/sites-available/wmlocacao /etc/nginx/sites-enabled/wmlocacao
echo ""

# 7. Testar configuração do Nginx
echo "7. Testando configuração do Nginx..."
sudo nginx -t
echo ""

# 8. Reiniciar Nginx
echo "8. Reiniciando Nginx..."
sudo systemctl start nginx
sudo systemctl enable nginx
echo ""

# 9. Verificar status
echo "9. Verificando status final..."
sudo systemctl status nginx --no-pager | head -n 10
echo ""

echo "=========================================="
echo "✓ Correção SSL concluída!"
echo "=========================================="
echo ""
echo "Teste acessando: https://wmlocacao.store"
