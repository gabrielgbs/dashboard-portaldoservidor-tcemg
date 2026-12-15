    /* =========================================================================
       12B. MODO LOGIN (TELA DE AUTENTICAÇÃO RESPONSIVA — DESKTOP + MOBILE)
       Preserva 100% <form>, <input>, autofill, PrimeFaces e reCAPTCHA
    ========================================================================= */

    function ehPaginaLogin() {
        if (document.body?.dataset?.tcemgMode === 'login') return true;
        if (document.body?.dataset?.tcemgMode === 'home' || document.body?.dataset?.tcemgMode === 'subpage') {
            return false;
        }
        return (
            Boolean(document.getElementById('j_spring_security_check')) ||
            Boolean(document.querySelector('.box_login')) ||
            /\/sightWebPortal\/(login\/|$)/i.test(window.location.pathname)
        );
    }

    function garantirMetaViewport() {
        if (document.querySelector('meta[name="viewport"]')) return;
        const meta = document.createElement('meta');
        meta.name = 'viewport';
        meta.content = 'width=device-width, initial-scale=1';
        document.head.appendChild(meta);
    }

    function aplicarEstiloLogin() {
        garantirMetaViewport();
        document.body.classList.add('tcemg-login-active');

        if (!document.getElementById(STYLE_LOGIN_ID)) {
            const style = document.createElement('style');
            style.id = STYLE_LOGIN_ID;
            style.textContent = `/*__CSS:login.css__*/`;
            document.head.appendChild(style);
        }

        // Ajusta apenas propriedades inline conflituosas diretamente nos elementos originais (preserva autofill/JSF/CAPTCHA)
        const inputUser = document.getElementById('j_username');
        const inputPass = document.getElementById('j_password');
        [inputUser, inputPass].forEach((input) => {
            if (!input) return;
            input.style.setProperty('width', '100%', 'important');
            input.style.setProperty('height', '44px', 'important');
            input.style.setProperty('font-size', '16px', 'important');
        });

        const btnEntrar = document.querySelector('.btn_entrar');
        if (btnEntrar) {
            btnEntrar.style.setProperty('height', '46px', 'important');
        }

        // Suaviza o aviso legado de navegadores (IE8 / Chrome 21) sem removê-lo do DOM
        document.querySelectorAll('body > div').forEach((div) => {
            const texto = div.textContent || '';
            if (/Internet Explorer|Google Chrome\s*\(vers[ãa]o/i.test(texto)) {
                div.classList.add('tcemg-login-browser-note');
            }
        });

        // Rodapé clicável discreto exibindo a versão atual antes mesmo do login
        if (!document.getElementById('tcemg-login-footer')) {
            const footerEl = document.createElement('div');
            footerEl.id = 'tcemg-login-footer';
            footerEl.className = 'tcemg-login-footer';
            footerEl.innerHTML = `
                <a href="${CHANGELOG_URL}" target="_blank" rel="noopener noreferrer" title="Ver novidades e histórico de versões (Changelog)">
                    <span>Dashboard Portal do Servidor TCEMG · v${Utils.escapeHtml(obterVersaoExibida())}</span>${Icons.external}
                </a>
            `;
            const boxPrincipal = document.querySelector('.box_principal');
            if (boxPrincipal) {
                boxPrincipal.after(footerEl);
            } else {
                document.body.appendChild(footerEl);
            }
            ThemeManager.montarBotaoLogin(footerEl);
        }
    }

