// Loja feita no Blender (fachada + salão por dentro) para a maquete embutida na página da granja.
// Lado a lado: prédio fechado à esquerda, salão aberto à direita; a frente dos dois olha para +z.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const carregar = (url) => new Promise((ok, erro) => new GLTFLoader().load(url, (g) => ok(g.scene), undefined, erro));
export const carregarInterior = () => carregar('assets/loja-interior.glb?v=2');

// céu suave só para os reflexos (vidro, alumínio, verniz); sem arquivo HDR
export function ambiente(renderer) {
  const pm = new THREE.PMREMGenerator(renderer);
  const s = new THREE.Scene();
  const geo = new THREE.SphereGeometry(50, 48, 24);
  const pos = geo.attributes.position, cores = [];
  const topo = new THREE.Color(0xfff8ea), meio = new THREE.Color(0xf0e2c6), baixo = new THREE.Color(0xa99877);
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i) / 50;
    const c = y > 0 ? meio.clone().lerp(topo, y) : meio.clone().lerp(baixo, -y);
    cores.push(c.r, c.g, c.b);
  }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(cores, 3));
  s.add(new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide })));
  const janela = new THREE.Mesh(new THREE.PlaneGeometry(30, 14), new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide }));
  janela.position.set(20, 22, 30); janela.lookAt(0, 0, 0);
  s.add(janela);
  const tex = pm.fromScene(s, 0.03).texture;
  pm.dispose();
  return tex;
}

export async function criarLojaGlb(renderer) {
  const [fachada, interior] = await Promise.all([carregar('assets/loja-fachada.glb'), carregarInterior()]);
  const grupo = new THREE.Group();
  fachada.position.set(-6.4, 0, 1.6);
  interior.position.set(6.4, 0, 1.6);
  grupo.add(fachada, interior);
  grupo.traverse((o) => {
    if (o.isMesh) {
      o.castShadow = o.material?.transparent !== true;
      o.receiveShadow = true;
      for (const m of [].concat(o.material)) if (m.map) m.map.anisotropy = 4;
    }
  });
  grupo.updateMatrixWorld(true);
  const caixa = new THREE.Box3().setFromObject(grupo);
  const centro = caixa.getCenter(new THREE.Vector3());
  const tamanho = caixa.getSize(new THREE.Vector3());
  const parte = (o) => { const c = new THREE.Box3().setFromObject(o); return { centro: c.getCenter(new THREE.Vector3()), tamanho: c.getSize(new THREE.Vector3()) }; };
  return {
    fachada: parte(fachada),
    interior: parte(interior),
    grupo,
    ambiente: ambiente(renderer),
    alvo: new THREE.Vector3(centro.x, tamanho.y * 0.32, centro.z),
    centro,
    dist: Math.max(tamanho.x * 1.95, tamanho.z * 2.6),   // enquadra a largura e a profundidade
    base: caixa.min.y,
    tamanho,
  };
}
