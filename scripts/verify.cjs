const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const code = fs.readFileSync(path.join(root, 'dashboard-portal-tcemg.user.js'), 'utf8');
const home = fs.readFileSync(path.join(root, 'mocks/paginaPrincipalPortal.html'), 'utf8');
const sub = fs.readFileSync(path.join(root, 'mocks/subpaginaAposentadoria.html'), 'utf8');
const loginMock = fs.readFileSync(path.join(root, 'mocks/login.html'), 'utf8');
const ponto = fs.readFileSync(path.join(root, 'mocks/pesquisarFuncFreqPonto.html'), 'utf8');
const banco = fs.readFileSync(path.join(root, 'mocks/resumoBancoHorasResolucao2018.html'), 'utf8');
const bancoXml = fs.readFileSync(path.join(root, 'mocks/resumoBancoHorasResolucao2018_dlgBanco.xml'), 'utf8');
const contra = fs.readFileSync(path.join(root, 'mocks/pesquisarFolhaContracheque.html'), 'utf8');
const preview = fs.readFileSync(path.join(root, 'mocks/preview.html'), 'utf8');
const previewSub = fs.readFileSync(path.join(root, 'mocks/preview-subpagina.html'), 'utf8');
const previewLogin = fs.readFileSync(path.join(root, 'mocks/preview-login.html'), 'utf8');
const previewFreqAnual = fs.readFileSync(path.join(root, 'mocks/preview-frequencia-anual.html'), 'utf8');
const previewCurriculum = fs.readFileSync(path.join(root, 'mocks/preview-curriculum.html'), 'utf8');
const srcManifest = JSON.parse(fs.readFileSync(path.join(root, 'src/extension/manifest.json'), 'utf8'));
const extManifest = JSON.parse(fs.readFileSync(path.join(root, 'dist/edge-extension/manifest.json'), 'utf8'));

function testarRegraContracheque(codigo, mesHoje, anoHoje) {
  const match = codigo.match(/^(\d{2})\/(\d{4})(?:-(\d+))?/);
  if (!match) return { mesAtual: false, ehDecimoTerceiro: false };
  const mes = Number(match[1]);
  const ano = Number(match[2]);
  const sufixo = match[3] || '';
  const ehDecimoTerceiro = mes === 13 || sufixo === '013';
  const mesAtual = ano === anoHoje && (mes === mesHoje || (mes === 13 && mesHoje >= 11));
  return { mesAtual, ehDecimoTerceiro };
}

