// Calçada de hexágonos com guia arredondada, rua, árvore, floreiras, balões e poste.
import * as THREE from 'three';
import { COR, mat, matTex, bloco, rng } from './estilo.js';
import * as TX from './texturas.js';

export const TOPO = 0.32; // altura do piso da calçada (o prédio fica em cima)

// retângulo arredondado no plano do chão (o y da forma vira -z após girar)
function forma(x0, z0, x1, z1, r) {
  const s = new THREE.Shape();
  const a = x0, b = -z1, c = x1, d = -z0;
  s.moveTo(a + r, b);
  s.lineTo(c - r, b);
  s.absarc(c - r, b + r, r, -Math.PI / 2, 0);
  s.lineTo(c, d - r);
  s.absarc(c - r, d - r, r, 0, Math.PI / 2);
  s.lineTo(a + r, d);
  s.absarc(a + r, d - r, r, Math.PI / 2, Math.PI);
  s.lineTo(a, b + r);
  s.absarc(a + r, b + r, r, Math.PI, Math.PI * 1.5);
  return s;
}

function laje(shape, altura, materiais) {
  const geo = new THREE.ExtrudeGeometry(shape, { depth: altura, bevelEnabled: false, curveSegments: 10 });
  geo.rotateX(-Math.PI / 2);
  const m = new THREE.Mesh(geo, materiais);
  m.castShadow = m.receiveShadow = true;
  return m;
}

function copa(pai, pontos, rand) {
  const claro = mat(COR.folha), escuro = mat(COR.folhaEsc);
  pontos.forEach(([x, y, z, r], i) => {
    const m = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), i % 3 ? claro : escuro);
    m.position.set(x, y, z);
    m.rotation.set(rand() * 3, rand() * 3, 0);
    m.castShadow = m.receiveShadow = true;
    pai.add(m);
  });
}

function arvore(g, x, z, rand) {
  const a = new THREE.Group();
  a.position.set(x, TOPO, z);
  g.add(a);
  bloco(a, mat(COR.terra), [1.1, 0.03, 1.1], [0, 0, 0]);
  const tronco = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.16, 2.6, 8), mat(COR.tronco));
  tronco.position.y = 1.3;
  tronco.castShadow = true;
  a.add(tronco);
  copa(a, [[0, 3.0, 0, 1.0], [0.7, 2.7, 0.2, 0.75], [-0.6, 2.8, -0.1, 0.8], [0.1, 3.6, 0.3, 0.75],
    [0.2, 2.6, -0.7, 0.7], [-0.3, 2.5, 0.65, 0.7], [-0.1, 3.5, -0.5, 0.65]], rand);
}

function floreira(g, x, z, rand, larg = 1.2) {
  const v = new THREE.Group();
  v.position.set(x, TOPO, z);
  g.add(v);
  bloco(v, mat(COR.pedra), [larg, 0.65, larg], [0, 0, 0]);
  bloco(v, mat(COR.terra), [larg - 0.16, 0.02, larg - 0.16], [0, 0.65, 0]);
  copa(v, [[-0.25, 0.9, -0.2, 0.34], [0.25, 0.92, -0.15, 0.3], [0, 0.95, 0.25, 0.32], [0.05, 1.15, 0, 0.26]], rand);
  const flor = [mat(0xf6d55c), mat(0xffffff)];
  for (let i = 0; i < 7; i++) {
    const f = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), flor[i % 2]);
    const a = rand() * Math.PI * 2, r = 0.15 + rand() * 0.3;
    f.position.set(Math.cos(a) * r, 1.05 + rand() * 0.25, Math.sin(a) * r);
    v.add(f);
  }
}

function baloes(g, x, z) {
  const b = new THREE.Group();
  b.position.set(x, TOPO, z);
  g.add(b);
  const cores = [0x1f8f86, 0xa9c94a, 0x4d9a52].map((c) => mat(c));
  const geo = new THREE.SphereGeometry(0.2, 14, 10);
  for (let i = 0; i < 10; i++) {
    const m = new THREE.Mesh(geo, cores[i % 3]);
    const a = i * 2.3;
    m.position.set(Math.cos(a) * 0.17, 0.35 + i * 0.22, Math.sin(a) * 0.17);
    m.scale.set(1, 1.15, 1);
    m.castShadow = true;
    b.add(m);
  }
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.12, 12), mat(COR.grafite));
  base.position.y = 0.06;
  b.add(base);
  return b;
}

function poste(g, x, z) {
  const p = new THREE.Group();
  p.position.set(x, TOPO, z);
  g.add(p);
  const haste = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 4.2, 10), mat(COR.grafite));
  haste.position.y = 2.1;
  haste.castShadow = true;
  p.add(haste);
  bloco(p, mat(COR.grafite), [0.9, 0.06, 0.08], [-0.4, 4.1, 0]);
  bloco(p, mat(0xfff3cf, { emissive: 0xffe9a8, emissiveIntensity: 0.4 }), [0.4, 0.1, 0.22], [-0.75, 3.98, 0]);
}

export function criarEntorno() {
  const g = new THREE.Group();
  g.name = 'entorno';
  const rand = rng(9);

  g.add(laje(forma(-7.9, -5.9, 8.4, 7.9, 1.6), TOPO - 0.04, [mat(COR.pedra), mat(COR.pedraEsc)]));
  g.add(laje(forma(-7.5, -5.5, 8.0, 7.5, 1.3), TOPO, [matTex(TX.repetir(TX.hexagonos(), 3.0)), mat(COR.pedra)]));

  // rua em frente
  bloco(g, mat(COR.asfalto), [34, 0.02, 5], [2, 0, 10.8]);
  for (let x = -12; x <= 16; x += 3) bloco(g, mat(0xf4efe4), [1.4, 0.01, 0.14], [x, 0.02, 10.8]);

  arvore(g, -6.6, 2.0, rand);
  floreira(g, -4.6, 6.3, rand);
  floreira(g, 3.6, 6.4, rand);
  floreira(g, 6.9, 1.2, rand, 1.0);
  floreira(g, 6.9, -3.4, rand, 1.0);
  poste(g, 7.2, 6.8);

  const colunas = [baloes(g, -2.55, 4.55), baloes(g, 0.15, 4.55)];
  function atualizar(t) {
    colunas.forEach((c, i) => {
      c.rotation.z = Math.sin(t * 1.3 + i) * 0.025;
      c.rotation.x = Math.cos(t * 1.1 + i) * 0.02;
    });
  }
  return { grupo: g, atualizar };
}
