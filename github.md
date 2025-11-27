# GitHub -> VPS (deploy manual) — configuração detalhada

Este documento explica, passo-a-passo, como configurar o deploy manual via GitHub Actions (quando solicitado) para que o GitHub faça o deploy na VPS sem rodar testes automáticos. Está escrito para a próxima pessoa que for configurar o repositório.

Resumo do fluxo desejado
- O repositório fica no GitHub. O workflow de deploy é executado manualmente (workflow_dispatch) pela aba `Actions` no GitHub.
- O workflow (action) conecta por SSH à VPS e executa um script remoto que atualiza o repositório na VPS, faz `npm ci`, `npm run build` e publica o `dist/` em `/var/www/wmlocacao`.
- Não queremos testes automáticos. Apenas o deploy manual quando alguém solicitar.

O que vamos configurar
- Chave SSH dedicada para o GitHub Actions (par de chaves: pública/privada).
- Adicionar a chave privada como `secret` no repositório (ex: `VPS_PRIVATE_KEY`).
- Adicionar a chave pública no arquivo `~/.ssh/authorized_keys` do usuário da VPS (ex: `deployuser`).
- Criar os outros secrets: `VPS_HOST`, `VPS_USER`, `VPS_PORT`.

1) Gerar a chave SSH (local ou em máquina segura)

Recomendado: gerar no seu computador local e manter a chave privada em local seguro. Use `ed25519` (menor e seguro).

Linux / macOS / WSL / Git Bash:

```bash
ssh-keygen -t ed25519 -C "github-actions@wmlocacao" -f ~/wmlocacao_deploy_key
# não use passphrase (Actions não aceita passphrase); pressione Enter quando perguntado
```

PowerShell (Windows):

```powershell
# abra PowerShell e rode
ssh-keygen -t ed25519 -C "github-actions@wmlocacao" -f $env:USERPROFILE\wmlocacao_deploy_key
# não use passphrase (pressione Enter)
```

Isso gera dois arquivos:
- `wmlocacao_deploy_key` (chave privada) — **não** compartilhe publicamente. Este será o valor do secret `VPS_PRIVATE_KEY`.
- `wmlocacao_deploy_key.pub` (chave pública) — adicione este conteúdo ao `~/.ssh/authorized_keys` do usuário na VPS.

2) Adicionar chave pública na VPS

Conecte-se à VPS (com o usuário que tem acesso para editar `authorized_keys`):

```bash
ssh root@IP_DA_VPS
# como deployuser:
sudo su - deployuser
mkdir -p ~/.ssh && chmod 700 ~/.ssh
cat >> ~/.ssh/authorized_keys <<'EOF'
# cole aqui o conteúdo do wmlocacao_deploy_key.pub
EOF
chmod 600 ~/.ssh/authorized_keys
```

Verifique se o usuário pode se conectar com a nova chave a partir de uma máquina que tenha a chave privada:

```bash
ssh -i ~/wmlocacao_deploy_key deployuser@IP_DA_VPS
```

3) Adicionar secrets no repositório GitHub

1. No GitHub, vá ao repositório -> `Settings` -> `Secrets and variables` -> `Actions` -> `New repository secret`.
2. Crie os seguintes secrets:
   - `VPS_HOST` — IP público ou hostname da VPS (ex: `194.163.146.42`).
   - `VPS_USER` — usuário SSH que o Actions usará (ex: `deployuser` ou `root`).
   - `VPS_PRIVATE_KEY` — cole todo o conteúdo do arquivo `wmlocacao_deploy_key` (a chave privada). Inclua as linhas BEGIN/END.
   - `VPS_PORT` — (opcional) porta SSH (padrão `22`).

Observação de segurança: crie uma chave dedicada para o Actions; não reutilize chaves pessoais.

4) Ajuste de permissões sudo (na VPS)

O usuário `VPS_USER` precisa conseguir executar os comandos necessários (copiar para `/var/www/wmlocacao`, recarregar nginx). Você pode configurar `sudo` sem senha apenas para os comandos necessários. Exemplo (editar via `visudo`):

```text
deployuser ALL=(ALL) NOPASSWD: /bin/cp, /bin/chown, /bin/rm, /bin/tar, /usr/sbin/nginx, /bin/systemctl
```

Se não quiser mexer em sudoers, use `root` no `VPS_USER` (menos seguro).

