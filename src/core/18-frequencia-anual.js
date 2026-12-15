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
            style.textContent = `/*__CSS:frequencia-anual.css__*/`;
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

