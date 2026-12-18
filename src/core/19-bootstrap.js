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
