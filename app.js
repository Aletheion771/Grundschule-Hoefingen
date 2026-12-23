/* Zentrale CI-Asset-Registry.
 * Pfade stammen ausschließlich aus assets/ci/manifest.json.
 * Für neue UI-Grafiken bitte diese Keys verwenden, keine Asset-Kopien anlegen.
 */
window.FV_CI_ASSETS = Object.freeze({
  logo: './assets/ci/logo-signet-standard.svg',
  logoLilac: './assets/ci/logo-signet-auf-lila.svg',
  logoFir: './assets/ci/logo-signet-auf-tanne.svg',
  logoInk: './assets/ci/logo-signet-auf-tinte.svg',
  wordmark: './assets/ci/wortmarke-standard.svg',
  wordmarkLight: './assets/ci/wortmarke-hell-auf-dunkel.svg',
  signet: './assets/ci/signet.svg',
  house: './assets/ci/haus.svg',
  speechBubble: './assets/ci/sprechblase.svg',
  calendar: './assets/ci/kalender.svg',
  pen: './assets/ci/stift.svg',
  sun: './assets/ci/sonne.svg',
  heart: './assets/ci/herz.svg',
  cloud: './assets/ci/wolke.svg',
  flower: './assets/ci/blume.svg',
  sparkle: './assets/ci/funkel.svg',
  umbrella: './assets/ci/schirm.svg',
  smiley: './assets/ci/smiley.svg',
  heartOutline: './assets/ci/herz-kontur.svg',
  plusBubble: './assets/ci/plus-blase.svg',
  oeJoy: './assets/ci/oe-freude.svg',
  oeCheer: './assets/ci/oe-jubel.svg',
  oeExcited: './assets/ci/oe-aufgeregt.svg',
  oeWonder: './assets/ci/oe-staunen.svg',
  oeShy: './assets/ci/oe-verlegen.svg',
  oeAngel: './assets/ci/oe-engel.svg',
  oeReindeer: './assets/ci/oe-rentier.svg',
  oeSanta: './assets/ci/oe-weihnachtsmann.svg',
  oeElf: './assets/ci/oe-wichtel.svg'
});
window.fvCiAsset = function ciAsset(name) {
  return window.FV_CI_ASSETS[name] || '';
};

/* Resolve declarative CI references after the DOM exists. */
(function applyCiAssets(){
  function apply(){
    document.querySelectorAll('[data-ci-asset]').forEach(function(node){
      const path=window.fvCiAsset(node.getAttribute('data-ci-asset'));
      if(path) node.setAttribute('src',path);
    });
  }
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',apply,{once:true});
  else apply();
})();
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
/* ==========================================================
 * 2. WordPress-Datenzugriff und gemeinsamer Cache
 * ========================================================== */
const appFeedUrl='https://grundschule-hoefingen.de/wp-json/gs-hoefingen/v1/app-feed';

/* Gemeinsamer WordPress-Cache: automatische Aktualisierung höchstens alle 30 Minuten */
const SCHOOL_CACHE_TTL=30*60*1000;
const schoolRequests=new Map();
async function getSchoolJson(url,key,force=false){
 const cacheKey='gs-school-cache-'+key;
 let cached=null;
 try{cached=JSON.parse(localStorage.getItem(cacheKey)||'null')}catch(_){}
 if(!force&&cached?.data&&Date.now()-cached.savedAt<SCHOOL_CACHE_TTL)return cached.data;
 if(schoolRequests.has(key))return schoolRequests.get(key);
 const request=(async()=>{
  try{
   const controller=new AbortController();
   const timeout=setTimeout(()=>controller.abort(),10000);
   let response;
   try{response=await fetch(url,{cache:'no-store',signal:controller.signal})}
   finally{clearTimeout(timeout)}
   if(!response.ok)throw Error('HTTP '+response.status);
   const data=await response.json();
   try{localStorage.setItem(cacheKey,JSON.stringify({data,savedAt:Date.now()}))}catch(_){}
   return data;
  }catch(error){
   if(cached?.data)return cached.data;
   throw error;
  }finally{schoolRequests.delete(key)}
 })();
 schoolRequests.set(key,request);
 return request;
}

/* ==========================================================
 * 3. Neuigkeiten: Laden, sichere Darstellung und Detailansicht
 * ========================================================== */
