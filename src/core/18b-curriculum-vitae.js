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
            style.textContent = `/*__CSS:curriculum-vitae.css__*/`;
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
