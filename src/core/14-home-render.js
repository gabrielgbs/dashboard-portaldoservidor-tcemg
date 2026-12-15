    /* =========================================================================
       8. ESTILOS SCOPED (Paleta TCEMG + Microsoft 365 / LinkedIn)
    ========================================================================= */

    function injetarEstilos() {
        if (document.getElementById(STYLE_ID)) return;

        const style = document.createElement('style');
        style.id = STYLE_ID;
        style.textContent = `/*__CSS:home.css__*/`;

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

