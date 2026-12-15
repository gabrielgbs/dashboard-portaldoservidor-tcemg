    /* =========================================================================
       7E. CENTRAL DE NOTIFICAÇÕES GLOBAL (CARD HERO + BARRA SUPERIOR VERMELHA)
       Acumula avisos ativos e dispensados recentemente + preferências (⚙️)
    ========================================================================= */

    const NotificationCenter = {
        panelEl: null,
        anchorEl: null,
        aberto: false,
        aba: 'avisos', // 'avisos' | 'prefs'
        mostrarDispensados: false,
        eventosGlobaisBound: false,
        onChangeCallback: null,

        lerItens() {
            const lista = Storage.getJson(CONFIG.storageKeys.notifCenterItems, []);
            if (!Array.isArray(lista)) return [];
            const limite = Date.now() - 45 * 24 * 60 * 60 * 1000;
            const filtrada = lista.filter((it) => it && it.id && (it.ts || 0) >= limite);
            if (filtrada.length !== lista.length) {
                Storage.setJson(CONFIG.storageKeys.notifCenterItems, filtrada);
            }
            return filtrada;
        },

        salvarItens(lista) {
            Storage.setJson(CONFIG.storageKeys.notifCenterItems, (lista || []).slice(0, 30));
        },

        sincronizarDaHome(ativosAtuais) {
            const anteriores = NotificationCenter.lerItens();
            const map = new Map();

            // Mantém histórico recente marcado como inativo até ser reconfirmado na rodada atual
            anteriores.forEach((it) => {
                map.set(it.id, { ...it, ativo: false });
            });

            (ativosAtuais || []).forEach((it) => {
                const prev = map.get(it.id);
                map.set(it.id, {
                    id: it.id,
                    origem: it.origem || '',
                    titulo: it.titulo,
                    mensagem: it.mensagem,
                    severidade: it.severidade || 'warning',
                    linkHref: it.linkHref || '',
                    linkExterna: Boolean(it.linkExterna),
                    linkTexto: it.linkTexto || '',
                    ctaPortalMenu: it.ctaPortalMenu || '',
                    ctaEstiloBotao: Boolean(it.ctaEstiloBotao),
                    textoBotaoDispensar: it.textoBotaoDispensar || '',
                    ativo: true,
                    ts: prev?.ts || Date.now()
                });
            });

            // Remove itens inativos que não foram dispensados (ex.: alerta antigo já resolvido)
            const consolidado = Array.from(map.values())
                .filter((it) => it.ativo || AlertsDismissal.estaDispensado(it.id))
                .sort((a, b) => (b.ts || 0) - (a.ts || 0));

            NotificationCenter.salvarItens(consolidado);
            NotificationCenter.atualizarBadges();
            if (NotificationCenter.aberto) {
                NotificationCenter.renderizarPainel();
            }
        },

        sincronizarSubpagina(perfil) {
            state.perfil = perfil || state.perfil;
            // Garante que avisos baseados em data (Férias 10/10–10/11) e comunicados externos apareçam no sino nas subpáginas
            const aplicarExtras = (avisosExternosBrutos) => {
                const agora = FeriasAnual.obterAgora();
                const extras = [];
                const avisoFerias = FeriasAnual.avaliar(perfil, agora);
                if (avisoFerias.ativo) {
                    extras.push(montarItemAlertaFerias(avisoFerias));
                }
                if (state.notifPrefs.comunicadosExternos !== false) {
                    const extLista = AvisosExternos.avaliarLista(avisosExternosBrutos, perfil, agora);
                    extLista.forEach((it) => extras.push(it));
                }

                const atual = NotificationCenter.lerItens();
                const idsExternosAtivos = new Set(
                    extras.filter((it) => it.origem === 'externo').map((it) => it.id)
                );
                const map = new Map();
                atual.forEach((it) => {
                    // Se for externo e não está mais na lista ativa (ou desligado nas prefs), desativa
                    if (
                        (it.origem === 'externo' || String(it.id || '').startsWith('ext:')) &&
                        !idsExternosAtivos.has(it.id)
                    ) {
                        if (AlertsDismissal.estaDispensado(it.id)) {
                            map.set(it.id, { ...it, ativo: false });
                        }
                        return;
                    }
                    map.set(it.id, it);
                });

                extras.forEach((it) => {
                    const prev = map.get(it.id);
                    map.set(it.id, {
                        id: it.id,
                        origem: it.origem || '',
                        titulo: it.titulo,
                        mensagem: it.mensagem,
                        severidade: it.severidade,
                        linkHref: it.linkHref || '',
                        linkExterna: Boolean(it.linkExterna),
                        linkTexto: it.linkTexto || '',
                        ctaPortalMenu: it.ctaPortalMenu || '',
                        ctaEstiloBotao: Boolean(it.ctaEstiloBotao),
                        textoBotaoDispensar: it.textoBotaoDispensar || '',
                        ativo: true,
                        ts: prev?.ts || Date.now()
                    });
                });

                NotificationCenter.salvarItens(Array.from(map.values()));
                NotificationCenter.atualizarBadges();
                if (NotificationCenter.aberto) {
                    NotificationCenter.renderizarPainel();
                }
            };

            const iniciais = Array.isArray(window.__TCEMG_MOCK_AVISOS_EXTERNOS__)
                ? window.__TCEMG_MOCK_AVISOS_EXTERNOS__
                : AvisosExternos.lerCache()?.avisos || [];
            state.avisosExternos = iniciais;
            aplicarExtras(iniciais);

            AvisosExternos.buscar()
                .then((obtidos) => {
                    state.avisosExternos = obtidos || [];
                    aplicarExtras(state.avisosExternos);
                })
                .catch(() => {});
        },

        obterSeparados() {
            const todos = NotificationCenter.lerItens();
            const ativos = [];
            const dispensados = [];
            todos.forEach((it) => {
                if (AlertsDismissal.estaDispensado(it.id)) {
                    dispensados.push(it);
                } else if (it.ativo) {
                    ativos.push(it);
                }
            });
            return { ativos, dispensados };
        },

        injetarEstilos() {
            NavbarTop.injetarEstilos();
            if (document.getElementById(STYLE_NOTIF_CENTER_ID)) return;
            const style = document.createElement('style');
            style.id = STYLE_NOTIF_CENTER_ID;
            style.textContent = `/*__CSS:notif-center.css__*/`;
            document.head.appendChild(style);
        },

        montarBotaoBarraSuperior({ temBotaoInicio = false } = {}) {
            NavbarTop.preparar();
            NotificationCenter.injetarEstilos();
            const headerInner =
                document.querySelector('.page-header.navbar .page-header-inner') ||
                document.querySelector('.page-header.navbar') ||
                document.querySelector('.portal-header');
            if (!headerInner) return;

            let btn = document.getElementById(NAV_BELL_ID);
            if (!btn) {
                btn = document.createElement('button');
                btn.type = 'button';
                btn.id = NAV_BELL_ID;
                btn.title = 'Central de Notificações';
                btn.setAttribute('aria-label', 'Abrir Central de Notificações');
                btn.setAttribute('aria-expanded', 'false');
                btn.innerHTML = `
                    ${Icons.bell}
                    <span class="tc-nav-bell-badge is-empty" id="tc-nav-bell-badge"></span>
                    <span class="tc-nav-bell-dot" id="tc-nav-bell-dot"></span>
                `;
                btn.addEventListener('click', (event) => {
                    event.stopPropagation();
                    NotificationCenter.alternar(btn);
                });
                headerInner.appendChild(btn);
            }
            btn.classList.toggle('has-home-btn', Boolean(temBotaoInicio));
            NotificationCenter.atualizarBadges();
        },

        atualizarBadges() {
            const { ativos } = NotificationCenter.obterSeparados();
            const count = ativos.length;
            const temCritico = ativos.some((a) => a.severidade === 'danger');
            const temAlerta = ativos.some((a) => a.severidade === 'warning');
            const temPositivo = ativos.some((a) => a.severidade === 'positive');
            const apenasPositivo = count > 0 && !temCritico && !temAlerta && temPositivo;
            const apenasInfo = count > 0 && !temCritico && !temAlerta && !temPositivo;

            // 1. Badge na barra superior vermelha
            const navBadge = document.getElementById('tc-nav-bell-badge');
            const navDot = document.getElementById('tc-nav-bell-dot');
            if (navBadge) {
                navBadge.textContent = count > 9 ? '9+' : String(count);
                navBadge.classList.toggle('is-empty', count === 0);
                navBadge.classList.toggle('is-danger', temCritico);
                navBadge.classList.toggle('is-positive', apenasPositivo);
                navBadge.classList.toggle('is-info', apenasInfo);
            }
            if (navDot) {
                navDot.classList.toggle('is-on', state.notifPrefs.enabled);
                navDot.classList.toggle('is-hidden', count > 0);
            }

            // 2. Badge no Card Hero (Home)
            const heroBadge = document.getElementById('tc-hero-bell-badge');
            const heroDot = document.getElementById('tc-notif-dot');
            if (heroBadge) {
                heroBadge.textContent = count > 9 ? '9+' : String(count);
                heroBadge.classList.toggle('is-empty', count === 0);
                heroBadge.classList.toggle('is-danger', temCritico);
                heroBadge.classList.toggle('is-positive', apenasPositivo);
                heroBadge.classList.toggle('is-info', apenasInfo);
            }
            if (heroDot) {
                heroDot.classList.toggle('is-on', state.notifPrefs.enabled);
                heroDot.classList.toggle('is-hidden', count > 0);
            }
        },

        garantirPainelDom() {
            NotificationCenter.injetarEstilos();
            if (NotificationCenter.panelEl && document.body.contains(NotificationCenter.panelEl)) {
                return NotificationCenter.panelEl;
            }

            const el = document.createElement('div');
            el.id = NOTIF_CENTER_ID;
            el.setAttribute('role', 'dialog');
            el.setAttribute('aria-label', 'Central de Notificações');
            document.body.appendChild(el);
            NotificationCenter.panelEl = el;

            el.addEventListener('click', (event) => {
                event.stopPropagation();

                if (event.target.closest('[data-tc-nc-close]')) {
                    NotificationCenter.fechar();
                    return;
                }
                if (event.target.closest('[data-tc-nc-tab="prefs"]')) {
                    NotificationCenter.aba = 'prefs';
                    NotificationCenter.renderizarPainel();
                    return;
                }
                if (event.target.closest('[data-tc-nc-tab="avisos"]')) {
                    NotificationCenter.aba = 'avisos';
                    NotificationCenter.renderizarPainel();
                    return;
                }
                if (event.target.closest('[data-tc-nc-toggle-dismissed]')) {
                    NotificationCenter.mostrarDispensados = !NotificationCenter.mostrarDispensados;
                    NotificationCenter.renderizarPainel();
                    return;
                }
                if (event.target.closest('#tc-btn-notif-test')) {
                    Notifier.testar();
                    return;
                }

                const btnPortalMenu = event.target.closest('[data-tc-portal-menu]');
                if (btnPortalMenu) {
                    const menuLabel = btnPortalMenu.getAttribute('data-tc-portal-menu') || '';
                    const fallbackHref = btnPortalMenu.getAttribute('data-tc-fallback-href') || '';
                    NotificationCenter.fechar();
                    AvisosExternos.navegarMenuPortal(menuLabel, fallbackHref);
                    return;
                }

                const btnDismiss = event.target.closest('[data-tc-nc-dismiss]');
                if (btnDismiss) {
                    const id = btnDismiss.getAttribute('data-tc-nc-dismiss');
                    if (id) {
                        AlertsDismissal.dispensar(id);
                        NotificationCenter.atualizarBadges();
                        NotificationCenter.renderizarPainel();
                        if (typeof NotificationCenter.onChangeCallback === 'function') {
                            NotificationCenter.onChangeCallback();
                        }
                    }
                    return;
                }

                const btnRestore = event.target.closest('[data-tc-nc-restore]');
                if (btnRestore) {
                    const id = btnRestore.getAttribute('data-tc-nc-restore');
                    if (id) {
                        AlertsDismissal.restaurar(id);
                        NotificationCenter.atualizarBadges();
                        NotificationCenter.renderizarPainel();
                        if (typeof NotificationCenter.onChangeCallback === 'function') {
                            NotificationCenter.onChangeCallback();
                        }
                    }
                }
            });

            el.addEventListener('change', (event) => {
                const cb = event.target.closest('[data-tc-notif-pref]');
                if (!cb) return;
                const chave = cb.getAttribute('data-tc-notif-pref');
                if (!chave || !(chave in state.notifPrefs)) return;

                state.notifPrefs[chave] = cb.checked;
                Notifier.salvarPrefs();
                RuntimeBridge.syncBackground({ prefs: state.notifPrefs });
                NotificationCenter.atualizarBadges();
                NotificationCenter.renderizarPainel();

                if (chave === 'tabTitle') {
                    if (!cb.checked) {
                        document.title = ORIGINAL_TITLE;
                    } else if (rootEl) {
                        atualizarCardJornada();
                    }
                } else if (chave === 'comunicadosExternos') {
                    if (typeof NotificationCenter.onChangeCallback === 'function') {
                        NotificationCenter.onChangeCallback();
                    } else {
                        NotificationCenter.sincronizarSubpagina(state.perfil);
                    }
                }
            });

            if (!NotificationCenter.eventosGlobaisBound) {
                NotificationCenter.eventosGlobaisBound = true;
                document.addEventListener('click', (event) => {
                    if (!NotificationCenter.aberto) return;
                    if (
                        !event.target.closest(`#${NOTIF_CENTER_ID}`) &&
                        !event.target.closest(`#${NAV_BELL_ID}`) &&
                        !event.target.closest('#tc-btn-notif')
                    ) {
                        NotificationCenter.fechar();
                    }
                });
                document.addEventListener('keydown', (event) => {
                    if (event.key === 'Escape' && NotificationCenter.aberto) {
                        NotificationCenter.fechar();
                    }
                });
                window.addEventListener('resize', () => {
                    if (NotificationCenter.aberto) NotificationCenter.posicionarPainel();
                });
            }

            return el;
        },

        posicionarPainel() {
            const el = NotificationCenter.panelEl;
            const anchor = NotificationCenter.anchorEl;
            if (!el || !anchor) return;

            const rect = anchor.getBoundingClientRect();
            const panelWidth = Math.min(368, window.innerWidth - 24);
            let left = rect.right - panelWidth;
            if (left < 12) left = rect.left;
            if (left + panelWidth > window.innerWidth - 12) {
                left = window.innerWidth - panelWidth - 12;
            }
            if (left < 12) left = 12;

            const top = Math.min(rect.bottom + 8, window.innerHeight - 120);
            el.style.left = `${Math.round(left)}px`;
            el.style.top = `${Math.round(Math.max(12, top))}px`;
        },

        renderizarPainel() {
            const el = NotificationCenter.garantirPainelDom();
            el.classList.toggle('is-open', NotificationCenter.aberto);
            if (!NotificationCenter.aberto) return;

            const { ativos, dispensados } = NotificationCenter.obterSeparados();

            if (NotificationCenter.aba === 'prefs') {
                const p = state.notifPrefs;
                const item = (chave, rotulo, extraClass = '') => `
                    <label class="tc-nc-pref-item ${extraClass}">
                        <span>${rotulo}</span>
                        <input type="checkbox" data-tc-notif-pref="${chave}" ${p[chave] ? 'checked' : ''}>
                    </label>
                `;

                el.innerHTML = `
                    <div class="tc-nc-head">
                        <div class="tc-nc-title">
                            <button type="button" class="tc-nc-icon-btn" data-tc-nc-tab="avisos" title="Voltar aos avisos">
                                ${Icons.arrowLeft} Avisos
                            </button>
                            <span>Preferências</span>
                        </div>
                        <button type="button" class="tc-nc-icon-btn" data-tc-nc-close aria-label="Fechar">${Icons.close}</button>
                    </div>
                    <div class="tc-nc-body">
                        <div class="tc-nc-pref-list">
                            ${item('enabled', 'Ativar notificações desktop', 'is-master')}
                            ${item('avisoPrevio', `Aviso ${CONFIG.avisoPrevioSaidaMinutos} min antes da saída`)}
                            ${item('jornadaCumprida', 'Jornada diária cumprida')}
                            ${item('intervalo630', 'Aviso de intervalo (6h30)')}
                            ${item('bancoCritico', 'Banco de horas crítico')}
                            ${item('contrachequeNovo', 'Contracheque novo / 13º')}
                            ${item('avaliacaoProbatorio', 'Avaliação do estágio probatório')}
                            ${item('agendamentoFerias', 'Agendamento de férias regulamentares')}
                            ${item('comunicadosExternos', 'Comunicados e campanhas do TCE-MG')}
                            ${item('sessaoExpirada', 'Aviso de sessão expirada')}
                            ${item('tabTitle', 'Tempo restante na aba')}
                        </div>
                    </div>
                    <div class="tc-nc-foot">
                        <span>Ponto: 15m · Folha: 30m</span>
                        <button type="button" class="tc-nc-icon-btn" id="tc-btn-notif-test">Testar</button>
                    </div>
                `;
                NotificationCenter.posicionarPainel();
                return;
            }

            const renderCtaCard = (it) => {
                const rotulo = Utils.escapeHtml(it.linkTexto || 'Abrir');
                if (it.ctaPortalMenu) {
                    return `<button type="button" class="${it.ctaEstiloBotao ? 'tc-nc-cta-btn' : 'tc-nc-link'}" data-tc-portal-menu="${Utils.escapeHtml(it.ctaPortalMenu)}" data-tc-fallback-href="${Utils.escapeHtml(it.linkHref || '')}">${rotulo}</button>`;
                }
                if (it.linkHref) {
                    const extraAttrs = it.linkExterna ? ' target="_blank" rel="noopener noreferrer"' : '';
                    const iconeExt = it.linkExterna && it.ctaEstiloBotao ? Icons.external : '';
                    return `<a class="${it.ctaEstiloBotao ? 'tc-nc-cta-btn' : 'tc-nc-link'}" href="${Utils.escapeHtml(it.linkHref)}"${extraAttrs}>${rotulo}${iconeExt}</a>`;
                }
                return '<span></span>';
            };

            const renderCard = (it, isDismissed = false) => `
                <div class="tc-nc-card ${isDismissed ? 'is-dismissed' : `is-${it.severidade || 'warning'}`}">
                    <div class="tc-nc-card-title">${Utils.escapeHtml(it.titulo)}</div>
                    <div class="tc-nc-card-msg">${Utils.escapeHtml(it.mensagem)}</div>
                    <div class="tc-nc-card-foot">
                        ${renderCtaCard(it)}
                        ${
                            isDismissed
                                ? `<button type="button" class="tc-nc-action-btn" data-tc-nc-restore="${Utils.escapeHtml(it.id)}">Reexibir</button>`
                                : `<button type="button" class="tc-nc-action-btn" data-tc-nc-dismiss="${Utils.escapeHtml(it.id)}">${Utils.escapeHtml(it.textoBotaoDispensar || 'Dispensar')}</button>`
                        }
                    </div>
                </div>
            `;

            const ativosHtml =
                ativos.length > 0
                    ? ativos.map((it) => renderCard(it, false)).join('')
                    : `
                        <div class="tc-nc-empty">
                            <div class="tc-nc-empty-icon">${Icons.check}</div>
                            <div><strong>Tudo em dia!</strong></div>
                            <div>Nenhum aviso pendente no momento.</div>
                        </div>
                    `;

            const dispensadosHtml =
                dispensados.length > 0
                    ? `
                        <button type="button" class="tc-nc-dismissed-toggle" data-tc-nc-toggle-dismissed>
                            ${Icons.chevronDown} Dispensados recentemente (${dispensados.length})
                        </button>
                        ${
                            NotificationCenter.mostrarDispensados
                                ? dispensados.map((it) => renderCard(it, true)).join('')
                                : ''
                        }
                    `
                    : '';

            el.innerHTML = `
                <div class="tc-nc-head">
                    <div class="tc-nc-title">
                        ${Icons.bell}
                        <span>Central de Notificações${ativos.length > 0 ? ` (${ativos.length})` : ''}</span>
                    </div>
                    <div class="tc-nc-head-actions">
                        <button type="button" class="tc-nc-icon-btn" data-tc-nc-tab="prefs" title="Configurar notificações desktop">
                            ${Icons.settings}
                        </button>
                        <button type="button" class="tc-nc-icon-btn" data-tc-nc-close aria-label="Fechar">${Icons.close}</button>
                    </div>
                </div>
                <div class="tc-nc-body">
                    ${ativosHtml}
                    ${dispensadosHtml}
                </div>
                <div class="tc-nc-foot">
                    <span>Notificações: <strong>${state.notifPrefs.enabled ? 'Ativas' : 'Pausadas'}</strong></span>
                    <button type="button" class="tc-nc-icon-btn" data-tc-nc-tab="prefs">Configurar</button>
                </div>
            `;
            NotificationCenter.posicionarPainel();
        },

        alternar(anchorEl) {
            if (NotificationCenter.aberto && NotificationCenter.anchorEl === anchorEl) {
                NotificationCenter.fechar();
                return;
            }
            if (typeof ThemeManager !== 'undefined' && ThemeManager.aberto) {
                ThemeManager.fechar();
            }
            NotificationCenter.anchorEl = anchorEl;
            NotificationCenter.aberto = true;
            NotificationCenter.aba = 'avisos';
            state.notifMenuOpen = true;
            NotificationCenter.renderizarPainel();
            if (anchorEl) anchorEl.setAttribute('aria-expanded', 'true');
        },

        fechar() {
            NotificationCenter.aberto = false;
            state.notifMenuOpen = false;
            if (NotificationCenter.panelEl) {
                NotificationCenter.panelEl.classList.remove('is-open');
            }
            [document.getElementById(NAV_BELL_ID), document.getElementById('tc-btn-notif')].forEach(
                (b) => {
                    if (b) b.setAttribute('aria-expanded', 'false');
                }
            );
        }
    };