const list=document.querySelector('#newslist'),status=document.querySelector('#status');
function plain(s){const d=document.createElement('div');d.innerHTML=s||'';return(d.textContent||'').replace(/\s+/g,' ').trim()}
function date(s){return s?new Intl.DateTimeFormat('de-DE',{day:'2-digit',month:'long',year:'numeric'}).format(new Date(s)):''}
function eventDate(text){const m=text.match(/\b(\d{1,2})\.(\d{1,2})\.(\d{4})\b/);if(!m)return null;return new Date(Number(m[3]),Number(m[2])-1,Number(m[1]),23,59,59)}
function safeArticleContent(raw){
 const parsed=new DOMParser().parseFromString(raw||'','text/html');
 const allowed=new Set(['P','H2','H3','H4','H5','UL','OL','LI','STRONG','B','EM','I','U','S','BLOCKQUOTE','BR','HR','A','IMG','FIGURE','FIGCAPTION','PICTURE','SOURCE','DIV','SPAN','TABLE','THEAD','TBODY','TR','TH','TD']);
 const safeUrl=value=>{try{const u=new URL(value,'https://grundschule-hoefingen.de/');return ['http:','https:'].includes(u.protocol)?u.href:''}catch(_){return ''}};
 // WordPress and optimization plugins often store the real image URL in lazy-load attributes.
 parsed.body.querySelectorAll('img,source').forEach(el=>{
  const realSrc=el.getAttribute('data-src')||el.getAttribute('data-lazy-src')||el.getAttribute('data-original')||el.getAttribute('data-orig-file');
  const current=el.getAttribute('src')||'';
  if(realSrc&&(!current||current.startsWith('data:')||current.includes('placeholder')))el.setAttribute('src',realSrc);
  const realSrcset=el.getAttribute('data-srcset')||el.getAttribute('data-lazy-srcset')||el.getAttribute('data-orig-srcset');
  if(realSrcset&&!el.getAttribute('srcset'))el.setAttribute('srcset',realSrcset);
 });
 [...parsed.body.querySelectorAll('*')].forEach(el=>{
  if(!el.isConnected)return;
  if(['SCRIPT','STYLE','IFRAME','OBJECT','EMBED','FORM','INPUT','BUTTON','NOSCRIPT'].includes(el.tagName)){el.remove();return}
  if(!allowed.has(el.tagName)){el.replaceWith(...el.childNodes);return}
  [...el.attributes].forEach(attr=>{
   const name=attr.name.toLowerCase();
   if(el.tagName==='A'&&name==='href'){const u=safeUrl(attr.value);if(u)el.setAttribute('href',u);else el.removeAttribute('href');return}
   if(el.tagName==='IMG'&&['src','srcset','sizes','alt','title','width','height'].includes(name)){if(name==='src'){const u=safeUrl(attr.value);if(u)el.setAttribute('src',u);else el.removeAttribute('src')}else if(name==='srcset'){const entries=attr.value.split(',').map(part=>{const bits=part.trim().split(/\s+/);const u=safeUrl(bits[0]);return u?[u,...bits.slice(1)].join(' '):''}).filter(Boolean);if(entries.length)el.setAttribute('srcset',entries.join(', '));else el.removeAttribute('srcset')}return}
   if(el.tagName==='SOURCE'&&['src','srcset','type','media'].includes(name)){if(name==='src'||name==='srcset'){const u=safeUrl(attr.value);if(u)el.setAttribute(name,u);else el.removeAttribute(name)}return}
   if((el.tagName==='TD'||el.tagName==='TH')&&['colspan','rowspan'].includes(name))return;
   el.removeAttribute(attr.name);
  });
  if(el.tagName==='A'){el.setAttribute('rel','noopener noreferrer');el.setAttribute('target','_blank')}
  if(el.tagName==='IMG'){el.setAttribute('loading','lazy');el.setAttribute('decoding','async')}
 });
 return parsed.body;
}
async function resolveFeaturedMedia(post){
 const embedded=post._embedded?.['wp:featuredmedia']?.[0];
 if(embedded?.source_url)return embedded;
 const id=Number(post.featured_media);
 if(!Number.isFinite(id)||id<=0)return null;
 try{return await getSchoolJson('https://grundschule-hoefingen.de/wp-json/wp/v2/media/'+encodeURIComponent(id)+'?_fields=source_url,alt_text,media_details','media-'+id)}catch(_){return null}
}
async function fetchFullPost(post,force=false){
 if(!post?.id) {
  if(post?.content?.rendered)return post;
  throw Error('Beitragsinhalt fehlt');
 }
 // Always request the canonical WordPress post: the custom app feed may omit
 // featured_media and _embedded even when it includes the rendered text.
 const api='https://grundschule-hoefingen.de/wp-json/wp/v2/posts/'+encodeURIComponent(post.id)+'?_embed=1';
 try{
  const full=await getSchoolJson(api,'post-'+post.id,force);
  if(full?.content?.rendered)return full;
 }catch(error){}
 if(post.content?.rendered&&plain(post.content.rendered).length>0)return post;
 throw Error('Vollständiger Beitrag nicht verfügbar');
}
const newsDetailView=document.querySelector('#news-detail-view');
const newsDetailContent=document.querySelector('#news-detail-content');
const allNewsView=document.querySelector('#all-news-view');
const allNewsList=document.querySelector('#all-newslist');
const allNewsStatus=document.querySelector('#all-news-status');
let newsReturnView='home';
async function openNewsDetail(post,fromAllNews=false){
 newsReturnView=fromAllNews?'all':'home';
 const title=plain(post.title?.rendered)||'Beitrag';
 showHomeContent(false);closeAllNews();closeCalendar();closeMore();closeInfoViews();
 newsDetailView.hidden=false;
 const back=document.querySelector('#news-back');
 if(back)back.textContent=fromAllNews?'← Zurück zu allen Meldungen':'← Zurück zur Startseite';
 document.querySelector('#news-detail-title').textContent=title;
 document.querySelector('#news-detail-date').textContent=date(post.date);
 newsDetailContent.innerHTML='<p class="article-loading">Beitrag wird geladen …</p>';
 document.querySelectorAll('nav a').forEach(a=>a.classList.toggle('active',a.getAttribute('href')==='#'));
 window.scrollTo({top:0,behavior:'smooth'});
 try{
  const fullPost=post._appFullPost||await fetchFullPost(post);
  const raw=fullPost.content?.rendered||post.content?.rendered||'';
  const body=safeArticleContent(raw);
  if(!body.textContent.trim()&&!body.querySelector('img'))throw Error('Der Beitrag enthält keinen lesbaren Inhalt');
  newsDetailContent.replaceChildren();
  const media=await resolveFeaturedMedia(fullPost)||post._appMedia||await resolveFeaturedMedia(post),sizes=media?.media_details?.sizes||{},imageUrl=sizes.large?.source_url||sizes.full?.source_url||media?.source_url;
  const alreadyInBody=imageUrl&&[...body.querySelectorAll('img')].some(img=>img.src===imageUrl||img.getAttribute('src')===imageUrl);
  if(imageUrl&&!alreadyInBody){const img=document.createElement('img');img.className='article-featured-image';img.src=imageUrl;img.alt=plain(media?.alt_text)||title;img.loading='eager';img.decoding='async';newsDetailContent.append(img)}
  newsDetailContent.append(body);
 }catch(error){
  newsDetailContent.innerHTML='<p class="article-loading">Der vollständige Beitrag konnte gerade nicht geladen werden. Bitte versuchen Sie es später erneut.</p>';
 }
}
function closeNewsDetail(restoreHome=true){
 if(newsDetailView)newsDetailView.hidden=true;
 if(restoreHome&&newsReturnView==='all'&&allNewsView){showHomeContent(false);allNewsView.hidden=false}
 else if(restoreHome){closeAllNews();showHomeContent(true)}
 newsReturnView='home';
 window.scrollTo({top:0,behavior:'smooth'});
}
function closeAllNews(){if(allNewsView)allNewsView.hidden=true}
function openAllNews(){
 if(!allNewsView)return;
 closeNewsDetail(false);showHomeContent(false);closeCalendar();closeMore();closeInfoViews();
 allNewsView.hidden=false;
 document.querySelectorAll('nav a').forEach(a=>a.classList.remove('active'));
 window.scrollTo({top:0,behavior:'smooth'});
}
document.querySelector('#news-back')?.addEventListener('click',()=>closeNewsDetail(true));
document.querySelector('#all-news-back')?.addEventListener('click',()=>{closeAllNews();showHomeContent(true);window.scrollTo({top:0,behavior:'smooth'})});
document.querySelector('[data-open-all-news]')?.addEventListener('click',event=>{event.preventDefault();openAllNews()});
function createNewsCard(p,index,fromAllNews){
 const title=plain(p.title?.rendered),excerpt=plain(p.excerpt?.rendered),event=eventDate(title),past=Boolean(event&&event<new Date());
 const published=new Date(p.date),ageDays=(Date.now()-published.getTime())/86400000,isNew=ageDays>=0&&ageDays<=14;
 const card=document.createElement('article'),meta=document.createElement('div'),content=document.createElement('div'),h=document.createElement('h3'),x=document.createElement('p'),link=document.createElement('button');
 card.dataset.postId=String(p.id);
 const media=p._appMedia||null,sizes=media?.media_details?.sizes||{},imageUrl=sizes.medium_large?.source_url||sizes.large?.source_url||sizes.full?.source_url||media?.source_url;
 card.append(favoriteButton({type:'news',id:p.id,title,subtitle:date(p.date)}));
 if(index===0)card.classList.add('featured');if(past)card.classList.add('past');
 meta.className='meta';meta.textContent=date(p.date);
 if(isNew){const tag=document.createElement('span');tag.className='news-state news-new';tag.textContent='NEU';meta.append(tag)}
 if(past){const tag=document.createElement('span');tag.className='news-state';tag.textContent='VERGANGEN';meta.append(tag)}
 if(imageUrl){const image=document.createElement('img');image.className='news-image';image.src=imageUrl;image.alt=plain(media?.alt_text)||title;image.loading=index<2?'eager':'lazy';image.decoding='async';image.addEventListener('error',()=>image.remove(),{once:true});card.append(image)}
 content.className='news-content';h.textContent=title;x.textContent=excerpt;
 link.type='button';link.className='news-open';link.setAttribute('aria-label','Beitrag vollständig lesen');link.innerHTML='<span>Beitrag vollständig lesen</span><svg class="news-open-arrow" viewBox="0 0 32 32" aria-hidden="true"><path d="M7 24 Q10 18 17 12 L23 7 M13 7 L24 6 L24 17" fill="none" stroke="#141414" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/><path d="M4 10l-2-3 M8 6L7 2" fill="none" stroke="#F1705A" stroke-width="2.2" stroke-linecap="round"/></svg>';
 link.addEventListener('click',()=>openNewsDetail(p,fromAllNews));
 content.append(meta,h,x,link);card.append(content);return card;
}
async function loadNews(force=false){
 status.hidden=false;status.textContent='Neuigkeiten werden geladen …';
 if(allNewsStatus){allNewsStatus.hidden=false;allNewsStatus.textContent='Meldungen werden geladen …'}
 try{
  const feed=await getSchoolJson(appFeedUrl,'app-feed',force);const posts=feed?.posts;
  if(!Array.isArray(posts)||!posts.length)throw Error('Keine Beiträge im App-Feed');
  posts.sort((a,b)=>new Date(b.date)-new Date(a.date));
  // Homepage: exactly the newest post. The separate archive receives the full feed.
  const mediaResults=posts.map(p=>p._embedded?.['wp:featuredmedia']?.[0]||null);
  posts.forEach((p,index)=>{p._appMedia=mediaResults[index]});
  list.replaceChildren();allNewsList?.replaceChildren();
  list.append(createNewsCard(posts[0],0,false));
  posts.forEach((p,index)=>allNewsList?.append(createNewsCard(p,index,true)));
  status.hidden=true;if(allNewsStatus)allNewsStatus.hidden=true;
 }catch(e){
  const message=navigator.onLine?'Nachrichten konnten gerade nicht automatisch geladen werden.':'Keine Internetverbindung – die Neuigkeiten können gerade nicht geladen werden.';
  status.textContent=message;list.replaceChildren();
  if(allNewsStatus){allNewsStatus.textContent=message;allNewsStatus.hidden=false}
  allNewsList?.replaceChildren();
 }
}
document.querySelector('#refresh').addEventListener('click',()=>{loadNews(true);loadSchoolCalendar(true)});loadNews();
/* ==========================================================
 * 4. Schulkalender: Termine, Ferien und Kalenderexport
 * ========================================================== */
