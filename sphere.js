'use strict';
(()=>{
// A curved optical field rendered on a unit sphere. No bitmaps or recorded animation.
const vertex=`#version 300 es
in vec2 point;
out vec2 uv;
void main(){uv=point;gl_Position=vec4(point,0,1);}`;
const fragment=`#version 300 es
precision highp float;
in vec2 uv;
out vec4 outColor;
uniform float time;
uniform float trail[18];
float echoAt(float u){
 float f=clamp(u,0.,.9999)*17.;
 int i=int(f);
 return mix(trail[i],trail[i+1],smoothstep(0.,1.,fract(f)))*(1.-u);
}
uniform vec4 sound;   // microphone, speaker, vocal body, high-frequency detail
uniform vec4 state;   // listening, speaking, awaiting a reply, muted
uniform vec4 touch;   // position and decaying interaction
uniform vec2 motion;  // sound phase, connecting
const float pi=3.14159265;
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
float sq(float x){return x*x;}
float hash(vec2 p){
 vec3 p3=fract(vec3(p.xyx)*vec3(.1031,.103, .0973));
 p3+=dot(p3,p3.yzx+33.33);
 return fract((p3.x+p3.y)*p3.z);
}
float noise(vec2 p){
 vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1)),f.x),f.y);
}
float mist(vec2 p){
 mat2 m=mat2(1.63,-1.31,1.31,1.63);
 float n=.56*noise(p); p=m*p+2.6;
 n+=.26*noise(p); p=m*p+1.3;
 n+=.12*noise(p)+.06*noise(m*p); return n;
}
float sparkle(vec2 p,float t){
 vec2 v=fract(p)-.5;float r=hash(floor(p));
 return smoothstep(.93,.998,r)*exp(-dot(v,v)*92.)*(.52+.48*sin(6.283*r*27.+t));
}
// A fan of filaments inside a translucent fold. Integrate along its apparent
// thickness. Suppress individual lines narrower than a screen pixel.
vec3 fold(float d,float w,float along,float drift,vec3 ink,vec3 edge,float halo){
 float s=d/max(.025,w);
 float f=smoothstep(-.012,.022,s)*(1.-smoothstep(.15,1.04,s));
 float phase=61.*s+sin(28.*s+.9*along)*.74+1.4*along;
 float fade=1.-smoothstep(1.,3.,fwidth(phase));
 float silk=(.5+.5*cos(phase))*fade;
 float v=.58+.42*sin(16.*s+.9*sin(4.*along+drift));
 float lace=pow(silk,6.);
 float strand=exp(-abs(d)*75.)+.35*exp(-abs(d)*24.);
 float trail=smoothstep(.86,1.,cos(along*4.5-2.*drift-8.*s+sin(s*16.)));
 return ink*(f*(.36+.2*v+lace*.54+.24*trail)+exp(-abs(d)*8.)*halo)+
 edge*(strand*(.47+.29*v+.37*trail)+f*(.15*lace+.06*v));
}
void main(){
 float mic=sound.x,voice=sound.y,body=sound.z,air=sound.w;
 float listen=state.x,answer=state.y,wait=state.z;
 float t=time+.7*motion.x;
 float energy=mic+voice,beat= .5+.5*sin(.91*time);
 vec2 p=uv*1.10;
 float radius=.963+.008*beat+.016*body+.012*mic;
 float angle=atan(p.y,p.x);
 radius+=.009*energy*sin(angle*4.+t*1.7)+.004*air*sin(angle*11.-t);
 p/=radius;
 float r=length(p);
 float aa=max(.001,fwidth(r));
 if(r>1.+aa){outColor=vec4(0);return;}
 float z=sqrt(max(0.,1.-r*r));
 vec3 n=vec3(p,z);
 vec2 h=p-touch.xy;
 float wave=sin(21.*length(h)-touch.w*9.)*touch.z*exp(-2.2*length(h));
 // Bend the strands behind the front surface and refract them at the rim.
 vec2 q=rot(-.22+.055*sin(.52*time)+.11*listen-.12*answer+.37*wait)*p;
 q*=1.+.26*sq(1.-z);
 q-=touch.xy*(.10*touch.z*z);
 q+=.14*wave*(h+.2);
 float drift=.25*t;
 float eddy=mist(1.95*q+vec2(.17*drift,-.24*drift));
 float veil=mist(3.*q+vec2(eddy+.22*drift,-drift*.29));
 q=rot((.34+.16*sin(.4*t))*(.53-r*r)+.2*(eddy-.5))*q;
 float x=q.x,y=q.y;
 float bend=(eddy-.5)*.24+(veil-.52)*.11+.10*mic*sin(4.5*x+3.*t);

 float heart=exp(-sq(x*1.83)-sq(y*1.65));
 float feather=smoothstep(.0,.63,abs(x));
 vec3 sea=mix(vec3(.005,.046,.09),vec3(.012,.19,.28),.55*eddy+.45*veil);
 vec3 col=sea*(.36+.65*z)+vec3(.006,.009,.048);
 col+=vec3(.005,.04,.16)*(.5+.5*q.x)*z;
 vec3 mint=vec3(.018,1.,.72),aqua=vec3(.048,.36,.91),ice=vec3(.62,1.,.91);
 vec3 gold=mix(vec3(1.,.30,.072),vec3(1.,.83,.26),.5+.5*x);
 vec3 sky=mix(vec3(.065,.14,.82),vec3(.025,.61,.92),.51+.46*sin(x*2.-.32*t));
 // Rear caustics in deeper water.
 float rear=y-.53+.21*cos(3.9*x+.5*t)-.54*x+bend;
 col+=fold(rear,.57,x*1.3,-drift,sky,ice,.13)*(.32+.31*veil);
 col+=fold(-y-.42-.32*sin(3.7*x-.51*t)+.35*x-bend,.5,x*2.,drift,aqua,mint,.14)*.53;
 col+=vec3(.014,.22,.11)*pow(max(0.,veil+.29*eddy),3.)*z;
 col+=ice*sparkle(q*28.+.09*t,1.5*t)*.78;
 // A joint and two sweeping, different wings. Their luminous spines part as
 // Markus speaks and draw together on the learner's reply.
 float notch=sqrt(sq(x+.08+.08*sin(.46*t))+.013);
 float mid=.74*notch-.34+.088*sin(3.*x-.65*t)+bend*.63;
 float foldA=y-mid-(.24+.095*sin(t*.4))*x+.13*sin(3.6*x-.4*t);
 float foldB=-y+mid-.1*x+.12*sin(2.7*x+.5*t)-.165;
 float echo=echoAt(clamp(mix(1.-abs(x),abs(x),answer),0.,1.));
 float tension=.115*voice-.076*mic+.044*body+echo*(.084*answer-.064*listen);
 foldA-=heart*(tension+.063*sin(t*.78));
 foldB-=heart*(tension+.03*cos(t*.62));
 float spread=.24+.29*feather+.1*sin(t*.7+x*3.)+.085*body;
 float under=exp(-sq((y-mid+.12)/.26));
 col*=1.-.72*under;
 vec3 tip=mix(ice,gold,smoothstep(-.4,.85,x)*(.42+.37*answer));
 col+=fold(foldA,spread,x*1.6,t*.55,mix(mint,aqua,smoothstep(-.3,.96,x)),tip,.17)*(1.12+.32*body);
 col+=fold(foldB,.28+.13*cos(x*4.7-.62*t)+.2*feather,x*1.65,-t*.47,mix(sky,mint,feather*.55),ice,.19)*(.84+.27*mic);
 float filament=y-mid+.09+.09*sin(4.6*x+.67*t)+.038*sin(x*7.-t);
 float streak=exp(-abs(filament)*42.)+.7*exp(-abs(filament)*165.);
 float center=.28+.38*sin(t*.71);
 float knot=exp(-sq((x-center)*5.));
 float heat=(.76+answer*.77+.5*voice)*(.11+.92*smoothstep(-.72,.05,x));
 col*=1.-.62*exp(-abs(filament)*8.)*smoothstep(-.6,.1,x);
 col+=(1.+echo*.49)*gold*heat*(1.12*streak+.6*exp(-abs(filament)*12.));
 col+=gold*(.72+answer)*knot*(.3*exp(-abs(filament)*5.)+1.6*streak);
 float fleck=exp(-abs(filament)*185.)*exp(-sq((x-center)*19.));
 col+=vec3(1.7,1.35,.61)*fleck;
 col+=vec3(1.,.43,.2)*exp(-abs(filament+.045+.045*sin(x*8.+t*.4))*165.)*heat*.72;
 col+=vec3(.45,.99,.96)*exp(-abs(foldA)*10.)*pow(.5+.5*sin(6.*x-1.6*t),6.)*(.31+air);
 col+=ice*(.5+air)*sparkle(q*54.-.25*t,t)*(.57+under*.7);
 col+=heart*mix(mint,gold,answer)*(.046+.36*voice+.15*mic+.045*beat);
 // Optical depth, internal reflection, edge light and a soft studio reflection.
 vec3 key=normalize(vec3(-.57,.82,.16));
 float side=dot(n,key);
 float fresnel=pow(1.-z,2.1);
 col*=.3+.68*z+.07*side;
 col+=mix(aqua,mint,.54+.4*sin(3.*angle+t*.55))*fresnel*(.69+.48*side);
 float light=dot(n,normalize(vec3(-.52,.83,.3)));
 float caustic=exp(-abs(z-.22-.057*sin(angle*4.-t*.52))*56.);
 col+=ice*(.026+.39*pow(abs(light),7.))*caustic;
 col+=vec3(.33,.86,.96)*pow(max(0.,light),90.)*.43;
 col+=vec3(.68,.95,1.)*pow(max(0.,dot(n,normalize(vec3(-.60,.67,.4)))),310.)*.84;
 col+=ice*(.8*pow(max(0.,side),10.)+.5*pow(max(0.,-side),8.))*exp(-abs(z-.31)*14.);
 col+=vec3(.37,.84,.83)*pow(max(0.,dot(n,normalize(vec3(-.46,.69,.52)))),20.)*.54;
 float sweep=pow(max(0.,cos(angle-2.*time)),7.);
 float rim=exp(-abs(1.-r)*112.);
 col+=rim*(vec3(.26,.64,.65)+ice*(.33+.36*sin(angle*3.+t*.42)));
 col+=mix(mint,gold,motion.y)*sweep*(wait+motion.y)*(.15*exp(-abs(r-.82)*9.)+rim*3.);
 col+=ice*max(0.,wave)*.36;
 col+=mix(mint,gold,answer)*(.69*echo)*exp(-abs(foldA)*33.);
 col=1.-exp(-col*1.47);
 col=mix(col,vec3(dot(col,vec3(.26,.58,.16)))*vec3(.82,.92,1.)*.61,state.w);
 col+=.032*(hash(gl_FragCoord.xy)-.5);
 float alpha=1.-smoothstep(1.-aa,1.+aa,r);
 outColor=vec4(col*alpha,alpha);
}`;
function renderer(canvas){
  const gl=canvas.getContext('webgl2',{alpha:true,antialias:false,premultipliedAlpha:true,depth:false,stencil:false,powerPreference:'low-power'});
  if(!gl)return null;
  const program=gl.createProgram();
  for(const [type,src] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){
    const shader=gl.createShader(type);
    gl.shaderSource(shader,src);gl.compileShader(shader);
    if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader));
    gl.attachShader(program,shader);gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
  const a=gl.getAttribLocation(program,'point');
  gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,2,gl.FLOAT,false,0,0);
  const at=k=>gl.getUniformLocation(program,k);
  const trail=at('trail[0]');
  const uniforms=['time','sound','state','touch','motion'].map(at);
  return (time,a,s,p,dial,spin)=>{
    gl.viewport(0,0,canvas.width,canvas.height);
    gl.uniform1f(uniforms[0],time);gl.uniform1fv(trail,historyBand);
    gl.uniform4fv(uniforms[1],a);gl.uniform4fv(uniforms[2],s);gl.uniform4fv(uniforms[3],p);
    gl.uniform2f(uniforms[4],spin,dial);gl.drawArrays(gl.TRIANGLES,0,3);
  };
}
// Keep the same two wings on devices that do not expose WebGL 2.
function silk(canvas){
  const g=canvas.getContext('2d',{alpha:true});
  if(!g)return ()=>{};
  return (time,a,s,p,dial,spin)=>{
    const t=time+spin*.7,r=canvas.width*(.437+.007*a[2]+.007*a[0]+.003*Math.sin(t));
    g.clearRect(0,0,canvas.width,canvas.height);
    g.save();g.translate(canvas.width/2,canvas.height/2);g.scale(r,r);
    const base=g.createRadialGradient(-.36,-.48,.06,0,0,1.04);
    ['#1b7785','#113958','#04132b','#0d3d53','#48a9b5'].forEach((v,i)=>base.addColorStop([0,.27,.68,.94,1][i],v));
    g.fillStyle=base;g.beginPath();g.arc(0,0,1,0,Math.PI*2);g.fill();g.clip();
    g.rotate(-.16+.1*Math.sin(t*.47)+.22*s[2]-.1*s[1]);
    g.globalCompositeOperation='lighter';
    function glow(x,y,r,color){
      const wash=g.createRadialGradient(x,y,0,x,y,r);wash.addColorStop(0,color);wash.addColorStop(1,'#00000000');
      g.fillStyle=wash;g.fillRect(x-r,y-r,r*2,r*2);
    }
    glow(-.58,-.715,.5,'#77c5ae');glow(-.58,-.715,.11,'#327c76');glow(.33,.51,.73,'#041938');
    const crest=.18+.047*Math.sin(t*.76)-a[1]*.135+a[0]*.05+.14*p[2]*p[1];
    const y0=.08+.15*Math.sin(.53*t)+.18*p[2]*p[0],y1=-.67+.12*Math.sin(.65*t);
    const wave=(v,kind)=>{
      const lower=kind===1,mid=kind===2;
      const apex=crest+(lower?.2:mid?.12:0)+v*(lower?.36:-.18);
      const end=lower?.36:y1;
      g.beginPath();g.moveTo(-1.06, y0+(lower?.24+v*.93:mid?.07:-v*.85));
      g.bezierCurveTo(-.61,y0-.21+v*.1,-.38,apex+.025,.018,apex);
      g.bezierCurveTo(.36,apex-.04-v*.24,.59,end+(lower?-.5:-.33)+v*.45,1.07,-.42+(lower?v*.63:-v*.51));
    };
    for(let k=0;k<3;k++){
      const ink=k===0?'#29ffe1':k===1?'#3992ff':'#ffb460';
      const glow=k===0?'#81ffea':k===1?'#44d6ed':'#ffcd79';
      wave(0,k);
      for(const [w,o] of [[.28,.032],[.17,.052],[.086,.072],[.042,.125],[.022,.19],[.007,.52]]){
        g.strokeStyle=glow;g.lineWidth=w;g.globalAlpha=o*(k===2?.75+s[1]*.33:1);g.stroke();
      }
      if(k===2)continue;
      for(let j=0;j<68;j++){
        const v=j/68;
        wave(v,k);g.strokeStyle=ink;g.lineWidth=j%5===0?.004:.012;
        g.globalAlpha=(j%5===0?.39:.065)*(1-v)*(.78+.18*Math.cos(23*v+t)+.24*a[2]);g.stroke();
      }
    }
    glow(.08,.26,.26,'#794421');glow(.02,.175,.42,'#0e4040');
    g.strokeStyle='#a1ffe9';g.globalAlpha=.52;g.lineWidth=.014;g.beginPath();g.arc(0,0,.997,0,Math.PI*2);g.stroke();
    g.restore();
  };
}
let canvas=document.getElementById('sphere'),draw=null,glReady=false;
const reduce=matchMedia('(prefers-reduced-motion: reduce)');
let phase='idle',still=false,raf=0,next=0,last=0,t=0,dial=0,spin=0,side=0,cost=0;
const audio=new Float32Array(4),raw=new Float32Array(4),state=new Float32Array(4),point=new Float32Array(4);
const target=new Float32Array(4);
const historyBand=new Float32Array(18);
let lastSample=0,peak=0;
let ceiling=840;
function size(){
  const m=Math.min(ceiling,Math.max(180,Math.round(canvas.clientWidth*Math.max(1.45,Math.min(2.4,devicePixelRatio||1)))));
  if(side!==m){canvas.width=canvas.height=m;side=m;}
}
function quiet(){return still||reduce.matches;}
function frame(now){
  raf=0;
  if(document.hidden)return;
  if(now<next&&!quiet()){raf=requestAnimationFrame(frame);return;}
  const elapsed=last?Math.min(110,now-last):33,dt=elapsed/1000;
  if(glReady&&last&&elapsed>75&&!quiet()&&ceiling>400){
    if(++cost>=8){ceiling=Math.round(ceiling*.76);cost=0;size();}
  }else cost=Math.max(0,cost-1);
  last=now;
  const idle=phase==='idle'||phase==='muted';
  next=now+1000/(idle&&point[2]<.04?21:40)-4;
  if(!quiet())t+=dt;
  if(phase==='speaking'||phase==='listening')window.MarkusLink?.levels?.(raw);
  else raw.fill(0);
  for(let i=0;i<4;i++){
    audio[i]=quiet()?0:audio[i]+(raw[i]-audio[i])*(1-Math.exp(-dt*(raw[i]>audio[i]?23:7)));
    state[i]=quiet()?target[i]:state[i]+(target[i]-state[i])*(1-Math.exp(-dt*5.2));
  }
  peak=Math.max(peak,audio[0],audio[1]);
  if(now-lastSample>=96){
    historyBand.copyWithin(1,0,17);
    historyBand[0]=peak;peak=0;lastSample=now;
  }
  spin+=dt*(audio[0]*1.4+audio[1]*2.2);
  dial+=((phase==='connecting'?1:0)-dial)*(quiet()?1:1-Math.exp(-dt*4));
  point[2]=quiet()?0:point[2]*Math.exp(-dt*1.95);point[3]+=dt;
  draw(t,audio,state,point,dial,spin);
  if(!quiet())raf=requestAnimationFrame(frame);
}
function resume(){
  if(!draw||document.hidden)return;
  if(raf)cancelAnimationFrame(raf);
  next=last=0;raf=requestAnimationFrame(frame);
}
function change(name,limited=false){
  if(name===phase&&limited===still)return;
  phase=name;still=limited;
  if(quiet()||['idle','muted','connecting'].includes(name)){historyBand.fill(0);peak=0;audio.fill(0);}
  if(!glReady)canvas.style.filter=phase==='muted'?'grayscale(.95) brightness(.66)':'';
  canvas.dataset.phase=phase;
  ['listening','speaking','waiting','muted'].forEach((name,i)=>target[i]=Number(phase===name));
  resume();
}
function boot(){
  try{draw=renderer(canvas);}catch(err){console.warn('Falke · WebGL',err.message);}
  glReady=!!draw;
  if(!draw){
    const plain=canvas.cloneNode(false);canvas.replaceWith(plain);canvas=plain;draw=silk(canvas);
  }
  canvas.dataset.render=glReady?'webgl':'canvas';
  canvas.dataset.phase=phase;
  if(glReady)canvas.addEventListener('webglcontextlost',event=>{
    event.preventDefault();cancelAnimationFrame(raf);raf=0;
    const plain=canvas.cloneNode(false);canvas.replaceWith(plain);canvas=plain;draw=silk(canvas);
    glReady=false;canvas.dataset.render='canvas';resume();
  },{once:true});
  const parent=canvas.parentElement;
  function pointAt(e){
    if(quiet())return;
    const rect=canvas.getBoundingClientRect();
    point[0]=((e.clientX-rect.left)/rect.width-.5)*2.22;
    point[1]=(.5-(e.clientY-rect.top)/rect.height)*2.22;
    point[2]=1;point[3]=0;
  }
  parent.addEventListener('pointerdown',pointAt);
  parent.addEventListener('pointermove',e=>{if(e.buttons===1)pointAt(e);});
  if(window.ResizeObserver)new ResizeObserver(()=>{size();resume();}).observe(parent);
  window.addEventListener('resize',()=>{size();resume();});
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden){cancelAnimationFrame(raf);raf=0;}else resume();
  });
  reduce.addEventListener?.('change',resume);
  size();resume();
}
window.FalkeOrb={change};
boot();
})();