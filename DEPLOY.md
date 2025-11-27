# Deploy via GitHub -> VPS pull

Visão geral
- Fazer push para `main` no GitHub.
- Um workflow do GitHub conecta via SSH à VPS e executa um script no servidor que faz `git pull`, `npm ci`, `npm run build` e copia `dist` para `/var/www/wmlocacao`.

Arquivos adicionados
- `scripts/vps-update.sh` — script a ser executado na VPS para atualizar o site.
- `.github/workflows/auto-deploy.yml` — workflow que executa SSH na VPS após push para `main`.

Requisitos na VPS
- `git`, `node` (LTS) e `npm` instalados.
- `nginx` instalado e configurado para servir `/var/www/wmlocacao`.
- Usuário com permissão para executar `sudo systemctl reload nginx` e copiar arquivos para `/var/www/wmlocacao` (pode usar `root` ou configurar `sudo` apropriado).

Configuração recomendada na VPS (exemplo):

```bash
# criar diretórios
sudo mkdir -p /var/www/wmlocacao_repo
sudo mkdir -p /var/www/wmlocacao
sudo chown -R $USER:$USER /var/www/wmlocacao_repo /var/www/wmlocacao

# instalar git e node (exemplo Debian/Ubuntu)
sudo apt update
sudo apt install -y git curl
curl -fsSL https://deb.nodesource.com/setup_lts.x | sudo -E bash -
sudo apt-get install -y nodejs
```

Configurar acesso do GitHub Actions
- No repositório GitHub, vá em `Settings` -> `Secrets and variables` -> `Actions` -> `New repository secret` e adicione:
  - `VPS_HOST` — IP ou hostname da VPS
  - `VPS_USER` — usuário SSH (ex: `root` ou outro usuário com sudo)
  - `VPS_PRIVATE_KEY` — chave privada (PEM) correspondente à chave pública já instalada em `~/.ssh/authorized_keys` da VPS
  - `VPS_PORT` — porta SSH (opcional, padrão 22)

Observações de segurança
- Prefira criar um usuário limitado na VPS com `sudo` sem senha apenas para os comandos necessários, evitando expor `root`.
- Use chaves SSH dedicadas para o GitHub Actions (não reuse chaves pessoais).

Como alterar a conta / apontar para um novo repositório GitHub
--------------------------------------------
Se você mudou de conta no GitHub (por exemplo `git@github.com:leewskiko/Williana.git`) e quer que o deploy busque desse repositório, faça o seguinte:

1) Local (máquina de desenvolvimento): atualizar o `remote origin` do repositório local

```bash
# verificar remote atual
git remote -v

# alterar remote para o novo endereço SSH
git remote set-url origin git@github.com:leewskiko/Williana.git

# ou para HTTPS
git remote set-url origin https://github.com/leewskiko/Williana.git

# verificar
git remote -v

# enviar para o novo remote (se necessário)
git push -u origin main
```

2) VPS: atualizar o remote do repositório clonado (se houver) ou passar `REPO_URL` quando rodar o script

```bash
# Se já existe /var/www/wmlocacao_repo
cd /var/www/wmlocacao_repo
git remote set-url origin git@github.com:leewskiko/Williana.git
git fetch --all
git reset --hard origin/main

# Ou rode o script passando REPO_URL explicitamente (recomendado se quiser manter histórico do VPS)
sudo REPO_URL="git@github.com:leewskiko/Williana.git" BRANCH=main bash /var/www/wmlocacao_repo/scripts/vps-update.sh
```

3) GitHub Actions / workflows
- Se você moveu o repositório para outra conta, as variáveis `github.repository` nos workflows mudarão automaticamente quando o repositório remoto for o novo repositório do GitHub Actions. Caso queira apontar explicitamente o workflow para outro repositório remoto via `REPO_URL`, passe a URL como variável ou ajuste o script remoto.

4) Segredos / chaves
- Se o repositório/Actions precisar de acesso SSH à VPS, gere uma chave SSH dedicada para essa conta do GitHub (ou para os Actions) e adicione a chave pública em `~/.ssh/authorized_keys` do usuário na VPS.
- Atualize os secrets no repositório GitHub (`VPS_PRIVATE_KEY`, `VPS_HOST`, `VPS_USER`) se a conta que executa Actions mudou.

Notas importantes
- Antes de apontar um novo repositório, confirme que o novo projeto usa a mesma estrutura (`npm run build` produz `dist/`), senão ajuste os scripts para o novo layout.
- Se houver sites já online na VPS, verifique portas (80/443) — o script faz checagem e aborta por padrão para evitar conflito.

Como testar manualmente
## DEPLOY — visão geral e instruções para a próxima pessoa

