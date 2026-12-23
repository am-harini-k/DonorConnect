import {Scene,Mesh,OrthographicCamera,ShaderMaterial,SphereGeometry,PlaneGeometry,TorusGeometry,MeshBasicMaterial,BoxGeometry,Color} from 'three';
const ease=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t)};
const vertexShader=`
 varying vec3 n;varying vec3 pos;varying vec3 model;
 uniform float pin;
 void main(){
   vec3 p=position;
   float w=max(0.,-p.y);
   p.x*=1.-pin*.69*w*w;p.y-=pin*.89*w*w*w;
   p.z=mix(p.z,.38*sign(p.z)*sqrt(max(0.,1.-dot(position.xy,position.xy))),pin);
   model=position;
   vec4 cam=modelViewMatrix*vec4(p,1.);
   pos=cam.xyz;
   n=normalMatrix*normal;
   gl_Position=projectionMatrix*cam;
 }`;
const fragmentShader=`
 varying vec3 n;varying vec3 pos;varying vec3 model;
 uniform float pin; uniform float haze;
 float hash(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
 float noise(vec3 p){
  vec3 i=floor(p), f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z);
 }
 float bell(float x){return exp(-x*x);}
 void main(){
   vec3 N=normalize(mix(normalize(n),normalize(cross(dFdx(pos),dFdy(pos))),pin));
   float grain=noise(model*68.)+.38*noise(model*138.);
   float strength=1.-smoothstep(.6,2.5,length(fwidth(model))*65.);
   N=normalize(N+vec3(dFdx(grain),dFdy(grain),0.)*.105*strength*(1.-pin));
   float rim=1.-clamp(N.z,0.,1.);
   float lit=dot(N,normalize(vec3(-.39,.76,.36)));
   float r=length(model.xy);
   float shade=.55+.21*lit-.36*exp(-r*r*3.)+.12*rim+.04*(grain-.65)*strength;
   vec3 c=vec3(.92,.009,.058)*shade+vec3(.11,.008,.003);
   c+=vec3(.1,.014,.022)*smoothstep(.35,.86,r);c.r-=.164*bell((r-.89)*8.);
   vec3 R=reflect(vec3(0.,0.,-1.),N);
   float fold=bell((r-.55)*6.4)*smoothstep(.1,.86,-model.y);
   c+=vec3(.53,.46,.44)*fold*(1.-pin);
   float gloss=bell((dot(R,normalize(vec3(-.57,.78,.27)))-.97)*9.);
   float strip=bell((R.y-.78-.31*R.x)*7.)*smoothstep(-.55,.22,R.z);
   float edge=pow(rim,2.2);
   c+=vec3(.45,.41,.4)*bell((r-.55)*15.)*pow(max(0.,-model.y*1.67),4.)*(1.-pin);
   c+=vec3(.85,.63,.59)*(.4*gloss+.35*strip+.22*bell((R.x-.79)*7.)*max(0.,R.y));
   c+=vec3(.57,.27,.28)*(edge+.24*max(0.,-lit)*smoothstep(.8,1.,r));
   c+=vec3(.105,.075,.075)*strength*(1.-pin)*(grain-.66)*(.36+fold+rim);
   c=mix(c,vec3(1.,.89,.89),smoothstep(.58,.98,rim)*.93);
   float fade=smoothstep(3.86,4.54,abs(pos.y)) + smoothstep(7.28,8.08,abs(pos.x));
   gl_FragColor=vec4(mix(c,vec3(1.),clamp(haze+fade,0.,1.)),1.);
 }`;
