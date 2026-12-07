import { aquecer } from './aquecer.js';
// Macapá · seção "só o melhor": ovos 3D passando com a rolagem (inspirada na penúltima seção do b-egg.farm).
import { criarOvos } from './casca.js';
import * as THREE from '../vendor/three.module.js';

const sec = document.querySelector('[data-ovos3d]');
if (sec) iniciar(sec);

function iniciar(sec) {
  const cv = sec.querySelector('canvas');
  const reduzir = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

  const renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true });renderer.debug.checkShaderErrors = false; 
  renderer.setClearColor(0x000000, 0);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, 0.5, 120);

  // luz: hemisférica quente + sol de canto que faz a sombra comprida do b-egg
  scene.add(new THREE.HemisphereLight(0xfff3dc, 0xc9b890, 1.05));
  const sol = new THREE.DirectionalLight(0xfff0d6, 2.3);
  sol.castShadow = true;
  sol.shadow.mapSize.set(2048, 2048);
  Object.assign(sol.shadow.camera, { left: -16, right: 16, top: 16, bottom: -16, near: 1, far: 70 });
  sol.shadow.radius = 7;
  sol.shadow.bias = -0.0008;
  sol.shadow.normalBias = 0.03;
  scene.add(sol, sol.target);

  const chao = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), new THREE.ShadowMaterial({ opacity: 0.26 }));
  chao.rotation.x = -Math.PI / 2;
  chao.receiveShadow = true;
  scene.add(chao);

  let sem = 7;
  const rnd = () => { sem |= 0; sem = (sem + 0x6d2b79f5) | 0; let t = Math.imul(sem ^ (sem >>> 15), 1 | sem); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const { geo, tipos } = criarOvos(reduzir ? () => quadro(0) : undefined);

  // disposição: uma faixa longa; a câmera anda por ela.
  // Cada ovo ocupa uma esfera (raio = meia altura, com folga para o balanço e o giro): nenhum entra no outro.
  const L = 64, ovos = [], FOLGA = 0.35;
  const cabe = (x, y, z, raio) => ovos.every((o) => Math.hypot(x - o.x, y - o.y, z - o.z) >= raio + o.raio + FOLGA);
  for (let i = 0; i < 30; i++) {
    const alto = rnd() < 0.28;
    const esc = alto ? 1.9 + rnd() * 1.1 : 0.95 + rnd() * 0.75;
    const deitado = !alto && rnd() < 0.55;
    const raio = esc + (alto ? 0.45 : 0);                      // o ovo alto também balança de lado
    const yPadrao = alto ? 2.2 + rnd() * 3.5 : (deitado ? 0.76 : 1) * esc;
    const y = Math.max(yPadrao, alto ? esc + 0.3 : 0);         // o que gira solto não atravessa o chão
    // sorteia posições até achar uma livre; se a faixa estiver cheia, alarga um pouco
    let x = 0, z = 0, ok = false;
    for (let t = 0; t < 600 && !ok; t++) {
      const larg = 11 + Math.floor(t / 150) * 2;
      x = (rnd() * 2 - 1) * larg; z = -rnd() * L;
      ok = cabe(x, y, z, raio);
    }
    const m = new THREE.Mesh(geo, tipos[Math.floor(rnd() * 3)]);
    m.castShadow = true; m.receiveShadow = true;
    m.scale.setScalar(esc);
    m.rotation.order = 'YXZ';
    ovos.push({
      m, esc, alto, deitado, raio, x, z, y,
      ry: rnd() * 6.28, rz: deitado ? Math.PI / 2 : (rnd() - 0.5) * 0.18,
      sy: (rnd() - 0.5) * 7, sx: alto ? (rnd() - 0.5) * 3 : 0, sz: alto ? (rnd() - 0.5) * 3 : 0,
    });
    scene.add(m);
  }

  let w = 1, h = 1, p = 0;
  function medir() {
    w = cv.clientWidth; h = cv.clientHeight;
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.fov = w < h ? 38 : 30;          // retrato precisa de mais campo
    camera.updateProjectionMatrix();
  }

  function quadro(tempo) {
    const r = sec.getBoundingClientRect();
    p = clamp(-r.top / (r.height - innerHeight));
    const foco = -p * (L - 10) + 2;           // z que a câmera mira
    camera.position.set(0, 14, foco + 9);
    camera.lookAt(0, 0, foco - 1);
    sol.target.position.set(0, 0, foco);
    sol.position.set(-9, 20, foco + 7);
    chao.position.set(0, 0, foco);
    const t = (tempo || 0) / 1000;
    for (const e of ovos) {
      e.m.position.set(e.x + Math.sin(t * 0.3 + e.z) * (e.alto ? 0.4 : 0), e.y + (e.alto ? Math.sin(t * 0.6 + e.x) * 0.25 : 0), e.z);
      e.m.rotation.set(e.sx * p, e.ry + e.sy * p + (reduzir ? 0 : t * 0.08), e.rz + e.sz * p);
    }
    renderer.render(scene, camera);
  }

  let naTela = false;                                   // sem medir o layout a cada quadro
  new IntersectionObserver((es) => { naTela = es[es.length - 1].isIntersecting; }).observe(sec);
  aquecer(renderer, scene, camera);
  function ciclo(tempo) {
    requestAnimationFrame(ciclo);
    if (!naTela) return;                                // fora da tela: não desenha
    quadro(tempo);
  }

  new ResizeObserver(() => { medir(); quadro(performance.now()); }).observe(cv);
  medir();
  quadro(0);
  if (reduzir) addEventListener('scroll', () => quadro(0), { passive: true });
  else requestAnimationFrame(ciclo);
}
