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
