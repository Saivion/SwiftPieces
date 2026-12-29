// @ts-nocheck: framework-free module, kept byte-for-byte in step with Pro lib/brand/foundation-light-core.js.
/*
 * Foundation Light's engine: the locked look (colour schedule, shader) and the code that draws it.
 * `engine()` and `workerMain()` reference nothing outside themselves, so the page runs `engine()` and also starts
 * its worker from their own source text (foundation-light.js: a blob worker, no extra download). Keep them
 * self-contained: no imports or outer variables inside (foundation-light-core.test.ts checks).
 * Source of truth for the look: /mnt/project-files/foundation-shader/.
 */
export function engine(){
const LOCKED = { moment: 9.3, speed: 0.15, relief: 0.5, accent: 0.8, film: 0.35, grain: 0.035, scale: 0.75 };
const FALLBACK = "radial-gradient(120% 90% at 30% 20%, #ffc1d6 0%, transparent 55%), radial-gradient(90% 80% at 80% 70%, #ff0000 0%, transparent 60%), radial-gradient(70% 60% at 20% 90%, #ffc1d6 0%, transparent 60%), linear-gradient(135deg, #ff0000, #4a0a08)";

// Colour schedule: 11 beats sampled from the inspo clip, mapped onto the Pro badge foil by hue family.
const HOME=[[.5,.1],[.12,.3],[.88,.27],[.5,.52],[.18,.72],[.84,.68],[.5,.95]];
const RAD=[[.3,1.2],[.29,.8],[.28,1],[.36,1],[.3,1],[.29,.85],[.33,1.3]];
const K=[
 [0,0.04,["#7633c9", "#d4b5e9", "#b3a9ea", "#e79fd4", "#bcd3a2", "#efbdbd", "#67214a"]],
 [0.8,0.08,["#7d4199", "#8e4e67", "#eb93a1", "#e0a7ad", "#dfbb6b", "#dc88b1", "#3d0718"]],
 [1.4,0.15,["#3b17ac", "#4d1027", "#3c17bf", "#ce7bca", "#5e1f44", "#723bdb", "#430a31"]],
 [1.7,0.1,["#d3f48a", "#43145f", "#c6fa8c", "#5f1e59", "#91faec", "#3c1769", "#b0ddd3"]],
 [3.1,0.02,["#baa5e8", "#daeff3", "#f59dbb", "#e493db", "#eec69e", "#c4f6ee", "#e8a1f4"]],
 [4.2,0.03,["#e49cf4", "#dc987a", "#fbf7a0", "#f397b9", "#e69eda", "#dc79e2", "#ec90c7"]],
 [5.4,0.4,["#ed71ae", "#38071a", "#792997", "#380718", "#421165", "#3a0719", "#5d1418"]],
 [6.4,0.04,["#b4f494", "#a1bf89", "#e9e0b1", "#4b7ae5", "#d9e5fa", "#4a4ebe", "#86fff2"]],
 [8.1,7,["#2d0000", "#2d0000", "#2d0000", "#2d0000", "#2d0000", "#2d0000", "#2d0000"]],
 [8.6,0.15,["#b4e28d", "#2f0005", "#7a9eb4", "#2f0030", "#3f9ef7", "#2d003e", "#a7d3ef"]],
 [9.3,0.03,["#ebafd7", "#cac780", "#edacbe", "#e7cdcd", "#ed92b0", "#94ccee", "#eca388"]],
 [10,0.04,["#7633c9", "#d4b5e9", "#b3a9ea", "#e79fd4", "#bcd3a2", "#efbdbd", "#67214a"]]
];
const hx=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255);
const lin=c=>c<=.04045?c/12.92:((c+.055)/1.055)**2.4;
const toLab=([r,g,b])=>{r=lin(r);g=lin(g);b=lin(b);const l=Math.cbrt(.4122214708*r+.5363325363*g+.0514459929*b),m=Math.cbrt(.2119034982*r+.6806995451*g+.1073969566*b),s=Math.cbrt(.0883024619*r+.2817188376*g+.6299787005*b);return[.2104542553*l+.793617785*m-.0040720468*s,1.9779984951*l-2.428592205*m+.4505937099*s,.0259040371*l+.7827717662*m-.808675766*s]};
const fromLab=([L,a,b])=>{const l=(L+.3963377774*a+.2158037573*b)**3,m=(L-.1055613458*a-.0638541728*b)**3,s=(L-.0894841775*a-1.291485548*b)**3;return[4.0767416621*l-3.3077115913*m+.2309699292*s,-1.2684380046*l+2.6097574011*m-.3413193965*s,-.0041960863*l-.7034186147*m+1.707614701*s].map(v=>Math.max(0,v))};
const inG=c=>{const r=fromLabRaw(c);return r.every(v=>v>=-.001&&v<=1.001)};
const fromLabRaw=([L,a,b])=>{const l=(L+.3963377774*a+.2158037573*b)**3,m=(L-.1055613458*a-.0638541728*b)**3,s=(L-.0894841775*a-1.291485548*b)**3;return[4.0767416621*l-3.3077115913*m+.2309699292*s,-1.2684380046*l+2.6097574011*m-.3413193965*s,-.0041960863*l-.7034186147*m+1.707614701*s]};
const vib=1.25;
const cache={};const boost=h=>{const c=toLab(hx(h));if(h==='#2d0000')return c;let k=vib,L=c[0]+(vib-1)*.02,o=[L,c[1]*k,c[2]*k];while(!inG(o)&&k>1){k-=.02;o=[L,c[1]*k,c[2]*k]}return o};
// (round-9 RAMP kept for reference)
const RAMP={cool:['#1c0405','#4a0a08','#ff0000','#ffc1d6','#fff1f5'],warm:['#1c0405','#4a0a08','#ff0000','#ff0000','#ffc1d6','#fff1f5']};
// One red: violets, oranges and reds all land on the site accent #ff0000 (Saivion, 2026-12-16), with blush and pearl as the light and wine in the shadows.
const BF=[[20,'#ffc1d6'],[70,'#ff0000'],[150,'#ff0000'],[220,'#ffc1d6'],[280,'#ff0000'],[330,'#8a0f20'],[360,'#ffc1d6']];
const mix3=(a,b,t)=>[0,1,2].map(j=>a[j]*(1-t)+b[j]*t);
const mapBadge=(h,j)=>{if(h==='#2d0000')return toLab(hx('#1c0405'));const c=toLab(hx(h));const hue=(Math.atan2(c[2],c[1])*180/Math.PI+360)%360;const ch=Math.hypot(c[1],c[2]);
 let t=toLab(hx(BF.find(x=>hue<x[0])[1]));
 // Cyan and pale sky blue become blush #ffc1d6 (Saivion, 2026-12-16): the light is red, blush, pearl and wine only.
 if(hue>=150&&(hue<220||(hue<260&&c[0]>.78)))t=toLab(hx('#ffc1d6'));
 if(ch<.05)t=toLab(hx(c[0]>.85?'#fff1f5':'#ffc1d6'));
 const wine=toLab(hx('#4a0a08')),base=toLab(hx('#1c0405'));
 if(c[0]<.5)t=mix3(t,wine,Math.min(1,(.5-c[0])/.2));if(c[0]<.32)t=mix3(wine,base,Math.min(1,(.32-c[0])/.1));
 // Chrome red (2026-12-17): light fields lean to the accent so red leads; every third field keeps more blush for the highlights.
 const lt=Math.min(1,Math.max(0,(t[0]-.6)/.3));t=mix3(t,toLab(hx('#ff0000')),LOCKED.accent*lt*(j%3===2?.35:1));
 return t};
