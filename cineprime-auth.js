/* Sessão única do CinePrime: compartilhada pelas páginas hospedadas no mesmo domínio. */
(function(){
 'use strict';
 const STORAGE_KEY='sb-ajfqoixqewykognhzgls-auth-token';
 const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
 async function getSession(client,options){
  if(!client||!client.auth)return null;
  const opts=options||{},retries=Math.max(1,Number(opts.retries)||8),delay=Math.max(100,Number(opts.delayMs)||250);
  let lastError=null;
  for(let i=0;i<retries;i++){
   try{
    const result=await client.auth.getSession();
    if(result?.data?.session?.user)return result.data.session;
    if(result?.error)lastError=result.error;
    let raw=null;try{raw=localStorage.getItem(STORAGE_KEY)}catch(_){}
    if(raw){
     try{
      const parsed=JSON.parse(raw),saved=parsed?.currentSession||parsed?.session||parsed;
      if(saved?.access_token&&saved?.refresh_token){
       const restored=await client.auth.setSession({access_token:saved.access_token,refresh_token:saved.refresh_token});
       if(!restored.error&&restored.data?.session?.user)return restored.data.session;
       if(restored.error)lastError=restored.error;
      }
     }catch(error){lastError=error}
    }
   }catch(error){lastError=error}
   if(i+1<retries)await wait(delay);
  }
  if(lastError)console.warn('CinePrime: sessão compartilhada não recuperada.',lastError);
  return null;
 }
 window.CinePrimeAuth=Object.freeze({storageKey:STORAGE_KEY,getSession});
})();