const months=['Januar','Februar','März','April','Mai','Juni','Juli','August','September','Oktober','November','Dezember'];
const monthMap=new Map(months.map((m,i)=>[m.toLowerCase(),i]));
const calendarState={month:new Date(new Date().getFullYear(),new Date().getMonth(),1),selected:new Date(),events:[],loaded:false,loading:false,view:'list'};
function dayKey(d){return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')}
function makeDate(day,month,year){const d=new Date(year,month,day);return d.getFullYear()===year&&d.getMonth()===month&&d.getDate()===day?d:null}
function parseSchoolEvents(html){
 const doc=new DOMParser().parseFromString(html,'text/html');
 const root=doc.querySelector('.entry-content,.page-content,main,article')||doc.body;
 const found=[],monthNames=['januar','februar','märz','april','mai','juni','juli','august','september','oktober','november','dezember'];
 let activeMonth=null,activeYear=new Date().getFullYear(),previousMonth=new Date().getMonth(),pending=null;
 const norm=s=>(s||'').replace(/\u00a0/g,' ').replace(/\s+/g,' ').trim();
 function yearFor(month){if(activeMonth!==null)return month<activeMonth-6?activeYear+1:month>activeMonth+6?activeYear-1:activeYear;const now=new Date(),cm=now.getMonth();return month<cm-6?now.getFullYear()+1:month>cm+6?now.getFullYear()-1:now.getFullYear()}
 function add(day,month,year,title,endDay=null,endMonth=null){const first=makeDate(day,month,year),last=endDay===null?first:makeDate(endDay,endMonth,endMonth<month?year+1:year);title=norm(title).replace(/^[|,:;–—-]\s*/,'');if(first&&last&&last>=first&&title)found.push({start:first,end:last,title,source:'Schulhomepage'})}
 // Prefer explicit weekday/date boundaries over paragraph structure: the school CMS
 // sometimes concatenates multiple calendar entries inside a single paragraph.
 const allText=norm(root.textContent);
 const marker=/(?:^|\s)(Mo|Di|Mi|Do|Fr|Sa|So|Die)\.?\s+(\d{1,2})\.(\d{1,2})\.(?:(20\d{2})\b)?/gi;
 const marks=[...allText.matchAll(marker)];
 if(marks.length){
  for(let i=0;i<marks.length;i++){
   const x=marks[i],day=Number(x[2]),month=Number(x[3])-1;
   if(month<0||month>11)continue;
   const year=x[4]?Number(x[4]):yearFor(month);
   const from=x.index+x[0].lastIndexOf(x[1]);
   const to=i+1<marks.length?marks[i+1].index+marks[i+1][0].lastIndexOf(marks[i+1][1]):allText.length;
   const title=allText.slice(from+x[0].slice(x[0].lastIndexOf(x[1])).match(/^(?:Mo|Di|Mi|Do|Fr|Sa|So|Die)\.?\s+\d{1,2}\.\d{1,2}\.(?:20\d{2})?/)[0].length,to).replace(/\s+/g,' ').trim();
   if(title)add(day,month,year,title);
  }
  const unique=new Map();for(const e of found)unique.set(dayKey(e.start)+'|'+dayKey(e.end)+'|'+e.title,e);
  return [...unique.values()].sort((a,b)=>a.start-b.start);
 }
 const monthRx=/^(Januar|Februar|März|April|Mai|Juni|Juli|August|September|Oktober|November|Dezember)(?:\s+(20\d{2}))?$/i;
 const dateOnly=/^(?:(?:Mo|Di|Mi|Do|Fr|Sa|So)\.?\s*)?(\d{1,2})\.(\d{1,2})\.(?:(20\d{2})\.?)?$/i;
 const dateAtStart=/^(?:(?:Mo|Di|Mi|Do|Fr|Sa|So)\.?\s*)?(\d{1,2})\.(\d{1,2})\.(?:(20\d{2})\.?)?\s*(.*)$/i;
 const rangeRx=/^(?:(?:Mo|Di|Mi|Do|Fr|Sa|So)\.?\s*)?(\d{1,2})\.\s*[–—-]\s*(\d{1,2})\.(?:\s*(\d{1,2})\.)?\s*(?:\|\s*)?(.*)$/i;
 function parseLine(raw){const line=norm(raw);if(!line)return;const mh=line.match(monthRx);if(mh){pending=null;activeMonth=monthNames.indexOf(mh[1].toLowerCase());if(mh[2])activeYear=Number(mh[2]);else if(activeMonth<previousMonth-6)activeYear++;previousMonth=activeMonth;return}
  const range=line.match(rangeRx);if(range&&activeMonth!==null){const em=range[3]!==undefined?Number(range[3])-1:activeMonth;add(Number(range[1]),activeMonth,yearFor(activeMonth),range[4],Number(range[2]),em);pending=null;return}
  const m=line.match(dateAtStart);if(m){const month=Number(m[2])-1;if(month>=0&&month<12){const y=m[3]?Number(m[3]):yearFor(month),title=norm(m[4]);if(title)add(Number(m[1]),month,y,title);else pending={day:Number(m[1]),month,year:y}}return}
  if(pending){add(pending.day,pending.month,pending.year,line);pending=null;return}
  if(activeMonth!==null){const one=line.match(/^(?:(?:Mo|Di|Mi|Do|Fr|Sa|So)\.?\s*)?(\d{1,2})\.\s*[|]?\s*(.+)$/i);if(one&&!/^\d{1,2}\s*Uhr\b/i.test(one[2])&&!/^\d{1,2}:\d{2}\s*Uhr\b/i.test(one[2]))add(Number(one[1]),activeMonth,yearFor(activeMonth),one[2])}
 }
 // Preserve line breaks: WordPress may place many different dates inside one paragraph.
 for(const el of root.querySelectorAll('h1,h2,h3,h4,p,li,tr')){
  if(el.tagName!=='TR'&&el.closest('tr'))continue;
  if(el.tagName==='LI'&&el.querySelector('p,ul,ol'))continue;
  if(el.tagName==='TR'){const cells=[...el.querySelectorAll(':scope > th,:scope > td')].map(c=>norm(c.textContent));if(cells.length>1){const m=cells[0].match(dateAtStart);if(m){const month=Number(m[2])-1;if(month>=0&&month<12)add(Number(m[1]),month,m[3]?Number(m[3]):yearFor(month),[m[4],...cells.slice(1)].filter(Boolean).join(' · '))}else cells.forEach(parseLine)}else parseLine(cells.join(' '));continue}
  const htmlLines=el.innerHTML.replace(/<br\s*\/?\s*>/gi,'\n').replace(/<\/(?:p|div|li|h[1-6])\s*>/gi,'\n');
  const temp=doc.createElement('div');temp.innerHTML=htmlLines;temp.textContent.split(/\n+/).map(norm).filter(Boolean).forEach(parseLine);
 }
 const unique=new Map();for(const e of found)unique.set(dayKey(e.start)+'|'+dayKey(e.end)+'|'+e.title,e);return [...unique.values()].sort((a,b)=>a.start-b.start)
}
function officialCareEvents(){
 const specs=[
 ['2026-01-02','2026-01-05','Weihnachtsferien 2025/26','Ferien'],
 ['2026-01-05','2026-01-05','Betreuungstag','Betreuung'],
 ['2026-01-02','2026-01-02','Betreuung geschlossen','Schließtag'],
 ['2026-02-10','2026-02-10','Beweglicher Ferientag (Pferdemarkt)','Ferien'],
 ['2026-02-10','2026-02-10','Betreuungstag','Betreuung'],
 ['2026-02-16','2026-02-20','Faschingsferien','Ferien'],
 ['2026-02-17','2026-02-20','Betreuungstage','Betreuung'],
 ['2026-02-16','2026-02-16','Pädagogischer Tag – Betreuung geschlossen','Schließtag'],
 ['2026-03-30','2026-04-10','Osterferien','Ferien'],
 ['2026-03-30','2026-04-10','Betreuungstage','Betreuung'],
 ['2026-05-26','2026-06-05','Pfingstferien','Ferien'],
 ['2026-05-26','2026-05-29','Betreuungstage','Betreuung'],
 ['2026-06-01','2026-06-05','Betreuung geschlossen','Schließtag'],
 ['2026-07-30','2026-09-11','Sommerferien','Ferien'],
 ['2026-07-30','2026-08-14','Betreuungstage','Betreuung'],
 ['2026-08-17','2026-08-28','Betreuung geschlossen','Schließtag'],
 ['2026-08-31','2026-09-11','Betreuungstage','Betreuung'],
 ['2026-10-26','2026-10-30','Herbstferien','Ferien'],
 ['2026-10-27','2026-10-30','Betreuungstage','Betreuung'],
 ['2026-10-26','2026-10-26','Pädagogischer Tag – Betreuung geschlossen','Schließtag'],
 ['2026-12-23','2026-12-23','Betreuungstag','Betreuung'],
 ['2026-12-24','2026-12-31','Betreuung geschlossen','Schließtag'],
 // Landesweit festgelegte Schulferien Baden-Württemberg 2026/27 und 2027/28
 ['2026-12-23','2027-01-09','Weihnachtsferien 2026/27','Ferien'],
 ['2027-03-25','2027-03-25','Schulfrei (Gründonnerstag)','Schulfreier Tag'],
 ['2027-03-30','2027-04-03','Osterferien 2027','Ferien'],
 ['2027-05-18','2027-05-29','Pfingstferien 2027','Ferien'],
 ['2027-07-29','2027-09-11','Sommerferien 2027','Ferien'],
 ['2027-11-02','2027-11-06','Herbstferien 2027','Ferien'],
 ['2027-12-23','2028-01-08','Weihnachtsferien 2027/28','Ferien']
 ];
 return specs.map(([a,b,title,category])=>({start:new Date(a+'T00:00:00'),end:new Date(b+'T23:59:59'),title,category,source:category==='Betreuung'||category==='Schließtag'?'Offizieller Betreuungs-Ferienplan 2026':'Kultusministerium Baden-Württemberg'}));
}
function foerdervereinEvents(){
 const specs=[
  ['2026-12-05','Höfinger Weihnachtsmarkt'],
  ['2027-01-21','Sitzung des Fördervereins · 19.00 Uhr'],
  ['2027-03-12','Spiel-, Spaß-, Sportnachmittag'],
  ['2027-04-25','Ditzinger Lebenslauf'],
  ['2027-04-30','Waldsporttag'],
  ['2027-05-14','Waldsporttag (Alternativtermin)']
 ];
 return specs.map(([date,title])=>({start:new Date(date+'T00:00:00'),end:new Date(date+'T23:59:59'),title,category:'Förderverein',source:'Förderverein Grundschule Höfingen'}));
}
function calendarDateStamp(d){return d.getFullYear()+String(d.getMonth()+1).padStart(2,'0')+String(d.getDate()).padStart(2,'0')}
function calendarUtcStamp(d){return d.getUTCFullYear()+String(d.getUTCMonth()+1).padStart(2,'0')+String(d.getUTCDate()).padStart(2,'0')+'T'+String(d.getUTCHours()).padStart(2,'0')+String(d.getUTCMinutes()).padStart(2,'0')+'00Z'}
function eventTiming(e){
 const text=e.title||'',range=text.match(/(?:^|\s)(\d{1,2})[.:](\d{2})\s*(?:-|–|bis)\s*(\d{1,2})[.:](\d{2})\s*Uhr\b/i),single=text.match(/(?:^|\s)(\d{1,2})[.:](\d{2})\s*Uhr\b/i);
 if(!range&&!single)return null;
 const start=new Date(e.start);start.setHours(Number((range||single)[1]),Number((range||single)[2]),0,0);
 const end=new Date(e.start);if(range){end.setHours(Number(range[3]),Number(range[4]),0,0);if(end<=start)end.setDate(end.getDate()+1)}else end.setTime(start.getTime()+60*60*1000);
 return {start,end};
}
function calendarEventText(e){return (e.title||'Schultermin')+(e.category?' · '+e.category:'')}
function googleCalendarUrl(e){
 const timing=eventTiming(e),start=timing?calendarUtcStamp(timing.start):calendarDateStamp(e.start),end=timing?calendarUtcStamp(timing.end):calendarDateStamp(new Date(e.end.getFullYear(),e.end.getMonth(),e.end.getDate()+1));
 const params=new URLSearchParams({action:'TEMPLATE',text:calendarEventText(e),dates:start+'/'+end,details:'Termin der Grundschule Höfingen. Quelle: https://grundschule-hoefingen.de/termine/'});
 return 'https://calendar.google.com/calendar/render?'+params.toString();
}
function icsEscape(value){return String(value||'').replace(/\\/g,'\\\\').replace(/\n/g,'\\n').replace(/,/g,'\\,').replace(/;/g,'\\;')}
function downloadEventIcs(e){
 const timing=eventTiming(e),uid='gs-hoefingen-'+dayKey(e.start)+'-'+encodeURIComponent(e.title).replace(/%/g,'')+'@grundschule-hoefingen.de';
 const lines=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Grundschule Hoefingen//Schul-App//DE','CALSCALE:GREGORIAN','METHOD:PUBLISH','BEGIN:VEVENT','UID:'+uid,'DTSTAMP:'+calendarUtcStamp(new Date()),'SUMMARY:'+icsEscape(calendarEventText(e))];
 if(timing){lines.push('DTSTART:'+calendarUtcStamp(timing.start),'DTEND:'+calendarUtcStamp(timing.end))}
 else{const end=new Date(e.end.getFullYear(),e.end.getMonth(),e.end.getDate()+1);lines.push('DTSTART;VALUE=DATE:'+calendarDateStamp(e.start),'DTEND;VALUE=DATE:'+calendarDateStamp(end))}
 lines.push('DESCRIPTION:'+icsEscape('Termin der Grundschule Höfingen. Quelle: https://grundschule-hoefingen.de/termine/'),'URL:https://grundschule-hoefingen.de/termine/','END:VEVENT','END:VCALENDAR');
 const blob=new Blob([lines.join('\r\n')+'\r\n'],{type:'text/calendar;charset=utf-8'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='grundschule-hoefingen-'+dayKey(e.start)+'.ics';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);
}
function renderCalendar(){
 const grid=document.querySelector('#calendar-days');if(!grid)return;
 const y=calendarState.month.getFullYear(),m=calendarState.month.getMonth(),first=new Date(y,m,1),offset=(first.getDay()+6)%7,start=new Date(y,m,1-offset),today=dayKey(new Date()),selected=dayKey(calendarState.selected);
 document.querySelector('#month-label').textContent=months[m]+' '+y;document.querySelector('#agenda-label').textContent=calendarState.view==='list'?'Die nächsten Termine':'Termine im '+months[m];grid.replaceChildren();
 for(let n=0;n<42;n++){const d=new Date(start);d.setDate(start.getDate()+n);const b=document.createElement('button');b.type='button';b.className='calendar-day';b.textContent=d.getDate();if(d.getMonth()!==m)b.classList.add('outside');if(dayKey(d)===today)b.classList.add('today');if(dayKey(d)===selected)b.classList.add('selected');const dayEvents=calendarState.events.filter(e=>d>=e.start&&d<=e.end);if(dayEvents.length)b.classList.add('has-event');if(dayEvents.some(e=>e.category==='Ferien'))b.classList.add('has-holiday');if(dayEvents.some(e=>e.category==='Förderverein'))b.classList.add('has-association-event');if(dayEvents.some(e=>e.category!=='Ferien'&&e.category!=='Förderverein'))b.classList.add('has-school-event');b.setAttribute('aria-label',d.toLocaleDateString('de-DE'));b.addEventListener('click',()=>{calendarState.selected=d;calendarState.month=new Date(d.getFullYear(),d.getMonth(),1);renderCalendar()});grid.append(b)}
 const agenda=document.querySelector('#agenda-list');agenda.replaceChildren();const now=new Date();now.setHours(0,0,0,0);const items=(calendarState.view==='list'?calendarState.events.filter(e=>e.end>=now&&e.start<=new Date(now.getFullYear()+1,now.getMonth(),now.getDate())):calendarState.events.filter(e=>e.start<=new Date(y,m+1,0)&&e.end>=new Date(y,m,1))).sort((a,b)=>a.start-b.start);
 document.querySelector('#calendar-count').textContent=items.length+(calendarState.view==='list'?' kommende Einträge':' Einträge im Monat');
 const upcoming=calendarState.events.filter(e=>e.end>=new Date(new Date().setHours(0,0,0,0))).sort((a,b)=>a.start-b.start)[0],spotlight=document.querySelector('#next-event');
 if(spotlight)spotlight.textContent=upcoming?upcoming.start.toLocaleDateString('de-DE',{weekday:'long',day:'2-digit',month:'long'})+(upcoming.end>upcoming.start?' – '+upcoming.end.toLocaleDateString('de-DE',{day:'2-digit',month:'long'}):'')+' · '+upcoming.title:'Alle aktuellen Termine findest du im Schulkalender.';
 if(!items.length){const p=document.createElement('p');p.className='calendar-empty';p.textContent=calendarState.loaded?(calendarState.view==='list'?'Aktuell sind keine zukünftigen Termine hinterlegt.':'Für diesen Monat sind keine Termine hinterlegt.'):'Termine werden geladen …';agenda.append(p)}
 for(const e of items){const row=document.createElement('div'),dateBox=document.createElement('div'),body=document.createElement('div'),num=document.createElement('b'),mon=document.createElement('small'),title=document.createElement('strong'),desc=document.createElement('p');row.className='agenda-item';if(e.category==='Ferien')row.classList.add('holiday-item');if(e.category==='Förderverein')row.classList.add('association-item');if(e.category==='Betreuung')row.classList.add('care-item');if(e.category==='Schließtag')row.classList.add('closed-item');dateBox.className='agenda-date';if(e.category==='Ferien')dateBox.classList.add('holiday-date');if(e.category==='Förderverein')dateBox.classList.add('association-date');num.textContent=e.start.getDate()+(dayKey(e.end)!==dayKey(e.start)?'–'+e.end.getDate():'');mon.textContent=months[e.start.getMonth()].slice(0,3);dateBox.append(num,mon);title.textContent=e.title;desc.textContent=e.start.toLocaleDateString('de-DE',{weekday:'long',day:'2-digit',month:'long'})+(dayKey(e.end)!==dayKey(e.start)?' – '+e.end.toLocaleDateString('de-DE',{day:'2-digit',month:'long'}):'');if(e.category){const cat=document.createElement('span');cat.className='event-category'+(e.category==='Ferien'?' holiday-category':e.category==='Förderverein'?' association-category':e.category==='Betreuung'?' care-category':'');cat.textContent=e.category;body.append(title,cat,desc)}else body.append(title,desc);const addWrap=document.createElement('div');addWrap.className='event-calendar-actions';const addBtn=document.createElement('button');addBtn.type='button';addBtn.className='add-calendar-button';addBtn.textContent='＋ Zum Kalender hinzufügen';addBtn.setAttribute('aria-expanded','false');const addOptions=document.createElement('div');addOptions.className='event-calendar-options';addOptions.hidden=true;const icsLink=document.createElement('button');icsLink.type='button';icsLink.textContent='Apple Kalender / Outlook';icsLink.addEventListener('click',()=>downloadEventIcs(e));const googleLink=document.createElement('a');googleLink.href=googleCalendarUrl(e);googleLink.target='_blank';googleLink.rel='noopener';googleLink.textContent='Google Kalender';addOptions.append(icsLink,googleLink);addBtn.addEventListener('click',()=>{const open=addOptions.hidden;addOptions.hidden=!open;addBtn.setAttribute('aria-expanded',String(open));addBtn.textContent=open?'− Kalenderoptionen schließen':'＋ Zum Kalender hinzufügen'});addWrap.append(addBtn,addOptions);body.append(addWrap);const doodle=document.createElement('span');doodle.className='agenda-doodle';doodle.setAttribute('aria-hidden','true');const iconPath=e.category==='Ferien'?'sonne.svg':e.category==='Förderverein'?'signet.svg':e.category==='Betreuung'?'herz.svg':e.category==='Schließtag'?'schirm.svg':'kalender.svg';const icon=document.createElement('img');icon.src='./assets/ci/'+iconPath;icon.alt='';icon.loading='lazy';icon.decoding='async';doodle.append(icon);row.append(dateBox,body,doodle);row.append(favoriteButton({type:'event',id:dayKey(e.start)+'|'+dayKey(e.end)+'|'+e.title,title:e.title,subtitle:e.start.toLocaleDateString('de-DE',{day:'2-digit',month:'long',year:'numeric'})+(e.category?' · '+e.category:''),dateKey:dayKey(e.start)}));agenda.append(row)}
}

function renderHomeUpcoming(){
 const host=document.querySelector('#home-upcoming-list');if(!host)return;
 if(!calendarState.loaded){
  host.innerHTML='<p class="home-events-loading">Termine werden geladen …</p>';return;
 }
 const today=new Date();today.setHours(0,0,0,0);
 const upcoming=calendarState.events.filter(e=>e.end>=today).sort((a,b)=>a.start-b.start).slice(0,3);
 host.replaceChildren();
 if(!upcoming.length){const p=document.createElement('p');p.className='home-events-loading';p.textContent='Aktuell sind keine kommenden Termine hinterlegt.';host.append(p);return}
 for(const e of upcoming){
  const row=document.createElement('article');row.className='home-event';
  if(e.category==='Ferien')row.classList.add('home-event-holiday');
  if(e.category==='Förderverein')row.classList.add('home-event-association');
  const dateBox=document.createElement('div');dateBox.className='home-event-date';
  const dateStart=document.createElement('strong');dateStart.textContent=e.start.toLocaleDateString('de-DE',{day:'2-digit'});
  const dateMonth=document.createElement('small');dateMonth.textContent=e.start.toLocaleDateString('de-DE',{month:'short'});
  dateBox.append(dateStart,dateMonth);
  const detail=document.createElement('div');detail.className='home-event-detail';
  const title=document.createElement('strong');title.textContent=e.title;
  const meta=document.createElement('small');
  meta.textContent=e.start.toLocaleDateString('de-DE',{weekday:'short',day:'2-digit',month:'long'})+(dayKey(e.end)!==dayKey(e.start)?' – '+e.end.toLocaleDateString('de-DE',{day:'2-digit',month:'long'}):'')+(e.category?' · '+e.category:'');
  detail.append(title,meta);row.append(dateBox,detail);
  row.append(favoriteButton({type:'event',id:dayKey(e.start)+'|'+dayKey(e.end)+'|'+e.title,title:e.title,subtitle:e.start.toLocaleDateString('de-DE',{day:'2-digit',month:'long',year:'numeric'})+(e.category?' · '+e.category:''),dateKey:dayKey(e.start)}));
  host.append(row);
 }
}
async function loadSchoolCalendar(force=false){
 const target=document.querySelector('#agenda-list');if(!target||calendarState.loading)return;if(calendarState.loaded&&!force)return;calendarState.loading=true;target.innerHTML='<p class="calendar-loading">Termine werden von der Schulhomepage geladen …</p>';
 try{const feed=await getSchoolJson(appFeedUrl,'app-feed',force);const calendar=feed?.calendar;if(!calendar?.content?.rendered)throw Error('Terminseite fehlt im App-Feed');const pageEvents=parseSchoolEvents(calendar.content.rendered);const preserved=calendarState.events||[];const merged=[...preserved,...pageEvents,...officialCareEvents(),...foerdervereinEvents()];const unique=new Map();for(const e of merged)unique.set(dayKey(e.start)+'|'+dayKey(e.end)+'|'+e.title,e);calendarState.events=[...unique.values()].sort((a,b)=>a.start-b.start);if(!calendarState.events.length)throw Error('Keine Termine erkannt');calendarState.loaded=true;renderCalendar();renderHomeUpcoming()}catch(e){calendarState.loaded=false;renderCalendar();target.innerHTML='<p class="calendar-empty">Die Termine konnten nicht automatisch eingelesen werden. Bitte nutze die <a href="https://grundschule-hoefingen.de/termine/" target="_blank" rel="noopener">offizielle Terminübersicht</a>.</p>';const home=document.querySelector('#home-upcoming-list');if(home)home.innerHTML='<p class="home-events-loading">Termine gerade nicht verfügbar. Bitte später erneut versuchen.</p>'}finally{calendarState.loading=false}
}
document.querySelectorAll('.view-choice').forEach(button=>button.addEventListener('click',()=>{calendarState.view=button.dataset.view;document.querySelectorAll('.view-choice').forEach(b=>b.classList.toggle('active',b===button));document.querySelector('#calendar-month-view').hidden=calendarState.view!=='month';renderCalendar()}));
document.querySelector('#month-prev')?.addEventListener('click',()=>{calendarState.month=new Date(calendarState.month.getFullYear(),calendarState.month.getMonth()-1,1);calendarState.selected=new Date(calendarState.month);renderCalendar()});
document.querySelector('#month-next')?.addEventListener('click',()=>{calendarState.month=new Date(calendarState.month.getFullYear(),calendarState.month.getMonth()+1,1);calendarState.selected=new Date(calendarState.month);renderCalendar()});
renderCalendar();
renderHomeUpcoming();
loadSchoolCalendar();
/* ==========================================================
 * 5. Ansichten und Hauptnavigation
 * ========================================================== */
const welcomeSection=document.querySelector('.welcome'),newsSection=document.querySelector('#news'),homeDashboard=document.querySelector('#home-dashboard');
function showHomeContent(show){if(welcomeSection)welcomeSection.hidden=!show;if(newsSection)newsSection.hidden=!show;if(homeDashboard)homeDashboard.hidden=!show;const favoritesStrip=document.querySelector('.home-favorites-strip');if(favoritesStrip)favoritesStrip.hidden=!show;if(show)closeAllNews()}
const infoDashboard=document.querySelector('#info-dashboard'),infoDetailView=document.querySelector('#info-detail-view'),infoDetailContent=document.querySelector('#info-detail-content');
function closeInfoViews(){const current=infoDetailContent?.querySelector('.info-section-item');if(current){current.open=false;document.querySelector('#info-details-source').append(current)}if(infoDashboard)infoDashboard.hidden=true;if(infoDetailView)infoDetailView.hidden=true}
function openInfoDashboard(){showHomeContent(false);closeNewsDetail(false);closeCalendar();closeMore();closeInfoViews();infoDashboard.hidden=false;ensureSchoolInfoLoaded();document.querySelectorAll('nav a').forEach(a=>a.classList.toggle('active',a.getAttribute('href')==='#infos'));requestAnimationFrame(()=>infoDashboard.scrollIntoView({behavior:'smooth',block:'start'}))}
function openInfoDetail(id,title){if(id==='foerderverein'){const st=document.querySelector('#fv-sync-status');if(st)st.textContent='Fördervereinsinformationen werden geladen …';ensureFoerdervereinLoaded().catch(()=>{if(st)st.textContent='Die Aktualisierung ist fehlgeschlagen. Bitte später erneut versuchen.'})}if(id==='unterrichtszeiten-info')ensureSchoolInfoLoaded();const detail=document.getElementById(id);if(!detail)return;showHomeContent(false);closeCalendar();closeMore();closeInfoViews();infoDashboard.hidden=true;infoDetailView.hidden=false;infoDetailContent.replaceChildren();infoDetailContent.append(detail);detail.open=true;document.querySelectorAll('.info-section-item').forEach(other=>{if(other!==detail)other.open=false});document.querySelector('#info-detail-title').textContent=title;document.querySelectorAll('nav a').forEach(a=>a.classList.toggle('active',a.getAttribute('href')==='#infos'));window.scrollTo({top:0,behavior:'smooth'})}
function closeInfoDetail(){const detail=infoDetailContent.querySelector('.info-section-item');if(detail){detail.open=false;document.querySelector('#info-details-source').append(detail)}infoDetailView.hidden=true;infoDashboard.hidden=false;window.scrollTo({top:0,behavior:'smooth'})}
document.querySelectorAll('[data-info-target]').forEach(tile=>{
 const item={type:'info',id:tile.dataset.infoTarget,title:tile.dataset.infoTitle||tile.textContent.trim(),subtitle:'Schulinformation',infoId:tile.dataset.infoTarget};
 const star=document.createElement('span');star.className='favorite-toggle info-favorite-toggle'+(isFavorite(item.type,item.id)?' is-favorite':'');star.dataset.favoriteKey=favoriteKey(item.type,item.id);star.textContent=isFavorite(item.type,item.id)?'★':'☆';star.setAttribute('role','button');star.setAttribute('tabindex','0');star.setAttribute('aria-label',isFavorite(item.type,item.id)?'Aus Favoriten entfernen':'Zu Favoriten hinzufügen');star.setAttribute('aria-pressed',String(isFavorite(item.type,item.id)));const toggle=()=>toggleFavorite(item);star.addEventListener('click',e=>{e.stopPropagation();toggle()});star.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();e.stopPropagation();toggle()}});tile.append(star);
 tile.addEventListener('click',e=>{if(e.target.closest('.favorite-toggle'))return;openInfoDetail(tile.dataset.infoTarget,tile.dataset.infoTitle)});
});
document.querySelector('#info-back')?.addEventListener('click',closeInfoDetail);
document.querySelector('nav a[href="#infos"]')?.addEventListener('click',e=>{e.preventDefault();openInfoDashboard()});
function openCalendar(){const section=document.querySelector('#calendar');if(!section)return;showHomeContent(false);closeNewsDetail(false);closeInfoViews();closeMore();section.hidden=false;document.querySelectorAll('nav a').forEach(a=>a.classList.toggle('active',a.getAttribute('href')==='#calendar'));if(!calendarState.loaded)loadSchoolCalendar();requestAnimationFrame(()=>section.scrollIntoView({behavior:'smooth',block:'start'}))}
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
/* ==========================================================
 * 6. Mehr-Bereich, Übersetzungen und Erscheinungsbild
 * ========================================================== */
