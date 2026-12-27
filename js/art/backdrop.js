// 天空与群山。地形是预先算好的法线与山影角，在这里按太阳的位置重新打光，再分成几块平色，像石版套印。
import { css, mix } from './tokens.js';
const VS = `#version 300 es
in vec2 p;void main(){gl_Position=vec4(p,0,1);}`;
const FS = `#version 300 es
precision highp float;out vec4 O;
uniform sampler2D uM,uF;uniform vec2 uR;uniform float uDpr,uT,uGrain,uSeed;
uniform vec4 uMv,uFv; // x偏移(像素) 基线y 缩放(像素每格) 镜像
uniform vec3 top,mid,hor,lit,halfc,shade,deep,rockL,rockS,haze,sun;uniform vec3 uL;uniform float uTan,uLine,uHz,uGlow,uStars,uStorm,uHorY;uniform vec3 uSun,uMoon;
float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+1.),f.x),f.y);}
float fb(vec2 p){float a=.5,r=0.;for(int i=0;i<4;i++){r+=a*vn(p);p=p*2.03+7.1;a*=.5;}return r;}
float aa(float e,float v){float w=max(fwidth(v),1e-4)*.8;return smoothstep(e-w,e+w,v);}
vec4 layer(sampler2D T,vec2 px,vec4 v,float K,float S,float hzMul,float hzBase,out float cov){
  vec2 q=vec2((px.x+v.x)/v.z,(px.y-v.y)/v.z+K); // 格坐标，K为底
  cov=0.;if(q.y<0.5)return vec4(0);float yy=min(q.y,K-1.5);float u=q.x/2048.;float TH=K*4.5;
  #define SM(n,o) texture(T,vec2(u+(o)/2048.,((n)*K+clamp(yy,1.,K-1.5))/TH)).r
  float d=SM(2.,0.);cov=smoothstep(.20,.20+max(fwidth(d),.02),d);if(cov<.004)return vec4(0);
  vec2 n2=vec2(SM(0.,0.),SM(1.,0.))*2.-1.;float nz=sqrt(max(0.,1.-dot(n2,n2)));float st=SM(3.,.9)*2.;
  float side=uL.x>0.?0.:.5;float uu=fract(u)*.5;float hz=texture(T,vec2(side+clamp(uu,.0005,.4995),(4.*K+clamp(yy*.5,1.,K*.5-1.))/TH)).r*2.;
  float alt=1.-q.y/K; // 高度 0..1
  float li=dot(vec3(n2,nz),uL);
  float sh=aa(uTan,hz);float below=1.-aa(uLine+ (vn(vec2(q.x*.02,3.))-.5)*.10,alt+li*.05);
  li=mix(li,min(li,.22+li*.22),max(sh*.92,below));
  li=mix(li,.30+li*.25,uStorm*.8);
  float dith=(h2(floor(px/uDpr))-.5)*.012;li+=dith;
  vec3 sn=mix(deep,shade,aa(.05,li));sn=mix(sn,halfc,aa(.36,li));sn=mix(sn,lit,aa(.555,li));
  sn=mix(sn,mix(sn,halfc,.35),(1.-smoothstep(.55,.8,li))*step(.555,li));
  float str=(vn(vec2(q.x*.11+q.y*.035,q.y*.016))-.5)*.20+(vn(vec2(q.x*.30-q.y*.06,q.y*.05+9.))-.5)*.09;li+=str;vec3 rk=mix(rockS*.84,rockS,aa(.10,li));rk=mix(rk,mix(rockS,rockL,.5),aa(.27,li));rk=mix(rk,rockL,aa(.47,li));rk=mix(rk,mix(rockL,lit,.28),aa(.72,li));
  float rock=aa(.985,st)*1.;vec3 c=mix(sn,rk,rock);
  float dep=clamp((d-.41)/.58,0.,1.);
  float low=1.-smoothstep(0.,.62,alt+ (fb(vec2(q.x*.006+uT*.004,alt*3.))-.5)*.22);
  float hzA=clamp(hzBase+dep*.34*hzMul+low*low*(.55+uHz*.75)*hzMul,0.,1.);
  c=mix(c,haze,hzA);return vec4(c,1);
}
void main(){vec2 px=vec2(gl_FragCoord.x,uR.y-gl_FragCoord.y);float y=px.y/uHorY;
  float g=y+(fb(vec2(px.x/uR.y*2.,y*6.))-.5)*.05;vec3 c=mix(top,mid,smoothstep(0.,.55,g));c=mix(c,hor,smoothstep(.45,1.,g));
  if(uStars>.01){vec2 sp=px/uDpr/3.;float s=h2(floor(sp)+3.);float on=step(.9982,s);vec2 f=fract(sp)-.5;c=mix(c,vec3(.98,.96,.92)*1.,on*smoothstep(.42,.1,length(f))*uStars*(1.-smoothstep(.1,.62,y)));}
  float sd=length(px-uSun.xy);c=mix(c,sun,uGlow*.62*exp(-sd/(uSun.z*7.)));c=mix(c,mix(sun,vec3(1),.35),smoothstep(uSun.z+uDpr,uSun.z-uDpr,sd)*smoothstep(.16,.5,uGlow)*(1.-uStorm));
  float md=length(px-uMoon.xy);float cres=smoothstep(uMoon.z+uDpr,uMoon.z-uDpr,md)*smoothstep(uMoon.z*.86-uDpr,uMoon.z*.86+uDpr,length(px-uMoon.xy-vec2(uMoon.z*.42,-uMoon.z*.18)));c=mix(c,vec3(.97,.94,.88),cres*clamp(uStars*1.6,0.,.9));
  // 云：横向拉长，两层平色
  vec2 cp=vec2(px.x/uR.y*1.55+uT*.0035+uSeed,y*4.6);float cl=fb(cp*vec2(1.,1.35)+vec2(0,fb(cp*.7)*1.2));float band=smoothstep(.05,.35,y)*(1.-smoothstep(.72,1.05,y));cl=cl*(.72+.42*band)+uStorm*.12;
  vec3 cloudA=mix(mid,lit,.55),cloudB=mix(hor,lit,.72);c=mix(c,cloudA,aa(.545,cl)*.55*(1.-uStorm*.3));c=mix(c,cloudB,aa(.60,cl)*.62);
  float cv;vec4 f=layer(uF,px,uFv,240.,0.,.85,.40+uHz*.10,cv);c=mix(c,f.rgb,cv);
  vec4 m=layer(uM,px,uMv,416.,1.,1.,.02+uStorm*.38,cv);c=mix(c,m.rgb,cv);
  float below=smoothstep(uMv.y-uMv.z*8.,uMv.y,px.y);c=mix(c,haze,below);
  float gr=(h2(floor(px)+.5)+h2(floor(px*.5)+9.)-1.)*uGrain;float fib=(vn(vec2(px.x*.9,px.y*.055)/uDpr)-.5)*uGrain*.7;c+=gr+fib;
  O=vec4(c,1);}`;
