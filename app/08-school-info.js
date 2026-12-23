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