/* Mehr-Bereich, Farbschema und App-Sprache */
const moreSection=document.querySelector('#more');
function closeMore(){if(moreSection)moreSection.hidden=true}
function openMore(){showHomeContent(false);closeNewsDetail(false);closeCalendar();closeInfoViews();moreSection.hidden=false;document.querySelectorAll('nav a').forEach(a=>a.classList.toggle('active',a.getAttribute('href')==='#more'));applyTranslations();requestAnimationFrame(()=>moreSection.scrollIntoView({behavior:'smooth',block:'start'}))}
document.querySelector('nav a[href="#more"]')?.addEventListener('click',e=>{e.preventDefault();openMore()});
document.querySelector('nav a[href="#"]')?.addEventListener('click',()=>closeMore());
document.querySelector('nav a[href="#news"]')?.addEventListener('click',()=>closeMore());
document.querySelector('nav a[href="#calendar"]')?.addEventListener('click',()=>closeMore());
document.querySelector('nav a[href="#infos"]')?.addEventListener('click',()=>closeMore());
const translations={
 de:{more:'Mehr',schoolLife:'Schulalltag',moreKicker:'WEITERE ANGEBOTE',moreTitle:'Mehr',schoolWebsite:'Schulhomepage',schoolWebsiteSub:'Zur offiziellen Website der Grundschule',imprint:'Impressum',imprintSub:'Anbieterkennzeichnung und Kontakt',settings:'Einstellungen',appearance:'Farbschema',appearanceSub:'Wie soll die App dargestellt werden?',system:'System',normal:'Normal',dark:'Dark',language:'Sprache',languageSub:'Sprache der App auswählen',translationNote:'Hinweis: Die Übersetzung erfolgt automatisiert und ungeprüft durch Google Übersetzer. Trotz größter Sorgfalt können Übersetzungsfehler oder inhaltliche Abweichungen auftreten. Maßgeblich ist im Zweifel die deutsche Originalfassung.',careKicker:'BETREUUNG & KONTAKT',careTitle:'Schulkindbetreuung',careLead:'Betreuung an der Grundschule Höfingen ist – je nach gebuchtem Baustein – morgens ab 07:00 Uhr und nachmittags bis 17:00 Uhr möglich.',careReliable:'Verlässliche Grundschule',careReliableText:'Betreuung vor Unterrichtsbeginn und nach dem Unterricht bis 13:30 Uhr. In dieser Zeit können die Kinder essen, spielen, malen oder die Lernzeit für Hausaufgaben nutzen. Die Eltern kontrollieren Richtigkeit und Vollständigkeit der Hausaufgaben.',paid:'Kostenpflichtig',careExtra:'Zusätzliche Früh- und Spätbetreuung',early:'Frühbetreuung',beforeClass:'bis Unterrichtsbeginn',between:'Zwischenzeiten',betweenText:'zwischen Unterricht und Nachmittagsveranstaltungen',late:'Spätbetreuung',afterClass:'freitags nach Unterrichtsende zusätzlich',careQuestions:'Fragen zu Buchung und Kosten?',careQuestionsText:'Die Buchbarkeit und die Kosten der einzelnen Betreuungsbausteine erfahren Sie direkt bei der Schulkindbetreuung.',phoneHours:'Telefonische Erreichbarkeit',monThu:'Montag–Donnerstag',fri:'Freitag',holidayCare:'Ferienbetreuung',holidayText:'Ferienzeiten, Betreuungstage und Schließtage stehen im jährlichen Ferienplan.',holidayPlan:'Ferienplan 2026',careSource:'Angaben laut offizieller Schulhomepage.',moreDetails:'Alle Details'},
 en:{more:'More',schoolLife:'School life',moreKicker:'MORE OPTIONS',moreTitle:'More',schoolWebsite:'School website',schoolWebsiteSub:'Visit the official primary school website',imprint:'Legal notice',imprintSub:'Publisher information and contact',settings:'Settings',appearance:'Colour scheme',appearanceSub:'Choose how the app looks',system:'System',normal:'Light',dark:'Dark',language:'Language',languageSub:'Choose the app language',translationNote:'Disclaimer: Translations are generated automatically by Google Translate and are not reviewed. Errors or differences in meaning may occur. In case of doubt, the German original version is authoritative.',careKicker:'CHILDCARE & CONTACT',careTitle:'After-school care',careLead:'Depending on the selected option, childcare is available from 7:00 am until 5:00 pm.',careReliable:'Regular primary school care',careReliableText:'Care before lessons and after school until 1:30 pm, Monday to Friday. Children can eat, play, draw or use the learning time for homework. Parents are responsible for checking homework.',paid:'Fee-based',careExtra:'Additional early and late care',early:'Early care',beforeClass:'until lessons begin',between:'Between lessons',betweenText:'between lessons and afternoon activities',late:'Late care',afterClass:'also after lessons on Fridays',careQuestions:'Questions about booking and fees?',careQuestionsText:'Please contact the childcare team directly for availability and fees.',phoneHours:'Telephone hours',monThu:'Monday–Thursday',fri:'Friday',holidayCare:'Holiday care',holidayText:'Holiday dates, care days and closure days are listed in the annual holiday plan.',holidayPlan:'Holiday plan 2026',careSource:'Information from the official school website.',moreDetails:'Full details'},
 tr:{more:'Daha fazla',schoolLife:'Okul yaşamı',moreKicker:'DİĞER SEÇENEKLER',moreTitle:'Daha fazla',schoolWebsite:'Okulun internet sitesi',schoolWebsiteSub:'İlkokulun resmî internet sitesini ziyaret edin',imprint:'Yasal bilgiler',imprintSub:'Yayıncı bilgileri ve iletişim',settings:'Ayarlar',appearance:'Renk teması',appearanceSub:'Uygulamanın görünümünü seçin',system:'Sistem',normal:'Açık',dark:'Koyu',language:'Dil',languageSub:'Uygulama dilini seçin',translationNote:'Yasal uyarı: Çeviriler Google Çeviri tarafından otomatik olarak yapılır ve kontrol edilmez. Çeviri hataları veya anlam farklılıkları olabilir. Şüphe durumunda Almanca orijinal metin esas alınmalıdır.',careKicker:'ÇOCUK BAKIMI VE İLETİŞİM',careTitle:'Okul sonrası bakım',careLead:'Seçilen bakım seçeneğine bağlı olarak sabah 07.00’den akşam 17.00’ye kadar bakım mümkündür.',careReliable:'Düzenli okul bakımı',careReliableText:'Derslerden önce ve okuldan sonra 13.30’a kadar, pazartesiden cumaya bakım sunulur. Çocuklar yemek yiyebilir, oynayabilir, resim yapabilir veya ödevleri için öğrenme saatinden yararlanabilir. Ödevlerin kontrolü velilere aittir.',paid:'Ücretlidir',careExtra:'Ek erken ve geç bakım',early:'Sabah bakımı',beforeClass:'dersler başlayana kadar',between:'Ders araları',betweenText:'dersler ile öğleden sonraki etkinlikler arasında',late:'Akşam bakımı',afterClass:'cuma günleri ders bitiminden sonra da',careQuestions:'Kayıt ve ücretler hakkında sorularınız mı var?',careQuestionsText:'Uygunluk ve ücret bilgileri için lütfen doğrudan okul bakım ekibiyle iletişime geçin.',phoneHours:'Telefonla ulaşılabilirlik',monThu:'Pazartesi–Perşembe',fri:'Cuma',holidayCare:'Tatil bakımı',holidayText:'Tatil tarihleri, bakım günleri ve kapalı günler yıllık tatil planında yer alır.',holidayPlan:'2026 tatil planı',careSource:'Bilgiler okulun resmî internet sitesinden alınmıştır.',moreDetails:'Tüm ayrıntılar'}
};
function applyTranslations(){
 const lang=localStorage.getItem('gs-language')||'de';
 document.documentElement.lang='de';
 document.querySelectorAll('[data-i18n]').forEach(el=>{const key=el.dataset.i18n;if(translations.de[key])el.textContent=translations.de[key]});
 if(lang!=='de')translateWholePage(lang);
}
let googleTranslateLoading=false,googleTranslateLoaded=false;
function translateWholePage(lang){
 if(lang==='de')return;
 const select=document.querySelector('.goog-te-combo');
 if(select){select.value=lang;select.dispatchEvent(new Event('change'));return}
 window.__pendingSchoolAppLanguage=lang;
 if(googleTranslateLoading||googleTranslateLoaded)return;
 googleTranslateLoading=true;
 const script=document.createElement('script');
 script.src='https://translate.google.com/translate_a/element.js?cb=googleTranslateElementInit';
 script.async=true;
 script.onerror=()=>{googleTranslateLoading=false};
 document.head.appendChild(script);
}
window.googleTranslateElementInit=function(){
 googleTranslateLoading=false;googleTranslateLoaded=true;
 new google.translate.TranslateElement({pageLanguage:'de',includedLanguages:'en,tr',autoDisplay:false},'google_translate_element');
 const pending=window.__pendingSchoolAppLanguage;
 if(pending)translateWholePage(pending);
};
function applyLogo(){
 const logo=document.querySelector('.brand .school-logo');
 if(logo){logo.src=window.fvCiAsset('logo');logo.alt='Förderverein Grundschule Höfingen';}
 document.querySelectorAll('[data-logo-choice]').forEach(b=>b.classList.toggle('active',b.dataset.logoChoice==='community'));
}
document.querySelectorAll('[data-logo-choice]').forEach(b=>b.addEventListener('click',()=>{localStorage.setItem('gs-logo',b.dataset.logoChoice);applyLogo()}));
function applyTheme(){document.documentElement.dataset.theme='light';}
applyTheme();
document.querySelectorAll('[data-language-choice]').forEach(b=>b.addEventListener('click',()=>{localStorage.setItem('gs-language',b.dataset.languageChoice);applyTranslations();document.querySelectorAll('[data-language-choice]').forEach(x=>x.classList.toggle('active',x.dataset.languageChoice===b.dataset.languageChoice))}));
applyTranslations();applyLogo();
document.querySelectorAll('[data-language-choice]').forEach(b=>b.classList.toggle('active',b.dataset.languageChoice===(localStorage.getItem('gs-language')||'de')));