let gl, prog, loc = {}, ready = false, cv, imgs = {};
const load = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
export async function initBackdrop(base = '') {
  try { [imgs.m, imgs.f] = await Promise.all([load(base + 'art/massif.webp'), load(base + 'art/far.webp')]); } catch { return false; }
  try {
    cv = document.createElement('canvas'); gl = cv.getContext('webgl2', { alpha: false, antialias: false, preserveDrawingBuffer: true, powerPreference: 'low-power' }); if (!gl) throw 0;
    cv.addEventListener('webglcontextlost', e => { e.preventDefault(); ready = false; }); cv.addEventListener('webglcontextrestored', setup);
    setup();
  } catch { ready = false; gl = null; }
  return ready;
}
function setup() {
  const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; };
  prog = gl.createProgram(); gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(prog); gl.useProgram(prog); loc = {};
  const n = gl.getProgramParameter(prog, gl.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) { const u = gl.getActiveUniform(prog, i); loc[u.name] = gl.getUniformLocation(prog, u.name); }
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); const a = gl.getAttribLocation(prog, 'p'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
  ['m', 'f'].forEach((k, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, gl.RED, gl.UNSIGNED_BYTE, imgs[k]); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); });
  gl.uniform1i(loc.uM, 0); gl.uniform1i(loc.uF, 1); ready = true;
}
const PAL = ['top', 'mid', 'hor', 'lit', 'shade', 'deep', 'rockL', 'rockS', 'haze', 'sun'];
// v: {w,h,dpr, horY, mx,my,ms, fx,fy,fs, sunX,sunY, time, seed, grain}（像素单位）
export function drawBackdrop(v, L) {
  if (!ready) return fallback(v, L); if (cv.width !== v.w || cv.height !== v.h) { cv.width = v.w; cv.height = v.h; }
  gl.viewport(0, 0, v.w, v.h); const f3 = (n, c) => gl.uniform3f(loc[n], c[0] / 255, c[1] / 255, c[2] / 255); PAL.forEach(n => f3(n, L[n])); f3('halfc', L.half);
  const u = (n, x) => loc[n] && gl.uniform1f(loc[n], x); gl.uniform2f(loc.uR, v.w, v.h); u('uDpr', v.dpr); u('uT', v.time); u('uGrain', v.grain ?? .016); u('uSeed', v.seed || 0);
  gl.uniform4f(loc.uMv, v.mx, v.my, v.ms, 0); gl.uniform4f(loc.uFv, v.fx, v.fy, v.fs, 0);
  const x = Math.sin(L.az), z = Math.cos(L.az) * .40 + .14, e = Math.sin(L.el * .9 + .16); let l = [x * .9, -z, e * .92 + .1]; const m = Math.hypot(...l); gl.uniform3f(loc.uL, l[0] / m, l[1] / m, l[2] / m);
  u('uTan', Math.tan(Math.min(1.35, L.el * 1.05 + .10))); u('uLine', L.line); u('uHz', L.hz); u('uGlow', L.glow); u('uStars', L.stars); u('uStorm', L.storm); u('uHorY', v.horY);
  gl.uniform3f(loc.uSun, v.sunX, v.sunY, v.sunR); gl.uniform3f(loc.uMoon, v.moonX, v.moonY, v.sunR * .78); gl.drawArrays(gl.TRIANGLES, 0, 3); return cv;
}
// 没有 WebGL 时：天空渐变加一条用同一份地形轮廓画出的山影
let fb2, ridge;
function fallback(v, L) {
  fb2 ??= document.createElement('canvas'); if (fb2.width !== v.w || fb2.height !== v.h) { fb2.width = v.w; fb2.height = v.h; } const c = fb2.getContext('2d'), g = c.createLinearGradient(0, 0, 0, v.horY); g.addColorStop(0, css(L.top)); g.addColorStop(.55, css(L.mid)); g.addColorStop(1, css(L.hor)); c.fillStyle = g; c.fillRect(0, 0, v.w, v.h);
  if (!ridge && imgs.m) { const t = document.createElement('canvas'); t.width = 2048; t.height = 416; const q = t.getContext('2d', { willReadFrequently: true }); q.drawImage(imgs.m, 0, -832); const d = q.getImageData(0, 0, 2048, 416).data; ridge = Array.from({ length: 2048 }, (_, x) => { let y = 0; while (y < 415 && d[(y * 2048 + x) * 4] < 60) y++; return y; }); }
  if (ridge) for (const [k, col, dy] of [[.55, mix(L.shade, L.haze, .45), 34], [1, L.shade, 0], [1, L.half, 46], [1, mix(L.half, L.lit, .6), 118]]) { c.beginPath(); c.moveTo(0, v.h); for (let x = 0; x <= v.w; x += 2) c.lineTo(x, v.my + (ridge[(((x + v.mx * k) / v.ms | 0) % 2048 + 2048) % 2048] + dy - 416) * v.ms); c.lineTo(v.w, v.h); c.fillStyle = css(col); c.fill(); }
  const h = c.createLinearGradient(0, v.my - 220 * v.ms, 0, v.my); h.addColorStop(0, css(L.haze, 0)); h.addColorStop(1, css(L.haze)); c.fillStyle = h; c.fillRect(0, 0, v.w, v.h); return fb2;
}
export const hasGL = () => ready;
