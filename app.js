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
   const response=await fetch(url,{cache:'no-store'});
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
async function openNewsDetail(post){
 const title=plain(post.title?.rendered)||'Beitrag';
 showHomeContent(false);closeCalendar();closeMore();closeInfoViews();
 newsDetailView.hidden=false;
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
function closeNewsDetail(restoreHome=true){if(newsDetailView)newsDetailView.hidden=true;if(restoreHome)showHomeContent(true);window.scrollTo({top:0,behavior:'smooth'})}
document.querySelector('#news-back')?.addEventListener('click',()=>closeNewsDetail(true));
async function loadNews(force=false){
 status.hidden=false;status.textContent='Neuigkeiten werden geladen …';
 try{
  const feed=await getSchoolJson(appFeedUrl,'app-feed',force);const posts=feed?.posts;if(!Array.isArray(posts)||!posts.length)throw Error('Keine Beiträge im App-Feed');
  list.replaceChildren();posts.sort((a,b)=>new Date(b.date)-new Date(a.date));
  const fullPostResults=await Promise.all(posts.map(p=>fetchFullPost(p,force).catch(()=>p)));
  const mediaResults=await Promise.all(fullPostResults.map(p=>resolveFeaturedMedia(p)));
  posts.forEach((p,index)=>{p._appFullPost=fullPostResults[index];
   const title=plain(p.title?.rendered),excerpt=plain(p.excerpt?.rendered),event=eventDate(title),past=Boolean(event&&event<new Date());
   const published=new Date(p.date),ageDays=(Date.now()-published.getTime())/86400000,isNew=ageDays>=0&&ageDays<=14;
   const card=document.createElement('article'),meta=document.createElement('div'),content=document.createElement('div'),h=document.createElement('h3'),x=document.createElement('p'),link=document.createElement('button');
   const media=mediaResults[index],sizes=media?.media_details?.sizes||{},imageUrl=sizes.medium_large?.source_url||sizes.large?.source_url||sizes.full?.source_url||media?.source_url;p._appMedia=media;
   if(index===0)card.classList.add('featured');if(past)card.classList.add('past');
   meta.className='meta';meta.textContent=date(p.date);
   if(isNew){const tag=document.createElement('span');tag.className='news-state news-new';tag.textContent='NEU';meta.append(tag)}
   if(past){const tag=document.createElement('span');tag.className='news-state';tag.textContent='VERGANGEN';meta.append(tag)}
   if(imageUrl){const image=document.createElement('img');image.className='news-image';image.src=imageUrl;image.alt=plain(media?.alt_text)||title;image.loading=index<2?'eager':'lazy';image.decoding='async';image.addEventListener('error',()=>image.remove(),{once:true});card.append(image)}
   content.className='news-content';h.textContent=title;x.textContent=excerpt;
   link.type='button';link.className='news-open';link.setAttribute('aria-label','Beitrag vollständig lesen');link.innerHTML='<span>Beitrag vollständig lesen</span><svg class="news-open-arrow" viewBox="0 0 32 32" aria-hidden="true"><path d="M7 24 Q10 18 17 12 L23 7 M13 7 L24 6 L24 17" fill="none" stroke="#141414" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/><path d="M4 10l-2-3 M8 6L7 2" fill="none" stroke="#F1705A" stroke-width="2.2" stroke-linecap="round"/></svg>';link.addEventListener('click',()=>openNewsDetail(p));
   content.append(meta,h,x,link);card.append(content);list.append(card);
  });
  status.hidden=true;
 }catch(e){status.textContent=navigator.onLine?'Nachrichten konnten gerade nicht automatisch geladen werden.':'Keine Internetverbindung – die Neuigkeiten können gerade nicht geladen werden.';list.replaceChildren()}
}
document.querySelector('#refresh').addEventListener('click',()=>{loadNews(true);loadSchoolCalendar(true)});loadNews();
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
 for(const e of items){const row=document.createElement('div'),dateBox=document.createElement('div'),body=document.createElement('div'),num=document.createElement('b'),mon=document.createElement('small'),title=document.createElement('strong'),desc=document.createElement('p');row.className='agenda-item';if(e.category==='Ferien')row.classList.add('holiday-item');if(e.category==='Förderverein')row.classList.add('association-item');if(e.category==='Betreuung')row.classList.add('care-item');if(e.category==='Schließtag')row.classList.add('closed-item');dateBox.className='agenda-date';if(e.category==='Ferien')dateBox.classList.add('holiday-date');if(e.category==='Förderverein')dateBox.classList.add('association-date');num.textContent=e.start.getDate()+(dayKey(e.end)!==dayKey(e.start)?'–'+e.end.getDate():'');mon.textContent=months[e.start.getMonth()].slice(0,3);dateBox.append(num,mon);title.textContent=e.title;desc.textContent=e.start.toLocaleDateString('de-DE',{weekday:'long',day:'2-digit',month:'long'})+(dayKey(e.end)!==dayKey(e.start)?' – '+e.end.toLocaleDateString('de-DE',{day:'2-digit',month:'long'}):'');if(e.category){const cat=document.createElement('span');cat.className='event-category'+(e.category==='Ferien'?' holiday-category':e.category==='Förderverein'?' association-category':e.category==='Betreuung'?' care-category':'');cat.textContent=e.category;body.append(title,cat,desc)}else body.append(title,desc);const doodle=document.createElement('span');doodle.className='agenda-doodle';doodle.setAttribute('aria-hidden','true');doodle.innerHTML=e.category==='Ferien'?'<svg viewBox="0 0 64 64"><path d="M32 5l2 9m15-3-5 8m14 7-10 2m9 15-10-2m-5 16-4-9m-17 9 3-10M6 43l10-4M5 25l10 3m1-16 6 8" fill="none" stroke="#141414" stroke-width="3.5" stroke-linecap="round"/><circle cx="32" cy="32" r="15" fill="#F1705A" stroke="#141414" stroke-width="3.5"/></svg>':e.category==='Förderverein'?'<svg viewBox="0 0 64 64"><path d="M32 54Q26 48 16 39Q6 28 15 18Q24 9 32 22Q41 9 50 18Q59 29 47 40Z" fill="#F1705A" stroke="#141414" stroke-width="3.5" stroke-linejoin="round"/></svg>':e.category==='Betreuung'?'<svg viewBox="0 0 64 64"><path d="M32 54Q26 48 16 39Q6 28 15 18Q24 9 32 22Q41 9 50 18Q59 29 47 40Z" fill="#B89CF1" stroke="#141414" stroke-width="3.5" stroke-linejoin="round"/></svg>':'<svg viewBox="0 0 64 64"><path d="M38 10Q40 7 44 8L44 43Q44 51 35 54Q26 57 25 49Q24 41 34 38Q38 37 40 39L40 20L56 16L56 36Q56 44 47 47Q39 49 38 43Z" fill="#F6F0E2" stroke="#141414" stroke-width="3.5" stroke-linejoin="round"/><path d="M39 21l16-4" stroke="#B89CF1" stroke-width="4" stroke-linecap="round"/></svg>';row.append(dateBox,body,doodle);agenda.append(row)}
}
async function loadSchoolCalendar(force=false){
 const target=document.querySelector('#agenda-list');if(!target||calendarState.loading)return;if(calendarState.loaded&&!force)return;calendarState.loading=true;target.innerHTML='<p class="calendar-loading">Termine werden von der Schulhomepage geladen …</p>';
 try{const feed=await getSchoolJson(appFeedUrl,'app-feed',force);const calendar=feed?.calendar;if(!calendar?.content?.rendered)throw Error('Terminseite fehlt im App-Feed');const pageEvents=parseSchoolEvents(calendar.content.rendered);const preserved=calendarState.events||[];const merged=[...preserved,...pageEvents,...officialCareEvents(),...foerdervereinEvents()];const unique=new Map();for(const e of merged)unique.set(dayKey(e.start)+'|'+dayKey(e.end)+'|'+e.title,e);calendarState.events=[...unique.values()].sort((a,b)=>a.start-b.start);if(!calendarState.events.length)throw Error('Keine Termine erkannt');calendarState.loaded=true;renderCalendar()}catch(e){calendarState.loaded=false;renderCalendar();target.innerHTML='<p class="calendar-empty">Die Termine konnten nicht automatisch eingelesen werden. Bitte nutze die <a href="https://grundschule-hoefingen.de/termine/" target="_blank" rel="noopener">offizielle Terminübersicht</a>.</p>'}finally{calendarState.loading=false}
}
document.querySelectorAll('.view-choice').forEach(button=>button.addEventListener('click',()=>{calendarState.view=button.dataset.view;document.querySelectorAll('.view-choice').forEach(b=>b.classList.toggle('active',b===button));document.querySelector('#calendar-month-view').hidden=calendarState.view!=='month';renderCalendar()}));
document.querySelector('#month-prev')?.addEventListener('click',()=>{calendarState.month=new Date(calendarState.month.getFullYear(),calendarState.month.getMonth()-1,1);calendarState.selected=new Date(calendarState.month);renderCalendar()});
document.querySelector('#month-next')?.addEventListener('click',()=>{calendarState.month=new Date(calendarState.month.getFullYear(),calendarState.month.getMonth()+1,1);calendarState.selected=new Date(calendarState.month);renderCalendar()});
renderCalendar();
const welcomeSection=document.querySelector('.welcome'),newsSection=document.querySelector('#news');
function showHomeContent(show){if(welcomeSection)welcomeSection.hidden=!show;if(newsSection)newsSection.hidden=!show}
const infoDashboard=document.querySelector('#info-dashboard'),infoDetailView=document.querySelector('#info-detail-view'),infoDetailContent=document.querySelector('#info-detail-content');
function closeInfoViews(){const current=infoDetailContent?.querySelector('.info-section-item');if(current){current.open=false;document.querySelector('#info-details-source').append(current)}if(infoDashboard)infoDashboard.hidden=true;if(infoDetailView)infoDetailView.hidden=true}
function openInfoDashboard(){showHomeContent(false);closeNewsDetail(false);closeCalendar();closeMore();closeInfoViews();infoDashboard.hidden=false;document.querySelectorAll('nav a').forEach(a=>a.classList.toggle('active',a.getAttribute('href')==='#infos'));requestAnimationFrame(()=>infoDashboard.scrollIntoView({behavior:'smooth',block:'start'}))}
function openInfoDetail(id,title){const detail=document.getElementById(id);if(!detail)return;showHomeContent(false);closeCalendar();closeMore();closeInfoViews();infoDashboard.hidden=true;infoDetailView.hidden=false;infoDetailContent.replaceChildren();infoDetailContent.append(detail);detail.open=true;document.querySelectorAll('.info-section-item').forEach(other=>{if(other!==detail)other.open=false});document.querySelector('#info-detail-title').textContent=title;document.querySelectorAll('nav a').forEach(a=>a.classList.toggle('active',a.getAttribute('href')==='#infos'));window.scrollTo({top:0,behavior:'smooth'})}
function closeInfoDetail(){const detail=infoDetailContent.querySelector('.info-section-item');if(detail){detail.open=false;document.querySelector('#info-details-source').append(detail)}infoDetailView.hidden=true;infoDashboard.hidden=false;window.scrollTo({top:0,behavior:'smooth'})}
document.querySelectorAll('[data-info-target]').forEach(tile=>tile.addEventListener('click',()=>openInfoDetail(tile.dataset.infoTarget,tile.dataset.infoTitle)));
document.querySelector('#info-back')?.addEventListener('click',closeInfoDetail);
document.querySelector('nav a[href="#infos"]')?.addEventListener('click',e=>{e.preventDefault();openInfoDashboard()});
function openCalendar(){const section=document.querySelector('#calendar');if(!section)return;showHomeContent(false);closeNewsDetail(false);closeInfoViews();closeMore();section.hidden=false;document.querySelectorAll('nav a').forEach(a=>a.classList.toggle('active',a.getAttribute('href')==='#calendar'));if(!calendarState.loaded)loadSchoolCalendar();requestAnimationFrame(()=>section.scrollIntoView({behavior:'smooth',block:'start'}))}
function closeCalendar(){document.querySelector('#calendar').hidden=true}
document.querySelectorAll('a[href="#calendar"]').forEach(a=>a.addEventListener('click',e=>{e.preventDefault();openCalendar()}));
document.querySelector('nav a[href="#"]').addEventListener('click',e=>{e.preventDefault();closeNewsDetail(false);showHomeContent(true);closeCalendar();closeInfoViews();document.querySelectorAll('nav a').forEach(a=>a.classList.toggle('active',a.getAttribute('href')==='#'));window.scrollTo({top:0,behavior:'smooth'})});