const checks = [
  ['Version synced across src manifest, dist manifest, userscript @version and APP_VERSION', (() => {
    const v = srcManifest.version;
    const headerMatch = code.match(/^\/\/\s*@version\s+(\S+)$/m);
    const appVersionMatch = code.match(/const APP_VERSION = '([^']+)';/);
    const extContent = fs.readFileSync(path.join(root, 'dist/edge-extension/content.js'), 'utf8');
    const extAppVersionMatch = extContent.match(/const APP_VERSION = '([^']+)';/);
    return /^\d+\.\d+\.\d+$/.test(v)
      && extManifest.version === v
      && headerMatch?.[1] === v
      && appVersionMatch?.[1] === v
      && extAppVersionMatch?.[1] === v;
  })()],
  ['Global @match covers all /sightWebPortal/* (login + home + subpages)', /@match\s+https:\/\/portalservidor\.tce\.mg\.gov\.br\/sightWebPortal\/\*/.test(code)],
  ['Grants GM_notification, GM_xmlhttpRequest and window.focus', /@grant\s+GM_notification/.test(code) && /@grant\s+GM_xmlhttpRequest/.test(code) && /@grant\s+window\.focus/.test(code)],
  ['Connects to SharePoint tenant (my + root) with 7-day cache and fallback array', /@connect\s+tcemggovbr-my\.sharepoint\.com/.test(code) && /@connect\s+tcemggovbr\.sharepoint\.com/.test(code) && code.includes('photoBaseUrls:') && code.includes('7 * 24 * 60 * 60 * 1000')],
  ['All 17 README screenshots exist in docs/screenshots/', ['home-expediente.png','home-extras-aviso.png','home-alertas-contracheque.png','home-negativo-sem-ponto.png','home-decimo-terceiro.png','home-mobile.png','home-dados-completos.png','home-organograma-modal.png','home-probatorio.png','home-central-notificacoes.png','home-calendario-strip.png','subpagina-slim.png','subpagina-frequencia-anual.png','login-desktop.png','login-mobile.png','temas-modo-claro.png','temas-modo-escuro.png'].every((f) => fs.existsSync(path.join(root, 'docs/screenshots', f)))],
  ['Login mode injects viewport and CSS without hiding reCAPTCHA', code.includes('function ehPaginaLogin()') && code.includes('garantirMetaViewport()') && code.includes('aplicarEstiloLogin()') && !code.includes('grecaptcha-badge')],
  ['Mobile notification popover opens left-aligned inside viewport', code.includes('right: auto;') && code.includes('left: 0;') && code.includes('min(295px, calc(100vw - 44px))')],
  ['No valorHashPagina hardcoded in code logic', !code.includes('valorHashPagina=')],
  ['Uses both .saldoHorasPositivas and .saldoHorasNegativo', code.includes('.saldoHorasPositivas') && code.includes('.saldoHorasNegativo')],
  ['Uses single GET for Banco de Horas', code.includes('const html = await PortalClient.fetchHtml(URLS.banco)') && (code.match(/fetchHtml\(URLS\.banco\)/g) || []).length === 1],
  ['Supports subpage label nome categoria funcional', code.includes("campos['nome categoria funcional']")],
  ['Subpage slim targets #formulario:divCabecalho safely', code.includes("getElementById('formulario:divCabecalho')") && code.includes('montarBotaoInicioHeader()') && code.includes('montarPerfilSlimSubpagina()')],
  ['Home return uses direct GET navigation (works even on expired sessions)', code.includes('function voltarParaInicio()') && code.includes('window.location.href = URLS.home;')],
  ['Notifier module + polling 15m/30m + popover present', code.includes('const Notifier =') && code.includes('pontoMs: 15 * 60 * 1000') && code.includes('contrachequeMs: 30 * 60 * 1000') && code.includes('tc-notif-popover')],
  ['13th salary rule: 13/2026-001 in Nov 2026 => current & 13th', (() => { const r = testarRegraContracheque('13/2026-001', 11, 2026); return r.mesAtual && r.ehDecimoTerceiro; })()],
  ['13th salary rule: 06/2026-013 in Jun 2026 => current & 13th', (() => { const r = testarRegraContracheque('06/2026-013', 6, 2026); return r.mesAtual && r.ehDecimoTerceiro; })()],
  ['Login mock & preview have j_spring_security_check and load real script', loginMock.includes('j_spring_security_check') && previewLogin.includes('<script src="../dashboard-portal-tcemg.user.js"></script>')],
  ['MV3 manifest valid with exact name, icons, alarms, notifications, storage', (() => {
    const m = extManifest;
    return m.manifest_version === 3 && m.name === 'Dashboard Portal do Servidor TCE-MG' && !m.action.default_popup && m.permissions.includes('alarms') && m.permissions.includes('notifications') && m.permissions.includes('storage');
  })()],
  ['MV3 background.js handles icon click, alarms, notifications, M365 proxy', (() => {
    const bg = fs.readFileSync(path.join(root, 'dist/edge-extension/background.js'), 'utf8');
    return bg.includes('chrome.action.onClicked') && bg.includes('chrome.alarms.onAlarm') && bg.includes('chrome.notifications.onClicked') && bg.includes('TCEMG_FETCH_M365_PHOTO') && bg.includes('arrayBufferToBase64');
  })()],
  ['Core RuntimeBridge supports both MV3 Extension and Tampermonkey', code.includes('const RuntimeBridge =') && code.includes('TCEMG_SYNC_STATE') && code.includes('TCEMG_NOTIFY')],
  ['All 5 icon PNGs (16..300) and PRIVACY.md exist', [16,32,48,128,300].every((s) => fs.existsSync(path.join(root, `assets/icons/icon-${s}.png`))) && fs.existsSync(path.join(root, 'PRIVACY.md'))],
  ['Improvement 1 (v1.6.1): M365Photo uses Stale-While-Revalidate persistent cache + background backup', code.includes('lerCacheEntrada(') && code.includes('TCEMG_GET_CACHED_M365_PHOTO')],
  ['Improvement 2 (v1.7.0): Expandable profile drawer (Home + Slim), masked CPF toggle & birthday relocation', (() => {
    const slimDrawerCssCount = (code.match(/#\$\{SLIM_ID\} \.tc-details-drawer \{/g) || []).length;
    const heroDrawerCssCount = (code.match(/#\$\{ROOT_ID\} \.tc-details-drawer \{/g) || []).length;
    return code.includes('function renderDetalhesPerfilHtml(')
      && code.includes('function alternarVisibilidadeCpf(')
      && code.includes('function moverControleAniversario(')
      && code.includes('tc-hero-drawer')
      && code.includes('tc-slim-drawer')
      && code.includes('data-tc-toggle-cpf')
      && slimDrawerCssCount === 1
      && heroDrawerCssCount === 1;
  })()],
  ['Feature v1.8.x: SISORG hierarchy modal (Home + Slim), permissions, background proxy, centered arrows & 4h workday', (() => {
    const m = extManifest;
    const bg = fs.readFileSync(path.join(root, 'dist/edge-extension/background.js'), 'utf8');
    const privacy = fs.readFileSync(path.join(root, 'PRIVACY.md'), 'utf8');
    return m.host_permissions.includes('https://sisorg.tce.mg.gov.br/*')
      && /@connect\s+sisorg\.tce\.mg\.gov\.br/.test(code)
      && bg.includes('TCEMG_FETCH_SISORG_DATA')
      && bg.includes('TCEMG_FETCH_SISORG_PHOTO')
      && code.includes('const SisorgOrg =')
      && code.includes('data-tc-open-org')
      && code.includes('data-tc-org-toggle-inst')
      && code.includes('data-tc-dismiss-alert')
      && code.includes('const AlertsDismissal =')
      && code.includes('opcoesJornadaMinutos: [240, 360, 420, 480]')
      && code.includes('justify-content: center;')
      && code.includes('https://sisorg.tce.mg.gov.br/organograma/organograma-2025-2026/')
      && privacy.includes('sisorg.tce.mg.gov.br');
  })()],
  ['Feature v1.9.0: Probation performance review reminder (3 anniversaries of Exercício, Nomeação Cargo Efetivo, notif toggle)', (() => {
    const bg = fs.readFileSync(path.join(root, 'dist/edge-extension/background.js'), 'utf8');
    return bg.includes('avaliacaoProbatorio: true')
      && code.includes('const Probatorio =')
      && code.includes("Probatorio.normalizar(perfil.formaIngresso) === 'nomeacao cargo efetivo'")
      && code.includes('avaliarProbatorio(')
      && code.includes("item('avaliacaoProbatorio'")
      && code.includes("textoBotaoDispensar: 'Já concluí'")
      && preview.includes('data-scenario="probatorio"');
  })()],
  ['Feature v1.10.0: Modern Annual Attendance Calendar (pesquisarFrequenciaAnual.jsf, Slate weekends, integrated year selector, original table above)', (() => {
    return code.includes('const FrequenciaAnual =')
      && code.includes('pesquisarFrequenciaAnual.jsf')
      && code.includes('legendaFreqAnualSemVinculo')
      && code.includes('integrarSeletorAno(')
      && code.includes('tc-cal-year-slot')
      && code.includes('ancora.after(rootCal)')
      && code.includes('data-tc-cal-filter')
      && code.includes('data-tc-cal-toggle-orig')
      && code.includes('#EEF2F6')
      && previewFreqAnual.includes('table class="tabelaListagem frequenciaAnual"');
  })()],
  ['Feature v1.11.x: Annual vacation reminder (10/10–10/11, Servidor only) + Global Notification Center (Hero + top navbar)', (() => {
    const bg = fs.readFileSync(path.join(root, 'dist/edge-extension/background.js'), 'utf8');
    return bg.includes('agendamentoFerias: true')
      && code.includes('const FeriasAnual =')
      && code.includes('const NotificationCenter =')
      && code.includes("NAV_BELL_ID = 'tcemg-nav-bell'")
      && code.includes('montarBotaoBarraSuperior(')
      && code.includes("textoBotaoDispensar: 'Já agendei'")
      && code.includes('avaliarFerias(')
      && code.includes('restaurar(')
      && preview.includes('data-scenario="ferias_central"');
  })()],
  ['Unit test v1.11.0: FeriasAnual 10/10..10/11 bounds, urgency <= 7d & Servidor-only filter', (() => {
    function evalFerias(vinculo, d) {
      const norm = String(vinculo || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
      if (!/\bservidor/.test(norm)) return { ativo: false };
      const ano = d.getFullYear();
      const hoje = new Date(ano, d.getMonth(), d.getDate());
      const ini = new Date(ano, 9, 10), fim = new Date(ano, 10, 10);
      if (hoje < ini || hoje > fim) return { ativo: false };
      const dias = Math.round((fim - hoje) / 86400000);
      return { ativo: true, dias, urgente: dias <= 7 };
    }
    const rBefore = evalFerias('Servidor(a)', new Date(2026, 9, 9));   // 09/10 -> false
    const rStart  = evalFerias('Servidor(a)', new Date(2026, 9, 10));  // 10/10 -> ativo, 31d, !urg
    const rUrg    = evalFerias('Servidor(a)', new Date(2026, 10, 3));  // 03/11 -> ativo, 7d, urg
    const rEnd    = evalFerias('Servidor(a)', new Date(2026, 10, 10)); // 10/11 -> ativo, 0d, urg
    const rAfter  = evalFerias('Servidor(a)', new Date(2026, 10, 11)); // 11/11 -> false
    const rEstag  = evalFerias('Estagiário(a)', new Date(2026, 9, 20));// Estagiário -> false
    return !rBefore.ativo
      && rStart.ativo && rStart.dias === 31 && !rStart.urgente
      && rUrg.ativo && rUrg.dias === 7 && rUrg.urgente
      && rEnd.ativo && rEnd.dias === 0 && rEnd.urgente
      && !rAfter.ativo
      && !rEstag.ativo;
  })()],
  ['Unit test v1.9.0: Probatorio 3-anniversary math, leap year 29/02, 31/30/7/0d bounds & formaIngresso filter', (() => {
    function avaliarProb(formaIngresso, dataEx, hojeDate) {
      const norm = String(formaIngresso || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
      if (norm !== 'nomeacao cargo efetivo') return { ativo: false };
      const m = String(dataEx || '').match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
      if (!m) return { ativo: false };
      const dia = Number(m[1]), mes = Number(m[2]), ano = Number(m[3]);
      const hoje = new Date(hojeDate.getFullYear(), hojeDate.getMonth(), hojeDate.getDate());
      for (let ciclo = 1; ciclo <= 3; ciclo++) {
        const anoAniv = ano + ciclo;
        const bis = (anoAniv % 4 === 0 && anoAniv % 100 !== 0) || anoAniv % 400 === 0;
        const dAdj = mes === 2 && dia === 29 && !bis ? 28 : dia;
        const lim = new Date(anoAniv, mes - 1, dAdj);
        const diff = Math.round((lim.getTime() - hoje.getTime()) / 86400000);
        if (diff >= 0 && diff <= 30) return { ativo: true, ciclo, diasRestantes: diff, urgente: diff <= 7 };
      }
      return { ativo: false };
    }
    const r31 = avaliarProb('Nomeação Cargo Efetivo', '15/05/2025', new Date(2026, 3, 14)); // 31d -> false
    const r30 = avaliarProb('Nomeação Cargo Efetivo', '15/05/2025', new Date(2026, 3, 15)); // 30d -> ativo, c1, !urg
    const r7  = avaliarProb('Nomeação Cargo Efetivo', '15/05/2025', new Date(2027, 4, 8));  // 7d -> ativo, c2, urg
    const r0  = avaliarProb('Nomeação Cargo Efetivo', '15/05/2025', new Date(2028, 4, 15)); // 0d -> ativo, c3, urg
    const r4y = avaliarProb('Nomeação Cargo Efetivo', '15/05/2025', new Date(2029, 4, 10)); // 4th yr -> false
    const rCom = avaliarProb('Cargo Comissionado', '15/05/2025', new Date(2026, 4, 10));    // non-efetivo -> false
    const rBis = avaliarProb('Nomeação Cargo Efetivo', '29/02/2024', new Date(2025, 1, 20)); // leap->28/02, 8d -> ativo, c1, !urg
    return !r31.ativo
      && r30.ativo && r30.ciclo === 1 && r30.diasRestantes === 30 && !r30.urgente
      && r7.ativo && r7.ciclo === 2 && r7.diasRestantes === 7 && r7.urgente
      && r0.ativo && r0.ciclo === 3 && r0.diasRestantes === 0 && r0.urgente
      && !r4y.ativo
      && !rCom.ativo
      && rBis.ativo && rBis.ciclo === 1 && rBis.diasRestantes === 8 && !rBis.urgente;
  })()],
  ['NavbarTop unified Flexbox header (Opcao 1 official logo, redesigned hamburger, non-clickable logo, icon-only Home <=991px, no JS positioning)',
    code.includes('const NavbarTop =') &&
    code.includes("const STYLE_NAVBAR_ID = 'tcemg-navbar-styles'") &&
    code.includes("menu: '<svg") &&
    code.includes('.menu-toggler.responsive-toggler::before') &&
    code.includes('background-size: contain !important;') &&
    code.includes('background-position: center center !important;') &&
    code.includes('tc-nav-home-label') &&
    !code.includes('atualizarPosicaoBotaoBarra') &&
    !code.includes('tcemg-logo-link')
  ],
  ['Smooth expand/collapse animation on Hero & Slim profile drawers (grid-template-rows 0fr->1fr, preserved chevron SVG via .tc-toggle-label, prefers-reduced-motion)',
    code.includes('grid-template-rows: 0fr;') &&
    code.includes('tc-details-drawer-inner') &&
    code.includes('tc-details-drawer-body') &&
    code.includes('tc-toggle-label') &&
    code.includes('prefers-reduced-motion: reduce') &&
    !/\.tc-details-drawer\.is-collapsed\s*\{\s*display:\s*none/i.test(code)
  ],
  ['Feature v1.12.0: Home Calendar Strip (Option B below 3 cards, expandable mini-month + grouped upcoming events, 12h cache, year+1 lookup)',
    code.includes('const CalendarioHome =') &&
    code.includes('carregarFrequenciaAnual(') &&
    code.includes('carregarFrequenciaAnualAnoSeguinte(') &&
    code.includes('id="tc-home-cal-strip"') &&
    code.includes('id="tc-home-cal-toggle"') &&
    code.includes('tc-cal-strip-drawer') &&
    code.includes('atualizarCacheAno(') &&
    preview.includes('pesquisarFrequenciaAnual.jsf')
  ],
  ['Unit test v1.12.0: Event grouping bridges weekends + internal Feriado + year boundary (21/12->06/01), keeps separate types apart & ignores Sem vinculo', (() => {
    // Reproduz o algoritmo de CalendarioHome.agruparEventos para validação de borda
    const ehIgn = (k, l) => /sem\s*vinculo|desligado|inativo|falecido/i.test(`${k} ${l}`.normalize('NFD').replace(/[\u0300-\u036f]/g, ''));
    const ehFer = (k, l) => /feriado/i.test(`${k} ${l}`);
    const pad = (n) => String(n).padStart(2, '0');
    const chave = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
    const add = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
    const diff = (a, b) => Math.round((Date.UTC(b.getFullYear(), b.getMonth(), b.getDate()) - Date.UTC(a.getFullYear(), a.getMonth(), a.getDate())) / 86400000);
    function agrupar(anos) {
      const dm = new Map();
      Object.keys(anos).map(Number).sort((a, b) => a - b).forEach((ano) => {
        const obj = anos[ano];
        const lm = new Map(obj.legendas.map((l) => [l.key, l]));
        obj.dias.forEach((it) => {
          const leg = lm.get(it.k);
          if (ehIgn(it.k, leg.label)) return;
          const dt = new Date(ano, it.m, it.d);
          const kDt = chave(dt);
          dm.set(kDt, { date: dt, keyDt: kDt, key: it.k, label: leg.label, isFeriado: ehFer(it.k, leg.label) });
        });
      });
      const ord = Array.from(dm.values()).sort((a, b) => a.date - b.date);
      const cons = new Set(); const res = [];
      ord.forEach((evI) => {
        if (cons.has(evI.keyDt)) return; cons.add(evI.keyDt);
        let fim = evI.date; let ext = true;
        while (ext) {
          ext = false;
          const d1 = add(fim, 1), k1 = chave(d1), e1 = dm.get(k1);
          if (e1 && !cons.has(k1) && e1.key === evI.key) { cons.add(k1); fim = d1; ext = true; continue; }
          const fers = [];
          for (let o = 1; o <= 5; o++) {
            const dc = add(fim, o), kc = chave(dc), ec = dm.get(kc);
            if (ec && !cons.has(kc) && ec.key === evI.key) { fers.forEach((f) => cons.add(f.keyDt)); cons.add(kc); fim = dc; ext = true; break; }
            const dw = dc.getDay();
            if ((dw === 0 || dw === 6) && !ec) continue;
            if (ec && !cons.has(kc) && ec.isFeriado && !evI.isFeriado) { fers.push(ec); continue; }
            break;
          }
        }
        res.push({ key: evI.key, inicio: chave(evI.date), fim: chave(fim), total: diff(evI.date, fim) + 1 });
      });
      return res;
    }
    const leg = [
      { key: 'rec', label: 'Recesso' },
      { key: 'fer', label: 'Feriado' },
      { key: 'f', label: 'Férias' },
      { key: 'lic', label: 'Licenças' },
      { key: 'sv', label: 'Sem vínculo' }
    ];
    const g = agrupar({
      2026: { legendas: leg, dias: [
        { m: 11, d: 1, k: 'sv' },
        { m: 11, d: 21, k: 'rec' }, { m: 11, d: 22, k: 'rec' }, { m: 11, d: 23, k: 'rec' }, { m: 11, d: 24, k: 'rec' },
        { m: 11, d: 25, k: 'fer' },
        { m: 11, d: 28, k: 'rec' }, { m: 11, d: 29, k: 'rec' }, { m: 11, d: 30, k: 'rec' }, { m: 11, d: 31, k: 'rec' }
      ] },
      2027: { legendas: leg, dias: [
        { m: 0, d: 1, k: 'fer' },
        { m: 0, d: 4, k: 'rec' }, { m: 0, d: 5, k: 'rec' }, { m: 0, d: 6, k: 'rec' },
        { m: 0, d: 12, k: 'f' }, { m: 0, d: 13, k: 'f' },
        { m: 0, d: 14, k: 'lic' },
        { m: 3, d: 21, k: 'fer' }
      ] }
    });
    return g.length === 4
      && g[0].key === 'rec' && g[0].inicio === '2026-12-21' && g[0].fim === '2027-01-06' && g[0].total === 17
      && g[1].key === 'f' && g[1].inicio === '2027-01-12' && g[1].fim === '2027-01-13' && g[1].total === 2
      && g[2].key === 'lic' && g[2].inicio === '2027-01-14' && g[2].total === 1
      && g[3].key === 'fer' && g[3].inicio === '2027-04-21' && g[3].total === 1;
  })()],
  ['PortalShell UI/UX polish (centered 1260px Home & Subpages, #F4F6F9 canvas, white sidebar desktop+mobile, clean breadcrumb, removed duplicate Hero bell / Slim Home / Home banner toasts)',
    code.includes('const PortalShell =') &&
    code.includes("const STYLE_SHELL_ID = 'tcemg-shell-styles'") &&
    code.includes('tcemg-shell-active') &&
    code.includes('max-width: 1260px !important;') &&
    code.includes('background-color: var(--tc-canvas, #F4F6F9) !important;') &&
    code.includes('suprimirToastNaHome: true') &&
    !code.includes('${renderPopoverNotificacoes()}') &&
    !code.includes('class="tc-slim-btn is-home"')
  ],
  ['Sidebar 2-mode unification (fixed desktop >=992px, off-canvas drawer + backdrop <=991px, transparent li.active corners, aligned desktop Início)',
    code.includes('vincularDrawerMobile()') &&
    code.includes('tcemg-sidebar-backdrop') &&
    code.includes('translateX(-105%) !important;') &&
    code.includes('background-size: auto 32px !important;') &&
    code.includes('.page-sidebar-menu > li.active') &&
    code.includes('background-color: transparent !important;')
  ],
  ['Item 5: Legacy PrimeFaces subpage skin (wine buttons, rounded panels/datatables), unified FrequenciaAnual next-event via CalendarioHome & :focus-visible keyboard accessibility',
    code.includes('body.tcemg-subpage-active #formulario\\\\:divConteudo .ui-datatable') &&
    code.includes('.ui-button:not(.ui-button-icon-only)') &&
    code.includes('encontrarProximoEvento(dados)') &&
    !code.includes('encontrarProximoFeriadoRecesso(') &&
    code.includes(':focus-visible')
  ],
  ['Anti-FOUC Option A at document_start (Manifest + Userscript, early shell CSS, 1800ms fail-safe, DOMContentLoaded bootstrap & continuous FrequenciaAnual AJAX anti-flash)',
    /@run-at\s+document-start/.test(code) &&
    extManifest.content_scripts?.[0]?.run_at === 'document_start' &&
    code.includes('const AntiFouc =') &&
    code.includes("const STYLE_EARLY_ID = 'tcemg-early-styles'") &&
    code.includes('reordenarEstilosNoHead()') &&
    code.includes("document.addEventListener('DOMContentLoaded', iniciarAplicacao") &&
    code.includes('tcemg-freq-show-orig') &&
    code.includes('1800')
  ],
  ['Bugfixes (1C optical centering + collapsible desktop sidebar, nested .ui-panel/campoFormulario/autocomplete/paginator/dialog skin, AJAX Slim observer & direct Home GET)',
    code.includes('clamp(28px, calc(100vw - 1260px - 260px - 28px), 288px)') &&
    code.includes('montarToggleDesktop()') &&
    code.includes('tcemg-sidebar-collapsed') &&
    code.includes('btn.innerHTML = Icons.menu;') &&
    code.includes('iniciarObservadorSlimSubpagina()') &&
    code.includes('slimObserver.observe(document.documentElement') &&
    code.includes('#formulario\\\\:divCabecalho:has(#${SLIM_ID})') &&
    code.includes(':is(fieldset, .ui-panel) .ui-panel:not(.botoes_acao):not(.tcemg-ficha-hidden)') &&
    code.includes(':not(.tc-cal-year-box) > .ui-autocomplete.campoComponente > button.ui-button-icon-only') &&
    code.includes('body.tcemg-subpage-active #formulario\\\\:divConteudo .tcemg-ficha-hidden') &&
    code.includes('.ui-confirm-dialog button.ui-confirmdialog-no') &&
    code.includes('body.tcemg-shell-active .ui-widget-overlay') &&
    code.includes('backdrop-filter: blur(2.5px) !important;') &&
    code.includes('.ui-icon-seek-first::before')
  ],
  ['Home & Login footers show unified clickable brand + synced version linking to CHANGELOG.md, and Home calendar strip persists open/closed state',
    code.includes('const APP_VERSION =') &&
    code.includes('function obterVersaoExibida()') &&
    code.includes("const CHANGELOG_URL = 'https://github.com/gabrielgbs/dashboard-portaldoservidor-tcemg/blob/main/CHANGELOG.md'") &&
    code.includes('class="tc-footer-version-link"') &&
    code.includes("id = 'tcemg-login-footer'") &&
    code.includes('Dashboard Portal do Servidor TCEMG · v') &&
    code.includes("calendarioAberto: 'tcemg_dash_calendario_aberto_v1'") &&
    code.includes('Storage.set(CONFIG.storageKeys.calendarioAberto, state.calendario.aberto)') &&
    /@updateURL\s+https:\/\/raw\.githubusercontent\.com\/gabrielgbs\/dashboard-portaldoservidor-tcemg\/main\/dashboard-portal-tcemg\.user\.js/.test(code) &&
    /@downloadURL\s+https:\/\/raw\.githubusercontent\.com\/gabrielgbs\/dashboard-portaldoservidor-tcemg\/main\/dashboard-portal-tcemg\.user\.js/.test(code) &&
    !code.includes("'Extensão Edge'")
  ],
  ['ThemeManager (5 schemes: Institucional/Oceano/Esmeralda/Grafite/Alto Contraste Okabe-Ito Orange+Blue, Light/Dark/Auto modes, document_start Anti-FOUC & Login toggle)',
    code.includes('const ThemeManager =') &&
    code.includes("const STYLE_THEME_ID = 'tcemg-theme-styles'") &&
    code.includes("id: 'alto-contraste'") &&
    code.includes('#A83200') &&
    code.includes('#005B8F') &&
    code.includes('ThemeManager.iniciarPrecoce()') &&
    code.includes('montarBotaoBarraSuperior()') &&
    code.includes('montarBotaoLogin(') &&
    code.includes('prefers-color-scheme: dark') &&
    !code.includes('dalton')
  ],
  ['Canal Externo de Avisos (config/avisos.json, Banco de Talentos tom positive, allowlist TCE-MG/M365, ctaPortalMenu, perms & cache 6h)', (() => {
    const m = extManifest;
    const bg = fs.readFileSync(path.join(root, 'dist/edge-extension/background.js'), 'utf8');
    const privacy = fs.readFileSync(path.join(root, 'PRIVACY.md'), 'utf8');
    const avisosJson = JSON.parse(fs.readFileSync(path.join(root, 'config/avisos.json'), 'utf8'));
    const bt = Array.isArray(avisosJson.avisos) && avisosJson.avisos.find((a) => a.id === 'banco-talentos-tcemg-2026');
    const dominiosM365 = new Set(['teams.microsoft.com', 'stream.microsoft.com', 'onedrive.live.com', 'lists.live.com', 'aka.ms']);
    function validarUrl(rawUrl) {
      const limpa = String(rawUrl || '').trim();
      if (!limpa) return null;
      if (limpa.startsWith('/sightWebPortal/') && !limpa.startsWith('//')) return { url: limpa, externa: false };
      let parsed;
      try { parsed = new URL(limpa); } catch (_) { return null; }
      if (parsed.protocol !== 'https:') return null;
      const host = parsed.hostname.toLowerCase();
      const ok = host === 'tce.mg.gov.br' || host.endsWith('.tce.mg.gov.br')
        || host === 'sharepoint.com' || host.endsWith('.sharepoint.com')
        || host === 'office.com' || host.endsWith('.office.com')
        || host === 'office365.com' || host.endsWith('.office365.com')
        || host === 'cloud.microsoft' || host.endsWith('.cloud.microsoft')
        || dominiosM365.has(host)
        || host === 'forms.gle'
        || (host === 'docs.google.com' && parsed.pathname.startsWith('/forms/'))
        || (host === 'github.com' && parsed.pathname.startsWith('/gabrielgbs/dashboard-portaldoservidor-tcemg'));
      return ok ? { url: parsed.href, externa: true } : null;
    }
    function evalAnual(ini, fim, hoje) {
      const m1 = ini.match(/^(\d{2})-(\d{2})$/), m2 = fim.match(/^(\d{2})-(\d{2})$/);
      const ano = hoje.getFullYear();
      const d1 = new Date(ano, Number(m1[1]) - 1, Number(m1[2]));
      const d2 = new Date(ano, Number(m2[1]) - 1, Number(m2[2]));
      const cruza = Number(m1[1]) > Number(m2[1]) || (Number(m1[1]) === Number(m2[1]) && Number(m1[2]) > Number(m2[2]));
      if (!cruza) return { ativo: hoje >= d1 && hoje <= d2, ciclo: String(ano) };
      if (hoje >= d1) return { ativo: true, ciclo: String(ano) };
      if (hoje <= d2) return { ativo: true, ciclo: String(ano - 1) };
      return { ativo: false, ciclo: '' };
    }
    return Boolean(bt)
      && bt.tom === 'positive'
      && bt.ctaPortalMenu === 'Curriculum Vitae'
      && bt.textoBotaoDispensar === 'Já atualizei'
      && m.host_permissions.includes('https://raw.githubusercontent.com/*')
      && /@connect\s+raw\.githubusercontent\.com/.test(code)
      && bg.includes('TCEMG_FETCH_AVISOS_EXTERNOS')
      && bg.includes('comunicadosExternos: true')
      && privacy.includes('raw.githubusercontent.com')
      && code.includes('const AvisosExternos =')
      && code.includes('avaliarPeriodo(')
      && code.includes("host === 'forms.gle'")
      && code.includes('tc-banner-btn-cta')
      && code.includes('tc-nc-cta-btn')
      && code.includes('tc-banner.is-positive')
      && code.includes('tc-nc-card.is-positive')
      && code.includes('data-tc-portal-menu')
      && preview.includes('data-scenario="avisos_externos"')
      && validarUrl('/sightWebPortal/view/xhtml/pessoa/curriculo.jsf')?.externa === false
      && Boolean(validarUrl('https://forms.office.com/r/abc123'))
      && Boolean(validarUrl('https://tcemggovbr.sharepoint.com/sites/dgp'))
      && Boolean(validarUrl('https://forms.cloud.microsoft/pages/response'))
      && Boolean(validarUrl('https://intranet.tce.mg.gov.br/noticias'))
      && Boolean(validarUrl('https://forms.gle/abcXYZ123'))
      && Boolean(validarUrl('https://docs.google.com/forms/d/e/1FAIpQLSc/viewform'))
      && validarUrl('https://docs.google.com/document/d/123') === null
      && validarUrl('javascript:alert(1)') === null
      && validarUrl('http://intranet.tce.mg.gov.br') === null
      && validarUrl('https://evil.com/phishing') === null
      && validarUrl('//evil.com/phishing') === null
      && validarUrl('https://github.com/outro/repo') === null
      && evalAnual('10-10', '11-10', new Date(2026, 9, 10)).ativo === true
      && evalAnual('10-10', '11-10', new Date(2026, 9, 9)).ativo === false
      && evalAnual('10-10', '11-10', new Date(2027, 10, 10)).ciclo === '2027'
      && evalAnual('12-15', '01-15', new Date(2026, 11, 20)).ciclo === '2026'
      && evalAnual('12-15', '01-15', new Date(2027, 0, 5)).ciclo === '2026'
      && evalAnual('12-15', '01-15', new Date(2027, 0, 16)).ativo === false;
  })()],
  ['Metronic components.css shield: 100% of border-radius rules across src/core/*.js and src/styles/*.css use !important', (() => {
    const dirs = [
      { dir: path.join(root, 'src/core'), ext: '.js' },
      { dir: path.join(root, 'src/styles'), ext: '.css' }
    ];
    const missing = [];
    for (const { dir, ext } of dirs) {
      for (const file of fs.readdirSync(dir).filter((f) => f.endsWith(ext))) {
        const lines = fs.readFileSync(path.join(dir, file), 'utf8').split(/\r?\n/);
        lines.forEach((l, idx) => {
          if (/^\s*border-(?:[a-z-]+-)?radius\s*:/i.test(l) && !/!important/i.test(l)) {
            missing.push(`${file}:${idx + 1}`);
          }
        });
      }
    }
    return missing.length === 0;
  })()],
  ['Modular src/ architecture: src/core/*.js + src/styles/*.css cleanly assembled with zero unresolved CSS placeholders and no legacy monolith', (() => {
    const coreFiles = fs.readdirSync(path.join(root, 'src/core')).filter((f) => f.endsWith('.js'));
    const styleFiles = fs.readdirSync(path.join(root, 'src/styles')).filter((f) => f.endsWith('.css'));
    const extContent = fs.readFileSync(path.join(root, 'dist/edge-extension/content.js'), 'utf8');
    return !fs.existsSync(path.join(root, 'src/dashboard-core.js'))
      && coreFiles.length >= 15
      && styleFiles.length >= 10
      && !code.includes('/*__CSS:')
      && !extContent.includes('/*__CSS:');
  })()],
  ['Tampermonkey sandbox hygiene: no view: window passed to MouseEvent', !/new\s+MouseEvent\([\s\S]{0,200}view\s*:\s*window\b/.test(code)],
  ['Breadcrumb theme unification (tematizarBreadcrumb overrides inline !important legacy orange/crimson segments & spans)',
    code.includes('tematizarBreadcrumb()') &&
    code.includes('data-tc-bc-accent') &&
    code.includes('.page-bar [data-tc-bc-accent="1"]')
  ],
  ['Contracheque direct PDF viewer (Option A header Todos link, clickable featured + 2 previous payslips, removed heavy CTA button, 4-step JSF menu->gerarHash->rowSelect->multipart PDF flow + hybrid Android download & Desktop named viewer bar)',
    code.includes('obterPdfContracheque(') &&
    code.includes('navegarParaContracheques(') &&
    code.includes('_seguirRedirectHtmlSeNecessario(') &&
    code.includes('abrirPdfContracheque(') &&
    code.includes('suportaPdfInline()') &&
    code.includes('gerarNomeArquivoContracheque(') &&
    code.includes('preencherAbaVisualizadorPdf(') &&
    code.includes('id="tc-pdf-save"') &&
    code.includes('data-tc-pdf-loading="1"') &&
    code.includes('tc-link-todos-contracheques') &&
    code.includes('tc-payslip-featured') &&
    code.includes('data-tc-pdf-codigo') &&
    !code.includes('Consultar Contracheques ${Icons.external}')
  ],
  ['CSS template-literal escaping hygiene: no unescaped single-backslash colons (\\:) in src/styles/*.css', (() => {
    const dir = path.join(root, 'src/styles');
    const broken = [];
    for (const file of fs.readdirSync(dir).filter((f) => f.endsWith('.css'))) {
      const content = fs.readFileSync(path.join(dir, file), 'utf8');
      if (/(?<!\\)\\:/.test(content)) broken.push(file);
    }
    return broken.length === 0;
  })()],
  ['Curriculum Vitae unificado (Proposta A: 6 subtelas consolidadas, modal iframe tematizado, exclusão AJAX oficial, impressão/PDF, âncoras, completude e @noframes)',
    code.includes('const CurriculumVitae =') &&
    code.includes('ehPaginaCurriculum()') &&
    code.includes('inicializarSubtelaCurriculum(') &&
    code.includes('listarTabelaCurriculum(') &&
    code.includes('selecionarLinhaTabelaCurriculum(') &&
    code.includes('excluirRegistroCurriculum(') &&
    code.includes('abrirModalFormulario(') &&
    code.includes('estilizarIframeForm(') &&
    code.includes('imprimirCurriculo()') &&
    code.includes('alternarMenuOriginal()') &&
    code.includes('tcemg-cv-iframe') &&
    code.includes('pesquisarCurriculumExperiencia.jsf') &&
    code.includes('pesquisarCurriculumInstrucao.jsf') &&
    code.includes('pesquisarCurriculumTreinamento.jsf') &&
    code.includes('pesquisarCurriculumFerramenta.jsf') &&
    code.includes('pesquisarCurriculumTrabPublicado.jsf') &&
    code.includes('pesquisarCurriculumInteresse.jsf') &&
    /@noframes\b/.test(code) &&
    previewCurriculum.includes('data-tcemg-mode="curriculum"')
  ],
  ['Curriculum Vitae hardening: original menu Masonry/absolute reset on 1st click, sandboxed iframe (no top-navigation), fetch /gerarHash/ resolver, confirmDialog rescue & DOM field expansion',
    code.includes('_normalizarLayoutMenuOriginal(') &&
    code.includes('[style*="position: absolute"]') &&
    code.includes('sandbox="allow-forms allow-scripts allow-same-origin allow-modals"') &&
    !code.includes('allow-top-navigation') &&
    code.includes('resolverFormularioCurriculum(') &&
    code.includes('_resolverRedirectParaIframe(') &&
    code.includes('tcemg-cv-iframe-doc') &&
    code.includes('html body.tcemg-cv-iframe-doc .page-content > table') &&
    code.includes('_ajustarLayoutCamposIframe(') &&
    code.includes('_ajustarDialogosIframe(')
  ],
  ['Privacy guard: mocks use only fictional placeholder data (no leaked CPFs, corporate emails or session hash tokens)', (() => {
    const mocks = [home, sub, loginMock, ponto, banco, bancoXml, contra, preview, previewSub, previewLogin, previewFreqAnual, previewCurriculum];
    const cpfsPermitidos = new Set(['000.000.000-00', '111.111.111-11', '123.456.789-00', '999.999.999-99']);
    const emailsPermitidos = new Set(['maria.souza@tce.mg.gov.br', 'servidor@tce.mg.gov.br', 'usuario@tce.mg.gov.br']);
    const temVazamento = mocks.some((t) => {
      const cpfs = t.match(/\b\d{3}\.\d{3}\.\d{3}-\d{2}\b/g) || [];
      if (cpfs.some((c) => !cpfsPermitidos.has(c))) return true;
      const emails = t.match(/\b[a-z0-9._%+-]+@tce\.mg\.gov\.br\b/gi) || [];
      if (emails.some((e) => !emailsPermitidos.has(e.toLowerCase()))) return true;
      if (/valorHashPagina=\d+/i.test(t)) return true;
      return false;
    });
    const usaPersonaFicticia =
      home.includes('Maria Clara') &&
      preview.includes('Maria Clara') &&
      preview.includes('40192');
    return !temVazamento && usaPersonaFicticia;
  })()]
];

let failed = 0;
for (const [name, ok] of checks) {
  console.log(`${ok ? 'PASS' : 'FAIL'} - ${name}`);
  if (!ok) failed++;
}

process.exit(failed ? 1 : 0);
