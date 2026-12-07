import { aquecer } from './aquecer.js';
// Macapá · capítulo do frango: a galinha viva (inteira, animada) e o frango cru em 3D dividido nos cortes (inteiro, sem as asas,
// coxa com sobrecoxa, coxa e asa), em fila diagonal, todos à vista. Cada peça balança devagar; o ponteiro e a rolagem inclinam o conjunto.
import * as THREE from '../vendor/three.module.js';
import { GLTFLoader } from '../vendor/addons/loaders/GLTFLoader.js';
import { clone as clonar } from '../vendor/addons/utils/SkeletonUtils.js';
import { ambiente } from '../src/lojaGlb.js';
import { montarBandeja } from './bandejaFrios.js';

// nome do nó no GLB -> etiqueta; posição na fila (x, y, z em unidades da cena), giro inicial e escala relativa
const PECAS = [
  { no: 'inteiro', rotulo: 'Frango inteiro', x: -3.25, y: 0.0, z: 0.6, yaw: 0.0, esc: 1 },
  { no: 'corpo', rotulo: 'Sem as asas', x: -1.95, y: 0.1, z: 0.6, yaw: 0.0, esc: 1 },
  { no: 'perna', rotulo: 'Coxa e sobrecoxa', x: -0.65, y: 0.05, z: 0.6, yaw: 0.0, esc: 1.3 },
  { no: 'coxa', rotulo: 'Coxa', x: 0.65, y: 0.05, z: 0.6, yaw: 0.0, esc: 1.7 },
  { no: 'asa', rotulo: 'Asa', x: 1.95, y: 0.1, z: 0.6, yaw: 0.0, esc: 1.6 },
  { no: 'bandeja', rotulo: 'Já fatiado', x: 3.3, y: 0.18, z: 0.6, yaw: -0.25, esc: 1.5 },   // bandeja montada por código com os mesmos cortes
];
// a galinha viva fica inteira, de pé no chão, atrás e acima da fila de cortes, bem maior
const GALINHAS = [
  { x: 2.1, z: -0.4, altura: 3.5, yaw: -0.5, rotulo: 'Frango vivo vermelho', lado: 1.55 },
  { x: -0.15, z: -0.5, altura: 3.3, yaw: 0.45, rotulo: 'Frango vivo branco', lado: -1.55, textura: 'assets/galinha-branca.webp' },
];
const K = 4.0;                              // metros do GLB -> unidades da cena (o frango inteiro fica com ~1,5)