/* Kostenloser, regelbasierter Schulassistent – Antworten aus den vorhandenen App-Informationen */
const assistantSection=document.querySelector('#assistant');
function openAssistant(){showHomeContent(false);closeNewsDetail(false);closeCalendar();closeInfoViews();closeMore();assistantSection.hidden=false;document.querySelectorAll('nav a').forEach(a=>a.classList.toggle('active',a.getAttribute('href')==='#assistant'));requestAnimationFrame(()=>assistantSection.scrollIntoView({behavior:'smooth',block:'start'}))}
function closeAssistant(){if(assistantSection)assistantSection.hidden=true}
document.querySelector('nav a[href="#assistant"]')?.addEventListener('click',e=>{e.preventDefault();openAssistant()});
['#','#news','#infos','#calendar','#more'].forEach(sel=>document.querySelectorAll('nav a[href="'+sel+'"]').forEach(el=>el.addEventListener('click',closeAssistant)));
const assistantChat=document.querySelector('#assistant-chat'),assistantInput=document.querySelector('#assistant-input');
let assistantLastAnswer='';
function assistantReply(question){const q=question.toLocaleLowerCase('de-DE').normalize('NFD').replace(/[\\u0300-\\u036f]/g,'');
 if(/krank|krankmeld|fieber|erkaelt|fehlt|abwesend/.test(q))return 'Wenn dein Kind krank ist, melde es bitte bis spätestens 08:00 Uhr schriftlich über schul.cloud oder telefonisch im Sekretariat krank.\\n\\nSekretariat: 07152 9904822. In der Regel informiert die Schule die Schulkindbetreuung. Das Mittagessen von Sander Catering musst du zusätzlich bis 08:00 Uhr über die Catering-App abbestellen.';
 if(/mittagessen|essen|catering|sander/.test(q))return 'Das Mittagessen von Sander Catering musst du im Krankheitsfall bitte selbst morgens bis 08:00 Uhr über die Catering-App abbestellen.';
 if(/betreuung|abhol|abholen|frueh|spaet|telefon/.test(q))return 'Die Schulkindbetreuung erreichst du unter 07152 9904825 oder mobil unter 0175 2414270. Wenn dein Kind nach Unterrichtsschluss früher abgeholt wird, informiere bitte direkt die Betreuung.';
 if(/beurlaub|urlaub|antrag|facharzt|termin/.test(q))return 'Eine Beurlaubung ist nur in besonders begründeten Ausnahmefällen mit rechtzeitigem schriftlichem Antrag möglich. Direkt vor oder nach den Schulferien ist eine Beurlaubung zur Urlaubsverlängerung nicht vorgesehen. Bei einem vorzeitigen Verlassen des Unterrichts, z. B. wegen eines Facharzttermins, informiere bitte den Klassenlehrer mindestens 3 Tage vorher schriftlich. Den Antrag findest du auf der Schulhomepage unter Formulare: https://grundschule-hoefingen.de/formulare/';
 if(/formular|dokument|download/.test(q))return 'Die Formulare der Schule findest du hier: https://grundschule-hoefingen.de/formulare/ In der App gibt es unter „Informationen“ ebenfalls den Bereich „Formulare“.';
 if(/unterricht|uhrzeit|stundenplan|schulbeginn|schulschluss/.test(q))return 'Die App enthält die zuletzt veröffentlichten Unterrichtszeiten. Bitte beachte den Hinweis, dass die angezeigten Stundenpläne noch dem Stand 2025/2026 entsprechen können. Öffne in der App „Informationen“ → „Unterrichtszeiten“.';
 if(/ferien|schliess|geschlossen|betreuungstag|ferienbetreuung/.test(q))return 'Die Ferientermine und Betreuungstage findest du im Schulkalender der App. Dort kannst du zwischen Listen- und Monatsansicht wechseln.';
 if(/kontakt|sekretariat|telefonnummer|telefon/.test(q))return 'Das Sekretariat erreichst du unter 07152 9904822. Die Schulkindbetreuung erreichst du unter 07152 9904825 oder mobil unter 0175 2414270.';
 if(/foerderverein|förderverein|mitglied|helfen|spende/.test(q))return 'Informationen und Termine des Fördervereins findest du im Bereich „Förderverein“ unter „Informationen“ sowie im Schulkalender.';
 return 'Dazu habe ich in den aktuell hinterlegten App-Informationen leider keine sichere Antwort. Bitte schau auf der offiziellen Schulhomepage nach: https://grundschule-hoefingen.de/ oder wende dich direkt an das Sekretariat (07152 9904822).';}
