# AGENTS.md — Dashboard Portal do Servidor TCE-MG

Guia de contexto técnico, convenções e regras obrigatórias para agentes trabalhando neste repositório (localmente ou via Antigravity Web).

---

## 1. Arquitetura Single-Codebase

Todo o código da interface e lógica do portal vive em uma única base, compilada para **Extensão Microsoft Edge/Chrome (Manifest V3)** e **Userscript (Tampermonkey)**:

- **Fontes editáveis (edite apenas aqui):**
  - `src/core/` — módulos JS ordenados por responsabilidade (`01-config.js` a `19-bootstrap.js`), concatenados em Node puro pelo `scripts/build.cjs` dentro de uma única IIFE (zero `npm`/`node_modules`):
    - `01-config.js` (IDs, `APP_VERSION`, `CHANGELOG_URL`, contratos) · `02-themes.js` (`ThemeManager`) · `03-anti-fouc.js` (`AntiFouc`) · `04-runtime-state-utils.js` (`RuntimeBridge`, `Storage`, `state`, `Utils`, `Icons`)
    - `05-portal-client.js` (`PortalClient` HTTP/JSF, `/gerarHash/`, PDF contracheque) · `06-parsers.js` (`Parsers`) · `07-domain-rules.js` (`Domain`, `Probatorio`, `FeriasAnual`)
    - `08-avisos-externos.js` (`AvisosExternos`) · `09-calendario-home.js` (`CalendarioHome`) · `10-notifier-m365.js` (`Notifier`, `M365Photo`) · `11-sisorg.js` (`SisorgOrg`)
    - `12-shell-navbar.js` (`NavbarTop`, `PortalShell`) · `13-notification-center.js` (`NotificationCenter`) · `14-home-render.js` (renderização Home) · `15-home-controller.js` (DOM, polling, PDF viewer e eventos)
    - `16-subpages-slim.js` (Perfil Slim e AJAX observer) · `17-login.js` (Login responsivo) · `18-frequencia-anual.js` (`FrequenciaAnual`) · `18b-curriculum-vitae.js` (`CurriculumVitae`) · `19-bootstrap.js` (`DOMContentLoaded`)
  - `src/styles/` — folhas CSS dedicadas (`themes.css`, `early-antifouc.css`, `sisorg-modal.css`, `navbar.css`, `shell.css`, `notif-center.css`, `home.css`, `subpages.css`, `login.css`, `frequencia-anual.css`, `curriculum-vitae.css`), injetadas em build-time nos placeholders `/*__CSS:<arquivo>.css__*/`.
  - `src/userscript-header.txt` — cabeçalho Tampermonkey (`@match`, `@grant`, `@connect`, `@updateURL`).
  - `src/extension/manifest.json` — **fonte única da versão** (`version`) e permissões MV3.
  - `src/extension/background.js` — service worker MV3 (alarmes, notificações, proxies M365/SISORG/avisos).
  - `assets/icons/` — ícones PNG (`16`, `32`, `48`, `128`, `300`).
- **Artefatos gerados por `node scripts/build.cjs` (não editar manualmente):**
  - `dashboard-portal-tcemg.user.js` — userscript autocontido na raiz (versionado no Git para atualização via GitHub Raw).
  - `dist/edge-extension/` — extensão MV3 pronta para *Carregar sem pacote* (ignorada no Git).
  - `dist/dashboard-portal-tcemg-edge-v<versao>.zip` — pacote pronto para Edge Add-ons Store / GitHub Release (ignorado no Git).
- **Demais diretórios:**
  - `scripts/build.cjs` e `scripts/verify.cjs` — build e suíte de verificação/regressão.
  - `mocks/` — snapshots HTML/XML sanitizados e previews locais (`preview.html`, `preview-subpagina.html`, `preview-frequencia-anual.html`, `preview-curriculum.html`, `preview-login.html`).
  - `config/avisos.json` — canal externo de comunicados/campanhas lido via `raw.githubusercontent.com` (`config/README.md` documenta o schema e `config/avisos.exemplo.json` traz modelos).
  - `docs/` — screenshots do `README.md` (`docs/screenshots/`) e guia de publicação (`docs/EDGE_STORE_SUBMISSION.md`).
  - `PRIVACY.md`, `CHANGELOG.md`, `README.md`.

---

## 2. Comandos de Build e Validação

Sempre execute ambos após qualquer alteração em `src/`:

```bash
node scripts/build.cjs
node scripts/verify.cjs
```

