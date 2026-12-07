import * as THREE from '../vendor/three.module.js';

// Mesmo perfil e mesmas texturas de poros das cartelas em GLB.
export function criarOvos(aoCarregar) {
  const perfil = [];
  for (let i = 0; i <= 40; i++) {
    const t = Math.PI * (1 - i / 40);
    const y = Math.cos(t);
    const raio = Math.sin(t) * 0.765 * (1 - 0.135 * y + 0.018 * (1 - y * y));
    perfil.push(new THREE.Vector2(raio, y));
  }
  const geo = new THREE.LatheGeometry(perfil, 56);
  const loader = new THREE.TextureLoader();
  const map = loader.load('assets/casca-albedo.webp', aoCarregar);
  map.colorSpace = THREE.SRGBColorSpace;
  const normalMap = loader.load('assets/casca-normal.webp', aoCarregar);
  for (const textura of [map, normalMap]) {
    textura.wrapS = THREE.RepeatWrapping;
    textura.repeat.x = 2;
  }
  const tipos = [0xfff6e7, 0xcc8352, 0xe2a36e].map(color => new THREE.MeshStandardMaterial({
    color, map, normalMap, normalScale: new THREE.Vector2(0.58, 0.58), roughness: 0.60,
  }));
  return { geo, tipos };
}