5) Confirmar workflow GitHub (deploy manual)

- Verifique que o workflow de deploy usa `on: workflow_dispatch` (ou esteja configurado para execução manual). Ex.: `.github/workflows/auto-deploy.yml` já foi ajustado.
- Verifique que o step de SSH usa os secrets: `VPS_HOST`, `VPS_USER`, `VPS_PRIVATE_KEY` e `VPS_PORT`.

Exemplo (trecho do workflow):

```yaml
uses: appleboy/ssh-action@v0.1.7
with:
  host: ${{ secrets.VPS_HOST }}
  username: ${{ secrets.VPS_USER }}
  key: ${{ secrets.VPS_PRIVATE_KEY }}
  port: ${{ secrets.VPS_PORT || '22' }}
  script: |
    # comandos a rodar na VPS
    sudo bash /var/www/wmlocacao_repo/scripts/vps-update.sh
```

6) Desativar testes no GitHub Actions (evitar custos)

Opções (escolha uma):
- Converter workflows de CI para `workflow_dispatch` (manual) — altere `on: push` / `on: pull_request` para `on: workflow_dispatch`.
- Renomear arquivos de workflow que rodam testes para `*.yml.disabled` (GitHub os ignora).
- Desativar Actions no repositório em `Settings -> Actions` (bloqueia todas as runs).

Exemplo rápido para converter um workflow (usar `yaml` no code block):

```yaml
on:
  workflow_dispatch:
```

7) Como executar o deploy manual via GitHub (passo-a-passo)

1. No GitHub, vá para a aba `Actions`.
2. Selecione o workflow `Deploy to VPS (manual)`.
3. Clique em `Run workflow` (geralmente aparece no canto direito). Preencha inputs se houver.
4. A Action vai iniciar; você pode acompanhar logs e verificar se conectou com sucesso à VPS.

8) Instruções para screenshots (o que capturar)

Para documentação visual, capture as telas abaixo e guarde com os nomes sugeridos:

- Tela 1 (gerar chave local): capture a saída do terminal após `ssh-keygen`.
  - nome sugerido: `01_generate_key.png`
- Tela 2 (conteúdo da chave pública): mostrar `cat ~/wmlocacao_deploy_key.pub`.
  - nome sugerido: `02_public_key.png`
- Tela 3 (inserir chave pública na VPS): mostrar o arquivo `~/.ssh/authorized_keys` no editor ou `cat ~/.ssh/authorized_keys` após inserir.
  - nome sugerido: `03_authorized_keys.png`
- Tela 4 (adicionar secret no GitHub): a página `Settings -> Secrets and variables -> Actions -> New repository secret` com o campo `Name` preenchido (não é preciso mostrar o valor do secret).
  - nome sugerido: `04_github_secret.png`
- Tela 5 (rodando workflow manual): a tela da Action com o botão `Run workflow` e/ou logs em execução.
  - nome sugerido: `05_run_workflow.png`

Dicas para capturas
- No Windows use `Win+Shift+S` para recortar, ou a Ferramenta de Captura; em macOS `Shift+Cmd+4`.
- Para prints de terminal, prefira usar uma fonte grande para legibilidade e copie o texto importante no documento.

9) Testes finais e verificação

Após rodar o workflow manualmente:
- Verifique logs do Action para confirmar conexão SSH e execução de comandos.
- Entre na VPS e confirme que `/var/www/wmlocacao` contém os arquivos novos e que o Nginx foi recarregado.

Comandos úteis na VPS para verificar:

```bash
# ver arquivos publicados
ls -la /var/www/wmlocacao

# ver backups
ls -la /var/www/wmlocacao | grep backup

# verificar nginx
sudo nginx -t
sudo systemctl status nginx --no-pager | head -n 20
```

10) Risco e mitigação
- Se a chave privada do Actions vazar, alguém pode SSH na sua VPS. Revogue a chave removendo-a de `~/.ssh/authorized_keys` e gere uma nova, atualizando o secret.
- Não compartilhe a chave privada em screenshots ou documentos públicos.

Fim — se quiser, eu posso:
- gerar um passo-a-passo com imagens (eu descrevo quais prints tirar e como fazer); ou
- renomear workflows de teste automaticamente para `.disabled`; ou
- criar um `README-deploy.md` resumido para a equipe.