const boostL=(c,h)=>{if(h==='#2d0000')return c;let k=vib,L=c[0]+(vib-1)*.02,o=[L,c[1]*k,c[2]*k];while(!inG(o)&&k>1){k-=.02;o=[L,c[1]*k,c[2]*k]}return o};




const lab=(h,j)=>cache[h+j]||(cache[h+j]=boostL(mapBadge(h,j),'#2d0000'));
const palLab=[lab('#2d0000',0)];
const steady=true;
// Steady also drops the clip's blackout beats (5.4, 8.1, 8.6 s: most fields near black), not only the
// base weight, so a moving surface never sinks to near black (Saivion, 2026-12-15: "it gets extremely
// dark"). The still moment (9.3 s) is a keyframe itself, so stills paint exactly as before.
if(steady){for(let i=K.length-2;i>0;i--)if(K[i][2].filter(h=>toLab(hx(h))[0]<.45).length>2)K.splice(i,1)}
const N=K.length-1;
function kv(i){const w=((i%N)+N)%N,cyc=Math.floor(i/N);const k=K[w];return{t:k[0]+cyc*10,k}}
function cr(p0,p1,p2,p3,t0,t1,t2,t3,u){const dt=t2-t1,m1=(p2-p0)/(t2-t0)*dt,m2=(p3-p1)/(t3-t1)*dt,u2=u*u,u3=u2*u;return(2*u3-3*u2+1)*p1+(u3-2*u2+u)*m1+(-2*u3+3*u2)*p2+(u3-u2)*m2}
function state(t){
 t=((t%10)+10)%10;let i=0;while(i<N-1&&K[i+1][0]<=t)i++;
 const q=[kv(i-1),kv(i),kv(i+1),kv(i+2)];const T=q.map(x=>x.t);const u=(t-T[1])/(T[2]-T[1]);
 const f=(get)=>cr(get(q[0].k),get(q[1].k),get(q[2].k),get(q[3].k),T[0],T[1],T[2],T[3],u);
 let bw=Math.exp(f(k=>Math.log(k[1])));if(steady)bw=Math.min(bw,.6);
 const C=[],P3=[],R=[],ph=t/10*Math.PI*2;
 for(let j=0;j<7;j++){
  for(let c=0;c<3;c++)C.push(f(k=>lab(k[2][j],j)[c]));
  const w=Math.max(.05,f(k=>k[3]?k[3][j]:1));
  const h=HOME[j];P3.push(h[0]+.06*Math.sin(ph+j*1.7)+.025*Math.cos(ph*2+j),h[1]+.05*Math.cos(ph+j*2.3),w);
  const br=1+.1*Math.sin(ph+j*.9);R.push(RAD[j][0]*br,RAD[j][1]);
 }
 return{C,P:P3,R,bw,base:palLab[0],ph:t/10};
}

