# Canal Externo de Avisos (`config/avisos.json`)

Este diretório controla os comunicados e campanhas exibidos pelo **Dashboard Portal do Servidor TCE-MG** diretamente na **Central de Notificações (sino)** e no **banner da tela inicial**, sem necessidade de publicar uma nova versão da extensão ou do userscript.

- **Arquivo ativo em produção:** [`config/avisos.json`](./avisos.json) (lido automaticamente da branch `main` via `raw.githubusercontent.com`, com cache local de **6 horas** no navegador do usuário e revalidação imediata ao clicar em **Atualizar**).
- **Arquivo modelo pronto para copiar:** [`config/avisos.exemplo.json`](./avisos.exemplo.json).

---

## Estrutura do arquivo `avisos.json`

```json
{
  "versao": 1,
  "atualizadoEm": "2026-12-11",
  "avisos": [
    {
      "id": "banco-talentos-tcemg-2026",
      "ativo": true,
      "tom": "positive",
      "titulo": "Banco de Talentos TCE-MG",
      "mensagem": "Participe do nosso banco de talentos e ajude a melhorar o TCEMG!",
      "ctaTexto": "Atualize seu currículo agora!",
      "ctaPortalMenu": "Curriculum Vitae",
      "textoBotaoDispensar": "Já atualizei",
      "publicoAlvo": "todos",
      "inicio": "2026-12-01",
      "fim": null,
      "exibirNaHome": true,
      "notificacaoDesktop": false
    }
  ]
}
```

---

## Referência completa de atributos (por item em `avisos[]`)

| Atributo | Tipo | Obrigatório | Padrão | Descrição |
|---|---|---|---|---|
| `id` | `string` | **Sim** | — | Identificador único do aviso (somente letras, números, `.`, `_`, `:`, `-`). Controla a dispensa individual pelo usuário. Para relançar uma campanha no futuro, basta usar um novo `id` (ex.: `campanha-2027`). Em avisos anuais (`MM-DD`), o ano do ciclo é anexado automaticamente. |
| `ativo` | `boolean` | Não | `true` | Define se o aviso está publicado. Use `false` para pausar/retirar do ar sem apagar o registro. |
| `tom` | `string` | Não | `"warning"` | Define cor, ícone e estilo do banner, do card no sino e do badge:<br>• `"positive"` *(ou `"positivo"`, `"success"`, `"amigavel"`)* — verde esmeralda suave (azul-céu no *Alto Contraste*), ícone ✨, ideal para convites e campanhas amigáveis.<br>• `"info"` *(ou `"informativo"`)* — azul institucional suave, ícone ℹ️, ideal para comunicados neutros e novidades.<br>• `"warning"` — âmbar/amarelo, ideal para prazos e lembretes.<br>• `"danger"` *(ou `"critico"`, `"urgente"`)* — vermelho (magenta no *Alto Contraste*), ideal para alertas urgentes. |
| `titulo` | `string` | Não | `"Comunicado TCE-MG"` | Título exibido em negrito no banner da Home e no topo do card na Central de Notificações. |
| `mensagem` | `string` | **Sim** | — | Texto principal do comunicado (texto puro; HTML é sempre escapado por segurança). |
| `ctaTexto` | `string` | Não | `""` | Texto do botão clicável de ação (ex.: `"Atualize seu currículo agora!"`, `"Responder pesquisa"`). Só é exibido quando combinado com `ctaPortalMenu` ou `ctaUrl` válida. |
| `ctaPortalMenu` | `string` | Não | `""` | Rótulo exato de um item do menu lateral do Portal do Servidor (ex.: `"Curriculum Vitae"`, `"Ficha Cadastral"`, `"Pagamento"`). Ao clicar, o plugin aciona o item nativo da sidebar, preservando o hash de sessão JSF. |
| `ctaUrl` | `string` | Não | `""` | URL clicável personalizada (ou fallback caso `ctaPortalMenu` não seja encontrado). Deve pertencer à **lista branca de domínios seguros** abaixo. Links externos abrem automaticamente em nova aba (`target="_blank"`). |
| `textoBotaoDispensar` | `string` | Não | `"Dispensar"` | Rótulo do botão secundário ao lado do CTA (ex.: `"Já atualizei"`, `"Já respondi"`, `"Já agendei"`, `"Entendi"`). Ao clicar, o aviso sai do banner e vai para *Dispensados recentemente* no sino (podendo ser reexibido). |
| `publicoAlvo` | `string` \| `string[]` | Não | `"todos"` | Filtra quem vê o aviso com base no vínculo/divisão lido da ficha do usuário:<br>• `"todos"` — qualquer usuário logado.<br>• `"servidor"` — apenas servidores ativos.<br>• `"estagiario"` — apenas estagiários.<br>• Texto livre ou array (ex.: `["servidor", "comissionado"]`) — busca por trecho no vínculo/divisão. |
| `inicio` | `string` \| `null` | Não | `null` | Data inicial de exibição (inclusive):<br>• **`"YYYY-MM-DD"`** — data fixa única (ex.: `"2026-12-01"`).<br>• **`"MM-DD"`** — **recorrência anual automática** (ex.: `"10-10"`). Deve ser usado em par com `fim` também em `"MM-DD"`. |
| `fim` | `string` \| `null` | Não | `null` | Data final de exibição (inclusive), em `"YYYY-MM-DD"`, `"MM-DD"` (recorrente anual) ou `null` (sem data de término). Em recorrência anual, janelas que cruzam o ano (ex.: `"inicio": "12-15"`, `"fim": "01-15"`) são suportadas automaticamente. |
| `exibirNaHome` | `boolean` | Não | `true` | `true` exibe o aviso tanto no banner da tela inicial quanto na Central de Notificações (sino); `false` exibe apenas no sino. |
| `notificacaoDesktop` | `boolean` | Não | `false` | `true` dispara também uma notificação nativa do Windows/navegador (uma única vez por `id`) se o usuário estiver com notificações desktop ativadas. Para campanhas amigáveis, recomenda-se `false`. |

