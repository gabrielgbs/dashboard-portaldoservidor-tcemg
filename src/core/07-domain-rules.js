    /* =========================================================================
       7. DOMÍNIO: CÁLCULO DE JORNADA
    ========================================================================= */

    const Domain = {
        calcularJornada(registros, agora, jornadaDiariaMinutos) {
            const hojeStr = Utils.formatarDataChave(agora);
            const jornadaSegundos = jornadaDiariaMinutos * 60;

            const registrosHoje = registros
                .filter((r) => r.entrada.startsWith(hojeStr))
                .map((r) => ({
                    ...r,
                    entradaDate: Utils.parseDataHora(r.entrada),
                    saidaDate: r.saida ? Utils.parseDataHora(r.saida) : null
                }))
                .filter((r) => r.entradaDate)
                .sort((a, b) => a.entradaDate.getTime() - b.entradaDate.getTime());

            let segundosTrabalhados = 0;

            registrosHoje.forEach((r) => {
                const fim = r.saidaDate || agora;
                const delta = Math.max(0, Math.floor((fim.getTime() - r.entradaDate.getTime()) / 1000));
                segundosTrabalhados += delta;
            });

            const registroAberto = registrosHoje.find((r) => !r.saidaDate) || null;
            const ultimoRegistroHoje =
                registrosHoje.length > 0 ? registrosHoje[registrosHoje.length - 1] : null;

            // Caso não haja batida hoje, guarda o registro mais recente anterior como contexto
            let ultimoRegistroAnterior = null;
            if (registrosHoje.length === 0 && registros.length > 0) {
                const ordenados = registros
                    .map((r) => ({
                        ...r,
                        refDate: Utils.parseDataHora(r.saida) || Utils.parseDataHora(r.entrada)
                    }))
                    .filter((r) => r.refDate)
                    .sort((a, b) => b.refDate.getTime() - a.refDate.getTime());
                ultimoRegistroAnterior = ordenados[0] || null;
            }

            const diferencaSegundos = segundosTrabalhados - jornadaSegundos;
            const cumprida = diferencaSegundos >= 0;
            const segundosRestantes = Math.max(0, jornadaSegundos - segundosTrabalhados);
            const minutosExtras = cumprida ? Math.floor(diferencaSegundos / 60) : 0;

            const saidaPrevista =
                registroAberto && !cumprida
                    ? new Date(agora.getTime() + segundosRestantes * 1000)
                    : null;

            const percentual = Math.min(
                100,
                Math.round((segundosTrabalhados / Math.max(1, jornadaSegundos)) * 100)
            );

            const exibirAvisoIntervalo =
                segundosTrabalhados >= CONFIG.limiarAvisoIntervaloMinutos * 60;

            let status = 'sem_registros';
            if (registrosHoje.length > 0) {
                if (cumprida && registroAberto) status = 'extras_em_aberto';
                else if (cumprida) status = 'cumprida';
                else if (registroAberto) status = 'em_andamento';
                else status = 'pausado';
            }

            return {
                status,
                registrosHoje,
                registroAberto,
                ultimoRegistroHoje,
                ultimoRegistroAnterior,
                segundosTrabalhados,
                jornadaSegundos,
                diferencaSegundos,
                segundosRestantes,
                minutosExtras,
                cumprida,
                saidaPrevista,
                percentual,
                exibirAvisoIntervalo
            };
        }
    };

    /* =========================================================================
       7A. ESTÁGIO PROBATÓRIO (AVALIAÇÃO DE DESEMPENHO — 3 PRIMEIROS ANIVERSÁRIOS)
       Regra: Forma Ingresso = "Nomeação Cargo Efetivo", data-base = Exercício,
              janela de lembrete nos 30 dias anteriores aos 3 primeiros aniversários.
    ========================================================================= */

    const Probatorio = {
        normalizar(texto) {
            return String(texto || '')
                .normalize('NFD')
                .replace(/[\u0300-\u036f]/g, '')
                .toLowerCase()
                .replace(/\s+/g, ' ')
                .trim();
        },

        ehElegivelFormaIngresso(perfil) {
            if (!perfil) return false;
            if (perfil.desligado && String(perfil.desligado).trim()) return false;
            return Probatorio.normalizar(perfil.formaIngresso) === 'nomeacao cargo efetivo';
        },

        parseDataBr(valor) {
            const match = String(valor || '').trim().match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
            if (!match) return null;
            const dia = Number(match[1]);
            const mes = Number(match[2]);
            const ano = Number(match[3]);
            if (mes < 1 || mes > 12 || dia < 1 || dia > 31 || ano < 1900 || ano > 2100) {
                return null;
            }
            const dt = new Date(ano, mes - 1, dia);
            if (dt.getFullYear() !== ano || dt.getMonth() !== mes - 1 || dt.getDate() !== dia) {
                return null;
            }
            return { dia, mes, ano };
        },

        lerDataExercicio(matricula) {
            const saved = Storage.getJson(CONFIG.storageKeys.dataExercicio, null);
            if (!saved || !saved.dataExercicio) return '';
            const matAtual = String(matricula || '').trim();
            const matSalva = String(saved.matricula || '').trim();
            if (matAtual && matSalva && matAtual !== matSalva) return '';
            return String(saved.dataExercicio).trim();
        },

        salvarDataExercicio(matricula, dataExercicio) {
            const limpa = String(dataExercicio || '').trim();
            if (!Probatorio.parseDataBr(limpa)) return false;
            Storage.setJson(CONFIG.storageKeys.dataExercicio, {
                matricula: String(matricula || '').trim(),
                dataExercicio: limpa,
                ts: Date.now()
            });
            return true;
        },

        capturarDeDocumento(doc, matricula) {
            if (!doc) return '';
            const perfilDoc = Parsers.perfil(doc);
            const dataEx = (perfilDoc?.dataExercicio || '').trim();
            if (!dataEx || !Probatorio.parseDataBr(dataEx)) return '';

            const matDoc = (perfilDoc?.matricula || matricula || '').trim();
            Probatorio.salvarDataExercicio(matDoc, dataEx);
            if (state.dataExercicio !== dataEx) {
                state.dataExercicio = dataEx;
                if (state.perfil) {
                    Notifier.avaliarProbatorio(Probatorio.avaliar(state.perfil, state.dataExercicio));
                }
            }
            return dataEx;
        },

        avaliar(perfil, dataExercicioStr, agora = new Date()) {
            if (!Probatorio.ehElegivelFormaIngresso(perfil)) {
                return { ativo: false };
            }
            const parsed = Probatorio.parseDataBr(dataExercicioStr);
            if (!parsed) {
                return { ativo: false };
            }

            const hoje = new Date(agora.getFullYear(), agora.getMonth(), agora.getDate());
            const msPorDia = 24 * 60 * 60 * 1000;

            for (let ciclo = 1; ciclo <= 3; ciclo++) {
                const anoAniv = parsed.ano + ciclo;
                const bissexto =
                    (anoAniv % 4 === 0 && anoAniv % 100 !== 0) || anoAniv % 400 === 0;
                const diaAjustado =
                    parsed.mes === 2 && parsed.dia === 29 && !bissexto ? 28 : parsed.dia;
                const dataLimite = new Date(anoAniv, parsed.mes - 1, diaAjustado);
                const diasRestantes = Math.round((dataLimite.getTime() - hoje.getTime()) / msPorDia);

                if (diasRestantes >= 0 && diasRestantes <= 30) {
                    return {
                        ativo: true,
                        ciclo,
                        anoCiclo: anoAniv,
                        dataExercicio: dataExercicioStr,
                        dataLimite,
                        dataLimiteStr: Utils.formatarDataChave(dataLimite),
                        diasRestantes,
                        urgente: diasRestantes <= 7,
                        chaveCiclo: `probatorio:${anoAniv}:ciclo${ciclo}`
                    };
                }
            }

            return { ativo: false };
        }
    };

    /* =========================================================================
       7A2. AGENDAMENTO DE FÉRIAS REGULAMENTARES (ANUAL: 10/10 A 10/11)
       Regra: Apenas servidores (Vínculo contém "Servidor"), todos os anos de
              10/10 a 10/11, amarelo até 7 dias antes e vermelho nos últimos 7 dias.
    ========================================================================= */

    const FeriasAnual = {
        obterAgora(agoraOpcional) {
            if (agoraOpcional instanceof Date) return agoraOpcional;
            if (window.__TCEMG_MOCK_NOW__ instanceof Date) return window.__TCEMG_MOCK_NOW__;
            return new Date();
        },

        ehServidor(perfil) {
            if (!perfil) return false;
            if (perfil.desligado && String(perfil.desligado).trim()) return false;
            return /\bservidor/i.test(Probatorio.normalizar(perfil.vinculo));
        },

        avaliar(perfil, agoraOpcional) {
            if (!FeriasAnual.ehServidor(perfil)) {
                return { ativo: false };
            }
            const agora = FeriasAnual.obterAgora(agoraOpcional);
            const ano = agora.getFullYear();
            const hoje = new Date(ano, agora.getMonth(), agora.getDate());
            const inicio = new Date(ano, 9, 10); // 10 de outubro
            const fim = new Date(ano, 10, 10); // 10 de novembro

            if (hoje.getTime() < inicio.getTime() || hoje.getTime() > fim.getTime()) {
                return { ativo: false };
            }

            const diasRestantes = Math.round((fim.getTime() - hoje.getTime()) / (24 * 60 * 60 * 1000));
            return {
                ativo: true,
                ano,
                dataLimite: fim,
                dataLimiteStr: Utils.formatarDataChave(fim),
                diasRestantes,
                urgente: diasRestantes <= 7,
                chaveCiclo: `ferias_reg:${ano}`
            };
        }
    };

