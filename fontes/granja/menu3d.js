// Macapá · menu lateral: a cartela de ovos em 3D fica ao lado dos links e muda de posição conforme a opção sob o mouse
// (mesmo jeito da caixa de leite no b-egg.farm). Só carrega na primeira vez que o menu abre; sem WebGL, fica a logo.
import * as THREE from '../vendor/three.module.js';
import { GLTFLoader } from '../vendor/addons/loaders/GLTFLoader.js';
import { ambiente } from '../src/lojaGlb.js';

const menu = document.getElementById('menu');
const cv = menu ? menu.querySelector('.menu__cartela') : null;
const botao = document.querySelector('.topo__burger');
const elos = menu ? [...menu.querySelectorAll('.menu__links a')] : [];
if (menu && cv && botao) botao.addEventListener('click', iniciar, { once: true });

function iniciar() {
  const reduzir = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, k) => a + (b - a) * k;
  const saiu = (k) => { const c = 1.70158; return 1 + (c + 1) * Math.pow(k - 1, 3) + c * Math.pow(k - 1, 2); };

  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true }); renderer.debug.checkShaderErrors = false; }
  catch (e) { console.warn('WebGL indisponível, o menu fica com a logo', e); return; }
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

  const pivo = new THREE.Group();   // inclinação (x) e leve torção (z)
  const giro = new THREE.Group();   // giro em torno do eixo da cartela (y)
  pivo.add(giro);
  cena.add(pivo);
  let largura = 0.26, pronta = false;

  function medir() {
    const w = cv.clientWidth, h = cv.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  new ResizeObserver(medir).observe(cv);

  // uma posição para cada opção do menu: [inclinação, giro, torção, deslocamento x, deslocamento y, escala]
  const POSES = [
    [0.95, -0.6, 0.0, 0.00, 0.00, 1.00],    // Início: três quartos
    [1.25, 0.35, 0.1, -0.03, 0.02, 1.00],   // A granja
    [0.6, -1.1, -0.08, 0.03, -0.02, 1.04],  // História: quase de frente
    [1.45, 0.9, 0.0, 0.00, 0.00, 1.05],     // Empreendimentos: de cima
    [0.3, 0.3, 0.28, 0.03, 0.03, 1.08],     // Da granja à mesa: em pé, tombada
    [1.0, -0.2, -0.25, -0.03, -0.01, 0.98]  // Contato: de frente, inclinada
  ];
  let alvo = 0, mx = 0, my = 0, abriuEm = performance.now();
  const atual = POSES[0].slice();
  elos.forEach((a, i) => {
    a.addEventListener('mouseenter', () => { alvo = i; });
    a.addEventListener('focus', () => { alvo = i; });
  });
  menu.querySelector('.menu__links').addEventListener('mouseleave', () => { alvo = 0; });
  menu.addEventListener('mousemove', (e) => {
    mx = (e.clientX / innerWidth) * 2 - 1;
    my = (e.clientY / innerHeight) * 2 - 1;
  });

  new GLTFLoader().load('assets/cartela-15-ovos.glb?v=2', (gltf) => {
    const m = gltf.scene;
    const caixa = new THREE.Box3().setFromObject(m);
    largura = caixa.getSize(new THREE.Vector3()).x;
    m.position.sub(caixa.getCenter(new THREE.Vector3()));
    giro.add(m);
    m.traverse((o) => { if (o.isMesh) for (const mt of [].concat(o.material)) if (mt.map) mt.map.anisotropy = 8; });
    medir();
    renderer.compile(cena, camera);
    pronta = true;
    menu.classList.add('tem3d');
    abriuEm = performance.now();
    ligar();
  }, undefined, (erro) => console.warn('Cartela do menu não carregou', erro));

  let rodando = false, antes = 0;
  function quadro(agora) {
    if (!menu.classList.contains('on')) { rodando = false; return; }
    requestAnimationFrame(quadro);
    if (!pronta) return;
    const dt = Math.min(0.05, (agora - antes) / 1000 || 0.016);
    antes = agora;
    const k = reduzir ? 1 : 1 - Math.exp(-dt * 5.5);
    const P = POSES[alvo];
    for (let i = 0; i < 6; i++) atual[i] = lerp(atual[i], P[i], k);

    const t = agora / 1000;
    const ent = reduzir ? 1 : clamp((agora - abriuEm - 350) / 1300);       // entra girando quando o menu abre
    const e = reduzir ? 1 : saiu(ent);
    const meiaW = meia * camera.aspect;
    const lado = Math.min(meiaW * 2 * 0.74, meia * 2 * 0.9);                // tamanho do que cabe no quadro

    pivo.position.set((atual[3] * 2 + mx * 0.03) * meiaW, (atual[4] * 2 - my * 0.03 + 0.012 * Math.sin(t * 1.3)) * meia, 0);
    pivo.scale.setScalar((lado * atual[5] * lerp(0.3, 1, e)) / largura);
    pivo.rotation.x = atual[0] + 0.04 * Math.sin(t * 0.7) - my * 0.1;
    pivo.rotation.z = atual[2];
    giro.rotation.y = atual[1] + (1 - ent) * Math.PI * 2 * (reduzir ? 0 : 1) + mx * 0.18 + 0.06 * Math.sin(t * 0.9);
    renderer.render(cena, camera);
  }
  function ligar() {
    if (rodando || !menu.classList.contains('on')) return;
    rodando = true;
    requestAnimationFrame(quadro);
  }
  botao.addEventListener('click', () => { if (menu.classList.contains('on')) { abriuEm = performance.now(); ligar(); } });
  ligar();
}
