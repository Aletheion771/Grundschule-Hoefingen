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
 for(const e of items){const row=document.createElement('div'),dateBox=document.createElement('div'),body=document.createElement('div'),num=document.createElement('b'),mon=document.createElement('small'),title=document.createElement('strong'),desc=document.createElement('p');row.className='agenda-item';if(e.category==='Ferien')row.classList.add('holiday-item');if(e.category==='Förderverein')row.classList.add('association-item');if(e.category==='Betreuung')row.classList.add('care-item');if(e.category==='Schließtag')row.classList.add('closed-item');dateBox.className='agenda-date';if(e.category==='Ferien')dateBox.classList.add('holiday-date');if(e.category==='Förderverein')dateBox.classList.add('association-date');num.textContent=e.start.getDate()+(dayKey(e.end)!==dayKey(e.start)?'–'+e.end.getDate():'');mon.textContent=months[e.start.getMonth()].slice(0,3);dateBox.append(num,mon);title.textContent=e.title;desc.textContent=e.start.toLocaleDateString('de-DE',{weekday:'long',day:'2-digit',month:'long'})+(dayKey(e.end)!==dayKey(e.start)?' – '+e.end.toLocaleDateString('de-DE',{day:'2-digit',month:'long'}):'');if(e.category){const cat=document.createElement('span');cat.className='event-category'+(e.category==='Ferien'?' holiday-category':e.category==='Förderverein'?' association-category':e.category==='Betreuung'?' care-category':'');cat.textContent=e.category;body.append(title,cat,desc)}else body.append(title,desc);const addWrap=document.createElement('div');addWrap.className='event-calendar-actions';const addBtn=document.createElement('button');addBtn.type='button';addBtn.className='add-calendar-button';addBtn.textContent='＋ Zum Kalender hinzufügen';addBtn.setAttribute('aria-expanded','false');const addOptions=document.createElement('div');addOptions.className='event-calendar-options';addOptions.hidden=true;const icsLink=document.createElement('button');icsLink.type='button';icsLink.textContent='Apple Kalender / Outlook';icsLink.addEventListener('click',()=>downloadEventIcs(e));const googleLink=document.createElement('a');googleLink.href=googleCalendarUrl(e);googleLink.target='_blank';googleLink.rel='noopener';googleLink.textContent='Google Kalender';addOptions.append(icsLink,googleLink);addBtn.addEventListener('click',()=>{const open=addOptions.hidden;addOptions.hidden=!open;addBtn.setAttribute('aria-expanded',String(open));addBtn.textContent=open?'− Kalenderoptionen schließen':'＋ Zum Kalender hinzufügen'});addWrap.append(addBtn,addOptions);body.append(addWrap);const doodle=document.createElement('span');doodle.className='agenda-doodle';doodle.setAttribute('aria-hidden','true');doodle.innerHTML=e.category==='Ferien'?'<svg viewBox="0 0 64 64"><path d="M32 5l2 9m15-3-5 8m14 7-10 2m9 15-10-2m-5 16-4-9m-17 9 3-10M6 43l10-4M5 25l10 3m1-16 6 8" fill="none" stroke="#141414" stroke-width="3.5" stroke-linecap="round"/><circle cx="32" cy="32" r="15" fill="#F1705A" stroke="#141414" stroke-width="3.5"/></svg>':e.category==='Förderverein'?'<svg viewBox="0 0 64 64"><path d="M32 54Q26 48 16 39Q6 28 15 18Q24 9 32 22Q41 9 50 18Q59 29 47 40Z" fill="#F1705A" stroke="#141414" stroke-width="3.5" stroke-linejoin="round"/></svg>':e.category==='Betreuung'?'<svg viewBox="0 0 64 64"><path d="M32 54Q26 48 16 39Q6 28 15 18Q24 9 32 22Q41 9 50 18Q59 29 47 40Z" fill="#B89CF1" stroke="#141414" stroke-width="3.5" stroke-linejoin="round"/></svg>':'<svg viewBox="0 0 64 64"><path d="M38 10Q40 7 44 8L44 43Q44 51 35 54Q26 57 25 49Q24 41 34 38Q38 37 40 39L40 20L56 16L56 36Q56 44 47 47Q39 49 38 43Z" fill="#F6F0E2" stroke="#141414" stroke-width="3.5" stroke-linejoin="round"/><path d="M39 21l16-4" stroke="#B89CF1" stroke-width="4" stroke-linecap="round"/></svg>';row.append(dateBox,body,doodle);row.append(favoriteButton({type:'event',id:dayKey(e.start)+'|'+dayKey(e.end)+'|'+e.title,title:e.title,subtitle:e.start.toLocaleDateString('de-DE',{day:'2-digit',month:'long',year:'numeric'})+(e.category?' · '+e.category:''),dateKey:dayKey(e.start)}));agenda.append(row)}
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