---

## Lista branca de domínios aceitos em `ctaUrl`

Por segurança, links `javascript:`, `http://` ou de domínios não autorizados são ignorados automaticamente. São aceitos:

- **Portal do Servidor (caminhos relativos):** `/sightWebPortal/...`
- **TCE-MG (`https://`):** `tce.mg.gov.br` e qualquer subdomínio (`intranet.tce.mg.gov.br`, `sisorg.tce.mg.gov.br`, `portalservidor.tce.mg.gov.br`, etc.)
- **Microsoft 365 / Office 365 (`https://`):** `*.sharepoint.com`, `*.office.com` (inclui `forms.office.com`), `*.office365.com`, `*.cloud.microsoft` (inclui `forms.cloud.microsoft`, `teams.cloud.microsoft`, `m365.cloud.microsoft`), `teams.microsoft.com`, `stream.microsoft.com`, `onedrive.live.com`, `lists.live.com`, `aka.ms`
- **Google Forms (`https://`):** `forms.gle` e `docs.google.com/forms/...`
- **Repositório oficial do projeto:** `https://github.com/gabrielgbs/dashboard-portaldoservidor-tcemg/...`

---

## Boas práticas rápidas ao editar `avisos.json`

1. **Valide o JSON** antes de salvar (sem vírgula sobrando após o último item e sempre usando aspas duplas `"`).
2. **Mantenha o texto curto e direto** (1 a 2 frases) para o banner caber em uma única linha no desktop sem empurrar os cards.
3. **Nunca reutilize o mesmo `id`** em campanhas diferentes; para campanhas anuais com as mesmas datas todo ano, prefira `inicio`/`fim` no formato `"MM-DD"`, que renova o ciclo automaticamente.
4. **Para encerrar um aviso imediatamente**, altere `"ativo": false` ou remova o objeto da lista `avisos`.
