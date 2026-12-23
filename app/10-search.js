/* ==========================================================
 * 10. Globale Suche und Spracheingabe
 * ========================================================== */
/* Globale Suche: Neuigkeiten, Info-Bereiche und Kalendertermine */
(function(){
 const overlay=document.querySelector('#app-search'),input=document.querySelector('#app-search-input'),results=document.querySelector('#search-results'),hint=document.querySelector('#search-hint');
 if(input){input.readOnly=false;input.disabled=false;input.removeAttribute('readonly');input.removeAttribute('disabled');}
 const normalize=s=>(s||'').toLocaleLowerCase('de-DE').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/\s+/g,' ').trim();
 function addResult(kind,title,detail,action,favoriteItem){
  const row=document.createElement('div');row.className='search-result';
  const open=document.createElement('button');open.type='button';open.className='search-result-open';
  const tag=document.createElement('span');tag.className='search-result-kind';tag.textContent=kind;
  const name=document.createElement('strong');name.textContent=title;
  const sub=document.createElement('small');sub.textContent=detail||'';
  open.append(tag,name,sub);open.addEventListener('click',()=>{overlay.hidden=true;overlay.style.display='none';overlay.setAttribute('aria-hidden','true');input.value='';results.replaceChildren();action()});
  row.append(open);if(favoriteItem)row.append(favoriteButton(favoriteItem));results.append(row);
 }
 async function prepareSearch(){
  // Search must never wait for remote WordPress/calendar requests. Existing page content is indexed immediately.
 }
 function runSearch(){
  const q=normalize(input.value);results.replaceChildren();
  if(!q){hint.textContent='Suche in Neuigkeiten, Informationen und Terminen.';return}
  let count=0;const matchedFavorites=new Set();
  document.querySelectorAll('#newslist article').forEach(card=>{
   const title=card.querySelector('h3')?.textContent||'Nachricht';
   const body=card.textContent||'';
   if(normalize(title+' '+body).includes(q)){
    count++;const postId=card.dataset.postId;const newsFavorite={type:'news',id:postId||title,title,subtitle:card.querySelector('.meta')?.textContent||''};matchedFavorites.add(favoriteKey('news',newsFavorite.id));addResult('Neuigkeit',title,card.querySelector('.meta')?.textContent||'',()=>card.querySelector('.news-open')?.click(),newsFavorite);
   }
  });
  const tiles=[...document.querySelectorAll('.info-tile[data-info-target]')];
  tiles.forEach(tile=>{
   const id=tile.dataset.infoTarget,title=tile.dataset.infoTitle||tile.textContent.trim(),section=document.getElementById(id);
   const body=section?.textContent||'';
   if(normalize(title+' '+body).includes(q)){
    count++;const infoFavorite={type:'info',id,title,subtitle:'Schulinformation',infoId:id};matchedFavorites.add(favoriteKey('info',id));addResult('Information',title,plain(body).slice(0,145),()=>openInfoDetail(id,title),infoFavorite);
   }
  });
  calendarState.events.forEach(event=>{
   const dateText=event.start.toLocaleDateString('de-DE',{day:'2-digit',month:'long',year:'numeric'});
   const hay=event.title+' '+event.category+' '+dateText;
   if(normalize(hay).includes(q)){
    count++;const eventId=dayKey(event.start)+'|'+dayKey(event.end)+'|'+event.title;const eventFavorite={type:'event',id:eventId,title:event.title,subtitle:dateText+(event.category?' · '+event.category:''),dateKey:dayKey(event.start)};matchedFavorites.add(favoriteKey('event',eventId));addResult('Termin',event.title,dateText+(event.category?' · '+event.category:''),()=>{openCalendar();calendarState.selected=new Date(event.start);calendarState.month=new Date(event.start.getFullYear(),event.start.getMonth(),1);calendarState.view='list';document.querySelectorAll('.view-choice').forEach(b=>b.classList.toggle('active',b.dataset.view==='list'));document.querySelector('#calendar-month-view').hidden=true;renderCalendar()},eventFavorite);
   }
  });
  readFavorites().forEach(item=>{
   if(matchedFavorites.has(item.key)||!normalize((item.title||'')+' '+(item.subtitle||'')).includes(q))return;
   count++;matchedFavorites.add(item.key);
   addResult('Gespeichert',item.title,item.subtitle||'In deinen Favoriten',()=>{
    if(item.type==='event'){openCalendar();const event=calendarState.events.find(e=>dayKey(e.start)+'|'+dayKey(e.end)+'|'+e.title===item.id);if(event){calendarState.selected=new Date(event.start);calendarState.month=new Date(event.start.getFullYear(),event.start.getMonth(),1);renderCalendar()}}
    else if(item.type==='info')openInfoDetail(item.infoId||item.id,item.title);
    else {const card=[...document.querySelectorAll('#newslist article')].find(x=>x.querySelector('h3')?.textContent===item.title);showHomeContent(true);card?.querySelector('.news-open')?.click()}
   });
  });
  hint.textContent=count?count+' Treffer':'Keine Treffer gefunden. Versuche einen anderen Suchbegriff.';
 }
 document.querySelector('#search-open')?.addEventListener('click',()=>{
  showHomeContent(false);closeNewsDetail(false);closeCalendar();closeMore();closeInfoViews();
  input.value='';results.replaceChildren();hint.textContent='Suche in Neuigkeiten, Informationen und Terminen.';
  overlay.hidden=false;overlay.style.display='block';overlay.setAttribute('aria-hidden','false');
  input.focus({preventScroll:true});
  runSearch();
 });
 document.querySelector('#search-close')?.addEventListener('click',()=>{overlay.hidden=true;overlay.style.display='none';overlay.setAttribute('aria-hidden','true');showHomeContent(true);window.scrollTo({top:0,behavior:'smooth'})});
 input?.addEventListener('input',()=>{try{runSearch()}catch(err){hint.textContent='Suche konnte nicht ausgeführt werden. Bitte erneut versuchen.'}});
 input?.addEventListener('keydown',e=>{if(e.key==='Escape'){overlay.hidden=true;overlay.style.display='none';overlay.setAttribute('aria-hidden','true');showHomeContent(true)}if(e.key==='Enter'){e.preventDefault();runSearch()}});
 const mic=document.querySelector('#search-mic');
 let recognition=null, listening=false;
 function setMicState(active,label){
  listening=active;
  mic?.classList.toggle('is-listening',active);
  mic?.setAttribute('aria-label',label);
  mic?.setAttribute('title',label);
 }
 mic?.addEventListener('click',()=>{
  const SpeechRecognition=window.SpeechRecognition||window.webkitSpeechRecognition;
  if(!SpeechRecognition){
   hint.textContent='Spracheingabe wird von diesem Browser nicht unterstützt. Nutze alternativ das Mikrofon der iPhone-Tastatur.';
   return;
  }
  if(listening){recognition?.stop();return;}
  try{
   recognition=new SpeechRecognition();
   recognition.lang='de-DE';recognition.continuous=false;recognition.interimResults=true;recognition.maxAlternatives=1;
   let finalText='';
   recognition.onstart=()=>{setMicState(true,'Spracheingabe beenden');hint.textContent='Ich höre zu … Bitte jetzt sprechen.';};
   recognition.onresult=event=>{
    let interim='';
    for(let i=event.resultIndex;i<event.results.length;i++){
     const transcript=event.results[i][0]?.transcript||'';
     if(event.results[i].isFinal)finalText+=transcript+' ';else interim+=transcript;
    }
    input.value=(finalText+interim).trim();
    runSearch();
   };
   recognition.onerror=event=>{
    setMicState(false,'Spracheingabe starten');
    let message='Die Spracheingabe konnte nicht gestartet werden. Bitte versuche es erneut.';
    if(event.error==='not-allowed'||event.error==='service-not-allowed')message='Bitte erlaube den Mikrofonzugriff in den Browser-Einstellungen.';
    else if(event.error==='no-speech')message='Ich habe nichts gehört. Bitte versuche es erneut.';
    else if(event.error==='network')message='Die Spracheingabe benötigt eine Netzwerkverbindung.';
    hint.textContent=message;
   };
   recognition.onend=()=>{
    setMicState(false,'Spracheingabe starten');
    if(input.value.trim())runSearch();else hint.textContent='Keine Sprache erkannt. Tippe auf das Mikrofon und versuche es erneut.';
   };
   recognition.start();
  }catch(err){
   setMicState(false,'Spracheingabe starten');
   hint.textContent='Das Mikrofon konnte nicht gestartet werden. Bitte prüfe die Mikrofonfreigabe.';
  }
 });

})();
