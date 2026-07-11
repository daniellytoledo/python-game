// ===== PyQuest — Python Básico — motor do jogo =====

const CHAVE_PROGRESSO = "pyquest_progresso_python_basico";
const LIMITE_TENTATIVAS_DICA = 3;
const LIMITE_TENTATIVAS_SOLUCAO = 8;

// Ordem dos níveis e de qual arquivo cada um carrega as questões.
const NIVEIS = [
  { id: "facil", arquivo: "questoes.json", nomeExibicao: "Fácil" },
  { id: "medio", arquivo: "questoes-medio.json", nomeExibicao: "Médio" },
  { id: "dificil", arquivo: null, nomeExibicao: "Difícil" }, // ainda não implementado
];

let QUESTOES_POR_NIVEL = {}; // { facil: [...], medio: [...] }
let pyodideInstance = null;

let estadoAtual = {
  indice: 0,
  tentativasErradas: 0,
  indiceDica: 0,
  resolvida: false,
  mostrandoSolucao: false,
  abriuMaoDoXP: false,
};

// ---------- Elementos ----------
const el = (id) => document.getElementById(id);
const mostrar = (id) => el(id).classList.remove("oculto");
const esconder = (id) => el(id).classList.add("oculto");

// ---------- Progresso (localStorage) ----------
function estadoNivelPadrao() {
  return { indiceAtual: 0, respondidas: {} };
}

function progressoPadrao() {
  return {
    xp: 0,
    avatarId: null,
    modoPilula: null,
    nivelAtual: "facil",
    niveis: { facil: estadoNivelPadrao(), medio: estadoNivelPadrao() },
  };
}

function carregarProgresso() {
  try {
    const bruto = localStorage.getItem(CHAVE_PROGRESSO);
    if (!bruto) return progressoPadrao();
    const parsed = JSON.parse(bruto);
    if (typeof parsed.xp !== "number") return progressoPadrao();

    // Migração de saves antigos (antes de existir suporte a múltiplos níveis)
    if (!parsed.niveis) {
      const migrado = progressoPadrao();
      migrado.xp = parsed.xp;
      migrado.avatarId = parsed.avatarId || null;
      migrado.modoPilula = parsed.modoPilula || null;
      migrado.niveis.facil = {
        indiceAtual: parsed.indiceAtual || 0,
        respondidas: parsed.respondidas || {},
      };
      return migrado;
    }

    // Garante que níveis novos (ex: medio) existam mesmo em saves mais antigos
    if (!parsed.niveis.medio) parsed.niveis.medio = estadoNivelPadrao();
    if (!parsed.nivelAtual) parsed.nivelAtual = "facil";
    return parsed;
  } catch (e) {
    return progressoPadrao();
  }
}

function salvarProgresso(progresso) {
  localStorage.setItem(CHAVE_PROGRESSO, JSON.stringify(progresso));
}

let progresso = carregarProgresso();

// ---------- Avatar (imagem do personagem na barra de progresso) ----------
const cacheAvatarDataURL = {};
function dataURLDoAvatarAtual() {
  const id = progresso.avatarId || AVATARES[0].id;
  if (!cacheAvatarDataURL[id]) {
    cacheAvatarDataURL[id] = gerarDataURLAvatar(buscarAvatarPorId(id), 4);
  }
  return cacheAvatarDataURL[id];
}

function ehModoHardcore() {
  return progresso.modoPilula === "vermelho";
}

// ---------- Carregar questões ----------
async function carregarQuestoesDoNivel(nivelId) {
  const nivel = NIVEIS.find((n) => n.id === nivelId);
  if (!nivel || !nivel.arquivo) return [];
  const resp = await fetch(nivel.arquivo);
  const dados = await resp.json();
  const achatado = [];
  dados.modulos.forEach((modulo) => {
    modulo.questoes.forEach((q) => {
      achatado.push({ ...q, modulo: modulo.nome });
    });
  });
  return achatado;
}

function questoesDoNivelAtual() {
  return QUESTOES_POR_NIVEL[progresso.nivelAtual] || [];
}

function estadoDoNivelAtual() {
  return progresso.niveis[progresso.nivelAtual];
}

function nivelConcluido(nivelId) {
  const questoes = QUESTOES_POR_NIVEL[nivelId];
  const estadoNivel = progresso.niveis[nivelId];
  if (!questoes || questoes.length === 0 || !estadoNivel) return false;
  return questoes.every((q) => estadoNivel.respondidas[q.id] && estadoNivel.respondidas[q.id].resolvida);
}

