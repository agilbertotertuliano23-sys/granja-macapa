// Macapá · entrada: a cartela de ovos em 3D aparece depois do pré-loader e, com a rolagem do herói,
// viaja até o fim dele (desce, gira e deita, vista de cima, sobre o amarelo que sobe).
import * as THREE from '../vendor/three.module.js';
import { GLTFLoader } from '../vendor/addons/loaders/GLTFLoader.js';
import { ambiente } from '../src/lojaGlb.js';

const hero = document.getElementById('inicio');
const cv = document.querySelector('.hero__bandeja');
const carga = document.getElementById('carga');
const titulo = hero ? hero.querySelector('.hero__titulo') : null;
if (hero && cv && carga && titulo) iniciar();
else document.body.classList.add('pronto');

function iniciar() {
  const barra = carga.querySelector('.carga__barra i');
  const pct = carga.querySelector('.carga__pct');
  const reduzir = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, k) => a + (b - a) * k;
  const suave = (k) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
  const saiu = (k) => { const c = 1.70158; return 1 + (c + 1) * Math.pow(k - 1, 3) + c * Math.pow(k - 1, 2); };   // easeOutBack

  let liberada = false;
  const liberar = () => {
    if (liberada) return;
    liberada = true;
    carga.classList.add('some');
    document.body.classList.add('pronto');
    setTimeout(() => carga.remove(), 900);
  };
  const seguranca = setTimeout(liberar, 20000);          // se algo travar, a página abre mesmo assim

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true });renderer.debug.checkShaderErrors = false; 
  } catch (e) { console.warn('WebGL indisponível, sem a bandeja 3D', e); clearTimeout(seguranca); liberar(); return; }
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.setClearColor(0x000000, 0);
  const cena = new THREE.Scene();
  cena.environment = ambiente(renderer);
  cena.environmentIntensity = 0.68;
  cena.add(new THREE.HemisphereLight(0xfff3dc, 0xc9b890, 0.9));
  const sol = new THREE.DirectionalLight(0xfff1df, 2.15);
  sol.position.set(2, 3, 3);
  cena.add(sol);
  const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 20);
  const DIST = 2;
  camera.position.set(0, 0, DIST);
  const meia = Math.tan((camera.fov * Math.PI) / 360) * DIST;     // meia altura do campo na profundidade da bandeja

  const pivo = new THREE.Group();     // inclinação (x)
  const giro = new THREE.Group();     // giro em torno do eixo da própria bandeja (y)
  pivo.add(giro);
  cena.add(pivo);
  let largura = 0.26;                 // largura natural da bandeja, ajustada ao carregar
  let pronta = false, t0 = Infinity;
  const pin = hero.querySelector('.pin');

  function medir() {
    const w = pin.clientWidth, h = pin.clientHeight;
    if (!w || !h) return;
    // Estende só a área abaixo da hero. Nos primeiros h pixels a projeção é a original.
    const alturaCanvas = h + Math.ceil(Math.max(h * 0.58, w * 0.38));
    cv.style.height = alturaCanvas + 'px';
    renderer.setSize(w, alturaCanvas, false);
    camera.setViewOffset(w, h, 0, 0, w, alturaCanvas);
  }
  new ResizeObserver(medir).observe(pin);
  medir();

  const carregador = new GLTFLoader();
  carregador.load('assets/cartela-15-ovos.glb?v=2', (gltf) => {
    const m = gltf.scene;
    const caixa = new THREE.Box3().setFromObject(m);
    const c = caixa.getCenter(new THREE.Vector3());
    largura = caixa.getSize(new THREE.Vector3()).x;
    m.position.sub(c);
    giro.add(m);
    m.traverse((o) => { if (o.isMesh) for (const mt of [].concat(o.material)) if (mt.map) mt.map.anisotropy = 8; });
    renderer.compile(cena, camera);                     // evita o tranco do primeiro quadro
    barra.style.width = '100%'; pct.textContent = '100%';
    pronta = true;
    clearTimeout(seguranca);
    setTimeout(() => { t0 = performance.now(); liberar(); }, 450);
  }, (e) => {
    const k = e.lengthComputable ? e.loaded / e.total : 0;
    barra.style.width = Math.round(k * 96) + '%';
    pct.textContent = Math.round(k * 96) + '%';
  }, (erro) => { console.warn('Bandeja 3D não carregou', erro); clearTimeout(seguranca); liberar(); });

  let visivel = true;
  new IntersectionObserver((es) => { visivel = es[0].isIntersecting; }, { threshold: 0 }).observe(cv);

  function quadro(agora) {
    requestAnimationFrame(quadro);
    if (!pronta || !visivel) return;
    const r = hero.getBoundingClientRect();
    const p = clamp(-r.top / (r.height - innerHeight));
    const e = suave(p);
    const aspecto = camera.aspect;
    const t = agora / 1000;

    // entrada: sobe de baixo girando e cresce com um leve estouro; com movimento reduzido, aparece direto
    const k = reduzir ? 1 : clamp((agora - t0) / 1700);
    const entra = reduzir ? 1 : saiu(k);

    // ponto de partida: logo abaixo do título (sem cobrir a legenda), do tamanho que couber; depois desce e cresce até o fim do herói
    const Wpx = pin.clientWidth, Hpx = pin.clientHeight;
    const baseTitulo = titulo.getBoundingClientRect().bottom - pin.getBoundingClientRect().top;
    const livre = Hpx - (baseTitulo + 10);                                     // altura livre sob o título
    const f0 = clamp((livre * 1.2) / (Wpx * 0.62), 0.14, aspecto < 1 ? 0.8 : 0.3);     // no celular a cartela começa maior                  // aceita cortar até ~20% pela borda de baixo
    const c0 = Math.min(1.02, (baseTitulo + 10 + f0 * Wpx * 0.31) / Hpx);       // centro inicial (fração da altura)

    const sx = 0.5 + 0.11 * Math.sin(Math.PI * e) * (aspecto < 1 ? 0.3 : 1);
    const celular = matchMedia('(max-width: 820px)').matches;           // no celular a cartela para no meio da parte de baixo
    const sy = lerp(c0, celular ? 0.76 : 0.93, e) + (1 - entra) * 0.5 + 0.006 * Math.sin(t * 1.3);
    const frac = lerp(f0, 0.46 * (aspecto < 1 ? 1.9 : 1), e) * lerp(0.35, 1, entra);

    const meiaW = meia * aspecto;
    pivo.position.set((sx * 2 - 1) * meiaW, (1 - sy * 2) * meia, 0);
    pivo.scale.setScalar((frac * 2 * meiaW) / largura);
    // vista de três quartos no início; de cima, deitada, no fim
    pivo.rotation.x = lerp(0.95, 1.5, e) + 0.035 * Math.sin(t * 0.7 + 1);
    giro.rotation.y = -0.6 + (0.6 + Math.PI * 2) * e + (1 - k) * Math.PI * 2 * (reduzir ? 0 : 1) + 0.1 * Math.sin(t * 0.9) * (1 - e);
    renderer.render(cena, camera);
  }
  requestAnimationFrame(quadro);
}
