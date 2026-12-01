# Guia de Publicação — Microsoft Edge Add-ons Store (Modo Oculto / Hidden)

Este guia resume como testar a extensão localmente e publicá-la na **Microsoft Edge Add-ons Store** em modo **Hidden (Oculto)** — ficando acessível **apenas por link direto** (fora das buscas públicas) e com **atualização automática**.

- **URL publicada (modo Hidden):** https://microsoftedge.microsoft.com/addons/detail/dgkdffnhoianjfplkgjagifhljdfpaan
- **Extension ID:** `dgkdffnhoianjfplkgjagifhljdfpaan`

---

## 1. Gerar o pacote da extensão

Na raiz do repositório, execute:

```powershell
node scripts/build.cjs
```

Isso gera automaticamente:
- `dashboard-portal-tcemg.user.js` (userscript sincronizado a partir da mesma base `src/dashboard-core.js`);
- `dist/edge-extension/` (pasta pronta para carregar localmente no Edge);
- `dist/dashboard-portal-tcemg-edge-v1.6.0.zip` (pacote pronto para upload no Microsoft Partner Center).

---

## 2. Testar localmente no Microsoft Edge (antes de publicar)

1. Abra `edge://extensions/`.
2. Ative o **Modo de desenvolvedor** (menu lateral esquerdo).
3. Desative temporariamente o userscript no Tampermonkey (para não duplicar na tela).
4. Clique em **Carregar sem pacote** (*Load unpacked*) e selecione a pasta `dist/edge-extension`.
5. Teste:
   - Clique no ícone da extensão na barra do Edge → deve abrir uma nova aba no Portal do Servidor;
   - Faça login e verifique o Dashboard, a foto do Microsoft 365 e a subpágina com Perfil Slim;
   - Clique no sino 🔔 → **Testar** → deve exibir a notificação nativa do Windows com o novo ícone;
   - Feche a aba do portal (mantendo o Edge aberto) e aguarde um gatilho/alarme para validar notificações em segundo plano.

---

## 3. Submissão no Microsoft Partner Center (Modo Hidden)

1. Acesse o [Microsoft Partner Center — Edge Add-ons](https://partner.microsoft.com/dashboard/microsoftedge) (cadastro gratuito).
2. Clique em **Criar nova extensão** e faça upload de `dist/dashboard-portal-tcemg-edge-v1.6.0.zip`.
3. Em **Disponibilidade / Visibilidade (Visibility)**, selecione **Hidden (Oculto)**:
   - A extensão não aparecerá nas buscas da loja;
   - Após aprovada, você receberá uma URL direta (`https://microsoftedge.microsoft.com/addons/detail/...`) para compartilhar apenas com quem desejar.
4. Em **Propriedades / Listagem da Loja**:
   - **Ícone da loja (300×300):** use `assets/icons/icon-300.png`.
   - **Screenshots:** use os PNGs limpos já prontos em `docs/screenshots/` (ex.: `home-expediente.png`, `home-alertas-contracheque.png`, `login-desktop.png`, `subpagina-slim.png`).
   - **Política de Privacidade (URL):**
     `https://github.com/gabrielgbs/dashboard-portaldoservidor-tcemg/blob/main/PRIVACY.md`
   - **Resumo sugerido (PT-BR):**
     > Extensão complementar (não oficial) que moderniza o Portal do Servidor do TCE-MG com painel de jornada, banco de horas, contracheque, notificações e login responsivo.
5. **Notas para certificação (Certification notes — recomendado preencher em inglês para agilizar a revisão):**
   ```text
   This is an unofficial productivity companion extension intended strictly for employees who already hold valid credentials for the internal portal https://portalservidor.tce.mg.gov.br.
   Because access requires government employee authentication, reviewers without institutional credentials can verify the responsive login UI directly at https://portalservidor.tce.mg.gov.br/sightWebPortal/login/login.jsf.
   All processing is 100% client-side with zero external servers or telemetry:
   - host_permissions for portalservidor.tce.mg.gov.br: reads the user's own authenticated attendance, time-bank, and payslip tables to render a summary dashboard and trigger local alerts.
   - host_permissions for tcemggovbr-my.sharepoint.com and tcemggovbr.sharepoint.com: optionally fetches the logged-in employee's Microsoft 365 profile photo using existing browser cookies (converted locally to a data URL to comply with the portal's CSP).
   - notifications & alarms: deliver local desktop reminders (end of workday, 6h30 break notice, new payslip) even when the portal tab is closed.
   - storage: stores only local user preferences and notification deduplication flags.
   ```

---

## 4. Atualizações futuras (Auto-Update)

Sempre que evoluir o código em `src/dashboard-core.js` ou `src/extension/background.js`:
1. Incremente `"version"` em `src/extension/manifest.json` (ex.: `1.6.1` ou `1.7.0`);
2. Execute `node scripts/build.cjs` (atualiza tanto `dashboard-portal-tcemg.user.js` quanto o novo `.zip`);
3. Suba o novo `.zip` no Partner Center — todos os usuários com a extensão instalada receberão a atualização automaticamente!