// ---------- Pyodide ----------
async function iniciarPyodide() {
  pyodideInstance = await loadPyodide();
}

async function executarPython(codigo) {
  try {
    pyodideInstance.runPython("import sys, io\nsys.stdout = io.StringIO()");
    await pyodideInstance.runPythonAsync(codigo);
    const saida = pyodideInstance.runPython("sys.stdout.getvalue()");
    pyodideInstance.runPython("sys.stdout = sys.__stdout__");
    return { ok: true, saida };
  } catch (erro) {
    try { pyodideInstance.runPython("sys.stdout = sys.__stdout__"); } catch (e2) {}
    return { ok: false, erro: String(erro.message || erro) };
  }
}

// ---------- Render ----------
function questaoAtual() {
  return questoesDoNivelAtual()[estadoDoNivelAtual().indiceAtual];
}

function atualizarAbasDeNivel() {
  document.querySelectorAll(".nivel").forEach((tab) => {
    const nivelId = tab.dataset.nivel;
    const desbloqueado =
      nivelId === "facil" ||
      (nivelId === "medio" && nivelConcluido("facil")) ||
      (nivelId === "dificil" && nivelConcluido("medio"));
    const implementado = NIVEIS.find((n) => n.id === nivelId).arquivo !== null;

    tab.classList.toggle("ativo", nivelId === progresso.nivelAtual);
    tab.classList.toggle("bloqueado", !desbloqueado || !implementado);

    if (!implementado) {
      tab.title = "Em desenvolvimento";
    } else if (!desbloqueado) {
      tab.title = "Complete o nível anterior para desbloquear";
    } else {
      tab.title = "";
    }
  });
}

function atualizarBarraProgresso() {
  const total = questoesDoNivelAtual().length;
  const atual = estadoDoNivelAtual().indiceAtual;
  const pct = total > 0 ? Math.min(100, (atual / total) * 100) : 0;
  el("barra-preenchida").style.width = pct + "%";
  el("personagem-progresso").style.left = pct + "%";
  el("personagem-progresso").src = dataURLDoAvatarAtual();
  el("contador-questao").textContent = `Questão ${Math.min(atual + 1, total)} de ${total}`;
  const q = questaoAtual();
  el("modulo-atual").textContent = q ? q.modulo : "Concluído!";
  el("xp-valor").textContent = progresso.xp;
  atualizarAbasDeNivel();
}

function limparAreasDeResultado() {
  el("area-feedback").textContent = "";
  el("area-feedback").className = "";
  esconder("area-dica");
  el("area-dica").textContent = "";
  esconder("area-explicacao");
  esconder("area-solucao");
  esconder("btn-revelar-hardcore");
  el("btn-enviar").disabled = false;
  const consoleEl = el("console-conteudo");
  if (consoleEl) {
    consoleEl.textContent = 'Clique em "Executar" para rodar seu código aqui.';
    consoleEl.className = "console-conteudo vazio";
  }
}

function telaDeConclusao() {
  const nivelId = progresso.nivelAtual;
  const proximo = NIVEIS[NIVEIS.findIndex((n) => n.id === nivelId) + 1];
  const proximoDisponivel = proximo && proximo.arquivo !== null;

  const botaoProximo = proximoDisponivel
    ? `<button class="btn btn-primary" id="btn-ir-proximo-nivel" data-proximo="${proximo.id}">▶ Ir para o nível ${proximo.nomeExibicao}</button>`
    : `<button class="btn" disabled title="Em desenvolvimento">▶ Próximo nível (em breve)</button>`;

  el("conteudo-questao").innerHTML = `
    <div class="tela-conclusao">
      <div class="titulo-conclusao">🎉 Nível ${NIVEIS.find((n) => n.id === nivelId).nomeExibicao} concluído!</div>
      <p class="subtitulo-conclusao">Você resolveu todas as questões disponíveis desse nível.</p>
      <div class="acoes-conclusao">
        <a href="../../index.html" class="btn btn-primary">🏠 Voltar para a Home</a>
        ${botaoProximo}
      </div>
    </div>`;

  if (proximoDisponivel) {
    el("btn-ir-proximo-nivel").addEventListener("click", () => trocarNivel(proximo.id));
  }
}

