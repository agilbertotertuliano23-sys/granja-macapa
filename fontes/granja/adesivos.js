import * as THREE from '../vendor/three.module.js';

// Dobra cilíndrica do StickerPeel em pixels CSS. O UV acompanha o papel
// nas duas faces, inclusive nos vazios do recorte transparente.
const vertexShader = `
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
}`;

const fragmentShader = `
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
}`;

const limitar = (n, min = 0, max = 1) => Math.min(max, Math.max(min, n));
const movimentoReduzido = matchMedia('(prefers-reduced-motion: reduce)');
const adesivos = [...document.querySelectorAll('[data-adesivo]')].map(elemento => {
  const img = elemento.querySelector('img');
  const tela = document.createElement('canvas');
  tela.setAttribute('aria-hidden', 'true');
  elemento.append(tela);
  const angulo = Number(elemento.dataset.adesivo) * Math.PI / 180;
  return {
    elemento, img, tela, ctx: tela.getContext('2d'), hero: elemento.closest('.hero'),
    angulo, direcao: angulo, dobra: 0, velocidade: 0, visivel: false, textura: null,
    sobre: false, toque: null, ponteiro: null, arrasto: new THREE.Vector2(),
  };
});

// Um só contexto WebGL alimenta os recortes nas respectivas camadas do site.
const cena = new THREE.Scene();
const camera = new THREE.Camera();
const uniforms = Object.fromEntries(Object.entries({
  tamanho: new THREE.Vector2(), direcao: new THREE.Vector2(), deslocamento: new THREE.Vector2(),
  linha: 0, raio: 12, giro: 0, passe: 0, imagem: null, luz: new THREE.Vector2(),
}).map(([nome, value]) => [nome, { value }]));
const material = new THREE.ShaderMaterial({
  vertexShader, fragmentShader, uniforms, transparent: true, side: THREE.DoubleSide,
  forceSinglePass: true,
});
const malha = new THREE.Mesh(new THREE.PlaneGeometry(1, 1, 96, 96), material);
malha.frustumCulled = false;
cena.add(malha);
let renderer, falhou = false, contextoPerdido = false, frame = 0, ultimo = 0;

function acordar() {
  if (!frame && !document.hidden && !movimentoReduzido.matches && !falhou && !contextoPerdido)
    frame = requestAnimationFrame(atualizar);
}

function mostrarOriginais() {
  adesivos.forEach(a => a.elemento.classList.remove('adesivo-ativo'));
}

function obterRenderer() {
  if (!renderer) {
    renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });renderer.debug.checkShaderErrors = false; 
    renderer.setClearColor(0, 0);
    renderer.autoClear = false;
    renderer.domElement.addEventListener('webglcontextlost', () => {
      contextoPerdido = true;
      mostrarOriginais();
    });
    renderer.domElement.addEventListener('webglcontextrestored', () => {
      contextoPerdido = false;
      acordar();
    });
  }
  return renderer;
}

function preparar(a) {
  // Extremos opacos de cada linha dão a posição real da borda na direção da dobra.
  const amostra = document.createElement('canvas');
  amostra.width = amostra.height = 96;
  const ctx = amostra.getContext('2d');
  ctx.drawImage(a.img, 0, 0, 96, 96);
  a.pixels = ctx.getImageData(0, 0, 96, 96).data;
  a.borda = [];
  for (let y = 0; y < 96; y++) {
    let esq = 96, dir = -1;
    for (let x = 0; x < 96; x++) {
      if (a.pixels[(y * 96 + x) * 4 + 3] < 100) continue;
      esq = Math.min(esq, x);
      dir = x;
    }
    if (dir >= esq) {
      a.borda.push([esq / 96 - 0.5, (y + 0.5) / 96 - 0.5],
                   [(dir + 1) / 96 - 0.5, (y + 0.5) / 96 - 0.5]);
    }
  }
  a.textura = new THREE.Texture(a.img);
  a.textura.needsUpdate = true;
}

