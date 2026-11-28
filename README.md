# Dashboard Portal do Servidor TCEMG

Userscript autocontido (Tampermonkey) que transforma a página inicial do **Portal do Servidor do TCEMG** (`paginaPrincipalPortal.jsf`) em um dashboard corporativo moderno, responsivo e integrado ao sistema original — reutilizando exclusivamente os endpoints e requisições JSF/PrimeFaces já existentes.

## Arquivos do Projeto

- `dashboard-portal-tcemg.user.js` — Userscript autocontido (`v1.2.0`) pronto para instalar no Tampermonkey (Edge/Chrome/Chromium). Atua em `/sightWebPortal/view/xhtml/*` (Dashboard completo na Home + Botão Início e Perfil Slim nas demais telas).
- `CHANGELOG.md` — Histórico de versões e alterações do projeto.
- `mocks/` — Capturas estruturais **sanitizadas** (sem dados pessoais reais) dos endpoints do portal, usadas como referência técnica e base de testes offline:
  - `mocks/paginaPrincipalPortal.html` — Estrutura da Home (`.imagemFicha`, `.dadosFicha`, `.ui-panel`).
  - `mocks/subpaginaAposentadoria.html` — Estrutura da ficha de subpágina (`#formulario:divCabecalho` + `fieldset.fieldsetFicha`).
  - `mocks/pesquisarFuncFreqPonto.html` — Tabela de registros do Relógio de Ponto.
  - `mocks/resumoBancoHorasResolucao2018.html` — Resumo do Banco de Horas (GET inicial).
  - `mocks/resumoBancoHorasResolucao2018_dlgBanco.xml` — `<partial-response>` AJAX do diálogo `formulario:dlgBanco`.
  - `mocks/pesquisarFolhaContracheque.html` — Lista de contracheques (inclui `data-rk` e botão `#formulario:j_idt421` mapeados para a V2).
  - `mocks/preview.html` — Ambiente local de preview da Home com 4 cenários interativos.
  - `mocks/preview-subpagina.html` — Ambiente local de preview de subpágina (botão Início + Perfil Slim).

## Instalação no Tampermonkey (Edge / Chrome)

1. Abra o painel do **Tampermonkey** e clique em **Criar novo script**.
2. Substitua todo o conteúdo pelo código de `dashboard-portal-tcemg.user.js`.
3. Salve (`Ctrl + S`) e acesse a página inicial do Portal do Servidor após o login.

## O que a V1 entrega

- **Card Perfil (Hero):** Foto em destaque (formato retrato 4:5), saudação contextual, Nome, Cargo Efetivo (+ Comissionado se houver), Matrícula e Lotação lidos diretamente da ficha original sem modificá-la, além dos botões **Atualizar** e **Mostrar/Ocultar ficha** (inicia oculta por padrão).
- **Faixa de Alertas Prioritários:** Aparece automaticamente quando há horas a expirar, horas a descontar, saldo negativo no banco de horas ou contracheque novo do mês atual.
- **Card Jornada de Hoje:**
  - Seletor rápido de **Jornada diária** (`6h` / `7h` / `8h`, persistido em `localStorage`) integrado no rodapé do card.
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
  - Exibe a competência mais recente, histórico resumido e destaque visual quando o contracheque do mês atual está disponível.
  - Parser já captura `data-rk` da linha selecionável para facilitar o download direto de PDF na V2.
- **Navegação Global e Perfil Slim (Subpáginas):**
  - Botão **Início** visível em 1 toque na barra superior vermelha (desktop e mobile) e logo clicável, acionando o link nativo `"Meus Dados"` (com fallback direto para `paginaPrincipalPortal.jsf`).
  - Faixa compacta de **Perfil Slim** em todas as subpáginas com ficha (`#formulario:divCabecalho`), recolhendo a ficha antiga por padrão (com botão *Mostrar ficha* e trava automática caso exista algum controle interativo).
- **Responsividade (Desktop, Tablet e Mobile):** CSS Container Queries baseadas na largura útil do dashboard (independente da sidebar) + overrides do shell legado (`1040px`) garantindo escala 1:1 no mobile e ausência de cortes horizontais em larguras intermediárias.
- **Resiliência:** Skeletons de carregamento e tratamento de erro independente por card (`Promise.allSettled`) com botão *Tentar novamente*.

## Preview Local com Mocks

Sirva a pasta localmente (ex.: `python -m http.server 5500 --bind 127.0.0.1` ou `npx serve .`) e acesse:
- `/mocks/preview.html` — Preview da Home (Dashboard) com 4 cenários interativos.
- `/mocks/preview-subpagina.html` — Preview de subpágina (botão Início + Perfil Slim).
