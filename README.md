# PyQuest 🐍

Jogo de treino de Python, 100% front-end (HTML, CSS e JavaScript puro), sem backend e sem banco de dados.

> 🎮 Se você é jogador(a) e só quer saber como jogar (avatares, pílulas, como salvar seu progresso), veja o [**COMO_JOGAR.md**](./COMO_JOGAR.md). Este README aqui é técnico, voltado pra quem for mexer no código.

- Python roda de verdade no navegador via [Pyodide](https://pyodide.org) (WebAssembly).
- Progresso é salvo no `localStorage` do navegador, com opção de **baixar** (exportar `.json`) e **carregar** (importar `.json`) o progresso manualmente — assim dá pra continuar em outro navegador/computador.
- Questões ficam em arquivos `.json` versionados no próprio repositório (conteúdo estático, sem necessidade de banco de dados).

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

# Como jogar o PyQuest 🐍🕶️

Bem-vindo(a) à Matrix do Python. Esse é um joguinho pra treinar e nunca mais esquecer os conceitos da linguagem — do básico ao avançado, aos poucos, com exercícios curtos e explicados.

## Primeiros passos

Quando você abre o jogo pela primeira vez, duas escolhas aparecem antes de tudo:

**1. Escolha seu avatar**
Três personagens originais, em pixel art, cada um com seu estilo:
- **O Códex** — calmo, observador
- **A Guardiã** — atenta a cada detalhe
- **O Mentor** — já viu de tudo, só resta a experiência

Esse avatar é só estético: ele acompanha sua barra de progresso durante o jogo. Escolha o que mais combinar com você.

**2. Escolha sua pílula**
Essa escolha muda como o jogo funciona:

| | 💊 Pílula Azul (Guiado) | 💊 Pílula Vermelha (Hardcore) |
|---|---|---|
| Dicas | Aparecem após 3 tentativas erradas | Nunca aparecem |
| Resolução | Aparece automaticamente após 8 erros | Só aparece se você pedir — e ao pedir, abre mão do XP daquela questão |
| Perder XP ao errar | Não | Sim (10% do valor da questão a cada erro) |
| XP ao acertar | Normal | Em dobro |

Não tem "certo ou errado" aqui — é sobre o quanto você quer se desafiar. Dá pra trocar de pílula a qualquer momento clicando no ⚙ no topo da tela (o avatar, esse não muda no meio do caminho).

## Como funcionam as questões

Cada questão tem um XP associado, que você ganha ao resolver corretamente pela primeira vez.

Existem dois tipos:

- **📘 Teóricas** — perguntas de múltipla escolha sobre conceitos.
- **💻 De código** — você escreve Python de verdade num editor, e o código roda direto no seu navegador (sem precisar instalar nada). Aqui você tem dois botões:
  - **Executar** → só roda seu código e mostra o resultado no console, sem contar como tentativa. Use pra testar à vontade antes de enviar.
  - **Enviar resposta** → roda o código e confere se a resposta está correta. Isso sim conta como tentativa.

Se você errar, pode tentar quantas vezes quiser — não existe limite de tentativas, só as regras de dica/resolução da sua pílula, explicadas acima.

Depois de acertar, sempre aparece um pequeno texto explicando o conceito por trás da questão — vale a pena ler mesmo se você já acertou de primeira, porque às vezes reforça um detalhe importante.

## Níveis

O jogo é dividido em **Fácil → Médio → Difícil**. Você só desbloqueia o próximo nível depois de terminar todas as questões do nível atual. As abas no topo da tela mostram em qual nível você está e quais ainda estão bloqueados (🔒).

## Progresso: o que é salvo automaticamente

Enquanto você joga no mesmo navegador, no mesmo computador/celular, **seu progresso é salvo sozinho** a cada questão respondida — XP, quais questões você já resolveu, em qual você parou, seu avatar e sua pílula escolhida. Você pode fechar a aba, fechar o navegador, desligar o computador: ao voltar, o jogo continua exatamente de onde parou.

Isso é salvo localmente nesse navegador específico (é chamado de `localStorage`) — ou seja, **não é salvo em nenhum servidor**, é só ali, entre o site e o seu navegador.

## Quando usar o "Baixar progresso" e o "Carregar progresso"

Os botões no rodapé do jogo servem pra levar seu progresso pra além desse navegador. Use quando:

- Quiser continuar jogando em **outro navegador** (ex: jogou no Chrome, quer seguir no Firefox).
- Quiser continuar em **outro computador ou celular**.
- Quiser ter um **backup** do seu progresso, por segurança (por exemplo, antes de limpar os dados do navegador, ou só por precaução).

### Como baixar seu progresso

1. Clique em **⬇ Baixar progresso**, no rodapé da tela do jogo.
2. Um arquivo `pyquest-progresso-python-basico.json` vai ser baixado pro seu computador/celular.
3. Guarde esse arquivo em algum lugar seguro (Google Drive, pendrive, e-mail pra você mesmo, etc.).

### Como carregar um progresso salvo

1. Clique em **⬆ Carregar progresso**, no rodapé da tela do jogo.
2. Selecione o arquivo `.json` que você baixou antes.
3. Pronto — o jogo vai atualizar tudo (XP, questões resolvidas, avatar, pílula, nível atual) com base nesse arquivo.

⚠️ **Atenção:** carregar um progresso substitui completamente o progresso atual daquele navegador. Se você tiver algo importante salvo só ali, baixe um backup antes de importar outro arquivo por cima.

## Reiniciar do zero

Se quiser recomeçar (por exemplo, pra jogar de novo no modo hardcore), tem o botão **↺ Reiniciar progresso** no rodapé. Ele pede confirmação antes, porque não tem volta — a não ser que você tenha um backup baixado antes.

---

Bom jogo, e que o código esteja com você. 🟢