function renderQuestao() {
  const q = questaoAtual();

  if (!q) {
    telaDeConclusao();
    atualizarBarraProgresso();
    return;
  }

  const respondidasNivel = estadoDoNivelAtual().respondidas;

  estadoAtual = {
    indice: estadoDoNivelAtual().indiceAtual,
    tentativasErradas: (respondidasNivel[q.id] && respondidasNivel[q.id].tentativas) || 0,
    indiceDica: 0,
    resolvida: (respondidasNivel[q.id] && respondidasNivel[q.id].resolvida) || false,
    mostrandoSolucao: false,
    abriuMaoDoXP: false,
  };

  el("badge-tipo").textContent = q.tipo === "codigo" ? "💻 Exercício de código" : "📘 Teórica";
  el("badge-xp").textContent = `+${q.xp} XP`;
  el("enunciado").textContent = q.enunciado;

  limparAreasDeResultado();

  if (q.tipo === "codigo") {
    mostrar("area-codigo");
    mostrar("btn-executar");
    esconder("area-multipla-escolha");
    el("editor-codigo").value = q.codigo_inicial || "";
  } else {
    esconder("area-codigo");
    esconder("btn-executar");
    mostrar("area-multipla-escolha");
    const container = el("area-multipla-escolha");
    container.innerHTML = "";
    q.validacao.opcoes.forEach((opcao, idx) => {
      const label = document.createElement("label");
      label.className = "opcao-me";
      label.innerHTML = `<input type="radio" name="opcao-me" value="${idx}"> <span>${opcao}</span>`;
      label.addEventListener("click", () => {
        document.querySelectorAll(".opcao-me").forEach((o) => o.classList.remove("selecionada"));
        label.classList.add("selecionada");
      });
      container.appendChild(label);
    });
  }

  atualizarTentativasInfo();
  atualizarBarraProgresso();

  // Se já foi resolvida antes (usuário voltou/importou progresso), mostra explicação direto
  if (estadoAtual.resolvida) {
    mostrarExplicacao(q);
  }
}

function atualizarTentativasInfo() {
  const q = questaoAtual();
  if (!q) return;
  if (estadoAtual.tentativasErradas === 0) {
    el("tentativas-info").textContent = "";
  } else {
    el("tentativas-info").textContent = `Tentativas erradas: ${estadoAtual.tentativasErradas}`;
  }
}

// ---------- Console de saída (estilo IDE) ----------
function atualizarConsole(texto, ehErro) {
  const consoleEl = el("console-conteudo");
  if (!consoleEl) return;
  consoleEl.textContent = texto && texto.length > 0 ? texto : "(o código rodou sem imprimir nada)";
  consoleEl.className = "console-conteudo" + (ehErro ? " erro-saida" : "");
}

// Executa o código só pra ver o resultado, sem contar como tentativa/envio.
async function executarSomente() {
  const q = questaoAtual();
  if (!q || q.tipo !== "codigo") return;

  el("btn-executar").disabled = true;
  const codigoUsuario = el("editor-codigo").value;
  const resultado = await executarPython(codigoUsuario);

  if (!resultado.ok) {
    atualizarConsole(resultado.erro.split("\n").slice(-4).join("\n"), true);
  } else {
    atualizarConsole(resultado.saida.replace(/\n$/, ""), false);
  }
  el("btn-executar").disabled = false;
}

// ---------- Animação de XP flutuante ----------
function animarXP(valor, tipo) {
  const area = el("xp-flutuante-area");
  if (!area) return;
  const spanFlutuante = document.createElement("span");
  spanFlutuante.className = "xp-flutuante " + tipo;
  spanFlutuante.textContent = (tipo === "ganho" ? "+" : "-") + valor + " XP";
  area.appendChild(spanFlutuante);
  setTimeout(() => spanFlutuante.remove(), 1200);
}

function calcularPerdaXP(q) {
  return Math.max(1, Math.round(q.xp * 0.1));
}

function aplicarPerdaXP(q) {
  const perda = calcularPerdaXP(q);
  progresso.xp = Math.max(0, progresso.xp - perda);
  salvarProgresso(progresso);
  el("xp-valor").textContent = progresso.xp;
  animarXP(perda, "perda");
}

