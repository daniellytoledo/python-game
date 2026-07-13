# PyQuest 🐍

Jogo de treino de Python, 100% front-end (HTML, CSS e JavaScript puro), sem backend e sem banco de dados.

> 🎮 Se você é jogador(a) e só quer saber como jogar (avatares, pílulas, como salvar seu progresso), veja o [**COMO_JOGAR.md**](./COMO_JOGAR.md). Este README aqui é técnico, voltado pra quem for mexer no código.

- Python roda de verdade no navegador via [Pyodide](https://pyodide.org) (WebAssembly).
- Progresso é salvo no `localStorage` do navegador, com opção de **baixar** (exportar `.json`) e **carregar** (importar `.json`) o progresso manualmente — assim dá pra continuar em outro navegador/computador.
- Questões ficam em arquivos `.json` versionados no próprio repositório (conteúdo estático, sem necessidade de banco de dados).

## Estrutura do projeto

```
pyquest/
├── index.html                     ← página inicial (escolha de jogos)
├── css/
│   ├── theme.css                  ← tema visual Matrix compartilhado
│   └── matrix-rain.js             ← efeito de chuva de código (canvas)
└── games/
    └── python-basico/
        ├── index.html             ← página do jogo
        ├── style.css              ← estilo específico do jogo
        ├── game.js                ← lógica (Pyodide, XP, tentativas, dicas)
        └── questoes.json          ← banco de questões do nível fácil
```

## Como publicar no GitHub Pages (link público, sem deploy)

1. Suba essa pasta como um repositório no GitHub.
2. Vá em **Settings → Pages**.
3. Em "Source", selecione a branch `main` (ou `master`) e a pasta `/ (root)`.
4. Salve. Em ~1 minuto o GitHub gera um link tipo:
   `https://seu-usuario.github.io/nome-do-repositorio/`
5. Pronto — esse é o link que pode divulgar no LinkedIn. Não precisa de Vercel, Netlify nem nada além disso.

⚠️ Importante: **não** funciona abrindo o arquivo `.html` cru pelo GitHub (raw.githubusercontent.com) — o GitHub Pages é obrigatório para o JavaScript rodar.

## Status atual

- ✅ Motor do jogo completo (Pyodide, XP, barra de progresso, dicas, solução, export/import).
- ✅ Tela inicial de seleção: 3 avatares originais em pixel art (O Códex, A Guardiã, O Mentor) + escolha de modo via pílula azul/vermelha.
- ✅ **Pílula azul (guiado)**: dicas normais após 3 erros, resolução automática após 8, sem perder XP ao errar.
- ✅ **Pílula vermelha (hardcore)**: sem dicas, resolução só aparece se o jogador pedir explicitamente (abrindo mão do XP da questão), perde XP a cada erro, mas ganha XP em dobro ao acertar.
- ✅ Engrenagem no cabeçalho só troca a pílula (o avatar não muda no meio do jogo, de propósito).
- ✅ Botões separados **Executar** (só roda o código e mostra a saída) e **Enviar resposta** (roda e conta como tentativa).
- ✅ Nível **Fácil**: 29 questões, cobrindo do `print()` até laços `while`.
- ✅ Nível **Médio**: 24 questões, cobrindo funções, parâmetros padrão, f-strings, dicionários, tuplas, sets, list comprehension, try/except, lambda, enumerate/zip e ordenação. Desbloqueado automaticamente ao concluir o Fácil.
- 🔜 Nível Difícil (ainda não implementado — aba aparece bloqueada).
- 🔜 Completar as 100 questões planejadas originalmente (fácil + médio juntos somam 53 até agora).
- 🔜 Jogos futuros: Python para Análise de Dados, SQL (já com espaço reservado na home).

## Sobre os avatares

Os 3 avatares (`games/python-basico/avatars.js`) são desenhos pixel art **originais**, inspirados na estética "óculos escuros + casaco longo" do gênero cyberpunk — eles não reproduzem os personagens do filme Matrix, para evitar qualquer questão de direitos autorais da Warner Bros. sobre esses personagens específicos.

## Regras do jogo (nível fácil)

- Sem limite de tentativas.
- Após **3 tentativas erradas** na mesma questão → aparece uma dica.
- Após **8 tentativas erradas** → aparece a resolução completa com explicação, e o jogador pode tentar mais uma vez por conta própria.
- XP só é somado na primeira vez que a questão é resolvida (resolver de novo não duplica XP).
