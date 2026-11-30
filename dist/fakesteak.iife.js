"use strict";(()=>{var X="#000000",D=["#ffffff","#00ff87","#00d75f","#00af5f","#00875f","#444444"],Ve=new Float32Array([1,1,1,0,1,.5294117647058824,0,.8431372549019608,.37254901960784315,0,.6862745098039216,.37254901960784315,0,.5294117647058824,.37254901960784315,.26666666666666666,.26666666666666666,.26666666666666666]),O=32,Q=126,J=Q-O+1,M=16,H=6,z="'IBM Plex Mono', ui-monospace, 'Cascadia Mono', 'SFMono-Regular', Menlo, Consolas, monospace";function Ce(t,i){return Math.min(t,i)<500?14:t>=2e3?18:16}function fe(t,i,o,a){let n=Math.max(1,Math.floor(t)),e=Math.max(1,Math.floor(i)),r=Math.min(Math.max(Number.isFinite(o)&&o>0?o:1,1),2),l=Ce(n,e),s=Math.round(l*r),g=a?a(s):s*.6,x=Math.max(6,Math.round(g)),v=Math.max(10,Math.round(s*1.25)),m=Math.max(x*8,Math.floor(n*r)),d=Math.max(v*8,Math.floor(e*r)),y=Math.max(8,Math.floor(m/x)),E=Math.max(8,Math.floor(d/v)),f=Math.floor((m-y*x)/2),p=Math.floor((d-E*v)/2);return{cols:y,rows:E,cellCssW:x/r,cellCssH:v/r,cellPxW:x,cellPxH:v,canvasW:m,canvasH:d,originX:f,originY:p,dpr:r,fontSizeCss:l,fontPx:s}}function me(){let t=null;try{t=document.createElement("canvas").getContext("2d")}catch{t=null}return i=>{if(!t)return i*.6;t.font=`700 ${i}px ${z}`;let o=t.measureText("W").width;return Number.isFinite(o)&&o>0?o:i*.6}}function V(t){let i=M*t.cellPxW,o=H*t.cellPxH,a=document.createElement("canvas");a.width=i,a.height=o;let n=a.getContext("2d",{willReadFrequently:!0});if(!n)return null;n.clearRect(0,0,i,o),n.font=`700 ${t.fontPx}px ${z}`,n.fillStyle="#ffffff",n.textAlign="center",n.textBaseline="middle";let e=t.cellPxW*.5,r=t.cellPxH*.54;for(let s=1;s<J;s++){let g=s%M,x=Math.floor(s/M),v=String.fromCharCode(O+s);n.fillText(v,g*t.cellPxW+e,x*t.cellPxH+r)}let l=n.getImageData(0,0,i,o);return{canvas:a,width:i,height:o,pixels:new Uint8Array(l.data.buffer,l.data.byteOffset,l.data.byteLength)}}function pe(t){let i=H*t.cellPxH,o=M*t.cellPxW,a=i*D.length,n=document.createElement("canvas");n.width=o,n.height=a;let e=n.getContext("2d");if(!e)return null;e.fillStyle="#000000",e.fillRect(0,0,o,a),e.font=`700 ${t.fontPx}px ${z}`,e.textAlign="center",e.textBaseline="middle";let r=t.cellPxW*.5,l=t.cellPxH*.54;for(let s=0;s<D.length;s++){e.fillStyle=D[s];let g=s*i;for(let x=1;x<J;x++){let v=x%M,m=Math.floor(x/M),d=String.fromCharCode(O+x);e.fillText(d,v*t.cellPxW+r,g+m*t.cellPxH+l)}}return n}var k=0,W=1,he=2,xe=8,ve=63,Le=10,Me=10,Pe=2,Te=1e3/Le,Ue=.001,Ge=.01,Ie=6,De=255,ke=768,He=64512;function Y(t,i,o){return(o&63)<<10|(i&3)<<8|t&255}function B(t){return t&De}function N(t){return(t&ke)>>8}function K(t){return(t&He)>>10}function ee(t){let i=t>>>0||2654435769;function o(){i=i+1831565813|0;let r=Math.imul(i^i>>>15,1|i);return r=r+Math.imul(r^r>>>7,61|r)^r,(r^r>>>14)>>>1}function a(r,l){return r+o()%(l+1-r)}function n(r,l){let s=o()%l;return s<r?r:s}function e(){return n(O,Q)}return{nextUint31:o,randInt:a,randIntMinCap:n,randAscii:e}}var q=class{data;cols;rows;dropCount=0;dropRatio;errorRatio;rng;constructor(i,o,a){this.rows=Math.max(1,i|0),this.cols=Math.max(1,o|0),this.dropRatio=Ue*Me,this.errorRatio=Ge*Pe;let n=(Date.now()^Math.random()*4294967295>>>0)>>>0;this.rng=ee(a!==void 0?a:n),this.data=new Uint16Array(this.rows*this.cols),this.fill(),this.rain()}resize(i,o){let a=Math.max(1,i|0),n=Math.max(1,o|0),e=a*n;e>this.data.length&&(this.data=new Uint16Array(e)),this.rows=a,this.cols=n,this.dropCount=0,this.fill(),this.rain()}fill(){let i=this.rows*this.cols;for(let o=0;o<i;o++)this.data[o]=Y(this.rng.randAscii(),k,0)}rain(){let i=this.rows*this.cols,o=Math.floor(i*this.dropRatio);for(let a=0;a<o;a++){let n=this.rng.randInt(0,this.cols-1),e=this.rng.randInt(0,this.rows-1);this.addDrop(e,n,this.rng.randInt(xe,ve))}}glitch(){let i=this.rows*this.cols,o=Math.floor(this.errorRatio*i);for(let a=0;a<o;a++){let n=this.rng.nextUint31()%this.rows,e=this.rng.nextUint31()%this.cols,r=n*this.cols+e,l=this.data[r];this.data[r]=Y(this.rng.randAscii(),N(l),K(l))}}update(){for(let n=0;n<this.cols;n++)this.dropCount-=this.moveColumn(n);let o=this.cols*this.rows*this.dropRatio-this.dropCount,a=Math.ceil(o/this.rows);for(let n=0;n<=a;n++)this.addDrop(0,this.rng.randInt(0,this.cols-1),this.rng.randInt(xe,ve))}step(){this.glitch(),this.update()}putCellDrop(i,o,a){if(i<0||i>=this.rows||o<0||o>=this.cols)return;let n=i*this.cols+o,e=B(this.data[n]);this.data[n]=Y(e,W,a)}putCellTail(i,o,a,n){if(i<0||i>=this.rows||o<0||o>=this.cols)return;let e=n/a,r=Math.ceil((Ie-1)*e),l=i*this.cols+o,s=B(this.data[l]);this.data[l]=Y(s,he,r)}addDrop(i,o,a){for(let n=0,e=i;n<=a&&!(e<0);n++,e--)e>=this.rows||(n===0?(this.putCellDrop(e,o,a),this.dropCount+=1):this.putCellTail(e,o,a,n))}moveColumn(i){let o=0,a=0,n=k,e=(this.rows-1)*this.cols+i,r=N(this.data[e])===W?1:0;for(let l=this.rows-1;l>=0;l--){let s=l*this.cols+i,g=this.data[s];n=N(g);let x=K(g);if(n!==k){if(l+1<this.rows){let v=s+this.cols,m=B(this.data[v]);this.data[v]=Y(m,n,x)}this.data[s]=Y(B(g),k,0),n===W?(o=x,a=0):n===he&&o>0&&(a+=1)}}return n!==k&&a<o&&this.putCellTail(0,i,o,a+1),r}};function ge(t,i){let o=t.getContext("2d",{alpha:!1,desynchronized:!0})??t.getContext("2d",{alpha:!1});if(!o)return null;let a=i,n=null,e=new Uint16Array(0),r=!0;function l(s){if(a=s,t.width=s.canvasW,t.height=s.canvasH,n=pe(s),!n)return!1;let g=s.cols*s.rows;return e.length<g&&(e=new Uint16Array(g)),e.fill(0),o.fillStyle=X,o.fillRect(0,0,s.canvasW,s.canvasH),r=!0,!0}return l(i)?{kind:"canvas2d",resize(s){l(s)},render(s,g,x){if(!n)return;let v=Math.min(s.length,g*x),m=a.cellPxW,d=a.cellPxH,y=a.originX,E=a.originY,f=H*d;o.fillStyle=X;for(let p=0;p<v;p++){let h=s[p],c=e[p];if(!r&&h===c)continue;let A=N(c)!==k&&B(c)>32,C=N(h),L=B(h),T=p%g,u=p/g|0,w=y+T*m,R=E+u*d;if(C===k||L<=32||L>126){(A||r)&&o.fillRect(w,R,m,d),e[p]=h;continue}let P=C===W?0:Math.min(K(h),5),U=L-O,G=U%M*m,S=P*f+(U/M|0)*d;o.drawImage(n,G,S,m,d,w,R,m,d),e[p]=h}r=!1},dispose(){n=null,e=new Uint16Array(0)}}:null}var te="fakesteak-css-fallback-styles";function Be(t){let i=t.getElementById(te);return i||(i=t.createElement("style"),i.id=te,i.textContent=`
@keyframes fs-css-fall {
  from { transform: translate3d(0, -105%, 0); }
  to   { transform: translate3d(0, 105vh, 0); }
}
.fs-css-root {
  position: fixed;
  inset: 0;
  overflow: hidden;
  background: ${X};
  contain: strict;
  font-family: ${z};
  font-weight: 700;
  pointer-events: none;
}
.fs-css-col {
  position: absolute;
  top: 0;
  display: flex;
  flex-direction: column;
  line-height: 1.25;
  white-space: pre;
  text-align: center;
  contain: layout style paint;
  will-change: transform;
}
.fs-css-static {
  animation: none !important;
}
`,(t.head??t.documentElement).appendChild(i)),i}function ne(t,i,o){let a=t.ownerDocument;Be(a);let n=a.createElement("div");n.className="fs-css-root",n.setAttribute("aria-hidden","true"),t.appendChild(n);let e=ee(Date.now());function r(l){n.textContent="";let s=Math.min(Math.max(14,Math.floor(l.cols*.55)),48);n.style.fontSize=`${l.fontSizeCss}px`;let x=l.canvasW/l.dpr/s;for(let v=0;v<s;v++){let m=a.createElement("div");m.className=o?"fs-css-col fs-css-static":"fs-css-col",m.style.left=`${Math.round(v*x)}px`,m.style.width=`${Math.ceil(x)}px`;let d=e.randInt(14,34),y=[{color:D[5],count:Math.max(2,Math.floor(d*.22))},{color:D[4],count:Math.max(2,Math.floor(d*.22))},{color:D[3],count:Math.max(2,Math.floor(d*.22))},{color:D[2],count:Math.max(2,Math.floor(d*.18))},{color:D[1],count:Math.max(1,Math.floor(d*.12))},{color:D[0],count:1}];for(let E of y){let f=a.createElement("span");f.style.color=E.color;let p="";for(let h=0;h<E.count;h++){let c=e.randAscii();p+=c===32?`\xA0
`:`${String.fromCharCode(c)}
`}f.textContent=p.slice(0,-1),m.appendChild(f)}if(o){let E=e.randInt(-10,75);m.style.transform=`translate3d(0, ${E}vh, 0)`}else{let E=(e.randInt(45,110)/10).toFixed(1),f=-(e.randInt(0,100)/10).toFixed(1);m.style.animation=`fs-css-fall ${E}s linear ${f}s infinite`}n.appendChild(m)}}return r(i),{kind:"css",resize(l){r(l)},render(){},dispose(){n.remove(),a.getElementById(te)?.remove()}}}var Fe=`
attribute vec2 a_pos;
void main() {
  gl_Position = vec4(a_pos, 0.0, 1.0);
}
`,Oe=`
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif

uniform sampler2D u_atlas;
uniform sampler2D u_cells;
uniform vec2 u_canvasSize;
uniform vec2 u_gridSize;
uniform vec2 u_cellPx;
uniform vec2 u_origin;
uniform vec2 u_atlasGrid;

vec3 pickColor(float idx) {
  if (idx < 0.5) return vec3(1.0, 1.0, 1.0);
  if (idx < 1.5) return vec3(0.0, 1.0, 0.5294118);
  if (idx < 2.5) return vec3(0.0, 0.8431373, 0.3725490);
  if (idx < 3.5) return vec3(0.0, 0.6862745, 0.3725490);
  if (idx < 4.5) return vec3(0.0, 0.5294118, 0.3725490);
  return vec3(0.2666667, 0.2666667, 0.2666667);
}

void main() {
  vec2 pixel = vec2(gl_FragCoord.x, u_canvasSize.y - gl_FragCoord.y);
  vec2 local = pixel - u_origin;
  if (local.x < 0.0 || local.y < 0.0) {
    gl_FragColor = vec4(0.0, 0.0, 0.0, 1.0);
    return;
  }

  vec2 cellCoord = floor(local / u_cellPx);
  if (cellCoord.x >= u_gridSize.x || cellCoord.y >= u_gridSize.y) {
    gl_FragColor = vec4(0.0, 0.0, 0.0, 1.0);
    return;
  }

  vec2 cellUv = (cellCoord + 0.5) / u_gridSize;
  vec4 data = floor(texture2D(u_cells, cellUv) * 255.0 + 0.5);

  float ascii = data.r;
  float state = data.g;
  if (state < 0.5 || ascii < 32.5 || ascii > 126.5) {
    gl_FragColor = vec4(0.0, 0.0, 0.0, 1.0);
    return;
  }

  float g = ascii - 32.0;
  float gx = mod(g, 16.0);
  float gy = floor(g / 16.0);
  vec2 inCell = fract(local / u_cellPx);
  vec2 atlasUv = (vec2(gx, gy) + inCell) / u_atlasGrid;

  float alpha = texture2D(u_atlas, atlasUv).a;
  vec3 color = pickColor(data.b);
  gl_FragColor = vec4(color * alpha, 1.0);
}
`;function Ee(t,i,o){let a=t.createShader(i);return a?(t.shaderSource(a,o),t.compileShader(a),t.getShaderParameter(a,t.COMPILE_STATUS)?a:(t.deleteShader(a),null)):null}function Ne(t,i,o){let a=Ee(t,t.VERTEX_SHADER,i),n=Ee(t,t.FRAGMENT_SHADER,o);if(!a||!n)return a&&t.deleteShader(a),n&&t.deleteShader(n),null;let e=t.createProgram();return e?(t.attachShader(e,a),t.attachShader(e,n),t.linkProgram(e),t.deleteShader(a),t.deleteShader(n),t.getProgramParameter(e,t.LINK_STATUS)?e:(t.deleteProgram(e),null)):(t.deleteShader(a),t.deleteShader(n),null)}function be(t,i,o,a){let n={alpha:!1,antialias:!1,depth:!1,stencil:!1,powerPreference:"default",preserveDrawingBuffer:!0,failIfMajorPerformanceCaveat:!0},e=t.getContext(o,n);if(!e)return null;let r=Ne(e,Fe,Oe);if(!r)return null;let l=e.getAttribLocation(r,"a_pos"),s=e.getUniformLocation(r,"u_atlas"),g=e.getUniformLocation(r,"u_cells"),x=e.getUniformLocation(r,"u_canvasSize"),v=e.getUniformLocation(r,"u_gridSize"),m=e.getUniformLocation(r,"u_cellPx"),d=e.getUniformLocation(r,"u_origin"),y=e.getUniformLocation(r,"u_atlasGrid"),E=e.createBuffer(),f=e.createTexture(),p=e.createTexture();if(!E||!f||!p)return E&&e.deleteBuffer(E),f&&e.deleteTexture(f),p&&e.deleteTexture(p),e.deleteProgram(r),null;e.useProgram(r),e.bindBuffer(e.ARRAY_BUFFER,E),e.bufferData(e.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),e.STATIC_DRAW),e.enableVertexAttribArray(l),e.vertexAttribPointer(l,2,e.FLOAT,!1,0,0),e.pixelStorei(e.UNPACK_ALIGNMENT,1),e.activeTexture(e.TEXTURE0),e.bindTexture(e.TEXTURE_2D,f),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,e.NEAREST),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MAG_FILTER,e.NEAREST),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_S,e.CLAMP_TO_EDGE),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_T,e.CLAMP_TO_EDGE),e.uniform1i(s,0),e.activeTexture(e.TEXTURE1),e.bindTexture(e.TEXTURE_2D,p),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,e.NEAREST),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MAG_FILTER,e.NEAREST),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_S,e.CLAMP_TO_EDGE),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_T,e.CLAMP_TO_EDGE),e.uniform1i(g,1),e.uniform2f(y,M,H);let h=!1,c=new Uint8Array(0),A=0,C=0,L=u=>{u.preventDefault(),h||a?.()};t.addEventListener("webglcontextlost",L);function T(u){t.width=u.canvasW,t.height=u.canvasH,e.viewport(0,0,u.canvasW,u.canvasH);let w=V(u);if(!w)return!1;e.activeTexture(e.TEXTURE0),e.bindTexture(e.TEXTURE_2D,f),e.texImage2D(e.TEXTURE_2D,0,e.RGBA,w.width,w.height,0,e.RGBA,e.UNSIGNED_BYTE,w.pixels);let R=u.cols*u.rows*4;return R>c.length&&(c=new Uint8Array(R)),c.fill(0),A=u.cols,C=u.rows,e.activeTexture(e.TEXTURE1),e.bindTexture(e.TEXTURE_2D,p),e.texImage2D(e.TEXTURE_2D,0,e.RGBA,A,C,0,e.RGBA,e.UNSIGNED_BYTE,c.subarray(0,R)),e.uniform2f(x,u.canvasW,u.canvasH),e.uniform2f(v,u.cols,u.rows),e.uniform2f(m,u.cellPxW,u.cellPxH),e.uniform2f(d,u.originX,u.originY),!0}return T(i)?{kind:o,resize(u){h||e.isContextLost()||T(u)},render(u,w,R){if(h||e.isContextLost()||w!==A||R!==C)return;let P=w*R;for(let U=0;U<P;U++){let G=u[U],S=N(G),I=U*4;S===k?(c[I]=32,c[I+1]=0,c[I+2]=0,c[I+3]=255):(c[I]=B(G),c[I+1]=S,c[I+2]=S===W?0:Math.min(K(G),5),c[I+3]=255)}e.activeTexture(e.TEXTURE1),e.bindTexture(e.TEXTURE_2D,p),e.texSubImage2D(e.TEXTURE_2D,0,0,0,w,R,e.RGBA,e.UNSIGNED_BYTE,c.subarray(0,P*4)),e.drawArrays(e.TRIANGLES,0,3)},dispose(){h||(h=!0,t.removeEventListener("webglcontextlost",L),e.deleteBuffer(E),e.deleteTexture(f),e.deleteTexture(p),e.deleteProgram(r),e.getExtension("WEBGL_lose_context")?.loseContext())}}:(t.removeEventListener("webglcontextlost",L),e.deleteBuffer(E),e.deleteTexture(f),e.deleteTexture(p),e.deleteProgram(r),null)}var Xe=`
struct Uniforms {
  gridSize : vec2<u32>,
  cellPx   : vec2<f32>,
  origin   : vec2<f32>,
  atlasDim : vec2<f32>,
};

@group(0) @binding(0) var<uniform> u : Uniforms;
@group(0) @binding(1) var<storage, read> cells : array<u32>;
@group(0) @binding(2) var atlasSampler : sampler;
@group(0) @binding(3) var atlasTex : texture_2d<f32>;

@vertex
fn vsMain(@builtin(vertex_index) vid : u32) -> @builtin(position) vec4<f32> {
  var pos = array<vec2<f32>, 3>(
    vec2<f32>(-1.0, -1.0),
    vec2<f32>( 3.0, -1.0),
    vec2<f32>(-1.0,  3.0)
  );
  return vec4<f32>(pos[vid], 0.0, 1.0);
}

fn paletteColor(idx : u32) -> vec3<f32> {
  switch (idx) {
    case 0u: { return vec3<f32>(1.0, 1.0, 1.0); }
    case 1u: { return vec3<f32>(0.0, 1.0, 0.5294118); }
    case 2u: { return vec3<f32>(0.0, 0.8431373, 0.3725490); }
    case 3u: { return vec3<f32>(0.0, 0.6862745, 0.3725490); }
    case 4u: { return vec3<f32>(0.0, 0.5294118, 0.3725490); }
    default: { return vec3<f32>(0.2666667, 0.2666667, 0.2666667); }
  }
}

@fragment
fn fsMain(@builtin(position) fragCoord : vec4<f32>) -> @location(0) vec4<f32> {
  let local = fragCoord.xy - u.origin;
  if (local.x < 0.0 || local.y < 0.0) {
    return vec4<f32>(0.0, 0.0, 0.0, 1.0);
  }

  let col = u32(floor(local.x / u.cellPx.x));
  let row = u32(floor(local.y / u.cellPx.y));
  if (col >= u.gridSize.x || row >= u.gridSize.y) {
    return vec4<f32>(0.0, 0.0, 0.0, 1.0);
  }

  let cell = cells[row * u.gridSize.x + col];
  let state = (cell >> 8u) & 3u;
  if (state == 0u) {
    return vec4<f32>(0.0, 0.0, 0.0, 1.0);
  }

  let ascii = cell & 255u;
  if (ascii <= 32u || ascii > 126u) {
    return vec4<f32>(0.0, 0.0, 0.0, 1.0);
  }

  let rawColor = select((cell >> 10u) & 63u, 0u, state == 1u);
  let colorIdx = min(rawColor, 5u);

  let g = ascii - 32u;
  let gx = f32(g % 16u);
  let gy = f32(g / 16u);
  let inCell = fract(local / u.cellPx);
  let uv = (vec2<f32>(gx, gy) + inCell) / u.atlasDim;

  let alpha = textureSampleLevel(atlasTex, atlasSampler, uv, 0.0).a;
  return vec4<f32>(paletteColor(colorIdx) * alpha, 1.0);
}
`;function We(t){let i=t.info;if(i?.isFallbackAdapter||t.isFallbackAdapter)return!0;let o=`${i?.architecture??""} ${i?.description??""}`;return/swiftshader|llvmpipe|softpipe|basic render/i.test(o)}async function Ae(t,i,o){let a=navigator.gpu;if(!a)return null;let n=null;try{n=await a.requestAdapter({powerPreference:"low-power"})}catch{return null}if(!n||We(n))return null;let e;try{e=await n.requestDevice()}catch{return null}let r=t.getContext("webgpu");if(!r)return e.destroy(),null;let l=a.getPreferredCanvasFormat(),s=!1;e.lost.then(()=>{s||o?.()});let g=e.createShaderModule({code:Xe}),x=e.createRenderPipeline({layout:"auto",vertex:{module:g,entryPoint:"vsMain"},fragment:{module:g,entryPoint:"fsMain",targets:[{format:l}]},primitive:{topology:"triangle-list"}}),v=new ArrayBuffer(32),m=new Uint32Array(v),d=new Float32Array(v),y=e.createBuffer({size:32,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),E=e.createSampler({magFilter:"nearest",minFilter:"nearest"}),f=0,p=new Uint32Array(0),h=null,c=null,A=null;function C(T){t.width=T.canvasW,t.height=T.canvasH,r.configure({device:e,format:l,alphaMode:"opaque"});let u=V(T);if(!u)return!1;c?.destroy(),c=e.createTexture({size:[u.width,u.height,1],format:"rgba8unorm",usage:GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.COPY_DST}),e.queue.writeTexture({texture:c},u.pixels.buffer,{bytesPerRow:u.width*4},{width:u.width,height:u.height});let w=Math.max(1,T.cols*T.rows);return(w>f||!h)&&(h?.destroy(),f=Math.max(w,256),p=new Uint32Array(f),h=e.createBuffer({size:f*4,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST})),m[0]=T.cols,m[1]=T.rows,d[2]=T.cellPxW,d[3]=T.cellPxH,d[4]=T.originX,d[5]=T.originY,d[6]=M,d[7]=H,e.queue.writeBuffer(y,0,v),A=e.createBindGroup({layout:x.getBindGroupLayout(0),entries:[{binding:0,resource:{buffer:y}},{binding:1,resource:{buffer:h}},{binding:2,resource:E},{binding:3,resource:c.createView()}]}),!0}function L(){c?.destroy(),c=null,h?.destroy(),h=null,y.destroy(),r?.unconfigure(),e.destroy()}return C(i)?{kind:"webgpu",resize(T){s||C(T)},render(T,u,w){if(s||!A||!h)return;let R=Math.min(T.length,u*w,f);for(let S=0;S<R;S++)p[S]=T[S];e.queue.writeBuffer(h,0,p.buffer,0,R*4);let P=e.createCommandEncoder(),U=r.getCurrentTexture().createView(),G=P.beginRenderPass({colorAttachments:[{view:U,loadOp:"clear",storeOp:"store",clearValue:{r:0,g:0,b:0,a:1}}]});G.setPipeline(x),G.setBindGroup(0,A),G.draw(3),G.end(),e.queue.submit([P.finish()])},dispose(){s||(s=!0,L())}}:(L(),null)}var ze=["webgpu","webgl2","webgl","canvas2d","css"];async function we(t){let i=t.order??ze,o=t.container.ownerDocument;for(let n of i){if(n==="css")return{renderer:ne(t.container,t.layout,t.reducedMotion),canvas:null};let e=o.createElement("canvas");e.setAttribute("aria-hidden","true"),e.style.cssText="display:block;width:100%;height:100%;background:#000000;",t.container.appendChild(e);let r=null;try{n==="webgpu"?r=await Ae(e,t.layout,t.onContextLost):n==="webgl2"||n==="webgl"?r=be(e,t.layout,n,t.onContextLost):n==="canvas2d"&&(r=ge(e,t.layout))}catch{r=null}if(r)return{renderer:r,canvas:e};e.remove()}return{renderer:ne(t.container,t.layout,t.reducedMotion),canvas:null}}var Ye=180,Ke=6,$e=350;function _e(t,i){if(typeof t!="number"||!Number.isFinite(t)||t<=0)throw new RangeError("fakesteak timeoutSeconds must be a positive finite number");if(typeof window>"u"||typeof document>"u")return()=>{};let o=t*1e3,a=me(),n=typeof window.matchMedia=="function"?window.matchMedia("(prefers-reduced-motion: reduce)"):null,e=!1,r=!1,l=0,s=0,g=-1/0,x=null,v=null,m=null,d=null,y=null,E=null,f=null,p=null,h=null,c=null,A=null,C=i?.order;function L(){y!==null&&(clearTimeout(y),y=null)}function T(){E!==null&&(clearTimeout(E),E=null),p!==null&&typeof cancelAnimationFrame=="function"&&(cancelAnimationFrame(p),p=null)}function u(){L(),!(e||r)&&document.visibilityState!=="hidden"&&(y=setTimeout(()=>{y=null,G()},o))}function w(){return fe(window.innerWidth||document.documentElement.clientWidth||800,window.innerHeight||document.documentElement.clientHeight||600,window.devicePixelRatio||1,a)}function R(){!c||!A||e||!r||c.render(A.data,A.cols,A.rows)}function P(){T(),!(e||!r||!c||!A)&&document.visibilityState!=="hidden"&&(n?.matches||c.kind!=="css"&&(E=setTimeout(()=>{E=null,!(e||!r||!A||!c)&&(A.step(),typeof requestAnimationFrame=="function"?p=requestAnimationFrame(()=>{p=null,R(),P()}):(R(),P()))},Te)))}async function U(b,_,F){let ue=!!n?.matches,ye=()=>{if(b!==l||e||!r||!c||!h)return;let Re=c.kind;c.dispose(),c=null,h.textContent="";let de=(C??["webgpu","webgl2","webgl","canvas2d","css"]).filter(Se=>Se!==Re);C=de.length>0?de:["css"],U(b,_,w())},{renderer:Z}=await we({container:_,layout:F,reducedMotion:ue,onContextLost:ye,...C?{order:C}:{}});if(b!==l||e||!r){Z.dispose();return}c=Z,_.dataset.renderer=Z.kind,R(),P()}async function G(){if(e||r||document.visibilityState==="hidden"||!document.body)return;r=!0;let b=++l;s=performance.now(),m=x,d=v;let _=document.createElement("div");_.setAttribute("aria-hidden","true"),_.dataset.fakesteak="active",_.style.cssText=`position:fixed;inset:0;z-index:2147483647;background:${X};overflow:hidden;touch-action:none;user-select:none;pointer-events:auto;`,document.body.appendChild(_),h=_;let F=w();A=new q(F.rows,F.cols),await U(b,_,F)}function S(){r&&(r=!1,l++,T(),f!==null&&(clearTimeout(f),f=null),c&&(c.dispose(),c=null),h&&(h.remove(),h=null),A=null,m=null,d=null,u())}function I(b){let _=b,F=typeof _.clientX=="number"&&typeof _.clientY=="number";if(F&&(x=_.clientX,v=_.clientY),!r){u();return}if(performance.now()-s<Ye)return;if(!F){S();return}if(m===null||d===null){m=_.clientX,d=_.clientY;return}Math.hypot(_.clientX-m,_.clientY-d)>=Ke&&S()}function re(b){r?((b.type==="pointerdown"||b.type==="touchstart"||b.type==="mousedown")&&(g=performance.now()),S()):u()}function oe(b){performance.now()-g<$e&&(b.preventDefault(),b.stopPropagation(),g=-1/0)}function ie(){document.visibilityState==="hidden"?(L(),T()):r?P():u()}function ae(){if(!r||!c||!A){u();return}f!==null&&clearTimeout(f),f=setTimeout(()=>{if(f=null,!r||!c||!A||e)return;let b=w();A.resize(b.rows,b.cols),c.resize(b),R()},80)}function se(){r&&(n?.matches?T():P())}let $={passive:!0,capture:!0},le=["pointermove","mousemove"],ce=["pointerdown","mousedown","keydown","wheel","touchstart","touchmove","scroll"];for(let b of le)window.addEventListener(b,I,$);for(let b of ce)window.addEventListener(b,re,$);return window.addEventListener("click",oe,{capture:!0}),window.addEventListener("resize",ae,{passive:!0}),document.addEventListener("visibilitychange",ie),n?.addEventListener?.("change",se),u(),()=>{if(!e){e=!0,L(),T(),f!==null&&clearTimeout(f);for(let b of le)window.removeEventListener(b,I,$);for(let b of ce)window.removeEventListener(b,re,$);window.removeEventListener("click",oe,{capture:!0}),window.removeEventListener("resize",ae),document.removeEventListener("visibilitychange",ie),n?.removeEventListener?.("change",se),S()}}}function j(t){return _e(t)}if(typeof window<"u"){window.fakesteak=j;let t=document.currentScript,i=t?.dataset.timeout??t?.dataset.seconds;if(i!==void 0){let o=Number(i);if(Number.isFinite(o)&&o>0){let a=()=>j(o);document.readyState==="loading"?document.addEventListener("DOMContentLoaded",a,{once:!0}):a()}}}var St=j;})();
//# sourceMappingURL=fakesteak.iife.js.map
