    /* =========================================================================
       1. CONFIGURAÇÃO & CONTRATOS DO PORTAL
       (Separado da UI para facilitar futura migração para extensão Chromium)
    ========================================================================= */

    const ROOT_ID = 'tcemg-dash-root';
    const APP_VERSION = '1.15.0';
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