function desenhar(a, w, h) {
  const gl = obterRenderer();
  const densidade = Math.min(devicePixelRatio || 1, 2, 1360 / (Math.max(w, h) * 1.36));
  const largura = Math.max(1, Math.round(w * 1.36 * densidade));
  const altura = Math.max(1, Math.round(h * 1.36 * densidade));
  if (gl.domElement.width < largura || gl.domElement.height < altura)
    gl.setSize(Math.max(gl.domElement.width, largura), Math.max(gl.domElement.height, altura), false);
  gl.setViewport(0, 0, largura, altura);
  gl.setScissor(0, 0, largura, altura);
  gl.setScissorTest(true);
  if (a.tela.width !== largura || a.tela.height !== altura) {
    a.tela.width = largura;
    a.tela.height = altura;
  }
  const dx = -Math.sin(a.direcao), dy = Math.cos(a.direcao);
  let min = Infinity, max = -Infinity;
  for (const [x, y] of a.borda) {
    const projecao = x * w * dx + y * h * dy;
    min = Math.min(min, projecao);
    max = Math.max(max, projecao);
  }
  uniforms.tamanho.value.set(w, h);
  uniforms.direcao.value.set(dx, dy);
  uniforms.raio.value = limitar(Math.min(w, h) * 0.055, 5, 25);
  uniforms.linha.value = min + limitar(a.dobra) * (max - min);
  uniforms.imagem.value = a.textura;
  uniforms.luz.value.set(a.ponteiro?.x ?? -0.45, a.ponteiro?.y ?? 0.65);
  uniforms.deslocamento.value.copy(a.arrasto);
  uniforms.giro.value = a.arrasto.x / w * 0.5;
  gl.clear();
  for (let passe = 0; passe < 4; passe++) {
    uniforms.passe.value = passe;
    material.depthTest = material.depthWrite = passe === 3;
    gl.render(cena, camera);
  }
  a.ctx.clearRect(0, 0, largura, altura);
  a.ctx.drawImage(gl.domElement, 0, gl.domElement.height - altura, largura, altura, 0, 0, largura, altura);
  a.elemento.classList.add('adesivo-ativo');
}

function atualizar(agora) {
  frame = 0;
  if (movimentoReduzido.matches || document.hidden || contextoPerdido) return;
  const dt = ultimo ? limitar((agora - ultimo) / 1000, 0.001, 1 / 30) : 1 / 60;
  let animando = false;
  try {
    for (const a of adesivos) {
      if (!a.visivel || !a.ctx || !a.img.complete || !a.img.naturalWidth) continue;
      if (!a.textura) preparar(a);
      const w = a.elemento.offsetWidth, h = a.elemento.offsetHeight;
      if (!w || !h || !a.borda.length) continue;
      const rect = (a.hero || a.elemento).getBoundingClientRect();
      const progresso = a.hero
        ? limitar(-rect.top / Math.max(1, rect.height - innerHeight))
        : limitar((innerHeight * 0.76 - rect.top - h / 2) / (innerHeight * 0.78));
      const alvo = Math.max(progresso * (a.hero ? 0.70 : 0.48), a.toque ? 0.40 : a.sobre ? 0.25 : 0);
      const mola = 20;
      a.velocidade += (mola * mola * (alvo - a.dobra) - 1.55 * mola * a.velocidade) * dt;
      a.dobra += a.velocidade * dt;
      const p = a.ponteiro;
      const direcao = p && (a.sobre || a.toque) && Math.hypot(p.x, p.y) > 0.12
        ? Math.atan2(p.x, p.y) : a.angulo;
      const diferenca = Math.atan2(Math.sin(direcao - a.direcao), Math.cos(direcao - a.direcao));
      a.direcao += diferenca * (1 - Math.exp(-dt * 12));
      if (!a.toque) a.arrasto.multiplyScalar(Math.exp(-dt * 18));
      if (alvo < 0.001 && Math.abs(a.dobra) < 0.001 && a.arrasto.length() < 0.05) {
        a.elemento.classList.remove('adesivo-ativo');
        a.dobra = a.velocidade = 0;
      } else {
        desenhar(a, w, h);
      }
      if (Math.abs(alvo - a.dobra) > 0.001 || Math.abs(a.velocidade) > 0.01 ||
          Math.abs(diferenca) > 0.005 || (!a.toque && a.arrasto.length() > 0.05)) animando = true;
    }
  } catch (erro) {
    falhou = true;
    mostrarOriginais();
    console.warn('Efeito de adesivo indisponível', erro);
  }
  ultimo = animando ? agora : 0;
  if (animando) acordar();
}