// ---------- Validação ----------
async function enviarResposta() {
  const q = questaoAtual();
  if (!q || estadoAtual.resolvida) return;

  el("btn-enviar").disabled = true;
  el("area-feedback").className = "";
  el("area-feedback").textContent = "Executando...";

  let acertou = false;
  let mensagemErro = "";

  if (q.tipo === "codigo") {
    const codigoUsuario = el("editor-codigo").value;
    const resultado = await executarPython(codigoUsuario);

    if (!resultado.ok) {
      mensagemErro = "Seu código gerou um erro: " + resultado.erro.split("\n").pop();
      atualizarConsole(resultado.erro.split("\n").slice(-4).join("\n"), true);
    } else {
      const saidaLimpa = resultado.saida.replace(/\n$/, "");
      atualizarConsole(saidaLimpa, false);
      acertou = saidaLimpa.trim() === q.validacao.esperado.trim();
      if (!acertou) {
        mensagemErro = "A saída não bateu com o esperado.";
      } else {
        const obrigatorios = q.validacao.regex_obrigatorio || [];
        const proibidos = q.validacao.regex_proibido || [];

        const faltouObrigatorio = obrigatorios.some((padrao) => !new RegExp(padrao).test(codigoUsuario));
        const usouProibido = proibidos.some((padrao) => new RegExp(padrao).test(codigoUsuario));

        if (faltouObrigatorio || usouProibido) {
          acertou = false;
          mensagemErro = q.validacao.mensagem_regex ||
            "A saída até bateu, mas seu código não seguiu exatamente o que o enunciado pediu.";
        }
      }
    }
  } else {
    const selecionado = document.querySelector('input[name="opcao-me"]:checked');
    if (!selecionado) {
      el("area-feedback").className = "erro";
      el("area-feedback").textContent = "Selecione uma alternativa antes de enviar.";
      el("btn-enviar").disabled = false;
      return;
    }
    acertou = parseInt(selecionado.value, 10) === q.validacao.esperado;
    if (!acertou) mensagemErro = "Essa não é a alternativa correta.";
  }

  if (acertou) {
    marcarComoResolvida(q);
    el("area-feedback").className = "ok";
    el("area-feedback").textContent = "✅ Certo! Bom trabalho.";
    esconder("area-dica");
    mostrarExplicacao(q);
  } else {
    estadoAtual.tentativasErradas++;
    salvarTentativas(q);

    if (ehModoHardcore()) {
      aplicarPerdaXP(q);
    }

    el("area-feedback").className = "erro";
    el("area-feedback").textContent = "❌ " + mensagemErro + " Tente novamente.";
    atualizarTentativasInfo();
    el("btn-enviar").disabled = false;

    if (ehModoHardcore()) {
      if (estadoAtual.tentativasErradas >= LIMITE_TENTATIVAS_SOLUCAO) {
        mostrar("btn-revelar-hardcore");
      }
    } else {
      if (estadoAtual.tentativasErradas >= LIMITE_TENTATIVAS_SOLUCAO) {
        mostrarSolucao(q);
      } else if (estadoAtual.tentativasErradas >= LIMITE_TENTATIVAS_DICA) {
        mostrarDica(q);
      }
    }
  }
}

function salvarTentativas(q) {
  const respondidasNivel = estadoDoNivelAtual().respondidas;
  if (!respondidasNivel[q.id]) respondidasNivel[q.id] = { tentativas: 0, resolvida: false };
  respondidasNivel[q.id].tentativas = estadoAtual.tentativasErradas;
  salvarProgresso(progresso);
}

function marcarComoResolvida(q) {
  estadoAtual.resolvida = true;
  const respondidasNivel = estadoDoNivelAtual().respondidas;
  const jaResolvida = respondidasNivel[q.id] && respondidasNivel[q.id].resolvida;
  if (!respondidasNivel[q.id]) respondidasNivel[q.id] = { tentativas: 0, resolvida: false };
  respondidasNivel[q.id].resolvida = true;
  if (!jaResolvida && !estadoAtual.abriuMaoDoXP) {
    const xpGanho = ehModoHardcore() ? q.xp * 2 : q.xp;
    progresso.xp += xpGanho;
    animarXP(xpGanho, "ganho");
  }
  salvarProgresso(progresso);
  el("xp-valor").textContent = progresso.xp;
}

