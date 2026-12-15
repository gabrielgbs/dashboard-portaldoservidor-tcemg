    /* =========================================================================
       7A-QUATER. CANAL EXTERNO DE AVISOS E CAMPANHAS (config/avisos.json)
       - Consulta anônima somente leitura em raw.githubusercontent.com (cache 6h)
       - Allowlist estrita de domínios (Portal, TCE-MG, Microsoft 365 / Office 365)
       - Suporte a navegação por item do menu lateral (ex.: "Curriculum Vitae")
       - Tons positivos/amigáveis ('positive', 'info') além de 'warning'/'danger'
    ========================================================================= */

    const AvisosExternos = {
        DOMINIOS_M365_EXATOS: new Set([
            'teams.microsoft.com',
            'stream.microsoft.com',
            'onedrive.live.com',
            'lists.live.com',
            'aka.ms'
        ]),

        normalizarTexto(valor) {
            return String(valor || '')
                .normalize('NFD')
                .replace(/[\u0300-\u036f]/g, '')
                .toLowerCase()
                .replace(/\s+/g, ' ')
                .trim();
        },

        validarUrlSegura(rawUrl) {
            const limpa = String(rawUrl || '').trim();
            if (!limpa) return null;

            // Caminhos relativos internos do Portal do Servidor
            if (limpa.startsWith('/sightWebPortal/') && !limpa.startsWith('//')) {
                return { url: limpa, externa: false };
            }

            let parsed;
            try {
                parsed = new URL(limpa);
            } catch (_) {
                return null;
            }
            if (parsed.protocol !== 'https:') return null;

            const host = parsed.hostname.toLowerCase();
            const ehTcemg = host === 'tce.mg.gov.br' || host.endsWith('.tce.mg.gov.br');
            const ehOffice365 =
                host === 'sharepoint.com' ||
                host.endsWith('.sharepoint.com') ||
                host === 'office.com' ||
                host.endsWith('.office.com') ||
                host === 'office365.com' ||
                host.endsWith('.office365.com') ||
                host === 'cloud.microsoft' ||
                host.endsWith('.cloud.microsoft') ||
                AvisosExternos.DOMINIOS_M365_EXATOS.has(host);
            const ehGoogleForms =
                host === 'forms.gle' ||
                (host === 'docs.google.com' && parsed.pathname.startsWith('/forms/'));
            const ehRepoProjeto =
                host === 'github.com' &&
                parsed.pathname.startsWith('/gabrielgbs/dashboard-portaldoservidor-tcemg');

            if (!ehTcemg && !ehOffice365 && !ehGoogleForms && !ehRepoProjeto) return null;
            return {
                url: parsed.href,
                externa: host !== window.location.hostname.toLowerCase()
            };
        },

        navegarMenuPortal(label, fallbackUrl = '') {
            const alvo = AvisosExternos.normalizarTexto(label);
            if (alvo) {
                const links = Array.from(
                    document.querySelectorAll('.page-sidebar-menu a, .page-sidebar a, .portal-sidebar a')
                );
                let match = links.find((a) => AvisosExternos.normalizarTexto(a.textContent) === alvo);
                if (!match) {
                    match = links.find((a) => AvisosExternos.normalizarTexto(a.textContent).includes(alvo));
                }
                if (match) {
                    match.click();
                    return true;
                }
            }
            const segura = AvisosExternos.validarUrlSegura(fallbackUrl);
            if (segura) {
                if (segura.externa) {
                    window.open(segura.url, '_blank', 'noopener,noreferrer');
                } else {
                    window.location.href = segura.url;
                }
                return true;
            }
            return false;
        },

        parseDataIsoLocal(str) {
            if (!str) return null;
            const m = String(str).trim().match(/^(\d{4})-(\d{2})-(\d{2})$/);
            if (!m) return null;
            const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
            return Number.isNaN(d.getTime()) ? null : d;
        },

        parseMesDia(str) {
            if (!str) return null;
            const m = String(str).trim().match(/^(\d{2})-(\d{2})$/);
            if (!m) return null;
            const mes = Number(m[1]);
            const dia = Number(m[2]);
            if (mes < 1 || mes > 12 || dia < 1 || dia > 31) return null;
            return { mes, dia };
        },

        avaliarPeriodo(inicioRaw, fimRaw, hoje) {
            const mdIni = AvisosExternos.parseMesDia(inicioRaw);
            const mdFim = AvisosExternos.parseMesDia(fimRaw);

            // Recorrência anual automática (ex.: inicio: "10-10", fim: "11-10" ou virada "12-15".."01-15")
            if (mdIni && mdFim) {
                const ano = hoje.getFullYear();
                const iniNoAno = new Date(ano, mdIni.mes - 1, mdIni.dia);
                const fimNoAno = new Date(ano, mdFim.mes - 1, mdFim.dia);
                const cruzaAno =
                    mdIni.mes > mdFim.mes || (mdIni.mes === mdFim.mes && mdIni.dia > mdFim.dia);

                if (!cruzaAno) {
                    const ativo = hoje.getTime() >= iniNoAno.getTime() && hoje.getTime() <= fimNoAno.getTime();
                    return { ativo, cicloAnual: String(ano) };
                }
                // Janela que cruza o ano (ex.: 15/12 até 15/01): ciclo leva o ano em que começou
                if (hoje.getTime() >= iniNoAno.getTime()) {
                    return { ativo: true, cicloAnual: String(ano) };
                }
                if (hoje.getTime() <= fimNoAno.getTime()) {
                    return { ativo: true, cicloAnual: String(ano - 1) };
                }
                return { ativo: false, cicloAnual: '' };
            }

            const inicio = AvisosExternos.parseDataIsoLocal(inicioRaw);
            const fim = AvisosExternos.parseDataIsoLocal(fimRaw);
            if (inicio && hoje.getTime() < inicio.getTime()) return { ativo: false, cicloAnual: '' };
            if (fim && hoje.getTime() > fim.getTime()) return { ativo: false, cicloAnual: '' };
            return { ativo: true, cicloAnual: '' };
        },

        normalizarTom(tom) {
            const norm = AvisosExternos.normalizarTexto(tom);
            if (norm === 'positive' || norm === 'positivo' || norm === 'success' || norm === 'amigavel') {
                return 'positive';
            }
            if (norm === 'info' || norm === 'informativo') {
                return 'info';
            }
            if (norm === 'danger' || norm === 'critico' || norm === 'urgente') {
                return 'danger';
            }
            return 'warning';
        },

        correspondePublicoAlvo(publicoAlvo, perfil) {
            if (!publicoAlvo) return true;
            const alvos = Array.isArray(publicoAlvo) ? publicoAlvo : [publicoAlvo];
            const normalizados = alvos.map((x) => AvisosExternos.normalizarTexto(x)).filter(Boolean);
            if (normalizados.length === 0 || normalizados.includes('todos')) return true;
            if (!perfil) return false;

            const vinculoNorm = AvisosExternos.normalizarTexto(
                `${perfil.vinculo || ''} ${perfil.divisao || ''}`
            );
            return normalizados.some((alvo) => {
                if (alvo === 'servidor') return FeriasAnual.ehServidor(perfil);
                if (alvo === 'estagiario') return /\bestagiari/.test(vinculoNorm);
                return vinculoNorm.includes(alvo);
            });
        },

        avaliarLista(avisosBrutos, perfil, agoraOpcional) {
            if (!Array.isArray(avisosBrutos) || avisosBrutos.length === 0) return [];
            const agora = FeriasAnual.obterAgora(agoraOpcional);
            const hoje = new Date(agora.getFullYear(), agora.getMonth(), agora.getDate());
            const resultado = [];

            avisosBrutos.forEach((raw) => {
                if (!raw || typeof raw !== 'object') return;
                if (raw.ativo === false) return;

                const idLimpo = String(raw.id || '')
                    .trim()
                    .replace(/[^a-zA-Z0-9._:-]/g, '');
                const mensagem = String(raw.mensagem || '').trim();
                if (!idLimpo || !mensagem) return;

                const periodo = AvisosExternos.avaliarPeriodo(raw.inicio, raw.fim, hoje);
                if (!periodo.ativo) return;
                if (!AvisosExternos.correspondePublicoAlvo(raw.publicoAlvo, perfil)) return;

                const tom = AvisosExternos.normalizarTom(raw.tom);
                const titulo = String(raw.titulo || '').trim();
                const ctaTexto = String(raw.ctaTexto || '').trim();
                const ctaPortalMenu = String(raw.ctaPortalMenu || '').trim();
                const urlSegura = AvisosExternos.validarUrlSegura(raw.ctaUrl);
                const temAcao = Boolean(ctaTexto && (ctaPortalMenu || urlSegura));
                const textoBotaoDispensar = String(raw.textoBotaoDispensar || '').trim() || 'Dispensar';

                const icone =
                    tom === 'positive'
                        ? Icons.sparkles
                        : tom === 'info'
                        ? Icons.info
                        : tom === 'danger'
                        ? Icons.alert
                        : Icons.bell;

                const textoHtml = titulo
                    ? `<strong>${Utils.escapeHtml(titulo)}:</strong> ${Utils.escapeHtml(mensagem)}`
                    : Utils.escapeHtml(mensagem);

                const idFinal = periodo.cicloAnual ? `ext:${idLimpo}:${periodo.cicloAnual}` : `ext:${idLimpo}`;

                resultado.push({
                    id: idFinal,
                    origem: 'externo',
                    titulo: titulo || 'Comunicado TCE-MG',
                    mensagem,
                    textoHtml,
                    severidade: tom,
                    role: tom === 'danger' ? 'alert' : 'status',
                    icone,
                    linkHref: urlSegura ? urlSegura.url : '',
                    linkExterna: Boolean(urlSegura?.externa),
                    linkTexto: temAcao ? ctaTexto : '',
                    ctaPortalMenu: temAcao ? ctaPortalMenu : '',
                    ctaEstiloBotao: temAcao,
                    textoBotaoDispensar,
                    exibirNaHome: raw.exibirNaHome !== false,
                    notificacaoDesktop: Boolean(raw.notificacaoDesktop)
                });
            });

            return resultado;
        },

        lerCache() {
            const cached = Storage.getJson(CONFIG.storageKeys.avisosExternosCache, null);
            if (!cached || !Array.isArray(cached.avisos)) return null;
            const ts = typeof cached.ts === 'number' ? cached.ts : 0;
            const fresh = Date.now() - ts <= CONFIG.avisosExternos.cacheTtlMs;
            return { avisos: cached.avisos, ts, fresh };
        },

        salvarCache(avisos) {
            if (!Array.isArray(avisos)) return;
            Storage.setJson(CONFIG.storageKeys.avisosExternosCache, {
                ts: Date.now(),
                avisos: avisos.slice(0, 20)
            });
        },

        buscarViaGmXhr(gmXhr, url) {
            return new Promise((resolve) => {
                try {
                    gmXhr({
                        method: 'GET',
                        url,
                        anonymous: true,
                        timeout: 8000,
                        onload: (res) => {
                            if (res.status !== 200 || !res.responseText) {
                                resolve(null);
                                return;
                            }
                            try {
                                const json = JSON.parse(res.responseText);
                                resolve(Array.isArray(json?.avisos) ? json.avisos : null);
                            } catch (_) {
                                resolve(null);
                            }
                        },
                        onerror: () => resolve(null),
                        ontimeout: () => resolve(null)
                    });
                } catch (_) {
                    resolve(null);
                }
            });
        },

        async buscar({ forceRefresh = false } = {}) {
            if (Array.isArray(window.__TCEMG_MOCK_AVISOS_EXTERNOS__)) {
                return window.__TCEMG_MOCK_AVISOS_EXTERNOS__;
            }

            const cached = AvisosExternos.lerCache();
            if (!forceRefresh && cached && cached.fresh) {
                return cached.avisos;
            }

            let obtidos = null;
            if (RuntimeBridge.isExtension) {
                const resp = await RuntimeBridge.sendMessage({ type: 'TCEMG_FETCH_AVISOS_EXTERNOS' });
                if (resp && resp.ok && Array.isArray(resp.avisos)) {
                    obtidos = resp.avisos;
                }
            } else {
                const gmXhr = M365Photo.getGmXhr();
                if (gmXhr) {
                    obtidos = await AvisosExternos.buscarViaGmXhr(gmXhr, CONFIG.avisosExternos.url);
                } else {
                    try {
                        const resp = await fetch(CONFIG.avisosExternos.url, {
                            method: 'GET',
                            credentials: 'omit',
                            cache: 'no-cache'
                        });
                        if (resp.ok) {
                            const json = await resp.json();
                            if (Array.isArray(json?.avisos)) obtidos = json.avisos;
                        }
                    } catch (_) {
                        // Falha silenciosa (ex.: ambiente offline ou preview file://)
                    }
                }
            }

            if (Array.isArray(obtidos)) {
                AvisosExternos.salvarCache(obtidos);
                return obtidos;
            }
            return cached ? cached.avisos : [];
        }
    };

