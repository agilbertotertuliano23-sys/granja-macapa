// Os 8 produtos da imagem, modelados em código (base em y = 0, ~0,35 m).
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mat } from './estilo.js';

const geoEsfera = new THREE.SphereGeometry(1, 16, 12);

function malha(geo, material, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(geo, typeof material === 'number' ? mat(material) : material);
  m.position.set(x, y, z);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

function esfera(g, cor, [x, y, z], [sx, sy, sz]) {
  const m = malha(geoEsfera, cor, x, y, z);
  m.scale.set(sx, sy, sz);
  g.add(m);
  return m;
}

function bandeja(g, w, d, cor = 0xf8f6f1, h = 0.04) {
  g.add(malha(new RoundedBoxGeometry(w, h, d, 2, 0.012), cor, 0, h / 2, 0));
  return h;
}

function etiqueta(g, cor, x, y, z) {
  const m = malha(new THREE.BoxGeometry(0.07, 0.005, 0.05), cor, x, y, z);
  m.rotation.y = 0.15;
  g.add(m);
}

function bandejaOvos() {
  const g = new THREE.Group();
  const h = bandeja(g, 0.34, 0.26, 0xd9c49c, 0.05);
  for (let i = 0; i < 4; i++) {
    for (let j = 0; j < 3; j++) esfera(g, 0xf5e6cb, [-0.12 + i * 0.08, h + 0.03, -0.08 + j * 0.08], [0.034, 0.042, 0.034]);
  }
  return g;
}

function frangoInteiro() {
  const g = new THREE.Group();
  const h = bandeja(g, 0.36, 0.26);
  const pele = 0xf0cf9f;
  esfera(g, pele, [-0.01, h + 0.07, 0], [0.13, 0.075, 0.1]);
  for (const s of [-1, 1]) {
    const coxa = malha(new THREE.CapsuleGeometry(0.03, 0.07, 4, 8), pele, 0.12, h + 0.08, s * 0.045);
    coxa.rotation.z = -1.0;
    g.add(coxa);
    esfera(g, pele, [-0.04, h + 0.06, s * 0.095], [0.06, 0.03, 0.03]);
  }
  etiqueta(g, 0x1f7a70, -0.05, h + 0.142, 0.02);
  return g;
}

function filePeito() {
  const g = new THREE.Group();
  const h = bandeja(g, 0.36, 0.26);
  for (let i = 0; i < 3; i++) {
    const f = esfera(g, 0xf3bcae, [0, h + 0.022, -0.075 + i * 0.075], [0.14, 0.022, 0.035]);
    f.rotation.y = (i - 1) * 0.12;
  }
  etiqueta(g, 0x1f7a70, 0.1, h + 0.046, 0.08);
  return g;
}

function coxaSobrecoxa() {
  const g = new THREE.Group();
  const h = bandeja(g, 0.36, 0.26);
  for (let i = 0; i < 3; i++) {
    const z = -0.08 + i * 0.08;
    const osso = malha(new THREE.CapsuleGeometry(0.022, 0.12, 4, 8), 0xf2c9a8, 0.03, h + 0.03, z);
    osso.rotation.z = Math.PI / 2;
    g.add(osso);
    esfera(g, 0xeeb894, [-0.07, h + 0.045, z], [0.07, 0.045, 0.042]);
  }
  return g;
}

function linguica() {
  const g = new THREE.Group();
  const h = bandeja(g, 0.36, 0.28);
  const cor = 0xc25f47;
  const a = malha(new THREE.TorusGeometry(0.095, 0.03, 10, 28), cor, 0, h + 0.03, 0);
  a.rotation.x = Math.PI / 2;
  g.add(a);
  const b = malha(new THREE.TorusGeometry(0.045, 0.028, 10, 20, Math.PI * 1.6), cor, 0, h + 0.03, 0);
  b.rotation.x = Math.PI / 2;
  g.add(b);
  for (const ang of [0.6, 2.4, 4.2]) {
    const n = malha(new THREE.TorusGeometry(0.031, 0.006, 6, 12), 0xf1e4cf, Math.cos(ang) * 0.095, h + 0.03, Math.sin(ang) * 0.095);
    n.rotation.y = -ang;
    g.add(n);
  }
  return g;
}

function empanados() {
  const g = new THREE.Group();
  const h = bandeja(g, 0.36, 0.26, 0xe9dcc0);
  const geo = new RoundedBoxGeometry(0.075, 0.035, 0.065, 2, 0.013);
  const giros = [0.2, -0.3, 0.1, 0.4, -0.15, 0.3, -0.4, 0.05];
  for (let i = 0; i < 4; i++) {
    for (let j = 0; j < 2; j++) {
      const n = malha(geo, 0xdc9a3a, -0.12 + i * 0.08, h + 0.02, -0.045 + j * 0.09);
      n.rotation.y = giros[i * 2 + j];
      g.add(n);
    }
  }
  etiqueta(g, 0x1f7a70, 0.12, h + 0.04, 0.09);
  return g;
}

function cortesCongelados() {
  const g = new THREE.Group();
  const h = bandeja(g, 0.36, 0.26);
  const geo = new RoundedBoxGeometry(0.14, 0.04, 0.1, 2, 0.015);
  for (const s of [-1, 1]) {
    const c = malha(geo, 0xb8423f, s * 0.075, h + 0.022, s * 0.03);
    c.rotation.y = s * 0.2;
    g.add(c);
    const gordura = malha(new THREE.BoxGeometry(0.12, 0.006, 0.012), 0xf6e6da, s * 0.075, h + 0.043, s * 0.03 - 0.025);
    gordura.rotation.y = s * 0.2;
    g.add(gordura);
  }
  etiqueta(g, 0x4aa3c8, 0.12, h + 0.046, -0.07);
  return g;
}

function ovosCaipiras() {
  const g = new THREE.Group();
  const cesto = mat(0xb07c45, { side: THREE.DoubleSide });
  g.add(malha(new THREE.CylinderGeometry(0.17, 0.13, 0.11, 20, 1, true), cesto, 0, 0.055, 0));
  g.add(malha(new THREE.CylinderGeometry(0.13, 0.13, 0.012, 20), 0x8e5f33, 0, 0.006, 0));
  const aro = malha(new THREE.TorusGeometry(0.17, 0.014, 6, 24), 0x8e5f33, 0, 0.11, 0);
  aro.rotation.x = Math.PI / 2;
  g.add(aro);
  const cores = [0xe8b98a, 0xdcae80, 0xefc9a0];
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2;
    esfera(g, cores[i % 3], [Math.cos(a) * 0.085, 0.09, Math.sin(a) * 0.085], [0.036, 0.045, 0.036]);
  }
  esfera(g, cores[0], [0.0, 0.125, 0.02], [0.036, 0.045, 0.036]);
  esfera(g, cores[2], [0.03, 0.12, -0.04], [0.036, 0.045, 0.036]);
  return g;
}

export const PRODUTOS = [
  { id: 'ovos', nome: 'Bandeja de ovos', grupo: 'Mais pedidos', criar: bandejaOvos },
  { id: 'frango', nome: 'Frango inteiro', grupo: 'Mais pedidos', criar: frangoInteiro },
  { id: 'file', nome: 'Filé de peito', grupo: 'Mais pedidos', criar: filePeito },
  { id: 'coxa', nome: 'Coxa e sobrecoxa', grupo: 'Mais pedidos', criar: coxaSobrecoxa },
  { id: 'linguica', nome: 'Linguiça', grupo: 'Do nosso mercado', criar: linguica },
  { id: 'empanados', nome: 'Empanados', grupo: 'Do nosso mercado', criar: empanados },
  { id: 'cortes', nome: 'Cortes congelados', grupo: 'Do nosso mercado', criar: cortesCongelados },
  { id: 'caipiras', nome: 'Ovos caipiras', grupo: 'Do nosso mercado', criar: ovosCaipiras },
];