- `build.cjs` sincroniza `@version` e `APP_VERSION` a partir de `src/extension/manifest.json`, gera o userscript, a pasta `dist/edge-extension/` e o `.zip`, e valida sintaxe (`node --check`) de todos os JS gerados.
- `verify.cjs` executa a bateria completa de regressões estruturais, testes unitários de domínio (férias, probatório, agrupamento de calendário, allowlist de avisos), blindagem de `border-radius`, sincronia de versão e checagem de privacidade/PII.

---

## 3. Restrições e Convenções Obrigatórias

1. **Blindagem de `border-radius` contra o Metronic (`components.css`):**
   - O portal aplica `div, input, select, textarea, span, img, table, label, td, th, p, a, button, ul, code, pre, li { border-radius: 0 !important; }`.
   - **100% das declarações `border-radius` em `src/core/*.js` e `src/styles/*.css` devem conter `!important`** (regra verificada automaticamente pelo `scripts/verify.cjs`).
2. **Compatibilidade com sandbox do Tampermonkey (`MouseEvent`):**
   - **Nunca passe `view: window`** em `new MouseEvent(...)`. Em userscripts com `@grant`, `window` é um `Proxy` e passa a lançar `TypeError`.
3. **Nomenclatura do tema `Alto Contraste`:**
   - **Nunca use termos ligados a daltonismo** na UI, textos, comentários ou identificadores do esquema `alto-contraste` (paleta acessível Okabe-Ito Laranja Terracota `#A83200`/`#FB923C` + Azul `#005B8F`/`#38BDF8`, contraste WCAG AAA).
4. **Privacidade — Zero PII real no repositório:**
   - Nunca inclua nomes, matrículas, CPFs, datas de nascimento, cidades, e-mails, valores salariais ou tokens `valorHashPagina` reais em `mocks/`, testes, screenshots, docs ou commits.
   - Use apenas a persona fictícia padrão dos mocks (`Maria Clara Ferreira Souza`, matrícula `40192`, login `maria.souza`, CPF `000.000.000-00`).
5. **Fluxo de branches (especialmente via Antigravity Web):**
   - Nunca faça force-push nem reescreva histórico em `main`.
   - Ao desenvolver funcionalidades ou correções via Antigravity Web (ou para validação remota/mobile via link GitHub Raw), trabalhe em branch dedicado (`feat/<slug>`, `fix/<slug>` ou `remote/YYYYMMDD-<slug>`) e só incorpore na `main` / feche release após validação.
6. **Idioma:** UI, comentários, mensagens de commit e documentação em Português (Brasil).
7. **Escape de IDs JSF (`\\:`) em `src/styles/*.css`:**
   - Como `scripts/build.cjs` injeta os `.css` dentro de *template literals* JS (`` `/*__CSS:...*/` ``), seletores com `:` no ID (ex.: `#formulario\\:divCabecalho`) **devem usar barra invertida dupla (`\\:`)**. Uma barra simples (`\:`) vira `:` no CSS final e faz o navegador descartar toda a lista de seletores da regra (verificado automaticamente pelo `scripts/verify.cjs`).

---

## 4. Peculiaridades Mapeadas do SIGESP / PrimeFaces 4.0

- **Rota intermediária `/gerarHash/`:** submissões de menu JSF redirecionam para `/sightWebPortal/gerarHash/view/xhtml/...`, que responde **HTTP `200`** (~200 bytes com redirect HTML/JS para `?valorHashPagina=...`). Todo fluxo via `fetch()` deve usar `PortalClient._seguirRedirectHtmlSeNecessario()`.
- **`enctype="multipart/form-data"` em submenus:** `<form id="formulario">` em `paginaListarMenu.jsf` e `pesquisarFolhaContracheque.jsf` usa `multipart/form-data`. Sempre respeite o `enctype` real do formulário via `PortalClient._postForm()` (`FormData` vs `URLSearchParams`).
- **Download / visualização do PDF de Contracheque:**
  - `GET` direto em `pesquisarFolhaContracheque.jsf` lista as folhas, mas **não inicializa o backing bean** (o botão `Baixar` aparece quebrado como `ui-button`).
  - Cadeia obrigatória (`PortalClient.obterPdfContracheque()`): **Home fresca (`GET` para `ViewState` e `formMenu:campoHashPaginaMenu` válidos) → `POST #formMenu` (`Pagamento`) → `/gerarHash/` → `POST #formulario` multipart (`Contracheque`) → `/gerarHash/` → AJAX `rowSelect` no `data-rk` → `POST` multipart no botão `Baixar`**.
  - O servidor devolve os bytes do PDF diretamente no corpo do `POST` com `Content-Type: application/force-download` e filename genérico `ContraCheque.pdf`; o cliente valida os bytes mágicos `%PDF-` e reempacota como `Blob` `application/pdf` com nome limpo `Contracheque_<codigo>.pdf`.
  - **Modo híbrido (`suportaPdfInline()`):** no **Desktop**, abre nova aba sincronamente no clique (evitando bloqueador de pop-ups) e renderiza barra superior temática de `44px` + botão **`Salvar Contracheque_<codigo>.pdf`** (`Ctrl+S`/`Cmd+S`) + `<iframe>` do viewer nativo. No **Android** e navegadores com `navigator.pdfViewerEnabled === false`, não abre aba (evitando aba presa em carregamento) e faz download direto com nome limpo.