const VS=`#version 300 es
in vec2 a;void main(){gl_Position=vec4(a,0,1);}`;
const HEAD=`#version 300 es
precision highp float;
uniform vec2 uRes,uSeed;uniform float uRelief;uniform float uPh,uFrame,uBW,uGrain;uniform vec3 uC[7],uP[7],uBase;uniform vec2 uR[7];uniform float uFilm;
out vec4 o;
const float TAU=6.2831853;
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+1.),f.x),f.y);}
float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*vn(p);p=p*2.03+17.1;a*=.5;}return s;}
vec2 circ(float r,float k){float a=TAU*uPh*k;return vec2(cos(a),sin(a))*r;}
float mn(){return max(min(uRes.x,uRes.y),max(uRes.x,uRes.y)*.45);}
vec2 sp(vec2 fc){return (fc-.5*uRes)/mn();}
vec2 fpos(int i){vec2 u=uP[i].xy;return (vec2(u.x,1.-u.y)-.5)*uRes/mn();}
vec3 blendS(vec2 p,float rs){vec3 acc=uBase*uBW;float ws=uBW;for(int i=0;i<7;i++){vec2 d=p-fpos(i);d.y/=uR[i].y;float r=uR[i].x*rs;float w=uP[i].z*exp(-dot(d,d)/(r*r));acc+=uC[i]*w;ws+=w;}return acc/ws;}
vec3 blend(vec2 p){return blendS(p,1.);}
vec3 lin(vec3 c){float l_=c.x+.3963377774*c.y+.2158037573*c.z,m_=c.x-.1055613458*c.y-.0638541728*c.z,s_=c.x-.0894841775*c.y-1.291485548*c.z;float l=l_*l_*l_,m=m_*m_*m_,s=s_*s_*s_;return clamp(vec3(4.0767416621*l-3.3077115913*m+.2309699292*s,-1.2684380046*l+2.6097574011*m-.3413193965*s,-.0041960863*l-.7034186147*m+1.707614701*s),0.,1.);}
vec3 srgb(vec3 l){return pow(l,vec3(1./2.2));}
float b4(vec2 p){ivec2 i=ivec2(mod(floor(p),4.));int m[16]=int[16](0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5);return (float(m[i.y*4+i.x])+.5)/16.;}
vec2 warp(vec2 p,float s){vec2 c=circ(.6,1.);return p+s*(vec2(fbm(p*.7+c+3.1),fbm(p*.7-c.yx+8.4))-.5)*2.;}
vec3 fin(vec3 c){c=srgb(c);vec2 fc=gl_FragCoord.xy;c+=(h21(fc+fract(uFrame*.6180339)*913.)-.5)*uGrain;c+=(h21(fc*1.37+uFrame)-.5)/255.;return c;}
`;
const FRAG=HEAD+`float H(vec2 p){vec2 c=circ(.25,1.),c2=circ(.2,1.);vec2 q=vec2(fbm(p*.7+c+uSeed),fbm(p*.7+5.2-c+uSeed));return fbm(p*.8+2.*q+c2+uSeed)*1.6;}
vec3 nrm(vec2 p){float e=.003;return normalize(vec3(-(H(p+vec2(e,0))-H(p-vec2(e,0)))/(2.*e)*uRelief*.6,-(H(p+vec2(0,e))-H(p-vec2(0,e)))/(2.*e)*uRelief*.6,1.));}
void main(){vec2 p=sp(gl_FragCoord.xy);float h=H(p);vec3 n=nrm(p);
 vec3 L=normalize(vec3(-.45,.6,.7));vec3 hv=normalize(L+vec3(0,0,1));
 float df=max(dot(n,L),0.);float spc=pow(max(dot(n,hv),0.),200.);
 vec3 base=lin(blendS(p+n.xy*.05,.78));
 vec3 col=base*(.25+.3*df)+1.1*spc*mix(vec3(1),base,.4);
 col*=mix(1.,.55+.45*smoothstep(-.6,.6,h),.15); vec3 rf=lin(blendS(p+n.xy*1.4,.7));col=mix(col,rf*(.75+.6*df)+.3*pow(max(dot(n,hv),0.),20.),.6);col+=.25*pow(1.-n.z,2.5);float th=h*5.+dot(n.xy,vec2(2.,3.));vec3 fr=.5+.5*cos(TAU*(th+vec3(0.,.33,.67)));vec3 fd=mix(vec3(1.,.3,.35),vec3(1.,.95,.95),.5+.5*cos(TAU*th));col*=.8+.4*mix(fr,fd,uFilm);col*=1.08;
 o=vec4(fin(col),1);}`;