function disc(res){
 const g=new SphereGeometry(1,res,res/2);g.rotateX(Math.PI/2);
 const p=g.attributes.position;
 for(let i=0;i<p.count;i++){
   let a=p.getX(i)**2+p.getY(i)**2;
   p.setZ(i,p.getZ(i)*(.075+1.14*a-.66*a*a));
 }
 g.computeVertexNormals();return g;
}
export function createRuby(){
 const scene=new Scene(),camera=new OrthographicCamera(-16/3,16/3,5,-5,.1,60);
 camera.position.z=25;scene.background=new Color(0xffffff);
 const chamber=new Mesh(new PlaneGeometry(32/3,10),new ShaderMaterial({
 uniforms:{t:{value:0},lift:{value:0}},
 vertexShader:'varying vec2 v; void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`varying vec2 v;uniform float t,lift;
 float G(float x){return exp(-x*x);}
 void main(){
 vec2 p=(v-.5)*vec2(10.66667,10.);
 float y=p.y;
 float axis=.74*y+.47*sin(.86*y-.3)+.21;
 float w=3.46-.25*y+.16*sin(1.12*y);
 float q=(p.x-axis)/w;
 float m=y*.76+t*.24;
 float h=abs(q+.018*sin(4.*m+q)+.026*cos(m*2.));
 float sheet=1.-smoothstep(.89,1.025,h);
 float side=G((h-.83)*7.)+.36*G((h-.57)*10.);
 float l=.115+.05*sin(6.*q+2.*m)+.04*cos(12.*q+3.*m)+.04*cos(13.*q-m);
 vec3 c=vec3(1.,.995,.992)-vec3(.066,.92,.83)*(l+.135*side)*sheet;
 c-=vec3(.08,.26,.23)*(.49*G((h-.99)*65.)+.39*G((h-.88)*34.)+.22*G((h-.775+.036*sin(m*3.))*48.));
 c+=vec3(.28)*G((h-.94)*46.)+vec3(.19)*G((h-.825+.036*sin(m*3.))*92.);
 float fade=(1.-smoothstep(3.45,4.73,abs(y)))*(1.-smoothstep(3.62,4.86,abs(p.x)));
 gl_FragColor=vec4(mix(vec3(1.),c,fade*(1.-lift)),1.);
 }`}));
 chamber.position.z=-9;scene.add(chamber);
 const large=disc(192),small=disc(80);
 // x,y,depth,radius,tilt,azimuth,haze
 const specs=[
 [-.49,-.21,3.5,2.22,-.85,.65,0],
 [-2.76,-.48,.55,.84,-.86,1.05,.1],[-1.61,1.4,-.4,.77,-.65,.46,.15],
 [2.15,.85,1,.79,.77,-.49,.04],[1.7,-1.03,-.7,.79,1.01,-.82,.14],
 [.18,-2.78,.75,.82,-.75,.14,.08],[-2.03,-2.91,1.15,.98,1.24,.49,.015],
 [-3.49,-2.12,-.5,.54,.91,.69,.19],[-3.78,-3.77,.1,1.12,-.78,-.14,.05],
 [.73,2.23,-1.1,.45,1.22,.89,.19],[1.63,2.45,-.6,.54,.48,.44,.17],
 [3.49,2.14,-.3,.62,1.22,1.04,.19],[3.07,.11,-.5,.47,1.08,.5,.22],
 [3.59,3.51,-2,.51,.71,.15,.3],[1.63,3.84,-3,.51,.96,.34,.63],
 [-.86,-3.78,-1.2,.72,.54,-.24,.24],[2.68,1.41,0,.4,1.1,.27,.08],
 [-1.29,-1.8,-1.6,.66,.8,.17,.17]];
 const cells=specs.map((a,i)=>{
  const ob=new Mesh(i?small:large,new ShaderMaterial({vertexShader,fragmentShader,uniforms:{pin:{value:0},haze:{value:0}}}));
  scene.add(ob);return ob;
 });
 const cross=[0,1].map(i=>{
   const m=new Mesh(new BoxGeometry(i?.37:1.17,i?1.17:.37,.12),new MeshBasicMaterial({color:0xffffff}));
   scene.add(m);return m;
 });
 const rings=[.79,1.43,2.07].map(r=>{
   const ring=new Mesh(new TorusGeometry(r,.025,8,112),new MeshBasicMaterial({color:0xb91734}));
   ring.position.set(.59,-2.1,2);scene.add(ring);return ring;
 });
 function pose(s,time){
   rings.forEach((m,i)=>{
     const k=ease(75+i*2,85+i*2,s);
     m.scale.set(k,k*.235,k);m.visible=k>0;
   });
   const lift=ease(39,67,s),pin=ease(55,79,s);
   chamber.material.uniforms.t.value=time+s*.06;chamber.material.uniforms.lift.value=lift;
   cells.forEach((ob,i)=>{
     const [x,y,z,r,a,b,h]=specs[i];
     const phase=time*.51+i*2.17+.032*s;
     const travel=i?1.05*Math.sin(phase*.6)*.32+.034*s:0;
     ob.material.uniforms.haze.value=i?Math.min(1,h+.15*lift):0;
     ob.material.uniforms.pin.value=i?0:pin;
     ob.visible=!i||lift<.999;
     if(i){
       ob.position.set(x+travel*.68+lift*10,y+travel+lift*2,z);
       ob.rotation.set(a+.22*Math.sin(phase),.15*Math.cos(phase),b+.23*Math.sin(phase*.61),'ZXY');
       ob.scale.setScalar(r);
     }else{
       ob.position.set(x+(1.09*lift)+(.12*Math.sin(phase)-.77*Math.sin(lift*Math.PI))*(1-pin),y+.86*lift+.1*Math.sin(phase*.77)*(1-pin),z);
       ob.rotation.set((a+.09*Math.sin(phase))*(1-pin),.15*Math.sin(phase*.71)*(1-pin),(b+.09*Math.cos(phase))*(1-pin),'ZXY');
       ob.scale.setScalar(r-.8*lift);
     }
   });
   for(const m of cross){m.position.copy(cells[0].position);m.position.z+=.68;m.scale.setScalar(ease(68,78,s));m.visible=s>68;}
 }
 return {scene,camera,cells,chamber,pose,dispose(){scene.traverse(o=>{if(o.isMesh){o.material.dispose();if(!cells.includes(o))o.geometry.dispose()}});small.dispose();large.dispose()}};
}


