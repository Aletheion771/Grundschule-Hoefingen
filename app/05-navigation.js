/* ==========================================================
 * 5. Ansichten und Hauptnavigation
 * ========================================================== */
const welcomeSection=document.querySelector('.welcome'),newsSection=document.querySelector('#news'),homeDashboard=document.querySelector('#home-dashboard');
function closePacmanView(){if(typeof window.closePacmanGameView==='function')window.closePacmanGameView();else{const game=document.querySelector('#pacman-game');if(game)game.hidden=true;document.body.classList.remove('pacman-open')}}
function showHomeContent(show){if(show)closePacmanView();if(welcomeSection)welcomeSection.hidden=!show;if(newsSection)newsSection.hidden=!show;if(homeDashboard)homeDashboard.hidden=!show;const favoritesStrip=document.querySelector('.home-favorites-strip');if(favoritesStrip)favoritesStrip.hidden=!show;if(show)closeAllNews()}
const infoDashboard=document.querySelector('#info-dashboard'),infoDetailView=document.querySelector('#info-detail-view'),infoDetailContent=document.querySelector('#info-detail-content');
function closeInfoViews(){const current=infoDetailContent?.querySelector('.info-section-item');if(current){current.open=false;document.querySelector('#info-details-source').append(current)}if(infoDashboard)infoDashboard.hidden=true;if(infoDetailView)infoDetailView.hidden=true}
function openInfoDashboard(){closePacmanView();showHomeContent(false);closeNewsDetail(false);closeCalendar();closeMore();closeInfoViews();infoDashboard.hidden=false;ensureSchoolInfoLoaded();document.querySelectorAll('nav a').forEach(a=>a.classList.toggle('active',a.getAttribute('href')==='#infos'));requestAnimationFrame(()=>infoDashboard.scrollIntoView({behavior:'smooth',block:'start'}))}
function openInfoDetail(id,title){closePacmanView();if(id==='foerderverein'){const st=document.querySelector('#fv-sync-status');if(st)st.textContent='Fördervereinsinformationen werden geladen …';ensureFoerdervereinLoaded().catch(()=>{if(st)st.textContent='Die Aktualisierung ist fehlgeschlagen. Bitte später erneut versuchen.'})}if(id==='unterrichtszeiten-info')ensureSchoolInfoLoaded();const detail=document.getElementById(id);if(!detail)return;showHomeContent(false);closeCalendar();closeMore();closeInfoViews();infoDashboard.hidden=true;infoDetailView.hidden=false;infoDetailContent.replaceChildren();infoDetailContent.append(detail);detail.open=true;document.querySelectorAll('.info-section-item').forEach(other=>{if(other!==detail)other.open=false});document.querySelector('#info-detail-title').textContent=title;document.querySelectorAll('nav a').forEach(a=>a.classList.toggle('active',a.getAttribute('href')==='#infos'));window.scrollTo({top:0,behavior:'smooth'})}
function closeInfoDetail(){const detail=infoDetailContent.querySelector('.info-section-item');if(detail){detail.open=false;document.querySelector('#info-details-source').append(detail)}infoDetailView.hidden=true;infoDashboard.hidden=false;window.scrollTo({top:0,behavior:'smooth'})}
document.querySelectorAll('[data-info-target]').forEach(tile=>{
 const item={type:'info',id:tile.dataset.infoTarget,title:tile.dataset.infoTitle||tile.textContent.trim(),subtitle:'Schulinformation',infoId:tile.dataset.infoTarget};
 const star=document.createElement('span');star.className='favorite-toggle info-favorite-toggle'+(isFavorite(item.type,item.id)?' is-favorite':'');star.dataset.favoriteKey=favoriteKey(item.type,item.id);star.textContent=isFavorite(item.type,item.id)?'★':'☆';star.setAttribute('role','button');star.setAttribute('tabindex','0');star.setAttribute('aria-label',isFavorite(item.type,item.id)?'Aus Favoriten entfernen':'Zu Favoriten hinzufügen');star.setAttribute('aria-pressed',String(isFavorite(item.type,item.id)));const toggle=()=>toggleFavorite(item);star.addEventListener('click',e=>{e.stopPropagation();toggle()});star.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();e.stopPropagation();toggle()}});tile.append(star);
 tile.addEventListener('click',e=>{if(e.target.closest('.favorite-toggle'))return;openInfoDetail(tile.dataset.infoTarget,tile.dataset.infoTitle)});
});
document.querySelector('#info-back')?.addEventListener('click',closeInfoDetail);
document.querySelector('nav a[href="#infos"]')?.addEventListener('click',e=>{e.preventDefault();openInfoDashboard()});
function openCalendar(){closePacmanView();const section=document.querySelector('#calendar');if(!section)return;showHomeContent(false);closeNewsDetail(false);closeInfoViews();closeMore();section.hidden=false;document.querySelectorAll('nav a').forEach(a=>a.classList.toggle('active',a.getAttribute('href')==='#calendar'));if(!calendarState.loaded)loadSchoolCalendar();requestAnimationFrame(()=>section.scrollIntoView({behavior:'smooth',block:'start'}))}
function closeCalendar(){document.querySelector('#calendar').hidden=true}
document.querySelectorAll('a[href="#calendar"]').forEach(a=>a.addEventListener('click',e=>{e.preventDefault();openCalendar()}));
document.querySelector('nav a[href="#"]').addEventListener('click',e=>{e.preventDefault();closeNewsDetail(false);showHomeContent(true);closeCalendar();closeInfoViews();document.querySelectorAll('nav a').forEach(a=>a.classList.toggle('active',a.getAttribute('href')==='#'));window.scrollTo({top:0,behavior:'smooth'})});



/* Schnellzugriffe der Startseite */
document.querySelectorAll('[data-home-info]').forEach(button=>{
 button.addEventListener('click',()=>{const id=button.dataset.homeInfo;const titles={krankmeldung:'Krankmeldung & Beurlaubung','betreuung-info':'Schulkindbetreuung','formulare-info':'Formulare'};openInfoDetail(id,titles[id]||'Schulinformation')});
});
document.querySelectorAll('[data-home-calendar]').forEach(button=>button.addEventListener('click',openCalendar));

// Die Meldungsübersicht ist eine eigenständige Ansicht und wird beim Wechsel der Hauptnavigation geschlossen.
document.querySelectorAll('nav a').forEach(a=>a.addEventListener('click',closeAllNews));
