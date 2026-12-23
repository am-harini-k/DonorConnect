import * as T from 'three';
import {createRuby} from './ruby';
const tau=Math.PI*2,{sin,cos,pow,abs}=Math;
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
const smooth=x=>clamp(x)**2*(3-2*clamp(x));
const vec=(...p)=>new T.Vector3(...p);
function stage(w,h){
 const camera=new T.OrthographicCamera(-w/2,w/2,h/2,-h/2,.1,80);
 camera.position.z=28;
 return {camera,scene:new T.Scene()};
}
function mesh(g,mat,parent){
 const m=new T.Mesh(g,mat);parent.add(m);return m;
}
function paint(c,roughness=.27,extra={}){
 return new T.MeshPhysicalMaterial({color:c,roughness,clearcoat:.4,...extra});
}
function light(scene){
 scene.add(new T.HemisphereLight(0xfffaff,0xefcbc6,1.72));
 for(const [x,y,z,i] of [[-4,6,4,2.1],[4,1,-3,3.2],[2,-5,2,.7]]){
 const l=new T.DirectionalLight(0xffffff,i);l.position.set(x,y,z);scene.add(l)}
}
function sparks(count,parent,red){
 const geo=new T.BufferGeometry();
 const arr=new Float32Array(count*3);
 geo.setAttribute('position',new T.BufferAttribute(arr,3));
 const p=new T.Points(geo,new T.PointsMaterial({size:red?2:1.4,map:null,color:red?0xe60015:0xffd2ab,transparent:true,opacity:.7,depthWrite:false,blending:red?T.NormalBlending:T.AdditiveBlending}));
 p.frustumCulled=false;parent.add(p);
 return fn=>{for(let i=0;i<count;i++)fn(arr,i*3,i);geo.attributes.position.needsUpdate=true};
}
function hero(){
 const r=createRuby();
 const {camera,cells,chamber}=r;
 chamber.scale.set(1.59,.93,1);
 // Position the front cell and satellites in independent depth planes.
 return {...r,step(t,p,m,small){
   r.pose(0,t*.76);
   camera.left=small?-6.4:-8;camera.right=small?6.4:8;
   camera.top=4.5;camera.bottom=-4.5;camera.updateProjectionMatrix();
   camera.position.set(-m.x*.62,0,25);camera.lookAt(0,0,0);
   const u=clamp(-p-.10,0,1);
   cells.forEach((o,i)=>{
    const travel=u*(i?1.1+((i*13)%5)*.2:2.65);
    if(!i){
     o.position.x=(small?1.10:2.32)-travel*1.34+m.x*.27;
     o.position.y=-.61-travel*.88+m.y*.22;
     o.position.z+=u*2;
     o.rotation.z-=u*.74;o.rotation.x+=u*.55;
     o.scale.multiplyScalar(1+.15*u);
    }else{
     o.position.x=(small?.94:2.17)+o.position.x*(small?1.24:1.37)-travel*1.2;
     o.position.y-=travel*.46;
     if(i===1){o.position.x+=.79;o.position.y-=.36}
     if(i===2)o.position.x+=.45;
     if(i===4)o.position.x+=.65;
     if(i===5)o.position.y-=.29;
     if(i===8)o.position.y+=.4;
     o.rotation.x+=.24*p;
     o.scale.multiplyScalar(1.04);
    }
   });
   chamber.position.x=1.35-u*1.37;chamber.position.y=-u*.7;
 }};
}
function discovery(){
 const r=stage(12,6);light(r.scene);
 const g=new T.Group();r.scene.add(g);
 const spots=[[-.978,1.87,-1.15],[2.18,.334,.7],[-1.435,-1.41,2]];
 const markers=spots.map(([x,y,z],i)=>{
   const glow=new T.Group();g.add(glow);glow.position.set(x,y,z);
   const ball=mesh(new T.SphereGeometry(.24,40,30),paint(0xbd0011,.12),glow);
   const rings=[1,2,3].map(()=>mesh(new T.TorusGeometry(1,.012,6,80),new T.MeshBasicMaterial({color:0xfff6f6,transparent:true}),glow));
   return {ball,rings};
 });
 // Moving contour strands above the pale terrain.
 const ridges=new T.Group();r.scene.add(ridges);
 const lines=new T.LineBasicMaterial({color:0xffffff,opacity:.55,transparent:true});
 for(let i=0;i<26;i++){
   const pts=[];
   for(let j=0;j<=108;j++){
     const x=j/10-5.5, z=i/10-1.3;
     pts.push(vec(x,.84*z+.55*sin(x*1.35+z*.77)+.14*cos(x*3+z*2)-.09*x,z));
   }
   ridges.add(new T.Line(new T.BufferGeometry().setFromPoints(pts),lines));
 }
 const update=sparks(1550,g,true);
 return {...r,step(t,p,m){
   ridges.rotation.set(p*.27,p*.22,.03*sin(t*.45));
   ridges.position.y=.19*sin(t*.48)-p*.34;
   g.rotation.y=p*.009+m.x*.009;
   markers.forEach(({ball,rings},i)=>{
    ball.position.y=.009+.012*sin(t*1.8+i)+.019*p;
    rings.forEach((o,j)=>{
     const k=(t*.31+j/3+i*.2)%1;o.position.y=-.18;o.scale.set(.21+k,.085+k*.27,.1);o.material.opacity=1-k;
    });
   });
   update((a,j,i)=>{
     const f=(i*.61803+t*.033+p*.12)%1,amp=sin(i*45.52);
     a[j]=-6+11*f;a[j+1]=sin(f*8+amp*.6+t*.22)*.45+.31*cos(f*18)+sin(15*i)*(.15+1.13*(1-f)**5)-.11;
     a[j+2]=cos(i*1.31)*2+f;
   });
 }};
}
function network(){
 const r=stage(13,6);
 const g=new T.Group();r.scene.add(g);
 const orbs=[-1,1].map(d=>{
   const globe=new T.Group();g.add(globe);globe.position.set(.64+2.25*d,.22+.41*d,0);
   const lines=new T.LineSegments(new T.WireframeGeometry(new T.IcosahedronGeometry(2.15,5)),new T.LineBasicMaterial({color:0xff5261,opacity:.15,transparent:true,blending:T.AdditiveBlending}));globe.add(lines);
   return globe;
 });
 const update=sparks(2450,g,false);
 return {...r,step(t,p,m){
   orbs.forEach((o,i)=>{o.rotation.set(.2*t+p,t*(i?-.11:.13)+m.x*.32+p*1.3,.16*t);o.scale.setScalar(.98+.03*sin(t*2+i))});
   g.rotation.y=-p*1.2;g.rotation.x=.19*p;
   update((a,j,i)=>{
     const q=t*.3+p*2+i*.731,s=sin(q),d=cos(i*17.3);
     a[j]=.64+(4.51+1.69*sin(i*4.42))*s;a[j+1]=s*(.42+2.3*d*cos(q))+.22+.108*sin(i*31+t);a[j+2]=sin(2*q)*2.1*sin(i*7.9);
   });
 }};
}
function bag(){
 const r=stage(12,6);light(r.scene);
 const g=new T.Group();r.scene.add(g);
 const W=72,H=72;
 // Rounded, seamed pouch with a puffy shell and a separately moving liquid surface.
 function point(u,v,d){
  const x=u*2.55*(1-.075*pow(abs(v),10))-.99*v;
  const y=2.18*v*(1-.08*pow(abs(u),12))+.26*u;
  const z=pow(clamp((1-u*u)*(1-v*v)),.52)*.83;
  const creases=(.028*sin(27*u+v*7)*pow(abs(v),4)+.029*cos(32*v+u*5)*pow(abs(u),4))*Math.min(1,z*4);
  return [x,y,d*(z+creases+.041)];
 }
 function panel(d,liquid){
   const geom=new T.PlaneGeometry(2,2,W,H);
   const mat=liquid?paint(0x9d0013,.19,{side:T.DoubleSide,metalness:.13,clearcoat:1}):paint(0xffdbdc,.21,{transparent:true,opacity:d===1?.145:.34,side:T.DoubleSide,depthWrite:false});
   if(liquid)mat.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 N=normal;
      vec3 L=reflect(vec3(0.,0.,-1.),N);
      float gleam=exp(-pow(abs(L.y-.42+.18*L.x)*16.,2.));
      float side=pow(abs(N.x),3.);
      float frost=exp(-pow(abs(L.x-.52)*18.,2.))*smoothstep(-.72,-.1,L.y);
      float light=exp(-pow(abs(L.x+.17)*3.,2.)-pow(abs(L.y+.64)*2.7,2.));
      outgoingLight=vec3(.19,.0007,.005)+vec3(.59,.003,.018)*light+vec3(.9,.1,.12)*side+
                    vec3(.92,.74,.69)*(.78*gleam+.25*frost);
      #include <opaque_fragment>
    `);
   };
   const o=mesh(geom,mat,g);o.renderOrder=liquid?1:d>0?4:0;o.frustumCulled=false;
   const pos=geom.attributes.position;
   const update=(level,t)=>{
    let j=0;
    for(let y=0;y<=H;y++)for(let x=0;x<=W;x++){
     const u=x/W*2-1,k=1-y/H;
     const v=liquid?-.936+k*(.936+level+(.087*sin(4*u+t*1.35)-.14*u+.024*sin(8*u-t))*k**4):k*2-1;
     const q=point(u*(liquid?.951:1),v,d);
     if(liquid)q[2]-=.19*Math.pow(k,14);
     pos.setXYZ(j++,...q);
    }
    pos.needsUpdate=true;geom.computeVertexNormals();
   };
   update(0,0);return update;
 }
 panel(-1,false);panel(1,false);const fill=panel(.95,true);
 function tube(points,width,material,closed=false){
   return mesh(new T.TubeGeometry(new T.CatmullRomCurve3(points,closed),Math.max(36,points.length),width,8,closed),material,g);
 }
 const glass=paint(0xffdbdc,.2,{transparent:true,opacity:.63,depthWrite:false});
 for(const f of [1,.962]){
  const rim=[];for(let i=0;i<216;i++){
   const a=tau*i/216,x=cos(a),y=sin(a);
   rim.push(vec(...point(f*Math.sign(x)*pow(abs(x),.23),f*Math.sign(y)*pow(abs(y),.23),1)));
  }
  tube(rim,f===1?.052:.027,glass,true);
 }
 for(const x of [-.54,.04]){
  const a=vec(...point(x,1,1)),path=[a,a.clone().add(vec(-.21,.41,.1)),a.clone().add(vec(-.58,1,.15)),a.clone().add(vec(-.86,2,.22))];
  tube(path,.106,glass);tube(path.slice(0,2),.158,glass);
 }
 const shadow=mesh(new T.PlaneGeometry(7.45,1.22),new T.ShaderMaterial({transparent:true,depthWrite:false,
  vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'varying vec2 v;void main(){vec2 d=(v-.5)*vec2(3.8,5.);gl_FragColor=vec4(.58,.014,.045,.32*exp(-dot(d,d)));}'}),r.scene);
 shadow.position.set(-1.36,-2.35,-4);
 const foam=Array.from({length:12},(_,i)=>mesh(new T.SphereGeometry(.018+.033*(i%4)/3,12,10),paint(0xdb0023,.18),g));
 return {...r,step(t,p,m,small){
   g.position.set((small?-.32:-1.64)+p*.7,.15+p*.55,0);
   shadow.position.x=g.position.x+.25;g.rotation.set(.3+p*.18,-.19+p*.37+m.x*.07,.02+p*.105);
   const level=clamp(-.10-p*1.04,-.63,.56);
   fill(level,t);
   foam.forEach((o,i)=>{const u=.57*sin(i*22.4);o.position.set(...point(u,level+.12+.16*(1+sin(i*2.54+t)),.68))});
 }};
}
// One scroll coordinate drives the camera, projected cell, backgrounds and copy.
const mix=(a,b,u)=>a+(b-a)*u;
const ramp=(a,b,x)=>smooth((x-a)/(b-a));
function path(keys,s){
 const n=keys.findIndex(row=>row[0]>s);
 if(n<1)return keys[keys.length-1].slice(1);
 const a=keys[n-1],b=keys[n],k=ramp(a[0],b[0],s);
 return a.slice(1).map((v,i)=>mix(v,b[i+1],k));
}
export function start(host){
 const track=host.querySelector('.bfh-track'),frame=host.querySelector('.bfh-window');
 const canvas=frame.querySelector('canvas'),rail=frame.querySelector('.bfh-rail');
 const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'low-power'});
 renderer.autoClear=false;renderer.setClearColor(0,0);
 const worlds=[hero(),discovery(),network(),bag()];
 const arts=[...frame.querySelectorAll('.bfh-art')],texts=[...frame.querySelectorAll('.bfh-text')],acts=[...frame.querySelectorAll(':scope>section')];
 const lead=worlds[0].cells[0];
 const flight=new T.Scene(),lens=new T.PerspectiveCamera(42,1,.01,200);
 flight.add(lead);
 // Lead geometry keeps its own lighting when the camera changes depth.
 lead.material.fragmentShader=lead.material.fragmentShader.replace('clamp(haze+fade','clamp(haze');
 const trail=sparks(520,flight,true);
 const dust=flight.children[1];dust.material.sizeAttenuation=false;dust.material.size=1.8;dust.material.opacity=.78;
 const mouse={x:0,y:0},aim={x:0,y:0};
 const boxes=[];
 let w,h,compact,t=0,last=-1,raf=0,live=true,dirty=true,s=null,travel=0;
 const zooms=[[0,1],[.18,1.33],[.31,1],[.49,1.43],[.595,1],[.75,1.41],[.94,1],[1,.88]];
 function cameraFlight(u){
   const a=boxes[0],b=boxes[1],c=boxes[2],d=boxes[3];
   const xy=(box,x,y)=>[(box.x+x*box.w)/w,(box.y+y*box.h)/h];
   const home=xy(a,compact?.59:.66,.55),beacon=xy(b,.42,.185),contact=xy(c,.56,.49),port=xy(d,compact?.36:.26,.18);
   const size=Math.min(a.w*.152,a.h*.255),mid=compact?.64:.49;
   const [x,y,r,depth]=path([
     [0,...home,size,0],[.083,home[0]-.026,home[1]+.05,size*1.18,1.3],
     [.17,.505,mid+.107,size*.92,2.6],[.271,...beacon,b.w*.023,-1.1],
     [.351,...beacon,b.w*.023,-1.1],[.438,.47,mid-.09,size*.65,1.7],
     [.538,...contact,size*.112,-.1],[.615,...contact,size*.112,-.1],
     [.702,.49,mid+.005,size*.69,2.2],[.79,...port,size*.125,-.7],
     [.858,port[0]+.04,port[1]+.16,size*.001,-.8],[1,.3,.6,0,-1]
   ],u);
   const focus=1-ramp(.08,.265,u);
   lens.position.set(.36*sin(u*tau*2)+mouse.x*.14,.22*cos(u*tau*3)+mouse.y*.13,12-1.25*sin(u*tau*2));
   lens.updateMatrixWorld();
   const scale=2*(lens.position.z-depth)*Math.tan(21*Math.PI/180)/h;
   const px=(x-.5)*w+focus*(mouse.x*24+sin(t*.56)*7),py=(.5-y)*h+focus*(mouse.y*18+cos(t*.59)*6);
   lead.position.set(lens.position.x+px*scale,lens.position.y+py*scale,depth);
   lead.rotation.set(-.83+.43*sin(u*19)+.082*sin(t*.5),.21*sin(t*.36)+u*5.5,.63+u*6.1+.1*sin(t*.35),'ZXY');
   lead.scale.setScalar(Math.max(.000001,r*scale));lead.visible=r>1;
   const spread=Math.max(0,Math.sin(Math.PI*clamp((u-.07)/.21)),Math.sin(Math.PI*clamp((u-.36)/.155)),Math.sin(Math.PI*clamp((u-.625)/.21)));
   trail((arr,j,i)=>{
     const k=i/520,angle=i*3.71+t*1.1,swirl=spread*Math.sqrt(k)*size*.6;
     arr[j]=lead.position.x+scale*((u<.32||u>.60?1:-1)*spread*k*size*1.23+cos(angle)*swirl);
     arr[j+1]=lead.position.y+scale*(sin(angle)*swirl+spread*k*size*.53);
     arr[j+2]=depth+sin(i*33)*k*spread;
   });
   dust.visible=spread>.03;dust.material.opacity=spread*.82;
   if(lead.visible){renderer.setViewport(0,0,w,h);renderer.setScissorTest(false);renderer.clearDepth();renderer.render(flight,lens)}
 }
 
 function render(){
   const dark=ramp(.399,.52,s)*(1-ramp(.64,.766,s));
   const z=path(zooms,s)[0];
   const tone='rgb('+Math.round(255-182*dark*dark)+','+Math.round(255-251*dark)+','+Math.round(255-250*dark)+')';
   frame.style.backgroundColor=tone;
   rail.style.color=dark>.68?'white':'#202a37';rail.style.setProperty('--progress',.028+s*.972);
   renderer.setScissorTest(false);renderer.clear();renderer.setScissorTest(true);
   const phases=[s/.24,(s-.316)/.17,(s-.579)/.15,(s-.87)/.16];
   const fades=[1-ramp(.082,.196,s),ramp(.169,.264,s)*(1-ramp(.367,.462,s)),ramp(.435,.535,s)*(1-ramp(.647,.733,s)),ramp(.7,.814,s)];
   const captions=[1-ramp(.062,.15,s),ramp(.204,.281,s)*(1-ramp(.353,.43,s)),ramp(.491,.543,s)*(1-ramp(.624,.689,s)),ramp(.746,.818,s)];
   worlds.forEach((view,i)=>{
     const box=boxes[i],p=phases[i],fade=fades[i],caption=captions[i],text=texts[i];
     acts[i].style.visibility=fade>.001||caption>.001?'visible':'hidden';
     text.inert=caption<.45;
     text.style.opacity=caption;
     text.style.pointerEvents=caption>.5?'auto':'none';
     const rise=(i?clamp(p,-1,1):p)*(compact?36:70);
     text.style.transform='translate3d(0,calc('+(compact?0:-50)+'% - '+rise+'px),0)';
     if(fade<.001)return;
     const dir=i%2?-1:1,dx=dir*p*w*.067,dy=-p*h*.115;
     const sc=z*(.78+.22*fade);
     const cx=box.x+box.w/2+dx,cy=box.y+box.h/2+dy;
     arts[i].style.transform='translate3d('+dx+'px,calc(-50% + '+dy+'px),0) scale('+sc+')';
     arts[i].style.opacity=fade;
     view.step(t,-p*.84,mouse,compact);
     if(!i){
       view.cells.slice(1).forEach((ob,j)=>{
         ob.position.x+=p*(.95+ob.position.z*.4);ob.position.y+=p*(1.24+.8*sin(j));
         ob.material.uniforms.haze.value+=1-fade;
       });
       view.chamber.material.uniforms.lift.value=1-fade;
     }else{
       view.camera.zoom=1+.075*p;
       view.camera.position.x=dir*p*.6;view.camera.position.y=p*.26;view.camera.updateProjectionMatrix();
       view.scene.traverse(o=>{
         if(!o.material)return;
         const mat=o.material;
         if(mat.userData.base===undefined){mat.userData.base=mat.opacity;mat.transparent=true}
         mat.opacity=mat.userData.base*fade;
       });
     }
     const bw=box.w*sc,bh=box.h*sc;
     renderer.setViewport(Math.round(cx-bw/2),Math.round(h-cy-bh/2),Math.ceil(bw),Math.ceil(bh));
     renderer.setScissor(0,0,w,h);renderer.clearDepth();renderer.render(view.scene,view.camera);
   });
   cameraFlight(s);
 }
 function measure(){
   w=frame.clientWidth;h=frame.clientHeight;compact=w<=760;
   travel=Math.max(1,track.offsetHeight-h);
   renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.5,Math.sqrt(2450000/(w*h))));renderer.setSize(w,h,false);
   lens.aspect=w/h;lens.updateProjectionMatrix();
   const rect=frame.getBoundingClientRect();
   arts.forEach((a,i)=>{
    a.style.transform='none';const b=a.getBoundingClientRect();
    boxes[i]={x:b.left-rect.left,y:b.top-rect.top-b.height/2,w:b.width,h:b.height};
   });
   scroll();
 }
 function tick(now){
   raf=0;if(!live||document.hidden)return;
   const b=track.getBoundingClientRect();
   if(b.bottom<=0||b.top>=innerHeight){last=-1;return}
   const next=clamp(((parseFloat(getComputedStyle(frame).top)||0)-b.top)/travel);
   if(s==null||last<0||Math.abs(s-next)>.34)s=next;
   if(!dirty&&Math.abs(s-next)<.00015&&now-last<32){wake();return}
   const dt=last<0?16:Math.min(80,now-last);last=now;t+=dt*.001;dirty=false;
   s+=(next-s)*(1-Math.exp(-dt/67));if(Math.abs(s-next)<.00015)s=next;
   mouse.x+=(aim.x-mouse.x)*.12;mouse.y+=(aim.y-mouse.y)*.12;
   render();wake();
 }
 function wake(){if(live&&!raf&&!document.hidden)raf=requestAnimationFrame(tick)}
 function scroll(){dirty=true;wake()}
 function move(e){aim.x=e.clientX/w-.5;aim.y=.5-e.clientY/h}
 function clear(){
   if(!live)return;live=false;cancelAnimationFrame(raf);
   host.classList.remove('bfh-ready');acts.forEach(a=>a.style.removeProperty('visibility'));
   texts.forEach(e=>{e.inert=false;e.removeAttribute('style')});arts.forEach(e=>e.removeAttribute('style'));
   frame.removeAttribute('style');window.removeEventListener('pointermove',move);window.removeEventListener('scroll',scroll);
   window.removeEventListener('resize',measure);document.removeEventListener('visibilitychange',scroll);
   canvas.removeEventListener('webglcontextlost',clear);
   [...worlds.map(o=>o.scene),flight].forEach(scene=>scene.traverse(o=>{o.geometry?.dispose();o.material?.dispose()}));renderer.dispose();
 }
 host.classList.add('bfh-ready');measure();
 canvas.addEventListener('webglcontextlost',clear);window.addEventListener('pointermove',move,{passive:true});window.addEventListener('scroll',scroll,{passive:true});
 window.addEventListener('resize',measure);document.addEventListener('visibilitychange',scroll);
 return clear;
}
