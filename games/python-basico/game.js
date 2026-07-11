// ===== PyQuest — Python Básico — motor do jogo =====

const CHAVE_PROGRESSO = "pyquest_progresso_python_basico";
const LIMITE_TENTATIVAS_DICA = 3;
const LIMITE_TENTATIVAS_SOLUCAO = 8;

let TODAS_QUESTOES = []; // achatado: [{...questao, modulo: "Nome do módulo"}]
let pyodideInstance = null;

let estadoAtual = {
  indice: 0,
  tentativasErradas: 0,
  indiceDica: 0,
  resolvida: false,
  mostrandoSolucao: false,
};

// ---------- Elementos ----------
const el = (id) => document.getElementById(id);
const mostrar = (id) => el(id).classList.remove("oculto");
const esconder = (id) => el(id).classList.add("oculto");

// ---------- Progresso (localStorage) ----------
function progressoPadrao() {
  return { xp: 0, indiceAtual: 0, respondidas: {}, avatarId: null, modoPilula: null };
}

function carregarProgresso() {
  try {
    const bruto = localStorage.getItem(CHAVE_PROGRESSO);
    if (!bruto) return progressoPadrao();
    const parsed = JSON.parse(bruto);
    if (typeof parsed.xp !== "number" || typeof parsed.indiceAtual !== "number") {
      return progressoPadrao();
    }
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
async function carregarQuestoes() {
  const resp = await fetch("questoes.json");
  const dados = await resp.json();
  const achatado = [];
  dados.modulos.forEach((modulo) => {
    modulo.questoes.forEach((q) => {
      achatado.push({ ...q, modulo: modulo.nome });
    });
  });
  return achatado;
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
  return TODAS_QUESTOES[progresso.indiceAtual];
}

function atualizarBarraProgresso() {
  const total = TODAS_QUESTOES.length;
  const atual = progresso.indiceAtual;
  const pct = total > 0 ? Math.min(100, (atual / total) * 100) : 0;
  el("barra-preenchida").style.width = pct + "%";
  el("personagem-progresso").style.left = pct + "%";
  el("personagem-progresso").src = dataURLDoAvatarAtual();
  el("contador-questao").textContent = `Questão ${Math.min(atual + 1, total)} de ${total}`;
  const q = questaoAtual();
  el("modulo-atual").textContent = q ? q.modulo : "Concluído!";
  el("xp-valor").textContent = progresso.xp;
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
    consoleEl.textContent = 'Clique em "Executar & Enviar" para rodar seu código aqui.';
    consoleEl.className = "console-conteudo vazio";
  }
}

function renderQuestao() {
  const q = questaoAtual();

  if (!q) {
    // Acabaram as questões do nível fácil
    el("conteudo-questao").innerHTML = `
      <div class="tela-conclusao">
        <div class="titulo-conclusao">🎉 Nível Fácil concluído!</div>
        <p class="subtitulo-conclusao">Você resolveu todas as questões disponíveis por enquanto. O nível médio ainda está sendo preparado.</p>
        <div class="acoes-conclusao">
          <a href="../../index.html" class="btn btn-primary">🏠 Voltar para a Home</a>
          <button class="btn" disabled title="Em desenvolvimento">▶ Modo Médio (em breve)</button>
        </div>
      </div>`;
    atualizarBarraProgresso();
    return;
  }

  estadoAtual = {
    indice: progresso.indiceAtual,
    tentativasErradas: (progresso.respondidas[q.id] && progresso.respondidas[q.id].tentativas) || 0,
    indiceDica: 0,
    resolvida: (progresso.respondidas[q.id] && progresso.respondidas[q.id].resolvida) || false,
    mostrandoSolucao: false,
    abriuMaoDoXP: false,
  };

  el("badge-tipo").textContent = q.tipo === "codigo" ? "💻 Exercício de código" : "📘 Teórica";
  el("badge-xp").textContent = `+${q.xp} XP`;
  el("enunciado").textContent = q.enunciado;

  limparAreasDeResultado();

  if (q.tipo === "codigo") {
    mostrar("area-codigo");
    esconder("area-multipla-escolha");
    el("editor-codigo").value = q.codigo_inicial || "";
  } else {
    esconder("area-codigo");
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
        // Checagens extras: garantem que o enunciado foi seguido de verdade,
        // não só que a saída bateu por coincidência (ex: valor "chumbado" no código).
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
      // Modo hardcore: nunca mostra dica nem revela a solução sozinho.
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
  if (!progresso.respondidas[q.id]) progresso.respondidas[q.id] = { tentativas: 0, resolvida: false };
  progresso.respondidas[q.id].tentativas = estadoAtual.tentativasErradas;
  salvarProgresso(progresso);
}

function marcarComoResolvida(q) {
  estadoAtual.resolvida = true;
  const jaResolvida = progresso.respondidas[q.id] && progresso.respondidas[q.id].resolvida;
  if (!progresso.respondidas[q.id]) progresso.respondidas[q.id] = { tentativas: 0, resolvida: false };
  progresso.respondidas[q.id].resolvida = true;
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
  el("btn-enviar").disabled = false; // no hardcore, ele ainda pode tentar digitar e enviar por conta própria
}

function mostrarExplicacao(q) {
  mostrar("area-explicacao");
  esconder("area-solucao");
  el("texto-explicacao").textContent = q.explicacao;
  el("btn-enviar").disabled = true;
}

function irParaProximaQuestao() {
  progresso.indiceAtual++;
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
      if (typeof dados.xp !== "number" || typeof dados.indiceAtual !== "number") {
        alert("Arquivo de progresso inválido.");
        return;
      }
      progresso = dados;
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
  progresso = progressoPadrao();
  salvarProgresso(progresso);
  renderQuestao();
}

// ---------- Tela de seleção (avatar + pílula) ----------
let selecaoTemp = { avatarId: null, modo: null };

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
  el("btn-comecar-jornada").disabled = !(selecaoTemp.avatarId && selecaoTemp.modo);
}

function abrirTelaSelecao() {
  selecaoTemp = { avatarId: progresso.avatarId, modo: progresso.modoPilula };
  marcarSelecaoAtual();
  esconder("card-questao");
  mostrar("tela-selecao");
}

function confirmarSelecao() {
  progresso.avatarId = selecaoTemp.avatarId;
  progresso.modoPilula = selecaoTemp.modo;
  salvarProgresso(progresso);
  esconder("tela-selecao");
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
  el("btn-trocar-config").addEventListener("click", abrirTelaSelecao);
}

// ---------- Inicialização ----------
async function iniciar() {
  TODAS_QUESTOES = await carregarQuestoes();
  await iniciarPyodide();

  esconder("carregando-pyodide");
  mostrar("conteudo-questao");
  configurarTelaSelecao();

  if (!progresso.avatarId || !progresso.modoPilula) {
    mostrar("tela-selecao");
    esconder("card-questao");
  } else {
    mostrar("card-questao");
    renderQuestao();
  }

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

  // Enviar com Ctrl+Enter dentro do editor de código
  el("editor-codigo").addEventListener("keydown", (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
      e.preventDefault();
      enviarResposta();
    }
  });
}

iniciar();
