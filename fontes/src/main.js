// Cena: prédio fechado à esquerda, linha de produtos (salão por dentro) à direita.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { OutlineEffect } from 'three/addons/effects/OutlineEffect.js';
import { COR, mat, semContorno } from './estilo.js';
import { criarEntorno, TOPO } from './entorno.js';
import { criarPredio } from './predio.js';
import { criarLinha } from './linha.js';
import { Rotulos } from './rotulos.js';
import { criarLojaGlb, carregarInterior } from './lojaGlb.js';

// as letras dos letreiros são desenhadas em canvas: esperar as fontes (com limite, se estiver offline)
if (document.fonts) {
  const pedidos = ['900 96px Nunito', '800 84px Nunito', 'italic 600 76px Fraunces'].map((f) => document.fonts.load(f));
  await Promise.race([Promise.all(pedidos), new Promise((ok) => setTimeout(ok, 2500))]);
}

const canvas = document.getElementById('cena');
const palco = canvas.parentElement;
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
const efeito = new OutlineEffect(renderer, { defaultThickness: 0.0032, defaultColor: [0.24, 0.17, 0.12], defaultAlpha: 0.85 });

const cena = new THREE.Scene();
cena.background = new THREE.Color(COR.chao);
const camera = new THREE.PerspectiveCamera(28, 1, 0.3, 400);
const controles = new OrbitControls(camera, canvas);
controles.enableDamping = true;
controles.dampingFactor = 0.08;
controles.maxPolarAngle = 1.42;
controles.minDistance = 2.5;
controles.maxDistance = 140;
controles.screenSpacePanning = true;
// ?embed: a maquete dentro da página da granja (sem menu/painel; vista de frente, inclinada para a direita)
const EMBED = new URLSearchParams(location.search).has('embed');
if (EMBED) document.body.classList.add('embed');

// luz: céu quente + sol com sombra cobrindo os dois modelos
const hemi = new THREE.HemisphereLight(0xfff7ea, 0xd8c6a6, EMBED ? 1.2 : 1.5);
cena.add(hemi);
const centro = new THREE.Vector3(8.5, 0, -6.5);
// embutido: sol mais quente e baixo, vindo da frente à direita (fachada iluminada, sombras mais compridas)
const sol = new THREE.DirectionalLight(EMBED ? 0xffe0b0 : 0xfff1dc, EMBED ? 2.9 : 2.4);
sol.position.copy(centro).add(EMBED ? new THREE.Vector3(12, 22, 30) : new THREE.Vector3(16, 30, 22));
sol.target.position.copy(centro);
sol.castShadow = true;
sol.shadow.mapSize.set(2048, 2048);
Object.assign(sol.shadow.camera, { left: -26, right: 26, top: 26, bottom: -26, near: 1, far: 90 });
sol.shadow.bias = -0.0004;
sol.shadow.normalBias = 0.03;
sol.shadow.radius = EMBED ? 5 : 3;
cena.add(sol, sol.target);

const chao = new THREE.Mesh(new THREE.CircleGeometry(120, 64), semContorno(mat(COR.chao, {})));
chao.rotation.x = -Math.PI / 2;
chao.position.y = -0.002;
chao.receiveShadow = true;
cena.add(chao);

const entorno = criarEntorno();
cena.add(entorno.grupo);
const predio = criarPredio();
predio.grupo.position.y = TOPO;
cena.add(predio.grupo);
const linha = criarLinha();
linha.grupo.position.set(17, 0, -13);
cena.add(linha.grupo);
cena.updateMatrixWorld(true);

// embutido: a loja feita no Blender (GLB) entra no lugar da procedural; se não carregar, fica a procedural
let glb = null;
let chaoAntigo = null, chaoNovo = null;
{
  try {
    glb = await criarLojaGlb(renderer);
    cena.add(glb.grupo);
    for (const g of [entorno.grupo, predio.grupo, linha.grupo]) g.visible = false;
    cena.environment = glb.ambiente;
    cena.environmentIntensity = 0.85;
    hemi.intensity = 0.55;
    chaoAntigo = { material: chao.material, y: chao.position.y };
    chao.position.y = glb.base - 0.02;                 // a laje dos dois modelos aparece como base de maquete
    chao.material = new THREE.ShadowMaterial({ opacity: 0.24 });   // chão = fundo creme da cena + só a sombra
    chaoNovo = chao.material;
    sol.target.position.copy(glb.centro);
    sol.position.copy(glb.centro).add(new THREE.Vector3(12, 22, 30));
    Object.assign(sol.shadow.camera, { left: -20, right: 20, top: 20, bottom: -20 });
    sol.shadow.camera.updateProjectionMatrix();
    const rua = new THREE.Mesh(new THREE.PlaneGeometry(70, 5.4), new THREE.MeshStandardMaterial({ color: 0x9a948b, roughness: 0.92 }));
    rua.rotation.x = -Math.PI / 2;
    rua.position.set(glb.centro.x, glb.base - 0.015, 8.2);
    rua.receiveShadow = true;
    cena.add(rua);
  } catch (erro) {
    console.warn('GLB da loja não carregou; mantendo a loja procedural', erro);
    glb = null;
  }
}

