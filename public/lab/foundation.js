(function(){
const V=[
 {k:'F5',n:'Liquid gloss',d:'Your pick, unchanged.'},
 {k:'F5a',n:'Liquid gloss deep',d:'Taller surface and stronger shading, so the pools read deeper.'},
 {k:'F5b',n:'Liquid gloss soft',d:'Flatter surface with broad, softer highlights. Calmer behind text.'},
 {k:'L2',n:'Chrome tint',d:'Your pick, unchanged.'},
 {k:'L2a',n:'Chrome iris',d:'Chrome with a faint rainbow sheen where it curves.'},
 {k:'L2b',n:'Chrome contrast',d:'Deeper shadow and brighter faces, more like polished metal.'},
 {k:'L3',n:'Glass',d:'Your pick, unchanged.'},
 {k:'L3a',n:'Frosted glass',d:'The colour behind is softened and slightly doubled, with a gentle matte highlight.'},
 {k:'L3b',n:'Thick glass',d:'Stronger bending of the colour behind, with soft light pooling on the flat parts.'},
 {k:'N2',n:'Bubble film',d:'Your pick, unchanged.'},
 {k:'N2b',n:'Bubble film subtle',d:'Shimmer only where the light hits, so colour stays truer elsewhere.'}
];
const PAL={
 Spectrum:['#2d0000','#4b133a','#471fbb','#5220ba','#e1a3d5','#eb80a4','#e5a3e7','#bac8e7','#72dcf4','#c9ec89','#d79556','#fad59d'],
 Ember:['#1c0505','#4a0a08','#7d1010','#f2361c','#ffc1d6','#ff005c','#ffd9e4','#ffeae2','#ff8a5c','#ffb38a','#ff4a3a','#ffe2c4'],
 Iris:['#110a22','#2a0d52','#3d1670','#7a3cff','#ffc1d6','#ff005c','#efe3ff','#d9ccff','#a98bff','#ff5c9a','#ff7ab8','#fff0f6'],
 Graphite:['#0d0d0e','#1f1f21','#2e2e31','#48484c','#c9c9c6','#8f8f8c','#e2e2df','#f4f4f2','#b2b2b0','#d8d8d4','#6c6c6a','#ffffff']
};
// slots: 0 base 1 plum 2 deep 3 violet 4 pink 5 rose 6 lilac 7 pale 8 cyan 9 lime 10 warm 11 cream
// fields: 0 top 1 top-left 2 top-right 3 centre 4 left 5 right 6 bottom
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
// colour helpers
const hx=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255);
const lin=c=>c<=.04045?c/12.92:((c+.055)/1.055)**2.4;
const toLab=([r,g,b])=>{r=lin(r);g=lin(g);b=lin(b);const l=Math.cbrt(.4122214708*r+.5363325363*g+.0514459929*b),m=Math.cbrt(.2119034982*r+.6806995451*g+.1073969566*b),s=Math.cbrt(.0883024619*r+.2817188376*g+.6299787005*b);return[.2104542553*l+.793617785*m-.0040720468*s,1.9779984951*l-2.428592205*m+.4505937099*s,.0259040371*l+.7827717662*m-.808675766*s]};
const fromLab=([L,a,b])=>{const l=(L+.3963377774*a+.2158037573*b)**3,m=(L-.1055613458*a-.0638541728*b)**3,s=(L-.0894841775*a-1.291485548*b)**3;return[4.0767416621*l-3.3077115913*m+.2309699292*s,-1.2684380046*l+2.6097574011*m-.3413193965*s,-.0041960863*l-.7034186147*m+1.707614701*s].map(v=>Math.max(0,v))};
const inG=c=>{const r=fromLabRaw(c);return r.every(v=>v>=-.001&&v<=1.001)};
const fromLabRaw=([L,a,b])=>{const l=(L+.3963377774*a+.2158037573*b)**3,m=(L-.1055613458*a-.0638541728*b)**3,s=(L-.0894841775*a-1.291485548*b)**3;return[4.0767416621*l-3.3077115913*m+.2309699292*s,-1.2684380046*l+2.6097574011*m-.3413193965*s,-.0041960863*l-.7034186147*m+1.707614701*s]};
let vib=1.25,palLab;
let cache={};const boost=h=>{const c=toLab(hx(h));if(h==='#2d0000')return c;let k=vib,L=c[0]+(vib-1)*.02,o=[L,c[1]*k,c[2]*k];while(!inG(o)&&k>1){k-=.02;o=[L,c[1]*k,c[2]*k]}return o};
const lab=h=>cache[h]||(cache[h]=boost(h));const setPal=()=>{cache={};palLab=[lab('#2d0000')]};
const ss=x=>x*x*(3-2*x);
let steady=true;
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
  for(let c=0;c<3;c++)C.push(f(k=>lab(k[2][j])[c]));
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
uniform vec2 uRes;uniform float uRelief;uniform float uPh,uFrame,uBW,uGrain;uniform vec3 uC[7],uP[7],uBase;uniform vec2 uR[7];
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
const MAIN={
F5:`float H(vec2 p){vec2 c=circ(.25,1.),c2=circ(.2,1.);vec2 q=vec2(fbm(p*.8+c),fbm(p*.8+5.2-c));return fbm(p*.9+2.*q+c2)*1.6;}
vec3 nrm(vec2 p){float e=.003;return normalize(vec3(-(H(p+vec2(e,0))-H(p-vec2(e,0)))/(2.*e)*uRelief*.9,-(H(p+vec2(0,e))-H(p-vec2(0,e)))/(2.*e)*uRelief*.9,1.));}
void main(){vec2 p=sp(gl_FragCoord.xy);float h=H(p);vec3 n=nrm(p);
 vec3 L=normalize(vec3(-.45,.6,.7));vec3 hv=normalize(L+vec3(0,0,1));
 float df=max(dot(n,L),0.);float spc=pow(max(dot(n,hv),0.),140.);
 vec3 base=lin(blendS(p+n.xy*.05,.78));
 vec3 col=base*(.55+.5*df)+.9*spc*mix(vec3(1),base,.4);
 col*=mix(1.,.55+.45*smoothstep(-.6,.6,h),.2); col=mix(col,lin(blendS(p+n.xy*.9,.78))*(.6+.5*df),.35);col+=.25*pow(1.-n.z,2.)*vec3(1);
 o=vec4(fin(col),1);}`,
F5a:`float H(vec2 p){vec2 c=circ(.25,1.),c2=circ(.2,1.);vec2 q=vec2(fbm(p*.8+c),fbm(p*.8+5.2-c));return fbm(p*.9+2.*q+c2)*1.6;}
vec3 nrm(vec2 p){float e=.003;return normalize(vec3(-(H(p+vec2(e,0))-H(p-vec2(e,0)))/(2.*e)*uRelief*1.3,-(H(p+vec2(0,e))-H(p-vec2(0,e)))/(2.*e)*uRelief*1.3,1.));}
void main(){vec2 p=sp(gl_FragCoord.xy);float h=H(p);vec3 n=nrm(p);
 vec3 L=normalize(vec3(-.45,.6,.7));vec3 hv=normalize(L+vec3(0,0,1));
 float df=max(dot(n,L),0.);float spc=pow(max(dot(n,hv),0.),140.);
 vec3 base=lin(blendS(p+n.xy*.05,.78));
 vec3 col=base*(.45+.65*df)+.9*spc*mix(vec3(1),base,.4);
 col*=mix(1.,.55+.45*smoothstep(-.6,.6,h),.2); col=mix(col,lin(blendS(p+n.xy*.9,.78))*(.6+.5*df),.35);col+=.25*pow(1.-n.z,2.)*vec3(1);
 o=vec4(fin(col),1);}`,
F5b:`float H(vec2 p){vec2 c=circ(.25,1.),c2=circ(.2,1.);vec2 q=vec2(fbm(p*.8+c),fbm(p*.8+5.2-c));return fbm(p*.9+2.*q+c2)*1.6;}
vec3 nrm(vec2 p){float e=.003;return normalize(vec3(-(H(p+vec2(e,0))-H(p-vec2(e,0)))/(2.*e)*uRelief*.6,-(H(p+vec2(0,e))-H(p-vec2(0,e)))/(2.*e)*uRelief*.6,1.));}
void main(){vec2 p=sp(gl_FragCoord.xy);float h=H(p);vec3 n=nrm(p);
 vec3 L=normalize(vec3(-.45,.6,.7));vec3 hv=normalize(L+vec3(0,0,1));
 float df=max(dot(n,L),0.);float spc=pow(max(dot(n,hv),0.),40.);
 vec3 base=lin(blendS(p+n.xy*.05,.78));
 vec3 col=base*(.55+.5*df)+.55*spc*mix(vec3(1),base,.4);
 col*=mix(1.,.55+.45*smoothstep(-.6,.6,h),.2); col=mix(col,lin(blendS(p+n.xy*.9,.78))*(.6+.5*df),.35);col+=.25*pow(1.-n.z,2.)*vec3(1);
 o=vec4(fin(col),1);}`,
L2:`float H(vec2 p){vec2 c=circ(.25,1.),c2=circ(.2,1.);vec2 q=vec2(fbm(p*.7+c),fbm(p*.7+5.2-c));return fbm(p*.8+2.*q+c2)*1.6;}
vec3 nrm(vec2 p){float e=.003;return normalize(vec3(-(H(p+vec2(e,0))-H(p-vec2(e,0)))/(2.*e)*uRelief*.6,-(H(p+vec2(0,e))-H(p-vec2(0,e)))/(2.*e)*uRelief*.6,1.));}
void main(){vec2 p=sp(gl_FragCoord.xy);float h=H(p);vec3 n=nrm(p);
 vec3 L=normalize(vec3(-.45,.6,.7));vec3 hv=normalize(L+vec3(0,0,1));
 float df=max(dot(n,L),0.);float spc=pow(max(dot(n,hv),0.),200.);
 vec3 base=lin(blendS(p+n.xy*.05,.78));
 vec3 col=base*(.25+.3*df)+1.1*spc*mix(vec3(1),base,.4);
 col*=mix(1.,.55+.45*smoothstep(-.6,.6,h),.15); vec3 rf=lin(blendS(p+n.xy*1.4,.7));col=mix(col,rf*(.75+.6*df)+.3*pow(max(dot(n,hv),0.),20.),.6);col+=.25*pow(1.-n.z,2.5);
 o=vec4(fin(col),1);}`,
L2a:`float H(vec2 p){vec2 c=circ(.25,1.),c2=circ(.2,1.);vec2 q=vec2(fbm(p*.7+c),fbm(p*.7+5.2-c));return fbm(p*.8+2.*q+c2)*1.6;}
vec3 nrm(vec2 p){float e=.003;return normalize(vec3(-(H(p+vec2(e,0))-H(p-vec2(e,0)))/(2.*e)*uRelief*.6,-(H(p+vec2(0,e))-H(p-vec2(0,e)))/(2.*e)*uRelief*.6,1.));}
void main(){vec2 p=sp(gl_FragCoord.xy);float h=H(p);vec3 n=nrm(p);
 vec3 L=normalize(vec3(-.45,.6,.7));vec3 hv=normalize(L+vec3(0,0,1));
 float df=max(dot(n,L),0.);float spc=pow(max(dot(n,hv),0.),200.);
 vec3 base=lin(blendS(p+n.xy*.05,.78));
 vec3 col=base*(.25+.3*df)+1.1*spc*mix(vec3(1),base,.4);
 col*=mix(1.,.55+.45*smoothstep(-.6,.6,h),.15); vec3 rf=lin(blendS(p+n.xy*1.4,.7));col=mix(col,rf*(.75+.6*df)+.3*pow(max(dot(n,hv),0.),20.),.6);col+=.25*pow(1.-n.z,2.5);float th=h*5.+dot(n.xy,vec2(2.,3.));col*=.8+.4*(.5+.5*cos(TAU*(th+vec3(0.,.33,.67))));col*=1.08;
 o=vec4(fin(col),1);}`,
L2b:`float H(vec2 p){vec2 c=circ(.25,1.),c2=circ(.2,1.);vec2 q=vec2(fbm(p*.7+c),fbm(p*.7+5.2-c));return fbm(p*.8+2.*q+c2)*1.6;}
vec3 nrm(vec2 p){float e=.003;return normalize(vec3(-(H(p+vec2(e,0))-H(p-vec2(e,0)))/(2.*e)*uRelief*.6,-(H(p+vec2(0,e))-H(p-vec2(0,e)))/(2.*e)*uRelief*.6,1.));}
void main(){vec2 p=sp(gl_FragCoord.xy);float h=H(p);vec3 n=nrm(p);
 vec3 L=normalize(vec3(-.45,.6,.7));vec3 hv=normalize(L+vec3(0,0,1));
 float df=max(dot(n,L),0.);float spc=pow(max(dot(n,hv),0.),200.);
 vec3 base=lin(blendS(p+n.xy*.05,.78));
 vec3 col=base*(.25+.3*df)+1.1*spc*mix(vec3(1),base,.4);
 col*=mix(1.,.55+.45*smoothstep(-.6,.6,h),.15); vec3 rf=lin(blendS(p+n.xy*1.4,.7));col=mix(col,rf*(.35+1.1*df)+.3*pow(max(dot(n,hv),0.),20.),.6);col+=.25*pow(1.-n.z,2.5);
 o=vec4(fin(col),1);}`,
L3:`float H(vec2 p){vec2 c=circ(.25,1.),c2=circ(.2,1.);vec2 q=vec2(fbm(p*.6+c),fbm(p*.6+5.2-c));return fbm(p*.7+2.*q+c2)*1.6;}
vec3 nrm(vec2 p){float e=.003;return normalize(vec3(-(H(p+vec2(e,0))-H(p-vec2(e,0)))/(2.*e)*uRelief*.9,-(H(p+vec2(0,e))-H(p-vec2(0,e)))/(2.*e)*uRelief*.9,1.));}
void main(){vec2 p=sp(gl_FragCoord.xy);float h=H(p);vec3 n=nrm(p);
 vec3 L=normalize(vec3(-.45,.6,.7));vec3 hv=normalize(L+vec3(0,0,1));
 float df=max(dot(n,L),0.);float spc=pow(max(dot(n,hv),0.),260.);
 vec3 base=lin(blendS(p+n.xy*.05,.78));
 vec3 col=base*(.7+.25*df)+.8*spc*mix(vec3(1),base,.4);
 col*=mix(1.,.55+.45*smoothstep(-.6,.6,h),.0); col=lin(blendS(p+n.xy*.35,.78))*(.85+.25*df)+.8*pow(max(dot(n,hv),0.),260.)+.35*pow(1.-n.z,4.)*vec3(1);
 o=vec4(fin(col),1);}`,
L3a:`float H(vec2 p){vec2 c=circ(.25,1.),c2=circ(.2,1.);vec2 q=vec2(fbm(p*.6+c),fbm(p*.6+5.2-c));return fbm(p*.7+2.*q+c2)*1.6;}
vec3 nrm(vec2 p){float e=.003;return normalize(vec3(-(H(p+vec2(e,0))-H(p-vec2(e,0)))/(2.*e)*uRelief*.9,-(H(p+vec2(0,e))-H(p-vec2(0,e)))/(2.*e)*uRelief*.9,1.));}
void main(){vec2 p=sp(gl_FragCoord.xy);float h=H(p);vec3 n=nrm(p);
 vec3 L=normalize(vec3(-.45,.6,.7));vec3 hv=normalize(L+vec3(0,0,1));
 float df=max(dot(n,L),0.);float spc=pow(max(dot(n,hv),0.),260.);
 vec3 base=lin(blendS(p+n.xy*.05,.78));
 vec3 col=base*(.7+.25*df)+.8*spc*mix(vec3(1),base,.4);
 col*=mix(1.,.55+.45*smoothstep(-.6,.6,h),.0); col=lin(.5*blendS(p+n.xy*.3,.9)+.5*blendS(p+n.xy*.3+vec2(.03,-.02),1.05))*(.9+.18*df)+.35*pow(max(dot(n,hv),0.),40.)+.35*pow(1.-n.z,4.)*vec3(1);
 o=vec4(fin(col),1);}`,
L3b:`float H(vec2 p){vec2 c=circ(.25,1.),c2=circ(.2,1.);vec2 q=vec2(fbm(p*.6+c),fbm(p*.6+5.2-c));return fbm(p*.7+2.*q+c2)*1.6;}
vec3 nrm(vec2 p){float e=.003;return normalize(vec3(-(H(p+vec2(e,0))-H(p-vec2(e,0)))/(2.*e)*uRelief*.9,-(H(p+vec2(0,e))-H(p-vec2(0,e)))/(2.*e)*uRelief*.9,1.));}
void main(){vec2 p=sp(gl_FragCoord.xy);float h=H(p);vec3 n=nrm(p);
 vec3 L=normalize(vec3(-.45,.6,.7));vec3 hv=normalize(L+vec3(0,0,1));
 float df=max(dot(n,L),0.);float spc=pow(max(dot(n,hv),0.),260.);
 vec3 base=lin(blendS(p+n.xy*.05,.78));
 vec3 col=base*(.7+.25*df)+.8*spc*mix(vec3(1),base,.4);
 col*=mix(1.,.55+.45*smoothstep(-.6,.6,h),.0); col=lin(blendS(p+n.xy*.7,.78))*(.8+.3*df)+.25*pow(max(.0,1.-length(n.xy)*2.),6.)+.8*pow(max(dot(n,hv),0.),260.)+.35*pow(1.-n.z,4.)*vec3(1);
 o=vec4(fin(col),1);}`,
N2:`float H(vec2 p){vec2 c=circ(.25,1.),c2=circ(.2,1.);vec2 q=vec2(fbm(p*.7+c),fbm(p*.7+5.2-c));return fbm(p*.8+2.*q+c2)*1.6;}
vec3 nrm(vec2 p){float e=.003;return normalize(vec3(-(H(p+vec2(e,0))-H(p-vec2(e,0)))/(2.*e)*uRelief*.9,-(H(p+vec2(0,e))-H(p-vec2(0,e)))/(2.*e)*uRelief*.9,1.));}
void main(){vec2 p=sp(gl_FragCoord.xy);float h=H(p);vec3 n=nrm(p);
 vec3 L=normalize(vec3(-.45,.6,.7));vec3 hv=normalize(L+vec3(0,0,1));
 float df=max(dot(n,L),0.);float spc=pow(max(dot(n,hv),0.),140.);
 vec3 base=lin(blendS(p+n.xy*.05,.78));
 vec3 col=base*(.55+.5*df)+.8*spc*mix(vec3(1),base,.4);
 col*=mix(1.,.55+.45*smoothstep(-.6,.6,h),.15); float th=h*6.+dot(n.xy,vec2(3.,2.));vec3 film=.5+.5*cos(TAU*(th+vec3(0.,.33,.67)));col=mix(col,col*(.6+.8*film),.45*smoothstep(.0,.5,1.-n.z));col+=.2*pow(1.-n.z,2.);
 o=vec4(fin(col),1);}`,
N2a:`float H(vec2 p){vec2 c=circ(.25,1.),c2=circ(.2,1.);vec2 q=vec2(fbm(p*.7+c),fbm(p*.7+5.2-c));return fbm(p*.8+2.*q+c2)*1.6;}
vec3 nrm(vec2 p){float e=.003;return normalize(vec3(-(H(p+vec2(e,0))-H(p-vec2(e,0)))/(2.*e)*uRelief*.9,-(H(p+vec2(0,e))-H(p-vec2(0,e)))/(2.*e)*uRelief*.9,1.));}
void main(){vec2 p=sp(gl_FragCoord.xy);float h=H(p);vec3 n=nrm(p);
 vec3 L=normalize(vec3(-.45,.6,.7));vec3 hv=normalize(L+vec3(0,0,1));
 float df=max(dot(n,L),0.);float spc=pow(max(dot(n,hv),0.),140.);
 vec3 base=lin(blendS(p+n.xy*.05,.78));
 vec3 col=base*(.55+.5*df)+.8*spc*mix(vec3(1),base,.4);
 col*=mix(1.,.55+.45*smoothstep(-.6,.6,h),.15); float th=h*6.+dot(n.xy,vec2(3.,2.));vec3 film=.5+.5*cos(TAU*(th+vec3(0.,.33,.67)));col=mix(col,col*(.4+1.2*film),.7*smoothstep(.0,.35,1.-n.z));col+=.2*pow(1.-n.z,2.);
 o=vec4(fin(col),1);}`,
N2b:`float H(vec2 p){vec2 c=circ(.25,1.),c2=circ(.2,1.);vec2 q=vec2(fbm(p*.7+c),fbm(p*.7+5.2-c));return fbm(p*.8+2.*q+c2)*1.6;}
vec3 nrm(vec2 p){float e=.003;return normalize(vec3(-(H(p+vec2(e,0))-H(p-vec2(e,0)))/(2.*e)*uRelief*.9,-(H(p+vec2(0,e))-H(p-vec2(0,e)))/(2.*e)*uRelief*.9,1.));}
void main(){vec2 p=sp(gl_FragCoord.xy);float h=H(p);vec3 n=nrm(p);
 vec3 L=normalize(vec3(-.45,.6,.7));vec3 hv=normalize(L+vec3(0,0,1));
 float df=max(dot(n,L),0.);float spc=pow(max(dot(n,hv),0.),140.);
 vec3 base=lin(blendS(p+n.xy*.05,.78));
 vec3 col=base*(.55+.5*df)+.8*spc*mix(vec3(1),base,.4);
 col*=mix(1.,.55+.45*smoothstep(-.6,.6,h),.15); float th=h*6.+dot(n.xy,vec2(3.,2.));vec3 film=.5+.5*cos(TAU*(th+vec3(0.,.33,.67)));col=mix(col,col*(.7+.6*film),.5*smoothstep(.2,1.,pow(max(dot(n,hv),0.),12.)+(1.-n.z)*.5));col+=.2*pow(1.-n.z,2.);
 o=vec4(fin(col),1);}`
};
const gc=document.createElement('canvas');gc.width=2048;gc.height=1600;
const gl=gc.getContext('webgl2',{premultipliedAlpha:false,antialias:false,preserveDrawingBuffer:false});
let progs={};
if(!gl){}
else{
 const sh=(t,s)=>{const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))console.error(gl.getShaderInfoLog(o));return o};
 const vs=sh(gl.VERTEX_SHADER,VS);
 const buf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
 for(const v of V){const p=gl.createProgram();gl.attachShader(p,vs);gl.attachShader(p,sh(gl.FRAGMENT_SHADER,HEAD+MAIN[v.k]));gl.bindAttribLocation(p,0,'a');gl.linkProgram(p);
  if(!gl.getProgramParameter(p,gl.LINK_STATUS))console.error(v.k,gl.getProgramInfoLog(p));
  const u={};for(const n of['uRelief','uRes','uPh','uFrame','uBW','uGrain','uC','uP','uBase','uR'])u[n]=gl.getUniformLocation(p,n);progs[v.k]={p,u};}
 gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
}
function draw(k,canvas,st,frame,scale){
 const r=canvas.getBoundingClientRect();const dpr=Math.min(devicePixelRatio||1,2);
 let w=Math.round(r.width*dpr*scale),h=Math.round(r.height*dpr*scale);
 if(h>gc.height){w=Math.round(w*gc.height/h);h=gc.height}if(w>gc.width){h=Math.round(h*gc.width/w);w=gc.width}
 if(w<2||h<2)return;
 if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;canvas._c=canvas.getContext('2d')}
 const P=progs[k];gl.useProgram(P.p);gl.viewport(0,0,w,h);const u=P.u;
 gl.uniform2f(u.uRes,w,h);gl.uniform1f(u.uRelief,relief);gl.uniform1f(u.uPh,st.ph);gl.uniform1f(u.uFrame,frame);gl.uniform1f(u.uBW,st.bw);gl.uniform1f(u.uGrain,.035);
 gl.uniform3fv(u.uC,st.C);gl.uniform3fv(u.uP,st.P);gl.uniform3fv(u.uBase,st.base);gl.uniform2fv(u.uR,st.R);
 gl.drawArrays(gl.TRIANGLES,0,3);
 (canvas._c||(canvas._c=canvas.getContext('2d'))).drawImage(gc,0,gc.height-h,w,h,0,0,w,h);
}

setPal();
let relief=.55;
const rm=matchMedia('(prefers-reduced-motion: reduce)').matches;
const mounts=new Set();let last=performance.now(),frame=0;
function tick(now){const dt=Math.min(.1,(now-last)/1000);last=now;frame++;
 if(!document.hidden&&gl)for(const m of mounts){if(!m.canvas.isConnected){mounts.delete(m);continue}
  const r=m.canvas.getBoundingClientRect();if(r.bottom<0||r.top>innerHeight)continue;
  if(!m.still&&!rm)m.t=(m.t+dt*m.speed)%10;relief=m.relief;
  if(m.still||rm){if(m.painted)continue;m.painted=true}
  draw(m.k,m.canvas,state(m.t),m.still?0:frame,m.scale)}
 requestAnimationFrame(tick)}
requestAnimationFrame(tick);
window.FoundationLight={mount(canvas,o={}){const m={canvas,k:o.k||'F5b',t:o.moment||0,speed:o.speed??.15,relief:o.relief??.55,still:!!o.still,scale:o.scale||.6};if(o.vivid)vib=o.vivid;mounts.add(m);return()=>mounts.delete(m)}};

})();