Objetivo curto
- O código fonte fica no GitHub (push para `main`). A VPS não será atualizada automaticamente pelo GitHub (evita custos com execuções automáticas). A VPS deve baixar/atualizar os arquivos do GitHub (pull) e executar o build localmente.

Decisão tomada
- Workflows que antes disparavam automaticamente em `push` foram convertidos para execução manual (`workflow_dispatch`) ou desativados. Assim o GitHub funciona apenas como repositório de código; a VPS controla quando atualizar.

O que isso significa na prática
- Fazer `git push` para o GitHub apenas atualiza o repositório. A atualização do site no VPS é feita por um dos métodos abaixo, escolhidos conforme política da equipe:
  - Manual: SSH na VPS e executar os comandos de pull/build (veja seção "Como atualizar (manualmente)").
  - Agendado: configurar um `cron` na VPS que execute um `git -C /var/www/wmlocacao_repo pull && npm ci && npm run build && sudo cp -r dist/* /var/www/wmlocacao` em horários definidos.
  - Webhook (opcional): configurar um receptor na VPS que aceite notificações e faça o pull (requer trabalho extra e cuidados de segurança).

Arquivos úteis no repositório
- `scripts/vps-update.sh` — script pensado para rodar na VPS: clona (se necessário), atualiza o branch, instala dependências, faz `npm run build`, cria backup do site atual e copia `dist/*` para `/var/www/wmlocacao`, testa e recarrega o Nginx.
- `.github/workflows/` — contém workflows; alguns foram alterados para `workflow_dispatch` (manual) para evitar execuções automáticas.

Como atualizar (manualmente) — passo a passo recomendado
1. Conecte-se à VPS:

```powershell
ssh user@IP_DA_VPS
```

2. Se for usar o repositório local (`REPO_DIR`), execute:

```bash
cd /var/www/wmlocacao_repo
git fetch --all
git reset --hard origin/main
git clean -fd
npm ci
npm run build
sudo cp -r dist/* /var/www/wmlocacao/
sudo systemctl reload nginx
```

3. Alternativa (usar o script já incluído):

```bash
# O script faz clone se necessário; roda build e deploy
sudo REPO_URL="https://github.com/owner/repo.git" BRANCH=main bash /var/www/wmlocacao_repo/scripts/vps-update.sh
```

Como reduzir custos com GitHub Actions (desativar testes/execuções automáticas)
- Opção 1 — Converter workflows para execuções manuais: editar arquivos em `.github/workflows/*` e trocar `on: push` / `on: pull_request` por `on: workflow_dispatch`. Já convertemos os workflows de deploy para manual.
- Opção 2 — Desativar workflows específicos: remover ou renomear os arquivos YAML de workflows que executam testes (por exemplo, movendo para outra pasta ou adicionando um sufixo `.disabled`).
- Opção 3 — Bloquear Actions no repositório: em GitHub -> `Settings` -> `Actions` -> `General` -> `Disable local Actions` ou `Disable Actions for this repository`. Isso impede execuções automáticas mas precisa de permissão de admin.

Recomendações para desativar apenas os testes (sem remover tudo)
- Identifique os workflows de CI (geralmente arquivos dentro de `.github/workflows` que rodam `npm test`, `vitest`, `jest` etc.).
- Para cada workflow de teste, altere o gatilho para manual (`workflow_dispatch`) ou comente as seções que rodariam em `push`/`pull_request`.

Exemplo rápido: mudar isto

```yaml
on:
  push:
    branches: [ main ]
```

para isto

```yaml
on:
  workflow_dispatch:
```

ou renomear o arquivo para `nome-workflow.yml.disabled` (GitHub não reconhece esse arquivo como workflow).

Como reativar (se precisar)
- Restaurar o trigger original no arquivo YAML (`push`, `pull_request`) ou renomear o arquivo de volta para `.yml` e commitar.
- Se você desativou Actions via Settings, volte em `Settings -> Actions` e reative a política desejada.

Checklist rápido para a próxima pessoa que for fazer deploy
- [ ] Ter acesso SSH à VPS.
- [ ] Ter `git` e `node`/`npm` instalados na VPS.
- [ ] Ter permissões para copiar arquivos em `/var/www/wmlocacao` e recarregar `nginx` (sudo).
- [ ] Fazer login na VPS e rodar os passos em "Como atualizar (manualmente)".

Observações de segurança
- Prefira criar um usuário de deploy com sudo restrito em vez de usar `root`.
- Use chaves SSH dedicadas para integrações/serviços.

Se quiser, eu posso:
- gerenciar a remoção/renomeação dos workflows de teste para você, ou
- gerar uma pequena instrução/cron job para atualizar automaticamente a VPS em horários específicos.
