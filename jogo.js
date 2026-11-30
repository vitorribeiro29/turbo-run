(() => {
  'use strict';
  const canvas = document.getElementById('gameCanvas');
  const ctx = canvas.getContext('2d');
  const W = canvas.width, H = canvas.height;
  const $ = id => document.getElementById(id);
  const ui = {
    score:$('score'), best:$('bestScore'), coins:$('coinCount'), next:$('nextChest'),
    pause:$('pauseButton'), overlay:$('gameOverlay'), emoji:$('overlayEmoji'),
    eyebrow:$('overlayEyebrow'), title:$('overlayTitle'), message:$('overlayText'),
    main:$('mainAction'), chest:$('chestOverlay'), chestEmoji:$('chestEmoji'),
    chestEyebrow:$('chestEyebrow'), chestTitle:$('chestTitle'), chestText:$('chestDescription'),
    preview:$('rewardPreview'), rewardCar:$('rewardCar'), rewardName:$('rewardName'),
    rarity:$('rewardRarity'), open:$('openChestButton'), cont:$('continueButton'),
    buy:$('buyChestButton'), garage:$('skinGrid'), count:$('collectionCount')
  };
  const road = {x:240,width:480};
  const laneWidth = road.width / 3;
  const laneX = lane => road.x + laneWidth * (lane + .5);
  const player = {lane:1,x:laneX(1),y:428,w:56,h:96};
  const skins = [
    ['classic','Clássico','COMUM','#39d6cf',0],['red','Vermelho Fogo','COMUM','#e63946',30],
    ['blue','Azul Turbo','COMUM','#3a86ff',30],['green','Verde Neon','COMUM','#3ddc84',30],
    ['yellow','Amarelo Táxi','RARO','#ffd166',16],['purple','Roxo Elétrico','RARO','#a855f7',16],
    ['orange','Laranja Solar','RARO','#fb8500',16],['pink','Rosa Choque','ÉPICO','#ff4d9d',8],
    ['white','Branco Polar','ÉPICO','#e8f1fb',8],['black','Preto Sombra','ÉPICO','#2f3a4c',8],
    ['gold','Dourado Real','LENDÁRIO','#ffd700',3],['rainbow','Arco-Íris','LENDÁRIO','#b06bff',3]
  ].map(([id,name,rarity,color,weight])=>({id,name,rarity,color,weight}));
  const rarityColor={COMUM:'#9aabc1',RARO:'#5cb7ff','ÉPICO':'#c77dff','LENDÁRIO':'#ffd166'};
  function read(key,fallback){try{const v=localStorage.getItem('turboRun.'+key);return v===null?fallback:JSON.parse(v);}catch{return fallback;}}
  function save(){try{localStorage.setItem('turboRun.best',JSON.stringify(game.best));localStorage.setItem('turboRun.coins',JSON.stringify(game.coins));localStorage.setItem('turboRun.skins',JSON.stringify(game.owned));localStorage.setItem('turboRun.equipped',JSON.stringify(game.equipped));}catch{}}
  const saved=read('skins',['classic']);
  const game={
    phase:'ready',score:0,best:Number(read('best',0))||0,coins:Number(read('coins',0))||0,
    owned:Array.isArray(saved)?[...new Set(['classic',...saved.filter(id=>skins.some(s=>s.id===id))])]:['classic'],
    equipped:read('equipped','classic'),speed:300,roadOffset:0,obstacles:[],coinsOnRoad:[],particles:[],
    spawn:0,coinSpawn:0,nextChest:1000,reward:null,wasPlaying:false,last:0
  };
  if(!game.owned.includes(game.equipped))game.equipped='classic';
  const fmt=n=>Math.floor(n).toLocaleString('pt-BR');
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  const rand=(a,b)=>Math.random()*(b-a)+a;
  function updateHud(){
    ui.score.textContent=String(Math.floor(game.score)).padStart(6,'0');
    ui.best.textContent=String(game.best).padStart(6,'0');
    ui.coins.textContent=fmt(game.coins);
    ui.next.textContent=fmt(game.nextChest);
    ui.count.textContent=game.owned.length+' / '+skins.length+' desbloqueadas';
    ui.buy.disabled=game.phase==='playing'||game.phase==='chest'||game.coins<100||game.owned.length===skins.length;
  }
  function showMain(eyebrow,title,message,label){
    ui.emoji.textContent=game.phase==='over'?'💥':'🏁';
    ui.eyebrow.textContent=eyebrow;ui.title.textContent=title;ui.message.textContent=message;
    ui.main.textContent=label;ui.overlay.classList.remove('hidden');
  }
  function hideMain(){ui.overlay.classList.add('hidden');}
  function randomSkin(){
    const pool=skins.filter(s=>s.weight>0),total=pool.reduce((sum,s)=>sum+s.weight,0);
    let roll=Math.random()*total;
    for(const s of pool){roll-=s.weight;if(roll<=0)return s;}
    return pool[0];
  }
  function showChest(shop=false){
    game.phase='chest';game.reward=null;
    ui.chestEmoji.textContent='🎁';
    ui.chestEyebrow.textContent=shop?'BAÚ COMPRADO':'RECOMPENSA DE 1.000 PONTOS';
    ui.chestTitle.textContent='Um baú apareceu!';
    ui.chestText.textContent=shop?'Você comprou um baú. Abra para descobrir sua recompensa.':'Você chegou a mais um marco. Abra para descobrir sua recompensa.';
    ui.preview.classList.add('hidden');ui.open.classList.remove('hidden');ui.open.disabled=false;
    ui.cont.classList.add('hidden');ui.chest.classList.remove('hidden');ui.pause.disabled=true;updateHud();
  }
  function openChest(){
    if(game.phase!=='chest'||game.reward)return;
    const reward=randomSkin(),fresh=!game.owned.includes(reward.id);game.reward=reward;
    if(fresh)game.owned.push(reward.id);else game.coins+=75;
    ui.chestEmoji.textContent=fresh?'🎉':'🪙';
    ui.chestTitle.textContent=fresh?'Nova skin desbloqueada!':'Skin repetida!';
    ui.chestText.textContent=fresh?reward.name+' foi adicionada à sua garagem.':'Você já tinha '+reward.name+'. Recebeu 75 moedas.';
    ui.rewardCar.textContent='🏎️';ui.rewardCar.style.background=reward.color;
    ui.rewardName.textContent=reward.name;ui.rarity.textContent=reward.rarity;ui.rarity.style.color=rarityColor[reward.rarity];
    ui.preview.classList.remove('hidden');ui.open.classList.add('hidden');ui.cont.classList.remove('hidden');
    save();renderGarage();updateHud();
  }
  function continueGame(){
    if(game.phase!=='chest'||!game.reward)return;
    ui.chest.classList.add('hidden');game.reward=null;
    if(game.wasPlaying){game.phase='playing';game.last=performance.now();ui.pause.disabled=false;}
    else{game.phase='ready';showMain('PRONTO PARA A PRÓXIMA','Turbo Run','Desvie dos carros, colete moedas e tente superar seu recorde.','Começar a correr');}
    updateHud();
  }
  function startGame(){
    game.phase='playing';game.score=0;game.speed=300;game.roadOffset=0;game.obstacles=[];game.coinsOnRoad=[];game.particles=[];
    game.spawn=0;game.coinSpawn=0;game.nextChest=1000;player.lane=1;player.x=laneX(1);
    hideMain();ui.chest.classList.add('hidden');ui.pause.disabled=false;ui.pause.textContent='Ⅱ';game.last=performance.now();updateHud();
  }
  function pauseGame(){
    if(game.phase!=='playing')return;game.phase='paused';ui.pause.textContent='▶';
    showMain('PAUSADO','Corrida pausada','Respire fundo. Quando quiser, volte para a pista.','Continuar corrida');
  }
  function resumeGame(){
    if(game.phase!=='paused')return;game.phase='playing';ui.pause.textContent='Ⅱ';hideMain();game.last=performance.now();
  }
  function gameOver(){
    if(game.phase!=='playing')return;game.phase='over';game.best=Math.max(game.best,Math.floor(game.score));save();
    ui.pause.disabled=true;showMain('FIM DE CORRIDA','Você bateu!','Pontuação: '+fmt(game.score)+' • Recorde: '+fmt(game.best)+' • Moedas: '+fmt(game.coins),'Correr novamente');updateHud();
  }
  function move(dir){if(game.phase==='playing')player.lane=clamp(player.lane+dir,0,2);}
  function spawnObstacle(){
    const lane=Math.floor(Math.random()*3),colors=['#596b82','#7a4a4a','#3f5b6b','#6b6b3f'];
    game.obstacles.push({lane,x:laneX(lane),y:-120,w:60,h:94,speed:rand(25,70),color:colors[Math.floor(Math.random()*colors.length)]});
  }
  function spawnCoin(){const lane=Math.floor(Math.random()*3);game.coinsOnRoad.push({x:laneX(lane),y:-30,spin:0});}
  function particles(x,y,color){
    for(let i=0;i<9;i++){const a=rand(0,Math.PI*2),v=rand(40,180);game.particles.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,life:.55,max:.55,color,size:rand(2,5)});}
  }
  function roundRect(x,y,w,h,r){ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fill();}
  function drawCar(x,y,w,h,color){
    ctx.save();ctx.translate(x,y);ctx.shadowColor=color;ctx.shadowBlur=12;ctx.fillStyle='#10151d';
    roundRect(-w/2-4,-h/2+12,8,24,3);roundRect(w/2-4,-h/2+12,8,24,3);roundRect(-w/2-4,h/2-36,8,24,3);roundRect(w/2-4,h/2-36,8,24,3);
    ctx.shadowBlur=0;ctx.fillStyle=color;roundRect(-w/2,-h/2,w,h,14);
    ctx.fillStyle='rgba(12,28,44,.85)';roundRect(-w/2+8,-h/2+18,w-16,20,6);roundRect(-w/2+9,-h/2-30,w-18,14,5);
    ctx.fillStyle='#fff6c9';ctx.fillRect(-w/2+6,-h/2+3,10,5);ctx.fillRect(w/2-16,-h/2+3,10,5);
    ctx.fillStyle='#ff4d4d';ctx.fillRect(-w/2+6,h/2-7,10,4);ctx.fillRect(w/2-16,h/2-7,10,4);ctx.restore();
  }
  function drawRoad(){
    ctx.fillStyle='#263648';ctx.fillRect(road.x,0,road.width,H);
    ctx.fillStyle='#183025';ctx.fillRect(0,0,road.x,H);ctx.fillRect(road.x+road.width,0,W-road.x-road.width);
    ctx.fillStyle='#e1e8ef';ctx.fillRect(road.x+3,0,4,H);ctx.fillRect(road.x+road.width-7,0,4,H);
    ctx.fillStyle='rgba(255,255,255,.55)';
    for(let lane=1;lane<3;lane++){const x=road.x+laneWidth*lane-2;for(let y=-80+game.roadOffset;y<H;y+=80)ctx.fillRect(x,y,4,42);}
  }
  function draw(){
    ctx.clearRect(0,0,W,H);drawRoad();
    for(const c of game.coinsOnRoad){ctx.save();ctx.translate(c.x,c.y);const sx=Math.abs(Math.cos(c.spin));ctx.shadowColor='#ffd166';ctx.shadowBlur=14;ctx.fillStyle='#ffd166';ctx.beginPath();ctx.ellipse(0,0,4+12*sx,14,0,0,Math.PI*2);ctx.fill();ctx.restore();}
    for(const o of game.obstacles)drawCar(o.x,o.y,o.w,o.h,o.color);
    const skin=skins.find(s=>s.id===game.equipped)||skins[0];drawCar(player.x,player.y,player.w,player.h,skin.color);
    for(const p of game.particles){ctx.globalAlpha=clamp(p.life/p.max,0,1);ctx.fillStyle=p.color;ctx.fillRect(p.x,p.y,p.size,p.size);}ctx.globalAlpha=1;
  }
  function update(dt){
    if(game.phase!=='playing')return;
    game.score+=dt*24;game.speed=Math.min(620,300+game.score*.45);player.x+=(laneX(player.lane)-player.x)*Math.min(1,dt*13);
    game.roadOffset=(game.roadOffset+game.speed*dt)%80;game.spawn+=dt;game.coinSpawn+=dt;
    if(game.spawn>Math.max(.58,1.25-(game.speed-300)/900)){spawnObstacle();game.spawn=0;}
    if(game.coinSpawn>1.05){spawnCoin();game.coinSpawn=0;}
    for(const o of game.obstacles){o.y+=(game.speed+o.speed)*dt;if(Math.abs(o.x-player.x)<43&&Math.abs(o.y-player.y)<78){gameOver();return;}}
    for(const c of game.coinsOnRoad){c.y+=game.speed*dt;c.spin+=dt*7;if(Math.abs(c.x-player.x)<34&&Math.abs(c.y-player.y)<55){c.y=H+100;game.coins+=10;particles(c.x,c.y,'#ffd166');save();}}
    game.obstacles=game.obstacles.filter(o=>o.y<H+130);game.coinsOnRoad=game.coinsOnRoad.filter(c=>c.y<H+40);
    for(const p of game.particles){p.x+=p.vx*dt;p.y+=p.vy*dt;p.vx*=.96;p.vy*=.96;p.life-=dt;}game.particles=game.particles.filter(p=>p.life>0);
    if(Math.floor(game.score)>=game.nextChest){game.wasPlaying=true;game.nextChest+=1000;showChest(false);}
    if(Math.floor(game.score)>game.best)game.best=Math.floor(game.score);
    updateHud();
  }
  function renderGarage(){
    ui.garage.innerHTML='';
    skins.forEach(s=>{
      const owned=game.owned.includes(s.id),equipped=game.equipped===s.id;
      const card=document.createElement('div');card.className='skin-card '+(owned?'owned':'locked')+(equipped?' equipped':'');
      const visual=document.createElement('div');visual.className='skin-visual';const car=document.createElement('div');car.className='mini-car';car.style.background=s.color;visual.append(car);
      const name=document.createElement('span');name.className='skin-name';name.textContent=s.name;
      const rarity=document.createElement('span');rarity.className='skin-rarity';rarity.textContent=s.rarity;rarity.style.color=rarityColor[s.rarity];
      const btn=document.createElement('button');btn.type='button';btn.textContent=!owned?'Bloqueada':equipped?'Equipada':'Equipar';btn.disabled=!owned||equipped;
      btn.addEventListener('click',()=>{game.equipped=s.id;save();renderGarage();});
      card.append(visual,name,rarity,btn);ui.garage.append(card);
    });
    updateHud();
  }
  function buyChest(){
    if(game.phase==='playing'||game.phase==='chest'||game.coins<100||game.owned.length===skins.length)return;
    game.coins-=100;game.wasPlaying=false;save();showChest(true);updateHud();
  }
  function loop(now){
    const dt=Math.min((now-game.last)/1000||0,.05);game.last=now;
    update(dt);draw();requestAnimationFrame(loop);
  }
  ui.main.addEventListener('click',()=>game.phase==='paused'?resumeGame():startGame());
  ui.pause.addEventListener('click',()=>game.phase==='playing'?pauseGame():resumeGame());
  ui.open.addEventListener('click',openChest);ui.cont.addEventListener('click',continueGame);ui.buy.addEventListener('click',buyChest);
  $('leftButton').addEventListener('click',()=>move(-1));$('rightButton').addEventListener('click',()=>move(1));
  window.addEventListener('keydown',e=>{
    const k=e.key.toLowerCase();if(['arrowleft','arrowright',' '].includes(k))e.preventDefault();
    if(k==='arrowleft'||k==='a')move(-1);if(k==='arrowright'||k==='d')move(1);
    if(k==='p'||k==='escape'||k===' '){if(game.phase==='playing')pauseGame();else if(game.phase==='paused')resumeGame();}
  });
  let touchX=null;
  canvas.addEventListener('touchstart',e=>{touchX=e.touches[0].clientX;},{passive:true});
  canvas.addEventListener('touchend',e=>{if(touchX===null)return;const dx=e.changedTouches[0].clientX-touchX;if(Math.abs(dx)>28)move(dx>0?1:-1);touchX=null;},{passive:true});
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&game.phase==='playing')pauseGame();});
  ui.pause.disabled=true;renderGarage();updateHud();draw();
  game.last=performance.now();requestAnimationFrame(loop);
})();