- **Toggle de aniversário na Intranet (`moverControleAniversario`):** o campo nativo fica em `.campoFormulario.campoTres` (irmão do `<fieldset>` dentro de `.divPrincipalFicha`) e é um PrimeFaces `p:autoComplete` (`data-item-value="S"/"N"`). É realocado na gaveta expandida do Hero e substituído visualmente por um Toggle Switch que aciona `itemSelect` AJAX (com fallback direto via `POST partial/ajax` + sincronização de `ViewState`).
- **Cores inline legadas (`!important`):**
  - `PortalShell.tematizarBreadcrumb()` substitui cores inline legadas (como `#D67F00 !important` em segmentos intermediários da `.page-bar`) pelas variáveis reativas `--tc-brand-text` e `--tc-text-secondary` no boot, no `load` e após AJAX do PrimeFaces.
  - `PortalShell.tematizarTitulosSidebar()` vincula títulos de seção legados da barra lateral a `--tc-brand-text`.
- **Anti-FOUC (`document_start`):** `ThemeManager.iniciarPrecoce()` + `AntiFouc` executam em `document_start` (com fail-safe de `1800ms`) para evitar flash do layout legado ou do modo claro antes do `DOMContentLoaded`.
- **Curriculum Vitae Unificado (`18b-curriculum-vitae.js` / `curriculum-vitae.css`):**
  - Ativa em `paginaListarMenu.jsf` apenas quando o formulário contém os 6 submenus do currículo (`pesquisarCurriculumExperiencia.jsf`, `pesquisarCurriculumInstrucao.jsf`, `pesquisarCurriculumTreinamento.jsf`, `pesquisarCurriculumFerramenta.jsf`, `pesquisarCurriculumTrabPublicado.jsf`, `pesquisarCurriculumInteresse.jsf`), excluindo a visão pai `Dados Cadastrais` (`Ficha Cadastral` / `Serviço Médico`).
  - Todas as 6 telas usam `#formulario:tabelaResultado` (`data-rk`), `#formulario:panelOpcoes` (`btn_inserir`, `btn_editar`, `btn_excluir` via AJAX) e formulários `manterCurriculum*.jsf` (sem `p:fileUpload`, botões `.salvar_tela_insercao` e `.voltar_tela_insercao`).
  - Inclusão/edição abre o formulário oficial em modal com `<iframe>` same-origin tematizado (`#tcemg-cv-iframe`); `window !== window.top` (em `03-anti-fouc.js` / `19-bootstrap.js`) e `@noframes` (no userscript) impedem reinjeção do dashboard dentro do iframe.
  - Atenção ao cabeçalho em subpáginas: `.page-bar` (breadcrumb) fica **dentro** de `#formulario:divCabecalho`, portanto para ocultar apenas a ficha legada e seu separador use `#formulario\\:divCabecalho > :not(.page-bar)` e nunca oculte `#formulario\\:divCabecalho` inteiro.

---

## 5. Checklist Padrão de Release

1. Atualizar `"version"` em `src/extension/manifest.json`.
2. Documentar as alterações em `CHANGELOG.md` e atualizar a versão citada em `README.md`.
3. Rodar `node scripts/build.cjs` e `node scripts/verify.cjs` (100% PASS).
4. Revisar `git status` e `git diff` garantindo zero PII e zero arquivos temporários.
5. Fazer commit na `main`, criar tag anotada `v<versao>` e enviar (`git push origin main v<versao>`).
6. Publicar GitHub Release (`gh release create v<versao>`) anexando `dist/dashboard-portal-tcemg-edge-v<versao>.zip` e `dashboard-portal-tcemg.user.js`.
