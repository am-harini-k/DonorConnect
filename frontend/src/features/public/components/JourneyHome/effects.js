export function mountEffects(host){
 const short=matchMedia('(max-height: 564px)');const pref=matchMedia('(prefers-reduced-motion: reduce)');
 let clear=()=>{},epoch=0;
 async function setup(){
  clear();const id=++epoch;
  if(short.matches||pref.matches||navigator.connection?.saveData)return;
  try{
    const mod=await import('./world.js');
    if(id!==epoch)return;
    clear=mod.start(host);
  }catch(e){host.classList.remove('bfh-ready');console.warn('Using still artwork',e)}
 }
 setup();short.addEventListener("change",setup);pref.addEventListener('change',setup);return ()=>{epoch++;short.removeEventListener("change",setup);pref.removeEventListener('change',setup);clear()};
}
