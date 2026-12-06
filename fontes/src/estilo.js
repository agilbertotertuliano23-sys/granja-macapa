// Paleta, materiais "ilustrados" (toon + contorno) e ajudantes de geometria.
import * as THREE from 'three';

export const COR = {
  creme: 0xf4ead7, concreto: 0xe6dfd1, pedra: 0xd9d2c5, pedraEsc: 0xb4ab9c,
  teal: 0x1f7a70, tealEsc: 0x175a53, tealClaro: 0x3a978a,
  aluminio: 0xc7cccb, branco: 0xf8f6f1, grafite: 0x3a3d3c,
  folha: 0x86a94c, folhaEsc: 0x5f8a3a, tronco: 0x8a6646, terra: 0x6b4a33,
  madeira: 0xd8a96e, madeiraEsc: 0xb07c45, chao: 0xeee3cc, asfalto: 0x9a948b,
};

// número pseudoaleatório com semente (a cena sai igual em toda visita)
export function rng(seed = 1) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// 3 faixas de luz: sombra, meio-tom, luz (visual de ilustração)
const gradiente = (() => {
  const t = new THREE.DataTexture(new Uint8Array([125, 195, 255]), 3, 1, THREE.RedFormat);
  t.minFilter = t.magFilter = THREE.NearestFilter;
  t.generateMipmaps = false;
  t.needsUpdate = true;
  return t;
})();

const cache = new Map();
// mat(cor) é compartilhado; mat(cor, {...}) cria um material próprio
export function mat(cor, extra) {
  if (!extra && cache.has(cor)) return cache.get(cor);
  const m = new THREE.MeshToonMaterial({ color: cor, gradientMap: gradiente, ...(extra || {}) });
  if (!extra) cache.set(cor, m);
  return m;
}

export function matTex(map, extra = {}) {
  return new THREE.MeshToonMaterial({ map, gradientMap: gradiente, ...extra });
}

export function semContorno(m) {
  m.userData.outlineParameters = { visible: false };
  return m;
}

export function contornoFino(m, espessura = 0.0016) {
  m.userData.outlineParameters = { thickness: espessura };
  return m;
}

export function vidro(cor = 0xd4eef2, opacidade = 0.28) {
  return semContorno(new THREE.MeshToonMaterial({
    color: cor, gradientMap: gradiente, transparent: true, opacity: opacidade, depthWrite: false,
  }));
}

// caixa com UV em metros: a textura repetida mantém o tamanho real em todas as faces
export function caixaUV(w, h, d) {
  const g = new THREE.BoxGeometry(w, h, d);
  const uv = g.attributes.uv;
  const dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let f = 0; f < 6; f++) {
    for (let k = 0; k < 4; k++) {
      const i = f * 4 + k;
      uv.setXY(i, uv.getX(i) * dims[f][0], uv.getY(i) * dims[f][1]);
    }
  }
  return g;
}

// bloco apoiado pela base: y é o chão do bloco, x/z o centro
export function bloco(pai, material, [w, h, d], [x, y, z], uvMetros = false) {
  const m = new THREE.Mesh(uvMetros ? caixaUV(w, h, d) : new THREE.BoxGeometry(w, h, d), material);
  m.position.set(x, y + h / 2, z);
  m.castShadow = !material.transparent;
  m.receiveShadow = true;
  pai.add(m);
  return m;
}

export function plano(pai, material, w, h, [x, y, z], rotY = 0) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), material);
  m.position.set(x, y, z);
  m.rotation.y = rotY;
  m.receiveShadow = true;
  pai.add(m);
  return m;
}

export function ancora(pai, x, y, z) {
  const o = new THREE.Object3D();
  o.position.set(x, y, z);
  pai.add(o);
  return o;
}
