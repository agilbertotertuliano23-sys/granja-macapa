import*as c from"../vendor/three.module.js";const C=`
uniform vec2 tamanho, direcao, deslocamento;
uniform float linha, raio, giro;
uniform int passe;
varying vec2 arte;
varying vec3 normalPapel;
varying float altura, distancia;
void main() {
  arte = uv;
  vec2 p = (vec2(uv.x, 1.0 - uv.y) - 0.5) * tamanho;
  float s = dot(p, direcao);
  distancia = linha - s;
  float t = clamp(distancia / raio, 0.0, 3.14159265);
  altura = raio * (1.0 - cos(t));
  normalPapel = vec3(direcao * sin(t), cos(t));
  if (distancia > 0.0) {
    float volta = linha - raio * sin(t) + max(0.0, distancia - 3.14159265 * raio);
    p += (volta - s) * direcao;
  }
  mat2 rotacao = mat2(cos(giro), sin(giro), -sin(giro), cos(giro));
  p = rotacao * p + deslocamento;
  normalPapel.xy = rotacao * normalPapel.xy;
  if (passe == 0 || passe == 2) p += vec2(0.32, 0.53) * (altura + 2.0);
  vec2 clip = p / (tamanho * 0.68);
  gl_Position = vec4(clip.x, -clip.y, -altura / 512.0, 1.0);
}`,I=`
uniform sampler2D imagem;
uniform int passe;
uniform float raio;
uniform vec2 luz;
varying vec2 arte;
varying vec3 normalPapel;
varying float altura, distancia;
void main() {
  if ((passe == 1 && distancia > 0.0) || (passe >= 2 && distancia <= 0.0)) discard;
  if (passe == 0 || passe == 2) {
    float nivel = log2(1.5 + altura * 0.35);
    float sombra = texture2D(imagem, arte, nivel).a;
    float opacidade = passe == 0 ? 0.20 : 0.32 * smoothstep(0.0, raio, altura);
    gl_FragColor = vec4(0.0, 0.0, 0.0, sombra * opacidade);
    return;
  }
  vec4 tinta = texture2D(imagem, arte);
  if (tinta.a < 0.01) discard;
  vec3 cor = tinta.rgb;
  if (passe == 3) {
    bool frente = normalPapel.z >= 0.0;
    vec3 n = normalize(frente ? normalPapel : -normalPapel);
    vec3 l = normalize(vec3(luz - (arte - 0.5) * 0.35, 1.0));
    float difusa = max(0.0, dot(n, l));
    float brilho = pow(max(dot(n, normalize(l + vec3(0.0, 0.0, 1.0))), 0.0), 48.0);
    float vinco = smoothstep(0.0, raio * 0.60, altura);
    vec3 verso = vec3(0.89, 0.87, 0.82);
    cor = frente ? mix(cor, cor * (0.60 + 0.40 * difusa), vinco)
                 : verso * (0.72 + 0.28 * difusa);
    cor += brilho * vinco * 0.26;
  }
  gl_FragColor = vec4(cor, tinta.a);
}`,g=(t,a=0,o=1)=>Math.min(o,Math.max(a,t)),b=matchMedia("(prefers-reduced-motion: reduce)"),M=[...document.querySelectorAll("[data-adesivo]")].map(t=>{const a=t.querySelector("img"),o=document.createElement("canvas");o.setAttribute("aria-hidden","true"),t.append(o);const e=Number(t.dataset.adesivo)*Math.PI/180;return{elemento:t,img:a,tela:o,ctx:o.getContext("2d"),hero:t.closest(".hero"),angulo:e,direcao:e,dobra:0,velocidade:0,visivel:!1,textura:null,sobre:!1,toque:null,ponteiro:null,arrasto:new c.Vector2}}),P=new c.Scene,R=new c.Camera,f=Object.fromEntries(Object.entries({tamanho:new c.Vector2,direcao:new c.Vector2,deslocamento:new c.Vector2,linha:0,raio:12,giro:0,passe:0,imagem:null,luz:new c.Vector2}).map(([t,a])=>[t,{value:a}])),E=new c.ShaderMaterial({vertexShader:C,fragmentShader:I,uniforms:f,transparent:!0,side:c.DoubleSide,forceSinglePass:!0}),S=new c.Mesh(new c.PlaneGeometry(1,1,96,96),E);S.frustumCulled=!1,P.add(S);let v,z=!1,y=!1,w=0,q=0;function d(){!w&&!document.hidden&&!b.matches&&!z&&!y&&(w=requestAnimationFrame(V))}function L(){M.forEach(t=>t.elemento.classList.remove("adesivo-ativo"))}function D(){return v||(v=new c.WebGLRenderer({alpha:!0,antialias:!0}),v.debug.checkShaderErrors=!1,v.setClearColor(0,0),v.autoClear=!1,v.domElement.addEventListener("webglcontextlost",()=>{y=!0,L()}),v.domElement.addEventListener("webglcontextrestored",()=>{y=!1,d()})),v}function O(t){const a=document.createElement("canvas");a.width=a.height=96;const o=a.getContext("2d");o.drawImage(t.img,0,0,96,96),t.pixels=o.getImageData(0,0,96,96).data,t.borda=[];for(let e=0;e<96;e++){let r=96,i=-1;for(let n=0;n<96;n++)t.pixels[(e*96+n)*4+3]<100||(r=Math.min(r,n),i=n);i>=r&&t.borda.push([r/96-.5,(e+.5)/96-.5],[(i+1)/96-.5,(e+.5)/96-.5])}t.textura=new c.Texture(t.img),t.textura.needsUpdate=!0}function H(t,a,o){const e=D(),r=Math.min(devicePixelRatio||1,2,1360/(Math.max(a,o)*1.36)),i=Math.max(1,Math.round(a*1.36*r)),n=Math.max(1,Math.round(o*1.36*r));(e.domElement.width<i||e.domElement.height<n)&&e.setSize(Math.max(e.domElement.width,i),Math.max(e.domElement.height,n),!1),e.setViewport(0,0,i,n),e.setScissor(0,0,i,n),e.setScissorTest(!0),(t.tela.width!==i||t.tela.height!==n)&&(t.tela.width=i,t.tela.height=n);const p=-Math.sin(t.direcao),m=Math.cos(t.direcao);let l=1/0,s=-1/0;for(const[u,h]of t.borda){const x=u*a*p+h*o*m;l=Math.min(l,x),s=Math.max(s,x)}f.tamanho.value.set(a,o),f.direcao.value.set(p,m),f.raio.value=g(Math.min(a,o)*.055,5,25),f.linha.value=l+g(t.dobra)*(s-l),f.imagem.value=t.textura,f.luz.value.set(t.ponteiro?.x??-.45,t.ponteiro?.y??.65),f.deslocamento.value.copy(t.arrasto),f.giro.value=t.arrasto.x/a*.5,e.clear();for(let u=0;u<4;u++)f.passe.value=u,E.depthTest=E.depthWrite=u===3,e.render(P,R);t.ctx.clearRect(0,0,i,n),t.ctx.drawImage(e.domElement,0,e.domElement.height-n,i,n,0,0,i,n),t.elemento.classList.add("adesivo-ativo")}function V(t){if(w=0,b.matches||document.hidden||y)return;const a=q?g((t-q)/1e3,.001,1/30):1/60;let o=!1;try{for(const e of M){if(!e.visivel||!e.ctx||!e.img.complete||!e.img.naturalWidth)continue;e.textura||O(e);const r=e.elemento.offsetWidth,i=e.elemento.offsetHeight;if(!r||!i||!e.borda.length)continue;const n=(e.hero||e.elemento).getBoundingClientRect(),p=e.hero?g(-n.top/Math.max(1,n.height-innerHeight)):g((innerHeight*.76-n.top-i/2)/(innerHeight*.78)),m=Math.max(p*(e.hero?.7:.48),e.toque?.4:e.sobre?.25:0),l=20;e.velocidade+=(l*l*(m-e.dobra)-1.55*l*e.velocidade)*a,e.dobra+=e.velocidade*a;const s=e.ponteiro,u=s&&(e.sobre||e.toque)&&Math.hypot(s.x,s.y)>.12?Math.atan2(s.x,s.y):e.angulo,h=Math.atan2(Math.sin(u-e.direcao),Math.cos(u-e.direcao));e.direcao+=h*(1-Math.exp(-a*12)),e.toque||e.arrasto.multiplyScalar(Math.exp(-a*18)),m<.001&&Math.abs(e.dobra)<.001&&e.arrasto.length()<.05?(e.elemento.classList.remove("adesivo-ativo"),e.dobra=e.velocidade=0):H(e,r,i),(Math.abs(m-e.dobra)>.001||Math.abs(e.velocidade)>.01||Math.abs(h)>.005||!e.toque&&e.arrasto.length()>.05)&&(o=!0)}}catch(e){z=!0,L(),console.warn("Efeito de adesivo indispon\xEDvel",e)}q=o?t:0,o&&d()}const W=new IntersectionObserver(t=>{for(const a of t){const o=M.find(e=>e.elemento===a.target);o.visivel=a.isIntersecting,o.visivel||(o.sobre=!1,o.ponteiro=null)}d()}),T=new ResizeObserver(d);for(const t of M){W.observe(t.elemento),T.observe(t.elemento),t.img.addEventListener("load",d);const a=e=>{const r=t.elemento.getBoundingClientRect(),i=e.clientX-r.left-r.width/2,n=e.clientY-r.top-r.height/2,p=getComputedStyle(t.elemento).transform;let m=0;if(p!=="none"){const x=new DOMMatrixReadOnly(p);m=Math.atan2(x.b,x.a)}const l=.5+(Math.cos(m)*i+Math.sin(m)*n)/t.elemento.offsetWidth,s=.5+(Math.cos(m)*n-Math.sin(m)*i)/t.elemento.offsetHeight,h=l>=0&&l<1&&s>=0&&s<1&&t.pixels?.[(Math.floor(s*96)*96+Math.floor(l*96))*4+3]>100;return t.sobre=e.pointerType!=="touch"&&h,t.ponteiro=h||t.toque?{x:l-.5,y:.5-s}:null,h};t.elemento.addEventListener("pointermove",e=>{if(!(b.matches||t.toque&&t.toque.id!==e.pointerId)){if(a(e),t.toque){const r=t.elemento.offsetWidth*.11;t.arrasto.set(g(e.clientX-t.toque.x,-r,r),g(e.clientY-t.toque.y,-r,r))}d()}}),t.elemento.addEventListener("pointerdown",e=>{b.matches||!e.isPrimary||e.button!==0||!a(e)||(t.toque={id:e.pointerId,x:e.clientX,y:e.clientY},t.elemento.setPointerCapture(e.pointerId),d())});const o=e=>{t.toque?.id===e.pointerId&&(t.toque=null,t.sobre=!1,t.ponteiro=null,d())};for(const e of["pointerup","pointercancel","lostpointercapture"])t.elemento.addEventListener(e,o);t.elemento.addEventListener("pointerleave",()=>{t.toque||(t.sobre=!1,t.ponteiro=null,d())}),t.elemento.addEventListener("dragstart",e=>e.preventDefault())}addEventListener("scroll",d,{passive:!0}),addEventListener("resize",d),document.addEventListener("visibilitychange",d),b.addEventListener("change",()=>{L();for(const t of M)t.sobre=!1,t.toque=t.ponteiro=null,t.dobra=t.velocidade=0,t.arrasto.set(0,0);d()});
