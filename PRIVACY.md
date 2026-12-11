# Política de Privacidade — Dashboard Portal do Servidor TCE-MG

**Última atualização:** 10 de dezembro de 2026

A extensão **Dashboard Portal do Servidor TCE-MG** é uma ferramenta complementar, independente e não oficial, desenvolvida para melhorar a usabilidade da página do Portal do Servidor do TCE-MG (`portalservidor.tce.mg.gov.br`).

## 1. Coleta e Transmissão de Dados
- **Nenhum dado pessoal é coletado, vendido ou enviado a servidores de terceiros.**
- Toda a execução ocorre **100% localmente no navegador do usuário**.
- A extensão não possui backend próprio, não envia telemetria, não usa cookies de rastreamento e não integra serviços de analytics.
- A extensão **nunca captura, lê ou armazena usuário ou senha** — toda autenticação acontece diretamente nas páginas oficiais do Portal do Servidor do TCE-MG e do Microsoft 365 já utilizados pelo servidor no navegador.

## 2. Como as Permissões São Utilizadas
- **`https://portalservidor.tce.mg.gov.br/*`:** consulta, usando a sessão já autenticada pelo próprio usuário, as páginas internas de Relógio de Ponto, Banco de Horas e Contracheque para exibir o resumo na página inicial e disparar alertas configurados pelo usuário.
- **`https://tcemggovbr-my.sharepoint.com/*` e `https://tcemggovbr.sharepoint.com/*`:** busca opcionalmente a foto corporativa de perfil do servidor no Microsoft 365 (usando a sessão já logada no navegador) para exibição no card de perfil. Caso indisponível, mantém a foto original do Portal.
- **`https://sisorg.tce.mg.gov.br/*`:** consulta, sob demanda quando o usuário clica no nome da sua unidade/lotação, os dados públicos do organograma oficial do TCE-MG (`data.js` e fotos públicas de chefias) para exibir a cadeia hierárquica até a unidade do servidor em um modal local.
- **`https://raw.githubusercontent.com/*`:** realiza periodicamente (com cache local de 6 horas) uma leitura anônima e somente leitura do arquivo JSON de comunicados e campanhas do projeto (`config/avisos.json`), sem enviar nenhum dado pessoal, cookie ou identificador do usuário. Todos os links informados nos comunicados passam por uma lista branca rígida (Portal do Servidor, domínios `*.tce.mg.gov.br` como a intranet, Microsoft 365 e Google Forms).
- **`storage`:** armazena **apenas localmente** no dispositivo do usuário suas preferências (meta de jornada diária, tema visual, toggles de notificações, visibilidade da ficha, cache local da foto de perfil, cache do organograma público, cache de comunicados e controle anti-duplicidade de notificações).
- **`notifications` e `alarms`:** exibem notificações locais no sistema operacional (ex.: proximidade do fim da jornada, jornada cumprida, aviso de intervalo de 6h30, banco de horas crítico e novo contracheque), inclusive com a aba do portal fechada enquanto o navegador estiver aberto e a sessão ativa.

## 3. Exclusão de Dados
Todos os dados armazenados localmente podem ser apagados a qualquer momento desinstalando a extensão ou limpando os dados de site/extensão no navegador.

## 4. Contato
Dúvidas ou solicitações relacionadas a esta política podem ser abertas diretamente nas *Issues* do repositório oficial do projeto:
https://github.com/gabrielgbs/dashboard-portaldoservidor-tcemg

---

## Privacy Policy Summary (English — for Store Review)
**Dashboard Portal do Servidor TCE-MG** is an unofficial, client-side productivity companion extension for employees using `portalservidor.tce.mg.gov.br`.
- **Zero external servers / zero telemetry:** No personal data, credentials, or browsing history is ever collected or transmitted to third parties.
- **Local-only processing:** All requests go strictly to the official portal (`portalservidor.tce.mg.gov.br`), the public institutional org-chart site (`sisorg.tce.mg.gov.br`, on user click to display unit hierarchy and public manager photos), an anonymous read-only JSON announcements feed hosted on the project's public GitHub repository (`raw.githubusercontent.com`, cached locally for 6 hours, transmitting zero user data), and optionally the organization's Microsoft 365 SharePoint photo endpoint (`tcemggovbr-my.sharepoint.com` / `tcemggovbr.sharepoint.com`) using the user's existing browser session.
- **Local storage only:** User preferences, notification deduplication keys, public org-chart cache, and an optional cached profile image are stored strictly locally in the browser (`localStorage` / `chrome.storage.local`).
