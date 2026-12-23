import React,{useEffect,useRef} from 'react';

function flat(canvas){
  const ctx=canvas.getContext('2d',{alpha:false});
  function tile(img,i){ctx.drawImage(img,i%3*384,Math.floor(i/3)*360,384,360,0,0,384,360)}
  return {draw(a,b,i,j,k){ctx.globalAlpha=1;tile(a,i);ctx.globalAlpha=k;tile(b,j)},remove(){},dispose(){}};
}

// Pass an existing tall section as trackRef. No scroll interception or React updates per frame.
export default function BloodFlow3D({trackRef,ivOnly=false,base='/bloodflow/',className=''}){
  const host=useRef(null);
  useEffect(()=>{
    const el=host.current,track=trackRef.current;
    if(!el||!track)return;
    const policy=matchMedia('(prefers-reduced-motion: reduce)');
    let cleanup=()=>{};
    function setup(){
      cleanup();
      if(policy.matches||navigator.connection?.saveData)return;
      const canvas=document.createElement('canvas');
      canvas.width=384;canvas.height=360;
      canvas.style.cssText='width:100%;height:100%;display:block;visibility:hidden';
      el.append(canvas);
      let alive=true,visible=false,backend,loading=false,raf=0,prev=0,current,target=0,last=-1;
      const images=new Map(),pending=new Set(),failed=new Set();
      const start=ivOnly?290:0,end=ivOnly?386:469;
      function wake(){if(alive&&visible&&!document.hidden&&!raf)raf=requestAnimationFrame(step)}
      function fetchSheet(id){
        if(id<Math.floor(start/9)||id>Math.floor(end/9)||images.has(id)||pending.has(id)||failed.has(id)||pending.size>=3)return;
        pending.add(id);
        const img=new Image();img.decoding='async';
        img.onload=()=>{
          if(!alive)return;
          pending.delete(id);images.set(id,img);wake();
        };
        img.onerror=()=>{pending.delete(id);failed.add(id);wake()};
        img.src=base+id+'.webp';
      }
      function step(now){
        raf=0;
        if(!visible||document.hidden||!backend)return;
        const dt=Math.min(64,now-(prev||now-16));prev=now;
        current+=(target-current)*(1-Math.exp(-dt/80));
        if(Math.abs(current-target)<.025)current=target;
        const x=Math.floor(current),y=Math.min(end,x+1),a=Math.floor(x/9),b=Math.floor(y/9);
        for(const [n,img] of images)if(Math.abs(n-a)>1){backend.remove(img);images.delete(n)}
        fetchSheet(a);fetchSheet(b);
        if(images.has(a)){
          const ready=images.has(b);
          if(last!==current){
            backend.draw(images.get(a),images.get(b)||images.get(a),x%9,ready?y%9:x%9,current-x);
            canvas.style.visibility='visible';
            last=ready?current:-1;
          }
          fetchSheet(a+(target>=current?1:-1));
        }
        if(target!==current)wake();
      }
      function measure(){
        const rect=track.getBoundingClientRect();
        target=start+(end-start)*Math.max(0,Math.min(1,-rect.top/Math.max(1,rect.height-innerHeight)));
        if(current===undefined||!visible)current=target;
        wake();
      }
      async function init(){
        if(loading||backend)return;
        loading=true;
        try{
          const mobile=matchMedia('(max-width: 760px)').matches;
          const mod=mobile?null:await import('./gpu.js');
          if(!alive)return;
          const gl=mod&&canvas.getContext('webgl2',{powerPreference:'low-power'});
          backend=gl?mod.gpu(canvas,gl):flat(canvas);
        }catch{
          if(!alive)return;
          if(!canvas.getContext('2d'))return;
          backend=flat(canvas);
        }
        wake();
      }
      function lost(){canvas.style.visibility='hidden';visible=false}
      const observer=new IntersectionObserver(([entry])=>{
        visible=entry.isIntersecting;
        if(visible){measure();init()}else{prev=0;cancelAnimationFrame(raf);raf=0}
      },{rootMargin:'160px'});
      observer.observe(el);
      const size=new ResizeObserver(measure);size.observe(track);
      window.addEventListener('scroll',measure,{passive:true});
      window.addEventListener('resize',measure);
      document.addEventListener('visibilitychange',measure);
      canvas.addEventListener('webglcontextlost',lost);
      cleanup=()=>{
        alive=false;cancelAnimationFrame(raf);observer.disconnect();size.disconnect();
        window.removeEventListener('scroll',measure);window.removeEventListener('resize',measure);
        document.removeEventListener('visibilitychange',measure);
        canvas.removeEventListener('webglcontextlost',lost);backend?.dispose();images.clear();canvas.remove();
      };
    }
    setup();policy.addEventListener('change',setup);
    return ()=>{policy.removeEventListener('change',setup);cleanup()};
  },[base,trackRef,ivOnly]);
  return <div ref={host} className={className} aria-hidden="true" style={{width:'100%',aspectRatio:'384/360',pointerEvents:'none',background:'white url("'+base+(ivOnly?'iv.webp':'poster.webp')+'") center/contain no-repeat'}}/>;
}
