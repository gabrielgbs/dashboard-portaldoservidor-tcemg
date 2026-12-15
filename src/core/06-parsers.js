    /* =========================================================================
       6. PARSERS PUROS (Baseados na estrutura real do SIGESP/PrimeFaces 4)
    ========================================================================= */

    const Parsers = {
        perfil(rootDoc) {
            const imagemEl = rootDoc.querySelector('.imagemFicha img');
            const dadosEl = rootDoc.querySelector('.dadosFicha');

            const campos = {};
            const listaCampos = [];

            if (dadosEl) {
                // Pares de cabeçalho grande (Nome, Matrícula)
                dadosEl.querySelectorAll('.cabecalhoFuncionarioNegritoGrande').forEach((labelEl) => {
                    const rotulo = labelEl.textContent.replace(/:\s*$/, '').trim();
                    const chave = rotulo.toLowerCase();
                    const valorEl = labelEl.nextElementSibling;
                    if (chave && valorEl) {
                        const valor = valorEl.textContent.trim();
                        campos[chave] = valor;
                    }
                });

                // Pares de campos padrão (todos os dados pessoais e funcionais da ficha original)
                dadosEl.querySelectorAll('.cabecalhoFuncionarioNegrito').forEach((labelEl) => {
                    const rotulo = labelEl.textContent.replace(/:\s*$/, '').trim();
                    const chave = rotulo.toLowerCase();
                    const valorEl = labelEl.nextElementSibling;
                    if (chave && valorEl) {
                        const valor = valorEl.textContent.trim();
                        campos[chave] = valor;
                        if (valor) {
                            listaCampos.push({ chave, rotulo, valor });
                        }
                    }
                });
            }

            const chavesFuncionais = new Set([
                'vínculo',
                'vinculo',
                'vínculo selecionado',
                'vinculo selecionado',
                'forma ingresso',
                'ingresso',
                'divisão',
                'divisao',
                'situação',
                'situacao',
                'lotação',
                'lotacao',
                'cargo efetivo atual',
                'nome categoria funcional',
                'cargo',
                'função/cargo comissionado',
                'funcao/cargo comissionado',
                'padrão',
                'padrao',
                'classe',
                'nomeação',
                'nomeacao',
                'posse',
                'exercício',
                'exercicio',
                'escolaridade',
                'desligado'
            ]);

            const funcionais = [];
            const pessoais = [];
            listaCampos.forEach((item) => {
                if (chavesFuncionais.has(item.chave)) {
                    funcionais.push(item);
                } else {
                    pessoais.push(item);
                }
            });

            const nome = campos['nome'] || 'Servidor(a) TCEMG';
            const matricula = campos['matrícula'] || campos['matricula'] || '';
            const lotacao = campos['lotação'] || campos['lotacao'] || '';
            const cargoEfetivo =
                campos['cargo efetivo atual'] ||
                campos['nome categoria funcional'] ||
                campos['cargo'] ||
                '';
            const cargoComissionado =
                campos['função/cargo comissionado'] || campos['funcao/cargo comissionado'] || '';
            const vinculo =
                campos['vínculo'] ||
                campos['vinculo'] ||
                campos['vínculo selecionado'] ||
                campos['vinculo selecionado'] ||
                '';
            const formaIngresso = campos['forma ingresso'] || '';
            const dataExercicio = campos['exercício'] || campos['exercicio'] || '';
            const desligado = campos['desligado'] || '';

            return {
                fotoSrc: imagemEl?.getAttribute('src') || '',
                nome,
                matricula,
                lotacao,
                cargo: cargoEfetivo || cargoComissionado || 'Servidor(a)',
                cargoComissionado:
                    cargoComissionado && cargoComissionado !== cargoEfetivo
                        ? cargoComissionado
                        : '',
                vinculo,
                formaIngresso,
                dataExercicio,
                desligado,
                detalhes: {
                    funcionais,
                    pessoais
                }
            };
        },

        ponto(doc) {
            const linhas = doc.querySelectorAll('#formulario\\:tabelaResultado_data tr');
            const registros = [];

            linhas.forEach((tr) => {
                if (tr.classList.contains('ui-datatable-empty-message')) {
                    return;
                }
                const tds = tr.querySelectorAll('td');
                if (tds.length < 2) return;

                const entrada = (tds[0]?.textContent || '').trim();
                const saida = (tds[1]?.textContent || '').trim();
                const status = (tds[5]?.textContent || '').trim();

                if (!entrada || !Utils.parseDataHora(entrada)) return;

                registros.push({ entrada, saida, status });
            });

            return registros;
        },

        bancoResumo(doc) {
            // Observado no estilo.css real: positivo = .saldoHorasPositivas | negativo = .saldoHorasNegativo (singular)
            const elPos = doc.querySelector('.saldoHorasPositivas');
            const elNeg = doc.querySelector('.saldoHorasNegativo, .saldoHorasNegativas');

            let saldo = '00h00m';
            let tipoSaldo = 'neutro';

            if (elNeg && elNeg.textContent.trim()) {
                saldo = elNeg.textContent.trim();
                tipoSaldo = Utils.ehMaiorQueZeroHoras(saldo) ? 'negativo' : 'neutro';
            } else if (elPos && elPos.textContent.trim()) {
                saldo = elPos.textContent.trim();
                tipoSaldo = Utils.ehMaiorQueZeroHoras(saldo) ? 'positivo' : 'neutro';
            }

            const viewState =
                doc.querySelector('input[name="javax.faces.ViewState"]')?.value || null;

            const linkMesAtual = doc.querySelector('.negrito')?.closest('a');
            const sourceId = linkMesAtual?.id || null;

            return {
                saldo,
                tipoSaldo,
                viewState,
                sourceId
            };
        },

        bancoDetalhesXml(xmlText) {
            const resultado = {
                expirar: '00h00m',
                descontar: '00h00m',
                realizadasPositivas: null,
                compensadasPositivas: null,
                mesReferencia: null
            };

            // Extrai o HTML dentro do CDATA de formulario:dlgBanco sem depender de regex frágil
            const cdataMatch = xmlText.match(
                /<update[^>]+id=["']formulario:dlgBanco["'][^>]*>\s*<!\[CDATA\[([\s\S]*?)\]\]>\s*<\/update>/i
            );
            const htmlInterno = cdataMatch ? cdataMatch[1] : xmlText;
            const doc = Utils.parseHtml(htmlInterno);

            const tituloPainel = doc.querySelector('.ui-panel-title')?.textContent?.trim();
            if (tituloPainel) {
                const mesMatch = tituloPainel.match(/Banco de Horas\s*-\s*(.+)$/i);
                if (mesMatch) {
                    resultado.mesReferencia = mesMatch[1].trim();
                }
            }

            doc.querySelectorAll('tr').forEach((tr) => {
                const tds = tr.querySelectorAll('td');
                if (tds.length < 2) return;
                const rotulo = (tds[0].textContent || '').trim().toLowerCase();
                const valor = (tds[1].textContent || '').trim();
                if (!valor || !/\d{1,3}h\d{2}m/i.test(valor)) return;

                if (rotulo.includes('horas positivas a expirar')) {
                    resultado.expirar = valor;
                } else if (rotulo.includes('horas negativas a descontar')) {
                    resultado.descontar = valor;
                } else if (rotulo.includes('horas positivas realizadas')) {
                    resultado.realizadasPositivas = valor;
                } else if (rotulo.includes('horas positivas compensadas')) {
                    resultado.compensadasPositivas = valor;
                }
            });

            return resultado;
        },

        contracheque(doc) {
            const linhas = Array.from(
                doc.querySelectorAll('#formulario\\:tabelaResultado_data tr')
            ).filter((tr) => !tr.classList.contains('ui-datatable-empty-message'));

            if (linhas.length === 0) {
                return null;
            }

            const extrairLinha = (tr) => {
                const tds = tr.querySelectorAll('td');
                const codigo = (tds[0]?.textContent || '').trim();
                const descricao = (tds[1]?.textContent || '').trim();
                const rowKey = tr.getAttribute('data-rk') || '';

                if (!codigo && !descricao) return null;

                const competenciaLimpa = Utils.capitalizarPrimeira(
                    descricao.replace(/^Folha de\s+/i, '') || codigo
                );

                let mesAtual = false;
                let ehDecimoTerceiro = false;
                const match = codigo.match(/^(\d{2})\/(\d{4})(?:-(\d+))?/);
                if (match) {
                    const mes = Number(match[1]);
                    const ano = Number(match[2]);
                    const sufixo = match[3] || '';
                    const hoje = new Date();
                    const mesHoje = hoje.getMonth() + 1;
                    const anoHoje = hoje.getFullYear();

                    // Em junho: 06/AAAA-013 (adiantamento); em novembro/dezembro: 13/AAAA-* (13º salário)
                    ehDecimoTerceiro = mes === 13 || sufixo === '013';
                    mesAtual =
                        ano === anoHoje &&
                        (mes === mesHoje || (mes === 13 && mesHoje >= 11));
                }

                return {
                    codigo,
                    descricao,
                    competencia: competenciaLimpa,
                    mesAtual,
                    ehDecimoTerceiro,
                    rowKey
                };
            };

            const itens = linhas.map(extrairLinha).filter(Boolean);
            if (itens.length === 0) return null;

            return {
                ultimo: itens[0],
                anteriores: itens.slice(1, 3)
            };
        }
    };