const hashSeed=s=>{let h=2166136261;for(const ch of String(s)){h^=ch.charCodeAt(0);h=Math.imul(h,16777619)}return[((h>>>0)%1000)/97,((h>>>10)%1000)/89]};

// The hidden WebGL2 canvas grows to the largest surface it has drawn (in steps of 256 px, up to 2048 x 1600)
// instead of starting at 2048 x 1600: copying a frame out of it snapshots the whole buffer, so a full-size buffer
// cost ~40 ms a copy in software GL even for a small surface. The shader reads only gl_FragCoord and uRes, and the
// copy takes the same bottom-left w x h block, so every frame is the same pixels as before.
const MAXW=2048,MAXH=1600,STEP=256;
/**
 * One WebGL2 context that draws every surface, then copies the frame into the surface's own 2D canvas.
 * `makeCanvas()` returns a canvas (HTMLCanvasElement or OffscreenCanvas). `whenReady(cb, later)` waits for the
 * shader without blocking where KHR_parallel_shader_compile exists (polling with `later`), then calls cb(ok).
 * If the browser takes the context away (GPU reset, memory pressure), nothing is drawn until it gives it back, so
 * every surface keeps its last frame instead of turning blank; then the shader is rebuilt and `restored()` (set by
 * the loop) repaints the stills.
 */