// embutido: a câmera da rolagem termina na câmera "Ilha e letreiro" do Blender, dentro do salão
let rota = null;
if (EMBED && glb) {
  glb.grupo.updateMatrixWorld(true);
  const cams = [];
  glb.grupo.traverse((o) => { if (o.isPerspectiveCamera) cams.push(o); });
  const ilha = cams.find((c) => /ilha/i.test(`${c.userData?.name || ''}${c.name}${c.parent?.name || ''}`));
  if (ilha) {
    const pos = new THREE.Vector3(), dir = new THREE.Vector3();
    ilha.getWorldPosition(pos); ilha.getWorldDirection(dir);
    for (const [x, z] of [[0, -2], [0, -6], [0, -10], [-5.7, -2.3]]) {        // luz de teto do salão (as mesmas da vista interior)
      const luz = new THREE.PointLight(0xfff8eb, 16, 10, 2);
      luz.position.set(6.4 + x, 3.42, 1.6 + z);
      cena.add(luz);
    }
    const frente = new THREE.Vector3(pos.x + 0.6, 2.4, 9.2);                    // diante da abertura do salão
    rota = {
      pos: [null, frente, pos],
      alvo: [null, new THREE.Vector3(6.4, 1.7, -3), pos.clone().addScaledVector(dir, 3)],
      fov: ilha.fov || 64,
    };
  }
}

// ---------- etiquetas ----------
const rot = new Rotulos(document.getElementById('rotulos'), camera, canvas);
const NOVA = !!glb && !EMBED;                  // página da loja com a maquete do site (Blender) em vez da procedural antiga
const ancoraGlb = (c, t, dy) => { const o = new THREE.Object3D(); o.position.set(c.x, c.y + t.y / 2 + dy, c.z); cena.add(o); return o; };
const tPredio = NOVA ? ancoraGlb(glb.fachada.centro, glb.fachada.tamanho, 0.8) : predio.titulo;
const tInterior = NOVA ? ancoraGlb(glb.interior.centro, glb.interior.tamanho, 0.8) : linha.titulo;
rot.add('Prédio · fechado', tPredio, ['geral'], 'titulo').addEventListener('click', () => mudarVista('predio'));
rot.add('Interior da loja', tInterior, ['geral'], 'titulo').addEventListener('click', () => location.assign('?vista=interior'));
predio.partes.forEach((p) => rot.add(p.texto, p.ancora, ['predio'], 'secao'));
linha.secoes.forEach((p) => rot.add(p.texto, p.ancora, ['linha'], 'secao'));
linha.produtos.forEach((p) => { p.rotulo = rot.add(p.nome, p.ancora, ['linha', 'produto'], 'produto'); });

// ---------- câmera ----------
const DIR = (EMBED ? new THREE.Vector3(0.5, 0.4, 1) : new THREE.Vector3(1, 0.78, 1.15)).normalize();
const VISTAS = {
  geral: glb ? { alvo: glb.alvo, dist: glb.dist } : { alvo: new THREE.Vector3(8.5, 2.5, -6.5), dist: EMBED ? 58 : 60 },
  predio: NOVA ? { alvo: glb.fachada.centro.clone(), dist: Math.max(glb.fachada.tamanho.x * 1.9, glb.fachada.tamanho.y * 2.6) } : { alvo: new THREE.Vector3(0.6, 3.8, 0.8), dist: 34 },
  linha: { alvo: linha.grupo.position.clone().add(new THREE.Vector3(0, 1.2, 0)), dist: 25 },
};
let anim = null;

function irPara(alvo, dist) {
  const a = camera.aspect;
  const fator = a < 1 ? 1.3 / a : a < 1.4 ? 1.15 : 1;
  anim = {
    t0: performance.now(), dur: 1100,
    deAlvo: controles.target.clone(), paraAlvo: alvo.clone(),
    dePos: camera.position.clone(), paraPos: alvo.clone().addScaledVector(DIR, dist * fator),
  };
}
controles.addEventListener('start', () => { anim = null; });

