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

