import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { ambiente, carregarInterior } from './lojaGlb.js';

const vistas = [
  { camera: 'ilha', nome: 'Ilha e letreiro', imagem: 'loja-interior.webp' },
  { camera: 'mercearia', nome: 'Mercearia', imagem: 'loja-interior-mercearia.webp' },
  { camera: 'caixas', nome: 'Caixas', imagem: 'loja-interior-caixas.webp' },
];
const canvas = document.querySelector('#cena');
const palco = canvas.parentElement;
const painel = document.querySelector('#painel-produtos');
const status = document.querySelector('#painel-texto');
const ajuda = document.querySelector('.rodape small');
const previa = document.createElement('img');
canvas.after(previa);
document.body.classList.add('tour');
document.title = 'Interior da loja · Macapá Alimentos';
document.querySelector('#painel-titulo').textContent = 'Interior da loja';
document.querySelector('#carregando').classList.add('fora');
document.querySelector('#visitar-interior').classList.add('ativo');
document.querySelector('#visitar-interior').setAttribute('aria-current', 'page');
for (const btn of document.querySelectorAll('[data-vista]')) {
  btn.classList.remove('ativo');
  btn.onclick = () => location.assign('?vista=' + btn.dataset.vista);
}
status.setAttribute('role', 'status');
status.textContent = 'Carregando o interior em 3D…';
let atual = vistas[0];
let reposicionar;
function selecionar(vista) {
  atual = vista;
  previa.alt = 'Interior da Macapá Alimentos · ' + vista.nome;
  if (!previa.hidden) previa.src = 'assets/' + vista.imagem + '?v=2';
  for (const b of painel.children) {
    const ativo = b.dataset.camera === vista.camera;
    b.classList.toggle('ativo', ativo);
    b.setAttribute('aria-pressed', String(ativo));
  }
  reposicionar?.(vista);
}
for (const v of vistas) {
  const b = document.createElement('button');
  b.className = 'chip';
  b.dataset.camera = v.camera;
  b.textContent = v.nome;
  b.onclick = () => selecionar(v);
  painel.appendChild(b);
}
selecionar(atual);

async function iniciar() {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  const cena = new THREE.Scene();
  cena.background = new THREE.Color(0xe8e3d9);
  cena.environment = ambiente(renderer);
  cena.environmentIntensity = 0.65;
  cena.add(new THREE.HemisphereLight(0xfffaf1, 0xc3a68d, 1.05));
  for (const [x, z] of [[0,-2], [0,-6], [0,-10], [-5.7,-2.3]]) {
    const luz = new THREE.PointLight(0xfff8eb, 22, 10, 2);
    luz.position.set(x, 3.42, z);
    cena.add(luz);
  }
  const salao = await carregarInterior();
  cena.add(salao);
  const cameras = [];
  salao.traverse(obj => { if (obj.isPerspectiveCamera) cameras.push(obj); });
  for (const v of vistas) {
    v.origem = cameras.find(c => (c.userData.name || c.name).includes(v.camera));
    if (!v.origem) throw new Error('Câmera ausente: ' + v.camera);
  }
  const camera = new THREE.PerspectiveCamera(60, 1, 0.035, 80);
  const controles = new OrbitControls(camera, canvas);
  controles.enablePan = false;
  controles.minDistance = 0.35;
  controles.maxDistance = 2.8;
  const render = () => renderer.render(cena, camera);
  controles.addEventListener('change', render);
  function ajustar() {
    renderer.setSize(palco.clientWidth, palco.clientHeight, false);
    camera.aspect = palco.clientWidth / Math.max(1, palco.clientHeight);
    camera.fov = atual.origem.fov + (camera.aspect < 1 ? 15 : 0);
    camera.updateProjectionMatrix();
    render();
  }
  reposicionar = v => {
    const origem = v.origem;
    origem.getWorldPosition(camera.position);
    origem.getWorldDirection(controles.target).multiplyScalar(1.40).add(camera.position);
    camera.up.copy(origem.up);
    controles.update();
    ajustar();
  };
  reposicionar(atual);
  new ResizeObserver(ajustar).observe(palco);
  previa.hidden = true;
  status.textContent = '';
  ajuda.textContent = 'Arraste para girar · role para aproximar';
}
iniciar().catch(erro => {
  console.warn('Visualização do interior', erro);
  status.textContent = 'Exibindo as imagens do modelo.';
  ajuda.textContent = '';
});
