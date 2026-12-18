    /* =========================================================================
       12D. CURRICULUM VITAE UNIFICADO (ESTILO LINKEDIN / LATTES — PROPOSTA A)
       Consolida as 6 subtelas (pesquisarCurriculum*.jsf) em uma página única
       com adição/edição em modal iframe estilizado e exclusão via AJAX oficial
    ========================================================================= */

    const CurriculumVitae = {
        inicializado: false,
        mostrarMenuOriginal: false,
        expandirTreinamentos: false,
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
            item: null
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
            await Promise.allSettled(
                CurriculumVitae.SECOES.map((s) => CurriculumVitae.carregarSecao(s.key))
            );
            if (btnRef) btnRef.classList.remove('is-spinning');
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

        estilizarIframeForm(iframe) {
            if (!iframe) return;
            try {
                const doc = iframe.contentDocument;
                if (!doc || !doc.head || !doc.documentElement) return;
                const t = lerTokensTemaParaAba();
                const scheme = document.documentElement.getAttribute('data-tc-theme') || 'institucional';
                const mode = document.documentElement.getAttribute('data-tc-mode') || 'light';
                doc.documentElement.setAttribute('data-tc-theme', scheme);
                doc.documentElement.setAttribute('data-tc-mode', mode);

                let st = doc.getElementById('tcemg-cv-iframe-style');
                if (!st) {
                    st = doc.createElement('style');
                    st.id = 'tcemg-cv-iframe-style';
                    doc.head.appendChild(st);
                }
                st.textContent = `
                    html, body {
                        margin: 0 !important;
                        padding: 0 !important;
                        background: ${t.surface} !important;
                        color: ${t.text} !important;
                        font-family: 'Segoe UI', -apple-system, BlinkMacSystemFont, Roboto, sans-serif !important;
                    }
                    .page-header, .page-sidebar-wrapper, .page-sidebar, .page-bar,
                    .page-footer, .divPrincipalFicha, #formulario\\:divCabecalho,
                    .navbar, .scroll-to-top {
                        display: none !important;
                    }
                    .page-container, .page-content-wrapper, .page-content,
                    #formulario, #formulario\\:divConteudo, .divPrincipal {
                        margin: 0 !important;
                        padding: 0 !important;
                        width: 100% !important;
                        max-width: 100% !important;
                        min-height: 0 !important;
                        background: transparent !important;
                        border: 0 !important;
                        box-shadow: none !important;
                    }
                    #formulario\\:divConteudo {
                        padding: 16px 20px 22px !important;
                    }
                    fieldset, .ui-fieldset, .ui-panel, .ui-panel-content {
                        background: transparent !important;
                        border: 0 !important;
                        padding: 0 !important;
                        margin: 0 !important;
                        box-shadow: none !important;
                        color: ${t.text} !important;
                    }
                    fieldset > legend, .ui-fieldset-legend {
                        display: none !important;
                    }
                    label, .ui-outputlabel, .campoFormulario label {
                        color: ${t.text} !important;
                        font-size: 12.5px !important;
                        font-weight: 600 !important;
                        margin-bottom: 4px !important;
                    }
                    .campoFormulario {
                        margin-bottom: 12px !important;
                        float: none !important;
                        width: 100% !important;
                    }
                    input[type="text"], input[type="number"], textarea, select,
                    .ui-inputfield, .ui-autocomplete-input {
                        background: ${t.bg} !important;
                        color: ${t.text} !important;
                        border: 1px solid ${t.border} !important;
                        border-radius: 8px !important;
                        padding: 7px 10px !important;
                        font-size: 13px !important;
                        box-shadow: none !important;
                        width: 100% !important;
                        max-width: 100% !important;
                        box-sizing: border-box !important;
                    }
                    textarea, .ui-inputtextarea {
                        min-height: 76px !important;
                    }
                    .ui-autocomplete {
                        display: inline-flex !important;
                        width: 100% !important;
                        position: relative !important;
                    }
                    .ui-autocomplete > button.ui-button-icon-only {
                        background: ${t.surface} !important;
                        border: 1px solid ${t.border} !important;
                        color: ${t.text} !important;
                        border-radius: 0 8px 8px 0 !important;
                        height: auto !important;
                    }
                    .ui-autocomplete-panel, .ui-datepicker {
                        background: ${t.surface} !important;
                        color: ${t.text} !important;
                        border: 1px solid ${t.border} !important;
                        border-radius: 10px !important;
                        box-shadow: 0 12px 30px rgba(0, 0, 0, 0.25) !important;
                    }
                    .ui-autocomplete-list-item, .ui-autocomplete-item {
                        color: ${t.text} !important;
                        padding: 7px 10px !important;
                    }
                    .ui-autocomplete-item.ui-state-highlight,
                    .ui-autocomplete-list-item.ui-state-highlight {
                        background: ${t.brandSoft} !important;
                        color: ${t.brandText} !important;
                    }
                    .botoes_acao, .box_botoes {
                        margin-top: 16px !important;
                        padding-top: 14px !important;
                        border-top: 1px solid ${t.border} !important;
                        width: 100% !important;
                    }
                    button.ui-button:not(.ui-button-icon-only),
                    input[type="submit"], .salvar_tela_insercao, .voltar_tela_insercao {
                        border-radius: 9px !important;
                        padding: 8px 16px !important;
                        font-size: 13px !important;
                        font-weight: 600 !important;
                        cursor: pointer !important;
                        text-shadow: none !important;
                        box-shadow: none !important;
                        background-image: none !important;
                    }
                    .salvar_tela_insercao, button[id*="Salvar"], button.btn_salvar {
                        background: ${t.brand} !important;
                        border: 1px solid ${t.brand} !important;
                        color: ${t.btnText} !important;
                    }
                    .voltar_tela_insercao {
                        background: ${t.bg} !important;
                        border: 1px solid ${t.border} !important;
                        color: ${t.text} !important;
                    }
                    .ui-messages-error {
                        background: rgba(220, 38, 38, 0.12) !important;
                        border: 1px solid rgba(220, 38, 38, 0.35) !important;
                        border-radius: 9px !important;
                        padding: 10px 12px !important;
                        margin-bottom: 12px !important;
                    }
                `;

                // Intercepta o botão Voltar dentro do iframe para fechar o modal suavemente
                doc.querySelectorAll('.voltar_tela_insercao').forEach((btnVoltar) => {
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
                });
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
                            <iframe id="tcemg-cv-iframe" name="tcemg-cv-iframe" title="Formulário Curriculum Vitae"></iframe>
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

        _aoCarregarIframe(iframe) {
            if (!CurriculumVitae.modal.aberto) return;
            let href = '';
            try {
                href = iframe.contentWindow?.location?.href || '';
            } catch (_) {
                return;
            }
            if (!href || href === 'about:blank') return;

            if (/login/i.test(href)) {
                CurriculumVitae.fecharModal();
                Notifier.exibirToast(
                    'Sessão expirada',
                    'Faça login novamente para adicionar ou editar informações do currículo.',
                    'warning'
                );
                return;
            }

            if (/\/gerarHash\//i.test(href)) {
                // Aguarda o redirecionamento intermediário /gerarHash/ concluir sozinho dentro do iframe
                return;
            }

            if (/manterCurriculum/i.test(href)) {
                CurriculumVitae.modal.fase = 'form';
                CurriculumVitae.estilizarIframeForm(iframe);
                document.getElementById('tc-cv-iframe-loading')?.classList.add('is-hidden');
                return;
            }

            if (/pesquisarCurriculum/i.test(href) && CurriculumVitae.modal.fase === 'form') {
                // Formulário salvo com sucesso e SIGESP retornou à listagem!
                const secaoKey = CurriculumVitae.modal.secaoKey;
                const secao = CurriculumVitae.obterSecao(secaoKey);
                CurriculumVitae.fecharModal();
                Notifier.exibirToast(
                    'Currículo atualizado',
                    `${secao?.titulo || 'Seção'} salva com sucesso no SIGESP.`,
                    'success'
                );
                if (secaoKey) {
                    CurriculumVitae.carregarSecao(secaoKey);
                }
            }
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
            CurriculumVitae.modal = { aberto: true, secaoKey, modo, fase: 'loading', item };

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
                const ctx = await PortalClient.inicializarSubtelaCurriculum(secao.rotulosSubmenu);
                let camposSubmit = { ...ctx.campos };
                let btnName = ctx.botoes.inserir;

                if (modo === 'editar') {
                    if (!item?.rowKey) {
                        throw new Error('Registro selecionado não possui identificador (data-rk).');
                    }
                    const sel = await PortalClient.selecionarLinhaTabelaCurriculum(ctx, item.rowKey);
                    camposSubmit = sel.campos;
                    btnName = sel.botoes.editar;
                }

                if (!btnName) {
                    throw new Error(
                        `Botão "${modo === 'editar' ? 'Editar' : 'Inserir'}" não localizado na subtela oficial.`
                    );
                }

                if (!CurriculumVitae.modal.aberto) return;

                // Submete o formulário oficial diretamente no iframe same-origin para preservar widgets PrimeFaces e ViewState
                const form = document.createElement('form');
                form.method = 'POST';
                form.action = ctx.action;
                form.target = 'tcemg-cv-iframe';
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
                form.remove();
            } catch (err) {
                CurriculumVitae.fecharModal();
                Notifier.exibirToast(
                    'Não foi possível abrir o formulário',
                    err?.message || 'Use "Ver menu original" para acessar a subtela diretamente.',
                    'warning'
                );
            }
        },

        fecharModal() {
            const modal = document.getElementById(CV_MODAL_ID);
            const iframe = document.getElementById('tcemg-cv-iframe');
            modal?.classList.remove('is-open');
            if (iframe) iframe.src = 'about:blank';
            CurriculumVitae.modal = {
                aberto: false,
                secaoKey: null,
                modo: null,
                fase: 'idle',
                item: null
            };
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

        alternarMenuOriginal() {
            CurriculumVitae.mostrarMenuOriginal = !CurriculumVitae.mostrarMenuOriginal;
            const cont = CurriculumVitae._localizarConteudoOriginal();
            if (cont) {
                cont.classList.toggle('tcemg-cv-orig-hidden', !CurriculumVitae.mostrarMenuOriginal);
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
                    SisorgOrg.abrir(btnOrg.getAttribute('data-tc-open-org'));
                    return;
                }

                if (event.target.closest('#tc-cv-btn-print')) {
                    CurriculumVitae.imprimirCurriculo();
                    return;
                }

                if (event.target.closest('#tc-cv-btn-refresh')) {
                    CurriculumVitae.carregarTodas();
                    return;
                }

                if (event.target.closest('#tc-cv-btn-orig')) {
                    CurriculumVitae.alternarMenuOriginal();
                    return;
                }

                if (event.target.closest('#tc-cv-toggle-train')) {
                    CurriculumVitae.expandirTreinamentos = !CurriculumVitae.expandirTreinamentos;
                    CurriculumVitae.atualizarSecaoDom('treinamentos');
                    return;
                }

                const btnRetry = event.target.closest('[data-tc-cv-retry]');
                if (btnRetry) {
                    CurriculumVitae.carregarSecao(btnRetry.getAttribute('data-tc-cv-retry'));
                    return;
                }

                const btnAdd = event.target.closest('[data-tc-cv-add]');
                if (btnAdd) {
                    CurriculumVitae.abrirModalFormulario(btnAdd.getAttribute('data-tc-cv-add'), 'inserir');
                    return;
                }

                const btnEdit = event.target.closest('[data-tc-cv-edit]');
                if (btnEdit) {
                    const key = btnEdit.getAttribute('data-tc-cv-edit');
                    const rk = btnEdit.getAttribute('data-tc-cv-rk');
                    const item = (CurriculumVitae.estado[key]?.itens || []).find((x) => x.rowKey === rk);
                    CurriculumVitae.abrirModalFormulario(key, 'editar', item);
                    return;
                }

                const btnDel = event.target.closest('[data-tc-cv-del]');
                if (btnDel) {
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
