// Efeito de "chuva de código" ao fundo, estilo Matrix.
// Uso: <canvas id="matrix-rain"></canvas> + <script src="../../css/matrix-rain.js"></script>
(function () {
  function iniciarChuva() {
    const canvas = document.getElementById('matrix-rain');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');

    const caracteres = 'アイウエオカキクケコサシスセソ01アイウエオカキクケコ$#@%&PYTHON'.split('');
    let largura, altura, colunas, gotas;
    const tamanhoFonte = 16;

    function redimensionar() {
      largura = canvas.width = window.innerWidth;
      altura = canvas.height = window.innerHeight;
      colunas = Math.floor(largura / tamanhoFonte);
      gotas = new Array(colunas).fill(0).map(() => Math.floor(Math.random() * -50));
    }
    redimensionar();
    window.addEventListener('resize', redimensionar);

    function desenhar() {
      ctx.fillStyle = 'rgba(0, 0, 0, 0.08)';
      ctx.fillRect(0, 0, largura, altura);
      ctx.fillStyle = '#00ff41';
      ctx.font = tamanhoFonte + 'px monospace';

      for (let i = 0; i < colunas; i++) {
        const char = caracteres[Math.floor(Math.random() * caracteres.length)];
        ctx.fillText(char, i * tamanhoFonte, gotas[i] * tamanhoFonte);
        if (gotas[i] * tamanhoFonte > altura && Math.random() > 0.975) {
          gotas[i] = 0;
        }
        gotas[i]++;
      }
    }

    const prefereMenosMovimento = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!prefereMenosMovimento) {
      setInterval(desenhar, 50);
    } else {
      // Ainda desenha um frame estático único, sem animação contínua.
      desenhar();
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', iniciarChuva);
  } else {
    iniciarChuva();
  }
})();