// embutido: balanço lento em volta da vista de frente + aproximação ligada à rolagem da página (mensagem {maq: 0..1})
let toque = 0, rolagem = 0, parado = false, entrando = null;
if (EMBED) {
  controles.addEventListener('start', () => { toque = Infinity; });
  controles.addEventListener('end', () => { toque = performance.now() + 4000; });
  addEventListener('message', (e) => {
    if (typeof e.data?.maq === 'number') rolagem = Math.min(1, Math.max(0, e.data.maq));
    if (typeof e.data?.pausa === 'boolean') parado = e.data.pausa;
  });
}
// a câmera sai da vista de frente, desce até a abertura do salão e entra até a câmera do Blender (curva suave entre os três pontos)
let curvaP = null, curvaA = null;
function entrarNaLoja(m) {
  if (!entrando) {
    entrando = { fov: camera.fov, near: camera.near };
    curvaP = new THREE.CatmullRomCurve3([camera.position.clone(), rota.pos[1], rota.pos[2]], false, 'centripetal');
    curvaA = new THREE.CatmullRomCurve3([controles.target.clone(), rota.alvo[1], rota.alvo[2]], false, 'centripetal');
    camera.near = 0.1;
  }
  const s = m * m * (3 - 2 * m);
  camera.position.copy(curvaP.getPoint(s));
  controles.target.copy(curvaA.getPoint(s));
  camera.lookAt(controles.target);
  camera.fov = entrando.fov + (rota.fov - entrando.fov) * s;
  const w = palco.clientWidth, h = palco.clientHeight;
  if (w > h * 1.1) camera.setViewOffset(w, h, -w * (glb ? 0.14 : 0.2) * (1 - s), 0, w, h);      // a vista centraliza ao entrar
  camera.updateProjectionMatrix();
}
function sairDaLoja() {
  if (!entrando) return;
  camera.fov = entrando.fov; camera.near = entrando.near;
  entrando = null;
  ajustar();
}
function movimentoEmbutido(agora) {
  if (rota && rolagem > 0.002 && agora > toque) { entrarNaLoja(rolagem); return; }
  sairDaLoja();
  const livre = agora > toque;
  controles.autoRotate = livre;
  if (!livre) return;
  controles.autoRotateSpeed = Math.cos(agora / 1000 * 0.45) * 0.7;      // ±9° em torno da vista de frente
  const a = camera.aspect, fator = a < 1 ? 1.3 / a : a < 1.4 ? 1.15 : 1;
  const alvoD = VISTAS.geral.dist * fator * (1 - (glb ? 0.08 : 0.2) * rolagem);        // rolando a página, a câmera se aproxima
  const v = camera.position.clone().sub(controles.target), d = v.length();
  camera.position.copy(controles.target).addScaledVector(v.normalize(), d + (alvoD - d) * 0.05);
}

// ---------- painel ----------
const TEXTOS = {
  geral: ['A loja inteira', 'À esquerda, o prédio da Macapá Alimentos fechado. À direita, o salão por dentro com a linha de produtos. Clique num título ou num produto.'],
  predio: ['Prédio', 'Térreo com vitrine, porta de vidro, letreiro e porta de aço. No 1º andar, janelas e sacada de vidro. Fachada em azulejo creme.'],
  linha: ['Linha de produtos', 'Geladeiras de frios no fundo, mercearia na parede e na ilha, açougue, congelados, caixa e a vitrine com os mais pedidos.'],
};
const botoes = document.querySelectorAll('[data-vista]');
const titulo = document.getElementById('painel-titulo'), texto = document.getElementById('painel-texto');

