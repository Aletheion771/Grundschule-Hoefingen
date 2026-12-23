/* Persönliche Favoriten: lokal auf diesem Gerät gespeichert */
/* ==========================================================
 * 1. Favoriten und lokale Gerätespeicherung
 * ========================================================== */
const FAVORITES_KEY='gs-hoefingen-favorites-v1';
let favoritesReturnActive=false;
function openFavorites(){favoritesReturnActive=false;const back=document.querySelector('#calendar-favorites-back');if(back)back.hidden=true;document.querySelectorAll('main>section').forEach(s=>s.hidden=true);document.querySelector('#favorites').hidden=false;document.body.classList.add('favorites-open');document.querySelectorAll('nav a').forEach(a=>a.classList.remove('active'));renderFavorites();window.scrollTo({top:0,behavior:'smooth'})}
function returnToFavorites(){if(!favoritesReturnActive)return false;openFavorites();return true}
function readFavorites(){try{return JSON.parse(localStorage.getItem(FAVORITES_KEY)||'[]')}catch(_){return []}}
function writeFavorites(items){try{localStorage.setItem(FAVORITES_KEY,JSON.stringify(items))}catch(_){}}
function favoriteKey(type,id){return type+':'+String(id)}
function isFavorite(type,id){return readFavorites().some(x=>x.key===favoriteKey(type,id))}
function toggleFavorite(item){
 const items=readFavorites(),key=favoriteKey(item.type,item.id),index=items.findIndex(x=>x.key===key);
 if(index>=0)items.splice(index,1);else items.unshift({...item,key,savedAt:Date.now()});
 writeFavorites(items);renderFavorites();
 document.querySelectorAll('[data-favorite-key]').forEach(btn=>{if(btn.dataset.favoriteKey===key){const active=isFavorite(item.type,item.id);btn.classList.toggle('is-favorite',active);btn.setAttribute('aria-pressed',String(active));btn.setAttribute('aria-label',active?'Aus Favoriten entfernen':'Zu Favoriten hinzufügen');btn.textContent=active?'★':'☆'}});
}
function favoriteButton(item){
 const b=document.createElement('button');b.type='button';b.className='favorite-toggle'+(isFavorite(item.type,item.id)?' is-favorite':'');b.dataset.favoriteKey=favoriteKey(item.type,item.id);b.textContent=isFavorite(item.type,item.id)?'★':'☆';b.setAttribute('aria-label',isFavorite(item.type,item.id)?'Aus Favoriten entfernen':'Zu Favoriten hinzufügen');b.setAttribute('aria-pressed',String(isFavorite(item.type,item.id)));b.addEventListener('click',()=>toggleFavorite(item));return b;
}
function renderFavorites(filter='all'){
 const root=document.querySelector('#favorites-list');if(!root)return;root.replaceChildren();
 const items=readFavorites().filter(x=>filter==='all'||x.type===filter);
 if(!items.length){const empty=document.createElement('p');empty.className='favorites-empty';empty.textContent=readFavorites().length?'In dieser Kategorie gibt es noch keine Favoriten.':'Noch keine Favoriten gespeichert. Tippe bei einem Termin, einer Nachricht oder Info auf den Stern.';root.append(empty);return}
 items.forEach(item=>{const card=document.createElement('article');card.className='favorite-card favorite-card-'+(item.scheduleGrade?'schedule':item.type);const icon=document.createElement('img');icon.className='favorite-card-icon';icon.alt='';icon.setAttribute('aria-hidden','true');icon.src=item.scheduleGrade?'./assets/ci/kalender.svg':item.type==='event'?'./assets/ci/kalender.svg':item.type==='news'?'./assets/ci/sprechblase.svg':'./assets/ci/haus.svg';const meta=document.createElement('span');meta.className='favorite-kind';meta.textContent=item.scheduleGrade?'UNTERRICHT':item.type==='event'?'KALENDER':item.type==='news'?'NEWS':'INFO';const title=document.createElement('b');title.textContent=item.title;const sub=document.createElement('small');sub.textContent=item.subtitle||'';const remove=favoriteButton(item);const open=document.createElement('button');open.type='button';open.className='favorite-open';open.textContent='Öffnen';open.addEventListener('click',()=>{favoritesReturnActive=true;document.querySelector('#favorites').hidden=true;if(item.type==='event'){const back=document.querySelector('#calendar-favorites-back');if(back)back.hidden=false;openCalendar();const e=calendarState.events.find(x=>dayKey(x.start)+'|'+dayKey(x.end)+'|'+x.title===item.id);if(e){calendarState.selected=new Date(e.start);calendarState.month=new Date(e.start.getFullYear(),e.start.getMonth(),1);calendarState.view='list';document.querySelectorAll('.view-choice').forEach(b=>b.classList.toggle('active',b.dataset.view==='list'));document.querySelector('#calendar-month-view').hidden=true;renderCalendar()}}else if(item.type==='info'){if(item.scheduleGrade){ensureSchoolInfoLoaded().then(()=>{openInfoDetail(item.infoId||item.id,item.title);requestAnimationFrame(()=>{const target=document.querySelector('#unterrichtszeiten-info .schedule-grade[data-grade=\"'+item.scheduleGrade+'\"]');target?.scrollIntoView({behavior:'smooth',block:'start'})})})}else openInfoDetail(item.infoId||item.id,item.title)}else{const newsCard=[...document.querySelectorAll('#newslist article')].find(x=>x.querySelector('h3')?.textContent===item.title);showHomeContent(true);if(newsCard)newsCard.querySelector('.news-open')?.click()}});card.append(icon,meta,title,sub,remove,open);root.append(card)});
}
document.querySelector('[data-open-favorites]')?.addEventListener('click',e=>{e.preventDefault();openFavorites()});
document.querySelector('#calendar-favorites-back')?.addEventListener('click',()=>openFavorites());
document.querySelectorAll('nav a').forEach(a=>a.addEventListener('click',()=>{favoritesReturnActive=false;const favoritesView=document.querySelector('#favorites');if(favoritesView)favoritesView.hidden=true;document.body.classList.remove('favorites-open');const back=document.querySelector('#calendar-favorites-back');if(back)back.hidden=true}));
document.querySelector('#news-back')?.addEventListener('click',e=>{if(returnToFavorites()){e.preventDefault();e.stopImmediatePropagation()}},true);
document.querySelector('#info-back')?.addEventListener('click',e=>{if(returnToFavorites()){e.preventDefault();e.stopImmediatePropagation()}},true);
document.querySelector('[data-favorites-back]')?.addEventListener('click',()=>{favoritesReturnActive=false;document.body.classList.remove('favorites-open');document.querySelector('#favorites').hidden=true;document.querySelector('#more').hidden=false;document.querySelectorAll('nav a').forEach(a=>a.classList.toggle('active',a.getAttribute('href')==='#more'));window.scrollTo({top:0,behavior:'smooth'})});
document.querySelectorAll('[data-fav-filter]').forEach(b=>b.addEventListener('click',()=>{document.querySelectorAll('[data-fav-filter]').forEach(x=>x.classList.toggle('active',x===b));renderFavorites(b.dataset.favFilter)}));