function createRenderer(makeCanvas){
  let R=null,pending=null,lost=false,C=null;
  const api={now,whenReady,paint,lost:()=>lost,restored:null};
  function start(){
    if(!C){
      const c=makeCanvas();c.width=STEP;c.height=STEP;
      const g=c.getContext('webgl2',{premultipliedAlpha:false,antialias:false});
      if(!g)return R=false;
      // preventDefault asks the browser to give the context back; the same context is then set up again.
      c.addEventListener?.('webglcontextlost',(e)=>{e.preventDefault();lost=true});
      c.addEventListener?.('webglcontextrestored',()=>{lost=false;R=null;pending=null;api.restored?.()});
      C={c,g};
    }
    const {c,g}=C;
    const sh=(t,src)=>{const o=g.createShader(t);g.shaderSource(o,src);g.compileShader(o);return o};
    const vs=sh(g.VERTEX_SHADER,VS),fs=sh(g.FRAGMENT_SHADER,FRAG);
    const p=g.createProgram();g.attachShader(p,vs);g.attachShader(p,fs);g.bindAttribLocation(p,0,'a');g.linkProgram(p);
    pending={c,g,p,vs,fs,ext:g.getExtension('KHR_parallel_shader_compile')};
    return null;
  }
  function finish(){
    const {c,g,p,vs,fs}=pending;pending=null;
    for(const o of[vs,fs])if(!g.getShaderParameter(o,g.COMPILE_STATUS))throw new Error(g.getShaderInfoLog(o));
    const b=g.createBuffer();g.bindBuffer(g.ARRAY_BUFFER,b);g.bufferData(g.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),g.STATIC_DRAW);
    g.enableVertexAttribArray(0);g.vertexAttribPointer(0,2,g.FLOAT,false,0,0);g.useProgram(p);
    const u={};for(const n of['uRes','uSeed','uRelief','uPh','uFrame','uBW','uGrain','uC','uP','uBase','uR','uFilm'])u[n]=g.getUniformLocation(p,n);
    return R={c,g,u};
  }
  /** Ready now, compiling the shader on the spot if needed (blocks). */
  function now(){if(R!==null)return R;if(!pending&&start()===false)return R;return finish()}
  /** Ready without blocking on the shader where the browser can say when it's compiled. */
  function whenReady(cb,later){
    if(R!==null)return cb(!!R);
    if(!pending&&start()===false)return cb(false);
    if(pending.ext&&!pending.g.getProgramParameter(pending.p,pending.ext.COMPLETION_STATUS_KHR)){later(()=>whenReady(cb,later));return}
    finish();cb(true);
  }
  /** Draw seed `seed` at loop time `t` into `cv` at w x h device pixels. True once drawn. */
  function paint(cv,seed,t,frame,w,h){
    if(lost)return false;
    const r=now();if(!r)return false;const {c,g,u}=r;
    if(h>MAXH){w=Math.round(w*MAXH/h);h=MAXH}if(w>MAXW){h=Math.round(h*MAXW/w);w=MAXW}
    if(w<2||h<2)return false;
    if(c.width<w||c.height<h){c.width=Math.min(MAXW,Math.max(c.width,Math.ceil(w/STEP)*STEP));c.height=Math.min(MAXH,Math.max(c.height,Math.ceil(h/STEP)*STEP))}
    if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h}
    const st=state(t);g.viewport(0,0,w,h);
    g.uniform2f(u.uRes,w,h);g.uniform2f(u.uSeed,seed[0],seed[1]);g.uniform1f(u.uRelief,LOCKED.relief);g.uniform1f(u.uPh,st.ph);
    g.uniform1f(u.uFrame,frame);g.uniform1f(u.uBW,st.bw);g.uniform1f(u.uGrain,LOCKED.grain);
    g.uniform3fv(u.uC,st.C);g.uniform3fv(u.uP,st.P);g.uniform3fv(u.uBase,st.base);g.uniform2fv(u.uR,st.R);g.uniform1f(u.uFilm,LOCKED.film);
    g.drawArrays(g.TRIANGLES,0,3);
    if(g.isContextLost?.())return false;
    cv.getContext('2d').drawImage(c,0,c.height-h,w,h,0,0,w,h);
    return true;
  }
  return api;
}

