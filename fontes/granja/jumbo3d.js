import { aquecer } from './aquecer.js';
// Macapá · "ovo bom tem origem no rótulo": a cartela de 30 ovos Jumbo em 3D, solta (sem card), que balança e acompanha o mouse.
// Carrega só quando a seção se aproxima; renderiza só enquanto aparece. Sem WebGL, fica a foto.
import * as THREE from '../vendor/three.module.js';
import { GLTFLoader } from '../vendor/addons/loaders/GLTFLoader.js';
import { ambiente } from '../src/lojaGlb.js';

const caixa = document.querySelector('.bandeja');
const cv = caixa ? caixa.querySelector('.bandeja__3d') : null;
const sec = document.querySelector('.rotulo');
if (caixa && cv && sec) {
  let comecou = false;
  const comecar = () => { if (comecou) return; comecou = true; io.disconnect(); iniciar(); };
  const io = new IntersectionObserver((es) => { if (es[0].isIntersecting) comecar(); }, { rootMargin: '400px 0px' });
  io.observe(sec);
  // monta com folga, num momento ocioso, em vez de em cima da rolagem
  const adiantar = () => setTimeout(() => (window.requestIdleCallback || setTimeout)(comecar, { timeout: 3000 }), 2500);
  if (document.readyState === 'complete') adiantar(); else addEventListener('load', adiantar);
}

function iniciar() {
  const reduzir = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const saiu = (k) => { const c = 1.70158; return 1 + (c + 1) * Math.pow(k - 1, 3) + c * Math.pow(k - 1, 2); };
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true }); renderer.debug.checkShaderErrors = false; }
  catch (e) { console.warn('WebGL indisponível, fica a foto da cartela', e); return; }
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.setClearColor(0x000000, 0);
  const cena = new THREE.Scene();
  cena.environment = ambiente(renderer);
  cena.environmentIntensity = 0.68;
  cena.add(new THREE.HemisphereLight(0xfff3dc, 0x8aa89a, 0.9));
  const sol = new THREE.DirectionalLight(0xfff1df, 2.15);
  sol.position.set(2, 3, 3);
  cena.add(sol);
  const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 20);
  const DIST = 2;
  camera.position.set(0, 0, DIST);
  const meia = Math.tan((camera.fov * Math.PI) / 360) * DIST;
  const pivo = new THREE.Group(), giro = new THREE.Group();
  pivo.add(giro);
  cena.add(pivo);
  let largura = 0.3, pronta = false, visivel = true, t0 = 0, mx = 0, my = 0;

  function medir() {
    const w = cv.clientWidth, h = cv.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  new ResizeObserver(medir).observe(cv);
  new IntersectionObserver((es) => { visivel = es[0].isIntersecting; }).observe(cv);
  sec.addEventListener('mousemove', (e) => {
    const r = cv.getBoundingClientRect();
    mx = clamp(((e.clientX - r.left) / r.width) * 2 - 1, -1.5, 1.5);
    my = clamp(((e.clientY - r.top) / r.height) * 2 - 1, -1.5, 1.5);
  });

  new GLTFLoader().load('assets/cartela-30-ovos-jumbo.glb?v=2', (gltf) => {
    const m = gltf.scene;
    const bb = new THREE.Box3().setFromObject(m);
    largura = Math.max(bb.getSize(new THREE.Vector3()).x, bb.getSize(new THREE.Vector3()).z);
    m.position.sub(bb.getCenter(new THREE.Vector3()));
    giro.add(m);
    m.traverse((o) => { if (o.isMesh) for (const mt of [].concat(o.material)) if (mt.map) mt.map.anisotropy = 8; });
    medir();
    renderer.compile(cena, camera);
    pronta = true; t0 = performance.now();
    caixa.classList.add('tem3d');
    aquecer(renderer, cena, camera);
  }, undefined, (erro) => console.warn('Cartela jumbo 3D não carregou', erro));

  function quadro(agora) {
    requestAnimationFrame(quadro);
    if (!pronta || !visivel) return;
    const t = agora / 1000;
    const k = reduzir ? 1 : clamp((agora - t0) / 1500);
    const e = reduzir ? 1 : saiu(k);
    const meiaW = meia * camera.aspect;
    const lado = Math.min(meiaW * 2 * 0.62, meia * 2 * 0.74);
    pivo.position.set(mx * 0.02 * meiaW, (-my * 0.03 + 0.014 * Math.sin(t * 1.2)) * meia, 0);
    pivo.scale.setScalar((lado * (0.35 + 0.65 * e)) / largura);
    pivo.rotation.x = 0.95 + 0.05 * Math.sin(t * 0.7) - my * 0.14;
    giro.rotation.y = -0.55 + 0.5 * Math.sin(t * 0.5) + mx * 0.3 + (1 - k) * Math.PI * 2 * (reduzir ? 0 : 1);
    renderer.render(cena, camera);
  }
  requestAnimationFrame(quadro);
}