function assistantAdd(text,isUser=false){const el=document.createElement('div');el.className='assistant-message '+(isUser?'assistant-user':'assistant-bot');el.textContent=text;assistantChat.append(el);assistantChat.scrollTop=assistantChat.scrollHeight;if(!isUser)assistantLastAnswer=text}
function assistantAsk(question){const q=(question||'').trim();if(!q)return;assistantAdd(q,true);assistantInput.value='';assistantAdd(assistantReply(q));}
document.querySelector('#assistant-form')?.addEventListener('submit',e=>{e.preventDefault();assistantAsk(assistantInput.value)});
document.querySelectorAll('[data-assistant-question]').forEach(b=>b.addEventListener('click',()=>assistantAsk(b.dataset.assistantQuestion)));
document.querySelector('#assistant-clear')?.addEventListener('click',()=>{assistantChat.replaceChildren();assistantAdd('Der Chat ist leer. Was möchtest du wissen?')});
document.querySelector('#assistant-speak')?.addEventListener('click',()=>{if(!assistantLastAnswer||!('speechSynthesis'in window))return;window.speechSynthesis.cancel();window.speechSynthesis.speak(new SpeechSynthesisUtterance(assistantLastAnswer))});
const assistantMic=document.querySelector('#assistant-mic');
if(assistantMic){const SpeechRecognition=window.SpeechRecognition||window.webkitSpeechRecognition;if(!SpeechRecognition){assistantMic.disabled=true;assistantMic.title='Spracheingabe wird von diesem Browser nicht unterstützt'}else{assistantMic.addEventListener('click',()=>{const recognition=new SpeechRecognition();recognition.lang='de-DE';recognition.interimResults=false;recognition.maxAlternatives=1;assistantMic.textContent='⏺️';recognition.onresult=e=>{assistantInput.value=e.results[0][0].transcript;assistantInput.focus()};recognition.onerror=()=>{assistantMic.textContent='🎙️'};recognition.onend=()=>{assistantMic.textContent='🎙️'};recognition.start()})}}
\n/* Mehr-Bereich, Farbschema und App-Sprache */
const moreSection=document.querySelector('#more');
function closeMore(){if(moreSection)moreSection.hidden=true}
function openMore(){showHomeContent(false);closeNewsDetail(false);closeCalendar();closeInfoViews();moreSection.hidden=false;document.querySelectorAll('nav a').forEach(a=>a.classList.toggle('active',a.getAttribute('href')==='#more'));applyTranslations();requestAnimationFrame(()=>moreSection.scrollIntoView({behavior:'smooth',block:'start'}))}
document.querySelector('nav a[href="#more"]')?.addEventListener('click',e=>{e.preventDefault();openMore()});
document.querySelector('nav a[href="#"]')?.addEventListener('click',()=>closeMore());
document.querySelector('nav a[href="#news"]')?.addEventListener('click',()=>closeMore());
document.querySelector('nav a[href="#calendar"]')?.addEventListener('click',()=>closeMore());
document.querySelector('nav a[href="#infos"]')?.addEventListener('click',()=>closeMore());
const translations={
 de:{more:'Mehr',moreKicker:'WEITERE ANGEBOTE',moreTitle:'Mehr',schoolWebsite:'Schulhomepage',schoolWebsiteSub:'Zur offiziellen Website der Grundschule',imprint:'Impressum',imprintSub:'Anbieterkennzeichnung und Kontakt',settings:'Einstellungen',appearance:'Farbschema',appearanceSub:'Wie soll die App dargestellt werden?',system:'System',normal:'Normal',dark:'Dark',language:'Sprache',languageSub:'Sprache der App auswählen',translationNote:'Hinweis: Die Übersetzung erfolgt automatisiert und ungeprüft durch Google Übersetzer. Trotz größter Sorgfalt können Übersetzungsfehler oder inhaltliche Abweichungen auftreten. Maßgeblich ist im Zweifel die deutsche Originalfassung.',careKicker:'BETREUUNG & KONTAKT',careTitle:'Schulkindbetreuung',careLead:'Betreuung an der Grundschule Höfingen ist – je nach gebuchtem Baustein – morgens ab 07:00 Uhr und nachmittags bis 17:00 Uhr möglich.',careReliable:'Verlässliche Grundschule',careReliableText:'Betreuung vor Unterrichtsbeginn und nach dem Unterricht bis 13:30 Uhr. In dieser Zeit können die Kinder essen, spielen, malen oder die Lernzeit für Hausaufgaben nutzen. Die Eltern kontrollieren Richtigkeit und Vollständigkeit der Hausaufgaben.',paid:'Kostenpflichtig',careExtra:'Zusätzliche Früh- und Spätbetreuung',early:'Frühbetreuung',beforeClass:'bis Unterrichtsbeginn',between:'Zwischenzeiten',betweenText:'zwischen Unterricht und Nachmittagsveranstaltungen',late:'Spätbetreuung',afterClass:'freitags nach Unterrichtsende zusätzlich',careQuestions:'Fragen zu Buchung und Kosten?',careQuestionsText:'Die Buchbarkeit und die Kosten der einzelnen Betreuungsbausteine erfahren Sie direkt bei der Schulkindbetreuung.',phoneHours:'Telefonische Erreichbarkeit',monThu:'Montag–Donnerstag',fri:'Freitag',holidayCare:'Ferienbetreuung',holidayText:'Ferienzeiten, Betreuungstage und Schließtage stehen im jährlichen Ferienplan.',holidayPlan:'Ferienplan 2026',careSource:'Angaben laut offizieller Schulhomepage.',moreDetails:'Alle Details'},
 en:{more:'More',moreKicker:'MORE OPTIONS',moreTitle:'More',schoolWebsite:'School website',schoolWebsiteSub:'Visit the official primary school website',imprint:'Legal notice',imprintSub:'Publisher information and contact',settings:'Settings',appearance:'Colour scheme',appearanceSub:'Choose how the app looks',system:'System',normal:'Light',dark:'Dark',language:'Language',languageSub:'Choose the app language',translationNote:'Disclaimer: Translations are generated automatically by Google Translate and are not reviewed. Errors or differences in meaning may occur. In case of doubt, the German original version is authoritative.',careKicker:'CHILDCARE & CONTACT',careTitle:'After-school care',careLead:'Depending on the selected option, childcare is available from 7:00 am until 5:00 pm.',careReliable:'Regular primary school care',careReliableText:'Care before lessons and after school until 1:30 pm, Monday to Friday. Children can eat, play, draw or use the learning time for homework. Parents are responsible for checking homework.',paid:'Fee-based',careExtra:'Additional early and late care',early:'Early care',beforeClass:'until lessons begin',between:'Between lessons',betweenText:'between lessons and afternoon activities',late:'Late care',afterClass:'also after lessons on Fridays',careQuestions:'Questions about booking and fees?',careQuestionsText:'Please contact the childcare team directly for availability and fees.',phoneHours:'Telephone hours',monThu:'Monday–Thursday',fri:'Friday',holidayCare:'Holiday care',holidayText:'Holiday dates, care days and closure days are listed in the annual holiday plan.',holidayPlan:'Holiday plan 2026',careSource:'Information from the official school website.',moreDetails:'Full details'},
 tr:{more:'Daha fazla',moreKicker:'DİĞER SEÇENEKLER',moreTitle:'Daha fazla',schoolWebsite:'Okulun internet sitesi',schoolWebsiteSub:'İlkokulun resmî internet sitesini ziyaret edin',imprint:'Yasal bilgiler',imprintSub:'Yayıncı bilgileri ve iletişim',settings:'Ayarlar',appearance:'Renk teması',appearanceSub:'Uygulamanın görünümünü seçin',system:'Sistem',normal:'Açık',dark:'Koyu',language:'Dil',languageSub:'Uygulama dilini seçin',translationNote:'Yasal uyarı: Çeviriler Google Çeviri tarafından otomatik olarak yapılır ve kontrol edilmez. Çeviri hataları veya anlam farklılıkları olabilir. Şüphe durumunda Almanca orijinal metin esas alınmalıdır.',careKicker:'ÇOCUK BAKIMI VE İLETİŞİM',careTitle:'Okul sonrası bakım',careLead:'Seçilen bakım seçeneğine bağlı olarak sabah 07.00’den akşam 17.00’ye kadar bakım mümkündür.',careReliable:'Düzenli okul bakımı',careReliableText:'Derslerden önce ve okuldan sonra 13.30’a kadar, pazartesiden cumaya bakım sunulur. Çocuklar yemek yiyebilir, oynayabilir, resim yapabilir veya ödevleri için öğrenme saatinden yararlanabilir. Ödevlerin kontrolü velilere aittir.',paid:'Ücretlidir',careExtra:'Ek erken ve geç bakım',early:'Sabah bakımı',beforeClass:'dersler başlayana kadar',between:'Ders araları',betweenText:'dersler ile öğleden sonraki etkinlikler arasında',late:'Akşam bakımı',afterClass:'cuma günleri ders bitiminden sonra da',careQuestions:'Kayıt ve ücretler hakkında sorularınız mı var?',careQuestionsText:'Uygunluk ve ücret bilgileri için lütfen doğrudan okul bakım ekibiyle iletişime geçin.',phoneHours:'Telefonla ulaşılabilirlik',monThu:'Pazartesi–Perşembe',fri:'Cuma',holidayCare:'Tatil bakımı',holidayText:'Tatil tarihleri, bakım günleri ve kapalı günler yıllık tatil planında yer alır.',holidayPlan:'2026 tatil planı',careSource:'Bilgiler okulun resmî internet sitesinden alınmıştır.',moreDetails:'Tüm ayrıntılar'}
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
 if(logo){logo.src='./foerderverein-logo.svg';logo.alt='Förderverein Grundschule Höfingen';}
 document.querySelectorAll('[data-logo-choice]').forEach(b=>b.classList.toggle('active',b.dataset.logoChoice==='community'));
}
document.querySelectorAll('[data-logo-choice]').forEach(b=>b.addEventListener('click',()=>{localStorage.setItem('gs-logo',b.dataset.logoChoice);applyLogo()}));
function applyTheme(){
 const choice=localStorage.getItem('gs-theme')||'system';
 const dark=choice==='dark'||(choice==='system'&&window.matchMedia('(prefers-color-scheme: dark)').matches);
 document.documentElement.dataset.theme=dark?'dark':'light';
 document.querySelectorAll('[data-theme-choice]').forEach(b=>b.classList.toggle('active',b.dataset.themeChoice===choice));
}
document.querySelectorAll('[data-theme-choice]').forEach(b=>b.addEventListener('click',()=>{localStorage.setItem('gs-theme',b.dataset.themeChoice);applyTheme()}));
document.querySelectorAll('[data-language-choice]').forEach(b=>b.addEventListener('click',()=>{localStorage.setItem('gs-language',b.dataset.languageChoice);applyTranslations();document.querySelectorAll('[data-language-choice]').forEach(x=>x.classList.toggle('active',x.dataset.languageChoice===b.dataset.languageChoice))}));
window.matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change',()=>{if((localStorage.getItem('gs-theme')||'system')==='system')applyTheme()});
applyTheme();applyTranslations();applyLogo();
document.querySelectorAll('[data-language-choice]').forEach(b=>b.classList.toggle('active',b.dataset.languageChoice===(localStorage.getItem('gs-language')||'de')));

