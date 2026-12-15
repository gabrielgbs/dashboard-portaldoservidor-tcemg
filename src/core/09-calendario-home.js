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

