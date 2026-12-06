(() => {
 "use strict";
 const oldKey="dansou-yakin-run-v1", prefix=oldKey+":";
 function forRoster(roles,storage){
   const valid=s=>s?.v===1&&Object.hasOwn(roles,s.hero)&&s.p?.hp>0&&Number.isFinite(s.t)&&Number.isFinite(s.level)&&Number.isFinite(s.wave);
   function get(key){
     try{const s=JSON.parse(storage.getItem(key)||"null");return valid(s)?s:null;}catch{return null;}
   }
   function read(id=null){
     if(id!==null&&!Object.hasOwn(roles,id))return null;
     const legacy=get(oldKey);
     if(id!==null)return get(prefix+id)||(legacy?.hero===id?legacy:null);
     return Object.keys(roles).flatMap(hero=>{
       const x=get(prefix+hero)||(legacy?.hero===hero?legacy:null);return x?[x]:[];
     }).sort((a,b)=>(b.savedAt||0)-(a.savedAt||0))[0]||null;
   }
   function write(s){
     if(!valid(s))return false;
     try{
       storage.setItem(prefix+s.hero,JSON.stringify({...s,savedAt:Date.now()}));
       if(get(oldKey)?.hero===s.hero)storage.removeItem(oldKey);
       return true;
     }catch{return false;}
   }
   function remove(id){
     try{
       storage.removeItem(prefix+id);
       if(get(oldKey)?.hero===id)storage.removeItem(oldKey);
     }catch{}
   }
   return {read,write,remove};
 }
 window.CrewMatches={forRoster};
})();