function iniciar(tela) {
  const cv = tela.querySelector('canvas');
  const cap = tela.closest('.cap');
  const reduzir = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true }); renderer.debug.checkShaderErrors = false; }
  catch (e) { console.warn('WebGL indisponível, sem o frango 3D', e); return; }
  renderer.setClearColor(0x000000, 0);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const cena = new THREE.Scene();
  cena.environment = ambiente(renderer);
  cena.environmentIntensity = 0.9;
  cena.add(new THREE.HemisphereLight(0xfff3dc, 0xc9b890, 0.9));
  const sol = new THREE.DirectionalLight(0xffe6c4, 2.6);
  sol.position.set(-4, 7, 5);
  sol.castShadow = true;
  sol.shadow.mapSize.set(2048, 1024);
  Object.assign(sol.shadow.camera, { left: -7, right: 7, top: 5, bottom: -5, near: 1, far: 22 });
  sol.shadow.radius = 5;
  cena.add(sol);
  const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 60);

  const chao = new THREE.Mesh(new THREE.PlaneGeometry(30, 30), new THREE.ShadowMaterial({ opacity: 0.2 }));
  chao.rotation.x = -Math.PI / 2;
  chao.position.y = -0.95;
  chao.receiveShadow = true;
  cena.add(chao);

  const conjunto = new THREE.Group();
  cena.add(conjunto);
  const moldura = document.createElement('div');            // vitrine dos cortes: fica atrás do canvas e é medida pelas peças
  moldura.className = 'tela__moldura';
  moldura.innerHTML = '<span>demonstrativo de frios</span>';
  tela.insertBefore(moldura, cv);
  const rotulos = [...PECAS, ...GALINHAS].map((p) => {
    const s = document.createElement('span');
    s.className = p.lado !== undefined ? 'tela__rotulo tela__rotulo--viva' : 'tela__rotulo';   // os nomes das galinhas ficam fora da vitrine
    s.textContent = p.rotulo;
    tela.appendChild(s);
    return s;
  });
  let pronto = false;
  const mixers = [];
  new GLTFLoader().load('assets/galinha.glb', (gltf) => {
    for (const G of GALINHAS) {                              // a mesma galinha animada, duas vezes: vermelha (textura original) e branca
      const g = clonar(gltf.scene);
      g.traverse((o) => {
        if (!o.isMesh) return;
        o.castShadow = false; o.frustumCulled = false;
        o.material = [].concat(o.material).map((m0) => {
          const m = m0.clone();
          m.transparent = false; m.alphaTest = 0.08; m.opacity = 1; m.depthWrite = true; m.side = THREE.DoubleSide;   // limiar baixo: recorta só o rabo e não fura o corpo
          if (G.textura) {
            const tx = new THREE.TextureLoader().load(G.textura);
            tx.flipY = false; tx.colorSpace = THREE.SRGBColorSpace;
            m.map = tx;
          }
          if (m.map) m.map.anisotropy = 8;
          return m;
        })[0];
      });
      g.updateMatrixWorld(true);
      const caixa = new THREE.Box3().setFromObject(g, true);
      const slot = new THREE.Group();
      g.position.set(-(caixa.min.x + caixa.max.x) / 2, -caixa.min.y, -(caixa.min.z + caixa.max.z) / 2);   // pés no chão, centrada
      slot.add(g);
      slot.scale.setScalar(G.altura / (caixa.max.y - caixa.min.y));
      slot.position.set(G.x, -0.95, G.z);
      slot.rotation.y = G.yaw;
      conjunto.add(slot);
      G.slot = slot;
      if (gltf.animations.length) {
        const mx = new THREE.AnimationMixer(g);
        const ac = mx.clipAction(gltf.animations[0]); ac.play();
        ac.time = G.lado > 0 ? 0 : gltf.animations[0].duration * 0.4;       // as duas não bicam juntas
        if (reduzir) mx.timeScale = 0;
        mixers.push(mx);
      }
    }
  }, undefined, (erro) => console.warn('Galinha 3D não carregou', erro));
  new GLTFLoader().load('assets/frango-cortes.glb', (gltf) => {
    const bandeja = montarBandeja(gltf.scene);              // antes do laço: ele tira os nós da cena original
    for (const p of PECAS) {
      const no = p.no === 'bandeja' ? bandeja : gltf.scene.getObjectByName(p.no);
      if (!no) { console.warn('Peça ausente no GLB:', p.no); continue; }
      no.position.set(0, 0, 0);                              // cada peça gira em torno do próprio centro
      no.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; if (o.material.map) o.material.map.anisotropy = 8; } });
      const slot = new THREE.Group();
      slot.add(no);
      slot.scale.setScalar(p.no === 'bandeja' ? p.esc : K * p.esc);
      slot.position.set(p.x, p.y, p.z);
      conjunto.add(slot);
      p.slot = slot;
    }
    pronto = PECAS.every((p) => p.slot);
    setTimeout(() => aquecer(renderer, cena, camera), 600);   // depois que as texturas chegarem
  }, undefined, (erro) => console.warn('Frango 3D não carregou', erro));

  function medir() {
    const w = cv.clientWidth, h = cv.clientHeight;
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // a cena inteira sempre cabe (largura da fila e altura da galinha + cortes): em quadro estreito a câmera se afasta
    const tv = 2 * Math.tan((camera.fov * Math.PI) / 360);
    const dist = Math.max(9.1 / (tv * camera.aspect), 7.3 / tv);
    camera.position.set(0, 1.0 + dist * 0.22, dist * 0.97);
    camera.lookAt(0, 1.15, -0.2);
    camera.updateProjectionMatrix();
  }
  new ResizeObserver(medir).observe(cv);
  medir();

  let px = 0, py = 0, visivel = false;
  tela.addEventListener('pointermove', (e) => {
    const r = tela.getBoundingClientRect();
    px = (e.clientX - r.left) / r.width - 0.5; py = (e.clientY - r.top) / r.height - 0.5;
  });
  tela.addEventListener('pointerleave', () => { px = 0; py = 0; });
  new IntersectionObserver((es) => { visivel = es[0].isIntersecting; }, { threshold: 0 }).observe(tela);

  const v = new THREE.Vector3();
  const relogio = new THREE.Clock();
  let ex = 0, ey = 0;
  function quadro(tempo) {
    requestAnimationFrame(quadro);
    if (!pronto || !visivel) return;
    const r = cap.getBoundingClientRect();
    const p = clamp(-r.top / (r.height - innerHeight));
    const t = reduzir ? 0 : (tempo || 0) / 1000;
    ex += (px - ex) * 0.08; ey += (py - ey) * 0.08;
    const dt = relogio.getDelta();
    mixers.forEach((m) => m.update(dt));
    GALINHAS.forEach((G) => { if (G.slot) G.slot.rotation.y = G.yaw + ex * 0.5; });
    conjunto.rotation.y = ex * 0.25 + (p - 0.5) * 0.18;
    conjunto.rotation.x = ey * 0.12;
    PECAS.forEach((q, i) => {
      q.slot.rotation.y = q.yaw + Math.sin(t * 0.55 + i * 1.3) * 0.12 + ex * 0.3;
      q.slot.rotation.x = Math.sin(t * 0.4 + i) * 0.04;
      q.slot.position.y = q.y + Math.sin(t * 0.9 + i * 0.8) * 0.05;
    });
    renderer.render(cena, camera);
    const W = tela.clientWidth, H = tela.clientHeight;
    const pt = (x, y, z) => { v.set(x, y, z); conjunto.localToWorld(v); v.project(camera); return { x: (v.x + 1) / 2 * W, y: (1 - v.y) / 2 * H }; };
    let xmin = 1e9, xmax = -1e9, ytopo = 1e9, ybase = -1e9;
    PECAS.forEach((q, i) => {                                // rótulo logo abaixo de cada corte, todos na mesma linha
      const base = pt(q.x, -0.95, q.z), topo = pt(q.x, 1.2, q.z);
      xmin = Math.min(xmin, base.x); xmax = Math.max(xmax, base.x);
      ytopo = Math.min(ytopo, topo.y); ybase = Math.max(ybase, base.y);
      rotulos[i].style.left = `${base.x.toFixed(1)}px`;
    });
    const linha = ybase + H * 0.012;
    PECAS.forEach((q, i) => { rotulos[i].style.top = `${linha.toFixed(1)}px`; });
    const pad = W * 0.05, folga = tela.querySelector('.tela__rotulo').offsetHeight * 1.8;
    Object.assign(moldura.style, { left: `${(xmin - pad - W * 0.075).toFixed(1)}px`, width: `${(xmax - xmin + 2 * pad + W * 0.15).toFixed(1)}px`, top: `${(ytopo - pad * 0.3).toFixed(1)}px`, height: `${(linha + folga - ytopo + pad * 0.3).toFixed(1)}px` });
    GALINHAS.forEach((G, gi) => {                            // as galinhas pisam na borda de cima da moldura; o nome fica ao lado de cada uma
      if (!G.slot) return;
      const alvoY = ytopo - pad * 0.3;
      const y0 = pt(G.x, -0.95, G.z).y, y1 = pt(G.x, 0.5, G.z).y;
      G.slot.position.y = clamp(-0.95 + (alvoY - y0) / (y1 - y0) * 1.45, -0.95, 2.5);
      const estreito = W < 520;                              // celular: o nome fica logo acima da cabeça, centralizado
      const h = estreito ? pt(G.x, G.slot.position.y + G.altura * 1.04, G.z) : pt(G.x + G.lado, G.slot.position.y + G.altura * 0.6, G.z);
      const r = rotulos[PECAS.length + gi];
      r.style.left = `${h.x.toFixed(1)}px`; r.style.top = `${(estreito ? h.y - r.offsetHeight : h.y).toFixed(1)}px`;
    });
  }
  requestAnimationFrame(quadro);
}

const tela = document.querySelector('[data-frango3d]');
if (tela) iniciar(tela);
