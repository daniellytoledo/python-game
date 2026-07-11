// ===== PyQuest — Avatares em pixel art (originais) =====
// IMPORTANTE: estes são personagens ORIGINAIS, apenas inspirados na estética
// "óculos escuros + casaco longo" do gênero cyberpunk/matrix. Não reproduzem
// os personagens do filme (isso esbarraria em direitos autorais da Warner Bros.).

// Grade é desenhada só na metade (colunas 0..5, sendo a coluna 5 o centro).
// espelhar() completa o desenho, garantindo simetria perfeita no rosto.
function espelhar(metade) {
  return metade + metade.slice(0, 5).split("").reverse().join("");
}

// Silhueta-base compartilhada (14 linhas), pensada como "molde" de rosto
// com óculos escuros. Cada avatar sobrescreve só as linhas que mudam
// (cabelo, queixo, etc), pra não repetir tudo do zero.
const GRADE_BASE = [
  "..kkkk", // 1 - topo da cabeça
  ".kkkkk", // 2
  "kkkkkk", // 3 - ponto mais largo do cabelo
  "kfffff", // 4 - testa
  "kfffff", // 5 - testa
  "kkkkkk", // 6 - armação superior dos óculos
  "kggggk", // 7 - lente
  "kggggk", // 8 - lente
  "kkkkkk", // 9 - armação inferior dos óculos
  "kfffff", // 10 - bochecha
  "kfffff", // 11 - bochecha
  "kffffm", // 12 - boca (pixel central escuro)
  "kfffff", // 13 - queixo
  ".ccccc", // 14 - colarinho/casaco
];

function construirGrade(overrides) {
  const linhas = GRADE_BASE.slice();
  Object.entries(overrides || {}).forEach(([indice, valor]) => {
    linhas[Number(indice)] = valor;
  });
  return linhas.map(espelhar);
}

// Paleta compartilhada — tom de pele neutro/estilizado (não realista),
// igual pra todos os avatares, pra diferenciação ficar por conta de
// silhueta e cor de destaque, não de traços étnicos.
const PALETA_COMUM = {
  ".": null,
  k: "#0a0d0a",
  f: "#c9a878",
  m: "#241a10",
  c: "#101210",
};

const AVATARES = [
  {
    id: "codigo",
    nome: "O Códex",
    descricao: "Calmo, observador, sempre um passo à frente do erro de sintaxe.",
    corDestaque: "#00ff41", // verde matrix clássico
    grade: construirGrade({}), // usa a silhueta-base como está
  },
  {
    id: "guardia",
    nome: "A Guardiã",
    descricao: "Vigia cada linha de código como quem vigia uma linha de código real.",
    corDestaque: "#39e0ff", // ciano
    grade: construirGrade({
      2: "kkkkk.", // pequena repartição central no cabelo
    }),
  },
  {
    id: "mentor",
    nome: "O Mentor",
    descricao: "Já debugou tanto código que só resta a calma. Careca por escolha.",
    corDestaque: "#ffb700", // âmbar
    grade: construirGrade({
      0: "..ffff", // careca: sem cabelo escuro no topo
      1: ".fffff",
      2: "kfffff", // só um contorno fino no ponto mais largo
      12: "kffkkk", // cavanhaque (barba no queixo)
    }),
  },
];

// ---------- Renderização em canvas ----------
function desenharAvatarPixelArt(canvas, grade, paleta, tamanhoPixel) {
  const largura = grade[0].length;
  const altura = grade.length;
  canvas.width = largura * tamanhoPixel;
  canvas.height = altura * tamanhoPixel;
  const ctx = canvas.getContext("2d");
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  for (let y = 0; y < altura; y++) {
    for (let x = 0; x < largura; x++) {
      const chave = grade[y][x];
      const cor = paleta[chave];
      if (!cor) continue; // transparente
      ctx.fillStyle = cor;
      ctx.fillRect(x * tamanhoPixel, y * tamanhoPixel, tamanhoPixel, tamanhoPixel);
    }
  }
}

function paletaDoAvatar(avatarDef) {
  return { ...PALETA_COMUM, g: avatarDef.corDestaque };
}

function gerarDataURLAvatar(avatarDef, tamanhoPixel) {
  const canvas = document.createElement("canvas");
  desenharAvatarPixelArt(canvas, avatarDef.grade, paletaDoAvatar(avatarDef), tamanhoPixel);
  return canvas.toDataURL("image/png");
}

function buscarAvatarPorId(id) {
  return AVATARES.find((a) => a.id === id) || AVATARES[0];
}