function mostrarDica(q) {
  const dicas = q.dicas || [];
  if (dicas.length === 0) return;
  const idx = Math.min(estadoAtual.indiceDica, dicas.length - 1);
  mostrar("area-dica");
  el("area-dica").textContent = "💡 Dica: " + dicas[idx];
  estadoAtual.indiceDica = Math.min(estadoAtual.indiceDica + 1, dicas.length - 1);
}

function mostrarSolucao(q) {
  estadoAtual.mostrandoSolucao = true;
  esconder("area-dica");
  mostrar("area-solucao");
  el("texto-explicacao-solucao").textContent = q.explicacao;
  el("codigo-solucao").textContent = q.solucao;
  el("btn-enviar").disabled = true;
}

function revelarSolucaoHardcore(q) {
  estadoAtual.abriuMaoDoXP = true;
  esconder("btn-revelar-hardcore");
  mostrarSolucao(q);
  el("btn-enviar").disabled = false;
}

function mostrarExplicacao(q) {
  mostrar("area-explicacao");
  esconder("area-solucao");
  el("texto-explicacao").textContent = q.explicacao;
  el("btn-enviar").disabled = true;
}

function irParaProximaQuestao() {
  estadoDoNivelAtual().indiceAtual++;
  salvarProgresso(progresso);
  renderQuestao();
}

async function trocarNivel(nivelId) {
  if (!QUESTOES_POR_NIVEL[nivelId]) {
    QUESTOES_POR_NIVEL[nivelId] = await carregarQuestoesDoNivel(nivelId);
  }
  progresso.nivelAtual = nivelId;
  salvarProgresso(progresso);
  renderQuestao();
}

