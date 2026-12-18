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