if('serviceWorker'in navigator)addEventListener('load',()=>navigator.serviceWorker.register('./sw.js?v=26',{updateViaCache:'none'}).catch(()=>{}));

/* ==========================================================
 * 7. App-Status, Offline-Hinweise und Info-Akkordeons
 * ========================================================== */
const connectionHint=document.querySelector('#connection-hint');
function updateConnectionHint(){if(!connectionHint)return;connectionHint.hidden=navigator.onLine;connectionHint.textContent='Du bist offline. Nachrichten und aktuelle Termine benötigen eine Internetverbindung; bereits geladene App-Inhalte bleiben teilweise verfügbar.'}
window.addEventListener('online',()=>{updateConnectionHint();loadNews();if(calendarState.loaded)loadSchoolCalendar(true)});
window.addEventListener('offline',updateConnectionHint);
updateConnectionHint();


/* Informationsbereiche: immer nur einen Bereich gleichzeitig öffnen */
document.querySelectorAll('.info-section-item').forEach(item=>{
 item.addEventListener('toggle',()=>{
  if(item.open) document.querySelectorAll('.info-section-item').forEach(other=>{if(other!==item)other.open=false});
 });
});
document.querySelectorAll('.quick-link[href^="#"]').forEach(link=>{
 link.addEventListener('click',e=>{
  const target=document.querySelector(link.getAttribute('href'));
  if(!target?.matches('.info-section-item'))return;
  e.preventDefault();
  document.querySelectorAll('.info-section-item').forEach(other=>{other.open=other===target});
  history.replaceState(null,'',link.getAttribute('href'));
  requestAnimationFrame(()=>target.scrollIntoView({behavior:'smooth',block:'start'}));
 });
});