// The drift is slow (LOCKED.speed), so it is drawn about 30 times a second rather than on every display
// frame: each paint is a full-size shader pass plus a copy into the surface's own canvas. The loop's clock runs
// on every frame, so the motion keeps its speed. It keeps drawing while the page scrolls: holding it still there
// read as the visual getting stuck (Saivion, 2026-12-20).
const FRAME_MS=1000/30-4;
/**
 * The surfaces and the shared loop, wherever the drawing happens (page or worker). A surface is
 * { cv, seed (hashed), moment, w, h, vis }, its size in device pixels; moving surfaces share one rAF loop that
 * sleeps while the page is hidden or the surface is off screen.
 */
function createLoop(renderer,raf){
  const moving=new Set(),all=new Set();let req=0,last=0,loopT=0,frame=0,painted=0,hidden=false;
  const still=s=>{
    // A surface's own canvas can lose its 2D context too (it comes back blank): paint it again then.
    if(!all.has(s)){all.add(s);s.cv.addEventListener?.('contextrestored',()=>{if(all.has(s)&&!moving.has(s))still(s)})}
    const ok=renderer.paint(s.cv,s.seed,s.moment,0,s.w,s.h);if(ok){s.pw=s.w;s.ph=s.h}return ok};
  // The shared context came back after a loss: repaint the stills (moving surfaces repaint on their next frame).
  renderer.restored=()=>{for(const s of all)if(!moving.has(s)){s.pw=0;still(s)}};
  function tick(now){
    req=0;if(!moving.size)return;
    const dt=Math.min(.1,(now-(last||now))/1000);last=now;
    if(!hidden){
      loopT=(loopT+dt*LOCKED.speed)%10;
      if(now-painted>=FRAME_MS){painted=now;frame++;for(const s of moving)if(s.vis)renderer.paint(s.cv,s.seed,(LOCKED.moment+loopT)%10,frame,s.w,s.h)}
    }
    req=raf(tick);
  }
  return{
    still,
    /** A new size from the page: stills repaint only when it really changed (the first report repeats the mount size). */
    size(s,w,h){s.w=w;s.h=h;if(!moving.has(s)&&(w!==s.pw||h!==s.ph))still(s)},
    move(s){moving.add(s);if(!req)req=raf(tick)},
    drop(s){moving.delete(s);all.delete(s)},
    hidden(v){hidden=v;last=0},
  };
}
return{LOCKED,FALLBACK,createRenderer,createLoop,hashSeed};
}

/**
 * The worker's side (started by foundation-light.js with `engine()` and the worker's global scope). It owns the one
 * WebGL2 context and draws every surface into the canvas the page handed over (transferControlToOffscreen), so
 * compiling the shader, the draw and the copy never hold up the page: on the page's own thread the first frame was
 * one 500-700 ms task. Messages in: add {id, canvas, seed, moment, move}, size {id, w, h} (device px), vis {id, v},
 * hidden {v}, remove {id}. Out: ready {id} once a surface's first frame is on screen; drawn {id, w, h} once a frame
 * at a new size is on screen (the page holds the old frame's shape until then); nogl when this browser can't draw
 * WebGL2 here (the page then draws on its own thread, as before).
 */