if('serviceWorker'in navigator)addEventListener('load',()=>navigator.serviceWorker.register('./sw.js?v=24',{updateViaCache:'none'}).catch(()=>{}));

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


/* Förderverein: Inhalte bei jedem App-Start aus WordPress laden */
async function loadFoerderverein(){
 const root=document.querySelector('#foerderverein .foerderverein-card');
 const status=document.querySelector('#fv-sync-status');
 if(!root)return;
 const cacheKey='gs-hoefingen-foerderverein-v1';
 const setStatus=t=>{if(status)status.textContent=t};
 try{
  const endpoint='https://grundschule-hoefingen.de/wp-json/wp/v2/pages?slug=foerderverein&_fields=content,title,link';
  const response=await fetch(endpoint,{cache:'no-store'});
  if(!response.ok)throw Error('HTTP '+response.status);
  const pages=await response.json();
  if(!Array.isArray(pages)||!pages[0]?.content?.rendered)throw Error('Fördervereinsseite nicht gefunden');
  const doc=new DOMParser().parseFromString(pages[0].content.rendered,'text/html');
  const content=doc.querySelector('.entry-content,.page-content,main,article')||doc.body;
  const paragraphs=[...content.querySelectorAll('p')].map(p=>p.textContent.replace(/\s+/g,' ').trim()).filter(Boolean);
  const headings=[...content.querySelectorAll('h2,h3,h4')];
  const activities=[];
  headings.forEach((h,i)=>{
   const title=h.textContent.replace(/\s+/g,' ').trim();
   if(!title||/förderverein|aktivitäten|schon mitglied|kontakt/i.test(title))return;
   let sibling=h.nextElementSibling;
   while(sibling&& !/^H[234]$/.test(sibling.tagName)){
    if(sibling.tagName==='P'&&sibling.textContent.trim()){
     activities.push({title,description:sibling.textContent.replace(/\s+/g,' ').trim()});break;
    }
    sibling=sibling.nextElementSibling;
   }
  });
  const logo=content.querySelector('img');
  const email=(content.innerText.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i)||[])[0]||'kontakt@foerderverein-hoefingen.de';
  const membershipUrl='https://grundschule-hoefingen.de/foerderverein-mitgliedsantrag/';
  let fee='12 €';
  try{
   const mr=await fetch('https://grundschule-hoefingen.de/wp-json/wp/v2/pages?slug=foerderverein-mitgliedsantrag&_fields=content',{cache:'no-store'});
   if(mr.ok){const mp=await mr.json();const txt=mp?.[0]?.content?.rendered||'';const match=txt.match(/(\d+[,.]?\d*)\s*€\s*(?:jährlich|pro\s*Jahr)|(?:jährlich|pro\s*Jahr)[^\d]{0,20}(\d+[,.]?\d*)\s*€/i);if(match)fee=(match[1]||match[2]).replace('.',',')+' €';}
  }catch(_){}
  const data={paragraphs:paragraphs.slice(0,3),activities,logo:logo?.getAttribute('src')||'',email,fee,updated:new Date().toISOString()};
  if(!data.paragraphs.length)throw Error('Seiteninhalt konnte nicht gelesen werden');
  localStorage.setItem(cacheKey,JSON.stringify(data));
  renderFoerderverein(data);
  setStatus('Aktuelle Inhalte von der Schulhomepage · zuletzt geladen: '+new Date(data.updated).toLocaleString('de-DE'));
 }catch(e){
  try{const cached=JSON.parse(localStorage.getItem(cacheKey)||'null');if(cached){renderFoerderverein(cached);setStatus('Gespeicherter Stand wird angezeigt · Aktualisierung derzeit nicht möglich');return;}}catch(_){}
  setStatus('Homepage-Inhalte konnten nicht aktualisiert werden. Bitte die Schulhomepage öffnen.');
 }
}
function renderFoerderverein(data){
 const root=document.querySelector('#foerderverein .foerderverein-card');if(!root)return;
 const brand=root.querySelector('.fv-brand');
 if(brand&&data.logo){const img=brand.querySelector('img');if(img)img.src=data.logo;}
 const oldIntro=root.querySelector('.fv-dynamic-intro');if(oldIntro)oldIntro.remove();
 const intro=document.createElement('div');intro.className='fv-dynamic-intro';
 (data.paragraphs||[]).forEach(t=>{const p=document.createElement('p');p.textContent=t;intro.append(p)});
 brand?.after(intro);
 const fee=root.querySelector('.fv-fee-panel span b');if(fee&&data.fee)fee.textContent=data.fee;
 const emailLink=root.querySelector('.fv-contact a');if(emailLink&&data.email){emailLink.href='mailto:'+data.email;emailLink.textContent=data.email;}
 const list=root.querySelector('.fv-activities-list');
 if(list&&data.activities?.length){list.replaceChildren();data.activities.forEach(a=>{const item=document.createElement('div'),b=document.createElement('b'),p=document.createElement('p');b.textContent=a.title;p.textContent=a.description;item.append(b,p);list.append(item)});}
}
loadFoerderverein();

