    /* =========================================================================
       1A. ANTI-FOUC PRECOCE (FRAME 0 em document_start — Opção A Cirúrgica)
       Aplica shell moderno (barra vermelha, sidebar branca, fundo #F4F6F9 e
       centralização) antes do 1º pixel ser pintado e oculta apenas os blocos
       legados que serão substituídos até o DOMContentLoaded (fail-safe 1,8s).
    ========================================================================= */

    const AntiFouc = {
        failSafeId: null,

        iniciar() {
            if (window !== window.top) return;
            const root = document.documentElement;
            if (!root || document.getElementById(STYLE_EARLY_ID)) return;

            const path = window.location.pathname || '';
            const ehLoginUrl =
                /\/sightWebPortal\/(login\/|login\b|$)/i.test(path) ||
                /preview-login\.html$/i.test(path);
            const ehHomeUrl =
                path.includes('paginaPrincipalPortal.jsf') ||
                /\/preview\.html$/i.test(path);
            const ehFreqAnualUrl =
                path.includes('pesquisarFrequenciaAnual.jsf') ||
                /preview-frequencia-anual\.html$/i.test(path);

            root.classList.add('tcemg-booting');
            try {
                if (window.localStorage.getItem('tcemg_dash_sidebar_collapsed_v1') === 'true') {
                    root.classList.add('tcemg-sidebar-collapsed');
                }
            } catch (_) {
                // Ignora indisponibilidade de storage
            }
            if (ehLoginUrl) {
                root.classList.add('tcemg-early-login');
            } else if (ehHomeUrl) {
                root.classList.add('tcemg-early-home');
            } else {
                root.classList.add('tcemg-early-subpage');
                if (ehFreqAnualUrl) {
                    root.classList.add('tcemg-freq-anual-page');
                }
            }

            const style = document.createElement('style');
            style.id = STYLE_EARLY_ID;
            style.textContent = `/*__CSS:early-antifouc.css__*/`;

            (document.head || root).appendChild(style);

            // Trava de segurança (fail-safe): nunca deixa nada oculto mesmo em erro inesperado
            AntiFouc.failSafeId = setTimeout(() => {
                AntiFouc.concluir();
            }, 1800);
        },

        reordenarEstilosNoHead() {
            const head = document.head;
            if (!head) return;
            const ids = [
                STYLE_NAVBAR_ID,
                STYLE_SHELL_ID,
                STYLE_GLOBAL_ID,
                STYLE_NOTIF_CENTER_ID,
                STYLE_ORG_MODAL_ID,
                STYLE_FREQ_ANUAL_ID,
                STYLE_CV_ID,
                STYLE_ID,
                STYLE_LOGIN_ID,
                STYLE_THEME_ID
            ];
            ids.forEach((id) => {
                const el = document.getElementById(id);
                if (el && el.parentNode) {
                    head.appendChild(el);
                }
            });
        },

        concluir({ ehLogin = false } = {}) {
            if (AntiFouc.failSafeId) {
                clearTimeout(AntiFouc.failSafeId);
                AntiFouc.failSafeId = null;
            }
            const root = document.documentElement;
            if (!root) return;

            if (ehLogin) {
                root.classList.remove('tcemg-early-home', 'tcemg-early-subpage', 'tcemg-freq-anual-page');
                const early = document.getElementById(STYLE_EARLY_ID);
                if (early) early.remove();
            } else {
                root.classList.remove('tcemg-early-login');
            }

            if (typeof requestAnimationFrame === 'function') {
                requestAnimationFrame(() => {
                    root.classList.remove('tcemg-booting');
                });
            } else {
                root.classList.remove('tcemg-booting');
            }
        }
    };

    if (document.readyState === 'loading') {
        AntiFouc.iniciar();
    }

