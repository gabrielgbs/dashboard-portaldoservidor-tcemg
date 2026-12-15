    /* =========================================================================
       1A-0. GERENCIADOR DE TEMAS & ESQUEMAS DE CORES (CLARO / ESCURO / AUTO)
       5 esquemas calibrados (WCAG AA+ / AAA): Institucional, Oceano, Esmeralda,
       Grafite e Alto Contraste (Okabe-Ito: Laranja Terracota + detalhes em Azul).
       Injetado já em document_start para zero flash branco no modo escuro.
    ========================================================================= */

    const ThemeManager = {
        SCHEMES: [
            {
                id: 'institucional',
                nome: 'Institucional',
                subtitulo: 'Padrão bordô TCE-MG',
                swatches: ['#9A1E1E', '#F4F6F9']
            },
            {
                id: 'oceano',
                nome: 'Oceano',
                subtitulo: 'Azul corporativo sereno',
                swatches: ['#1D4ED8', '#EFF6FF']
            },
            {
                id: 'esmeralda',
                nome: 'Esmeralda',
                subtitulo: 'Verde-petróleo suave',
                swatches: ['#0F766E', '#F0FDFA']
            },
            {
                id: 'grafite',
                nome: 'Grafite',
                subtitulo: 'Neutro minimalista',
                swatches: ['#334155', '#E2E8F0']
            },
            {
                id: 'alto-contraste',
                nome: 'Alto Contraste',
                subtitulo: 'Cores de alta distinção · WCAG AAA',
                swatches: ['#A83200', '#005B8F']
            }
        ],
        MODES: [
            { id: 'light', label: 'Claro' },
            { id: 'dark', label: 'Escuro' },
            { id: 'auto', label: 'Auto' }
        ],
        scheme: 'institucional',
        modePref: 'light',
        aberto: false,
        anchorEl: null,
        panelEl: null,
        eventosGlobaisBound: false,
        mediaBound: false,

        PALETTE_SVG:
            '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="pointer-events:none;display:block;"><circle cx="13.5" cy="6.5" r=".6" fill="currentColor"/><circle cx="17.5" cy="10.5" r=".6" fill="currentColor"/><circle cx="8.5" cy="7.5" r=".6" fill="currentColor"/><circle cx="6.5" cy="12.5" r=".6" fill="currentColor"/><path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.926 0 1.648-.746 1.648-1.688 0-.437-.18-.835-.437-1.125-.29-.289-.438-.652-.438-1.125a1.64 1.64 0 0 1 1.668-1.668h1.996c3.051 0 5.555-2.503 5.555-5.554C21.965 6.012 17.461 2 12 2z"/></svg>',

        validarScheme(id) {
            return ThemeManager.SCHEMES.some((s) => s.id === id) ? id : 'institucional';
        },

        validarMode(id) {
            return id === 'light' || id === 'dark' || id === 'auto' ? id : 'light';
        },

        lerPreferencias() {
            let scheme = 'institucional';
            let mode = 'light';
            try {
                scheme = ThemeManager.validarScheme(
                    window.localStorage.getItem(THEME_STORAGE_SCHEME_KEY)
                );
                mode = ThemeManager.validarMode(
                    window.localStorage.getItem(THEME_STORAGE_MODE_KEY)
                );
            } catch (_) {
                // Ignora indisponibilidade de storage
            }

            // Permite override por querystring apenas em previews locais (file:/preview*.html)
            try {
                if (
                    window.location.protocol === 'file:' ||
                    /preview[^/]*\.html$/i.test(window.location.pathname || '')
                ) {
                    const params = new URLSearchParams(window.location.search || '');
                    if (params.get('tcTheme')) {
                        scheme = ThemeManager.validarScheme(params.get('tcTheme'));
                    }
                    if (params.get('tcMode')) {
                        mode = ThemeManager.validarMode(params.get('tcMode'));
                    }
                }
            } catch (_) {
                // Ignora erro de URL
            }

            ThemeManager.scheme = scheme;
            ThemeManager.modePref = mode;
        },

        resolverModoEfetivo(modePref) {
            if (modePref === 'dark') return 'dark';
            if (modePref === 'auto') {
                try {
                    if (
                        typeof window.matchMedia === 'function' &&
                        window.matchMedia('(prefers-color-scheme: dark)').matches
                    ) {
                        return 'dark';
                    }
                } catch (_) {
                    // Fallback para claro
                }
            }
            return 'light';
        },

        aplicarAtributos() {
            const root = document.documentElement;
            if (!root) return;
            const efetivo = ThemeManager.resolverModoEfetivo(ThemeManager.modePref);
            root.setAttribute('data-tc-theme', ThemeManager.scheme);
            root.setAttribute('data-tc-mode', efetivo);
        },

        definir(novoScheme, novoMode) {
            if (novoScheme) {
                ThemeManager.scheme = ThemeManager.validarScheme(novoScheme);
                try {
                    window.localStorage.setItem(THEME_STORAGE_SCHEME_KEY, ThemeManager.scheme);
                } catch (_) {
                    // Ignora indisponibilidade
                }
            }
            if (novoMode) {
                ThemeManager.modePref = ThemeManager.validarMode(novoMode);
                try {
                    window.localStorage.setItem(THEME_STORAGE_MODE_KEY, ThemeManager.modePref);
                } catch (_) {
                    // Ignora indisponibilidade
                }
            }
            ThemeManager.aplicarAtributos();
            if (ThemeManager.aberto) {
                ThemeManager.renderizarPainel();
            }
        },

        injetarEstilos() {
            if (document.getElementById(STYLE_THEME_ID)) return;
            const root = document.documentElement;
            if (!root) return;

            const style = document.createElement('style');
            style.id = STYLE_THEME_ID;
            style.textContent = `/*__CSS:themes.css__*/`;
            (document.head || root).appendChild(style);
        },

        vincularMediaQuery() {
            if (ThemeManager.mediaBound || typeof window.matchMedia !== 'function') return;
            ThemeManager.mediaBound = true;
            try {
                const mq = window.matchMedia('(prefers-color-scheme: dark)');
                const onChange = () => {
                    if (ThemeManager.modePref === 'auto') {
                        ThemeManager.aplicarAtributos();
                    }
                };
                if (typeof mq.addEventListener === 'function') {
                    mq.addEventListener('change', onChange);
                } else if (typeof mq.addListener === 'function') {
                    mq.addListener(onChange);
                }
            } catch (_) {
                // Ignora indisponibilidade
            }
        },

        iniciarPrecoce() {
            ThemeManager.lerPreferencias();
            ThemeManager.aplicarAtributos();
            ThemeManager.injetarEstilos();
            ThemeManager.vincularMediaQuery();
        },

        garantirPainelDom() {
            if (ThemeManager.panelEl && document.body?.contains(ThemeManager.panelEl)) {
                return ThemeManager.panelEl;
            }
            const el = document.createElement('div');
            el.id = THEME_POPOVER_ID;
            el.setAttribute('role', 'dialog');
            el.setAttribute('aria-label', 'Aparência e esquema de cores');
            document.body.appendChild(el);
            ThemeManager.panelEl = el;

            el.addEventListener('click', (event) => {
                event.stopPropagation();
                const btnMode = event.target.closest('[data-tc-set-mode]');
                if (btnMode) {
                    ThemeManager.definir(null, btnMode.getAttribute('data-tc-set-mode'));
                    return;
                }
                const btnScheme = event.target.closest('[data-tc-set-theme]');
                if (btnScheme) {
                    ThemeManager.definir(btnScheme.getAttribute('data-tc-set-theme'), null);
                }
            });

            if (!ThemeManager.eventosGlobaisBound) {
                ThemeManager.eventosGlobaisBound = true;
                document.addEventListener('click', (event) => {
                    if (!ThemeManager.aberto) return;
                    if (
                        !event.target.closest(`#${THEME_POPOVER_ID}`) &&
                        !event.target.closest(`#${NAV_THEME_ID}`) &&
                        !event.target.closest('#tcemg-login-theme-btn')
                    ) {
                        ThemeManager.fechar();
                    }
                });
                document.addEventListener('keydown', (event) => {
                    if (event.key === 'Escape' && ThemeManager.aberto) {
                        ThemeManager.fechar();
                    }
                });
                window.addEventListener('resize', () => {
                    if (ThemeManager.aberto) ThemeManager.posicionarPainel();
                });
            }

            return el;
        },

        posicionarPainel() {
            const el = ThemeManager.panelEl;
            const anchor = ThemeManager.anchorEl;
            if (!el || !anchor) return;

            const rect = anchor.getBoundingClientRect();
            const panelW = Math.min(290, window.innerWidth - 24);
            const panelH = el.offsetHeight || 340;

            let left = rect.right - panelW;
            if (left < 12) left = rect.left;
            if (left + panelW > window.innerWidth - 12) {
                left = window.innerWidth - panelW - 12;
            }
            if (left < 12) left = 12;

            // Se estiver perto do rodapé (ex.: tela de Login), abre para cima
            let top = rect.bottom + 8;
            if (top + panelH > window.innerHeight - 12 && rect.top - panelH - 8 >= 12) {
                top = rect.top - panelH - 8;
            } else if (top + panelH > window.innerHeight - 12) {
                top = Math.max(12, window.innerHeight - panelH - 12);
            }

            el.style.left = `${Math.round(left)}px`;
            el.style.top = `${Math.round(top)}px`;
        },

        renderizarPainel() {
            const el = ThemeManager.garantirPainelDom();
            el.classList.toggle('is-open', ThemeManager.aberto);
            if (!ThemeManager.aberto) return;

            const modesHtml = ThemeManager.MODES.map((m) => {
                const icon = m.id === 'light' ? '☀' : m.id === 'dark' ? '☾' : '◐';
                return `
                    <button type="button" class="tc-tp-mode-btn ${ThemeManager.modePref === m.id ? 'is-active' : ''}" data-tc-set-mode="${m.id}" aria-pressed="${String(ThemeManager.modePref === m.id)}">
                        <span aria-hidden="true">${icon}</span><span>${m.label}</span>
                    </button>
                `;
            }).join('');

            const schemesHtml = ThemeManager.SCHEMES.map((s) => {
                const active = ThemeManager.scheme === s.id;
                return `
                    <button type="button" class="tc-tp-item ${active ? 'is-active' : ''}" data-tc-set-theme="${s.id}" aria-pressed="${String(active)}">
                        <span class="tc-tp-swatch" aria-hidden="true">
                            <i style="background:${s.swatches[0]};"></i>
                            <i style="background:${s.swatches[1]};"></i>
                        </span>
                        <span class="tc-tp-info">
                            <span class="tc-tp-name">${s.nome}</span>
                            <span class="tc-tp-sub">${s.subtitulo}</span>
                        </span>
                        <span class="tc-tp-check" aria-hidden="true">${active ? '✓' : ''}</span>
                    </button>
                `;
            }).join('');

            el.innerHTML = `
                <div class="tc-tp-head">
                    <span class="tc-tp-title">Modo de exibição</span>
                </div>
                <div class="tc-tp-modes" role="group" aria-label="Modo claro ou escuro">${modesHtml}</div>
                <div class="tc-tp-head">
                    <span class="tc-tp-title">Esquema de cores</span>
                </div>
                <div class="tc-tp-list" role="group" aria-label="Esquema de cores">${schemesHtml}</div>
            `;

            ThemeManager.posicionarPainel();
        },

        alternar(anchorEl) {
            if (ThemeManager.aberto && ThemeManager.anchorEl === anchorEl) {
                ThemeManager.fechar();
                return;
            }
            if (typeof NotificationCenter !== 'undefined' && NotificationCenter.aberto) {
                NotificationCenter.fechar();
            }
            ThemeManager.anchorEl = anchorEl;
            ThemeManager.aberto = true;
            ThemeManager.renderizarPainel();
            if (anchorEl) anchorEl.setAttribute('aria-expanded', 'true');
        },

        fechar() {
            ThemeManager.aberto = false;
            if (ThemeManager.panelEl) {
                ThemeManager.panelEl.classList.remove('is-open');
            }
            [
                document.getElementById(NAV_THEME_ID),
                document.getElementById('tcemg-login-theme-btn')
            ].forEach((b) => {
                if (b) b.setAttribute('aria-expanded', 'false');
            });
        },

        montarBotaoBarraSuperior() {
            const headerInner =
                document.querySelector('.page-header.navbar .page-header-inner') ||
                document.querySelector('.page-header.navbar') ||
                document.querySelector('.portal-header');
            if (!headerInner || document.getElementById(NAV_THEME_ID)) return;

            const btn = document.createElement('button');
            btn.type = 'button';
            btn.id = NAV_THEME_ID;
            btn.title = 'Aparência e esquema de cores';
            btn.setAttribute('aria-label', 'Alterar aparência e esquema de cores');
            btn.setAttribute('aria-expanded', 'false');
            btn.innerHTML = ThemeManager.PALETTE_SVG;
            btn.addEventListener('click', (event) => {
                event.stopPropagation();
                ThemeManager.alternar(btn);
            });
            headerInner.appendChild(btn);
        },

        montarBotaoLogin(footerEl) {
            if (!footerEl || document.getElementById('tcemg-login-theme-btn')) return;
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.id = 'tcemg-login-theme-btn';
            btn.className = 'tcemg-login-theme-btn';
            btn.title = 'Alterar aparência e esquema de cores';
            btn.setAttribute('aria-label', 'Alterar aparência e esquema de cores');
            btn.setAttribute('aria-expanded', 'false');
            btn.innerHTML = `${ThemeManager.PALETTE_SVG}<span>Aparência</span>`;
            btn.addEventListener('click', (event) => {
                event.stopPropagation();
                ThemeManager.alternar(btn);
            });
            footerEl.appendChild(btn);
        }
    };

    ThemeManager.iniciarPrecoce();