export function workerMain(E,scope){
  const raf=typeof scope.requestAnimationFrame==='function'?(f)=>scope.requestAnimationFrame(f):(f)=>setTimeout(()=>f(performance.now()),16);
  const renderer=E.createRenderer(()=>new scope.OffscreenCanvas(1,1));
  // Every frame drawn at a size the page hasn't seen yet is reported once it is on screen (one message per change).
  const paint=renderer.paint,byCanvas=new Map(),drawn=new Set();let posting=false;
  renderer.paint=(cv,seed,t,frame,w,h)=>{
    const ok=paint(cv,seed,t,frame,w,h),s=byCanvas.get(cv);
    if(ok&&s&&(s.dw!==w||s.dh!==h)){s.dw=w;s.dh=h;if(s.done){drawn.add(s);if(!posting){posting=true;raf(()=>{posting=false;for(const d of drawn)if(surfaces.has(d.id))scope.postMessage({type:'drawn',id:d.id,w:d.dw,h:d.dh});drawn.clear()})}}}
    return ok;
  };
  const loop=E.createLoop(renderer,raf);
  const surfaces=new Map();
  let ok=null,waiting=[];
  const fail=(error)=>{ok=false;waiting=[];scope.postMessage({type:'nogl',error:error?String(error):undefined})};
  function whenReady(cb){
    if(ok!==null)return ok&&cb();
    waiting.push(cb);
    if(waiting.length>1)return;
    try{renderer.whenReady((v)=>{if(!v)return fail();ok=true;for(const f of waiting.splice(0))f()},(f)=>setTimeout(f,16))}catch(e){fail(e)}
  }
  // The first frame, once the shader is ready and the page has said how big the surface is. While the context is
  // lost it waits for it to come back, so the page never uncovers a canvas with nothing in it.
  function first(s){
    if(s.done||!s.sized||!ok||!surfaces.has(s.id)||renderer.lost())return;
    s.done=true;
    try{loop.still(s)}catch(e){return fail(e)}
    if(s.move)loop.move(s);
    // Posted on the next frame, after this one has been handed to the screen, so the page never uncovers an empty canvas.
    raf(()=>scope.postMessage({type:'ready',id:s.id}));
  }
  const restored=renderer.restored;
  renderer.restored=()=>{restored?.();for(const s of surfaces.values())first(s)};
  // Sizes arrive up to once a page frame during a live resize, and a full paint can take longer than a frame in
  // software GL: only the latest size of each still is painted, on the worker's next frame, so it never falls behind.
  const resized=new Set();let flushing=false;
  const flush=()=>{flushing=false;for(const s of resized)if(surfaces.has(s.id))try{loop.size(s,s.nw,s.nh)}catch(e){return fail(e)}resized.clear()};
  scope.onmessage=({data:m})=>{
    const s=surfaces.get(m.id);
    if(m.type==='add'){const n={id:m.id,cv:m.canvas,seed:m.seed,moment:m.moment,move:m.move,w:0,h:0,vis:true};surfaces.set(m.id,n);byCanvas.set(n.cv,n);whenReady(()=>first(n))}
    else if(m.type==='size'&&s){if(s.done){s.nw=m.w;s.nh=m.h;resized.add(s);if(!flushing){flushing=true;raf(flush)}}else{s.w=m.w;s.h=m.h;s.sized=true;first(s)}}
    else if(m.type==='vis'&&s)s.vis=m.v;
    else if(m.type==='hidden')loop.hidden(m.v);
    else if(m.type==='remove'&&s){loop.drop(s);surfaces.delete(m.id);byCanvas.delete(s.cv);resized.delete(s)}
  };
}
