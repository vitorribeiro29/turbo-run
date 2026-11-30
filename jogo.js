/* =========================================================
   TURBO RUN — jogo.js
   ---------------------------------------------------------
   Arthur e Mateus, este é o cérebro do jogo.
   É aqui que o carro anda, colide, coleta moedas e abre baús.
   Leiam os comentários em ordem e vocês entendem tudo.
   ========================================================= */
(() => {
  'use strict';

  /* ---------------------------------------------------------
     Arthur e Mateus: primeiro pegamos todos os elementos do
     HTML que o JS vai usar. Sem essas referências, o código
     não consegue mexer em nada na tela.
     --------------------------------------------------------- */
  const canvas = document.getElementById('gameCanvas');
  const ctx = canvas.getContext('2d');
  const W = canvas.width;   // 960
  const H = canvas.height;  // 540

  const scoreEl         = document.getElementById('score');
  const bestEl          = document.getElementById('bestScore');
  const coinCountEl     = document.getElementById('coinCount');
  const nextChestEl     = document.getElementById('nextChest');
  const pauseButton     = document.getElementById('pauseButton');
  const leftButton      = document.getElementById('leftButton');
  const rightButton     = document.getElementById('rightButton');

  const gameOverlay     = document.getElementById('gameOverlay');
  const overlayEmoji    = document.getElementById('overlayEmoji');
  const overlayEyebrow  = document.getElementById('overlayEyebrow');
  const overlayTitle    = document.getElementById('overlayTitle');
  const overlayText     = document.getElementById('overlayText');
  const mainAction      = document.getElementById('mainAction');

  // [NOVO] Arthur: elementos da loja de baús.
  const buyChestButton  = document.getElementById('buyChestButton');
  const chestPriceEl    = document.getElementById('chestPrice');
  const chestEyebrow    = document.getElementById('chestEyebrow');

  const chestOverlay    = document.getElementById('chestOverlay');
  const chestEmoji      = document.getElementById('chestEmoji');
  const chestTitle      = document.getElementById('chestTitle');
  const chestDesc       = document.getElementById('chestDescription');
  const rewardPreview   = document.getElementById('rewardPreview');
  const rewardCar       = document.getElementById('rewardCar');
  const rewardName      = document.getElementById('rewardName');
  const rewardRarity    = document.getElementById('rewardRarity');
  const openChestButton = document.getElementById('openChestButton');
  const continueButton  = document.getElementById('continueButton');

  const skinGrid        = document.getElementById('skinGrid');
  const collectionCount = document.getElementById('collectionCount');

  /* ---------------------------------------------------------
     Arthur e Mateus: aqui definimos a geometria da pista.
     São 3 faixas; a função laneCenter(i) calcula o centro
     horizontal de cada faixa (0, 1 ou 2).
     --------------------------------------------------------- */
  const LANES   = 3;
  const ROAD_W  = 480;
  const ROAD_X  = (W - ROAD_W) / 2;
  const LANE_W  = ROAD_W / LANES;
  const laneCenter = i => ROAD_X + LANE_W * (i + 0.5);

  // [NOVO] Arthur: preço do baú na loja, em moedas. Quer mais barato ou
  // mais caro? É só mudar este número (o botão da loja se atualiza sozinho).
  const CHEST_PRICE = 100;

  const PLAYER_Y = 428;
  const CAR_W    = 56;
  const CAR_H    = 96;
  const SPAWN_Y  = -130;

  /* ---------------------------------------------------------
     Arthur e Mateus: esta é a lista de skins do jogo.
     - body: cor principal do carro
     - accent: cor da faixa central
     - glow: cor do brilho
     - rarity: raridade (usada só para exibir na garagem)
     - weight: chance de sair no baú (maior = mais comum)
     A skin 'classic' tem weight 0 porque já vem desbloqueada.
     --------------------------------------------------------- */
  const SKINS = [
    { id:'classic', name:'Clássico',       rarity:'COMUM',    weight:0,  body:'#39d6cf', accent:'#a5f8f3', glow:'#39d6cf' },
    { id:'red',     name:'Vermelho Fogo',  rarity:'COMUM',    weight:30, body:'#e63946', accent:'#ff9aa4', glow:'#e63946' },
    { id:'blue',    name:'Azul Turbo',     rarity:'COMUM',    weight:30, body:'#3a86ff', accent:'#9dc4ff', glow:'#3a86ff' },
    { id:'green',   name:'Verde Neon',     rarity:'COMUM',    weight:30, body:'#3ddc84', accent:'#a9f5c9', glow:'#3ddc84' },
    { id:'yellow',  name:'Amarelo Táxi',   rarity:'RARO',     weight:16, body:'#ffd166', accent:'#fff0b8', glow:'#ffd166' },
    { id:'purple',  name:'Roxo Elétrico',  rarity:'RARO',     weight:16, body:'#a855f7', accent:'#dcb8ff', glow:'#a855f7' },
    { id:'orange',  name:'Laranja Solar',  rarity:'RARO',     weight:16, body:'#fb8500', accent:'#ffc27a', glow:'#fb8500' },
    { id:'pink',    name:'Rosa Choque',    rarity:'ÉPICO',    weight:8,  body:'#ff4d9d', accent:'#ffb3d4', glow:'#ff4d9d' },
    { id:'white',   name:'Branco Polar',   rarity:'ÉPICO',    weight:8,  body:'#e8f1fb', accent:'#ffffff', glow:'#cfe3ff' },
    { id:'black',   name:'Preto Sombra',   rarity:'ÉPICO',    weight:8,  body:'#2f3a4c', accent:'#6b7f9c', glow:'#5a7ea8' },
    { id:'gold',    name:'Dourado Real',   rarity:'LENDÁRIO', weight:3,  body:'#ffd700', accent:'#fff6b0', glow:'#ffd700' },
    { id:'rainbow', name:'Arco-Íris',      rarity:'LENDÁRIO', weight:3,  body:'#ff4d9d', accent:'#8ef0ff', glow:'#b06bff', rainbow:true }
  ];

  // Arthur e Mateus: cor de cada raridade, só para colorir a garagem.
  const RARITY_COLOR = {
    'COMUM':    '#9aabc1',
    'RARO':     '#5cb7ff',
    'ÉPICO':    '#c77dff',
    'LENDÁRIO': '#ffd166'
  };

  const RAINBOW_GRADIENT = 'linear-gradient(140deg,#ff4d6d,#ffd166,#4ade80,#3a86ff,#a855f7)';

  // Arthur e Mateus: paleta dos carros inimigos que aparecem na pista.
  const TRAFFIC_COLORS = [
    { body:'#5b6b82', accent:'#8fa3bd', glow:'#5b6b82' },
    { body:'#7a4a4a', accent:'#a86f6f', glow:'#7a4a4a' },
    { body:'#3f5b6b', accent:'#6d8fa3', glow:'#3f5b6b' },
    { body:'#6b6b3f', accent:'#a3a36d', glow:'#6b6b3f' },
    { body:'#4a4a5e', accent:'#7a7a95', glow:'#4a4a5e' }
  ];

  /* ---------------------------------------------------------
     Arthur e Mateus: estas são as "chaves" usadas no
     localStorage. Cada uma guarda uma informação:
     - best: recorde
     - coins: total de moedas
     - skins: lista de skins desbloqueadas
     - equipped: skin equipada no momento
     --------------------------------------------------------- */
  const STORAGE = {
    best:     'turboRun.best',
    coins:    'turboRun.coins',
    skins:    'turboRun.skins',
    equipped: 'turboRun.equipped'
  };

  /* ---------------------------------------------------------
     Arthur e Mateus: todo o estado do jogo vive neste objeto.
     Se quiserem entender o jogo, é aqui que vocês olham primeiro:
     - phase: em que tela o jogo está (ready/playing/paused/chest/over)
     - score, best, coins: os números do HUD
     - speed, distance, scroll: controlam a sensação de velocidade
     - lane, playerX, playerTilt: posição do carro
     - obstacles, pickups, particles: as listas de objetos na tela
     - nextChestAt, nextObstacleAt, nextPickupAt: quando spawnar o quê
     - ownedSkins, equipped: progresso das skins
     --------------------------------------------------------- */
  const state = {
    phase: 'ready',
    score: 0,
    best: 0,
    coins: 0,
    speed: 300,
    distance: 0,
    scroll: 0,
    lane: 1,
    playerX: laneCenter(1),
    playerTilt: 0,
    obstacles: [],
    pickups: [],
    particles: [],
    nextChestAt: 1000,
    nextObstacleAt: 600,
    nextPickupAt: 500,
    shake: 0,
    ownedSkins: ['classic'],
    equipped: 'classic',
    // [NOVO] Arthur: usados na compra de baú.
    // - buying: true quando o baú foi COMPRADO (e não ganho por pontos)
    // - phaseBeforeBuy: em que tela o jogo estava, para voltar depois
    buying: false,
    phaseBeforeBuy: 'ready'
  };

  let visualTime = 0;
  let lastTime = 0;

  /* ---------------------------------------------------------
     Arthur e Mateus: funções utilitárias reaproveitadas
     em várias partes do código.
     --------------------------------------------------------- */

  // Desenha um retângulo com cantos arredondados (usado nos carros).
  function rr(x, y, w, h, r) {
    ctx.beginPath();
    const radius = Math.min(r, w / 2, h / 2);
    ctx.moveTo(x + radius, y);
    ctx.arcTo(x + w, y, x + w, y + h, radius);
    ctx.arcTo(x + w, y + h, x, y + h, radius);
    ctx.arcTo(x, y + h, x, y, radius);
    ctx.arcTo(x, y, x + w, y, radius);
    ctx.closePath();
  }

  // Prende um número entre um mínimo e um máximo.
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  // Formata número no padrão brasileiro (1.000, 2.500...).
  const formatNumber = n => Math.floor(n).toLocaleString('pt-BR');

  // Embaralha um array (usado para sortear faixas).
  function shuffle(arr) {
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  }

  // Acha a skin pelo id; se não existir, devolve a clássica.
  function getSkin(id) {
    return SKINS.find(s => s.id === id) || SKINS[0];
  }

  // Cria uma "caixa" (retângulo) a partir do centro — usada na colisão.
  function box(cx, cy, w, h) {
    return { l: cx - w / 2, r: cx + w / 2, t: cy - h / 2, b: cy + h / 2 };
  }

  // Testa se duas caixas se sobrepõem (colisão AABB).
  function overlap(a, b) {
    return a.l < b.r && a.r > b.l && a.t < b.b && a.b > b.t;
  }

  /* ---------------------------------------------------------
     Arthur e Mateus: carregamento e salvamento do progresso.
     Usamos try/catch porque alguns navegadores bloqueiam
     localStorage — se der erro, o jogo segue com os padrões.
     --------------------------------------------------------- */
  function loadProgress() {
    try {
      const best = parseInt(localStorage.getItem(STORAGE.best) || '0', 10);
      state.best = Number.isFinite(best) && best > 0 ? best : 0;

      const coins = parseInt(localStorage.getItem(STORAGE.coins) || '0', 10);
      state.coins = Number.isFinite(coins) && coins > 0 ? coins : 0;

      const rawSkins = JSON.parse(localStorage.getItem(STORAGE.skins) || '[]');
      if (Array.isArray(rawSkins)) {
        const valid = rawSkins.filter(id => SKINS.some(s => s.id === id));
        state.ownedSkins = Array.from(new Set(['classic', ...valid]));
      }

      const eq = localStorage.getItem(STORAGE.equipped);
      state.equipped = state.ownedSkins.includes(eq) ? eq : 'classic';
    } catch (err) {
      // Se localStorage estiver indisponível, seguimos com os padrões.
    }
  }

  function saveProgress() {
    try {
      localStorage.setItem(STORAGE.best, String(Math.floor(state.best)));
      localStorage.setItem(STORAGE.coins, String(state.coins));
      localStorage.setItem(STORAGE.skins, JSON.stringify(state.ownedSkins));
      localStorage.setItem(STORAGE.equipped, state.equipped);
    } catch (err) { /* ignora se não der pra salvar */ }
  }

  /* ---------------------------------------------------------
     Arthur e Mateus: atualização do HUD.
     Para economizar processamento, só mexemos no DOM
     quando o número realmente mudou (por isso os "shown*").
     --------------------------------------------------------- */
  let shownScore = -1, shownBest = -1, shownCoins = -1, shownChest = -1;

  function updateHud() {
    const s = Math.floor(state.score);
    if (s !== shownScore) {
      shownScore = s;
      scoreEl.textContent = String(s).padStart(6, '0');
    }
    const b = Math.floor(state.best);
    if (b !== shownBest) {
      shownBest = b;
      bestEl.textContent = String(b).padStart(6, '0');
    }
    if (state.coins !== shownCoins) {
      shownCoins = state.coins;
      coinCountEl.textContent = String(state.coins);
    }
    if (state.nextChestAt !== shownChest) {
      shownChest = state.nextChestAt;
      nextChestEl.textContent = formatNumber(state.nextChestAt);
    }
    updateShop();
  }

  /* ---------------------------------------------------------
     [NOVO] Arthur: liga/desliga o botão de comprar baú.
     Fica desativado quando: está correndo, tem baú aberto na
     tela, faltam moedas ou a coleção já está completa.
     --------------------------------------------------------- */
  function updateShop() {
    const complete = state.ownedSkins.length >= SKINS.length;
    const busy = state.phase === 'playing' || state.phase === 'chest';
    const canBuy = !busy && !complete && state.coins >= CHEST_PRICE;

    if (buyChestButton.disabled === canBuy) buyChestButton.disabled = !canBuy;

    const label = complete ? 'Coleção completa ✓'
      : busy && state.phase === 'playing' ? 'Disponível fora da corrida'
      : `Comprar por <strong>${CHEST_PRICE}</strong> 🪙`;
    if (buyChestButton.dataset.label !== label) {
      buyChestButton.dataset.label = label;
      buyChestButton.innerHTML = label;
    }
  }

  /* ---------------------------------------------------------
     Arthur e Mateus: monta a garagem na tela.
     Para cada skin criamos um cartão com:
     - carrinho colorido
     - nome
     - raridade colorida
     - botão (Bloqueada / Equipada / Equipar)
     --------------------------------------------------------- */
  function renderGarage() {
    skinGrid.innerHTML = '';

    SKINS.forEach(skin => {
      const owned = state.ownedSkins.includes(skin.id);
      const equipped = state.equipped === skin.id;

      const card = document.createElement('div');
      card.className = 'skin-card' + (owned ? ' owned' : '') + (equipped ? ' equipped' : '');

      const visual = document.createElement('div');
      visual.className = 'skin-visual';

      const mini = document.createElement('div');
      mini.className = 'mini-car';
      mini.style.background = skin.rainbow ? RAINBOW_GRADIENT : skin.body;
      visual.appendChild(mini);

      const name = document.createElement('span');
      name.className = 'skin-name';
      name.textContent = skin.name;

      const rarity = document.createElement('span');
      rarity.className = 'skin-rarity';
      rarity.textContent = skin.rarity;
      rarity.style.color = RARITY_COLOR[skin.rarity];

      const btn = document.createElement('button');
      btn.type = 'button';

      if (!owned) {
        btn.textContent = 'Bloqueada';
        btn.disabled = true;
      } else if (equipped) {
        btn.textContent = 'Equipada';
        btn.disabled = true;
      } else {
        btn.textContent = 'Equipar';
        btn.addEventListener('click', () => equipSkin(skin.id));
      }

      card.append(visual, name, rarity, btn);
      skinGrid.appendChild(card);
    });

    collectionCount.textContent = `${state.ownedSkins.length} / ${SKINS.length} desbloqueadas`;
  }

  // Equipa uma skin já desbloqueada e salva.
  function equipSkin(id) {
    if (!state.ownedSkins.includes(id)) return;
    state.equipped = id;
    saveProgress();
    renderGarage();
  }

  /* ---------------------------------------------------------
     Arthur e Mateus: controlam os overlays (tela de início,
     pausa, game over). A função é a mesma para todos —
     só muda o texto que passa como parâmetro.
     --------------------------------------------------------- */
  function showGameOverlay({ emoji, eyebrow, title, text, button }) {
    overlayEmoji.textContent = emoji;
    overlayEyebrow.textContent = eyebrow;
    overlayTitle.textContent = title;
    overlayText.textContent = text;
    mainAction.innerHTML = `${button} <span>➜</span>`;
    gameOverlay.classList.remove('hidden');
  }

  function hideGameOverlay() {
    gameOverlay.classList.add('hidden');
  }

  /* ---------------------------------------------------------
     Arthur e Mateus: começar uma corrida nova.
     Zera todos os contadores, esconde overlays e destrava
     o botão de pausa.
     --------------------------------------------------------- */
  function startGame() {
    state.phase = 'playing';
    state.score = 0;
    state.distance = 0;
    state.speed = 300;
    state.scroll = 0;
    state.lane = 1;
    state.playerX = laneCenter(1);
    state.playerTilt = 0;
    state.obstacles = [];
    state.pickups = [];
    state.particles = [];
    state.nextChestAt = 1000;
    state.nextObstacleAt = 600;
    state.nextPickupAt = 500;
    state.shake = 0;

    hideGameOverlay();
    chestOverlay.classList.add('hidden');
    pauseButton.disabled = false;
    pauseButton.textContent = 'Ⅱ';

    shownScore = -1;
    shownChest = -1;
    updateHud();

    lastTime = performance.now();
  }

  // Pausa o jogo e mostra a tela de pausa.
  function pauseGame() {
    if (state.phase !== 'playing') return;
    state.phase = 'paused';
    pauseButton.textContent = '▶️';
    showGameOverlay({
      emoji: '⏸️',
      eyebrow: 'PAUSA',
      title: 'Corrida pausada',
      text: 'Respire fundo. Quando quiser, é só voltar para a pista.',
      button: 'Continuar corrida'
    });
  }

  // Volta da pausa.
  function resumeGame() {
    if (state.phase !== 'paused') return;
    state.phase = 'playing';
    pauseButton.textContent = 'Ⅱ';
    hideGameOverlay();
    lastTime = performance.now();
  }

  /* ---------------------------------------------------------
     Arthur e Mateus: chamada quando o carro bate em algo.
     Solta partículas, salva recorde e mostra a tela de fim.
     --------------------------------------------------------- */
  function crash() {
    if (state.phase !== 'playing') return;

    state.phase = 'over';
    state.shake = 1;

    spawnParticles(state.playerX, PLAYER_Y, '#ff6b6b', 26);
    spawnParticles(state.playerX, PLAYER_Y, '#ffd166', 16);

    if (state.score > state.best) {
      state.best = Math.floor(state.score);
    }
    saveProgress();
    updateHud();

    pauseButton.disabled = true;

    showGameOverlay({
      emoji: '💥',
      eyebrow: 'FIM DE CORRIDA',
      title: 'Você bateu!',
      text: `Pontuação: ${formatNumber(state.score)} • Recorde: ${formatNumber(state.best)} • Moedas: ${state.coins}`,
      button: 'Correr novamente'
    });
  }

  /* ---------------------------------------------------------
     Arthur e Mateus: aqui é a parte do baú.
     Quando o jogador atinge 1.000 pontos (e depois a cada
     1.000), o jogo pausa e mostra a tela do baú.
     --------------------------------------------------------- */
  function triggerChest() {
    state.phase = 'chest';
    state.buying = false;
    state.nextChestAt += 1000;

    showChestScreen({
      eyebrow: 'RECOMPENSA DE 1.000 PONTOS',
      title: 'Um baú apareceu!',
      desc: 'Você chegou a mais um marco. Abra para descobrir sua recompensa.'
    });

    hideGameOverlay();
    pauseButton.disabled = true;

    updateHud();
  }

  /* ---------------------------------------------------------
     [NOVO] Arthur: monta a tela do baú (ainda fechado).
     Antes esse código estava dentro do triggerChest; separamos
     numa função para o baú comprado na loja usar a mesma tela.
     --------------------------------------------------------- */
  function showChestScreen({ eyebrow, title, desc }) {
    chestEmoji.textContent = '🎁';
    chestEyebrow.textContent = eyebrow;
    chestTitle.textContent = title;
    chestDesc.textContent = desc;
    rewardPreview.classList.add('hidden');
    openChestButton.classList.remove('hidden');
    openChestButton.disabled = false;
    continueButton.classList.add('hidden');
    chestOverlay.classList.remove('hidden');
  }

  /* ---------------------------------------------------------
     [NOVO] Arthur: COMPRAR BAÚ COM MOEDAS.
     Regras:
     1) Só dá para comprar fora da corrida (não atrapalha o jogo).
     2) Precisa ter moedas suficientes.
     3) Se já tem todas as skins, não vale a pena comprar.
     Depois de pagar, mostramos a mesma tela de baú de sempre.
     O overlay do baú fica em cima do canvas, por isso rolamos a
     página até lá para o jogador ver.
     --------------------------------------------------------- */
  function buyChest() {
    if (state.phase === 'playing' || state.phase === 'chest') return;
    if (state.coins < CHEST_PRICE) return;
    if (state.ownedSkins.length >= SKINS.length) return;

    state.coins -= CHEST_PRICE;       // cobra o preço
    saveProgress();                   // salva logo, para não perder moedas se fechar a aba

    state.buying = true;
    state.phaseBeforeBuy = state.phase;   // lembra se estava em ready/paused/over
    state.phase = 'chest';

    showChestScreen({
      eyebrow: 'BAÚ COMPRADO',
      title: 'Baú comprado!',
      desc: `Você gastou ${CHEST_PRICE} moedas. Abra para descobrir sua recompensa.`
    });

    updateHud();
    document.getElementById('canvasWrap').scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  /* ---------------------------------------------------------
     Arthur e Mateus: sorteia a skin do baú.
     Cada skin tem um "weight"; sorteamos um número aleatório
     até o total de pesos e descontamos até sobrar uma.
     Quanto maior o peso, mais chance de sair.
     --------------------------------------------------------- */
  function rollSkin() {
    const pool = SKINS.filter(s => s.weight > 0);
    const total = pool.reduce((sum, s) => sum + s.weight, 0);

    let r = Math.random() * total;
    let picked = pool[pool.length - 1];

    for (const skin of pool) {
      r -= skin.weight;
      if (r <= 0) { picked = skin; break; }
    }

    return { skin: picked, isNew: !state.ownedSkins.includes(picked.id) };
  }

  /* ---------------------------------------------------------
     Arthur e Mateus: abrir o baú.
     - Se for skin nova: adiciona à coleção.
     - Se for repetida: dá 75 moedas de consolação.
     Sempre atualiza a garagem e mostra o preview da recompensa.
     --------------------------------------------------------- */
  function openChest() {
    if (state.phase !== 'chest') return;
    if (openChestButton.disabled) return;

    openChestButton.disabled = true;

    const reward = rollSkin();

    if (reward.isNew) {
      state.ownedSkins.push(reward.skin.id);
      chestEmoji.textContent = '🏆';
      chestTitle.textContent = 'Nova skin desbloqueada!';
      chestDesc.textContent = `${reward.skin.name} foi adicionada à sua garagem.`;
    } else {
      state.coins += 75;
      chestEmoji.textContent = '🪙';
      chestTitle.textContent = 'Skin repetida!';
      chestDesc.textContent = `Você já tinha ${reward.skin.name}. Recebeu 75 moedas.`;
    }

    rewardCar.textContent = '🏎️';
    rewardCar.style.background = reward.skin.rainbow
      ? RAINBOW_GRADIENT
      : reward.skin.body;

    rewardName.textContent = reward.skin.name;
    rewardRarity.textContent = reward.skin.rarity;
    rewardRarity.style.color = RARITY_COLOR[reward.skin.rarity];

    rewardPreview.classList.remove('hidden');
    openChestButton.classList.add('hidden');
    continueButton.classList.remove('hidden');

    saveProgress();
    updateHud();
    renderGarage();
  }

  // Continua a corrida depois de fechar o baú.
  function continueRun() {
    if (state.phase !== 'chest') return;

    chestOverlay.classList.add('hidden');

    // [NOVO] Arthur: se o baú foi COMPRADO, não retomamos a corrida:
    // voltamos para a tela em que o jogador estava (início, pausa ou fim).
    if (state.buying) {
      state.buying = false;
      state.phase = state.phaseBeforeBuy;
      updateHud();
      return;
    }

    state.phase = 'playing';
    pauseButton.disabled = false;
    pauseButton.textContent = 'Ⅱ';
    lastTime = performance.now();
  }

  /* =========================================================
     [AJUSTE] Arthur: a PARTE ABAIXO ESTAVA FALTANDO no arquivo
     original (ele terminava cortado no meio de um comentário).
     Sem ela, o jogo dava erro e nada funcionava, porque o código
     chamava funções como spawnParticles() que não existiam.
     Aqui está tudo o que faltava: partículas, atualização do
     jogo a cada quadro, desenho na tela, controles e o início.
     ========================================================= */

  /* ---------------------------------------------------------
     Arthur: PARTÍCULAS (faíscas, poeira, brilho da moeda).
     Cada partícula é um pontinho com posição, velocidade, cor
     e "vida". A vida vai diminuindo até zero e a partícula some.
     --------------------------------------------------------- */
  function spawnParticles(x, y, color, count) {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const power = 60 + Math.random() * 240;
      state.particles.push({
        x, y,
        vx: Math.cos(angle) * power,
        vy: Math.sin(angle) * power,
        life: 0.5 + Math.random() * 0.5,
        maxLife: 1,
        size: 2 + Math.random() * 4,
        color
      });
    }
  }

  function updateParticles(dt) {
    for (const p of state.particles) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.96;          // vai "freando" no ar
      p.vy *= 0.96;
      p.life -= dt;
    }
    // Mantém só as partículas que ainda estão vivas.
    state.particles = state.particles.filter(p => p.life > 0);
  }

  /* ---------------------------------------------------------
     Arthur: TROCAR DE FAIXA.
     dir = -1 vai para a esquerda, dir = +1 para a direita.
     Usamos clamp para o carro nunca sair da pista (0, 1 ou 2).
     --------------------------------------------------------- */
  function moveLane(dir) {
    if (state.phase !== 'playing') return;
    state.lane = clamp(state.lane + dir, 0, LANES - 1);
  }

  /* ---------------------------------------------------------
     Arthur: CRIAR OBSTÁCULOS (carros do trânsito).
     Sorteamos 1 ou 2 faixas para bloquear, mas NUNCA as 3 ao
     mesmo tempo. Assim sempre existe um caminho livre e o jogo
     fica justo.
     --------------------------------------------------------- */
  function spawnObstacles() {
    const lanes = shuffle([0, 1, 2]);
    // Com o passar do tempo, mais chance de vir 2 carros juntos.
    const howMany = Math.random() < clamp((state.speed - 300) / 700, 0.1, 0.45) ? 2 : 1;

    for (let i = 0; i < howMany; i++) {
      state.obstacles.push({
        lane: lanes[i],
        x: laneCenter(lanes[i]),
        y: SPAWN_Y,
        v: 100 + Math.random() * 60,  // velocidade do carro inimigo (menor que a sua)
        colors: TRAFFIC_COLORS[Math.floor(Math.random() * TRAFFIC_COLORS.length)]
      });
    }
  }

  /* ---------------------------------------------------------
     Arthur: CRIAR MOEDAS.
     Só colocamos a moeda numa faixa que não tenha carro perto
     do ponto de nascimento, senão ela nasceria "dentro" do carro.
     --------------------------------------------------------- */
  function spawnPickup() {
    const lane = Math.floor(Math.random() * LANES);
    const blocked = state.obstacles.some(o => o.lane === lane && o.y < SPAWN_Y + 260);
    if (blocked) return;
    state.pickups.push({ lane, x: laneCenter(lane), y: SPAWN_Y, spin: Math.random() * 6 });
  }

  /* ---------------------------------------------------------
     Arthur: ATUALIZAÇÃO DO JOGO. Roda a cada quadro (~60x/s).
     "dt" é o tempo (em segundos) desde o quadro anterior.
     Multiplicar tudo por dt faz o jogo andar na MESMA velocidade
     em qualquer computador ou celular, rápido ou lento.
     --------------------------------------------------------- */
  function update(dt) {
    // 1) Velocidade sobe aos poucos, até um limite (fica mais difícil).
    state.speed = Math.min(700, state.speed + 6 * dt);

    // 2) Distância percorrida, rolagem da pista e pontuação.
    state.distance += state.speed * dt;
    state.scroll   += state.speed * dt;
    state.score    += state.speed * dt * 0.1;   // ~30 pontos/s no começo

    // 3) Carro do jogador desliza suavemente até o centro da faixa.
    const targetX = laneCenter(state.lane);
    state.playerX += (targetX - state.playerX) * Math.min(1, dt * 14);
    // A inclinação (tilt) mostra o carro "virando" enquanto muda de faixa.
    state.playerTilt = clamp((targetX - state.playerX) / 60, -1, 1) * 0.18;

    // 4) Hora de criar mais obstáculos / moedas?
    if (state.distance >= state.nextObstacleAt) {
      spawnObstacles();
      // Quanto mais rápido, menor a distância entre os carros (mín. 420).
      state.nextObstacleAt += Math.max(420, 640 - state.speed * 0.3) + Math.random() * 140;
    }
    if (state.distance >= state.nextPickupAt) {
      spawnPickup();
      state.nextPickupAt += 380 + Math.random() * 420;
    }

    // 5) Mover obstáculos e moedas para baixo.
    //    Carros inimigos andam, então parecem mais lentos que a pista.
    for (const o of state.obstacles) o.y += (state.speed - o.v) * dt;
    for (const p of state.pickups)   { p.y += state.speed * dt; p.spin += dt * 6; }

    // 6) COLISÃO. Usamos caixas um pouco menores que o desenho do
    //    carro, assim "bater de raspão" não mata injustamente.
    const me = box(state.playerX, PLAYER_Y, CAR_W - 14, CAR_H - 18);
    for (const o of state.obstacles) {
      if (overlap(me, box(o.x, o.y, CAR_W - 14, CAR_H - 18))) {
        crash();
        return;   // acabou a corrida, não precisa continuar o quadro
      }
    }

    // 7) Pegar moedas.
    state.pickups = state.pickups.filter(p => {
      if (overlap(me, box(p.x, p.y, 34, 34))) {
        state.coins += 1;
        state.score += 10;
        spawnParticles(p.x, p.y, '#ffd166', 10);
        saveProgress();
        return false;       // remove a moeda coletada
      }
      return true;
    });

    // 8) Limpar o que já saiu da tela (evita o jogo ficar pesado).
    state.obstacles = state.obstacles.filter(o => o.y < H + 160);
    state.pickups   = state.pickups.filter(p => p.y < H + 60);

    // 9) Atingiu a pontuação do baú? Abre a tela do baú.
    if (state.score >= state.nextChestAt) triggerChest();

    // 10) Se passou o recorde, já atualiza ao vivo no HUD.
    if (state.score > state.best) state.best = Math.floor(state.score);
  }

  /* ---------------------------------------------------------
     Arthur: DESENHO. O canvas é como uma folha em branco: a cada
     quadro apagamos tudo e desenhamos de novo, de trás pra frente
     (primeiro o chão, depois a pista, depois os carros).
     --------------------------------------------------------- */
  function drawBackground() {
    // Grama dos lados
    ctx.fillStyle = '#16323a';
    ctx.fillRect(0, 0, W, H);

    // Faixas listradas na grama, rolando para dar sensação de velocidade
    ctx.fillStyle = 'rgba(255,255,255,.035)';
    const stripe = 80;
    const off = state.scroll % (stripe * 2);
    for (let y = -stripe * 2 + off; y < H; y += stripe * 2) {
      ctx.fillRect(0, y, ROAD_X, stripe);
      ctx.fillRect(ROAD_X + ROAD_W, y, ROAD_X, stripe);
    }

    // Asfalto
    ctx.fillStyle = '#2b3442';
    ctx.fillRect(ROAD_X, 0, ROAD_W, H);

    // Bordas da pista
    ctx.fillStyle = '#e8eef6';
    ctx.fillRect(ROAD_X - 6, 0, 6, H);
    ctx.fillRect(ROAD_X + ROAD_W, 0, 6, H);

    // Linhas tracejadas entre as faixas (rolam com o "scroll")
    ctx.fillStyle = 'rgba(255,255,255,.55)';
    const dash = 46, gap = 34;
    const lineOff = state.scroll % (dash + gap);
    for (let i = 1; i < LANES; i++) {
      const x = ROAD_X + LANE_W * i - 2;
      for (let y = -dash + lineOff; y < H; y += dash + gap) {
        ctx.fillRect(x, y, 4, dash);
      }
    }
  }

  // Arthur: desenha UM carro. Serve para o jogador e para o trânsito,
  // só mudam as cores. "tilt" inclina o carro ao virar.
  function drawCar(x, y, colors, tilt, rainbow) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(tilt || 0);

    let body = colors.body, accent = colors.accent, glow = colors.glow;
    if (rainbow) {   // skin arco-íris: a cor gira com o tempo
      const hue = (visualTime * 120) % 360;
      body = `hsl(${hue}, 85%, 60%)`;
      accent = `hsl(${(hue + 60) % 360}, 90%, 80%)`;
      glow = `hsl(${(hue + 120) % 360}, 90%, 65%)`;
    }

    const w = CAR_W, h = CAR_H;

    // Sombra / brilho embaixo do carro
    ctx.shadowColor = glow;
    ctx.shadowBlur = 18;
    ctx.fillStyle = 'rgba(0,0,0,.35)';
    rr(-w / 2 + 3, -h / 2 + 6, w, h, 12);
    ctx.fill();
    ctx.shadowBlur = 0;

    // Rodas
    ctx.fillStyle = '#10151d';
    rr(-w / 2 - 4, -h / 2 + 12, 8, 24, 3); ctx.fill();
    rr( w / 2 - 4, -h / 2 + 12, 8, 24, 3); ctx.fill();
    rr(-w / 2 - 4,  h / 2 - 36, 8, 24, 3); ctx.fill();
    rr( w / 2 - 4,  h / 2 - 36, 8, 24, 3); ctx.fill();

    // Carroceria
    ctx.fillStyle = body;
    rr(-w / 2, -h / 2, w, h, 14);
    ctx.fill();

    // Faixa central
    ctx.fillStyle = accent;
    ctx.fillRect(-4, -h / 2 + 4, 8, h - 8);

    // Para-brisa (frente = parte de cima) e vidro de trás
    ctx.fillStyle = 'rgba(12,28,44,.85)';
    rr(-w / 2 + 8, -h / 2 + 18, w - 16, 20, 6); ctx.fill();
    rr(-w / 2 + 9,  h / 2 - 30, w - 18, 14, 5); ctx.fill();

    // Faróis
    ctx.fillStyle = '#fff6c9';
    ctx.fillRect(-w / 2 + 6, -h / 2 + 3, 10, 5);
    ctx.fillRect( w / 2 - 16, -h / 2 + 3, 10, 5);

    // Lanternas traseiras
    ctx.fillStyle = '#ff4d4d';
    ctx.fillRect(-w / 2 + 6, h / 2 - 7, 10, 4);
    ctx.fillRect( w / 2 - 16, h / 2 - 7, 10, 4);

    ctx.restore();
  }

  // Arthur: moeda girando (o "spin" faz ela parecer 3D achatando).
  function drawCoin(p) {
    const squish = Math.abs(Math.cos(p.spin));
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.shadowColor = '#ffd166';
    ctx.shadowBlur = 14;
    ctx.fillStyle = '#ffd166';
    ctx.beginPath();
    ctx.ellipse(0, 0, 4 + 12 * squish, 14, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#fff1b8';
    ctx.beginPath();
    ctx.ellipse(0, 0, 2 + 6 * squish, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawParticles() {
    for (const p of state.particles) {
      ctx.globalAlpha = clamp(p.life / p.maxLife, 0, 1);
      ctx.fillStyle = p.color;
      ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
    }
    ctx.globalAlpha = 1;
  }

  function draw() {
    ctx.save();

    // Tremor de tela quando bate (state.shake vai de 1 até 0)
    if (state.shake > 0) {
      const s = state.shake * 10;
      ctx.translate((Math.random() - 0.5) * s, (Math.random() - 0.5) * s);
    }

    drawBackground();

    state.pickups.forEach(drawCoin);
    state.obstacles.forEach(o => drawCar(o.x, o.y, o.colors, 0, false));

    // Quando o jogo acabou, o carro some (explodiu 💥).
    if (state.phase !== 'over') {
      const skin = getSkin(state.equipped);
      drawCar(state.playerX, PLAYER_Y, skin, state.playerTilt, skin.rainbow);
    }

    drawParticles();
    ctx.restore();
  }

  /* ---------------------------------------------------------
     Arthur: O LOOP DO JOGO. requestAnimationFrame chama esta
     função a cada quadro. Ela calcula o dt, atualiza (se o jogo
     estiver rolando) e desenha sempre.
     --------------------------------------------------------- */
  function loop(now) {
    // Limitamos o dt para o jogo não "pular" se a aba ficar travada.
    const dt = Math.min((now - lastTime) / 1000, 0.05) || 0;
    lastTime = now;
    visualTime += dt;

    if (state.phase === 'playing') {
      update(dt);
    } else if (state.phase === 'ready') {
      state.scroll += 90 * dt;        // pista andando devagar na tela inicial
    }

    // Partículas e tremor continuam até na tela de game over.
    updateParticles(dt);
    state.shake = Math.max(0, state.shake - dt * 2.5);

    draw();
    updateHud();
    requestAnimationFrame(loop);
  }

  /* ---------------------------------------------------------
     Arthur: CONTROLES.
     - Teclado: setas ou A/D mudam de faixa; P ou Esc pausam.
     - Celular: botões ← → na tela e também deslizar o dedo.
     --------------------------------------------------------- */
  window.addEventListener('keydown', e => {
    const key = e.key.toLowerCase();

    if (key === 'arrowleft' || key === 'a') {
      e.preventDefault();
      moveLane(-1);
    } else if (key === 'arrowright' || key === 'd') {
      e.preventDefault();
      moveLane(1);
    } else if (key === 'p' || key === 'escape') {
      if (state.phase === 'playing') pauseGame();
      else if (state.phase === 'paused') resumeGame();
    }
  });

  leftButton.addEventListener('click',  () => moveLane(-1));
  rightButton.addEventListener('click', () => moveLane(1));

  // Deslizar o dedo no jogo (celular): detecta o sentido do movimento.
  let touchStartX = null;
  canvas.addEventListener('touchstart', e => {
    touchStartX = e.touches[0].clientX;
  }, { passive: true });
  canvas.addEventListener('touchend', e => {
    if (touchStartX === null) return;
    const diff = e.changedTouches[0].clientX - touchStartX;
    if (Math.abs(diff) > 30) moveLane(diff > 0 ? 1 : -1);
    touchStartX = null;
  }, { passive: true });

  // Botão grande do meio: começa o jogo ou volta da pausa.
  mainAction.addEventListener('click', () => {
    if (state.phase === 'paused') resumeGame();
    else startGame();   // vale para "ready" e "over"
  });

  pauseButton.addEventListener('click', () => {
    if (state.phase === 'playing') pauseGame();
    else if (state.phase === 'paused') resumeGame();
  });

  openChestButton.addEventListener('click', openChest);
  buyChestButton.addEventListener('click', buyChest);   // [NOVO] loja de baús
  continueButton.addEventListener('click', continueRun);

  // Se o jogador trocar de aba no meio da corrida, pausamos sozinho.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) pauseGame();
  });

  /* ---------------------------------------------------------
     Arthur: INÍCIO. Carrega o progresso salvo, monta a garagem,
     atualiza os números e liga o loop. A tela inicial já aparece
     porque o overlay está visível no HTML.
     --------------------------------------------------------- */
  pauseButton.disabled = true;   // não dá pra pausar antes de começar
  chestPriceEl.textContent = CHEST_PRICE;
  loadProgress();
  renderGarage();
  updateHud();
  requestAnimationFrame(loop);
})();
