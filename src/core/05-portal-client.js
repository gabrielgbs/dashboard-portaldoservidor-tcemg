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
        }
    };

