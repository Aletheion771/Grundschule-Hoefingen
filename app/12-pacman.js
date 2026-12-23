/* Ö-Pacman – eigenständiges Spiel, Soft-CI, Original-Assets */
(function(){
 const section=document.querySelector('#pacman-game');if(!section)return;
 const canvas=section.querySelector('#pacman-board'),ctx=canvas.getContext('2d');
 const scoreNode=section.querySelector('#pacman-score'),livesNode=section.querySelector('#pacman-lives'),bestNode=section.querySelector('#pacman-best'),statusNode=section.querySelector('#pacman-status'),levelNode=section.querySelector('#pacman-level'),shieldNode=section.querySelector('#pacman-shield');
 const startButton=section.querySelector('#pacman-start'),pauseButton=section.querySelector('#pacman-pause'),restartButton=section.querySelector('#pacman-restart'),backButton=section.querySelector('#pacman-back');
 const rows=['###############','#.............#','#.###.###.###.#','#o#...#...#...#','#.#.#.#.#.#.#.#','#...#...#...#.#','###.###.###.###','#...#...#...#.#','#.#.#.#.#.#.#.#','#...#...#...#o#','#.###.###.###.#','#.............#','###############'];
 const cols=15,rowCount=13,tile=30,dirs={up:{x:0,y:-1},down:{x:0,y:1},left:{x:-1,y:0},right:{x:1,y:0}},BEST_KEY='fv-oepacman-best-v1';
 let stepMs=420;
 const speedSelect=section.querySelector('#pacman-speed');
 const load=src=>{const img=new Image();img.src=src;return img};
 const enemyImgs=['oe-aufgeregt','oe-staunen','oe-verlegen','oe-rentier'].map(x=>load('./assets/ci/'+x+'.svg')),sparkle=load('./assets/ci/funkel.svg');
 let maze=[],dots=0,score=0,lives=3,level=1,invulnerableUntil=0,rafId=0,lastFrame=0,accumulator=0,tick=0,playing=false,paused=false;
 let player={x:1,y:1,dir:'right',next:'right'},enemies=[];
 function best(){try{return Number(localStorage.getItem(BEST_KEY)||0)}catch(_){return 0}}
 function hud(){
  scoreNode.textContent=score;livesNode.textContent='♥ '.repeat(lives).trim()||'–';bestNode.textContent=best();
  if(levelNode)levelNode.textContent=level+' / 5';
  updateShieldHud();
 }
 function updateShieldHud(){
  if(!shieldNode)return;
  const seconds=Math.max(0,Math.ceil((invulnerableUntil-performance.now())/1000));
  shieldNode.textContent=seconds>0?seconds+' s':'–';
  shieldNode.classList.toggle('is-active',seconds>0);
 }
 function loadLevel(){
  maze=rows.map(r=>r.split(''));dots=maze.reduce((n,r)=>n+r.filter(c=>c==='.'||c==='o').length,0);
  tick=0;player={x:1,y:1,dir:'right',next:'right'};
  const pool=[{x:13,y:1,dir:'left',image:0},{x:13,y:11,dir:'up',image:1},{x:1,y:11,dir:'right',image:2},{x:7,y:5,dir:'down',image:3}];
  const count=[2,2,3,3,4][level-1];enemies=pool.slice(0,count);
  hud();draw();
 }
 function reset(){
  score=0;lives=3;level=1;invulnerableUntil=0;loadLevel();
 }
 function wall(x,y){return y<0||y>=rowCount||x<0||x>=cols||maze[y][x]==='#'}
 function move(o,dir){const d=dirs[dir];if(!d||wall(o.x+d.x,o.y+d.y))return false;o.x+=d.x;o.y+=d.y;o.dir=dir;return true}
 function enemyMove(e){
  const reverse={up:'down',down:'up',left:'right',right:'left'}[e.dir];
  const options=Object.keys(dirs).filter(k=>!wall(e.x+dirs[k].x,e.y+dirs[k].y));
  const forward=options.filter(k=>k!==reverse),pool=forward.length?forward:options;if(!pool.length)return;
  const dir=Math.random()<.4?pool.slice().sort((a,b)=>{
   const da=dirs[a],db=dirs[b];
   return Math.abs(e.x+da.x-player.x)+Math.abs(e.y+da.y-player.y)-Math.abs(e.x+db.x-player.x)-Math.abs(e.y+db.y-player.y)
  })[0]:pool[Math.floor(Math.random()*pool.length)];move(e,dir);
 }
 function stop(){if(rafId){cancelAnimationFrame(rafId);rafId=0}lastFrame=0;accumulator=0}
 function gameFrame(timestamp){
  if(!playing||paused){rafId=0;return}
  if(!lastFrame)lastFrame=timestamp;
  accumulator+=Math.min(timestamp-lastFrame,250);lastFrame=timestamp;
  while(accumulator>=stepMs&&playing&&!paused){tickGame();accumulator-=stepMs}
  updateShieldHud();
  if(playing&&!paused)rafId=requestAnimationFrame(gameFrame);else rafId=0;
 }
 function finish(win){
  stop();playing=false;paused=false;pauseButton.disabled=true;startButton.disabled=false;startButton.textContent='Noch einmal spielen';
  statusNode.textContent=win?'Fantastisch! Alle 5 Level geschafft!':'Oh je! Keine Leben mehr. Versuch es gleich noch einmal!';
  draw();
 }
 function completeLevel(){
  if(level>=5){finish(true);return}
  level++;invulnerableUntil=performance.now()+3000;loadLevel();
  statusNode.textContent='Level '+level+' von 5! Die Ö-Figuren werden schneller.';
 }
 function collect(){
  const c=maze[player.y][player.x];if(c!=='.'&&c!=='o')return;
  maze[player.y][player.x]=' ';dots--;score+=c==='o'?50:10;
  if(c==='o'){invulnerableUntil=performance.now()+7000;statusNode.textContent='Funkelschutz! Du bist 7 Sekunden unverwundbar.'}
  if(score>best())try{localStorage.setItem(BEST_KEY,String(score))}catch(_){}
  hud();if(dots<=0)completeLevel();
 }
 function hit(){
  if(performance.now()<invulnerableUntil)return;
  if(!enemies.some(e=>e.x===player.x&&e.y===player.y))return;
  lives--;hud();if(lives<=0){finish(false);return}
  statusNode.textContent='Huch! Ein Ö hat dich erwischt. Weiter geht’s!';
  player={x:1,y:1,dir:'right',next:'right'};
  enemies.forEach((e,i)=>Object.assign(e,{x:[13,13,1,7][i],y:[1,11,11,5][i]}));
 }
 function tickGame(){
  tick++;
  if(!move(player,player.next)){
   if(!move(player,player.dir)){
    const reverse={up:'down',down:'up',left:'right',right:'left'}[player.dir];
    const choices=Object.keys(dirs).filter(d=>d!==reverse&&!wall(player.x+dirs[d].x,player.y+dirs[d].y));
    const fallback=choices.length?choices:Object.keys(dirs).filter(d=>!wall(player.x+dirs[d].x,player.y+dirs[d].y));
    if(fallback.length){const d=fallback[0];player.next=d;move(player,d)}
   }
  }
  collect();if(!playing)return;
  const enemyEvery=[4,3,2,1,1][level-1];if(tick%enemyEvery===0)enemies.forEach(enemyMove);hit();if(!playing)return;draw();
 }
 function start(){
  stop();if(speedSelect)stepMs=Number(speedSelect.value)||420;reset();playing=true;paused=false;startButton.disabled=true;pauseButton.disabled=false;pauseButton.textContent='Pause';
  statusNode.textContent='Los geht’s! Sammle alle Sterne und weiche den Ö-Figuren aus!';lastFrame=0;accumulator=0;rafId=requestAnimationFrame(gameFrame);
 }
 function pause(){
  if(!playing)return;
  if(paused){paused=false;lastFrame=0;accumulator=0;pauseButton.textContent='Pause';statusNode.textContent='Weiter geht’s!';rafId=requestAnimationFrame(gameFrame)}
  else{paused=true;stop();pauseButton.textContent='Weiter';statusNode.textContent='Spiel pausiert.'}
  draw();
 }
 function drawPacman(){
  const cx=player.x*tile+tile/2,cy=player.y*tile+tile/2,r=11.5;
  const shielded=performance.now()<invulnerableUntil;
  if(shielded){ctx.beginPath();ctx.arc(cx,cy,14.2,0,Math.PI*2);ctx.fillStyle='rgba(183,156,242,.28)';ctx.fill();ctx.lineWidth=3;ctx.strokeStyle='#6B35B5';ctx.stroke();ctx.beginPath();ctx.arc(cx,cy,17,0,Math.PI*2);ctx.setLineDash([3,3]);ctx.lineWidth=1.5;ctx.strokeStyle='#FFE35C';ctx.stroke();ctx.setLineDash([])}
  const angle={right:0,down:Math.PI/2,left:Math.PI,up:-Math.PI/2}[player.dir]||0;
  const mouth=.16+Math.abs(Math.sin(tick*.55))*.34;
  ctx.beginPath();ctx.moveTo(cx,cy);ctx.arc(cx,cy,r,angle+mouth,angle+Math.PI*2-mouth);ctx.closePath();
  ctx.fillStyle='#FFE35C';ctx.fill();ctx.lineWidth=2.2;ctx.strokeStyle='#141414';ctx.stroke();
  ctx.beginPath();ctx.arc(cx+Math.cos(angle-.85)*5,cy+Math.sin(angle-.85)*5,1.35,0,Math.PI*2);ctx.fillStyle='#141414';ctx.fill();
 }
 function draw(){
  const w=cols*tile,h=rowCount*tile;if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
  ctx.clearRect(0,0,w,h);ctx.fillStyle='#F6F0E3';ctx.fillRect(0,0,w,h);
  for(let y=0;y<rowCount;y++)for(let x=0;x<cols;x++){
   const c=maze[y][x],px=x*tile,py=y*tile;
   if(c==='#'){ctx.fillStyle='#E8DFF5';ctx.fillRect(px+1,py+1,tile-2,tile-2);ctx.fillStyle='#D6C6EE';ctx.fillRect(px+5,py+5,tile-10,tile-10)}
   else if(c==='.'){ctx.beginPath();ctx.fillStyle='#F0705A';ctx.arc(px+15,py+15,2.5,0,Math.PI*2);ctx.fill()}
   else if(c==='o'){if(sparkle.complete&&sparkle.naturalWidth)ctx.drawImage(sparkle,px+5,py+5,20,20);else{ctx.beginPath();ctx.fillStyle='#FFE35C';ctx.arc(px+15,py+15,7,0,Math.PI*2);ctx.fill()}}
  }
  function sprite(img,x,y,color){const px=x*tile+3,py=y*tile+3;if(img.complete&&img.naturalWidth)ctx.drawImage(img,px,py,24,24);else{ctx.beginPath();ctx.fillStyle=color;ctx.arc(px+12,py+12,10,0,Math.PI*2);ctx.fill()}}
  drawPacman();enemies.forEach((e,i)=>sprite(enemyImgs[e.image],e.x,e.y,['#B79CF2','#11705F','#F0705A','#E8B94F'][i]));
  if(paused){ctx.fillStyle='rgba(246,240,227,.78)';ctx.fillRect(0,0,w,h);ctx.fillStyle='#51466A';ctx.font='bold 25px Inter,Arial';ctx.textAlign='center';ctx.fillText('PAUSE',w/2,h/2)}
 }
 function direction(d){if(dirs[d])player.next=d}
 let touch=null;
 canvas.addEventListener('pointerdown',e=>{
  touch={x:e.clientX,y:e.clientY};
  try{canvas.setPointerCapture(e.pointerId)}catch(_){}
  e.preventDefault();
 },{passive:false});
 canvas.addEventListener('pointerup',e=>{
  if(!touch)return;const dx=e.clientX-touch.x,dy=e.clientY-touch.y;
  if(Math.max(Math.abs(dx),Math.abs(dy))>12)direction(Math.abs(dx)>Math.abs(dy)?(dx>0?'right':'left'):(dy>0?'down':'up'));
  touch=null;e.preventDefault();
 },{passive:false});
 canvas.addEventListener('pointercancel',()=>{touch=null});
 canvas.addEventListener('touchstart',e=>{const t=e.changedTouches[0];if(t)touch={x:t.clientX,y:t.clientY}},{passive:true});
 canvas.addEventListener('touchend',e=>{if(!touch)return;const t=e.changedTouches[0];if(t){const dx=t.clientX-touch.x,dy=t.clientY-touch.y;if(Math.max(Math.abs(dx),Math.abs(dy))>10)direction(Math.abs(dx)>Math.abs(dy)?(dx>0?'right':'left'):(dy>0?'down':'up'))}touch=null},{passive:true});
 canvas.addEventListener('touchcancel',()=>{touch=null},{passive:true});
 window.addEventListener('keydown',e=>{
  if(section.hidden)return;const map={ArrowUp:'up',ArrowDown:'down',ArrowLeft:'left',ArrowRight:'right'};
  if(map[e.key]){e.preventDefault();direction(map[e.key])}if(e.key===' '&&playing){e.preventDefault();pause()}
 });
 startButton.addEventListener('click',start);restartButton.addEventListener('click',start);pauseButton.addEventListener('click',pause);
 function hideGameView(){stop();playing=false;paused=false;section.hidden=true;document.body.classList.remove('pacman-open')}
 window.closePacmanGameView=hideGameView;
 function closeGame(){hideGameView();openMore()}
 backButton.addEventListener('click',closeGame);
 window.openPacmanGame=function(){
  try{if(typeof showHomeContent==='function')showHomeContent(false)}catch(e){console.warn(e)}
  try{if(typeof closeNewsDetail==='function')closeNewsDetail(false)}catch(e){console.warn(e)}
  try{if(typeof closeCalendar==='function')closeCalendar()}catch(e){}
  try{if(typeof closeInfoViews==='function')closeInfoViews()}catch(e){}
  try{if(typeof closeMore==='function')closeMore()}catch(e){}
  ['.welcome','#news','#home-dashboard','.home-favorites-strip','#all-news-view','#news-detail-view','#calendar','#info-dashboard','#info-detail-view','#more','#memory-game','#favorites'].forEach(selector=>{const el=document.querySelector(selector);if(el)el.hidden=true});
  stop();playing=false;paused=false;
  document.body.classList.add('pacman-open');
  section.hidden=false;section.removeAttribute('hidden');section.style.setProperty('display','block','important');section.style.visibility='visible';
  start();
  document.querySelectorAll('nav a').forEach(a=>a.classList.toggle('active',a.getAttribute('href')==='#more'));
  window.scrollTo({top:0,behavior:'instant'});
  requestAnimationFrame(()=>section.scrollIntoView({behavior:'smooth',block:'start'}));
 };
 document.addEventListener('click',event=>{
  const trigger=event.target.closest('[data-open-pacman]');if(!trigger)return;
  event.preventDefault();event.stopPropagation();window.openPacmanGame();
 },true);
 document.querySelectorAll('nav a').forEach(a=>a.addEventListener('click',()=>{if(!section.hidden){stop();playing=false;section.hidden=true;document.body.classList.remove('pacman-open')}}));
 reset();
})();