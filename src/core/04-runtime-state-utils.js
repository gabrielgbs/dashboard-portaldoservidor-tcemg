    /* =========================================================================
       1B. PONTE DE AMBIENTE (Extensão MV3 vs. Userscript Tampermonkey)
    ========================================================================= */

    const RuntimeBridge = {
        isExtension:
            typeof chrome !== 'undefined' &&
            Boolean(chrome.runtime && chrome.runtime.id && chrome.runtime.sendMessage),

        sendMessage(message) {
            return new Promise((resolve) => {
                if (!RuntimeBridge.isExtension) {
                    resolve(null);
                    return;
                }
                try {
                    chrome.runtime.sendMessage(message, (response) => {
                        if (chrome.runtime.lastError) {
                            resolve(null);
                            return;
                        }
                        resolve(response || null);
                    });
                } catch (_) {
                    resolve(null);
                }
            });
        },

        syncBackground(payload) {
            if (!RuntimeBridge.isExtension) return;
            RuntimeBridge.sendMessage({
                type: 'TCEMG_SYNC_STATE',
                payload
            });
        },

        sincronizarJornadaBackground() {
            if (!RuntimeBridge.isExtension || state.ponto.loading || state.ponto.error) return;
            const agora = new Date();
            const j = Domain.calcularJornada(
                state.ponto.registros,
                agora,
                state.jornadaDiariaMinutos
            );
            const segAte630 = Math.max(
                0,
                CONFIG.limiarAvisoIntervaloMinutos * 60 - j.segundosTrabalhados
            );
            const horario630Ms =
                j.registroAberto && segAte630 > 0 ? agora.getTime() + segAte630 * 1000 : null;

            RuntimeBridge.syncBackground({
                jornadaDiariaMinutos: state.jornadaDiariaMinutos,
                prefs: state.notifPrefs,
                jornada: {
                    registroAberto: Boolean(j.registroAberto),
                    saidaPrevistaMs: j.saidaPrevista ? j.saidaPrevista.getTime() : null,
                    horario630Ms
                }
            });
        }
    };

    const CONFIG = {
        jornadaDiariaMinutos: 360, // 6h padrão (configurável na UI e persistido em localStorage)
        limiarAvisoIntervaloMinutos: 390, // 6h30 conforme regra de aviso (>7h exige 30m de intervalo)
        avisoPrevioSaidaMinutos: 10, // Notifica quando faltarem <= 10 min para cumprir a jornada
        opcoesJornadaMinutos: [240, 360, 420, 480],
        polling: {
            pontoMs: 15 * 60 * 1000, // 15 min: ressincronização leve do ponto
            contrachequeMs: 30 * 60 * 1000 // 30 min: verificação de novo contracheque / 13º
        },
        m365: {
            photoBaseUrls: [
                'https://tcemggovbr-my.sharepoint.com/_layouts/15/userphoto.aspx?size=L&accountname=',
                'https://tcemggovbr.sharepoint.com/_layouts/15/userphoto.aspx?size=L&accountname='
            ],
            dominioEmail: 'tce.mg.gov.br',
            cacheTtlMs: 7 * 24 * 60 * 60 * 1000 // 7 dias (revalidado manualmente ao clicar em Atualizar)
        },
        sisorg: {
            origin: 'https://sisorg.tce.mg.gov.br',
            homeUrl: 'https://sisorg.tce.mg.gov.br/',
            orgPageUrl: 'https://sisorg.tce.mg.gov.br/organograma/organograma-2025-2026/',
            fallbackDataJsUrl:
                'https://sisorg.tce.mg.gov.br/wp-content/themes/organograma/dados_json/organograma-2025-2026/2026/outubro/28_10_2026_10_09_36/data.js',
            fallbackPhotoPrefix:
                'https://sisorg.tce.mg.gov.br/wp-content/uploads/organograma-2025-2026/',
            cacheTtlMs: 24 * 60 * 60 * 1000 // 24h (com fallback stale se offline)
        },
        calendarioCacheTtlMs: 12 * 60 * 60 * 1000, // 12h (invalidado ao clicar em Atualizar ou abrir Frequência Anual)
        avisosExternos: {
            url: 'https://raw.githubusercontent.com/gabrielgbs/dashboard-portaldoservidor-tcemg/main/config/avisos.json',
            cacheTtlMs: 6 * 60 * 60 * 1000 // 6h (revalidado ao clicar em Atualizar)
        },
        storageKeys: {
            jornadaMinutos: 'tcemg_dash_jornada_minutos_v1',
            fichaRecolhida: 'tcemg_dash_ficha_recolhida_v1',
            fichaSubpaginaRecolhida: 'tcemg_dash_ficha_subpagina_recolhida_v1',
            notifPrefs: 'tcemg_dash_notif_prefs_v1',
            notifSent: 'tcemg_dash_notif_sent_v1',
            ultimoContrachequeCodigo: 'tcemg_dash_ultimo_contracheque_v1',
            m365Photo: 'tcemg_dash_m365_photo_v1',
            sisorgData: 'tcemg_dash_sisorg_data_v1',
            sisorgShowInst: 'tcemg_dash_sisorg_show_inst_v1',
            alertsDismissed: 'tcemg_dash_alerts_dismissed_v1',
            notifCenterItems: 'tcemg_dash_notif_center_v1',
            dataExercicio: 'tcemg_dash_data_exercicio_v1',
            calendarioAnualCache: 'tcemg_dash_calendario_anual_v1',
            calendarioAberto: 'tcemg_dash_calendario_aberto_v1',
            sidebarCollapsed: 'tcemg_dash_sidebar_collapsed_v1',
            avisosExternosCache: 'tcemg_dash_avisos_externos_v1'
        }
    };

    const DEFAULT_NOTIF_PREFS = {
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

    const URLS = {
        home: '/sightWebPortal/view/xhtml/portal/paginasPortal/paginaPrincipalPortal.jsf',
        ponto: '/sightWebPortal/view/xhtml/pessoa/frequencia/pesquisarFuncFreqPonto.jsf',
        frequenciaAnual:
            '/sightWebPortal/view/xhtml/pessoa/frequencia/pesquisarFrequenciaAnual.jsf',
        banco: '/sightWebPortal/view/xhtml/pessoa/frequencia/resumoBancoHorasResolucao2018.jsf',
        contracheque: '/sightWebPortal/view/xhtml/pessoa/pagamento/pesquisarFolhaContracheque.jsf',
        cvExperiencia:
            '/sightWebPortal/view/xhtml/pessoa/curriculumVitae/pesquisarCurriculumExperiencia.jsf',
        cvInstrucao:
            '/sightWebPortal/view/xhtml/pessoa/curriculumVitae/pesquisarCurriculumInstrucao.jsf',
        cvTreinamentos:
            '/sightWebPortal/view/xhtml/pessoa/curriculumVitae/pesquisarCurriculumTreinamento.jsf',
        cvConhecimentos:
            '/sightWebPortal/view/xhtml/pessoa/curriculumVitae/pesquisarCurriculumFerramenta.jsf',
        cvPublicacoes:
            '/sightWebPortal/view/xhtml/pessoa/curriculumVitae/pesquisarCurriculumTrabPublicado.jsf',
        cvInteresses:
            '/sightWebPortal/view/xhtml/pessoa/curriculumVitae/pesquisarCurriculumInteresse.jsf'
    };

    /* =========================================================================
       2. ESTADO & PERSISTÊNCIA LOCAL
    ========================================================================= */

    const Storage = {
        getNumber(key, fallback) {
            try {
                const raw = window.localStorage.getItem(key);
                const parsed = Number(raw);
                return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
            } catch (_) {
                return fallback;
            }
        },
        getBoolean(key, fallback) {
            try {
                const raw = window.localStorage.getItem(key);
                if (raw === null) return fallback;
                return raw === 'true';
            } catch (_) {
                return fallback;
            }
        },
        getString(key, fallback = '') {
            try {
                const raw = window.localStorage.getItem(key);
                return raw !== null ? raw : fallback;
            } catch (_) {
                return fallback;
            }
        },
        getJson(key, fallback) {
            try {
                const raw = window.localStorage.getItem(key);
                if (!raw) return fallback;
                return JSON.parse(raw);
            } catch (_) {
                return fallback;
            }
        },
        setJson(key, value) {
            try {
                window.localStorage.setItem(key, JSON.stringify(value));
            } catch (_) {
                // Ignora indisponibilidade de storage
            }
        },
        set(key, value) {
            try {
                window.localStorage.setItem(key, String(value));
            } catch (_) {
                // Ignora indisponibilidade de storage
            }
        }
    };

    let ORIGINAL_TITLE = document.title || 'SIGESP-TCEMG';

    const state = {
        jornadaDiariaMinutos: Storage.getNumber(
            CONFIG.storageKeys.jornadaMinutos,
            CONFIG.jornadaDiariaMinutos
        ),
        fichaRecolhida: Storage.getBoolean(CONFIG.storageKeys.fichaRecolhida, true),
        notifPrefs: {
            ...DEFAULT_NOTIF_PREFS,
            ...(Storage.getJson(CONFIG.storageKeys.notifPrefs, {}) || {})
        },
        notifMenuOpen: false,
        perfil: null,
        dataExercicio: '',
        ponto: { loading: true, error: null, registros: [] },
        banco: { loading: true, error: null, data: null },
        contracheque: { loading: true, error: null, data: null, loadingPdfKey: null },
        calendario: {
            loading: true,
            error: null,
            anos: {},
            aberto: Storage.getBoolean(CONFIG.storageKeys.calendarioAberto, false),
            mesVisivel: null
        },
        avisosExternos: [],
        ultimaAtualizacao: null,
        timerId: null,
        timerMode: null, // 'fast' (1s) | 'slow' (15s) | null
        pollPontoId: null,
        pollContraId: null,
        sessaoExpirada: false
    };

    /* =========================================================================
       3. UTILITÁRIOS PUROS
    ========================================================================= */

    function obterVersaoExibida() {
        return (
            (RuntimeBridge.isExtension &&
                typeof chrome !== 'undefined' &&
                chrome.runtime?.getManifest?.()?.version) ||
            APP_VERSION
        );
    }

    const Utils = {
        pad(n) {
            return String(n).padStart(2, '0');
        },

        escapeHtml(value) {
            return String(value ?? '')
                .replace(/&/g, '&amp;')
                .replace(/</g, '&lt;')
                .replace(/>/g, '&gt;')
                .replace(/"/g, '&quot;')
                .replace(/'/g, '&#39;');
        },

        parseHtml(html) {
            return new DOMParser().parseFromString(html, 'text/html');
        },

        parseDataHora(valor) {
            if (!valor) return null;
            const match = String(valor).match(/(\d{2})\/(\d{2})\/(\d{4})\s+(\d{2})h(\d{2})m/);
            if (!match) return null;
            const [, dia, mes, ano, hora, minuto] = match;
            return new Date(
                Number(ano),
                Number(mes) - 1,
                Number(dia),
                Number(hora),
                Number(minuto),
                0,
                0
            );
        },

        parseDuracaoParaMinutos(valor) {
            if (!valor) return 0;
            const match = String(valor).match(/(-)?(\d{1,3})h(\d{2})m/i);
            if (!match) return 0;
            const sinal = match[1] ? -1 : 1;
            return sinal * (Number(match[2]) * 60 + Number(match[3]));
        },

        ehMaiorQueZeroHoras(valor) {
            return Math.abs(Utils.parseDuracaoParaMinutos(valor)) > 0;
        },

        formatarHora(date) {
            if (!(date instanceof Date) || Number.isNaN(date.getTime())) return '--:--';
            return `${Utils.pad(date.getHours())}:${Utils.pad(date.getMinutes())}`;
        },

        formatarHoraHM(date) {
            if (!(date instanceof Date) || Number.isNaN(date.getTime())) return '--h--m';
            return `${Utils.pad(date.getHours())}h${Utils.pad(date.getMinutes())}m`;
        },

        formatarDuracaoMinutos(totalMinutos) {
            const abs = Math.max(0, Math.floor(Math.abs(totalMinutos)));
            const horas = Math.floor(abs / 60);
            const minutos = abs % 60;
            return `${Utils.pad(horas)}h${Utils.pad(minutos)}m`;
        },

        formatarDuracaoSegundosCompleta(totalSegundos) {
            const abs = Math.max(0, Math.floor(Math.abs(totalSegundos)));
            const horas = Math.floor(abs / 3600);
            const minutos = Math.floor((abs % 3600) / 60);
            const segundos = abs % 60;
            return `${Utils.pad(horas)}h${Utils.pad(minutos)}m${Utils.pad(segundos)}s`;
        },

        formatarDataChave(date) {
            return `${Utils.pad(date.getDate())}/${Utils.pad(date.getMonth() + 1)}/${date.getFullYear()}`;
        },

        formatarDataExtenso(date) {
            const texto = date.toLocaleDateString('pt-BR', {
                weekday: 'long',
                day: '2-digit',
                month: 'long',
                year: 'numeric'
            });
            return texto.charAt(0).toUpperCase() + texto.slice(1);
        },

        saudacao(date) {
            const hora = date.getHours();
            if (hora < 12) return 'Bom dia';
            if (hora < 18) return 'Boa tarde';
            return 'Boa noite';
        },

        primeiroNome(nomeCompleto) {
            if (!nomeCompleto) return 'Servidor(a)';
            const partes = nomeCompleto.trim().split(/\s+/);
            return partes[0] || 'Servidor(a)';
        },

        iniciais(nomeCompleto) {
            if (!nomeCompleto) return 'TC';
            const partes = nomeCompleto
                .trim()
                .split(/\s+/)
                .filter((p) => p.length > 2 || p === nomeCompleto.trim().split(/\s+/)[0]);
            if (partes.length === 0) return 'TC';
            if (partes.length === 1) return partes[0].slice(0, 2).toUpperCase();
            return (partes[0][0] + partes[partes.length - 1][0]).toUpperCase();
        },

        capitalizarPrimeira(texto) {
            if (!texto) return '';
            const limpo = texto.trim();
            return limpo.charAt(0).toUpperCase() + limpo.slice(1);
        }
    };

    /* =========================================================================
       4. ÍCONES SVG INLINE (Estilo corporativo limpo, sem dependências)
    ========================================================================= */

    const Icons = {
        clock: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 15.5 14"/></svg>',
        hourglass: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M5 22h14"/><path d="M5 2h14"/><path d="M17 22v-4.172a2 2 0 0 0-.586-1.414L12 12l-4.414 4.414A2 2 0 0 0 7 17.828V22"/><path d="M7 2v4.172a2 2 0 0 0 .586 1.414L12 12l4.414-4.414A2 2 0 0 0 17 6.172V2"/></svg>',
        receipt: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1V2l-2 1-2-1-2 1-2-1-2 1-2-1-2 1Z"/><path d="M8 7h8"/><path d="M8 11h8"/><path d="M8 15h5"/></svg>',
        refresh: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a9 9 0 1 1-2.64-6.36"/><polyline points="21 3 21 9 15 9"/></svg>',
        alert: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>',
        check: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>',
        external: '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg>',
        building: '<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="2" width="16" height="20" rx="2"/><path d="M9 22v-4h6v4"/><path d="M8 6h.01"/><path d="M16 6h.01"/><path d="M12 6h.01"/><path d="M12 10h.01"/><path d="M12 14h.01"/><path d="M16 10h.01"/><path d="M16 14h.01"/><path d="M8 10h.01"/><path d="M8 14h.01"/></svg>',
        idBadge: '<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="11" r="2"/><path d="M15 10h3"/><path d="M15 14h3"/><path d="M7 16c.5-1.2 1.5-2 2-2s1.5.8 2 2"/></svg>',
        chevronDown: '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"/></svg>',
        bell: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>',
        home: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V20a1 1 0 0 0 1 1h4v-6h4v6h4a1 1 0 0 0 1-1V9.5"/></svg>',
        eye: '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg>',
        eyeOff: '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9.88 9.88a3 3 0 1 0 4.24 4.24"/><path d="M10.73 5.08A10.43 10.43 0 0 1 12 5c7 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68"/><path d="M6.61 6.61A13.526 13.526 0 0 0 2 12s3.5 7 10 7a9.74 9.74 0 0 0 5.39-1.61"/><line x1="2" y1="2" x2="22" y2="22"/></svg>',
        orgTree: '<svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M6 3v12"/><circle cx="18" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path d="M18 9a9 9 0 0 1-9 9"/></svg>',
        close: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>',
        clipboardCheck: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2"/><rect x="9" y="3" width="6" height="4" rx="1"/><path d="m9 14 2 2 4-4"/></svg>',
        calendar: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>',
        settings: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.604.852.997 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z"/></svg>',
        arrowLeft: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/></svg>',
        sparkles: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m12 3-1.9 5.8a2 2 0 0 1-1.3 1.3L3 12l5.8 1.9a2 2 0 0 1 1.3 1.3L12 21l1.9-5.8a2 2 0 0 1 1.3-1.3L21 12l-5.8-1.9a2 2 0 0 1-1.3-1.3Z"/><path d="M5 3v4"/><path d="M19 17v4"/><path d="M3 5h4"/><path d="M17 19h4"/></svg>',
        info: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>',
        fileText: '<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>',
        briefcase: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 7V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2"/><path d="M2 12h20"/></svg>',
        graduationCap: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 10v6M2 10l10-5 10 5-10 5z"/><path d="M6 12v5c0 1.7 2.7 3 6 3s6-1.3 6-3v-5"/></svg>',
        bookOpen: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/></svg>',
        zap: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>',
        compass: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76"/></svg>',
        printer: '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 6 2 18 2 18 9"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/></svg>',
        plus: '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>',
        pencil: '<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 3a2.83 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/></svg>',
        trash: '<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>',
        menu: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="pointer-events:none;display:block;"><line x1="4" y1="6.5" x2="20" y2="6.5"/><line x1="4" y1="12" x2="20" y2="12"/><line x1="4" y1="17.5" x2="20" y2="17.5"/></svg>'
    };

