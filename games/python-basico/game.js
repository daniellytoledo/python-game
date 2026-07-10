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

// ---------- Progresso (localStorage) ----------
function progressoPadrao() {
  return { xp: 0, indiceAtual: 0, respondidas: {} };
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
  el("contador-questao").textContent = `Questão ${Math.min(atual + 1, total)} de ${total}`;
  const q = questaoAtual();
  el("modulo-atual").textContent = q ? q.modulo : "Concluído!";
  el("xp-valor").textContent = progresso.xp;
}

function limparAreasDeResultado() {
  el("area-feedback").textContent = "";
  el("area-feedback").className = "";
  el("area-dica").style.display = "none";
  el("area-dica").textContent = "";
  el("area-explicacao").style.display = "none";
  el("area-solucao").style.display = "none";
  el("btn-enviar").disabled = false;
}

function renderQuestao() {
  const q = questaoAtual();

  if (!q) {
    // Acabaram as questões do nível fácil
    el("conteudo-questao").innerHTML =
      '<p style="font-size:20px; text-align:center; padding: 40px 0;">🎉 Você concluiu todas as questões do nível fácil!<br><span style="font-size:14px; color: var(--green-dim);">O nível médio ainda está sendo preparado.</span></p>';
    atualizarBarraProgresso();
    return;
  }

  estadoAtual = {
    indice: progresso.indiceAtual,
    tentativasErradas: (progresso.respondidas[q.id] && progresso.respondidas[q.id].tentativas) || 0,
    indiceDica: 0,
    resolvida: (progresso.respondidas[q.id] && progresso.respondidas[q.id].resolvida) || false,
    mostrandoSolucao: false,
  };

  el("badge-tipo").textContent = q.tipo === "codigo" ? "💻 Exercício de código" : "📘 Teórica";
  el("badge-xp").textContent = `+${q.xp} XP`;
  el("enunciado").textContent = q.enunciado;

  limparAreasDeResultado();

  if (q.tipo === "codigo") {
    el("area-codigo").style.display = "block";
    el("area-multipla-escolha").style.display = "none";
    el("editor-codigo").value = q.codigo_inicial || "";
  } else {
    el("area-codigo").style.display = "none";
    const container = el("area-multipla-escolha");
    container.style.display = "flex";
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
    } else {
      const saidaLimpa = resultado.saida.replace(/\n$/, "");
      acertou = saidaLimpa.trim() === q.validacao.esperado.trim();
      if (!acertou) mensagemErro = "A saída não bateu com o esperado.";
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
    el("area-dica").style.display = "none";
    mostrarExplicacao(q);
  } else {
    estadoAtual.tentativasErradas++;
    salvarTentativas(q);
    el("area-feedback").className = "erro";
    el("area-feedback").textContent = "❌ " + mensagemErro + " Tente novamente.";
    atualizarTentativasInfo();
    el("btn-enviar").disabled = false;

    if (estadoAtual.tentativasErradas >= LIMITE_TENTATIVAS_SOLUCAO) {
      mostrarSolucao(q);
    } else if (estadoAtual.tentativasErradas >= LIMITE_TENTATIVAS_DICA) {
      mostrarDica(q);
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
  if (!jaResolvida) {
    progresso.xp += q.xp;
  }
  salvarProgresso(progresso);
  el("xp-valor").textContent = progresso.xp;
}

function mostrarDica(q) {
  const dicas = q.dicas || [];
  if (dicas.length === 0) return;
  const idx = Math.min(estadoAtual.indiceDica, dicas.length - 1);
  el("area-dica").style.display = "block";
  el("area-dica").textContent = "💡 Dica: " + dicas[idx];
  estadoAtual.indiceDica = Math.min(estadoAtual.indiceDica + 1, dicas.length - 1);
}

function mostrarSolucao(q) {
  estadoAtual.mostrandoSolucao = true;
  el("area-dica").style.display = "none";
  el("area-solucao").style.display = "block";
  el("texto-explicacao-solucao").textContent = q.explicacao;
  el("codigo-solucao").textContent = q.solucao;
  el("btn-enviar").disabled = true;
}

function mostrarExplicacao(q) {
  el("area-explicacao").style.display = "block";
  el("area-solucao").style.display = "none";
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

// ---------- Inicialização ----------
async function iniciar() {
  TODAS_QUESTOES = await carregarQuestoes();
  await iniciarPyodide();

  el("carregando-pyodide").style.display = "none";
  el("conteudo-questao").style.display = "block";

  renderQuestao();

  el("btn-enviar").addEventListener("click", enviarResposta);
  el("btn-proxima").addEventListener("click", irParaProximaQuestao);
  el("btn-tentar-de-novo").addEventListener("click", () => {
    el("area-solucao").style.display = "none";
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
