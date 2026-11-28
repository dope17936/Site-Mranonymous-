const Store={
 sess(){try{return JSON.parse(localStorage.nio_sess)}catch(e){return null}},
 H(t){const h={apikey:CFG.KEY,'Content-Type':'application/json'};if(t)h.Authorization='Bearer '+t;return h},
 async load(){
  if(CFG.LOCAL){const l=localStorage.nio_local;return l?JSON.parse(l):structuredClone(DEFAULT_DATA)}
  try{const r=await fetch(CFG.URL+'/rest/v1/site_data?id=eq.1&select=data',{headers:this.H(),cache:'no-store'});const j=await r.json();if(j[0]&&j[0].data)return j[0].data}catch(e){}
  return structuredClone(DEFAULT_DATA)},
 async save(D){
  if(CFG.LOCAL){localStorage.nio_local=JSON.stringify(D);return true}
  const t=await this.token();
  const r=await fetch(CFG.URL+'/rest/v1/site_data?on_conflict=id',{method:'POST',headers:{...this.H(t),Prefer:'resolution=merge-duplicates,return=representation'},body:JSON.stringify({id:1,data:D})});
  const j=await r.json().catch(()=>[]);return r.ok&&Array.isArray(j)&&j.length>0},
 async auth(body,type){
  const r=await fetch(CFG.URL+'/auth/v1/token?grant_type='+type,{method:'POST',headers:this.H(),body:JSON.stringify(body)});const j=await r.json();
  if(!j.access_token)throw new Error(j.error_description||j.msg||'Koneksyon echwe');
  localStorage.nio_sess=JSON.stringify({a:j.access_token,r:j.refresh_token,e:Date.now()+j.expires_in*1000-60000})},
 login(email,password){return this.auth({email,password},'password')},
 async token(){let s=this.sess();if(!s)throw new Error('pa konekte');if(Date.now()>s.e){await this.auth({refresh_token:s.r},'refresh_token');s=this.sess()}return s.a},
 logged(){return CFG.LOCAL||!!this.sess()},
 logout(){localStorage.removeItem('nio_sess')}
};
    
