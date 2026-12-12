# Changelog

Todas as mudanças notáveis neste projeto serão documentadas neste arquivo.

O formato segue [Keep a Changelog](https://keepachangelog.com/pt-BR/1.1.0/) e o versionamento segue [Semantic Versioning](https://semver.org/lang/pt-BR/).

## [1.18.2] - 2026-12-12

### Melhorado
- **Visualizador de contracheque em nova aba com barra superior temática e botão `Salvar` nomeado (Desktop):**
  - Substituído o download automático simultâneo no Desktop por uma aba de visualização limpa com título organizado (`Contracheque <código> — TCEMG`), barra superior discreta de `44px` sincronizada com os tokens do tema ativo (Claro/Escuro e paleta selecionada) e botão **`⬇ Salvar Contracheque_<código>.pdf`** (também acionável via `Ctrl+S` / `Cmd+S`), evitando poluir a pasta *Downloads* em consultas rápidas e eliminando o nome genérico de `blob:` ao salvar.
  - Mantido o comportamento de download direto com nome organizado (`Contracheque_<código>.pdf`, sem abrir aba vazia) no **Edge Android** e em navegadores sem visualizador inline de PDF.

## [1.18.1] - 2026-12-11

### Corrigido & Melhorado
- **Comportamento híbrido do PDF do contracheque (Android + Desktop com nome organizado):**
  - **Correção no Edge Android / navegadores sem visualizador inline (`suportaPdfInline()`):** detecta Android e `navigator.pdfViewerEnabled === false` para não abrir nenhuma aba vazia/travada em *"Gerando PDF..."*, disparando apenas o download direto com nome limpo (`Contracheque_<codigo>.pdf`, ex.: `Contracheque_13-2026-013.pdf`) e texto contextual (*"Baixando..."* / *"Toque em uma folha para baixar o PDF"*).
  - **Nome limpo também no Desktop:** ao clicar em um contracheque no PC, o arquivo `Contracheque_<codigo>.pdf` é salvo automaticamente com nome organizado ao mesmo tempo em que o PDF abre em nova aba no visualizador nativo (eliminando o nome genérico de `blob:` ao salvar).
  - **Rede de segurança no Desktop:** caso o usuário tenha ativado *"Sempre baixar PDFs"* nas configurações do navegador desktop, a aba de carregamento (`data-tc-pdf-loading="1"`) fecha automaticamente após `2,2s` para nunca ficar presa.

## [1.18.0] - 2026-12-11

### Adicionado & Melhorado
- **Visualização direta do PDF do contracheque em 1 clique no Card de Contracheque:**
  - **Destaque e histórico clicáveis:** tanto o contracheque mais recente (em caixa interativa `.tc-payslip-featured` com pílula `📄 PDF`) quanto as **2 folhas anteriores** listadas no card agora abrem o PDF diretamente em uma nova aba no visualizador nativo do navegador — sem precisar navegar pela tabela legada do portal.
  - **Layout mais leve e consistente com os demais cards:** removido o antigo botão primário pesado no rodapé do card e adicionado o link discreto **`Todos ↗`** no cabeçalho ao lado do badge (`Disponível` / `Atualizado`), padronizando os 3 cards da Home (`Ponto ↗`, `Detalhes ↗`, `Todos ↗`), acompanhado de rodapé sutil (*"Clique em uma folha para visualizar o PDF"*).
  - **Fluxo completo compatível com o SIGESP/JSF (`PortalClient.obterPdfContracheque`):** reproduz silenciosamente a cadeia oficial de inicialização do backing bean (**Home fresca → Menu `Pagamento` → rota intermediária `/gerarHash/` → Submenu `Contracheque` com `multipart/form-data` → AJAX `rowSelect` na folha selecionada → `POST` multipart no botão `Baixar`**), valida os bytes `%PDF-` e converte o MIME legado `application/force-download` para `application/pdf` para exibição inline.
  - **Aba imune a bloqueador de pop-ups e feedback visual:** abre a aba sincronamente no clique com tela de carregamento que acompanha o tema ativo (claro/escuro + cor da paleta), além de spinner individual no item clicado e toast amigável em caso de erro ou sessão expirada.
  - **Navegação `Todos ↗` inicializada:** clicar em `Todos ↗` também passa pelo fluxo oficial do menu `Pagamento → Contracheque`, garantindo que a subpágina abra com o botão nativo **`Baixar`** funcionando corretamente (evitando o estado legado `ui-button` de acesso por URL direta).

## [1.17.2] - 2026-12-11

### Corrigido
- **Blindagem de cantos arredondados (`border-radius`) contra o reset global do Metronic:**
  - Adicionado `!important` em todas as **96** regras de `border-radius` que ainda eram sobrescritas pelo `components.css` do portal (`div, input, select, span, a, button, li { border-radius: 0 !important }`), restaurando o visual fiel dos mocks em 100% dos elementos: **ponto piscante circular (`.tc-pulse`)** quando o servidor está em expediente, contador/indicador da Central de Notificações, avatar, pílulas, botões, toggle de aniversário na Intranet, banners, badges, barra de progresso, registros de ponto, seletor de jornada, caixas do Banco de Horas, strip/gaveta do calendário, popovers, modais, menu lateral e tela de Login.
- **Tematização completa da breadcrumb (`.page-bar`) em todos os esquemas de cores:**
  - Adicionado `PortalShell.tematizarBreadcrumb()` (executado no boot, no `load` e após atualizações AJAX do PrimeFaces) para substituir cores inline legadas com `!important` (como o laranja `#D67F00` em segmentos intermediários como *Dados Cadastrais* e *Ficha Cadastral*) pelas variáveis reativas `--tc-brand-text` e `--tc-text-secondary`, acompanhando instantaneamente os 5 esquemas de cores e os modos claro/escuro.

## [1.17.1] - 2026-12-11

### Corrigido & Melhorado
- **Restauração e modernização do controle *"Disponibilizar dia e mês de aniversário na Intranet"* no Card Hero expandido:**
  - Corrigida a busca em `moverControleAniversario()` para localizar o bloco nativo `.campoFormulario.campoTres` mesmo quando ele é irmão direto do `<fieldset>` dentro de `.divPrincipalFicha`, com rechecagem pós-`load` para o boot em `document_start`.
  - Substituído visualmente o antigo `p:autoComplete` Aristo por um **Toggle Switch moderno (`Sim` / `Não`)** integrado aos 5 esquemas de cores (Claro, Escuro e Alto Contraste), mantendo o componente nativo dentro de `<form id="formulario">` e acionando o salvamento AJAX `itemSelect` do PrimeFaces silenciosamente (com correção de `MouseEvent` compatível com o sandbox do Tampermonkey e fallback direto via `POST` JSF `partial/ajax` com atualização de `ViewState`).

## [1.17.0] - 2026-12-11

### Adicionado
- **Canal Externo de Avisos e Campanhas (`config/avisos.json`):**
  - Lê comunicados declarativos hospedados em `config/avisos.json` na branch `main` (via `raw.githubusercontent.com`), com cache local de **6 horas** em `localStorage` (exibição imediata em `0ms`, revalidação em segundo plano, atualização forçada pelo botão *Atualizar* e falha silenciosa se offline).
  - **Primeiro comunicado ativo:** convite amigável do **Banco de Talentos TCE-MG** (*"Participe do nosso banco de talentos e ajude a melhorar o TCEMG!"*) com botão **`Atualize seu currículo agora!`** navegando direto para **Curriculum Vitae** ao lado do botão **`Já atualizei`**.
  - **Novos tons visuais positivos e informativos (`positive` e `info`)** em todos os 5 esquemas de cores (Claro, Escuro e Alto Contraste): banners na tela inicial com botão CTA preenchido (`.tc-banner-btn-cta`), cards na Central de Notificações (`.tc-nc-cta-btn`), badge do sino em cor amigável quando não há alertas críticos/amarelos e nova preferência *"Comunicados e campanhas do TCE-MG"* no sino.
  - **Links clicáveis seguros:** suporte a navegação por item da barra lateral (`ctaPortalMenu`, compatível com hash de sessão JSF) e URLs personalizadas (`ctaUrl`) protegidas por lista branca estrita (Portal do Servidor, `*.tce.mg.gov.br` incluindo `intranet.tce.mg.gov.br`, Microsoft 365 / Office 365, Google Forms e repositório do projeto).
  - **Agendamento fixo (`YYYY-MM-DD`) e recorrência anual automática (`MM-DD`):** suporta janelas anuais recorrentes (inclusive cruzando a virada de ano, como `12-15` a `01-15`) com renovação automática do ciclo de dispensa a cada ano (`ext:<id>:<ano>`).
  - **Documentação e modelo:** adicionados [`config/README.md`](./config/README.md) com referência completa de todos os atributos e [`config/avisos.exemplo.json`](./config/avisos.exemplo.json) pronto para copiar.
  - **Permissões e privacidade:** adicionados `https://raw.githubusercontent.com/*` em `manifest.json`, `@connect raw.githubusercontent.com` no userscript, proxy `TCEMG_FETCH_AVISOS_EXTERNOS` em `background.js` e atualização da `PRIVACY.md`.

## [1.16.0] - 2026-12-10

### Adicionado
- **Esquemas de Cores & Modo Claro / Escuro / Auto (`ThemeManager`) em 100% do portal:**
  - **5 esquemas de cores selecionáveis** (todos com versões **Claro** e **Escuro** calibradas em contraste WCAG):
    1. **Institucional** *(padrão)* — bordô TCE-MG clássico (`#9A1E1E` / `#C53030`).
    2. **Oceano** — azul corporativo sereno (`#1D4ED8` / `#2563EB`).
    3. **Esmeralda** — verde-petróleo suave (`#0F766E` / `#2DD4BF`).
    4. **Grafite** — carvão neutro minimalista (`#334155` / `#94A3B8`).
    5. **Alto Contraste** — paleta de alta distinção com Laranja Terracota como cor principal (`#A83200` / `#FB923C`), Azul para destaques e estados positivos (`#005B8F` / `#38BDF8`), Magenta para alertas críticos (`#8E105E` / `#F472B6`), bordas `1.5px` nítidas e contraste **WCAG AAA**.
  - **3 modos de luminosidade:** `Claro` (padrão), `Escuro` e `Auto` (acompanha `prefers-color-scheme` do sistema em tempo real).
  - **Seletor discreto sem poluir a interface:** ícone de paleta (`34×34px`, `#tcemg-nav-theme`) na barra superior ao lado da Central de Notificações (fechando mutuamente com o sino) + pílula discreta **`Aparência`** no rodapé da tela de Login.
  - **Troca instantânea (`0ms`) e carregamento sem flash no Modo Escuro:** `ThemeManager.iniciarPrecoce()` aplica `data-tc-theme`, `data-tc-mode` e `color-scheme` em `<html>` antes do `AntiFouc` em `document_start`, com persistência em `localStorage`.
  - **Cobertura completa da interface:** barra superior, menu lateral (incluindo títulos de seção legados sincronizados via `PortalShell.tematizarTitulosSidebar()`), Dashboard da Home, gaveta expandida do Calendário, gavetas *"Ver dados completos"* (Hero e Perfil Slim), Modal de Hierarquia SISORG, Central de Notificações e toasts, *Frequência Anual*, subpáginas PrimeFaces (cards, formulários, tabelas, paginador, diálogos, dropdowns/autocompletes, datepickers, menus Bootstrap e mensagens de validação) e tela de Login.
- **Galeria de temas no `README.md`:** adicionadas as comparações visuais das 4 variações adicionais em modo claro (`docs/screenshots/temas-modo-claro.png`) e modo escuro (`docs/screenshots/temas-modo-escuro.png`).

## [1.15.1] - 2026-12-10

### Adicionado
- **Rodapé clicável com marca unificada, versão sincronizada e link para o Changelog (Home e Tela de Login):**
  - Substitui `"Extensão Edge"` por **`Dashboard Portal do Servidor TCEMG · vX.Y.Z ↗`** (inteiro clicável, abrindo o `CHANGELOG.md` completo no GitHub em nova aba), visível tanto na tela inicial (Home) quanto abaixo do card de **Login** (permitindo conferir a versão instalada antes mesmo de autenticar).
  - `scripts/build.cjs` agora sincroniza automaticamente `APP_VERSION` no `content.js` e no `dashboard-portal-tcemg.user.js` a partir de `src/extension/manifest.json` (além da leitura dinâmica via `chrome.runtime.getManifest().version` no modo extensão).
- **Persistência do strip de calendário na Home:** salva em `localStorage` (`tcemg_dash_calendario_aberto_v1`) se o usuário deixou a gaveta de eventos do calendário expandida ou contraída, restaurando a preferência nas próximas visitas.
- **Auto-atualização nativa no Tampermonkey (`@updateURL` / `@downloadURL`):** adicionados os metadados de atualização apontando para a URL raw oficial em `main` e atualizado o `README.md` com o passo a passo de instalação por URL + atualização automática.

### Corrigido
- **Regressão na *Frequência Anual* (`pesquisarFrequenciaAnual.jsf`):**
  - Restaurada a ocultação do `<fieldset>` vazio **Pesquisa / Ano** acima do calendário (`display: flow-root !important` da `v1.15.0` estava sobrepondo `.tcemg-ficha-hidden`).
  - Restaurado o alinhamento e a largura do seletor de ano **`ANO [2026][▾]`** (isolada a regra genérica `.ui-autocomplete.campoComponente` com `:not(.tc-cal-year-box)` e reforçada a especificidade de `#tcemg-freq-anual-root`, evitando que a seta sobrepusesse os dois últimos dígitos do ano).

## [1.15.0] - 2026-12-09

### Adicionado
- **Centralização óptica real + Menu lateral recolhível no desktop (Opção 1C):**
  - **Compensação óptica automática (`>= 992px`):** em monitores largos (Full HD, 2K, Ultrawide), `.page-content` aplica `padding-right: clamp(28px, calc(100vw - 1260px - 260px - 28px), 288px)` enquanto a sidebar de `260px` está aberta, centralizando o dashboard e as subpáginas no **centro geométrico da tela** (e degradando suavemente em telas menores sem apertar o conteúdo).
  - **Botão hambúrguer (`☰`) unificado no desktop (`#tcemg-nav-sidebar-toggle`):** permite recolher e expandir o menu lateral com transição suave e persistência em `localStorage` (`tcemg_dash_sidebar_collapsed_v1`, já respeitado também no `AntiFouc` em `document_start`). Quando recolhida, o conteúdo centraliza usando a largura total do monitor.

### Corrigido & Melhorado
- **Alinhamento de formulários PrimeFaces legados (*Dados Pessoais*, *Endereço* e subpáginas):**
  - Sub-`.ui-panel` aninhados dentro de `fieldset` ou outro `.ui-panel` (seções internas e wrappers AJAX como `#formulario:panelCep` e `#formulario:panelTelefone`) agora permanecem transparentes com `display: flow-root`, eliminando os "túneis cinzas vazios" acima das seções e as caixas duplicadas em torno de *CEP* e *Telefone*.
  - Classes `.campoLinhaCompleta/Metade/Terco/Quarto` convertidas para larguras fluidas (evitando que campos da linha seguinte subam para a primeira linha em monitores largos e empilhando limpo em telas `<= 720px`).
  - Alinhamento de `.ui-autocomplete.campoComponente` (posicionamento absoluto da seta), superfícies suaves (`#F8FAFC`) em campos somente leitura (`:disabled`), alinhamento vertical de tabelas inline (`Período [data] até Hoje`) e estilo limpo para alertas `.ui-messages-error`.
  - **Paginador de tabelas (`.ui-paginator`):** controles alinhados em linha única com setas vetoriais limpas (`« ‹ 1 › »`) e seletor de registros por página nivelado.
- **Modais nativos do portal (`.ui-dialog`, `.ui-confirm-dialog` e backdrop desfocado):**
  - Vencida a especificidade do `estilo.css` (`#formulario .ui-dialog-titlebar.ui-widget-header`) que achatava e escurecia o cabeçalho; botão **Sim** em vinho cheio (`#9A1E1E`), botão **Não** em estilo secundário limpo e remoção da faixa branca vazia quando a pergunta está no título.
  - **Backdrop com desfoque unificado (`rgba(15, 23, 42, 0.52)` + `backdrop-filter: blur(2.5px)`):** aplicado a todos os `.ui-widget-overlay` (PrimeFaces na Home, Subpáginas e Login) e `.modal-backdrop` (Bootstrap), igualando todos os modais nativos do portal ao modal de hierarquia SISORG.
- **Persistência do Card de Perfil Slim após atualizações AJAX (`update="@form"` / `ViewRoot`):**
  - `iniciarObservadorSlimSubpagina()` observa `document.documentElement` e remonta o Perfil Slim sincronamente na microtask do `MutationObserver` sempre que o PrimeFaces substitui `<form id="formulario">` ou `#formulario:divCabecalho` (ao clicar em *Salvar*, *Inserir*, *Alterar* ou exibir erros de validação), com ocultação CSS segura condicionada a `:has(#tcemg-slim-root)`.
  - Observador da *Frequência Anual* atualizado para observar `.page-content`.
- **Botão `Início` em sessão expirada:** `voltarParaInicio()` passa a navegar via GET direto (`window.location.href = URLS.home`), abrindo a Home quando logado ou redirecionando imediatamente para a tela de Login quando a sessão expirou.

## [1.14.1] - 2026-12-09

### Corrigido
- **Eliminação do flash do estilo antigo (Anti-FOUC em `document_start` — Opção A cirúrgica):**
  - **Carregamento em `document_start` + inicialização no `DOMContentLoaded`:** `manifest.json` (`run_at: "document_start"`) e userscript (`@run-at document-start`) passam a atuar antes do primeiro frame pintado pelo navegador, sem adicionar novas permissões.
  - **Shell moderno no frame 0 (Home e Subpáginas):** aplica imediatamente a barra superior vermelha, sidebar lateral branca, fundo `#F4F6F9`, centralização em `1260px` e drawer fechado no mobile, ocultando apenas os blocos legados que serão substituídos até o `DOMContentLoaded` (com reordenação final dos `<style id="tcemg-*">` ao fim do `<head>` e trava de segurança *fail-safe* de `1,8s`).
  - **Tela de Login sem flash:** aplica o fundo neutro `#F6F7F9` de imediato com transição limpa de opacidade no `body`, sem interferir no reCAPTCHA, e limpa automaticamente regras precoces de subpágina caso uma sessão expirada redirecione para o Login.
  - **Zero flash na troca de ano da *Frequência Anual*:** mantém `table.frequenciaAnual` e `#legendaFrequenciaAnual` ocultos continuamente via CSS (`html.tcemg-freq-anual-page:not(.tcemg-freq-show-orig)`) durante atualizações AJAX do PrimeFaces, com `MutationObserver` sincronizado via `requestAnimationFrame` (em vez de debounce de `90ms`).
  - **Preservação do título original da aba:** `ORIGINAL_TITLE` passa a ser atualizado no `DOMContentLoaded` para capturar corretamente o `<title>` quando o script inicia antes do `<head>` concluir o parse.

## [1.14.0] - 2026-12-09

### Melhorado
- **Skin leve e não-destrutiva nas subpáginas legadas PrimeFaces 4 (`body.tcemg-subpage-active`):**
  - **Painéis & Fieldsets:** `.ui-panel` (exceto `.botoes_acao`) e `fieldset` transformados em cards brancos limpos (`border-radius: 11px`, borda `#E5E7EB`, sombra sutil), com `.ui-panel-titlebar` e `<legend>` discretos no padrão do dashboard.
  - **Remoção da moldura amarela/bege externa** em subpáginas de menu (ex.: *Aposentadoria*, *Frequência*, *Dados Funcionais*) via CSS `:has(> .ui-panel:not(.botoes_acao))`, preservando o espaçamento de colunas Bootstrap (`col-*`).
  - **Inputs, Selects & Botões:** `.ui-inputfield`, `.ui-selectonemenu`, `<input>`, `<select>` e `<textarea>` com cantos `8px` e foco vinho suave; botões PrimeFaces de texto em **vinho cheio (`#9A1E1E`)**, preservando intactos botões só-ícone e widgets internos (como o seletor de ano da *Frequência Anual*).
  - **Tabelas (`.ui-datatable`), Paginadores e Diálogos (`.ui-dialog`):** container arredondado com scroll horizontal seguro no celular, cabeçalhos limpos `#F8FAFC` alinhados à esquerda nas listagens (preservando `.tabelaSaldo`), hover suave e linha selecionada (`.ui-state-highlight`) em vinho claro `#FDF2F2` com filete esquerdo `#9A1E1E`.
- **Unificação do chip "Próximo evento" na *Frequência Anual*:**
  - `FrequenciaAnual.encontrarProximoEvento` passa a reutilizar o mesmo motor `CalendarioHome` da Home (`v1.12.0`), exibindo a cor oficial da legenda, férias/licenças além de feriados/recesso, ponte sobre fins de semana/feriados internos e virada de ano em cache.
- **Acessibilidade de teclado (`:focus-visible`):**
  - Anel de foco consistente (`2px solid #9A1E1E; outline-offset: 2px`) em todos os controles do dashboard e da sidebar, e em branco translúcido na barra superior vermelha — visível apenas ao navegar por teclado (`Tab`).

## [1.13.0] - 2026-12-08

### Melhorado
- **Centralização & Contraste de Superfície em Monitores Grandes (`PortalShell` — Home e todas as subpáginas):**
  - Container principal centralizado (`max-width: 1260px; margin-inline: auto`) na Home (`#tcemg-dash-root`) e em todas as subpáginas (`#formulario`, Card Slim e Frequência Anual), eliminando o vazio lateral em monitores Full HD / 2K / Ultrawide.
  - Fundo neutro suave (`#F4F6F9`) em `.page-content` destacando os cards brancos (`#FFFFFF`) com profundidade natural, e `.page-container` em Flexbox com altura 100% sincronizada entre sidebar e conteúdo no desktop (`>= 992px`), sem cortes no rodapé.
  - Breadcrumb (`.page-bar`) limpo, transparente e alinhado ao mesmo eixo central de `1260px`.
- **Sidebar Lateral Branca Moderna & Menu Unificado em 2 Comportamentos:**
  - Tema branco limpo (`#FFFFFF` + divisória `1px #E5E7EB`), títulos de seção em vinho (`#9A1E1E`), itens com cantos arredondados sem vazamento escuro nos `<li>` ativos, hover suave e submenus com linha guia lateral.
  - **2 comportamentos consistentes:** **Fixo à esquerda** no desktop (`>= 992px`) e **Gaveta lateral deslizante à esquerda (*off-canvas drawer*) com fundo escurecido (*backdrop*)** em todas as telas médias e pequenas (`<= 991px`), com rolagem interna própria, abertura instantânea pelo `[☰]` e fechamento ao clicar fora ou apertar `Esc`.
- **Remoção de Redundâncias & Alinhamento da Barra Superior:**
  - Sino de Notificações (`🔔`) unificado apenas na barra superior vermelha (removido do Card Hero na Home).
  - Botão `Início` unificado apenas na barra superior vermelha (removido do Card Slim nas subpáginas) e alinhado rente ao logotipo oficial `dgp Portal do Servidor` no desktop (`background-size: auto 32px`).
  - Suprimido o toast flutuante na Home para avisos que já exibem banner visível (Banco de Horas crítico, Contracheque novo/13º, Estágio Probatório e Férias Regulamentares), mantendo notificações desktop do sistema e toasts de tempo real.

## [1.12.0] - 2026-12-08

### Adicionado
- **Strip de Calendário & Gaveta Expansível na Home (abaixo dos 3 cards principais):**
  - Exibe em uma linha discreta o **próximo evento do calendário** (ou o **evento em andamento hoje**) com a cor oficial da legenda do SIGESP, período formatado naturalmente em português (ex.: *Recesso de 21 de dezembro a 6 de janeiro · em 13 dias*) e link direto **Consultar calendário ↗** para a *Frequência Anual*.
  - Botão expansível **Mês e próximos** com animação suave CSS Grid (`0fr` ↔ `1fr` + rotação da seta) que abre, sem sair da Home:
    - **Mini calendário mensal** (`D S T Q Q S S`) com destaque de **Hoje**, fins de semana em Slate neutro, cores oficiais do SIGESP, legenda compacta e setas **`‹` / `›`** para navegar entre os meses carregados.
    - **Lista de até 5 próximos eventos agrupados**, onde clicar em qualquer evento leva o mini calendário automaticamente para aquele mês.
  - **Agrupamento inteligente de períodos consecutivos (`CalendarioHome`):** inclui todas as categorias oficiais de eventos (*Férias*, *Férias Prêmio*, *Recesso*, *Feriado*, *Licenças/Afastamentos* e futuras), ignora *Sem vínculo* e *Desligado/Inativo*, e unifica blocos contínuos da mesma categoria mesmo quando separados por **fins de semana sem marcação** ou **feriados internos** (ex.: Natal dentro do Recesso) — mantendo categorias diferentes separadas.
  - **Consulta automática do ano seguinte (`ano + 1`) na virada do ano:** em dezembro (ou quando um evento encosta em `31/12` / não há mais eventos no ano atual), consulta automaticamente o próximo ano em `pesquisarFrequenciaAnual.jsf` para fechar intervalos como *Recesso de 21 de dezembro a 6 de janeiro* (com trava anti-duplicação e fallback gracioso).
  - **Cache local de 12 horas** em `localStorage`, atualizado automaticamente ao clicar em **Atualizar** na Home ou ao visitar a tela *Frequência Anual*.
- **Preview offline:** `mocks/preview.html` passa a simular o `GET` do ano atual e o `POST` do ano seguinte de `pesquisarFrequenciaAnual.jsf` (incluindo `?openCal=1`).

## [1.11.1] - 2026-12-07

### Melhorado
- **Barra superior unificada e responsiva (`NavbarTop` em Flexbox — Home e subpáginas):**
  - Assume o layout completo da `.page-header-inner` via CSS Flexbox, neutralizando conflitos de `float`, `position: fixed/absolute`, larguras fixas (`608px` / `450px` / `69px`) e o pseudo-elemento `| Menu` do tema legado (Metronic/`estilo.css`) em telas médias e celulares, preservando os controles nativos do Bootstrap (`collapse` do menu lateral e `dropdown-user`).
  - **Botão hambúrguer redesenhado (`.menu-toggler.responsive-toggler`):** ícone vetorial SVG (`34×34px`, borda translúcida, `border-radius: 9px`) seguindo a mesma linguagem visual dos demais botões da barra, posicionado à esquerda em telas `<= 991px`.
  - **Logotipo oficial preservado (`background-size: contain`, não clicável):** à esquerda no desktop (`>= 992px`) e centralizado entre os controles no tablet e celular (`<= 991px`).
  - **Botão `Início` responsivo nas subpáginas:** exibe ícone + texto `Início` no desktop e apenas o ícone `[🏠]` (`34×34px`) em telas `<= 991px`, ao lado do hambúrguer.
  - **Menu de perfil e sino à direita:** sempre alinhados em linha única sem quebra do nome de usuário; texto do usuário oculto em telas `<= 640px` e dropdown mantido flutuante (`position: absolute`) no celular.
  - Removido o posicionamento por JavaScript (`atualizarPosicaoBotaoBarra`) em favor de fluxo Flexbox nativo.
- **Animação suave ao expandir/recolher "Ver dados completos" (Card Hero na Home e Card Slim nas subpáginas):**
  - Transição fluida em CSS Grid (`grid-template-rows: 0fr` ↔ `1fr`) com deslize vertical sutil e `fade` de opacidade, recolhendo para exatamente `0px` quando fechado e respeitando `prefers-reduced-motion: reduce`.
  - Preservação do ícone SVG da seta no botão (`<span class="tc-toggle-label">`), fazendo a seta girar suavemente `0°` ↔ `180°` em sincronia com a expansão/recolhimento do card.
- **Previews offline atualizados:** `mocks/preview.html`, `mocks/preview-subpagina.html` e `mocks/preview-frequencia-anual.html` passam a replicar a estrutura `.page-header.navbar` e regras legadas do portal.

## [1.11.0] - 2026-12-03

### Adicionado
- **Aviso anual de Agendamento de Férias Regulamentares (`10/10` a `10/11`):**
  - Exibido todos os anos entre **10 de outubro e 10 de novembro** exclusivamente para **servidores** (`Vínculo` contendo *Servidor* e não desligados).
  - Segue o mesmo padrão visual do Estágio Probatório: banner amarelo (`is-warning`) até 8 dias antes, vermelho (`is-danger`) nos últimos `7 dias` até `10/11` (`0 dias`), sem link e com botão **Já agendei** (dispensa aquele ano em `localStorage`).
  - Novo toggle **Agendamento de férias regulamentares** nas preferências de notificação desktop (marcos deduplicados de abertura, `7 dias` e dia do vencimento).
- **Central de Notificações (ícone 🔔 no Card Hero + na barra superior vermelha em todas as páginas):**
  - Acumula todos os avisos ativos (Banco de Horas, Contracheque/13º, Estágio Probatório e Férias Regulamentares) mantendo também os banners na Home (**Opção 1**), com **badge numérico** sincronizado tanto no sino do Card Hero quanto no novo sino na barra superior vermelha (visível na Home e nas subpáginas).
  - Seção expansível **Dispensados recentemente** dentro do sino permitindo rever e **Reexibir** avisos fechados nos últimos 45 dias.
  - Botão **⚙️ (Preferências)** no cabeçalho da Central para alternar para os toggles de notificações desktop e botão **Testar**.
- **Preview offline:** adicionado cenário #7 (**Férias 10/10–10/11 + Central**) em `mocks/preview.html`.

## [1.10.0] - 2026-12-03

### Adicionado
- **Calendário de Frequência Anual reorganizado por meses e semanas (`Frequência > Frequência Anual` — `pesquisarFrequenciaAnual.jsf`):**
  - Converte a tabela horizontal legada em uma grade responsiva de **12 cards mensais (`D S T Q Q S S`)** (4 → 3 → 2 → 1 colunas via Container Queries).
  - **100% fiel aos dados e cores oficiais do SIGESP:** extrai dinamicamente as classes, rótulos e cores computadas de `#legendaFrequenciaAnual` e `table.frequenciaAnual` (*Férias*, *Férias Prêmio*, *Feriado*, *Recesso*, *Licenças/Afastamentos*, *Desligado/Inativo/Falecido*, *Sem vínculo* e qualquer nova categoria que venha a existir).
  - **Fins de semana em Slate neutro** (`#EEF2F6` / `#475569`), mantendo prioridade visual para eventos oficiais que caiam no sábado ou domingo (com indicador sutil de canto + tooltip completo).
  - **Legenda interativa clicável** com contagem de dias por categoria para filtrar o ano inteiro, destaque do **dia atual (Hoje)** e indicador de **próximo feriado/recesso** no cabeçalho.
  - **Seletor de Ano integrado ao cabeçalho (sem botão "Gerar"):** realoca e reestiliza o `ui-autocomplete` oficial de ano do PrimeFaces direto no topo do calendário (mantendo a lista oficial do servidor), ocultando o bloco legado `Pesquisa` + `Gerar` e disparando a atualização automaticamente ao escolher o ano.
  - **Botão `Ver tabela original` acima do painel:** exibe a tabela e a legenda originais imediatamente acima do novo calendário para ficarem sempre visíveis mesmo em telas de baixa altura.
- **Preview offline:** adicionado `mocks/preview-frequencia-anual.html` com dados 100% fictícios.

## [1.9.0] - 2026-12-02

### Adicionado
- **Lembrete de Avaliação de Desempenho (Estágio Probatório):** exibe automaticamente na faixa de **Alertas Prioritários** (`.tc-alerts-bar`) um aviso nos últimos **30 dias** antes de cada um dos **3 primeiros aniversários** da data de **Exercício** do servidor:
  - **Filtro de elegibilidade:** ativo exclusivamente para servidores com *Forma Ingresso* igual a **`Nomeação Cargo Efetivo`** (e não desligados).
  - **Captura automática da data de Exercício (zero requisições extras):** extraída automaticamente das subpáginas já consultadas em segundo plano (*Ponto*, *Banco de Horas*, *Contracheque*) e também ao navegar por qualquer subpágina com Faixa Slim (ex.: *Curriculum Vitae*, *Aposentadoria*), persistida em `localStorage` vinculada à matrícula.
  - **Escala visual de urgência + dispensa por ciclo:** banner amarelo (`is-warning`) de `30 a 8 dias` antes e vermelho (`is-danger`) nos últimos `7 dias` até o dia exato (`0 dias`), com botão discreto **Já concluí** para ocultar o lembrete apenas naquele ciclo/ano.
  - **Notificação desktop dedicada:** novo toggle **Avaliação do estágio probatório** no menu 🔔, com notificações deduplicadas em 3 marcos (`30 dias`, `7 dias` e no dia do vencimento).
- **Preview offline:** adicionado cenário #6 (**Estágio Probatório · 12 dias**) em `mocks/preview.html`.

## [1.8.1] - 2026-12-02

### Melhorado
- **Modal de Hierarquia da Unidade (SISORG):** setas conectoras entre os níveis agora são centralizadas horizontalmente entre os cards.
- **Seletor de Jornada Diária:** adicionada a opção de **4h** diárias (`4h | 6h | 7h | 8h`), mantendo **6h** como padrão.

## [1.8.0] - 2026-12-01

### Adicionado
- **Modal de Hierarquia da Unidade (Organograma Parcial via SISORG):** clicar no botão elevado da lotação/unidade — tanto no **Card Perfil (Home)** quanto na **Faixa Perfil Slim (Subpáginas)** — abre um modal limpo exibindo toda a cadeia hierárquica até a unidade do servidor, com nomes das unidades, chefias e fotos públicas das chefias.
- **Descoberta automática do organograma vigente (`sisorg.tce.mg.gov.br`):** identifica automaticamente a versão mais recente do `data.js` e o prefixo das fotos a partir da página pública do SISORG (com cache local de 24h e fallback offline), funcionando também fora da rede institucional.
- **Filtro de órgãos institucionais:** por padrão exibe os níveis com chefia física (omitindo nós institucionais como *Pleno* e *Presidência*), com checkbox no topo do modal (**Exibir órgãos institucionais**) para alternar sob demanda (preferência persistida em `localStorage`).
- **Link direto para o SISORG completo** (`https://sisorg.tce.mg.gov.br/organograma/organograma-2025-2026/`) no rodapé do modal e aviso amigável caso a lotação não seja encontrada automaticamente.
- **Botão `×` para fechar avisos prioritários:** permite dispensar individualmente os banners de novo contracheque (por código da folha, voltando automaticamente na próxima folha) e de Banco de Horas (por tipo, valor e mês atual, reaparecendo se o valor mudar ou virar o mês).
- **Documentação e capturas atualizadas:** adicionadas novas capturas mockadas (`docs/screenshots/home-organograma-modal.png` e `docs/screenshots/home-dados-completos.png`) no `README.md`.
- **Permissão adicionada:** `https://sisorg.tce.mg.gov.br/*` em `host_permissions` (`src/extension/manifest.json`), `@connect sisorg.tce.mg.gov.br` (`src/userscript-header.txt`) e documentação correspondente em `PRIVACY.md`.

## [1.7.0] - 2026-11-30

### Alterado
- **Substituição definitiva da ficha cadastral antiga por gaveta expansível no Card Perfil (Home) e na Faixa Slim (Subpáginas):** o painel legado de dados pessoais do SIGESP permanece sempre oculto via CSS (preservando os campos ocultos e `ViewState` do JSF no DOM).
- **Layout moderno e fluido de dados completos:** clicar em **Ver dados completos / Ocultar detalhes** expande a gaveta interna do próprio card, organizando automaticamente todos os campos preenchidos em **Dados Funcionais** e **Dados Pessoais** (grade responsiva adaptada para desktop e mobile).
- **Privacidade do CPF por padrão:** o campo CPF inicia mascarado (`•••.•••.•••-••`) com botão de olho (👁) para revelar ou ocultar sob demanda.
- **Preferência de aniversário preservada na Home:** o controle nativo *"Disponibilizar dia e mês de aniversário na Intranet"* é realocado discretamente dentro da gaveta expandida do Card Perfil (mantendo-se dentro de `<form id="formulario">` para preservar 100% do AJAX PrimeFaces).

## [1.6.1] - 2026-11-30

### Melhorado
- **Cache persistente (*Stale-While-Revalidate*) da foto do Microsoft 365:** a última foto válida do O365 agora fica salva permanentemente como fallback local (`localStorage` + espelhada em `chrome.storage.local` na extensão). Se a sessão do SharePoint expirar (muito comum no Edge Android), a foto salva continua sendo exibida sem regredir para a foto do SIGESP, revalidando silenciosamente em segundo plano a cada 7 dias ou ao clicar em **Atualizar**.

## [1.6.0] - 2026-11-30

### Adicionado
- **Extensão oficial Manifest V3 para Microsoft Edge** (`src/extension/manifest.json`, `src/extension/background.js`) pronta para publicação na Microsoft Edge Add-ons Store em modo **Hidden (Oculto)** com atualização automática.
- **Arquitetura de base única compartilhada (`src/dashboard-core.js` + `scripts/build.cjs`):** gera a partir do mesmo código-fonte tanto o userscript autocontido (`dashboard-portal-tcemg.user.js`) quanto a extensão MV3 (`dist/edge-extension/` e `.zip` pronto para upload no Partner Center).
- **Notificações em segundo plano mesmo com a aba fechada:** Service Worker MV3 usando `chrome.alarms` + `chrome.notifications` (alarmes precisos de fim de jornada, aviso prévio de 10 min e intervalo de 6h30 + polling leve de Ponto a cada 15 min e Contracheque/13º a cada 30 min, pausados automaticamente se a sessão expirar).
- **Clique no ícone da barra do Edge:** abre imediatamente uma nova aba no Portal do Servidor.
- **Ícone original** inspirado em duas figuras geométricas formando um coração em paleta bordô institucional (`assets/icons/icon-{16,32,48,128,300}.png`).
- **Política de Privacidade (`PRIVACY.md`)** e **Guia de Submissão na Edge Store (`docs/EDGE_STORE_SUBMISSION.md`)**.

## [1.5.1] - 2026-11-28

### Melhorado
- **Cache da foto do Microsoft 365** ampliado de 24 horas para **7 dias** em `localStorage` (mantendo revalidação manual ao clicar em **Atualizar**), melhorando a resiliência em dispositivos móveis.
- **Fallback intermediário do SharePoint:** caso `tcemggovbr-my.sharepoint.com` retorne `401`/erro, o script tenta automaticamente `tcemggovbr.sharepoint.com/_layouts/15/userphoto.aspx` antes de cair para a foto original do SIGESP.

### Documentação
- Adicionada galeria completa de screenshots (`docs/screenshots/`) cobrindo todos os 9 casos de uso mockados (Home em 5 cenários, Home Mobile, Subpágina Perfil Slim e Login Desktop/Mobile) no `README.md`.

## [1.5.0] - 2026-11-28

### Adicionado
- **Tela de Login responsiva (Desktop e Mobile)** cobrindo `/sightWebPortal/login/*` e raiz (`@match https://portalservidor.tce.mg.gov.br/sightWebPortal/*`): injeta `<meta name="viewport">` ausente nas páginas originais (`login.jsf` e `loginSessaoExpirada.jsf`) e aplica card moderno alinhado ao dashboard via CSS puro, preservando integralmente `<form>`, `<input>`, autofill de senhas, *Esqueci minha senha* e Google reCAPTCHA.
- Mock e preview offline da tela de login (`mocks/login.html` e `mocks/preview-login.html`).

### Corrigido
- Alinhamento do popover de configurações de notificações (botão 🔔) em telas pequenas (`<= 640px`), passando a abrir alinhado à esquerda (`left: 0; right: auto`) para não sair fora da viewport mobile.

## [1.4.0] - 2026-11-28

### Adicionado
- **Foto de perfil do Microsoft 365** no Card Perfil (Home) e na Faixa Perfil Slim (subpáginas), obtida via `GM_xmlhttpRequest` em `tcemggovbr-my.sharepoint.com/_layouts/15/userphoto.aspx?size=L&accountname=<login>@tce.mg.gov.br` (convertida para `data:image/*` compatível com a CSP do portal).
- **Cache local de 24 horas** em `localStorage` validado por e-mail do usuário (revalidado ao clicar em **Atualizar**) e **fallback automático e silencioso** para a foto original do SIGESP caso o usuário não tenha sessão ativa no M365.
- Enquadramento automático por origem da imagem: moldura quadrada arredondada (`116×116px` desktop / `92×92px` mobile / `48×48px` slim) para fotos do M365 e formato retrato `4:5` para fallback do SIGESP.

## [1.3.0] - 2026-11-28

### Adicionado
- **Notificações Desktop** via `GM_notification` (`@grant GM_notification`, `@grant window.focus`) com fallback para `window.Notification` e Toast visual discreto.
- **5 gatilhos inteligentes** com deduplicação em `localStorage`: aviso prévio de saída (`10 min` antes), jornada diária cumprida, aviso de intervalo (`6h30`), Banco de Horas crítico (*A Expirar* / *A Descontar* / saldo negativo) e novo contracheque / 13º salário, além de alerta de **sessão expirada**.
- **Polling silencioso em background na Home:** Ponto a cada `15 min` e Contracheque a cada `30 min`, pausados automaticamente quando a sessão JSF expira.
- **Título dinâmico da aba (`document.title`)** exibindo tempo restante ou horas extras enquanto houver expediente em aberto.
- **Popover de preferências (botão 🔔)** no cabeçalho do Dashboard com toggles individuais e botão **Testar**.
- **Suporte ao formato de 13º salário (`13/AAAA-*` em novembro/dezembro e `06/AAAA-013` em junho)** no parser e alertas de Contracheque (mais cenário #5 no `mocks/preview.html`).

## [1.2.0] - 2026-11-28

### Adicionado
- Ampliação do `@match` para `https://portalservidor.tce.mg.gov.br/sightWebPortal/view/xhtml/*` com roteamento interno entre **Home (Dashboard completo)** e **Subpáginas (Modo Global)**.
- **Botão "Início"** na barra superior vermelha (visível em desktop e mobile, no espaço livre à direita no celular) + logo `"Portal do Servidor"` clicável, acionando o link nativo `"Meus Dados"` do JSF com fallback para `paginaPrincipalPortal.jsf`.
- **Faixa de Perfil Slim** nas subpáginas com ficha em `#formulario:divCabecalho` (avatar `46×58px`, Nome, Matrícula, Cargo via `Nome categoria funcional`, Lotação, botão *Início* e toggle *Mostrar/Ocultar ficha* oculto por padrão).
- Suporte a `overflow-x: auto` nas tabelas de dados (`.ui-datatable-tablewrapper`) e correção de responsividade segura no cabeçalho das subpáginas.
- Mock e preview offline de subpágina (`mocks/subpaginaAposentadoria.html` e `mocks/preview-subpagina.html`).

## [1.1.0] - 2026-11-28

### Adicionado
- Correção de responsividade do shell legado do portal (`width: 1040px` fixo em `.divPrincipal`, `.divPrincipalFicha`, `.page-bar` e `.page-content > table`), eliminando o zoom-out em dispositivos móveis e cortes horizontais em janelas intermediárias.
- Layout adaptativo baseado em **CSS Container Queries** (`container-type: inline-size` em `#tcemg-dash-root`), ajustando o grid (`3 → 2 → 1` colunas) conforme a largura útil disponível ao lado da sidebar.

### Alterado
- Ficha cadastral original (`.ui-panel` de `.dadosFicha`) agora inicia **oculta por padrão**, podendo ser exibida/recolhida pelo botão *Mostrar/Ocultar ficha*.
- Foto do servidor no card de perfil ampliada para formato retrato `4:5` (`108×136px` no desktop e `88×110px` no mobile), mantendo nitidez e proporção originais.
- Seletor rápido de **Jornada diária (`6h | 7h | 8h`)** movido do cabeçalho do perfil para o rodapé fixo do card **Jornada de Hoje**.

### Corrigido
- Sobreposição de títulos/badges nos cabeçalhos dos cards e estouro horizontal dos blocos *A Expirar* / *A Descontar* em larguras intermediárias de janela.

## [1.0.0] - 2026-11-28

### Adicionado
- Primeira versão funcional autocontida do userscript `dashboard-portal-tcemg.user.js` para Tampermonkey (Edge/Chromium).
- Card **Perfil** (Hero), faixa condicional de **Alertas Prioritários**, card **Jornada de Hoje** (ordenação cronológica, contador por segundo antes da meta, horas extras sem segundos após a meta e aviso de intervalo `>= 6h30`), card **Banco de Horas** (1 GET + 1 POST AJAX para `formulario:dlgBanco`, suporte a `.saldoHorasPositivas` e `.saldoHorasNegativo`, alertas para *A Expirar* e *A Descontar*) e card **Contracheque**.
- Skeletons de carregamento e tratamento de erro independente por módulo (`Promise.allSettled`).
- Pasta `mocks/` com respostas HTML/XML sanitizadas dos endpoints reais e `mocks/preview.html` com 4 cenários de teste offline.
