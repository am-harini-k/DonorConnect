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
// Procedural glossy 3D blood-drop location pin (optionally with white hospital "+" cross).
function createDropPin(withCross=true,scale=1,opacity=1){
 const group=new T.Group();
 // Teardrop/location-pin silhouette pointing DOWN to the ripple center at y=0.
 const pinShape=new T.Shape();
 pinShape.moveTo(0,0);
 pinShape.bezierCurveTo(.10,.16,.44,.48,.44,.84);
 pinShape.bezierCurveTo(.44,1.12,.24,1.32,0,1.32);
 pinShape.bezierCurveTo(-.24,1.32,-.44,1.12,-.44,.84);
 pinShape.bezierCurveTo(-.44,.48,-.10,.16,0,0);
 const pinGeo=new T.ExtrudeGeometry(pinShape,{
  depth:.18,bevelEnabled:true,bevelThickness:.095,bevelSize:.075,bevelSegments:8,curveSegments:28
 });
 pinGeo.translate(0,-.52,-.09);
 const pinMat=paint(0xc40018,.14,{clearcoat:1,clearcoatRoughness:.08,transparent:true,opacity});
 const pinMesh=new T.Mesh(pinGeo,pinMat);
 pinMesh.scale.setScalar(scale);
 group.add(pinMesh);
 group.userData.parts=[pinMat];
 if(withCross){
  const crossShape=new T.Shape();
  const a=.072,b=.215;
  crossShape.moveTo(-a,-b);crossShape.lineTo(a,-b);crossShape.lineTo(a,-a);crossShape.lineTo(b,-a);
  crossShape.lineTo(b,a);crossShape.lineTo(a,a);crossShape.lineTo(a,b);crossShape.lineTo(-a,b);
  crossShape.lineTo(-a,a);crossShape.lineTo(-b,a);crossShape.lineTo(-b,-a);crossShape.lineTo(-a,-a);
  crossShape.closePath();
  const crossGeo=new T.ExtrudeGeometry(crossShape,{
   depth:.055,bevelEnabled:true,bevelThickness:.018,bevelSize:.014,bevelSegments:3
  });
  crossGeo.translate(0,0,-.0275);
  const crossMat=new T.MeshPhysicalMaterial({
   color:0xffffff,emissive:0xffe9ec,emissiveIntensity:.22,roughness:.18,clearcoat:.8,transparent:true,opacity
  });
  for(const z of [.19,-.19]){
   const cross=new T.Mesh(crossGeo,crossMat);
   cross.position.set(0,.33*scale,z*scale);
   cross.scale.setScalar(scale);
   group.add(cross);
  }
  group.userData.parts.push(crossMat);
 }
 return group;
}
function discovery(){
 const r=stage(12,6);light(r.scene);
 const g=new T.Group();r.scene.add(g);
 // spots[0] is the main drop-in impact pin; spots[1] & spots[2] emerge when the water wave reaches them.
 const spots=[[-.45,.15,.35],[2.35,.52,-.25],[-2.55,-.85,1.05]];
 const revealRanges=[[.245,.28],[.28,.335],[.305,.36]];
 const impact=spots[0];
 const markers=spots.map(([x,y,z],i)=>{
   const glow=new T.Group();g.add(glow);glow.position.set(x,y,z);
   const pin=createDropPin(true,i===0?.88:.64,1);
   pin.position.y=.18;
   glow.add(pin);
   const rings=[1,2,3].map(()=>mesh(new T.TorusGeometry(1,.015,6,80),new T.MeshBasicMaterial({color:0xd83248,transparent:true,opacity:.55}),glow));
   return {pin,rings,x,y,z,range:revealRanges[i]};
 });
 // Expanding stone-in-water impact rings radiating from spots[0].
 const impactWave=new T.Group();impactWave.position.set(impact[0],impact[1]-.22,impact[2]);g.add(impactWave);
 const waveRings=[0,1,2,3].map(()=>mesh(new T.TorusGeometry(1,.02,8,100),new T.MeshBasicMaterial({color:0xcf1c35,transparent:true,opacity:0,depthWrite:false}),impactWave));
 // Contour strands tinted soft rose-crimson so they read cleanly on pure white.
 const ridges=new T.Group();r.scene.add(ridges);
 const lines=new T.LineBasicMaterial({color:0xd86274,opacity:.42,transparent:true});
 const ridgeData=[];
 for(let i=0;i<26;i++){
   const pts=[];const base=[];
   for(let j=0;j<=108;j++){
     const x=j/10-5.5, z=i/10-1.3;
     const y=.84*z+.55*sin(x*1.35+z*.77)+.14*cos(x*3+z*2)-.09*x;
     const dist=Math.hypot(x-impact[0],z-impact[2]);
     pts.push(vec(x,y,z));base.push(y,dist);
   }
   const geo=new T.BufferGeometry().setFromPoints(pts);
   ridges.add(new T.Line(geo,lines));
   ridgeData.push({geo,base});
 }
 const update=sparks(1350,g,true);
 return {...r,step(t,p,m,small,s=.3){
   // Scroll-synced wave radius expanding outward from spots[0] after the pin drops (~s = 0.255).
   const waveP=ramp(.245,.385,s);
   const waveR=waveP*6.8;
   const waveAmp=Math.sin(Math.PI*clamp((s-.245)/.165))*.38;
   ridges.rotation.set(p*.22,p*.18,.025*sin(t*.45));
   ridges.position.y=.14*sin(t*.48)-p*.24;
   for(const {geo,base} of ridgeData){
     const pos=geo.attributes.position.array;
     for(let j=0,k=0;j<pos.length;j+=3,k+=2){
       const y0=base[k],dist=base[k+1];
       const band=Math.exp(-Math.pow((dist-waveR)/.85,2));
       pos[j+1]=y0+Math.sin((dist-waveR)*5.2)*waveAmp*band;
     }
     geo.attributes.position.needsUpdate=true;
   }
   g.rotation.y=p*.009+m.x*.009;
   // Expanding concentric stone-in-water rings on impact.
   waveRings.forEach((ring,j)=>{
     const k=clamp((waveP*1.28)-j*.17,0,1);
     const radius=.22+k*5.6;
     ring.scale.set(radius,radius*.38,.12);
     ring.rotation.x=-.12;
     ring.material.userData.reveal=Math.sin(Math.PI*k)*(k>0&&k<1?(.65-j*.1):0);
   });
   markers.forEach(({pin,rings,range},i)=>{
    const rev=ramp(range[0],range[1],s);
    // Slight overshoot bounce when each pin rises out of the ripple.
    const pop=rev<1?rev*(1+.22*Math.sin(rev*Math.PI)):1;
    const dropOffset=(1-rev)*(i===0?.75:-.55);
    pin.visible=rev>.02;
    pin.position.y=.22+dropOffset+.05*sin(t*1.85+i)+.015*p;
    pin.scale.setScalar(Math.max(.001,pop));
    pin.rotation.y=(1-rev)*(i===0?0:1.2)+.16*sin(t*.9+i*1.7)+m.x*.2;
    pin.userData.parts.forEach(mat=>{mat.userData.reveal=rev});
    rings.forEach((o,j)=>{
     const k=(t*.32+j/3+i*.2)%1;
     o.position.y=-.18;
     const ringScale=(.22+k*(i===0?1.35:1.05))*(.35+.65*rev);
     o.scale.set(ringScale,ringScale*.36,.1);
     o.material.userData.reveal=(1-k)*rev;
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
// True 3D glossy liquid teardrop (LatheGeometry) so it reads round from every angle.
function createBloodDrop(scale=1){
 const pts=[];
 for(let i=0;i<=28;i++){
  const t=i/28;
  // Bulbous bottom at y=-0.62, smooth tapered droplet tip at y=+0.82.
  const y=-.62+1.44*t;
  const r=Math.max(0.002,.44*Math.sin(Math.pow(t,.72)*Math.PI)*(1-.36*t*t));
  pts.push(new T.Vector2(r,y));
 }
 const geo=new T.LatheGeometry(pts,36);
 const mat=paint(0xb80014,.11,{metalness:.08,clearcoat:1,clearcoatRoughness:.05,transparent:true,opacity:1});
 const drop=new T.Mesh(geo,mat);
 drop.scale.setScalar(scale);
 drop.userData.parts=[mat];
 return drop;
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
 let feedLiquidGeo=null,feedTotalIdx=0;
 const feedMat=paint(0xb80016,.14,{metalness:.08,clearcoat:1,transparent:true,opacity:.96});
 for(const x of [-.54,.04]){
  const a=vec(...point(x,1,1)),path=[a,a.clone().add(vec(-.21,.41,.1)),a.clone().add(vec(-.58,1,.15)),a.clone().add(vec(-.86,2,.22))];
  tube(path,.106,glass);tube(path.slice(0,2),.158,glass);
  if(x===-.54){
   // Reversed curve (top opening -> pouch port) so setDrawRange pours blood DOWN into the bag.
   const downCurve=new T.CatmullRomCurve3([...path].reverse(),false);
   feedLiquidGeo=new T.TubeGeometry(downCurve,56,.068,12,false);
   feedTotalIdx=feedLiquidGeo.index?feedLiquidGeo.index.count:feedLiquidGeo.attributes.position.count;
   feedLiquidGeo.setDrawRange(0,0);
   const stream=mesh(feedLiquidGeo,feedMat,g);
   stream.renderOrder=3;
  }
 }
 const shadow=mesh(new T.PlaneGeometry(7.45,1.22),new T.ShaderMaterial({transparent:true,depthWrite:false,
  vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'varying vec2 v;void main(){vec2 d=(v-.5)*vec2(3.8,5.);gl_FragColor=vec4(.58,.014,.045,.32*exp(-dot(d,d)));}'}),r.scene);
 shadow.position.set(-1.36,-2.35,-4);
 const foam=Array.from({length:12},(_,i)=>mesh(new T.SphereGeometry(.018+.033*(i%4)/3,12,10),paint(0xdb0023,.18),g));
 return {...r,step(t,p,m,small,s=.9){
   g.position.set((small?-.32:-1.64)+p*.7,.15+p*.55,0);
   shadow.position.x=g.position.x+.25;g.rotation.set(.3+p*.18,-.19+p*.37+m.x*.07,.02+p*.105);
   // Crimson blood pours down through the pipe first (s: 0.72 -> 0.87), then fills the pouch.
   const pipeFill=ramp(.72,.87,s);
   if(feedLiquidGeo){
     // Align draw range to whole tube segment indices (12 radial segments * 6 indices per ring).
     const count=Math.floor(pipeFill*feedTotalIdx/6)*6;
     feedLiquidGeo.setDrawRange(0,count);
   }
   const pouchFill=ramp(.76,.99,s);
   const level=mix(-.62,.52,pouchFill);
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
 light(flight);
 flight.add(lead);
 // Morph targets for the travelling hero element:
 // Stage 1: biconcave RBC (`lead`) -> Stage 2: blood-drop "+" pin (`leadPin`) -> Stage 4: smooth blood drop (`leadDrop`).
 const leadPin=createDropPin(true,1.62,1);
 leadPin.visible=false;flight.add(leadPin);
 const leadDrop=createBloodDrop(1.18);
 leadDrop.visible=false;flight.add(leadDrop);
 // Lead geometry keeps its own lighting when the camera changes depth.
 lead.material.fragmentShader=lead.material.fragmentShader.replace('clamp(haze+fade','clamp(haze');
 const trail=sparks(520,flight,true);
 const dust=flight.children[flight.children.length-1];dust.material.sizeAttenuation=false;dust.material.size=1.8;dust.material.opacity=.78;
 const mouse={x:0,y:0},aim={x:0,y:0};
 const boxes=[];
 let w,h,compact,t=0,last=-1,raf=0,live=true,dirty=true,s=null,travel=0;
 const zooms=[[0,1],[.18,1.33],[.31,1],[.49,1.43],[.595,1],[.75,1.41],[.94,1],[1,.88]];
 function cameraFlight(u){
   const a=boxes[0],b=boxes[1],c=boxes[2],d=boxes[3];
   const xy=(box,x,y)=>[(box.x+x*box.w)/w,(box.y+y*box.h)/h];
   const home=xy(a,compact?.59:.66,.55),beacon=xy(b,compact?.48:.46,.42),contact=xy(c,.56,.49),port=xy(d,compact?.36:.26,.18);
   const size=Math.min(a.w*.152,a.h*.255),mid=compact?.64:.49;
   // Path: Hero (right) -> Center (morph RBC to single blood-drop "+" pin) -> Left (drop onto water ripples) -> Connection -> Bag.
   const [x,y,r,depth]=path([
     [0,...home,size,0],
     [.09,.54,mid+.02,size*1.04,1.2],
     [.15,.50,mid,size*.92,2.2],
     [.205,.50,mid-.01,size*.78,2.0],
     [.255,beacon[0],beacon[1]-.06,size*.46,.4],
     [.272,beacon[0],beacon[1],size*.34,-.2],
     [.385,beacon[0],beacon[1],size*.32,-.3],
     [.45,.47,mid-.09,size*.58,1.5],
     [.538,...contact,size*.112,-.1],
     [.615,...contact,size*.112,-.1],
     [.68,.47,mid-.08,size*.56,1.6],
     [.735,port[0]-.055,Math.max(.06,port[1]-.14),size*.30,.1],
     [.775,port[0]-.015,port[1]-.02,size*.20,-.4],
     [.815,port[0]+.025,port[1]+.09,size*.001,-.7],
     [1,.3,.6,0,-1]
   ],u);
   const focus=1-ramp(.08,.265,u);
   lens.position.set(.36*sin(u*tau*2)+mouse.x*.14,.22*cos(u*tau*3)+mouse.y*.13,12-1.25*sin(u*tau*2));
   lens.updateMatrixWorld();
   const scale=2*(lens.position.z-depth)*Math.tan(21*Math.PI/180)/h;
   const px=(x-.5)*w+focus*(mouse.x*24+sin(t*.56)*7),py=(.5-y)*h+focus*(mouse.y*18+cos(t*.59)*6);
   const fx=lens.position.x+px*scale,fy=lens.position.y+py*scale;
   // Stage morph weights:
   // - RBC fades out in the center (0.135 -> 0.195)
   // - Single blood-drop "+" pin emerges in the center (0.135 -> 0.195), moves left, lands,
   //   and hands off smoothly to the Stage 2 impact pin (0.255 -> 0.285)
   const cellW=1-ramp(.135,.195,u);
   const pinIn=ramp(.135,.195,u),pinOut=1-ramp(.25,.282,u);
   const pinW=pinIn*pinOut;
   const dropIn=ramp(.575,.64,u),dropOut=1-ramp(.765,.81,u);
   const dropW=dropIn*dropOut;
   lead.position.set(fx,fy,depth);
   lead.rotation.set(-.83+.43*sin(u*19)+.082*sin(t*.5),.21*sin(t*.36)+u*5.5,.63+u*6.1+.1*sin(t*.35),'ZXY');
   lead.scale.setScalar(Math.max(.000001,r*scale*Math.max(.001,cellW)));
   lead.visible=r>1&&cellW>.02;
   // Single blood-drop "+" location pin spins upright in center, then glides left & drops onto the surface.
   leadPin.position.set(fx,fy,depth);
   leadPin.rotation.set(.08*(1-pinIn)+.04*sin(t*.9),(1-pinIn)*Math.PI*1.1+.12*sin(t*.85)+mouse.x*.18,.03*sin(t*.7));
   leadPin.scale.setScalar(Math.max(.000001,r*scale*(.72+.28*pinIn)*Math.max(.01,pinW)));
   leadPin.visible=r>1&&pinW>.02;
   leadPin.userData.parts.forEach(mat=>{mat.opacity=pinW});
   // Round glossy 3D blood drop emerges from the Stage 3 network, arcs upright, and enters the top of the bag pipe.
   leadDrop.position.set(fx,fy,depth);
   leadDrop.rotation.set(.12*Math.sin(u*Math.PI*2),.22*Math.sin(t*.9)+mouse.x*.15,.16*Math.sin((u-.62)*8));
   leadDrop.scale.setScalar(Math.max(.000001,r*scale*(.78+.22*dropIn)*Math.max(.01,dropW)));
   leadDrop.visible=r>1&&dropW>.02;
   leadDrop.userData.parts.forEach(mat=>{mat.opacity=dropW});
   const spread=Math.max(0,Math.sin(Math.PI*clamp((u-.07)/.19)),Math.sin(Math.PI*clamp((u-.36)/.155)),Math.sin(Math.PI*clamp((u-.625)/.21)));
   trail((arr,j,i)=>{
     const k=i/520,angle=i*3.71+t*1.1,swirl=spread*Math.sqrt(k)*size*.6;
     arr[j]=fx+scale*((u<.32||u>.60?1:-1)*spread*k*size*1.23+cos(angle)*swirl);
     arr[j+1]=fy+scale*(sin(angle)*swirl+spread*k*size*.53);
     arr[j+2]=depth+sin(i*33)*k*spread;
   });
   dust.visible=spread>.03;dust.material.opacity=spread*.82;
   if(lead.visible||leadPin.visible||leadDrop.visible){renderer.setViewport(0,0,w,h);renderer.setScissorTest(false);renderer.clearDepth();renderer.render(flight,lens)}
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
   const captions=[1-ramp(.062,.15,s),ramp(.155,.235,s)*(1-ramp(.353,.43,s)),ramp(.491,.543,s)*(1-ramp(.624,.689,s)),ramp(.746,.818,s)];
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
     view.step(t,-p*.84,mouse,compact,s);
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
         mat.opacity=mat.userData.base*fade*(mat.userData.reveal??1);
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