/* Unterrichtszeiten, Betreuung und Formulare live aus WordPress laden */
const schoolPageSources=[
 
 {slug:'formulare',id:'formulare-info',key:'forms'}
];
function safeSchoolFragment(markup){
 const parsed=new DOMParser().parseFromString(markup,'text/html');
 const source=parsed.querySelector('.entry-content,.page-content,main,article')||parsed.body;
 const allowed=new Set(['H2','H3','H4','P','UL','OL','LI','A','STRONG','B','EM','BR','HR']);
 function cloneSafe(n){
  if(n.nodeType===Node.TEXT_NODE)return document.createTextNode(n.textContent);
  if(n.nodeType!==Node.ELEMENT_NODE)return document.createDocumentFragment();
  if(!allowed.has(n.tagName)){const f=document.createDocumentFragment();n.childNodes.forEach(c=>f.append(cloneSafe(c)));return f;}
  const e=document.createElement(n.tagName.toLowerCase());
  if(n.tagName==='A'){
   const href=n.getAttribute('href')||'';
   let valid=false;try{const u=new URL(href,'https://grundschule-hoefingen.de/');valid=u.hostname==='grundschule-hoefingen.de'&&u.protocol==='https:'}catch(_){}
   if(valid||/^(mailto:|tel:)/i.test(href)){e.href=href;if(valid){e.target='_blank';e.rel='noopener'}}
  }
  n.childNodes.forEach(c=>e.append(cloneSafe(c)));return e;
 }
 const f=document.createDocumentFragment();source.childNodes.forEach(n=>f.append(cloneSafe(n)));return f;
}
async function loadSchoolInfoPages(){
 await Promise.all(schoolPageSources.filter(src=>src.key!=='forms').map(async src=>{
  const card=document.querySelector('#'+src.id+' .info-card'),status=document.querySelector('#'+src.key+'-sync-status');if(!card)return;
  const cacheKey='gs-hoefingen-page-'+src.slug+'-v1',setStatus=t=>{if(status)status.textContent=t};
  try{
   const r=await fetch('https://grundschule-hoefingen.de/wp-json/wp/v2/pages?slug='+src.slug+'&_fields=content,title,link',{cache:'no-store'});
   if(!r.ok)throw Error('HTTP '+r.status);
   const pages=await r.json();if(!Array.isArray(pages)||!pages[0]?.content?.rendered)throw Error('Seite nicht gefunden');
   const markup=pages[0].content.rendered,doc=new DOMParser().parseFromString(markup,'text/html'),content=doc.querySelector('.entry-content,.page-content,main,article')||doc.body;
   if(!content.textContent.trim())throw Error('Kein Inhalt');
   localStorage.setItem(cacheKey,JSON.stringify({html:content.innerHTML,updated:new Date().toISOString()}));
   card.replaceChildren(safeSchoolFragment(content.innerHTML));
   setStatus('Aktuelle Inhalte von der Schulhomepage · zuletzt geladen: '+new Date().toLocaleString('de-DE'));
  }catch(e){
   try{const old=JSON.parse(localStorage.getItem(cacheKey)||'null');if(old?.html){card.replaceChildren(safeSchoolFragment(old.html));setStatus('Gespeicherter Stand · Aktualisierung derzeit nicht möglich');return}}catch(_){}
   setStatus('Homepage-Inhalte konnten nicht aktualisiert werden. Bitte die Schulhomepage öffnen.');
  }
 }));
}
loadSchoolInfoPages();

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
