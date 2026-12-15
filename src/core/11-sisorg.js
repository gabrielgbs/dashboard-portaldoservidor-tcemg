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
            style.textContent = `/*__CSS:sisorg-modal.css__*/`;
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