const intersecao = new IntersectionObserver(entradas => {
  for (const entrada of entradas) {
    const a = adesivos.find(item => item.elemento === entrada.target);
    a.visivel = entrada.isIntersecting;
    if (!a.visivel) { a.sobre = false; a.ponteiro = null; }
  }
  acordar();
});
const tamanho = new ResizeObserver(acordar);
for (const a of adesivos) {
  intersecao.observe(a.elemento);
  tamanho.observe(a.elemento);
  a.img.addEventListener('load', acordar);
  const apontar = e => {
    const box = a.elemento.getBoundingClientRect();
    const x = e.clientX - box.left - box.width / 2, y = e.clientY - box.top - box.height / 2;
    const transformacao = getComputedStyle(a.elemento).transform;
    let rotacao = 0;
    if (transformacao !== 'none') {
      const m = new DOMMatrixReadOnly(transformacao);
      rotacao = Math.atan2(m.b, m.a);
    }
    const u = 0.5 + (Math.cos(rotacao) * x + Math.sin(rotacao) * y) / a.elemento.offsetWidth;
    const v = 0.5 + (Math.cos(rotacao) * y - Math.sin(rotacao) * x) / a.elemento.offsetHeight;
    const dentro = u >= 0 && u < 1 && v >= 0 && v < 1;
    const opaco = dentro && a.pixels?.[(Math.floor(v * 96) * 96 + Math.floor(u * 96)) * 4 + 3] > 100;
    a.sobre = e.pointerType !== 'touch' && opaco;
    a.ponteiro = opaco || a.toque ? { x: u - 0.5, y: 0.5 - v } : null;
    return opaco;
  };
  a.elemento.addEventListener('pointermove', e => {
    if (movimentoReduzido.matches || (a.toque && a.toque.id !== e.pointerId)) return;
    apontar(e);
    if (a.toque) {
      const limite = a.elemento.offsetWidth * 0.11;
      a.arrasto.set(limitar(e.clientX - a.toque.x, -limite, limite), limitar(e.clientY - a.toque.y, -limite, limite));
    }
    acordar();
  });
  a.elemento.addEventListener('pointerdown', e => {
    if (movimentoReduzido.matches || !e.isPrimary || e.button !== 0 || !apontar(e)) return;
    a.toque = { id: e.pointerId, x: e.clientX, y: e.clientY };
    a.elemento.setPointerCapture(e.pointerId);
    acordar();
  });
  const soltar = e => {
    if (a.toque?.id !== e.pointerId) return;
    a.toque = null;
    a.sobre = false;
    a.ponteiro = null;
    acordar();
  };
  for (const evento of ['pointerup','pointercancel','lostpointercapture']) a.elemento.addEventListener(evento, soltar);
  a.elemento.addEventListener('pointerleave', () => {
    if (!a.toque) { a.sobre = false; a.ponteiro = null; acordar(); }
  });
  a.elemento.addEventListener('dragstart', e => e.preventDefault());
}
addEventListener('scroll', acordar, { passive: true });
addEventListener('resize', acordar);
document.addEventListener('visibilitychange', acordar);
movimentoReduzido.addEventListener('change', () => {
  mostrarOriginais();
  for (const a of adesivos) {
    a.sobre = false; a.toque = a.ponteiro = null;
    a.dobra = a.velocidade = 0;
    a.arrasto.set(0, 0);
  }
  acordar();
});
