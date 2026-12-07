import { aquecer } from './aquecer.js';
// Macapá · nossa cultura: bloco preso na tela, conduzido pela rolagem, com ovos 3D que andam de um lado ao outro e a descrição no lado oposto.
// Passos: 1) três ovos · 2) a cartela vazia entra · 3) os 15 ovos caem nas cavidades · 4) cartela montada, com etiqueta, filme e efeitos
// · 5) a cartela vai ao centro · 6) as duas plastificadas lado a lado: a de ovos brancos e a de ovos vermelhos.
import { criarOvos } from './casca.js';
import * as THREE from '../vendor/three.module.js';
import { GLTFLoader } from '../vendor/addons/loaders/GLTFLoader.js';
import { ambiente } from '../src/lojaGlb.js';

const sec = document.querySelector('[data-usos3d]');
if (sec) iniciar(sec);

function iniciar(sec) {
  const cv = sec.querySelector('canvas');
  const descs = [...sec.querySelectorAll('.usos__desc')];
  const pts = [...sec.querySelectorAll('.usos__pts i')];
  const N = descs.length;                 // descrições laterais (passos 1 a 4)
  const NS = pts.length;                  // passos no total
  const capC = sec.querySelector('.usos__leg--c'), capE = sec.querySelector('.usos__leg--e'), capD = sec.querySelector('.usos__leg--d');
  const reduzir = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, k) => a + (b - a) * k;
  const suave = (k) => k * k * (3 - 2 * k);
  // queda com quiques: 0 = no alto, 1 = pousado
  const quique = (k) => {
    if (k < 1 / 2.75) return 7.5625 * k * k;
    if (k < 2 / 2.75) { k -= 1.5 / 2.75; return 7.5625 * k * k + 0.75; }
    if (k < 2.5 / 2.75) { k -= 2.25 / 2.75; return 7.5625 * k * k + 0.9375; }
    k -= 2.625 / 2.75; return 7.5625 * k * k + 0.984375;
  };

  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true }); renderer.debug.checkShaderErrors = false; }
  catch (e) { console.warn('WebGL indisponível, sem os ovos 3D', e); return; }
  renderer.setClearColor(0x000000, 0);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene();
  scene.environment = ambiente(renderer);
  scene.environmentIntensity = 0.6;
  const camera = new THREE.PerspectiveCamera(30, 1, 0.5, 80);
  camera.position.set(0, 0, 24);

  scene.add(new THREE.HemisphereLight(0xfff3dc, 0xc9b890, 1.0));
  const sol = new THREE.DirectionalLight(0xfff0d6, 2.3);
  sol.position.set(-7, 9, 10);
  sol.castShadow = true;
  sol.shadow.mapSize.set(1024, 1024);
  Object.assign(sol.shadow.camera, { left: -12, right: 12, top: 12, bottom: -12, near: 1, far: 40 });
  sol.shadow.radius = 6;
  scene.add(sol, sol.target);

  const chao = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.ShadowMaterial({ opacity: 0.2 }));
  chao.rotation.x = -Math.PI / 2;
  chao.position.y = -3.1;
  chao.receiveShadow = true;
  scene.add(chao);

  // ---------- passo 1: três ovos ----------
  let sem = 11;
  const rnd = () => { sem |= 0; sem = (sem + 0x6d2b79f5) | 0; let t = Math.imul(sem ^ (sem >>> 15), 1 | sem); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const { geo, tipos } = criarOvos(reduzir ? () => quadro(0) : undefined);

  const grupo = new THREE.Group();
  const partes = [
    { t: 1, esc: 2.5, x: 0, y: 0, z: 0, rz: 0.12 },
    { t: 0, esc: 1.55, x: -2.5, y: -1.1, z: 0.8, rz: -0.35 },
    { t: 2, esc: 1.35, x: 2.4, y: -1.35, z: 1, rz: 0.4 },
  ].map((d) => {
    const m = new THREE.Mesh(geo, tipos[d.t]);
    m.castShadow = true; m.receiveShadow = true;
    m.scale.setScalar(d.esc);
    m.position.set(d.x, d.y, d.z);
    m.rotation.order = 'YXZ';
    grupo.add(m);
    return { m, d };
  });
  scene.add(grupo);

  // ---------- passos 2 a 4: a cartela (modelo do herói, em peças) ----------
  const pivo = new THREE.Group();         // inclinação
  const giro = new THREE.Group();         // giro em torno da própria cartela
  const efeitos = new THREE.Group();      // anel e faíscas, no plano da cartela
  pivo.add(giro, efeitos);
  pivo.visible = false;
  scene.add(pivo);
  let largura = 1, pronta = false, H = 1;
  const ovosCartela = [];                 // { g, k0 }
  let etiqueta = null;
  const filmes = [];

  new GLTFLoader().load('assets/cartela-15-ovos.glb?v=2', (gltf) => {
    const m = gltf.scene;
    m.updateMatrixWorld(true);
    // cada ovo ganha um pivô no próprio centro, para poder cair girando sem balançar em volta da origem do modelo
    const ovos = [];
    m.traverse((o) => { if (o.isMesh && /^Ovo/i.test(o.name)) ovos.push(o); });
    ovos.forEach((o) => {
      const c = new THREE.Box3().setFromObject(o).getCenter(new THREE.Vector3());
      const g = new THREE.Group();
      o.parent.add(g);
      g.position.copy(c);
      o.position.sub(c);
      g.add(o);
      o.castShadow = true;
      ovosCartela.push({ g, base: c.clone(), ordem: 0 });
    });
    m.traverse((o) => {
      if (!o.isMesh) return;
      if (/^Bandeja/i.test(o.name)) { o.castShadow = true; o.receiveShadow = true; }
      if (/^Etiqueta/i.test(o.name)) etiqueta = o;
      if (/^Filme/i.test(o.name)) filmes.push(o);
    });
    const caixa = new THREE.Box3().setFromObject(m);
    const c = caixa.getCenter(new THREE.Vector3());
    largura = caixa.getSize(new THREE.Vector3()).x;
    m.position.sub(c);
    giro.add(m);
    H = largura * 1.5;
    // ordem de queda: da esquerda para a direita, fileira por fileira (por posição x, depois z)
    ovosCartela.sort((a, b) => (a.base.z - b.base.z) * 1.0 + (a.base.x - b.base.x) * 0.02);
    ovosCartela.forEach((e, i) => { e.ordem = i; });
    // anel dourado no plano da cartela
    const anelMat = new THREE.MeshBasicMaterial({ color: 0xf4b50a, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
    anel = new THREE.Mesh(new THREE.RingGeometry(0.97, 1, 96), anelMat);
    anel.rotation.x = -Math.PI / 2;
    efeitos.add(anel);
    criarFaiscas();
    pronta = true;
    if (reduzir) quadro(0);
    carregarBranca();
  }, undefined, (erro) => console.warn('Cartela 3D não carregou', erro));

  // a segunda cartela (ovos brancos), inteira e plastificada, só aparece no último passo
  const pivoB = new THREE.Group(), giroB = new THREE.Group();
  pivoB.add(giroB); pivoB.visible = false; scene.add(pivoB);
  let larguraB = 1, prontaB = false;
  let anelB, faiscasB;
  function carregarBranca() {
    new GLTFLoader().load('assets/cartela-15-ovos-brancos.glb?v=2', (gltf) => {
      const m = gltf.scene;
      m.traverse((o) => { if (o.isMesh && (/^Bandeja/i.test(o.name) || /^Ovo/i.test(o.name))) { o.castShadow = true; o.receiveShadow = true; } });
      const caixa = new THREE.Box3().setFromObject(m);
      larguraB = caixa.getSize(new THREE.Vector3()).x;
      m.position.sub(caixa.getCenter(new THREE.Vector3()));
      giroB.add(m);
      anelB = anel.clone();
      anelB.material = anel.material.clone();
      // As partículas usam as posições já animadas da vermelha, na escala da branca.
      faiscasB = faiscas.clone();
      faiscasB.material = faiscas.material.clone();
      faiscasB.scale.setScalar(larguraB / largura);
      faiscasB.rotation.y = Math.PI;
      pivoB.add(anelB, faiscasB);
      prontaB = true;
      aquecer(renderer, scene, camera);
      if (reduzir) quadro(0);
    }, undefined, (erro) => console.warn('Cartela branca 3D não carregou', erro));
  }

  let anel = null, faiscas = null;
  function atualizarAnel(malha, larguraCartela, progresso, tempo) {
    const choque = clamp(progresso / 0.22);
    const pulso = reduzir ? 0 : (Math.sin(tempo * 1.6) * 0.5 + 0.5);
    const raio = (choque < 1 ? lerp(0.25, 1.5, choque) : 0.78 + pulso * 0.08) * larguraCartela * 0.5;
    malha.visible = progresso > 0;
    malha.scale.set(raio, raio, 1);
    malha.material.opacity = choque < 1 ? (1 - choque) * 0.9 : 0.28 + pulso * 0.2;
    malha.position.y = -0.02 * larguraCartela;
  }
  const NF = 150, fase = new Float32Array(NF), ang = new Float32Array(NF), alt = new Float32Array(NF);
  function criarFaiscas() {
    const c = document.createElement('canvas'); c.width = c.height = 64;
    const g = c.getContext('2d');
    const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.25, 'rgba(255,214,102,.9)'); gr.addColorStop(1, 'rgba(255,190,40,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
    const tex = new THREE.CanvasTexture(c);
    const geo2 = new THREE.BufferGeometry();
    geo2.setAttribute('position', new THREE.BufferAttribute(new Float32Array(NF * 3), 3));
    geo2.setAttribute('color', new THREE.BufferAttribute(new Float32Array(NF * 3), 3));
    for (let i = 0; i < NF; i++) { fase[i] = rnd(); ang[i] = rnd() * Math.PI * 2; alt[i] = 0.4 + rnd() * 0.9; }
    faiscas = new THREE.Points(geo2, new THREE.PointsMaterial({ map: tex, size: 0.55, vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, sizeAttenuation: true }));
    faiscas.frustumCulled = false;
    efeitos.add(faiscas);
  }

  // ---------- medidas e laço ----------
  let w = 1, h = 1, larg = 20, retrato = false;
  function medir() {
    w = cv.clientWidth; h = cv.clientHeight;
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    larg = 2 * camera.position.z * Math.tan((camera.fov * Math.PI) / 360) * camera.aspect;
    retrato = w / h < 0.9;
  }

  let ativo = -1;
  function mostrar(i) {
    if (i === ativo) return;
    ativo = i;
    descs.forEach((d, k) => d.classList.toggle('on', k === i));
    pts.forEach((d, k) => d.classList.toggle('on', k === i));
    if (capC) capC.classList.toggle('on', i === 4);
    if (capE) capE.classList.toggle('on', i === 5);
    if (capD) capD.classList.toggle('on', i === 5);
  }

  const lado = (n) => (descs[n].dataset.lado === 'd' ? -1 : 1);      // lado do ovo = oposto ao da descrição
  function xAlvo(u) {
    const i = Math.min(N - 2, Math.floor(u)), e = suave(clamp((u - i - 0.25) / 0.5));
    return lerp(lado(i), lado(i + 1), e);
  }

  function quadro(tempo) {
    const r = sec.getBoundingClientRect();
    const p = clamp(-r.top / (r.height - innerHeight));
    const u = p * (NS - 1);                              // 0 a 5
    const t = (tempo || 0) / 1000;
    mostrar(Math.round(u));

    // passo 1: o trio de ovos sai de cena quando a cartela chega
    const vis = 1 - suave(clamp((u - 0.2) / 0.55));
    grupo.visible = vis > 0.01;
    if (grupo.visible) {
      grupo.position.set(retrato ? 0 : lado(0) * larg * 0.24, (retrato ? 3.2 : Math.sin(t * 0.7) * 0.25) + (1 - vis) * 2.5, 0);
      grupo.scale.setScalar((retrato ? 0.55 : 1) * vis);
      grupo.rotation.y = u * 1.4 + (reduzir ? 0 : t * 0.15);
      partes.forEach(({ m, d }, n) => {
        m.rotation.set(0.1 * Math.sin(u * 2 + n), n * 1.7 + u * 2.2, d.rz);
        m.position.y = d.y + (reduzir ? 0 : Math.sin(t * 0.9 + n * 2) * 0.15);
      });
    }

    // passos 2 a 4: a cartela
    if (pronta) {
      const ap = suave(clamp((u - 0.5) / 0.6));
      pivo.visible = ap > 0.01;
      if (pivo.visible) {
        // lado -> centro (passo 5) -> lado direito do par (passo 6)
        const cen = suave(clamp((u - 3.25) / 0.7)), duo = suave(clamp((u - 4.25) / 0.7));
        const xLado = retrato ? 0 : xAlvo(Math.max(u, 1)) * larg * 0.24;
        const xPar = retrato ? 0 : 0.205 * larg;
        const x = lerp(lerp(xLado, 0, cen), xPar, duo);
        const yRet = retrato ? lerp(3, 1.3, duo) : 0;       // celular: a vermelha sobe só um pouco, para as duas ficarem juntas
        const alvoL = lerp(lerp((retrato ? 0.7 : 0.36), (retrato ? 0.74 : 0.46), cen), (retrato ? 0.52 : 0.33), duo) * larg;
        const esc = (alvoL / largura) * ap;
        pivo.position.set(x, yRet + cen * 0.5 + duo * 0.9 + (1 - ap) * -6 + (reduzir ? 0 : Math.sin(t * 0.8) * 0.2), 0);
        pivo.scale.setScalar(esc);
        pivo.rotation.x = 1.0 - 0.12 * cen + 0.04 * Math.sin(t * 0.6);
        giro.rotation.y = -0.55 + (u - 1) * 0.22 * (1 - cen) - 0.25 * duo + (reduzir ? 0 : Math.sin(t * 0.45) * 0.12 + cen * Math.PI * 2);   // uma volta inteira ao ir para o centro

        // passo 3: os 15 ovos caem (u de 1,55 a 2,6), um a um, com quiques
        const n = ovosCartela.length;
        ovosCartela.forEach((e) => {
          const k = clamp((u - 1.55 - e.ordem * (0.5 / Math.max(1, n - 1))) / 0.5);
          e.g.visible = k > 0;
          const q = k <= 0 ? 0 : 1 - quique(k);                          // 1 no alto, 0 pousado
          e.g.position.set(e.base.x, e.base.y + q * H, e.base.z);          // pousados, os ovos ficam exatamente no lugar: nada vaza pelo rótulo
          e.g.rotation.set(q * 3.2, q * (2.0 + e.ordem), q * 1.4);
        });

        // passo 4: etiqueta e filme fecham a cartela, com uma onda de brilho
        const fecha = u >= 2.6;
        if (etiqueta) etiqueta.visible = fecha;
        filmes.forEach((f) => { f.visible = fecha; });

        if (anel && faiscas) {
          const f = clamp((u - 2.55) / 0.45);                            // 0 a 1 no fim
          atualizarAnel(anel, largura, u - 2.55, t);
          const pos = faiscas.geometry.attributes.position, cor = faiscas.geometry.attributes.color;
          for (let i = 0; i < NF; i++) {
            const kf = (reduzir ? fase[i] : (t * 0.28 + fase[i]) % 1);
            const rad = lerp(0.18, 0.62, kf) * largura;
            const a = ang[i] + kf * 1.2;
            pos.setXYZ(i, Math.cos(a) * rad, (Math.sin(kf * Math.PI) * alt[i] * 0.3 + 0.05) * largura, Math.sin(a) * rad * 0.62);
            const br = Math.sin(kf * Math.PI) * f;
            cor.setXYZ(i, br, br * 0.82, br * 0.35);
          }
          pos.needsUpdate = true; cor.needsUpdate = true;
          faiscas.visible = f > 0;
        }
      }
      // passo 6: a cartela branca entra pela esquerda e as duas ficam lado a lado
      const duoB = suave(clamp((u - 4.25) / 0.7));
      pivoB.visible = prontaB && duoB > 0.01;
      if (pivoB.visible) {
        const alvoB = (retrato ? 0.52 : 0.33) * larg;
        pivoB.position.set(retrato ? 0 : lerp(-0.8 * larg, -0.205 * larg, duoB), (retrato ? -2.1 : 0.9) + (reduzir ? 0 : Math.sin(t * 0.8 + 1.7) * 0.2), 0);
        pivoB.scale.setScalar((alvoB / larguraB) * duoB);
        pivoB.rotation.x = 0.88 + 0.04 * Math.sin(t * 0.6 + 1);
        giroB.rotation.y = 0.3 + (1 - duoB) * Math.PI * 2 + (reduzir ? 0 : Math.sin(t * 0.45 + 1) * 0.12);
        const entrada = u - 4.55;
        atualizarAnel(anelB, larguraB, entrada, t);
        faiscasB.visible = entrada > 0;
        faiscasB.material.opacity = clamp(entrada / 0.45);
      }
      sol.target.position.set(pivo.visible ? pivo.position.x : grupo.position.x, 0, 0);
    } else {
      sol.target.position.set(grupo.position.x, 0, 0);
    }
    renderer.render(scene, camera);
  }

  let naTela = false;                                   // sem medir o layout a cada quadro
  new IntersectionObserver((es) => { naTela = es[es.length - 1].isIntersecting; }).observe(sec);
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