// ---------- Exportar / Importar / Reiniciar ----------
function exportarProgresso() {
  const blob = new Blob([JSON.stringify(progresso, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "pyquest-progresso-python-basico.json";
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function importarProgresso(arquivo) {
  const leitor = new FileReader();
  leitor.onload = (e) => {
    try {
      const dados = JSON.parse(e.target.result);
      if (typeof dados.xp !== "number") {
        alert("Arquivo de progresso inválido.");
        return;
      }
      progresso = dados;
      if (!progresso.niveis) progresso.niveis = { facil: estadoNivelPadrao(), medio: estadoNivelPadrao() };
      if (!progresso.nivelAtual) progresso.nivelAtual = "facil";
      salvarProgresso(progresso);
      renderQuestao();
      alert("Progresso carregado com sucesso!");
    } catch (err) {
      alert("Não foi possível ler esse arquivo. Verifique se é um JSON de progresso válido do PyQuest.");
    }
  };
  leitor.readAsText(arquivo);
}

function reiniciarProgresso() {
  if (!confirm("Tem certeza que quer reiniciar todo o seu progresso nesse jogo? Essa ação não pode ser desfeita (a não ser que tenha um backup baixado).")) return;
  const avatarId = progresso.avatarId;
  const modoPilula = progresso.modoPilula;
  progresso = progressoPadrao();
  progresso.avatarId = avatarId;
  progresso.modoPilula = modoPilula;
  salvarProgresso(progresso);
  renderQuestao();
}

// ---------- Tela de seleção (avatar + pílula) ----------
let selecaoTemp = { avatarId: null, modo: null };
let selecaoViaConfig = false; // true quando aberta pela engrenagem (só troca a pílula)

function montarCartoesAvatar() {
  const grade = el("grade-avatares");
  grade.innerHTML = "";
  AVATARES.forEach((avatarDef) => {
    const cartao = document.createElement("div");
    cartao.className = "cartao-avatar";
    cartao.dataset.avatarId = avatarDef.id;

    const canvas = document.createElement("canvas");
    desenharAvatarPixelArt(canvas, avatarDef.grade, paletaDoAvatar(avatarDef), 8);

    const nome = document.createElement("div");
    nome.className = "avatar-nome";
    nome.textContent = avatarDef.nome;

    const desc = document.createElement("div");
    desc.className = "avatar-desc";
    desc.textContent = avatarDef.descricao;

    cartao.append(canvas, nome, desc);
    cartao.addEventListener("click", () => {
      selecaoTemp.avatarId = avatarDef.id;
      document.querySelectorAll(".cartao-avatar").forEach((c) => c.classList.remove("selecionado"));
      cartao.classList.add("selecionado");
      atualizarBotaoComecar();
    });

    grade.appendChild(cartao);
  });
}

function marcarSelecaoAtual() {
  document.querySelectorAll(".cartao-avatar").forEach((c) => {
    c.classList.toggle("selecionado", c.dataset.avatarId === selecaoTemp.avatarId);
  });
  el("pilula-azul").classList.toggle("selecionada", selecaoTemp.modo === "azul");
  el("pilula-vermelha").classList.toggle("selecionada", selecaoTemp.modo === "vermelho");
  atualizarBotaoComecar();
}

function atualizarBotaoComecar() {
  const precisaAvatar = !selecaoViaConfig;
  el("btn-comecar-jornada").disabled = !((precisaAvatar ? selecaoTemp.avatarId : true) && selecaoTemp.modo);
}

function abrirTelaSelecao(viaConfig) {
  selecaoViaConfig = !!viaConfig;
  selecaoTemp = { avatarId: progresso.avatarId, modo: progresso.modoPilula };
  marcarSelecaoAtual();

  if (selecaoViaConfig) {
    esconder("etapa-avatar");
    el("titulo-tela-selecao").textContent = "Trocar de pílula";
    el("titulo-etapa-pilula").textContent = "Escolha sua pílula";
    el("btn-comecar-jornada").textContent = "Salvar";
  } else {
    mostrar("etapa-avatar");
    el("titulo-tela-selecao").textContent = "Antes de entrar na Matrix...";
    el("titulo-etapa-pilula").textContent = "2. Escolha sua pílula";
    el("btn-comecar-jornada").textContent = "Começar jornada";
  }

  esconder("secao-progresso");
  esconder("card-questao");
  mostrar("tela-selecao");
}

function confirmarSelecao() {
  progresso.avatarId = selecaoTemp.avatarId;
  progresso.modoPilula = selecaoTemp.modo;
  salvarProgresso(progresso);
  esconder("tela-selecao");
  mostrar("secao-progresso");
  mostrar("card-questao");
  renderQuestao();
}

function configurarTelaSelecao() {
  montarCartoesAvatar();

  el("pilula-azul").addEventListener("click", () => {
    selecaoTemp.modo = "azul";
    marcarSelecaoAtual();
  });
  el("pilula-vermelha").addEventListener("click", () => {
    selecaoTemp.modo = "vermelho";
    marcarSelecaoAtual();
  });
  el("btn-comecar-jornada").addEventListener("click", confirmarSelecao);
  el("btn-trocar-config").addEventListener("click", () => abrirTelaSelecao(true));
}

// ---------- Inicialização ----------
async function iniciar() {
  QUESTOES_POR_NIVEL.facil = await carregarQuestoesDoNivel("facil");
  await iniciarPyodide();

  esconder("carregando-pyodide");
  mostrar("conteudo-questao");
  configurarTelaSelecao();

  if (!progresso.avatarId || !progresso.modoPilula) {
    abrirTelaSelecao(false);
  } else {
    if (!QUESTOES_POR_NIVEL[progresso.nivelAtual]) {
      QUESTOES_POR_NIVEL[progresso.nivelAtual] = await carregarQuestoesDoNivel(progresso.nivelAtual);
    }
    mostrar("secao-progresso");
    mostrar("card-questao");
    renderQuestao();
  }

  el("btn-executar").addEventListener("click", executarSomente);
  el("btn-enviar").addEventListener("click", enviarResposta);
  el("btn-proxima").addEventListener("click", irParaProximaQuestao);
  el("btn-revelar-hardcore").addEventListener("click", () => revelarSolucaoHardcore(questaoAtual()));
  el("btn-tentar-de-novo").addEventListener("click", () => {
    esconder("area-solucao");
    el("btn-enviar").disabled = false;
    estadoAtual.mostrandoSolucao = false;
  });
  el("btn-exportar").addEventListener("click", exportarProgresso);
  el("btn-reiniciar").addEventListener("click", reiniciarProgresso);
  el("input-importar").addEventListener("change", (e) => {
    if (e.target.files[0]) importarProgresso(e.target.files[0]);
    e.target.value = "";
  });

  document.querySelectorAll(".nivel").forEach((tab) => {
    tab.addEventListener("click", () => {
      if (tab.classList.contains("bloqueado")) return;
      trocarNivel(tab.dataset.nivel);
    });
  });

  el("editor-codigo").addEventListener("keydown", (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
      e.preventDefault();
      enviarResposta();
    }
  });
}

iniciar();
