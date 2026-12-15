    /* =========================================================================
       7B. NOTIFICAÇÕES DESKTOP (GM_notification + fallback) & TÍTULO DA ABA
    ========================================================================= */

    const Notifier = {
        getGmNotify() {
            if (typeof GM_notification === 'function') return GM_notification;
            if (typeof window.__TCEMG_GM_NOTIFY__ === 'function') return window.__TCEMG_GM_NOTIFY__;
            return null;
        },

        salvarPrefs() {
            Storage.setJson(CONFIG.storageKeys.notifPrefs, state.notifPrefs);
        },

        lerHistorico() {
            const mapa = Storage.getJson(CONFIG.storageKeys.notifSent, {}) || {};
            const limite = Date.now() - 45 * 24 * 60 * 60 * 1000;
            const limpo = {};
            let alterado = false;
            Object.entries(mapa).forEach(([k, ts]) => {
                if (typeof ts === 'number' && ts >= limite) {
                    limpo[k] = ts;
                } else {
                    alterado = true;
                }
            });
            if (alterado) {
                Storage.setJson(CONFIG.storageKeys.notifSent, limpo);
            }
            return limpo;
        },

        jaEnviada(key) {
            if (!key) return false;
            const hist = Notifier.lerHistorico();
            return Boolean(hist[key]);
        },

        marcarEnviada(key) {
            if (!key) return;
            const hist = Notifier.lerHistorico();
            hist[key] = Date.now();
            Storage.setJson(CONFIG.storageKeys.notifSent, hist);
        },

        exibirToast(title, body, tipo = 'info') {
            let stack = document.getElementById('tcemg-toast-stack');
            if (!stack) {
                stack = document.createElement('div');
                stack.id = 'tcemg-toast-stack';
                document.body.appendChild(stack);
            }

            const toast = document.createElement('div');
            toast.className = `tcemg-toast is-${tipo}`;
            toast.setAttribute('role', 'status');
            toast.innerHTML = `
                <div class="tcemg-toast-body">
                    <div class="tcemg-toast-title">${Utils.escapeHtml(title)}</div>
                    <div class="tcemg-toast-text">${Utils.escapeHtml(body)}</div>
                </div>
                <button type="button" class="tcemg-toast-close" aria-label="Fechar aviso">×</button>
            `;

            const fechar = () => {
                toast.classList.add('is-leaving');
                setTimeout(() => toast.remove(), 220);
            };

            toast.querySelector('.tcemg-toast-close')?.addEventListener('click', fechar);
            stack.appendChild(toast);
            setTimeout(fechar, 7500);
        },

        disparar({ key, title, body, tipo = 'info', force = false, suprimirToastNaHome = false }) {
            if (!force && !state.notifPrefs.enabled) return false;
            if (!force && key && Notifier.jaEnviada(key)) return false;

            if (key && !force) {
                Notifier.marcarEnviada(key);
            }

            let entregueOS = false;

            if (RuntimeBridge.isExtension) {
                RuntimeBridge.sendMessage({
                    type: 'TCEMG_NOTIFY',
                    key,
                    title,
                    body,
                    force
                });
                entregueOS = true;
            } else {
                const gmNotify = Notifier.getGmNotify();
                if (gmNotify) {
                    try {
                        gmNotify({
                            title,
                            text: body,
                            timeout: 8000,
                            onclick: () => {
                                try {
                                    window.focus();
                                } catch (_) {
                                    // Ignora se bloqueado
                                }
                            }
                        });
                        entregueOS = true;
                    } catch (_) {
                        entregueOS = false;
                    }
                }
            }

            if (!entregueOS && typeof window.Notification === 'function') {
                try {
                    if (window.Notification.permission === 'granted') {
                        const n = new window.Notification(title, { body });
                        n.onclick = () => {
                            try {
                                window.focus();
                            } catch (_) {
                                // Ignora
                            }
                        };
                        entregueOS = true;
                    }
                } catch (_) {
                    entregueOS = false;
                }
            }

            // Fallback visual se OS não entregou (ou em teste manual),
            // evitando toast duplicado na Home para avisos que já possuem banner visível
            const esconderToast = Boolean(suprimirToastNaHome && ehPaginaInicial() && !force);
            if ((!entregueOS && !esconderToast) || force) {
                Notifier.exibirToast(title, body, tipo);
            }
            return true;
        },

        atualizarTituloAba(jornada) {
            if (!state.notifPrefs.tabTitle || !jornada || !jornada.registroAberto) {
                if (document.title !== ORIGINAL_TITLE) {
                    document.title = ORIGINAL_TITLE;
                }
                return;
            }

            let prefixo = '';
            if (jornada.cumprida) {
                prefixo = `(✓ +${Utils.formatarDuracaoMinutos(jornada.minutosExtras)})`;
            } else {
                const minsRestantes = Math.max(1, Math.ceil(jornada.segundosRestantes / 60));
                if (minsRestantes >= 60) {
                    const h = Math.floor(minsRestantes / 60);
                    const m = minsRestantes % 60;
                    prefixo = `(${h}h${Utils.pad(m)}m)`;
                } else {
                    prefixo = `(${minsRestantes}m)`;
                }
            }

            const novoTitulo = `${prefixo} ${ORIGINAL_TITLE}`;
            if (document.title !== novoTitulo) {
                document.title = novoTitulo;
            }
        },

        avaliarJornada(jornada, agora) {
            Notifier.atualizarTituloAba(jornada);
            if (!state.notifPrefs.enabled || !jornada) return;

            const dataKey = `${agora.getFullYear()}-${Utils.pad(agora.getMonth() + 1)}-${Utils.pad(agora.getDate())}`;
            const metaKey = String(state.jornadaDiariaMinutos);
            const metaStr = Utils.formatarDuracaoMinutos(state.jornadaDiariaMinutos);

            // 1. Aviso prévio de saída (<= 10 min e > 0, somente com batida em aberto e antes de cumprir)
            if (
                state.notifPrefs.avisoPrevio &&
                jornada.registroAberto &&
                !jornada.cumprida &&
                jornada.segundosRestantes > 0 &&
                jornada.segundosRestantes <= CONFIG.avisoPrevioSaidaMinutos * 60
            ) {
                const mins = Math.max(1, Math.ceil(jornada.segundosRestantes / 60));
                Notifier.disparar({
                    key: `jornada_previo_${dataKey}_${metaKey}`,
                    title: 'Portal TCEMG · Fim da jornada próximo',
                    body: `Faltam cerca de ${mins} min para completar sua jornada (${metaStr}). Saída prevista: ${Utils.formatarHora(jornada.saidaPrevista)}.`,
                    tipo: 'info'
                });
            }

            // 2. Jornada cumprida
            if (
                state.notifPrefs.jornadaCumprida &&
                jornada.registroAberto &&
                jornada.cumprida
            ) {
                Notifier.disparar({
                    key: `jornada_cumprida_${dataKey}_${metaKey}`,
                    title: 'Portal TCEMG · Jornada cumprida',
                    body: `Você completou sua jornada diária de ${metaStr}.`,
                    tipo: 'success'
                });
            }

            // 3. Aviso de intervalo (6h30)
            if (state.notifPrefs.intervalo630 && jornada.exibirAvisoIntervalo) {
                Notifier.disparar({
                    key: `intervalo_630_${dataKey}`,
                    title: 'Portal TCEMG · Aviso de intervalo',
                    body: 'Você atingiu 6h30 trabalhadas. Jornadas superiores a 7h exigem intervalo mínimo de 30 minutos.',
                    tipo: 'warning'
                });
            }
        },

        avaliarBanco(banco) {
            if (!state.notifPrefs.enabled || !state.notifPrefs.bancoCritico || !banco) return;

            const temExpirar = Utils.ehMaiorQueZeroHoras(banco.expirar);
            const temDescontar = Utils.ehMaiorQueZeroHoras(banco.descontar);
            const ehNegativo = banco.tipoSaldo === 'negativo';

            if (!temExpirar && !temDescontar && !ehNegativo) return;

            const hoje = new Date();
            const dataKey = `${hoje.getFullYear()}-${Utils.pad(hoje.getMonth() + 1)}-${Utils.pad(hoje.getDate())}`;
            const assinatura = `${banco.expirar}_${banco.descontar}_${banco.tipoSaldo}_${banco.saldo}`;

            const partes = [];
            if (temExpirar) partes.push(`${banco.expirar} a expirar`);
            if (temDescontar) partes.push(`${banco.descontar} a descontar`);
            if (ehNegativo) partes.push(`saldo negativo (-${banco.saldo.replace(/^-/, '')})`);

            Notifier.disparar({
                key: `banco_critico_${dataKey}_${assinatura}`,
                title: 'Portal TCEMG · Atenção ao Banco de Horas',
                body: `Alerta no Banco de Horas: ${partes.join(' · ')}.`,
                tipo: 'danger',
                suprimirToastNaHome: true
            });
        },

        avaliarContracheque(contracheque) {
            if (!contracheque?.ultimo?.codigo) return;

            const { codigo, competencia, mesAtual, ehDecimoTerceiro } = contracheque.ultimo;
            const ultimoSalvo = Storage.getString(CONFIG.storageKeys.ultimoContrachequeCodigo, '');
            const mudouCodigo = Boolean(ultimoSalvo && ultimoSalvo !== codigo);

            // Memoriza o último código visto
            if (ultimoSalvo !== codigo) {
                Storage.set(CONFIG.storageKeys.ultimoContrachequeCodigo, codigo);
            }

            if (!state.notifPrefs.enabled || !state.notifPrefs.contrachequeNovo) return;

            if (mesAtual || mudouCodigo) {
                const rotulo = ehDecimoTerceiro
                    ? `13º / Gratificação disponível: ${competencia} (${codigo}).`
                    : `Novo contracheque disponível: ${competencia} (${codigo}).`;

                Notifier.disparar({
                    key: `contracheque_${codigo}`,
                    title: 'Portal TCEMG · Contracheque Disponível',
                    body: rotulo,
                    tipo: 'warning',
                    suprimirToastNaHome: true
                });
            }
        },

        avaliarProbatorio(aviso) {
            if (
                !state.notifPrefs.enabled ||
                !state.notifPrefs.avaliacaoProbatorio ||
                !aviso?.ativo
            ) {
                return;
            }
            if (AlertsDismissal.estaDispensado(aviso.chaveCiclo)) return;

            let marco = '30d';
            let tipo = 'warning';
            let body = `Prazo da ${aviso.ciclo}ª avaliação de desempenho do estágio probatório vence em ${aviso.diasRestantes} dias (${aviso.dataLimiteStr}).`;

            if (aviso.diasRestantes === 0) {
                marco = '0d';
                tipo = 'danger';
                body = `O prazo da ${aviso.ciclo}ª avaliação de desempenho do estágio probatório vence hoje (${aviso.dataLimiteStr}).`;
            } else if (aviso.diasRestantes <= 7) {
                marco = '7d';
                tipo = 'danger';
                const diasTxt = aviso.diasRestantes === 1 ? '1 dia' : `${aviso.diasRestantes} dias`;
                body = `Faltam apenas ${diasTxt} para o prazo da ${aviso.ciclo}ª avaliação de desempenho (${aviso.dataLimiteStr}).`;
            }

            Notifier.disparar({
                key: `probatorio_${marco}_${aviso.anoCiclo}_c${aviso.ciclo}`,
                title: `Portal TCEMG · Estágio Probatório (${aviso.ciclo}ª Avaliação)`,
                body,
                tipo,
                suprimirToastNaHome: true
            });
        },

        avaliarFerias(aviso) {
            if (
                !state.notifPrefs.enabled ||
                !state.notifPrefs.agendamentoFerias ||
                !aviso?.ativo
            ) {
                return;
            }
            if (AlertsDismissal.estaDispensado(aviso.chaveCiclo)) return;

            let marco = '30d';
            let tipo = 'warning';
            let body = `Lembre-se de agendar suas férias regulamentares — prazo até ${aviso.dataLimiteStr} (faltam ${aviso.diasRestantes} dias).`;

            if (aviso.diasRestantes === 0) {
                marco = '0d';
                tipo = 'danger';
                body = `O prazo para agendamento das férias regulamentares vence hoje (${aviso.dataLimiteStr}).`;
            } else if (aviso.diasRestantes <= 7) {
                marco = '7d';
                tipo = 'danger';
                const diasTxt = aviso.diasRestantes === 1 ? '1 dia' : `${aviso.diasRestantes} dias`;
                body = `Faltam apenas ${diasTxt} para o fim do prazo de agendamento das férias regulamentares (${aviso.dataLimiteStr}).`;
            }

            Notifier.disparar({
                key: `ferias_reg_${marco}_${aviso.ano}`,
                title: 'Portal TCEMG · Férias Regulamentares',
                body,
                tipo,
                suprimirToastNaHome: true
            });
        },

        notificarSessaoExpirada() {
            if (!state.notifPrefs.enabled || !state.notifPrefs.sessaoExpirada) return;
            const agora = new Date();
            const horaKey = `${agora.getFullYear()}-${Utils.pad(agora.getMonth() + 1)}-${Utils.pad(agora.getDate())}_${Utils.pad(agora.getHours())}`;

            Notifier.disparar({
                key: `sessao_expirada_${horaKey}`,
                title: 'Portal TCEMG · Sessão expirada',
                body: 'Sua sessão no Portal do Servidor expirou. Faça login novamente para continuar recebendo atualizações.',
                tipo: 'warning'
            });
        },

        testar() {
            // Se não tiver GM_notification, tenta pedir permissão web nativa ao clicar no teste
            if (!Notifier.getGmNotify() && typeof window.Notification === 'function' && window.Notification.permission === 'default') {
                try {
                    window.Notification.requestPermission();
                } catch (_) {
                    // Ignora
                }
            }
            Notifier.disparar({
                title: 'Dashboard Portal TCEMG',
                body: 'Notificações desktop configuradas e funcionando corretamente!',
                tipo: 'success',
                force: true
            });
        }
    };

    /* =========================================================================
       7C. FOTO DE PERFIL MICROSOFT 365 (SharePoint + Cache + Fallback SIGESP)
    ========================================================================= */

    const M365Photo = {
        getGmXhr() {
            if (typeof GM_xmlhttpRequest === 'function') return GM_xmlhttpRequest;
            if (typeof window.__TCEMG_GM_XHR__ === 'function') return window.__TCEMG_GM_XHR__;
            return null;
        },

        extrairEmailUsuario() {
            const raw =
                document.querySelector('.page-header .username label')?.textContent ||
                document.querySelector('.page-header .username')?.textContent ||
                '';
            const login = raw.trim().toLowerCase().replace(/\s+/g, '');
            if (!login) return null;

            const email = login.includes('@')
                ? login
                : `${login}@${CONFIG.m365.dominioEmail}`;

            return /^[a-z0-9._-]+@[a-z0-9.-]+\.[a-z]{2,}$/i.test(email) ? email : null;
        },

        lerCacheEntrada(email) {
            if (!email) return null;
            const cached = Storage.getJson(CONFIG.storageKeys.m365Photo, null);
            if (!cached || cached.email !== email || !cached.dataUrl) return null;
            const ts = typeof cached.ts === 'number' ? cached.ts : 0;
            const fresh = Date.now() - ts <= CONFIG.m365.cacheTtlMs;
            return { dataUrl: cached.dataUrl, ts, fresh };
        },

        // Retorna a foto salva mesmo após o TTL (Stale-While-Revalidate: fallback permanente no storage local)
        lerCache(email) {
            return M365Photo.lerCacheEntrada(email)?.dataUrl || null;
        },

        salvarCache(email, dataUrl, ts = Date.now()) {
            if (!email || !dataUrl || dataUrl.length > 450000) return;
            Storage.setJson(CONFIG.storageKeys.m365Photo, {
                email,
                dataUrl,
                ts
            });
        },

        buscarEmUrl(gmXhr, url, email) {
            return new Promise((resolve) => {
                try {
                    gmXhr({
                        method: 'GET',
                        url,
                        responseType: 'blob',
                        anonymous: false,
                        timeout: 10000,
                        onload: (res) => {
                            const blob = res.response;
                            const headerCt =
                                (res.responseHeaders || '').match(/content-type:\s*([^\r\n;]+)/i)?.[1] || '';
                            const mime = (blob && blob.type) || headerCt || '';
                            const isImage =
                                res.status === 200 &&
                                blob &&
                                typeof blob.size === 'number' &&
                                blob.size > 500 &&
                                /^image\//i.test(mime);

                            if (!isImage) {
                                console.debug('[TCEMG M365Photo] Resposta não-imagem:', {
                                    url,
                                    status: res.status,
                                    mime,
                                    size: blob?.size,
                                    finalUrl: res.finalUrl
                                });
                                resolve(null);
                                return;
                            }

                            const reader = new FileReader();
                            reader.onloadend = () => {
                                const dataUrl =
                                    typeof reader.result === 'string' &&
                                    reader.result.startsWith('data:image/')
                                        ? reader.result
                                        : null;
                                if (dataUrl) {
                                    M365Photo.salvarCache(email, dataUrl);
                                }
                                resolve(dataUrl);
                            };
                            reader.onerror = () => resolve(null);
                            reader.readAsDataURL(blob);
                        },
                        onerror: (err) => {
                            console.debug('[TCEMG M365Photo] Erro XHR:', { url, err });
                            resolve(null);
                        },
                        ontimeout: () => resolve(null)
                    });
                } catch (err) {
                    console.debug('[TCEMG M365Photo] Exceção:', { url, err });
                    resolve(null);
                }
            });
        },

        async buscarRemota(email) {
            if (!email) return null;

            // Em modo Extensão MV3, usa o Service Worker com host_permissions (sem GM_xmlhttpRequest)
            if (RuntimeBridge.isExtension) {
                const resp = await RuntimeBridge.sendMessage({
                    type: 'TCEMG_FETCH_M365_PHOTO',
                    email
                });
                const dataUrl =
                    resp && typeof resp.dataUrl === 'string' && resp.dataUrl.startsWith('data:image/')
                        ? resp.dataUrl
                        : null;
                if (dataUrl) {
                    M365Photo.salvarCache(email, dataUrl);
                }
                return dataUrl;
            }

            const gmXhr = M365Photo.getGmXhr();
            if (!gmXhr) {
                console.debug('[TCEMG M365Photo] Indisponível:', { temGmXhr: false, email });
                return null;
            }

            const emailEnc = encodeURIComponent(email);
            for (const baseUrl of CONFIG.m365.photoBaseUrls) {
                const dataUrl = await M365Photo.buscarEmUrl(gmXhr, `${baseUrl}${emailEnc}`, email);
                if (dataUrl) return dataUrl;
            }
            return null;
        },

        async obterDataUrl({ forceRefresh = false } = {}) {
            const email = M365Photo.extrairEmailUsuario();
            if (!email) return null;

            const entrada = M365Photo.lerCacheEntrada(email);
            if (!forceRefresh && entrada?.fresh) {
                return entrada.dataUrl;
            }
            const remota = await M365Photo.buscarRemota(email);
            // Stale-While-Revalidate: se falhar (ex.: 401 no Android), mantém a última foto O365 salva
            return remota || entrada?.dataUrl || null;
        },

        aplicarNoElemento(avatarEl, dataUrl, nome) {
            if (!avatarEl || !dataUrl) return;
            avatarEl.classList.add('is-m365');
            const imgAtual = avatarEl.querySelector('img');
            if (imgAtual) {
                if (imgAtual.src !== dataUrl) imgAtual.src = dataUrl;
            } else {
                const img = document.createElement('img');
                img.src = dataUrl;
                img.alt = nome || 'Foto do servidor';
                avatarEl.innerHTML = '';
                avatarEl.appendChild(img);
            }
        },

        async enriquecerAvatar(avatarEl, nome, { forceRefresh = false } = {}) {
            if (!avatarEl) return;
            const email = M365Photo.extrairEmailUsuario();
            if (!email) return;

            let entrada = M365Photo.lerCacheEntrada(email);

            // Em modo Extensão MV3, recupera backup persistente do chrome.storage.local se localStorage foi limpo
            if (!entrada && RuntimeBridge.isExtension) {
                const backup = await RuntimeBridge.sendMessage({
                    type: 'TCEMG_GET_CACHED_M365_PHOTO',
                    email
                });
                if (backup?.dataUrl) {
                    const ts = typeof backup.ts === 'number' ? backup.ts : 0;
                    M365Photo.salvarCache(email, backup.dataUrl, ts);
                    entrada = {
                        dataUrl: backup.dataUrl,
                        ts,
                        fresh: Date.now() - ts <= CONFIG.m365.cacheTtlMs
                    };
                }
            }

            // Aplica imediatamente a foto em cache (mesmo vencida, evitando regressão para SIGESP)
            if (entrada?.dataUrl) {
                M365Photo.aplicarNoElemento(avatarEl, entrada.dataUrl, nome);
            }

            // Revalida silenciosamente em background se estiver vencida, ausente ou em refresh manual
            if (!entrada || !entrada.fresh || forceRefresh) {
                const novaDataUrl = await M365Photo.buscarRemota(email);
                if (novaDataUrl) {
                    M365Photo.aplicarNoElemento(avatarEl, novaDataUrl, nome);
                }
            }
        }
    };

