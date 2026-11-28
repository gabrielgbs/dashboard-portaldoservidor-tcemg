# Dashboard Portal do Servidor TCEMG

Userscript autocontido (Tampermonkey) que transforma a página inicial do **Portal do Servidor do TCEMG** (`paginaPrincipalPortal.jsf`) em um dashboard corporativo moderno, responsivo e integrado ao sistema original — reutilizando exclusivamente os endpoints e requisições JSF/PrimeFaces já existentes.

## Arquivos do Projeto

- `dashboard-portal-tcemg.user.js` — Userscript V1 autocontido pronto para instalar no Tampermonkey (Edge/Chrome/Chromium).
- `mocks/` — Capturas estruturais **sanitizadas** (sem dados pessoais reais) dos endpoints do portal, usadas como referência técnica e base de testes offline:
  - `mocks/paginaPrincipalPortal.html` — Estrutura da Home (`.imagemFicha`, `.dadosFicha`, `.ui-panel`).
  - `mocks/pesquisarFuncFreqPonto.html` — Tabela de registros do Relógio de Ponto.
  - `mocks/resumoBancoHorasResolucao2018.html` — Resumo do Banco de Horas (GET inicial).
  - `mocks/resumoBancoHorasResolucao2018_dlgBanco.xml` — `<partial-response>` AJAX do diálogo `formulario:dlgBanco`.
  - `mocks/pesquisarFolhaContracheque.html` — Lista de contracheques (inclui `data-rk` e botão `#formulario:j_idt421` mapeados para a V2).
  - `mocks/preview.html` — Ambiente local de preview com 4 cenários interativos de teste.

## Instalação no Tampermonkey (Edge / Chrome)

1. Abra o painel do **Tampermonkey** e clique em **Criar novo script**.
2. Substitua todo o conteúdo pelo código de `dashboard-portal-tcemg.user.js`.
3. Salve (`Ctrl + S`) e acesse a página inicial do Portal do Servidor após o login.

## O que a V1 entrega

- **Card Perfil (Hero):** Foto, saudação contextual, Nome, Cargo Efetivo (+ Comissionado se houver), Matrícula e Lotação lidos diretamente da ficha original sem modificá-la, além de seletor rápido de jornada (`6h` / `7h` / `8h` persistido em `localStorage`), botão **Atualizar** e toggle discreto para **Ocultar/Mostrar ficha** original.
- **Faixa de Alertas Prioritários:** Aparece automaticamente quando há horas a expirar, horas a descontar, saldo negativo no banco de horas ou contracheque novo do mês atual.
- **Card Jornada de Hoje:**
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
- **Resiliência:** Skeletons de carregamento e tratamento de erro independente por card (`Promise.allSettled`) com botão *Tentar novamente*.

## Preview Local com Mocks

Abra `mocks/preview.html` via qualquer servidor estático local (ex.: `npx serve .` ou `python -m http.server 8080` e acesse `/mocks/preview.html`) para testar o script real nos 4 cenários sem depender de login no portal.