/* ==========================================================
 * 8. Förderverein und dynamische Schulinformationen
 * ========================================================== */
/* Förderverein: aktuelle Inhalte der Fördervereinsseite aus WordPress laden */
 async function loadFoerderverein(){
  // Build 54 renders the redesigned page as native app components.
  // Do not replace its layout with raw WordPress markup; that destroys the design.
  const status=document.querySelector('#fv-sync-status');
  if(status)status.textContent='Inhalte gemäß Förderverein-Homepage · Stand Dezember 2026';
 }
 let foerdervereinLoadPromise=null;
 function ensureFoerdervereinLoaded(){if(!foerdervereinLoadPromise)foerdervereinLoadPromise=loadFoerderverein();return foerdervereinLoadPromise;}

 /* Unterrichtszeiten, Betreuung und Formulare live aus WordPress laden */
const schoolPageSources=[
 {slug:'unterrichtszeiten',id:'unterrichtszeiten-info',key:'schedule'},
 {slug:'formulare',id:'formulare-info',key:'forms'}
];
function safeSchoolFragment(markup){
 const parsed=new DOMParser().parseFromString(markup,'text/html');
 const source=parsed.querySelector('.entry-content,.page-content,main,article')||parsed.body;
 // Preserve the WordPress/WPBakery layout wrappers used by the redesigned pages.
 const allowed=new Set(['H1','H2','H3','H4','H5','P','DIV','SECTION','HEADER','FOOTER','FIGURE','FIGCAPTION','SPAN','BLOCKQUOTE','UL','OL','LI','A','STRONG','B','EM','I','BR','HR','TABLE','THEAD','TBODY','TR','TH','TD','CAPTION','IMG','IFRAME','VIDEO','SOURCE']);
 function cloneSafe(n){
  if(n.nodeType===Node.TEXT_NODE)return document.createTextNode(n.textContent);
  if(n.nodeType!==Node.ELEMENT_NODE)return document.createDocumentFragment();
  if(!allowed.has(n.tagName)){const f=document.createDocumentFragment();n.childNodes.forEach(c=>f.append(cloneSafe(c)));return f;}
  const e=document.createElement(n.tagName.toLowerCase());
  const cls=(n.getAttribute('class')||'').split(/\\s+/).filter(x=>/^[a-zA-Z0-9_-]{1,70}$/.test(x)).slice(0,20).join(' ');
  if(cls)e.className=cls;
  if(n.id&&/^[a-zA-Z][a-zA-Z0-9_-]{0,60}$/.test(n.id))e.id=n.id;
  if(n.tagName==='A'){
   const href=n.getAttribute('href')||'';
   let valid=false;try{const u=new URL(href,'https://grundschule-hoefingen.de/');valid=u.protocol==='https:'&&['grundschule-hoefingen.de','www.grundschule-hoefingen.de'].includes(u.hostname)}catch(_){}
   if(valid||/^(mailto:|tel:)/i.test(href)){e.href=href;if(valid){e.target='_blank';e.rel='noopener'}}
  }
  if(n.tagName==='IMG'){
   const src=n.getAttribute('src')||n.getAttribute('data-src')||'';
   try{const u=new URL(src,'https://grundschule-hoefingen.de/');if(u.protocol==='https:'&&['grundschule-hoefingen.de','www.grundschule-hoefingen.de'].includes(u.hostname)){e.src=u.href;e.alt=n.getAttribute('alt')||'';e.loading='lazy';e.style.maxWidth='100%';e.style.height='auto'}}catch(_){}
   const srcset=n.getAttribute('srcset');if(srcset)e.removeAttribute('srcset');
  }
  if(n.tagName==='IFRAME'){
   const src=n.getAttribute('src')||'';
   try{const u=new URL(src,'https://grundschule-hoefingen.de/');if(u.protocol==='https:'&&['www.youtube.com','youtube.com','www.youtube-nocookie.com','player.vimeo.com'].includes(u.hostname)){e.src=u.href;e.title=n.getAttribute('title')||'Video';e.loading='lazy';e.allow='accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share';e.allowFullscreen=true}else return document.createDocumentFragment()}catch(_){return document.createDocumentFragment()}
  }
  if(n.tagName==='VIDEO'||n.tagName==='SOURCE'){
   const src=n.getAttribute('src')||'';
   try{const u=new URL(src,'https://grundschule-hoefingen.de/');if(u.protocol==='https:'&&['grundschule-hoefingen.de','www.grundschule-hoefingen.de'].includes(u.hostname))e.src=u.href}catch(_){}
   if(n.tagName==='VIDEO'){e.controls=true;e.playsInline=true}
  }
  if(n.tagName==='TH'||n.tagName==='TD'){e.colSpan=Math.min(12,Math.max(1,Number(n.getAttribute('colspan'))||1));e.rowSpan=Math.min(12,Math.max(1,Number(n.getAttribute('rowspan'))||1))}
  n.childNodes.forEach(c=>e.append(cloneSafe(c)));return e;
 }
 const f=document.createDocumentFragment();source.childNodes.forEach(n=>f.append(cloneSafe(n)));return f;
}
function renderScheduleGraphic(card,source){
 const root=document.createElement('div');root.className='schedule-graphic';
 const heading=document.createElement('p');heading.className='schedule-lead';heading.textContent='Unterrichtszeiten 2026/2027';root.append(heading);
 let grade=null,gradeWrap=null,groupWrap=null;
 const clean=t=>(t||'').replace(/\s+/g,' ').trim();
 const makeGrade=n=>{
  grade=n;gradeWrap=document.createElement('section');gradeWrap.className='schedule-grade';
  const h=document.createElement('h3');h.className='schedule-grade-title';h.textContent='Klassenstufe '+n;gradeWrap.dataset.grade=n;const fav=favoriteButton({type:'info',id:'schedule-grade-'+n,title:'Klassenstufe '+n,subtitle:'Unterrichtszeiten',infoId:'unterrichtszeiten-info',scheduleGrade:n});fav.classList.add('schedule-grade-favorite');h.append(fav);gradeWrap.append(h);root.append(gradeWrap);groupWrap=null;
 };
 const makeGroup=label=>{
  if(!gradeWrap)return;
  groupWrap=document.createElement('section');groupWrap.className='schedule-group';
  const h=document.createElement('h4');h.className='schedule-group-title';h.textContent=label;groupWrap.append(h);gradeWrap.append(groupWrap);
 };
 const addLine=raw=>{
  const line=clean(raw);if(!line||!gradeWrap)return;
  if(/^(Stufe\s*2|2b)\s*:?$/i.test(line)){makeGroup(line.replace(/:$/,''));return;}
  const split=line.match(/^([^:]{2,45}):\s*(.+)$/);if(!split)return;
  const row=document.createElement('div');row.className='schedule-time-row';
  const day=document.createElement('span');day.className='schedule-day';day.textContent=split[1].trim();
  const times=document.createElement('span');times.className='schedule-times';times.textContent=split[2].trim().replace(/\s*Uhr\b/gi,'').replace(/\s*und\s*/gi,' · ');
  row.append(day,times);(groupWrap||gradeWrap).append(row);
 };
 for(const el of source.querySelectorAll('h2,h3,h4,h5,p,li')){
  if(/^H[2-5]$/.test(el.tagName)){
   const label=clean(el.textContent),match=label.match(/Klassenstufe\s*(\d)/i);
   if(match){const n=match[1];if(n!==grade)makeGrade(n);}
   else if(/^(Stufe\s*2|2b)\s*:?$/i.test(label))makeGroup(label.replace(/:$/,''));
   continue;
  }
  if(el.tagName==='LI'&&el.querySelector('p'))continue;
  const clone=el.cloneNode(true);
  clone.querySelectorAll('br').forEach(br=>br.replaceWith('\n'));
  (clone.textContent||'').split(/\n+/).map(clean).filter(Boolean).forEach(addLine);
 }
 if(!gradeWrap||!root.querySelector('.schedule-time-row'))return false;
 card.replaceChildren(root);card.classList.add('schedule-source-content','schedule-graphic-card');return true;
}
async function loadSchoolInfoPages(){
 await Promise.all(schoolPageSources.filter(src=>src.key!=='forms').map(async src=>{
  const card=document.querySelector('#'+src.id+' .info-card'),status=document.querySelector('#'+src.key+'-sync-status');if(!card)return;
  const cacheKey='gs-hoefingen-page-'+src.slug+'-v1',setStatus=t=>{if(status)status.textContent=t};
  try{
   const controller=new AbortController();const timeout=setTimeout(()=>controller.abort(),10000);let r;try{r=await fetch('https://grundschule-hoefingen.de/wp-json/wp/v2/pages?slug='+src.slug+'&_fields=content,title,link',{cache:'no-store',signal:controller.signal})}finally{clearTimeout(timeout)}
   if(!r.ok)throw Error('HTTP '+r.status);
   const pages=await r.json();if(!Array.isArray(pages)||!pages[0]?.content?.rendered)throw Error('Seite nicht gefunden');
   const markup=pages[0].content.rendered,doc=new DOMParser().parseFromString(markup,'text/html'),content=doc.querySelector('.entry-content,.page-content,main,article')||doc.body;
   if(!content.textContent.trim()&&!content.querySelector('img,a'))throw Error('Kein Inhalt');
   localStorage.setItem(cacheKey,JSON.stringify({html:content.innerHTML,updated:new Date().toISOString()}));
   card.replaceChildren(safeSchoolFragment(content.innerHTML));
   if(src.key==='schedule'&&!renderScheduleGraphic(card,content))throw Error('Unterrichtszeiten konnten nicht strukturiert gelesen werden');
   if(src.key==='schedule'){
    card.classList.add('schedule-source-content');
    card.querySelectorAll('img,figure,svg,iframe').forEach(el=>el.remove());
    card.querySelectorAll('h2,h3,h4,h5').forEach((heading,index,all)=>{const prev=heading.previousElementSibling;if(prev&&/^H[2-5]$/.test(prev.tagName)&&prev.textContent.trim().replace(/\\s+/g,' ').toLowerCase()===heading.textContent.trim().replace(/\\s+/g,' ').toLowerCase())heading.remove()});
    card.querySelectorAll('p').forEach(p=>{if(!p.textContent.trim()&&!p.querySelector('a'))p.remove()});
   }
   if(src.key==='schedule'){
    const note=document.createElement('p');note.className='info-note';note.textContent='Unterrichtszeiten und Stundenplan · live von der Schulhomepage für das aktuelle Schuljahr geladen.';
    card.append(note);
    const st=document.createElement('p');st.id='schedule-sync-status';st.className='info-note';st.textContent='Zuletzt aktualisiert: '+new Date().toLocaleString('de-DE');card.append(st);
   }
   setStatus('Aktuelle Inhalte von der Schulhomepage · zuletzt geladen: '+new Date().toLocaleString('de-DE'));
  }catch(e){
   try{const old=JSON.parse(localStorage.getItem(cacheKey)||'null');if(old?.html){
    if(src.key==='schedule'){
     const oldDoc=new DOMParser().parseFromString(old.html,'text/html');
     if(renderScheduleGraphic(card,oldDoc.body)){
      const st=document.createElement('p');st.className='info-note';st.textContent='Gespeicherter Stundenplan · Aktualisierung derzeit nicht möglich.';card.append(st);
     }else card.textContent='Der gespeicherte Stundenplan konnte nicht aufbereitet werden.';
    }else card.replaceChildren(safeSchoolFragment(old.html));
    setStatus('Gespeicherter Stand · Aktualisierung derzeit nicht möglich');return
   }}catch(_){}
   if(src.key==='schedule'){const fallback=document.createElement('p');fallback.className='info-note';fallback.textContent='Die aktuellen Unterrichtszeiten konnten gerade nicht geladen werden. Bitte direkt auf der Schulhomepage nachsehen.';card.replaceChildren(fallback)}
   setStatus('Homepage-Inhalte konnten nicht aktualisiert werden. Bitte die Schulhomepage öffnen.');
  }
 }));
}
let schoolInfoLoadPromise=null;
function ensureSchoolInfoLoaded(){if(!schoolInfoLoadPromise)schoolInfoLoadPromise=loadSchoolInfoPages();return schoolInfoLoadPromise;}

