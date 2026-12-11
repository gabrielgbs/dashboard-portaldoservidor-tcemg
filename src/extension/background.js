/* ============================================================================
   Dashboard Portal do Servidor TCE-MG — Service Worker (Manifest V3)
   - Clique no ícone: abre nova aba no Portal do Servidor
   - Notificações nativas (chrome.notifications) mesmo com a aba fechada
   - Alarmes precisos de jornada + polling leve de Ponto (15m) e Contracheque (30m)
   - Proxy autenticado de foto Microsoft 365 (SharePoint) compatível com CSP
============================================================================ */

'use strict';

const ORIGIN = 'https://portalservidor.tce.mg.gov.br';
const URLS = {
    home: `${ORIGIN}/sightWebPortal/view/xhtml/portal/paginasPortal/paginaPrincipalPortal.jsf`,
    login: `${ORIGIN}/sightWebPortal/login/login.jsf`,
    ponto: `${ORIGIN}/sightWebPortal/view/xhtml/pessoa/frequencia/pesquisarFuncFreqPonto.jsf`,
    contracheque: `${ORIGIN}/sightWebPortal/view/xhtml/pessoa/pagamento/pesquisarFolhaContracheque.jsf`
};

const M365_PHOTO_URLS = [
    'https://tcemggovbr-my.sharepoint.com/_layouts/15/userphoto.aspx?size=L&accountname=',
    'https://tcemggovbr.sharepoint.com/_layouts/15/userphoto.aspx?size=L&accountname='
];

const SISORG_ORIGIN = 'https://sisorg.tce.mg.gov.br';
const SISORG_DEFAULTS = {
    homeUrl: `${SISORG_ORIGIN}/`,
    orgPageUrl: `${SISORG_ORIGIN}/organograma/organograma-2025-2026/`,
    dataJsUrl: `${SISORG_ORIGIN}/wp-content/themes/organograma/dados_json/organograma-2025-2026/2026/outubro/28_10_2026_10_09_36/data.js`,
    photoPrefix: `${SISORG_ORIGIN}/wp-content/uploads/organograma-2025-2026/`
};

const AVISOS_EXTERNOS_URL =
    'https://raw.githubusercontent.com/gabrielgbs/dashboard-portaldoservidor-tcemg/main/config/avisos.json';

const ALARMS = {
    POLL_PONTO: 'tcemg_poll_ponto',
    POLL_CONTRACHEQUE: 'tcemg_poll_contracheque',
    JORNADA_PREVIO: 'tcemg_jornada_previo',
    JORNADA_CUMPRIDA: 'tcemg_jornada_cumprida',
    INTERVALO_630: 'tcemg_intervalo_630'
};

const STORAGE_KEY = 'tcemg_ext_state_v1';
const SENT_KEY = 'tcemg_ext_notif_sent_v1';
const M365_PHOTO_KEY = 'tcemg_ext_m365_photo_v1';
const AVISO_PREVIO_MIN = 10;
const LIMIAR_INTERVALO_MIN = 390; // 6h30

const DEFAULT_PREFS = {
    enabled: true,
    avisoPrevio: true,
    jornadaCumprida: true,
    intervalo630: true,
    bancoCritico: true,
    contrachequeNovo: true,
    avaliacaoProbatorio: true,
    agendamentoFerias: true,
    comunicadosExternos: true,
    sessaoExpirada: true,
    tabTitle: true
};

/* ============================================================================
   UTILITÁRIOS PUROS (Sem DOMParser / FileReader — 100% Service Worker safe)
============================================================================ */

function pad(n) {
    return String(n).padStart(2, '0');
}

function formatarDataChave(date) {
    return `${pad(date.getDate())}/${pad(date.getMonth() + 1)}/${date.getFullYear()}`;
}

