    /* =========================================================================
       10. MONTAGEM E ATUALIZAÇÕES CIRÚRGICAS NO DOM
    ========================================================================= */

    let rootEl = null;
    let fichaOriginalEl = null;

    function montarEstruturaBase() {
        const dadosFicha = document.querySelector('.dadosFicha');
        fichaOriginalEl =
            dadosFicha?.closest('.ui-panel') ||
            document.querySelector('.divPrincipalFicha') ||
            document.getElementById('formulario:divConteudo');

        if (!fichaOriginalEl) {
            return false;
        }

        state.perfil = Parsers.perfil(document);
        state.dataExercicio =
            state.perfil.dataExercicio || Probatorio.lerDataExercicio(state.perfil.matricula);
        if (state.perfil.dataExercicio) {
            Probatorio.salvarDataExercicio(state.perfil.matricula, state.perfil.dataExercicio);
        }
        injetarEstilos();

        rootEl = document.createElement('section');
        rootEl.id = ROOT_ID;
        rootEl.setAttribute('aria-label', 'Dashboard Portal do Servidor TCEMG');

        rootEl.innerHTML = `
            <div id="tc-slot-hero">${renderHero(state.perfil)}</div>
            <div class="tc-alerts-bar" id="tc-slot-alerts"></div>
            <div class="tc-grid">
                <article class="tc-card tc-card-jornada" id="tc-card-jornada" aria-label="Jornada de Hoje">
                    <div class="tc-card-head">
                        <div class="tc-card-title-wrap">
                            <span class="tc-card-icon">${Icons.clock}</span>
                            <h2 class="tc-card-title">Jornada de Hoje</h2>
                        </div>
                        <div style="display:flex;align-items:center;gap:8px;">
                            <span id="tc-badge-jornada"></span>
                            <a class="tc-card-link" href="${URLS.ponto}" title="Abrir Relógio de Ponto">
                                Ponto ${Icons.external}
                            </a>
                        </div>
                    </div>
                    <div class="tc-card-body" id="tc-body-jornada"></div>
                    ${renderSeletorJornada()}
                </article>

                <article class="tc-card" id="tc-card-banco" aria-label="Banco de Horas">
                    <div class="tc-card-head">
                        <div class="tc-card-title-wrap">
                            <span class="tc-card-icon">${Icons.hourglass}</span>
                            <h2 class="tc-card-title">Banco de Horas</h2>
                        </div>
                        <a class="tc-card-link" href="${URLS.banco}" title="Abrir Resumo do Banco de Horas">
                            Detalhes ${Icons.external}
                        </a>
                    </div>
                    <div class="tc-card-body" id="tc-body-banco"></div>
                </article>

                <article class="tc-card" id="tc-card-contracheque" aria-label="Contracheque">
                    <div class="tc-card-head">
                        <div class="tc-card-title-wrap">
                            <span class="tc-card-icon">${Icons.receipt}</span>
                            <h2 class="tc-card-title">Contracheque</h2>
                        </div>
                        <div class="tc-card-head-actions">
                            <span id="tc-badge-contracheque"></span>
                            <a class="tc-card-link" id="tc-link-todos-contracheques" href="${URLS.contracheque}" title="Abrir lista completa de contracheques">
                                Todos ${Icons.external}
                            </a>
                        </div>
                    </div>
                    <div class="tc-card-body" id="tc-body-contracheque"></div>
                </article>
            </div>
            <section class="tc-cal-strip" id="tc-home-cal-strip" aria-label="Calendário e próximos eventos"></section>
            <div class="tc-footer-status">
                <span id="tc-last-updated">Carregando indicadores do portal...</span>
                <a class="tc-footer-version-link" href="${CHANGELOG_URL}" target="_blank" rel="noopener noreferrer" title="Ver novidades e histórico de versões (Changelog)">
                    <span>Dashboard Portal do Servidor TCEMG · v${Utils.escapeHtml(obterVersaoExibida())}</span>${Icons.external}
                </a>
            </div>
        `;

        fichaOriginalEl.before(rootEl);
        // Oculta visualmente o painel original definitivamente (mantendo-o no DOM p/ ViewState) e realoca o dropdown de aniversário
        fichaOriginalEl.classList.add('tcemg-ficha-hidden');
        const moveuAniv = moverControleAniversario(fichaOriginalEl, rootEl);
        if (!moveuAniv) {
            const tentarNovamenteAniv = () => moverControleAniversario(fichaOriginalEl, rootEl);
            if (document.readyState !== 'complete') {
                window.addEventListener('load', tentarNovamenteAniv, { once: true });
            }
            setTimeout(tentarNovamenteAniv, 350);
            setTimeout(tentarNovamenteAniv, 1100);
        }
        aplicarVisibilidadeFicha();
        NotificationCenter.onChangeCallback = atualizarAlertasERodape;
        NotificationCenter.montarBotaoBarraSuperior({ temBotaoInicio: false });
        vincularEventos();
        atualizarTodosCards();
        if (state.dataExercicio) {
            Notifier.avaliarProbatorio(
                Probatorio.avaliar(state.perfil, state.dataExercicio, FeriasAnual.obterAgora())
            );
        }
        Notifier.avaliarFerias(FeriasAnual.avaliar(state.perfil));
        M365Photo.enriquecerAvatar(
            rootEl.querySelector('#tc-hero-avatar'),
            state.perfil.nome
        );
        return true;
    }

    function aplicarVisibilidadeFicha() {
        const drawer = rootEl?.querySelector('#tc-hero-drawer');
        if (drawer) {
            drawer.classList.toggle('is-collapsed', state.fichaRecolhida);
            drawer.setAttribute('aria-hidden', String(state.fichaRecolhida));
            if (!state.fichaRecolhida) {
                moverControleAniversario(fichaOriginalEl, rootEl);
                normalizarDropdownAniversario(rootEl.querySelector('#tc-aniversario-slot'));
            }
        }
        const btn = rootEl?.querySelector('#tc-btn-toggle-ficha');
        if (btn) {
            btn.setAttribute('aria-expanded', String(!state.fichaRecolhida));
            const labelEl = btn.querySelector('.tc-toggle-label');
            const texto = state.fichaRecolhida ? 'Ver dados completos' : 'Ocultar detalhes';
            if (labelEl) {
                labelEl.textContent = texto;
            } else {
                btn.innerHTML = `${Icons.chevronDown}<span class="tc-toggle-label">${texto}</span>`;
            }
        }
    }

    function atualizarCardJornada() {
        if (!rootEl) return;
        const { badge, html } = renderCorpoJornada();
        const badgeEl = rootEl.querySelector('#tc-badge-jornada');
        const bodyEl = rootEl.querySelector('#tc-body-jornada');
        if (badgeEl) badgeEl.innerHTML = badge;
        if (bodyEl) bodyEl.innerHTML = html;

        if (!state.ponto.loading && !state.ponto.error) {
            const agora = new Date();
            const jornada = Domain.calcularJornada(
                state.ponto.registros,
                agora,
                state.jornadaDiariaMinutos
            );
            Notifier.avaliarJornada(jornada, agora);
        }

        sincronizarTimerJornada();
    }

    function atualizarCardBanco() {
        if (!rootEl) return;
        const { cardClass, html } = renderCorpoBanco();
        const cardEl = rootEl.querySelector('#tc-card-banco');
        const bodyEl = rootEl.querySelector('#tc-body-banco');
        if (cardEl) {
            cardEl.classList.toggle('is-highlight-danger', cardClass === 'is-highlight-danger');
        }
        if (bodyEl) bodyEl.innerHTML = html;
    }

    function atualizarCardContracheque() {
        if (!rootEl) return;
        const { badge, cardClass, html } = renderCorpoContracheque();
        const cardEl = rootEl.querySelector('#tc-card-contracheque');
        const badgeEl = rootEl.querySelector('#tc-badge-contracheque');
        const bodyEl = rootEl.querySelector('#tc-body-contracheque');
        if (cardEl) {
            cardEl.classList.toggle('is-highlight-warning', cardClass === 'is-highlight-warning');
        }
        if (badgeEl) badgeEl.innerHTML = badge;
        if (bodyEl) bodyEl.innerHTML = html;
    }

    function atualizarAlertasERodape() {
        if (!rootEl) return;
        const alertsEl = rootEl.querySelector('#tc-slot-alerts');
        if (alertsEl) {
            alertsEl.innerHTML = renderAlertasPrioritarios();
        }
        const statusEl = rootEl.querySelector('#tc-last-updated');
        if (statusEl && state.ultimaAtualizacao) {
            statusEl.textContent = `Atualizado às ${Utils.formatarHora(state.ultimaAtualizacao)}`;
        }
    }

    function atualizarStripCalendario() {
        if (!rootEl) return;
        const stripEl = rootEl.querySelector('#tc-home-cal-strip');
        if (!stripEl) return;

        const agora = FeriasAnual.obterAgora();
        const anoRef = agora.getFullYear();

        if (state.calendario.loading && Object.keys(state.calendario.anos || {}).length === 0) {
            stripEl.innerHTML = `
                <div class="tc-cal-strip-head">
                    <div class="tc-cal-strip-main">
                        <span class="tc-cal-strip-icon">${Icons.calendar}</span>
                        <span class="tc-cal-strip-text tc-cal-strip-prefix">Consultando próximos eventos no calendário...</span>
                    </div>
                    <div class="tc-cal-strip-actions">
                        <a class="tc-cal-strip-link" href="${URLS.frequenciaAnual}" title="Abrir Frequência Anual">
                            Consultar calendário ${Icons.external}
                        </a>
                    </div>
                </div>
            `;
            return;
        }

        if (state.calendario.error && Object.keys(state.calendario.anos || {}).length === 0) {
            stripEl.innerHTML = `
                <div class="tc-cal-strip-head">
                    <div class="tc-cal-strip-main">
                        <span class="tc-cal-strip-icon">${Icons.calendar}</span>
                        <span class="tc-cal-strip-text tc-cal-strip-prefix">Não foi possível consultar os eventos do calendário agora.</span>
                    </div>
                    <div class="tc-cal-strip-actions">
                        <button type="button" class="tc-cal-strip-toggle" data-tc-cal-retry>
                            ${Icons.refresh} Tentar novamente
                        </button>
                        <a class="tc-cal-strip-link" href="${URLS.frequenciaAnual}" title="Abrir Frequência Anual">
                            Consultar calendário ${Icons.external}
                        </a>
                    </div>
                </div>
            `;
            return;
        }

        const grupos = CalendarioHome.agruparEventos(state.calendario.anos);
        const proximos = CalendarioHome.selecionarProximos(grupos, agora);
        const destaque = proximos[0] || null;

        if (!state.calendario.mesVisivel || !state.calendario.anos[state.calendario.mesVisivel.ano]) {
            state.calendario.mesVisivel = state.calendario.anos[anoRef]
                ? { ano: anoRef, monthIdx: agora.getMonth() }
                : {
                      ano: Number(Object.keys(state.calendario.anos)[0]) || anoRef,
                      monthIdx: agora.getMonth()
                  };
        }

        let resumoHtml = '';
        if (destaque) {
            const prefixo = destaque.emAndamento
                ? 'Em andamento hoje:'
                : 'Próximo evento no calendário:';
            const periodoTxt = CalendarioHome.formatarPeriodo(destaque, anoRef);
            const prazoTxt = CalendarioHome.formatarPrazo(destaque);
            const descExtra =
                destaque.totalDias === 1 && destaque.descricoes.length > 0
                    ? ` <span class="tc-cal-strip-desc">(${Utils.escapeHtml(destaque.descricoes[0])})</span>`
                    : '';
            const pillClass = destaque.emAndamento
                ? 'is-now'
                : destaque.diasAte <= 15
                ? 'is-soon'
                : '';

            resumoHtml = `
                <span class="tc-cal-strip-dot" style="background:${Utils.escapeHtml(destaque.bg)};"></span>
                <span class="tc-cal-strip-text">
                    <span class="tc-cal-strip-prefix">${prefixo}</span>
                    <strong>${Utils.escapeHtml(destaque.label)}</strong>
                    ${Utils.escapeHtml(periodoTxt)}${descExtra}
                </span>
                <span class="tc-cal-strip-pill ${pillClass}">${Utils.escapeHtml(prazoTxt)}</span>
            `;
        } else {
            resumoHtml = `
                <span class="tc-cal-strip-text tc-cal-strip-prefix">
                    Nenhum evento futuro registrado no calendário de ${anoRef}.
                </span>
            `;
        }

        const totalProx = proximos.length;
        const labelFechado =
            totalProx > 0 ? `Mês e próximos (${Math.min(totalProx, 5)}${totalProx > 5 ? '+' : ''})` : 'Ver mês';
        const labelAtual = state.calendario.aberto ? 'Ocultar' : labelFechado;

        const listaProximosHtml =
            proximos.length > 0
                ? proximos
                      .slice(0, 5)
                      .map((ev) => {
                          const periodoCurto = CalendarioHome.formatarPeriodoCurto(ev);
                          const prazo = CalendarioHome.formatarPrazo(ev);
                          const diasTxt = `${ev.totalDias} ${ev.totalDias === 1 ? 'dia' : 'dias'}`;
                          const desc =
                              ev.totalDias === 1 && ev.descricoes.length > 0
                                  ? ` · ${ev.descricoes[0]}`
                                  : '';
                          return `
                              <button
                                  type="button"
                                  class="tc-cal-upcoming-item"
                                  data-tc-cal-jump-ano="${ev.inicio.getFullYear()}"
                                  data-tc-cal-jump-mes="${ev.inicio.getMonth()}"
                                  title="Visualizar ${CalendarioHome.MESES_NOMES[ev.inicio.getMonth()]} de ${ev.inicio.getFullYear()} no mini calendário"
                              >
                                  <span class="tc-cal-upcoming-left">
                                      <span class="tc-cal-strip-dot" style="background:${Utils.escapeHtml(ev.bg)};"></span>
                                      <strong>${Utils.escapeHtml(ev.label)}</strong>
                                      <span class="tc-cal-upcoming-period">${Utils.escapeHtml(periodoCurto)}${Utils.escapeHtml(desc)}</span>
                                  </span>
                                  <span class="tc-cal-upcoming-meta">
                                      <span>${Utils.escapeHtml(prazo)}</span>
                                      <span class="tc-cal-upcoming-days">${diasTxt}</span>
                                  </span>
                              </button>
                          `;
                      })
                      .join('')
                : `<div class="tc-cal-upcoming-empty">Sem próximos eventos agendados no período carregado.</div>`;

        const miniHtml = CalendarioHome.renderMiniMes(
            state.calendario.anos,
            state.calendario.mesVisivel.ano,
            state.calendario.mesVisivel.monthIdx,
            agora
        );

        stripEl.innerHTML = `
            <div class="tc-cal-strip-head">
                <div class="tc-cal-strip-main">
                    <span class="tc-cal-strip-icon">${Icons.calendar}</span>
                    ${resumoHtml}
                </div>
                <div class="tc-cal-strip-actions">
                    <button
                        type="button"
                        class="tc-cal-strip-toggle"
                        id="tc-home-cal-toggle"
                        aria-expanded="${String(state.calendario.aberto)}"
                        data-tc-label-closed="${Utils.escapeHtml(labelFechado)}"
                    >
                        ${Icons.chevronDown}<span class="tc-toggle-label">${Utils.escapeHtml(labelAtual)}</span>
                    </button>
                    <a class="tc-cal-strip-link" href="${URLS.frequenciaAnual}" title="Abrir Frequência Anual completa">
                        Consultar calendário ${Icons.external}
                    </a>
                </div>
            </div>
            <div class="tc-cal-strip-drawer ${state.calendario.aberto ? '' : 'is-collapsed'}" id="tc-home-cal-drawer" aria-hidden="${String(!state.calendario.aberto)}">
                <div class="tc-cal-strip-drawer-inner">
                    <div class="tc-cal-strip-drawer-body">
                        <div id="tc-home-cal-mini-slot">${miniHtml}</div>
                        <div class="tc-cal-upcoming-wrap">
                            <div class="tc-cal-upcoming-title">Próximos eventos agrupados</div>
                            <div class="tc-cal-upcoming-list">${listaProximosHtml}</div>
                        </div>
                    </div>
                </div>
            </div>
        `;
    }

    function aplicarEstadoStripCalendario() {
        const drawer = rootEl?.querySelector('#tc-home-cal-drawer');
        if (drawer) {
            drawer.classList.toggle('is-collapsed', !state.calendario.aberto);
            drawer.setAttribute('aria-hidden', String(!state.calendario.aberto));
        }
        const btn = rootEl?.querySelector('#tc-home-cal-toggle');
        if (btn) {
            btn.setAttribute('aria-expanded', String(state.calendario.aberto));
            const labelEl = btn.querySelector('.tc-toggle-label');
            const textoFechado = btn.getAttribute('data-tc-label-closed') || 'Mês e próximos';
            const texto = state.calendario.aberto ? 'Ocultar' : textoFechado;
            if (labelEl) {
                labelEl.textContent = texto;
            }
        }
    }

    function atualizarMiniCalendario() {
        const slot = rootEl?.querySelector('#tc-home-cal-mini-slot');
        if (!slot || !state.calendario.mesVisivel) return;
        slot.innerHTML = CalendarioHome.renderMiniMes(
            state.calendario.anos,
            state.calendario.mesVisivel.ano,
            state.calendario.mesVisivel.monthIdx,
            FeriasAnual.obterAgora()
        );
    }

    function atualizarTodosCards() {
        atualizarCardJornada();
        atualizarCardBanco();
        atualizarCardContracheque();
        atualizarStripCalendario();
        atualizarAlertasERodape();
    }

    function sincronizarTimerJornada() {
        let modoDesejado = null;

        if (!state.ponto.loading && !state.ponto.error) {
            const j = Domain.calcularJornada(
                state.ponto.registros,
                new Date(),
                state.jornadaDiariaMinutos
            );
            if (j.registroAberto) {
                // Atualiza a cada 1s enquanto faltar tempo; após cumprir jornada, reduz para 15s (sem segundos exibidos)
                modoDesejado = j.cumprida ? 'slow' : 'fast';
            }
        }

        if (state.timerMode === modoDesejado) return;

        if (state.timerId) {
            clearInterval(state.timerId);
            state.timerId = null;
        }
        state.timerMode = modoDesejado;

        if (modoDesejado === 'fast') {
            state.timerId = setInterval(atualizarCardJornada, 1000);
        } else if (modoDesejado === 'slow') {
            state.timerId = setInterval(atualizarCardJornada, 15000);
        }
    }

    /* =========================================================================
       11. CARREGAMENTO ASSÍNCRONO & EVENTOS
    ========================================================================= */

    function pararPollings() {
        if (state.pollPontoId) {
            clearInterval(state.pollPontoId);
            state.pollPontoId = null;
        }
        if (state.pollContraId) {
            clearInterval(state.pollContraId);
            state.pollContraId = null;
        }
    }

    function iniciarPollings() {
        pararPollings();
        state.sessaoExpirada = false;

        // Ressincronização silenciosa do Ponto a cada 15 min
        state.pollPontoId = setInterval(() => {
            if (!state.sessaoExpirada) {
                carregarModulo('ponto', { silencioso: true });
            }
        }, CONFIG.polling.pontoMs);

        // Verificação silenciosa de Contracheque novo / 13º a cada 30 min
        state.pollContraId = setInterval(() => {
            if (!state.sessaoExpirada) {
                carregarModulo('contracheque', { silencioso: true });
            }
        }, CONFIG.polling.contrachequeMs);
    }

    function tratarErroSessao(err) {
        const msg = err?.message || '';
        if (/sess[ãa]o expirada/i.test(msg)) {
            state.sessaoExpirada = true;
            pararPollings();
            RuntimeBridge.syncBackground({ sessaoExpirada: true });
            Notifier.notificarSessaoExpirada();
            return true;
        }
        return false;
    }

    async function carregarModulo(modulo, { silencioso = false, forceRefresh = false } = {}) {
        if (modulo === 'ponto') {
            if (!silencioso) {
                state.ponto.loading = true;
                state.ponto.error = null;
                atualizarCardJornada();
            }
            try {
                state.ponto.registros = await PortalClient.carregarPonto();
                state.ponto.error = null;
                state.ultimaAtualizacao = new Date();
                RuntimeBridge.sincronizarJornadaBackground();
            } catch (err) {
                tratarErroSessao(err);
                if (!silencioso) {
                    state.ponto.error = err?.message || 'Erro ao consultar Relógio de Ponto.';
                }
            } finally {
                state.ponto.loading = false;
                atualizarCardJornada();
                atualizarAlertasERodape();
            }
            return;
        }

        if (modulo === 'banco') {
            if (!silencioso) {
                state.banco.loading = true;
                state.banco.error = null;
                atualizarCardBanco();
            }
            try {
                state.banco.data = await PortalClient.carregarBancoHoras();
                state.banco.error = null;
                Notifier.avaliarBanco(state.banco.data);
            } catch (err) {
                tratarErroSessao(err);
                if (!silencioso) {
                    state.banco.error = err?.message || 'Erro ao consultar Banco de Horas.';
                }
            } finally {
                state.banco.loading = false;
                atualizarCardBanco();
                atualizarAlertasERodape();
            }
            return;
        }

        if (modulo === 'contracheque') {
            if (!silencioso) {
                state.contracheque.loading = true;
                state.contracheque.error = null;
                atualizarCardContracheque();
            }
            try {
                state.contracheque.data = await PortalClient.carregarContracheque();
                state.contracheque.error = null;
                state.ultimaAtualizacao = new Date();
                Notifier.avaliarContracheque(state.contracheque.data);
                if (state.contracheque.data?.ultimo?.codigo) {
                    RuntimeBridge.syncBackground({
                        ultimoContrachequeCodigo: state.contracheque.data.ultimo.codigo,
                        prefs: state.notifPrefs
                    });
                }
            } catch (err) {
                tratarErroSessao(err);
                if (!silencioso) {
                    state.contracheque.error = err?.message || 'Erro ao consultar Contracheque.';
                }
            } finally {
                state.contracheque.loading = false;
                atualizarCardContracheque();
                atualizarAlertasERodape();
            }
            return;
        }

        if (modulo === 'calendario') {
            if (!silencioso) {
                state.calendario.loading = true;
                state.calendario.error = null;
                atualizarStripCalendario();
            }
            try {
                state.calendario.anos = await PortalClient.carregarFrequenciaAnual({
                    forceRefresh: Boolean(forceRefresh)
                });
                state.calendario.error = null;
            } catch (err) {
                tratarErroSessao(err);
                if (!silencioso) {
                    state.calendario.error = err?.message || 'Erro ao consultar Frequência Anual.';
                }
            } finally {
                state.calendario.loading = false;
                atualizarStripCalendario();
            }
        }
    }

    async function carregarTudo({ forceRefresh = false } = {}) {
        const btnRefresh = rootEl?.querySelector('#tc-btn-refresh');
        if (btnRefresh) btnRefresh.classList.add('is-spinning');

        // Exibe de imediato o último cache de avisos externos (0ms) enquanto revalida em segundo plano
        if (state.avisosExternos.length === 0) {
            state.avisosExternos = Array.isArray(window.__TCEMG_MOCK_AVISOS_EXTERNOS__)
                ? window.__TCEMG_MOCK_AVISOS_EXTERNOS__
                : AvisosExternos.lerCache()?.avisos || [];
            if (state.avisosExternos.length > 0) {
                atualizarAlertasERodape();
            }
        }

        const carregarAvisosExternos = async () => {
            const lista = await AvisosExternos.buscar({ forceRefresh });
            state.avisosExternos = Array.isArray(lista) ? lista : [];
            if (state.notifPrefs.comunicadosExternos !== false) {
                const ativos = AvisosExternos.avaliarLista(
                    state.avisosExternos,
                    state.perfil,
                    FeriasAnual.obterAgora()
                );
                ativos.forEach((aviso) => {
                    if (aviso.notificacaoDesktop && !AlertsDismissal.estaDispensado(aviso.id)) {
                        Notifier.disparar({
                            key: `ext_notif:${aviso.id}`,
                            title: aviso.titulo,
                            body: aviso.mensagem,
                            tipo: aviso.severidade === 'positive' ? 'success' : aviso.severidade
                        });
                    }
                });
            }
            atualizarAlertasERodape();
        };

        await Promise.allSettled([
            carregarModulo('ponto'),
            carregarModulo('banco'),
            carregarModulo('contracheque'),
            carregarModulo('calendario', { forceRefresh }),
            carregarAvisosExternos(),
            M365Photo.enriquecerAvatar(
                rootEl?.querySelector('#tc-hero-avatar'),
                state.perfil?.nome,
                { forceRefresh: Boolean(forceRefresh || state.ultimaAtualizacao) }
            )
        ]);

        state.ultimaAtualizacao = new Date();
        atualizarAlertasERodape();

        if (!state.sessaoExpirada && !state.pollPontoId) {
            iniciarPollings();
        }

        if (btnRefresh) btnRefresh.classList.remove('is-spinning');
    }

    function atualizarUINotificacoes() {
        if (!rootEl) return;
        const dot = rootEl.querySelector('#tc-notif-dot');
        if (dot) dot.classList.toggle('is-on', state.notifPrefs.enabled);

        const pop = rootEl.querySelector('#tc-notif-popover');
        if (pop) {
            pop.classList.toggle('is-open', state.notifMenuOpen);
            const statusSpan = pop.querySelector('.tc-notif-head span:last-child');
            if (statusSpan) {
                statusSpan.textContent = state.notifPrefs.enabled ? 'Ativas' : 'Pausadas';
            }
        }
        const btn = rootEl.querySelector('#tc-btn-notif');
        if (btn) btn.setAttribute('aria-expanded', String(state.notifMenuOpen));
    }

    const pdfBlobUrls = [];
    window.addEventListener('beforeunload', () => {
        pdfBlobUrls.forEach((u) => {
            try {
                URL.revokeObjectURL(u);
            } catch (_) {
                // Ignora erro ao liberar Blob URL
            }
        });
    });

    function suportaPdfInline() {
        const ua = (typeof navigator !== 'undefined' && navigator.userAgent) || '';
        // Edge/Chrome no Android não renderizam blob: application/pdf em aba (disparam download e travam a aba)
        if (/Android/i.test(ua)) return false;
        if (typeof navigator !== 'undefined' && typeof navigator.pdfViewerEnabled === 'boolean') {
            return navigator.pdfViewerEnabled;
        }
        return !/Mobile|iPhone|iPad|iPod/i.test(ua);
    }

    function gerarNomeArquivoContracheque(folha) {
        const codLimpo = String(folha?.codigo || '')
            .replace(/[^\w.-]+/g, '-')
            .replace(/^-+|-+$/g, '');
        const compLimpa = String(folha?.competencia || '')
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '')
            .replace(/[^a-zA-Z0-9]+/g, '_')
            .replace(/^_+|_+$/g, '')
            .slice(0, 40);
        return `Contracheque_${codLimpo || compLimpa || 'TCEMG'}.pdf`;
    }

    function baixarBlobPdf(blobUrl, folha) {
        const a = document.createElement('a');
        a.href = blobUrl;
        a.download = gerarNomeArquivoContracheque(folha);
        a.rel = 'noopener';
        a.style.display = 'none';
        document.body.appendChild(a);
        a.click();
        a.remove();
    }

    function lerTokensTemaParaAba() {
        const modoEscuro = ThemeManager.resolverModoEfetivo(ThemeManager.modePref) === 'dark';
        const cs = window.getComputedStyle(document.documentElement);
        const token = (nome, fb) => (cs.getPropertyValue(nome) || '').trim() || fb;
        return {
            modoEscuro,
            bg: token('--tc-canvas', modoEscuro ? '#0D1117' : '#F4F6F9'),
            surface: token('--tc-surface', modoEscuro ? '#161B22' : '#FFFFFF'),
            surfaceAlt: token('--tc-surface-alt', modoEscuro ? '#1C232D' : '#F8FAFC'),
            border: token('--tc-border', modoEscuro ? 'rgba(240,246,252,0.12)' : '#E5E7EB'),
            borderStrong: token('--tc-border-strong', modoEscuro ? 'rgba(240,246,252,0.22)' : '#D1D5DB'),
            text: token('--tc-text', modoEscuro ? '#F0F6FC' : '#111827'),
            textSecondary: token('--tc-text-secondary', modoEscuro ? '#C9D1D9' : '#374151'),
            muted: token('--tc-text-muted', modoEscuro ? '#8B949E' : '#6B7280'),
            brand: token('--tc-brand', '#9A1E1E'),
            brandDark: token('--tc-brand-dark', '#7A1515'),
            brandSoft: token('--tc-brand-soft', modoEscuro ? 'rgba(224,82,82,0.14)' : '#FDF2F2'),
            brandBorder: token('--tc-brand-border', modoEscuro ? 'rgba(248,113,113,0.34)' : '#F5C2C2'),
            brandText: token('--tc-brand-text', modoEscuro ? '#F87171' : '#9A1E1E'),
            btnText: token('--tc-btn-text', '#FFFFFF')
        };
    }

    function preencherAbaCarregamentoPdf(pdfTab, folha) {
        if (!pdfTab || pdfTab.closed) return;
        try {
            const t = lerTokensTemaParaAba();
            const titulo = Utils.escapeHtml(
                folha.competencia ? `Contracheque — ${folha.competencia}` : 'Contracheque TCE-MG'
            );
            const sub = Utils.escapeHtml(
                folha.codigo ? `Folha ${folha.codigo}` : 'Preparando visualização do documento...'
            );
            pdfTab.document.open();
            pdfTab.document.write(
                `<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8"><title>${titulo}</title>` +
                    `<style>body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;background:${t.bg};color:${t.text};font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;}` +
                    `.box{display:flex;flex-direction:column;align-items:center;gap:12px;padding:28px 34px;border-radius:14px;background:${t.surface};border:1px solid ${t.border};text-align:center;max-width:360px;}` +
                    `.sp{width:28px;height:28px;border-radius:50%;border:3px solid ${t.border};border-top-color:${t.brand};animation:s .75s linear infinite;}` +
                    `@keyframes s{to{transform:rotate(360deg)}}h1{margin:0;font-size:15px;font-weight:700;}p{margin:0;font-size:12.5px;color:${t.muted};}</style></head>` +
                    `<body data-tc-pdf-loading="1"><div class="box"><div class="sp"></div><h1>Gerando PDF do contracheque...</h1><p>${titulo}<br>${sub}</p></div></body></html>`
            );
            pdfTab.document.close();
        } catch (_) {
            // Ignora se o navegador restringir escrita em about:blank
        }
    }

    function preencherAbaVisualizadorPdf(pdfTab, blobUrl, folha) {
        if (!pdfTab || pdfTab.closed) return false;
        try {
            const t = lerTokensTemaParaAba();
            const nomeArquivo = gerarNomeArquivoContracheque(folha);
            const tituloAba = Utils.escapeHtml(
                folha.codigo
                    ? `Contracheque ${folha.codigo} — TCEMG`
                    : folha.competencia
                    ? `Contracheque — ${folha.competencia}`
                    : 'Contracheque — TCEMG'
            );
            const compEsc = Utils.escapeHtml(folha.competencia || 'Contracheque TCE-MG');
            const codEsc = Utils.escapeHtml(folha.codigo ? `Folha ${folha.codigo}` : '');
            const nomeEsc = Utils.escapeHtml(nomeArquivo);
            const urlEsc = Utils.escapeHtml(blobUrl);

            pdfTab.document.open();
            pdfTab.document.write(
                `<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">` +
                    `<title>${tituloAba}</title>` +
                    `<style>` +
                    `*{box-sizing:border-box}html,body{margin:0;padding:0;height:100%;overflow:hidden;background:${t.bg};color:${t.text};font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;}` +
                    `.wrap{display:flex;flex-direction:column;height:100vh;width:100vw;}` +
                    `.bar{height:44px;min-height:44px;padding:0 14px;display:flex;align-items:center;justify-content:space-between;gap:12px;background:${t.surface};border-bottom:1px solid ${t.border};}` +
                    `.meta{display:flex;align-items:center;gap:9px;min-width:0;}` +
                    `.ic{width:26px;height:26px;border-radius:7px;background:${t.brandSoft};color:${t.brandText};border:1px solid ${t.brandBorder};display:inline-flex;align-items:center;justify-content:center;flex-shrink:0;}` +
                    `.ttl{font-size:13px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}` +
                    `.cod{font-size:11.5px;font-weight:600;color:${t.muted};white-space:nowrap;flex-shrink:0;}` +
                    `.btn{display:inline-flex;align-items:center;gap:6px;padding:6px 12px;border-radius:8px;background:${t.brand};color:${t.btnText};font-size:12px;font-weight:600;text-decoration:none;white-space:nowrap;flex-shrink:0;transition:background .14s ease;}` +
                    `.btn:hover{background:${t.brandDark};}` +
                    `.btn .fname{display:inline;}@media(max-width:680px){.btn .fname,.cod{display:none;}}` +
                    `iframe{flex:1;width:100%;height:calc(100vh - 44px);border:0;display:block;background:${t.bg};}` +
                    `</style></head><body><div class="wrap">` +
                    `<header class="bar">` +
                    `<div class="meta"><span class="ic" aria-hidden="true">${Icons.fileText}</span><span class="ttl">${compEsc}</span>${codEsc ? `<span class="cod">· ${codEsc}</span>` : ''}</div>` +
                    `<a id="tc-pdf-save" class="btn" href="${urlEsc}" download="${nomeEsc}" title="Salvar como ${nomeEsc}">` +
                    `<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>` +
                    `<span>Salvar <span class="fname">${nomeEsc}</span></span></a>` +
                    `</header>` +
                    `<iframe src="${urlEsc}" title="${tituloAba}"></iframe>` +
                    `</div></body></html>`
            );
            pdfTab.document.close();

            // Atalho Ctrl+S / Cmd+S na barra da aba salva já com o nome limpo
            pdfTab.addEventListener('keydown', (ev) => {
                if ((ev.ctrlKey || ev.metaKey) && String(ev.key || '').toLowerCase() === 's') {
                    ev.preventDefault();
                    pdfTab.document.getElementById('tc-pdf-save')?.click();
                }
            });
            return true;
        } catch (_) {
            return false;
        }
    }

    async function abrirPdfContracheque(folha) {
        if (!folha || state.contracheque.loadingPdfKey) return;

        const abrirEmAba = suportaPdfInline();

        if (window.location.protocol === 'file:') {
            Notifier.exibirToast(
                'Prévia local',
                `No Portal do Servidor real, clicar em "${folha.competencia || folha.codigo}" ${
                    abrirEmAba
                        ? 'abre o PDF em nova aba com botão para salvar com nome organizado'
                        : 'baixa o PDF diretamente'
                }.`,
                'info'
            );
            return;
        }

        const chave = folha.rowKey || folha.codigo;
        state.contracheque.loadingPdfKey = chave;
        atualizarCardContracheque();

        // No Desktop (com visualizador inline), abre a aba sincronamente no clique para evitar bloqueio de pop-up;
        // no Android ou navegadores sem viewer inline, não abre nenhuma aba e faz download direto com nome limpo.
        let pdfTab = null;
        if (abrirEmAba) {
            try {
                pdfTab = window.open('', '_blank');
                preencherAbaCarregamentoPdf(pdfTab, folha);
            } catch (_) {
                pdfTab = null;
            }
        }

        try {
            const pdfBlob = await PortalClient.obterPdfContracheque(folha);
            const blobUrl = URL.createObjectURL(pdfBlob);
            pdfBlobUrls.push(blobUrl);

            if (!abrirEmAba) {
                baixarBlobPdf(blobUrl, folha);
            } else if (pdfTab && !pdfTab.closed) {
                const montouViewer = preencherAbaVisualizadorPdf(pdfTab, blobUrl, folha);
                if (!montouViewer) {
                    pdfTab.location.replace(blobUrl);
                }
            } else {
                baixarBlobPdf(blobUrl, folha);
            }
        } catch (err) {
            if (pdfTab && !pdfTab.closed) {
                try {
                    pdfTab.close();
                } catch (_) {
                    // Ignora erro ao fechar aba vazia
                }
            }
            tratarErroSessao(err);
            Notifier.exibirToast(
                'Não foi possível abrir o contracheque',
                err?.message || 'Use "Todos" no topo do card para acessar a tela de contracheques.',
                'warning'
            );
        } finally {
            state.contracheque.loadingPdfKey = null;
            atualizarCardContracheque();
        }
    }

    function vincularEventos() {
        if (!rootEl) return;

        rootEl.addEventListener('click', (event) => {
            const btnPdf = event.target.closest('[data-tc-pdf-codigo]');
            if (btnPdf) {
                event.preventDefault();
                abrirPdfContracheque({
                    rowKey: btnPdf.getAttribute('data-tc-pdf-rk') || '',
                    codigo: btnPdf.getAttribute('data-tc-pdf-codigo') || '',
                    competencia: btnPdf.getAttribute('data-tc-pdf-comp') || ''
                });
                return;
            }

            const linkTodosContra = event.target.closest('#tc-link-todos-contracheques');
            if (
                linkTodosContra &&
                !event.ctrlKey &&
                !event.metaKey &&
                !event.shiftKey &&
                event.button === 0 &&
                window.location.protocol !== 'file:'
            ) {
                event.preventDefault();
                PortalClient.navegarParaContracheques();
                return;
            }
            const btnJornada = event.target.closest('[data-tc-jornada]');
            if (btnJornada) {
                const minutos = Number(btnJornada.getAttribute('data-tc-jornada'));
                if (Number.isFinite(minutos) && minutos > 0) {
                    state.jornadaDiariaMinutos = minutos;
                    Storage.set(CONFIG.storageKeys.jornadaMinutos, minutos);
                    rootEl.querySelectorAll('[data-tc-jornada]').forEach((b) => {
                        b.classList.toggle(
                            'is-active',
                            Number(b.getAttribute('data-tc-jornada')) === minutos
                        );
                    });
                    atualizarCardJornada();
                    RuntimeBridge.sincronizarJornadaBackground();
                }
                return;
            }

            const btnNotif = event.target.closest('#tc-btn-notif');
            if (btnNotif) {
                event.stopPropagation();
                NotificationCenter.alternar(btnNotif);
                return;
            }

            if (event.target.closest('#tc-btn-notif-test')) {
                Notifier.testar();
                return;
            }

            if (event.target.closest('#tc-btn-refresh')) {
                carregarTudo({ forceRefresh: true });
                return;
            }

            if (event.target.closest('#tc-home-cal-toggle')) {
                state.calendario.aberto = !state.calendario.aberto;
                Storage.set(CONFIG.storageKeys.calendarioAberto, state.calendario.aberto);
                aplicarEstadoStripCalendario();
                return;
            }

            const btnCalNav = event.target.closest('[data-tc-cal-nav]');
            if (btnCalNav) {
                const delta = Number(btnCalNav.getAttribute('data-tc-cal-nav'));
                const lista = CalendarioHome.obterMesesDisponiveis(state.calendario.anos);
                if (lista.length > 0 && state.calendario.mesVisivel && Number.isFinite(delta)) {
                    const idx = lista.findIndex(
                        (x) =>
                            x.ano === state.calendario.mesVisivel.ano &&
                            x.monthIdx === state.calendario.mesVisivel.monthIdx
                    );
                    const novoIdx = idx + delta;
                    if (novoIdx >= 0 && novoIdx < lista.length) {
                        state.calendario.mesVisivel = lista[novoIdx];
                        atualizarMiniCalendario();
                    }
                }
                return;
            }

            const btnCalJump = event.target.closest('[data-tc-cal-jump-ano]');
            if (btnCalJump) {
                const anoJump = Number(btnCalJump.getAttribute('data-tc-cal-jump-ano'));
                const mesJump = Number(btnCalJump.getAttribute('data-tc-cal-jump-mes'));
                if (Number.isFinite(anoJump) && Number.isFinite(mesJump) && state.calendario.anos[anoJump]) {
                    state.calendario.mesVisivel = { ano: anoJump, monthIdx: mesJump };
                    atualizarMiniCalendario();
                }
                return;
            }

            if (event.target.closest('[data-tc-cal-retry]')) {
                carregarModulo('calendario', { forceRefresh: true });
                return;
            }

            const btnCpf = event.target.closest('[data-tc-toggle-cpf]');
            if (btnCpf) {
                alternarVisibilidadeCpf(btnCpf);
                return;
            }
            const btnOrg = event.target.closest('[data-tc-open-org]');
            if (btnOrg) {
                SisorgOrg.abrir(btnOrg.getAttribute('data-tc-open-org'));
                return;
            }

            if (event.target.closest('#tc-btn-toggle-ficha')) {
                state.fichaRecolhida = !state.fichaRecolhida;
                Storage.set(CONFIG.storageKeys.fichaRecolhida, state.fichaRecolhida);
                aplicarVisibilidadeFicha();
                return;
            }

            const btnPortalMenu = event.target.closest('[data-tc-portal-menu]');
            if (btnPortalMenu) {
                const menuLabel = btnPortalMenu.getAttribute('data-tc-portal-menu') || '';
                const fallbackHref = btnPortalMenu.getAttribute('data-tc-fallback-href') || '';
                AvisosExternos.navegarMenuPortal(menuLabel, fallbackHref);
                return;
            }

            const btnDismissAlert = event.target.closest('[data-tc-dismiss-alert]');
            if (btnDismissAlert) {
                const chave = btnDismissAlert.getAttribute('data-tc-dismiss-alert');
                if (chave) {
                    AlertsDismissal.dispensar(chave);
                    atualizarAlertasERodape();
                }
                return;
            }

            const btnRetry = event.target.closest('[data-tc-retry]');
            if (btnRetry) {
                const modulo = btnRetry.getAttribute('data-tc-retry');
                if (modulo) carregarModulo(modulo);
            }
        });

        rootEl.addEventListener('change', (event) => {
            const cb = event.target.closest('[data-tc-notif-pref]');
            if (!cb) return;
            const chave = cb.getAttribute('data-tc-notif-pref');
            if (!chave || !(chave in state.notifPrefs)) return;

            state.notifPrefs[chave] = cb.checked;
            Notifier.salvarPrefs();
            RuntimeBridge.syncBackground({ prefs: state.notifPrefs });
            atualizarUINotificacoes();

            if (chave === 'tabTitle') {
                if (!cb.checked) {
                    document.title = ORIGINAL_TITLE;
                } else {
                    atualizarCardJornada();
                }
            }
        });

        // Fecha o popover de notificações ao clicar fora ou apertar Escape
        document.addEventListener('click', (event) => {
            if (!state.notifMenuOpen) return;
            if (!event.target.closest('.tc-notif-wrap')) {
                state.notifMenuOpen = false;
                atualizarUINotificacoes();
            }
        });

        document.addEventListener('keydown', (event) => {
            if (event.key === 'Escape' && state.notifMenuOpen) {
                state.notifMenuOpen = false;
                atualizarUINotificacoes();
            }
        });
    }

