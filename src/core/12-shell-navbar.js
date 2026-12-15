    /* =========================================================================
       7D-BIS. BARRA SUPERIOR UNIFICADA (FLEXBOX RESPONSIVO — HOME & SUBPÁGINAS)
       Assume controle completo da .page-header-inner para eliminar conflitos
       de float/posição fixa do Metronic e estilo.css em telas médias/pequenas.
       Ordem:
       - Desktop (>= 992px): [Logo DGP] [Início (subpág.)] ... [Sino] [Perfil]
       - Tablet/Mobile (<= 991px): [☰] [🏠 (subpág.)]  [Logo DGP]  [Sino] [Perfil]
    ========================================================================= */

    const NavbarTop = {
        injetarEstilos() {
            if (document.getElementById(STYLE_NAVBAR_ID)) return;
            const style = document.createElement('style');
            style.id = STYLE_NAVBAR_ID;
            style.textContent = `/*__CSS:navbar.css__*/`;
            document.head.appendChild(style);
        },

        preparar() {
            NavbarTop.injetarEstilos();
            PortalShell.aplicar();
            const toggler = document.querySelector('.page-header.navbar .menu-toggler.responsive-toggler');
            if (toggler && !toggler.dataset.tcHamburgerReady) {
                toggler.dataset.tcHamburgerReady = '1';
                toggler.setAttribute('aria-label', 'Abrir menu');
                toggler.setAttribute('title', 'Menu');
                toggler.innerHTML = Icons.menu;
            }
            PortalShell.montarToggleDesktop();
            ThemeManager.montarBotaoBarraSuperior();
        }
    };

    /* =========================================================================
       7D-TER. SHELL MODERNO DO PORTAL (CENTRALIZAÇÃO + FUNDO SUAVE + SIDEBAR BRANCA)
       Aplicado na Home e em todas as subpáginas (desktop, tablet e mobile),
       sem alterar o DOM nativo do Metronic/JSF nem o comportamento mobile do ☰.
    ========================================================================= */

    const PortalShell = {
        aplicar() {
            if (document.body) {
                document.body.classList.add('tcemg-shell-active');
            }
            if (document.getElementById(STYLE_SHELL_ID)) return;

            const style = document.createElement('style');
            style.id = STYLE_SHELL_ID;
            style.textContent = `/*__CSS:shell.css__*/`;
            document.head.appendChild(style);
            PortalShell.vincularDrawerMobile();
            PortalShell.tematizarTitulosSidebar();
            PortalShell.tematizarBreadcrumb();
            if (document.readyState !== 'complete') {
                window.addEventListener(
                    'load',
                    () => {
                        PortalShell.tematizarTitulosSidebar();
                        PortalShell.tematizarBreadcrumb();
                    },
                    { once: true }
                );
            }
        },

        tematizarBreadcrumb() {
            const bars = document.querySelectorAll('.page-bar');
            if (!bars.length) return;

            bars.forEach((bar) => {
                bar.querySelectorAll('a, span, font, label, b, strong, li, td, p, div').forEach((el) => {
                    const inlineColor = ((el.style && el.style.getPropertyValue('color')) || '').trim();
                    if (inlineColor.startsWith('var(--tc-')) return;

                    const isLink = el.tagName === 'A' || Boolean(el.closest('a'));
                    const hasColorAttr = el.hasAttribute('color');

                    if (isLink) {
                        el.setAttribute('data-tc-bc-accent', '1');
                        el.style.setProperty('color', 'var(--tc-brand-text)', 'important');
                        if (hasColorAttr) el.removeAttribute('color');
                        return;
                    }

                    // Container externo que envolve links e texto final (ex.: <span><a>Meus Dados</a> > ... > Página</span>)
                    if (el.querySelector('a')) {
                        if (inlineColor || hasColorAttr) {
                            el.style.setProperty('color', 'var(--tc-text-secondary)', 'important');
                            if (hasColorAttr) el.removeAttribute('color');
                        }
                        return;
                    }

                    // Segmento intermediário sem link (ex.: <span style="color:#D67F00">Dados Cadastrais</span>)
                    const cs = window.getComputedStyle(el);
                    const m = (cs.color || '').match(/rgba?\(\s*(\d+),\s*(\d+),\s*(\d+)/);
                    const r = m ? Number(m[1]) : 0;
                    const g = m ? Number(m[2]) : 0;
                    const b = m ? Number(m[3]) : 0;
                    const ehCorDestaqueLegada =
                        Boolean(m) &&
                        r > 110 &&
                        r - b > 55 &&
                        Math.max(r, g, b) - Math.min(r, g, b) > 45;

                    if (ehCorDestaqueLegada || el.getAttribute('data-tc-bc-accent') === '1') {
                        el.setAttribute('data-tc-bc-accent', '1');
                        el.style.setProperty('color', 'var(--tc-brand-text)', 'important');
                        if (hasColorAttr) el.removeAttribute('color');
                    } else if (inlineColor || hasColorAttr) {
                        el.style.setProperty('color', 'var(--tc-text-secondary)', 'important');
                        if (hasColorAttr) el.removeAttribute('color');
                    }
                });
            });
        },

        tematizarTitulosSidebar() {
            const sidebar =
                document.querySelector('.page-sidebar-menu') ||
                document.querySelector('.page-sidebar');
            if (!sidebar) return;

            // Identifica cabeçalhos de seção da sidebar (ex.: USUÁRIO DE REDE, DADOS CADASTRAIS, SERVIDOR)
            // mesmo quando estilizados por ID ou inline no tema legado, vinculando à variável reativa --tc-brand-text
            sidebar.querySelectorAll('li, h1, h2, h3, h4, h5, h6, span, strong, b, label, p, div, font').forEach((el) => {
                if (el.closest('a') || el.querySelector('a, ul, li')) return;
                const txt = (el.textContent || '').trim();
                if (!txt || txt.length > 48) return;
                const cs = window.getComputedStyle(el);
                const m = (cs.color || '').match(/rgba?\(\s*(\d+),\s*(\d+),\s*(\d+)/);
                const ehVermelhoLegado =
                    Boolean(m) &&
                    Number(m[1]) > 110 &&
                    Number(m[1]) > Number(m[2]) * 1.45 &&
                    Number(m[1]) > Number(m[3]) * 1.45;
                const ehHeading =
                    Boolean(el.closest('li.heading')) ||
                    /^H[1-6]$/.test(el.tagName) ||
                    ehVermelhoLegado ||
                    (!el.children.length && el.tagName !== 'I' && cs.textTransform === 'uppercase');
                if (ehHeading) {
                    el.style.setProperty('color', 'var(--tc-brand-text)', 'important');
                }
            });
        },

        vincularDrawerMobile() {
            if (!document.body || document.body.dataset.tcDrawerBound === '1') return;
            const sidebar =
                document.querySelector('.page-sidebar.navbar-collapse') ||
                document.querySelector('.portal-sidebar');
            if (!sidebar) return;

            document.body.dataset.tcDrawerBound = '1';

            let backdrop = document.getElementById('tcemg-sidebar-backdrop');
            if (!backdrop) {
                backdrop = document.createElement('div');
                backdrop.id = 'tcemg-sidebar-backdrop';
                backdrop.setAttribute('aria-hidden', 'true');
                document.body.appendChild(backdrop);
            }

            const definirAberto = (aberto) => {
                const deveAbrir = Boolean(aberto) && window.innerWidth <= 991;
                sidebar.classList.remove('collapsing');
                sidebar.style.height = '';
                sidebar.classList.toggle('in', deveAbrir);
                document.body.classList.toggle('tcemg-sidebar-open', deveAbrir);
                const toggler = document.querySelector('.page-header.navbar .menu-toggler.responsive-toggler');
                if (toggler) {
                    toggler.setAttribute('aria-expanded', String(deveAbrir));
                }
            };

            // Intercepta o clique do botão ☰ no modo <= 991px para resposta imediata (sem atraso do collapse legado)
            document.addEventListener(
                'click',
                (event) => {
                    const toggler = event.target.closest('.page-header.navbar .menu-toggler.responsive-toggler');
                    if (!toggler || window.innerWidth > 991) return;
                    event.preventDefault();
                    event.stopImmediatePropagation();
                    const jaAberto = sidebar.classList.contains('in');
                    definirAberto(!jaAberto);
                },
                true
            );

            backdrop.addEventListener('click', () => definirAberto(false));

            document.addEventListener('keydown', (event) => {
                if (event.key === 'Escape' && document.body.classList.contains('tcemg-sidebar-open')) {
                    definirAberto(false);
                }
            });

            window.addEventListener('resize', () => {
                if (window.innerWidth > 991 && document.body.classList.contains('tcemg-sidebar-open')) {
                    definirAberto(false);
                }
            });
        },

        aplicarEstadoDesktop(recolhida) {
            const collapsed = Boolean(recolhida);
            document.documentElement?.classList.toggle('tcemg-sidebar-collapsed', collapsed);
            document.body?.classList.toggle('tcemg-sidebar-collapsed', collapsed);
            const btn = document.getElementById(NAV_SIDEBAR_TOGGLE_ID);
            if (btn) {
                btn.setAttribute('aria-expanded', String(!collapsed));
                btn.setAttribute('aria-label', collapsed ? 'Exibir menu lateral' : 'Recolher menu lateral');
                btn.title = collapsed ? 'Exibir menu lateral' : 'Recolher menu lateral';
            }
        },

        montarToggleDesktop() {
            const temSidebar = Boolean(
                document.querySelector('.page-sidebar-wrapper') ||
                document.querySelector('.portal-sidebar')
            );
            if (!temSidebar) return;

            const recolhidaInicial = Storage.getBoolean(CONFIG.storageKeys.sidebarCollapsed, false);
            PortalShell.aplicarEstadoDesktop(recolhidaInicial);

            const headerInner =
                document.querySelector('.page-header.navbar .page-header-inner') ||
                document.querySelector('.page-header.navbar');
            if (!headerInner || document.getElementById(NAV_SIDEBAR_TOGGLE_ID)) return;

            const btn = document.createElement('button');
            btn.type = 'button';
            btn.id = NAV_SIDEBAR_TOGGLE_ID;
            btn.innerHTML = Icons.menu;
            btn.addEventListener('click', () => {
                const proximo = !document.body.classList.contains('tcemg-sidebar-collapsed');
                Storage.set(CONFIG.storageKeys.sidebarCollapsed, proximo);
                PortalShell.aplicarEstadoDesktop(proximo);
            });
            headerInner.appendChild(btn);
            PortalShell.aplicarEstadoDesktop(recolhidaInicial);
        }
    };