function formatarIsoDia(date) {
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function formatarHora(date) {
    return `${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function formatarDuracaoMinutos(totalMin) {
    const abs = Math.max(0, Math.floor(Math.abs(totalMin)));
    return `${pad(Math.floor(abs / 60))}h${pad(abs % 60)}m`;
}

function parseDataHora(valor) {
    if (!valor) return null;
    const match = String(valor).match(/(\d{2})\/(\d{2})\/(\d{4})\s+(\d{2})h(\d{2})m/);
    if (!match) return null;
    const [, dia, mes, ano, hora, minuto] = match;
    return new Date(Number(ano), Number(mes) - 1, Number(dia), Number(hora), Number(minuto), 0, 0);
}

function decodeHtmlEntities(str) {
    return String(str || '')
        .replace(/&nbsp;/gi, ' ')
        .replace(/&amp;/gi, '&')
        .replace(/&lt;/gi, '<')
        .replace(/&gt;/gi, '>')
        .replace(/&quot;/gi, '"')
        .replace(/&#39;/gi, "'")
        .replace(/<[^>]+>/g, '')
        .replace(/\s+/g, ' ')
        .trim();
}

function arrayBufferToBase64(buffer) {
    const bytes = new Uint8Array(buffer);
    const chunkSize = 0x8000;
    let binary = '';
    for (let i = 0; i < bytes.length; i += chunkSize) {
        binary += String.fromCharCode.apply(null, bytes.subarray(i, i + chunkSize));
    }
    return btoa(binary);
}

function ehTelaLoginHtml(html) {
    return /IDENTIFICA[ÇC][ÃA]O DO USU[ÁA]RIO/i.test(html) || /j_spring_security_check/i.test(html);
}

/* ============================================================================
   STORAGE & DEDUPLICAÇÃO
============================================================================ */

async function lerEstado() {
    const res = await chrome.storage.local.get(STORAGE_KEY);
    const saved = res[STORAGE_KEY] || {};
    return {
        jornadaDiariaMinutos: saved.jornadaDiariaMinutos || 360,
        prefs: { ...DEFAULT_PREFS, ...(saved.prefs || {}) },
        ultimoContrachequeCodigo: saved.ultimoContrachequeCodigo || '',
        sessaoAtiva: Boolean(saved.sessaoAtiva),
        ultimoSyncMs: saved.ultimoSyncMs || 0
    };
}

async function salvarEstado(parcial) {
    const atual = await lerEstado();
    const novo = {
        ...atual,
        ...parcial,
        prefs: parcial.prefs ? { ...atual.prefs, ...parcial.prefs } : atual.prefs
    };
    await chrome.storage.local.set({ [STORAGE_KEY]: novo });
    return novo;
}

async function jaNotificada(key) {
    if (!key) return false;
    const res = await chrome.storage.local.get(SENT_KEY);
    const mapa = res[SENT_KEY] || {};
    return Boolean(mapa[key]);
}

async function marcarNotificada(key) {
    if (!key) return;
    const res = await chrome.storage.local.get(SENT_KEY);
    const mapa = res[SENT_KEY] || {};
    const limite = Date.now() - 45 * 24 * 60 * 60 * 1000;
    const limpo = {};
    for (const [k, ts] of Object.entries(mapa)) {
        if (typeof ts === 'number' && ts >= limite) limpo[k] = ts;
    }
    limpo[key] = Date.now();
    await chrome.storage.local.set({ [SENT_KEY]: limpo });
}

/* ============================================================================
   NOTIFICAÇÕES NATIVAS & ABERTURA DO PORTAL
============================================================================ */

async function dispararNotificacao({ key, title, body, force = false }) {
    const estado = await lerEstado();
    if (!force && !estado.prefs.enabled) return false;
    if (!force && key && (await jaNotificada(key))) return false;

    if (key && !force) {
        await marcarNotificada(key);
    }

    const notifId = key ? `tcemg:${key}:${Date.now()}` : `tcemg:msg:${Date.now()}`;
    chrome.notifications.create(notifId, {
        type: 'basic',
        iconUrl: chrome.runtime.getURL('icons/icon-128.png'),
        title: title || 'Dashboard Portal do Servidor TCE-MG',
        message: body || '',
        priority: 2
    });
    return true;
}

async function abrirOuFocarPortal({ sempreNovaAba = false } = {}) {
    if (!sempreNovaAba) {
        try {
            const tabs = await chrome.tabs.query({ url: `${ORIGIN}/*` });
            if (tabs && tabs.length > 0) {
                const target = tabs.find((t) => (t.url || '').includes('paginaPrincipalPortal.jsf')) || tabs[0];
                await chrome.tabs.update(target.id, { active: true });
                if (typeof target.windowId === 'number') {
                    await chrome.windows.update(target.windowId, { focused: true });
                }
                return;
            }
        } catch (_) {
            // Fallback: abre nova aba
        }
    }
    await chrome.tabs.create({ url: URLS.home });
}

/* ============================================================================
   PARSERS LEVES PARA BACKGROUND (Ponto e Contracheque)
============================================================================ */

function parsePontoHtml(html) {
    const tbodyMatch = html.match(/id=["']formulario:tabelaResultado_data["'][^>]*>([\s\S]*?)<\/tbody>/i);
    if (!tbodyMatch) return [];

    const registros = [];
    const trRegex = /<tr\b[^>]*>([\s\S]*?)<\/tr>/gi;
    let trMatch;
    while ((trMatch = trRegex.exec(tbodyMatch[1])) !== null) {
        if (/ui-datatable-empty-message/i.test(trMatch[0])) continue;
        const tds = [];
        const tdRegex = /<td\b[^>]*>([\s\S]*?)<\/td>/gi;
        let tdMatch;
        while ((tdMatch = tdRegex.exec(trMatch[1])) !== null) {
            tds.push(decodeHtmlEntities(tdMatch[1]));
        }
        if (tds.length >= 2 && parseDataHora(tds[0])) {
            registros.push({ entrada: tds[0], saida: tds[1] || '' });
        }
    }
    return registros;
}

function calcularJornadaBg(registros, agora, jornadaMinutos) {
    const hojeStr = formatarDataChave(agora);
    const jornadaSeg = jornadaMinutos * 60;

    const hoje = registros
        .filter((r) => r.entrada.startsWith(hojeStr))
        .map((r) => ({
            entradaDate: parseDataHora(r.entrada),
            saidaDate: r.saida ? parseDataHora(r.saida) : null
        }))
        .filter((r) => r.entradaDate)
        .sort((a, b) => a.entradaDate.getTime() - b.entradaDate.getTime());

    let segTrabalhados = 0;
    for (const r of hoje) {
        const fim = r.saidaDate || agora;
        segTrabalhados += Math.max(0, Math.floor((fim.getTime() - r.entradaDate.getTime()) / 1000));
    }

    const registroAberto = hoje.find((r) => !r.saidaDate) || null;
    const segRestantes = Math.max(0, jornadaSeg - segTrabalhados);
    const cumprida = segTrabalhados >= jornadaSeg;
    const saidaPrevista = registroAberto && !cumprida ? new Date(agora.getTime() + segRestantes * 1000) : null;
    const segAte630 = Math.max(0, LIMIAR_INTERVALO_MIN * 60 - segTrabalhados);
    const horario630 = registroAberto && segAte630 > 0 ? new Date(agora.getTime() + segAte630 * 1000) : null;

    return {
        registroAberto: Boolean(registroAberto),
        segTrabalhados,
        segRestantes,
        cumprida,
        saidaPrevista,
        horario630,
        atingiu630: segTrabalhados >= LIMIAR_INTERVALO_MIN * 60
    };
}

function parseContrachequeHtml(html) {
    const tbodyMatch = html.match(/id=["']formulario:tabelaResultado_data["'][^>]*>([\s\S]*?)<\/tbody>/i);
    if (!tbodyMatch) return null;

    const trMatch = tbodyMatch[1].match(/<tr\b[^>]*>([\s\S]*?)<\/tr>/i);
    if (!trMatch || /ui-datatable-empty-message/i.test(trMatch[0])) return null;

    const tds = [];
    const tdRegex = /<td\b[^>]*>([\s\S]*?)<\/td>/gi;
    let tdMatch;
    while ((tdMatch = tdRegex.exec(trMatch[1])) !== null) {
        tds.push(decodeHtmlEntities(tdMatch[1]));
    }
    if (tds.length < 2 || !tds[0]) return null;

    const codigo = tds[0];
    const descricao = tds[1] || codigo;
    const limpa = descricao.replace(/^Folha de\s+/i, '').trim();
    const competencia = limpa ? limpa.charAt(0).toUpperCase() + limpa.slice(1) : codigo;

    let mesAtual = false;
    let ehDecimoTerceiro = false;
    const match = codigo.match(/^(\d{2})\/(\d{4})(?:-(\d+))?/);
    if (match) {
        const mes = Number(match[1]);
        const ano = Number(match[2]);
        const sufixo = match[3] || '';
        const hoje = new Date();
        const mesHoje = hoje.getMonth() + 1;
        const anoHoje = hoje.getFullYear();
        ehDecimoTerceiro = mes === 13 || sufixo === '013';
        mesAtual = ano === anoHoje && (mes === mesHoje || (mes === 13 && mesHoje >= 11));
    }

    return { codigo, competencia, mesAtual, ehDecimoTerceiro };
}

/* ============================================================================
   AGENDAMENTO DE ALARMES EM BACKGROUND (Funciona mesmo com a aba fechada)
============================================================================ */

async function cancelarAlarmesJornada() {
    await Promise.all([
        chrome.alarms.clear(ALARMS.JORNADA_PREVIO),
        chrome.alarms.clear(ALARMS.JORNADA_CUMPRIDA),
        chrome.alarms.clear(ALARMS.INTERVALO_630)
    ]);
}

async function pausarTodosAlarmesPorSessao() {
    await Promise.all([
        cancelarAlarmesJornada(),
        chrome.alarms.clear(ALARMS.POLL_PONTO),
        chrome.alarms.clear(ALARMS.POLL_CONTRACHEQUE)
    ]);
    await salvarEstado({ sessaoAtiva: false });
}

async function garantirPollingsBackground() {
    const existingPonto = await chrome.alarms.get(ALARMS.POLL_PONTO);
    if (!existingPonto) {
        chrome.alarms.create(ALARMS.POLL_PONTO, { periodInMinutes: 15 });
    }
    const existingContra = await chrome.alarms.get(ALARMS.POLL_CONTRACHEQUE);
    if (!existingContra) {
        chrome.alarms.create(ALARMS.POLL_CONTRACHEQUE, { periodInMinutes: 30 });
    }
}

async function reagendarAlarmesJornada({ registroAberto, saidaPrevistaMs, horario630Ms }) {
    await cancelarAlarmesJornada();
    if (!registroAberto) return;

    const agora = Date.now();
    if (saidaPrevistaMs && saidaPrevistaMs > agora) {
        const previoMs = saidaPrevistaMs - AVISO_PREVIO_MIN * 60 * 1000;
        if (previoMs > agora + 5000) {
            chrome.alarms.create(ALARMS.JORNADA_PREVIO, { when: previoMs });
        }
        chrome.alarms.create(ALARMS.JORNADA_CUMPRIDA, { when: saidaPrevistaMs });
    }

    if (horario630Ms && horario630Ms > agora + 5000) {
        chrome.alarms.create(ALARMS.INTERVALO_630, { when: horario630Ms });
    }
}

async function verificarSessaoEBuscar(url) {
    const resp = await fetch(url, { credentials: 'include' });
    if (!resp.ok) {
        throw new Error(`HTTP ${resp.status}`);
    }
    const html = await resp.text();
    if (ehTelaLoginHtml(html)) {
        const estado = await lerEstado();
        await pausarTodosAlarmesPorSessao();
        if (estado.prefs.sessaoExpirada) {
            const agora = new Date();
            const horaKey = `${formatarIsoDia(agora)}_${pad(agora.getHours())}`;
            await dispararNotificacao({
                key: `sessao_expirada_${horaKey}`,
                title: 'Portal TCE-MG · Sessão expirada',
                body: 'Sua sessão no Portal do Servidor expirou. Clique para abrir e fazer login novamente.'
            });
        }
        return null;
    }
    return html;
}

async function executarVerificacaoPontoBg() {
    const estado = await lerEstado();
    if (!estado.sessaoAtiva || !estado.prefs.enabled) return;

    try {
        const html = await verificarSessaoEBuscar(URLS.ponto);
        if (!html) return;

        const agora = new Date();
        const registros = parsePontoHtml(html);
        const j = calcularJornadaBg(registros, agora, estado.jornadaDiariaMinutos);
        const dataKey = formatarIsoDia(agora);
        const metaKey = String(estado.jornadaDiariaMinutos);
        const metaStr = formatarDuracaoMinutos(estado.jornadaDiariaMinutos);

        await reagendarAlarmesJornada({
            registroAberto: j.registroAberto,
            saidaPrevistaMs: j.saidaPrevista ? j.saidaPrevista.getTime() : null,
            horario630Ms: j.horario630 ? j.horario630.getTime() : null
        });

        if (
            estado.prefs.avisoPrevio &&
            j.registroAberto &&
            !j.cumprida &&
            j.segRestantes > 0 &&
            j.segRestantes <= AVISO_PREVIO_MIN * 60
        ) {
            const mins = Math.max(1, Math.ceil(j.segRestantes / 60));
            await dispararNotificacao({
                key: `jornada_previo_${dataKey}_${metaKey}`,
                title: 'Portal TCE-MG · Fim da jornada próximo',
                body: `Faltam cerca de ${mins} min para completar sua jornada (${metaStr}). Saída prevista: ${formatarHora(j.saidaPrevista)}.`
            });
        }

        if (estado.prefs.jornadaCumprida && j.registroAberto && j.cumprida) {
            await dispararNotificacao({
                key: `jornada_cumprida_${dataKey}_${metaKey}`,
                title: 'Portal TCE-MG · Jornada cumprida',
                body: `Você completou sua jornada diária de ${metaStr}.`
            });
        }

        if (estado.prefs.intervalo630 && j.atingiu630) {
            await dispararNotificacao({
                key: `intervalo_630_${dataKey}`,
                title: 'Portal TCE-MG · Aviso de intervalo',
                body: 'Você atingiu 6h30 trabalhadas. Jornadas superiores a 7h exigem intervalo mínimo de 30 minutos.'
            });
        }
    } catch (_) {
        // Falha transitória de rede: tenta novamente no próximo alarme
    }
}

async function executarVerificacaoContrachequeBg() {
    const estado = await lerEstado();
    if (!estado.sessaoAtiva || !estado.prefs.enabled || !estado.prefs.contrachequeNovo) return;

    try {
        const html = await verificarSessaoEBuscar(URLS.contracheque);
        if (!html) return;

        const ultimo = parseContrachequeHtml(html);
        if (!ultimo?.codigo) return;

        const mudou = Boolean(estado.ultimoContrachequeCodigo && estado.ultimoContrachequeCodigo !== ultimo.codigo);
        if (estado.ultimoContrachequeCodigo !== ultimo.codigo) {
            await salvarEstado({ ultimoContrachequeCodigo: ultimo.codigo });
        }

        if (ultimo.mesAtual || mudou) {
            const rotulo = ultimo.ehDecimoTerceiro
                ? `13º / Gratificação disponível: ${ultimo.competencia} (${ultimo.codigo}).`
                : `Novo contracheque disponível: ${ultimo.competencia} (${ultimo.codigo}).`;

            await dispararNotificacao({
                key: `contracheque_${ultimo.codigo}`,
                title: 'Portal TCE-MG · Contracheque Disponível',
                body: rotulo
            });
        }
    } catch (_) {
        // Ignora falha transitória
    }
}

/* ============================================================================
   PROXY DA FOTO MICROSOFT 365 (SharePoint com fallback)
============================================================================ */

async function lerFotoM365Cache(email) {
    if (!email) return null;
    const res = await chrome.storage.local.get(M365_PHOTO_KEY);
    const cached = res[M365_PHOTO_KEY];
    if (!cached || cached.email !== email || !cached.dataUrl) return null;
    return { dataUrl: cached.dataUrl, ts: cached.ts || 0 };
}

async function salvarFotoM365Cache(email, dataUrl) {
    if (!email || !dataUrl || dataUrl.length > 450000) return;
    await chrome.storage.local.set({
        [M365_PHOTO_KEY]: { email, dataUrl, ts: Date.now() }
    });
}

async function buscarFotoM365(email) {
    if (!email || !/^[a-z0-9._-]+@[a-z0-9.-]+\.[a-z]{2,}$/i.test(email)) {
        return null;
    }

    const emailEnc = encodeURIComponent(email);
    for (const baseUrl of M365_PHOTO_URLS) {
        try {
            const resp = await fetch(`${baseUrl}${emailEnc}`, {
                method: 'GET',
                credentials: 'include'
            });
            if (!resp.ok) continue;

            const ct = (resp.headers.get('content-type') || '').split(';')[0].trim();
            if (!/^image\//i.test(ct)) continue;

            const buffer = await resp.arrayBuffer();
            if (!buffer || buffer.byteLength <= 500) continue;

            const b64 = arrayBufferToBase64(buffer);
            const dataUrl = `data:${ct};base64,${b64}`;
            await salvarFotoM365Cache(email, dataUrl);
            return dataUrl;
        } catch (_) {
            // Tenta próximo subdomínio SharePoint
        }
    }
    return null;
}

/* ============================================================================
   PROXY SISORG (Organograma público do TCE-MG + fotos das chefias)
============================================================================ */

function normalizarUrlSisorg(rawUrl) {
    if (!rawUrl || typeof rawUrl !== 'string') return null;
    try {
        const u = new URL(rawUrl, SISORG_ORIGIN);
        if (u.origin !== SISORG_ORIGIN) return null;
        return u.href;
    } catch (_) {
        return null;
    }
}

async function buscarSisorgData() {
    let orgPageUrl = SISORG_DEFAULTS.orgPageUrl;
    let dataJsUrl = SISORG_DEFAULTS.dataJsUrl;
    let photoPrefix = SISORG_DEFAULTS.photoPrefix;

    // 1. Descobre dinamicamente a página do biênio vigente na home do SISORG
    try {
        const homeResp = await fetch(SISORG_DEFAULTS.homeUrl, {
            method: 'GET',
            credentials: 'omit'
        });
        if (homeResp.ok) {
            const homeHtml = await homeResp.text();
            const matchOrg = homeHtml.match(
                /(?:https:\/\/sisorg\.tce\.mg\.gov\.br)?\/organograma\/organograma-[^"'\s<>]+/i
            );
            if (matchOrg) {
                const candidate = normalizarUrlSisorg(
                    matchOrg[0].endsWith('/') ? matchOrg[0] : `${matchOrg[0]}/`
                );
                if (candidate) orgPageUrl = candidate;
            }
        }
    } catch (_) {
        // Segue com URL padrão vigente
    }

    // 2. Extrai do HTML do organograma o data.js mais recente e o prefixo das fotos
    try {
        const orgResp = await fetch(orgPageUrl, {
            method: 'GET',
            credentials: 'omit'
        });
        if (orgResp.ok) {
            const orgHtml = await orgResp.text();
            const matchData = orgHtml.match(
                /(?:https:\/\/sisorg\.tce\.mg\.gov\.br)?\/wp-content\/themes\/organograma\/dados_json\/[^"'\s<>]*data\.js/i
            );
            if (matchData) {
                const candidate = normalizarUrlSisorg(matchData[0]);
                if (candidate) dataJsUrl = candidate;
            }
            const matchPrefix = orgHtml.match(
                /(?:https:\/\/sisorg\.tce\.mg\.gov\.br)?\/wp-content\/uploads\/organograma[^"'\s<>]*\//i
            );
            if (matchPrefix) {
                const candidate = normalizarUrlSisorg(matchPrefix[0]);
                if (candidate) photoPrefix = candidate;
            }
        }
    } catch (_) {
        // Segue com fallbacks conhecidos
    }

    // 3. Baixa o data.js (com fallback para URL padrão se a descoberta falhar)
    const candidatos =
        dataJsUrl === SISORG_DEFAULTS.dataJsUrl
            ? [dataJsUrl]
            : [dataJsUrl, SISORG_DEFAULTS.dataJsUrl];

    for (const url of candidatos) {
        try {
            const resp = await fetch(url, {
                method: 'GET',
                credentials: 'omit'
            });
            if (!resp.ok) continue;
            const text = await resp.text();
            if (text && text.includes('INPUT_DATA')) {
                return {
                    ok: true,
                    text,
                    dataJsUrl: url,
                    photoPrefix,
                    orgPageUrl
                };
            }
        } catch (_) {
            // Tenta próximo candidato
        }
    }

    return {
        ok: false,
        error: 'Não foi possível carregar o organograma do SISORG.',
        orgPageUrl
    };
}

async function buscarFotoSisorg(photoUrl) {
    const safeUrl = normalizarUrlSisorg(photoUrl);
    if (!safeUrl) return null;

    try {
        const resp = await fetch(safeUrl, {
            method: 'GET',
            credentials: 'omit'
        });
        if (!resp.ok) return null;

        const ct = (resp.headers.get('content-type') || '').split(';')[0].trim();
        if (!/^image\//i.test(ct)) return null;

        const buffer = await resp.arrayBuffer();
        if (!buffer || buffer.byteLength <= 200) return null;

        const b64 = arrayBufferToBase64(buffer);
        return `data:${ct};base64,${b64}`;
    } catch (_) {
        return null;
    }
}

async function buscarAvisosExternos() {
    const controller = typeof AbortController === 'function' ? new AbortController() : null;
    const timer = controller ? setTimeout(() => controller.abort(), 8000) : null;
    try {
        const resp = await fetch(AVISOS_EXTERNOS_URL, {
            method: 'GET',
            credentials: 'omit',
            cache: 'no-cache',
            signal: controller ? controller.signal : undefined
        });
        if (!resp.ok) {
            return { ok: false, status: resp.status, avisos: [] };
        }
        const text = await resp.text();
        const json = JSON.parse(text);
        if (!json || !Array.isArray(json.avisos)) {
            return { ok: false, avisos: [] };
        }
        return {
            ok: true,
            versao: Number(json.versao) || 1,
            atualizadoEm: String(json.atualizadoEm || ''),
            avisos: json.avisos
        };
    } catch (_) {
        return { ok: false, avisos: [] };
    } finally {
        if (timer) clearTimeout(timer);
    }
}

/* ============================================================================
   LISTENERS DO SERVICE WORKER
============================================================================ */

// 1. Clique no ícone na barra do Edge -> abre uma nova aba no Portal do Servidor
chrome.action.onClicked.addListener(() => {
    abrirOuFocarPortal({ sempreNovaAba: true });
});

// 2. Clique na notificação -> foca a aba do Portal (ou abre nova se fechada)
chrome.notifications.onClicked.addListener((notifId) => {
    chrome.notifications.clear(notifId);
    abrirOuFocarPortal({ sempreNovaAba: false });
});

// 3. Alarmes em background (funcionam mesmo com a aba fechada)
chrome.alarms.onAlarm.addListener((alarm) => {
    if (
        alarm.name === ALARMS.POLL_PONTO ||
        alarm.name === ALARMS.JORNADA_PREVIO ||
        alarm.name === ALARMS.JORNADA_CUMPRIDA ||
        alarm.name === ALARMS.INTERVALO_630
    ) {
        executarVerificacaoPontoBg();
        return;
    }

    if (alarm.name === ALARMS.POLL_CONTRACHEQUE) {
        executarVerificacaoContrachequeBg();
    }
});

// 4. Mensagens vindas do content script
chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
    if (!message || !message.type) return false;

    if (message.type === 'TCEMG_NOTIFY') {
        dispararNotificacao({
            key: message.key,
            title: message.title,
            body: message.body,
            force: Boolean(message.force)
        })
            .then((ok) => sendResponse({ ok }))
            .catch(() => sendResponse({ ok: false }));
        return true;
    }

    if (message.type === 'TCEMG_FETCH_M365_PHOTO') {
        buscarFotoM365(message.email)
            .then((dataUrl) => sendResponse({ dataUrl }))
            .catch(() => sendResponse({ dataUrl: null }));
        return true;
    }

    if (message.type === 'TCEMG_GET_CACHED_M365_PHOTO') {
        lerFotoM365Cache(message.email)
            .then((cached) => sendResponse(cached || { dataUrl: null, ts: 0 }))
            .catch(() => sendResponse({ dataUrl: null, ts: 0 }));
        return true;
    }

    if (message.type === 'TCEMG_FETCH_SISORG_DATA') {
        buscarSisorgData()
            .then((result) => sendResponse(result))
            .catch(() =>
                sendResponse({
                    ok: false,
                    error: 'Erro interno ao consultar o SISORG.',
                    orgPageUrl: SISORG_DEFAULTS.orgPageUrl
                })
            );
        return true;
    }

    if (message.type === 'TCEMG_FETCH_SISORG_PHOTO') {
        buscarFotoSisorg(message.photoUrl)
            .then((dataUrl) => sendResponse({ dataUrl }))
            .catch(() => sendResponse({ dataUrl: null }));
        return true;
    }

    if (message.type === 'TCEMG_FETCH_AVISOS_EXTERNOS') {
        buscarAvisosExternos()
            .then((result) => sendResponse(result))
            .catch(() => sendResponse({ ok: false, avisos: [] }));
        return true;
    }

    if (message.type === 'TCEMG_SYNC_STATE') {
        (async () => {
            const payload = message.payload || {};
            const update = {
                sessaoAtiva: true,
                ultimoSyncMs: Date.now()
            };
            if (payload.jornadaDiariaMinutos) {
                update.jornadaDiariaMinutos = payload.jornadaDiariaMinutos;
            }
            if (payload.prefs) {
                update.prefs = payload.prefs;
            }
            if (payload.ultimoContrachequeCodigo) {
                update.ultimoContrachequeCodigo = payload.ultimoContrachequeCodigo;
            }
            if (payload.sessaoExpirada === true) {
                await pausarTodosAlarmesPorSessao();
                sendResponse({ ok: true });
                return;
            }

            await salvarEstado(update);
            await garantirPollingsBackground();

            if (payload.jornada) {
                await reagendarAlarmesJornada(payload.jornada);
            }
            sendResponse({ ok: true });
        })().catch(() => sendResponse({ ok: false }));
        return true;
    }

    return false;
});
