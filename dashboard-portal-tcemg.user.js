// ==UserScript==
// @name         Dashboard Portal do Servidor TCEMG
// @namespace    tcemg.portalservidor.dashboard
// @version      1.18.2
// @description  Dashboard inteligente, login responsivo, foto do Microsoft 365, notificações desktop, navegação rápida e perfil slim para o Portal do Servidor TCEMG.
// @match        https://portalservidor.tce.mg.gov.br/sightWebPortal/*
// @grant        GM_notification
// @grant        GM_xmlhttpRequest
// @grant        window.focus
// @connect      tcemggovbr-my.sharepoint.com
// @connect      tcemggovbr.sharepoint.com
// @connect      sisorg.tce.mg.gov.br
// @connect      raw.githubusercontent.com
// @updateURL    https://raw.githubusercontent.com/gabrielgbs/dashboard-portaldoservidor-tcemg/main/dashboard-portal-tcemg.user.js
// @downloadURL  https://raw.githubusercontent.com/gabrielgbs/dashboard-portaldoservidor-tcemg/main/dashboard-portal-tcemg.user.js
// @run-at       document-start
// @noframes
// ==/UserScript==

(function () {
    'use strict';

    /* =========================================================================
       1. CONFIGURAÇÃO & CONTRATOS DO PORTAL
       (Separado da UI para facilitar futura migração para extensão Chromium)
    ========================================================================= */

    const ROOT_ID = 'tcemg-dash-root';
    const APP_VERSION = '1.18.2';
    const CHANGELOG_URL = 'https://github.com/gabrielgbs/dashboard-portaldoservidor-tcemg/blob/main/CHANGELOG.md';
    const SLIM_ID = 'tcemg-slim-root';
    const NAV_HOME_ID = 'tcemg-nav-home';
    const NAV_SIDEBAR_TOGGLE_ID = 'tcemg-nav-sidebar-toggle';
    const NAV_THEME_ID = 'tcemg-nav-theme';
    const THEME_POPOVER_ID = 'tcemg-theme-popover';
    const NAV_BELL_ID = 'tcemg-nav-bell';
    const NOTIF_CENTER_ID = 'tcemg-notif-center';
    const ORG_MODAL_ID = 'tcemg-org-modal';
    const FREQ_ANUAL_ID = 'tcemg-freq-anual-root';
    const CV_ROOT_ID = 'tcemg-cv-root';
    const CV_MODAL_ID = 'tcemg-cv-modal';
    const STYLE_GLOBAL_ID = 'tcemg-global-styles';
    const STYLE_NAVBAR_ID = 'tcemg-navbar-styles';
    const STYLE_SHELL_ID = 'tcemg-shell-styles';
    const STYLE_EARLY_ID = 'tcemg-early-styles';
    const STYLE_THEME_ID = 'tcemg-theme-styles';
    const STYLE_LOGIN_ID = 'tcemg-login-styles';
    const STYLE_NOTIF_CENTER_ID = 'tcemg-notif-center-styles';
    const STYLE_ORG_MODAL_ID = 'tcemg-org-modal-styles';
    const STYLE_FREQ_ANUAL_ID = 'tcemg-freq-anual-styles';
    const STYLE_CV_ID = 'tcemg-cv-styles';
    const STYLE_ID = 'tcemg-dash-styles';
    const THEME_STORAGE_SCHEME_KEY = 'tcemg_dash_theme_scheme_v1';
    const THEME_STORAGE_MODE_KEY = 'tcemg_dash_theme_mode_v1';

    if (
        document.getElementById(ROOT_ID) ||
        document.getElementById(SLIM_ID) ||
        document.getElementById(STYLE_LOGIN_ID) ||
        document.documentElement?.dataset?.tcemgInitialized === '1'
    ) {
        return;
    }
    if (document.documentElement) {
        document.documentElement.dataset.tcemgInitialized = '1';
    }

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
            style.textContent = `
/* --- 1. Tokens globais padrão (Institucional · Modo Claro) --- */
:root,
html[data-tc-theme="institucional"][data-tc-mode="light"] {
    color-scheme: light;
    --tc-brand: #9A1E1E;
    --tc-brand-dark: #7A1515;
    --tc-brand-soft: #FDF2F2;
    --tc-brand-border: #F5C2C2;
    --tc-brand-text: #9A1E1E;
    --tc-btn-text: #FFFFFF;
    --tc-nav-bg: linear-gradient(125deg, #8F1B1B 0%, #9E2121 62%, #6E1010 62.2%, #590B0B 100%);
    --tc-canvas: #F4F6F9;
    --tc-bg: #F6F7F9;
    --tc-surface: #FFFFFF;
    --tc-surface-alt: #F8FAFC;
    --tc-surface-muted: #F1F5F9;
    --tc-border: #E5E7EB;
    --tc-border-strong: #D1D5DB;
    --tc-border-w: 1px;
    --tc-text: #111827;
    --tc-text-secondary: #4B5563;
    --tc-text-muted: #6B7280;
    --tc-success: #15803D;
    --tc-success-bg: #ECFDF5;
    --tc-success-border: #A7F3D0;
    --tc-warning: #B45309;
    --tc-warning-bg: #FFFBEB;
    --tc-warning-border: #FCD34D;
    --tc-danger: #DC2626;
    --tc-danger-bg: #FEF2F2;
    --tc-danger-border: #FCA5A5;
    --tc-info: #1D4ED8;
    --tc-info-bg: #EFF6FF;
    --tc-info-border: #BFDBFE;
    --tc-sidebar-bg: #FFFFFF;
    --tc-sidebar-hover: #F4F6F9;
    --tc-sidebar-active-bg: #FDF2F2;
    --tc-sidebar-active-text: #9A1E1E;
    --tc-wk-bg: #EEF2F6;
    --tc-wk-text: #475569;
    --tc-radius: 12px;
    --tc-shadow: 0 1px 2px rgba(15, 23, 42, 0.04), 0 6px 18px rgba(15, 23, 42, 0.04);
}

/* --- 1B. Institucional · Modo Escuro --- */
html[data-tc-theme="institucional"][data-tc-mode="dark"] {
    color-scheme: dark;
    --tc-brand: #C53030;
    --tc-brand-dark: #DC3C3C;
    --tc-brand-soft: rgba(224, 82, 82, 0.14);
    --tc-brand-border: rgba(248, 113, 113, 0.34);
    --tc-brand-text: #F87171;
    --tc-btn-text: #FFFFFF;
    --tc-nav-bg: linear-gradient(125deg, #5C1111 0%, #6E1616 62%, #470B0B 62.2%, #360808 100%);
    --tc-canvas: #0D1117;
    --tc-bg: #161B22;
    --tc-surface: #161B22;
    --tc-surface-alt: #1C232D;
    --tc-surface-muted: #212936;
    --tc-border: rgba(240, 246, 252, 0.11);
    --tc-border-strong: rgba(240, 246, 252, 0.22);
    --tc-text: #F0F6FC;
    --tc-text-secondary: #C9D1D9;
    --tc-text-muted: #8B949E;
    --tc-success: #4ADE80;
    --tc-success-bg: rgba(74, 222, 128, 0.13);
    --tc-success-border: rgba(74, 222, 128, 0.30);
    --tc-warning: #FBBF24;
    --tc-warning-bg: rgba(251, 191, 36, 0.12);
    --tc-warning-border: rgba(251, 191, 36, 0.32);
    --tc-danger: #F87171;
    --tc-danger-bg: rgba(248, 113, 113, 0.14);
    --tc-danger-border: rgba(248, 113, 113, 0.34);
    --tc-info: #60A5FA;
    --tc-info-bg: rgba(96, 165, 250, 0.14);
    --tc-info-border: rgba(96, 165, 250, 0.32);
    --tc-sidebar-bg: #11161D;
    --tc-sidebar-hover: rgba(255, 255, 255, 0.06);
    --tc-sidebar-active-bg: rgba(224, 82, 82, 0.18);
    --tc-sidebar-active-text: #FCA5A5;
    --tc-wk-bg: #1F2937;
    --tc-wk-text: #94A3B8;
    --tc-shadow: 0 2px 12px rgba(0, 0, 0, 0.36);
}

/* --- 2. Oceano (Azul Corporativo) · Claro & Escuro --- */
html[data-tc-theme="oceano"][data-tc-mode="light"] {
    color-scheme: light;
    --tc-brand: #1D4ED8;
    --tc-brand-dark: #1E40AF;
    --tc-brand-soft: #EFF6FF;
    --tc-brand-border: #BFDBFE;
    --tc-brand-text: #1D4ED8;
    --tc-nav-bg: linear-gradient(125deg, #1B3B6F 0%, #1E4985 62%, #132B52 62.2%, #0E2140 100%);
    --tc-canvas: #F3F6FA;
    --tc-sidebar-active-bg: #EFF6FF;
    --tc-sidebar-active-text: #1D4ED8;
}

html[data-tc-theme="oceano"][data-tc-mode="dark"] {
    color-scheme: dark;
    --tc-brand: #2563EB;
    --tc-brand-dark: #3B82F6;
    --tc-brand-soft: rgba(59, 130, 246, 0.16);
    --tc-brand-border: rgba(96, 165, 250, 0.36);
    --tc-brand-text: #60A5FA;
    --tc-btn-text: #FFFFFF;
    --tc-nav-bg: linear-gradient(125deg, #10254A 0%, #163363 62%, #0C1B38 62.2%, #081329 100%);
    --tc-canvas: #0B1120;
    --tc-bg: #131C31;
    --tc-surface: #131C31;
    --tc-surface-alt: #1A2540;
    --tc-surface-muted: #202E4F;
    --tc-border: rgba(148, 163, 184, 0.16);
    --tc-border-strong: rgba(148, 163, 184, 0.28);
    --tc-text: #F1F5F9;
    --tc-text-secondary: #CBD5E1;
    --tc-text-muted: #94A3B8;
    --tc-success: #4ADE80;
    --tc-success-bg: rgba(74, 222, 128, 0.13);
    --tc-success-border: rgba(74, 222, 128, 0.30);
    --tc-warning: #FBBF24;
    --tc-warning-bg: rgba(251, 191, 36, 0.12);
    --tc-warning-border: rgba(251, 191, 36, 0.32);
    --tc-danger: #F87171;
    --tc-danger-bg: rgba(248, 113, 113, 0.14);
    --tc-danger-border: rgba(248, 113, 113, 0.34);
    --tc-info: #38BDF8;
    --tc-info-bg: rgba(56, 189, 248, 0.14);
    --tc-info-border: rgba(56, 189, 248, 0.32);
    --tc-sidebar-bg: #0F172A;
    --tc-sidebar-hover: rgba(255, 255, 255, 0.06);
    --tc-sidebar-active-bg: rgba(59, 130, 246, 0.20);
    --tc-sidebar-active-text: #93C5FD;
    --tc-wk-bg: #1E293B;
    --tc-wk-text: #94A3B8;
    --tc-shadow: 0 2px 12px rgba(0, 0, 0, 0.40);
}

/* --- 3. Esmeralda (Verde-Petróleo) · Claro & Escuro --- */
html[data-tc-theme="esmeralda"][data-tc-mode="light"] {
    color-scheme: light;
    --tc-brand: #0F766E;
    --tc-brand-dark: #115E59;
    --tc-brand-soft: #F0FDFA;
    --tc-brand-border: #99F6E4;
    --tc-brand-text: #0F766E;
    --tc-nav-bg: linear-gradient(125deg, #0F5E59 0%, #11706A 62%, #0B4642 62.2%, #083532 100%);
    --tc-canvas: #F2F7F6;
    --tc-sidebar-active-bg: #F0FDFA;
    --tc-sidebar-active-text: #0F766E;
}

html[data-tc-theme="esmeralda"][data-tc-mode="dark"] {
    color-scheme: dark;
    --tc-brand: #0F766E;
    --tc-brand-dark: #149187;
    --tc-brand-soft: rgba(20, 184, 166, 0.16);
    --tc-brand-border: rgba(45, 212, 191, 0.34);
    --tc-brand-text: #2DD4BF;
    --tc-btn-text: #FFFFFF;
    --tc-nav-bg: linear-gradient(125deg, #0C3B38 0%, #104D48 62%, #082B29 62.2%, #06201E 100%);
    --tc-canvas: #0A1414;
    --tc-bg: #112020;
    --tc-surface: #112020;
    --tc-surface-alt: #172B2B;
    --tc-surface-muted: #1E3636;
    --tc-border: rgba(148, 184, 180, 0.15);
    --tc-border-strong: rgba(148, 184, 180, 0.28);
    --tc-text: #ECFDF5;
    --tc-text-secondary: #C4DAD6;
    --tc-text-muted: #86A5A0;
    --tc-success: #4ADE80;
    --tc-success-bg: rgba(74, 222, 128, 0.13);
    --tc-success-border: rgba(74, 222, 128, 0.30);
    --tc-warning: #FBBF24;
    --tc-warning-bg: rgba(251, 191, 36, 0.12);
    --tc-warning-border: rgba(251, 191, 36, 0.32);
    --tc-danger: #FB7185;
    --tc-danger-bg: rgba(251, 113, 133, 0.14);
    --tc-danger-border: rgba(251, 113, 133, 0.34);
    --tc-info: #38BDF8;
    --tc-info-bg: rgba(56, 189, 248, 0.14);
    --tc-info-border: rgba(56, 189, 248, 0.32);
    --tc-sidebar-bg: #0D1919;
    --tc-sidebar-hover: rgba(255, 255, 255, 0.06);
    --tc-sidebar-active-bg: rgba(20, 184, 166, 0.18);
    --tc-sidebar-active-text: #5EEAD4;
    --tc-wk-bg: #182E2E;
    --tc-wk-text: #8EB2AC;
    --tc-shadow: 0 2px 12px rgba(0, 0, 0, 0.40);
}

/* --- 4. Grafite (Neutro Minimalista) · Claro & Escuro --- */
html[data-tc-theme="grafite"][data-tc-mode="light"] {
    color-scheme: light;
    --tc-brand: #334155;
    --tc-brand-dark: #1E293B;
    --tc-brand-soft: #F1F5F9;
    --tc-brand-border: #CBD5E1;
    --tc-brand-text: #1E293B;
    --tc-nav-bg: linear-gradient(125deg, #273244 0%, #334155 62%, #1E293B 62.2%, #141C2B 100%);
    --tc-canvas: #F4F5F7;
    --tc-sidebar-active-bg: #F1F5F9;
    --tc-sidebar-active-text: #111827;
}

html[data-tc-theme="grafite"][data-tc-mode="dark"] {
    color-scheme: dark;
    --tc-brand: #94A3B8;
    --tc-brand-dark: #CBD5E1;
    --tc-brand-soft: rgba(148, 163, 184, 0.15);
    --tc-brand-border: rgba(148, 163, 184, 0.34);
    --tc-brand-text: #E2E8F0;
    --tc-btn-text: #0F172A;
    --tc-nav-bg: linear-gradient(125deg, #1F242D 0%, #272D38 62%, #171B22 62.2%, #11141A 100%);
    --tc-canvas: #111317;
    --tc-bg: #1A1D23;
    --tc-surface: #1A1D23;
    --tc-surface-alt: #22262E;
    --tc-surface-muted: #2A2F3A;
    --tc-border: rgba(255, 255, 255, 0.10);
    --tc-border-strong: rgba(255, 255, 255, 0.20);
    --tc-text: #F3F4F6;
    --tc-text-secondary: #D1D5DB;
    --tc-text-muted: #9CA3AF;
    --tc-success: #4ADE80;
    --tc-success-bg: rgba(74, 222, 128, 0.13);
    --tc-success-border: rgba(74, 222, 128, 0.30);
    --tc-warning: #FBBF24;
    --tc-warning-bg: rgba(251, 191, 36, 0.12);
    --tc-warning-border: rgba(251, 191, 36, 0.32);
    --tc-danger: #F87171;
    --tc-danger-bg: rgba(248, 113, 113, 0.14);
    --tc-danger-border: rgba(248, 113, 113, 0.34);
    --tc-info: #60A5FA;
    --tc-info-bg: rgba(96, 165, 250, 0.14);
    --tc-info-border: rgba(96, 165, 250, 0.32);
    --tc-sidebar-bg: #15181D;
    --tc-sidebar-hover: rgba(255, 255, 255, 0.06);
    --tc-sidebar-active-bg: rgba(255, 255, 255, 0.11);
    --tc-sidebar-active-text: #FFFFFF;
    --tc-wk-bg: #262B35;
    --tc-wk-text: #9CA3AF;
    --tc-shadow: 0 2px 12px rgba(0, 0, 0, 0.42);
}

/* --- 5. Alto Contraste (Tríade Okabe-Ito · WCAG AAA · Laranja Terracota + detalhes em Azul) --- */
html[data-tc-theme="alto-contraste"][data-tc-mode="light"] {
    color-scheme: light;
    --tc-brand: #A83200;
    --tc-brand-dark: #8A2800;
    --tc-brand-soft: #FFF1E6;
    --tc-brand-border: #B83A00;
    --tc-brand-text: #942B00;
    --tc-btn-text: #FFFFFF;
    --tc-nav-bg: linear-gradient(125deg, #9E3000 0%, #B83A00 62%, #7D2500 62.2%, #631C00 100%);
    --tc-canvas: #F3F2F0;
    --tc-bg: #FAF9F7;
    --tc-surface: #FFFFFF;
    --tc-surface-alt: #FAF9F7;
    --tc-surface-muted: #EBE9E5;
    --tc-border: #64748B;
    --tc-border-strong: #334155;
    --tc-border-w: 1.5px;
    --tc-text: #090D16;
    --tc-text-secondary: #1E293B;
    --tc-text-muted: #334155;
    --tc-success: #005B8F;
    --tc-success-bg: #E0F2FE;
    --tc-success-border: #005B8F;
    --tc-warning: #7C3A00;
    --tc-warning-bg: #FEF3C7;
    --tc-warning-border: #B45309;
    --tc-danger: #8E105E;
    --tc-danger-bg: #FCE7F3;
    --tc-danger-border: #9D174D;
    --tc-info: #004E98;
    --tc-info-bg: #DBEAFE;
    --tc-info-border: #005B8F;
    --tc-sidebar-bg: #FFFFFF;
    --tc-sidebar-hover: #F5EFEA;
    --tc-sidebar-active-bg: #FFF1E6;
    --tc-sidebar-active-text: #8A2800;
    --tc-wk-bg: #E6ECF5;
    --tc-wk-text: #1E293B;
    --tc-shadow: 0 2px 6px rgba(9, 13, 22, 0.10);
}

html[data-tc-theme="alto-contraste"][data-tc-mode="dark"] {
    color-scheme: dark;
    --tc-brand: #FB923C;
    --tc-brand-dark: #FDBA74;
    --tc-brand-soft: rgba(251, 146, 60, 0.18);
    --tc-brand-border: #FB923C;
    --tc-brand-text: #FDBA74;
    --tc-btn-text: #090D16;
    --tc-nav-bg: linear-gradient(125deg, #6E2100 0%, #852900 62%, #521800 62.2%, #3D1100 100%);
    --tc-canvas: #0A0D12;
    --tc-bg: #131820;
    --tc-surface: #131820;
    --tc-surface-alt: #1A212C;
    --tc-surface-muted: #232C3A;
    --tc-border: #64748B;
    --tc-border-strong: #94A3B8;
    --tc-border-w: 1.5px;
    --tc-text: #FFFFFF;
    --tc-text-secondary: #E2E8F0;
    --tc-text-muted: #CBD5E1;
    --tc-success: #38BDF8;
    --tc-success-bg: rgba(56, 189, 248, 0.16);
    --tc-success-border: #38BDF8;
    --tc-warning: #FDE047;
    --tc-warning-bg: rgba(253, 224, 71, 0.14);
    --tc-warning-border: #FACC15;
    --tc-danger: #F472B6;
    --tc-danger-bg: rgba(244, 114, 182, 0.16);
    --tc-danger-border: #F472B6;
    --tc-info: #7DD3FC;
    --tc-info-bg: rgba(56, 189, 248, 0.16);
    --tc-info-border: #38BDF8;
    --tc-sidebar-bg: #0E1218;
    --tc-sidebar-hover: rgba(255, 255, 255, 0.08);
    --tc-sidebar-active-bg: rgba(251, 146, 60, 0.22);
    --tc-sidebar-active-text: #FFFFFF;
    --tc-wk-bg: #1E293B;
    --tc-wk-text: #E2E8F0;
    --tc-shadow: 0 2px 14px rgba(0, 0, 0, 0.55);
}

/* --- 2. Botão discreto de Aparência na barra superior & Popover flutuante --- */
#${NAV_THEME_ID} {
    order: 4 !important;
    position: static !important;
    flex: 0 0 auto !important;
    margin: 0 0 0 auto !important;
    display: inline-flex !important;
    align-items: center !important;
    justify-content: center !important;
    width: 34px !important;
    height: 34px !important;
    min-width: 34px !important;
    padding: 0 !important;
    border-radius: 9px !important;
    border: 1px solid rgba(255, 255, 255, 0.34) !important;
    background: rgba(255, 255, 255, 0.14) !important;
    color: #FFFFFF !important;
    cursor: pointer !important;
    box-shadow: 0 2px 6px rgba(0, 0, 0, 0.14) !important;
    transition: background 0.15s ease, border-color 0.15s ease !important;
    box-sizing: border-box !important;
}

#${NAV_THEME_ID}:hover,
#${NAV_THEME_ID}[aria-expanded="true"] {
    background: rgba(255, 255, 255, 0.25) !important;
    border-color: rgba(255, 255, 255, 0.58) !important;
}

@media (max-width: 991px) {
    #${NAV_THEME_ID} {
        order: 4 !important;
        margin-left: 0 !important;
    }
}

#${THEME_POPOVER_ID} {
    position: fixed;
    z-index: 10180;
    width: min(290px, calc(100vw - 24px));
    background: var(--tc-surface);
    color: var(--tc-text);
    border: var(--tc-border-w) solid var(--tc-border);
    border-radius: 13px !important;
    box-shadow: 0 18px 44px rgba(0, 0, 0, 0.26);
    padding: 13px 14px;
    font-family: 'Montserrat', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
    box-sizing: border-box;
    display: none;
}

#${THEME_POPOVER_ID}.is-open {
    display: block;
}

#${THEME_POPOVER_ID} *, #${THEME_POPOVER_ID} *::before, #${THEME_POPOVER_ID} *::after {
    box-sizing: border-box;
}

#${THEME_POPOVER_ID} .tc-tp-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 9px;
}

#${THEME_POPOVER_ID} .tc-tp-title {
    font-size: 10.5px;
    font-weight: 700;
    letter-spacing: 0.06em;
    text-transform: uppercase;
    color: var(--tc-text-muted);
    margin: 0;
}

#${THEME_POPOVER_ID} .tc-tp-modes {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 4px;
    background: var(--tc-surface-muted);
    padding: 3px;
    border-radius: 9px !important;
    margin-bottom: 12px;
}

#${THEME_POPOVER_ID} .tc-tp-mode-btn {
    border: 0;
    background: transparent;
    color: var(--tc-text-secondary);
    font-family: inherit;
    font-size: 11.5px;
    font-weight: 600;
    padding: 6px 4px;
    border-radius: 7px !important;
    cursor: pointer;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 4px;
    transition: background 0.14s ease, color 0.14s ease;
}

#${THEME_POPOVER_ID} .tc-tp-mode-btn:hover {
    color: var(--tc-text);
}

#${THEME_POPOVER_ID} .tc-tp-mode-btn.is-active {
    background: var(--tc-surface);
    color: var(--tc-text);
    box-shadow: 0 1px 3px rgba(0, 0, 0, 0.16);
}

#${THEME_POPOVER_ID} .tc-tp-list {
    display: flex;
    flex-direction: column;
    gap: 4px;
    margin-top: 7px;
}

#${THEME_POPOVER_ID} .tc-tp-item {
    display: flex;
    align-items: center;
    gap: 10px;
    width: 100%;
    padding: 7px 9px;
    border-radius: 9px !important;
    border: 1px solid transparent;
    background: transparent;
    color: var(--tc-text);
    font-family: inherit;
    text-align: left;
    cursor: pointer;
    transition: background 0.14s ease, border-color 0.14s ease;
}

#${THEME_POPOVER_ID} .tc-tp-item:hover {
    background: var(--tc-surface-alt);
}

#${THEME_POPOVER_ID} .tc-tp-item.is-active {
    background: var(--tc-brand-soft);
    border-color: var(--tc-brand-border);
}

#${THEME_POPOVER_ID} .tc-tp-swatch {
    width: 24px;
    height: 24px;
    border-radius: 7px !important;
    flex-shrink: 0;
    display: flex;
    overflow: hidden;
    border: 1px solid rgba(128, 128, 128, 0.35);
}

#${THEME_POPOVER_ID} .tc-tp-swatch i {
    flex: 1;
    display: block;
}

#${THEME_POPOVER_ID} .tc-tp-info {
    min-width: 0;
    flex: 1;
}

#${THEME_POPOVER_ID} .tc-tp-name {
    display: block;
    font-size: 12px;
    font-weight: 700;
    color: var(--tc-text);
    line-height: 1.25;
}

#${THEME_POPOVER_ID} .tc-tp-sub {
    display: block;
    font-size: 10.5px;
    color: var(--tc-text-muted);
    margin-top: 1px;
    line-height: 1.25;
}

#${THEME_POPOVER_ID} .tc-tp-check {
    font-size: 13px;
    font-weight: 800;
    color: var(--tc-brand-text);
    flex-shrink: 0;
}

#${THEME_POPOVER_ID} :is(button):focus-visible {
    outline: 2px solid var(--tc-brand-text) !important;
    outline-offset: 2px !important;
}

/* --- 3. Cobertura global de tema em 100% do portal (Navbar, Sidebar, Home, Subpáginas, Modais, Login) --- */
body .page-header.navbar {
    background: var(--tc-nav-bg) !important;
}

body .page-header.navbar .page-header-inner .top-menu .navbar-nav > li.dropdown-user > .dropdown-menu {
    background-color: var(--tc-surface) !important;
    border-color: var(--tc-border) !important;
}

body .page-header.navbar .page-header-inner .top-menu .navbar-nav > li.dropdown-user > .dropdown-menu > li > a {
    color: var(--tc-text) !important;
}

body .page-header.navbar .page-header-inner .top-menu .navbar-nav > li.dropdown-user > .dropdown-menu > li > a:hover {
    background-color: var(--tc-surface-alt) !important;
    color: var(--tc-brand-text) !important;
}

/* Shell, Canvas, Sidebar e Breadcrumb (alta especificidade com html[data-tc-theme] para vencer Metronic/estilo.css) */
html[data-tc-theme] body.tcemg-shell-active,
html[data-tc-theme] body.tcemg-shell-active .page-container,
html[data-tc-theme] body.tcemg-shell-active .page-content-wrapper,
html[data-tc-theme] body.tcemg-shell-active .page-content-wrapper .page-content,
html[data-tc-theme] body.tcemg-shell-active .portal-shell .page-content {
    background-color: var(--tc-canvas) !important;
    color: var(--tc-text) !important;
}

html[data-tc-theme] body.tcemg-shell-active .page-sidebar-wrapper,
html[data-tc-theme] body.tcemg-shell-active .page-sidebar-wrapper .page-sidebar,
html[data-tc-theme] body.tcemg-shell-active .page-sidebar,
html[data-tc-theme] body.tcemg-shell-active .page-sidebar.navbar-collapse,
html[data-tc-theme] body.tcemg-shell-active .page-sidebar.navbar-collapse.collapse,
html[data-tc-theme] body.tcemg-shell-active .page-sidebar.navbar-collapse.in,
html[data-tc-theme] body.tcemg-shell-active .page-sidebar .page-sidebar-menu,
html[data-tc-theme] body.tcemg-shell-active .page-sidebar-menu,
html[data-tc-theme] body.tcemg-shell-active .portal-sidebar {
    background: var(--tc-sidebar-bg) !important;
    background-color: var(--tc-sidebar-bg) !important;
    background-image: none !important;
    border-color: var(--tc-border) !important;
    color: var(--tc-text-secondary) !important;
}

html[data-tc-theme] body.tcemg-shell-active .page-sidebar > form,
html[data-tc-theme] body.tcemg-shell-active .page-sidebar > div {
    background: transparent !important;
    background-color: transparent !important;
}

html[data-tc-theme] body.tcemg-shell-active .page-sidebar .page-sidebar-menu > li.heading,
html[data-tc-theme] body.tcemg-shell-active .page-sidebar .page-sidebar-menu > li.heading > h3,
html[data-tc-theme] body.tcemg-shell-active .page-sidebar .page-sidebar-menu > li.heading > h3.uppercase,
html[data-tc-theme] body.tcemg-shell-active .page-sidebar .page-sidebar-menu > li.heading *,
html[data-tc-theme] body.tcemg-shell-active .page-sidebar .page-sidebar-menu li.heading,
html[data-tc-theme] body.tcemg-shell-active .page-sidebar .page-sidebar-menu li.heading *,
html[data-tc-theme] body.tcemg-shell-active .page-sidebar h3,
html[data-tc-theme] body.tcemg-shell-active .page-sidebar h3.uppercase,
html[data-tc-theme] body.tcemg-shell-active .portal-sidebar h4 {
    color: var(--tc-brand-text) !important;
}

html[data-tc-theme] body.tcemg-shell-active .page-sidebar .page-sidebar-menu > li > a,
html[data-tc-theme] body.tcemg-shell-active .page-sidebar .page-sidebar-menu > li > a > span,
html[data-tc-theme] body.tcemg-shell-active .page-sidebar .page-sidebar-menu .sub-menu > li > a,
html[data-tc-theme] body.tcemg-shell-active .page-sidebar .page-sidebar-menu .sub-menu > li > a > span,
html[data-tc-theme] body.tcemg-shell-active .portal-sidebar a {
    color: var(--tc-text-secondary) !important;
}

html[data-tc-theme] body.tcemg-shell-active .page-sidebar .page-sidebar-menu li > a,
html[data-tc-theme] body.tcemg-shell-active .portal-sidebar a {
    border-radius: 8px !important;
}

html[data-tc-theme] body.tcemg-shell-active .page-sidebar .page-sidebar-menu > li > a:hover,
html[data-tc-theme] body.tcemg-shell-active .page-sidebar .page-sidebar-menu > li > a:hover > span,
html[data-tc-theme] body.tcemg-shell-active .page-sidebar .page-sidebar-menu .sub-menu > li > a:hover,
html[data-tc-theme] body.tcemg-shell-active .page-sidebar .page-sidebar-menu .sub-menu > li > a:hover > span,
html[data-tc-theme] body.tcemg-shell-active .portal-sidebar a:hover {
    background-color: var(--tc-sidebar-hover) !important;
    color: var(--tc-text) !important;
}

html[data-tc-theme] body.tcemg-shell-active .page-sidebar .page-sidebar-menu > li.active > a,
html[data-tc-theme] body.tcemg-shell-active .page-sidebar .page-sidebar-menu > li.active > a > span,
html[data-tc-theme] body.tcemg-shell-active .page-sidebar .page-sidebar-menu > li.active.open > a,
html[data-tc-theme] body.tcemg-shell-active .page-sidebar .page-sidebar-menu > li.open > a,
html[data-tc-theme] body.tcemg-shell-active .page-sidebar .page-sidebar-menu .sub-menu > li.active > a,
html[data-tc-theme] body.tcemg-shell-active .page-sidebar .page-sidebar-menu .sub-menu > li.active > a > span,
html[data-tc-theme] body.tcemg-shell-active .portal-sidebar a.active,
html[data-tc-theme] body.tcemg-shell-active .portal-sidebar a.is-active {
    background-color: var(--tc-sidebar-active-bg) !important;
    color: var(--tc-sidebar-active-text) !important;
}

html[data-tc-theme] body.tcemg-shell-active .page-sidebar .page-sidebar-menu > li.active > a > span,
html[data-tc-theme] body.tcemg-shell-active .page-sidebar .page-sidebar-menu .sub-menu > li.active > a > span,
html[data-tc-theme] body.tcemg-shell-active .page-sidebar .page-sidebar-menu > li > a:hover > span,
html[data-tc-theme] body.tcemg-shell-active .page-sidebar .page-sidebar-menu .sub-menu > li > a:hover > span {
    background-color: transparent !important;
}

html[data-tc-theme] body.tcemg-shell-active .page-sidebar .page-sidebar-menu > li > a > i,
html[data-tc-theme] body.tcemg-shell-active .page-sidebar .page-sidebar-menu > li > a > .arrow::before {
    color: var(--tc-text-muted) !important;
}

html[data-tc-theme] body.tcemg-shell-active .page-sidebar .page-sidebar-menu > li.active > a > i,
html[data-tc-theme] body.tcemg-shell-active .page-sidebar .page-sidebar-menu > li:hover > a > i,
html[data-tc-theme] body.tcemg-shell-active .page-sidebar .page-sidebar-menu > li.active > a > .arrow::before,
html[data-tc-theme] body.tcemg-shell-active .page-sidebar .page-sidebar-menu > li.open > a > .arrow::before {
    color: var(--tc-sidebar-active-text) !important;
}

html[data-tc-theme] body.tcemg-shell-active .page-sidebar .page-sidebar-menu .sub-menu {
    border-left-color: var(--tc-border) !important;
}

html[data-tc-theme] body.tcemg-shell-active .page-bar {
    border-bottom-color: var(--tc-border) !important;
    color: var(--tc-text-secondary) !important;
}

html[data-tc-theme] body.tcemg-shell-active .page-bar a,
html[data-tc-theme] body.tcemg-shell-active .page-bar a:visited,
html[data-tc-theme] body.tcemg-shell-active .page-bar a *,
html[data-tc-theme] body.tcemg-shell-active .page-bar [data-tc-bc-accent="1"],
html[data-tc-theme] body.tcemg-shell-active .page-bar [data-tc-bc-accent="1"] * {
    color: var(--tc-brand-text) !important;
}

/* Home Dashboard: elementos com cores antigas fixas + bordas Alto Contraste */
#${ROOT_ID} .tc-hero,
#${ROOT_ID} .tc-card,
#${ROOT_ID} .tc-cal-strip {
    border-width: var(--tc-border-w);
    border-color: var(--tc-border);
    background: var(--tc-surface);
    color: var(--tc-text);
}

#${ROOT_ID} .tc-hero {
    border-top-width: 3.5px;
    border-top-color: var(--tc-brand);
}

#${ROOT_ID} .tc-card.is-highlight {
    border-color: var(--tc-warning-border);
}

#${ROOT_ID} .tc-greeting,
#${ROOT_ID} .tc-card-icon,
#${ROOT_ID} .tc-card-link:hover,
#${ROOT_ID} .tc-cal-strip-link,
#${ROOT_ID} .tc-footer-version-link:hover {
    color: var(--tc-brand-text);
}

#${ROOT_ID} .tc-primary-btn,
#${ROOT_ID} .tc-btn-primary {
    background: var(--tc-brand) !important;
    border-color: var(--tc-brand) !important;
    color: var(--tc-btn-text) !important;
}

#${ROOT_ID} .tc-primary-btn:hover,
#${ROOT_ID} .tc-btn-primary:hover {
    background: var(--tc-brand-dark) !important;
    border-color: var(--tc-brand-dark) !important;
    color: var(--tc-btn-text) !important;
}

#${ROOT_ID} .tc-pill.is-clickable {
    background: var(--tc-surface-alt);
    color: var(--tc-text);
    border-color: var(--tc-border-strong);
}

#${ROOT_ID} .tc-pill.is-clickable svg {
    color: var(--tc-text-secondary);
}

#${ROOT_ID} .tc-pill.is-clickable svg:last-child,
#${ROOT_ID} .tc-pill.is-clickable:hover,
#${ROOT_ID} .tc-pill.is-clickable:hover svg {
    color: var(--tc-brand-text);
}

#${ROOT_ID} .tc-pill.is-clickable:hover {
    background: var(--tc-surface);
    border-color: var(--tc-brand);
}

#${ROOT_ID} .tc-icon-btn,
#${ROOT_ID} .tc-btn-subtle,
#${ROOT_ID} .tc-cal-strip-toggle,
#${ROOT_ID} .tc-cal-strip-link,
#${ROOT_ID} .tc-mini-nav-btn {
    background: var(--tc-surface-alt);
    color: var(--tc-text);
    border-color: var(--tc-border);
}

#${ROOT_ID} .tc-icon-btn:hover,
#${ROOT_ID} .tc-btn-subtle:hover,
#${ROOT_ID} .tc-cal-strip-toggle:hover,
#${ROOT_ID} .tc-cal-strip-link:hover,
#${ROOT_ID} .tc-mini-nav-btn:hover {
    background: var(--tc-brand-soft);
    border-color: var(--tc-brand-border);
    color: var(--tc-brand-text);
}

#${ROOT_ID} .tc-jornada-seg,
#${ROOT_ID} .tc-ponto-row,
#${ROOT_ID} .tc-metric-box,
#${ROOT_ID} .tc-drawer-item,
#${ROOT_ID} .tc-mini-cal,
#${ROOT_ID} .tc-cal-upcoming-item {
    background: var(--tc-surface-alt);
    border-color: var(--tc-border);
    color: var(--tc-text);
}

#${ROOT_ID} .tc-jornada-seg button {
    color: var(--tc-text-secondary);
}

#${ROOT_ID} .tc-jornada-seg button.is-active {
    background: var(--tc-surface);
    color: var(--tc-brand-text);
    border-color: var(--tc-brand-border);
}

#${ROOT_ID} .tc-cal-strip-drawer-body {
    background: var(--tc-surface-alt) !important;
    border-top-color: var(--tc-border) !important;
}

#${ROOT_ID} .tc-cal-strip-desc {
    color: var(--tc-text-secondary) !important;
}

#${ROOT_ID} .tc-mini-cal {
    background: var(--tc-surface) !important;
    border-color: var(--tc-border) !important;
}

#${ROOT_ID} .tc-mini-legend {
    border-top-color: var(--tc-border) !important;
}

#${ROOT_ID} .tc-mini-leg-item {
    color: var(--tc-text-secondary) !important;
}

#${ROOT_ID} .tc-cal-upcoming-title {
    color: var(--tc-brand-text) !important;
}

#${ROOT_ID} .tc-cal-upcoming-item {
    background: var(--tc-surface) !important;
    border-color: var(--tc-border) !important;
    color: var(--tc-text) !important;
}

#${ROOT_ID} .tc-cal-upcoming-item:hover {
    background: var(--tc-brand-soft) !important;
    border-color: var(--tc-brand-border) !important;
}

#${ROOT_ID} .tc-cal-upcoming-period {
    color: var(--tc-text-secondary) !important;
}

#${ROOT_ID} .tc-cal-upcoming-days {
    background: var(--tc-surface-muted) !important;
    color: var(--tc-text-secondary) !important;
    border: 1px solid var(--tc-border) !important;
}

#${ROOT_ID} .tc-cal-upcoming-empty {
    background: var(--tc-surface) !important;
    border-color: var(--tc-border-strong) !important;
    color: var(--tc-text-muted) !important;
}

#${ROOT_ID} .tc-cal-strip-pill {
    background: var(--tc-surface-muted);
    color: var(--tc-text-secondary);
    border: 1px solid var(--tc-border);
}

#${ROOT_ID} .tc-cal-strip-pill.is-soon {
    background: var(--tc-info-bg);
    color: var(--tc-info);
    border-color: var(--tc-info-border);
}

#${ROOT_ID} .tc-cal-strip-pill.is-now {
    background: var(--tc-success-bg);
    color: var(--tc-success);
    border-color: var(--tc-success-border);
}

#${ROOT_ID} .tc-mini-day.is-wk {
    background: var(--tc-wk-bg);
    color: var(--tc-wk-text);
}

#${ROOT_ID} .tc-mini-day:not(.has-event):not(.is-wk) {
    color: var(--tc-text);
}

#${ROOT_ID} .tc-mini-day.is-today {
    box-shadow: inset 0 0 0 2px var(--tc-brand-text);
}

#${ROOT_ID} .tc-skeleton {
    background: linear-gradient(90deg, var(--tc-surface-alt) 25%, var(--tc-surface-muted) 50%, var(--tc-surface-alt) 75%);
    background-size: 200% 100%;
}

html[data-tc-mode="dark"] #${ROOT_ID} .tc-banner-btn-done {
    background: rgba(15, 23, 42, 0.45) !important;
}

html[data-tc-mode="dark"] #${ROOT_ID} .tc-banner-btn-done:hover {
    background: rgba(15, 23, 42, 0.72) !important;
}

#${ROOT_ID} .tc-banner.is-positive .tc-banner-btn-cta,
#${NOTIF_CENTER_ID} .tc-nc-card.is-positive .tc-nc-cta-btn {
    background: var(--tc-success) !important;
    border-color: var(--tc-success) !important;
    color: #FFFFFF !important;
}

#${ROOT_ID} .tc-banner.is-info .tc-banner-btn-cta,
#${NOTIF_CENTER_ID} .tc-nc-card.is-info .tc-nc-cta-btn {
    background: var(--tc-info) !important;
    border-color: var(--tc-info) !important;
    color: #FFFFFF !important;
}

#${ROOT_ID} .tc-banner.is-warning .tc-banner-btn-cta,
#${NOTIF_CENTER_ID} .tc-nc-card.is-warning .tc-nc-cta-btn {
    background: var(--tc-warning) !important;
    border-color: var(--tc-warning) !important;
    color: #FFFFFF !important;
}

#${ROOT_ID} .tc-banner.is-danger .tc-banner-btn-cta,
#${NOTIF_CENTER_ID} .tc-nc-card.is-danger .tc-nc-cta-btn {
    background: var(--tc-danger) !important;
    border-color: var(--tc-danger) !important;
    color: #FFFFFF !important;
}

html[data-tc-mode="dark"] #${ROOT_ID} .tc-banner.is-positive .tc-banner-btn-cta,
html[data-tc-mode="dark"] #${NOTIF_CENTER_ID} .tc-nc-card.is-positive .tc-nc-cta-btn,
html[data-tc-mode="dark"] #${ROOT_ID} .tc-banner.is-info .tc-banner-btn-cta,
html[data-tc-mode="dark"] #${NOTIF_CENTER_ID} .tc-nc-card.is-info .tc-nc-cta-btn,
html[data-tc-mode="dark"] #${ROOT_ID} .tc-banner.is-warning .tc-banner-btn-cta,
html[data-tc-mode="dark"] #${NOTIF_CENTER_ID} .tc-nc-card.is-warning .tc-nc-cta-btn,
html[data-tc-mode="dark"] #${ROOT_ID} .tc-banner.is-danger .tc-banner-btn-cta,
html[data-tc-mode="dark"] #${NOTIF_CENTER_ID} .tc-nc-card.is-danger .tc-nc-cta-btn {
    color: #090D16 !important;
}

#${NAV_BELL_ID} .tc-nav-bell-badge.is-positive,
#${ROOT_ID} .tc-hero-bell-badge.is-positive {
    background: var(--tc-success) !important;
    color: #FFFFFF !important;
}

#${NAV_BELL_ID} .tc-nav-bell-badge.is-info,
#${ROOT_ID} .tc-hero-bell-badge.is-info {
    background: var(--tc-info) !important;
    color: #FFFFFF !important;
}

html[data-tc-mode="dark"] #${NAV_BELL_ID} .tc-nav-bell-badge.is-positive,
html[data-tc-mode="dark"] #${ROOT_ID} .tc-hero-bell-badge.is-positive,
html[data-tc-mode="dark"] #${NAV_BELL_ID} .tc-nav-bell-badge.is-info,
html[data-tc-mode="dark"] #${ROOT_ID} .tc-hero-bell-badge.is-info {
    color: #090D16 !important;
}

/* Central de Notificações & Toasts */
#${NOTIF_CENTER_ID} {
    background: var(--tc-surface) !important;
    border: var(--tc-border-w) solid var(--tc-border) !important;
    border-top: 3px solid var(--tc-brand) !important;
    color: var(--tc-text) !important;
    box-shadow: var(--tc-shadow) !important;
}

#${NOTIF_CENTER_ID} .tc-nc-head,
#${NOTIF_CENTER_ID} .tc-nc-foot {
    background: var(--tc-surface-alt) !important;
    border-color: var(--tc-border) !important;
    color: var(--tc-text-secondary) !important;
}

#${NOTIF_CENTER_ID} .tc-nc-title,
#${NOTIF_CENTER_ID} .tc-nc-foot strong,
#${NOTIF_CENTER_ID} .tc-nc-empty strong,
#${NOTIF_CENTER_ID} .tc-nc-card-title,
#${NOTIF_CENTER_ID} .tc-nc-pref-item.is-master {
    color: var(--tc-text) !important;
}

#${NOTIF_CENTER_ID} .tc-nc-empty,
#${NOTIF_CENTER_ID} .tc-nc-card-msg,
#${NOTIF_CENTER_ID} .tc-nc-pref-item {
    color: var(--tc-text-secondary) !important;
}

#${NOTIF_CENTER_ID} .tc-nc-empty-icon {
    background: var(--tc-success-bg) !important;
    color: var(--tc-success) !important;
    border: 1px solid var(--tc-success-border) !important;
}

#${NOTIF_CENTER_ID} .tc-nc-icon-btn,
#${NOTIF_CENTER_ID} .tc-nc-action-btn {
    background: var(--tc-surface) !important;
    border-color: var(--tc-border-strong) !important;
    color: var(--tc-text) !important;
}

#${NOTIF_CENTER_ID} .tc-nc-icon-btn:hover,
#${NOTIF_CENTER_ID} .tc-nc-action-btn:hover {
    background: var(--tc-brand-soft) !important;
    border-color: var(--tc-brand-border) !important;
    color: var(--tc-brand-text) !important;
}

#${NOTIF_CENTER_ID} .tc-nc-card {
    background: var(--tc-surface-alt) !important;
    border-color: var(--tc-border) !important;
    border-left-color: var(--tc-warning) !important;
    color: var(--tc-text) !important;
}

#${NOTIF_CENTER_ID} .tc-nc-card.is-danger {
    background: var(--tc-danger-bg) !important;
    border-color: var(--tc-danger-border) !important;
    border-left-color: var(--tc-danger) !important;
}

#${NOTIF_CENTER_ID} .tc-nc-card.is-warning {
    background: var(--tc-warning-bg) !important;
    border-color: var(--tc-warning-border) !important;
    border-left-color: var(--tc-warning) !important;
}

#${NOTIF_CENTER_ID} .tc-nc-card.is-positive {
    background: var(--tc-success-bg) !important;
    border-color: var(--tc-success-border) !important;
    border-left-color: var(--tc-success) !important;
}

#${NOTIF_CENTER_ID} .tc-nc-card.is-info {
    background: var(--tc-info-bg) !important;
    border-color: var(--tc-info-border) !important;
    border-left-color: var(--tc-info) !important;
}

#${NOTIF_CENTER_ID} .tc-nc-card.is-dismissed {
    background: var(--tc-surface-alt) !important;
    border-color: var(--tc-border) !important;
    border-left-color: var(--tc-border-strong) !important;
    opacity: 0.88 !important;
}

#${NOTIF_CENTER_ID} .tc-nc-link {
    color: var(--tc-brand-text) !important;
}

#${NOTIF_CENTER_ID} .tc-nc-dismissed-toggle {
    color: var(--tc-text-muted) !important;
}

#${NOTIF_CENTER_ID} .tc-nc-dismissed-toggle:hover {
    color: var(--tc-text) !important;
}

#${NOTIF_CENTER_ID} .tc-nc-pref-item.is-master {
    border-bottom-color: var(--tc-border) !important;
}

#${NOTIF_CENTER_ID} .tc-nc-pref-item input[type="checkbox"] {
    accent-color: var(--tc-brand) !important;
}

#tcemg-toast-stack .tcemg-toast {
    background: var(--tc-surface) !important;
    border-color: var(--tc-border) !important;
    color: var(--tc-text) !important;
    box-shadow: var(--tc-shadow) !important;
}

#tcemg-toast-stack .tcemg-toast.is-success {
    border-left-color: var(--tc-success) !important;
}

#tcemg-toast-stack .tcemg-toast.is-warning {
    border-left-color: var(--tc-warning) !important;
}

#tcemg-toast-stack .tcemg-toast.is-danger {
    border-left-color: var(--tc-danger) !important;
}

#tcemg-toast-stack .tcemg-toast-title {
    color: var(--tc-text) !important;
}

#tcemg-toast-stack .tcemg-toast-text {
    color: var(--tc-text-secondary) !important;
}

#tcemg-toast-stack .tcemg-toast-close {
    color: var(--tc-text-muted) !important;
}

#tcemg-toast-stack .tcemg-toast-close:hover {
    color: var(--tc-text) !important;
}

/* Modal Hierarquia SISORG */
#${ORG_MODAL_ID} .tc-org-dialog {
    background: var(--tc-surface) !important;
    border-color: var(--tc-border) !important;
    border-top-color: var(--tc-brand) !important;
    color: var(--tc-text) !important;
}

#${ORG_MODAL_ID} .tc-org-head,
#${ORG_MODAL_ID} .tc-org-toolbar,
#${ORG_MODAL_ID} .tc-org-foot {
    background: var(--tc-surface-alt) !important;
    border-color: var(--tc-border) !important;
    color: var(--tc-text-secondary) !important;
}

#${ORG_MODAL_ID} .tc-org-foot a {
    color: var(--tc-brand-text) !important;
}

#${ORG_MODAL_ID} .tc-org-toggle-label input[type="checkbox"] {
    accent-color: var(--tc-brand) !important;
}

#${ORG_MODAL_ID} .tc-org-title,
#${ORG_MODAL_ID} .tc-org-unit {
    color: var(--tc-text) !important;
}

#${ORG_MODAL_ID} .tc-org-subtitle,
#${ORG_MODAL_ID} .tc-org-mgr {
    color: var(--tc-text-secondary) !important;
}

#${ORG_MODAL_ID} .tc-org-mgr strong {
    color: var(--tc-text) !important;
}

#${ORG_MODAL_ID} .tc-org-node,
#${ORG_MODAL_ID} .tc-org-close,
#${ORG_MODAL_ID} .tc-org-avatar {
    background: var(--tc-surface-alt) !important;
    border-color: var(--tc-border) !important;
    color: var(--tc-text) !important;
}

#${ORG_MODAL_ID} .tc-org-node.is-inst {
    background: var(--tc-surface-muted) !important;
    border-color: var(--tc-border-strong) !important;
}

#${ORG_MODAL_ID} .tc-org-node.is-current {
    background: var(--tc-brand-soft) !important;
    border-color: var(--tc-brand) !important;
}

#${ORG_MODAL_ID} .tc-org-node.is-current .tc-org-unit {
    color: var(--tc-brand-text) !important;
}

#${ORG_MODAL_ID} .tc-org-badge {
    background: var(--tc-brand) !important;
    color: var(--tc-btn-text) !important;
}

#${ORG_MODAL_ID} .tc-org-connector-line {
    background: var(--tc-border-strong) !important;
}

#${ORG_MODAL_ID} .tc-org-connector-line::after {
    border-top-color: var(--tc-text-muted) !important;
}

#${ORG_MODAL_ID} .tc-org-skel {
    background: linear-gradient(90deg, var(--tc-surface-alt) 25%, var(--tc-surface-muted) 50%, var(--tc-surface-alt) 75%) !important;
    background-size: 200% 100% !important;
}

#${ORG_MODAL_ID} .tc-org-notice {
    background: var(--tc-warning-bg) !important;
    border-color: var(--tc-warning-border) !important;
    color: var(--tc-warning) !important;
}

#${ORG_MODAL_ID} .tc-org-error {
    background: var(--tc-danger-bg) !important;
    border-color: var(--tc-danger-border) !important;
    color: var(--tc-danger) !important;
}

#${ORG_MODAL_ID} .tc-org-retry {
    background: var(--tc-surface) !important;
    border-color: var(--tc-danger-border) !important;
    color: var(--tc-danger) !important;
}

/* Gavetas "Ver dados completos" (Home Hero + Subpágina Slim) */
#${ROOT_ID} .tc-details-section-title,
#${SLIM_ID} .tc-details-section-title {
    color: var(--tc-brand-text) !important;
}

#${ROOT_ID} .tc-detail-item,
#${SLIM_ID} .tc-detail-item {
    background: var(--tc-surface-alt) !important;
    border-color: var(--tc-border) !important;
}

#${ROOT_ID} .tc-detail-label,
#${SLIM_ID} .tc-detail-label {
    color: var(--tc-text-muted) !important;
}

#${ROOT_ID} .tc-detail-val,
#${SLIM_ID} .tc-detail-val {
    color: var(--tc-text) !important;
}

#${ROOT_ID} .tc-cpf-toggle,
#${SLIM_ID} .tc-cpf-toggle {
    background: var(--tc-surface) !important;
    border-color: var(--tc-border) !important;
    color: var(--tc-text-secondary) !important;
}

#${ROOT_ID} .tc-cpf-toggle:hover,
#${SLIM_ID} .tc-cpf-toggle:hover {
    background: var(--tc-brand-soft) !important;
    border-color: var(--tc-brand-border) !important;
    color: var(--tc-brand-text) !important;
}

#${ROOT_ID} .tc-aniversario-slot {
    background: var(--tc-surface-alt) !important;
    border: 1px solid var(--tc-border) !important;
    color: var(--tc-text-secondary) !important;
}

#${ROOT_ID} .tc-aniv-toggle-label {
    color: var(--tc-text-secondary) !important;
}

#${ROOT_ID} .tc-aniv-switch-state {
    color: var(--tc-text-muted) !important;
}

#${ROOT_ID} .tc-aniv-switch.is-on .tc-aniv-switch-state {
    color: var(--tc-success) !important;
}

#${ROOT_ID} .tc-aniv-switch-track {
    background: var(--tc-border-strong) !important;
    border-color: var(--tc-border-strong) !important;
}

#${ROOT_ID} .tc-aniv-switch.is-on .tc-aniv-switch-track {
    background: var(--tc-success) !important;
    border-color: var(--tc-success) !important;
}

#${ROOT_ID} .tc-aniv-switch-thumb {
    background: #FFFFFF !important;
}

html[data-tc-mode="dark"] #${ROOT_ID} .tc-aniv-switch.is-on .tc-aniv-switch-thumb {
    background: #090D16 !important;
}

body.tcemg-aniv-auto-picking .ui-autocomplete-panel,
body.tcemg-aniv-auto-picking .ui-selectonemenu-panel {
    opacity: 0 !important;
}

/* Subpáginas: Perfil Slim */
#${SLIM_ID} {
    background: var(--tc-surface) !important;
    border: var(--tc-border-w) solid var(--tc-border) !important;
    border-left: 3.5px solid var(--tc-brand) !important;
    color: var(--tc-text) !important;
    box-shadow: var(--tc-shadow) !important;
}

html[data-tc-theme] #${SLIM_ID} .tc-details-drawer,
html[data-tc-theme] #${ROOT_ID} .tc-details-drawer,
html[data-tc-theme] #${SLIM_ID} .tc-slim-drawer-inner {
    border-top-color: var(--tc-border) !important;
}

#${SLIM_ID} .tc-slim-name {
    color: var(--tc-text) !important;
}

#${SLIM_ID} .tc-slim-sub {
    color: var(--tc-text-secondary) !important;
}

#${SLIM_ID} .tc-slim-mat,
#${SLIM_ID} .tc-slim-btn,
#${SLIM_ID} .tc-slim-org-link {
    background: var(--tc-surface-alt) !important;
    border-color: var(--tc-border) !important;
    color: var(--tc-text) !important;
}

#${SLIM_ID} .tc-slim-org-link svg,
#${SLIM_ID} .tc-slim-org-link:hover,
#${SLIM_ID} .tc-slim-btn:hover {
    color: var(--tc-brand-text) !important;
    border-color: var(--tc-brand-border) !important;
}

/* Subpáginas: PrimeFaces 4 (Cards, Fieldsets, Inputs, Botões, Tabelas, Paginador, Diálogos) */
body.tcemg-subpage-active #formulario\\:divConteudo .ui-panel:not(.botoes_acao):not(.tcemg-ficha-hidden),
body.tcemg-subpage-active #formulario > .ui-panel:not(.botoes_acao):not(.tcemg-ficha-hidden),
body.tcemg-subpage-active #formulario\\:divConteudo fieldset.ui-fieldset:not(.tcemg-ficha-hidden),
body.tcemg-subpage-active #formulario\\:divConteudo fieldset:not(.fieldsetFicha):not(.tcemg-ficha-hidden) {
    background: var(--tc-surface) !important;
    border: var(--tc-border-w) solid var(--tc-border) !important;
    color: var(--tc-text) !important;
    box-shadow: var(--tc-shadow) !important;
}

body.tcemg-subpage-active #formulario\\:divConteudo .ui-panel:not(.botoes_acao) > .ui-panel-titlebar {
    background: var(--tc-surface-alt) !important;
    border-bottom-color: var(--tc-border) !important;
    color: var(--tc-text) !important;
}

body.tcemg-subpage-active #formulario\\:divConteudo :is(fieldset, .ui-panel) .ui-panel:not(.botoes_acao):not(.tcemg-ficha-hidden) {
    background: transparent !important;
    border: 0 !important;
    box-shadow: none !important;
}

body.tcemg-subpage-active #formulario\\:divConteudo :is(fieldset, .ui-panel) .ui-panel:not(.botoes_acao) > .ui-panel-titlebar,
body.tcemg-subpage-active #formulario\\:divConteudo fieldset > legend,
body.tcemg-subpage-active #formulario\\:divConteudo .ui-fieldset-legend {
    background: transparent !important;
    border-bottom-color: var(--tc-border) !important;
    color: var(--tc-brand-text) !important;
}

body.tcemg-subpage-active #formulario\\:divConteudo .campoFormulario > label,
body.tcemg-subpage-active #formulario\\:divConteudo .campoFormulario table td label,
body.tcemg-subpage-active #formulario\\:divConteudo label {
    color: var(--tc-text-secondary) !important;
}

body.tcemg-subpage-active #formulario\\:divConteudo a:not(.ui-button) {
    color: var(--tc-brand-text) !important;
}

body.tcemg-subpage-active #formulario\\:divConteudo :is(.ui-inputfield, input[type="text"], input[type="date"], input[type="number"], select, textarea) {
    background: var(--tc-surface-alt) !important;
    border: var(--tc-border-w) solid var(--tc-border-strong) !important;
    color: var(--tc-text) !important;
}

body.tcemg-subpage-active #formulario\\:divConteudo :is(.ui-inputfield, input[type="text"], select, textarea):is(:disabled, .ui-state-disabled) {
    background: var(--tc-surface-muted) !important;
    color: var(--tc-text-secondary) !important;
    border-color: var(--tc-border) !important;
}

body.tcemg-subpage-active #formulario\\:divConteudo :is(.ui-inputfield, input[type="text"], select, textarea):focus {
    border-color: var(--tc-brand) !important;
    box-shadow: 0 0 0 3px var(--tc-brand-soft) !important;
}

body.tcemg-subpage-active #formulario\\:divConteudo :not(.tc-cal-year-box) > .ui-autocomplete.campoComponente > button.ui-button-icon-only {
    background: var(--tc-surface-muted) !important;
}

body.tcemg-subpage-active #formulario\\:divConteudo .ui-selectonemenu {
    background: var(--tc-surface-alt) !important;
    border-color: var(--tc-border-strong) !important;
}

body.tcemg-subpage-active #formulario\\:divConteudo .ui-selectonemenu .ui-selectonemenu-label {
    color: var(--tc-text) !important;
}

body.tcemg-subpage-active #formulario\\:divConteudo .ui-selectonemenu .ui-selectonemenu-trigger {
    background: var(--tc-surface-muted) !important;
    border-left-color: var(--tc-border) !important;
}

/* Popups e dropdowns globais PrimeFaces / jQuery UI / Bootstrap (anexados direto ao <body>) */
html[data-tc-theme] .ui-autocomplete-panel,
html[data-tc-theme] .ui-selectonemenu-panel,
html[data-tc-theme] .ui-selectcheckboxmenu-panel,
html[data-tc-theme] .ui-overlaypanel,
html[data-tc-theme] .ui-menu.ui-menu-dynamic,
html[data-tc-theme] .ui-datepicker,
html[data-tc-theme] .dropdown-menu {
    background: var(--tc-surface) !important;
    background-color: var(--tc-surface) !important;
    background-image: none !important;
    border: var(--tc-border-w) solid var(--tc-border-strong) !important;
    border-radius: 10px !important;
    color: var(--tc-text) !important;
    box-shadow: var(--tc-shadow) !important;
}

html[data-tc-theme] .ui-autocomplete-panel .ui-autocomplete-items,
html[data-tc-theme] .ui-autocomplete-panel .ui-autocomplete-list,
html[data-tc-theme] .ui-autocomplete-panel .ui-widget-content,
html[data-tc-theme] .ui-autocomplete-panel ul,
html[data-tc-theme] .ui-autocomplete-panel table,
html[data-tc-theme] .ui-autocomplete-panel tbody,
html[data-tc-theme] .ui-selectonemenu-panel .ui-selectonemenu-items-wrapper,
html[data-tc-theme] .ui-selectonemenu-panel .ui-selectonemenu-items,
html[data-tc-theme] .ui-selectonemenu-panel .ui-selectonemenu-list,
html[data-tc-theme] .ui-selectonemenu-panel .ui-widget-content,
html[data-tc-theme] .ui-selectonemenu-panel ul,
html[data-tc-theme] .ui-selectcheckboxmenu-panel .ui-selectcheckboxmenu-items-wrapper,
html[data-tc-theme] .ui-selectcheckboxmenu-panel .ui-selectcheckboxmenu-items,
html[data-tc-theme] .ui-selectcheckboxmenu-panel .ui-widget-content,
html[data-tc-theme] .ui-overlaypanel .ui-overlaypanel-content {
    background: var(--tc-surface) !important;
    background-color: var(--tc-surface) !important;
    background-image: none !important;
    color: var(--tc-text) !important;
    border-color: var(--tc-border) !important;
}

html[data-tc-theme] .ui-selectonemenu-panel .ui-selectonemenu-filter-container,
html[data-tc-theme] .ui-selectcheckboxmenu-panel .ui-selectcheckboxmenu-header,
html[data-tc-theme] .ui-datepicker .ui-datepicker-header {
    background: var(--tc-surface-alt) !important;
    background-image: none !important;
    border-color: var(--tc-border) !important;
    color: var(--tc-text) !important;
}

html[data-tc-theme] .ui-selectonemenu-panel .ui-selectonemenu-filter-container input,
html[data-tc-theme] .ui-selectcheckboxmenu-panel .ui-selectcheckboxmenu-filter-container input {
    background: var(--tc-surface) !important;
    border: 1px solid var(--tc-border-strong) !important;
    color: var(--tc-text) !important;
}

html[data-tc-theme] .ui-autocomplete-panel .ui-autocomplete-item,
html[data-tc-theme] .ui-autocomplete-panel .ui-autocomplete-list-item,
html[data-tc-theme] .ui-autocomplete-panel td,
html[data-tc-theme] .ui-selectonemenu-panel .ui-selectonemenu-item,
html[data-tc-theme] .ui-selectonemenu-panel .ui-selectonemenu-list-item,
html[data-tc-theme] .ui-selectcheckboxmenu-panel .ui-selectcheckboxmenu-item,
html[data-tc-theme] .ui-selectcheckboxmenu-panel .ui-selectcheckboxmenu-item label,
html[data-tc-theme] .ui-menu.ui-menu-dynamic .ui-menuitem-link,
html[data-tc-theme] .dropdown-menu > li > a {
    background: transparent !important;
    background-image: none !important;
    color: var(--tc-text) !important;
    text-shadow: none !important;
}

html[data-tc-theme] .ui-autocomplete-panel .ui-autocomplete-item:hover,
html[data-tc-theme] .ui-autocomplete-panel .ui-autocomplete-item.ui-state-hover,
html[data-tc-theme] .ui-selectonemenu-panel .ui-selectonemenu-item:hover,
html[data-tc-theme] .ui-selectonemenu-panel .ui-selectonemenu-item.ui-state-hover,
html[data-tc-theme] .ui-selectcheckboxmenu-panel .ui-selectcheckboxmenu-item:hover,
html[data-tc-theme] .ui-menu.ui-menu-dynamic .ui-menuitem-link:hover,
html[data-tc-theme] .dropdown-menu > li > a:hover,
html[data-tc-theme] .dropdown-menu > li > a:focus {
    background: var(--tc-surface-alt) !important;
    color: var(--tc-text) !important;
}

html[data-tc-theme] .ui-autocomplete-panel .ui-autocomplete-item.ui-state-highlight,
html[data-tc-theme] .ui-autocomplete-panel .ui-autocomplete-item.ui-state-active,
html[data-tc-theme] .ui-selectonemenu-panel .ui-selectonemenu-item.ui-state-highlight,
html[data-tc-theme] .ui-selectonemenu-panel .ui-selectonemenu-item.ui-state-active,
html[data-tc-theme] .ui-selectcheckboxmenu-panel .ui-selectcheckboxmenu-item.ui-state-highlight,
html[data-tc-theme] .ui-datepicker td a.ui-state-active,
html[data-tc-theme] .ui-datepicker td a.ui-state-highlight {
    background: var(--tc-brand-soft) !important;
    background-image: none !important;
    color: var(--tc-brand-text) !important;
    border-color: var(--tc-brand-border) !important;
    font-weight: 600 !important;
    text-shadow: none !important;
}

html[data-tc-theme] .ui-datepicker th {
    color: var(--tc-text-muted) !important;
}

html[data-tc-theme] .ui-datepicker td a {
    background: var(--tc-surface-alt) !important;
    border-color: var(--tc-border) !important;
    color: var(--tc-text) !important;
}

html[data-tc-theme] .ui-datepicker td a:hover {
    background: var(--tc-brand-soft) !important;
    color: var(--tc-brand-text) !important;
}

html[data-tc-theme] .dropdown-menu .divider {
    background-color: var(--tc-border) !important;
}

html[data-tc-theme] select option,
html[data-tc-theme] select optgroup {
    background-color: var(--tc-surface);
    color: var(--tc-text);
}

html[data-tc-theme] .ui-messages-error,
html[data-tc-theme] .ui-message-error {
    background: var(--tc-danger-bg) !important;
    border-color: var(--tc-danger-border) !important;
    color: var(--tc-danger) !important;
}

html[data-tc-theme] .ui-messages-warn,
html[data-tc-theme] .ui-message-warn {
    background: var(--tc-warning-bg) !important;
    border-color: var(--tc-warning-border) !important;
    color: var(--tc-warning) !important;
}

html[data-tc-theme] .ui-messages-info,
html[data-tc-theme] .ui-message-info {
    background: var(--tc-info-bg) !important;
    border-color: var(--tc-info-border) !important;
    color: var(--tc-info) !important;
}

body.tcemg-subpage-active #formulario\\:divConteudo .ui-button:not(.ui-button-icon-only):not(.ui-autocomplete-dropdown):not(.ui-datepicker-trigger),
body.tcemg-subpage-active #formulario\\:divConteudo input[type="submit"],
body.tcemg-subpage-active #formulario\\:divConteudo input[type="button"] {
    background: var(--tc-brand) !important;
    border-color: var(--tc-brand) !important;
    color: var(--tc-btn-text) !important;
}

body.tcemg-subpage-active #formulario\\:divConteudo .ui-button:not(.ui-button-icon-only):not(.ui-autocomplete-dropdown):not(.ui-datepicker-trigger) .ui-button-text {
    color: var(--tc-btn-text) !important;
}

body.tcemg-subpage-active #formulario\\:divConteudo .ui-button:not(.ui-button-icon-only):not(.ui-autocomplete-dropdown):not(.ui-datepicker-trigger):hover,
body.tcemg-subpage-active #formulario\\:divConteudo input[type="submit"]:hover,
body.tcemg-subpage-active #formulario\\:divConteudo input[type="button"]:hover {
    background: var(--tc-brand-dark) !important;
    border-color: var(--tc-brand-dark) !important;
    color: var(--tc-btn-text) !important;
}

/* Tabelas PrimeFaces & Paginador */
body.tcemg-subpage-active #formulario\\:divConteudo .ui-datatable {
    background: var(--tc-surface) !important;
    border: var(--tc-border-w) solid var(--tc-border) !important;
}

body.tcemg-subpage-active #formulario\\:divConteudo .ui-datatable .ui-datatable-header,
body.tcemg-subpage-active #formulario\\:divConteudo .ui-datatable thead th {
    background: var(--tc-surface-alt) !important;
    border-bottom-color: var(--tc-border) !important;
    color: var(--tc-text-secondary) !important;
}

body.tcemg-subpage-active #formulario\\:divConteudo .ui-datatable .ui-datatable-header {
    color: var(--tc-brand-text) !important;
}

body.tcemg-subpage-active #formulario\\:divConteudo .ui-datatable tbody tr.ui-datatable-even,
body.tcemg-subpage-active #formulario\\:divConteudo .ui-datatable tbody tr.ui-datatable-odd {
    background: var(--tc-surface) !important;
}

body.tcemg-subpage-active #formulario\\:divConteudo .ui-datatable tbody td {
    border-bottom-color: var(--tc-border) !important;
    color: var(--tc-text) !important;
}

body.tcemg-subpage-active #formulario\\:divConteudo .ui-datatable tbody tr.ui-datatable-selectable:hover,
body.tcemg-subpage-active #formulario\\:divConteudo .ui-datatable tbody tr.ui-state-hover {
    background: var(--tc-surface-alt) !important;
}

body.tcemg-subpage-active #formulario\\:divConteudo .ui-datatable tbody tr.ui-state-highlight,
body.tcemg-subpage-active #formulario\\:divConteudo .ui-datatable tbody tr.ui-state-highlight td {
    background: var(--tc-brand-soft) !important;
    color: var(--tc-brand-text) !important;
}

body.tcemg-subpage-active #formulario\\:divConteudo .ui-datatable tbody tr.ui-state-highlight td:first-child {
    box-shadow: inset 3px 0 0 var(--tc-brand) !important;
}

body.tcemg-subpage-active #formulario\\:divConteudo .ui-datatable .ui-paginator {
    background: var(--tc-surface-alt) !important;
    border-top-color: var(--tc-border) !important;
}

body.tcemg-subpage-active #formulario\\:divConteudo .ui-datatable .ui-paginator :is(.ui-paginator-page, .ui-paginator-first, .ui-paginator-prev, .ui-paginator-next, .ui-paginator-last),
body.tcemg-subpage-active #formulario\\:divConteudo .ui-datatable .ui-paginator select.ui-paginator-rpp-options {
    background: var(--tc-surface) !important;
    border-color: var(--tc-border-strong) !important;
    color: var(--tc-text) !important;
}

body.tcemg-subpage-active #formulario\\:divConteudo .ui-datatable .ui-paginator :is(.ui-icon-seek-first, .ui-icon-seek-prev, .ui-icon-seek-next, .ui-icon-seek-end)::before {
    color: var(--tc-text) !important;
}

body.tcemg-subpage-active #formulario\\:divConteudo .ui-datatable .ui-paginator .ui-paginator-page.ui-state-active {
    background: var(--tc-brand) !important;
    border-color: var(--tc-brand) !important;
    color: var(--tc-btn-text) !important;
}

/* Diálogos PrimeFaces */
body.tcemg-subpage-active .ui-dialog,
body.tcemg-subpage-active #formulario .ui-dialog {
    background: var(--tc-surface) !important;
    border: var(--tc-border-w) solid var(--tc-border) !important;
    border-top: 3.5px solid var(--tc-brand) !important;
}

body.tcemg-subpage-active .ui-dialog .ui-dialog-titlebar.ui-widget-header,
body.tcemg-subpage-active #formulario .ui-dialog .ui-dialog-titlebar.ui-widget-header,
body.tcemg-subpage-active .ui-dialog .ui-dialog-titlebar.ui-widget-header.ui-helper-clearfix.ui-corner-top {
    background: var(--tc-surface-alt) !important;
    background-color: var(--tc-surface-alt) !important;
    border-bottom-color: var(--tc-border) !important;
    color: var(--tc-text) !important;
}

body.tcemg-subpage-active .ui-dialog .ui-dialog-titlebar .ui-dialog-title,
body.tcemg-subpage-active .ui-dialog .ui-dialog-content,
body.tcemg-subpage-active #formulario .ui-dialog .ui-dialog-content {
    color: var(--tc-text) !important;
}

body.tcemg-subpage-active .ui-dialog .ui-dialog-content,
body.tcemg-subpage-active #formulario .ui-dialog .ui-dialog-content {
    background: var(--tc-surface) !important;
}

body.tcemg-subpage-active .ui-dialog .ui-dialog-buttonpane,
body.tcemg-subpage-active #formulario .ui-dialog .ui-dialog-buttonpane {
    background: var(--tc-surface-alt) !important;
    border-top-color: var(--tc-border) !important;
}

body.tcemg-subpage-active .ui-dialog button.ui-button:not(.ui-button-icon-only),
body.tcemg-subpage-active #formulario .ui-dialog button.ui-button:not(.ui-button-icon-only),
body.tcemg-subpage-active .ui-confirm-dialog button.ui-button:not(.ui-button-icon-only) {
    background: var(--tc-brand) !important;
    background-color: var(--tc-brand) !important;
    border-color: var(--tc-brand) !important;
    color: var(--tc-btn-text) !important;
}

body.tcemg-subpage-active .ui-dialog button.ui-button:not(.ui-button-icon-only):not(:first-of-type),
body.tcemg-subpage-active #formulario .ui-dialog button.ui-button:not(.ui-button-icon-only):not(:first-of-type),
body.tcemg-subpage-active .ui-confirm-dialog button.ui-confirmdialog-no,
body.tcemg-subpage-active .ui-confirm-dialog button.ui-button:not(.ui-button-icon-only):not(:first-of-type) {
    background: var(--tc-surface) !important;
    background-color: var(--tc-surface) !important;
    border-color: var(--tc-border-strong) !important;
    color: var(--tc-text) !important;
}

body.tcemg-subpage-active #formulario\\:divConteudo .ui-messages-error {
    background: var(--tc-danger-bg) !important;
    border-color: var(--tc-danger-border) !important;
    color: var(--tc-danger) !important;
}

/* Frequência Anual (Calendário Moderno) */
#${FREQ_ANUAL_ID} {
    background: var(--tc-surface) !important;
    border: var(--tc-border-w) solid var(--tc-border) !important;
    border-top: 3.5px solid var(--tc-brand) !important;
    color: var(--tc-text) !important;
    box-shadow: var(--tc-shadow) !important;
}

#${FREQ_ANUAL_ID} .tc-cal-head {
    border-bottom-color: var(--tc-border) !important;
}

#${FREQ_ANUAL_ID} .tc-cal-icon {
    background: var(--tc-brand-soft) !important;
    color: var(--tc-brand-text) !important;
}

#${FREQ_ANUAL_ID} .tc-cal-title,
#${FREQ_ANUAL_ID} .tc-cal-month-name,
#${FREQ_ANUAL_ID} .tc-cal-day:not(.has-event):not(.is-wk) {
    color: var(--tc-text) !important;
}

#${FREQ_ANUAL_ID} .tc-cal-year-box,
#${FREQ_ANUAL_ID} .tc-cal-toggle-btn,
#${FREQ_ANUAL_ID} .tc-cal-chip,
#${FREQ_ANUAL_ID} .tc-cal-month {
    background: var(--tc-surface-alt) !important;
    border-color: var(--tc-border) !important;
    color: var(--tc-text) !important;
}

#${FREQ_ANUAL_ID} .tc-cal-month-head {
    border-bottom-color: var(--tc-border) !important;
}

#${FREQ_ANUAL_ID} .tc-cal-month.is-current-month {
    border-color: var(--tc-brand-border) !important;
}

#${FREQ_ANUAL_ID} .tc-cal-month.is-current-month .tc-cal-month-name,
#${FREQ_ANUAL_ID} .tc-cal-chip.is-active {
    color: var(--tc-brand-text) !important;
}

#${FREQ_ANUAL_ID} .tc-cal-chip.is-active {
    background: var(--tc-brand-soft) !important;
    border-color: var(--tc-brand) !important;
    box-shadow: 0 0 0 1px var(--tc-brand) !important;
}

#${FREQ_ANUAL_ID} .tc-cal-next-chip {
    background: var(--tc-surface-muted) !important;
    border-color: var(--tc-border) !important;
    color: var(--tc-text) !important;
}

#${FREQ_ANUAL_ID} .tc-cal-day.is-wk {
    background: var(--tc-wk-bg) !important;
    color: var(--tc-wk-text) !important;
}

#${FREQ_ANUAL_ID} .tc-cal-day.is-today {
    box-shadow: inset 0 0 0 2px var(--tc-brand-text) !important;
}

body.tcemg-subpage-active #formulario\\:divConteudo #${FREQ_ANUAL_ID} .tc-cal-year-box .ui-autocomplete .ui-autocomplete-input,
body.tcemg-subpage-active #formulario\\:divConteudo #${FREQ_ANUAL_ID} .tc-cal-year-box .ui-autocomplete button.ui-button {
    background: var(--tc-surface) !important;
    border-color: var(--tc-border-strong) !important;
    color: var(--tc-text) !important;
}

/* Tela de Login */
body.tcemg-login-active {
    background: var(--tc-canvas) !important;
    color: var(--tc-text) !important;
}

body.tcemg-login-active .container,
body.tcemg-login-active .titulo_branco {
    background: var(--tc-nav-bg) !important;
}

body.tcemg-login-active .cabecalho {
    background: transparent !important;
}

body.tcemg-login-active .box_login {
    background: var(--tc-surface) !important;
    border: var(--tc-border-w) solid var(--tc-border) !important;
    border-top: none !important;
    color: var(--tc-text) !important;
}

body.tcemg-login-active #j_spring_security_check label.largo {
    color: var(--tc-text-secondary) !important;
}

body.tcemg-login-active #j_username,
body.tcemg-login-active #j_password {
    background: var(--tc-surface-alt) !important;
    border-color: var(--tc-border-strong) !important;
    color: var(--tc-text) !important;
}

body.tcemg-login-active #j_username:focus,
body.tcemg-login-active #j_password:focus {
    background: var(--tc-surface) !important;
    border-color: var(--tc-brand) !important;
    box-shadow: 0 0 0 3px var(--tc-brand-soft) !important;
}

body.tcemg-login-active .btn_entrar {
    background: var(--tc-brand) !important;
    color: var(--tc-btn-text) !important;
}

body.tcemg-login-active .btn_entrar:hover,
body.tcemg-login-active .btn_entrar:focus {
    background: var(--tc-brand-dark) !important;
    color: var(--tc-btn-text) !important;
}

body.tcemg-login-active #formSenha {
    border-top-color: var(--tc-border) !important;
}

body.tcemg-login-active #formSenha a,
body.tcemg-login-active .tcemg-login-footer a:hover,
body.tcemg-login-active .tcemg-login-theme-btn:hover {
    color: var(--tc-brand-text) !important;
}

body.tcemg-login-active .tcemg-login-browser-note,
body.tcemg-login-active .tcemg-login-footer a {
    color: var(--tc-text-muted) !important;
}

body.tcemg-login-active .tcemg-login-footer {
    display: flex !important;
    align-items: center !important;
    justify-content: center !important;
    flex-wrap: wrap !important;
    gap: 8px 12px !important;
}

body.tcemg-login-active .tcemg-login-theme-btn {
    display: inline-flex !important;
    align-items: center !important;
    gap: 5px !important;
    padding: 4px 9px !important;
    border-radius: 999px !important;
    border: 1px solid var(--tc-border) !important;
    background: var(--tc-surface) !important;
    color: var(--tc-text-secondary) !important;
    font-family: 'Montserrat', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif !important;
    font-size: 11px !important;
    font-weight: 600 !important;
    cursor: pointer !important;
    transition: border-color 0.15s ease, color 0.15s ease !important;
}

body.tcemg-login-active .tcemg-login-theme-btn:hover {
    border-color: var(--tc-brand-border) !important;
}

/* Foco acessível acompanhando a cor do tema */
#${ROOT_ID} :is(button, a, input, select, [tabindex]):focus-visible,
#${SLIM_ID} :is(button, a, input, select, [tabindex]):focus-visible,
#${FREQ_ANUAL_ID} :is(button, a, input, select, [tabindex]):focus-visible,
#${NOTIF_CENTER_ID} :is(button, a, input, select, [tabindex]):focus-visible,
#${ORG_MODAL_ID} :is(button, a, input, select, [tabindex]):focus-visible,
body.tcemg-shell-active .page-sidebar a:focus-visible,
body.tcemg-shell-active .portal-sidebar a:focus-visible {
    outline: 2px solid var(--tc-brand-text) !important;
    outline-offset: 2px !important;
}
`;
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
            style.textContent = `
/* Login: fundo imediato acompanhando o tema escolhido + fade limpo sem tocar no reCAPTCHA */
html.tcemg-early-login,
html.tcemg-early-login body {
    background: var(--tc-canvas, #F6F7F9) !important;
}
html.tcemg-early-login body {
    transition: opacity 0.14s ease;
}
html.tcemg-early-login.tcemg-booting body {
    opacity: 0 !important;
}

/* Home & Subpáginas: shell moderno já no frame 0 respeitando tema e modo escuro */
html:is(.tcemg-early-home, .tcemg-early-subpage),
html:is(.tcemg-early-home, .tcemg-early-subpage) body,
html:is(.tcemg-early-home, .tcemg-early-subpage) .page-container,
html:is(.tcemg-early-home, .tcemg-early-subpage) .page-content-wrapper,
html:is(.tcemg-early-home, .tcemg-early-subpage) .page-content {
    background-color: var(--tc-canvas, #F4F6F9) !important;
    background-image: none !important;
}

html:is(.tcemg-early-home, .tcemg-early-subpage) .page-header.navbar {
    height: 61px !important;
    min-height: 61px !important;
    padding: 0 !important;
    background: var(--tc-nav-bg, linear-gradient(125deg, #8F1B1B 0%, #9E2121 62%, #6E1010 62.2%, #590B0B 100%)) !important;
}

html:is(.tcemg-early-home, .tcemg-early-subpage) .page-header.navbar .menu-toggler.responsive-toggler::before,
html:is(.tcemg-early-home, .tcemg-early-subpage) .page-header.navbar .menu-toggler.responsive-toggler::after {
    content: none !important;
    display: none !important;
}

html:is(.tcemg-early-home, .tcemg-early-subpage) .page-sidebar,
html:is(.tcemg-early-home, .tcemg-early-subpage) .page-sidebar-menu {
    background-color: var(--tc-sidebar-bg, #FFFFFF) !important;
    background-image: none !important;
}

html:is(.tcemg-early-home, .tcemg-early-subpage) .page-bar {
    background: transparent !important;
    border: 0 !important;
    border-bottom: 1px solid var(--tc-border, #E5E7EB) !important;
    max-width: 1260px !important;
    margin: 0 auto 12px auto !important;
}

html:is(.tcemg-early-home, .tcemg-early-subpage) #formulario {
    width: 100% !important;
    max-width: 1260px !important;
    margin-left: auto !important;
    margin-right: auto !important;
}

@media (min-width: 992px) {
    html:is(.tcemg-early-home, .tcemg-early-subpage) .page-container {
        display: flex !important;
        align-items: stretch !important;
        min-height: calc(100vh - 61px) !important;
    }
    html:is(.tcemg-early-home, .tcemg-early-subpage) .page-sidebar-wrapper {
        flex: 0 0 260px !important;
        width: 260px !important;
        background-color: var(--tc-sidebar-bg, #FFFFFF) !important;
        border-right: 1px solid var(--tc-border, #E5E7EB) !important;
    }
    html:is(.tcemg-early-home, .tcemg-early-subpage) .page-content-wrapper {
        flex: 1 1 auto !important;
        min-width: 0 !important;
    }
    html:is(.tcemg-early-home, .tcemg-early-subpage) .page-content {
        margin-left: 0 !important;
        padding-left: 28px !important;
        padding-right: clamp(28px, calc(100vw - 1260px - 260px - 28px), 288px) !important;
    }
    html.tcemg-sidebar-collapsed:is(.tcemg-early-home, .tcemg-early-subpage) .page-sidebar-wrapper {
        flex: 0 0 0px !important;
        width: 0 !important;
        min-width: 0 !important;
        overflow: hidden !important;
        border-right: 0 !important;
        opacity: 0 !important;
    }
    html.tcemg-sidebar-collapsed:is(.tcemg-early-home, .tcemg-early-subpage) .page-content {
        padding-right: 28px !important;
    }
}

@media (max-width: 991px) {
    html:is(.tcemg-early-home, .tcemg-early-subpage) .page-sidebar.navbar-collapse {
        position: fixed !important;
        top: 61px !important;
        left: 0 !important;
        transform: translateX(-105%) !important;
        visibility: hidden !important;
    }
}

/* Opção A (Cirúrgica): oculta apenas blocos legados substituídos durante o boot */
html.tcemg-early-home #formulario\\:divConteudo {
    transition: opacity 0.14s ease;
}
html.tcemg-early-home.tcemg-booting #formulario\\:divConteudo > .ui-panel {
    opacity: 0 !important;
    visibility: hidden !important;
}

html.tcemg-early-subpage #formulario\\:divConteudo {
    transition: opacity 0.14s ease;
}
html.tcemg-early-subpage.tcemg-booting #formulario\\:divCabecalho .divPrincipalFicha,
html.tcemg-early-subpage.tcemg-booting #formulario\\:divCabecalho fieldset.fieldsetFicha {
    display: none !important;
}
html.tcemg-early-subpage.tcemg-booting #formulario\\:divConteudo {
    opacity: 0 !important;
}

/* Anti-flash contínuo na Frequência Anual (carga inicial + troca de ano via AJAX PrimeFaces) */
html.tcemg-freq-anual-page:not(.tcemg-freq-show-orig) table.frequenciaAnual,
html.tcemg-freq-anual-page:not(.tcemg-freq-show-orig) #legendaFrequenciaAnual,
html.tcemg-freq-anual-page:not(.tcemg-freq-show-orig) .ui-panel:has(#legendaFrequenciaAnual) {
    display: none !important;
}

@media (prefers-reduced-motion: reduce) {
    html.tcemg-early-login body,
    html.tcemg-early-home #formulario\\:divConteudo,
    html.tcemg-early-subpage #formulario\\:divConteudo {
        transition: none !important;
    }
}
`;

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

    /* =========================================================================
       5. CAMADA DE CLIENTE HTTP / JSF (Reutiliza endpoints reais)
    ========================================================================= */

    const PortalClient = {
        async fetchHtml(url) {
            const response = await fetch(url, {
                method: 'GET',
                credentials: 'same-origin'
            });

            if (!response.ok) {
                throw new Error(`HTTP ${response.status} ao consultar ${url}`);
            }

            const html = await response.text();
            if (/IDENTIFICA[ÇC][ÃA]O DO USU[ÁA]RIO/i.test(html)) {
                throw new Error('Sessão expirada. Faça login novamente.');
            }
            return html;
        },

        async postJsfAjax(url, params) {
            const body = new URLSearchParams();
            Object.entries(params).forEach(([k, v]) => {
                if (v !== undefined && v !== null) {
                    body.append(k, String(v));
                }
            });

            const response = await fetch(url, {
                method: 'POST',
                credentials: 'same-origin',
                headers: {
                    'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8',
                    'Faces-Request': 'partial/ajax',
                    'X-Requested-With': 'XMLHttpRequest'
                },
                body: body.toString()
            });

            if (!response.ok) {
                throw new Error(`HTTP ${response.status} no AJAX JSF`);
            }

            return response.text();
        },

        async carregarPonto() {
            const html = await PortalClient.fetchHtml(URLS.ponto);
            const doc = Utils.parseHtml(html);
            Probatorio.capturarDeDocumento(doc, state.perfil?.matricula);
            return Parsers.ponto(doc);
        },

        async carregarBancoHoras() {
            // 1 único GET: aproveita o mesmo HTML para saldo principal + ViewState + sourceId
            const html = await PortalClient.fetchHtml(URLS.banco);
            const doc = Utils.parseHtml(html);
            Probatorio.capturarDeDocumento(doc, state.perfil?.matricula);
            const resumo = Parsers.bancoResumo(doc);

            if (!resumo.viewState || !resumo.sourceId) {
                return {
                    ...resumo,
                    expirar: '00h00m',
                    descontar: '00h00m',
                    realizadasPositivas: null,
                    compensadasPositivas: null,
                    mesReferencia: null,
                    detalhesIndisponiveis: true
                };
            }

            const xml = await PortalClient.postJsfAjax(URLS.banco, {
                'javax.faces.partial.ajax': 'true',
                'javax.faces.source': resumo.sourceId,
                'javax.faces.partial.execute': '@all',
                'javax.faces.partial.render': 'formulario:dlgBanco',
                [resumo.sourceId]: resumo.sourceId,
                formulario: 'formulario',
                'javax.faces.ViewState': resumo.viewState
            });

            const detalhes = Parsers.bancoDetalhesXml(xml);
            return {
                ...resumo,
                ...detalhes,
                detalhesIndisponiveis: false
            };
        },

        async carregarContracheque() {
            const html = await PortalClient.fetchHtml(URLS.contracheque);
            const doc = Utils.parseHtml(html);
            Probatorio.capturarDeDocumento(doc, state.perfil?.matricula);
            return Parsers.contracheque(doc);
        },

        _normalizarTexto(txt) {
            return String(txt || '')
                .normalize('NFD')
                .replace(/[\u0300-\u036f]/g, '')
                .replace(/^[\s\-•·–—]+/, '')
                .replace(/\s+/g, ' ')
                .trim()
                .toLowerCase();
        },

        _encontrarLinkPorRotulo(root, rotulos) {
            if (!root) return null;
            const alvos = rotulos.map((r) => PortalClient._normalizarTexto(r));
            const links = Array.from(root.querySelectorAll('a'));
            return (
                links.find((a) => alvos.includes(PortalClient._normalizarTexto(a.textContent))) ||
                links.find((a) => {
                    const t = PortalClient._normalizarTexto(a.textContent);
                    return alvos.some((alvo) => t === alvo || t.startsWith(alvo));
                }) ||
                null
            );
        },

        _extrairSubmitPrimeFaces(el) {
            if (!el) return null;
            const onclick = el.getAttribute('onclick') || '';
            const m = onclick.match(
                /PrimeFaces\.addSubmitParam\(\s*['"]([^'"]+)['"]\s*,\s*\{([\s\S]*?)\}\s*\)/
            );
            if (m) {
                const formId = m[1];
                const params = {};
                const pairRe = /['"]([^'"]+)['"]\s*:\s*['"]([^'"]*)['"]/g;
                let pm;
                while ((pm = pairRe.exec(m[2])) !== null) {
                    params[pm[1]] = pm[2];
                }
                return { formId, params };
            }
            const form = el.closest('form');
            const formId = form?.id || form?.getAttribute('name') || '';
            const id = el.id || el.getAttribute('name') || '';
            return formId && id ? { formId, params: { [id]: id } } : null;
        },

        _coletarCamposForm(doc, formId) {
            if (!doc) return null;
            const form =
                (formId && doc.getElementById(formId)) ||
                (formId && doc.querySelector(`form[name="${formId}"]`)) ||
                doc.querySelector('form#formulario') ||
                doc.querySelector('form');
            if (!form) return null;
            const campos = {};
            form.querySelectorAll('input[type="hidden"]').forEach((inp) => {
                const nome = inp.getAttribute('name');
                if (nome) {
                    campos[nome] = inp.value !== undefined && inp.value !== ''
                        ? inp.value
                        : inp.getAttribute('value') || '';
                }
            });
            if (form.id && !(form.id in campos)) {
                campos[form.id] = form.id;
            }
            const action = form.getAttribute('action') || '';
            const enctype = (form.getAttribute('enctype') || 'application/x-www-form-urlencoded')
                .trim()
                .toLowerCase();
            return { form, action, enctype, campos };
        },

        async _seguirRedirectHtmlSeNecessario(html, currentUrl, maxHops = 3) {
            let curHtml = html;
            let curUrl = currentUrl || window.location.href;
            for (let hop = 0; hop < maxHops; hop++) {
                const ehStubGerarHash =
                    /\/gerarHash\//i.test(curUrl) ||
                    (curHtml.length < 2500 &&
                        /valorHashPagina|http-equiv=["']?refresh|location(?:\.href|\.replace)?\s*[=(]/i.test(
                            curHtml
                        ));
                if (!ehStubGerarHash) break;

                let nextUrl = null;
                // 1. <meta http-equiv="refresh" content="0;url=...">
                const metaMatch = curHtml.match(
                    /content\s*=\s*["'][^"']*url\s*=\s*['"]?([^"'\s>]+)['"]?["']/i
                );
                if (metaMatch && metaMatch[1]) {
                    nextUrl = metaMatch[1];
                }
                // 2. JS redirect: window.location = '...', location.href = '...', location.replace('...')
                if (!nextUrl) {
                    const jsMatch = curHtml.match(
                        /(?:window\.|document\.)?location(?:\.href|\.replace)?\s*(?:=|\()\s*['"]([^'"]+)['"]/i
                    );
                    if (jsMatch && jsMatch[1]) {
                        nextUrl = jsMatch[1];
                    }
                }
                // 3. Qualquer URL .jsf com query string de hash entre aspas
                if (!nextUrl) {
                    const hashMatch = curHtml.match(/['"]([^'"]+\.jsf\?[^'"]+)['"]/i);
                    if (hashMatch && hashMatch[1]) {
                        nextUrl = hashMatch[1];
                    }
                }
                // 4. Form auto-submit no stub gerarHash
                if (!nextUrl && /<form\b/i.test(curHtml)) {
                    const stubDoc = Utils.parseHtml(curHtml);
                    const stubForm = stubDoc.querySelector('form');
                    if (stubForm) {
                        const action = stubForm.getAttribute('action') || '';
                        if (action) {
                            const resolved = new URL(action, curUrl).toString();
                            const method = (stubForm.getAttribute('method') || 'GET').toUpperCase();
                            const params = {};
                            stubForm.querySelectorAll('input[name]').forEach((inp) => {
                                params[inp.getAttribute('name')] =
                                    inp.getAttribute('value') ?? inp.value ?? '';
                            });
                            if (method === 'POST') {
                                const resPost = await PortalClient._postForm(
                                    resolved,
                                    params,
                                    stubForm.getAttribute('enctype') ||
                                        'application/x-www-form-urlencoded',
                                    false
                                );
                                curHtml = resPost.html;
                                curUrl = resPost.url;
                                continue;
                            }
                            const u = new URL(resolved);
                            Object.entries(params).forEach(([k, v]) => u.searchParams.set(k, v));
                            nextUrl = u.toString();
                        }
                    }
                }

                if (!nextUrl) break;
                nextUrl = nextUrl.replace(/&amp;/g, '&');
                const resolvedUrl = new URL(nextUrl, curUrl).toString();
                const resp = await fetch(resolvedUrl, {
                    method: 'GET',
                    credentials: 'same-origin'
                });
                if (!resp.ok) {
                    throw new Error(`HTTP ${resp.status} ao seguir redirecionamento do portal.`);
                }
                curHtml = await resp.text();
                curUrl = resp.url || resolvedUrl;
                if (/IDENTIFICA[ÇC][ÃA]O DO USU[ÁA]RIO/i.test(curHtml)) {
                    throw new Error('Sessão expirada. Faça login novamente.');
                }
            }
            return { html: curHtml, url: curUrl, doc: Utils.parseHtml(curHtml) };
        },

        async _postForm(
            url,
            params,
            enctype = 'application/x-www-form-urlencoded',
            seguirRedirect = true
        ) {
            const isMultipart = String(enctype || '').toLowerCase().includes('multipart/form-data');
            let body;
            const headers = {};
            if (isMultipart) {
                body = new FormData();
                Object.entries(params).forEach(([k, v]) => {
                    if (v !== undefined && v !== null) {
                        body.append(k, String(v));
                    }
                });
            } else {
                const sp = new URLSearchParams();
                Object.entries(params).forEach(([k, v]) => {
                    if (v !== undefined && v !== null) {
                        sp.append(k, String(v));
                    }
                });
                body = sp.toString();
                headers['Content-Type'] = 'application/x-www-form-urlencoded';
            }

            const response = await fetch(url, {
                method: 'POST',
                credentials: 'same-origin',
                headers,
                body
            });
            if (!response.ok) {
                throw new Error(`HTTP ${response.status} ao enviar formulário do portal.`);
            }
            const html = await response.text();
            if (/IDENTIFICA[ÇC][ÃA]O DO USU[ÁA]RIO/i.test(html)) {
                throw new Error('Sessão expirada. Faça login novamente.');
            }
            const finalUrl = response.url || url;
            if (seguirRedirect) {
                return PortalClient._seguirRedirectHtmlSeNecessario(html, finalUrl);
            }
            return { html, url: finalUrl, doc: Utils.parseHtml(html) };
        },

        async _obterPassoMenuContracheque() {
            // Passo 0: busca uma Home fresca (seguindo eventual stub gerarHash) para obter ViewState e campoHashPaginaMenu válidos
            const respHome = await fetch(URLS.home, {
                method: 'GET',
                credentials: 'same-origin'
            });
            if (!respHome.ok) {
                throw new Error(`HTTP ${respHome.status} ao consultar a página inicial.`);
            }
            const homeHtmlRaw = await respHome.text();
            if (/IDENTIFICA[ÇC][ÃA]O DO USU[ÁA]RIO/i.test(homeHtmlRaw)) {
                throw new Error('Sessão expirada. Faça login novamente.');
            }
            const resHome = await PortalClient._seguirRedirectHtmlSeNecessario(
                homeHtmlRaw,
                respHome.url || URLS.home
            );
            const docHome = resHome.doc;

            const escopoMenu =
                docHome.querySelector('#formMenu, .page-sidebar, .page-sidebar-menu') || docHome;
            const linkPag = PortalClient._encontrarLinkPorRotulo(escopoMenu, ['Pagamento']);
            if (!linkPag) {
                throw new Error('Menu "Pagamento" não localizado na barra lateral.');
            }
            const subMenuInfo = PortalClient._extrairSubmitPrimeFaces(linkPag);
            if (!subMenuInfo) {
                throw new Error('Não foi possível ler os parâmetros do menu "Pagamento".');
            }
            const formMenuData = PortalClient._coletarCamposForm(docHome, subMenuInfo.formId);
            if (!formMenuData) {
                throw new Error('Formulário do menu lateral não encontrado.');
            }

            // Passo 1: submete #formMenu ("Pagamento") -> paginaListarMenu.jsf
            const actionMenu = formMenuData.action || URLS.home;
            const resLista = await PortalClient._postForm(
                actionMenu,
                {
                    ...formMenuData.campos,
                    ...subMenuInfo.params
                },
                formMenuData.enctype
            );

            const linkContra = PortalClient._encontrarLinkPorRotulo(
                resLista.doc.getElementById('formulario') || resLista.doc,
                ['Contracheque', 'Contracheques']
            );
            if (!linkContra) {
                let destino = '';
                try {
                    destino = new URL(resLista.url, window.location.origin).pathname.split('/').pop() || '';
                } catch (_) {
                    destino = '';
                }
                console.warn('[TCEMG-PDF] Passo 1 (Pagamento) não retornou Contracheque:', resLista.url);
                throw new Error(
                    `Item "Contracheque" não localizado no submenu de Pagamento${destino ? ` (retorno: ${destino})` : ''}.`
                );
            }
            const contraSubInfo = PortalClient._extrairSubmitPrimeFaces(linkContra);
            if (!contraSubInfo) {
                throw new Error('Não foi possível ler os parâmetros de abertura de Contracheque.');
            }
            const formListaData = PortalClient._coletarCamposForm(
                resLista.doc,
                contraSubInfo.formId
            );
            if (!formListaData) {
                throw new Error('Formulário do submenu de Pagamento não encontrado.');
            }

            return {
                actionLista:
                    formListaData.action || '/sightWebPortal/view/xhtml/paginaListarMenu.jsf',
                enctypeLista: formListaData.enctype || 'multipart/form-data',
                camposLista: {
                    ...formListaData.campos,
                    ...contraSubInfo.params
                }
            };
        },

        async navegarParaContracheques() {
            try {
                const { actionLista, enctypeLista, camposLista } =
                    await PortalClient._obterPassoMenuContracheque();
                const form = document.createElement('form');
                form.method = 'POST';
                form.action = actionLista;
                if (enctypeLista) {
                    form.enctype = enctypeLista;
                }
                form.style.display = 'none';
                Object.entries(camposLista).forEach(([k, v]) => {
                    const inp = document.createElement('input');
                    inp.type = 'hidden';
                    inp.name = k;
                    inp.value = String(v ?? '');
                    form.appendChild(inp);
                });
                document.body.appendChild(form);
                form.submit();
                return true;
            } catch (err) {
                console.warn('[TCEMG-PDF] Fallback navegação Contracheques:', err);
                window.location.href = URLS.contracheque;
                return false;
            }
        },

        _encontrarBotaoBaixarContracheque(root) {
            if (!root) return '';
            const painel = root.querySelector('#formulario\\:panelOpcoes') || root;
            const botoes = Array.from(painel.querySelectorAll('button, input[type="submit"]'));
            const preferido =
                botoes.find((b) => /baixar|emitir|imprimir|pdf/i.test(b.textContent || b.value || '')) ||
                botoes.find((b) => (b.getAttribute('type') || '').toLowerCase() === 'submit') ||
                botoes[0];
            return preferido ? preferido.getAttribute('name') || preferido.id || '' : '';
        },

        async obterPdfContracheque(folha) {
            if (!folha || (!folha.rowKey && !folha.codigo)) {
                throw new Error('Folha de contracheque inválida.');
            }

            // Passos 0, 1 e 2: inicializa o backing bean pelo fluxo oficial do menu (Home fresca -> Pagamento -> Contracheque)
            const { actionLista, enctypeLista, camposLista } =
                await PortalClient._obterPassoMenuContracheque();
            const resContra = await PortalClient._postForm(actionLista, camposLista, enctypeLista);
            const docContra = resContra.doc;

            const formContraData = PortalClient._coletarCamposForm(docContra, 'formulario');
            if (!formContraData) {
                throw new Error('Formulário da tela de Contracheque não encontrado.');
            }
            const actionContra = formContraData.action || URLS.contracheque;

            // Localiza a linha correspondente (prioriza data-rk, com fallback pelo código da folha)
            const linhas = Array.from(
                docContra.querySelectorAll('#formulario\\:tabelaResultado_data tr')
            ).filter((tr) => !tr.classList.contains('ui-datatable-empty-message'));
            const linhaAlvo =
                (folha.rowKey &&
                    linhas.find((tr) => tr.getAttribute('data-rk') === String(folha.rowKey))) ||
                (folha.codigo &&
                    linhas.find((tr) => {
                        const cod = (tr.querySelector('td')?.textContent || '').trim();
                        return cod === String(folha.codigo).trim();
                    })) ||
                null;

            const targetRowKey = linhaAlvo?.getAttribute('data-rk') || String(folha.rowKey || '');
            if (!targetRowKey) {
                throw new Error('Não foi possível localizar a folha selecionada no portal.');
            }

            let btnBaixarName = PortalClient._encontrarBotaoBaixarContracheque(docContra);

            // Passo 3: dispara rowSelect AJAX no PrimeFaces DataTable para habilitar o botão "Baixar" e selecionar no bean
            const xmlSelect = await PortalClient.postJsfAjax(actionContra, {
                ...formContraData.campos,
                'javax.faces.partial.ajax': 'true',
                'javax.faces.source': 'formulario:tabelaResultado',
                'javax.faces.partial.execute': 'formulario:tabelaResultado',
                'javax.faces.partial.render': 'formulario:panelOpcoes',
                'javax.faces.behavior.event': 'rowSelect',
                'javax.faces.partial.event': 'rowSelect',
                'formulario:tabelaResultado_instantSelectedRowKey': targetRowKey,
                'formulario:tabelaResultado_selection': targetRowKey
            });

            if (
                /IDENTIFICA[ÇC][ÃA]O DO USU[ÁA]RIO/i.test(xmlSelect) ||
                /<redirect\s+url="[^"]*login/i.test(xmlSelect)
            ) {
                throw new Error('Sessão expirada. Faça login novamente.');
            }

            // Extrai novo ViewState e confirma o botão "Baixar" habilitado no update do panelOpcoes
            const vsMatch = xmlSelect.match(
                /<update[^>]*javax\.faces\.ViewState[^>]*><!\[CDATA\[([\s\S]*?)\]\]>/i
            );
            const viewStateAtualizado =
                (vsMatch && vsMatch[1].trim()) || formContraData.campos['javax.faces.ViewState'];

            const painelMatch = xmlSelect.match(
                /<update[^>]*id="formulario:panelOpcoes"[^>]*><!\[CDATA\[([\s\S]*?)\]\]>/i
            );
            if (painelMatch && painelMatch[1]) {
                const fragDoc = Utils.parseHtml(painelMatch[1]);
                const btnAtualizado = PortalClient._encontrarBotaoBaixarContracheque(fragDoc);
                if (btnAtualizado) {
                    btnBaixarName = btnAtualizado;
                }
            }

            if (!btnBaixarName) {
                throw new Error('Botão "Baixar" não localizado na tela de Contracheque.');
            }

            // Passo 4: POST multipart/form-data clássico que devolve os bytes do PDF diretamente no corpo
            const fd = new FormData();
            Object.entries(formContraData.campos).forEach(([k, v]) => {
                if (k === 'javax.faces.ViewState' || k === 'formulario:tabelaResultado_selection') {
                    return;
                }
                fd.append(k, String(v ?? ''));
            });
            fd.append('formulario:tabelaResultado_selection', targetRowKey);
            if (viewStateAtualizado) {
                fd.append('javax.faces.ViewState', viewStateAtualizado);
            }
            fd.append(btnBaixarName, '');

            const respPdf = await fetch(actionContra, {
                method: 'POST',
                credentials: 'same-origin',
                body: fd
            });
            if (!respPdf.ok) {
                throw new Error(`HTTP ${respPdf.status} ao gerar o PDF do contracheque.`);
            }

            const buf = await respPdf.arrayBuffer();
            const bytes = new Uint8Array(buf);
            const ehPdf =
                bytes.length > 5 &&
                bytes[0] === 0x25 &&
                bytes[1] === 0x50 &&
                bytes[2] === 0x44 &&
                bytes[3] === 0x46 &&
                bytes[4] === 0x2d;

            if (!ehPdf) {
                const texto = new TextDecoder('utf-8', { fatal: false }).decode(
                    bytes.slice(0, 2048)
                );
                if (/IDENTIFICA[ÇC][ÃA]O DO USU[ÁA]RIO/i.test(texto)) {
                    throw new Error('Sessão expirada. Faça login novamente.');
                }
                throw new Error('O portal não retornou um PDF válido para esta folha.');
            }

            return new Blob([buf], { type: 'application/pdf' });
        },

        async carregarFrequenciaAnual({ forceRefresh = false } = {}) {
            const agora = FeriasAnual.obterAgora();
            const anoAtual = agora.getFullYear();
            const matricula = state.perfil?.matricula || '';

            if (!forceRefresh) {
                const cached = CalendarioHome.lerCache(matricula, anoAtual);
                if (cached) {
                    return cached;
                }
            }

            const html = await PortalClient.fetchHtml(URLS.frequenciaAnual);
            const doc = Utils.parseHtml(html);
            Probatorio.capturarDeDocumento(doc, matricula);

            const dadosAtual = FrequenciaAnual.extrairDadosDeDoc(doc, anoAtual);
            if (!dadosAtual) {
                throw new Error('Tabela de Frequência Anual não encontrada.');
            }

            const anoAtualCompacto = FrequenciaAnual.serializarParaCache(dadosAtual);
            const anos = { [anoAtualCompacto.ano]: anoAtualCompacto };

            // Em dezembro, se algum evento encosta no fim do ano ou se não há mais eventos no ano atual,
            // tenta consultar automaticamente o ano seguinte (ex.: Recesso 21/12 a 06/01) com fallback gracioso
            const gruposAtuais = CalendarioHome.agruparEventos(anos);
            const proximosAtuais = CalendarioHome.selecionarProximos(gruposAtuais, agora);
            const encostaFimAno = anoAtualCompacto.dias.some(
                (d) =>
                    d.m === 11 &&
                    d.d >= 28 &&
                    !CalendarioHome.ehCategoriaIgnorada(d.k, '')
            );
            const deveBuscarAnoSeguinte =
                agora.getMonth() === 11 || encostaFimAno || proximosAtuais.length === 0;

            if (deveBuscarAnoSeguinte) {
                try {
                    const anoSeguinte = anoAtualCompacto.ano + 1;
                    const anoSegObj = await PortalClient.carregarFrequenciaAnualAnoSeguinte(
                        doc,
                        anoAtualCompacto,
                        anoSeguinte
                    );
                    if (anoSegObj) {
                        anos[anoSeguinte] = anoSegObj;
                    }
                } catch (_) {
                    // Fallback silencioso: mantém apenas o ano atual
                }
            }

            CalendarioHome.salvarCache(matricula, anos);
            return anos;
        },

        async carregarFrequenciaAnualAnoSeguinte(docInicial, anoAtualCompacto, anoSeguinte) {
            const form = docInicial.getElementById('formulario') || docInicial.querySelector('form');
            const viewState = form?.querySelector('input[name="javax.faces.ViewState"]')?.value;
            const autoEl = form?.querySelector('.ui-autocomplete');
            const textInp = autoEl?.querySelector('.ui-autocomplete-input, input[type="text"]');
            const hidInp = autoEl?.querySelector('input[type="hidden"]');
            const panelOpcoes =
                docInicial.getElementById('formulario:panelOpcoes') ||
                docInicial.querySelector('.botoes_acao');
            const btnGerar = panelOpcoes?.querySelector('button[type="submit"], button');
            const btnName = btnGerar?.getAttribute('name') || btnGerar?.getAttribute('id');

            if (!form || !viewState || (!textInp && !hidInp) || !btnName) {
                return null;
            }

            const params = new URLSearchParams();
            form.querySelectorAll('input[name]').forEach((inp) => {
                const name = inp.getAttribute('name');
                const type = (inp.getAttribute('type') || 'text').toLowerCase();
                if (!name || type === 'submit' || type === 'button' || type === 'image') return;
                params.set(name, inp.value || '');
            });

            params.set(form.getAttribute('name') || 'formulario', form.getAttribute('name') || 'formulario');
            if (textInp?.getAttribute('name')) params.set(textInp.getAttribute('name'), String(anoSeguinte));
            if (hidInp?.getAttribute('name')) params.set(hidInp.getAttribute('name'), String(anoSeguinte));
            params.set(btnName, '');
            params.set('javax.faces.ViewState', viewState);

            const response = await fetch(URLS.frequenciaAnual, {
                method: 'POST',
                credentials: 'same-origin',
                headers: {
                    'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8'
                },
                body: params.toString()
            });

            if (!response.ok) return null;
            const text = await response.text();
            if (!text || /IDENTIFICA[ÇC][ÃA]O DO USU[ÁA]RIO/i.test(text)) return null;

            let docNext = null;
            if (/<partial-response/i.test(text)) {
                const xmlDoc = new DOMParser().parseFromString(text, 'text/xml');
                const updates = Array.from(xmlDoc.querySelectorAll('update'))
                    .map((u) => u.textContent || '')
                    .join('\n');
                if (updates) {
                    docNext = Utils.parseHtml(updates);
                }
            } else {
                docNext = Utils.parseHtml(text);
            }

            if (!docNext || !docNext.querySelector('table.frequenciaAnual')) {
                return null;
            }

            // Verifica se o servidor realmente devolveu o anoSeguinte (evita duplicar o ano atual quando ano+1 ainda não existe)
            const anoDetectado = FrequenciaAnual.detectarAno(docNext, null);
            if (anoDetectado && anoDetectado !== anoSeguinte) {
                return null;
            }

            const dadosSeg = FrequenciaAnual.extrairDadosDeDoc(docNext, anoSeguinte);
            if (!dadosSeg) return null;

            const compactoSeg = FrequenciaAnual.serializarParaCache(dadosSeg);
            compactoSeg.ano = anoSeguinte;

            // Trava extra caso o input de ano não tenha vindo no fragmento AJAX: evita eco idêntico do ano atual
            const sigAtual = anoAtualCompacto.dias.map((d) => `${d.m}-${d.d}-${d.k}`).join('|');
            const sigSeg = compactoSeg.dias.map((d) => `${d.m}-${d.d}-${d.k}`).join('|');
            if (!anoDetectado && sigAtual && sigAtual === sigSeg) {
                return null;
            }

            return compactoSeg.dias.length > 0 ? compactoSeg : null;
        },

        _extrairBotoesOpcoesTabela(root) {
            const res = { inserir: '', editar: '', detalhar: '', excluir: '', meta: {} };
            if (!root) return res;
            const painel = root.querySelector('#formulario\\:panelOpcoes') || root;
            const botoes = Array.from(painel.querySelectorAll('button, input[type="submit"], a.ui-commandlink'));
            const registrar = (chave, b, name) => {
                if (res[chave]) return;
                res[chave] = name;
                const onclick = b.getAttribute('onclick') || '';
                res.meta[chave] = {
                    name,
                    isAjax: /PrimeFaces\.ab\s*\(/i.test(onclick),
                    onclick
                };
            };
            botoes.forEach((b) => {
                const name = b.getAttribute('name') || b.id || '';
                if (!name) return;
                const cls = String(b.className || '').toLowerCase();
                const txt = PortalClient._normalizarTexto(b.textContent || b.value || '');
                if (cls.includes('btn_inserir') || txt === 'inserir' || txt === 'novo') {
                    registrar('inserir', b, name);
                } else if (cls.includes('btn_editar') || txt === 'editar' || txt === 'alterar') {
                    registrar('editar', b, name);
                } else if (cls.includes('btn_detalhar') || txt === 'detalhar' || txt === 'visualizar') {
                    registrar('detalhar', b, name);
                } else if (cls.includes('btn_excluir') || txt === 'excluir' || txt === 'remover') {
                    registrar('excluir', b, name);
                }
            });
            return res;
        },

        _extrairLinhasTabelaGenerica(doc) {
            if (!doc) return { headers: [], rows: [] };
            const headers = Array.from(
                doc.querySelectorAll('#formulario\\:tabelaResultado_head th, #formulario\\:tabelaResultado thead th')
            ).map((th) => (th.textContent || '').replace(/\s+/g, ' ').trim());

            const trs = Array.from(
                doc.querySelectorAll('#formulario\\:tabelaResultado_data tr')
            ).filter((tr) => !tr.classList.contains('ui-datatable-empty-message'));

            const rows = trs
                .map((tr) => {
                    const cells = Array.from(tr.querySelectorAll('td')).map((td) =>
                        (td.textContent || '').replace(/\s+/g, ' ').trim()
                    );
                    const rowKey = tr.getAttribute('data-rk') || '';
                    if (cells.length === 0 || cells.every((c) => !c)) return null;
                    return { rowKey, cells };
                })
                .filter(Boolean);

            return { headers, rows };
        },

        async listarTabelaCurriculum(listUrl) {
            const resp = await fetch(listUrl, { method: 'GET', credentials: 'same-origin' });
            if (!resp.ok) {
                throw new Error(`HTTP ${resp.status} ao consultar seção do Curriculum Vitae.`);
            }
            const htmlRaw = await resp.text();
            if (/IDENTIFICA[ÇC][ÃA]O DO USU[ÁA]RIO/i.test(htmlRaw)) {
                throw new Error('Sessão expirada. Faça login novamente.');
            }
            const res = await PortalClient._seguirRedirectHtmlSeNecessario(
                htmlRaw,
                resp.url || listUrl
            );
            const doc = res.doc;
            let parsed = PortalClient._extrairLinhasTabelaGenerica(doc);

            // Se houver mais de 1 página no paginador do PrimeFaces, busca 100 registros de uma vez via AJAX
            const paginas = doc.querySelectorAll('#formulario\\:tabelaResultado .ui-paginator-page');
            if (paginas.length > 1) {
                const formData = PortalClient._coletarCamposForm(doc, 'formulario');
                if (formData && formData.campos['javax.faces.ViewState']) {
                    try {
                        const xmlPag = await PortalClient.postJsfAjax(formData.action || listUrl, {
                            ...formData.campos,
                            'javax.faces.partial.ajax': 'true',
                            'javax.faces.source': 'formulario:tabelaResultado',
                            'javax.faces.partial.execute': 'formulario:tabelaResultado',
                            'javax.faces.partial.render': 'formulario:tabelaResultado',
                            'formulario:tabelaResultado': 'formulario:tabelaResultado',
                            'formulario:tabelaResultado_pagination': 'true',
                            'formulario:tabelaResultado_first': '0',
                            'formulario:tabelaResultado_rows': '100',
                            'formulario:tabelaResultado_encodeFeature': 'true',
                            'formulario:tabelaResultado_rppDD': '100'
                        });
                        const updMatch = xmlPag.match(
                            /<update[^>]*id="formulario:tabelaResultado"[^>]*><!\[CDATA\[([\s\S]*?)\]\]>/i
                        );
                        if (updMatch && updMatch[1]) {
                            const frag = Utils.parseHtml(
                                `<table><tbody id="formulario:tabelaResultado_data">${updMatch[1]}</tbody></table>`
                            );
                            const expanded = PortalClient._extrairLinhasTabelaGenerica(frag);
                            if (expanded.rows.length > parsed.rows.length) {
                                parsed = { headers: parsed.headers, rows: expanded.rows };
                            }
                        }
                    } catch (_) {
                        // Mantém primeira página caso a expansão de paginação falhe
                    }
                }
            }

            return parsed;
        },

        async inicializarSubtelaCurriculum(rotulosSubmenu) {
            // Passo 0: busca uma Home fresca para ViewState e campoHashPaginaMenu válidos
            const respHome = await fetch(URLS.home, { method: 'GET', credentials: 'same-origin' });
            if (!respHome.ok) {
                throw new Error(`HTTP ${respHome.status} ao inicializar sessão do portal.`);
            }
            const homeHtmlRaw = await respHome.text();
            if (/IDENTIFICA[ÇC][ÃA]O DO USU[ÁA]RIO/i.test(homeHtmlRaw)) {
                throw new Error('Sessão expirada. Faça login novamente.');
            }
            const resHome = await PortalClient._seguirRedirectHtmlSeNecessario(
                homeHtmlRaw,
                respHome.url || URLS.home
            );
            const docHome = resHome.doc;

            // Passo 1: submete #formMenu -> "Curriculum Vitae"
            const escopoMenu =
                docHome.querySelector('#formMenu, .page-sidebar, .page-sidebar-menu') || docHome;
            const linkCv = PortalClient._encontrarLinkPorRotulo(escopoMenu, ['Curriculum Vitae']);
            if (!linkCv) {
                throw new Error('Menu "Curriculum Vitae" não localizado na barra lateral.');
            }
            const subInfo = PortalClient._extrairSubmitPrimeFaces(linkCv);
            const formMenuData = PortalClient._coletarCamposForm(docHome, subInfo?.formId);
            if (!subInfo || !formMenuData) {
                throw new Error('Não foi possível preparar a navegação do menu Curriculum Vitae.');
            }

            const resMenu = await PortalClient._postForm(
                formMenuData.action || URLS.home,
                { ...formMenuData.campos, ...subInfo.params },
                formMenuData.enctype
            );

            // Passo 2: em paginaListarMenu.jsf, submete o item desejado (ex.: Experiência Profissional)
            const linkSub = PortalClient._encontrarLinkPorRotulo(
                resMenu.doc.getElementById('formulario') || resMenu.doc,
                Array.isArray(rotulosSubmenu) ? rotulosSubmenu : [rotulosSubmenu]
            );
            if (!linkSub) {
                throw new Error(`Submenu "${rotulosSubmenu}" não localizado em Curriculum Vitae.`);
            }
            const subItemInfo = PortalClient._extrairSubmitPrimeFaces(linkSub);
            const formMenuLista = PortalClient._coletarCamposForm(resMenu.doc, subItemInfo?.formId);
            if (!subItemInfo || !formMenuLista) {
                throw new Error('Formulário do submenu de Curriculum Vitae não encontrado.');
            }

            const resPesq = await PortalClient._postForm(
                formMenuLista.action || '/sightWebPortal/view/xhtml/paginaListarMenu.jsf',
                { ...formMenuLista.campos, ...subItemInfo.params },
                formMenuLista.enctype
            );

            const formPesq = PortalClient._coletarCamposForm(resPesq.doc, 'formulario');
            if (!formPesq) {
                throw new Error('Formulário da tela de listagem do Curriculum Vitae não encontrado.');
            }

            return {
                doc: resPesq.doc,
                url: resPesq.url,
                action: formPesq.action || resPesq.url,
                enctype: formPesq.enctype || 'multipart/form-data',
                campos: formPesq.campos,
                botoes: PortalClient._extrairBotoesOpcoesTabela(resPesq.doc)
            };
        },

        async selecionarLinhaTabelaCurriculum(ctx, targetRowKey) {
            if (!ctx || !targetRowKey) {
                throw new Error('Registro selecionado inválido.');
            }

            // Se a linha estiver em outra página (>10 registros), expande para 100 antes do rowSelect
            let camposAtuais = { ...ctx.campos };
            const jaVisivel = Boolean(
                ctx.doc?.querySelector(
                    `#formulario\\:tabelaResultado_data tr[data-rk="${String(targetRowKey).replace(/"/g, '')}"]`
                )
            );
            if (!jaVisivel && ctx.doc?.querySelectorAll('#formulario\\:tabelaResultado .ui-paginator-page').length > 1) {
                const xmlPag = await PortalClient.postJsfAjax(ctx.action, {
                    ...camposAtuais,
                    'javax.faces.partial.ajax': 'true',
                    'javax.faces.source': 'formulario:tabelaResultado',
                    'javax.faces.partial.execute': 'formulario:tabelaResultado',
                    'javax.faces.partial.render': 'formulario:tabelaResultado',
                    'formulario:tabelaResultado': 'formulario:tabelaResultado',
                    'formulario:tabelaResultado_pagination': 'true',
                    'formulario:tabelaResultado_first': '0',
                    'formulario:tabelaResultado_rows': '100',
                    'formulario:tabelaResultado_encodeFeature': 'true',
                    'formulario:tabelaResultado_rppDD': '100'
                });
                const vsPag = xmlPag.match(
                    /<update[^>]*javax\.faces\.ViewState[^>]*><!\[CDATA\[([\s\S]*?)\]\]>/i
                );
                if (vsPag && vsPag[1]) {
                    camposAtuais['javax.faces.ViewState'] = vsPag[1].trim();
                }
            }

            const xmlSel = await PortalClient.postJsfAjax(ctx.action, {
                ...camposAtuais,
                'javax.faces.partial.ajax': 'true',
                'javax.faces.source': 'formulario:tabelaResultado',
                'javax.faces.partial.execute': 'formulario:tabelaResultado',
                'javax.faces.partial.render': 'formulario:panelOpcoes',
                'javax.faces.behavior.event': 'rowSelect',
                'javax.faces.partial.event': 'rowSelect',
                'formulario:tabelaResultado_instantSelectedRowKey': String(targetRowKey),
                'formulario:tabelaResultado_selection': String(targetRowKey)
            });

            if (
                /IDENTIFICA[ÇC][ÃA]O DO USU[ÁA]RIO/i.test(xmlSel) ||
                /<redirect\s+url="[^"]*login/i.test(xmlSel)
            ) {
                throw new Error('Sessão expirada. Faça login novamente.');
            }

            const vsMatch = xmlSel.match(
                /<update[^>]*javax\.faces\.ViewState[^>]*><!\[CDATA\[([\s\S]*?)\]\]>/i
            );
            if (vsMatch && vsMatch[1]) {
                camposAtuais['javax.faces.ViewState'] = vsMatch[1].trim();
            }
            camposAtuais['formulario:tabelaResultado_selection'] = String(targetRowKey);

            let botoes = {
                ...ctx.botoes,
                meta: { ...(ctx.botoes?.meta || {}) }
            };
            const painelMatch = xmlSel.match(
                /<update[^>]*id="formulario:panelOpcoes"[^>]*><!\[CDATA\[([\s\S]*?)\]\]>/i
            );
            if (painelMatch && painelMatch[1]) {
                const frag = Utils.parseHtml(painelMatch[1]);
                const atualizados = PortalClient._extrairBotoesOpcoesTabela(frag);
                botoes = {
                    inserir: atualizados.inserir || botoes.inserir,
                    editar: atualizados.editar || botoes.editar,
                    detalhar: atualizados.detalhar || botoes.detalhar,
                    excluir: atualizados.excluir || botoes.excluir,
                    meta: {
                        ...botoes.meta,
                        ...(atualizados.meta || {})
                    }
                };
            }

            return { campos: camposAtuais, botoes };
        },

        _extrairUrlRedirectStub(html, currentUrl) {
            const curHtml = String(html || '');
            const curUrl = currentUrl || window.location.href;
            const ehStub =
                /\/gerarHash\//i.test(curUrl) ||
                (curHtml.length < 2500 &&
                    /valorHashPagina|http-equiv=["']?refresh|location(?:\.href|\.replace)?\s*[=(]/i.test(
                        curHtml
                    ));
            if (!ehStub) return null;

            let nextUrl = null;
            const metaMatch = curHtml.match(
                /content\s*=\s*["'][^"']*url\s*=\s*['"]?([^"'\s>]+)['"]?["']/i
            );
            if (metaMatch && metaMatch[1]) nextUrl = metaMatch[1];

            if (!nextUrl) {
                const jsMatch = curHtml.match(
                    /(?:window\.|document\.|top\.|parent\.)?location(?:\.href|\.replace)?\s*(?:=|\()\s*['"]([^'"]+)['"]/i
                );
                if (jsMatch && jsMatch[1]) nextUrl = jsMatch[1];
            }

            if (!nextUrl) {
                const hashMatch = curHtml.match(/['"]([^'"]+\.jsf\?[^'"]+)['"]/i);
                if (hashMatch && hashMatch[1]) nextUrl = hashMatch[1];
            }

            if (!nextUrl && /<form\b/i.test(curHtml)) {
                const stubDoc = Utils.parseHtml(curHtml);
                const stubForm = stubDoc.querySelector('form');
                const action = stubForm?.getAttribute('action') || '';
                if (action && (stubForm.getAttribute('method') || 'GET').toUpperCase() === 'GET') {
                    const u = new URL(action, curUrl);
                    stubForm.querySelectorAll('input[name]').forEach((inp) => {
                        u.searchParams.set(inp.getAttribute('name'), inp.getAttribute('value') ?? inp.value ?? '');
                    });
                    nextUrl = u.toString();
                }
            }

            if (!nextUrl) return null;
            return new URL(nextUrl.replace(/&amp;/g, '&'), curUrl).toString();
        },

        async _resolverRedirectParaIframe(html, currentUrl, maxHops = 3) {
            let curHtml = html;
            let curUrl = currentUrl || window.location.href;
            for (let hop = 0; hop < maxHops; hop++) {
                const nextUrl = PortalClient._extrairUrlRedirectStub(curHtml, curUrl);
                if (!nextUrl) break;
                if (/login/i.test(nextUrl)) {
                    throw new Error('Sessão expirada. Faça login novamente.');
                }
                if (!/\/gerarHash\//i.test(nextUrl)) {
                    // Para antes de consumir a página final: o iframe fará o GET único da tela manterCurriculum*.jsf com o token de hash
                    return { tipo: 'url', url: nextUrl };
                }
                const resp = await fetch(nextUrl, { method: 'GET', credentials: 'same-origin' });
                if (!resp.ok) {
                    throw new Error(`HTTP ${resp.status} ao resolver redirecionamento do formulário.`);
                }
                curHtml = await resp.text();
                curUrl = resp.url || nextUrl;
                if (/IDENTIFICA[ÇC][ÃA]O DO USU[ÁA]RIO/i.test(curHtml)) {
                    throw new Error('Sessão expirada. Faça login novamente.');
                }
            }
            return { tipo: 'html', url: curUrl, html: curHtml };
        },

        async resolverFormularioCurriculum(ctx, camposSubmit, btnName, btnMeta = null) {
            const tentarAjax = async () => {
                const xml = await PortalClient.postJsfAjax(ctx.action, {
                    ...camposSubmit,
                    'javax.faces.partial.ajax': 'true',
                    'javax.faces.source': btnName,
                    'javax.faces.partial.execute': '@all',
                    'javax.faces.partial.render': '@all',
                    [btnName]: btnName
                });
                if (/IDENTIFICA[ÇC][ÃA]O DO USU[ÁA]RIO/i.test(xml) || /<redirect\s+url="[^"]*login/i.test(xml)) {
                    throw new Error('Sessão expirada. Faça login novamente.');
                }
                const redMatch = xml.match(/<redirect\s+url="([^"]+)"/i);
                if (redMatch && redMatch[1]) {
                    const redUrl = new URL(redMatch[1].replace(/&amp;/g, '&'), ctx.action).toString();
                    if (/\/gerarHash\//i.test(redUrl)) {
                        const r = await fetch(redUrl, { method: 'GET', credentials: 'same-origin' });
                        if (!r.ok) throw new Error(`HTTP ${r.status} ao abrir formulário.`);
                        const h = await r.text();
                        return PortalClient._resolverRedirectParaIframe(h, r.url || redUrl);
                    }
                    return { tipo: 'url', url: redUrl };
                }
                return null;
            };

            const tentarPostClassico = async () => {
                const res = await PortalClient._postForm(
                    ctx.action,
                    { ...camposSubmit, [btnName]: '' },
                    ctx.enctype,
                    false
                );
                const resolvido = await PortalClient._resolverRedirectParaIframe(res.html, res.url);
                if (resolvido.tipo === 'url') {
                    return resolvido;
                }
                if (/manterCurriculum/i.test(resolvido.url)) {
                    return { tipo: 'url', url: resolvido.url };
                }
                if (/salvar_tela_insercao|btn_salvar/i.test(resolvido.html || '')) {
                    return { tipo: 'forward', url: resolvido.url };
                }
                return null;
            };

            const executarSeguro = async (fn) => {
                try {
                    return await fn();
                } catch (err) {
                    if (/sess[ãa]o expirada/i.test(err?.message || '')) throw err;
                    return null;
                }
            };

            if (btnMeta?.isAjax) {
                const rAjax = await executarSeguro(tentarAjax);
                if (rAjax && (rAjax.tipo === 'forward' || !/pesquisarCurriculum/i.test(rAjax.url || ''))) {
                    return rAjax;
                }
                const rPost = await executarSeguro(tentarPostClassico);
                if (rPost) return rPost;
                return rAjax || { tipo: 'forward' };
            }

            const rPost = await executarSeguro(tentarPostClassico);
            if (rPost && (rPost.tipo === 'forward' || !/pesquisarCurriculum/i.test(rPost.url || ''))) {
                return rPost;
            }
            const rAjax = await executarSeguro(tentarAjax);
            if (rAjax) return rAjax;
            return rPost || { tipo: 'forward' };
        },

        async excluirRegistroCurriculum(rotulosSubmenu, targetRowKey) {
            const ctx = await PortalClient.inicializarSubtelaCurriculum(rotulosSubmenu);
            const sel = await PortalClient.selecionarLinhaTabelaCurriculum(ctx, targetRowKey);
            const btnExcluir = sel.botoes.excluir;
            if (!btnExcluir) {
                throw new Error('Botão "Excluir" não localizado para este registro.');
            }

            const xmlDel = await PortalClient.postJsfAjax(ctx.action, {
                ...sel.campos,
                'javax.faces.partial.ajax': 'true',
                'javax.faces.source': btnExcluir,
                'javax.faces.partial.execute': '@all',
                'javax.faces.partial.render': 'formulario:tabelaResultado formulario:msg',
                [btnExcluir]: btnExcluir
            });

            if (
                /IDENTIFICA[ÇC][ÃA]O DO USU[ÁA]RIO/i.test(xmlDel) ||
                /<redirect\s+url="[^"]*login/i.test(xmlDel)
            ) {
                throw new Error('Sessão expirada. Faça login novamente.');
            }

            const msgMatch = xmlDel.match(
                /<update[^>]*id="formulario:msg"[^>]*><!\[CDATA\[([\s\S]*?)\]\]>/i
            );
            if (msgMatch && /ui-messages-error/i.test(msgMatch[1])) {
                const msgDoc = Utils.parseHtml(msgMatch[1]);
                const errTxt = (msgDoc.querySelector('.ui-messages-error-summary, .ui-messages-error-detail')?.textContent || '').trim();
                throw new Error(errTxt || 'O portal recusou a exclusão deste registro.');
            }

            return true;
        }
    };

    /* =========================================================================
       6. PARSERS PUROS (Baseados na estrutura real do SIGESP/PrimeFaces 4)
    ========================================================================= */

    const Parsers = {
        perfil(rootDoc) {
            const imagemEl = rootDoc.querySelector('.imagemFicha img');
            const dadosEl = rootDoc.querySelector('.dadosFicha');

            const campos = {};
            const listaCampos = [];

            if (dadosEl) {
                // Pares de cabeçalho grande (Nome, Matrícula)
                dadosEl.querySelectorAll('.cabecalhoFuncionarioNegritoGrande').forEach((labelEl) => {
                    const rotulo = labelEl.textContent.replace(/:\s*$/, '').trim();
                    const chave = rotulo.toLowerCase();
                    const valorEl = labelEl.nextElementSibling;
                    if (chave && valorEl) {
                        const valor = valorEl.textContent.trim();
                        campos[chave] = valor;
                    }
                });

                // Pares de campos padrão (todos os dados pessoais e funcionais da ficha original)
                dadosEl.querySelectorAll('.cabecalhoFuncionarioNegrito').forEach((labelEl) => {
                    const rotulo = labelEl.textContent.replace(/:\s*$/, '').trim();
                    const chave = rotulo.toLowerCase();
                    const valorEl = labelEl.nextElementSibling;
                    if (chave && valorEl) {
                        const valor = valorEl.textContent.trim();
                        campos[chave] = valor;
                        if (valor) {
                            listaCampos.push({ chave, rotulo, valor });
                        }
                    }
                });
            }

            const chavesFuncionais = new Set([
                'vínculo',
                'vinculo',
                'vínculo selecionado',
                'vinculo selecionado',
                'forma ingresso',
                'ingresso',
                'divisão',
                'divisao',
                'situação',
                'situacao',
                'lotação',
                'lotacao',
                'cargo efetivo atual',
                'nome categoria funcional',
                'cargo',
                'função/cargo comissionado',
                'funcao/cargo comissionado',
                'padrão',
                'padrao',
                'classe',
                'nomeação',
                'nomeacao',
                'posse',
                'exercício',
                'exercicio',
                'escolaridade',
                'desligado'
            ]);

            const funcionais = [];
            const pessoais = [];
            listaCampos.forEach((item) => {
                if (chavesFuncionais.has(item.chave)) {
                    funcionais.push(item);
                } else {
                    pessoais.push(item);
                }
            });

            const nome = campos['nome'] || 'Servidor(a) TCEMG';
            const matricula = campos['matrícula'] || campos['matricula'] || '';
            const lotacao = campos['lotação'] || campos['lotacao'] || '';
            const cargoEfetivo =
                campos['cargo efetivo atual'] ||
                campos['nome categoria funcional'] ||
                campos['cargo'] ||
                '';
            const cargoComissionado =
                campos['função/cargo comissionado'] || campos['funcao/cargo comissionado'] || '';
            const vinculo =
                campos['vínculo'] ||
                campos['vinculo'] ||
                campos['vínculo selecionado'] ||
                campos['vinculo selecionado'] ||
                '';
            const formaIngresso = campos['forma ingresso'] || '';
            const dataExercicio = campos['exercício'] || campos['exercicio'] || '';
            const desligado = campos['desligado'] || '';

            return {
                fotoSrc: imagemEl?.getAttribute('src') || '',
                nome,
                matricula,
                lotacao,
                cargo: cargoEfetivo || cargoComissionado || 'Servidor(a)',
                cargoComissionado:
                    cargoComissionado && cargoComissionado !== cargoEfetivo
                        ? cargoComissionado
                        : '',
                vinculo,
                formaIngresso,
                dataExercicio,
                desligado,
                detalhes: {
                    funcionais,
                    pessoais
                }
            };
        },

        ponto(doc) {
            const linhas = doc.querySelectorAll('#formulario\\:tabelaResultado_data tr');
            const registros = [];

            linhas.forEach((tr) => {
                if (tr.classList.contains('ui-datatable-empty-message')) {
                    return;
                }
                const tds = tr.querySelectorAll('td');
                if (tds.length < 2) return;

                const entrada = (tds[0]?.textContent || '').trim();
                const saida = (tds[1]?.textContent || '').trim();
                const status = (tds[5]?.textContent || '').trim();

                if (!entrada || !Utils.parseDataHora(entrada)) return;

                registros.push({ entrada, saida, status });
            });

            return registros;
        },

        bancoResumo(doc) {
            // Observado no estilo.css real: positivo = .saldoHorasPositivas | negativo = .saldoHorasNegativo (singular)
            const elPos = doc.querySelector('.saldoHorasPositivas');
            const elNeg = doc.querySelector('.saldoHorasNegativo, .saldoHorasNegativas');

            let saldo = '00h00m';
            let tipoSaldo = 'neutro';

            if (elNeg && elNeg.textContent.trim()) {
                saldo = elNeg.textContent.trim();
                tipoSaldo = Utils.ehMaiorQueZeroHoras(saldo) ? 'negativo' : 'neutro';
            } else if (elPos && elPos.textContent.trim()) {
                saldo = elPos.textContent.trim();
                tipoSaldo = Utils.ehMaiorQueZeroHoras(saldo) ? 'positivo' : 'neutro';
            }

            const viewState =
                doc.querySelector('input[name="javax.faces.ViewState"]')?.value || null;

            const linkMesAtual = doc.querySelector('.negrito')?.closest('a');
            const sourceId = linkMesAtual?.id || null;

            return {
                saldo,
                tipoSaldo,
                viewState,
                sourceId
            };
        },

        bancoDetalhesXml(xmlText) {
            const resultado = {
                expirar: '00h00m',
                descontar: '00h00m',
                realizadasPositivas: null,
                compensadasPositivas: null,
                mesReferencia: null
            };

            // Extrai o HTML dentro do CDATA de formulario:dlgBanco sem depender de regex frágil
            const cdataMatch = xmlText.match(
                /<update[^>]+id=["']formulario:dlgBanco["'][^>]*>\s*<!\[CDATA\[([\s\S]*?)\]\]>\s*<\/update>/i
            );
            const htmlInterno = cdataMatch ? cdataMatch[1] : xmlText;
            const doc = Utils.parseHtml(htmlInterno);

            const tituloPainel = doc.querySelector('.ui-panel-title')?.textContent?.trim();
            if (tituloPainel) {
                const mesMatch = tituloPainel.match(/Banco de Horas\s*-\s*(.+)$/i);
                if (mesMatch) {
                    resultado.mesReferencia = mesMatch[1].trim();
                }
            }

            doc.querySelectorAll('tr').forEach((tr) => {
                const tds = tr.querySelectorAll('td');
                if (tds.length < 2) return;
                const rotulo = (tds[0].textContent || '').trim().toLowerCase();
                const valor = (tds[1].textContent || '').trim();
                if (!valor || !/\d{1,3}h\d{2}m/i.test(valor)) return;

                if (rotulo.includes('horas positivas a expirar')) {
                    resultado.expirar = valor;
                } else if (rotulo.includes('horas negativas a descontar')) {
                    resultado.descontar = valor;
                } else if (rotulo.includes('horas positivas realizadas')) {
                    resultado.realizadasPositivas = valor;
                } else if (rotulo.includes('horas positivas compensadas')) {
                    resultado.compensadasPositivas = valor;
                }
            });

            return resultado;
        },

        contracheque(doc) {
            const linhas = Array.from(
                doc.querySelectorAll('#formulario\\:tabelaResultado_data tr')
            ).filter((tr) => !tr.classList.contains('ui-datatable-empty-message'));

            if (linhas.length === 0) {
                return null;
            }

            const extrairLinha = (tr) => {
                const tds = tr.querySelectorAll('td');
                const codigo = (tds[0]?.textContent || '').trim();
                const descricao = (tds[1]?.textContent || '').trim();
                const rowKey = tr.getAttribute('data-rk') || '';

                if (!codigo && !descricao) return null;

                const competenciaLimpa = Utils.capitalizarPrimeira(
                    descricao.replace(/^Folha de\s+/i, '') || codigo
                );

                let mesAtual = false;
                let ehDecimoTerceiro = false;
                const match = codigo.match(/^(\d{2})\/(\d{4})(?:-(\d+))?/);
                if (match) {
                    const mes = Number(match[1]);
                    const ano = Number(match[2]);
                    const sufixo = match[3] || '';
                    const hoje = new Date();
                    const mesHoje = hoje.getMonth() + 1;
                    const anoHoje = hoje.getFullYear();

                    // Em junho: 06/AAAA-013 (adiantamento); em novembro/dezembro: 13/AAAA-* (13º salário)
                    ehDecimoTerceiro = mes === 13 || sufixo === '013';
                    mesAtual =
                        ano === anoHoje &&
                        (mes === mesHoje || (mes === 13 && mesHoje >= 11));
                }

                return {
                    codigo,
                    descricao,
                    competencia: competenciaLimpa,
                    mesAtual,
                    ehDecimoTerceiro,
                    rowKey
                };
            };

            const itens = linhas.map(extrairLinha).filter(Boolean);
            if (itens.length === 0) return null;

            return {
                ultimo: itens[0],
                anteriores: itens.slice(1, 3)
            };
        }
    };

    /* =========================================================================
       7. DOMÍNIO: CÁLCULO DE JORNADA
    ========================================================================= */

    const Domain = {
        calcularJornada(registros, agora, jornadaDiariaMinutos) {
            const hojeStr = Utils.formatarDataChave(agora);
            const jornadaSegundos = jornadaDiariaMinutos * 60;

            const registrosHoje = registros
                .filter((r) => r.entrada.startsWith(hojeStr))
                .map((r) => ({
                    ...r,
                    entradaDate: Utils.parseDataHora(r.entrada),
                    saidaDate: r.saida ? Utils.parseDataHora(r.saida) : null
                }))
                .filter((r) => r.entradaDate)
                .sort((a, b) => a.entradaDate.getTime() - b.entradaDate.getTime());

            let segundosTrabalhados = 0;

            registrosHoje.forEach((r) => {
                const fim = r.saidaDate || agora;
                const delta = Math.max(0, Math.floor((fim.getTime() - r.entradaDate.getTime()) / 1000));
                segundosTrabalhados += delta;
            });

            const registroAberto = registrosHoje.find((r) => !r.saidaDate) || null;
            const ultimoRegistroHoje =
                registrosHoje.length > 0 ? registrosHoje[registrosHoje.length - 1] : null;

            // Caso não haja batida hoje, guarda o registro mais recente anterior como contexto
            let ultimoRegistroAnterior = null;
            if (registrosHoje.length === 0 && registros.length > 0) {
                const ordenados = registros
                    .map((r) => ({
                        ...r,
                        refDate: Utils.parseDataHora(r.saida) || Utils.parseDataHora(r.entrada)
                    }))
                    .filter((r) => r.refDate)
                    .sort((a, b) => b.refDate.getTime() - a.refDate.getTime());
                ultimoRegistroAnterior = ordenados[0] || null;
            }

            const diferencaSegundos = segundosTrabalhados - jornadaSegundos;
            const cumprida = diferencaSegundos >= 0;
            const segundosRestantes = Math.max(0, jornadaSegundos - segundosTrabalhados);
            const minutosExtras = cumprida ? Math.floor(diferencaSegundos / 60) : 0;

            const saidaPrevista =
                registroAberto && !cumprida
                    ? new Date(agora.getTime() + segundosRestantes * 1000)
                    : null;

            const percentual = Math.min(
                100,
                Math.round((segundosTrabalhados / Math.max(1, jornadaSegundos)) * 100)
            );

            const exibirAvisoIntervalo =
                segundosTrabalhados >= CONFIG.limiarAvisoIntervaloMinutos * 60;

            let status = 'sem_registros';
            if (registrosHoje.length > 0) {
                if (cumprida && registroAberto) status = 'extras_em_aberto';
                else if (cumprida) status = 'cumprida';
                else if (registroAberto) status = 'em_andamento';
                else status = 'pausado';
            }

            return {
                status,
                registrosHoje,
                registroAberto,
                ultimoRegistroHoje,
                ultimoRegistroAnterior,
                segundosTrabalhados,
                jornadaSegundos,
                diferencaSegundos,
                segundosRestantes,
                minutosExtras,
                cumprida,
                saidaPrevista,
                percentual,
                exibirAvisoIntervalo
            };
        }
    };

    /* =========================================================================
       7A. ESTÁGIO PROBATÓRIO (AVALIAÇÃO DE DESEMPENHO — 3 PRIMEIROS ANIVERSÁRIOS)
       Regra: Forma Ingresso = "Nomeação Cargo Efetivo", data-base = Exercício,
              janela de lembrete nos 30 dias anteriores aos 3 primeiros aniversários.
    ========================================================================= */

    const Probatorio = {
        normalizar(texto) {
            return String(texto || '')
                .normalize('NFD')
                .replace(/[\u0300-\u036f]/g, '')
                .toLowerCase()
                .replace(/\s+/g, ' ')
                .trim();
        },

        ehElegivelFormaIngresso(perfil) {
            if (!perfil) return false;
            if (perfil.desligado && String(perfil.desligado).trim()) return false;
            return Probatorio.normalizar(perfil.formaIngresso) === 'nomeacao cargo efetivo';
        },

        parseDataBr(valor) {
            const match = String(valor || '').trim().match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
            if (!match) return null;
            const dia = Number(match[1]);
            const mes = Number(match[2]);
            const ano = Number(match[3]);
            if (mes < 1 || mes > 12 || dia < 1 || dia > 31 || ano < 1900 || ano > 2100) {
                return null;
            }
            const dt = new Date(ano, mes - 1, dia);
            if (dt.getFullYear() !== ano || dt.getMonth() !== mes - 1 || dt.getDate() !== dia) {
                return null;
            }
            return { dia, mes, ano };
        },

        lerDataExercicio(matricula) {
            const saved = Storage.getJson(CONFIG.storageKeys.dataExercicio, null);
            if (!saved || !saved.dataExercicio) return '';
            const matAtual = String(matricula || '').trim();
            const matSalva = String(saved.matricula || '').trim();
            if (matAtual && matSalva && matAtual !== matSalva) return '';
            return String(saved.dataExercicio).trim();
        },

        salvarDataExercicio(matricula, dataExercicio) {
            const limpa = String(dataExercicio || '').trim();
            if (!Probatorio.parseDataBr(limpa)) return false;
            Storage.setJson(CONFIG.storageKeys.dataExercicio, {
                matricula: String(matricula || '').trim(),
                dataExercicio: limpa,
                ts: Date.now()
            });
            return true;
        },

        capturarDeDocumento(doc, matricula) {
            if (!doc) return '';
            const perfilDoc = Parsers.perfil(doc);
            const dataEx = (perfilDoc?.dataExercicio || '').trim();
            if (!dataEx || !Probatorio.parseDataBr(dataEx)) return '';

            const matDoc = (perfilDoc?.matricula || matricula || '').trim();
            Probatorio.salvarDataExercicio(matDoc, dataEx);
            if (state.dataExercicio !== dataEx) {
                state.dataExercicio = dataEx;
                if (state.perfil) {
                    Notifier.avaliarProbatorio(Probatorio.avaliar(state.perfil, state.dataExercicio));
                }
            }
            return dataEx;
        },

        avaliar(perfil, dataExercicioStr, agora = new Date()) {
            if (!Probatorio.ehElegivelFormaIngresso(perfil)) {
                return { ativo: false };
            }
            const parsed = Probatorio.parseDataBr(dataExercicioStr);
            if (!parsed) {
                return { ativo: false };
            }

            const hoje = new Date(agora.getFullYear(), agora.getMonth(), agora.getDate());
            const msPorDia = 24 * 60 * 60 * 1000;

            for (let ciclo = 1; ciclo <= 3; ciclo++) {
                const anoAniv = parsed.ano + ciclo;
                const bissexto =
                    (anoAniv % 4 === 0 && anoAniv % 100 !== 0) || anoAniv % 400 === 0;
                const diaAjustado =
                    parsed.mes === 2 && parsed.dia === 29 && !bissexto ? 28 : parsed.dia;
                const dataLimite = new Date(anoAniv, parsed.mes - 1, diaAjustado);
                const diasRestantes = Math.round((dataLimite.getTime() - hoje.getTime()) / msPorDia);

                if (diasRestantes >= 0 && diasRestantes <= 30) {
                    return {
                        ativo: true,
                        ciclo,
                        anoCiclo: anoAniv,
                        dataExercicio: dataExercicioStr,
                        dataLimite,
                        dataLimiteStr: Utils.formatarDataChave(dataLimite),
                        diasRestantes,
                        urgente: diasRestantes <= 7,
                        chaveCiclo: `probatorio:${anoAniv}:ciclo${ciclo}`
                    };
                }
            }

            return { ativo: false };
        }
    };

    /* =========================================================================
       7A2. AGENDAMENTO DE FÉRIAS REGULAMENTARES (ANUAL: 10/10 A 10/11)
       Regra: Apenas servidores (Vínculo contém "Servidor"), todos os anos de
              10/10 a 10/11, amarelo até 7 dias antes e vermelho nos últimos 7 dias.
    ========================================================================= */

    const FeriasAnual = {
        obterAgora(agoraOpcional) {
            if (agoraOpcional instanceof Date) return agoraOpcional;
            if (window.__TCEMG_MOCK_NOW__ instanceof Date) return window.__TCEMG_MOCK_NOW__;
            return new Date();
        },

        ehServidor(perfil) {
            if (!perfil) return false;
            if (perfil.desligado && String(perfil.desligado).trim()) return false;
            return /\bservidor/i.test(Probatorio.normalizar(perfil.vinculo));
        },

        avaliar(perfil, agoraOpcional) {
            if (!FeriasAnual.ehServidor(perfil)) {
                return { ativo: false };
            }
            const agora = FeriasAnual.obterAgora(agoraOpcional);
            const ano = agora.getFullYear();
            const hoje = new Date(ano, agora.getMonth(), agora.getDate());
            const inicio = new Date(ano, 9, 10); // 10 de outubro
            const fim = new Date(ano, 10, 10); // 10 de novembro

            if (hoje.getTime() < inicio.getTime() || hoje.getTime() > fim.getTime()) {
                return { ativo: false };
            }

            const diasRestantes = Math.round((fim.getTime() - hoje.getTime()) / (24 * 60 * 60 * 1000));
            return {
                ativo: true,
                ano,
                dataLimite: fim,
                dataLimiteStr: Utils.formatarDataChave(fim),
                diasRestantes,
                urgente: diasRestantes <= 7,
                chaveCiclo: `ferias_reg:${ano}`
            };
        }
    };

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

    /* =========================================================================
       7A-TER. CALENDÁRIO NA HOME (STRIP DISCRETO + GAVETA EXPANSÍVEL OPÇÃO B)
       Agrupa eventos consecutivos (inclusive cruzando fins de semana, feriados
       internos e virada de ano), com cache local de 12h e mini calendário mensal.
    ========================================================================= */

    const CalendarioHome = {
        MESES_NOMES: [
            'Janeiro',
            'Fevereiro',
            'Março',
            'Abril',
            'Maio',
            'Junho',
            'Julho',
            'Agosto',
            'Setembro',
            'Outubro',
            'Novembro',
            'Dezembro'
        ],
        MESES_ABREV: [
            'jan',
            'fev',
            'mar',
            'abr',
            'mai',
            'jun',
            'jul',
            'ago',
            'set',
            'out',
            'nov',
            'dez'
        ],

        ehCategoriaIgnorada(key, label) {
            const norm = `${key || ''} ${label || ''}`
                .normalize('NFD')
                .replace(/[\u0300-\u036f]/g, '')
                .toLowerCase();
            return /sem\s*vinculo|desligado|inativo|falecido/.test(norm);
        },

        ehFeriado(key, label) {
            const norm = `${key || ''} ${label || ''}`
                .normalize('NFD')
                .replace(/[\u0300-\u036f]/g, '')
                .toLowerCase();
            return /feriado/.test(norm);
        },

        chaveData(date) {
            return `${date.getFullYear()}-${Utils.pad(date.getMonth() + 1)}-${Utils.pad(date.getDate())}`;
        },

        somarDias(date, n) {
            return new Date(date.getFullYear(), date.getMonth(), date.getDate() + n);
        },

        diffDias(d1, d2) {
            const a = Date.UTC(d1.getFullYear(), d1.getMonth(), d1.getDate());
            const b = Date.UTC(d2.getFullYear(), d2.getMonth(), d2.getDate());
            return Math.round((b - a) / 86400000);
        },

        lerCache(matricula, anoAtual) {
            const raw = Storage.getJson(CONFIG.storageKeys.calendarioAnualCache, null);
            if (!raw || typeof raw !== 'object' || !raw.anos || !raw.savedAt) return null;
            if (Date.now() - raw.savedAt > CONFIG.calendarioCacheTtlMs) return null;
            if (matricula && raw.matricula && raw.matricula !== matricula) return null;
            if (!raw.anos[anoAtual]) return null;
            return raw.anos;
        },

        salvarCache(matricula, anos) {
            Storage.setJson(CONFIG.storageKeys.calendarioAnualCache, {
                savedAt: Date.now(),
                matricula: matricula || '',
                anos
            });
        },

        atualizarCacheAno(dados) {
            if (!dados || !dados.ano) return;
            const compacto = FrequenciaAnual.serializarParaCache(dados);
            const raw = Storage.getJson(CONFIG.storageKeys.calendarioAnualCache, null);
            const anos = raw && raw.anos && typeof raw.anos === 'object' ? { ...raw.anos } : {};
            anos[compacto.ano] = compacto;
            Storage.setJson(CONFIG.storageKeys.calendarioAnualCache, {
                savedAt: Date.now(),
                matricula: raw?.matricula || state.perfil?.matricula || '',
                anos
            });
        },

        agruparEventos(anosMap) {
            if (!anosMap || typeof anosMap !== 'object') return [];

            const dayMap = new Map();
            const anosOrdenados = Object.keys(anosMap)
                .map(Number)
                .filter(Number.isFinite)
                .sort((a, b) => a - b);

            anosOrdenados.forEach((ano) => {
                const obj = anosMap[ano];
                if (!obj || !Array.isArray(obj.dias)) return;
                const legByKey = new Map((obj.legendas || []).map((l) => [l.key, l]));

                obj.dias.forEach((item) => {
                    const leg = legByKey.get(item.k);
                    const label = leg?.label || FrequenciaAnual.formatarRotuloClasse(item.k);
                    if (CalendarioHome.ehCategoriaIgnorada(item.k, label)) return;

                    const dt = new Date(ano, item.m, item.d);
                    if (dt.getFullYear() !== ano || dt.getMonth() !== item.m) return;

                    const keyDt = CalendarioHome.chaveData(dt);
                    dayMap.set(keyDt, {
                        date: dt,
                        keyDt,
                        key: item.k,
                        label,
                        bg: leg?.bg || '#6B7280',
                        fg: leg?.fg || '#FFFFFF',
                        titleOrig: item.t || '',
                        isFeriado: CalendarioHome.ehFeriado(item.k, label)
                    });
                });
            });

            const diasOrdenados = Array.from(dayMap.values()).sort(
                (a, b) => a.date.getTime() - b.date.getTime()
            );

            const consumed = new Set();
            const grupos = [];
            const MAX_BRIDGE_DAYS = 5;

            diasOrdenados.forEach((evInicio) => {
                if (consumed.has(evInicio.keyDt)) return;
                consumed.add(evInicio.keyDt);

                const primaryKey = evInicio.key;
                const primaryIsFeriado = evInicio.isFeriado;
                let fimDate = evInicio.date;
                const descSet = new Set();

                const registrarDesc = (ev) => {
                    if (
                        ev.titleOrig &&
                        ev.titleOrig.toLowerCase() !== ev.label.toLowerCase()
                    ) {
                        descSet.add(ev.titleOrig);
                    }
                };
                registrarDesc(evInicio);

                let estendeu = true;
                while (estendeu) {
                    estendeu = false;
                    const d1 = CalendarioHome.somarDias(fimDate, 1);
                    const k1 = CalendarioHome.chaveData(d1);
                    const ev1 = dayMap.get(k1);

                    // Caso 1: dia imediatamente seguinte da mesma categoria
                    if (ev1 && !consumed.has(k1) && ev1.key === primaryKey) {
                        consumed.add(k1);
                        registrarDesc(ev1);
                        fimDate = d1;
                        estendeu = true;
                        continue;
                    }

                    // Caso 2: ponte sobre fins de semana vazios e/ou feriados internos entre dias da mesma categoria
                    const intermediariosFeriado = [];
                    for (let offset = 1; offset <= MAX_BRIDGE_DAYS; offset++) {
                        const dtCand = CalendarioHome.somarDias(fimDate, offset);
                        const kCand = CalendarioHome.chaveData(dtCand);
                        const evCand = dayMap.get(kCand);

                        if (evCand && !consumed.has(kCand) && evCand.key === primaryKey) {
                            intermediariosFeriado.forEach((fEv) => {
                                consumed.add(fEv.keyDt);
                            });
                            consumed.add(kCand);
                            registrarDesc(evCand);
                            fimDate = dtCand;
                            estendeu = true;
                            break;
                        }

                        const dow = dtCand.getDay();
                        const ehFdsVazio = (dow === 0 || dow === 6) && !evCand;
                        const ehFeriadoInterno =
                            Boolean(evCand && !consumed.has(kCand) && evCand.isFeriado && !primaryIsFeriado);

                        if (ehFdsVazio) {
                            continue;
                        }
                        if (ehFeriadoInterno) {
                            intermediariosFeriado.push(evCand);
                            continue;
                        }
                        break;
                    }
                }

                grupos.push({
                    key: primaryKey,
                    label: evInicio.label,
                    bg: evInicio.bg,
                    fg: evInicio.fg,
                    inicio: evInicio.date,
                    fim: fimDate,
                    totalDias: CalendarioHome.diffDias(evInicio.date, fimDate) + 1,
                    descricoes: Array.from(descSet)
                });
            });

            return grupos;
        },

        selecionarProximos(grupos, agora = FeriasAnual.obterAgora()) {
            const hoje = new Date(agora.getFullYear(), agora.getMonth(), agora.getDate());
            return (grupos || [])
                .filter((g) => g.fim.getTime() >= hoje.getTime())
                .map((g) => {
                    const emAndamento =
                        g.inicio.getTime() <= hoje.getTime() && g.fim.getTime() >= hoje.getTime();
                    const diasAte = Math.max(0, CalendarioHome.diffDias(hoje, g.inicio));
                    const diasRestantes = Math.max(0, CalendarioHome.diffDias(hoje, g.fim));
                    return { ...g, emAndamento, diasAte, diasRestantes };
                });
        },

        formatarPeriodo(ev, anoRef) {
            const d1 = ev.inicio.getDate();
            const m1 = ev.inicio.getMonth();
            const a1 = ev.inicio.getFullYear();
            const d2 = ev.fim.getDate();
            const m2 = ev.fim.getMonth();
            const a2 = ev.fim.getFullYear();
            const mes1 = CalendarioHome.MESES_NOMES[m1].toLowerCase();
            const mes2 = CalendarioHome.MESES_NOMES[m2].toLowerCase();

            if (ev.totalDias === 1) {
                return `em ${d1} de ${mes1}${a1 !== anoRef ? ` de ${a1}` : ''}`;
            }
            if (ev.totalDias === 2 && m1 === m2 && a1 === a2) {
                return `${d1} e ${d2} de ${mes1}${a1 !== anoRef ? ` de ${a1}` : ''}`;
            }
            if (m1 === m2 && a1 === a2) {
                return `de ${d1} a ${d2} de ${mes1}${a1 !== anoRef ? ` de ${a1}` : ''}`;
            }
            return `de ${d1} de ${mes1} a ${d2} de ${mes2}${a2 !== anoRef && a1 === a2 ? ` de ${a2}` : ''}`;
        },

        formatarPeriodoCurto(ev) {
            const d1 = ev.inicio.getDate();
            const m1 = ev.inicio.getMonth();
            const a1 = ev.inicio.getFullYear();
            const d2 = ev.fim.getDate();
            const m2 = ev.fim.getMonth();
            const a2 = ev.fim.getFullYear();
            const ab1 = CalendarioHome.MESES_ABREV[m1];
            const ab2 = CalendarioHome.MESES_ABREV[m2];

            if (ev.totalDias === 1) return `${d1} ${ab1}`;
            if (m1 === m2 && a1 === a2) return `${d1} a ${d2} ${ab1}`;
            return `${d1} ${ab1} a ${d2} ${ab2}`;
        },

        formatarPrazo(ev) {
            if (ev.emAndamento) {
                if (ev.totalDias === 1 || ev.diasRestantes === 0) return 'hoje';
                return `até ${Utils.pad(ev.fim.getDate())}/${Utils.pad(ev.fim.getMonth() + 1)}`;
            }
            if (ev.diasAte === 0) return 'hoje';
            if (ev.diasAte === 1) return 'amanhã';
            return `em ${ev.diasAte} dias`;
        },

        obterMesesDisponiveis(anosMap) {
            const anos = Object.keys(anosMap || {})
                .map(Number)
                .filter(Number.isFinite)
                .sort((a, b) => a - b);
            const lista = [];
            anos.forEach((ano) => {
                for (let m = 0; m < 12; m++) {
                    lista.push({ ano, monthIdx: m });
                }
            });
            return lista;
        },

        renderMiniMes(anosMap, ano, monthIdx, agora) {
            const objAno = anosMap?.[ano];
            const legByKey = new Map((objAno?.legendas || []).map((l) => [l.key, l]));
            const diasMesMap = new Map();
            const legendasUsadas = new Map();

            (objAno?.dias || []).forEach((item) => {
                if (item.m !== monthIdx) return;
                const leg = legByKey.get(item.k);
                const label = leg?.label || FrequenciaAnual.formatarRotuloClasse(item.k);
                const bg = leg?.bg || '#6B7280';
                const fg = leg?.fg || '#FFFFFF';
                diasMesMap.set(item.d, { key: item.k, label, bg, fg, titleOrig: item.t || '' });
                if (!CalendarioHome.ehCategoriaIgnorada(item.k, label) && !legendasUsadas.has(item.k)) {
                    legendasUsadas.set(item.k, { label, bg });
                }
            });

            const firstDow = new Date(ano, monthIdx, 1).getDay();
            const totalDias = new Date(ano, monthIdx + 1, 0).getDate();
            const ehMesAtual = ano === agora.getFullYear() && monthIdx === agora.getMonth();
            const diaHoje = agora.getDate();
            const dows = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'];
            const diasSemanaNome = [
                'Domingo',
                'Segunda',
                'Terça',
                'Quarta',
                'Quinta',
                'Sexta',
                'Sábado'
            ];

            const celulas = [];
            for (let i = 0; i < firstDow; i++) {
                celulas.push('<div class="tc-mini-day is-empty" aria-hidden="true"></div>');
            }
            for (let d = 1; d <= totalDias; d++) {
                const dow = (firstDow + d - 1) % 7;
                const isWk = dow === 0 || dow === 6;
                const ehHoje = ehMesAtual && d === diaHoje;
                const info = diasMesMap.get(d);
                const classes = [
                    'tc-mini-day',
                    isWk ? 'is-wk' : '',
                    info ? 'has-event' : '',
                    ehHoje ? 'is-today' : ''
                ]
                    .filter(Boolean)
                    .join(' ');
                const styleAttr = info
                    ? ` style="background:${Utils.escapeHtml(info.bg)};color:${Utils.escapeHtml(info.fg)};"`
                    : '';
                const partesTitle = [`${Utils.pad(d)}/${Utils.pad(monthIdx + 1)}/${ano} (${diasSemanaNome[dow]})`];
                if (ehHoje) partesTitle.push('Hoje');
                if (info) partesTitle.push(info.label);
                else if (isWk) partesTitle.push('Fim de semana');
                if (info?.titleOrig && info.titleOrig !== info.label) partesTitle.push(info.titleOrig);

                celulas.push(
                    `<div class="${classes}"${styleAttr} title="${Utils.escapeHtml(partesTitle.join(' · '))}">${d}</div>`
                );
            }

            const disponiveis = CalendarioHome.obterMesesDisponiveis(anosMap);
            const idxAtual = disponiveis.findIndex((x) => x.ano === ano && x.monthIdx === monthIdx);
            const temAnt = idxAtual > 0;
            const temProx = idxAtual >= 0 && idxAtual < disponiveis.length - 1;

            const legendaHtml = Array.from(legendasUsadas.values())
                .map(
                    (l) =>
                        `<span class="tc-mini-leg-item"><span class="tc-mini-leg-dot" style="background:${Utils.escapeHtml(l.bg)};"></span>${Utils.escapeHtml(l.label)}</span>`
                )
                .join('');

            return `
                <div class="tc-mini-cal">
                    <div class="tc-mini-cal-head">
                        <span class="tc-mini-cal-title">${CalendarioHome.MESES_NOMES[monthIdx]} ${ano}</span>
                        <div class="tc-mini-cal-nav">
                            <button type="button" class="tc-mini-nav-btn" data-tc-cal-nav="-1" ${temAnt ? '' : 'disabled'} aria-label="Mês anterior" title="Mês anterior">‹</button>
                            <button type="button" class="tc-mini-nav-btn" data-tc-cal-nav="1" ${temProx ? '' : 'disabled'} aria-label="Próximo mês" title="Próximo mês">›</button>
                        </div>
                    </div>
                    <div class="tc-mini-dow-row" aria-hidden="true">
                        ${dows
                            .map((l, i) => `<div class="tc-mini-dow ${i === 0 || i === 6 ? 'is-wk' : ''}">${l}</div>`)
                            .join('')}
                    </div>
                    <div class="tc-mini-days">${celulas.join('')}</div>
                    ${legendaHtml ? `<div class="tc-mini-legend">${legendaHtml}</div>` : ''}
                </div>
            `;
        }
    };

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

    /* =========================================================================
       7D. ORGANOGRAMA DA UNIDADE (SISORG — HIERARQUIA DO TOPO ATÉ A LOTAÇÃO)
    ========================================================================= */

    const SisorgOrg = {
        photoMemCache: new Map(),
        modalEl: null,
        keydownBound: false,
        modalState: {
            aberto: false,
            loading: false,
            erro: null,
            unidadeAlvo: '',
            cadeia: null,
            updatedOn: '',
            photoPrefix: CONFIG.sisorg.fallbackPhotoPrefix,
            orgPageUrl: CONFIG.sisorg.orgPageUrl,
            mostrarInstitucionais: Storage.getBoolean(CONFIG.storageKeys.sisorgShowInst, false)
        },

        normalizarTexto(texto) {
            return String(texto || '')
                .normalize('NFD')
                .replace(/[\u0300-\u036f]/g, '')
                .toLowerCase()
                .replace(/[-_/.,;:()]/g, ' ')
                .replace(/\s+/g, ' ')
                .trim();
        },

        normalizarSemStopWords(texto) {
            const stop = new Set([
                'de',
                'da',
                'do',
                'das',
                'dos',
                'e',
                'em',
                'na',
                'no',
                'nas',
                'nos',
                'para',
                'por',
                'a',
                'o',
                'as',
                'os',
                'ao',
                'aos',
                'com'
            ]);
            return SisorgOrg.normalizarTexto(texto)
                .split(' ')
                .filter((w) => w && !stop.has(w))
                .join(' ');
        },

        formatarNomeUnidade(nome) {
            const limpo = String(nome || '').replace(/\s+/g, ' ').trim();
            if (!limpo) return '';

            const minusculas = new Set([
                'de',
                'da',
                'do',
                'das',
                'dos',
                'e',
                'em',
                'na',
                'no',
                'nas',
                'nos',
                'para',
                'por',
                'a',
                'o',
                'as',
                'os',
                'ao',
                'aos',
                'à',
                'às',
                'com'
            ]);
            const siglas = new Set([
                'TCE',
                'MG',
                'TCEMG',
                'TI',
                'RH',
                'MPC',
                'CGM',
                'DTI',
                'DGP',
                'DAF',
                'DGE',
                'EG',
                'SEI',
                'SIGESP',
                'SISORG',
                'LGPD',
                'SURICATO',
                'I',
                'II',
                'III',
                'IV',
                'V',
                'VI',
                'VII',
                'VIII',
                'IX',
                'X'
            ]);

            const formatarParte = (palavra, idxGlobal) => {
                if (!palavra) return '';
                const upper = palavra.toUpperCase();
                if (siglas.has(upper)) return upper;
                if (/^\d+[ªº]$/i.test(palavra)) return palavra.toLowerCase();
                const lower = palavra.toLowerCase();
                if (idxGlobal > 0 && minusculas.has(lower)) return lower;
                return lower.charAt(0).toUpperCase() + lower.slice(1);
            };

            return limpo
                .split(' ')
                .map((token, idx) =>
                    token
                        .split('-')
                        .map((sub, subIdx) => formatarParte(sub, idx + subIdx))
                        .join('-')
                )
                .join(' ');
        },

        distanciaLevenshtein(a, b) {
            if (a === b) return 0;
            const m = a.length;
            const n = b.length;
            if (m === 0) return n;
            if (n === 0) return m;
            let prev = new Array(n + 1);
            let curr = new Array(n + 1);
            for (let j = 0; j <= n; j++) prev[j] = j;
            for (let i = 1; i <= m; i++) {
                curr[0] = i;
                for (let j = 1; j <= n; j++) {
                    const cost = a[i - 1] === b[j - 1] ? 0 : 1;
                    curr[j] = Math.min(prev[j] + 1, curr[j - 1] + 1, prev[j - 1] + cost);
                }
                const tmp = prev;
                prev = curr;
                curr = tmp;
            }
            return prev[n];
        },

        extrairInputData(jsText) {
            if (!jsText || typeof jsText !== 'string') return null;
            const markerIdx = jsText.indexOf('INPUT_DATA');
            if (markerIdx === -1) return null;
            const startIdx = jsText.indexOf('{', markerIdx);
            if (startIdx === -1) return null;

            let depth = 0;
            let inStr = false;
            let esc = false;
            let endIdx = -1;

            for (let i = startIdx; i < jsText.length; i++) {
                const ch = jsText[i];
                if (inStr) {
                    if (esc) {
                        esc = false;
                    } else if (ch === '\\') {
                        esc = true;
                    } else if (ch === '"') {
                        inStr = false;
                    }
                } else if (ch === '"') {
                    inStr = true;
                } else if (ch === '{') {
                    depth++;
                } else if (ch === '}') {
                    depth--;
                    if (depth === 0) {
                        endIdx = i;
                        break;
                    }
                }
            }

            if (endIdx === -1) return null;

            const parsed = JSON.parse(jsText.slice(startIdx, endIdx + 1));
            const updMatch = jsText.match(/UPDATED_ON\s*=\s*["']([^"']+)["']/);
            const updatedRaw = updMatch ? updMatch[1].trim() : '';
            const updatedOn = updatedRaw.replace(/^(\d{2})-(\d{2})-(\d{4})$/, '$1/$2/$3');

            return {
                chart: parsed.chart || null,
                people: Array.isArray(parsed.people) ? parsed.people : [],
                updatedOn
            };
        },

        normalizarUrlSisorg(rawUrl) {
            if (!rawUrl || typeof rawUrl !== 'string') return null;
            try {
                const u = new URL(rawUrl, CONFIG.sisorg.origin);
                if (u.origin !== CONFIG.sisorg.origin) return null;
                return u.href;
            } catch (_) {
                return null;
            }
        },

        gmFetchText(gmXhr, url) {
            return new Promise((resolve) => {
                try {
                    gmXhr({
                        method: 'GET',
                        url,
                        anonymous: true,
                        timeout: 12000,
                        onload: (res) => {
                            resolve(res.status === 200 ? res.responseText || '' : null);
                        },
                        onerror: () => resolve(null),
                        ontimeout: () => resolve(null)
                    });
                } catch (_) {
                    resolve(null);
                }
            });
        },

        gmFetchImageDataUrl(gmXhr, url) {
            return new Promise((resolve) => {
                try {
                    gmXhr({
                        method: 'GET',
                        url,
                        responseType: 'blob',
                        anonymous: true,
                        timeout: 10000,
                        onload: (res) => {
                            const blob = res.response;
                            const headerCt =
                                (res.responseHeaders || '').match(/content-type:\s*([^\r\n;]+)/i)?.[1] || '';
                            const mime = (blob && blob.type) || headerCt || '';
                            if (
                                res.status !== 200 ||
                                !blob ||
                                typeof blob.size !== 'number' ||
                                blob.size <= 200 ||
                                !/^image\//i.test(mime)
                            ) {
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
                                resolve(dataUrl);
                            };
                            reader.onerror = () => resolve(null);
                            reader.readAsDataURL(blob);
                        },
                        onerror: () => resolve(null),
                        ontimeout: () => resolve(null)
                    });
                } catch (_) {
                    resolve(null);
                }
            });
        },

        async buscarRemotoUserscript() {
            const gmXhr = M365Photo.getGmXhr();
            if (!gmXhr) {
                return {
                    ok: false,
                    error: 'Acesso externo ao SISORG indisponível neste ambiente.',
                    orgPageUrl: CONFIG.sisorg.orgPageUrl
                };
            }

            let orgPageUrl = CONFIG.sisorg.orgPageUrl;
            let dataJsUrl = CONFIG.sisorg.fallbackDataJsUrl;
            let photoPrefix = CONFIG.sisorg.fallbackPhotoPrefix;

            const homeHtml = await SisorgOrg.gmFetchText(gmXhr, CONFIG.sisorg.homeUrl);
            if (homeHtml) {
                const matchOrg = homeHtml.match(
                    /(?:https:\/\/sisorg\.tce\.mg\.gov\.br)?\/organograma\/organograma-[^"'\s<>]+/i
                );
                if (matchOrg) {
                    const cand = SisorgOrg.normalizarUrlSisorg(
                        matchOrg[0].endsWith('/') ? matchOrg[0] : `${matchOrg[0]}/`
                    );
                    if (cand) orgPageUrl = cand;
                }
            }

            const orgHtml = await SisorgOrg.gmFetchText(gmXhr, orgPageUrl);
            if (orgHtml) {
                const matchData = orgHtml.match(
                    /(?:https:\/\/sisorg\.tce\.mg\.gov\.br)?\/wp-content\/themes\/organograma\/dados_json\/[^"'\s<>]*data\.js/i
                );
                if (matchData) {
                    const cand = SisorgOrg.normalizarUrlSisorg(matchData[0]);
                    if (cand) dataJsUrl = cand;
                }
                const matchPrefix = orgHtml.match(
                    /(?:https:\/\/sisorg\.tce\.mg\.gov\.br)?\/wp-content\/uploads\/organograma[^"'\s<>]*\//i
                );
                if (matchPrefix) {
                    const cand = SisorgOrg.normalizarUrlSisorg(matchPrefix[0]);
                    if (cand) photoPrefix = cand;
                }
            }

            const candidatos =
                dataJsUrl === CONFIG.sisorg.fallbackDataJsUrl
                    ? [dataJsUrl]
                    : [dataJsUrl, CONFIG.sisorg.fallbackDataJsUrl];

            for (const url of candidatos) {
                const text = await SisorgOrg.gmFetchText(gmXhr, url);
                if (text && text.includes('INPUT_DATA')) {
                    return { ok: true, text, dataJsUrl: url, photoPrefix, orgPageUrl };
                }
            }

            return {
                ok: false,
                error: 'Não foi possível carregar o organograma do SISORG.',
                orgPageUrl
            };
        },

        lerCache() {
            const saved = Storage.getJson(CONFIG.storageKeys.sisorgData, null);
            if (!saved || !saved.chart || !Array.isArray(saved.people)) return null;
            const ts = typeof saved.ts === 'number' ? saved.ts : 0;
            return {
                ...saved,
                fresh: ts > 0 && Date.now() - ts <= CONFIG.sisorg.cacheTtlMs
            };
        },

        async carregarDados({ forceRefresh = false } = {}) {
            // Suporte offline para mocks/preview.html sem chamadas de rede
            if (window.__TCEMG_MOCK_SISORG__) {
                const mock = window.__TCEMG_MOCK_SISORG__;
                return {
                    chart: mock.chart,
                    people: mock.people || [],
                    updatedOn: mock.updatedOn || '28/10/2026',
                    photoPrefix: mock.photoPrefix || CONFIG.sisorg.fallbackPhotoPrefix,
                    orgPageUrl: mock.orgPageUrl || CONFIG.sisorg.orgPageUrl
                };
            }

            const cached = SisorgOrg.lerCache();
            if (!forceRefresh && cached?.fresh) {
                return cached;
            }

            const resp = RuntimeBridge.isExtension
                ? await RuntimeBridge.sendMessage({ type: 'TCEMG_FETCH_SISORG_DATA' })
                : await SisorgOrg.buscarRemotoUserscript();

            if (resp?.ok && resp.text) {
                const extracted = SisorgOrg.extrairInputData(resp.text);
                if (extracted?.chart) {
                    const payload = {
                        chart: extracted.chart,
                        people: extracted.people,
                        updatedOn: extracted.updatedOn || '',
                        photoPrefix: resp.photoPrefix || CONFIG.sisorg.fallbackPhotoPrefix,
                        orgPageUrl: resp.orgPageUrl || CONFIG.sisorg.orgPageUrl,
                        ts: Date.now()
                    };
                    Storage.setJson(CONFIG.storageKeys.sisorgData, payload);
                    return payload;
                }
            }

            if (cached) {
                return cached;
            }

            throw new Error(
                resp?.error || 'Não foi possível consultar o organograma no SISORG neste momento.'
            );
        },

        encontrarCaminhoUnidade(data, nomeUnidade) {
            if (!data?.chart || !nomeUnidade) return null;

            const alvoNorm = SisorgOrg.normalizarTexto(nomeUnidade);
            const alvoStop = SisorgOrg.normalizarSemStopWords(nomeUnidade);
            if (!alvoNorm) return null;

            const todosCaminhos = [];
            const percorrer = (node, caminho) => {
                if (!node) return;
                const nomeNorm = SisorgOrg.normalizarTexto(node.name);
                if (nomeNorm === 'vazio') return;
                const atual = [...caminho, node];
                todosCaminhos.push({
                    node,
                    caminho: atual,
                    norm: nomeNorm,
                    stop: SisorgOrg.normalizarSemStopWords(node.name)
                });
                if (Array.isArray(node.children)) {
                    node.children.forEach((filho) => percorrer(filho, atual));
                }
            };
            percorrer(data.chart, []);

            let match = todosCaminhos.find((item) => item.norm === alvoNorm) || null;
            if (!match && alvoStop) {
                match = todosCaminhos.find((item) => item.stop === alvoStop) || null;
            }
            if (!match && alvoStop && alvoStop.length >= 8) {
                let melhorScore = 0;
                let melhorItem = null;
                todosCaminhos.forEach((item) => {
                    if (!item.stop || item.stop.length < 6) return;
                    const maxLen = Math.max(alvoStop.length, item.stop.length);
                    const dist = SisorgOrg.distanciaLevenshtein(alvoStop, item.stop);
                    const sim = 1 - dist / maxLen;
                    if (sim > melhorScore) {
                        melhorScore = sim;
                        melhorItem = item;
                    }
                });
                if (melhorScore >= 0.86) {
                    match = melhorItem;
                }
            }

            if (!match) return null;

            const peopleById = new Map();
            const peopleByNameNorm = new Map();
            (data.people || []).forEach((p) => {
                if (!p) return;
                if (p.id) {
                    peopleById.set(String(p.id).trim(), p);
                    peopleById.set(String(p.id).trim().toLowerCase(), p);
                }
                if (p.name) {
                    peopleByNameNorm.set(SisorgOrg.normalizarTexto(p.name), p);
                }
            });

            return match.caminho.map((node) => {
                const mgrId = String(node.manager_id || '').trim();
                const pessoa =
                    peopleById.get(mgrId) ||
                    peopleById.get(mgrId.toLowerCase()) ||
                    peopleByNameNorm.get(SisorgOrg.normalizarTexto(mgrId)) ||
                    null;

                const photo = String(pessoa?.photo || '').trim();
                const chefeNome = String(pessoa?.name || '').trim();
                const template = String(pessoa?.fields?.Template || '').toLowerCase();
                const unitNorm = SisorgOrg.normalizarTexto(node.name);
                const chefeNorm = SisorgOrg.normalizarTexto(chefeNome);

                const isInstitucional =
                    template === 'unidades' ||
                    (!photo && (!chefeNorm || chefeNorm === unitNorm));

                return {
                    id: node.id || unitNorm,
                    unidadeRaw: node.name || '',
                    unidade: SisorgOrg.formatarNomeUnidade(node.name || ''),
                    chefeNome: isInstitucional ? '' : chefeNome,
                    photo: isInstitucional ? '' : photo,
                    isInstitucional
                };
            });
        },

        construirUrlFoto(photo, photoPrefix) {
            if (!photo) return null;
            if (photo.startsWith('data:image/')) return photo;
            const prefix = (photoPrefix || CONFIG.sisorg.fallbackPhotoPrefix).replace(/\/?$/, '/');
            const temExt = /\.(jpe?g|png|webp)$/i.test(photo);
            const nomeArquivo = temExt ? photo : `${photo}.jpg`;
            return `${prefix}${encodeURIComponent(nomeArquivo)}`;
        },

        async buscarFotoDataUrl(photoUrl) {
            if (!photoUrl) return null;
            if (photoUrl.startsWith('data:image/')) return photoUrl;
            if (SisorgOrg.photoMemCache.has(photoUrl)) {
                return SisorgOrg.photoMemCache.get(photoUrl);
            }

            let dataUrl = null;
            if (RuntimeBridge.isExtension) {
                const resp = await RuntimeBridge.sendMessage({
                    type: 'TCEMG_FETCH_SISORG_PHOTO',
                    photoUrl
                });
                dataUrl =
                    resp && typeof resp.dataUrl === 'string' && resp.dataUrl.startsWith('data:image/')
                        ? resp.dataUrl
                        : null;
            } else {
                const gmXhr = M365Photo.getGmXhr();
                if (gmXhr) {
                    dataUrl = await SisorgOrg.gmFetchImageDataUrl(gmXhr, photoUrl);
                }
            }

            SisorgOrg.photoMemCache.set(photoUrl, dataUrl);
            return dataUrl;
        },

        injetarEstilosModal() {
            if (document.getElementById(STYLE_ORG_MODAL_ID)) return;
            const style = document.createElement('style');
            style.id = STYLE_ORG_MODAL_ID;
            style.textContent = `
#${ORG_MODAL_ID} {
    position: fixed;
    inset: 0;
    z-index: 10200;
    display: none;
    align-items: center;
    justify-content: center;
    padding: 16px;
    background: rgba(15, 23, 42, 0.52);
    backdrop-filter: blur(2.5px);
    -webkit-backdrop-filter: blur(2.5px);
    font-family: 'Montserrat', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
    box-sizing: border-box;
}

#${ORG_MODAL_ID}.is-open {
    display: flex;
}

#${ORG_MODAL_ID} *, #${ORG_MODAL_ID} *::before, #${ORG_MODAL_ID} *::after {
    box-sizing: border-box;
}

#${ORG_MODAL_ID} .tc-org-dialog {
    width: min(560px, 100%);
    max-height: min(86vh, 720px);
    background: #FFFFFF;
    border: 1px solid #E5E7EB;
    border-top: 3.5px solid #9A1E1E;
    border-radius: 14px !important;
    box-shadow: 0 20px 50px rgba(15, 23, 42, 0.24);
    display: flex;
    flex-direction: column;
    overflow: hidden;
    color: #111827;
}

#${ORG_MODAL_ID} .tc-org-head {
    padding: 14px 18px;
    border-bottom: 1px solid #E5E7EB;
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 12px;
    background: linear-gradient(180deg, #FFFFFF 0%, #FAFAFB 100%);
}

#${ORG_MODAL_ID} .tc-org-title {
    margin: 0;
    font-size: 15px;
    font-weight: 700;
    color: #111827;
    line-height: 1.3;
}

#${ORG_MODAL_ID} .tc-org-subtitle {
    margin-top: 2px;
    font-size: 12px;
    color: #6B7280;
    line-height: 1.35;
}

#${ORG_MODAL_ID} .tc-org-close {
    border: 1px solid #E5E7EB;
    background: #FFFFFF;
    color: #4B5563;
    border-radius: 8px !important;
    width: 32px;
    height: 32px;
    padding: 0;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    flex-shrink: 0;
    transition: border-color 0.15s ease, color 0.15s ease, background 0.15s ease;
}

#${ORG_MODAL_ID} .tc-org-close:hover {
    border-color: #9A1E1E;
    color: #9A1E1E;
    background: #FDF2F2;
}

#${ORG_MODAL_ID} .tc-org-toolbar {
    padding: 9px 18px;
    background: #F9FAFB;
    border-bottom: 1px solid #ECEFF3;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    flex-wrap: wrap;
    font-size: 12px;
    color: #4B5563;
}

#${ORG_MODAL_ID} .tc-org-toggle-label {
    display: inline-flex;
    align-items: center;
    gap: 7px;
    font-weight: 600;
    cursor: pointer;
    user-select: none;
    margin: 0;
}

#${ORG_MODAL_ID} .tc-org-toggle-label input[type="checkbox"] {
    accent-color: #9A1E1E;
    width: 14px;
    height: 14px;
    margin: 0;
    cursor: pointer;
}

#${ORG_MODAL_ID} .tc-org-body {
    padding: 16px 18px;
    overflow-y: auto;
    overscroll-behavior: contain;
    flex: 1;
}

#${ORG_MODAL_ID} .tc-org-tree {
    display: flex;
    flex-direction: column;
}

#${ORG_MODAL_ID} .tc-org-connector {
    display: flex;
    align-items: center;
    justify-content: center;
    height: 18px;
}

#${ORG_MODAL_ID} .tc-org-connector-line {
    width: 2px;
    height: 100%;
    background: #D1D5DB;
    position: relative;
}

#${ORG_MODAL_ID} .tc-org-connector-line::after {
    content: '';
    position: absolute;
    bottom: -2px;
    left: -3px;
    border-left: 4px solid transparent;
    border-right: 4px solid transparent;
    border-top: 5px solid #9CA3AF;
}

#${ORG_MODAL_ID} .tc-org-node {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 10px 13px;
    border-radius: 10px !important;
    border: 1px solid #E5E7EB;
    background: #F9FAFB;
}

#${ORG_MODAL_ID} .tc-org-node.is-inst {
    background: #F3F4F6;
    border-style: dashed;
    padding: 8px 13px;
}

#${ORG_MODAL_ID} .tc-org-node.is-current {
    background: #FDF2F2;
    border: 1.5px solid #9A1E1E;
    box-shadow: 0 2px 10px rgba(154, 30, 30, 0.10);
}

#${ORG_MODAL_ID} .tc-org-avatar {
    width: 44px;
    height: 44px;
    border-radius: 10px !important;
    overflow: hidden;
    flex-shrink: 0;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 13px;
    font-weight: 700;
    background: #FFFFFF;
    border: 1px solid #E5E7EB;
    color: #9A1E1E;
}

#${ORG_MODAL_ID} .tc-org-node.is-inst .tc-org-avatar {
    width: 34px;
    height: 34px;
    border-radius: 8px !important;
    color: #6B7280;
}

#${ORG_MODAL_ID} .tc-org-avatar img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    object-position: top center;
    display: block;
}

#${ORG_MODAL_ID} .tc-org-info {
    min-width: 0;
    flex: 1;
}

#${ORG_MODAL_ID} .tc-org-unit {
    font-size: 12.5px;
    font-weight: 700;
    color: #111827;
    line-height: 1.3;
    display: flex;
    align-items: center;
    gap: 6px;
    flex-wrap: wrap;
}

#${ORG_MODAL_ID} .tc-org-node.is-current .tc-org-unit {
    color: #9A1E1E;
}

#${ORG_MODAL_ID} .tc-org-badge {
    font-size: 9.5px;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.04em;
    background: #9A1E1E;
    color: #FFFFFF;
    padding: 2px 7px;
    border-radius: 999px !important;
}

#${ORG_MODAL_ID} .tc-org-mgr {
    margin-top: 2px;
    font-size: 12px;
    color: #4B5563;
    line-height: 1.35;
    word-break: break-word;
}

#${ORG_MODAL_ID} .tc-org-notice {
    padding: 14px;
    border-radius: 10px !important;
    background: #FFFBEB;
    border: 1px solid #FCD34D;
    color: #92400E;
    font-size: 12.5px;
    line-height: 1.5;
    display: flex;
    flex-direction: column;
    gap: 8px;
}

#${ORG_MODAL_ID} .tc-org-error {
    padding: 14px;
    border-radius: 10px !important;
    background: #FEF2F2;
    border: 1px solid #FCA5A5;
    color: #DC2626;
    font-size: 12.5px;
    line-height: 1.5;
    display: flex;
    flex-direction: column;
    gap: 10px;
}

#${ORG_MODAL_ID} .tc-org-retry {
    align-self: flex-start;
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 6px 11px;
    border-radius: 8px !important;
    border: 1px solid #FCA5A5;
    background: #FFFFFF;
    color: #DC2626;
    font-family: inherit;
    font-size: 12px;
    font-weight: 600;
    cursor: pointer;
}

#${ORG_MODAL_ID} .tc-org-skel {
    height: 58px;
    border-radius: 10px !important;
    background: linear-gradient(90deg, #F3F4F6 25%, #E5E7EB 50%, #F3F4F6 75%);
    background-size: 200% 100%;
    animation: tc-org-shimmer 1.3s ease-in-out infinite;
}

@keyframes tc-org-shimmer {
    0% { background-position: 200% 0; }
    100% { background-position: -200% 0; }
}

#${ORG_MODAL_ID} .tc-org-foot {
    padding: 10px 18px;
    border-top: 1px solid #E5E7EB;
    background: #F9FAFB;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    flex-wrap: wrap;
    font-size: 11.5px;
    color: #6B7280;
}

#${ORG_MODAL_ID} .tc-org-foot a {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    color: #9A1E1E;
    font-weight: 700;
    text-decoration: none;
    white-space: nowrap;
}

#${ORG_MODAL_ID} .tc-org-foot a:hover {
    text-decoration: underline;
}

@media (max-width: 520px) {
    #${ORG_MODAL_ID} {
        padding: 10px;
    }
    #${ORG_MODAL_ID} .tc-org-head,
    #${ORG_MODAL_ID} .tc-org-body,
    #${ORG_MODAL_ID} .tc-org-toolbar,
    #${ORG_MODAL_ID} .tc-org-foot {
        padding-left: 14px;
        padding-right: 14px;
    }
}
`;
            document.head.appendChild(style);
        },

        garantirModalDom() {
            SisorgOrg.injetarEstilosModal();
            if (SisorgOrg.modalEl && document.body.contains(SisorgOrg.modalEl)) {
                return SisorgOrg.modalEl;
            }

            const el = document.createElement('div');
            el.id = ORG_MODAL_ID;
            el.setAttribute('role', 'dialog');
            el.setAttribute('aria-modal', 'true');
            el.setAttribute('aria-labelledby', 'tc-org-modal-title');
            document.body.appendChild(el);
            SisorgOrg.modalEl = el;

            el.addEventListener('click', (event) => {
                if (event.target === el || event.target.closest('[data-tc-org-close]')) {
                    SisorgOrg.fechar();
                    return;
                }
                if (event.target.closest('[data-tc-org-retry]')) {
                    SisorgOrg.abrir(SisorgOrg.modalState.unidadeAlvo, { forceRefresh: true });
                }
            });

            el.addEventListener('change', (event) => {
                const cb = event.target.closest('[data-tc-org-toggle-inst]');
                if (!cb) return;
                SisorgOrg.modalState.mostrarInstitucionais = cb.checked;
                Storage.set(CONFIG.storageKeys.sisorgShowInst, cb.checked);
                SisorgOrg.renderizarModal();
                SisorgOrg.carregarFotosVisiveis();
            });

            if (!SisorgOrg.keydownBound) {
                SisorgOrg.keydownBound = true;
                document.addEventListener('keydown', (event) => {
                    if (event.key === 'Escape' && SisorgOrg.modalState.aberto) {
                        SisorgOrg.fechar();
                    }
                });
            }

            return el;
        },

        renderizarModal() {
            const el = SisorgOrg.garantirModalDom();
            const st = SisorgOrg.modalState;
            el.classList.toggle('is-open', st.aberto);
            if (!st.aberto) return;

            const cadeia = Array.isArray(st.cadeia) ? st.cadeia : null;
            const temInstitucionais = Boolean(
                cadeia && cadeia.some((item, idx) => idx < cadeia.length - 1 && item.isInstitucional)
            );

            let toolbarHtml = '';
            let bodyHtml = '';

            if (st.loading) {
                bodyHtml = `
                    <div style="display:flex;flex-direction:column;gap:12px;">
                        <div class="tc-org-skel"></div>
                        <div class="tc-org-skel"></div>
                        <div class="tc-org-skel"></div>
                        <div class="tc-org-skel"></div>
                    </div>
                `;
            } else if (st.erro) {
                bodyHtml = `
                    <div class="tc-org-error">
                        <div><strong>Não foi possível carregar a hierarquia da unidade.</strong></div>
                        <div>${Utils.escapeHtml(st.erro)}</div>
                        <button type="button" class="tc-org-retry" data-tc-org-retry>
                            ${Icons.refresh} Tentar novamente
                        </button>
                    </div>
                `;
            } else if (!cadeia || cadeia.length === 0) {
                bodyHtml = `
                    <div class="tc-org-notice">
                        <div><strong>Unidade não localizada no SISORG</strong></div>
                        <div>
                            Não encontramos a lotação <strong>${Utils.escapeHtml(st.unidadeAlvo)}</strong> no organograma público do SISORG.
                            Você pode consultar a estrutura completa clicando no link abaixo.
                        </div>
                    </div>
                `;
            } else {
                const visiveis = st.mostrarInstitucionais
                    ? cadeia
                    : cadeia.filter((item, idx) => idx === cadeia.length - 1 || !item.isInstitucional);

                if (temInstitucionais) {
                    toolbarHtml = `
                        <div class="tc-org-toolbar">
                            <label class="tc-org-toggle-label">
                                <input type="checkbox" data-tc-org-toggle-inst ${st.mostrarInstitucionais ? 'checked' : ''}>
                                <span>Exibir órgãos institucionais (ex.: Pleno, Presidência)</span>
                            </label>
                            <span>${visiveis.length} ${visiveis.length === 1 ? 'nível' : 'níveis'}</span>
                        </div>
                    `;
                }

                bodyHtml = `
                    <div class="tc-org-tree">
                        ${visiveis
                            .map((item, idx) => {
                                const ehAtual = idx === visiveis.length - 1;
                                const conector =
                                    idx > 0
                                        ? '<div class="tc-org-connector"><div class="tc-org-connector-line"></div></div>'
                                        : '';
                                const photoUrl = SisorgOrg.construirUrlFoto(item.photo, st.photoPrefix);
                                const cachedPhoto = photoUrl ? SisorgOrg.photoMemCache.get(photoUrl) : null;
                                const iniciais = Utils.iniciais(item.chefeNome || item.unidade);

                                const avatarContent = item.isInstitucional
                                    ? Icons.building
                                    : cachedPhoto
                                    ? `<img src="${Utils.escapeHtml(cachedPhoto)}" alt="${Utils.escapeHtml(item.chefeNome || item.unidade)}">`
                                    : `<span>${Utils.escapeHtml(iniciais)}</span>`;

                                const mgrHtml = item.isInstitucional
                                    ? '<div class="tc-org-mgr" style="font-size:11px;">Órgão colegiado / unidade superior</div>'
                                    : item.chefeNome
                                    ? `<div class="tc-org-mgr">Chefia: <strong>${Utils.escapeHtml(item.chefeNome)}</strong></div>`
                                    : '<div class="tc-org-mgr">Chefia não informada</div>';

                                return `
                                    <div>
                                        ${conector}
                                        <div class="tc-org-node ${item.isInstitucional ? 'is-inst' : ''} ${ehAtual ? 'is-current' : ''}">
                                            <div class="tc-org-avatar" ${
                                                !item.isInstitucional && photoUrl && !cachedPhoto
                                                    ? `data-tc-org-photo-url="${Utils.escapeHtml(photoUrl)}" data-tc-org-alt="${Utils.escapeHtml(item.chefeNome || item.unidade)}"`
                                                    : ''
                                            }>
                                                ${avatarContent}
                                            </div>
                                            <div class="tc-org-info">
                                                <div class="tc-org-unit">
                                                    <span>${Utils.escapeHtml(item.unidade)}</span>
                                                    ${ehAtual ? '<span class="tc-org-badge">Sua lotação</span>' : ''}
                                                </div>
                                                ${mgrHtml}
                                            </div>
                                        </div>
                                    </div>
                                `;
                            })
                            .join('')}
                    </div>
                `;
            }

            const fonteTexto = st.updatedOn
                ? `Fonte: SISORG · Atualizado em ${st.updatedOn}`
                : 'Fonte: SISORG · Organograma TCE-MG';

            el.innerHTML = `
                <div class="tc-org-dialog">
                    <div class="tc-org-head">
                        <div>
                            <h2 class="tc-org-title" id="tc-org-modal-title">Hierarquia da Unidade</h2>
                            <div class="tc-org-subtitle">${Utils.escapeHtml(st.unidadeAlvo)}</div>
                        </div>
                        <button type="button" class="tc-org-close" data-tc-org-close aria-label="Fechar modal" title="Fechar (Esc)">
                            ${Icons.close}
                        </button>
                    </div>
                    ${toolbarHtml}
                    <div class="tc-org-body">${bodyHtml}</div>
                    <div class="tc-org-foot">
                        <span>${Utils.escapeHtml(fonteTexto)}</span>
                        <a href="${Utils.escapeHtml(st.orgPageUrl || CONFIG.sisorg.orgPageUrl)}" target="_blank" rel="noopener noreferrer">
                            Abrir SISORG completo ${Icons.external}
                        </a>
                    </div>
                </div>
            `;
        },

        async carregarFotosVisiveis() {
            if (!SisorgOrg.modalEl || !SisorgOrg.modalState.aberto) return;
            const avatares = Array.from(
                SisorgOrg.modalEl.querySelectorAll('[data-tc-org-photo-url]')
            );
            if (avatares.length === 0) return;

            await Promise.allSettled(
                avatares.map(async (avatarEl) => {
                    const url = avatarEl.getAttribute('data-tc-org-photo-url');
                    const alt = avatarEl.getAttribute('data-tc-org-alt') || 'Foto da chefia';
                    const dataUrl = await SisorgOrg.buscarFotoDataUrl(url);
                    if (!dataUrl || !SisorgOrg.modalState.aberto || !document.body.contains(avatarEl)) {
                        return;
                    }
                    const img = document.createElement('img');
                    img.src = dataUrl;
                    img.alt = alt;
                    avatarEl.innerHTML = '';
                    avatarEl.appendChild(img);
                    avatarEl.removeAttribute('data-tc-org-photo-url');
                })
            );
        },

        async abrir(nomeUnidade, { forceRefresh = false } = {}) {
            const alvo = String(nomeUnidade || '').trim();
            if (!alvo) return;

            SisorgOrg.modalState.aberto = true;
            SisorgOrg.modalState.unidadeAlvo = alvo;
            SisorgOrg.modalState.loading = true;
            SisorgOrg.modalState.erro = null;
            SisorgOrg.modalState.cadeia = null;
            SisorgOrg.renderizarModal();

            try {
                const dados = await SisorgOrg.carregarDados({ forceRefresh });
                if (!SisorgOrg.modalState.aberto) return;

                SisorgOrg.modalState.updatedOn = dados.updatedOn || '';
                SisorgOrg.modalState.photoPrefix =
                    dados.photoPrefix || CONFIG.sisorg.fallbackPhotoPrefix;
                SisorgOrg.modalState.orgPageUrl =
                    dados.orgPageUrl || CONFIG.sisorg.orgPageUrl;
                SisorgOrg.modalState.cadeia = SisorgOrg.encontrarCaminhoUnidade(dados, alvo);
                SisorgOrg.modalState.loading = false;
                SisorgOrg.renderizarModal();
                SisorgOrg.carregarFotosVisiveis();
            } catch (err) {
                if (!SisorgOrg.modalState.aberto) return;
                SisorgOrg.modalState.loading = false;
                SisorgOrg.modalState.erro =
                    err?.message || 'Erro ao consultar os dados do organograma no SISORG.';
                SisorgOrg.renderizarModal();
            }
        },

        fechar() {
            SisorgOrg.modalState.aberto = false;
            if (SisorgOrg.modalEl) {
                SisorgOrg.modalEl.classList.remove('is-open');
            }
        }
    };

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
            style.textContent = `
body .page-header.navbar {
    height: 61px !important;
    min-height: 61px !important;
    padding: 0 !important;
    margin: 0 !important;
    border: 0 !important;
    background: linear-gradient(125deg, #8F1B1B 0%, #9E2121 62%, #6E1010 62.2%, #590B0B 100%) !important;
    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.14) !important;
}

body .page-header.navbar .page-header-inner {
    display: flex !important;
    align-items: center !important;
    justify-content: flex-start !important;
    gap: 10px !important;
    width: 100% !important;
    height: 61px !important;
    margin: 0 !important;
    padding: 0 18px !important;
    box-sizing: border-box !important;
    position: relative !important;
}

body .page-header.navbar .page-header-inner::before,
body .page-header.navbar .page-header-inner::after {
    display: none !important;
    content: none !important;
}

/* Logotipo oficial (Opcao 1): preserva background-image do portal, não clicável.
   No desktop usa background-size: auto 32px + width 245px para eliminar a folga
   transparente à direita do PNG e alinhar o botão Início rente ao logotipo. */
body .page-header.navbar .page-header-inner .page-logo {
    order: 1 !important;
    position: static !important;
    float: none !important;
    display: block !important;
    flex: 0 0 auto !important;
    width: 245px !important;
    max-width: 245px !important;
    min-width: 0 !important;
    height: 34px !important;
    padding: 0 !important;
    margin: 0 !important;
    overflow: hidden !important;
    background-color: transparent !important;
    background-repeat: no-repeat !important;
    background-position: left center !important;
    background-size: auto 32px !important;
    pointer-events: none !important;
    cursor: default !important;
}

body .page-header.navbar .page-header-inner .page-logo > a {
    display: none !important;
    pointer-events: none !important;
}

/* Botão de recolher/expandir menu lateral no desktop (>= 992px) */
#${NAV_SIDEBAR_TOGGLE_ID} {
    order: 0 !important;
    position: static !important;
    flex: 0 0 auto !important;
    display: inline-flex !important;
    align-items: center !important;
    justify-content: center !important;
    width: 34px !important;
    height: 34px !important;
    min-width: 34px !important;
    margin: 0 !important;
    padding: 0 !important;
    border-radius: 9px !important;
    border: 1px solid rgba(255, 255, 255, 0.34) !important;
    background: rgba(255, 255, 255, 0.14) !important;
    color: #FFFFFF !important;
    cursor: pointer !important;
    box-shadow: 0 2px 6px rgba(0, 0, 0, 0.14) !important;
    transition: background 0.15s ease, border-color 0.15s ease !important;
    box-sizing: border-box !important;
}

#${NAV_SIDEBAR_TOGGLE_ID}:hover {
    background: rgba(255, 255, 255, 0.25) !important;
    border-color: rgba(255, 255, 255, 0.58) !important;
}

body.tcemg-sidebar-collapsed #${NAV_SIDEBAR_TOGGLE_ID} {
    background: rgba(255, 255, 255, 0.28) !important;
    border-color: rgba(255, 255, 255, 0.65) !important;
}

/* Botão hamburger redesenhado (oculto no desktop >= 992px) */
body .page-header.navbar .page-header-inner .menu-toggler.responsive-toggler {
    order: 1 !important;
    display: none !important;
    position: static !important;
    float: none !important;
    flex: 0 0 auto !important;
    align-items: center !important;
    justify-content: center !important;
    width: 34px !important;
    height: 34px !important;
    min-width: 34px !important;
    margin: 0 !important;
    padding: 0 !important;
    border-radius: 9px !important;
    border: 1px solid rgba(255, 255, 255, 0.34) !important;
    background: rgba(255, 255, 255, 0.14) !important;
    background-image: none !important;
    color: #FFFFFF !important;
    opacity: 1 !important;
    text-decoration: none !important;
    box-shadow: 0 2px 6px rgba(0, 0, 0, 0.14) !important;
    transition: background 0.15s ease, border-color 0.15s ease !important;
    cursor: pointer !important;
    box-sizing: border-box !important;
}

body .page-header.navbar .page-header-inner .menu-toggler.responsive-toggler:hover,
body .page-header.navbar .page-header-inner .menu-toggler.responsive-toggler:focus {
    background: rgba(255, 255, 255, 0.25) !important;
    border-color: rgba(255, 255, 255, 0.58) !important;
    color: #FFFFFF !important;
    opacity: 1 !important;
    outline: none !important;
}

/* Neutraliza pseudo-elemento "| Menu" do estilo.css */
body .page-header.navbar .page-header-inner .menu-toggler.responsive-toggler::before,
body .page-header.navbar .page-header-inner .menu-toggler.responsive-toggler::after {
    content: none !important;
    display: none !important;
    border: 0 !important;
}

/* Botão Início (subpáginas): ícone + texto no desktop, só ícone em telas menores */
#${NAV_HOME_ID} {
    order: 2 !important;
    position: static !important;
    left: auto !important;
    right: auto !important;
    top: auto !important;
    flex: 0 0 auto !important;
    margin: 0 !important;
    display: inline-flex !important;
    align-items: center !important;
    justify-content: center !important;
    gap: 6px !important;
    height: 34px !important;
    line-height: 1 !important;
    padding: 0 12px !important;
    border-radius: 9px !important;
    border: 1px solid rgba(255, 255, 255, 0.34) !important;
    background: rgba(255, 255, 255, 0.14) !important;
    color: #FFFFFF !important;
    font-family: 'Montserrat', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif !important;
    font-size: 12.5px !important;
    font-weight: 600 !important;
    letter-spacing: 0.01em !important;
    white-space: nowrap !important;
    cursor: pointer !important;
    box-shadow: 0 2px 6px rgba(0, 0, 0, 0.14) !important;
    transition: background 0.15s ease, border-color 0.15s ease !important;
    box-sizing: border-box !important;
}

#${NAV_HOME_ID}:hover {
    background: rgba(255, 255, 255, 0.25) !important;
    border-color: rgba(255, 255, 255, 0.58) !important;
}

/* Sino da Central de Notificações (Home e subpáginas) */
#${NAV_BELL_ID} {
    order: 5 !important;
    position: static !important;
    left: auto !important;
    right: auto !important;
    top: auto !important;
    flex: 0 0 auto !important;
    margin: 0 !important;
    display: inline-flex !important;
    align-items: center !important;
    justify-content: center !important;
    gap: 6px !important;
    height: 34px !important;
    min-width: 36px !important;
    padding: 0 10px !important;
    border-radius: 9px !important;
    border: 1px solid rgba(255, 255, 255, 0.34) !important;
    background: rgba(255, 255, 255, 0.14) !important;
    color: #FFFFFF !important;
    font-family: 'Montserrat', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif !important;
    font-size: 12px !important;
    font-weight: 700 !important;
    white-space: nowrap !important;
    cursor: pointer !important;
    box-shadow: 0 2px 6px rgba(0, 0, 0, 0.14) !important;
    transition: background 0.15s ease, border-color 0.15s ease !important;
    box-sizing: border-box !important;
}

#${NAV_BELL_ID}:hover {
    background: rgba(255, 255, 255, 0.25) !important;
    border-color: rgba(255, 255, 255, 0.58) !important;
}

/* Menu do usuário à direita — linha única estável em todas as larguras */
body .page-header.navbar .page-header-inner .top-menu {
    order: 6 !important;
    position: static !important;
    left: auto !important;
    right: auto !important;
    top: auto !important;
    float: none !important;
    clear: none !important;
    flex: 0 0 auto !important;
    width: auto !important;
    height: auto !important;
    margin: 0 !important;
    padding: 0 !important;
    background: transparent !important;
    background-image: none !important;
    display: flex !important;
    align-items: center !important;
}

body .page-header.navbar .page-header-inner .top-menu .navbar-nav {
    float: none !important;
    display: flex !important;
    align-items: center !important;
    margin: 0 !important;
    padding: 0 !important;
    list-style: none !important;
}

body .page-header.navbar .page-header-inner .top-menu .navbar-nav > li.dropdown-user {
    position: relative !important;
    float: none !important;
    display: flex !important;
    align-items: center !important;
    height: 34px !important;
    margin: 0 !important;
    padding: 0 !important;
}

body .page-header.navbar .page-header-inner .top-menu .navbar-nav > li.dropdown-user > a.dropdown-toggle {
    display: inline-flex !important;
    align-items: center !important;
    gap: 6px !important;
    height: 34px !important;
    padding: 0 8px 0 4px !important;
    margin: 0 !important;
    border-radius: 9px !important;
    background: transparent !important;
    color: #FFFFFF !important;
    white-space: nowrap !important;
    text-decoration: none !important;
    line-height: 1 !important;
    transition: background 0.15s ease !important;
}

body .page-header.navbar .page-header-inner .top-menu .navbar-nav > li.dropdown-user > a.dropdown-toggle:hover,
body .page-header.navbar .page-header-inner .top-menu .navbar-nav > li.dropdown-user.open > a.dropdown-toggle {
    background: rgba(255, 255, 255, 0.16) !important;
}

body .page-header.navbar .page-header-inner .top-menu .navbar-nav > li.dropdown-user > a.dropdown-toggle > img {
    float: none !important;
    margin: 0 !important;
    width: 26px !important;
    height: 26px !important;
    border-radius: 50% !important;
    object-fit: cover !important;
    display: block !important;
    flex-shrink: 0 !important;
}

body .page-header.navbar .page-header-inner .top-menu .navbar-nav > li.dropdown-user > a.dropdown-toggle > .username {
    display: inline-flex !important;
    align-items: center !important;
    color: rgba(255, 255, 255, 0.94) !important;
    font-size: 13px !important;
    font-weight: 500 !important;
    line-height: 1 !important;
    margin: 0 !important;
}

body .page-header.navbar .page-header-inner .top-menu .navbar-nav > li.dropdown-user > a.dropdown-toggle > .username label {
    margin: 0 !important;
    padding: 0 !important;
    cursor: pointer !important;
    font-weight: 500 !important;
    color: inherit !important;
    line-height: 1 !important;
}

body .page-header.navbar .page-header-inner .top-menu .navbar-nav > li.dropdown-user > a.dropdown-toggle > i {
    float: none !important;
    margin: 0 !important;
    color: rgba(255, 255, 255, 0.85) !important;
    font-size: 12px !important;
    line-height: 1 !important;
}

body .page-header.navbar .page-header-inner .top-menu .navbar-nav > li.dropdown-user > .dropdown-menu {
    position: absolute !important;
    right: 0 !important;
    left: auto !important;
    top: calc(100% + 8px) !important;
    margin-top: 0 !important;
    min-width: 175px !important;
    background-color: #FFFFFF !important;
    border: 1px solid #E5E7EB !important;
    border-radius: 10px !important;
    box-shadow: 0 10px 26px rgba(15, 23, 42, 0.2) !important;
    z-index: 10010 !important;
}

/* Tablet e Celular (<= 991px): [☰] [🏠]  [Logo centralizado]  [Sino] [Perfil] */
@media (max-width: 991px) {
    #${NAV_SIDEBAR_TOGGLE_ID} {
        display: none !important;
    }

    body .page-header.navbar .page-header-inner {
        padding: 0 12px !important;
        gap: 8px !important;
    }

    body .page-header.navbar .page-header-inner .menu-toggler.responsive-toggler {
        display: inline-flex !important;
        order: 1 !important;
    }

    #${NAV_HOME_ID} {
        order: 2 !important;
        width: 34px !important;
        min-width: 34px !important;
        padding: 0 !important;
    }

    #${NAV_HOME_ID} .tc-nav-home-label {
        display: none !important;
    }

    body .page-header.navbar .page-header-inner .page-logo {
        order: 3 !important;
        flex: 1 1 auto !important;
        width: auto !important;
        max-width: none !important;
        min-width: 0 !important;
        height: 36px !important;
        margin: 0 4px !important;
        background-position: center center !important;
        background-size: contain !important;
    }

    #${NAV_BELL_ID} {
        order: 5 !important;
        margin-left: 0 !important;
    }
}

/* Celular (<= 640px): compacta espaçamentos e oculta texto do usuário */
@media (max-width: 640px) {
    body .page-header.navbar .page-header-inner {
        padding: 0 10px !important;
        gap: 6px !important;
    }

    body .page-header.navbar .page-header-inner .page-logo {
        height: 32px !important;
        margin: 0 2px !important;
    }

    #${NAV_BELL_ID} {
        padding: 0 8px !important;
        gap: 4px !important;
    }

    body .page-header.navbar .page-header-inner .top-menu .navbar-nav > li.dropdown-user > a.dropdown-toggle {
        padding: 0 4px !important;
        gap: 4px !important;
    }

    body .page-header.navbar .page-header-inner .top-menu .navbar-nav > li.dropdown-user > a.dropdown-toggle > .username {
        display: none !important;
    }
}
`;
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
            style.textContent = `
/* --- Fundo do canvas + sidebar full-height sincronizada (usa variáveis --tc-* do tema ativo) --- */
body.tcemg-shell-active,
body.tcemg-shell-active .page-container {
    background-color: var(--tc-canvas, #F4F6F9) !important;
    background-image: none !important;
}

body.tcemg-shell-active .page-content-wrapper {
    background-color: var(--tc-canvas, #F4F6F9) !important;
}

body.tcemg-shell-active .page-content-wrapper .page-content,
body.tcemg-shell-active .portal-shell .page-content {
    background-color: var(--tc-canvas, #F4F6F9) !important;
    background-image: none !important;
    padding: 16px 28px 32px 28px !important;
    box-sizing: border-box !important;
}

/* Desktop (>= 992px): Flexbox com align-items: stretch garante que sidebar
   e área de conteúdo sempre tenham exatamente a mesma altura total (sem corte no rodapé) */
@media (min-width: 992px) {
    body.tcemg-shell-active .page-container {
        display: flex !important;
        align-items: stretch !important;
        min-height: calc(100vh - 61px) !important;
        width: 100% !important;
    }

    body.tcemg-shell-active .page-container::before,
    body.tcemg-shell-active .page-container::after {
        display: none !important;
        content: none !important;
    }

    body.tcemg-shell-active .page-sidebar-wrapper {
        flex: 0 0 260px !important;
        width: 260px !important;
        background-color: var(--tc-sidebar-bg, #FFFFFF) !important;
        border-right: 1px solid var(--tc-border, #E5E7EB) !important;
        box-sizing: border-box !important;
        display: flex !important;
        flex-direction: column !important;
        overflow: hidden !important;
        transition: flex-basis 0.24s cubic-bezier(0.22, 1, 0.36, 1), width 0.24s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.2s ease !important;
    }

    body.tcemg-shell-active .page-sidebar-wrapper .page-sidebar {
        float: none !important;
        width: 260px !important;
        min-width: 260px !important;
        margin: 0 !important;
        flex: 1 1 auto !important;
        background-color: var(--tc-sidebar-bg, #FFFFFF) !important;
    }

    body.tcemg-shell-active .page-content-wrapper {
        flex: 1 1 auto !important;
        min-width: 0 !important;
        float: none !important;
        width: auto !important;
        display: flex !important;
        flex-direction: column !important;
        background-color: var(--tc-canvas, #F4F6F9) !important;
    }

    body.tcemg-shell-active .page-content-wrapper .page-content {
        margin-left: 0 !important;
        flex: 1 1 auto !important;
        border-left: 0 !important;
        min-height: 0 !important;
        padding-left: 28px !important;
        padding-right: clamp(28px, calc(100vw - 1260px - 260px - 28px), 288px) !important;
        transition: padding-right 0.24s cubic-bezier(0.22, 1, 0.36, 1) !important;
    }

    body.tcemg-shell-active .portal-sidebar {
        border-right: 1px solid var(--tc-border, #E5E7EB) !important;
        overflow: hidden !important;
        transition: flex-basis 0.24s cubic-bezier(0.22, 1, 0.36, 1), width 0.24s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.2s ease !important;
    }

    body.tcemg-shell-active .portal-shell .page-content {
        border-left: 0 !important;
        min-height: calc(100vh - 61px) !important;
        padding-left: 28px !important;
        padding-right: clamp(28px, calc(100vw - 1260px - 260px - 28px), 288px) !important;
        transition: padding-right 0.24s cubic-bezier(0.22, 1, 0.36, 1) !important;
    }

    /* Desktop com sidebar recolhida pelo usuário: conteúdo centralizado na largura total */
    body.tcemg-shell-active.tcemg-sidebar-collapsed .page-sidebar-wrapper,
    body.tcemg-shell-active.tcemg-sidebar-collapsed .portal-sidebar {
        flex: 0 0 0px !important;
        width: 0 !important;
        min-width: 0 !important;
        border-right-width: 0 !important;
        opacity: 0 !important;
        pointer-events: none !important;
        padding-left: 0 !important;
        padding-right: 0 !important;
    }

    body.tcemg-shell-active.tcemg-sidebar-collapsed .page-content-wrapper .page-content,
    body.tcemg-shell-active.tcemg-sidebar-collapsed .portal-shell .page-content {
        padding-right: 28px !important;
    }
}

/* --- Centralização do conteúdo em monitores grandes (Home e Subpáginas) --- */
body.tcemg-shell-active #formulario {
    width: 100% !important;
    max-width: 1260px !important;
    min-width: 0 !important;
    margin-left: auto !important;
    margin-right: auto !important;
    box-sizing: border-box !important;
}

/* --- Breadcrumb (.page-bar) limpo e alinhado ao eixo central --- */
body.tcemg-shell-active .page-bar {
    width: 100% !important;
    max-width: 1260px !important;
    margin: 0 auto 12px auto !important;
    padding: 2px 2px 8px 2px !important;
    background: transparent !important;
    background-color: transparent !important;
    border: 0 !important;
    border-bottom: 1px solid var(--tc-border, #E5E7EB) !important;
    box-shadow: none !important;
    min-height: 0 !important;
    box-sizing: border-box !important;
}

body.tcemg-shell-active .page-bar .row {
    padding-top: 0 !important;
    margin-left: 0 !important;
    margin-right: 0 !important;
}

body.tcemg-shell-active .page-bar a,
body.tcemg-shell-active .page-bar a *,
body.tcemg-shell-active .page-bar [data-tc-bc-accent="1"],
body.tcemg-shell-active .page-bar [data-tc-bc-accent="1"] * {
    color: var(--tc-brand-text, #9A1E1E) !important;
    font-weight: 600 !important;
    text-decoration: none !important;
}

body.tcemg-shell-active .page-bar a:hover {
    text-decoration: underline !important;
}

/* --- Sidebar Lateral Moderna (Desktop e Mobile · segue o tema ativo) --- */
body.tcemg-shell-active .page-sidebar,
body.tcemg-shell-active .page-sidebar.navbar-collapse,
body.tcemg-shell-active .page-sidebar .page-sidebar-menu,
body.tcemg-shell-active .portal-sidebar {
    background-color: var(--tc-sidebar-bg, #FFFFFF) !important;
    background-image: none !important;
    color: var(--tc-text-secondary, #374151) !important;
}

body.tcemg-shell-active .page-sidebar .page-sidebar-menu {
    padding: 12px 10px 24px 10px !important;
}

body.tcemg-shell-active .page-sidebar .page-sidebar-menu > li.heading {
    padding: 14px 10px 5px 10px !important;
    margin: 0 !important;
    border: 0 !important;
}

body.tcemg-shell-active .page-sidebar .page-sidebar-menu > li.heading:first-child {
    padding-top: 6px !important;
}

body.tcemg-shell-active .page-sidebar .page-sidebar-menu > li.heading > h3,
body.tcemg-shell-active .portal-sidebar h4 {
    font-family: 'Montserrat', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif !important;
    font-size: 10.5px !important;
    font-weight: 700 !important;
    letter-spacing: 0.06em !important;
    text-transform: uppercase !important;
    color: var(--tc-brand-text, #9A1E1E) !important;
    margin: 0 !important;
}

body.tcemg-shell-active .portal-sidebar h4 {
    margin: 16px 6px 6px 6px !important;
}

body.tcemg-shell-active .portal-sidebar h4:first-child {
    margin-top: 4px !important;
}

body.tcemg-shell-active .page-sidebar .page-sidebar-menu > li,
body.tcemg-shell-active .page-sidebar .page-sidebar-menu > li.active,
body.tcemg-shell-active .page-sidebar .page-sidebar-menu > li.open,
body.tcemg-shell-active .page-sidebar .page-sidebar-menu > li:hover,
body.tcemg-shell-active .page-sidebar .page-sidebar-menu .sub-menu > li,
body.tcemg-shell-active .page-sidebar .page-sidebar-menu .sub-menu > li.active,
body.tcemg-shell-active .page-sidebar .page-sidebar-menu .sub-menu > li.open,
body.tcemg-shell-active .page-sidebar .page-sidebar-menu .sub-menu > li:hover {
    margin: 1px 0 !important;
    border: 0 !important;
    background: transparent !important;
    background-color: transparent !important;
}

body.tcemg-shell-active .page-sidebar .page-sidebar-menu > li > a > .selected,
body.tcemg-shell-active .page-sidebar .page-sidebar-menu > li.active > a > .selected {
    display: none !important;
}

body.tcemg-shell-active .page-sidebar .page-sidebar-menu > li > a,
body.tcemg-shell-active .portal-sidebar a {
    font-family: 'Montserrat', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif !important;
    font-size: 13px !important;
    font-weight: 500 !important;
    color: var(--tc-text-secondary, #374151) !important;
    padding: 8px 10px !important;
    border-radius: 8px !important;
    border-top: 0 !important;
    border-bottom: 0 !important;
    background: transparent !important;
    text-decoration: none !important;
    transition: background 0.15s ease, color 0.15s ease !important;
}

body.tcemg-shell-active .page-sidebar .page-sidebar-menu > li > a:hover,
body.tcemg-shell-active .page-sidebar .page-sidebar-menu > li.open > a,
body.tcemg-shell-active .portal-sidebar a:hover {
    background-color: var(--tc-sidebar-hover, #F4F6F9) !important;
    color: var(--tc-text, #111827) !important;
}

body.tcemg-shell-active .page-sidebar .page-sidebar-menu > li.active > a,
body.tcemg-shell-active .page-sidebar .page-sidebar-menu > li.active.open > a,
body.tcemg-shell-active .portal-sidebar a.is-active {
    background-color: var(--tc-sidebar-active-bg, #FDF2F2) !important;
    color: var(--tc-sidebar-active-text, #9A1E1E) !important;
    font-weight: 700 !important;
}

body.tcemg-shell-active .page-sidebar .page-sidebar-menu > li > a > i {
    color: var(--tc-text-muted, #6B7280) !important;
}

body.tcemg-shell-active .page-sidebar .page-sidebar-menu > li.active > a > i,
body.tcemg-shell-active .page-sidebar .page-sidebar-menu > li:hover > a > i {
    color: var(--tc-sidebar-active-text, #9A1E1E) !important;
}

body.tcemg-shell-active .page-sidebar .page-sidebar-menu .sub-menu {
    background: transparent !important;
    margin: 2px 0 6px 10px !important;
    padding: 0 0 0 8px !important;
    border-left: 1.5px solid var(--tc-border, #E5E7EB) !important;
}

body.tcemg-shell-active .page-sidebar .page-sidebar-menu .sub-menu > li > a {
    font-family: 'Montserrat', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif !important;
    font-size: 12.5px !important;
    font-weight: 500 !important;
    color: var(--tc-text-secondary, #4B5563) !important;
    padding: 6px 10px !important;
    border-radius: 7px !important;
    background: transparent !important;
    transition: background 0.15s ease, color 0.15s ease !important;
}

body.tcemg-shell-active .page-sidebar .page-sidebar-menu .sub-menu > li > a:hover {
    background-color: var(--tc-sidebar-hover, #F4F6F9) !important;
    color: var(--tc-text, #111827) !important;
}

body.tcemg-shell-active .page-sidebar .page-sidebar-menu .sub-menu > li.active > a {
    background-color: var(--tc-sidebar-active-bg, #FDF2F2) !important;
    color: var(--tc-sidebar-active-text, #9A1E1E) !important;
    font-weight: 700 !important;
}

body.tcemg-shell-active .page-sidebar .page-sidebar-menu > li > a > .arrow::before {
    color: var(--tc-text-muted, #9CA3AF) !important;
}

body.tcemg-shell-active .page-sidebar .page-sidebar-menu > li.active > a > .arrow::before,
body.tcemg-shell-active .page-sidebar .page-sidebar-menu > li.open > a > .arrow::before {
    color: var(--tc-sidebar-active-text, #9A1E1E) !important;
}

/* Backdrop oculto no desktop (>= 992px) */
#tcemg-sidebar-backdrop {
    display: none;
}

/* --- Comportamento único para Tablet e Smartphone (<= 991px):
       Gaveta lateral deslizante fixa à esquerda com backdrop --- */
@media (max-width: 991px) {
    body.tcemg-shell-active,
    body.tcemg-shell-active .page-container {
        background-color: var(--tc-canvas, #F4F6F9) !important;
    }

    body.tcemg-shell-active .page-content-wrapper .page-content,
    body.tcemg-shell-active .portal-shell .page-content {
        border-left: 0 !important;
        padding: 12px 16px 28px 16px !important;
        min-height: calc(100vh - 61px) !important;
    }

    body.tcemg-shell-active .page-sidebar-wrapper {
        position: static !important;
        width: 0 !important;
        height: 0 !important;
        margin: 0 !important;
        padding: 0 !important;
    }

    body.tcemg-shell-active .page-sidebar.navbar-collapse,
    body.tcemg-shell-active .page-sidebar.navbar-collapse.collapse,
    body.tcemg-shell-active .page-sidebar.navbar-collapse.collapsing,
    body.tcemg-shell-active .portal-sidebar {
        display: block !important;
        position: fixed !important;
        top: 61px !important;
        left: 0 !important;
        bottom: 0 !important;
        width: 272px !important;
        max-width: 82vw !important;
        height: calc(100vh - 61px) !important;
        max-height: calc(100vh - 61px) !important;
        margin: 0 !important;
        padding: 0 !important;
        overflow-y: auto !important;
        overflow-x: hidden !important;
        -webkit-overflow-scrolling: touch !important;
        background-color: var(--tc-sidebar-bg, #FFFFFF) !important;
        border-right: 1px solid var(--tc-border, #E5E7EB) !important;
        border-bottom: 0 !important;
        box-shadow: 8px 0 28px rgba(15, 23, 42, 0.18) !important;
        z-index: 9990 !important;
        transform: translateX(-105%) !important;
        visibility: hidden !important;
        pointer-events: none !important;
        transition:
            transform 0.28s cubic-bezier(0.22, 1, 0.36, 1),
            visibility 0s linear 0.28s !important;
    }

    body.tcemg-shell-active .portal-sidebar {
        padding: 12px 10px 28px 10px !important;
        box-sizing: border-box !important;
    }

    body.tcemg-shell-active .page-sidebar.navbar-collapse.in,
    body.tcemg-shell-active .page-sidebar.navbar-collapse.show,
    body.tcemg-shell-active .portal-sidebar.in {
        transform: translateX(0) !important;
        visibility: visible !important;
        pointer-events: auto !important;
        transition:
            transform 0.28s cubic-bezier(0.22, 1, 0.36, 1),
            visibility 0s linear 0s !important;
    }

    body.tcemg-shell-active .page-sidebar .page-sidebar-menu {
        padding: 12px 10px 28px 10px !important;
        margin: 0 !important;
    }

    body.tcemg-shell-active .page-sidebar .page-sidebar-menu > li > a,
    body.tcemg-shell-active .page-sidebar .page-sidebar-menu .sub-menu > li > a,
    body.tcemg-shell-active .portal-sidebar a {
        min-height: 38px !important;
        display: flex !important;
        align-items: center !important;
    }

    #tcemg-sidebar-backdrop {
        display: block !important;
        position: fixed !important;
        top: 61px !important;
        left: 0 !important;
        right: 0 !important;
        bottom: 0 !important;
        background: rgba(15, 23, 42, 0.42) !important;
        backdrop-filter: blur(1.5px) !important;
        -webkit-backdrop-filter: blur(1.5px) !important;
        z-index: 9985 !important;
        opacity: 0 !important;
        visibility: hidden !important;
        pointer-events: none !important;
        transition: opacity 0.24s ease, visibility 0s linear 0.24s !important;
    }

    body.tcemg-shell-active.tcemg-sidebar-open #tcemg-sidebar-backdrop {
        opacity: 1 !important;
        visibility: visible !important;
        pointer-events: auto !important;
        transition: opacity 0.24s ease, visibility 0s linear 0s !important;
    }

    body.tcemg-shell-active.tcemg-sidebar-open {
        overflow: hidden !important;
    }
}

@media (max-width: 720px) {
    body.tcemg-shell-active .page-content-wrapper .page-content,
    body.tcemg-shell-active .portal-shell .page-content {
        width: 100% !important;
        padding: 10px 12px 24px 12px !important;
    }

    body.tcemg-shell-active .page-bar {
        margin-bottom: 8px !important;
        padding: 2px 2px 6px 2px !important;
    }
}

@media (prefers-reduced-motion: reduce) {
    body.tcemg-shell-active .page-sidebar.navbar-collapse,
    body.tcemg-shell-active .page-sidebar-wrapper,
    body.tcemg-shell-active .page-content-wrapper .page-content,
    body.tcemg-shell-active .portal-sidebar,
    body.tcemg-shell-active .portal-shell .page-content,
    #tcemg-sidebar-backdrop {
        transition: none !important;
    }
}

/* Backdrop unificado com desfoque suave para todos os modais nativos (PrimeFaces e Bootstrap) */
body.tcemg-shell-active .ui-widget-overlay,
body.tcemg-shell-active .modal-backdrop,
body.tcemg-shell-active .modal-backdrop.in {
    background: rgba(15, 23, 42, 0.52) !important;
    background-color: rgba(15, 23, 42, 0.52) !important;
    background-image: none !important;
    opacity: 1 !important;
    filter: none !important;
    backdrop-filter: blur(2.5px) !important;
    -webkit-backdrop-filter: blur(2.5px) !important;
}

/* --- Acessibilidade de teclado (:focus-visible) em toda a interface --- */
#${ROOT_ID} :is(button, a, input, select, [tabindex]):focus-visible,
#${SLIM_ID} :is(button, a, input, select, [tabindex]):focus-visible,
#${FREQ_ANUAL_ID} :is(button, a, input, select, [tabindex]):focus-visible,
#${CV_ROOT_ID} :is(button, a, input, select, [tabindex]):focus-visible,
#${CV_MODAL_ID} :is(button, a, input, select, [tabindex]):focus-visible,
#tcemg-cv-confirm :is(button, a, input, select, [tabindex]):focus-visible,
#${NOTIF_CENTER_ID} :is(button, a, input, select, [tabindex]):focus-visible,
#${ORG_MODAL_ID} :is(button, a, input, select, [tabindex]):focus-visible,
body.tcemg-shell-active .page-sidebar a:focus-visible,
body.tcemg-shell-active .portal-sidebar a:focus-visible {
    outline: 2px solid var(--tc-brand-text, #9A1E1E) !important;
    outline-offset: 2px !important;
}

body .page-header.navbar :is(button, a):focus-visible {
    outline: 2px solid rgba(255, 255, 255, 0.92) !important;
    outline-offset: 2px !important;
}

/* --- Toast visual global (Home e Subpáginas) --- */
#tcemg-toast-stack {
    position: fixed;
    right: 18px;
    bottom: 18px;
    z-index: 10150;
    display: flex;
    flex-direction: column;
    gap: 10px;
    max-width: min(360px, calc(100vw - 24px));
    font-family: 'Montserrat', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
}

.tcemg-toast {
    background: var(--tc-surface, #FFFFFF);
    color: var(--tc-text, #111827);
    border: 1px solid var(--tc-border, #E5E7EB);
    border-left: 4px solid var(--tc-brand, #9A1E1E);
    border-radius: 10px !important;
    box-shadow: 0 10px 28px rgba(15, 23, 42, 0.16);
    padding: 12px 14px;
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 10px;
    transition: opacity 0.2s ease, transform 0.2s ease;
}

.tcemg-toast.is-success { border-left-color: #15803D; }
.tcemg-toast.is-warning { border-left-color: #D97706; }
.tcemg-toast.is-danger  { border-left-color: #DC2626; }
.tcemg-toast.is-leaving { opacity: 0; transform: translateY(8px); }

.tcemg-toast-title {
    font-size: 12.5px;
    font-weight: 700;
    margin-bottom: 3px;
}

.tcemg-toast-text {
    font-size: 12px;
    color: var(--tc-text-secondary, #4B5563);
    line-height: 1.4;
}

.tcemg-toast-close {
    border: 0;
    background: transparent;
    color: var(--tc-text-muted, #9CA3AF);
    font-size: 18px;
    line-height: 1;
    cursor: pointer;
    padding: 0 2px;
}

.tcemg-toast-close:hover {
    color: var(--tc-text, #111827);
}
`;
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
            style.textContent = `
#${NAV_BELL_ID} .tc-nav-bell-badge {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    min-width: 18px;
    height: 18px;
    padding: 0 5px;
    border-radius: 999px !important;
    background: #F59E0B;
    color: #FFFFFF;
    font-size: 10.5px;
    font-weight: 800;
    line-height: 1;
    box-shadow: 0 1px 3px rgba(0, 0, 0, 0.25);
}

#${NAV_BELL_ID} .tc-nav-bell-badge.is-danger {
    background: #EF4444;
}

#${NAV_BELL_ID} .tc-nav-bell-badge.is-positive {
    background: #16A34A;
}

#${NAV_BELL_ID} .tc-nav-bell-badge.is-info {
    background: #2563EB;
}

#${NAV_BELL_ID} .tc-nav-bell-badge.is-empty {
    display: none;
}

#${NAV_BELL_ID} .tc-nav-bell-dot {
    width: 7px;
    height: 7px;
    border-radius: 50% !important;
    background: rgba(255, 255, 255, 0.45);
}

#${NAV_BELL_ID} .tc-nav-bell-dot.is-on {
    background: #4ADE80;
}

#${NAV_BELL_ID} .tc-nav-bell-dot.is-hidden {
    display: none;
}

#${NOTIF_CENTER_ID} {
    position: fixed;
    z-index: 10250;
    width: min(368px, calc(100vw - 24px));
    max-height: min(76vh, 520px);
    background: #FFFFFF;
    border: 1px solid #E5E7EB;
    border-top: 3px solid #9A1E1E;
    border-radius: 12px !important;
    box-shadow: 0 16px 40px rgba(15, 23, 42, 0.18);
    font-family: 'Montserrat', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
    color: #111827;
    display: none;
    flex-direction: column;
    overflow: hidden;
    box-sizing: border-box;
}

#${NOTIF_CENTER_ID}.is-open {
    display: flex;
}

#${NOTIF_CENTER_ID} *, #${NOTIF_CENTER_ID} *::before, #${NOTIF_CENTER_ID} *::after {
    box-sizing: border-box;
}

#${NOTIF_CENTER_ID} .tc-nc-head {
    padding: 12px 14px;
    border-bottom: 1px solid #E5E7EB;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    background: linear-gradient(180deg, #FFFFFF 0%, #FAFAFB 100%);
}

#${NOTIF_CENTER_ID} .tc-nc-title {
    font-size: 13.5px;
    font-weight: 700;
    color: #111827;
    display: inline-flex;
    align-items: center;
    gap: 7px;
}

#${NOTIF_CENTER_ID} .tc-nc-head-actions {
    display: inline-flex;
    align-items: center;
    gap: 6px;
}

#${NOTIF_CENTER_ID} .tc-nc-icon-btn {
    border: 1px solid #E5E7EB;
    background: #FFFFFF;
    color: #4B5563;
    border-radius: 7px !important;
    height: 28px;
    padding: 0 8px;
    margin: 0 !important;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 4px;
    font-family: inherit;
    font-size: 11.5px;
    font-weight: 600;
    cursor: pointer;
    transition: border-color 0.15s ease, color 0.15s ease, background 0.15s ease;
}

#${NOTIF_CENTER_ID} .tc-nc-icon-btn:hover {
    border-color: #9A1E1E;
    color: #9A1E1E;
    background: #FDF2F2;
}

#${NOTIF_CENTER_ID} .tc-nc-body {
    padding: 12px 14px;
    overflow-y: auto;
    overscroll-behavior: contain;
    display: flex;
    flex-direction: column;
    gap: 10px;
}

#${NOTIF_CENTER_ID} .tc-nc-empty {
    padding: 18px 12px;
    text-align: center;
    color: #6B7280;
    font-size: 12.5px;
    line-height: 1.45;
}

#${NOTIF_CENTER_ID} .tc-nc-empty-icon {
    width: 34px;
    height: 34px;
    border-radius: 999px !important;
    background: #ECFDF5;
    color: #15803D;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    margin-bottom: 8px;
}

#${NOTIF_CENTER_ID} .tc-nc-card {
    border: 1px solid #E5E7EB;
    border-left: 3.5px solid #D97706;
    border-radius: 9px !important;
    padding: 10px 12px;
    background: #FFFFFF;
    display: flex;
    flex-direction: column;
    gap: 6px;
}

#${NOTIF_CENTER_ID} .tc-nc-card.is-danger {
    border-left-color: #DC2626;
    background: #FEF2F2;
    border-color: #FECACA;
}

#${NOTIF_CENTER_ID} .tc-nc-card.is-warning {
    border-left-color: #D97706;
    background: #FFFBEB;
    border-color: #FDE68A;
}

#${NOTIF_CENTER_ID} .tc-nc-card.is-positive {
    border-left-color: #15803D;
    background: #ECFDF5;
    border-color: #A7F3D0;
}

#${NOTIF_CENTER_ID} .tc-nc-card.is-info {
    border-left-color: #1D4ED8;
    background: #EFF6FF;
    border-color: #BFDBFE;
}

#${NOTIF_CENTER_ID} .tc-nc-card.is-dismissed {
    border-left-color: #9CA3AF;
    background: #F9FAFB;
    border-color: #E5E7EB;
    opacity: 0.85;
}

#${NOTIF_CENTER_ID} .tc-nc-card-title {
    font-size: 12px;
    font-weight: 700;
    color: #111827;
    line-height: 1.3;
}

#${NOTIF_CENTER_ID} .tc-nc-card-msg {
    font-size: 11.8px;
    color: #374151;
    line-height: 1.4;
}

#${NOTIF_CENTER_ID} .tc-nc-card-foot {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    flex-wrap: wrap;
    margin-top: 2px;
}

#${NOTIF_CENTER_ID} .tc-nc-link {
    font-size: 11.5px;
    font-weight: 700;
    color: #9A1E1E;
    text-decoration: underline;
}

#${NOTIF_CENTER_ID} .tc-nc-cta-btn {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    border: 1px solid #15803D;
    background: #15803D;
    color: #FFFFFF;
    border-radius: 6px !important;
    padding: 4px 9px;
    margin: 0 !important;
    font-family: inherit;
    font-size: 11px;
    font-weight: 700;
    line-height: 1.25;
    text-decoration: none !important;
    cursor: pointer;
    transition: filter 0.15s ease, transform 0.1s ease;
}

#${NOTIF_CENTER_ID} .tc-nc-cta-btn:hover {
    filter: brightness(0.94);
}

#${NOTIF_CENTER_ID} .tc-nc-cta-btn svg {
    width: 11px;
    height: 11px;
    flex-shrink: 0;
}

#${NOTIF_CENTER_ID} .tc-nc-action-btn {
    border: 1px solid #D1D5DB;
    background: #FFFFFF;
    color: #374151;
    border-radius: 6px !important;
    padding: 3px 8px;
    margin: 0 !important;
    font-family: inherit;
    font-size: 11px;
    font-weight: 700;
    cursor: pointer;
}

#${NOTIF_CENTER_ID} .tc-nc-action-btn:hover {
    border-color: #9A1E1E;
    color: #9A1E1E;
}

#${NOTIF_CENTER_ID} .tc-nc-dismissed-toggle {
    border: 0;
    background: transparent;
    color: #6B7280;
    font-family: inherit;
    font-size: 11.5px;
    font-weight: 600;
    cursor: pointer;
    padding: 4px 2px;
    margin: 0 !important;
    text-align: left;
    display: inline-flex;
    align-items: center;
    gap: 5px;
}

#${NOTIF_CENTER_ID} .tc-nc-dismissed-toggle:hover {
    color: #111827;
}

#${NOTIF_CENTER_ID} .tc-nc-pref-list {
    display: flex;
    flex-direction: column;
    gap: 9px;
}

#${NOTIF_CENTER_ID} .tc-nc-pref-item {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    font-size: 12px;
    color: #374151;
    cursor: pointer;
    user-select: none;
    margin: 0;
}

#${NOTIF_CENTER_ID} .tc-nc-pref-item.is-master {
    font-weight: 700;
    color: #111827;
    padding-bottom: 8px;
    border-bottom: 1px dashed #E5E7EB;
}

#${NOTIF_CENTER_ID} .tc-nc-pref-item input[type="checkbox"] {
    accent-color: #9A1E1E;
    width: 15px;
    height: 15px;
    cursor: pointer;
    margin: 0;
}

#${NOTIF_CENTER_ID} .tc-nc-foot {
    padding: 10px 14px;
    border-top: 1px solid #E5E7EB;
    background: #F9FAFB;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    font-size: 11px;
    color: #6B7280;
}
`;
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

    /* =========================================================================
       8. ESTILOS SCOPED (Paleta TCEMG + Microsoft 365 / LinkedIn)
    ========================================================================= */

    function injetarEstilos() {
        if (document.getElementById(STYLE_ID)) return;

        const style = document.createElement('style');
        style.id = STYLE_ID;
        style.textContent = `
/* --- Correção de responsividade do shell legado (elimina overflow 1040px em todas as larguras) --- */
html, body {
    max-width: 100%;
    overflow-x: hidden;
}

.page-content-wrapper,
.page-content {
    min-width: 0 !important;
    box-sizing: border-box !important;
}

.page-content > table,
.page-content > table > tbody,
.page-content > table > tbody > tr,
.page-content > table > tbody > tr > td {
    display: block !important;
    width: 100% !important;
    max-width: 100% !important;
    min-width: 0 !important;
    box-sizing: border-box !important;
}

.page-bar {
    width: auto !important;
    max-width: 100% !important;
    margin-left: 0 !important;
    margin-right: 0 !important;
    box-sizing: border-box !important;
}

.page-bar .row,
#formulario\\:divConteudo .row {
    margin-left: 0 !important;
    margin-right: 0 !important;
}

.divPrincipal,
.divPrincipalSemMargem,
.divPrincipalFicha,
.divPrincipalFicha fieldset,
#formulario\\:divConteudo,
#formulario\\:divConteudo > .ui-panel {
    width: 100% !important;
    max-width: 100% !important;
    min-width: 0 !important;
    margin-left: 0 !important;
    margin-right: 0 !important;
    box-sizing: border-box !important;
}

@media (max-width: 720px) {
    .page-content {
        width: 100% !important;
        padding: 0 12px 24px 12px !important;
    }

    .page-bar {
        padding-left: 12px !important;
        padding-right: 12px !important;
    }

    .divPrincipalFicha .imagemFicha,
    .divPrincipalFicha .dadosFicha {
        float: none !important;
        width: 100% !important;
        max-width: 100% !important;
        margin-right: 0 !important;
    }

    .divPrincipalFicha .imagemFicha {
        margin-bottom: 12px !important;
    }

    .divPrincipalFicha .dadosFicha table,
    .divPrincipalFicha .dadosFicha td {
        display: block !important;
        width: 100% !important;
        word-break: break-word !important;
    }

    .divPrincipalFicha .cabecalhoFuncionarioNegritoGrande,
    .divPrincipalFicha .cabecalhoFuncionarioGrande {
        font-size: 14px !important;
    }
}

#${ROOT_ID} {
    container-type: inline-size;
    container-name: tcemg-dash;
    font-family: 'Montserrat', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
    color: var(--tc-text);
    width: 100%;
    max-width: 1260px;
    margin: 10px auto 22px auto;
    box-sizing: border-box;
    line-height: 1.45;
    -webkit-font-smoothing: antialiased;
}

#${ROOT_ID} *, #${ROOT_ID} *::before, #${ROOT_ID} *::after {
    box-sizing: border-box;
}

/* --- Hero / Card Perfil --- */
#${ROOT_ID} .tc-hero {
    background: var(--tc-surface);
    border: 1px solid var(--tc-border);
    border-top: 3px solid var(--tc-brand);
    border-radius: var(--tc-radius) !important;
    box-shadow: var(--tc-shadow);
    padding: 18px 22px;
    display: flex;
    flex-direction: column;
    align-items: stretch;
    gap: 0;
    margin-bottom: 16px;
}

#${ROOT_ID} .tc-hero-top {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 20px;
    flex-wrap: wrap;
    width: 100%;
}

#${ROOT_ID} #tc-btn-toggle-ficha svg {
    transition: transform 0.28s cubic-bezier(0.22, 1, 0.36, 1);
}

#${ROOT_ID} #tc-btn-toggle-ficha[aria-expanded="true"] svg {
    transform: rotate(180deg);
}

#${ROOT_ID} .tc-details-drawer {
    width: 100%;
    display: grid;
    grid-template-rows: 1fr;
    opacity: 1;
    visibility: visible;
    transition:
        grid-template-rows 0.36s cubic-bezier(0.22, 1, 0.36, 1),
        opacity 0.28s ease 0.04s,
        visibility 0s linear 0s;
}

#${ROOT_ID} .tc-details-drawer.is-collapsed {
    grid-template-rows: 0fr;
    opacity: 0;
    visibility: hidden;
    pointer-events: none;
    transition:
        grid-template-rows 0.3s cubic-bezier(0.4, 0, 0.2, 1),
        opacity 0.2s ease,
        visibility 0s linear 0.3s;
}

#${ROOT_ID} .tc-details-drawer-inner {
    min-height: 0;
    overflow: hidden;
}

#${ROOT_ID} .tc-details-drawer-body {
    margin-top: 16px;
    padding-top: 16px;
    border-top: 1px solid var(--tc-border);
    display: flex;
    flex-direction: column;
    gap: 16px;
    transform: translateY(0);
    transition: transform 0.36s cubic-bezier(0.22, 1, 0.36, 1);
}

#${ROOT_ID} .tc-details-drawer.is-collapsed .tc-details-drawer-body {
    transform: translateY(-10px);
    transition: transform 0.26s cubic-bezier(0.4, 0, 0.2, 1);
}

@media (prefers-reduced-motion: reduce) {
    #${ROOT_ID} #tc-btn-toggle-ficha svg,
    #${ROOT_ID} .tc-details-drawer,
    #${ROOT_ID} .tc-details-drawer.is-collapsed,
    #${ROOT_ID} .tc-details-drawer-body {
        transition: none !important;
    }
}

#${ROOT_ID} .tc-details-section-title {
    font-size: 11px;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.06em;
    color: var(--tc-brand);
    margin-bottom: 9px;
}

#${ROOT_ID} .tc-details-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(210px, 1fr));
    gap: 10px 12px;
}

#${ROOT_ID} .tc-detail-item {
    background: var(--tc-bg);
    border: 1px solid var(--tc-border);
    border-radius: 9px !important;
    padding: 9px 12px;
    min-width: 0;
    transition: border-color 0.15s ease;
}

#${ROOT_ID} .tc-detail-item:hover {
    border-color: var(--tc-border-strong);
}

#${ROOT_ID} .tc-detail-label {
    font-size: 10.5px;
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 0.03em;
    color: var(--tc-text-muted);
    margin-bottom: 3px;
}

#${ROOT_ID} .tc-detail-val {
    font-size: 13px;
    font-weight: 600;
    color: var(--tc-text);
    word-break: break-word;
    line-height: 1.35;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
}

#${ROOT_ID} .tc-cpf-val {
    font-variant-numeric: tabular-nums;
    letter-spacing: 0.02em;
}

#${ROOT_ID} .tc-cpf-toggle {
    border: 1px solid var(--tc-border);
    background: var(--tc-surface);
    color: var(--tc-text-secondary);
    border-radius: 6px !important;
    width: 26px;
    height: 26px;
    padding: 0;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    flex-shrink: 0;
    transition: border-color 0.15s ease, color 0.15s ease, background 0.15s ease;
}

#${ROOT_ID} .tc-cpf-toggle:hover {
    border-color: var(--tc-brand);
    color: var(--tc-brand);
    background: var(--tc-brand-soft);
}

#${ROOT_ID} .tc-aniversario-slot {
    padding: 11px 14px;
    background: var(--tc-surface-alt, #F9FAFB);
    border: 1px solid var(--tc-border);
    border-radius: 10px !important;
    font-size: 12.5px;
    color: var(--tc-text-secondary);
    position: relative;
}

#${ROOT_ID} .tc-aniversario-slot.is-empty {
    display: none !important;
}

#${ROOT_ID} .tc-aniv-native-host {
    position: absolute !important;
    left: 0 !important;
    top: 0 !important;
    width: 1px !important;
    height: 1px !important;
    overflow: hidden !important;
    opacity: 0 !important;
}

#${ROOT_ID} .tc-aniv-toggle-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px 16px;
    width: 100%;
    flex-wrap: wrap;
}

#${ROOT_ID} .tc-aniv-toggle-label {
    font-size: 12.5px;
    font-weight: 600;
    color: var(--tc-text-secondary);
    line-height: 1.35;
    flex: 1 1 200px;
}

#${ROOT_ID} .tc-aniv-switch {
    display: inline-flex;
    align-items: center;
    gap: 9px;
    padding: 3px 2px;
    margin: 0 !important;
    border: 0;
    background: transparent;
    font-family: inherit;
    cursor: pointer;
    flex-shrink: 0;
    user-select: none;
    transition: opacity 0.15s ease;
}

#${ROOT_ID} .tc-aniv-switch.is-busy {
    opacity: 0.6;
    cursor: wait;
}

#${ROOT_ID} .tc-aniv-switch-state {
    font-size: 12px;
    font-weight: 700;
    min-width: 28px;
    text-align: right;
    color: var(--tc-text-muted);
    transition: color 0.18s ease;
}

#${ROOT_ID} .tc-aniv-switch.is-on .tc-aniv-switch-state {
    color: var(--tc-success);
}

#${ROOT_ID} .tc-aniv-switch-track {
    position: relative;
    width: 42px;
    height: 24px;
    border-radius: 999px !important;
    background: var(--tc-border-strong, #CBD5E1);
    border: 1px solid var(--tc-border-strong, #CBD5E1);
    display: inline-flex;
    align-items: center;
    padding: 2px;
    transition: background 0.2s ease, border-color 0.2s ease;
}

#${ROOT_ID} .tc-aniv-switch.is-on .tc-aniv-switch-track {
    background: var(--tc-success, #15803D);
    border-color: var(--tc-success, #15803D);
}

#${ROOT_ID} .tc-aniv-switch-thumb {
    width: 18px;
    height: 18px;
    border-radius: 50% !important;
    background: #FFFFFF;
    box-shadow: 0 1px 3px rgba(15, 23, 42, 0.25);
    transform: translateX(0);
    transition: transform 0.2s cubic-bezier(0.22, 1, 0.36, 1);
}

#${ROOT_ID} .tc-aniv-switch.is-on .tc-aniv-switch-thumb {
    transform: translateX(18px);
}

@media (prefers-reduced-motion: reduce) {
    #${ROOT_ID} .tc-aniv-switch-track,
    #${ROOT_ID} .tc-aniv-switch-thumb {
        transition: none !important;
    }
}

#${ROOT_ID} .tc-profile {
    display: flex;
    align-items: center;
    gap: 16px;
    min-width: 0;
    flex: 1 1 360px;
}

#${ROOT_ID} .tc-avatar {
    width: 108px;
    height: 136px;
    border-radius: 14px !important;
    overflow: hidden;
    flex-shrink: 0;
    background: var(--tc-brand-soft);
    color: var(--tc-brand);
    border: 2px solid var(--tc-surface);
    outline: 1px solid var(--tc-border);
    display: flex;
    align-items: center;
    justify-content: center;
    font-weight: 700;
    font-size: 28px;
    box-shadow: 0 4px 14px rgba(15, 23, 42, 0.10);
}

#${ROOT_ID} .tc-avatar img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    object-position: top center;
    display: block;
}

#${ROOT_ID} .tc-avatar.is-m365 {
    width: 116px;
    height: 116px;
    border-radius: 16px !important;
}

#${ROOT_ID} .tc-avatar.is-m365 img {
    object-position: center center;
}

#${ROOT_ID} .tc-profile-info {
    min-width: 0;
}

#${ROOT_ID} .tc-greeting {
    font-size: 11px;
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 0.06em;
    color: var(--tc-brand);
    margin-bottom: 2px;
}

#${ROOT_ID} .tc-name {
    font-size: 19px;
    font-weight: 700;
    color: var(--tc-text);
    margin: 0;
    line-height: 1.25;
    word-break: break-word;
}

#${ROOT_ID} .tc-role {
    font-size: 13px;
    font-weight: 500;
    color: var(--tc-text-secondary);
    margin-top: 3px;
}

#${ROOT_ID} .tc-meta-pills {
    display: flex;
    align-items: center !important;
    flex-wrap: wrap;
    gap: 8px;
    margin-top: 8px;
}

#${ROOT_ID} .tc-pill {
    display: inline-flex;
    align-items: center;
    align-self: center;
    gap: 5px;
    padding: 3px 10px;
    margin: 0 !important;
    border-radius: 999px !important;
    font-size: 11.5px;
    font-weight: 500;
    line-height: 1.25;
    color: var(--tc-text-secondary);
    background: var(--tc-bg);
    border: 1px solid var(--tc-border);
    max-width: 100%;
    vertical-align: middle;
}

#${ROOT_ID} .tc-pill svg {
    flex-shrink: 0;
    color: var(--tc-text-muted);
}

#${ROOT_ID} .tc-pill.is-clickable {
    font-family: inherit;
    cursor: pointer;
    padding: 6px 14px;
    margin: 0 !important;
    font-size: 12.5px;
    font-weight: 700;
    line-height: 1.25;
    color: #111827;
    background: #FFFFFF;
    border: 1.5px solid #CBD5E1;
    box-shadow: 0 1px 4px rgba(15, 23, 42, 0.11);
    gap: 7px;
    transition: border-color 0.15s ease, color 0.15s ease, box-shadow 0.15s ease, transform 0.15s ease;
    text-align: left;
}

#${ROOT_ID} .tc-pill.is-clickable svg {
    color: #4B5563;
    transition: color 0.15s ease;
}

#${ROOT_ID} .tc-pill.is-clickable svg:last-child {
    color: var(--tc-brand);
}

#${ROOT_ID} .tc-pill.is-clickable:hover,
#${ROOT_ID} .tc-pill.is-clickable:focus-visible {
    background: #FFFFFF;
    border-color: var(--tc-brand);
    color: var(--tc-brand);
    transform: translateY(-1px);
    box-shadow: 0 4px 10px rgba(154, 30, 30, 0.16);
    outline: none;
}

#${ROOT_ID} .tc-pill.is-clickable:hover svg,
#${ROOT_ID} .tc-pill.is-clickable:focus-visible svg {
    color: var(--tc-brand);
}

#${ROOT_ID} .tc-hero-actions {
    display: flex;
    flex-direction: column;
    align-items: flex-end;
    gap: 10px;
    flex-shrink: 0;
}

#${ROOT_ID} .tc-date-label {
    font-size: 12px;
    font-weight: 500;
    color: var(--tc-text-muted);
}

#${ROOT_ID} .tc-toolbar {
    display: flex;
    align-items: center;
    gap: 8px;
    flex-wrap: wrap;
    justify-content: flex-end;
}

#${ROOT_ID} .tc-seg {
    display: inline-flex;
    background: var(--tc-bg);
    border: 1px solid var(--tc-border);
    border-radius: 8px !important;
    padding: 2px;
}

#${ROOT_ID} .tc-seg-btn {
    border: 0;
    background: transparent;
    color: var(--tc-text-secondary);
    font-family: inherit;
    font-size: 11.5px;
    font-weight: 600;
    padding: 4px 8px;
    border-radius: 6px !important;
    cursor: pointer;
    transition: background 0.15s ease, color 0.15s ease;
}

#${ROOT_ID} .tc-seg-btn:hover {
    color: var(--tc-text);
}

#${ROOT_ID} .tc-seg-btn.is-active {
    background: var(--tc-surface);
    color: var(--tc-brand);
    box-shadow: 0 1px 2px rgba(15, 23, 42, 0.08);
}

#${ROOT_ID} .tc-btn-ghost {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 6px 11px;
    border-radius: 8px !important;
    border: 1px solid var(--tc-border);
    background: var(--tc-surface);
    color: var(--tc-text-secondary);
    font-family: inherit;
    font-size: 12px;
    font-weight: 600;
    cursor: pointer;
    transition: border-color 0.15s ease, background 0.15s ease, color 0.15s ease;
    text-decoration: none;
}

#${ROOT_ID} .tc-btn-ghost:hover {
    border-color: var(--tc-border-strong);
    background: var(--tc-bg);
    color: var(--tc-text);
}

#${ROOT_ID} .tc-btn-ghost.is-spinning svg {
    animation: tc-spin 0.8s linear infinite;
}

/* --- Sino e Popover de Notificações --- */
#${ROOT_ID} .tc-notif-wrap {
    position: relative;
}

#${ROOT_ID} .tc-notif-dot {
    width: 7px;
    height: 7px;
    border-radius: 50% !important;
    background: #9CA3AF;
    display: inline-block;
}

#${ROOT_ID} .tc-notif-dot.is-on {
    background: var(--tc-success);
}

#${ROOT_ID} .tc-notif-dot.is-hidden {
    display: none;
}

#${ROOT_ID} .tc-hero-bell-badge {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    min-width: 18px;
    height: 18px;
    padding: 0 5px;
    border-radius: 999px !important;
    background: #D97706;
    color: #FFFFFF;
    font-size: 10.5px;
    font-weight: 800;
    line-height: 1;
}

#${ROOT_ID} .tc-hero-bell-badge.is-danger {
    background: #DC2626;
}

#${ROOT_ID} .tc-hero-bell-badge.is-empty {
    display: none;
}

#${ROOT_ID} .tc-notif-popover {
    position: absolute;
    right: 0;
    top: calc(100% + 8px);
    width: 295px;
    max-width: calc(100vw - 32px);
    background: var(--tc-surface);
    border: 1px solid var(--tc-border);
    border-radius: 12px !important;
    box-shadow: 0 12px 32px rgba(15, 23, 42, 0.14);
    padding: 14px;
    z-index: 10050;
    display: none;
    text-align: left;
}

#${ROOT_ID} .tc-notif-popover.is-open {
    display: block;
}

#${ROOT_ID} .tc-notif-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding-bottom: 10px;
    margin-bottom: 10px;
    border-bottom: 1px solid var(--tc-border);
    font-size: 13px;
    font-weight: 700;
    color: var(--tc-text);
}

#${ROOT_ID} .tc-notif-list {
    display: flex;
    flex-direction: column;
    gap: 8px;
}

#${ROOT_ID} .tc-notif-item {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    font-size: 12px;
    color: var(--tc-text-secondary);
    cursor: pointer;
    user-select: none;
}

#${ROOT_ID} .tc-notif-item.is-master {
    font-weight: 700;
    color: var(--tc-text);
    padding-bottom: 8px;
    border-bottom: 1px dashed var(--tc-border);
}

#${ROOT_ID} .tc-notif-item input[type="checkbox"] {
    accent-color: var(--tc-brand);
    width: 15px;
    height: 15px;
    cursor: pointer;
    margin: 0;
}

#${ROOT_ID} .tc-notif-foot {
    margin-top: 12px;
    padding-top: 10px;
    border-top: 1px solid var(--tc-border);
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
}

#${ROOT_ID} .tc-notif-hint {
    font-size: 10.5px;
    color: var(--tc-text-muted);
    line-height: 1.3;
}

/* --- Toast visual (fallback universal) --- */
#tcemg-toast-stack {
    position: fixed;
    right: 18px;
    bottom: 18px;
    z-index: 10100;
    display: flex;
    flex-direction: column;
    gap: 10px;
    max-width: min(360px, calc(100vw - 24px));
    font-family: 'Montserrat', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
}

.tcemg-toast {
    background: #FFFFFF;
    color: #111827;
    border: 1px solid #E5E7EB;
    border-left: 4px solid #9A1E1E;
    border-radius: 10px !important;
    box-shadow: 0 10px 28px rgba(15, 23, 42, 0.16);
    padding: 12px 14px;
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 10px;
    transition: opacity 0.2s ease, transform 0.2s ease;
}

.tcemg-toast.is-success { border-left-color: #15803D; }
.tcemg-toast.is-warning { border-left-color: #D97706; }
.tcemg-toast.is-danger  { border-left-color: #DC2626; }
.tcemg-toast.is-leaving { opacity: 0; transform: translateY(8px); }

.tcemg-toast-title {
    font-size: 12.5px;
    font-weight: 700;
    margin-bottom: 3px;
}

.tcemg-toast-text {
    font-size: 12px;
    color: #4B5563;
    line-height: 1.4;
}

.tcemg-toast-close {
    border: 0;
    background: transparent;
    color: #9CA3AF;
    font-size: 18px;
    line-height: 1;
    cursor: pointer;
    padding: 0 2px;
}

.tcemg-toast-close:hover {
    color: #111827;
}

/* --- Faixa de Alertas Prioritários --- */
#${ROOT_ID} .tc-alerts-bar {
    display: flex;
    flex-wrap: wrap;
    gap: 10px;
    margin-bottom: 16px;
}

#${ROOT_ID} .tc-alerts-bar:empty {
    display: none;
}

#${ROOT_ID} .tc-banner {
    flex: 1 1 280px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    padding: 10px 14px;
    border-radius: 10px !important;
    font-size: 12.5px;
    font-weight: 600;
    border: 1px solid transparent;
}

#${ROOT_ID} .tc-banner-left {
    display: flex;
    align-items: center;
    gap: 9px;
}

#${ROOT_ID} .tc-banner.is-danger {
    background: var(--tc-danger-bg);
    border-color: var(--tc-danger-border);
    color: var(--tc-danger);
}

#${ROOT_ID} .tc-banner.is-warning {
    background: var(--tc-warning-bg);
    border-color: var(--tc-warning-border);
    color: var(--tc-warning);
}

#${ROOT_ID} .tc-banner.is-positive {
    background: var(--tc-success-bg);
    border-color: var(--tc-success-border);
    color: var(--tc-success);
}

#${ROOT_ID} .tc-banner.is-info {
    background: var(--tc-info-bg);
    border-color: var(--tc-info-border);
    color: var(--tc-info);
}

#${ROOT_ID} .tc-banner a:not(.tc-banner-btn-cta) {
    color: inherit;
    text-decoration: underline;
    font-weight: 700;
    white-space: nowrap;
    font-size: 12px;
}

#${ROOT_ID} .tc-banner-actions {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 8px;
    flex-shrink: 0;
}

#${ROOT_ID} .tc-banner-btn-cta {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    border: 1px solid currentColor;
    background: var(--tc-success);
    color: #FFFFFF;
    border-radius: 7px !important;
    padding: 5px 12px;
    margin: 0 !important;
    font-family: inherit;
    font-size: 11.5px;
    font-weight: 700;
    line-height: 1.3;
    text-decoration: none !important;
    white-space: nowrap;
    cursor: pointer;
    transition: filter 0.15s ease, transform 0.1s ease;
}

#${ROOT_ID} .tc-banner-btn-cta:hover,
#${ROOT_ID} .tc-banner-btn-cta:focus-visible {
    filter: brightness(0.94);
    outline: none;
}

#${ROOT_ID} .tc-banner-btn-cta svg {
    width: 12px;
    height: 12px;
    flex-shrink: 0;
}

#${ROOT_ID} .tc-banner-dismiss {
    width: 24px;
    height: 24px;
    padding: 0;
    border: 1px solid transparent;
    border-radius: 6px !important;
    background: transparent;
    color: inherit;
    opacity: 0.72;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    transition: background 0.15s ease, opacity 0.15s ease;
}

#${ROOT_ID} .tc-banner-dismiss svg {
    width: 14px;
    height: 14px;
}

#${ROOT_ID} .tc-banner-dismiss:hover,
#${ROOT_ID} .tc-banner-dismiss:focus-visible {
    background: rgba(15, 23, 42, 0.08);
    opacity: 1;
    outline: none;
}

#${ROOT_ID} .tc-banner-btn-done {
    border: 1px solid currentColor;
    background: rgba(255, 255, 255, 0.58);
    color: inherit;
    border-radius: 6px !important;
    padding: 3px 9px;
    margin: 0 !important;
    font-family: inherit;
    font-size: 11px;
    font-weight: 700;
    line-height: 1.3;
    cursor: pointer;
    white-space: nowrap;
    transition: background 0.15s ease;
}

#${ROOT_ID} .tc-banner-btn-done:hover,
#${ROOT_ID} .tc-banner-btn-done:focus-visible {
    background: rgba(255, 255, 255, 0.92);
    outline: none;
}

/* --- Grid Principal de Cards --- */
#${ROOT_ID} .tc-grid {
    display: grid;
    grid-template-columns: minmax(0, 1.35fr) minmax(0, 1fr) minmax(0, 0.95fr);
    gap: 16px;
    align-items: stretch;
}

#${ROOT_ID} .tc-card {
    background: var(--tc-surface);
    border: 1px solid var(--tc-border);
    border-radius: var(--tc-radius) !important;
    box-shadow: var(--tc-shadow);
    padding: 20px;
    display: flex;
    flex-direction: column;
    min-width: 0;
    transition: border-color 0.2s ease, box-shadow 0.2s ease;
}

#${ROOT_ID} .tc-card:hover {
    border-color: var(--tc-border-strong);
}

#${ROOT_ID} .tc-card.is-highlight-warning {
    border-color: var(--tc-warning-border);
    box-shadow: 0 2px 12px rgba(217, 119, 6, 0.10);
}

#${ROOT_ID} .tc-card.is-highlight-danger {
    border-color: var(--tc-danger-border);
    box-shadow: 0 2px 12px rgba(220, 38, 38, 0.10);
}

#${ROOT_ID} .tc-card-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    flex-wrap: wrap;
    gap: 8px 10px;
    margin-bottom: 14px;
}

#${ROOT_ID} .tc-card-title-wrap {
    display: flex;
    align-items: center;
    gap: 9px;
    min-width: 0;
}

#${ROOT_ID} .tc-card-icon {
    width: 34px;
    height: 34px;
    border-radius: 9px !important;
    background: var(--tc-brand-soft);
    color: var(--tc-brand);
    display: inline-flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
}

#${ROOT_ID} .tc-card-title {
    font-size: 14px;
    font-weight: 700;
    color: var(--tc-text);
    margin: 0;
}

#${ROOT_ID} .tc-card-link {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    font-size: 11.5px;
    font-weight: 600;
    color: var(--tc-text-muted);
    text-decoration: none;
    white-space: nowrap;
}

#${ROOT_ID} .tc-card-link:hover {
    color: var(--tc-brand);
    text-decoration: underline;
}

#${ROOT_ID} .tc-card-body {
    display: flex;
    flex-direction: column;
    flex: 1;
}

/* --- Status Badges --- */
#${ROOT_ID} .tc-badge {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 3px 9px;
    border-radius: 999px !important;
    font-size: 11px;
    font-weight: 700;
    letter-spacing: 0.02em;
    white-space: nowrap;
}

#${ROOT_ID} .tc-badge.is-live {
    background: var(--tc-success-bg);
    color: var(--tc-success);
    border: 1px solid var(--tc-success-border);
}

#${ROOT_ID} .tc-badge.is-done {
    background: var(--tc-success-bg);
    color: var(--tc-success);
    border: 1px solid var(--tc-success-border);
}

#${ROOT_ID} .tc-badge.is-muted {
    background: var(--tc-bg);
    color: var(--tc-text-muted);
    border: 1px solid var(--tc-border);
}

#${ROOT_ID} .tc-badge.is-warning {
    background: var(--tc-warning-bg);
    color: var(--tc-warning);
    border: 1px solid var(--tc-warning-border);
}

#${ROOT_ID} .tc-badge.is-danger {
    background: var(--tc-danger-bg);
    color: var(--tc-danger);
    border: 1px solid var(--tc-danger-border);
}

#${ROOT_ID} .tc-dot {
    width: 7px;
    height: 7px;
    border-radius: 50% !important;
    background: currentColor;
    animation: tc-pulse 1.8s ease-in-out infinite;
}

/* --- Métricas Principais --- */
#${ROOT_ID} .tc-metric-label {
    font-size: 11.5px;
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 0.05em;
    color: var(--tc-text-muted);
    margin-bottom: 4px;
}

#${ROOT_ID} .tc-metric-row {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: 12px;
    flex-wrap: wrap;
}

#${ROOT_ID} .tc-metric-value {
    font-size: 40px;
    font-weight: 700;
    line-height: 1.05;
    letter-spacing: -0.02em;
    font-variant-numeric: tabular-nums;
    color: var(--tc-text);
}

#${ROOT_ID} .tc-metric-value.is-success { color: var(--tc-success); }
#${ROOT_ID} .tc-metric-value.is-danger  { color: var(--tc-danger); }
#${ROOT_ID} .tc-metric-value.is-muted   { color: var(--tc-text-muted); font-size: 28px; }

#${ROOT_ID} .tc-countdown {
    font-size: 14px;
    font-weight: 600;
    color: var(--tc-text-secondary);
    margin-top: 6px;
    font-variant-numeric: tabular-nums;
}

#${ROOT_ID} .tc-countdown strong {
    color: var(--tc-text);
    font-weight: 700;
}

/* --- Barra de Progresso --- */
#${ROOT_ID} .tc-progress-wrap {
    margin-top: 14px;
}

#${ROOT_ID} .tc-progress-meta {
    display: flex;
    justify-content: space-between;
    font-size: 11.5px;
    color: var(--tc-text-muted);
    margin-bottom: 5px;
    font-variant-numeric: tabular-nums;
}

#${ROOT_ID} .tc-progress-track {
    width: 100%;
    height: 7px;
    background: #ECEFF3;
    border-radius: 999px !important;
    overflow: hidden;
}

#${ROOT_ID} .tc-progress-fill {
    height: 100%;
    border-radius: 999px !important;
    background: var(--tc-brand);
    transition: width 0.35s ease;
}

#${ROOT_ID} .tc-progress-fill.is-done {
    background: var(--tc-success);
}

/* --- Registros / Timeline do Ponto --- */
#${ROOT_ID} .tc-registros {
    margin-top: 14px;
    padding-top: 12px;
    border-top: 1px solid var(--tc-border);
    display: flex;
    flex-direction: column;
    gap: 6px;
}

#${ROOT_ID} .tc-registros-head {
    display: flex;
    justify-content: space-between;
    align-items: center;
    font-size: 11px;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.04em;
    color: var(--tc-text-muted);
    margin-bottom: 2px;
}

#${ROOT_ID} .tc-reg-item {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    padding: 6px 10px;
    border-radius: 8px !important;
    background: var(--tc-bg);
    font-size: 12.5px;
    font-weight: 600;
    font-variant-numeric: tabular-nums;
    color: var(--tc-text-secondary);
}

#${ROOT_ID} .tc-reg-item.is-latest {
    background: var(--tc-surface-muted);
    color: var(--tc-text);
    border: 1px solid var(--tc-border);
}

#${ROOT_ID} .tc-reg-tag {
    font-size: 10.5px;
    font-weight: 700;
    padding: 2px 7px;
    border-radius: 999px !important;
    background: var(--tc-surface);
    color: var(--tc-text-muted);
    border: 1px solid var(--tc-border);
}

#${ROOT_ID} .tc-reg-tag.is-open {
    background: var(--tc-success-bg);
    color: var(--tc-success);
    border-color: var(--tc-success-border);
}

/* --- Aviso de Intervalo --- */
#${ROOT_ID} .tc-callout {
    margin-top: 12px;
    padding: 10px 12px;
    border-radius: 9px !important;
    background: var(--tc-warning-bg);
    border: 1px solid var(--tc-warning-border);
    border-left: 4px solid var(--tc-warning);
    color: var(--tc-warning);
    font-size: 11.8px;
    line-height: 1.45;
    display: flex;
    gap: 9px;
    align-items: flex-start;
}

#${ROOT_ID} .tc-callout svg {
    flex-shrink: 0;
    margin-top: 1px;
    color: var(--tc-warning);
}

/* --- Banco de Horas KPIs --- */
#${ROOT_ID} .tc-kpi-pair {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(112px, 1fr));
    gap: 10px;
    margin-top: 16px;
}

#${ROOT_ID} .tc-kpi-box {
    padding: 11px 12px;
    border-radius: 10px !important;
    background: var(--tc-bg);
    border: 1px solid var(--tc-border);
    display: flex;
    flex-direction: column;
    gap: 4px;
    min-width: 0;
    overflow: hidden;
}

#${ROOT_ID} .tc-kpi-box.is-alert {
    background: var(--tc-danger-bg);
    border-color: var(--tc-danger-border);
}

#${ROOT_ID} .tc-kpi-label {
    font-size: 11px;
    font-weight: 600;
    color: var(--tc-text-muted);
    display: flex;
    align-items: center;
    gap: 5px;
}

#${ROOT_ID} .tc-kpi-box.is-alert .tc-kpi-label {
    color: var(--tc-danger);
}

#${ROOT_ID} .tc-kpi-val {
    font-size: 19px;
    font-weight: 700;
    font-variant-numeric: tabular-nums;
    color: var(--tc-text);
}

#${ROOT_ID} .tc-kpi-box.is-alert .tc-kpi-val {
    color: var(--tc-danger);
}

#${ROOT_ID} .tc-card-foot {
    margin-top: auto;
    padding-top: 14px;
}

#${ROOT_ID} .tc-jornada-meta-bar {
    margin-top: 12px;
    padding-top: 10px;
    border-top: 1px solid var(--tc-border);
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    flex-wrap: wrap;
}

#${ROOT_ID} .tc-jornada-meta-label {
    font-size: 11.5px;
    font-weight: 600;
    color: var(--tc-text-muted);
}

#${ROOT_ID} .tc-subtle-note {
    margin-top: 12px;
    padding-top: 10px;
    border-top: 1px solid var(--tc-border);
    font-size: 11.5px;
    color: var(--tc-text-muted);
    display: flex;
    justify-content: space-between;
    gap: 8px;
    flex-wrap: wrap;
    font-variant-numeric: tabular-nums;
}

/* --- Contracheque --- */
#${ROOT_ID} .tc-card-head-actions {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    flex-shrink: 0;
}

#${ROOT_ID} #tc-card-contracheque .tc-card-head {
    gap: 6px;
}

#${ROOT_ID} #tc-card-contracheque .tc-badge {
    padding: 3px 7px;
    font-size: 10.5px;
    gap: 4px;
}

#${ROOT_ID} .tc-contra-foot {
    font-size: 11.5px;
    color: var(--tc-text-muted);
    line-height: 1.35;
}

#${ROOT_ID} .tc-payslip-featured {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    width: 100%;
    margin-top: 6px;
    padding: 11px 12px;
    border-radius: 10px !important;
    background: var(--tc-surface-alt);
    border: var(--tc-border-w, 1px) solid var(--tc-border);
    font-family: inherit;
    text-align: left;
    cursor: pointer;
    transition: background 0.15s ease, border-color 0.15s ease, transform 0.1s ease;
}

#${ROOT_ID} .tc-payslip-featured:hover:not(:disabled),
#${ROOT_ID} .tc-payslip-featured:focus-visible:not(:disabled) {
    background: var(--tc-brand-soft);
    border-color: var(--tc-brand-border);
}

#${ROOT_ID} .tc-payslip-featured:active:not(:disabled) {
    transform: translateY(1px);
}

#${ROOT_ID} .tc-payslip-featured-info {
    display: flex;
    flex-direction: column;
    min-width: 0;
    flex: 1;
}

#${ROOT_ID} .tc-competencia {
    font-size: 18px;
    font-weight: 700;
    color: var(--tc-text);
    line-height: 1.25;
    margin-top: 0;
}

#${ROOT_ID} .tc-codigo-folha {
    font-size: 11.5px;
    font-weight: 600;
    color: var(--tc-text-muted);
    margin-top: 3px;
    font-variant-numeric: tabular-nums;
}

#${ROOT_ID} .tc-payslip-pill {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    flex-shrink: 0;
    padding: 5px 9px;
    border-radius: 7px !important;
    background: var(--tc-brand-soft);
    color: var(--tc-brand-text);
    border: 1px solid var(--tc-brand-border);
    font-size: 11px;
    font-weight: 700;
    letter-spacing: 0.02em;
    white-space: nowrap;
    transition: background 0.15s ease, color 0.15s ease, border-color 0.15s ease;
}

#${ROOT_ID} .tc-payslip-featured:hover:not(:disabled) .tc-payslip-pill,
#${ROOT_ID} .tc-payslip-featured:focus-visible:not(:disabled) .tc-payslip-pill,
#${ROOT_ID} .tc-payslip-featured.is-loading .tc-payslip-pill {
    background: var(--tc-brand);
    color: var(--tc-btn-text, #FFFFFF);
    border-color: var(--tc-brand);
}

#${ROOT_ID} .tc-history-list {
    margin-top: 10px;
    padding-top: 8px;
    border-top: 1px solid var(--tc-border);
    display: flex;
    flex-direction: column;
    gap: 2px;
}

#${ROOT_ID} .tc-history-item {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 8px;
    font-size: 12px;
    color: var(--tc-text-secondary);
}

#${ROOT_ID} .tc-history-item.is-clickable {
    width: calc(100% + 14px);
    margin: 0 -7px;
    padding: 6px 7px;
    border-radius: 7px !important;
    background: transparent;
    border: 1px solid transparent;
    font-family: inherit;
    text-align: left;
    cursor: pointer;
    transition: background 0.14s ease, border-color 0.14s ease, color 0.14s ease;
}

#${ROOT_ID} .tc-history-item.is-clickable:hover:not(:disabled),
#${ROOT_ID} .tc-history-item.is-clickable:focus-visible:not(:disabled) {
    background: var(--tc-surface-alt);
    border-color: var(--tc-border);
    color: var(--tc-text);
}

#${ROOT_ID} .tc-history-comp {
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    font-weight: 500;
}

#${ROOT_ID} .tc-history-meta {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    flex-shrink: 0;
    font-size: 11.5px;
    color: var(--tc-text-muted);
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
}

#${ROOT_ID} .tc-history-pdf-icon {
    display: inline-flex;
    align-items: center;
    color: var(--tc-text-muted);
    opacity: 0.65;
    transition: color 0.14s ease, opacity 0.14s ease;
}

#${ROOT_ID} .tc-history-item.is-clickable:hover:not(:disabled) .tc-history-pdf-icon,
#${ROOT_ID} .tc-history-item.is-clickable:focus-visible:not(:disabled) .tc-history-pdf-icon,
#${ROOT_ID} .tc-history-item.is-clickable.is-loading .tc-history-pdf-icon {
    color: var(--tc-brand-text);
    opacity: 1;
}

#${ROOT_ID} .tc-payslip-featured:disabled,
#${ROOT_ID} .tc-history-item.is-clickable:disabled {
    cursor: wait;
    opacity: 0.65;
}

#${ROOT_ID} .tc-payslip-featured.is-loading,
#${ROOT_ID} .tc-history-item.is-clickable.is-loading {
    opacity: 1;
    background: var(--tc-brand-soft);
    border-color: var(--tc-brand-border);
}

#${ROOT_ID} .tc-pdf-spin {
    width: 12px;
    height: 12px;
    border-radius: 50% !important;
    border: 2px solid currentColor;
    border-top-color: transparent;
    display: inline-block;
    box-sizing: border-box;
    animation: tc-spin 0.7s linear infinite;
}

#${ROOT_ID} .tc-btn-primary {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
    width: 100%;
    padding: 10px 14px;
    border-radius: 9px !important;
    background: var(--tc-brand);
    color: var(--tc-btn-text, #FFFFFF) !important;
    font-family: inherit;
    font-size: 13px;
    font-weight: 600;
    text-decoration: none !important;
    border: none;
    cursor: pointer;
    transition: background 0.15s ease, transform 0.1s ease;
}

#${ROOT_ID} .tc-btn-primary:hover {
    background: var(--tc-brand-dark);
}

/* --- Skeletons & Erros --- */
#${ROOT_ID} .tc-skel {
    border-radius: 6px !important;
    background: linear-gradient(90deg, var(--tc-surface-alt, #F3F4F6) 25%, var(--tc-surface-muted, #E5E7EB) 50%, var(--tc-surface-alt, #F3F4F6) 75%);
    background-size: 200% 100%;
    animation: tc-shimmer 1.3s ease-in-out infinite;
}

#${ROOT_ID} .tc-error-box {
    padding: 12px;
    border-radius: 9px !important;
    background: var(--tc-danger-bg);
    border: 1px solid var(--tc-danger-border);
    color: var(--tc-danger);
    font-size: 12.5px;
    display: flex;
    flex-direction: column;
    gap: 8px;
}

/* --- Strip de Calendário na Home (Opção B: Strip discreto + Gaveta expansível) --- */
#${ROOT_ID} .tc-cal-strip {
    margin-top: 16px;
    background: var(--tc-surface);
    border: 1px solid var(--tc-border);
    border-radius: var(--tc-radius) !important;
    box-shadow: var(--tc-shadow);
    overflow: hidden;
}

#${ROOT_ID} .tc-cal-strip-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    flex-wrap: wrap;
    padding: 10px 14px;
}

#${ROOT_ID} .tc-cal-strip-main {
    display: flex;
    align-items: center;
    gap: 8px;
    min-width: 0;
    flex: 1 1 320px;
    flex-wrap: wrap;
}

#${ROOT_ID} .tc-cal-strip-icon {
    width: 28px;
    height: 28px;
    border-radius: 8px !important;
    background: var(--tc-brand-soft);
    color: var(--tc-brand);
    display: inline-flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
}

#${ROOT_ID} .tc-cal-strip-dot {
    width: 9px;
    height: 9px;
    border-radius: 50% !important;
    flex-shrink: 0;
    box-shadow: 0 0 0 2px rgba(15, 23, 42, 0.06);
}

#${ROOT_ID} .tc-cal-strip-text {
    font-size: 12.5px;
    color: var(--tc-text);
    line-height: 1.4;
    min-width: 0;
}

#${ROOT_ID} .tc-cal-strip-prefix {
    color: var(--tc-text-muted);
    font-weight: 500;
}

#${ROOT_ID} .tc-cal-strip-text strong {
    font-weight: 700;
    color: var(--tc-text);
}

#${ROOT_ID} .tc-cal-strip-desc {
    color: var(--tc-text-muted);
    font-size: 12px;
    font-weight: 500;
}

#${ROOT_ID} .tc-cal-strip-pill {
    display: inline-flex;
    align-items: center;
    padding: 2px 9px;
    border-radius: 999px !important;
    font-size: 11px;
    font-weight: 700;
    background: #F1F5F9;
    color: #334155;
    border: 1px solid #E2E8F0;
    white-space: nowrap;
}

#${ROOT_ID} .tc-cal-strip-pill.is-now {
    background: #ECFDF5;
    color: #065F46;
    border-color: #A7F3D0;
}

#${ROOT_ID} .tc-cal-strip-pill.is-soon {
    background: #EFF6FF;
    color: #1D4ED8;
    border-color: #BFDBFE;
}

#${ROOT_ID} .tc-cal-strip-actions {
    display: flex;
    align-items: center;
    gap: 8px;
    flex-wrap: wrap;
    flex-shrink: 0;
}

#${ROOT_ID} .tc-cal-strip-toggle {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 6px 11px;
    margin: 0 !important;
    border-radius: 8px !important;
    border: 1px solid var(--tc-border);
    background: var(--tc-bg);
    color: #4B5563;
    font-family: inherit;
    font-size: 12px;
    font-weight: 600;
    cursor: pointer;
    white-space: nowrap;
    transition: background 0.15s ease, border-color 0.15s ease, color 0.15s ease;
}

#${ROOT_ID} .tc-cal-strip-toggle:hover {
    background: #EEF0F4;
    border-color: var(--tc-border-strong);
    color: var(--tc-text);
}

#${ROOT_ID} .tc-cal-strip-toggle svg {
    transition: transform 0.28s cubic-bezier(0.22, 1, 0.36, 1);
}

#${ROOT_ID} .tc-cal-strip-toggle[aria-expanded="true"] svg {
    transform: rotate(180deg);
}

#${ROOT_ID} .tc-cal-strip-link {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    padding: 6px 11px;
    border-radius: 8px !important;
    border: 1px solid var(--tc-brand-border);
    background: var(--tc-brand-soft);
    color: var(--tc-brand);
    font-size: 12px;
    font-weight: 600;
    text-decoration: none;
    white-space: nowrap;
    transition: background 0.15s ease, border-color 0.15s ease, color 0.15s ease;
}

#${ROOT_ID} .tc-cal-strip-link:hover {
    background: var(--tc-brand);
    border-color: var(--tc-brand);
    color: #FFFFFF;
    text-decoration: none;
}

#${ROOT_ID} .tc-cal-strip-drawer {
    width: 100%;
    display: grid;
    grid-template-rows: 1fr;
    opacity: 1;
    visibility: visible;
    transition:
        grid-template-rows 0.36s cubic-bezier(0.22, 1, 0.36, 1),
        opacity 0.28s ease 0.04s,
        visibility 0s linear 0s;
}

#${ROOT_ID} .tc-cal-strip-drawer.is-collapsed {
    grid-template-rows: 0fr;
    opacity: 0;
    visibility: hidden;
    pointer-events: none;
    transition:
        grid-template-rows 0.3s cubic-bezier(0.4, 0, 0.2, 1),
        opacity 0.2s ease,
        visibility 0s linear 0.3s;
}

#${ROOT_ID} .tc-cal-strip-drawer-inner {
    min-height: 0;
    overflow: hidden;
}

#${ROOT_ID} .tc-cal-strip-drawer-body {
    padding: 14px 16px 16px 16px;
    border-top: 1px solid var(--tc-border);
    background: #FAFAFB;
    display: grid;
    grid-template-columns: minmax(225px, 275px) minmax(0, 1fr);
    gap: 16px;
    align-items: start;
    transform: translateY(0);
    transition: transform 0.36s cubic-bezier(0.22, 1, 0.36, 1);
}

#${ROOT_ID} .tc-cal-strip-drawer.is-collapsed .tc-cal-strip-drawer-body {
    transform: translateY(-8px);
    transition: transform 0.26s cubic-bezier(0.4, 0, 0.2, 1);
}

#${ROOT_ID} .tc-mini-cal {
    background: #FFFFFF;
    border: 1px solid var(--tc-border);
    border-radius: 10px !important;
    padding: 10px 12px;
}

#${ROOT_ID} .tc-mini-cal-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    margin-bottom: 8px;
}

#${ROOT_ID} .tc-mini-cal-title {
    font-size: 12.5px;
    font-weight: 700;
    color: var(--tc-text);
}

#${ROOT_ID} .tc-mini-cal-nav {
    display: inline-flex;
    align-items: center;
    gap: 4px;
}

#${ROOT_ID} .tc-mini-nav-btn {
    width: 24px;
    height: 24px;
    padding: 0;
    margin: 0 !important;
    border-radius: 6px !important;
    border: 1px solid var(--tc-border);
    background: var(--tc-bg);
    color: var(--tc-text);
    font-size: 14px;
    font-weight: 700;
    line-height: 1;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    transition: background 0.15s ease, border-color 0.15s ease, color 0.15s ease;
}

#${ROOT_ID} .tc-mini-nav-btn:hover:not(:disabled) {
    background: var(--tc-brand-soft);
    border-color: var(--tc-brand-border);
    color: var(--tc-brand);
}

#${ROOT_ID} .tc-mini-nav-btn:disabled {
    opacity: 0.38;
    cursor: not-allowed;
}

#${ROOT_ID} .tc-mini-dow-row,
#${ROOT_ID} .tc-mini-days {
    display: grid;
    grid-template-columns: repeat(7, minmax(0, 1fr));
    gap: 3px;
    text-align: center;
}

#${ROOT_ID} .tc-mini-dow {
    font-size: 10px;
    font-weight: 700;
    color: #9CA3AF;
    padding-bottom: 3px;
}

#${ROOT_ID} .tc-mini-dow.is-wk {
    color: #64748B;
}

#${ROOT_ID} .tc-mini-day {
    height: 24px;
    border-radius: 5px !important;
    font-size: 11px;
    font-weight: 600;
    color: #374151;
    display: flex;
    align-items: center;
    justify-content: center;
    font-variant-numeric: tabular-nums;
    position: relative;
}

#${ROOT_ID} .tc-mini-day.is-wk {
    background: #EEF2F6;
    color: #475569;
}

#${ROOT_ID} .tc-mini-day.has-event {
    font-weight: 700;
}

#${ROOT_ID} .tc-mini-day.is-today {
    box-shadow: inset 0 0 0 1.8px var(--tc-brand);
    font-weight: 800;
}

#${ROOT_ID} .tc-mini-day.is-today:not(.has-event) {
    background: var(--tc-brand-soft);
    color: var(--tc-brand);
}

#${ROOT_ID} .tc-mini-legend {
    display: flex;
    flex-wrap: wrap;
    gap: 6px 10px;
    margin-top: 9px;
    padding-top: 8px;
    border-top: 1px solid #F1F5F9;
}

#${ROOT_ID} .tc-mini-leg-item {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    font-size: 10.5px;
    font-weight: 600;
    color: #4B5563;
}

#${ROOT_ID} .tc-mini-leg-dot {
    width: 8px;
    height: 8px;
    border-radius: 2px !important;
    flex-shrink: 0;
}

#${ROOT_ID} .tc-cal-upcoming-wrap {
    display: flex;
    flex-direction: column;
    gap: 8px;
    min-width: 0;
}

#${ROOT_ID} .tc-cal-upcoming-title {
    font-size: 11px;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.06em;
    color: var(--tc-brand);
}

#${ROOT_ID} .tc-cal-upcoming-list {
    display: flex;
    flex-direction: column;
    gap: 7px;
}

#${ROOT_ID} .tc-cal-upcoming-item {
    width: 100%;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    padding: 8px 11px;
    margin: 0 !important;
    border-radius: 9px !important;
    border: 1px solid var(--tc-border);
    background: #FFFFFF;
    color: var(--tc-text);
    font-family: inherit;
    font-size: 12.5px;
    text-align: left;
    cursor: pointer;
    transition: border-color 0.15s ease, background 0.15s ease, box-shadow 0.15s ease;
}

#${ROOT_ID} .tc-cal-upcoming-item:hover {
    border-color: var(--tc-brand-border);
    background: #FFFDFD;
    box-shadow: 0 2px 6px rgba(15, 23, 42, 0.04);
}

#${ROOT_ID} .tc-cal-upcoming-left {
    display: flex;
    align-items: center;
    gap: 8px;
    min-width: 0;
    flex-wrap: wrap;
}

#${ROOT_ID} .tc-cal-upcoming-meta {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    flex-shrink: 0;
    font-size: 11px;
    font-weight: 600;
    color: var(--tc-text-muted);
    white-space: nowrap;
}

#${ROOT_ID} .tc-cal-upcoming-days {
    padding: 2px 7px;
    border-radius: 999px !important;
    background: #F1F5F9;
    color: #475569;
    font-weight: 700;
}

#${ROOT_ID} .tc-cal-upcoming-empty {
    background: #FFFFFF;
    border: 1px dashed var(--tc-border-strong);
    border-radius: 9px !important;
    padding: 12px 14px;
    font-size: 12.5px;
    color: var(--tc-text-muted);
}

@container tcemg-dash (max-width: 640px) {
    #${ROOT_ID} .tc-cal-strip-drawer-body {
        grid-template-columns: 1fr;
    }
}

@media (max-width: 680px) {
    #${ROOT_ID} .tc-cal-strip-drawer-body {
        grid-template-columns: 1fr;
    }
}

@media (prefers-reduced-motion: reduce) {
    #${ROOT_ID} .tc-cal-strip-toggle svg,
    #${ROOT_ID} .tc-cal-strip-drawer,
    #${ROOT_ID} .tc-cal-strip-drawer.is-collapsed,
    #${ROOT_ID} .tc-cal-strip-drawer-body {
        transition: none !important;
    }
}

#${ROOT_ID} .tc-footer-status {
    margin-top: 10px;
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 10px;
    font-size: 11px;
    color: var(--tc-text-muted);
    padding: 0 4px;
}

#${ROOT_ID} .tc-footer-version-link {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    color: inherit;
    text-decoration: none;
    border-radius: 5px !important;
    padding: 2px 4px;
    margin: -2px -4px;
    transition: color 0.15s ease;
}

#${ROOT_ID} .tc-footer-version-link svg {
    width: 11px;
    height: 11px;
    opacity: 0.7;
    flex-shrink: 0;
}

#${ROOT_ID} .tc-footer-version-link:hover {
    color: var(--tc-primary);
    text-decoration: underline;
    text-underline-offset: 2px;
}

#${ROOT_ID} .tc-footer-version-link:hover svg {
    opacity: 1;
}

body.tcemg-subpage-active #formulario\\:divCabecalho .tcemg-ficha-hidden,
.tcemg-ficha-hidden {
    display: none !important;
}

@keyframes tc-shimmer {
    0% { background-position: 200% 0; }
    100% { background-position: -200% 0; }
}

@keyframes tc-spin {
    to { transform: rotate(360deg); }
}

@keyframes tc-pulse {
    0%, 100% { opacity: 1; transform: scale(1); }
    50% { opacity: 0.45; transform: scale(0.85); }
}

/* --- Responsividade baseada na largura real disponível do dashboard (Container Queries) --- */
@container tcemg-dash (max-width: 960px) {
    #${ROOT_ID} .tc-grid {
        grid-template-columns: repeat(2, minmax(0, 1fr));
    }
    #${ROOT_ID} .tc-card-jornada {
        grid-column: 1 / -1;
    }
}

@container tcemg-dash (max-width: 640px) {
    #${ROOT_ID} .tc-hero {
        padding: 16px;
        gap: 0;
    }
    #${ROOT_ID} .tc-hero-top {
        gap: 14px;
    }
    #${ROOT_ID} .tc-details-grid {
        grid-template-columns: 1fr;
    }
    #${ROOT_ID} .tc-profile {
        align-items: flex-start;
        gap: 14px;
        flex: 1 1 100%;
    }
    #${ROOT_ID} .tc-avatar {
        width: 88px;
        height: 110px;
        border-radius: 12px !important;
        font-size: 24px;
    }
    #${ROOT_ID} .tc-avatar.is-m365 {
        width: 92px;
        height: 92px;
        border-radius: 14px !important;
    }
    #${ROOT_ID} .tc-pill {
        white-space: normal;
        line-height: 1.3;
        border-radius: 10px !important;
    }
    #${ROOT_ID} .tc-hero-actions {
        width: 100%;
        align-items: flex-start;
        padding-top: 10px;
        border-top: 1px solid var(--tc-border);
    }
    #${ROOT_ID} .tc-toolbar {
        justify-content: flex-start;
        width: 100%;
    }
    #${ROOT_ID} .tc-notif-popover {
        right: auto;
        left: 0;
        width: min(295px, calc(100vw - 44px));
    }
    #${ROOT_ID} .tc-btn-ghost {
        min-height: 34px;
    }
    #${ROOT_ID} .tc-grid {
        grid-template-columns: 1fr;
        gap: 14px;
    }
    #${ROOT_ID} .tc-card {
        padding: 16px;
    }
    #${ROOT_ID} .tc-card-jornada {
        grid-column: auto;
    }
    #${ROOT_ID} .tc-metric-value {
        font-size: 36px;
    }
    #${ROOT_ID} .tc-metric-value.is-muted {
        font-size: 24px;
    }
    #${ROOT_ID} .tc-name {
        font-size: 17px;
    }
    #${ROOT_ID} .tc-btn-primary {
        padding: 12px 14px;
        font-size: 13.5px;
    }
    # .tc-footer-status {
        flex-direction: column;
        align-items: flex-start;
        gap: 4px;
    }
}

/* --- Gaveta Expansível de Dados Completos (Home + Subpáginas) --- */
#${ROOT_ID} .tc-hero-top {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 20px;
    flex-wrap: wrap;
    width: 100%;
}

#${ROOT_ID} .tc-btn-ghost[aria-expanded="true"] svg,
#${SLIM_ID} .tc-slim-btn[aria-expanded="true"] svg {
    transform: rotate(180deg);
}

#${ROOT_ID} .tc-btn-ghost svg,
#${SLIM_ID} .tc-slim-btn svg {
    transition: transform 0.28s cubic-bezier(0.22, 1, 0.36, 1);
}

.tc-details-drawer {
    width: 100%;
    display: grid;
    grid-template-rows: 1fr;
    opacity: 1;
    visibility: visible;
    transition:
        grid-template-rows 0.36s cubic-bezier(0.22, 1, 0.36, 1),
        opacity 0.28s ease 0.04s,
        visibility 0s linear 0s;
}

.tc-details-drawer.is-collapsed {
    grid-template-rows: 0fr;
    opacity: 0;
    visibility: hidden;
    pointer-events: none;
    transition:
        grid-template-rows 0.3s cubic-bezier(0.4, 0, 0.2, 1),
        opacity 0.2s ease,
        visibility 0s linear 0.3s;
}

.tc-details-drawer-inner {
    min-height: 0;
    overflow: hidden;
}

.tc-details-drawer-body {
    margin-top: 16px;
    padding-top: 16px;
    border-top: 1px solid #E5E7EB;
    display: flex;
    flex-direction: column;
    gap: 16px;
    transform: translateY(0);
    transition: transform 0.36s cubic-bezier(0.22, 1, 0.36, 1);
}

.tc-details-drawer.is-collapsed .tc-details-drawer-body {
    transform: translateY(-10px);
}

.tc-details-section-title {
    font-size: 11px;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.06em;
    color: #9A1E1E;
    margin-bottom: 10px;
}

.tc-details-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(210px, 1fr));
    gap: 10px 14px;
}

.tc-detail-item {
    background: #F9FAFB;
    border: 1px solid #ECEFF3;
    border-radius: 9px !important;
    padding: 9px 12px;
    min-width: 0;
}

.tc-detail-label {
    font-size: 10.5px;
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 0.03em;
    color: #6B7280;
    margin-bottom: 3px;
}

.tc-detail-val {
    font-size: 12.8px;
    font-weight: 600;
    color: #111827;
    word-break: break-word;
    line-height: 1.35;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
}

.tc-cpf-val {
    font-variant-numeric: tabular-nums;
    letter-spacing: 0.02em;
}

.tc-cpf-toggle {
    border: 1px solid #E5E7EB;
    background: #FFFFFF;
    color: #4B5563;
    border-radius: 6px !important;
    width: 26px;
    height: 26px;
    padding: 0;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    flex-shrink: 0;
    transition: border-color 0.15s ease, color 0.15s ease, background 0.15s ease;
}

.tc-cpf-toggle:hover {
    border-color: #9A1E1E;
    color: #9A1E1E;
    background: #FDF2F2;
}

.tc-aniversario-slot {
    background: #F9FAFB;
    border: 1px solid #ECEFF3;
    border-radius: 10px !important;
    padding: 12px 14px;
    font-size: 12.5px;
    color: #374151;
}

.tc-aniversario-slot.is-empty {
    display: none !important;
}

.tc-aniversario-slot .ui-selectonemenu {
    margin-top: 0 !important;
    min-width: 130px !important;
    max-width: 100% !important;
}

@media (max-width: 720px) {
    #${ROOT_ID} {
        margin: 10px 0 18px 0;
    }
    .tc-details-grid {
        grid-template-columns: repeat(auto-fill, minmax(150px, 1fr));
        gap: 8px 10px;
    }
}
`;

        document.head.appendChild(style);
    }

    /* =========================================================================
       9. RENDERIZAÇÃO DA UI
    ========================================================================= */

    function renderSkeleton(linhas = 3) {
        const alturas = [14, 42, 16, 56];
        return `
            <div style="display:flex;flex-direction:column;gap:12px;margin-top:4px;">
                ${Array.from({ length: linhas })
                    .map((_, i) => {
                        const h = alturas[i] || 16;
                        const w = i === 0 ? '42%' : i === 1 ? '65%' : '100%';
                        return `<div class="tc-skel" style="height:${h}px;width:${w};"></div>`;
                    })
                    .join('')}
            </div>
        `;
    }

    function renderErroCard(mensagem, modulo) {
        return `
            <div class="tc-error-box">
                <div><strong>Não foi possível carregar este painel.</strong></div>
                <div>${Utils.escapeHtml(mensagem)}</div>
                <div>
                    <button type="button" class="tc-btn-ghost" data-tc-retry="${Utils.escapeHtml(modulo)}">
                        ${Icons.refresh} Tentar novamente
                    </button>
                </div>
            </div>
        `;
    }

    function renderSeletorJornada() {
        const botoesJornada = CONFIG.opcoesJornadaMinutos
            .map((min) => {
                const ativo = state.jornadaDiariaMinutos === min ? 'is-active' : '';
                return `<button type="button" class="tc-seg-btn ${ativo}" data-tc-jornada="${min}" title="Definir meta diária de ${min / 60} horas">${min / 60}h</button>`;
            })
            .join('');

        return `
            <div class="tc-card-foot">
                <div class="tc-jornada-meta-bar">
                    <span class="tc-jornada-meta-label">Jornada diária</span>
                    <div class="tc-seg" role="group" aria-label="Meta de jornada diária" title="Selecionar jornada diária">
                        ${botoesJornada}
                    </div>
                </div>
            </div>
        `;
    }

    function renderPopoverNotificacoes() {
        const p = state.notifPrefs;
        return `
            <div class="tc-notif-wrap">
                <button type="button" class="tc-btn-ghost" id="tc-btn-notif" aria-expanded="false" title="Abrir Central de Notificações e preferências">
                    ${Icons.bell}
                    <span class="tc-hero-bell-badge is-empty" id="tc-hero-bell-badge"></span>
                    <span class="tc-notif-dot ${p.enabled ? 'is-on' : ''}" id="tc-notif-dot"></span>
                </button>
            </div>
        `;
    }

    function renderDetalhesPerfilHtml(perfil, { incluirSlotAniversario = false, colapsado = true, drawerId = 'tc-hero-drawer' } = {}) {
        const grupos = [];
        const renderItem = (item) => {
            if (item.chave === 'cpf') {
                return `
                    <div class="tc-detail-item">
                        <div class="tc-detail-label">${Utils.escapeHtml(item.rotulo)}</div>
                        <div class="tc-detail-val">
                            <span class="tc-cpf-val" data-tc-cpf-real="${Utils.escapeHtml(item.valor)}" data-tc-cpf-visible="false">•••.•••.•••-••</span>
                            <button type="button" class="tc-cpf-toggle" data-tc-toggle-cpf aria-label="Mostrar CPF" title="Mostrar CPF">
                                ${Icons.eye}
                            </button>
                        </div>
                    </div>
                `;
            }
            return `
                <div class="tc-detail-item">
                    <div class="tc-detail-label">${Utils.escapeHtml(item.rotulo)}</div>
                    <div class="tc-detail-val">${Utils.escapeHtml(item.valor)}</div>
                </div>
            `;
        };

        if (perfil?.detalhes?.funcionais?.length) {
            grupos.push(`
                <div class="tc-details-section">
                    <div class="tc-details-section-title">Dados Funcionais</div>
                    <div class="tc-details-grid">
                        ${perfil.detalhes.funcionais.map(renderItem).join('')}
                    </div>
                </div>
            `);
        }

        if (perfil?.detalhes?.pessoais?.length) {
            grupos.push(`
                <div class="tc-details-section">
                    <div class="tc-details-section-title">Dados Pessoais</div>
                    <div class="tc-details-grid">
                        ${perfil.detalhes.pessoais.map(renderItem).join('')}
                    </div>
                </div>
            `);
        }

        const slotAniversarioHtml = incluirSlotAniversario
            ? '<div class="tc-aniversario-slot is-empty" id="tc-aniversario-slot"></div>'
            : '';

        if (grupos.length === 0 && !incluirSlotAniversario) {
            return '';
        }

        return `
            <div class="tc-details-drawer ${colapsado ? 'is-collapsed' : ''}" id="${Utils.escapeHtml(drawerId)}" aria-hidden="${String(colapsado)}">
                <div class="tc-details-drawer-inner">
                    <div class="tc-details-drawer-body">
                        ${grupos.join('')}
                        ${slotAniversarioHtml}
                    </div>
                </div>
            </div>
        `;
    }

    function alternarVisibilidadeCpf(btnEl) {
        const container = btnEl?.closest('.tc-detail-val');
        const valEl = container?.querySelector('[data-tc-cpf-real]');
        if (!valEl) return;
        const visivel = valEl.getAttribute('data-tc-cpf-visible') === 'true';
        const novoVisivel = !visivel;
        valEl.setAttribute('data-tc-cpf-visible', String(novoVisivel));
        valEl.textContent = novoVisivel
            ? valEl.getAttribute('data-tc-cpf-real') || ''
            : '•••.•••.•••-••';
        btnEl.innerHTML = novoVisivel ? Icons.eyeOff : Icons.eye;
        btnEl.setAttribute('aria-label', novoVisivel ? 'Ocultar CPF' : 'Mostrar CPF');
        btnEl.setAttribute('title', novoVisivel ? 'Ocultar CPF' : 'Mostrar CPF');
    }

    function lerEstadoControleAniversario(widgetEl) {
        if (!widgetEl) return true;
        if (widgetEl.classList.contains('ui-autocomplete')) {
            const inp = widgetEl.querySelector('input.ui-autocomplete-input, input[type="text"]');
            const txt = (inp?.value || '').trim();
            if (/^n[ãa]o$/i.test(txt)) return false;
            if (/^sim$/i.test(txt)) return true;
            const h = widgetEl.querySelector('input[type="hidden"]');
            if (h && /^(n|false|0)$/i.test(String(h.value || '').trim())) return false;
            return true;
        }
        if (widgetEl.classList.contains('ui-selectonemenu')) {
            const sel = widgetEl.querySelector('select');
            if (sel && sel.selectedOptions && sel.selectedOptions[0]) {
                const txt = (sel.selectedOptions[0].textContent || '').trim();
                if (/^n[ãa]o$/i.test(txt)) return false;
                if (/^sim$/i.test(txt)) return true;
            }
            const lbl = widgetEl.querySelector('.ui-selectonemenu-label');
            const lblTxt = (lbl?.textContent || '').trim();
            return !/^n[ãa]o$/i.test(lblTxt);
        }
        if (widgetEl.tagName === 'SELECT') {
            const opt = widgetEl.selectedOptions && widgetEl.selectedOptions[0];
            const txt = (opt?.textContent || '').trim();
            if (/^n[ãa]o$/i.test(txt)) return false;
            if (/^sim$/i.test(txt)) return true;
            return !/^(n|false|0)$/i.test(String(widgetEl.value || '').trim());
        }
        return true;
    }

    function acionarItemPrimeFaces(el) {
        if (!el) return;
        try {
            const rect = el.getBoundingClientRect ? el.getBoundingClientRect() : { left: 10, top: 10, width: 20, height: 20 };
            const cx = Math.round(rect.left + Math.max(2, rect.width / 2));
            const cy = Math.round(rect.top + Math.max(2, rect.height / 2));
            // Sem `view: window` (no Tampermonkey com @grant, `window` é Proxy e lança TypeError em MouseEvent)
            // e sem `mousedown` em (0,0) (no PrimeFaces 4, body.mousedown fora do painel fecha o autocomplete).
            el.dispatchEvent(
                new MouseEvent('mouseover', { bubbles: true, cancelable: true, clientX: cx, clientY: cy })
            );
        } catch (_) {
            // Segue direto para o click nativo
        }
        el.click();
    }

    async function salvarAniversarioViaAjaxDireto(widgetEl, ativar) {
        try {
            const widgetId = widgetEl?.id;
            const form = widgetEl?.closest('form') || document.getElementById('formulario');
            if (!widgetId || !form) return false;

            const vsInput = form.querySelector('input[name="javax.faces.ViewState"]');
            const viewState = vsInput?.value;
            if (!viewState) return false;

            const code = ativar ? 'S' : 'N';
            const label = ativar ? 'Sim' : 'Não';
            const formName = form.getAttribute('name') || form.id || 'formulario';

            const params = new URLSearchParams();
            params.set('javax.faces.partial.ajax', 'true');
            params.set('javax.faces.source', widgetId);
            params.set('javax.faces.partial.execute', widgetId);
            params.set('javax.faces.behavior.event', 'itemSelect');
            params.set('javax.faces.partial.event', 'itemSelect');
            params.set(`${widgetId}_itemSelect`, code);
            params.set(formName, formName);
            params.set(`${widgetId}_input`, label);
            params.set(`${widgetId}_hinput`, code);
            params.set('javax.faces.ViewState', viewState);

            const url = form.getAttribute('action') || window.location.pathname;
            const resp = await fetch(url, {
                method: 'POST',
                credentials: 'same-origin',
                headers: {
                    'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8',
                    'Faces-Request': 'partial/ajax',
                    'X-Requested-With': 'XMLHttpRequest'
                },
                body: params.toString()
            });
            if (!resp.ok) return false;

            const xmlText = await resp.text();
            const novoVsMatch = xmlText.match(
                /javax\.faces\.ViewState[^"]*"><!\[CDATA\[([^\]]+)\]\]>/i
            );
            if (novoVsMatch && novoVsMatch[1]) {
                form.querySelectorAll('input[name="javax.faces.ViewState"]').forEach((inp) => {
                    inp.value = novoVsMatch[1];
                });
            }

            const inp = widgetEl.querySelector('input.ui-autocomplete-input, input[type="text"]');
            const hinp = widgetEl.querySelector('input[type="hidden"]');
            if (inp) inp.value = label;
            if (hinp) hinp.value = code;
            return true;
        } catch (_) {
            return false;
        }
    }

    function aplicarValorControleAniversario(widgetEl, ativar) {
        return new Promise((resolve) => {
            if (!widgetEl) {
                resolve(false);
                return;
            }
            const alvoRegex = ativar ? /^sim$/i : /^n[ãa]o$/i;
            const alvoCode = ativar ? 'S' : 'N';
            const textoItem = (i) =>
                String(
                    i.getAttribute('data-item-label') ||
                        i.getAttribute('data-label') ||
                        i.textContent ||
                        ''
                ).trim();
            const itemCombina = (i) => {
                const v = String(i.getAttribute('data-item-value') || '').trim().toUpperCase();
                if (v === 'S' || v === 'N') return v === alvoCode;
                return alvoRegex.test(textoItem(i));
            };

            // Caso 1: <select> nativo (ex.: preview offline)
            if (widgetEl.tagName === 'SELECT') {
                const opts = Array.from(widgetEl.options || []);
                const alvoOpt =
                    opts.find((o) => alvoRegex.test((o.textContent || '').trim())) ||
                    opts.find((o) =>
                        ativar ? /^(s|sim|true|1)$/i.test(o.value) : /^(n|nao|não|false|0)$/i.test(o.value)
                    );
                if (alvoOpt) {
                    widgetEl.value = alvoOpt.value;
                    widgetEl.dispatchEvent(new Event('input', { bubbles: true }));
                    widgetEl.dispatchEvent(new Event('change', { bubbles: true }));
                    resolve(true);
                    return;
                }
                resolve(false);
                return;
            }

            // Caso 2: PrimeFaces AutoComplete (p:autoComplete dropdown="true") ou SelectOneMenu
            const ehAuto = widgetEl.classList.contains('ui-autocomplete');
            const itemSelector = ehAuto
                ? '.ui-autocomplete-item, .ui-autocomplete-list-item, li, tr'
                : '.ui-selectonemenu-item, .ui-selectonemenu-list-item, li';
            const panelSelector = ehAuto ? '.ui-autocomplete-panel' : '.ui-selectonemenu-panel';
            const triggerBtn = ehAuto
                ? widgetEl.querySelector('button.ui-button-icon-only, button.ui-autocomplete-dropdown, button')
                : widgetEl.querySelector('.ui-selectonemenu-trigger');
            const autoInput = ehAuto
                ? widgetEl.querySelector('input.ui-autocomplete-input, input[type="text"]')
                : null;
            const valorAnteriorInput = autoInput ? autoInput.value : '';

            const painelPorId = widgetEl.id ? document.getElementById(`${widgetEl.id}_panel`) : null;
            const painelVisivel = (p) => Boolean(p && window.getComputedStyle(p).display !== 'none');

            const acharItemNoPainel = ({ exigirVisivel = false } = {}) => {
                const paineis = [];
                if (painelPorId) paineis.push(painelPorId);
                document.querySelectorAll(panelSelector).forEach((p) => {
                    if (!paineis.includes(p)) paineis.push(p);
                });

                for (const p of paineis) {
                    if (exigirVisivel && !painelVisivel(p)) continue;
                    const itens = Array.from(p.querySelectorAll(itemSelector));
                    if (p === painelPorId) {
                        const direto = itens.find((i) => itemCombina(i));
                        if (direto) return direto;
                    }
                    const temSim = itens.some(
                        (i) =>
                            String(i.getAttribute('data-item-value') || '').toUpperCase() === 'S' ||
                            /^sim$/i.test(textoItem(i))
                    );
                    const temNao = itens.some(
                        (i) =>
                            String(i.getAttribute('data-item-value') || '').toUpperCase() === 'N' ||
                            /^n[ãa]o$/i.test(textoItem(i))
                    );
                    if (temSim && temNao) {
                        const alvo = itens.find((i) => itemCombina(i));
                        if (alvo) return alvo;
                    }
                }
                return null;
            };

            document.body.classList.add('tcemg-aniv-auto-picking');

            const finalizar = (sucesso) => {
                document.body.classList.remove('tcemg-aniv-auto-picking');
                if (!sucesso && autoInput && !autoInput.value && valorAnteriorInput) {
                    autoInput.value = valorAnteriorInput;
                }
                resolve(sucesso);
            };

            // SelectOneMenu: tenta clicar direto no item (ou fallback no <select> interno)
            if (!ehAuto) {
                const jaExiste = acharItemNoPainel({ exigirVisivel: false });
                if (jaExiste) {
                    acionarItemPrimeFaces(jaExiste);
                    setTimeout(() => {
                        if (lerEstadoControleAniversario(widgetEl) !== ativar) {
                            const selInterno = widgetEl.querySelector('select');
                            if (selInterno) {
                                const opts = Array.from(selInterno.options || []);
                                const alvoOpt = opts.find((o) => alvoRegex.test((o.textContent || '').trim()));
                                if (alvoOpt) {
                                    selInterno.value = alvoOpt.value;
                                    selInterno.dispatchEvent(new Event('change', { bubbles: true }));
                                }
                            }
                        }
                        finalizar(lerEstadoControleAniversario(widgetEl) === ativar);
                    }, 150);
                    return;
                }
            }

            // AutoComplete: se o painel ainda não está visível, aciona o botão dropdown nativo
            if (triggerBtn && !(painelPorId && painelVisivel(painelPorId))) {
                triggerBtn.click();
            }

            let tentouLimparInput = false;
            const inicio = Date.now();
            const timer = setInterval(() => {
                const alvo = acharItemNoPainel({ exigirVisivel: ehAuto });
                if (alvo) {
                    clearInterval(timer);
                    acionarItemPrimeFaces(alvo);
                    setTimeout(async () => {
                        let confirmado = lerEstadoControleAniversario(widgetEl) === ativar;
                        if (!confirmado && ehAuto) {
                            confirmado = await salvarAniversarioViaAjaxDireto(widgetEl, ativar);
                        }
                        finalizar(confirmado);
                    }, 180);
                    return;
                }

                // Se dropdownMode="current" filtrou pelo valor atual e ocultou a outra opção, limpa e reabre
                if (
                    ehAuto &&
                    !tentouLimparInput &&
                    autoInput &&
                    Date.now() - inicio >= 900 &&
                    painelPorId &&
                    painelVisivel(painelPorId)
                ) {
                    tentouLimparInput = true;
                    autoInput.value = '';
                    if (triggerBtn) {
                        triggerBtn.click();
                        setTimeout(() => triggerBtn.click(), 80);
                    }
                    return;
                }

                if (Date.now() - inicio >= 3200) {
                    clearInterval(timer);
                    if (ehAuto) {
                        salvarAniversarioViaAjaxDireto(widgetEl, ativar).then(finalizar);
                    } else {
                        finalizar(false);
                    }
                }
            }, 60);
        });
    }

    function montarToggleAniversario(slotEl) {
        if (!slotEl) return;
        const widgetEl = slotEl.querySelector('.ui-autocomplete, .ui-selectonemenu, select');
        if (!widgetEl) return;

        // Já montado? Apenas sincroniza o estado visual com o controle nativo
        const existente = slotEl.querySelector('.tc-aniv-switch');
        if (existente) {
            const ativo = lerEstadoControleAniversario(widgetEl);
            existente.classList.toggle('is-on', ativo);
            existente.setAttribute('aria-checked', String(ativo));
            const st = existente.querySelector('.tc-aniv-switch-state');
            if (st) st.textContent = ativo ? 'Sim' : 'Não';
            return;
        }

        // Extrai rótulo original antes de ocultar o controle nativo (excluindo contêineres que englobam o widget)
        let textoRotulo = 'Disponibilizar dia e mês de aniversário na Intranet';
        const lblOrig = Array.from(slotEl.querySelectorAll('label, span, p, div')).find((el) => {
            if (widgetEl.contains(el) || el.contains(widgetEl)) return false;
            const txt = (el.textContent || '').replace(/:\s*$/, '').trim();
            return txt.length > 8 && txt.length <= 140 && /anivers[áa]rio/i.test(txt);
        });
        if (lblOrig) {
            const limpo = (lblOrig.textContent || '').replace(/:\s*$/, '').trim();
            if (limpo) textoRotulo = limpo;
        }

        // Mantém o conteúdo nativo dentro de um host oculto no mesmo <form> para preservar PrimeFaces/ViewState
        const nativeHost = document.createElement('div');
        nativeHost.className = 'tc-aniv-native-host';
        nativeHost.setAttribute('aria-hidden', 'true');
        while (slotEl.firstChild) {
            nativeHost.appendChild(slotEl.firstChild);
        }

        const estadoInicial = lerEstadoControleAniversario(widgetEl);
        const toggleRow = document.createElement('div');
        toggleRow.className = 'tc-aniv-toggle-row';
        toggleRow.innerHTML = `
            <span class="tc-aniv-toggle-label">${Utils.escapeHtml(textoRotulo)}</span>
            <button
                type="button"
                class="tc-aniv-switch ${estadoInicial ? 'is-on' : ''}"
                role="switch"
                aria-checked="${String(estadoInicial)}"
                aria-label="${Utils.escapeHtml(textoRotulo)}"
                title="Alternar visibilidade do aniversário na Intranet"
            >
                <span class="tc-aniv-switch-state">${estadoInicial ? 'Sim' : 'Não'}</span>
                <span class="tc-aniv-switch-track" aria-hidden="true">
                    <span class="tc-aniv-switch-thumb"></span>
                </span>
            </button>
        `;

        slotEl.appendChild(toggleRow);
        slotEl.appendChild(nativeHost);

        const switchBtn = toggleRow.querySelector('.tc-aniv-switch');
        const stateLabel = toggleRow.querySelector('.tc-aniv-switch-state');
        let ocupado = false;

        const atualizarVisual = (ativo) => {
            switchBtn.classList.toggle('is-on', ativo);
            switchBtn.setAttribute('aria-checked', String(ativo));
            if (stateLabel) stateLabel.textContent = ativo ? 'Sim' : 'Não';
        };

        switchBtn.addEventListener('click', async () => {
            if (ocupado) return;
            ocupado = true;
            const atual = switchBtn.classList.contains('is-on');
            const proximo = !atual;

            switchBtn.classList.add('is-busy');
            switchBtn.setAttribute('aria-busy', 'true');
            atualizarVisual(proximo);

            const ok = await aplicarValorControleAniversario(widgetEl, proximo);
            setTimeout(() => {
                ocupado = false;
                switchBtn.classList.remove('is-busy');
                switchBtn.removeAttribute('aria-busy');
                // Confirma o valor real no widget nativo (ou reverte se houve falha de sessão)
                atualizarVisual(ok ? lerEstadoControleAniversario(widgetEl) : atual);
            }, 250);
        });
    }

    function normalizarDropdownAniversario(slotEl) {
        montarToggleAniversario(slotEl);
    }

    function moverControleAniversario(panelOriginal, destinoRoot) {
        if (!destinoRoot) return false;
        const slot = destinoRoot.querySelector('#tc-aniversario-slot');
        if (!slot) return false;

        // Já populado com o controle real? Apenas garante largura/visibilidade
        if (slot.querySelector('.ui-selectonemenu, .ui-autocomplete, select')) {
            slot.classList.remove('is-empty');
            normalizarDropdownAniversario(slot);
            return true;
        }

        const escopos = [];
        const pushEscopo = (el) => {
            if (el && !escopos.includes(el)) escopos.push(el);
        };
        if (panelOriginal) {
            pushEscopo(panelOriginal.querySelector('.ui-panel-content') || panelOriginal);
            pushEscopo(panelOriginal);
        }
        pushEscopo(document.getElementById('formulario:divConteudo'));
        pushEscopo(document.getElementById('formulario'));

        const dadosFicha =
            (panelOriginal && panelOriginal.querySelector('.dadosFicha')) ||
            document.querySelector('.dadosFicha');
        const imagemFicha =
            (panelOriginal && panelOriginal.querySelector('.imagemFicha')) ||
            document.querySelector('.imagemFicha');

        const contemFicha = (el) =>
            Boolean(
                el &&
                    ((dadosFicha && (el === dadosFicha || el.contains(dadosFicha))) ||
                        (imagemFicha && (el === imagemFicha || el.contains(imagemFicha))) ||
                        el === destinoRoot ||
                        el.contains(destinoRoot))
            );

        const resolverWidgetDropdown = (el) => {
            if (!el) return null;
            return el.closest('.ui-selectonemenu') || el.closest('.ui-autocomplete') || el;
        };

        const buscarNoEscopo = (escopo) => {
            if (!escopo) return false;

            // 1. Tenta localizar o elemento de texto/rótulo de "aniversário" (mais interno)
            const candidatosTexto = Array.from(
                escopo.querySelectorAll('label, span, p, div, td, th, li')
            ).filter((el) => {
                if (destinoRoot.contains(el) || contemFicha(el)) return false;
                const txt = (el.textContent || '').trim();
                return txt.length > 0 && txt.length <= 160 && /anivers[áa]rio/i.test(txt);
            });
            // Prioriza elemento folha/mais específico (menor texto ou sem filho que também dê match)
            const labelEl =
                candidatosTexto.find(
                    (el) =>
                        !Array.from(el.children).some((ch) =>
                            /anivers[áa]rio/i.test((ch.textContent || '').trim())
                        )
                ) || candidatosTexto[0] || null;

            // 2. Localiza o controle dropdown (.ui-selectonemenu, .ui-autocomplete ou <select>) fora do nosso dashboard
            const todosDropdowns = [];
            escopo.querySelectorAll('.ui-selectonemenu, .ui-autocomplete, select').forEach((rawEl) => {
                if (destinoRoot.contains(rawEl)) return;
                const widget = resolverWidgetDropdown(rawEl);
                if (widget && !todosDropdowns.includes(widget) && !contemFicha(widget)) {
                    todosDropdowns.push(widget);
                }
            });

            // Escolhe o dropdown associado ao label (por `for`, ancestral comum ou proximidade no DOM)
            let dropdownEl = null;
            if (labelEl) {
                const forId = labelEl.getAttribute('for');
                if (forId) {
                    const alvoFor = document.getElementById(forId);
                    if (alvoFor && !destinoRoot.contains(alvoFor)) {
                        dropdownEl = resolverWidgetDropdown(alvoFor);
                    }
                }
                if (!dropdownEl) {
                    dropdownEl = todosDropdowns.find((w) => {
                        let p = labelEl.parentElement;
                        for (let i = 0; i < 4 && p && !contemFicha(p); i++) {
                            if (p.contains(w)) return true;
                            p = p.parentElement;
                        }
                        return false;
                    });
                }
            }
            if (!dropdownEl && todosDropdowns.length > 0) {
                dropdownEl =
                    todosDropdowns.find((w) =>
                        /anivers|intranet/i.test(`${w.id || ''} ${w.getAttribute('name') || ''}`)
                    ) || todosDropdowns[0];
            }

            if (!dropdownEl && !labelEl) return false;

            // 3. Procura o menor contêiner comum que envolva label + dropdown SEM conter .dadosFicha
            const referencia = dropdownEl || labelEl;
            let blocoComum = null;
            let cand = referencia.parentElement;
            while (cand && cand !== document.body && !contemFicha(cand)) {
                const temAniv = /anivers[áa]rio/i.test(cand.textContent || '');
                const temDrop = !dropdownEl || cand.contains(dropdownEl);
                const temLbl = !labelEl || cand.contains(labelEl);
                if (temAniv && temDrop && temLbl) {
                    blocoComum = cand;
                    break;
                }
                cand = cand.parentElement;
            }

            if (blocoComum && blocoComum.tagName !== 'TR' && blocoComum.tagName !== 'TBODY' && blocoComum.tagName !== 'TABLE') {
                slot.appendChild(blocoComum);
                slot.classList.remove('is-empty');
                normalizarDropdownAniversario(slot);
                return true;
            }

            // 4. Caso label e dropdown sejam irmãos diretos de um contêiner que também envolve .dadosFicha
            //    (ou estejam dentro de uma <tr> da tabela): monta wrapper seguro e move ambos preservando JSF/PrimeFaces
            const wrap = document.createElement('div');
            wrap.className = 'tc-aniversario-wrap';

            if (labelEl && (!dropdownEl || !labelEl.contains(dropdownEl))) {
                wrap.appendChild(labelEl);
            } else if (dropdownEl && !/anivers[áa]rio/i.test(dropdownEl.textContent || '')) {
                const lblFallback = document.createElement('label');
                lblFallback.className = 'ui-outputlabel';
                lblFallback.textContent = 'Disponibilizar dia e mês de aniversário na Intranet:';
                wrap.appendChild(lblFallback);
            }

            if (dropdownEl) {
                wrap.appendChild(dropdownEl);
            }

            if (wrap.childNodes.length > 0) {
                slot.appendChild(wrap);
                slot.classList.remove('is-empty');
                normalizarDropdownAniversario(slot);
                return true;
            }
            return false;
        };

        for (const escopo of escopos) {
            if (buscarNoEscopo(escopo)) return true;
        }
        return false;
    }

    function renderHero(perfil) {
        const agora = new Date();
        const saudacao = Utils.saudacao(agora);
        const primeiroNome = Utils.primeiroNome(perfil.nome);
        const iniciais = Utils.iniciais(perfil.nome);

        const email = M365Photo.extrairEmailUsuario();
        const cachedM365 = M365Photo.lerCache(email);
        const fotoInicial = cachedM365 || perfil.fotoSrc;

        const avatarHtml = fotoInicial
            ? `<img src="${Utils.escapeHtml(fotoInicial)}" alt="${Utils.escapeHtml(perfil.nome)}" onerror="this.remove();">`
            : `<span>${Utils.escapeHtml(iniciais)}</span>`;

        return `
            <section class="tc-hero" aria-label="Perfil do Servidor">
                <div class="tc-hero-top">
                    <div class="tc-profile">
                        <div class="tc-avatar ${cachedM365 ? 'is-m365' : ''}" id="tc-hero-avatar" aria-hidden="true">${avatarHtml}</div>
                        <div class="tc-profile-info">
                            <div class="tc-greeting">${Utils.escapeHtml(saudacao)}, ${Utils.escapeHtml(primeiroNome)}</div>
                            <h1 class="tc-name">${Utils.escapeHtml(perfil.nome)}</h1>
                            <div class="tc-role">
                                ${Utils.escapeHtml(perfil.cargo)}${
                                    perfil.cargoComissionado
                                        ? ` · ${Utils.escapeHtml(perfil.cargoComissionado)}`
                                        : ''
                                }
                            </div>
                            <div class="tc-meta-pills">
                                ${
                                    perfil.matricula
                                        ? `<span class="tc-pill">${Icons.idBadge} Matrícula ${Utils.escapeHtml(perfil.matricula)}</span>`
                                        : ''
                                }
                                ${
                                    perfil.lotacao
                                        ? `<button type="button" class="tc-pill is-clickable" data-tc-open-org="${Utils.escapeHtml(perfil.lotacao)}" title="Ver hierarquia da unidade no SISORG">${Icons.building} <span>${Utils.escapeHtml(perfil.lotacao)}</span> ${Icons.orgTree}</button>`
                                        : ''
                                }
                            </div>
                        </div>
                    </div>

                    <div class="tc-hero-actions">
                        <div class="tc-date-label">${Utils.escapeHtml(Utils.formatarDataExtenso(agora))}</div>
                        <div class="tc-toolbar">
                            <button type="button" class="tc-btn-ghost" id="tc-btn-refresh" title="Atualizar dados do dashboard">
                                ${Icons.refresh} Atualizar
                            </button>
                            <button type="button" class="tc-btn-ghost" id="tc-btn-toggle-ficha" aria-expanded="${String(!state.fichaRecolhida)}">
                                ${Icons.chevronDown}<span class="tc-toggle-label">${state.fichaRecolhida ? 'Ver dados completos' : 'Ocultar detalhes'}</span>
                            </button>
                        </div>
                    </div>
                </div>
                ${renderDetalhesPerfilHtml(perfil, {
                    incluirSlotAniversario: true,
                    colapsado: state.fichaRecolhida,
                    drawerId: 'tc-hero-drawer'
                })}
            </section>
        `;
    }

    const AlertsDismissal = {
        lerMapa() {
            const mapa = Storage.getJson(CONFIG.storageKeys.alertsDismissed, {}) || {};
            const limite = Date.now() - 90 * 24 * 60 * 60 * 1000;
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
                Storage.setJson(CONFIG.storageKeys.alertsDismissed, limpo);
            }
            return limpo;
        },
        estaDispensado(chave) {
            if (!chave) return false;
            return Boolean(AlertsDismissal.lerMapa()[chave]);
        },
        dispensar(chave) {
            if (!chave) return;
            const mapa = AlertsDismissal.lerMapa();
            mapa[chave] = Date.now();
            Storage.setJson(CONFIG.storageKeys.alertsDismissed, mapa);
        },
        restaurar(chave) {
            if (!chave) return;
            const mapa = AlertsDismissal.lerMapa();
            if (chave in mapa) {
                delete mapa[chave];
                Storage.setJson(CONFIG.storageKeys.alertsDismissed, mapa);
            }
        }
    };

    function montarItemAlertaFerias(avisoFerias) {
        let msgTexto = `Lembre-se de agendar suas férias regulamentares — prazo até ${avisoFerias.dataLimiteStr} (faltam ${avisoFerias.diasRestantes} dias).`;
        let msgHtml = `<strong>Férias Regulamentares:</strong> lembre-se de agendar suas férias regulamentares — prazo até <strong>${Utils.escapeHtml(avisoFerias.dataLimiteStr)}</strong> (faltam ${avisoFerias.diasRestantes} dias).`;

        if (avisoFerias.diasRestantes === 0) {
            msgTexto = `O prazo para agendamento das férias regulamentares vence hoje (${avisoFerias.dataLimiteStr}).`;
            msgHtml = `<strong>Férias Regulamentares:</strong> o prazo para agendamento das férias regulamentares <strong>vence hoje</strong> (${Utils.escapeHtml(avisoFerias.dataLimiteStr)}).`;
        } else if (avisoFerias.diasRestantes === 1) {
            msgTexto = `Falta apenas 1 dia para o fim do prazo de agendamento das férias regulamentares (${avisoFerias.dataLimiteStr}).`;
            msgHtml = `<strong>Férias Regulamentares:</strong> falta apenas <strong>1 dia</strong> para o fim do prazo de agendamento (${Utils.escapeHtml(avisoFerias.dataLimiteStr)}).`;
        } else if (avisoFerias.urgente) {
            msgTexto = `Faltam apenas ${avisoFerias.diasRestantes} dias para o fim do prazo de agendamento das férias regulamentares (${avisoFerias.dataLimiteStr}).`;
            msgHtml = `<strong>Férias Regulamentares:</strong> faltam apenas <strong>${avisoFerias.diasRestantes} dias</strong> para o fim do prazo de agendamento (${Utils.escapeHtml(avisoFerias.dataLimiteStr)}).`;
        }

        return {
            id: avisoFerias.chaveCiclo,
            titulo: 'Férias Regulamentares',
            mensagem: msgTexto,
            textoHtml: msgHtml,
            severidade: avisoFerias.urgente ? 'danger' : 'warning',
            role: avisoFerias.urgente ? 'alert' : 'status',
            icone: avisoFerias.urgente ? Icons.alert : Icons.calendar,
            linkHref: '',
            linkTexto: '',
            textoBotaoDispensar: 'Já agendei'
        };
    }

    function renderAlertasPrioritarios() {
        const itensAtivos = [];
        const alertas = [];
        const agora = FeriasAnual.obterAgora();
        const mesRef = `${agora.getFullYear()}-${Utils.pad(agora.getMonth() + 1)}`;

        const registrarAlerta = (item) => {
            itensAtivos.push(item);
            if (item.exibirNaHome === false) return;
            if (AlertsDismissal.estaDispensado(item.id)) return;
            let acaoHtml = '';
            if (item.ctaPortalMenu && item.linkTexto) {
                acaoHtml = `<button type="button" class="${item.ctaEstiloBotao ? 'tc-banner-btn-cta' : 'tc-banner-btn-done'}" data-tc-portal-menu="${Utils.escapeHtml(item.ctaPortalMenu)}" data-tc-fallback-href="${Utils.escapeHtml(item.linkHref || '')}">${Utils.escapeHtml(item.linkTexto)}</button>`;
            } else if (item.linkHref && item.linkTexto) {
                const extraAttrs = item.linkExterna ? ' target="_blank" rel="noopener noreferrer"' : '';
                if (item.ctaEstiloBotao) {
                    const iconeExt = item.linkExterna ? Icons.external : '';
                    acaoHtml = `<a class="tc-banner-btn-cta" href="${Utils.escapeHtml(item.linkHref)}"${extraAttrs}>${Utils.escapeHtml(item.linkTexto)}${iconeExt}</a>`;
                } else {
                    acaoHtml = `<a href="${Utils.escapeHtml(item.linkHref)}"${extraAttrs}>${Utils.escapeHtml(item.linkTexto)}</a>`;
                }
            }
            const botaoDispensar = item.textoBotaoDispensar
                ? `<button type="button" class="tc-banner-btn-done" data-tc-dismiss-alert="${Utils.escapeHtml(item.id)}" title="Marcar este aviso como concluído e ocultar">${Utils.escapeHtml(item.textoBotaoDispensar)}</button>`
                : `<button type="button" class="tc-banner-dismiss" data-tc-dismiss-alert="${Utils.escapeHtml(item.id)}" aria-label="Fechar aviso" title="Fechar aviso">${Icons.close}</button>`;
            alertas.push(`
                <div class="tc-banner is-${item.severidade}" role="${item.role || 'status'}">
                    <div class="tc-banner-left">
                        ${item.icone}
                        <span>${item.textoHtml}</span>
                    </div>
                    <div class="tc-banner-actions">
                        ${acaoHtml}
                        ${botaoDispensar}
                    </div>
                </div>
            `);
        };

        const avisoProb = Probatorio.avaliar(state.perfil, state.dataExercicio, agora);
        if (avisoProb.ativo) {
            let msgProbTexto = `O prazo da ${avisoProb.ciclo}ª avaliação de desempenho vence em ${avisoProb.diasRestantes} dias (${avisoProb.dataLimiteStr}).`;
            let msgProb = `<strong>Estágio Probatório (${avisoProb.ciclo}ª Avaliação):</strong> o prazo da avaliação de desempenho vence em <strong>${avisoProb.diasRestantes} dias</strong> (${Utils.escapeHtml(avisoProb.dataLimiteStr)}).`;
            if (avisoProb.diasRestantes === 0) {
                msgProbTexto = `O prazo da ${avisoProb.ciclo}ª avaliação de desempenho vence hoje (${avisoProb.dataLimiteStr}).`;
                msgProb = `<strong>Estágio Probatório (${avisoProb.ciclo}ª Avaliação):</strong> o prazo para avaliação de desempenho <strong>vence hoje</strong> (${Utils.escapeHtml(avisoProb.dataLimiteStr)}).`;
            } else if (avisoProb.diasRestantes === 1) {
                msgProbTexto = `Falta apenas 1 dia para o prazo da ${avisoProb.ciclo}ª avaliação de desempenho (${avisoProb.dataLimiteStr}).`;
                msgProb = `<strong>Estágio Probatório (${avisoProb.ciclo}ª Avaliação):</strong> falta apenas <strong>1 dia</strong> para o prazo da avaliação de desempenho (${Utils.escapeHtml(avisoProb.dataLimiteStr)}).`;
            } else if (avisoProb.urgente) {
                msgProbTexto = `Faltam apenas ${avisoProb.diasRestantes} dias para o prazo da ${avisoProb.ciclo}ª avaliação de desempenho (${avisoProb.dataLimiteStr}).`;
                msgProb = `<strong>Estágio Probatório (${avisoProb.ciclo}ª Avaliação):</strong> faltam apenas <strong>${avisoProb.diasRestantes} dias</strong> para o prazo da avaliação de desempenho (${Utils.escapeHtml(avisoProb.dataLimiteStr)}).`;
            }

            registrarAlerta({
                id: avisoProb.chaveCiclo,
                titulo: `Estágio Probatório (${avisoProb.ciclo}ª Avaliação)`,
                mensagem: msgProbTexto,
                textoHtml: msgProb,
                severidade: avisoProb.urgente ? 'danger' : 'warning',
                role: avisoProb.urgente ? 'alert' : 'status',
                icone: avisoProb.urgente ? Icons.alert : Icons.clipboardCheck,
                linkHref: '',
                linkTexto: '',
                textoBotaoDispensar: 'Já concluí'
            });
        }

        const avisoFerias = FeriasAnual.avaliar(state.perfil, agora);
        if (avisoFerias.ativo) {
            registrarAlerta(montarItemAlertaFerias(avisoFerias));
        }

        if (!state.banco.loading && !state.banco.error && state.banco.data) {
            const b = state.banco.data;
            if (Utils.ehMaiorQueZeroHoras(b.expirar)) {
                registrarAlerta({
                    id: `banco:expirar:${b.expirar}:${mesRef}`,
                    titulo: 'Banco de Horas a expirar',
                    mensagem: `Você possui ${b.expirar} positivas a expirar no Banco de Horas.`,
                    textoHtml: `Você possui <strong>${Utils.escapeHtml(b.expirar)}</strong> positivas a expirar no Banco de Horas.`,
                    severidade: 'danger',
                    role: 'alert',
                    icone: Icons.alert,
                    linkHref: URLS.banco,
                    linkTexto: 'Ver banco'
                });
            }
            if (Utils.ehMaiorQueZeroHoras(b.descontar)) {
                registrarAlerta({
                    id: `banco:descontar:${b.descontar}:${mesRef}`,
                    titulo: 'Banco de Horas sujeito a desconto',
                    mensagem: `Atenção: ${b.descontar} negativas sujeitas a desconto.`,
                    textoHtml: `Atenção: <strong>${Utils.escapeHtml(b.descontar)}</strong> negativas sujeitas a desconto.`,
                    severidade: 'danger',
                    role: 'alert',
                    icone: Icons.alert,
                    linkHref: URLS.banco,
                    linkTexto: 'Ver banco'
                });
            }
            if (b.tipoSaldo === 'negativo') {
                const saldoNeg = b.saldo.replace(/^-/, '');
                registrarAlerta({
                    id: `banco:negativo:${b.saldo}:${mesRef}`,
                    titulo: 'Saldo negativo no Banco de Horas',
                    mensagem: `Saldo atual do Banco de Horas está negativo (-${saldoNeg}).`,
                    textoHtml: `Saldo atual do Banco de Horas está negativo (<strong>-${Utils.escapeHtml(saldoNeg)}</strong>).`,
                    severidade: 'danger',
                    role: 'alert',
                    icone: Icons.alert,
                    linkHref: URLS.banco,
                    linkTexto: 'Conferir'
                });
            }
        }

        if (!state.contracheque.loading && !state.contracheque.error && state.contracheque.data?.ultimo?.mesAtual) {
            const c = state.contracheque.data.ultimo;
            registrarAlerta({
                id: `contra:${c.codigo}`,
                titulo: c.ehDecimoTerceiro ? '13º / Gratificação disponível' : 'Novo contracheque disponível',
                mensagem: `Novo contracheque disponível: ${c.competencia} (${c.codigo}).`,
                textoHtml: `Novo contracheque disponível: <strong>${Utils.escapeHtml(c.competencia)}</strong>.`,
                severidade: 'warning',
                role: 'status',
                icone: Icons.bell,
                linkHref: URLS.contracheque,
                linkTexto: 'Consultar'
            });
        }

        if (state.notifPrefs.comunicadosExternos !== false) {
            const avisosExt = AvisosExternos.avaliarLista(state.avisosExternos, state.perfil, agora);
            avisosExt.forEach((item) => registrarAlerta(item));
        }

        NotificationCenter.sincronizarDaHome(itensAtivos);
        return alertas.join('');
    }

    function renderCorpoJornada() {
        if (state.ponto.loading) {
            return { badge: '', html: renderSkeleton(4) };
        }
        if (state.ponto.error) {
            return {
                badge: '<span class="tc-badge is-danger">Indisponível</span>',
                html: renderErroCard(state.ponto.error, 'ponto')
            };
        }

        const agora = new Date();
        const j = Domain.calcularJornada(
            state.ponto.registros,
            agora,
            state.jornadaDiariaMinutos
        );

        const metaStr = Utils.formatarDuracaoMinutos(state.jornadaDiariaMinutos);
        const trabalhadoStr = Utils.formatarDuracaoMinutos(Math.floor(j.segundosTrabalhados / 60));

        let badge = `<span class="tc-badge is-muted">Sem ponto hoje</span>`;
        if (j.status === 'em_andamento') {
            badge = `<span class="tc-badge is-live"><span class="tc-dot"></span>Em expediente</span>`;
        } else if (j.status === 'extras_em_aberto') {
            badge = `<span class="tc-badge is-done">${Icons.check} Em horas extras</span>`;
        } else if (j.status === 'cumprida') {
            badge = `<span class="tc-badge is-done">${Icons.check} Jornada cumprida</span>`;
        } else if (j.status === 'pausado') {
            badge = `<span class="tc-badge is-muted">Fora do expediente</span>`;
        }

        let blocoPrincipal = '';

        if (j.status === 'sem_registros') {
            const anteriorInfo = j.ultimoRegistroAnterior
                ? `<div class="tc-countdown">Último ponto registrado: <strong>${Utils.escapeHtml(
                      j.ultimoRegistroAnterior.saida || j.ultimoRegistroAnterior.entrada
                  )}</strong></div>`
                : `<div class="tc-countdown">Nenhum registro recente localizado.</div>`;

            blocoPrincipal = `
                <div class="tc-metric-label">Status de hoje · ${Utils.formatarDataChave(agora)}</div>
                <div class="tc-metric-value is-muted">Sem registros hoje</div>
                ${anteriorInfo}
            `;
        } else if (j.cumprida) {
            blocoPrincipal = `
                <div class="tc-metric-label">Horas Extras</div>
                <div class="tc-metric-row">
                    <div class="tc-metric-value is-success">${Utils.formatarDuracaoMinutos(j.minutosExtras)}</div>
                </div>
                <div class="tc-countdown">
                    Total hoje: <strong>${trabalhadoStr}</strong> (meta ${metaStr})
                </div>
            `;
        } else {
            const horarioSaida = j.saidaPrevista ? Utils.formatarHora(j.saidaPrevista) : '--:--';
            const labelPrincipal = j.registroAberto ? 'Saída Prevista' : 'Tempo Restante';
            const valorPrincipal = j.registroAberto
                ? horarioSaida
                : Utils.formatarDuracaoMinutos(Math.ceil(j.segundosRestantes / 60));

            blocoPrincipal = `
                <div class="tc-metric-label">${labelPrincipal}</div>
                <div class="tc-metric-row">
                    <div class="tc-metric-value">${valorPrincipal}</div>
                </div>
                <div class="tc-countdown">
                    ${
                        j.registroAberto
                            ? `Faltam: <strong>${Utils.formatarDuracaoSegundosCompleta(j.segundosRestantes)}</strong>`
                            : `Trabalhado hoje: <strong>${trabalhadoStr}</strong> · Faltam <strong>${Utils.formatarDuracaoMinutos(
                                  Math.ceil(j.segundosRestantes / 60)
                              )}</strong>`
                    }
                </div>
            `;
        }

        const barraProgresso =
            j.status !== 'sem_registros'
                ? `
                    <div class="tc-progress-wrap">
                        <div class="tc-progress-meta">
                            <span>${trabalhadoStr} cumpridos</span>
                            <span>${j.percentual}% da meta (${metaStr})</span>
                        </div>
                        <div class="tc-progress-track">
                            <div class="tc-progress-fill ${j.cumprida ? 'is-done' : ''}" style="width:${j.percentual}%"></div>
                        </div>
                    </div>
                `
                : '';

        let blocoRegistros = '';
        if (j.registrosHoje.length > 0) {
            const itens = j.registrosHoje
                .map((r, idx) => {
                    const ehUltimo = idx === j.registrosHoje.length - 1;
                    const ent = Utils.formatarHoraHM(r.entradaDate);
                    const sai = r.saidaDate ? Utils.formatarHoraHM(r.saidaDate) : 'Em aberto';
                    const tag = !r.saidaDate
                        ? '<span class="tc-reg-tag is-open">Ativo</span>'
                        : ehUltimo
                        ? '<span class="tc-reg-tag">Último</span>'
                        : '';
                    return `
                        <div class="tc-reg-item ${ehUltimo ? 'is-latest' : ''}">
                            <span>${ent} → ${sai}</span>
                            ${tag}
                        </div>
                    `;
                })
                .join('');

            blocoRegistros = `
                <div class="tc-registros">
                    <div class="tc-registros-head">
                        <span>Registros do dia (${j.registrosHoje.length})</span>
                        <span>${Utils.formatarDataChave(agora)}</span>
                    </div>
                    ${itens}
                </div>
            `;
        }

        const avisoIntervalo = j.exibirAvisoIntervalo
            ? `
                <div class="tc-callout" role="note">
                    ${Icons.alert}
                    <div>
                        <strong>Jornadas superiores a 7h exigem intervalo mínimo de 30 minutos.</strong>
                        Este painel não considera eventuais descontos automáticos realizados pelo SIGESP.
                    </div>
                </div>
            `
            : '';

        return {
            badge,
            html: `${blocoPrincipal}${barraProgresso}${blocoRegistros}${avisoIntervalo}`
        };
    }

    function renderCorpoBanco() {
        if (state.banco.loading) {
            return { cardClass: '', html: renderSkeleton(4) };
        }
        if (state.banco.error) {
            return {
                cardClass: '',
                html: renderErroCard(state.banco.error, 'banco')
            };
        }

        const b = state.banco.data;
        const temExpirar = Utils.ehMaiorQueZeroHoras(b.expirar);
        const temDescontar = Utils.ehMaiorQueZeroHoras(b.descontar);
        const temAlerta = temExpirar || temDescontar || b.tipoSaldo === 'negativo';

        const classeSaldo =
            b.tipoSaldo === 'negativo'
                ? 'is-danger'
                : b.tipoSaldo === 'positivo'
                ? 'is-success'
                : '';

        const textoSaldo =
            b.tipoSaldo === 'negativo' && !b.saldo.startsWith('-')
                ? `-${b.saldo}`
                : b.saldo;

        const rodapeMensal = b.mesReferencia
            ? `
                <div class="tc-subtle-note">
                    <span>Ref.: <strong>${Utils.escapeHtml(b.mesReferencia)}</strong></span>
                    ${
                        b.realizadasPositivas
                            ? `<span>+${Utils.escapeHtml(b.realizadasPositivas)} mês · ${Utils.escapeHtml(
                                  b.compensadasPositivas || '00h00m'
                              )} comp.</span>`
                            : ''
                    }
                </div>
            `
            : b.detalhesIndisponiveis
            ? `<div class="tc-subtle-note"><span>Detalhamento mensal indisponível no momento.</span></div>`
            : '';

        return {
            cardClass: temAlerta ? 'is-highlight-danger' : '',
            html: `
                <div class="tc-metric-label">Saldo Atual</div>
                <div class="tc-metric-value ${classeSaldo}">${Utils.escapeHtml(textoSaldo)}</div>

                <div class="tc-kpi-pair">
                    <div class="tc-kpi-box ${temExpirar ? 'is-alert' : ''}">
                        <div class="tc-kpi-label">
                            ${temExpirar ? Icons.alert : ''} A Expirar
                        </div>
                        <div class="tc-kpi-val">${Utils.escapeHtml(b.expirar)}</div>
                    </div>

                    <div class="tc-kpi-box ${temDescontar ? 'is-alert' : ''}">
                        <div class="tc-kpi-label">
                            ${temDescontar ? Icons.alert : ''} A Descontar
                        </div>
                        <div class="tc-kpi-val">${Utils.escapeHtml(b.descontar)}</div>
                    </div>
                </div>

                <div class="tc-card-foot">${rodapeMensal}</div>
            `
        };
    }

    function renderCorpoContracheque() {
        if (state.contracheque.loading) {
            return { badge: '', cardClass: '', html: renderSkeleton(3) };
        }
        if (state.contracheque.error) {
            return {
                badge: '<span class="tc-badge is-danger">Indisponível</span>',
                cardClass: '',
                html: renderErroCard(state.contracheque.error, 'contracheque')
            };
        }

        const c = state.contracheque.data;
        if (!c || !c.ultimo) {
            return {
                badge: '',
                cardClass: '',
                html: `
                    <div class="tc-metric-label">Último contracheque</div>
                    <div class="tc-metric-value is-muted">Nenhum encontrado</div>
                    <div class="tc-card-foot tc-contra-foot">
                        <span>Use "Todos" acima para consultar folhas anteriores</span>
                    </div>
                `
            };
        }

        const badge = c.ultimo.mesAtual
            ? `<span class="tc-badge is-warning">${Icons.bell} Disponível</span>`
            : `<span class="tc-badge is-muted">Atualizado</span>`;

        const chaveAtiva = state.contracheque.loadingPdfKey;
        const chaveUltimo = c.ultimo.rowKey || c.ultimo.codigo;
        const ultimoCarregando = Boolean(chaveAtiva && chaveAtiva === chaveUltimo);
        const algumCarregando = Boolean(chaveAtiva);
        const modoInline = suportaPdfInline();
        const verboAcao = modoInline ? 'Visualizar PDF' : 'Baixar PDF';

        const historicoHtml =
            c.anteriores.length > 0
                ? `
                    <div class="tc-history-list">
                        ${c.anteriores
                            .map((item) => {
                                const chaveItem = item.rowKey || item.codigo;
                                const itemCarregando = Boolean(chaveAtiva && chaveAtiva === chaveItem);
                                return `
                                    <button
                                        type="button"
                                        class="tc-history-item is-clickable${itemCarregando ? ' is-loading' : ''}"
                                        data-tc-pdf-rk="${Utils.escapeHtml(item.rowKey || '')}"
                                        data-tc-pdf-codigo="${Utils.escapeHtml(item.codigo || '')}"
                                        data-tc-pdf-comp="${Utils.escapeHtml(item.competencia || '')}"
                                        title="${verboAcao} — ${Utils.escapeHtml(item.competencia)} (${Utils.escapeHtml(item.codigo)})"
                                        aria-busy="${itemCarregando ? 'true' : 'false'}"
                                        ${algumCarregando ? 'disabled' : ''}
                                    >
                                        <span class="tc-history-comp">${Utils.escapeHtml(item.competencia)}</span>
                                        <span class="tc-history-meta">
                                            <span>${Utils.escapeHtml(item.codigo)}</span>
                                            <span class="tc-history-pdf-icon" aria-hidden="true">
                                                ${itemCarregando ? '<span class="tc-pdf-spin"></span>' : Icons.fileText}
                                            </span>
                                        </span>
                                    </button>
                                `;
                            })
                            .join('')}
                    </div>
                `
                : '';

        return {
            badge,
            cardClass: c.ultimo.mesAtual ? 'is-highlight-warning' : '',
            html: `
                <div class="tc-metric-label">Último contracheque</div>
                <button
                    type="button"
                    class="tc-payslip-featured${ultimoCarregando ? ' is-loading' : ''}"
                    data-tc-pdf-rk="${Utils.escapeHtml(c.ultimo.rowKey || '')}"
                    data-tc-pdf-codigo="${Utils.escapeHtml(c.ultimo.codigo || '')}"
                    data-tc-pdf-comp="${Utils.escapeHtml(c.ultimo.competencia || '')}"
                    title="${verboAcao} — ${Utils.escapeHtml(c.ultimo.competencia)} (${Utils.escapeHtml(c.ultimo.codigo)})"
                    aria-busy="${ultimoCarregando ? 'true' : 'false'}"
                    ${algumCarregando ? 'disabled' : ''}
                >
                    <span class="tc-payslip-featured-info">
                        <span class="tc-competencia">${Utils.escapeHtml(c.ultimo.competencia)}</span>
                        <span class="tc-codigo-folha">Folha ${Utils.escapeHtml(c.ultimo.codigo)}</span>
                    </span>
                    <span class="tc-payslip-pill" aria-hidden="true">
                        ${
                            ultimoCarregando
                                ? `<span class="tc-pdf-spin"></span><span>${modoInline ? 'Abrindo...' : 'Baixando...'}</span>`
                                : `${Icons.fileText}<span>PDF</span>`
                        }
                    </span>
                </button>
                ${historicoHtml}
                <div class="tc-card-foot tc-contra-foot">
                    <span>${
                        algumCarregando
                            ? modoInline
                                ? 'Gerando PDF do contracheque...'
                                : 'Baixando PDF do contracheque...'
                            : modoInline
                            ? 'Clique em uma folha para visualizar o PDF'
                            : 'Toque em uma folha para baixar o PDF'
                    }</span>
                </div>
            `
        };
    }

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
        style.textContent = `
/* --- Responsividade segura para subpáginas em TODAS as larguras (elimina overflow 1040px) --- */
body.tcemg-subpage-active {
    max-width: 100%;
    overflow-x: hidden;
}

body.tcemg-subpage-active .page-content-wrapper,
body.tcemg-subpage-active .page-content {
    min-width: 0 !important;
    box-sizing: border-box !important;
}

body.tcemg-subpage-active .page-content > table,
body.tcemg-subpage-active .page-content > table > tbody,
body.tcemg-subpage-active .page-content > table > tbody > tr,
body.tcemg-subpage-active .page-content > table > tbody > tr > td {
    display: block !important;
    width: 100% !important;
    max-width: 100% !important;
    min-width: 0 !important;
    box-sizing: border-box !important;
}

body.tcemg-subpage-active #formulario\\:divCabecalho,
body.tcemg-subpage-active #formulario\\:divConteudo,
body.tcemg-subpage-active .divPrincipal,
body.tcemg-subpage-active .divPrincipalSemMargem,
body.tcemg-subpage-active #formulario\\:divCabecalho .divPrincipalFicha,
body.tcemg-subpage-active #formulario\\:divCabecalho fieldset.fieldsetFicha {
    width: 100% !important;
    max-width: 100% !important;
    min-width: 0 !important;
    margin-left: 0 !important;
    margin-right: 0 !important;
    box-sizing: border-box !important;
}

body.tcemg-subpage-active .page-bar {
    width: auto !important;
    max-width: 100% !important;
    margin-left: 0 !important;
    margin-right: 0 !important;
    box-sizing: border-box !important;
}

body.tcemg-subpage-active .page-bar .row,
body.tcemg-subpage-active #formulario\\:divConteudo .row {
    margin-left: 0 !important;
    margin-right: 0 !important;
}

body.tcemg-subpage-active .ui-datatable-tablewrapper {
    max-width: 100%;
    overflow-x: auto;
    -webkit-overflow-scrolling: touch;
}

/* --- Skin leve e não-destrutiva para subpáginas legadas PrimeFaces 4 --- */
body.tcemg-subpage-active #formulario\\:divConteudo .ui-panel:not(.botoes_acao):not(.tcemg-ficha-hidden),
body.tcemg-subpage-active #formulario > .ui-panel:not(.botoes_acao):not(.tcemg-ficha-hidden),
body.tcemg-subpage-active #formulario\\:divConteudo fieldset.ui-fieldset:not(.tcemg-ficha-hidden),
body.tcemg-subpage-active #formulario\\:divConteudo fieldset:not(.fieldsetFicha):not(.tcemg-ficha-hidden) {
    background: #FFFFFF !important;
    border: 1px solid #E5E7EB !important;
    border-radius: 11px !important;
    box-shadow: 0 1px 2px rgba(15, 23, 42, 0.04), 0 4px 12px rgba(15, 23, 42, 0.03) !important;
    padding: 16px 18px !important;
    margin-bottom: 14px !important;
    box-sizing: border-box !important;
    display: flow-root !important;
}

/* Garante que elementos ocultos pelo plugin (ex.: fieldset Pesquisa da Frequência Anual) nunca reapareçam */
body.tcemg-subpage-active #formulario .tcemg-ficha-hidden,
body.tcemg-subpage-active #formulario\\:divConteudo .tcemg-ficha-hidden {
    display: none !important;
}

body.tcemg-subpage-active #formulario\\:divConteudo fieldset:not(.fieldsetFicha) > .ui-fieldset-content,
body.tcemg-subpage-active #formulario\\:divConteudo .ui-panel:not(.botoes_acao) > .ui-panel-content {
    background: transparent !important;
    border: 0 !important;
    padding: 0 !important;
    display: flow-root !important;
}

body.tcemg-subpage-active #formulario\\:divConteudo .ui-panel:not(.botoes_acao) > .ui-panel-titlebar {
    background: #F8FAFC !important;
    background-image: none !important;
    border: 0 !important;
    border-bottom: 1px solid #E5E7EB !important;
    border-radius: 10px 10px 0 0 !important;
    color: #111827 !important;
    font-family: 'Montserrat', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif !important;
    font-size: 13px !important;
    font-weight: 700 !important;
    padding: 10px 16px !important;
    margin: -16px -18px 14px -18px !important;
}

/* Sub-painéis aninhados dentro de fieldset ou outro .ui-panel (ex.: seções de Dados Pessoais/Endereço e wrappers AJAX de CEP/Telefone):
   permanecem transparentes, sem card duplicado e com flow-root para limpar floats de .campoFormulario */
body.tcemg-subpage-active #formulario\\:divConteudo :is(fieldset, .ui-panel) .ui-panel:not(.botoes_acao):not(.tcemg-ficha-hidden) {
    background: transparent !important;
    background-image: none !important;
    border: 0 !important;
    border-radius: 0 !important;
    box-shadow: none !important;
    padding: 0 !important;
    margin: 0 0 6px 0 !important;
    display: flow-root !important;
}

body.tcemg-subpage-active #formulario\\:divConteudo .campoFormulario .ui-panel:not(.botoes_acao) {
    margin: 0 !important;
    padding: 0 !important;
}

body.tcemg-subpage-active #formulario\\:divConteudo :is(fieldset, .ui-panel) .ui-panel:not(.botoes_acao) > .ui-panel-titlebar {
    background: transparent !important;
    background-image: none !important;
    border: 0 !important;
    border-bottom: 1px solid #E5E7EB !important;
    border-radius: 0 !important;
    color: #9A1E1E !important;
    font-family: 'Montserrat', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif !important;
    font-size: 11.5px !important;
    font-weight: 700 !important;
    letter-spacing: 0.06em !important;
    text-transform: uppercase !important;
    padding: 2px 0 7px 0 !important;
    margin: 2px 0 14px 0 !important;
}

body.tcemg-subpage-active #formulario\\:divConteudo .divSeparador {
    clear: both !important;
    height: 1px !important;
    margin: 14px 0 16px 0 !important;
    background: transparent !important;
    border: 0 !important;
}

/* Remove moldura amarela/bege legada que envolve os .ui-panel em subpáginas de menu (ex.: Aposentadoria, Frequência) */
body.tcemg-subpage-active #formulario\\:divConteudo :is(div, td):not(.ui-panel):not(.ui-panel-content):not(.campoFormulario):not([id^="tcemg-"]):has(> .ui-panel:not(.botoes_acao)),
body.tcemg-subpage-active #formulario\\:divConteudo :is(div, td):not(.ui-panel):not(.ui-panel-content):not(.campoFormulario):not([id^="tcemg-"]):has(> :is(div, table) > .ui-panel:not(.botoes_acao)) {
    background: transparent !important;
    background-color: transparent !important;
    background-image: none !important;
    border: 0 !important;
    box-shadow: none !important;
}

body.tcemg-subpage-active #formulario\\:divConteudo :is(div, td):not(.ui-panel):not(.ui-panel-content):not(.campoFormulario):not([class*="col-"]):not([id^="tcemg-"]):has(> .ui-panel:not(.botoes_acao)) {
    padding: 0 !important;
}

body.tcemg-subpage-active #formulario\\:divConteudo .ui-panel.botoes_acao,
body.tcemg-subpage-active #formulario\\:divConteudo .ui-panel.botoes_acao > .ui-panel-content {
    background: transparent !important;
    border: 0 !important;
    box-shadow: none !important;
    padding: 4px 0 !important;
    margin-bottom: 10px !important;
}

body.tcemg-subpage-active #formulario\\:divConteudo table.box_botoes td + td,
body.tcemg-subpage-active #formulario\\:divConteudo table.botoes_direita td + td {
    padding-left: 8px !important;
}

body.tcemg-subpage-active #formulario\\:divConteudo fieldset > legend,
body.tcemg-subpage-active #formulario\\:divConteudo .ui-fieldset-legend {
    display: block !important;
    width: 100% !important;
    background: transparent !important;
    background-image: none !important;
    border: 0 !important;
    border-bottom: 1px solid #E5E7EB !important;
    border-radius: 0 !important;
    box-shadow: none !important;
    color: #9A1E1E !important;
    font-family: 'Montserrat', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif !important;
    font-size: 11.5px !important;
    font-weight: 700 !important;
    text-transform: uppercase !important;
    letter-spacing: 0.06em !important;
    padding: 0 0 8px 0 !important;
    margin: 0 0 16px 0 !important;
}

/* Alinhamento limpo de blocos .campoFormulario (Dados Pessoais, Endereço e formulários legados) */
body.tcemg-subpage-active #formulario\\:divConteudo .campoFormulario {
    box-sizing: border-box !important;
    max-width: 100% !important;
    margin-bottom: 14px !important;
    vertical-align: top !important;
}

body.tcemg-subpage-active #formulario\\:divConteudo .campoFormulario > label {
    display: block !important;
    font-family: 'Montserrat', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif !important;
    font-size: 12px !important;
    font-weight: 600 !important;
    color: #374151 !important;
    margin: 0 0 5px 0 !important;
    line-height: 1.3 !important;
}

body.tcemg-subpage-active #formulario\\:divConteudo .campoFormulario.campoLinhaCompleta {
    width: 100% !important;
    margin-right: 0 !important;
}

body.tcemg-subpage-active #formulario\\:divConteudo .campoFormulario.campoLinhaMetade {
    width: calc(50% - 9px) !important;
    margin-right: 16px !important;
}

body.tcemg-subpage-active #formulario\\:divConteudo .campoFormulario.campoLinhaTerco {
    width: calc(33.333% - 12px) !important;
    margin-right: 16px !important;
}

body.tcemg-subpage-active #formulario\\:divConteudo .campoFormulario.campoLinhaQuarto {
    width: calc(25% - 13px) !important;
    margin-right: 16px !important;
}

body.tcemg-subpage-active #formulario\\:divConteudo .campoFormulario.semMargem {
    margin-right: 0 !important;
}

/* Campos com tabela inline auxiliar (ex.: "Período [01/06/2026] até Hoje") */
body.tcemg-subpage-active #formulario\\:divConteudo .campoFormulario table {
    border-collapse: collapse !important;
}

body.tcemg-subpage-active #formulario\\:divConteudo .campoFormulario table td {
    vertical-align: middle !important;
    padding: 0 !important;
}

body.tcemg-subpage-active #formulario\\:divConteudo .campoFormulario table td label {
    margin: 0 0 0 6px !important;
    white-space: nowrap !important;
    font-size: 12px !important;
    font-weight: 500 !important;
    color: #4B5563 !important;
    line-height: 1 !important;
}

/* Inputs, Selects e Textareas legados */
body.tcemg-subpage-active #formulario\\:divConteudo .ui-inputfield,
body.tcemg-subpage-active #formulario\\:divConteudo input[type="text"],
body.tcemg-subpage-active #formulario\\:divConteudo input[type="date"],
body.tcemg-subpage-active #formulario\\:divConteudo input[type="number"],
body.tcemg-subpage-active #formulario\\:divConteudo select,
body.tcemg-subpage-active #formulario\\:divConteudo textarea {
    background: #FFFFFF !important;
    background-image: none !important;
    border: 1px solid #D1D5DB !important;
    border-radius: 8px !important;
    box-shadow: none !important;
    color: #111827 !important;
    padding: 6px 10px !important;
    min-height: 34px !important;
    line-height: 1.35 !important;
    font-family: 'Montserrat', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif !important;
    font-size: 12.5px !important;
    box-sizing: border-box !important;
    transition: border-color 0.15s ease, box-shadow 0.15s ease !important;
}

body.tcemg-subpage-active #formulario\\:divConteudo .campoFormulario :is(.ui-inputfield, input[type="text"], input[type="date"], input[type="number"], select, textarea) {
    margin-bottom: 0 !important;
}

body.tcemg-subpage-active #formulario\\:divConteudo :is(.ui-inputfield, input[type="text"], select, textarea):is(:disabled, .ui-state-disabled) {
    background: #F8FAFC !important;
    color: #334155 !important;
    border-color: #E2E8F0 !important;
    opacity: 1 !important;
    cursor: default !important;
}

body.tcemg-subpage-active #formulario\\:divConteudo :is(.ui-inputfield, input[type="text"], select, textarea):focus {
    border-color: #9A1E1E !important;
    box-shadow: 0 0 0 3px rgba(154, 30, 30, 0.12) !important;
    outline: none !important;
}

/* Autocomplete PrimeFaces (.ui-autocomplete.campoComponente) em formulários legados (exclui o seletor de ano da Frequência Anual) */
body.tcemg-subpage-active #formulario\\:divConteudo :not(.tc-cal-year-box) > .ui-autocomplete.campoComponente {
    position: relative !important;
    display: inline-flex !important;
    align-items: center !important;
    width: 100% !important;
    vertical-align: top !important;
}

body.tcemg-subpage-active #formulario\\:divConteudo :not(.tc-cal-year-box) > .ui-autocomplete.campoComponente .ui-autocomplete-input {
    width: 100% !important;
    padding-right: 34px !important;
    border-radius: 8px !important;
}

body.tcemg-subpage-active #formulario\\:divConteudo :not(.tc-cal-year-box) > .ui-autocomplete.campoComponente .ui-autocomplete-input:is(:disabled, .ui-state-disabled) {
    padding-right: 10px !important;
}

body.tcemg-subpage-active #formulario\\:divConteudo :not(.tc-cal-year-box) > .ui-autocomplete.campoComponente > button.ui-button-icon-only {
    position: absolute !important;
    right: 3px !important;
    top: 50% !important;
    transform: translateY(-50%) !important;
    margin: 0 !important;
    width: 28px !important;
    height: 28px !important;
    min-height: 28px !important;
    padding: 0 !important;
    background: #F3F4F6 !important;
    background-image: none !important;
    border: 0 !important;
    border-radius: 6px !important;
    box-shadow: none !important;
    display: inline-flex !important;
    align-items: center !important;
    justify-content: center !important;
}

body.tcemg-subpage-active #formulario\\:divConteudo :not(.tc-cal-year-box) > .ui-autocomplete.campoComponente > button.ui-button-icon-only:hover {
    background: #E5E7EB !important;
}

body.tcemg-subpage-active #formulario\\:divConteudo :not(.tc-cal-year-box) > .ui-autocomplete.campoComponente > button.ui-button-icon-only .ui-button-icon-primary {
    position: static !important;
    margin: 0 !important;
}

body.tcemg-subpage-active #formulario\\:divConteudo .ui-selectonemenu {
    position: relative !important;
    background: #FFFFFF !important;
    background-image: none !important;
    border: 1px solid #D1D5DB !important;
    border-radius: 8px !important;
    box-shadow: none !important;
    height: auto !important;
    min-height: 34px !important;
    box-sizing: border-box !important;
}

body.tcemg-subpage-active #formulario\\:divConteudo .ui-selectonemenu .ui-selectonemenu-label {
    background: transparent !important;
    color: #111827 !important;
    padding: 6px 30px 6px 10px !important;
    font-size: 12.5px !important;
    line-height: 1.35 !important;
    height: auto !important;
}

body.tcemg-subpage-active #formulario\\:divConteudo .ui-selectonemenu .ui-selectonemenu-trigger {
    background: #F9FAFB !important;
    background-image: none !important;
    border: 0 !important;
    border-left: 1px solid #E5E7EB !important;
    border-radius: 0 7px 7px 0 !important;
    height: 100% !important;
    top: 0 !important;
    right: 0 !important;
    padding: 0 5px !important;
    display: flex !important;
    align-items: center !important;
    justify-content: center !important;
}

/* Botões PrimeFaces de texto em vinho cheio (#9A1E1E) — preserva botões só-ícone e widgets internos */
body.tcemg-subpage-active #formulario\\:divConteudo .ui-button:not(.ui-button-icon-only):not(.ui-autocomplete-dropdown):not(.ui-datepicker-trigger),
body.tcemg-subpage-active #formulario\\:divConteudo input[type="submit"],
body.tcemg-subpage-active #formulario\\:divConteudo input[type="button"] {
    background: #9A1E1E !important;
    background-image: none !important;
    border: 1px solid #9A1E1E !important;
    border-radius: 8px !important;
    color: #FFFFFF !important;
    text-shadow: none !important;
    box-shadow: 0 1px 2px rgba(154, 30, 30, 0.18) !important;
    font-family: 'Montserrat', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif !important;
    font-size: 12.5px !important;
    font-weight: 600 !important;
    min-height: 34px !important;
    padding: 0 14px !important;
    transition: background 0.15s ease, border-color 0.15s ease, box-shadow 0.15s ease !important;
}

body.tcemg-subpage-active #formulario\\:divConteudo .ui-button:not(.ui-button-icon-only):not(.ui-autocomplete-dropdown):not(.ui-datepicker-trigger) .ui-button-text {
    padding: 6px 2px !important;
    color: #FFFFFF !important;
    text-shadow: none !important;
}

body.tcemg-subpage-active #formulario\\:divConteudo .ui-button:not(.ui-button-icon-only):not(.ui-autocomplete-dropdown):not(.ui-datepicker-trigger):hover,
body.tcemg-subpage-active #formulario\\:divConteudo input[type="submit"]:hover,
body.tcemg-subpage-active #formulario\\:divConteudo input[type="button"]:hover {
    background: #7A1515 !important;
    border-color: #7A1515 !important;
    color: #FFFFFF !important;
    box-shadow: 0 3px 8px rgba(154, 30, 30, 0.22) !important;
}

body.tcemg-subpage-active #formulario\\:divConteudo .ui-button.ui-button-icon-only:not(.ui-autocomplete-dropdown) {
    border-radius: 8px !important;
    border: 1px solid #E5E7EB !important;
    box-shadow: 0 1px 2px rgba(15, 23, 42, 0.05) !important;
    transition: border-color 0.15s ease, box-shadow 0.15s ease !important;
}

body.tcemg-subpage-active #formulario\\:divConteudo .ui-button.ui-button-icon-only:not(.ui-autocomplete-dropdown):hover {
    border-color: #9A1E1E !important;
    box-shadow: 0 2px 6px rgba(154, 30, 30, 0.14) !important;
}

/* Tabelas PrimeFaces (.ui-datatable) com visual limpo e responsivo */
body.tcemg-subpage-active #formulario\\:divConteudo .ui-datatable {
    background: #FFFFFF !important;
    border: 1px solid #E5E7EB !important;
    border-radius: 11px !important;
    overflow: hidden !important;
    box-shadow: 0 1px 2px rgba(15, 23, 42, 0.04), 0 4px 12px rgba(15, 23, 42, 0.03) !important;
    margin-bottom: 14px !important;
}

body.tcemg-subpage-active #formulario\\:divConteudo .ui-datatable .ui-datatable-header {
    background: #F8FAFC !important;
    background-image: none !important;
    border: 0 !important;
    border-bottom: 1px solid #E5E7EB !important;
    color: #9A1E1E !important;
    font-family: 'Montserrat', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif !important;
    font-size: 11px !important;
    font-weight: 700 !important;
    letter-spacing: 0.06em !important;
    text-transform: uppercase !important;
    padding: 10px 14px !important;
    text-align: left !important;
}

body.tcemg-subpage-active #formulario\\:divConteudo .ui-datatable table {
    border-collapse: collapse !important;
    width: 100% !important;
    font-family: 'Montserrat', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif !important;
}

body.tcemg-subpage-active #formulario\\:divConteudo .ui-datatable:not(.tabelaSaldo) thead th {
    text-align: left !important;
}

body.tcemg-subpage-active #formulario\\:divConteudo .ui-datatable thead th {
    background: #F8FAFC !important;
    background-image: none !important;
    border: 0 !important;
    border-bottom: 1px solid #E5E7EB !important;
    color: #475569 !important;
    font-size: 11px !important;
    font-weight: 700 !important;
    text-transform: uppercase !important;
    letter-spacing: 0.04em !important;
    padding: 10px 12px !important;
    text-shadow: none !important;
}

body.tcemg-subpage-active #formulario\\:divConteudo .ui-datatable tbody td {
    border: 0 !important;
    border-bottom: 1px solid #F1F5F9 !important;
    padding: 9px 12px !important;
    font-size: 12.5px !important;
    color: #1F2937 !important;
    vertical-align: middle !important;
}

body.tcemg-subpage-active #formulario\\:divConteudo .ui-datatable tbody tr:last-child td {
    border-bottom: 0 !important;
}

body.tcemg-subpage-active #formulario\\:divConteudo .ui-datatable tbody tr.ui-datatable-even,
body.tcemg-subpage-active #formulario\\:divConteudo .ui-datatable tbody tr.ui-datatable-odd {
    background: #FFFFFF !important;
    transition: background 0.12s ease !important;
}

body.tcemg-subpage-active #formulario\\:divConteudo .ui-datatable tbody tr.ui-datatable-selectable:hover,
body.tcemg-subpage-active #formulario\\:divConteudo .ui-datatable tbody tr.ui-state-hover {
    background: #F8FAFC !important;
    background-image: none !important;
}

body.tcemg-subpage-active #formulario\\:divConteudo .ui-datatable tbody tr.ui-state-highlight,
body.tcemg-subpage-active #formulario\\:divConteudo .ui-datatable tbody tr.ui-state-highlight td {
    background: #FDF2F2 !important;
    background-image: none !important;
    color: #9A1E1E !important;
    font-weight: 600 !important;
    text-shadow: none !important;
}

body.tcemg-subpage-active #formulario\\:divConteudo .ui-datatable tbody tr.ui-state-highlight td:first-child {
    box-shadow: inset 3px 0 0 #9A1E1E !important;
}

/* Paginador e Diálogos PrimeFaces */
body.tcemg-subpage-active #formulario\\:divConteudo .ui-datatable .ui-paginator {
    display: flex !important;
    align-items: center !important;
    justify-content: center !important;
    gap: 6px !important;
    flex-wrap: wrap !important;
    margin-top: 0 !important;
    background: #F8FAFC !important;
    background-image: none !important;
    border: 0 !important;
    border-top: 1px solid #E5E7EB !important;
    padding: 10px 12px !important;
}

body.tcemg-subpage-active #formulario\\:divConteudo .ui-datatable .ui-paginator .ui-paginator-pages {
    display: inline-flex !important;
    align-items: center !important;
    gap: 4px !important;
    margin: 0 2px !important;
}

body.tcemg-subpage-active #formulario\\:divConteudo .ui-datatable .ui-paginator :is(.ui-paginator-page, .ui-paginator-first, .ui-paginator-prev, .ui-paginator-next, .ui-paginator-last) {
    display: inline-flex !important;
    align-items: center !important;
    justify-content: center !important;
    min-width: 28px !important;
    height: 28px !important;
    margin: 0 !important;
    padding: 0 6px !important;
    float: none !important;
    background: #FFFFFF !important;
    background-image: none !important;
    border: 1px solid #E5E7EB !important;
    border-radius: 6px !important;
    color: #374151 !important;
    font-size: 12px !important;
    font-weight: 600 !important;
    text-shadow: none !important;
}

body.tcemg-subpage-active #formulario\\:divConteudo .ui-datatable .ui-paginator :is(.ui-paginator-first, .ui-paginator-prev, .ui-paginator-next, .ui-paginator-last) {
    width: 28px !important;
    padding: 0 !important;
}

body.tcemg-subpage-active #formulario\\:divConteudo .ui-datatable .ui-paginator :is(.ui-paginator-first, .ui-paginator-prev, .ui-paginator-next, .ui-paginator-last).ui-state-disabled {
    opacity: 0.42 !important;
    cursor: default !important;
}

body.tcemg-subpage-active #formulario\\:divConteudo .ui-datatable .ui-paginator :is(.ui-paginator-first, .ui-paginator-prev, .ui-paginator-next, .ui-paginator-last) .ui-icon {
    float: none !important;
    margin: 0 !important;
    width: auto !important;
    height: auto !important;
    background: none !important;
    background-image: none !important;
    border-radius: 0 !important;
    text-indent: 0 !important;
    font-size: 0 !important;
    overflow: visible !important;
    display: inline-flex !important;
    align-items: center !important;
    justify-content: center !important;
    line-height: 1 !important;
}

body.tcemg-subpage-active #formulario\\:divConteudo .ui-datatable .ui-paginator .ui-icon-seek-first::before { content: '«'; font-size: 14px; font-weight: 700; color: #374151; }
body.tcemg-subpage-active #formulario\\:divConteudo .ui-datatable .ui-paginator .ui-icon-seek-prev::before  { content: '‹'; font-size: 15px; font-weight: 700; color: #374151; }
body.tcemg-subpage-active #formulario\\:divConteudo .ui-datatable .ui-paginator .ui-icon-seek-next::before  { content: '›'; font-size: 15px; font-weight: 700; color: #374151; }
body.tcemg-subpage-active #formulario\\:divConteudo .ui-datatable .ui-paginator .ui-icon-seek-end::before   { content: '»'; font-size: 14px; font-weight: 700; color: #374151; }

body.tcemg-subpage-active #formulario\\:divConteudo .ui-datatable .ui-paginator .ui-paginator-page.ui-state-active {
    background: #9A1E1E !important;
    border-color: #9A1E1E !important;
    color: #FFFFFF !important;
}

body.tcemg-subpage-active #formulario\\:divConteudo .ui-datatable .ui-paginator select.ui-paginator-rpp-options {
    margin: 0 0 0 6px !important;
    height: 28px !important;
    min-height: 28px !important;
    padding: 0 8px !important;
    border: 1px solid #D1D5DB !important;
    border-radius: 6px !important;
    background: #FFFFFF !important;
    color: #374151 !important;
    font-size: 12px !important;
}

/* Diálogos e Modais de Confirmação (.ui-dialog / .ui-confirm-dialog em body ou dentro de #formulario) */
body.tcemg-subpage-active .ui-dialog,
body.tcemg-subpage-active #formulario .ui-dialog {
    background: #FFFFFF !important;
    border: 1px solid #E5E7EB !important;
    border-top: 3.5px solid #9A1E1E !important;
    border-radius: 12px !important;
    box-shadow: 0 20px 48px rgba(15, 23, 42, 0.24) !important;
    overflow: hidden !important;
    padding: 0 !important;
    font-family: 'Montserrat', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif !important;
}

body.tcemg-subpage-active .ui-dialog .ui-dialog-titlebar.ui-widget-header,
body.tcemg-subpage-active #formulario .ui-dialog .ui-dialog-titlebar.ui-widget-header,
body.tcemg-subpage-active .ui-dialog .ui-dialog-titlebar.ui-widget-header.ui-helper-clearfix.ui-corner-top {
    background: #F8FAFC !important;
    background-color: #F8FAFC !important;
    background-image: none !important;
    border: 0 !important;
    border-bottom: 1px solid #E5E7EB !important;
    border-radius: 0 !important;
    color: #111827 !important;
    font-family: 'Montserrat', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif !important;
    font-size: 13.5px !important;
    font-weight: 700 !important;
    height: auto !important;
    min-height: 0 !important;
    line-height: 1.35 !important;
    padding: 11px 16px !important;
    display: flex !important;
    align-items: center !important;
    justify-content: space-between !important;
    gap: 10px !important;
    box-sizing: border-box !important;
}

body.tcemg-subpage-active .ui-dialog .ui-dialog-titlebar .ui-dialog-title {
    color: #111827 !important;
    font-size: 13.5px !important;
    font-weight: 700 !important;
    float: none !important;
    margin: 0 !important;
}

body.tcemg-subpage-active .ui-dialog .ui-dialog-titlebar .ui-dialog-titlebar-close {
    float: none !important;
    position: static !important;
    margin: 0 0 0 auto !important;
    width: 26px !important;
    height: 26px !important;
    border-radius: 6px !important;
    background: transparent !important;
    border: 1px solid transparent !important;
    display: inline-flex !important;
    align-items: center !important;
    justify-content: center !important;
    padding: 0 !important;
}

body.tcemg-subpage-active .ui-dialog .ui-dialog-titlebar .ui-dialog-titlebar-close:hover {
    background: #EEF2F6 !important;
    border-color: #E5E7EB !important;
}

body.tcemg-subpage-active .ui-confirm-dialog .ui-dialog-titlebar:not(:has(.ui-dialog-title:not(:empty))):not(:has(.ui-dialog-titlebar-close)) {
    display: none !important;
}

/* Se a pergunta do confirmDialog está no titlebar e o content não tem mensagem, remove espaço vazio */
body.tcemg-subpage-active .ui-confirm-dialog:has(.ui-confirm-dialog-message:empty) .ui-dialog-titlebar {
    padding: 16px 20px !important;
    background: #FFFFFF !important;
    border-bottom: 0 !important;
    justify-content: center !important;
    text-align: center !important;
}

body.tcemg-subpage-active .ui-confirm-dialog .ui-dialog-content:has(.ui-confirm-dialog-message:empty) {
    display: none !important;
}

/* Mensagens de erro/aviso PrimeFaces (ex.: CEP Inválido) alinhadas ao visual do dashboard */
body.tcemg-subpage-active #formulario\\:divConteudo .ui-messages-error,
body.tcemg-subpage-active #formulario\\:divConteudo .ui-messages-warn,
body.tcemg-subpage-active #formulario\\:divConteudo .ui-messages-info {
    border-radius: 10px !important;
    padding: 10px 14px !important;
    margin: 0 0 14px 0 !important;
    font-family: 'Montserrat', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif !important;
    font-size: 12.5px !important;
}

body.tcemg-subpage-active #formulario\\:divConteudo .ui-messages-error {
    background: #FEF2F2 !important;
    border: 1px solid #FCA5A5 !important;
    color: #991B1B !important;
}

body.tcemg-subpage-active .ui-dialog .ui-dialog-content,
body.tcemg-subpage-active #formulario .ui-dialog .ui-dialog-content {
    background: #FFFFFF !important;
    background-image: none !important;
    color: #1F2937 !important;
    font-family: 'Montserrat', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif !important;
    font-size: 13.5px !important;
    line-height: 1.5 !important;
    padding: 18px 20px !important;
    box-sizing: border-box !important;
}

body.tcemg-subpage-active .ui-dialog .ui-dialog-buttonpane,
body.tcemg-subpage-active #formulario .ui-dialog .ui-dialog-buttonpane {
    background: #F9FAFB !important;
    background-image: none !important;
    border: 0 !important;
    border-top: 1px solid #E5E7EB !important;
    margin: 0 !important;
    padding: 12px 18px !important;
    display: flex !important;
    align-items: center !important;
    justify-content: center !important;
    gap: 10px !important;
}

body.tcemg-subpage-active .ui-dialog button.ui-button:not(.ui-button-icon-only),
body.tcemg-subpage-active #formulario .ui-dialog button.ui-button:not(.ui-button-icon-only),
body.tcemg-subpage-active .ui-confirm-dialog button.ui-button:not(.ui-button-icon-only) {
    background: #9A1E1E !important;
    background-color: #9A1E1E !important;
    background-image: none !important;
    border: 1px solid #9A1E1E !important;
    border-radius: 8px !important;
    color: #FFFFFF !important;
    font-family: 'Montserrat', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif !important;
    font-size: 12.5px !important;
    font-weight: 600 !important;
    min-width: 82px !important;
    min-height: 34px !important;
    padding: 0 16px !important;
    margin: 0 4px !important;
    box-shadow: 0 1px 2px rgba(154, 30, 30, 0.18) !important;
    text-shadow: none !important;
    transition: background 0.15s ease, border-color 0.15s ease !important;
}

body.tcemg-subpage-active .ui-dialog button.ui-button:not(.ui-button-icon-only):hover,
body.tcemg-subpage-active #formulario .ui-dialog button.ui-button:not(.ui-button-icon-only):hover,
body.tcemg-subpage-active .ui-confirm-dialog button.ui-button:not(.ui-button-icon-only):hover {
    background: #7A1515 !important;
    background-color: #7A1515 !important;
    border-color: #7A1515 !important;
    color: #FFFFFF !important;
}

body.tcemg-subpage-active .ui-dialog button.ui-button:not(.ui-button-icon-only) .ui-button-text,
body.tcemg-subpage-active .ui-confirm-dialog button.ui-button:not(.ui-button-icon-only) .ui-button-text {
    color: inherit !important;
    padding: 6px 2px !important;
    text-shadow: none !important;
}

/* Botão secundário (Não / Cancelar) nos modais de confirmação */
body.tcemg-subpage-active .ui-dialog button.ui-button:not(.ui-button-icon-only):not(:first-of-type),
body.tcemg-subpage-active #formulario .ui-dialog button.ui-button:not(.ui-button-icon-only):not(:first-of-type),
body.tcemg-subpage-active .ui-confirm-dialog button.ui-confirmdialog-no,
body.tcemg-subpage-active .ui-confirm-dialog button.ui-button:not(.ui-button-icon-only):not(:first-of-type) {
    background: #FFFFFF !important;
    background-color: #FFFFFF !important;
    border: 1px solid #D1D5DB !important;
    color: #374151 !important;
    box-shadow: 0 1px 2px rgba(15, 23, 42, 0.05) !important;
}

body.tcemg-subpage-active .ui-dialog button.ui-button:not(.ui-button-icon-only):not(:first-of-type):hover,
body.tcemg-subpage-active #formulario .ui-dialog button.ui-button:not(.ui-button-icon-only):not(:first-of-type):hover,
body.tcemg-subpage-active .ui-confirm-dialog button.ui-confirmdialog-no:hover,
body.tcemg-subpage-active .ui-confirm-dialog button.ui-button:not(.ui-button-icon-only):not(:first-of-type):hover {
    background: #F3F4F6 !important;
    background-color: #F3F4F6 !important;
    border-color: #9CA3AF !important;
    color: #111827 !important;
}

/* Ocultação segura da ficha legada: só oculta quando o Perfil Slim estiver efetivamente presente no cabeçalho */
body.tcemg-subpage-active #formulario\\:divCabecalho:has(#${SLIM_ID}) .divPrincipalFicha:not(.tcemg-keep-orig),
body.tcemg-subpage-active #formulario\\:divCabecalho:has(#${SLIM_ID}) fieldset.fieldsetFicha:not(.tcemg-keep-orig) {
    display: none !important;
}

@media (max-width: 720px) {
    body.tcemg-subpage-active #formulario\\:divConteudo .campoFormulario {
        float: none !important;
        width: 100% !important;
        margin-right: 0 !important;
    }

    body.tcemg-subpage-active .page-content {
        width: 100% !important;
        min-width: 0 !important;
        padding: 0 12px 24px 12px !important;
    }

    body.tcemg-subpage-active #formulario\\:divCabecalho .imagemFicha,
    body.tcemg-subpage-active #formulario\\:divCabecalho .dadosFicha {
        float: none !important;
        width: 100% !important;
        max-width: 100% !important;
        margin-right: 0 !important;
    }

    body.tcemg-subpage-active #formulario\\:divCabecalho .dadosFicha table,
    body.tcemg-subpage-active #formulario\\:divCabecalho .dadosFicha td {
        display: block !important;
        width: 100% !important;
        word-break: break-word !important;
    }
}

/* --- Faixa de Perfil Slim (Subpáginas) --- */
#${SLIM_ID} {
    font-family: 'Montserrat', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
    width: 100%;
    max-width: 1260px;
    margin: 8px auto 14px auto;
    padding: 12px 16px;
    background: #FFFFFF;
    border: 1px solid #E5E7EB;
    border-left: 3.5px solid #9A1E1E;
    border-radius: 10px !important;
    box-shadow: 0 1px 2px rgba(15, 23, 42, 0.04), 0 4px 12px rgba(15, 23, 42, 0.03);
    display: flex;
    flex-direction: column;
    align-items: stretch;
    gap: 0;
    box-sizing: border-box;
    color: #111827;
}

#${SLIM_ID} *, #${SLIM_ID} *::before, #${SLIM_ID} *::after {
    box-sizing: border-box;
}

#${SLIM_ID} .tc-slim-left {
    display: flex;
    align-items: center;
    gap: 12px;
    min-width: 0;
    flex: 1 1 300px;
}

#${SLIM_ID} .tc-slim-avatar {
    width: 46px;
    height: 58px;
    border-radius: 9px !important;
    overflow: hidden;
    flex-shrink: 0;
    background: #FDF2F2;
    color: #9A1E1E;
    border: 1px solid #E5E7EB;
    display: flex;
    align-items: center;
    justify-content: center;
    font-weight: 700;
    font-size: 15px;
}

#${SLIM_ID} .tc-slim-avatar img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    object-position: top center;
    display: block;
}

#${SLIM_ID} .tc-slim-avatar.is-m365 {
    width: 48px;
    height: 48px;
    border-radius: 10px !important;
}

#${SLIM_ID} .tc-slim-avatar.is-m365 img {
    object-position: center center;
}

#${SLIM_ID} .tc-slim-info {
    min-width: 0;
}

#${SLIM_ID} .tc-slim-top {
    display: flex;
    align-items: center;
    gap: 8px;
    flex-wrap: wrap;
}

#${SLIM_ID} .tc-slim-name {
    font-size: 14.5px;
    font-weight: 700;
    color: #111827;
    line-height: 1.25;
}

#${SLIM_ID} .tc-slim-mat {
    font-size: 11px;
    font-weight: 600;
    color: #4B5563;
    background: #F6F7F9;
    border: 1px solid #E5E7EB;
    border-radius: 999px !important;
    padding: 2px 8px;
    white-space: nowrap;
}

#${SLIM_ID} .tc-slim-sub {
    margin-top: 3px;
    font-size: 12px;
    color: #6B7280;
    line-height: 1.45;
    word-break: break-word;
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 4px 6px;
}

#${SLIM_ID} .tc-slim-org-link {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    padding: 3px 10px;
    margin: 0 !important;
    border-radius: 999px !important;
    border: 1.5px solid #CBD5E1;
    background: #FFFFFF;
    color: #111827;
    font-family: inherit;
    font-size: 11.8px;
    font-weight: 700;
    line-height: 1.25;
    box-shadow: 0 1px 4px rgba(15, 23, 42, 0.10);
    cursor: pointer;
    transition: border-color 0.15s ease, color 0.15s ease, box-shadow 0.15s ease, transform 0.15s ease;
    text-align: left;
}

#${SLIM_ID} .tc-slim-org-link svg {
    color: #9A1E1E;
    flex-shrink: 0;
}

#${SLIM_ID} .tc-slim-org-link:hover,
#${SLIM_ID} .tc-slim-org-link:focus-visible {
    background: #FFFFFF;
    border-color: #9A1E1E;
    color: #9A1E1E;
    transform: translateY(-1px);
    box-shadow: 0 4px 10px rgba(154, 30, 30, 0.16);
    outline: none;
}

#${SLIM_ID} .tc-slim-actions {
    display: flex;
    align-items: center;
    gap: 8px;
    flex-wrap: wrap;
    flex-shrink: 0;
}

#${SLIM_ID} .tc-slim-btn {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 6px 11px;
    border-radius: 8px !important;
    border: 1px solid #E5E7EB;
    background: #FFFFFF;
    color: #4B5563;
    font-family: inherit;
    font-size: 12px;
    font-weight: 600;
    cursor: pointer;
    transition: background 0.15s ease, border-color 0.15s ease, color 0.15s ease;
}

#${SLIM_ID} .tc-slim-btn:hover {
    background: #F6F7F9;
    border-color: #D1D5DB;
    color: #111827;
}

#${SLIM_ID} .tc-slim-btn.is-home {
    background: #FDF2F2;
    border-color: #F5C2C2;
    color: #9A1E1E;
}

#${SLIM_ID} .tc-slim-btn.is-home:hover {
    background: #9A1E1E;
    border-color: #9A1E1E;
    color: #FFFFFF;
}

#${SLIM_ID} .tc-slim-top-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 14px;
    flex-wrap: wrap;
    width: 100%;
}

#${SLIM_ID} .tc-slim-btn svg {
    transition: transform 0.28s cubic-bezier(0.22, 1, 0.36, 1);
}

#${SLIM_ID} .tc-slim-btn[aria-expanded="true"] svg {
    transform: rotate(180deg);
}

#${SLIM_ID} .tc-details-drawer {
    width: 100%;
    display: grid;
    grid-template-rows: 1fr;
    opacity: 1;
    visibility: visible;
    transition:
        grid-template-rows 0.36s cubic-bezier(0.22, 1, 0.36, 1),
        opacity 0.28s ease 0.04s,
        visibility 0s linear 0s;
}

#${SLIM_ID} .tc-details-drawer.is-collapsed {
    grid-template-rows: 0fr;
    opacity: 0;
    visibility: hidden;
    pointer-events: none;
    transition:
        grid-template-rows 0.3s cubic-bezier(0.4, 0, 0.2, 1),
        opacity 0.2s ease,
        visibility 0s linear 0.3s;
}

#${SLIM_ID} .tc-details-drawer-inner {
    min-height: 0;
    overflow: hidden;
}

#${SLIM_ID} .tc-details-drawer-body {
    margin-top: 12px;
    padding-top: 12px;
    border-top: 1px solid #E5E7EB;
    display: flex;
    flex-direction: column;
    gap: 14px;
    transform: translateY(0);
    transition: transform 0.36s cubic-bezier(0.22, 1, 0.36, 1);
}

#${SLIM_ID} .tc-details-drawer.is-collapsed .tc-details-drawer-body {
    transform: translateY(-10px);
    transition: transform 0.26s cubic-bezier(0.4, 0, 0.2, 1);
}

@media (prefers-reduced-motion: reduce) {
    #${SLIM_ID} .tc-slim-btn svg,
    #${SLIM_ID} .tc-details-drawer,
    #${SLIM_ID} .tc-details-drawer.is-collapsed,
    #${SLIM_ID} .tc-details-drawer-body {
        transition: none !important;
    }
}

#${SLIM_ID} .tc-details-section-title {
    font-size: 11px;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.06em;
    color: #9A1E1E;
    margin-bottom: 8px;
}

#${SLIM_ID} .tc-details-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(195px, 1fr));
    gap: 8px 12px;
}

#${SLIM_ID} .tc-detail-item {
    background: #F9FAFB;
    border: 1px solid #ECEFF3;
    border-radius: 8px !important;
    padding: 8px 11px;
    min-width: 0;
}

#${SLIM_ID} .tc-detail-label {
    font-size: 10px;
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 0.03em;
    color: #6B7280;
    margin-bottom: 2px;
}

#${SLIM_ID} .tc-detail-val {
    font-size: 12.5px;
    font-weight: 600;
    color: #111827;
    word-break: break-word;
    line-height: 1.35;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
}

#${SLIM_ID} .tc-cpf-toggle {
    border: 1px solid #E5E7EB;
    background: #FFFFFF;
    color: #4B5563;
    border-radius: 6px !important;
    width: 24px;
    height: 24px;
    padding: 0;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    flex-shrink: 0;
    transition: border-color 0.15s ease, color 0.15s ease, background 0.15s ease;
}

#${SLIM_ID} .tc-cpf-toggle:hover {
    border-color: #9A1E1E;
    color: #9A1E1E;
    background: #FDF2F2;
}

#${SLIM_ID} .tc-slim-btn[aria-expanded="true"] svg {
    transform: rotate(180deg);
}

#${SLIM_ID} .tc-slim-btn svg {
    transition: transform 0.2s ease;
}

@media (max-width: 640px) {
    #${SLIM_ID} .tc-details-grid {
        grid-template-columns: 1fr;
    }
}

body.tcemg-subpage-active #formulario\\:divCabecalho .tcemg-ficha-hidden,
.tcemg-ficha-hidden {
    display: none !important;
}

@media (max-width: 640px) {
    #${SLIM_ID} {
        padding: 12px;
        gap: 10px;
    }
    #${SLIM_ID} .tc-slim-actions {
        width: 100%;
        padding-top: 8px;
        border-top: 1px solid #F3F4F6;
    }
    #${SLIM_ID} .tc-slim-btn {
        min-height: 34px;
    }
}
`;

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
            style.textContent = `
html {
    height: auto !important;
    min-height: 100%;
}

body.tcemg-login-active {
    min-height: 100vh;
    height: auto !important;
    margin: 0 !important;
    background: #F6F7F9 !important;
    font-family: 'Montserrat', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif !important;
    color: #111827;
    box-sizing: border-box;
    -webkit-font-smoothing: antialiased;
}

body.tcemg-login-active .container {
    width: 100% !important;
    max-width: none !important;
    margin: 0 !important;
    padding: 0 16px !important;
    background: linear-gradient(135deg, #9A1E1E 0%, #7A1515 100%) !important;
    box-sizing: border-box !important;
    box-shadow: 0 4px 16px rgba(15, 23, 42, 0.10) !important;
}

body.tcemg-login-active .cabecalho {
    padding: 22px 0 !important;
    width: 100% !important;
    max-width: 440px !important;
    margin: 0 auto !important;
    display: flex !important;
    justify-content: center !important;
    align-items: center !important;
}

body.tcemg-login-active .cabecalho img.logo {
    display: block !important;
    max-width: min(300px, 82vw) !important;
    height: auto !important;
    margin: 0 auto !important;
    background: #FFFFFF;
    padding: 12px 18px;
    border-radius: 14px !important;
    box-shadow: 0 8px 24px rgba(15, 23, 42, 0.16);
}

body.tcemg-login-active .tcemg-login-browser-note {
    width: 100% !important;
    max-width: 452px !important;
    margin: 18px auto 12px auto !important;
    padding: 0 16px !important;
    text-align: center !important;
    color: #4B5563 !important;
    font-size: 11.5px !important;
    font-weight: 500 !important;
    line-height: 1.5 !important;
    box-sizing: border-box !important;
}

body.tcemg-login-active .box_principal {
    background: transparent !important;
    background-image: none !important;
    width: 100% !important;
    height: auto !important;
    display: block !important;
    padding: 4px 16px 28px 16px !important;
    box-sizing: border-box !important;
}

body.tcemg-login-active .titulo_branco {
    max-width: 420px !important;
    width: 100% !important;
    margin: 0 auto !important;
    padding: 16px 24px !important;
    background: #9A1E1E !important;
    color: #FFFFFF !important;
    font-size: 13px !important;
    font-weight: 700 !important;
    letter-spacing: 0.06em !important;
    text-align: center !important;
    text-transform: uppercase !important;
    border-radius: 14px 14px 0 0 !important;
    box-sizing: border-box !important;
    box-shadow: 0 4px 14px rgba(154, 30, 30, 0.14) !important;
}

body.tcemg-login-active .box_login {
    width: 100% !important;
    max-width: 420px !important;
    display: block !important;
    margin: 0 auto !important;
    padding: 26px 26px 22px 26px !important;
    background: #FFFFFF !important;
    border: 1px solid #E5E7EB !important;
    border-top: none !important;
    border-radius: 0 0 14px 14px !important;
    box-shadow: 0 12px 32px rgba(15, 23, 42, 0.08) !important;
    box-sizing: border-box !important;
}

body.tcemg-login-active #j_spring_security_check label {
    display: block;
    width: 100%;
}

body.tcemg-login-active #j_spring_security_check label.largo {
    display: block !important;
    font-size: 12.5px !important;
    font-weight: 600 !important;
    color: #374151 !important;
    margin-bottom: 6px !important;
    text-align: left !important;
}

body.tcemg-login-active #j_username,
body.tcemg-login-active #j_password {
    box-sizing: border-box !important;
    border: 1.5px solid #CBD5E1 !important;
    border-radius: 9px !important;
    padding: 0 14px !important;
    background: #F9FAFB !important;
    color: #111827 !important;
    box-shadow: none !important;
    transition: border-color 0.15s ease, box-shadow 0.15s ease, background 0.15s ease !important;
    font-family: inherit !important;
}

body.tcemg-login-active #j_username:focus,
body.tcemg-login-active #j_password:focus {
    background: #FFFFFF !important;
    border-color: #9A1E1E !important;
    box-shadow: 0 0 0 3px rgba(154, 30, 30, 0.14) !important;
    outline: none !important;
}

body.tcemg-login-active .btn_entrar {
    display: block !important;
    width: 100% !important;
    margin: 22px 0 0 0 !important;
    padding: 0 16px !important;
    background: #9A1E1E !important;
    background-image: none !important;
    color: #FFFFFF !important;
    border: 0 !important;
    border-radius: 9px !important;
    font-family: inherit !important;
    font-size: 14px !important;
    font-weight: 700 !important;
    letter-spacing: 0.05em !important;
    text-transform: uppercase !important;
    cursor: pointer !important;
    box-shadow: 0 4px 12px rgba(154, 30, 30, 0.22) !important;
    transition: background 0.15s ease, transform 0.1s ease !important;
}

body.tcemg-login-active .btn_entrar:hover,
body.tcemg-login-active .btn_entrar:focus {
    background: #7A1515 !important;
    background-image: none !important;
}

body.tcemg-login-active #formSenha {
    margin-top: 16px !important;
    padding-top: 14px !important;
    border-top: 1px solid #F3F4F6 !important;
    text-align: center !important;
}

body.tcemg-login-active #formSenha a {
    color: #9A1E1E !important;
    font-size: 13px !important;
    font-weight: 600 !important;
    text-decoration: none !important;
}

body.tcemg-login-active #formSenha a:hover {
    text-decoration: underline !important;
}

body.tcemg-login-active .ui-messages-error,
body.tcemg-login-active .ui-messages-warn {
    border-radius: 9px !important;
    font-size: 12.5px !important;
    margin-bottom: 14px !important;
}

body.tcemg-login-active .ui-widget-overlay {
    background: rgba(15, 23, 42, 0.52) !important;
    background-color: rgba(15, 23, 42, 0.52) !important;
    background-image: none !important;
    opacity: 1 !important;
    filter: none !important;
    backdrop-filter: blur(2.5px) !important;
    -webkit-backdrop-filter: blur(2.5px) !important;
}

body.tcemg-login-active .tcemg-login-footer {
    width: 100% !important;
    max-width: 420px !important;
    margin: 14px auto 8px auto !important;
    padding: 0 12px !important;
    text-align: center !important;
    box-sizing: border-box !important;
}

body.tcemg-login-active .tcemg-login-footer a {
    display: inline-flex !important;
    align-items: center !important;
    justify-content: center !important;
    gap: 4px !important;
    font-family: 'Montserrat', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif !important;
    font-size: 11.5px !important;
    font-weight: 500 !important;
    color: #6B7280 !important;
    text-decoration: none !important;
    padding: 4px 8px !important;
    border-radius: 6px !important;
    transition: color 0.15s ease !important;
}

body.tcemg-login-active .tcemg-login-footer a svg {
    width: 11px !important;
    height: 11px !important;
    opacity: 0.72 !important;
    flex-shrink: 0 !important;
}

body.tcemg-login-active .tcemg-login-footer a:hover {
    color: #9A1E1E !important;
    text-decoration: underline !important;
    text-underline-offset: 2px !important;
}

body.tcemg-login-active .tcemg-login-footer a:hover svg {
    opacity: 1 !important;
}

body.tcemg-login-active .tcemg-login-footer a:focus-visible {
    outline: 2px solid #9A1E1E !important;
    outline-offset: 2px !important;
}

body.tcemg-login-active iframe[src*="rodapePadrao"] {
    display: block !important;
    max-width: 100% !important;
    margin: 8px auto 0 auto !important;
}

@media (max-width: 520px) {
    body.tcemg-login-active .cabecalho {
        padding: 18px 0 !important;
    }
    body.tcemg-login-active .tcemg-login-browser-note {
        margin: 14px auto 10px auto !important;
    }
    body.tcemg-login-active .box_login {
        padding: 22px 18px 20px 18px !important;
    }
    body.tcemg-login-active .ui-dialog {
        max-width: calc(100vw - 24px) !important;
        width: calc(100vw - 24px) !important;
        left: 12px !important;
    }
}
`;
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

    /* =========================================================================
       12C. SUBPÁGINA FREQUÊNCIA ANUAL (CALENDÁRIO MODERNO POR MESES E SEMANAS)
       Lê 100% das datas, legendas e cores oficiais da tabela original do SIGESP
    ========================================================================= */

    const FrequenciaAnual = {
        observer: null,
        debounceId: null,
        mostrarTabelaOriginal: false,
        filtroAtivo: 'all',

        MESES_NOMES: [
            'Janeiro',
            'Fevereiro',
            'Março',
            'Abril',
            'Maio',
            'Junho',
            'Julho',
            'Agosto',
            'Setembro',
            'Outubro',
            'Novembro',
            'Dezembro'
        ],

        MESES_ABREV_MAP: {
            jan: 0,
            fev: 1,
            mar: 2,
            abr: 3,
            mai: 4,
            jun: 5,
            jul: 6,
            ago: 7,
            set: 8,
            out: 9,
            nov: 10,
            dez: 11
        },

        // Fallbacks oficiais caso getComputedStyle não esteja disponível (ex.: mocks offline)
        FALLBACK_LEGENDAS: {
            legendaFreqAnualFerias: { label: 'Férias', bg: '#687E99', fg: '#FFFFFF' },
            legendaFreqAnualFeriasPremio: { label: 'Férias Prêmio', bg: '#AC87A8', fg: '#FFFFFF' },
            legendaFreqAnualFeriado: { label: 'Feriado', bg: '#000080', fg: '#FFFFFF' },
            legendaFreqAnualRecesso: { label: 'Recesso', bg: '#0099CC', fg: '#FFFFFF' },
            legendaFreqAnualLicencas: { label: 'Licenças/Afastamentos', bg: '#9F8354', fg: '#FFFFFF' },
            legendaFreqAnualDesligado: {
                label: 'Desligado/Inativo/Falecido',
                bg: '#8C8C8C',
                fg: '#FFFFFF'
            },
            legendaFreqAnualSemVinculo: { label: 'Sem vínculo', bg: '#8C8C8C', fg: '#FFFFFF' }
        },

        ehPagina() {
            return (
                window.location.pathname.includes('pesquisarFrequenciaAnual.jsf') ||
                Boolean(document.querySelector('table.frequenciaAnual'))
            );
        },

        ehCorTransparente(cor) {
            if (!cor) return true;
            const c = String(cor).replace(/\s+/g, '').toLowerCase();
            return (
                c === 'transparent' ||
                c === 'rgba(0,0,0,0)' ||
                c === 'rgb(255,255,255)' ||
                c === '#ffffff' ||
                c === '#fff'
            );
        },

        formatarRotuloClasse(cls) {
            if (FrequenciaAnual.FALLBACK_LEGENDAS[cls]?.label) {
                return FrequenciaAnual.FALLBACK_LEGENDAS[cls].label;
            }
            const limpo = String(cls || '')
                .replace(/^legendaFreqAnual/i, '')
                .replace(/([a-z])([A-Z])/g, '$1 $2')
                .trim();
            return limpo || cls;
        },

        lerCoresElemento(el, clsFallback) {
            let bg = '';
            let fg = '';
            if (el) {
                try {
                    const cs = window.getComputedStyle(el);
                    if (cs && !FrequenciaAnual.ehCorTransparente(cs.backgroundColor)) {
                        bg = cs.backgroundColor;
                        fg = cs.color || '#FFFFFF';
                    }
                } catch (_) {
                    // Ignora erro de estilo computado
                }
            }
            const fb = FrequenciaAnual.FALLBACK_LEGENDAS[clsFallback];
            if (!bg && fb) {
                bg = fb.bg;
                fg = fb.fg;
            }
            if (!bg) {
                bg = '#6B7280';
                fg = '#FFFFFF';
            }
            return { bg, fg };
        },

        detectarAno(doc = document, fallbackAno = new Date().getFullYear()) {
            const conteudo = doc.getElementById('formulario:divConteudo') || doc;
            const inputs = conteudo.querySelectorAll(
                '.ui-autocomplete-input, .ui-autocomplete input[type="hidden"], input[type="text"]'
            );
            for (const inp of inputs) {
                const val = String(inp.value || inp.getAttribute('value') || '').trim();
                if (/^(19|20)\d{2}$/.test(val)) {
                    return Number(val);
                }
            }
            return fallbackAno;
        },

        extrairDados(tabelaEl, legendaContainerEl, doc = document, fallbackAno = new Date().getFullYear()) {
            const ano = FrequenciaAnual.detectarAno(doc, fallbackAno);
            const legendasMap = new Map();

            // 1. Lê todas as legendas oficiais declaradas em #legendaFrequenciaAnual (com cores reais do CSS)
            if (legendaContainerEl) {
                legendaContainerEl.querySelectorAll('span[class]').forEach((span) => {
                    const cls = Array.from(span.classList).find((c) => c && !c.startsWith('ui-'));
                    if (!cls) return;
                    const label = span.textContent.replace(/\s+/g, ' ').trim();
                    const { bg, fg } = FrequenciaAnual.lerCoresElemento(span, cls);
                    legendasMap.set(cls, {
                        key: cls,
                        label: label || FrequenciaAnual.formatarRotuloClasse(cls),
                        bg,
                        fg,
                        count: 0,
                        fromLegend: true
                    });
                });
            }

            // 2. Extrai os 12 meses e todas as células com seus dias, classes, cores e tooltips originais
            const meses = Array.from({ length: 12 }, (_, idx) => ({
                monthIdx: idx,
                nome: FrequenciaAnual.MESES_NOMES[idx],
                dias: new Map(),
                ocorrenciasCount: 0
            }));

            const linhas = tabelaEl.querySelectorAll('tbody tr, tr');
            linhas.forEach((tr) => {
                const mesTd = tr.querySelector('td.colunaMes');
                if (!mesTd) return;

                const abrev = mesTd.textContent
                    .normalize('NFD')
                    .replace(/[\u0300-\u036f]/g, '')
                    .toLowerCase()
                    .trim()
                    .slice(0, 3);
                const monthIdx = FrequenciaAnual.MESES_ABREV_MAP[abrev];
                if (typeof monthIdx !== 'number') return;

                const mesObj = meses[monthIdx];
                const tds = Array.from(tr.querySelectorAll('td')).filter((td) => td !== mesTd);

                tds.forEach((td) => {
                    const pEl = td.querySelector('p');
                    const texto = (pEl ? pEl.textContent : td.textContent || '').trim();
                    if (!/^\d{1,2}$/.test(texto)) return;

                    const dia = Number(texto);
                    if (dia < 1 || dia > 31) return;

                    const classesTd = Array.from(td.classList).filter(
                        (c) => c && c !== 'colunaMes' && !c.startsWith('ui-')
                    );
                    const classesP = pEl
                        ? Array.from(pEl.classList).filter((c) => c && !c.startsWith('ui-'))
                        : [];
                    const clsEvento = classesTd[0] || classesP[0] || '';

                    const titleOrig = (
                        td.getAttribute('title') ||
                        pEl?.getAttribute('title') ||
                        ''
                    ).trim();

                    let bgInline = '';
                    let fgInline = '';
                    if (!clsEvento) {
                        const inlineBg = td.style?.backgroundColor || pEl?.style?.backgroundColor || '';
                        if (inlineBg && !FrequenciaAnual.ehCorTransparente(inlineBg)) {
                            bgInline = inlineBg;
                            fgInline = td.style?.color || pEl?.style?.color || '#FFFFFF';
                        }
                    }

                    let eventKey = clsEvento;
                    if (clsEvento) {
                        if (!legendasMap.has(clsEvento)) {
                            const { bg, fg } = FrequenciaAnual.lerCoresElemento(
                                classesTd[0] ? td : pEl,
                                clsEvento
                            );
                            legendasMap.set(clsEvento, {
                                key: clsEvento,
                                label: FrequenciaAnual.formatarRotuloClasse(clsEvento),
                                bg,
                                fg,
                                count: 0,
                                fromLegend: false
                            });
                        }
                        const leg = legendasMap.get(clsEvento);
                        leg.count++;
                        mesObj.ocorrenciasCount++;
                    } else if (bgInline) {
                        eventKey = `inline_${bgInline.replace(/[^a-z0-9]/gi, '_')}`;
                        if (!legendasMap.has(eventKey)) {
                            legendasMap.set(eventKey, {
                                key: eventKey,
                                label: titleOrig || 'Ocorrência',
                                bg: bgInline,
                                fg: fgInline,
                                count: 0,
                                fromLegend: false
                            });
                        }
                        legendasMap.get(eventKey).count++;
                        mesObj.ocorrenciasCount++;
                    }

                    mesObj.dias.set(dia, {
                        dia,
                        eventKey,
                        titleOrig
                    });
                });
            });

            return {
                ano,
                meses,
                legendas: Array.from(legendasMap.values())
            };
        },

        extrairDadosDeDoc(doc, fallbackAno = new Date().getFullYear()) {
            if (!doc) return null;
            const tabelaEl = doc.querySelector('table.frequenciaAnual');
            if (!tabelaEl) return null;
            const legendaContainerEl = doc.getElementById('legendaFrequenciaAnual');
            return FrequenciaAnual.extrairDados(tabelaEl, legendaContainerEl, doc, fallbackAno);
        },

        serializarParaCache(dados) {
            const dias = [];
            (dados.meses || []).forEach((mes) => {
                mes.dias.forEach((info, dia) => {
                    if (!info.eventKey) return;
                    const item = { m: mes.monthIdx, d: dia, k: info.eventKey };
                    if (info.titleOrig) item.t = info.titleOrig;
                    dias.push(item);
                });
            });
            return {
                ano: dados.ano,
                legendas: (dados.legendas || []).map((l) => ({
                    key: l.key,
                    label: l.label,
                    bg: l.bg,
                    fg: l.fg
                })),
                dias
            };
        },

        encontrarProximoEvento(dados) {
            const agora = FeriasAnual.obterAgora();
            if (!dados || dados.ano !== agora.getFullYear()) return null;

            const anosMap = {
                [dados.ano]: FrequenciaAnual.serializarParaCache(dados)
            };

            // Se o ano seguinte já estiver no cache compartilhado da Home, aproveita para fechar virada de ano (ex.: Recesso 21/12 a 06/01)
            const cacheRaw = Storage.getJson(CONFIG.storageKeys.calendarioAnualCache, null);
            const anoSeg = dados.ano + 1;
            if (cacheRaw?.anos?.[anoSeg]) {
                anosMap[anoSeg] = cacheRaw.anos[anoSeg];
            }

            const grupos = CalendarioHome.agruparEventos(anosMap);
            const proximos = CalendarioHome.selecionarProximos(grupos, agora);
            const destaque = proximos[0];
            if (!destaque) return null;

            return {
                prefixo: destaque.emAndamento ? 'Em andamento hoje:' : 'Próximo evento:',
                label: destaque.label,
                bg: destaque.bg,
                periodoTxt: CalendarioHome.formatarPeriodo(destaque, dados.ano),
                prazoTxt: CalendarioHome.formatarPrazo(destaque)
            };
        },

        injetarEstilos() {
            if (document.getElementById(STYLE_FREQ_ANUAL_ID)) return;
            const style = document.createElement('style');
            style.id = STYLE_FREQ_ANUAL_ID;
            style.textContent = `
#${FREQ_ANUAL_ID} {
    container-type: inline-size;
    container-name: tcemg-cal;
    font-family: 'Montserrat', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
    width: 100%;
    max-width: 1260px;
    margin: 12px auto 22px auto;
    padding: 18px 20px;
    background: #FFFFFF;
    border: 1px solid #E5E7EB;
    border-top: 3px solid #9A1E1E;
    border-radius: 12px !important;
    box-shadow: 0 1px 2px rgba(15, 23, 42, 0.04), 0 6px 18px rgba(15, 23, 42, 0.04);
    color: #111827;
    box-sizing: border-box;
}

#${FREQ_ANUAL_ID} *, #${FREQ_ANUAL_ID} *::before, #${FREQ_ANUAL_ID} *::after {
    box-sizing: border-box;
}

#${FREQ_ANUAL_ID} .tc-cal-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    flex-wrap: wrap;
    padding-bottom: 12px;
    border-bottom: 1px solid #E5E7EB;
    margin-bottom: 14px;
}

#${FREQ_ANUAL_ID} .tc-cal-title-wrap {
    display: flex;
    align-items: center;
    gap: 10px;
    flex-wrap: wrap;
}

#${FREQ_ANUAL_ID} .tc-cal-icon {
    width: 34px;
    height: 34px;
    border-radius: 9px !important;
    background: #FDF2F2;
    color: #9A1E1E;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
}

#${FREQ_ANUAL_ID} .tc-cal-title {
    margin: 0;
    font-size: 16px;
    font-weight: 700;
    color: #111827;
    line-height: 1.25;
}

#${FREQ_ANUAL_ID} .tc-cal-year-box {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 2px 4px 2px 9px;
    border-radius: 9px !important;
    background: #F9FAFB;
    border: 1px solid #E5E7EB;
}

#${FREQ_ANUAL_ID} .tc-cal-year-box.is-empty {
    display: none !important;
}

#${FREQ_ANUAL_ID} .tc-cal-year-label {
    font-size: 11px;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.04em;
    color: #6B7280;
}

body.tcemg-subpage-active #formulario\\:divConteudo #${FREQ_ANUAL_ID} .tc-cal-year-box .ui-autocomplete,
#${FREQ_ANUAL_ID} .tc-cal-year-box .ui-autocomplete {
    position: static !important;
    display: inline-flex !important;
    align-items: stretch !important;
    width: auto !important;
    margin: 0 !important;
    padding: 0 !important;
    vertical-align: middle !important;
}

body.tcemg-subpage-active #formulario\\:divConteudo #${FREQ_ANUAL_ID} .tc-cal-year-box .ui-autocomplete .ui-autocomplete-input,
body.tcemg-subpage-active #${FREQ_ANUAL_ID} .tc-cal-year-box .ui-autocomplete .ui-autocomplete-input {
    width: 68px !important;
    height: 30px !important;
    min-height: 30px !important;
    padding: 0 8px !important;
    margin: 0 !important;
    font-family: inherit !important;
    font-size: 13px !important;
    font-weight: 700 !important;
    color: #111827 !important;
    background: #FFFFFF !important;
    border: 1px solid #CBD5E1 !important;
    border-right: 0 !important;
    border-radius: 7px 0 0 7px !important;
    box-shadow: none !important;
    text-align: center !important;
}

#${FREQ_ANUAL_ID} .tc-cal-year-box .ui-autocomplete-input:focus {
    border-color: #9A1E1E !important;
    outline: none !important;
}

body.tcemg-subpage-active #formulario\\:divConteudo #${FREQ_ANUAL_ID} .tc-cal-year-box .ui-autocomplete button.ui-button,
#${FREQ_ANUAL_ID} .tc-cal-year-box .ui-autocomplete button.ui-button {
    position: relative !important;
    right: auto !important;
    top: auto !important;
    transform: none !important;
    height: 30px !important;
    min-height: 30px !important;
    width: 28px !important;
    min-width: 28px !important;
    margin: 0 !important;
    padding: 0 !important;
    background: #FFFFFF !important;
    background-image: none !important;
    border: 1px solid #CBD5E1 !important;
    border-radius: 0 7px 7px 0 !important;
    box-shadow: none !important;
    display: inline-flex !important;
    align-items: center !important;
    justify-content: center !important;
    cursor: pointer !important;
}

body.tcemg-subpage-active #formulario\\:divConteudo #${FREQ_ANUAL_ID} .tc-cal-year-box .ui-autocomplete button.ui-button:hover,
#${FREQ_ANUAL_ID} .tc-cal-year-box .ui-autocomplete button.ui-button:hover {
    background: #FDF2F2 !important;
    border-color: #9A1E1E !important;
}

#${FREQ_ANUAL_ID} .tc-cal-loading {
    display: none;
    align-items: center;
    gap: 6px;
    font-size: 11.5px;
    font-weight: 600;
    color: #9A1E1E;
}

#${FREQ_ANUAL_ID}.is-loading .tc-cal-loading {
    display: inline-flex;
}

#${FREQ_ANUAL_ID}.is-loading #tc-cal-body {
    opacity: 0.55;
    pointer-events: none;
}

#${FREQ_ANUAL_ID} .tc-cal-toggle-btn svg {
    transition: transform 0.2s ease;
}

#${FREQ_ANUAL_ID} .tc-cal-toggle-btn[aria-expanded="true"] svg {
    transform: rotate(180deg);
}

#${FREQ_ANUAL_ID} .tc-cal-next-chip {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 4px 10px;
    border-radius: 999px !important;
    background: #F1F5F9;
    border: 1px solid #CBD5E1;
    color: #334155;
    font-size: 11.5px;
    font-weight: 600;
}

#${FREQ_ANUAL_ID} .tc-cal-next-dot {
    width: 8px;
    height: 8px;
    border-radius: 50% !important;
    flex-shrink: 0;
}

#${FREQ_ANUAL_ID} .tc-cal-toggle-btn {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 6px 11px;
    margin: 0 !important;
    border-radius: 8px !important;
    border: 1px solid #E5E7EB;
    background: #FFFFFF;
    color: #4B5563;
    font-family: inherit;
    font-size: 12px;
    font-weight: 600;
    cursor: pointer;
    transition: background 0.15s ease, border-color 0.15s ease, color 0.15s ease;
}

#${FREQ_ANUAL_ID} .tc-cal-toggle-btn:hover {
    background: #F6F7F9;
    border-color: #CBD5E1;
    color: #111827;
}

#${FREQ_ANUAL_ID} .tc-cal-legend {
    display: flex;
    flex-wrap: wrap;
    gap: 7px;
    margin-bottom: 16px;
}

#${FREQ_ANUAL_ID} .tc-cal-chip {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 4px 10px;
    margin: 0 !important;
    border-radius: 999px !important;
    border: 1px solid #E5E7EB;
    background: #F9FAFB;
    color: #374151;
    font-family: inherit;
    font-size: 11.5px;
    font-weight: 600;
    cursor: pointer;
    transition: border-color 0.15s ease, background 0.15s ease, color 0.15s ease, box-shadow 0.15s ease;
}

#${FREQ_ANUAL_ID} .tc-cal-chip:hover {
    border-color: #CBD5E1;
    background: #FFFFFF;
}

#${FREQ_ANUAL_ID} .tc-cal-chip.is-active {
    background: #FFFFFF;
    border-color: #9A1E1E;
    color: #9A1E1E;
    box-shadow: 0 0 0 1px #9A1E1E;
}

#${FREQ_ANUAL_ID} .tc-cal-swatch {
    width: 10px;
    height: 10px;
    border-radius: 3px !important;
    flex-shrink: 0;
    border: 1px solid rgba(15, 23, 42, 0.14);
}

#${FREQ_ANUAL_ID} .tc-cal-count {
    font-size: 10.5px;
    font-weight: 700;
    color: #6B7280;
    font-variant-numeric: tabular-nums;
}

#${FREQ_ANUAL_ID} .tc-cal-grid {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 14px;
}

#${FREQ_ANUAL_ID} .tc-cal-month {
    background: #FFFFFF;
    border: 1px solid #E5E7EB;
    border-radius: 10px !important;
    padding: 11px 12px;
    display: flex;
    flex-direction: column;
}

#${FREQ_ANUAL_ID} .tc-cal-month.is-current-month {
    border-color: #F5C2C2;
    box-shadow: 0 2px 10px rgba(154, 30, 30, 0.07);
}

#${FREQ_ANUAL_ID} .tc-cal-month-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 6px;
    padding-bottom: 7px;
    margin-bottom: 7px;
    border-bottom: 1px solid #F3F4F6;
}

#${FREQ_ANUAL_ID} .tc-cal-month-name {
    font-size: 13px;
    font-weight: 700;
    color: #111827;
}

#${FREQ_ANUAL_ID} .tc-cal-month.is-current-month .tc-cal-month-name {
    color: #9A1E1E;
}

#${FREQ_ANUAL_ID} .tc-cal-month-meta {
    font-size: 10.5px;
    font-weight: 600;
    color: #6B7280;
}

#${FREQ_ANUAL_ID} .tc-cal-dow-row,
#${FREQ_ANUAL_ID} .tc-cal-days {
    display: grid;
    grid-template-columns: repeat(7, minmax(0, 1fr));
    gap: 3px;
    text-align: center;
}

#${FREQ_ANUAL_ID} .tc-cal-dow {
    font-size: 10px;
    font-weight: 700;
    color: #6B7280;
    padding-bottom: 4px;
}

#${FREQ_ANUAL_ID} .tc-cal-dow.is-wk {
    color: #64748B;
}

#${FREQ_ANUAL_ID} .tc-cal-day {
    height: 26px;
    border-radius: 6px !important;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 11.5px;
    font-weight: 600;
    color: #1F2937;
    font-variant-numeric: tabular-nums;
    position: relative;
    transition: opacity 0.15s ease, transform 0.1s ease;
    user-select: none;
}

#${FREQ_ANUAL_ID} .tc-cal-day.is-empty {
    pointer-events: none;
}

/* Fins de semana em Slate Neutro */
#${FREQ_ANUAL_ID} .tc-cal-day.is-wk {
    background: #EEF2F6;
    color: #475569;
}

#${FREQ_ANUAL_ID} .tc-cal-day.has-event {
    font-weight: 700;
    cursor: default;
}

/* Micro-indicador de fim de semana quando um feriado/recesso cai no sábado ou domingo */
#${FREQ_ANUAL_ID} .tc-cal-day.has-event.is-wk::after {
    content: '';
    position: absolute;
    top: 2px;
    right: 2px;
    width: 4px;
    height: 4px;
    border-radius: 50% !important;
    background: rgba(255, 255, 255, 0.85);
}

#${FREQ_ANUAL_ID} .tc-cal-day.is-today {
    box-shadow: inset 0 0 0 2px #9A1E1E;
    font-weight: 800;
}

#${FREQ_ANUAL_ID} .tc-cal-day.is-dim {
    opacity: 0.18;
}

@container tcemg-cal (max-width: 1020px) {
    #${FREQ_ANUAL_ID} .tc-cal-grid {
        grid-template-columns: repeat(3, minmax(0, 1fr));
    }
}

@container tcemg-cal (max-width: 760px) {
    #${FREQ_ANUAL_ID} .tc-cal-grid {
        grid-template-columns: repeat(2, minmax(0, 1fr));
    }
}

@container tcemg-cal (max-width: 480px) {
    #${FREQ_ANUAL_ID} {
        padding: 14px;
    }
    #${FREQ_ANUAL_ID} .tc-cal-grid {
        grid-template-columns: 1fr;
    }
}

/* Anti-flash contínuo durante atualizações AJAX PrimeFaces (troca de ano) */
html.tcemg-freq-anual-page:not(.tcemg-freq-show-orig) table.frequenciaAnual,
html.tcemg-freq-anual-page:not(.tcemg-freq-show-orig) #legendaFrequenciaAnual,
html.tcemg-freq-anual-page:not(.tcemg-freq-show-orig) .ui-panel:has(#legendaFrequenciaAnual) {
    display: none !important;
}
`;
            document.head.appendChild(style);
        },

        renderizar(rootCal, dados, tabelaEl, legendaPanelEl) {
            const agora = new Date();
            const ehAnoAtual = dados.ano === agora.getFullYear();
            const mesHoje = agora.getMonth();
            const diaHoje = agora.getDate();

            const legendasByKey = new Map(dados.legendas.map((l) => [l.key, l]));
            const proximo = FrequenciaAnual.encontrarProximoEvento(dados);

            const filtro = FrequenciaAnual.filtroAtivo;
            const dows = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'];
            const diasSemanaNome = [
                'Domingo',
                'Segunda',
                'Terça',
                'Quarta',
                'Quinta',
                'Sexta',
                'Sábado'
            ];

            // Conta total de sábados e domingos no ano para o chip de Fim de semana
            let totalFds = 0;
            for (let m = 0; m < 12; m++) {
                const totalDias = new Date(dados.ano, m + 1, 0).getDate();
                for (let d = 1; d <= totalDias; d++) {
                    const dw = new Date(dados.ano, m, d).getDay();
                    if (dw === 0 || dw === 6) totalFds++;
                }
            }

            const legendaChipsHtml = [
                `<button type="button" class="tc-cal-chip ${filtro === 'all' ? 'is-active' : ''}" data-tc-cal-filter="all">Todos</button>`,
                ...dados.legendas.map(
                    (leg) => `
                        <button type="button" class="tc-cal-chip ${filtro === leg.key ? 'is-active' : ''}" data-tc-cal-filter="${Utils.escapeHtml(leg.key)}" title="Filtrar por ${Utils.escapeHtml(leg.label)}">
                            <span class="tc-cal-swatch" style="background:${Utils.escapeHtml(leg.bg)};"></span>
                            <span>${Utils.escapeHtml(leg.label)}</span>
                            ${leg.count > 0 ? `<span class="tc-cal-count">(${leg.count})</span>` : ''}
                        </button>
                    `
                ),
                `<button type="button" class="tc-cal-chip ${filtro === '__wk__' ? 'is-active' : ''}" data-tc-cal-filter="__wk__" title="Destacar sábados e domingos">
                    <span class="tc-cal-swatch" style="background:var(--tc-wk-bg, #EEF2F6);border-color:var(--tc-border-strong, #94A3B8);"></span>
                    <span>Fim de semana</span>
                    <span class="tc-cal-count">(${totalFds})</span>
                </button>`
            ].join('');

            const mesesHtml = dados.meses
                .map((mes) => {
                    const firstDow = new Date(dados.ano, mes.monthIdx, 1).getDay();
                    const totalDias = new Date(dados.ano, mes.monthIdx + 1, 0).getDate();
                    const ehMesAtual = ehAnoAtual && mes.monthIdx === mesHoje;

                    const celulas = [];
                    for (let i = 0; i < firstDow; i++) {
                        celulas.push('<div class="tc-cal-day is-empty" aria-hidden="true"></div>');
                    }

                    for (let d = 1; d <= totalDias; d++) {
                        const dow = (firstDow + d - 1) % 7;
                        const isWk = dow === 0 || dow === 6;
                        const ehHoje = ehMesAtual && d === diaHoje;
                        const info = mes.dias.get(d);
                        const evKey = info?.eventKey || '';
                        const leg = evKey ? legendasByKey.get(evKey) : null;

                        let isDim = false;
                        if (filtro === '__wk__') {
                            isDim = !isWk;
                        } else if (filtro !== 'all') {
                            isDim = evKey !== filtro;
                        }

                        const classes = [
                            'tc-cal-day',
                            isWk ? 'is-wk' : '',
                            leg ? 'has-event' : '',
                            ehHoje ? 'is-today' : '',
                            isDim ? 'is-dim' : ''
                        ]
                            .filter(Boolean)
                            .join(' ');

                        const styleAttr = leg
                            ? ` style="background:${Utils.escapeHtml(leg.bg)};color:${Utils.escapeHtml(leg.fg)};"`
                            : '';

                        const dataStr = `${Utils.pad(d)}/${Utils.pad(mes.monthIdx + 1)}/${dados.ano}`;
                        const partesTitle = [`${dataStr} (${diasSemanaNome[dow]})`];
                        if (ehHoje) partesTitle.push('Hoje');
                        if (leg) partesTitle.push(leg.label);
                        else if (isWk) partesTitle.push('Fim de semana');
                        if (info?.titleOrig && info.titleOrig !== leg?.label) {
                            partesTitle.push(info.titleOrig);
                        }

                        celulas.push(
                            `<div class="${classes}"${styleAttr} title="${Utils.escapeHtml(partesTitle.join(' · '))}">${d}</div>`
                        );
                    }

                    const metaTxt =
                        mes.ocorrenciasCount > 0
                            ? `${mes.ocorrenciasCount} ${mes.ocorrenciasCount === 1 ? 'dia' : 'dias'}`
                            : '';

                    return `
                        <article class="tc-cal-month ${ehMesAtual ? 'is-current-month' : ''}" aria-label="${mes.nome} de ${dados.ano}">
                            <div class="tc-cal-month-head">
                                <span class="tc-cal-month-name">${mes.nome}</span>
                                ${metaTxt ? `<span class="tc-cal-month-meta">${metaTxt}</span>` : ''}
                            </div>
                            <div class="tc-cal-dow-row" aria-hidden="true">
                                ${dows
                                    .map(
                                        (l, idx) =>
                                            `<div class="tc-cal-dow ${idx === 0 || idx === 6 ? 'is-wk' : ''}">${l}</div>`
                                    )
                                    .join('')}
                            </div>
                            <div class="tc-cal-days">${celulas.join('')}</div>
                        </article>
                    `;
                })
                .join('');

            const titleEl = rootCal.querySelector('#tc-cal-title');
            if (titleEl) {
                titleEl.textContent = rootCal.querySelector('#tc-cal-year-slot .ui-autocomplete')
                    ? 'Frequência Anual'
                    : `Frequência Anual · ${dados.ano}`;
            }

            const nextSlotEl = rootCal.querySelector('#tc-cal-next-slot');
            if (nextSlotEl) {
                const prazoSufixo =
                    proximo && !(proximo.prazoTxt === 'hoje' && /hoje/i.test(proximo.prefixo))
                        ? ` (${Utils.escapeHtml(proximo.prazoTxt)})`
                        : '';
                nextSlotEl.innerHTML = proximo
                    ? `<span class="tc-cal-next-chip"><span class="tc-cal-next-dot" style="background:${Utils.escapeHtml(proximo.bg)};"></span>${Utils.escapeHtml(proximo.prefixo)} <strong>${Utils.escapeHtml(proximo.label)}</strong> ${Utils.escapeHtml(proximo.periodoTxt)}${prazoSufixo}</span>`
                    : '';
            }

            const btnToggleOrig = rootCal.querySelector('#tc-cal-toggle-orig');
            if (btnToggleOrig) {
                btnToggleOrig.setAttribute(
                    'aria-expanded',
                    String(FrequenciaAnual.mostrarTabelaOriginal)
                );
                btnToggleOrig.innerHTML = `${Icons.chevronDown} ${
                    FrequenciaAnual.mostrarTabelaOriginal
                        ? 'Ocultar tabela original'
                        : 'Ver tabela original'
                }`;
            }

            const bodyEl = rootCal.querySelector('#tc-cal-body');
            if (bodyEl) {
                bodyEl.innerHTML = `
                    <div class="tc-cal-legend" role="group" aria-label="Filtrar calendário por legenda">
                        ${legendaChipsHtml}
                    </div>
                    <div class="tc-cal-grid">${mesesHtml}</div>
                `;
            }

            const ocultarOrig = !FrequenciaAnual.mostrarTabelaOriginal;
            if (document.documentElement) {
                document.documentElement.classList.add('tcemg-freq-anual-page');
                document.documentElement.classList.toggle('tcemg-freq-show-orig', !ocultarOrig);
            }
            tabelaEl.classList.toggle('tcemg-ficha-hidden', ocultarOrig);
            if (legendaPanelEl) {
                legendaPanelEl.classList.toggle('tcemg-ficha-hidden', ocultarOrig);
            }
        },

        integrarSeletorAno(rootCal, anoAtual) {
            const slot = rootCal.querySelector('#tc-cal-year-slot');
            if (!slot) return;

            // Se já realocamos o ui-autocomplete neste rootCal, não duplicar
            if (slot.querySelector('.ui-autocomplete')) {
                slot.classList.remove('is-empty');
                return;
            }

            const conteudo = document.getElementById('formulario:divConteudo') || document;
            const autoEl = conteudo.querySelector('.ui-autocomplete');
            if (!autoEl) return;

            const fieldsetPesquisa = autoEl.closest('fieldset');
            const panelOpcoes =
                document.getElementById('formulario:panelOpcoes') ||
                conteudo.querySelector('.botoes_acao');
            const btnGerar = panelOpcoes?.querySelector('button[type="submit"], button') || null;

            slot.innerHTML = '<span class="tc-cal-year-label">Ano</span>';
            slot.appendChild(autoEl);
            slot.classList.remove('is-empty');

            // Oculta visualmente o fieldset Pesquisa, botão Gerar e quebras extras (sem remover do DOM)
            if (fieldsetPesquisa) fieldsetPesquisa.classList.add('tcemg-ficha-hidden');
            if (panelOpcoes && btnGerar) panelOpcoes.classList.add('tcemg-ficha-hidden');
            const divPrincipal = fieldsetPesquisa?.parentElement || panelOpcoes?.parentElement;
            if (divPrincipal) {
                Array.from(divPrincipal.children).forEach((child) => {
                    if (child.tagName === 'BR' || child.classList.contains('divSeparador')) {
                        child.classList.add('tcemg-ficha-hidden');
                    }
                });
            }

            if (!btnGerar || autoEl.dataset.tcAutoSubmitBound === '1') return;
            autoEl.dataset.tcAutoSubmitBound = '1';

            const textInput = autoEl.querySelector('.ui-autocomplete-input, input[type="text"]');
            const hiddenInput = autoEl.querySelector('input[type="hidden"]');
            const panelId = autoEl.id ? `${autoEl.id}_panel` : '';
            const anoBase = String(anoAtual);
            let submetendo = false;

            const dispararGerarSeMudou = () => {
                if (submetendo) return;
                const txtVal = String(textInput?.value || '').trim();
                const hidVal = String(hiddenInput?.value || '').trim();
                const novoAno = /^(19|20)\d{2}$/.test(txtVal)
                    ? txtVal
                    : /^(19|20)\d{2}$/.test(hidVal)
                    ? hidVal
                    : '';

                if (!novoAno || novoAno === anoBase) return;
                if (hiddenInput && hiddenInput.value !== novoAno) {
                    hiddenInput.value = novoAno;
                }
                if (textInput && textInput.value !== novoAno) {
                    textInput.value = novoAno;
                }

                submetendo = true;
                rootCal.classList.add('is-loading');
                const loadEl = rootCal.querySelector('#tc-cal-loading');
                if (loadEl) loadEl.textContent = `Carregando ${novoAno}...`;
                btnGerar.click();
            };

            const agendarVerificacao = () => {
                setTimeout(dispararGerarSeMudou, 90);
                setTimeout(dispararGerarSeMudou, 220);
            };

            // Seleção via clique em item do painel suspenso do PrimeFaces ui-autocomplete
            document.addEventListener('click', (event) => {
                const item = event.target.closest('.ui-autocomplete-item');
                if (!item) return;
                if (panelId) {
                    const panel = item.closest('.ui-autocomplete-panel');
                    if (panel && panel.id && panel.id !== panelId) return;
                }
                agendarVerificacao();
            });

            if (textInput) {
                textInput.addEventListener('change', agendarVerificacao);
                textInput.addEventListener('keydown', (event) => {
                    if (event.key === 'Enter') {
                        event.preventDefault();
                        agendarVerificacao();
                    }
                });
            }
        },

        montar() {
            const tabelaEl = document.querySelector('table.frequenciaAnual');
            if (!tabelaEl) return;

            const legendaContainerEl = document.getElementById('legendaFrequenciaAnual');
            const legendaPanelEl = legendaContainerEl?.closest('.ui-panel') || legendaContainerEl;

            // Garante visibilidade momentânea apenas se precisarmos ler getComputedStyle real
            const estavaOculta = tabelaEl.classList.contains('tcemg-ficha-hidden');
            if (estavaOculta) {
                tabelaEl.classList.remove('tcemg-ficha-hidden');
                if (legendaPanelEl) legendaPanelEl.classList.remove('tcemg-ficha-hidden');
            }

            const dados = FrequenciaAnual.extrairDados(tabelaEl, legendaContainerEl);
            CalendarioHome.atualizarCacheAno(dados);
            FrequenciaAnual.injetarEstilos();

            // Se o filtro ativo não existir no novo ano carregado, volta para 'all'
            if (
                FrequenciaAnual.filtroAtivo !== 'all' &&
                FrequenciaAnual.filtroAtivo !== '__wk__' &&
                !dados.legendas.some((l) => l.key === FrequenciaAnual.filtroAtivo)
            ) {
                FrequenciaAnual.filtroAtivo = 'all';
            }

            // Insere nosso painel DEPOIS da tabela + legenda originais, para que "Ver tabela original" a exiba ACIMA
            const ancora = legendaPanelEl || tabelaEl;
            let rootCal = document.getElementById(FREQ_ANUAL_ID);
            if (!rootCal) {
                rootCal = document.createElement('section');
                rootCal.id = FREQ_ANUAL_ID;
                rootCal.setAttribute('aria-label', 'Calendário de Frequência Anual');
                rootCal.innerHTML = `
                    <div class="tc-cal-head">
                        <div class="tc-cal-title-wrap">
                            <span class="tc-cal-icon">${Icons.calendar}</span>
                            <h2 class="tc-cal-title" id="tc-cal-title">Frequência Anual</h2>
                            <div class="tc-cal-year-box is-empty" id="tc-cal-year-slot"></div>
                            <span class="tc-cal-loading" id="tc-cal-loading">Carregando...</span>
                            <span id="tc-cal-next-slot"></span>
                        </div>
                        <button type="button" class="tc-cal-toggle-btn" id="tc-cal-toggle-orig" data-tc-cal-toggle-orig aria-expanded="false">
                            ${Icons.chevronDown} Ver tabela original
                        </button>
                    </div>
                    <div id="tc-cal-body"></div>
                `;
                ancora.after(rootCal);
            } else if (ancora.nextElementSibling !== rootCal) {
                ancora.after(rootCal);
            }

            FrequenciaAnual.integrarSeletorAno(rootCal, dados.ano);

            rootCal.onclick = (event) => {
                const chip = event.target.closest('[data-tc-cal-filter]');
                if (chip) {
                    const novoFiltro = chip.getAttribute('data-tc-cal-filter') || 'all';
                    FrequenciaAnual.filtroAtivo =
                        FrequenciaAnual.filtroAtivo === novoFiltro && novoFiltro !== 'all'
                            ? 'all'
                            : novoFiltro;
                    FrequenciaAnual.renderizar(rootCal, dados, tabelaEl, legendaPanelEl);
                    return;
                }
                if (event.target.closest('[data-tc-cal-toggle-orig]')) {
                    FrequenciaAnual.mostrarTabelaOriginal = !FrequenciaAnual.mostrarTabelaOriginal;
                    FrequenciaAnual.renderizar(rootCal, dados, tabelaEl, legendaPanelEl);
                    if (FrequenciaAnual.mostrarTabelaOriginal) {
                        tabelaEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
                    }
                }
            };

            FrequenciaAnual.renderizar(rootCal, dados, tabelaEl, legendaPanelEl);
        },

        iniciarSeAplicavel() {
            if (!FrequenciaAnual.ehPagina()) return;
            FrequenciaAnual.montar();

            // Re-renderiza automaticamente se o servidor trocar o ano e clicar em "Gerar" via AJAX PrimeFaces
            const alvo =
                document.querySelector('.page-content') ||
                document.getElementById('formulario:divConteudo') ||
                document.getElementById('formulario');
            if (!alvo || FrequenciaAnual.observer) return;

            FrequenciaAnual.observer = new MutationObserver((mutations) => {
                const relevante = mutations.some((m) => {
                    const t = m.target;
                    if (t && t.closest && t.closest(`#${FREQ_ANUAL_ID}`)) return false;
                    return true;
                });
                if (!relevante) return;

                if (FrequenciaAnual.debounceId) {
                    cancelAnimationFrame(FrequenciaAnual.debounceId);
                }
                FrequenciaAnual.debounceId = requestAnimationFrame(() => {
                    const tab = document.querySelector('table.frequenciaAnual');
                    const cal = document.getElementById(FREQ_ANUAL_ID);
                    if (tab && (!cal || !tab.dataset.tcCalBound)) {
                        tab.dataset.tcCalBound = '1';
                        FrequenciaAnual.montar();
                    }
                });
            });

            const tabInicial = document.querySelector('table.frequenciaAnual');
            if (tabInicial) tabInicial.dataset.tcCalBound = '1';

            FrequenciaAnual.observer.observe(alvo, {
                childList: true,
                subtree: true
            });
        }
    };

    /* =========================================================================
       12D. CURRICULUM VITAE UNIFICADO (ESTILO LINKEDIN / LATTES — PROPOSTA A)
       Consolida as 6 subtelas (pesquisarCurriculum*.jsf) em uma página única
       com adição/edição em modal iframe estilizado e exclusão via AJAX oficial
    ========================================================================= */

    const CurriculumVitae = {
        inicializado: false,
        mostrarMenuOriginal: false,
        expandirTreinamentos: false,
        _promessaCarregamento: null,
        _themeObserver: null,
        _modalSeq: 0,
        estado: {
            experiencia: { loading: true, error: null, itens: [] },
            instrucao: { loading: true, error: null, itens: [] },
            treinamentos: { loading: true, error: null, itens: [] },
            conhecimentos: { loading: true, error: null, itens: [] },
            publicacoes: { loading: true, error: null, itens: [] },
            interesses: { loading: true, error: null, itens: [] }
        },
        modal: {
            aberto: false,
            secaoKey: null,
            modo: null, // 'inserir' | 'editar'
            fase: 'idle', // 'idle' | 'loading' | 'form'
            item: null,
            seq: 0,
            tentouCliqueInterno: false,
            timeoutId: null
        },
        confirmacao: {
            secaoKey: null,
            item: null,
            excluindo: false
        },

        SECOES: [
            {
                key: 'experiencia',
                titulo: 'Experiência Profissional',
                rotuloCurto: 'Experiência',
                rotulosSubmenu: ['Experiência Profissional', 'Experiencia Profissional'],
                url: URLS.cvExperiencia,
                icone: 'briefcase',
                vazioTitulo: 'Nenhuma experiência profissional cadastrada',
                vazioDesc: 'Registre sua trajetória no TCE-MG e experiências anteriores relevantes.'
            },
            {
                key: 'instrucao',
                titulo: 'Formação Acadêmica',
                rotuloCurto: 'Formação',
                rotulosSubmenu: ['Grau de Instrução', 'Grau de Instrucao'],
                url: URLS.cvInstrucao,
                icone: 'graduationCap',
                vazioTitulo: 'Nenhuma formação acadêmica cadastrada',
                vazioDesc: 'Adicione graduações, especializações, mestrados ou doutorados.'
            },
            {
                key: 'treinamentos',
                titulo: 'Treinamentos e Capacitações',
                rotuloCurto: 'Treinamentos',
                rotulosSubmenu: ['Treinamentos', 'Treinamento'],
                url: URLS.cvTreinamentos,
                icone: 'bookOpen',
                vazioTitulo: 'Nenhum treinamento cadastrado',
                vazioDesc: 'Inclua cursos, seminários e capacitações concluídas com carga horária.'
            },
            {
                key: 'conhecimentos',
                titulo: 'Conhecimentos e Competências',
                rotuloCurto: 'Conhecimentos',
                rotulosSubmenu: ['Conhecimentos', 'Conhecimento'],
                url: URLS.cvConhecimentos,
                icone: 'zap',
                vazioTitulo: 'Nenhum conhecimento cadastrado',
                vazioDesc: 'Destaque idiomas, ferramentas e competências técnicas para o Banco de Talentos.'
            },
            {
                key: 'publicacoes',
                titulo: 'Trabalhos Publicados',
                rotuloCurto: 'Publicações',
                rotulosSubmenu: ['Trabalhos Publicados', 'Trabalho Publicado'],
                url: URLS.cvPublicacoes,
                icone: 'fileText',
                vazioTitulo: 'Nenhum trabalho publicado',
                vazioDesc: 'Cadastre artigos, livros, capítulos ou estudos técnicos publicados.'
            },
            {
                key: 'interesses',
                titulo: 'Interesses Profissionais',
                rotuloCurto: 'Interesses',
                rotulosSubmenu: ['Interesses', 'Interesse'],
                url: URLS.cvInteresses,
                icone: 'compass',
                vazioTitulo: 'Nenhum interesse cadastrado ainda',
                vazioDesc: 'Indique áreas ou unidades do TCE-MG onde tem interesse em atuar no Banco de Talentos.'
            }
        ],

        obterSecao(key) {
            return CurriculumVitae.SECOES.find((s) => s.key === key) || null;
        },

        ehPaginaCurriculum() {
            if (window !== window.top) return false;
            if (document.body?.dataset?.tcemgMode === 'curriculum') return true;
            const path = window.location.pathname || '';
            if (!/paginaListarMenu\.jsf/i.test(path)) return false;

            const form = document.getElementById('formulario');
            if (!form) return false;

            const linksTexto = Array.from(form.querySelectorAll('a')).map((a) =>
                PortalClient._normalizarTexto(a.textContent)
            );
            // Evita ativar na visão pai "Dados Cadastrais" (que lista Ficha Cadastral / Serviço Médico)
            if (
                linksTexto.some((t) => t === 'ficha cadastral' || t === 'servico medico')
            ) {
                return false;
            }

            const alvos = [
                'conhecimentos',
                'experiencia profissional',
                'grau de instrucao',
                'interesses',
                'trabalhos publicados',
                'treinamentos'
            ];
            const encontrados = alvos.filter((alvo) => linksTexto.includes(alvo));
            return encontrados.length >= 3;
        },

        injetarEstilos() {
            if (document.getElementById(STYLE_CV_ID)) return;
            const style = document.createElement('style');
            style.id = STYLE_CV_ID;
            style.textContent = `
/* --- Curriculum Vitae Unificado (Estilo LinkedIn / Lattes · Proposta A) --- */
/* Nota: esta folha é injetada em template literal JS; seletores com ":" no ID devem usar "\\:" */
body.tcemg-cv-active #formulario\\:divCabecalho > :not(.page-bar),
body.tcemg-cv-active #formulario\\:divCabecalho .divPrincipalFicha,
body.tcemg-cv-active #formulario\\:divCabecalho fieldset.fieldsetFicha,
body.tcemg-cv-active #tcemg-slim-root {
    display: none !important;
}

body.tcemg-cv-active .tcemg-cv-orig-hidden {
    display: none !important;
}

/* Quando o usuário abre "Ver menu original", neutraliza Masonry (position:absolute + height:0px) e floats do Bootstrap/Metronic desde o 1º clique */
body.tcemg-cv-active #formulario\\:divConteudo:not(.tcemg-cv-orig-hidden) {
    display: flow-root !important;
    clear: both !important;
    float: none !important;
    width: 100% !important;
    max-width: 1260px !important;
    height: auto !important;
    min-height: 0 !important;
    margin: 0 auto 16px auto !important;
    padding: 0 !important;
    position: relative !important;
    z-index: 1 !important;
}

body.tcemg-cv-active #formulario\\:divConteudo:not(.tcemg-cv-orig-hidden) .grid,
body.tcemg-cv-active #formulario\\:divConteudo:not(.tcemg-cv-orig-hidden) .divPrincipalSemMargem,
body.tcemg-cv-active #formulario\\:divConteudo:not(.tcemg-cv-orig-hidden) .divPrincipal {
    display: flex !important;
    flex-wrap: wrap !important;
    align-items: flex-start !important;
    gap: 14px !important;
    float: none !important;
    position: relative !important;
    width: 100% !important;
    max-width: 100% !important;
    height: auto !important;
    min-height: 0 !important;
    margin: 0 !important;
    padding: 0 !important;
}

body.tcemg-cv-active #formulario\\:divConteudo:not(.tcemg-cv-orig-hidden) > *,
body.tcemg-cv-active #formulario\\:divConteudo:not(.tcemg-cv-orig-hidden) .grid > *,
body.tcemg-cv-active #formulario\\:divConteudo:not(.tcemg-cv-orig-hidden) .grid-item,
body.tcemg-cv-active #formulario\\:divConteudo:not(.tcemg-cv-orig-hidden) [class*="col-"],
body.tcemg-cv-active #formulario\\:divConteudo:not(.tcemg-cv-orig-hidden) .ui-panel,
body.tcemg-cv-active #formulario\\:divConteudo:not(.tcemg-cv-orig-hidden) [style*="position: absolute"],
body.tcemg-cv-active #formulario\\:divConteudo:not(.tcemg-cv-orig-hidden) [style*="position:absolute"],
body.tcemg-cv-active #formulario\\:divConteudo:not(.tcemg-cv-orig-hidden) [style*="height: 0"],
body.tcemg-cv-active #formulario\\:divConteudo:not(.tcemg-cv-orig-hidden) [style*="height:0"] {
    float: none !important;
    position: static !important;
    top: auto !important;
    left: auto !important;
    right: auto !important;
    bottom: auto !important;
    transform: none !important;
    height: auto !important;
    max-width: 100% !important;
    margin-left: 0 !important;
    margin-right: 0 !important;
}

body.tcemg-cv-active #formulario\\:divConteudo:not(.tcemg-cv-orig-hidden) .grid > *,
body.tcemg-cv-active #formulario\\:divConteudo:not(.tcemg-cv-orig-hidden) .grid-item {
    width: auto !important;
    min-width: 260px !important;
    margin: 0 !important;
}

body.tcemg-cv-active #formulario\\:divConteudo:not(.tcemg-cv-orig-hidden) .ui-panel {
    margin-bottom: 0 !important;
}

#${CV_ROOT_ID} {
    font-family: 'Segoe UI', -apple-system, BlinkMacSystemFont, Roboto, sans-serif;
    color: var(--tc-text, #111827);
    clear: both !important;
    position: relative;
    width: 100%;
    max-width: 1260px;
    margin: 0 auto 28px auto;
    display: flex;
    flex-direction: column;
    gap: 16px;
    box-sizing: border-box;
    -webkit-font-smoothing: antialiased;
}

#${CV_ROOT_ID} *,
#${CV_MODAL_ID} *,
#tcemg-cv-confirm * {
    box-sizing: border-box;
}

/* Cards base */
#${CV_ROOT_ID} .tc-cv-card {
    background: var(--tc-surface, #FFFFFF);
    border: var(--tc-border-w, 1px) solid var(--tc-border, #E5E7EB);
    border-radius: 14px !important;
    box-shadow: var(--tc-shadow, 0 2px 10px rgba(15, 23, 42, 0.04));
}

/* Hero do Currículo */
#${CV_ROOT_ID} .tc-cv-hero {
    border-top: 3.5px solid var(--tc-brand, #9A1E1E);
    padding: 20px 22px 16px;
    display: flex;
    flex-direction: column;
    gap: 15px;
}

#${CV_ROOT_ID} .tc-cv-hero-top {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 16px;
    flex-wrap: wrap;
}

#${CV_ROOT_ID} .tc-cv-hero-left {
    display: flex;
    align-items: center;
    gap: 16px;
    min-width: 0;
    flex: 1 1 320px;
}

#${CV_ROOT_ID} .tc-cv-avatar {
    width: 68px;
    height: 68px;
    border-radius: 14px !important;
    overflow: hidden;
    background: var(--tc-brand-soft, #FDF2F2);
    border: 2px solid var(--tc-brand-border, #F5C2C2);
    color: var(--tc-brand-text, #9A1E1E);
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 22px;
    font-weight: 800;
    flex-shrink: 0;
}

#${CV_ROOT_ID} .tc-cv-avatar img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    object-position: center top;
    display: block;
    border-radius: 12px !important;
}

#${CV_ROOT_ID} .tc-cv-kicker {
    font-size: 11px;
    font-weight: 800;
    letter-spacing: 0.07em;
    text-transform: uppercase;
    color: var(--tc-brand-text, #9A1E1E);
}

#${CV_ROOT_ID} .tc-cv-name {
    margin: 2px 0;
    font-size: 21px;
    font-weight: 800;
    color: var(--tc-text, #111827);
    line-height: 1.2;
    letter-spacing: -0.02em;
}

#${CV_ROOT_ID} .tc-cv-role {
    font-size: 13px;
    color: var(--tc-text-secondary, #4B5563);
    font-weight: 500;
}

#${CV_ROOT_ID} .tc-cv-pills {
    display: flex;
    flex-wrap: wrap;
    gap: 7px;
    margin-top: 8px;
}

#${CV_ROOT_ID} .tc-cv-pill {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    padding: 3px 10px;
    border-radius: 999px !important;
    font-size: 11.5px;
    font-weight: 600;
    background: var(--tc-surface-alt, #F8FAFC);
    border: 1px solid var(--tc-border, #E5E7EB);
    color: var(--tc-text-secondary, #4B5563);
}

#${CV_ROOT_ID} .tc-cv-pill.is-org {
    background: var(--tc-brand-soft, #FDF2F2);
    border-color: var(--tc-brand-border, #F5C2C2);
    color: var(--tc-brand-text, #9A1E1E);
    cursor: pointer;
    font-family: inherit;
    transition: background 0.14s ease, border-color 0.14s ease;
}

#${CV_ROOT_ID} .tc-cv-pill.is-org:hover {
    background: var(--tc-brand, #9A1E1E);
    border-color: var(--tc-brand, #9A1E1E);
    color: var(--tc-btn-text, #FFFFFF);
}

#${CV_ROOT_ID} .tc-cv-actions {
    display: flex;
    align-items: center;
    gap: 8px;
    flex-wrap: wrap;
    flex-shrink: 1;
}

/* Botões padrão */
#${CV_ROOT_ID} .tc-cv-btn,
#${CV_MODAL_ID} .tc-cv-btn,
#tcemg-cv-confirm .tc-cv-btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
    height: 34px;
    padding: 0 12px;
    border-radius: 9px !important;
    font-family: inherit;
    font-size: 12.5px;
    font-weight: 600;
    cursor: pointer;
    border: 1px solid var(--tc-border, #E5E7EB);
    background: var(--tc-surface, #FFFFFF);
    color: var(--tc-text, #111827);
    text-decoration: none;
    white-space: nowrap;
    transition: background 0.14s ease, border-color 0.14s ease, color 0.14s ease;
}

#${CV_ROOT_ID} .tc-cv-btn:hover:not(:disabled),
#${CV_MODAL_ID} .tc-cv-btn:hover:not(:disabled),
#tcemg-cv-confirm .tc-cv-btn:hover:not(:disabled) {
    background: var(--tc-surface-alt, #F8FAFC);
    border-color: var(--tc-border-strong, #CBD5E1);
}

#${CV_ROOT_ID} .tc-cv-btn.is-soft {
    background: var(--tc-brand-soft, #FDF2F2);
    border-color: var(--tc-brand-border, #F5C2C2);
    color: var(--tc-brand-text, #9A1E1E);
}

#${CV_ROOT_ID} .tc-cv-btn.is-soft:hover:not(:disabled) {
    background: var(--tc-brand, #9A1E1E);
    border-color: var(--tc-brand, #9A1E1E);
    color: var(--tc-btn-text, #FFFFFF);
}

#${CV_ROOT_ID} .tc-cv-btn.is-primary,
#tcemg-cv-confirm .tc-cv-btn.is-primary {
    background: var(--tc-brand, #9A1E1E);
    border-color: var(--tc-brand, #9A1E1E);
    color: var(--tc-btn-text, #FFFFFF);
}

#${CV_ROOT_ID} .tc-cv-btn.is-primary:hover:not(:disabled),
#tcemg-cv-confirm .tc-cv-btn.is-primary:hover:not(:disabled) {
    background: var(--tc-brand-dark, #7A1515);
    border-color: var(--tc-brand-dark, #7A1515);
}

#tcemg-cv-confirm .tc-cv-btn.is-danger {
    background: var(--tc-danger, #DC2626);
    border-color: var(--tc-danger, #DC2626);
    color: #FFFFFF;
}

#tcemg-cv-confirm .tc-cv-btn.is-danger:hover:not(:disabled) {
    filter: brightness(0.92);
}

#${CV_ROOT_ID} .tc-cv-btn.is-muted {
    color: var(--tc-text-muted, #6B7280);
}

#${CV_ROOT_ID} .tc-cv-btn.is-sm {
    height: 30px;
    padding: 0 10px;
    font-size: 12px;
    border-radius: 8px !important;
}

#${CV_ROOT_ID} .tc-cv-btn:disabled,
#tcemg-cv-confirm .tc-cv-btn:disabled {
    opacity: 0.6;
    cursor: wait;
}

#${CV_ROOT_ID} .tc-cv-btn.is-spinning svg {
    animation: tc-spin 0.8s linear infinite;
}

/* Barra de âncoras + completude */
#${CV_ROOT_ID} .tc-cv-meta-bar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 14px;
    padding-top: 12px;
    border-top: 1px solid var(--tc-border, #E5E7EB);
    flex-wrap: wrap;
}

#${CV_ROOT_ID} .tc-cv-anchors {
    display: flex;
    align-items: center;
    gap: 6px;
    flex-wrap: wrap;
}

#${CV_ROOT_ID} .tc-cv-anchor {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 4px 11px;
    border-radius: 999px !important;
    font-size: 12px;
    font-weight: 600;
    color: var(--tc-text-secondary, #4B5563);
    background: var(--tc-surface-alt, #F8FAFC);
    border: 1px solid var(--tc-border, #E5E7EB);
    text-decoration: none !important;
    cursor: pointer;
    transition: background 0.14s ease, border-color 0.14s ease, color 0.14s ease;
}

#${CV_ROOT_ID} .tc-cv-anchor:hover {
    background: var(--tc-brand-soft, #FDF2F2);
    border-color: var(--tc-brand-border, #F5C2C2);
    color: var(--tc-brand-text, #9A1E1E);
}

#${CV_ROOT_ID} .tc-cv-anchor-cnt {
    font-size: 10.5px;
    font-weight: 700;
    padding: 1px 6px;
    border-radius: 999px !important;
    background: var(--tc-surface-muted, #EEF2F6);
    color: var(--tc-text-muted, #6B7280);
    font-variant-numeric: tabular-nums;
}

#${CV_ROOT_ID} .tc-cv-anchor.is-filled .tc-cv-anchor-cnt {
    background: var(--tc-brand-soft, #FDF2F2);
    color: var(--tc-brand-text, #9A1E1E);
}

#${CV_ROOT_ID} .tc-cv-progress {
    display: flex;
    align-items: center;
    gap: 9px;
    font-size: 12px;
    font-weight: 600;
    color: var(--tc-text-muted, #6B7280);
    white-space: nowrap;
}

#${CV_ROOT_ID} .tc-cv-progress-track {
    width: 104px;
    height: 7px;
    border-radius: 999px !important;
    background: var(--tc-surface-muted, #EEF2F6);
    overflow: hidden;
}

#${CV_ROOT_ID} .tc-cv-progress-fill {
    height: 100%;
    border-radius: 999px !important;
    background: var(--tc-success, #15803D);
    transition: width 0.25s ease;
}

/* Seções */
#${CV_ROOT_ID} .tc-cv-sec {
    padding: 18px 20px;
    display: flex;
    flex-direction: column;
    gap: 14px;
    scroll-margin-top: 72px;
}

#${CV_ROOT_ID} .tc-cv-sec-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    flex-wrap: wrap;
}

#${CV_ROOT_ID} .tc-cv-sec-title-wrap {
    display: flex;
    align-items: center;
    gap: 10px;
    min-width: 0;
}

#${CV_ROOT_ID} .tc-cv-sec-icon {
    width: 34px;
    height: 34px;
    border-radius: 9px !important;
    background: var(--tc-brand-soft, #FDF2F2);
    color: var(--tc-brand-text, #9A1E1E);
    display: inline-flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
}

#${CV_ROOT_ID} .tc-cv-sec-title {
    margin: 0;
    font-size: 15.5px;
    font-weight: 800;
    color: var(--tc-text, #111827);
    line-height: 1.25;
}

#${CV_ROOT_ID} .tc-cv-sec-sub {
    font-size: 12px;
    color: var(--tc-text-muted, #6B7280);
    font-weight: 500;
    margin-top: 1px;
}

/* Timeline Experiência Profissional */
#${CV_ROOT_ID} .tc-cv-timeline {
    display: flex;
    flex-direction: column;
    padding-left: 4px;
}

#${CV_ROOT_ID} .tc-cv-tl-item {
    display: flex;
    gap: 14px;
    padding-bottom: 12px;
}

#${CV_ROOT_ID} .tc-cv-tl-item:last-child {
    padding-bottom: 0;
}

#${CV_ROOT_ID} .tc-cv-tl-rail {
    display: flex;
    flex-direction: column;
    align-items: center;
    width: 14px;
    flex-shrink: 0;
    padding-top: 14px;
}

#${CV_ROOT_ID} .tc-cv-tl-dot {
    width: 11px;
    height: 11px;
    border-radius: 50% !important;
    background: var(--tc-brand, #9A1E1E);
    border: 2px solid var(--tc-brand-soft, #FDF2F2);
    flex-shrink: 0;
}

#${CV_ROOT_ID} .tc-cv-tl-dot.is-past {
    background: var(--tc-border-strong, #CBD5E1);
    border-color: var(--tc-surface, #FFFFFF);
}

#${CV_ROOT_ID} .tc-cv-tl-line {
    width: 2px;
    flex: 1;
    background: var(--tc-border, #E5E7EB);
    margin-top: 4px;
}

#${CV_ROOT_ID} .tc-cv-tl-item:last-child .tc-cv-tl-line {
    display: none;
}

/* Item cards internos */
#${CV_ROOT_ID} .tc-cv-item {
    flex: 1;
    min-width: 0;
    background: var(--tc-surface-alt, #F8FAFC);
    border: var(--tc-border-w, 1px) solid var(--tc-border, #E5E7EB);
    border-radius: 11px !important;
    padding: 12px 14px;
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 12px;
    transition: border-color 0.14s ease, background 0.14s ease;
}

#${CV_ROOT_ID} .tc-cv-item:hover {
    border-color: var(--tc-border-strong, #CBD5E1);
}

#${CV_ROOT_ID} .tc-cv-item-body {
    min-width: 0;
    flex: 1;
}

#${CV_ROOT_ID} .tc-cv-item-title {
    font-size: 14px;
    font-weight: 700;
    color: var(--tc-text, #111827);
    line-height: 1.3;
    word-break: break-word;
}

#${CV_ROOT_ID} .tc-cv-item-org {
    font-size: 12.5px;
    font-weight: 600;
    color: var(--tc-text-secondary, #4B5563);
    margin-top: 3px;
    line-height: 1.35;
}

#${CV_ROOT_ID} .tc-cv-item-meta {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 6px 10px;
    font-size: 12px;
    color: var(--tc-text-muted, #6B7280);
    margin-top: 5px;
    line-height: 1.4;
}

#${CV_ROOT_ID} .tc-cv-item-actions {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    flex-shrink: 0;
}

#${CV_ROOT_ID} .tc-cv-icon-btn {
    width: 28px;
    height: 28px;
    border-radius: 8px !important;
    border: 1px solid var(--tc-border, #E5E7EB);
    background: var(--tc-surface, #FFFFFF);
    color: var(--tc-text-muted, #6B7280);
    display: inline-flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    transition: background 0.14s ease, border-color 0.14s ease, color 0.14s ease;
}

#${CV_ROOT_ID} .tc-cv-icon-btn:hover {
    background: var(--tc-brand-soft, #FDF2F2);
    border-color: var(--tc-brand-border, #F5C2C2);
    color: var(--tc-brand-text, #9A1E1E);
}

#${CV_ROOT_ID} .tc-cv-icon-btn.is-danger:hover {
    background: var(--tc-danger-bg, #FEF2F2);
    border-color: var(--tc-danger-border, #FCA5A5);
    color: var(--tc-danger, #DC2626);
}

/* Badges */
#${CV_ROOT_ID} .tc-cv-badge {
    display: inline-flex;
    align-items: center;
    padding: 2px 8px;
    border-radius: 999px !important;
    font-size: 11px;
    font-weight: 700;
    background: var(--tc-brand-soft, #FDF2F2);
    color: var(--tc-brand-text, #9A1E1E);
    border: 1px solid var(--tc-brand-border, #F5C2C2);
    white-space: nowrap;
}

#${CV_ROOT_ID} .tc-cv-badge.is-ok {
    background: var(--tc-success-bg, #ECFDF5);
    color: var(--tc-success, #15803D);
    border-color: var(--tc-success-border, #A7F3D0);
}

#${CV_ROOT_ID} .tc-cv-badge.is-info {
    background: var(--tc-info-bg, #EFF6FF);
    color: var(--tc-info, #1D4ED8);
    border-color: var(--tc-info-border, #BFDBFE);
}

#${CV_ROOT_ID} .tc-cv-badge.is-muted {
    background: var(--tc-surface-muted, #EEF2F6);
    color: var(--tc-text-secondary, #4B5563);
    border-color: var(--tc-border, #E5E7EB);
}

/* Grades de Formação, Competências, Treinamentos e Par Final */
#${CV_ROOT_ID} .tc-cv-grid-2 {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 12px;
}

#${CV_ROOT_ID} .tc-cv-grid-3 {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 10px;
}

#${CV_ROOT_ID} .tc-cv-pair-grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 16px;
    align-items: start;
}

#${CV_ROOT_ID} .tc-cv-list {
    display: flex;
    flex-direction: column;
    gap: 8px;
}

#${CV_ROOT_ID} .tc-cv-train-row {
    align-items: center;
}

#${CV_ROOT_ID} .tc-cv-hours {
    padding: 4px 9px;
    border-radius: 8px !important;
    font-size: 11.5px;
    font-weight: 800;
    background: var(--tc-brand-soft, #FDF2F2);
    color: var(--tc-brand-text, #9A1E1E);
    border: 1px solid var(--tc-brand-border, #F5C2C2);
    white-space: nowrap;
    font-variant-numeric: tabular-nums;
}

#${CV_ROOT_ID} .tc-cv-more-btn {
    align-self: flex-start;
    margin-top: 2px;
}

/* Empty state convidativo */
#${CV_ROOT_ID} .tc-cv-empty {
    border: 1.5px dashed var(--tc-border-strong, #CBD5E1);
    border-radius: 11px !important;
    background: var(--tc-surface-alt, #F8FAFC);
    padding: 16px 18px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 14px;
    flex-wrap: wrap;
}

#${CV_ROOT_ID} .tc-cv-empty-text {
    font-size: 12.5px;
    color: var(--tc-text-muted, #6B7280);
    line-height: 1.4;
}

#${CV_ROOT_ID} .tc-cv-empty-text strong {
    display: block;
    font-size: 13px;
    color: var(--tc-text, #111827);
    margin-bottom: 2px;
}

/* Skeleton & erro por seção */
#${CV_ROOT_ID} .tc-cv-skel-list {
    display: flex;
    flex-direction: column;
    gap: 9px;
}

#${CV_ROOT_ID} .tc-cv-skel {
    height: 54px;
    border-radius: 10px !important;
    background: linear-gradient(
        90deg,
        var(--tc-surface-alt, #F3F4F6) 25%,
        var(--tc-surface-muted, #E5E7EB) 50%,
        var(--tc-surface-alt, #F3F4F6) 75%
    );
    background-size: 200% 100%;
    animation: tc-shimmer 1.3s ease-in-out infinite;
}

#${CV_ROOT_ID} .tc-cv-err {
    padding: 12px 14px;
    border-radius: 10px !important;
    background: var(--tc-danger-bg, #FEF2F2);
    border: 1px solid var(--tc-danger-border, #FCA5A5);
    color: var(--tc-danger, #DC2626);
    font-size: 12.5px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    flex-wrap: wrap;
}

/* Modal de Adição / Edição (Iframe Same-Origin Estilizado) */
#${CV_MODAL_ID},
#tcemg-cv-confirm {
    position: fixed;
    inset: 0;
    z-index: 10050;
    background: rgba(15, 23, 42, 0.54);
    backdrop-filter: blur(3px);
    -webkit-backdrop-filter: blur(3px);
    display: none;
    align-items: center;
    justify-content: center;
    padding: 18px;
    font-family: 'Segoe UI', -apple-system, BlinkMacSystemFont, Roboto, sans-serif;
}

#${CV_MODAL_ID}.is-open,
#tcemg-cv-confirm.is-open {
    display: flex;
}

#${CV_MODAL_ID} .tc-cv-modal-card {
    width: min(740px, 100%);
    height: min(640px, 88vh);
    background: var(--tc-surface, #FFFFFF);
    color: var(--tc-text, #111827);
    border: 1px solid var(--tc-border, #E5E7EB);
    border-top: 3.5px solid var(--tc-brand, #9A1E1E);
    border-radius: 16px !important;
    box-shadow: 0 24px 64px rgba(15, 23, 42, 0.34);
    display: flex;
    flex-direction: column;
    overflow: hidden;
}

#${CV_MODAL_ID} .tc-cv-modal-head,
#tcemg-cv-confirm .tc-cv-modal-head {
    padding: 14px 18px;
    border-bottom: 1px solid var(--tc-border, #E5E7EB);
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    flex-shrink: 0;
}

#${CV_MODAL_ID} .tc-cv-modal-title,
#tcemg-cv-confirm .tc-cv-modal-title {
    margin: 0;
    font-size: 15.5px;
    font-weight: 800;
    color: var(--tc-text, #111827);
}

#${CV_MODAL_ID} .tc-cv-modal-sub {
    font-size: 12px;
    color: var(--tc-text-muted, #6B7280);
    margin-top: 2px;
}

#${CV_MODAL_ID} .tc-cv-modal-close,
#tcemg-cv-confirm .tc-cv-modal-close {
    width: 32px;
    height: 32px;
    border-radius: 8px !important;
    border: 1px solid var(--tc-border, #E5E7EB);
    background: var(--tc-surface-alt, #F8FAFC);
    color: var(--tc-text-secondary, #4B5563);
    display: inline-flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    flex-shrink: 0;
}

#${CV_MODAL_ID} .tc-cv-modal-close:hover,
#tcemg-cv-confirm .tc-cv-modal-close:hover {
    background: var(--tc-brand-soft, #FDF2F2);
    border-color: var(--tc-brand-border, #F5C2C2);
    color: var(--tc-brand-text, #9A1E1E);
}

#${CV_MODAL_ID} .tc-cv-iframe-wrap {
    position: relative;
    flex: 1;
    min-height: 0;
    background: var(--tc-surface, #FFFFFF);
}

#${CV_MODAL_ID} iframe {
    width: 100%;
    height: 100%;
    border: 0;
    display: block;
    background: var(--tc-surface, #FFFFFF);
}

#${CV_MODAL_ID} .tc-cv-iframe-loading {
    position: absolute;
    inset: 0;
    background: var(--tc-surface, #FFFFFF);
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 12px;
    padding: 24px;
    text-align: center;
    color: var(--tc-text-secondary, #4B5563);
    font-size: 13px;
    font-weight: 600;
    z-index: 2;
}

#${CV_MODAL_ID} .tc-cv-iframe-loading.is-hidden {
    display: none;
}

#${CV_MODAL_ID} .tc-cv-spinner {
    width: 28px;
    height: 28px;
    border-radius: 50% !important;
    border: 3px solid var(--tc-border, #E5E7EB);
    border-top-color: var(--tc-brand, #9A1E1E);
    animation: tc-spin 0.75s linear infinite;
}

/* Modal de confirmação de exclusão */
#tcemg-cv-confirm .tc-cv-confirm-card {
    width: min(440px, 100%);
    background: var(--tc-surface, #FFFFFF);
    color: var(--tc-text, #111827);
    border: 1px solid var(--tc-border, #E5E7EB);
    border-top: 3.5px solid var(--tc-danger, #DC2626);
    border-radius: 16px !important;
    box-shadow: 0 24px 60px rgba(15, 23, 42, 0.34);
    overflow: hidden;
}

#tcemg-cv-confirm .tc-cv-confirm-body {
    padding: 18px;
    font-size: 13px;
    color: var(--tc-text-secondary, #4B5563);
    line-height: 1.5;
}

#tcemg-cv-confirm .tc-cv-confirm-item {
    margin-top: 10px;
    padding: 10px 12px;
    border-radius: 9px !important;
    background: var(--tc-surface-alt, #F8FAFC);
    border: 1px solid var(--tc-border, #E5E7EB);
    font-weight: 700;
    color: var(--tc-text, #111827);
    font-size: 13px;
}

#tcemg-cv-confirm .tc-cv-confirm-foot {
    padding: 12px 18px;
    border-top: 1px solid var(--tc-border, #E5E7EB);
    background: var(--tc-surface-alt, #F8FAFC);
    display: flex;
    align-items: center;
    justify-content: flex-end;
    gap: 8px;
}

/* Responsividade */
@media (max-width: 960px) {
    #${CV_ROOT_ID} .tc-cv-grid-3 {
        grid-template-columns: repeat(2, minmax(0, 1fr));
    }
    #${CV_ROOT_ID} .tc-cv-pair-grid {
        grid-template-columns: 1fr;
    }
}

@media (max-width: 780px) {
    #${CV_ROOT_ID} .tc-cv-hero-top {
        flex-direction: column;
        align-items: stretch;
        gap: 14px;
    }
    #${CV_ROOT_ID} .tc-cv-hero-left {
        flex: 0 1 auto;
        width: 100%;
    }
    #${CV_ROOT_ID} .tc-cv-actions {
        width: 100%;
        justify-content: flex-start;
    }
}

@media (max-width: 680px) {
    #${CV_ROOT_ID} .tc-cv-hero {
        padding: 16px;
    }
    #${CV_ROOT_ID} .tc-cv-hero-left {
        align-items: flex-start;
        gap: 12px;
    }
    #${CV_ROOT_ID} .tc-cv-avatar {
        width: 56px;
        height: 56px;
        font-size: 18px;
    }
    #${CV_ROOT_ID} .tc-cv-name {
        font-size: 18px;
    }
    #${CV_ROOT_ID} .tc-cv-pill {
        border-radius: 10px !important;
        padding: 4px 10px;
        line-height: 1.35;
        text-align: left;
        max-width: 100%;
    }
    #${CV_ROOT_ID} .tc-cv-meta-bar {
        flex-direction: column;
        align-items: flex-start;
        gap: 10px;
    }
    #${CV_ROOT_ID} .tc-cv-anchors {
        flex-wrap: wrap;
        width: 100%;
    }
    #${CV_ROOT_ID} .tc-cv-progress {
        width: 100%;
        justify-content: space-between;
    }
    #${CV_ROOT_ID} .tc-cv-sec {
        padding: 14px;
    }
    #${CV_ROOT_ID} .tc-cv-grid-2,
    #${CV_ROOT_ID} .tc-cv-grid-3 {
        grid-template-columns: 1fr;
    }
    #${CV_MODAL_ID} {
        padding: 10px;
    }
    #${CV_MODAL_ID} .tc-cv-modal-card {
        height: 92vh;
    }
}
`;
            document.head.appendChild(style);
        },

        _normalizarHeader(h) {
            return String(h || '')
                .normalize('NFD')
                .replace(/[\u0300-\u036f]/g, '')
                .replace(/\s+/g, ' ')
                .trim()
                .toLowerCase();
        },

        _parseDataBrTimestamp(txt) {
            const s = String(txt || '').trim();
            if (!s) return 0;
            let m = s.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
            if (m) return new Date(Number(m[3]), Number(m[2]) - 1, Number(m[1])).getTime();
            m = s.match(/^(\d{2})\/(\d{4})$/);
            if (m) return new Date(Number(m[2]), Number(m[1]) - 1, 1).getTime();
            m = s.match(/^(\d{4})$/);
            if (m) return new Date(Number(m[1]), 0, 1).getTime();
            return 0;
        },

        _calcularDuracao(inicioTxt, fimTxt) {
            const tIni = CurriculumVitae._parseDataBrTimestamp(inicioTxt);
            if (!tIni) return '';
            const dIni = new Date(tIni);
            const tFim = CurriculumVitae._parseDataBrTimestamp(fimTxt);
            const dFim = tFim ? new Date(tFim) : new Date();
            if (dFim < dIni) return '';
            let meses = (dFim.getFullYear() - dIni.getFullYear()) * 12 + (dFim.getMonth() - dIni.getMonth());
            if (meses < 1) return 'Menos de 1 mês';
            const anos = Math.floor(meses / 12);
            const rest = meses % 12;
            const partes = [];
            if (anos > 0) partes.push(`${anos} ${anos === 1 ? 'ano' : 'anos'}`);
            if (rest > 0) partes.push(`${rest} ${rest === 1 ? 'mês' : 'meses'}`);
            return partes.join(' e ');
        },

        _parseHoras(txt) {
            const s = String(txt || '').trim();
            if (!s) return 0;
            const hm = s.match(/^(\d+):(\d{2})$/);
            if (hm) return Number(hm[1]) + Number(hm[2]) / 60;
            const num = s.replace(/[^\d.,]/g, '').replace(',', '.');
            const v = parseFloat(num);
            return Number.isFinite(v) && v > 0 ? v : 0;
        },

        mapearLinhasSecao(secaoKey, parsed) {
            const headers = (parsed?.headers || []).map((h) => CurriculumVitae._normalizarHeader(h));
            const rows = parsed?.rows || [];
            const col = (row, nomes, fallbackIdx) => {
                for (const n of nomes) {
                    const idx = headers.findIndex((h) => h === n || h.includes(n));
                    if (idx >= 0 && row.cells[idx] !== undefined) return row.cells[idx];
                }
                return row.cells[fallbackIdx] || '';
            };

            if (secaoKey === 'experiencia') {
                return rows
                    .map((r) => ({
                        rowKey: r.rowKey,
                        funcao: col(r, ['funcao'], 0),
                        instituicao: col(r, ['instituicao'], 1),
                        area: col(r, ['area', 'departamento'], 2),
                        inicio: col(r, ['inicio'], 3),
                        fim: col(r, ['fim'], 4)
                    }))
                    .sort((a, b) => {
                        const aAtual = !a.fim ? 1 : 0;
                        const bAtual = !b.fim ? 1 : 0;
                        if (aAtual !== bAtual) return bAtual - aAtual;
                        return (
                            CurriculumVitae._parseDataBrTimestamp(b.inicio) -
                            CurriculumVitae._parseDataBrTimestamp(a.inicio)
                        );
                    });
            }

            if (secaoKey === 'instrucao') {
                return rows
                    .map((r) => ({
                        rowKey: r.rowKey,
                        nivel: col(r, ['nivel'], 0),
                        categoria: col(r, ['categoria'], 1),
                        curso: col(r, ['curso'], 2),
                        escolaridade: col(r, ['escolaridade'], 3),
                        ano: col(r, ['ano', 'conclusao'], 4)
                    }))
                    .sort((a, b) => (Number(b.ano) || 0) - (Number(a.ano) || 0));
            }

            if (secaoKey === 'treinamentos') {
                return rows
                    .map((r) => {
                        const horasRaw = col(r, ['horas', 'carga'], 2);
                        return {
                            rowKey: r.rowKey,
                            curso: col(r, ['curso'], 0),
                            instituicao: col(r, ['instituicao'], 1),
                            horasRaw,
                            horasNum: CurriculumVitae._parseHoras(horasRaw),
                            inicio: col(r, ['inicio'], 3),
                            conclusao: col(r, ['conclusao', 'fim'], 4)
                        };
                    })
                    .sort(
                        (a, b) =>
                            CurriculumVitae._parseDataBrTimestamp(b.conclusao || b.inicio) -
                            CurriculumVitae._parseDataBrTimestamp(a.conclusao || a.inicio)
                    );
            }

            if (secaoKey === 'conhecimentos') {
                return rows.map((r) => ({
                    rowKey: r.rowKey,
                    conhecimento: col(r, ['conhecimento'], 0),
                    descricao: col(r, ['descricao'], 1),
                    nivel: col(r, ['nivel'], 2)
                }));
            }

            if (secaoKey === 'publicacoes') {
                return rows
                    .map((r) => ({
                        rowKey: r.rowKey,
                        titulo: col(r, ['titulo'], 0),
                        data: col(r, ['data'], 1),
                        area: col(r, ['area'], 2),
                        veiculo: col(r, ['veiculo'], 3)
                    }))
                    .sort(
                        (a, b) =>
                            CurriculumVitae._parseDataBrTimestamp(b.data) -
                            CurriculumVitae._parseDataBrTimestamp(a.data)
                    );
            }

            if (secaoKey === 'interesses') {
                return rows.map((r) => ({
                    rowKey: r.rowKey,
                    interesse: col(r, ['interesse'], 0),
                    lotacao: col(r, ['lotacao'], 1)
                }));
            }

            return [];
        },

        async carregarSecao(secaoKey) {
            const secao = CurriculumVitae.obterSecao(secaoKey);
            if (!secao) return;
            const st = CurriculumVitae.estado[secaoKey];
            st.loading = true;
            st.error = null;
            CurriculumVitae.atualizarSecaoDom(secaoKey);
            CurriculumVitae.atualizarCabecalhoHero();

            try {
                if (window.location.protocol === 'file:' && window.__TCEMG_CV_MOCK__) {
                    const mockParsed = window.__TCEMG_CV_MOCK__[secaoKey] || { headers: [], rows: [] };
                    st.itens = CurriculumVitae.mapearLinhasSecao(secaoKey, mockParsed);
                } else {
                    const parsed = await PortalClient.listarTabelaCurriculum(secao.url);
                    st.itens = CurriculumVitae.mapearLinhasSecao(secaoKey, parsed);
                }
                st.error = null;
            } catch (err) {
                st.error = err?.message || `Erro ao carregar ${secao.titulo}.`;
            } finally {
                st.loading = false;
                CurriculumVitae.atualizarSecaoDom(secaoKey);
                CurriculumVitae.atualizarCabecalhoHero();
            }
        },

        async carregarTodas() {
            const btnRef = document.getElementById('tc-cv-btn-refresh');
            if (btnRef) btnRef.classList.add('is-spinning');
            const promessa = Promise.allSettled(
                CurriculumVitae.SECOES.map((s) => CurriculumVitae.carregarSecao(s.key))
            );
            CurriculumVitae._promessaCarregamento = promessa;
            try {
                await promessa;
            } finally {
                if (CurriculumVitae._promessaCarregamento === promessa) {
                    CurriculumVitae._promessaCarregamento = null;
                }
                if (btnRef) btnRef.classList.remove('is-spinning');
            }
        },

        _obterTotalHorasTreinamentos() {
            return Math.round(
                (CurriculumVitae.estado.treinamentos.itens || []).reduce(
                    (acc, it) => acc + (Number(it.horasNum) || 0),
                    0
                )
            );
        },

        _tituloResumoItem(secaoKey, item) {
            if (!item) return '';
            if (secaoKey === 'experiencia') {
                return [item.funcao, item.instituicao].filter(Boolean).join(' — ');
            }
            if (secaoKey === 'instrucao') {
                return [item.nivel, item.curso || item.escolaridade].filter(Boolean).join(' · ');
            }
            if (secaoKey === 'treinamentos') {
                return item.curso || item.instituicao || 'Treinamento';
            }
            if (secaoKey === 'conhecimentos') {
                return item.conhecimento || 'Conhecimento';
            }
            if (secaoKey === 'publicacoes') {
                return item.titulo || 'Trabalho Publicado';
            }
            if (secaoKey === 'interesses') {
                return item.interesse || item.lotacao || 'Interesse';
            }
            return '';
        },

        _renderAcoesItem(secaoKey, item) {
            if (!item.rowKey) return '';
            const rk = Utils.escapeHtml(item.rowKey);
            return `
                <div class="tc-cv-item-actions">
                    <button type="button" class="tc-cv-icon-btn" data-tc-cv-edit="${secaoKey}" data-tc-cv-rk="${rk}" title="Editar registro" aria-label="Editar registro">
                        ${Icons.pencil}
                    </button>
                    <button type="button" class="tc-cv-icon-btn is-danger" data-tc-cv-del="${secaoKey}" data-tc-cv-rk="${rk}" title="Excluir registro" aria-label="Excluir registro">
                        ${Icons.trash}
                    </button>
                </div>
            `;
        },

        _renderEmpty(secao) {
            return `
                <div class="tc-cv-empty">
                    <div class="tc-cv-empty-text">
                        <strong>${Utils.escapeHtml(secao.vazioTitulo)}</strong>
                        ${Utils.escapeHtml(secao.vazioDesc)}
                    </div>
                    <button type="button" class="tc-cv-btn is-primary is-sm" data-tc-cv-add="${secao.key}">
                        ${Icons.plus}<span>Adicionar</span>
                    </button>
                </div>
            `;
        },

        _renderConteudoSecao(secao) {
            const st = CurriculumVitae.estado[secao.key];
            if (st.loading) {
                return '<div class="tc-cv-skel-list"><div class="tc-cv-skel"></div><div class="tc-cv-skel"></div></div>';
            }
            if (st.error) {
                return `
                    <div class="tc-cv-err">
                        <span>${Utils.escapeHtml(st.error)}</span>
                        <button type="button" class="tc-cv-btn is-sm" data-tc-cv-retry="${secao.key}">Tentar novamente</button>
                    </div>
                `;
            }
            if (!st.itens.length) {
                return CurriculumVitae._renderEmpty(secao);
            }

            if (secao.key === 'experiencia') {
                return `
                    <div class="tc-cv-timeline">
                        ${st.itens
                            .map((it) => {
                                const ehAtual = !it.fim;
                                const duracao = CurriculumVitae._calcularDuracao(it.inicio, it.fim);
                                const periodo = `${it.inicio || '—'} – ${ehAtual ? 'Atual' : it.fim}`;
                                return `
                                    <div class="tc-cv-tl-item">
                                        <div class="tc-cv-tl-rail">
                                            <span class="tc-cv-tl-dot${ehAtual ? '' : ' is-past'}"></span>
                                            <span class="tc-cv-tl-line"></span>
                                        </div>
                                        <div class="tc-cv-item">
                                            <div class="tc-cv-item-body">
                                                <div class="tc-cv-item-title">${Utils.escapeHtml(it.funcao || 'Função não informada')}</div>
                                                <div class="tc-cv-item-org">${Utils.escapeHtml([it.instituicao, it.area].filter(Boolean).join(' · '))}</div>
                                                <div class="tc-cv-item-meta">
                                                    ${ehAtual ? '<span class="tc-cv-badge is-ok">Atual</span>' : ''}
                                                    <span>${Utils.escapeHtml(periodo)}${duracao ? ` · ${Utils.escapeHtml(duracao)}` : ''}</span>
                                                </div>
                                            </div>
                                            ${CurriculumVitae._renderAcoesItem('experiencia', it)}
                                        </div>
                                    </div>
                                `;
                            })
                            .join('')}
                    </div>
                `;
            }

            if (secao.key === 'instrucao') {
                return `
                    <div class="tc-cv-grid-2">
                        ${st.itens
                            .map(
                                (it) => `
                                    <div class="tc-cv-item">
                                        <div class="tc-cv-item-body">
                                            <div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:6px;">
                                                ${it.nivel ? `<span class="tc-cv-badge">${Utils.escapeHtml(it.nivel)}</span>` : ''}
                                                ${it.escolaridade ? `<span class="tc-cv-badge is-ok">${Utils.escapeHtml(it.escolaridade)}</span>` : ''}
                                            </div>
                                            <div class="tc-cv-item-title">${Utils.escapeHtml(it.curso || it.categoria || it.escolaridade)}</div>
                                            ${it.categoria && it.curso ? `<div class="tc-cv-item-org">${Utils.escapeHtml(it.categoria)}</div>` : ''}
                                            ${it.ano ? `<div class="tc-cv-item-meta"><span>Conclusão: ${Utils.escapeHtml(it.ano)}</span></div>` : ''}
                                        </div>
                                        ${CurriculumVitae._renderAcoesItem('instrucao', it)}
                                    </div>
                                `
                            )
                            .join('')}
                    </div>
                `;
            }

            if (secao.key === 'treinamentos') {
                const limite = CurriculumVitae.expandirTreinamentos ? st.itens.length : 5;
                const visiveis = st.itens.slice(0, limite);
                const ocultos = st.itens.length - visiveis.length;
                return `
                    <div class="tc-cv-list">
                        ${visiveis
                            .map((it) => {
                                const periodo = [it.inicio, it.conclusao].filter(Boolean).join(' – ');
                                const horasBadge = it.horasRaw
                                    ? `<span class="tc-cv-hours">${Utils.escapeHtml(/h/i.test(it.horasRaw) ? it.horasRaw : `${it.horasRaw}h`)}</span>`
                                    : '';
                                return `
                                    <div class="tc-cv-item tc-cv-train-row">
                                        <div class="tc-cv-item-body">
                                            <div class="tc-cv-item-title">${Utils.escapeHtml(it.curso || 'Curso não informado')}</div>
                                            <div class="tc-cv-item-meta">
                                                <span>${Utils.escapeHtml([it.instituicao, periodo].filter(Boolean).join(' · '))}</span>
                                            </div>
                                        </div>
                                        <div style="display:inline-flex;align-items:center;gap:8px;flex-shrink:0;">
                                            ${horasBadge}
                                            ${CurriculumVitae._renderAcoesItem('treinamentos', it)}
                                        </div>
                                    </div>
                                `;
                            })
                            .join('')}
                        ${
                            st.itens.length > 5
                                ? `<button type="button" class="tc-cv-btn is-sm tc-cv-more-btn" id="tc-cv-toggle-train">
                                       ${ocultos > 0 ? `Ver todos os ${st.itens.length} treinamentos (+${ocultos})` : 'Mostrar menos'}
                                   </button>`
                                : ''
                        }
                    </div>
                `;
            }

            if (secao.key === 'conhecimentos') {
                return `
                    <div class="tc-cv-grid-3">
                        ${st.itens
                            .map((it) => {
                                const nivelNorm = CurriculumVitae._normalizarHeader(it.nivel);
                                const badgeCls = nivelNorm.includes('avanc')
                                    ? ''
                                    : nivelNorm.includes('inter')
                                    ? ' is-info'
                                    : ' is-muted';
                                return `
                                    <div class="tc-cv-item">
                                        <div class="tc-cv-item-body">
                                            <div style="display:flex;flex-wrap:wrap;align-items:center;gap:6px;">
                                                <span class="tc-cv-item-title">${Utils.escapeHtml(it.conhecimento)}</span>
                                                ${it.nivel ? `<span class="tc-cv-badge${badgeCls}">${Utils.escapeHtml(it.nivel)}</span>` : ''}
                                            </div>
                                            ${it.descricao ? `<div class="tc-cv-item-meta"><span>${Utils.escapeHtml(it.descricao)}</span></div>` : ''}
                                        </div>
                                        ${CurriculumVitae._renderAcoesItem('conhecimentos', it)}
                                    </div>
                                `;
                            })
                            .join('')}
                    </div>
                `;
            }

            if (secao.key === 'publicacoes') {
                return `
                    <div class="tc-cv-list">
                        ${st.itens
                            .map(
                                (it) => `
                                    <div class="tc-cv-item">
                                        <div class="tc-cv-item-body">
                                            <div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:6px;">
                                                ${it.area ? `<span class="tc-cv-badge is-info">${Utils.escapeHtml(it.area)}</span>` : ''}
                                                ${it.data ? `<span class="tc-cv-badge is-muted">${Utils.escapeHtml(it.data)}</span>` : ''}
                                            </div>
                                            <div class="tc-cv-item-title">${Utils.escapeHtml(it.titulo)}</div>
                                            ${it.veiculo ? `<div class="tc-cv-item-org">${Utils.escapeHtml(it.veiculo)}</div>` : ''}
                                        </div>
                                        ${CurriculumVitae._renderAcoesItem('publicacoes', it)}
                                    </div>
                                `
                            )
                            .join('')}
                    </div>
                `;
            }

            if (secao.key === 'interesses') {
                return `
                    <div class="tc-cv-list">
                        ${st.itens
                            .map(
                                (it) => `
                                    <div class="tc-cv-item">
                                        <div class="tc-cv-item-body">
                                            <div class="tc-cv-item-title">${Utils.escapeHtml(it.interesse)}</div>
                                            ${it.lotacao ? `<div class="tc-cv-item-meta"><span class="tc-cv-badge">${Utils.escapeHtml(it.lotacao)}</span></div>` : ''}
                                        </div>
                                        ${CurriculumVitae._renderAcoesItem('interesses', it)}
                                    </div>
                                `
                            )
                            .join('')}
                    </div>
                `;
            }

            return '';
        },

        _subtituloSecao(secao) {
            const st = CurriculumVitae.estado[secao.key];
            if (st.loading) return 'Carregando registros...';
            if (st.error) return 'Não foi possível carregar';
            const n = st.itens.length;
            if (secao.key === 'treinamentos') {
                const h = CurriculumVitae._obterTotalHorasTreinamentos();
                return n === 0
                    ? 'Nenhum registro'
                    : `${n} ${n === 1 ? 'curso' : 'cursos'}${h > 0 ? ` · ${h}h acumuladas` : ''}`;
            }
            if (secao.key === 'experiencia') {
                return n === 0 ? 'Nenhum registro' : `${n} ${n === 1 ? 'experiência' : 'experiências'} · ordem cronológica`;
            }
            return n === 0 ? 'Nenhum registro' : `${n} ${n === 1 ? 'registro' : 'registros'}`;
        },

        _renderSecaoCard(secao) {
            return `
                <section class="tc-cv-card tc-cv-sec" id="tc-cv-sec-${secao.key}" aria-label="${Utils.escapeHtml(secao.titulo)}">
                    <div class="tc-cv-sec-head">
                        <div class="tc-cv-sec-title-wrap">
                            <span class="tc-cv-sec-icon" aria-hidden="true">${Icons[secao.icone] || Icons.fileText}</span>
                            <div>
                                <h2 class="tc-cv-sec-title">${Utils.escapeHtml(secao.titulo)}</h2>
                                <div class="tc-cv-sec-sub" id="tc-cv-sub-${secao.key}">${Utils.escapeHtml(CurriculumVitae._subtituloSecao(secao))}</div>
                            </div>
                        </div>
                        <button type="button" class="tc-cv-btn is-soft is-sm" data-tc-cv-add="${secao.key}">
                            ${Icons.plus}<span>Adicionar</span>
                        </button>
                    </div>
                    <div id="tc-cv-body-${secao.key}">${CurriculumVitae._renderConteudoSecao(secao)}</div>
                </section>
            `;
        },

        atualizarSecaoDom(secaoKey) {
            const secao = CurriculumVitae.obterSecao(secaoKey);
            if (!secao) return;
            const subEl = document.getElementById(`tc-cv-sub-${secaoKey}`);
            const bodyEl = document.getElementById(`tc-cv-body-${secaoKey}`);
            if (subEl) subEl.textContent = CurriculumVitae._subtituloSecao(secao);
            if (bodyEl) bodyEl.innerHTML = CurriculumVitae._renderConteudoSecao(secao);
        },

        atualizarCabecalhoHero() {
            const anchorsEl = document.getElementById('tc-cv-anchors');
            if (anchorsEl) {
                const totalHoras = CurriculumVitae._obterTotalHorasTreinamentos();
                anchorsEl.innerHTML = CurriculumVitae.SECOES.map((s) => {
                    const st = CurriculumVitae.estado[s.key];
                    const n = st.itens.length;
                    const cntTxt = st.loading
                        ? '…'
                        : s.key === 'treinamentos' && totalHoras > 0
                        ? `${n} · ${totalHoras}h`
                        : String(n);
                    return `
                        <a href="#tc-cv-sec-${s.key}" class="tc-cv-anchor${n > 0 ? ' is-filled' : ''}">
                            <span>${Utils.escapeHtml(s.rotuloCurto)}</span>
                            <span class="tc-cv-anchor-cnt">${Utils.escapeHtml(cntTxt)}</span>
                        </a>
                    `;
                }).join('');
            }

            const preenchidas = CurriculumVitae.SECOES.filter(
                (s) => (CurriculumVitae.estado[s.key]?.itens?.length || 0) > 0
            ).length;
            const progTxt = document.getElementById('tc-cv-prog-text');
            const progFill = document.getElementById('tc-cv-prog-fill');
            if (progTxt) progTxt.textContent = `${preenchidas}/6 seções preenchidas`;
            if (progFill) progFill.style.width = `${Math.round((preenchidas / 6) * 100)}%`;
        },

        _vincularBotaoVoltarIframe(doc) {
            if (!doc) return;
            doc.querySelectorAll('.voltar_tela_insercao, button[id*="Voltar"], button[id*="voltar"]').forEach(
                (btnVoltar) => {
                    if (btnVoltar.closest('.ui-dialog, .ui-confirm-dialog')) return;
                    if (btnVoltar.dataset.tcVoltarBound === '1') return;
                    btnVoltar.dataset.tcVoltarBound = '1';
                    btnVoltar.addEventListener(
                        'click',
                        (ev) => {
                            ev.preventDefault();
                            ev.stopImmediatePropagation();
                            CurriculumVitae.fecharModal();
                        },
                        true
                    );
                }
            );
        },

        _ajustarLayoutCamposIframe(doc) {
            if (!doc) return;
            const form = doc.getElementById('formulario') || doc.querySelector('form');
            if (!form) return;

            const seletorControles =
                'input:not([type="hidden"]):not([type="checkbox"]):not([type="radio"]):not([type="submit"]):not([type="button"]), textarea, select, .ui-autocomplete, .ui-selectonemenu, .ui-calendar';

            // 1. Garante largura 100% em todos os controles e seus ancestrais de layout até #formulario
            form.querySelectorAll(seletorControles).forEach((campo) => {
                if (campo.closest('.ui-dialog, .ui-confirm-dialog')) return;
                if (campo.tagName === 'TEXTAREA') campo.removeAttribute('cols');
                if (campo.tagName === 'INPUT') campo.removeAttribute('size');
                campo.style.setProperty('width', '100%', 'important');
                campo.style.setProperty('max-width', '100%', 'important');
                campo.style.setProperty('min-width', '0', 'important');

                let anc = campo.parentElement;
                while (anc && anc !== form && anc !== doc.body) {
                    if (
                        anc.classList.contains('ui-dialog') ||
                        anc.classList.contains('ui-confirm-dialog') ||
                        anc.classList.contains('ui-selectoneradio') ||
                        anc.classList.contains('ui-selectmanycheckbox') ||
                        anc.classList.contains('tc-cv-form-actions')
                    ) {
                        break;
                    }
                    const tag = anc.tagName;
                    if (tag === 'DIV' || tag === 'FIELDSET' || tag === 'SPAN' || tag === 'P' || tag === 'SECTION') {
                        const ehFlexWidget =
                            anc.classList.contains('ui-autocomplete') || anc.classList.contains('ui-calendar');
                        anc.style.setProperty('display', ehFlexWidget ? 'flex' : 'block', 'important');
                        anc.style.setProperty('width', '100%', 'important');
                        anc.style.setProperty('max-width', '100%', 'important');
                        anc.style.setProperty('min-width', '0', 'important');
                        anc.style.setProperty('float', 'none', 'important');
                        anc.style.setProperty('margin-left', '0', 'important');
                        anc.style.setProperty('margin-right', '0', 'important');
                    } else if (tag === 'TABLE' || tag === 'TBODY' || tag === 'TR' || tag === 'TD') {
                        anc.style.setProperty('display', 'block', 'important');
                        anc.style.setProperty('width', '100%', 'important');
                        anc.style.setProperty('max-width', '100%', 'important');
                        anc.style.setProperty('min-width', '0', 'important');
                        anc.style.setProperty('padding-left', '0', 'important');
                        anc.style.setProperty('padding-right', '0', 'important');
                    }
                    anc = anc.parentElement;
                }
            });

            // 2. Identifica o rodapé real dos botões Salvar / Voltar (independente da classe legada do SIGESP)
            const btnSalvar = form.querySelector(
                '.salvar_tela_insercao, button[id*="Salvar"], button[id*="salvar"], button.btn_salvar'
            );
            if (btnSalvar && !btnSalvar.closest('.ui-dialog, .ui-confirm-dialog')) {
                const tblBtn = btnSalvar.closest('table');
                const ehTabelaPuraBotoes =
                    Boolean(tblBtn) && !tblBtn.querySelector(seletorControles);
                const barCandidata =
                    btnSalvar.closest('.botoes_acao, .panelBotoes, .divBotoes') ||
                    (ehTabelaPuraBotoes ? tblBtn : btnSalvar.parentElement);

                if (barCandidata && barCandidata !== form && !barCandidata.querySelector(seletorControles)) {
                    if (ehTabelaPuraBotoes && tblBtn) {
                        tblBtn.classList.add('tc-cv-btn-table');
                    }
                    const wrap =
                        barCandidata.tagName === 'TABLE' &&
                        barCandidata.parentElement &&
                        barCandidata.parentElement !== form &&
                        !barCandidata.parentElement.querySelector(seletorControles)
                            ? barCandidata.parentElement
                            : barCandidata;
                    wrap.classList.add('tc-cv-form-actions');
                }
            }
        },

        _ajustarDialogosIframe(doc) {
            if (!doc || !doc.body) return;
            const form = doc.getElementById('formulario') || doc.querySelector('form');
            const win = doc.defaultView;
            let temDialogAberto = false;

            // Resgata diálogos/confirmações PrimeFaces presos em ancestrais ocultos (#formulario:divCabecalho, .page-footer etc.)
            doc.querySelectorAll('.ui-dialog, .ui-confirm-dialog').forEach((dlg) => {
                let presoEmOculto = false;
                let anc = dlg.parentElement;
                while (anc && anc !== doc.body && anc !== doc.documentElement) {
                    if (
                        anc.id === 'formulario:divCabecalho' ||
                        anc.classList.contains('page-footer') ||
                        anc.classList.contains('divPrincipalFicha')
                    ) {
                        presoEmOculto = true;
                        break;
                    }
                    anc = anc.parentElement;
                }
                if (presoEmOculto) {
                    const destino = form && dlg.closest('form') ? form : doc.body;
                    destino.appendChild(dlg);
                }

                // PrimeFaces 4.0 oculta diálogos fechados (ex.: statusDialog "Carregando...") via .ui-overlay-hidden / visibility:hidden
                const cs = win ? win.getComputedStyle(dlg) : null;
                const fechado =
                    dlg.classList.contains('ui-overlay-hidden') ||
                    dlg.classList.contains('ui-helper-hidden') ||
                    dlg.getAttribute('aria-hidden') === 'true' ||
                    dlg.style.display === 'none' ||
                    dlg.style.visibility === 'hidden' ||
                    (cs && (cs.display === 'none' || cs.visibility === 'hidden'));

                if (!fechado) {
                    temDialogAberto = true;
                    dlg.style.setProperty('position', 'fixed', 'important');
                    dlg.style.setProperty('top', '50%', 'important');
                    dlg.style.setProperty('left', '50%', 'important');
                    dlg.style.setProperty('right', 'auto', 'important');
                    dlg.style.setProperty('bottom', 'auto', 'important');
                    dlg.style.setProperty('transform', 'translate(-50%, -50%)', 'important');
                    dlg.style.setProperty('z-index', '20050', 'important');
                }
            });

            doc.body.classList.toggle('tcemg-cv-has-open-dialog', temDialogAberto);

            // Detecta salvamento AJAX com mensagem de sucesso caso alguma subtela não redirecione de volta à listagem
            const msgInfo = doc.querySelector('.ui-messages-info');
            if (msgInfo && /sucesso|inclu[ií]d|alterad|gravad|salv/i.test(msgInfo.textContent || '')) {
                CurriculumVitae.modal.salvouViaAjax = true;
            }
        },

        estilizarIframeForm(iframe) {
            if (!iframe) return;
            try {
                const doc = iframe.contentDocument;
                if (!doc || !doc.head || !doc.documentElement || !doc.body) return;
                const t = lerTokensTemaParaAba();
                const scheme = document.documentElement.getAttribute('data-tc-theme') || 'institucional';
                const mode = document.documentElement.getAttribute('data-tc-mode') || 'light';
                const inputBg = t.modoEscuro ? t.bg : '#FFFFFF';
                const focusShadow = `0 0 0 3px color-mix(in srgb, ${t.brand} ${t.modoEscuro ? '26%' : '16%'}, transparent)`;

                doc.documentElement.setAttribute('data-tc-theme', scheme);
                doc.documentElement.setAttribute('data-tc-mode', mode);
                doc.body.classList.add('tcemg-cv-iframe-doc');

                let st = doc.getElementById('tcemg-cv-iframe-style');
                if (!st) {
                    st = doc.createElement('style');
                    st.id = 'tcemg-cv-iframe-style';
                }
                // Garante que o estilo fique sempre no fim do <head> para vencer folhas do Metronic/PrimeFaces
                doc.head.appendChild(st);

                st.textContent = `
                    html,
                    html body.tcemg-cv-iframe-doc {
                        margin: 0 !important;
                        padding: 0 !important;
                        width: 100% !important;
                        max-width: 100% !important;
                        min-width: 0 !important;
                        overflow-x: hidden !important;
                        background: ${t.surface} !important;
                        background-color: ${t.surface} !important;
                        background-image: none !important;
                        color: ${t.text} !important;
                        font-family: 'Montserrat', 'Segoe UI', -apple-system, BlinkMacSystemFont, Roboto, sans-serif !important;
                        -webkit-font-smoothing: antialiased !important;
                    }
                    html body.tcemg-cv-iframe-doc * {
                        box-sizing: border-box !important;
                    }
                    /* Oculta chrome legado, ficha e cabeçalhos redundantes sem ocultar eventuais .ui-dialog embutidos */
                    html body.tcemg-cv-iframe-doc .page-header,
                    html body.tcemg-cv-iframe-doc .page-sidebar-wrapper,
                    html body.tcemg-cv-iframe-doc .page-sidebar,
                    html body.tcemg-cv-iframe-doc .page-bar,
                    html body.tcemg-cv-iframe-doc .page-footer:not(:has(.ui-dialog, .ui-confirm-dialog)),
                    html body.tcemg-cv-iframe-doc .divPrincipalFicha:not(:has(.ui-dialog, .ui-confirm-dialog)),
                    html body.tcemg-cv-iframe-doc #formulario\\:divCabecalho > :not(.ui-dialog):not(.ui-confirm-dialog):not(:has(.ui-dialog, .ui-confirm-dialog)),
                    html body.tcemg-cv-iframe-doc .navbar,
                    html body.tcemg-cv-iframe-doc .scroll-to-top,
                    html body.tcemg-cv-iframe-doc .divSeparador,
                    html body.tcemg-cv-iframe-doc #formulario hr,
                    html body.tcemg-cv-iframe-doc #formulario fieldset > legend,
                    html body.tcemg-cv-iframe-doc #formulario .ui-fieldset-legend,
                    html body.tcemg-cv-iframe-doc #formulario\\:divConteudo > .ui-panel > .ui-panel-titlebar,
                    html body.tcemg-cv-iframe-doc #formulario .divPrincipal > .ui-panel > .ui-panel-titlebar,
                    html body.tcemg-cv-iframe-doc #formulario .portlet-title {
                        display: none !important;
                    }
                    html body.tcemg-cv-iframe-doc #formulario\\:divCabecalho {
                        margin: 0 !important;
                        padding: 0 !important;
                        min-height: 0 !important;
                        border: 0 !important;
                        background: transparent !important;
                    }
                    /* Zera layout 1040px, tabela externa do Metronic e margens negativas -15px de .row */
                    html body.tcemg-cv-iframe-doc .page-container,
                    html body.tcemg-cv-iframe-doc .page-content-wrapper,
                    html body.tcemg-cv-iframe-doc .page-content,
                    html body.tcemg-cv-iframe-doc .page-content > table,
                    html body.tcemg-cv-iframe-doc .page-content > table > tbody,
                    html body.tcemg-cv-iframe-doc .page-content > table > tbody > tr,
                    html body.tcemg-cv-iframe-doc .page-content > table > tbody > tr > td,
                    html body.tcemg-cv-iframe-doc #formulario,
                    html body.tcemg-cv-iframe-doc #formulario\\:divConteudo,
                    html body.tcemg-cv-iframe-doc #formulario .divPrincipal,
                    html body.tcemg-cv-iframe-doc #formulario .divPrincipalSemMargem,
                    html body.tcemg-cv-iframe-doc #formulario .row,
                    html body.tcemg-cv-iframe-doc #formulario [class*="col-"] {
                        display: block !important;
                        float: none !important;
                        margin-left: 0 !important;
                        margin-right: 0 !important;
                        margin-top: 0 !important;
                        padding-left: 0 !important;
                        padding-right: 0 !important;
                        width: 100% !important;
                        max-width: 100% !important;
                        min-width: 0 !important;
                        min-height: 0 !important;
                        background: transparent !important;
                        background-color: transparent !important;
                        background-image: none !important;
                        border: 0 !important;
                        box-shadow: none !important;
                    }
                    html body.tcemg-cv-iframe-doc .page-content {
                        padding: 0 !important;
                    }
                    html body.tcemg-cv-iframe-doc #formulario {
                        padding: 20px 24px 24px 24px !important;
                    }
                    html body.tcemg-cv-iframe-doc #formulario\\:divConteudo {
                        padding: 0 !important;
                    }
                    html body.tcemg-cv-iframe-doc #formulario fieldset,
                    html body.tcemg-cv-iframe-doc #formulario .ui-fieldset,
                    html body.tcemg-cv-iframe-doc #formulario .ui-fieldset-content,
                    html body.tcemg-cv-iframe-doc #formulario .ui-panel:not(.ui-dialog),
                    html body.tcemg-cv-iframe-doc #formulario .ui-panel-content,
                    html body.tcemg-cv-iframe-doc #formulario .portlet,
                    html body.tcemg-cv-iframe-doc #formulario .portlet-body {
                        background: transparent !important;
                        background-color: transparent !important;
                        background-image: none !important;
                        border: 0 !important;
                        padding: 0 !important;
                        margin: 0 !important;
                        width: 100% !important;
                        max-width: 100% !important;
                        min-width: 0 !important;
                        box-shadow: none !important;
                        color: ${t.text} !important;
                    }
                    /* Subtítulos de grupo (quando existentes dentro do formulário) */
                    html body.tcemg-cv-iframe-doc #formulario .ui-panel-titlebar {
                        background: transparent !important;
                        background-image: none !important;
                        border: 0 !important;
                        border-bottom: 1px solid ${t.border} !important;
                        border-radius: 0 !important;
                        color: ${t.brandText} !important;
                        font-size: 11.5px !important;
                        font-weight: 700 !important;
                        letter-spacing: 0.06em !important;
                        text-transform: uppercase !important;
                        padding: 0 0 8px 0 !important;
                        margin: 4px 0 14px 0 !important;
                    }
                    /* Blocos de campo (.campoFormulario) */
                    html body.tcemg-cv-iframe-doc #formulario .campoFormulario {
                        display: block !important;
                        float: none !important;
                        clear: both !important;
                        width: 100% !important;
                        max-width: 100% !important;
                        min-width: 0 !important;
                        margin: 0 0 15px 0 !important;
                        padding: 0 !important;
                        background: transparent !important;
                        border: 0 !important;
                    }
                    html body.tcemg-cv-iframe-doc #formulario label,
                    html body.tcemg-cv-iframe-doc #formulario .ui-outputlabel,
                    html body.tcemg-cv-iframe-doc #formulario .campoFormulario label,
                    html body.tcemg-cv-iframe-doc #formulario .campoFormulario > span.labelCampo {
                        display: block !important;
                        color: ${t.textSecondary} !important;
                        font-family: 'Montserrat', 'Segoe UI', -apple-system, BlinkMacSystemFont, Roboto, sans-serif !important;
                        font-size: 12px !important;
                        font-weight: 600 !important;
                        line-height: 1.35 !important;
                        margin: 0 0 6px 0 !important;
                        padding: 0 !important;
                        background: transparent !important;
                        text-align: left !important;
                    }
                    html body.tcemg-cv-iframe-doc #formulario .ui-outputlabel-rfi {
                        color: ${t.brandText} !important;
                        margin-left: 2px !important;
                    }
                    /* Campos de entrada (alta especificidade para vencer SIGESP/Metronic/PrimeFaces) */
                    html body.tcemg-cv-iframe-doc #formulario input[type="text"],
                    html body.tcemg-cv-iframe-doc #formulario input[type="number"],
                    html body.tcemg-cv-iframe-doc #formulario input[type="date"],
                    html body.tcemg-cv-iframe-doc #formulario input[type="email"],
                    html body.tcemg-cv-iframe-doc #formulario input[type="url"],
                    html body.tcemg-cv-iframe-doc #formulario textarea,
                    html body.tcemg-cv-iframe-doc #formulario select,
                    html body.tcemg-cv-iframe-doc #formulario .ui-inputfield,
                    html body.tcemg-cv-iframe-doc #formulario .ui-inputtext,
                    html body.tcemg-cv-iframe-doc #formulario .ui-inputtextarea,
                    html body.tcemg-cv-iframe-doc #formulario .ui-autocomplete-input,
                    html body.tcemg-cv-iframe-doc #formulario .hasDatepicker {
                        display: block !important;
                        background: ${inputBg} !important;
                        background-color: ${inputBg} !important;
                        background-image: none !important;
                        color: ${t.text} !important;
                        border: 1px solid ${t.borderStrong} !important;
                        border-radius: 9px !important;
                        padding: 8px 12px !important;
                        min-height: 38px !important;
                        height: auto !important;
                        line-height: 1.4 !important;
                        font-family: 'Montserrat', 'Segoe UI', -apple-system, BlinkMacSystemFont, Roboto, sans-serif !important;
                        font-size: 13px !important;
                        font-weight: 500 !important;
                        box-shadow: 0 1px 2px rgba(15, 23, 42, 0.04) !important;
                        width: 100% !important;
                        max-width: 100% !important;
                        min-width: 0 !important;
                        margin: 0 !important;
                        transition: border-color 0.15s ease, box-shadow 0.15s ease !important;
                    }
                    html body.tcemg-cv-iframe-doc #formulario :is(input[type="text"], input[type="number"], input[type="date"], textarea, select, .ui-inputfield, .ui-autocomplete-input):hover:not(:disabled) {
                        border-color: ${t.brandBorder} !important;
                    }
                    html body.tcemg-cv-iframe-doc #formulario :is(input[type="text"], input[type="number"], input[type="date"], textarea, select, .ui-inputfield, .ui-autocomplete-input):focus,
                    html body.tcemg-cv-iframe-doc #formulario .ui-inputfield.ui-state-focus {
                        border-color: ${t.brand} !important;
                        box-shadow: ${focusShadow} !important;
                        outline: none !important;
                    }
                    html body.tcemg-cv-iframe-doc #formulario :is(input, textarea, select, .ui-inputfield):is(:disabled, [readonly], .ui-state-disabled) {
                        background: ${t.surfaceAlt} !important;
                        background-color: ${t.surfaceAlt} !important;
                        color: ${t.muted} !important;
                        border-color: ${t.border} !important;
                        opacity: 1 !important;
                        cursor: default !important;
                    }
                    html body.tcemg-cv-iframe-doc #formulario textarea,
                    html body.tcemg-cv-iframe-doc #formulario .ui-inputtextarea {
                        min-height: 96px !important;
                        resize: vertical !important;
                    }
                    /* PrimeFaces p:autoComplete */
                    html body.tcemg-cv-iframe-doc #formulario .ui-autocomplete {
                        display: flex !important;
                        align-items: center !important;
                        position: relative !important;
                        width: 100% !important;
                        max-width: 100% !important;
                        min-width: 0 !important;
                    }
                    html body.tcemg-cv-iframe-doc #formulario .ui-autocomplete .ui-autocomplete-input {
                        flex: 1 1 auto !important;
                        width: 100% !important;
                        padding-right: 40px !important;
                        border-radius: 9px !important;
                    }
                    html body.tcemg-cv-iframe-doc #formulario .ui-autocomplete > button.ui-button-icon-only,
                    html body.tcemg-cv-iframe-doc #formulario .ui-autocomplete > button.ui-autocomplete-dropdown {
                        position: absolute !important;
                        right: 4px !important;
                        top: 50% !important;
                        transform: translateY(-50%) !important;
                        width: 30px !important;
                        height: 30px !important;
                        min-height: 30px !important;
                        padding: 0 !important;
                        margin: 0 !important;
                        background: ${t.surfaceAlt} !important;
                        background-image: none !important;
                        border: 1px solid ${t.border} !important;
                        border-radius: 7px !important;
                        color: ${t.textSecondary} !important;
                        box-shadow: none !important;
                        display: inline-flex !important;
                        align-items: center !important;
                        justify-content: center !important;
                        cursor: pointer !important;
                    }
                    html body.tcemg-cv-iframe-doc #formulario .ui-autocomplete > button.ui-button-icon-only:hover {
                        background: ${t.brandSoft} !important;
                        border-color: ${t.brandBorder} !important;
                        color: ${t.brandText} !important;
                    }
                    /* PrimeFaces p:selectOneMenu */
                    html body.tcemg-cv-iframe-doc #formulario .ui-selectonemenu {
                        display: block !important;
                        position: relative !important;
                        width: 100% !important;
                        max-width: 100% !important;
                        min-height: 38px !important;
                        height: auto !important;
                        background: ${inputBg} !important;
                        background-image: none !important;
                        border: 1px solid ${t.borderStrong} !important;
                        border-radius: 9px !important;
                        box-shadow: 0 1px 2px rgba(15, 23, 42, 0.04) !important;
                        padding: 0 !important;
                    }
                    html body.tcemg-cv-iframe-doc #formulario .ui-selectonemenu .ui-selectonemenu-label {
                        display: block !important;
                        width: 100% !important;
                        background: transparent !important;
                        color: ${t.text} !important;
                        padding: 8px 34px 8px 12px !important;
                        font-size: 13px !important;
                        line-height: 1.4 !important;
                        height: auto !important;
                        border: 0 !important;
                    }
                    html body.tcemg-cv-iframe-doc #formulario .ui-selectonemenu .ui-selectonemenu-trigger {
                        background: ${t.surfaceAlt} !important;
                        background-image: none !important;
                        border: 0 !important;
                        border-left: 1px solid ${t.border} !important;
                        border-radius: 0 8px 8px 0 !important;
                        width: 30px !important;
                        height: 100% !important;
                        top: 0 !important;
                        right: 0 !important;
                        display: flex !important;
                        align-items: center !important;
                        justify-content: center !important;
                    }
                    /* PrimeFaces p:calendar */
                    html body.tcemg-cv-iframe-doc #formulario .ui-calendar {
                        display: flex !important;
                        align-items: center !important;
                        position: relative !important;
                        width: 100% !important;
                    }
                    html body.tcemg-cv-iframe-doc #formulario .ui-calendar > button.ui-datepicker-trigger {
                        position: absolute !important;
                        right: 4px !important;
                        top: 50% !important;
                        transform: translateY(-50%) !important;
                        width: 30px !important;
                        height: 30px !important;
                        padding: 0 !important;
                        background: ${t.surfaceAlt} !important;
                        background-image: none !important;
                        border: 1px solid ${t.border} !important;
                        border-radius: 7px !important;
                        color: ${t.textSecondary} !important;
                        box-shadow: none !important;
                    }
                    /* Popups de autocomplete, select e datepicker (contidos dentro da largura útil do modal) */
                    html body.tcemg-cv-iframe-doc .ui-autocomplete-panel,
                    html body.tcemg-cv-iframe-doc .ui-selectonemenu-panel {
                        left: 24px !important;
                        right: 24px !important;
                        width: calc(100vw - 48px) !important;
                        max-width: calc(100vw - 48px) !important;
                        max-height: 230px !important;
                        overflow-y: auto !important;
                        overflow-x: hidden !important;
                        background: ${t.surface} !important;
                        background-color: ${t.surface} !important;
                        background-image: none !important;
                        color: ${t.text} !important;
                        border: 1px solid ${t.borderStrong} !important;
                        border-radius: 10px !important;
                        box-shadow: 0 14px 32px rgba(15, 23, 42, 0.22) !important;
                    }
                    html body.tcemg-cv-iframe-doc .ui-datepicker {
                        max-width: calc(100vw - 48px) !important;
                        background: ${t.surface} !important;
                        background-color: ${t.surface} !important;
                        background-image: none !important;
                        color: ${t.text} !important;
                        border: 1px solid ${t.borderStrong} !important;
                        border-radius: 10px !important;
                        box-shadow: 0 14px 32px rgba(15, 23, 42, 0.22) !important;
                    }
                    html body.tcemg-cv-iframe-doc .ui-autocomplete-list,
                    html body.tcemg-cv-iframe-doc .ui-selectonemenu-list {
                        background: transparent !important;
                        width: 100% !important;
                        max-width: 100% !important;
                        padding: 4px !important;
                    }
                    html body.tcemg-cv-iframe-doc .ui-autocomplete-list-item,
                    html body.tcemg-cv-iframe-doc .ui-autocomplete-item,
                    html body.tcemg-cv-iframe-doc .ui-selectonemenu-item {
                        color: ${t.text} !important;
                        background: transparent !important;
                        border-radius: 7px !important;
                        padding: 8px 10px !important;
                        font-size: 12.5px !important;
                        line-height: 1.35 !important;
                        white-space: normal !important;
                        word-break: break-word !important;
                        text-shadow: none !important;
                    }
                    html body.tcemg-cv-iframe-doc .ui-autocomplete-item.ui-state-highlight,
                    html body.tcemg-cv-iframe-doc .ui-autocomplete-list-item.ui-state-highlight,
                    html body.tcemg-cv-iframe-doc .ui-selectonemenu-item.ui-state-highlight,
                    html body.tcemg-cv-iframe-doc .ui-selectonemenu-item.ui-state-hover {
                        background: ${t.brandSoft} !important;
                        background-image: none !important;
                        color: ${t.brandText} !important;
                        font-weight: 600 !important;
                    }
                    html body.tcemg-cv-iframe-doc .ui-datepicker .ui-datepicker-header {
                        background: ${t.surfaceAlt} !important;
                        background-image: none !important;
                        border: 0 !important;
                        border-bottom: 1px solid ${t.border} !important;
                        border-radius: 9px 9px 0 0 !important;
                        color: ${t.text} !important;
                    }
                    html body.tcemg-cv-iframe-doc .ui-datepicker td a,
                    html body.tcemg-cv-iframe-doc .ui-datepicker td span {
                        border-radius: 6px !important;
                        text-align: center !important;
                        color: ${t.text} !important;
                        background: transparent !important;
                        border: 0 !important;
                    }
                    html body.tcemg-cv-iframe-doc .ui-datepicker td a.ui-state-active,
                    html body.tcemg-cv-iframe-doc .ui-datepicker td a:hover {
                        background: ${t.brand} !important;
                        color: ${t.btnText} !important;
                    }
                    /* Rodapé de botões (Salvar / Voltar) alinhado à direita com divisor superior */
                    html body.tcemg-cv-iframe-doc #formulario .botoes_acao,
                    html body.tcemg-cv-iframe-doc #formulario .panelBotoes,
                    html body.tcemg-cv-iframe-doc #formulario .divBotoes,
                    html body.tcemg-cv-iframe-doc #formulario .tc-cv-form-actions {
                        display: flex !important;
                        justify-content: flex-end !important;
                        align-items: center !important;
                        gap: 10px !important;
                        margin: 22px 0 0 0 !important;
                        padding: 16px 0 0 0 !important;
                        border-top: 1px solid ${t.border} !important;
                        width: 100% !important;
                        background: transparent !important;
                    }
                    html body.tcemg-cv-iframe-doc #formulario .botoes_acao > .ui-panel-content,
                    html body.tcemg-cv-iframe-doc #formulario .panelBotoes > .ui-panel-content,
                    html body.tcemg-cv-iframe-doc #formulario .tc-cv-form-actions > .ui-panel-content {
                        display: flex !important;
                        justify-content: flex-end !important;
                        align-items: center !important;
                        gap: 10px !important;
                        width: 100% !important;
                    }
                    html body.tcemg-cv-iframe-doc #formulario table.box_botoes,
                    html body.tcemg-cv-iframe-doc #formulario table.botoes_direita,
                    html body.tcemg-cv-iframe-doc #formulario table.tc-cv-btn-table {
                        display: table !important;
                        width: auto !important;
                        margin: 0 0 0 auto !important;
                        padding: 0 !important;
                        border-collapse: separate !important;
                        border-spacing: 8px 0 !important;
                    }
                    html body.tcemg-cv-iframe-doc #formulario table:is(.box_botoes, .botoes_direita, .tc-cv-btn-table) > tbody {
                        display: table-row-group !important;
                        width: auto !important;
                    }
                    html body.tcemg-cv-iframe-doc #formulario table:is(.box_botoes, .botoes_direita, .tc-cv-btn-table) > tbody > tr {
                        display: table-row !important;
                        width: auto !important;
                    }
                    html body.tcemg-cv-iframe-doc #formulario table:is(.box_botoes, .botoes_direita, .tc-cv-btn-table) > tbody > tr > td {
                        display: table-cell !important;
                        width: auto !important;
                        padding: 0 !important;
                        border: 0 !important;
                        background: transparent !important;
                        vertical-align: middle !important;
                    }
                    html body.tcemg-cv-iframe-doc #formulario button.ui-button:not(.ui-button-icon-only):not(.ui-autocomplete-dropdown):not(.ui-datepicker-trigger),
                    html body.tcemg-cv-iframe-doc #formulario input[type="submit"],
                    html body.tcemg-cv-iframe-doc #formulario input[type="button"],
                    html body.tcemg-cv-iframe-doc #formulario .salvar_tela_insercao,
                    html body.tcemg-cv-iframe-doc #formulario .voltar_tela_insercao {
                        display: inline-flex !important;
                        align-items: center !important;
                        justify-content: center !important;
                        min-height: 38px !important;
                        height: 38px !important;
                        padding: 0 18px !important;
                        border-radius: 9px !important;
                        font-family: 'Montserrat', 'Segoe UI', -apple-system, BlinkMacSystemFont, Roboto, sans-serif !important;
                        font-size: 13px !important;
                        font-weight: 600 !important;
                        cursor: pointer !important;
                        text-shadow: none !important;
                        box-shadow: 0 1px 2px rgba(15, 23, 42, 0.08) !important;
                        background-image: none !important;
                        width: auto !important;
                        transition: background 0.15s ease, border-color 0.15s ease, color 0.15s ease !important;
                    }
                    html body.tcemg-cv-iframe-doc #formulario button.ui-button:not(.ui-button-icon-only) .ui-button-text {
                        padding: 0 !important;
                        color: inherit !important;
                        text-shadow: none !important;
                        background: transparent !important;
                        font-size: 13px !important;
                        font-weight: 600 !important;
                    }
                    html body.tcemg-cv-iframe-doc #formulario .salvar_tela_insercao,
                    html body.tcemg-cv-iframe-doc #formulario button[id*="Salvar"],
                    html body.tcemg-cv-iframe-doc #formulario button[id*="salvar"],
                    html body.tcemg-cv-iframe-doc #formulario button.btn_salvar,
                    html body.tcemg-cv-iframe-doc #formulario input[type="submit"] {
                        background: ${t.brand} !important;
                        background-color: ${t.brand} !important;
                        border: 1px solid ${t.brand} !important;
                        color: ${t.btnText} !important;
                    }
                    html body.tcemg-cv-iframe-doc #formulario .salvar_tela_insercao:hover,
                    html body.tcemg-cv-iframe-doc #formulario button[id*="Salvar"]:hover,
                    html body.tcemg-cv-iframe-doc #formulario button[id*="salvar"]:hover,
                    html body.tcemg-cv-iframe-doc #formulario button.btn_salvar:hover {
                        background: ${t.brandDark} !important;
                        background-color: ${t.brandDark} !important;
                        border-color: ${t.brandDark} !important;
                        color: ${t.btnText} !important;
                    }
                    html body.tcemg-cv-iframe-doc #formulario .voltar_tela_insercao,
                    html body.tcemg-cv-iframe-doc #formulario button[id*="Voltar"],
                    html body.tcemg-cv-iframe-doc #formulario button[id*="voltar"] {
                        background: ${t.surfaceAlt} !important;
                        background-color: ${t.surfaceAlt} !important;
                        border: 1px solid ${t.borderStrong} !important;
                        color: ${t.text} !important;
                    }
                    html body.tcemg-cv-iframe-doc #formulario .voltar_tela_insercao:hover,
                    html body.tcemg-cv-iframe-doc #formulario button[id*="Voltar"]:hover,
                    html body.tcemg-cv-iframe-doc #formulario button[id*="voltar"]:hover {
                        background: ${t.bg} !important;
                        background-color: ${t.bg} !important;
                        border-color: ${t.brandBorder} !important;
                        color: ${t.brandText} !important;
                    }
                    /* Mensagens de validação PrimeFaces */
                    html body.tcemg-cv-iframe-doc #formulario .ui-messages-error,
                    html body.tcemg-cv-iframe-doc #formulario .ui-messages-warn,
                    html body.tcemg-cv-iframe-doc #formulario .ui-messages-info,
                    html body.tcemg-cv-iframe-doc #formulario .ui-message-error {
                        border-radius: 9px !important;
                        padding: 10px 14px !important;
                        margin: 0 0 14px 0 !important;
                        font-size: 12.5px !important;
                        line-height: 1.45 !important;
                    }
                    html body.tcemg-cv-iframe-doc #formulario .ui-messages-error,
                    html body.tcemg-cv-iframe-doc #formulario .ui-message-error {
                        background: rgba(220, 38, 38, 0.10) !important;
                        border: 1px solid rgba(220, 38, 38, 0.35) !important;
                        color: ${t.modoEscuro ? '#FCA5A5' : '#991B1B'} !important;
                    }
                    html body.tcemg-cv-iframe-doc #formulario .ui-messages-info {
                        background: rgba(21, 128, 61, 0.10) !important;
                        border: 1px solid rgba(21, 128, 61, 0.32) !important;
                        color: ${t.modoEscuro ? '#86EFAC' : '#166534'} !important;
                    }
                    /* Diálogos e Confirmações PrimeFaces (.ui-dialog / .ui-confirm-dialog) centralizados e estilizados acima do backdrop */
                    html body.tcemg-cv-iframe-doc .ui-dialog.ui-overlay-hidden,
                    html body.tcemg-cv-iframe-doc .ui-confirm-dialog.ui-overlay-hidden {
                        visibility: hidden !important;
                        pointer-events: none !important;
                    }
                    html body.tcemg-cv-iframe-doc.tcemg-cv-has-open-dialog .ui-widget-overlay:not(.ui-helper-hidden):not([style*="display: none"]):not([style*="display:none"]) {
                        position: fixed !important;
                        inset: 0 !important;
                        width: 100% !important;
                        height: 100% !important;
                        background: rgba(15, 23, 42, 0.48) !important;
                        background-color: rgba(15, 23, 42, 0.48) !important;
                        background-image: none !important;
                        opacity: 1 !important;
                        filter: none !important;
                        backdrop-filter: blur(2px) !important;
                        -webkit-backdrop-filter: blur(2px) !important;
                        z-index: 20000 !important;
                    }
                    html body.tcemg-cv-iframe-doc .ui-dialog,
                    html body.tcemg-cv-iframe-doc #formulario .ui-dialog,
                    html body.tcemg-cv-iframe-doc .ui-confirm-dialog,
                    html body.tcemg-cv-iframe-doc #formulario .ui-confirm-dialog {
                        position: fixed !important;
                        top: 50% !important;
                        left: 50% !important;
                        right: auto !important;
                        bottom: auto !important;
                        transform: translate(-50%, -50%) !important;
                        z-index: 20050 !important;
                        width: min(410px, calc(100vw - 40px)) !important;
                        max-width: calc(100vw - 40px) !important;
                        min-width: 0 !important;
                        height: auto !important;
                        max-height: calc(100vh - 40px) !important;
                        margin: 0 !important;
                        padding: 0 !important;
                        background: ${t.surface} !important;
                        background-color: ${t.surface} !important;
                        background-image: none !important;
                        color: ${t.text} !important;
                        border: 1px solid ${t.borderStrong} !important;
                        border-top: 3.5px solid ${t.brand} !important;
                        border-radius: 14px !important;
                        box-shadow: 0 22px 54px rgba(15, 23, 42, 0.34) !important;
                        overflow: hidden !important;
                    }
                    html body.tcemg-cv-iframe-doc .ui-dialog .ui-dialog-titlebar,
                    html body.tcemg-cv-iframe-doc #formulario .ui-dialog .ui-dialog-titlebar {
                        display: flex !important;
                        align-items: center !important;
                        justify-content: center !important;
                        gap: 10px !important;
                        padding: 15px 18px !important;
                        background: ${t.surfaceAlt} !important;
                        background-color: ${t.surfaceAlt} !important;
                        background-image: none !important;
                        border: 0 !important;
                        border-bottom: 1px solid ${t.border} !important;
                        border-radius: 0 !important;
                        color: ${t.text} !important;
                        height: auto !important;
                        min-height: 0 !important;
                    }
                    html body.tcemg-cv-iframe-doc .ui-dialog .ui-dialog-titlebar .ui-dialog-title,
                    html body.tcemg-cv-iframe-doc #formulario .ui-dialog .ui-dialog-titlebar .ui-dialog-title {
                        color: ${t.text} !important;
                        font-family: 'Montserrat', 'Segoe UI', -apple-system, BlinkMacSystemFont, Roboto, sans-serif !important;
                        font-size: 14px !important;
                        font-weight: 700 !important;
                        line-height: 1.35 !important;
                        float: none !important;
                        margin: 0 !important;
                        text-align: center !important;
                    }
                    html body.tcemg-cv-iframe-doc .ui-dialog .ui-dialog-titlebar .ui-dialog-titlebar-close,
                    html body.tcemg-cv-iframe-doc #formulario .ui-dialog .ui-dialog-titlebar .ui-dialog-titlebar-close {
                        position: static !important;
                        float: none !important;
                        margin: 0 0 0 auto !important;
                        width: 26px !important;
                        height: 26px !important;
                        border-radius: 7px !important;
                        background: transparent !important;
                        border: 1px solid transparent !important;
                        display: inline-flex !important;
                        align-items: center !important;
                        justify-content: center !important;
                    }
                    html body.tcemg-cv-iframe-doc .ui-dialog .ui-dialog-content,
                    html body.tcemg-cv-iframe-doc #formulario .ui-dialog .ui-dialog-content {
                        background: ${t.surface} !important;
                        background-color: ${t.surface} !important;
                        background-image: none !important;
                        color: ${t.textSecondary} !important;
                        padding: 18px 20px !important;
                        font-size: 13px !important;
                        line-height: 1.5 !important;
                        text-align: center !important;
                        height: auto !important;
                    }
                    html body.tcemg-cv-iframe-doc .ui-confirm-dialog .ui-dialog-content:has(.ui-confirm-dialog-message:empty):not(:has(button)) {
                        display: none !important;
                    }
                    html body.tcemg-cv-iframe-doc .ui-dialog .ui-dialog-buttonpane,
                    html body.tcemg-cv-iframe-doc #formulario .ui-dialog .ui-dialog-buttonpane {
                        background: ${t.surfaceAlt} !important;
                        background-color: ${t.surfaceAlt} !important;
                        background-image: none !important;
                        border: 0 !important;
                        border-top: 1px solid ${t.border} !important;
                        margin: 0 !important;
                        padding: 12px 18px !important;
                        display: flex !important;
                        align-items: center !important;
                        justify-content: center !important;
                        gap: 10px !important;
                    }
                    html body.tcemg-cv-iframe-doc .ui-dialog button.ui-button:not(.ui-button-icon-only),
                    html body.tcemg-cv-iframe-doc #formulario .ui-dialog button.ui-button:not(.ui-button-icon-only),
                    html body.tcemg-cv-iframe-doc .ui-confirm-dialog button.ui-button:not(.ui-button-icon-only),
                    html body.tcemg-cv-iframe-doc #formulario .ui-confirm-dialog button.ui-button:not(.ui-button-icon-only) {
                        display: inline-flex !important;
                        align-items: center !important;
                        justify-content: center !important;
                        min-width: 88px !important;
                        min-height: 36px !important;
                        height: 36px !important;
                        padding: 0 18px !important;
                        margin: 0 4px !important;
                        border-radius: 9px !important;
                        font-family: 'Montserrat', 'Segoe UI', -apple-system, BlinkMacSystemFont, Roboto, sans-serif !important;
                        font-size: 13px !important;
                        font-weight: 600 !important;
                        background: ${t.brand} !important;
                        background-color: ${t.brand} !important;
                        background-image: none !important;
                        border: 1px solid ${t.brand} !important;
                        color: ${t.btnText} !important;
                        text-shadow: none !important;
                        box-shadow: 0 1px 2px rgba(15, 23, 42, 0.12) !important;
                        cursor: pointer !important;
                    }
                    html body.tcemg-cv-iframe-doc .ui-dialog button.ui-button:not(.ui-button-icon-only):hover,
                    html body.tcemg-cv-iframe-doc #formulario .ui-dialog button.ui-button:not(.ui-button-icon-only):hover {
                        background: ${t.brandDark} !important;
                        background-color: ${t.brandDark} !important;
                        border-color: ${t.brandDark} !important;
                        color: ${t.btnText} !important;
                    }
                    html body.tcemg-cv-iframe-doc .ui-dialog button.ui-button:not(.ui-button-icon-only) .ui-button-text,
                    html body.tcemg-cv-iframe-doc #formulario .ui-dialog button.ui-button:not(.ui-button-icon-only) .ui-button-text {
                        padding: 0 !important;
                        color: inherit !important;
                        background: transparent !important;
                        text-shadow: none !important;
                    }
                    /* Botão secundário (Não / Cancelar) nos diálogos de confirmação */
                    html body.tcemg-cv-iframe-doc .ui-dialog button.ui-button:not(.ui-button-icon-only):not(:first-of-type),
                    html body.tcemg-cv-iframe-doc #formulario .ui-dialog button.ui-button:not(.ui-button-icon-only):not(:first-of-type),
                    html body.tcemg-cv-iframe-doc .ui-confirm-dialog button.ui-confirmdialog-no,
                    html body.tcemg-cv-iframe-doc #formulario .ui-confirm-dialog button.ui-confirmdialog-no {
                        background: ${t.surface} !important;
                        background-color: ${t.surface} !important;
                        border: 1px solid ${t.borderStrong} !important;
                        color: ${t.text} !important;
                    }
                    html body.tcemg-cv-iframe-doc .ui-dialog button.ui-button:not(.ui-button-icon-only):not(:first-of-type):hover,
                    html body.tcemg-cv-iframe-doc #formulario .ui-dialog button.ui-button:not(.ui-button-icon-only):not(:first-of-type):hover,
                    html body.tcemg-cv-iframe-doc .ui-confirm-dialog button.ui-confirmdialog-no:hover,
                    html body.tcemg-cv-iframe-doc #formulario .ui-confirm-dialog button.ui-confirmdialog-no:hover {
                        background: ${t.surfaceAlt} !important;
                        background-color: ${t.surfaceAlt} !important;
                        border-color: ${t.brandBorder} !important;
                        color: ${t.brandText} !important;
                    }
                `;

                CurriculumVitae._vincularBotaoVoltarIframe(doc);
                CurriculumVitae._ajustarLayoutCamposIframe(doc);
                CurriculumVitae._ajustarDialogosIframe(doc);

                // Reaplica layout, diálogos de confirmação e ordem do <style> após updates AJAX e abertura de confirmDialog
                if (doc.documentElement.dataset.tcCvObs !== '1') {
                    doc.documentElement.dataset.tcCvObs = '1';
                    let reaplicando = false;
                    const obs = new MutationObserver(() => {
                        if (reaplicando || !doc.body) return;
                        reaplicando = true;
                        try {
                            if (!doc.body.classList.contains('tcemg-cv-iframe-doc')) {
                                doc.body.classList.add('tcemg-cv-iframe-doc');
                            }
                            const styleEl = doc.getElementById('tcemg-cv-iframe-style');
                            if (styleEl && doc.head && doc.head.lastElementChild !== styleEl) {
                                doc.head.appendChild(styleEl);
                            }
                            CurriculumVitae._vincularBotaoVoltarIframe(doc);
                            CurriculumVitae._ajustarLayoutCamposIframe(doc);
                            CurriculumVitae._ajustarDialogosIframe(doc);
                        } finally {
                            reaplicando = false;
                        }
                    });
                    obs.observe(doc.body, {
                        childList: true,
                        subtree: true,
                        attributes: true,
                        attributeFilter: ['style', 'class']
                    });
                }
            } catch (_) {
                // Ignora indisponibilidade transitória durante navegação do iframe
            }
        },

        garantirModais() {
            if (!document.getElementById(CV_MODAL_ID)) {
                const modal = document.createElement('div');
                modal.id = CV_MODAL_ID;
                modal.setAttribute('role', 'dialog');
                modal.setAttribute('aria-modal', 'true');
                modal.innerHTML = `
                    <div class="tc-cv-modal-card">
                        <div class="tc-cv-modal-head">
                            <div>
                                <h3 class="tc-cv-modal-title" id="tc-cv-modal-title">Curriculum Vitae</h3>
                                <div class="tc-cv-modal-sub" id="tc-cv-modal-sub">Formulário oficial do SIGESP integrado ao tema ativo</div>
                            </div>
                            <button type="button" class="tc-cv-modal-close" id="tc-cv-modal-close" aria-label="Fechar">${Icons.close}</button>
                        </div>
                        <div class="tc-cv-iframe-wrap">
                            <div class="tc-cv-iframe-loading" id="tc-cv-iframe-loading">
                                <span class="tc-cv-spinner"></span>
                                <span id="tc-cv-iframe-loading-msg">Carregando formulário oficial do SIGESP...</span>
                            </div>
                            <iframe
                                id="tcemg-cv-iframe"
                                name="tcemg-cv-iframe"
                                title="Formulário Curriculum Vitae"
                                sandbox="allow-forms allow-scripts allow-same-origin allow-modals"
                            ></iframe>
                        </div>
                    </div>
                `;
                document.body.appendChild(modal);

                modal.addEventListener('click', (ev) => {
                    if (ev.target === modal) CurriculumVitae.fecharModal();
                });
                modal.querySelector('#tc-cv-modal-close')?.addEventListener('click', () => {
                    CurriculumVitae.fecharModal();
                });

                const iframe = modal.querySelector('#tcemg-cv-iframe');
                iframe?.addEventListener('load', () => CurriculumVitae._aoCarregarIframe(iframe));

                if (!CurriculumVitae._themeObserver && document.documentElement) {
                    CurriculumVitae._themeObserver = new MutationObserver(() => {
                        if (CurriculumVitae.modal.aberto && CurriculumVitae.modal.fase === 'form') {
                            CurriculumVitae.estilizarIframeForm(document.getElementById('tcemg-cv-iframe'));
                        }
                    });
                    CurriculumVitae._themeObserver.observe(document.documentElement, {
                        attributes: true,
                        attributeFilter: ['data-tc-theme', 'data-tc-mode']
                    });
                }
            }

            if (!document.getElementById('tcemg-cv-confirm')) {
                const conf = document.createElement('div');
                conf.id = 'tcemg-cv-confirm';
                conf.setAttribute('role', 'dialog');
                conf.setAttribute('aria-modal', 'true');
                conf.innerHTML = `
                    <div class="tc-cv-confirm-card">
                        <div class="tc-cv-modal-head">
                            <h3 class="tc-cv-modal-title">Confirmar exclusão</h3>
                            <button type="button" class="tc-cv-modal-close" id="tc-cv-confirm-close" aria-label="Fechar">${Icons.close}</button>
                        </div>
                        <div class="tc-cv-confirm-body">
                            <span id="tc-cv-confirm-msg">Tem certeza que deseja excluir este registro do seu Curriculum Vitae?</span>
                            <div class="tc-cv-confirm-item" id="tc-cv-confirm-item"></div>
                        </div>
                        <div class="tc-cv-confirm-foot">
                            <button type="button" class="tc-cv-btn" id="tc-cv-confirm-cancel">Cancelar</button>
                            <button type="button" class="tc-cv-btn is-danger" id="tc-cv-confirm-ok">Excluir registro</button>
                        </div>
                    </div>
                `;
                document.body.appendChild(conf);

                conf.addEventListener('click', (ev) => {
                    if (ev.target === conf && !CurriculumVitae.confirmacao.excluindo) {
                        CurriculumVitae.fecharConfirmacao();
                    }
                });
                conf.querySelector('#tc-cv-confirm-close')?.addEventListener('click', () => {
                    if (!CurriculumVitae.confirmacao.excluindo) CurriculumVitae.fecharConfirmacao();
                });
                conf.querySelector('#tc-cv-confirm-cancel')?.addEventListener('click', () => {
                    if (!CurriculumVitae.confirmacao.excluindo) CurriculumVitae.fecharConfirmacao();
                });
                conf.querySelector('#tc-cv-confirm-ok')?.addEventListener('click', () => {
                    CurriculumVitae.executarExclusaoConfirmada();
                });
            }
        },

        _limparTimeoutModal() {
            if (CurriculumVitae.modal.timeoutId) {
                clearTimeout(CurriculumVitae.modal.timeoutId);
                CurriculumVitae.modal.timeoutId = null;
            }
        },

        _aoCarregarIframe(iframe) {
            if (!CurriculumVitae.modal.aberto) return;
            let href = '';
            let doc = null;
            try {
                href = iframe.contentWindow?.location?.href || '';
                doc = iframe.contentDocument || null;
            } catch (_) {
                return;
            }
            if (!href || href === 'about:blank') return;

            if (/login/i.test(href) || /IDENTIFICA[ÇC][ÃA]O DO USU[ÁA]RIO/i.test(doc?.body?.textContent || '')) {
                CurriculumVitae.fecharModal();
                Notifier.exibirToast(
                    'Sessão expirada',
                    'Faça login novamente para adicionar ou editar informações do currículo.',
                    'warning'
                );
                return;
            }

            if (/\/gerarHash\//i.test(href)) {
                // Aguarda o redirecionamento intermediário /gerarHash/ concluir dentro do iframe sandboxed
                return;
            }

            const temTabelaListagem = Boolean(doc?.getElementById('formulario:tabelaResultado'));
            const temBotaoSalvar = Boolean(
                doc?.querySelector('.salvar_tela_insercao, button[id*="Salvar"], button[id*="salvar"], button.btn_salvar')
            );
            const ehTelaFormulario = /manterCurriculum/i.test(href) || (temBotaoSalvar && !temTabelaListagem);
            const ehTelaPesquisa = /pesquisarCurriculum/i.test(href) || temTabelaListagem;

            if (ehTelaFormulario) {
                CurriculumVitae._limparTimeoutModal();
                CurriculumVitae.modal.fase = 'form';
                CurriculumVitae.estilizarIframeForm(iframe);
                document.getElementById('tc-cv-iframe-loading')?.classList.add('is-hidden');
                return;
            }

            if (ehTelaPesquisa && CurriculumVitae.modal.fase === 'form') {
                // Formulário salvo com sucesso e SIGESP retornou à listagem!
                const secaoKey = CurriculumVitae.modal.secaoKey;
                const secao = CurriculumVitae.obterSecao(secaoKey);
                CurriculumVitae.fecharModal({ ignorarRecargaAjax: true });
                Notifier.exibirToast(
                    'Currículo atualizado',
                    `${secao?.titulo || 'Seção'} salva com sucesso no SIGESP.`,
                    'success'
                );
                if (secaoKey) {
                    CurriculumVitae.carregarSecao(secaoKey);
                }
                return;
            }

            if (ehTelaPesquisa && CurriculumVitae.modal.fase === 'loading') {
                // Fallback de segurança: se o SIGESP devolveu a tela de listagem em vez do formulário,
                // aciona o botão Inserir dentro do próprio iframe sandboxed (1 tentativa) antes de exibir erro
                if (CurriculumVitae.modal.modo === 'inserir' && !CurriculumVitae.modal.tentouCliqueInterno && doc) {
                    const btnIns =
                        doc.querySelector('#formulario\\:panelOpcoes .btn_inserir, .btn_inserir') ||
                        Array.from(doc.querySelectorAll('#formulario\\:panelOpcoes button, button')).find((b) => {
                            const txt = PortalClient._normalizarTexto(b.textContent || b.value || '');
                            return txt === 'inserir' || txt === 'novo';
                        });
                    if (btnIns) {
                        CurriculumVitae.modal.tentouCliqueInterno = true;
                        btnIns.click();
                        return;
                    }
                }
                CurriculumVitae.fecharModal();
                Notifier.exibirToast(
                    'Não foi possível abrir o formulário',
                    'O portal retornou a listagem em vez do formulário de edição. Tente novamente ou use "Ver menu original".',
                    'warning'
                );
            }
        },

        _submeterFormNoIframe(iframe, ctx, camposSubmit, btnName) {
            if (!iframe) return;
            const targetName = 'tcemg-cv-iframe';
            iframe.setAttribute('name', targetName);
            try {
                if (iframe.contentWindow) {
                    iframe.contentWindow.name = targetName;
                }
            } catch (_) {
                // Ignora se indisponível
            }

            const form = document.createElement('form');
            form.method = 'POST';
            form.action = ctx.action;
            form.target = targetName;
            if (ctx.enctype) form.enctype = ctx.enctype;
            form.style.display = 'none';

            Object.entries(camposSubmit).forEach(([k, v]) => {
                const inp = document.createElement('input');
                inp.type = 'hidden';
                inp.name = k;
                inp.value = String(v ?? '');
                form.appendChild(inp);
            });
            const btnInp = document.createElement('input');
            btnInp.type = 'hidden';
            btnInp.name = btnName;
            btnInp.value = '';
            form.appendChild(btnInp);

            document.body.appendChild(form);
            form.submit();
            setTimeout(() => form.remove(), 1500);
        },

        async abrirModalFormulario(secaoKey, modo, item = null) {
            const secao = CurriculumVitae.obterSecao(secaoKey);
            if (!secao) return;

            if (window.location.protocol === 'file:') {
                Notifier.exibirToast(
                    'Prévia local',
                    `No Portal do Servidor real, este botão abre o formulário oficial de "${secao.titulo}" em modal tematizado.`,
                    'info'
                );
                return;
            }

            CurriculumVitae.garantirModais();
            CurriculumVitae._limparTimeoutModal();
            const seq = ++CurriculumVitae._modalSeq;
            CurriculumVitae.modal = {
                aberto: true,
                secaoKey,
                modo,
                fase: 'loading',
                item,
                seq,
                tentouCliqueInterno: false,
                timeoutId: null
            };

            const modal = document.getElementById(CV_MODAL_ID);
            const titleEl = document.getElementById('tc-cv-modal-title');
            const subEl = document.getElementById('tc-cv-modal-sub');
            const loadEl = document.getElementById('tc-cv-iframe-loading');
            const loadMsg = document.getElementById('tc-cv-iframe-loading-msg');
            const iframe = document.getElementById('tcemg-cv-iframe');

            if (titleEl) {
                titleEl.textContent = `${modo === 'editar' ? 'Editar' : 'Adicionar'} ${secao.titulo}`;
            }
            if (subEl) {
                subEl.textContent =
                    modo === 'editar'
                        ? CurriculumVitae._tituloResumoItem(secaoKey, item) ||
                          'Alteração integrada ao formulário oficial do SIGESP'
                        : 'Inclusão integrada ao formulário oficial do SIGESP';
            }
            if (loadMsg) {
                loadMsg.textContent = `Carregando formulário de ${secao.titulo}...`;
            }
            if (loadEl) loadEl.classList.remove('is-hidden');
            if (iframe) iframe.src = 'about:blank';
            modal?.classList.add('is-open');

            try {
                // Evita corrida de sessão/hash JSF com o carregamento paralelo inicial das 6 seções
                if (CurriculumVitae._promessaCarregamento) {
                    await CurriculumVitae._promessaCarregamento.catch(() => {});
                }
                if (!CurriculumVitae.modal.aberto || CurriculumVitae.modal.seq !== seq) return;

                const ctx = await PortalClient.inicializarSubtelaCurriculum(secao.rotulosSubmenu);
                if (!CurriculumVitae.modal.aberto || CurriculumVitae.modal.seq !== seq) return;

                let camposSubmit = { ...ctx.campos };
                let btnName = ctx.botoes.inserir;
                let btnMeta = ctx.botoes.meta?.inserir || null;

                if (modo === 'editar') {
                    if (!item?.rowKey) {
                        throw new Error('Registro selecionado não possui identificador (data-rk).');
                    }
                    const sel = await PortalClient.selecionarLinhaTabelaCurriculum(ctx, item.rowKey);
                    camposSubmit = sel.campos;
                    btnName = sel.botoes.editar;
                    btnMeta = sel.botoes.meta?.editar || null;
                }

                if (!btnName) {
                    throw new Error(
                        `Botão "${modo === 'editar' ? 'Editar' : 'Inserir'}" não localizado na subtela oficial.`
                    );
                }

                if (!CurriculumVitae.modal.aberto || CurriculumVitae.modal.seq !== seq) return;

                // Resolve POST + /gerarHash/ via fetch antes de carregar o iframe, impedindo que scripts de redirect escapem para a janela principal
                const resolvido = await PortalClient.resolverFormularioCurriculum(
                    ctx,
                    camposSubmit,
                    btnName,
                    btnMeta
                );

                if (!CurriculumVitae.modal.aberto || CurriculumVitae.modal.seq !== seq) return;

                CurriculumVitae.modal.timeoutId = setTimeout(() => {
                    if (
                        CurriculumVitae.modal.aberto &&
                        CurriculumVitae.modal.seq === seq &&
                        CurriculumVitae.modal.fase === 'loading'
                    ) {
                        CurriculumVitae.fecharModal();
                        Notifier.exibirToast(
                            'Tempo esgotado ao carregar formulário',
                            'O SIGESP demorou para responder. Tente novamente ou use "Ver menu original".',
                            'warning'
                        );
                    }
                }, 20000);

                if (resolvido?.tipo === 'url' && resolvido.url && iframe) {
                    iframe.src = resolvido.url;
                } else {
                    // Fallback para JSF forward puro (sem redirect): submete diretamente no iframe sandboxed
                    CurriculumVitae._submeterFormNoIframe(iframe, ctx, camposSubmit, btnName);
                }
            } catch (err) {
                if (CurriculumVitae.modal.seq !== seq) return;
                CurriculumVitae.fecharModal();
                Notifier.exibirToast(
                    'Não foi possível abrir o formulário',
                    err?.message || 'Use "Ver menu original" para acessar a subtela diretamente.',
                    'warning'
                );
            }
        },

        fecharModal({ ignorarRecargaAjax = false } = {}) {
            CurriculumVitae._limparTimeoutModal();
            const secaoSalvaAjax =
                !ignorarRecargaAjax && CurriculumVitae.modal.salvouViaAjax
                    ? CurriculumVitae.modal.secaoKey
                    : null;
            const modal = document.getElementById(CV_MODAL_ID);
            const iframe = document.getElementById('tcemg-cv-iframe');
            modal?.classList.remove('is-open');
            if (iframe) iframe.src = 'about:blank';
            CurriculumVitae.modal = {
                aberto: false,
                secaoKey: null,
                modo: null,
                fase: 'idle',
                item: null,
                seq: CurriculumVitae._modalSeq,
                tentouCliqueInterno: false,
                salvouViaAjax: false,
                timeoutId: null
            };
            if (secaoSalvaAjax) {
                CurriculumVitae.carregarSecao(secaoSalvaAjax);
            }
        },

        abrirConfirmacaoExclusao(secaoKey, item) {
            const secao = CurriculumVitae.obterSecao(secaoKey);
            if (!secao || !item) return;

            if (window.location.protocol === 'file:') {
                Notifier.exibirToast(
                    'Prévia local',
                    `No Portal do Servidor real, a exclusão remove "${CurriculumVitae._tituloResumoItem(secaoKey, item)}" via AJAX oficial do SIGESP.`,
                    'info'
                );
                return;
            }

            CurriculumVitae.garantirModais();
            CurriculumVitae.confirmacao = { secaoKey, item, excluindo: false };
            const conf = document.getElementById('tcemg-cv-confirm');
            const msg = document.getElementById('tc-cv-confirm-msg');
            const itemBox = document.getElementById('tc-cv-confirm-item');
            const okBtn = document.getElementById('tc-cv-confirm-ok');

            if (msg) {
                msg.textContent = `Deseja remover este registro de ${secao.titulo}? Essa ação será gravada diretamente no SIGESP.`;
            }
            if (itemBox) {
                itemBox.textContent = CurriculumVitae._tituloResumoItem(secaoKey, item);
            }
            if (okBtn) {
                okBtn.disabled = false;
                okBtn.textContent = 'Excluir registro';
            }
            conf?.classList.add('is-open');
        },

        fecharConfirmacao() {
            document.getElementById('tcemg-cv-confirm')?.classList.remove('is-open');
            CurriculumVitae.confirmacao = { secaoKey: null, item: null, excluindo: false };
        },

        async executarExclusaoConfirmada() {
            const { secaoKey, item, excluindo } = CurriculumVitae.confirmacao;
            if (!secaoKey || !item || excluindo) return;
            const secao = CurriculumVitae.obterSecao(secaoKey);
            if (!secao) return;

            CurriculumVitae.confirmacao.excluindo = true;
            const okBtn = document.getElementById('tc-cv-confirm-ok');
            if (okBtn) {
                okBtn.disabled = true;
                okBtn.textContent = 'Excluindo...';
            }

            try {
                await PortalClient.excluirRegistroCurriculum(secao.rotulosSubmenu, item.rowKey);
                CurriculumVitae.fecharConfirmacao();
                Notifier.exibirToast(
                    'Registro excluído',
                    `Item removido de ${secao.titulo} com sucesso.`,
                    'success'
                );
                await CurriculumVitae.carregarSecao(secaoKey);
            } catch (err) {
                CurriculumVitae.confirmacao.excluindo = false;
                if (okBtn) {
                    okBtn.disabled = false;
                    okBtn.textContent = 'Excluir registro';
                }
                Notifier.exibirToast(
                    'Não foi possível excluir',
                    err?.message || 'Tente novamente ou use "Ver menu original".',
                    'warning'
                );
            }
        },

        imprimirCurriculo() {
            const perfil = state.perfil || Parsers.perfil(document) || {};
            const win = window.open('', '_blank');
            if (!win) {
                Notifier.exibirToast(
                    'Pop-up bloqueado',
                    'Permita pop-ups para o portal para gerar a versão de impressão/PDF do currículo.',
                    'warning'
                );
                return;
            }

            const secHtml = CurriculumVitae.SECOES.map((s) => {
                const itens = CurriculumVitae.estado[s.key]?.itens || [];
                if (!itens.length) return '';
                const linhas = itens
                    .map((it) => {
                        if (s.key === 'experiencia') {
                            return `<div class="it"><strong>${Utils.escapeHtml(it.funcao)}</strong><div class="sub">${Utils.escapeHtml([it.instituicao, it.area].filter(Boolean).join(' · '))}</div><div class="meta">${Utils.escapeHtml(`${it.inicio || '—'} – ${it.fim || 'Atual'}`)}</div></div>`;
                        }
                        if (s.key === 'instrucao') {
                            return `<div class="it"><strong>${Utils.escapeHtml([it.nivel, it.curso || it.escolaridade].filter(Boolean).join(' — '))}</strong><div class="meta">${Utils.escapeHtml([it.categoria, it.escolaridade, it.ano ? `Conclusão: ${it.ano}` : ''].filter(Boolean).join(' · '))}</div></div>`;
                        }
                        if (s.key === 'treinamentos') {
                            return `<div class="it"><strong>${Utils.escapeHtml(it.curso)}</strong><div class="meta">${Utils.escapeHtml([it.instituicao, it.horasRaw ? `${it.horasRaw}h` : '', [it.inicio, it.conclusao].filter(Boolean).join(' – ')].filter(Boolean).join(' · '))}</div></div>`;
                        }
                        if (s.key === 'conhecimentos') {
                            return `<div class="it"><strong>${Utils.escapeHtml(it.conhecimento)}</strong>${it.nivel ? ` (${Utils.escapeHtml(it.nivel)})` : ''}${it.descricao ? `<div class="meta">${Utils.escapeHtml(it.descricao)}</div>` : ''}</div>`;
                        }
                        if (s.key === 'publicacoes') {
                            return `<div class="it"><strong>${Utils.escapeHtml(it.titulo)}</strong><div class="meta">${Utils.escapeHtml([it.veiculo, it.area, it.data].filter(Boolean).join(' · '))}</div></div>`;
                        }
                        return `<div class="it"><strong>${Utils.escapeHtml(it.interesse)}</strong>${it.lotacao ? `<div class="meta">Lotação de interesse: ${Utils.escapeHtml(it.lotacao)}</div>` : ''}</div>`;
                    })
                    .join('');
                return `<section><h2>${Utils.escapeHtml(s.titulo)}</h2>${linhas}</section>`;
            })
                .filter(Boolean)
                .join('');

            const nome = Utils.escapeHtml(perfil.nome || 'Servidor(a) TCE-MG');
            const cargo = Utils.escapeHtml(perfil.cargo || '');
            const meta = Utils.escapeHtml(
                [perfil.matricula ? `Matrícula ${perfil.matricula}` : '', perfil.lotacao || '']
                    .filter(Boolean)
                    .join(' · ')
            );
            const dataHoje = new Date().toLocaleDateString('pt-BR');

            win.document.open();
            win.document.write(
                `<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8"><title>Curriculum Vitae — ${nome}</title>` +
                    `<style>*{box-sizing:border-box}body{margin:0;padding:28px 36px;font-family:'Segoe UI',Arial,sans-serif;color:#111827;background:#fff;line-height:1.45;}` +
                    `.bar{display:flex;justify-content:flex-end;gap:8px;margin-bottom:18px;padding-bottom:12px;border-bottom:1px solid #E5E7EB;}` +
                    `.bar button{padding:7px 14px;border-radius:8px !important;border:1px solid #9A1E1E;background:#9A1E1E;color:#fff;font-weight:600;cursor:pointer;font-size:12.5px;}` +
                    `header{border-bottom:2.5px solid #9A1E1E;padding-bottom:12px;margin-bottom:18px;}` +
                    `h1{margin:0;font-size:22px;} .cargo{font-size:13.5px;color:#374151;margin-top:2px;font-weight:600;} .meta{font-size:12px;color:#6B7280;margin-top:4px;}` +
                    `section{margin-bottom:18px;page-break-inside:avoid;} h2{margin:0 0 8px;font-size:13px;text-transform:uppercase;letter-spacing:.06em;color:#9A1E1E;border-bottom:1px solid #E5E7EB;padding-bottom:4px;}` +
                    `.it{margin-bottom:8px;font-size:12.5px;} .sub{color:#374151;} footer{margin-top:24px;font-size:11px;color:#9CA3AF;text-align:right;}` +
                    `@media print{.bar{display:none!important}body{padding:0}}</style></head><body>` +
                    `<div class="bar"><button onclick="window.print()">Imprimir / Salvar PDF</button></div>` +
                    `<header><h1>${nome}</h1>${cargo ? `<div class="cargo">${cargo}</div>` : ''}${meta ? `<div class="meta">${meta}</div>` : ''}</header>` +
                    `${secHtml || '<p>Nenhum registro preenchido no Curriculum Vitae.</p>'}` +
                    `<footer>Gerado via Portal do Servidor TCE-MG em ${dataHoje}</footer>` +
                    `</body></html>`
            );
            win.document.close();
            setTimeout(() => {
                try {
                    win.focus();
                    win.print();
                } catch (_) {
                    // Usuário pode clicar no botão Imprimir manualmente
                }
            }, 300);
        },

        _localizarConteudoOriginal() {
            const porId = document.getElementById('formulario:divConteudo');
            if (porId) return porId;
            const form = document.getElementById('formulario');
            if (!form) return null;
            const linkMenu = form.querySelector('a[id*="CL_MN_TL_subMenu_"]');
            return (
                linkMenu?.closest('.ui-panel') ||
                linkMenu?.closest('.divPrincipal') ||
                linkMenu?.parentElement ||
                null
            );
        },

        _normalizarLayoutMenuOriginal(cont) {
            if (!cont) return;
            const limpar = (el) => {
                if (!el || !el.style) return;
                if (el.style.position === 'absolute') el.style.position = 'static';
                if (el.style.height && /^0(?:px)?$/i.test(el.style.height.trim())) el.style.height = 'auto';
                if (el.style.top) el.style.top = '';
                if (el.style.left) el.style.left = '';
                if (el.style.right) el.style.right = '';
                if (el.style.bottom) el.style.bottom = '';
                if (el.style.transform) el.style.transform = '';
                if (el.style.float) el.style.float = 'none';
            };
            limpar(cont);
            cont.querySelectorAll('.grid, .grid > *, .grid-item, .divPrincipalSemMargem, .divPrincipal, [style*="position"], [style*="height"]').forEach(limpar);
        },

        alternarMenuOriginal() {
            CurriculumVitae.mostrarMenuOriginal = !CurriculumVitae.mostrarMenuOriginal;
            const cont = CurriculumVitae._localizarConteudoOriginal();
            if (cont) {
                cont.classList.toggle('tcemg-cv-orig-hidden', !CurriculumVitae.mostrarMenuOriginal);
                if (CurriculumVitae.mostrarMenuOriginal) {
                    CurriculumVitae._normalizarLayoutMenuOriginal(cont);
                }
            }
            const btn = document.getElementById('tc-cv-btn-orig');
            if (btn) {
                btn.textContent = CurriculumVitae.mostrarMenuOriginal
                    ? 'Ocultar menu original'
                    : 'Ver menu original';
                btn.setAttribute('aria-expanded', String(CurriculumVitae.mostrarMenuOriginal));
            }
        },

        montar() {
            if (document.getElementById(CV_ROOT_ID)) return;
            const conteudoOrig = CurriculumVitae._localizarConteudoOriginal();
            const cab = document.getElementById('formulario:divCabecalho');
            const ancora = conteudoOrig || cab || document.querySelector('#formulario');
            if (!ancora) return;

            CurriculumVitae.injetarEstilos();
            document.body.classList.add('tcemg-cv-active');
            if (cab) {
                Array.from(cab.children).forEach((filho) => {
                    if (!filho.classList.contains('page-bar')) {
                        filho.classList.add('tcemg-ficha-hidden');
                    }
                });
            }

            const perfil = Parsers.perfil(document);
            state.perfil = perfil;
            if (perfil.dataExercicio) {
                Probatorio.salvarDataExercicio(perfil.matricula, perfil.dataExercicio);
            }
            NotificationCenter.sincronizarSubpagina(perfil);
            const iniciais = Utils.iniciais(perfil.nome);
            const emailM365 = M365Photo.extrairEmailUsuario();
            const cachedM365 = M365Photo.lerCache(emailM365);
            const fotoInicial = cachedM365 || perfil.fotoSrc;
            const avatarHtml = fotoInicial
                ? `<img src="${Utils.escapeHtml(fotoInicial)}" alt="${Utils.escapeHtml(perfil.nome)}" onerror="this.remove();" />`
                : Utils.escapeHtml(iniciais);

            const secExp = CurriculumVitae.obterSecao('experiencia');
            const secEdu = CurriculumVitae.obterSecao('instrucao');
            const secTrain = CurriculumVitae.obterSecao('treinamentos');
            const secSkills = CurriculumVitae.obterSecao('conhecimentos');
            const secPub = CurriculumVitae.obterSecao('publicacoes');
            const secInt = CurriculumVitae.obterSecao('interesses');

            const root = document.createElement('section');
            root.id = CV_ROOT_ID;
            root.setAttribute('aria-label', 'Curriculum Vitae Unificado');
            root.innerHTML = `
                <div class="tc-cv-card tc-cv-hero">
                    <div class="tc-cv-hero-top">
                        <div class="tc-cv-hero-left">
                            <div class="tc-cv-avatar" id="tc-cv-avatar">${avatarHtml}</div>
                            <div style="min-width:0;">
                                <div class="tc-cv-kicker">Curriculum Vitae · Banco de Talentos TCE-MG</div>
                                <h1 class="tc-cv-name">${Utils.escapeHtml(perfil.nome || 'Servidor(a)')}</h1>
                                ${perfil.cargo ? `<div class="tc-cv-role">${Utils.escapeHtml(perfil.cargo)}</div>` : ''}
                                <div class="tc-cv-pills">
                                    ${perfil.matricula ? `<span class="tc-cv-pill">${Icons.idBadge}<span>Matrícula ${Utils.escapeHtml(perfil.matricula)}</span></span>` : ''}
                                    ${
                                        perfil.lotacao
                                            ? `<button type="button" class="tc-cv-pill is-org" data-tc-open-org="${Utils.escapeHtml(perfil.lotacao)}" title="Ver hierarquia da unidade no SISORG">${Icons.building}<span>${Utils.escapeHtml(perfil.lotacao)}</span>${Icons.orgTree}</button>`
                                            : ''
                                    }
                                </div>
                            </div>
                        </div>
                        <div class="tc-cv-actions">
                            <button type="button" class="tc-cv-btn is-soft" id="tc-cv-btn-print" title="Gerar versão consolidada para impressão ou PDF">
                                ${Icons.printer}<span>Imprimir / PDF</span>
                            </button>
                            <button type="button" class="tc-cv-btn" id="tc-cv-btn-refresh" title="Recarregar todas as 6 seções">
                                ${Icons.refresh}<span>Atualizar</span>
                            </button>
                            <button type="button" class="tc-cv-btn is-muted" id="tc-cv-btn-orig" title="Exibir ou ocultar o menu de subtelas original do SIGESP">
                                Ver menu original
                            </button>
                        </div>
                    </div>
                    <div class="tc-cv-meta-bar">
                        <nav class="tc-cv-anchors" id="tc-cv-anchors" aria-label="Navegação rápida das seções do currículo"></nav>
                        <div class="tc-cv-progress">
                            <span id="tc-cv-prog-text">Carregando...</span>
                            <div class="tc-cv-progress-track">
                                <div class="tc-cv-progress-fill" id="tc-cv-prog-fill" style="width:0%"></div>
                            </div>
                        </div>
                    </div>
                </div>
                ${CurriculumVitae._renderSecaoCard(secExp)}
                ${CurriculumVitae._renderSecaoCard(secEdu)}
                ${CurriculumVitae._renderSecaoCard(secTrain)}
                ${CurriculumVitae._renderSecaoCard(secSkills)}
                <div class="tc-cv-pair-grid">
                    ${CurriculumVitae._renderSecaoCard(secPub)}
                    ${CurriculumVitae._renderSecaoCard(secInt)}
                </div>
            `;

            if (conteudoOrig) {
                conteudoOrig.classList.add('tcemg-cv-orig-hidden');
                conteudoOrig.after(root);
            } else {
                ancora.after(root);
            }

            CurriculumVitae.atualizarCabecalhoHero();
            M365Photo.enriquecerAvatar(root.querySelector('#tc-cv-avatar'), perfil.nome);
            CurriculumVitae._vincularEventos(root);
            CurriculumVitae.carregarTodas();
        },

        _vincularEventos(root) {
            root.addEventListener('click', (event) => {
                const btnOrg = event.target.closest('[data-tc-open-org]');
                if (btnOrg) {
                    event.preventDefault();
                    event.stopPropagation();
                    SisorgOrg.abrir(btnOrg.getAttribute('data-tc-open-org'));
                    return;
                }

                if (event.target.closest('#tc-cv-btn-print')) {
                    event.preventDefault();
                    event.stopPropagation();
                    CurriculumVitae.imprimirCurriculo();
                    return;
                }

                if (event.target.closest('#tc-cv-btn-refresh')) {
                    event.preventDefault();
                    event.stopPropagation();
                    CurriculumVitae.carregarTodas();
                    return;
                }

                if (event.target.closest('#tc-cv-btn-orig')) {
                    event.preventDefault();
                    event.stopPropagation();
                    CurriculumVitae.alternarMenuOriginal();
                    return;
                }

                if (event.target.closest('#tc-cv-toggle-train')) {
                    event.preventDefault();
                    event.stopPropagation();
                    CurriculumVitae.expandirTreinamentos = !CurriculumVitae.expandirTreinamentos;
                    CurriculumVitae.atualizarSecaoDom('treinamentos');
                    return;
                }

                const btnRetry = event.target.closest('[data-tc-cv-retry]');
                if (btnRetry) {
                    event.preventDefault();
                    event.stopPropagation();
                    CurriculumVitae.carregarSecao(btnRetry.getAttribute('data-tc-cv-retry'));
                    return;
                }

                const btnAdd = event.target.closest('[data-tc-cv-add]');
                if (btnAdd) {
                    event.preventDefault();
                    event.stopPropagation();
                    CurriculumVitae.abrirModalFormulario(btnAdd.getAttribute('data-tc-cv-add'), 'inserir');
                    return;
                }

                const btnEdit = event.target.closest('[data-tc-cv-edit]');
                if (btnEdit) {
                    event.preventDefault();
                    event.stopPropagation();
                    const key = btnEdit.getAttribute('data-tc-cv-edit');
                    const rk = btnEdit.getAttribute('data-tc-cv-rk');
                    const item = (CurriculumVitae.estado[key]?.itens || []).find((x) => x.rowKey === rk);
                    CurriculumVitae.abrirModalFormulario(key, 'editar', item);
                    return;
                }

                const btnDel = event.target.closest('[data-tc-cv-del]');
                if (btnDel) {
                    event.preventDefault();
                    event.stopPropagation();
                    const key = btnDel.getAttribute('data-tc-cv-del');
                    const rk = btnDel.getAttribute('data-tc-cv-rk');
                    const item = (CurriculumVitae.estado[key]?.itens || []).find((x) => x.rowKey === rk);
                    CurriculumVitae.abrirConfirmacaoExclusao(key, item);
                }
            });

            document.addEventListener('keydown', (ev) => {
                if (ev.key !== 'Escape') return;
                if (CurriculumVitae.modal.aberto) {
                    CurriculumVitae.fecharModal();
                } else if (CurriculumVitae.confirmacao.secaoKey && !CurriculumVitae.confirmacao.excluindo) {
                    CurriculumVitae.fecharConfirmacao();
                }
            });
        },

        init() {
            if (CurriculumVitae.inicializado || !CurriculumVitae.ehPaginaCurriculum()) return;
            CurriculumVitae.inicializado = true;
            CurriculumVitae.montar();
        }
    };
    /* =========================================================================
       13. BOOTSTRAP (Executa no DOMContentLoaded — muito antes do document_idle)
    ========================================================================= */

    function iniciarAplicacao() {
        if (window !== window.top) return;
        if (document.title) {
            ORIGINAL_TITLE = document.title;
        }
        let ehLogin = false;
        try {
            if (ehPaginaLogin()) {
                ehLogin = true;
                aplicarEstiloLogin();
            } else if (ehPaginaInicial()) {
                if (montarEstruturaBase()) {
                    carregarTudo();
                }
            } else {
                document.body.classList.add('tcemg-subpage-active');
                injetarEstilosGlobais();
                montarBotaoInicioHeader();
                NotificationCenter.montarBotaoBarraSuperior({ temBotaoInicio: true });
                montarPerfilSlimSubpagina();
                iniciarObservadorSlimSubpagina();
                FrequenciaAnual.iniciarSeAplicavel();
                CurriculumVitae.init();
            }
        } finally {
            AntiFouc.reordenarEstilosNoHead();
            AntiFouc.concluir({ ehLogin });
        }
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', iniciarAplicacao, { once: true });
    } else {
        iniciarAplicacao();
    }
})();
