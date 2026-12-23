/* ==========================================================
 * Memory-Spiel – Förderverein-CI
 * Ausschließlich Originaldateien aus assets/ci/
 * ========================================================== */
(function(){
  const section=document.querySelector('#memory-game');
  if(!section)return;
  const board=section.querySelector('#memory-board');
  const pairSelect=section.querySelector('#memory-pairs');
  const difficultySelect=section.querySelector('#memory-difficulty');
  const movesNode=section.querySelector('#memory-moves');
  const timeNode=section.querySelector('#memory-time');
  const bestNode=section.querySelector('#memory-best');
  const statusNode=section.querySelector('#memory-status');
  const startButton=section.querySelector('#memory-start');
  const restartButton=section.querySelector('#memory-restart');
  const backButton=section.querySelector('#memory-back');
  const config=section.querySelector('#memory-config');
  const playPanel=section.querySelector('#memory-play');
  const mascot='./assets/ci/oe-freude.svg';
  const assets=[
    ['oe-freude','Ö – Freude','oe-freude.svg','figure'],
    ['oe-jubel','Ö – Jubel','oe-jubel.svg','figure'],
    ['oe-aufgeregt','Ö – Aufgeregt','oe-aufgeregt.svg','figure'],
    ['oe-staunen','Ö – Staunen','oe-staunen.svg','figure'],
    ['oe-verlegen','Ö – Verlegen','oe-verlegen.svg','figure'],
    ['oe-engel','Ö – Engel','oe-engel.svg','figure'],
    ['oe-rentier','Ö – Rentier','oe-rentier.svg','figure'],
    ['oe-weihnachtsmann','Ö – Weihnachtsmann','oe-weihnachtsmann.svg','figure'],
    ['oe-wichtel','Ö – Wichtel','oe-wichtel.svg','figure'],
    ['blume','Blume','blume.svg','ornament'],
    ['funkel','Funkel','funkel.svg','ornament'],
    ['haus','Haus','haus.svg','ornament'],
    ['herz','Herz','herz.svg','ornament'],
    ['herz-kontur','Herz-Kontur','herz-kontur.svg','ornament'],
    ['kalender','Kalender','kalender.svg','ornament'],
    ['plus-blase','Plus-Blase','plus-blase.svg','ornament'],
    ['schirm','Schirm','schirm.svg','ornament'],
    ['smiley','Smiley','smiley.svg','ornament'],
    ['sonne','Sonne','sonne.svg','ornament'],
    ['sprechblase','Sprechblase','sprechblase.svg','ornament'],
    ['stift','Stift','stift.svg','ornament'],
    ['wolke','Wolke','wolke.svg','ornament'],
    ['logo-signet-standard','Logo-Signet','logo-signet-standard.svg','logo'],
    ['logo-signet-auf-lila','Logo auf Lila','logo-signet-auf-lila.svg','logo'],
    ['logo-signet-auf-tanne','Logo auf Tanne','logo-signet-auf-tanne.svg','logo'],
    ['logo-signet-auf-tinte','Logo auf Tinte','logo-signet-auf-tinte.svg','logo'],
    ['wortmarke-standard','Wortmarke','wortmarke-standard.svg','logo'],
    ['wortmarke-hell-auf-dunkel','Wortmarke hell','wortmarke-hell-auf-dunkel.svg','logo'],
    ['signet','Signet','signet.svg','logo']
  ];
  const delays={easy:1400,medium:950,hard:550};
  const difficultyNames={easy:'Leicht',medium:'Mittel',hard:'Knifflig'};
  let cards=[],opened=[],matched=0,moves=0,seconds=0,timer=null,started=false,locked=false,finished=false;
  const formatTime=value=>String(Math.floor(value/60)).padStart(2,'0')+':'+String(value%60).padStart(2,'0');
  function highscoreKey(){return 'fv-memory-best-'+pairSelect.value+'-'+difficultySelect.value}
  function readBest(){try{return JSON.parse(localStorage.getItem(highscoreKey())||'null')}catch{return null}}
  function renderBest(){const best=readBest();bestNode.textContent=best?best.moves+' Züge · '+formatTime(best.seconds):'Noch kein Rekord'}
  function stopTimer(){if(timer){clearInterval(timer);timer=null}}
  function resetStats(){stopTimer();seconds=0;moves=0;matched=0;opened=[];started=false;locked=false;finished=false;movesNode.textContent='0';timeNode.textContent='00:00';statusNode.textContent='Finde alle gleichen Paare!';}
  function startClock(){if(started)return;started=true;timer=setInterval(()=>{seconds++;timeNode.textContent=formatTime(seconds)},1000)}
  function shuffle(list){const result=list.slice();for(let i=result.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[result[i],result[j]]=[result[j],result[i]]}return result}
  function makeCard(item,index){const button=document.createElement('button');button.type='button';button.className='memory-card';button.dataset.key=item[0];button.dataset.kind=item[3];button.dataset.index=String(index);button.setAttribute('aria-label','Verdeckte Memory-Karte');button.innerHTML='<span class="memory-card-inner"><span class="memory-card-back"><img src="'+mascot+'" alt=""></span><span class="memory-card-front"><img src="./assets/ci/'+item[2]+'" alt="'+item[1]+'"></span></span>';button.addEventListener('click',()=>flip(button));return button}
  function startGame(){resetStats();const count=Number(pairSelect.value);cards=shuffle(assets).slice(0,count).flatMap(item=>[{...item},{...item}]);cards=shuffle(cards);board.replaceChildren(...cards.map(makeCard));board.dataset.pairs=String(count);config.hidden=true;playPanel.hidden=false;restartButton.hidden=false;renderBest()}
  function flip(card){if(locked||finished||card.classList.contains('is-open')||card.classList.contains('is-matched'))return;startClock();card.classList.add('is-open');card.setAttribute('aria-label',card.querySelector('.memory-card-front img').alt);opened.push(card);if(opened.length!==2)return;moves++;movesNode.textContent=String(moves);const [first,second]=opened;if(first.dataset.key===second.dataset.key){first.classList.add('is-matched');second.classList.add('is-matched');first.disabled=true;second.disabled=true;matched++;opened=[];statusNode.textContent='Paar gefunden! Weiter so!';if(matched===Number(pairSelect.value))win()}else{locked=true;statusNode.textContent='Fast! Versuch es noch einmal.';window.setTimeout(()=>{opened.forEach(item=>{item.classList.remove('is-open');item.setAttribute('aria-label','Verdeckte Memory-Karte')});opened=[];locked=false},delays[difficultySelect.value])}}
  function celebrate(){const layer=section.querySelector('#memory-confetti');layer.replaceChildren();const colors=['#F0705A','#FFE35C','#B79CF2','#11705F','#F6F0E3'];for(let i=0;i<64;i++){const piece=document.createElement('i');piece.style.left=Math.random()*100+'%';piece.style.background=colors[i%colors.length];piece.style.setProperty('--fall',(.9+Math.random()*1.7)+'s');piece.style.setProperty('--drift',(Math.random()*180-90)+'px');piece.style.animationDelay=(Math.random()*.55)+'s';layer.append(piece)}layer.hidden=false;window.setTimeout(()=>{layer.hidden=true;layer.replaceChildren()},3600)}
  function win(){finished=true;stopTimer();timeNode.textContent=formatTime(seconds);const key=highscoreKey(),best=readBest();const record=!best||moves<best.moves||(moves===best.moves&&seconds<best.seconds);if(record){try{localStorage.setItem(key,JSON.stringify({moves,seconds}))}catch{}statusNode.textContent='Geschafft! Das ist dein neuer persönlicher Rekord!'}else statusNode.textContent='Geschafft! Alle Paare gefunden – prima gespielt!';renderBest();celebrate()}
  startButton.addEventListener('click',startGame);restartButton.addEventListener('click',startGame);backButton.addEventListener('click',()=>{stopTimer();section.hidden=true;openMore()});
  pairSelect.addEventListener('change',renderBest);difficultySelect.addEventListener('change',renderBest);
  renderBest();
  window.openMemoryGame=function(){showHomeContent(false);closeNewsDetail(false);closeCalendar();closeInfoViews();closeMore();section.hidden=false;config.hidden=false;playPanel.hidden=true;restartButton.hidden=true;document.querySelectorAll('nav a').forEach(a=>a.classList.toggle('active',a.getAttribute('href')==='#more'));renderBest();requestAnimationFrame(()=>section.scrollIntoView({behavior:'smooth',block:'start'}))};
  document.querySelector('[data-open-memory]')?.addEventListener('click',event=>{event.preventDefault();window.openMemoryGame()});
})();
