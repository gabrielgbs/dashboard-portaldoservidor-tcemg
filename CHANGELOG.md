# Changelog

Todas as mudanças notáveis neste projeto serão documentadas neste arquivo.

O formato segue [Keep a Changelog](https://keepachangelog.com/pt-BR/1.1.0/) e o versionamento segue [Semantic Versioning](https://semver.org/lang/pt-BR/).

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
