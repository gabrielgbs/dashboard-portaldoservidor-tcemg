# Guia de Publicação — Microsoft Edge Add-ons Store (Modo Oculto / Hidden)

Este guia resume como testar a extensão localmente e publicar/atualizar o pacote na **Microsoft Edge Add-ons Store** em modo **Hidden (Oculto)** — acessível **apenas por link direto** (fora das buscas públicas) e com **atualização automática**.

- **URL publicada (modo Hidden):** https://microsoftedge.microsoft.com/addons/detail/dgkdffnhoianjfplkgjagifhljdfpaan
- **Extension ID:** `dgkdffnhoianjfplkgjagifhljdfpaan`
- **Versão atual preparada:** `v1.18.2`

---

## 1. Gerar e validar o pacote da extensão

Na raiz do repositório, execute:

```powershell
node scripts/build.cjs
node scripts/verify.cjs
```

Isso gera e valida automaticamente:
- `dashboard-portal-tcemg.user.js` (userscript sincronizado a partir de `src/dashboard-core.js`);
- `dist/edge-extension/` (pasta pronta para carregar localmente no Edge);
- `dist/dashboard-portal-tcemg-edge-v1.18.2.zip` (pacote com `manifest.json` na raiz e separadores `/` pronto para upload no Partner Center).

---

## 2. Atualização da extensão no Microsoft Partner Center (`v1.18.2`)

1. Acesse o [Microsoft Partner Center — Edge Add-ons](https://partner.microsoft.com/dashboard/microsoftedge) e abra a extensão **Dashboard Portal do Servidor TCE-MG** (`dgkdffnhoianjfplkgjagifhljdfpaan`).
2. Em **Pacotes (Packages)**:
   - Faça upload do arquivo `dist/dashboard-portal-tcemg-edge-v1.18.2.zip` (confirme que o Partner Center reconheceu a versão **1.18.2** e o `Manifest Version 3`).
3. Em **Disponibilidade (Availability)**:
   - Confirme que **Visibilidade (Visibility)** continua como **Hidden (Oculto)**.
4. Em **Listagem da loja (Store listings)** → idioma **Português (Brasil)** (e inglês se houver):
   - **Ícone da loja (300×300):** `assets/icons/icon-300.png` (já enviado; só reenviar se quiser atualizar).
   - **Capturas de tela (máximo 6 imagens, exatamente `1280×800` PNG):** substitua pelas 6 capturas atualizadas em `docs/screenshots/edge-store/`:
     1. `01-dashboard-notificacoes-ferias.png` — Dashboard completo (Claro) com Central de Notificações, Jornada, Banco de Horas e novo card Contracheque com PDF em 1 clique.
     2. `02-calendario-home-expandido.png` — Modo Escuro (tema Oceano) + strip do Calendário expandido com próximos eventos agrupados.
     3. `03-perfil-e-organograma-sisorg.png` — Dados completos (CPF mascarado + toggle de aniversário) e Modal de Hierarquia da Unidade (SISORG).
     4. `04-frequencia-anual-calendario.png` — Calendário moderno de Frequência Anual (12 meses com filtro por legenda e seletor de ano integrado).
     5. `05-subpagina-slim-e-dados.png` — Subpágina com Perfil Slim expansível, breadcrumb tematizada e skin PrimeFaces.
     6. `06-login-e-mobile-responsivo.png` — Tela de Login responsiva (com seletor de aparência e reCAPTCHA intacto) + Dashboard mobile.
   - **URL da Política de Privacidade:**
     `https://github.com/gabrielgbs/dashboard-portaldoservidor-tcemg/blob/main/PRIVACY.md`
   - **Resumo sugerido (Short description — PT-BR):**
     > Extensão não oficial que moderniza o Portal do Servidor TCE-MG com dashboard, temas claro/escuro, PDF do contracheque em 1 clique, calendário e notificações.
   - **Novidades desta versão (What's new — PT-BR):**
     ```text
     Novidades da v1.18.2:
     • Visualização do PDF do contracheque em 1 clique (destaque e 2 folhas anteriores clicáveis) em nova aba com barra superior temática, título limpo e botão "Salvar" com nome organizado (Contracheque_<codigo>.pdf) — e download direto otimizado no Android.
     • 5 esquemas de cores com Modo Claro, Escuro e Auto (Institucional, Oceano, Esmeralda, Grafite e Alto Contraste), com carregamento instantâneo sem flash (Anti-FOUC).
     • Canal de comunicados e campanhas do TCE-MG (ex.: Banco de Talentos) com avisos amigáveis na Home e na Central de Notificações.
     • Novo visual centralizado, sidebar recolhível no desktop, skin moderna nas subpáginas PrimeFaces, breadcrumb 100% tematizada e controle de aniversário na Intranet modernizado em formato Toggle Switch.
     ```
5. **Notas para certificação (Notes for certification — cole em inglês para agilizar a revisão, especialmente pela permissão `raw.githubusercontent.com`):**
   ```text
   This is an unofficial productivity companion extension intended strictly for employees who already hold valid credentials for the internal portal https://portalservidor.tce.mg.gov.br.
   Because access requires institutional employee authentication, reviewers without credentials can verify the responsive login UI and theme switcher directly at https://portalservidor.tce.mg.gov.br/sightWebPortal/login/login.jsf.

   All processing is 100% client-side with zero external backend servers, analytics, or telemetry:
   - host_permissions for https://portalservidor.tce.mg.gov.br/*: reads the user's own authenticated attendance, time-bank, annual calendar, and payslip pages to render the summary dashboard, open the user's payslip PDF on click, and deliver local reminders.
   - host_permissions for https://tcemggovbr-my.sharepoint.com/* and https://tcemggovbr.sharepoint.com/*: optionally fetches the logged-in employee's Microsoft 365 profile photo using existing browser cookies (converted locally to a data URL to comply with the portal's CSP).
   - host_permissions for https://sisorg.tce.mg.gov.br/*: fetches public institutional org-chart JSON and public manager photos strictly on user click to display the unit hierarchy modal.
   - host_permissions for https://raw.githubusercontent.com/*: performs an anonymous, read-only GET (cached locally for 6 hours, sending zero cookies or user data) of this project's static announcements file (https://raw.githubusercontent.com/gabrielgbs/dashboard-portaldoservidor-tcemg/main/config/avisos.json) to display optional institutional reminders (e.g., internal HR campaigns). All URLs in announcements are validated against a strict HTTPS allowlist (tce.mg.gov.br, Microsoft 365, Google Forms, and this GitHub repository).
   - notifications & alarms: deliver local OS reminders (end of workday, 6h30 break notice, time-bank alerts, new payslip, probation/vacation deadlines) even when the portal tab is closed.
   - storage: stores strictly local preferences (workday target, color theme, notification toggles, cached profile photo/org-chart/calendar/announcements, and notification deduplication flags).
   ```
6. Clique em **Salvar (Save)** e depois em **Publicar (Publish)** para enviar à certificação.

---

## 3. Testar localmente antes do upload

1. Abra `edge://extensions/` e ative o **Modo de desenvolvedor**.
2. Desative temporariamente o userscript no Tampermonkey (para evitar duplicação).
3. Clique em **Carregar sem pacote** (*Load unpacked*) e selecione `dist/edge-extension`.
4. Valide o Dashboard, a troca de temas (Claro/Escuro), o clique em um contracheque (aba visualizadora + `Salvar`), a Central de Notificações e o clique no ícone da extensão.
