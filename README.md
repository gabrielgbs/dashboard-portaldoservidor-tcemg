# Dashboard Portal do Servidor TCEMG

Extensão para **Microsoft Edge (Manifest V3)** e **Userscript autocontido (Tampermonkey)** — gerados a partir da mesma base de código — que transformam o **Portal do Servidor do TCEMG** em uma experiência moderna, responsiva e integrada ao sistema original, reutilizando exclusivamente os endpoints JSF/PrimeFaces já existentes.

## Instalação como Extensão do Microsoft Edge (Recomendado)

1. Acesse diretamente a página da extensão na **Microsoft Edge Add-ons Store** (publicação em modo *Hidden*, acessível apenas por link direto):
   **[Instalar Dashboard Portal do Servidor TCE-MG no Microsoft Edge](https://microsoftedge.microsoft.com/addons/detail/dgkdffnhoianjfplkgjagifhljdfpaan)**
2. Clique em **Obter** (*Get*) e confirme **Adicionar extensão**.
3. Clique no ícone da extensão na barra do Edge para abrir uma nova aba direto no Portal do Servidor — com **atualizações automáticas** e **notificações em segundo plano** mesmo com a aba fechada.

<details>
<summary><strong>Instalação local / modo desenvolvedor (Edge)</strong></summary>

1. Clone ou baixe este repositório e execute `node scripts/build.cjs` na raiz do projeto (gera `dist/edge-extension/` e o `.zip` de distribuição).
2. No Microsoft Edge, abra `edge://extensions/` e ative o **Modo de desenvolvedor**.
3. Clique em **Carregar sem pacote** (*Load unpacked*) e selecione a pasta `dist/edge-extension`.

*(Para detalhes de publicação e atualização no Partner Center, consulte `docs/EDGE_STORE_SUBMISSION.md` e `PRIVACY.md`.)*
</details>

## Instalação via Tampermonkey (Edge Desktop, Edge Android e Safari iOS)

1. Abra o painel do **Tampermonkey** e acesse a aba **Utilitários** (*Utilities*).
2. Em **Instalar a partir da URL** (*Install from URL*), cole a URL raw oficial do script:
   `https://raw.githubusercontent.com/gabrielgbs/dashboard-portaldoservidor-tcemg/main/dashboard-portal-tcemg.user.js`
   *(ou clique diretamente nesse link no navegador com o Tampermonkey ativo para abrir a tela de instalação em 1 clique).*
3. Clique em **Instalar** e confirme.
4. Para receber novas versões automaticamente:
   - Na aba **Scripts instalados**, abra o script **Dashboard Portal do Servidor TCEMG** → aba **Configurações** (*Settings*) → em **Atualizações**, deixe marcada a opção **Verificar atualizações** (*Check for updates*, já configurada automaticamente via `@updateURL`/`@downloadURL`).
   - No painel geral do Tampermonkey → aba **Configurações** (*Settings*) → **Atualizações de Scripts**, mantenha o intervalo de verificação automática ativo (ex.: *Diariamente*).
5. Acesse o Portal do Servidor (`https://portalservidor.tce.mg.gov.br/sightWebPortal/login/login.jsf`).

> **Dica (Foto do Microsoft 365 no Edge Android):** se a foto corporativa do O365 ainda não aparecer no celular, abra `https://tcemggovbr-my.sharepoint.com` uma única vez no Edge Android para gravar o cookie de sessão SSO — depois disso ela fica salva permanentemente em cache local (*Stale-While-Revalidate*), sem regredir para a foto do SIGESP mesmo quando a sessão do SharePoint expirar.

## O que a V1 entrega

- **Card Perfil (Hero) com Gaveta Expansível e Hierarquia da Unidade (SISORG):** Foto do **Microsoft 365** (`tcemggovbr-my.sharepoint.com` com fallback automático para `tcemggovbr.sharepoint.com`, cache persistente *Stale-While-Revalidate* para evitar regressão no Edge Android e fallback silencioso para a foto do SIGESP), saudação contextual, Nome, Cargo Efetivo (+ Comissionado se houver), Matrícula e **Lotação clicável** (abre um modal com a cadeia hierárquica até a unidade do servidor, chefias e fotos públicas obtidas do SISORG — com opção de exibir/ocultar órgãos institucionais e link para o SISORG completo), botões 🔔, **Atualizar** e **Ver dados completos / Ocultar detalhes**. O card legado do SIGESP fica oculto permanentemente e todos os seus campos preenchidos são exibidos em uma gaveta interna organizada em **Dados Funcionais** e **Dados Pessoais** (com **CPF mascarado por padrão** e botão 👁 para revelar, além do seletor nativo *"Disponibilizar dia e mês de aniversário na Intranet"* realocado discretamente no rodapé da gaveta).
- **Faixa de Alertas Prioritários & Central de Notificações (🔔):** Aparece automaticamente na Home quando há horas a expirar, horas a descontar, saldo negativo no banco de horas, contracheque novo do mês atual (ou 13º salário), **prazo de avaliação de desempenho do Estágio Probatório** (*Forma Ingresso* `"Nomeação Cargo Efetivo"`, nos últimos 30 dias antes dos 3 primeiros aniversários da data de **Exercício**) ou **prazo anual de agendamento de Férias Regulamentares** (para servidores, entre **10/10 e 10/11**). Todos os avisos ficam também acumulados na **Central de Notificações** acessível pelo sino 🔔 com badge numérico tanto no **Card Hero** quanto na **barra superior vermelha** (Home e subpáginas), com opção de dispensar (**`×`**, **Já concluí**, **Já agendei**), rever/reexibir dispensados recentes e abrir **Preferências (⚙️)**.
- **Card Jornada de Hoje:**
  - Seletor rápido de **Jornada diária** (`4h` / `6h` / `7h` / `8h`, padrão `6h`, persistido em `localStorage`) integrado no rodapé do card.
  - Ordenação cronológica real das batidas do dia (a tabela do portal vem invertida).
  - Atualização a cada **1 segundo** enquanto faltar tempo para cumprir a jornada (`Saída Prevista` + `Faltam HHhMMmSSs` + barra de progresso).
  - Após cumprir a jornada, exibe **Horas Extras** sem segundos e reduz a frequência do timer automaticamente.
  - Aviso de intervalo quando o tempo trabalhado atinge `>= 6h30`.
  - Tratamento limpo para dias sem registro hoje (exibe o último registro anterior).
- **Card Banco de Horas:**
  - Apenas **1 GET + 1 POST AJAX** (eliminando o GET duplicado da versão protótipo).
  - Suporte tanto a saldo positivo (`.saldoHorasPositivas`) quanto negativo (`.saldoHorasNegativo`, singular no CSS do portal).
  - Parse estruturado via `DOMParser` do CDATA de `formulario:dlgBanco` (sem regex frágil).
  - Destaque em vermelho para `A Expirar > 00h00m` e `A Descontar > 00h00m`.
- **Card Contracheque:**
  - Exibe a competência mais recente, as 2 folhas anteriores e destaque visual quando o contracheque do mês atual ou 13º salário (`06/AAAA-013` em junho ou `13/AAAA-*` em novembro/dezembro) está disponível.
  - **Visualização do PDF em 1 clique:** clicar na folha em destaque ou em qualquer uma das 2 folhas anteriores abre o PDF diretamente em nova aba (reproduzindo silenciosamente o fluxo oficial JSF/SIGESP e convertendo `application/force-download` para `application/pdf`), além do link **`Todos ↗`** no cabeçalho para acessar o histórico completo já inicializado.
- **Notificações Desktop & Título Dinâmico da Aba:**
  - Entrega nativa via `GM_notification` (Central de Ações do Windows, com foco na aba ao clicar) + fallback automático para `window.Notification` e Toast visual.
  - 7 gatilhos com deduplicação em `localStorage`: aviso prévio de saída (`10 min` antes), jornada cumprida, aviso de intervalo (`6h30`), banco de horas crítico, contracheque novo / 13º, **avaliação de desempenho do estágio probatório** e **agendamento de férias regulamentares** (além de alerta quando a sessão expirar).
  - Polling silencioso em background (Ponto a cada `15 min`, Contracheque a cada `30 min`) pausado automaticamente se a sessão JSF expirar.
  - Menu discreto no ícone 🔔 para ativar/desativar cada alerta e testar notificações.
- **Tela de Login Responsiva (`/sightWebPortal/login/*`):** injeção automática de `<meta name="viewport">` + card moderno alinhado ao design do dashboard (desktop e mobile), preservando 100% do formulário nativo, preenchimento automático de senhas, PrimeFaces (*Esqueci minha senha*) e Google reCAPTCHA.
- **Navegação Global e Perfil Slim (Subpáginas):**
  - Botão **Início** visível em 1 toque na barra superior vermelha (desktop e mobile) e logo clicável, acionando o link nativo `"Meus Dados"` (com fallback direto para `paginaPrincipalPortal.jsf`).
  - Faixa compacta de **Perfil Slim** em todas as subpáginas com ficha (`#formulario:divCabecalho`), ocultando permanentemente a ficha legada, oferecendo **Lotação clicável** (mesmo modal de hierarquia SISORG da Home) e a mesma gaveta expansível (**Ver dados completos / Ocultar detalhes**, com CPF mascarado e botão 👁 — preservando trava automática caso exista algum controle interativo nativo).
- **Calendário de Frequência Anual Moderno (`Frequência > Frequência Anual`):**
  - Reorganiza a tabela horizontal legada (`pesquisarFrequenciaAnual.jsf`) em uma grade responsiva de **12 meses por semanas (`D S T Q Q S S`)** preservando 100% das cores e categorias oficiais do SIGESP (*Férias*, *Férias Prêmio*, *Feriado*, *Recesso*, *Licenças/Afastamentos*, *Desligado/Inativo/Falecido*, *Sem vínculo* ou quaisquer outras que o portal exiba).
  - Destaca **fins de semana em Slate neutro**, marca o dia atual com anel bordô, exibe o próximo feriado/recesso no cabeçalho, oferece **legenda interativa clicável para filtrar por categoria** (com contagem de dias), integra o **seletor oficial de ano** direto no cabeçalho (ocultando `Pesquisa` + `Gerar` e atualizando automaticamente ao escolher o ano) e permite exibir a **tabela original acima do painel** pelo botão **Ver tabela original**.
- **Responsividade (Desktop, Tablet e Mobile):** CSS Container Queries baseadas na largura útil do dashboard (independente da sidebar) + overrides do shell legado (`1040px`) garantindo escala 1:1 no mobile e ausência de cortes horizontais em larguras intermediárias.
- **Resiliência:** Skeletons de carregamento e tratamento de erro independente por card (`Promise.allSettled`) com botão *Tentar novamente*.

## Preview Local com Mocks

Sirva a pasta localmente (ex.: `python -m http.server 5500 --bind 127.0.0.1` ou `npx serve .`) e acesse:
- `/mocks/preview.html` — Preview da Home (Dashboard) com 5 cenários interativos.
- `/mocks/preview-subpagina.html` — Preview de subpágina (botão Início + Perfil Slim).
- `/mocks/preview-login.html` — Preview da tela de login responsiva.

## Screenshots dos Casos de Uso (Mocks)

> Todas as capturas abaixo foram geradas a partir do servidor local de mocks com dados 100% fictícios.

### 1. Dashboard — Em expediente (Desktop)
![Dashboard em expediente](docs/screenshots/home-expediente.png)

### 2. Dashboard — Horas Extras + Aviso de Intervalo (≥ 6h30)
![Dashboard horas extras e aviso de intervalo](docs/screenshots/home-extras-aviso.png)

### 3. Dashboard — Alertas Críticos de Banco de Horas + Contracheque Novo
![Dashboard alertas banco e contracheque novo](docs/screenshots/home-alertas-contracheque.png)

### 4. Dashboard — Saldo Negativo no Banco de Horas + Sem Registros Hoje
![Dashboard saldo negativo e sem ponto hoje](docs/screenshots/home-negativo-sem-ponto.png)

### 5. Dashboard — 13º Salário (`13/AAAA`) + Aviso Prévio de Saída (Toast)
![Dashboard décimo terceiro e aviso prévio](docs/screenshots/home-decimo-terceiro.png)

### 6. Dashboard — Responsivo Mobile (393px)
![Dashboard mobile](docs/screenshots/home-mobile.png)

### 7. Card Perfil — Dados Completos Expandidos (CPF Mascarado + Aniversário)
![Card perfil expandido com dados completos e CPF mascarado](docs/screenshots/home-dados-completos.png)

### 8. Hierarquia da Unidade — Modal de Organograma (SISORG)
![Modal de hierarquia da unidade via SISORG](docs/screenshots/home-organograma-modal.png)

### 9. Estágio Probatório — Lembrete de Avaliação de Desempenho + Notificação
![Lembrete de avaliação de desempenho do estágio probatório](docs/screenshots/home-probatorio.png)

### 10. Central de Notificações (🔔 Global) & Aviso Anual de Férias Regulamentares
![Central de notificações e aviso anual de férias regulamentares](docs/screenshots/home-central-notificacoes.png)

### 11. Calendário na Home — Strip Discreto & Gaveta Expansível (Mês + Próximos Eventos)
![Strip de calendário na tela inicial com mini calendário e próximos eventos agrupados](docs/screenshots/home-calendario-strip.png)

### 12. Subpáginas — Botão Início + Faixa Perfil Slim
![Subpágina com perfil slim](docs/screenshots/subpagina-slim.png)

### 13. Frequência Anual — Calendário Moderno por Meses e Semanas
![Calendário de frequência anual moderno](docs/screenshots/subpagina-frequencia-anual.png)

### 14. Tela de Login Responsiva — Desktop e Mobile
![Login desktop](docs/screenshots/login-desktop.png)

![Login mobile](docs/screenshots/login-mobile.png)

### 15. Esquemas de Cores & Modo Claro / Escuro (Personalização Discreta)
Além do esquema padrão **Institucional** (bordô TCE-MG), um seletor discreto na barra superior (e no rodapé do Login) permite alternar entre **Claro**, **Escuro** e **Auto** (sistema) em **5 esquemas calibrados**: *Institucional*, *Oceano*, *Esmeralda*, *Grafite* e *Alto Contraste* (tríade Okabe-Ito com Laranja Terracota + detalhes em Azul, WCAG AAA).

![Esquemas de cores no Modo Claro](docs/screenshots/temas-modo-claro.png)

![Esquemas de cores no Modo Escuro](docs/screenshots/temas-modo-escuro.png)

## Roadmap / Melhorias Futuras

- **Canal externo de avisos (`avisos.json` via GitHub Pages / GitHub):** carregar comunicados e prazos adicionais a partir de um arquivo JSON declarativo no repositório (sem código remoto, compatível com MV3), alimentando automaticamente a Central de Notificações.
- **Download direto do último contracheque (PDF):** reprodução dos requests JSF usando `data-rk` e `#formulario:j_idt421`.
- **Alertas avançados e indicadores históricos.**

## Arquivos do Projeto

- `src/dashboard-core.js` — Código-fonte único compartilhado entre a Extensão Edge MV3 e o Userscript (com `RuntimeBridge` automática).
- `src/extension/manifest.json` e `src/extension/background.js` — Manifest V3 e Service Worker (clique no ícone abre nova aba, `chrome.alarms`, `chrome.notifications` com aba fechada e proxy M365).
- `src/userscript-header.txt` — Cabeçalho Tampermonkey usado pelo build unificado.
- `scripts/build.cjs` — Build zero-dependências que gera `dashboard-portal-tcemg.user.js`, `dist/edge-extension/` e o `.zip` para a Edge Store.
- `assets/icons/` — Ícones PNG transparentes originais (`16`, `32`, `48`, `128` e `300px`).
- `dashboard-portal-tcemg.user.js` — Userscript autocontido gerado (`v1.18.2`), pronto para Tampermonkey.
- `config/avisos.json`, `config/avisos.exemplo.json` e `config/README.md` — Canal externo de comunicados e campanhas (com documentação completa dos atributos e modelo).
- `PRIVACY.md` e `docs/EDGE_STORE_SUBMISSION.md` — Política de privacidade e passo a passo de publicação (*Hidden*) no Partner Center.
- `CHANGELOG.md` — Histórico de versões e alterações do projeto.
- `docs/screenshots/` — Capturas de tela dos cenários mockados (desktop e mobile).
- `mocks/` — Capturas estruturais **sanitizadas** (sem dados pessoais reais) dos endpoints do portal, usadas como referência técnica e base de testes offline:
  - `mocks/login.html` — Estrutura da tela de autenticação (`login.jsf` / `loginSessaoExpirada.jsf`).
  - `mocks/paginaPrincipalPortal.html` — Estrutura da Home (`.imagemFicha`, `.dadosFicha`, `.ui-panel`).
  - `mocks/subpaginaAposentadoria.html` — Estrutura da ficha de subpágina (`#formulario:divCabecalho` + `fieldset.fieldsetFicha`).
  - `mocks/pesquisarFuncFreqPonto.html` — Tabela de registros do Relógio de Ponto.
  - `mocks/resumoBancoHorasResolucao2018.html` — Resumo do Banco de Horas (GET inicial).
  - `mocks/resumoBancoHorasResolucao2018_dlgBanco.xml` — `<partial-response>` AJAX do diálogo `formulario:dlgBanco`.
  - `mocks/pesquisarFolhaContracheque.html` — Lista de contracheques (inclui `data-rk` e botão `#formulario:j_idt421` mapeados para a V2).
  - `mocks/preview.html` — Ambiente local de preview da Home com 5 cenários interativos (suporta `?clean=1`).
  - `mocks/preview-subpagina.html` — Ambiente local de preview de subpágina (botão Início + Perfil Slim; suporta `?clean=1`).
  - `mocks/preview-frequencia-anual.html` — Ambiente local de preview do calendário de Frequência Anual (suporta `?clean=1`).
  - `mocks/preview-login.html` — Ambiente local de preview da tela de login responsiva (suporta `?clean=1`).
