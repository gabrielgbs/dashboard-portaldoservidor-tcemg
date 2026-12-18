    /* =========================================================================
       12. MODO GLOBAL (SUBPÁGINAS: BOTÃO INÍCIO + PERFIL SLIM)
    ========================================================================= */

    function ehPaginaInicial() {
        if (document.body?.dataset?.tcemgMode === 'subpage') return false;
        if (document.body?.dataset?.tcemgMode === 'home') return true;
        if (window.location.pathname.includes('paginaPrincipalPortal.jsf')) return true;
        // Fallback para preview local sem divCabecalho
        return !document.getElementById('formulario:divCabecalho') && Boolean(document.querySelector('.dadosFicha'));
    }

    function voltarParaInicio() {
        // Navegação GET direta para a Home: funciona sempre (se a sessão expirou, o servidor redireciona limpo para o Login)
        window.location.href = URLS.home;
    }

    function injetarEstilosGlobais() {
        NavbarTop.injetarEstilos();
        if (document.getElementById(STYLE_GLOBAL_ID)) return;

        const style = document.createElement('style');
        style.id = STYLE_GLOBAL_ID;
        style.textContent = `/*__CSS:subpages.css__*/`;

        document.head.appendChild(style);
    }

    function montarBotaoInicioHeader() {
        NavbarTop.preparar();
        const headerInner =
            document.querySelector('.page-header.navbar .page-header-inner') ||
            document.querySelector('.page-header.navbar');

        if (!headerInner) return;

        if (document.getElementById(NAV_HOME_ID)) return;

        const btn = document.createElement('button');
        btn.type = 'button';
        btn.id = NAV_HOME_ID;
        btn.title = 'Voltar ao Início (Dashboard)';
        btn.setAttribute('aria-label', 'Voltar ao Início');
        btn.innerHTML = `${Icons.home}<span class="tc-nav-home-label">Início</span>`;
        btn.addEventListener('click', voltarParaInicio);

        headerInner.appendChild(btn);
    }

    let slimObserver = null;
    let slimReaplicando = false;

    function montarPerfilSlimSubpagina() {
        if (CurriculumVitae.ehPaginaCurriculum()) return;
        const cabecalhoEl = document.getElementById('formulario:divCabecalho');
        if (!cabecalhoEl) return;

        const dadosFicha = cabecalhoEl.querySelector('.dadosFicha');
        if (!dadosFicha) return;

        const fichaWrap =
            dadosFicha.closest('.divPrincipalFicha') ||
            dadosFicha.closest('fieldset.fieldsetFicha');
        if (!fichaWrap) return;

        // Trava de segurança: se houver controles interativos dentro da ficha, não oculta automaticamente
        const temControles = Boolean(
            fichaWrap.querySelector('select, input:not([type="hidden"]), textarea')
        );

        if (cabecalhoEl.querySelector(`#${SLIM_ID}`)) {
            if (!temControles) {
                fichaWrap.classList.add('tcemg-ficha-hidden');
            } else {
                fichaWrap.classList.add('tcemg-keep-orig');
            }
            return;
        }

        const blocosVaziosCabecalho = Array.from(
            cabecalhoEl.querySelectorAll('.divPrincipalFicha')
        ).filter((el) => el !== fichaWrap && !el.textContent.trim() && !el.querySelector('img, input, select'));

        const perfil = Parsers.perfil(cabecalhoEl);
        if (perfil.dataExercicio) {
            Probatorio.salvarDataExercicio(perfil.matricula, perfil.dataExercicio);
        }
        NotificationCenter.sincronizarSubpagina(perfil);
        const iniciais = Utils.iniciais(perfil.nome);
        const emailM365 = M365Photo.extrairEmailUsuario();
        const cachedM365 = M365Photo.lerCache(emailM365);
        const fotoInicial = cachedM365 || perfil.fotoSrc;
        const avatarHtml = fotoInicial
            ? `<img src="${Utils.escapeHtml(fotoInicial)}" alt="${Utils.escapeHtml(perfil.nome)}" onerror="this.remove();">`
            : `<span>${Utils.escapeHtml(iniciais)}</span>`;

        const subPartesHtml = [];
        if (perfil.cargo) {
            subPartesHtml.push(`<span>${Utils.escapeHtml(perfil.cargo)}</span>`);
        }
        if (perfil.lotacao) {
            if (subPartesHtml.length > 0) {
                subPartesHtml.push('<span aria-hidden="true">·</span>');
            }
            subPartesHtml.push(
                `<button type="button" class="tc-slim-org-link" data-tc-open-org="${Utils.escapeHtml(perfil.lotacao)}" title="Ver hierarquia da unidade no SISORG">${Icons.orgTree} <span>${Utils.escapeHtml(perfil.lotacao)}</span></button>`
            );
        }
        const detalhesLinhaHtml = subPartesHtml.join(' ');

        const temDetalhes =
            (perfil.detalhes?.funcionais?.length || 0) + (perfil.detalhes?.pessoais?.length || 0) > 0;

        let recolhida = Storage.getBoolean(CONFIG.storageKeys.fichaSubpaginaRecolhida, true);

        // Oculta visualmente a ficha antiga da subpágina definitivamente (salvo se houver inputs interativos)
        if (!temControles) {
            fichaWrap.classList.add('tcemg-ficha-hidden');
            blocosVaziosCabecalho.forEach((el) => el.classList.add('tcemg-ficha-hidden'));
        } else {
            fichaWrap.classList.add('tcemg-keep-orig');
        }

        const slimEl = document.createElement('section');
        slimEl.id = SLIM_ID;
        slimEl.setAttribute('aria-label', 'Perfil do Servidor');
        slimEl.innerHTML = `
            <div class="tc-slim-top-row">
                <div class="tc-slim-left">
                    <div class="tc-slim-avatar ${cachedM365 ? 'is-m365' : ''}" id="tc-slim-avatar" aria-hidden="true">${avatarHtml}</div>
                    <div class="tc-slim-info">
                        <div class="tc-slim-top">
                            <span class="tc-slim-name">${Utils.escapeHtml(perfil.nome)}</span>
                            ${
                                perfil.matricula
                                    ? `<span class="tc-slim-mat">Matrícula ${Utils.escapeHtml(perfil.matricula)}</span>`
                                    : ''
                            }
                        </div>
                        ${
                            detalhesLinhaHtml
                                ? `<div class="tc-slim-sub">${detalhesLinhaHtml}</div>`
                                : ''
                        }
                    </div>
                </div>
                ${
                    temDetalhes
                        ? `<div class="tc-slim-actions">
                               <button type="button" class="tc-slim-btn" id="tc-slim-toggle-ficha" aria-expanded="${String(!recolhida)}">
                                   ${Icons.chevronDown}<span class="tc-toggle-label">${recolhida ? 'Ver dados completos' : 'Ocultar detalhes'}</span>
                               </button>
                           </div>`
                        : ''
                }
            </div>
            ${renderDetalhesPerfilHtml(perfil, {
                incluirSlotAniversario: false,
                colapsado: recolhida,
                drawerId: 'tc-slim-drawer'
            })}
        `;

        const aplicarEstadoSlim = () => {
            const drawer = slimEl.querySelector('#tc-slim-drawer');
            if (drawer) {
                drawer.classList.toggle('is-collapsed', recolhida);
                drawer.setAttribute('aria-hidden', String(recolhida));
            }
            const btnToggle = slimEl.querySelector('#tc-slim-toggle-ficha');
            if (btnToggle) {
                btnToggle.setAttribute('aria-expanded', String(!recolhida));
                const labelEl = btnToggle.querySelector('.tc-toggle-label');
                const texto = recolhida ? 'Ver dados completos' : 'Ocultar detalhes';
                if (labelEl) {
                    labelEl.textContent = texto;
                } else {
                    btnToggle.innerHTML = `${Icons.chevronDown}<span class="tc-toggle-label">${texto}</span>`;
                }
            }
        };

        slimEl.addEventListener('click', (event) => {
            if (event.target.closest('[data-tc-go-home]')) {
                voltarParaInicio();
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
            if (event.target.closest('#tc-slim-toggle-ficha')) {
                recolhida = !recolhida;
                Storage.set(CONFIG.storageKeys.fichaSubpaginaRecolhida, recolhida);
                aplicarEstadoSlim();
            }
        });

        fichaWrap.before(slimEl);
        aplicarEstadoSlim();
        M365Photo.enriquecerAvatar(
            slimEl.querySelector('#tc-slim-avatar'),
            perfil.nome
        );
    }

    function iniciarObservadorSlimSubpagina() {
        if (slimObserver || !document.documentElement) return;

        const sincronizarSubpaginaPosAjax = () => {
            if (slimReaplicando || ehPaginaLogin()) return;
            slimReaplicando = true;
            try {
                if (document.body) {
                    if (!document.body.classList.contains('tcemg-subpage-active')) {
                        document.body.classList.add('tcemg-subpage-active');
                    }
                    if (!document.body.classList.contains('tcemg-shell-active')) {
                        document.body.classList.add('tcemg-shell-active');
                    }
                    const recolhida = Storage.getBoolean(CONFIG.storageKeys.sidebarCollapsed, false);
                    if (document.body.classList.contains('tcemg-sidebar-collapsed') !== recolhida) {
                        PortalShell.aplicarEstadoDesktop(recolhida);
                    }
                }
                if (!document.getElementById(NAV_HOME_ID)) {
                    montarBotaoInicioHeader();
                }
                if (!document.getElementById(NAV_THEME_ID)) {
                    ThemeManager.montarBotaoBarraSuperior();
                }
                if (!document.getElementById(NAV_BELL_ID)) {
                    NotificationCenter.montarBotaoBarraSuperior({ temBotaoInicio: true });
                }
                if (CurriculumVitae.ehPaginaCurriculum()) {
                    if (!document.getElementById(CV_ROOT_ID)) {
                        CurriculumVitae.montar();
                    }
                } else {
                    const cab = document.getElementById('formulario:divCabecalho');
                    if (cab && cab.querySelector('.dadosFicha') && !cab.querySelector(`#${SLIM_ID}`)) {
                        montarPerfilSlimSubpagina();
                    }
                }
                PortalShell.tematizarBreadcrumb();
            } finally {
                slimReaplicando = false;
            }
        };

        // Observa documentElement para resistir até a PrimeFaces update="@form" e update="@all" (ViewRoot)
        slimObserver = new MutationObserver((mutations) => {
            if (slimReaplicando) return;
            const relevante = mutations.some((m) => {
                const t = m.target;
                if (!t) return false;
                if (t === document.body && m.type === 'attributes') {
                    return (
                        !document.body.classList.contains('tcemg-subpage-active') ||
                        !document.body.classList.contains('tcemg-shell-active')
                    );
                }
                if (t.nodeType === 1 && t.closest) {
                    if (
                        t.closest(`#${SLIM_ID}`) ||
                        t.closest(`#${FREQ_ANUAL_ID}`) ||
                        t.closest(`#${CV_ROOT_ID}`) ||
                        t.closest(`#${CV_MODAL_ID}`) ||
                        t.closest('#tcemg-cv-confirm') ||
                        t.closest(`#${NOTIF_CENTER_ID}`) ||
                        t.closest(`#${ORG_MODAL_ID}`)
                    ) {
                        return false;
                    }
                }
                return m.type === 'childList';
            });
            if (!relevante) return;

            // Executa sincronamente na microtask do MutationObserver (antes do navegador pintar o frame)
            sincronizarSubpaginaPosAjax();
        });

        slimObserver.observe(document.documentElement, {
            childList: true,
            subtree: true,
            attributes: true,
            attributeFilter: ['class']
        });
    }