// O catálogo mantém as âncoras dos produtos. A visão geral usa o salão fotografado.
let interiorGeral;
const luzNova = { hemi: hemi.intensity, env: cena.environment, envI: cena.environmentIntensity, solAlvo: sol.target.position.clone(), solPos: sol.position.clone() };
const luzAntiga = { hemi: 1.5, env: null, envI: 1, solAlvo: centro.clone(), solPos: centro.clone().add(new THREE.Vector3(16, 30, 22)) };
function exibirSalao(modo) {
  if (NOVA) {
    const catalogo = modo === 'linha' || modo === 'produto';
    glb.grupo.visible = !catalogo;
    for (const g of [entorno.grupo, predio.grupo, linha.grupo]) g.visible = catalogo;
    const L = catalogo ? luzAntiga : luzNova;
    hemi.intensity = L.hemi; cena.environment = L.env; cena.environmentIntensity = L.envI;
    sol.target.position.copy(L.solAlvo); sol.position.copy(L.solPos);
    chao.material = catalogo ? chaoAntigo.material : chaoNovo;
    chao.position.y = catalogo ? chaoAntigo.y : glb.base - 0.02;
    return;
  }
  if (!interiorGeral) return;
  const catalogo = modo === 'linha' || modo === 'produto';
  interiorGeral.visible = !catalogo;
  linha.grupo.visible = catalogo;
}
if (!EMBED && !glb) {
  carregarInterior().then(modelo => {
    modelo.position.copy(linha.grupo.position).add(new THREE.Vector3(1.5, 0.17, 6.2));
    modelo.traverse(o => {
      if (o.isMesh) {
        for (const m of [].concat(o.material)) m.userData.outlineParameters = { visible: false };
      }
    });
    interiorGeral = modelo;
    cena.add(modelo);
    exibirSalao(rot.modo);
  }).catch(erro => console.warn('Falha ao carregar o salão na visão geral', erro));
}

function mudarVista(nome) {
  rot.modo = nome;
  exibirSalao(nome);
  botoes.forEach((b) => b.classList.toggle('ativo', b.dataset.vista === nome));
  [titulo.textContent, texto.textContent] = TEXTOS[nome];
  document.querySelectorAll('.chip').forEach((c) => c.classList.remove('ativo'));
  irPara(VISTAS[nome].alvo, VISTAS[nome].dist);
}
botoes.forEach((b) => b.addEventListener('click', () => mudarVista(b.dataset.vista)));

const lista = document.getElementById('painel-produtos');
for (const grupo of ['Mais pedidos', 'Do nosso mercado']) {
  const h = document.createElement('h3');
  h.textContent = grupo;
  lista.appendChild(h);
  const caixaChips = document.createElement('div');
  caixaChips.className = 'chips';
  lista.appendChild(caixaChips);
  for (const p of linha.produtos.filter((q) => q.grupo === grupo)) {
    const b = document.createElement('button');
    b.className = 'chip';
    b.textContent = p.nome;
    b.addEventListener('click', () => {
      rot.modo = 'produto';
      exibirSalao('produto');
      botoes.forEach((x) => x.classList.remove('ativo'));
      document.querySelectorAll('.chip').forEach((c) => c.classList.toggle('ativo', c === b));
      [titulo.textContent, texto.textContent] = [p.nome, `${grupo} · na vitrine de destaque, na frente do salão.`];
      const alvo = new THREE.Vector3();
      p.obj.getWorldPosition(alvo);
      irPara(alvo, 4.5);
    });
    caixaChips.appendChild(b);
  }
}

// ---------- laço ----------
function ajustar() {
  const w = palco.clientWidth, h = palco.clientHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  // embutido em tela larga: a cena desloca para a direita, deixando a esquerda livre para o cartão
  if (EMBED && w > h * 1.1) camera.setViewOffset(w, h, -w * (glb ? 0.14 : 0.2), 0, w, h); else camera.clearViewOffset();
  camera.updateProjectionMatrix();
}
new ResizeObserver(ajustar).observe(palco);
ajustar();

camera.position.copy(VISTAS.geral.alvo).addScaledVector(DIR, 95);
controles.target.copy(VISTAS.geral.alvo);
const vistaInicial = new URLSearchParams(location.search).get('vista');
mudarVista(!EMBED && ['predio', 'linha'].includes(vistaInicial) ? vistaInicial : 'geral');

const suave = (k) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
function quadro(agora) {
  if (parado) { requestAnimationFrame(quadro); return; }
  if (anim) {
    const k = Math.min(1, (agora - anim.t0) / anim.dur), e = suave(k);
    controles.target.lerpVectors(anim.deAlvo, anim.paraAlvo, e);
    camera.position.lerpVectors(anim.dePos, anim.paraPos, e);
    if (k === 1) anim = null;
  }
  if (EMBED && !anim) movimentoEmbutido(agora);
  if (!entrando) controles.update();
  entorno.atualizar(agora / 1000);
  (glb ? renderer : efeito).render(cena, camera);   // GLB do Blender: sem o contorno de desenho
  rot.atualizar();
  requestAnimationFrame(quadro);
}
requestAnimationFrame(quadro);
document.getElementById('carregando').classList.add('fora');