/* ==========================================================
 * 9. Anonyme Nutzungsstatistik
 * ========================================================== */
/* Anonyme App-Nutzungsstatistik: nur aggregierte Ereignisse, keine Nutzerkennungen */
(function(){
 const endpoint='https://grundschule-hoefingen.de/wp-json/schulapp/v1/event';
 function countEvent(event){
  try{
   const body=JSON.stringify({event});
   const payload=new Blob([body],{type:'text/plain;charset=UTF-8'});
   if(navigator.sendBeacon){navigator.sendBeacon(endpoint,payload);}
   else{fetch(endpoint,{method:'POST',mode:'no-cors',body:payload,keepalive:true}).catch(()=>{});}
  }catch(_){}
 }
 countEvent('app_open');
 const eventBySection={
  'foerderverein':'foerderverein',
  'unterrichtszeiten-info':'schedule',
  'formulare-info':'forms'
 };
 document.querySelectorAll('.info-section-item').forEach(section=>{
  section.addEventListener('toggle',()=>{if(section.open&&eventBySection[section.id])countEvent(eventBySection[section.id]);});
 });
 document.querySelectorAll('nav a[href="#news"]').forEach(a=>a.addEventListener('click',()=>countEvent('news')));
 document.querySelectorAll('a[href="#calendar"]').forEach(a=>a.addEventListener('click',()=>countEvent('calendar')));
})();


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
 function closeGame(){stop();playing=false;section.hidden=true;document.body.classList.remove('pacman-open');openMore()}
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