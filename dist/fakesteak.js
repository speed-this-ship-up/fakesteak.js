var N="#000000",D=["#ffffff","#00ff87","#00d75f","#00af5f","#00875f","#444444"],Ve=new Float32Array([1,1,1,0,1,.5294117647058824,0,.8431372549019608,.37254901960784315,0,.6862745098039216,.37254901960784315,0,.5294117647058824,.37254901960784315,.26666666666666666,.26666666666666666,.26666666666666666]),X=32,Z=126,Q=Z-X+1,M=16,B=6,z="'IBM Plex Mono', ui-monospace, 'Cascadia Mono', 'SFMono-Regular', Menlo, Consolas, monospace";function Se(t,o){return Math.min(t,o)<500?14:t>=2e3?18:16}function de(t,o,i,a){let r=Math.max(1,Math.floor(t)),e=Math.max(1,Math.floor(o)),n=Math.min(Math.max(Number.isFinite(i)&&i>0?i:1,1),2),l=Se(r,e),s=Math.round(l*n),g=a?a(s):s*.6,x=Math.max(6,Math.round(g)),v=Math.max(10,Math.round(s*1.25)),m=Math.max(x*8,Math.floor(r*n)),d=Math.max(v*8,Math.floor(e*n)),R=Math.max(8,Math.floor(m/x)),E=Math.max(8,Math.floor(d/v)),f=Math.floor((m-R*x)/2),p=Math.floor((d-E*v)/2);return{cols:R,rows:E,cellCssW:x/n,cellCssH:v/n,cellPxW:x,cellPxH:v,canvasW:m,canvasH:d,originX:f,originY:p,dpr:n,fontSizeCss:l,fontPx:s}}function fe(){let t=null;try{t=document.createElement("canvas").getContext("2d")}catch{t=null}return o=>{if(!t)return o*.6;t.font=`700 ${o}px ${z}`;let i=t.measureText("W").width;return Number.isFinite(i)&&i>0?i:o*.6}}function V(t){let o=M*t.cellPxW,i=B*t.cellPxH,a=document.createElement("canvas");a.width=o,a.height=i;let r=a.getContext("2d",{willReadFrequently:!0});if(!r)return null;r.clearRect(0,0,o,i),r.font=`700 ${t.fontPx}px ${z}`,r.fillStyle="#ffffff",r.textAlign="center",r.textBaseline="middle";let e=t.cellPxW*.5,n=t.cellPxH*.54;for(let s=1;s<Q;s++){let g=s%M,x=Math.floor(s/M),v=String.fromCharCode(X+s);r.fillText(v,g*t.cellPxW+e,x*t.cellPxH+n)}let l=r.getImageData(0,0,o,i);return{canvas:a,width:o,height:i,pixels:new Uint8Array(l.data.buffer,l.data.byteOffset,l.data.byteLength)}}function me(t){let o=B*t.cellPxH,i=M*t.cellPxW,a=o*D.length,r=document.createElement("canvas");r.width=i,r.height=a;let e=r.getContext("2d");if(!e)return null;e.fillStyle="#000000",e.fillRect(0,0,i,a),e.font=`700 ${t.fontPx}px ${z}`,e.textAlign="center",e.textBaseline="middle";let n=t.cellPxW*.5,l=t.cellPxH*.54;for(let s=0;s<D.length;s++){e.fillStyle=D[s];let g=s*o;for(let x=1;x<Q;x++){let v=x%M,m=Math.floor(x/M),d=String.fromCharCode(X+x);e.fillText(d,v*t.cellPxW+n,g+m*t.cellPxH+l)}}return r}var H=0,W=1,pe=2,he=8,xe=63,Ce=10,Le=10,Me=2,ve=1e3/Ce,Pe=.001,Ue=.01,Ge=6,Ie=255,De=768,He=64512;function Y(t,o,i){return(i&63)<<10|(o&3)<<8|t&255}function k(t){return t&Ie}function F(t){return(t&De)>>8}function K(t){return(t&He)>>10}function J(t){let o=t>>>0||2654435769;function i(){o=o+1831565813|0;let n=Math.imul(o^o>>>15,1|o);return n=n+Math.imul(n^n>>>7,61|n)^n,(n^n>>>14)>>>1}function a(n,l){return n+i()%(l+1-n)}function r(n,l){let s=i()%l;return s<n?n:s}function e(){return r(X,Z)}return{nextUint31:i,randInt:a,randIntMinCap:r,randAscii:e}}var q=class{data;cols;rows;dropCount=0;dropRatio;errorRatio;rng;constructor(o,i,a){this.rows=Math.max(1,o|0),this.cols=Math.max(1,i|0),this.dropRatio=Pe*Le,this.errorRatio=Ue*Me;let r=(Date.now()^Math.random()*4294967295>>>0)>>>0;this.rng=J(a!==void 0?a:r),this.data=new Uint16Array(this.rows*this.cols),this.fill(),this.rain()}resize(o,i){let a=Math.max(1,o|0),r=Math.max(1,i|0),e=a*r;e>this.data.length&&(this.data=new Uint16Array(e)),this.rows=a,this.cols=r,this.dropCount=0,this.fill(),this.rain()}fill(){let o=this.rows*this.cols;for(let i=0;i<o;i++)this.data[i]=Y(this.rng.randAscii(),H,0)}rain(){let o=this.rows*this.cols,i=Math.floor(o*this.dropRatio);for(let a=0;a<i;a++){let r=this.rng.randInt(0,this.cols-1),e=this.rng.randInt(0,this.rows-1);this.addDrop(e,r,this.rng.randInt(he,xe))}}glitch(){let o=this.rows*this.cols,i=Math.floor(this.errorRatio*o);for(let a=0;a<i;a++){let r=this.rng.nextUint31()%this.rows,e=this.rng.nextUint31()%this.cols,n=r*this.cols+e,l=this.data[n];this.data[n]=Y(this.rng.randAscii(),F(l),K(l))}}update(){for(let r=0;r<this.cols;r++)this.dropCount-=this.moveColumn(r);let i=this.cols*this.rows*this.dropRatio-this.dropCount,a=Math.ceil(i/this.rows);for(let r=0;r<=a;r++)this.addDrop(0,this.rng.randInt(0,this.cols-1),this.rng.randInt(he,xe))}step(){this.glitch(),this.update()}putCellDrop(o,i,a){if(o<0||o>=this.rows||i<0||i>=this.cols)return;let r=o*this.cols+i,e=k(this.data[r]);this.data[r]=Y(e,W,a)}putCellTail(o,i,a,r){if(o<0||o>=this.rows||i<0||i>=this.cols)return;let e=r/a,n=Math.ceil((Ge-1)*e),l=o*this.cols+i,s=k(this.data[l]);this.data[l]=Y(s,pe,n)}addDrop(o,i,a){for(let r=0,e=o;r<=a&&!(e<0);r++,e--)e>=this.rows||(r===0?(this.putCellDrop(e,i,a),this.dropCount+=1):this.putCellTail(e,i,a,r))}moveColumn(o){let i=0,a=0,r=H,e=(this.rows-1)*this.cols+o,n=F(this.data[e])===W?1:0;for(let l=this.rows-1;l>=0;l--){let s=l*this.cols+o,g=this.data[s];r=F(g);let x=K(g);if(r!==H){if(l+1<this.rows){let v=s+this.cols,m=k(this.data[v]);this.data[v]=Y(m,r,x)}this.data[s]=Y(k(g),H,0),r===W?(i=x,a=0):r===pe&&i>0&&(a+=1)}}return r!==H&&a<i&&this.putCellTail(0,o,i,a+1),n}};function Te(t,o){let i=t.getContext("2d",{alpha:!1,desynchronized:!0})??t.getContext("2d",{alpha:!1});if(!i)return null;let a=o,r=null,e=new Uint16Array(0),n=!0;function l(s){if(a=s,t.width=s.canvasW,t.height=s.canvasH,r=me(s),!r)return!1;let g=s.cols*s.rows;return e.length<g&&(e=new Uint16Array(g)),e.fill(0),i.fillStyle=N,i.fillRect(0,0,s.canvasW,s.canvasH),n=!0,!0}return l(o)?{kind:"canvas2d",resize(s){l(s)},render(s,g,x){if(!r)return;let v=Math.min(s.length,g*x),m=a.cellPxW,d=a.cellPxH,R=a.originX,E=a.originY,f=B*d;i.fillStyle=N;for(let p=0;p<v;p++){let h=s[p],c=e[p];if(!n&&h===c)continue;let A=F(c)!==H&&k(c)>32,C=F(h),L=k(h),T=p%g,u=p/g|0,_=R+T*m,y=E+u*d;if(C===H||L<=32||L>126){(A||n)&&i.fillRect(_,y,m,d),e[p]=h;continue}let P=C===W?0:Math.min(K(h),5),U=L-X,G=U%M*m,S=P*f+(U/M|0)*d;i.drawImage(r,G,S,m,d,_,y,m,d),e[p]=h}n=!1},dispose(){r=null,e=new Uint16Array(0)}}:null}var ee="fakesteak-css-fallback-styles";function Be(t){let o=t.getElementById(ee);return o||(o=t.createElement("style"),o.id=ee,o.textContent=`
@keyframes fs-css-fall {
  from { transform: translate3d(0, -105%, 0); }
  to   { transform: translate3d(0, 105vh, 0); }
}
.fs-css-root {
  position: fixed;
  inset: 0;
  overflow: hidden;
  background: ${N};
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
`,(t.head??t.documentElement).appendChild(o)),o}function te(t,o,i){let a=t.ownerDocument;Be(a);let r=a.createElement("div");r.className="fs-css-root",r.setAttribute("aria-hidden","true"),t.appendChild(r);let e=J(Date.now());function n(l){r.textContent="";let s=Math.min(Math.max(14,Math.floor(l.cols*.55)),48);r.style.fontSize=`${l.fontSizeCss}px`;let x=l.canvasW/l.dpr/s;for(let v=0;v<s;v++){let m=a.createElement("div");m.className=i?"fs-css-col fs-css-static":"fs-css-col",m.style.left=`${Math.round(v*x)}px`,m.style.width=`${Math.ceil(x)}px`;let d=e.randInt(14,34),R=[{color:D[5],count:Math.max(2,Math.floor(d*.22))},{color:D[4],count:Math.max(2,Math.floor(d*.22))},{color:D[3],count:Math.max(2,Math.floor(d*.22))},{color:D[2],count:Math.max(2,Math.floor(d*.18))},{color:D[1],count:Math.max(1,Math.floor(d*.12))},{color:D[0],count:1}];for(let E of R){let f=a.createElement("span");f.style.color=E.color;let p="";for(let h=0;h<E.count;h++){let c=e.randAscii();p+=c===32?`\xA0
`:`${String.fromCharCode(c)}
`}f.textContent=p.slice(0,-1),m.appendChild(f)}if(i){let E=e.randInt(-10,75);m.style.transform=`translate3d(0, ${E}vh, 0)`}else{let E=(e.randInt(45,110)/10).toFixed(1),f=-(e.randInt(0,100)/10).toFixed(1);m.style.animation=`fs-css-fall ${E}s linear ${f}s infinite`}r.appendChild(m)}}return n(o),{kind:"css",resize(l){n(l)},render(){},dispose(){r.remove(),a.getElementById(ee)?.remove()}}}var ke=`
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
`;function ge(t,o,i){let a=t.createShader(o);return a?(t.shaderSource(a,i),t.compileShader(a),t.getShaderParameter(a,t.COMPILE_STATUS)?a:(t.deleteShader(a),null)):null}function Xe(t,o,i){let a=ge(t,t.VERTEX_SHADER,o),r=ge(t,t.FRAGMENT_SHADER,i);if(!a||!r)return a&&t.deleteShader(a),r&&t.deleteShader(r),null;let e=t.createProgram();return e?(t.attachShader(e,a),t.attachShader(e,r),t.linkProgram(e),t.deleteShader(a),t.deleteShader(r),t.getProgramParameter(e,t.LINK_STATUS)?e:(t.deleteProgram(e),null)):(t.deleteShader(a),t.deleteShader(r),null)}function Ee(t,o,i,a){let r={alpha:!1,antialias:!1,depth:!1,stencil:!1,powerPreference:"default",preserveDrawingBuffer:!0,failIfMajorPerformanceCaveat:!0},e=t.getContext(i,r);if(!e)return null;let n=Xe(e,ke,Oe);if(!n)return null;let l=e.getAttribLocation(n,"a_pos"),s=e.getUniformLocation(n,"u_atlas"),g=e.getUniformLocation(n,"u_cells"),x=e.getUniformLocation(n,"u_canvasSize"),v=e.getUniformLocation(n,"u_gridSize"),m=e.getUniformLocation(n,"u_cellPx"),d=e.getUniformLocation(n,"u_origin"),R=e.getUniformLocation(n,"u_atlasGrid"),E=e.createBuffer(),f=e.createTexture(),p=e.createTexture();if(!E||!f||!p)return E&&e.deleteBuffer(E),f&&e.deleteTexture(f),p&&e.deleteTexture(p),e.deleteProgram(n),null;e.useProgram(n),e.bindBuffer(e.ARRAY_BUFFER,E),e.bufferData(e.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),e.STATIC_DRAW),e.enableVertexAttribArray(l),e.vertexAttribPointer(l,2,e.FLOAT,!1,0,0),e.pixelStorei(e.UNPACK_ALIGNMENT,1),e.activeTexture(e.TEXTURE0),e.bindTexture(e.TEXTURE_2D,f),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,e.NEAREST),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MAG_FILTER,e.NEAREST),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_S,e.CLAMP_TO_EDGE),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_T,e.CLAMP_TO_EDGE),e.uniform1i(s,0),e.activeTexture(e.TEXTURE1),e.bindTexture(e.TEXTURE_2D,p),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,e.NEAREST),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MAG_FILTER,e.NEAREST),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_S,e.CLAMP_TO_EDGE),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_T,e.CLAMP_TO_EDGE),e.uniform1i(g,1),e.uniform2f(R,M,B);let h=!1,c=new Uint8Array(0),A=0,C=0,L=u=>{u.preventDefault(),h||a?.()};t.addEventListener("webglcontextlost",L);function T(u){t.width=u.canvasW,t.height=u.canvasH,e.viewport(0,0,u.canvasW,u.canvasH);let _=V(u);if(!_)return!1;e.activeTexture(e.TEXTURE0),e.bindTexture(e.TEXTURE_2D,f),e.texImage2D(e.TEXTURE_2D,0,e.RGBA,_.width,_.height,0,e.RGBA,e.UNSIGNED_BYTE,_.pixels);let y=u.cols*u.rows*4;return y>c.length&&(c=new Uint8Array(y)),c.fill(0),A=u.cols,C=u.rows,e.activeTexture(e.TEXTURE1),e.bindTexture(e.TEXTURE_2D,p),e.texImage2D(e.TEXTURE_2D,0,e.RGBA,A,C,0,e.RGBA,e.UNSIGNED_BYTE,c.subarray(0,y)),e.uniform2f(x,u.canvasW,u.canvasH),e.uniform2f(v,u.cols,u.rows),e.uniform2f(m,u.cellPxW,u.cellPxH),e.uniform2f(d,u.originX,u.originY),!0}return T(o)?{kind:i,resize(u){h||e.isContextLost()||T(u)},render(u,_,y){if(h||e.isContextLost()||_!==A||y!==C)return;let P=_*y;for(let U=0;U<P;U++){let G=u[U],S=F(G),I=U*4;S===H?(c[I]=32,c[I+1]=0,c[I+2]=0,c[I+3]=255):(c[I]=k(G),c[I+1]=S,c[I+2]=S===W?0:Math.min(K(G),5),c[I+3]=255)}e.activeTexture(e.TEXTURE1),e.bindTexture(e.TEXTURE_2D,p),e.texSubImage2D(e.TEXTURE_2D,0,0,0,_,y,e.RGBA,e.UNSIGNED_BYTE,c.subarray(0,P*4)),e.drawArrays(e.TRIANGLES,0,3)},dispose(){h||(h=!0,t.removeEventListener("webglcontextlost",L),e.deleteBuffer(E),e.deleteTexture(f),e.deleteTexture(p),e.deleteProgram(n),e.getExtension("WEBGL_lose_context")?.loseContext())}}:(t.removeEventListener("webglcontextlost",L),e.deleteBuffer(E),e.deleteTexture(f),e.deleteTexture(p),e.deleteProgram(n),null)}var Fe=`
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
`;function Ne(t){let o=t.info;if(o?.isFallbackAdapter||t.isFallbackAdapter)return!0;let i=`${o?.architecture??""} ${o?.description??""}`;return/swiftshader|llvmpipe|softpipe|basic render/i.test(i)}async function be(t,o,i){let a=navigator.gpu;if(!a)return null;let r=null;try{r=await a.requestAdapter({powerPreference:"low-power"})}catch{return null}if(!r||Ne(r))return null;let e;try{e=await r.requestDevice()}catch{return null}let n=t.getContext("webgpu");if(!n)return e.destroy(),null;let l=a.getPreferredCanvasFormat(),s=!1;e.lost.then(()=>{s||i?.()});let g=e.createShaderModule({code:Fe}),x=e.createRenderPipeline({layout:"auto",vertex:{module:g,entryPoint:"vsMain"},fragment:{module:g,entryPoint:"fsMain",targets:[{format:l}]},primitive:{topology:"triangle-list"}}),v=new ArrayBuffer(32),m=new Uint32Array(v),d=new Float32Array(v),R=e.createBuffer({size:32,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),E=e.createSampler({magFilter:"nearest",minFilter:"nearest"}),f=0,p=new Uint32Array(0),h=null,c=null,A=null;function C(T){t.width=T.canvasW,t.height=T.canvasH,n.configure({device:e,format:l,alphaMode:"opaque"});let u=V(T);if(!u)return!1;c?.destroy(),c=e.createTexture({size:[u.width,u.height,1],format:"rgba8unorm",usage:GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.COPY_DST}),e.queue.writeTexture({texture:c},u.pixels.buffer,{bytesPerRow:u.width*4},{width:u.width,height:u.height});let _=Math.max(1,T.cols*T.rows);return(_>f||!h)&&(h?.destroy(),f=Math.max(_,256),p=new Uint32Array(f),h=e.createBuffer({size:f*4,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST})),m[0]=T.cols,m[1]=T.rows,d[2]=T.cellPxW,d[3]=T.cellPxH,d[4]=T.originX,d[5]=T.originY,d[6]=M,d[7]=B,e.queue.writeBuffer(R,0,v),A=e.createBindGroup({layout:x.getBindGroupLayout(0),entries:[{binding:0,resource:{buffer:R}},{binding:1,resource:{buffer:h}},{binding:2,resource:E},{binding:3,resource:c.createView()}]}),!0}function L(){c?.destroy(),c=null,h?.destroy(),h=null,R.destroy(),n?.unconfigure(),e.destroy()}return C(o)?{kind:"webgpu",resize(T){s||C(T)},render(T,u,_){if(s||!A||!h)return;let y=Math.min(T.length,u*_,f);for(let S=0;S<y;S++)p[S]=T[S];e.queue.writeBuffer(h,0,p.buffer,0,y*4);let P=e.createCommandEncoder(),U=n.getCurrentTexture().createView(),G=P.beginRenderPass({colorAttachments:[{view:U,loadOp:"clear",storeOp:"store",clearValue:{r:0,g:0,b:0,a:1}}]});G.setPipeline(x),G.setBindGroup(0,A),G.draw(3),G.end(),e.queue.submit([P.finish()])},dispose(){s||(s=!0,L())}}:(L(),null)}var We=["webgpu","webgl2","webgl","canvas2d","css"];async function Ae(t){let o=t.order??We,i=t.container.ownerDocument;for(let r of o){if(r==="css")return{renderer:te(t.container,t.layout,t.reducedMotion),canvas:null};let e=i.createElement("canvas");e.setAttribute("aria-hidden","true"),e.style.cssText="display:block;width:100%;height:100%;background:#000000;",t.container.appendChild(e);let n=null;try{r==="webgpu"?n=await be(e,t.layout,t.onContextLost):r==="webgl2"||r==="webgl"?n=Ee(e,t.layout,r,t.onContextLost):r==="canvas2d"&&(n=Te(e,t.layout))}catch{n=null}if(n)return{renderer:n,canvas:e};e.remove()}return{renderer:te(t.container,t.layout,t.reducedMotion),canvas:null}}var ze=180,Ye=6,Ke=350;function _e(t,o){if(typeof t!="number"||!Number.isFinite(t)||t<=0)throw new RangeError("fakesteak timeoutSeconds must be a positive finite number");if(typeof window>"u"||typeof document>"u")return()=>{};let i=t*1e3,a=fe(),r=typeof window.matchMedia=="function"?window.matchMedia("(prefers-reduced-motion: reduce)"):null,e=!1,n=!1,l=0,s=0,g=-1/0,x=null,v=null,m=null,d=null,R=null,E=null,f=null,p=null,h=null,c=null,A=null,C=o?.order;function L(){R!==null&&(clearTimeout(R),R=null)}function T(){E!==null&&(clearTimeout(E),E=null),p!==null&&typeof cancelAnimationFrame=="function"&&(cancelAnimationFrame(p),p=null)}function u(){L(),!(e||n)&&document.visibilityState!=="hidden"&&(R=setTimeout(()=>{R=null,G()},i))}function _(){return de(window.innerWidth||document.documentElement.clientWidth||800,window.innerHeight||document.documentElement.clientHeight||600,window.devicePixelRatio||1,a)}function y(){!c||!A||e||!n||c.render(A.data,A.cols,A.rows)}function P(){T(),!(e||!n||!c||!A)&&document.visibilityState!=="hidden"&&(r?.matches||c.kind!=="css"&&(E=setTimeout(()=>{E=null,!(e||!n||!A||!c)&&(A.step(),typeof requestAnimationFrame=="function"?p=requestAnimationFrame(()=>{p=null,y(),P()}):(y(),P()))},ve)))}async function U(b,w,O){let ce=!!r?.matches,we=()=>{if(b!==l||e||!n||!c||!h)return;let Re=c.kind;c.dispose(),c=null,h.textContent="";let ue=(C??["webgpu","webgl2","webgl","canvas2d","css"]).filter(ye=>ye!==Re);C=ue.length>0?ue:["css"],U(b,w,_())},{renderer:j}=await Ae({container:w,layout:O,reducedMotion:ce,onContextLost:we,...C?{order:C}:{}});if(b!==l||e||!n){j.dispose();return}c=j,w.dataset.renderer=j.kind,y(),P()}async function G(){if(e||n||document.visibilityState==="hidden"||!document.body)return;n=!0;let b=++l;s=performance.now(),m=x,d=v;let w=document.createElement("div");w.setAttribute("aria-hidden","true"),w.dataset.fakesteak="active",w.style.cssText=`position:fixed;inset:0;z-index:2147483647;background:${N};overflow:hidden;touch-action:none;user-select:none;pointer-events:auto;`,document.body.appendChild(w),h=w;let O=_();A=new q(O.rows,O.cols),await U(b,w,O)}function S(){n&&(n=!1,l++,T(),f!==null&&(clearTimeout(f),f=null),c&&(c.dispose(),c=null),h&&(h.remove(),h=null),A=null,m=null,d=null,u())}function I(b){let w=b,O=typeof w.clientX=="number"&&typeof w.clientY=="number";if(O&&(x=w.clientX,v=w.clientY),!n){u();return}if(performance.now()-s<ze)return;if(!O){S();return}if(m===null||d===null){m=w.clientX,d=w.clientY;return}Math.hypot(w.clientX-m,w.clientY-d)>=Ye&&S()}function re(b){n?((b.type==="pointerdown"||b.type==="touchstart"||b.type==="mousedown")&&(g=performance.now()),S()):u()}function ne(b){performance.now()-g<Ke&&(b.preventDefault(),b.stopPropagation(),g=-1/0)}function oe(){document.visibilityState==="hidden"?(L(),T()):n?P():u()}function ie(){if(!n||!c||!A){u();return}f!==null&&clearTimeout(f),f=setTimeout(()=>{if(f=null,!n||!c||!A||e)return;let b=_();A.resize(b.rows,b.cols),c.resize(b),y()},80)}function ae(){n&&(r?.matches?T():P())}let $={passive:!0,capture:!0},se=["pointermove","mousemove"],le=["pointerdown","mousedown","keydown","wheel","touchstart","touchmove","scroll"];for(let b of se)window.addEventListener(b,I,$);for(let b of le)window.addEventListener(b,re,$);return window.addEventListener("click",ne,{capture:!0}),window.addEventListener("resize",ie,{passive:!0}),document.addEventListener("visibilitychange",oe),r?.addEventListener?.("change",ae),u(),()=>{if(!e){e=!0,L(),T(),f!==null&&clearTimeout(f);for(let b of se)window.removeEventListener(b,I,$);for(let b of le)window.removeEventListener(b,re,$);window.removeEventListener("click",ne,{capture:!0}),window.removeEventListener("resize",ie),document.removeEventListener("visibilitychange",oe),r?.removeEventListener?.("change",ae),S()}}}function $e(t){return _e(t)}var Rt=$e;export{Rt as default,$e as initFakesteak};
//# sourceMappingURL=fakesteak.js.map
