// Móveis da loja: gôndola, geladeira, balcão do açougue, freezer e caixa.
// Cada um é montado no próprio espaço (fundo em z = 0, frente para +z).
import * as THREE from 'three';
import { COR, mat, matTex, vidro, bloco, plano, contornoFino, semContorno } from './estilo.js';
import { faixa } from './texturas.js';

export const PALETA = {
  mercearia: [0xd2493c, 0xf1c24b, 0x5f9a4a, 0xe8853a, 0xf3e3c0, 0x2f8a7e, 0x9a5b34, 0xc93f6e],
  frios: [0xf2b6a8, 0xf4f1ea, 0xf0c64a, 0x3a978a, 0xd25a48, 0xe9d6b0],
  congelados: [0xb8423f, 0xd9e8ef, 0xf2b6a8, 0x4aa3c8, 0xf4f1ea],
  carnes: [0xc4554a, 0xe08a7a, 0xb8423f, 0xf0b2a0],
};

// todas as embalagens de um móvel viram uma única InstancedMesh
export class Pacotes {
  constructor() { this.itens = []; }
  add(x, y, z, w, h, d, cor) { this.itens.push([x, y, z, w, h, d, cor]); }
  malha() {
    const n = this.itens.length;
    const m = contornoFino(new THREE.MeshToonMaterial({ color: 0xffffff, gradientMap: mat(0xffffff).gradientMap }));
    const im = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), m, Math.max(n, 1));
    const m4 = new THREE.Matrix4(), c = new THREE.Color();
    this.itens.forEach(([x, y, z, w, h, d, cor], i) => {
      m4.makeScale(w, h, d).setPosition(x, y + h / 2, z);
      im.setMatrixAt(i, m4);
      im.setColorAt(i, c.set(cor));
    });
    im.count = n;
    im.castShadow = true;
    im.receiveShadow = true;
    return im;
  }
}

// enche uma prateleira com frentes de 2 a 4 embalagens iguais
export function encher(pac, r, { a0, a1, y, centro, prof, hMax, paleta }) {
  let a = a0;
  while (a < a1 - 0.08) {
    const cor = paleta[(r() * paleta.length) | 0];
    const largura = 0.09 + r() * 0.1, altura = hMax * (0.55 + r() * 0.4), fundo = prof * (0.75 + r() * 0.2);
    const k = 2 + ((r() * 3) | 0);
    for (let q = 0; q < k && a + largura <= a1; q++) {
      pac.add(a + largura / 2, y, centro, largura, altura, fundo, cor);
      a += largura + 0.012;
    }
    a += 0.02;
  }
}

export function placaTexto(pai, texto, w, h, pos, rotY = 0, opcoes = {}) {
  return plano(pai, semContorno(matTex(faixa(texto, { aspecto: w / h, ...opcoes }))), w, h, pos, rotY);
}

export function gondola(r, { comp = 3, prof = 0.5, alt = 2, n = 5, paleta = PALETA.mercearia, dupla = false } = {}) {
  const g = new THREE.Group();
  const pac = new Pacotes();
  const cinza = mat(0xdcdad4), escuro = mat(COR.grafite), teal = mat(COR.teal);
  const zPainel = dupla ? 0 : 0.03;
  bloco(g, cinza, [comp, alt, 0.06], [0, 0, zPainel]);
  const faces = dupla ? [1, -1] : [1];
  const zBase = dupla ? 0.03 : 0.06;
  const passo = (alt - 0.3) / n;
  for (const s of faces) {
    const zc = s * (zBase + prof / 2);
    bloco(g, escuro, [comp, 0.14, prof], [0, 0, zc]);
    bloco(g, teal, [comp, 0.05, 0.02], [0, 0.05, s * (zBase + prof + 0.01)]);
    for (let i = 0; i < n; i++) {
      const y = 0.14 + i * passo;
      if (i > 0) bloco(g, cinza, [comp, 0.03, prof], [0, y, zc]);
      encher(pac, r, {
        a0: -comp / 2 + 0.06, a1: comp / 2 - 0.06, y: i > 0 ? y + 0.03 : y,
        centro: zc + s * 0.02, prof: prof * 0.9, hMax: Math.min(0.34, passo - 0.08), paleta,
      });
    }
  }
  const largLado = dupla ? 2 * (zBase + prof) : zBase + prof;
  for (const sx of [-1, 1]) bloco(g, cinza, [0.04, alt, largLado], [sx * (comp / 2 + 0.02), 0, dupla ? 0 : largLado / 2]);
  bloco(g, teal, [comp + 0.08, 0.18, 0.1], [0, alt, zPainel]);
  g.add(pac.malha());
  return g;
}

export function geladeira(r, { w = 1.4, h = 2.3, d = 0.8, paleta = PALETA.frios } = {}) {
  const g = new THREE.Group();
  const pac = new Pacotes();
  const corpo = mat(COR.branco), prat = mat(0xc9d3d6), alu = mat(COR.aluminio);
  bloco(g, mat(0xe3ebec), [w, h, 0.05], [0, 0, 0.025]);
  for (const s of [-1, 1]) bloco(g, corpo, [0.07, h, d], [s * (w / 2 - 0.035), 0, d / 2]);
  bloco(g, corpo, [w, 0.18, d], [0, 0, d / 2]);
  bloco(g, corpo, [w, 0.32, d], [0, h - 0.32, d / 2]);
  bloco(g, mat(COR.teal), [w - 0.1, 0.14, 0.02], [0, h - 0.24, d + 0.01]);
  const n = 4, passo = (h - 0.5) / n;
  for (let i = 0; i < n; i++) {
    const y = 0.18 + i * passo;
    if (i > 0) bloco(g, prat, [w - 0.14, 0.025, d - 0.12], [0, y, d / 2 - 0.02]);
    encher(pac, r, { a0: -w / 2 + 0.1, a1: w / 2 - 0.1, y: i > 0 ? y + 0.025 : y, centro: d / 2 - 0.06, prof: d - 0.35, hMax: 0.3, paleta });
  }
  const vd = vidro(0xd8f0f4, 0.2);
  for (const s of [-1, 1]) {
    bloco(g, vd, [w / 2 - 0.08, h - 0.52, 0.03], [s * (w / 4 - 0.01), 0.18, d - 0.015]);
    bloco(g, alu, [0.03, 0.5, 0.04], [s * 0.09, 0.85, d + 0.01]);
  }
  bloco(g, alu, [0.04, h - 0.5, 0.04], [0, 0.18, d - 0.01]);
  bloco(g, mat(0xfff6d8, { emissive: 0xfff0c0, emissiveIntensity: 0.5 }), [w - 0.16, 0.03, 0.05], [0, h - 0.37, d - 0.1]);
  g.add(pac.malha());
  return g;
}

// balcão refrigerado do açougue (corpo de z -0,45 a 0,45)
export function balcao(r, { comp = 3.6 } = {}) {
  const g = new THREE.Group();
  const pac = new Pacotes();
  const inox = mat(0xd7dcdc);
  bloco(g, mat(COR.grafite), [comp, 0.85, 0.9], [0, 0, 0]);
  bloco(g, mat(COR.teal), [comp + 0.02, 0.1, 0.92], [0, 0, 0]);
  bloco(g, inox, [comp - 0.1, 0.04, 0.8], [0, 0.85, 0]);
  const cols = 7;
  for (let i = 0; i < cols; i++) {
    for (let j = 0; j < 2; j++) {
      const x = -comp / 2 + 0.3 + i * ((comp - 0.6) / (cols - 1)), z = -0.18 + j * 0.3;
      bloco(g, mat(COR.branco), [0.4, 0.03, 0.24], [x, 0.89, z]);
      pac.add(x, 0.92, z, 0.32, 0.035 + r() * 0.03, 0.17, PALETA.carnes[(r() * PALETA.carnes.length) | 0]);
    }
  }
  const v = new THREE.Mesh(new THREE.BoxGeometry(comp - 0.06, 0.62, 0.02), vidro(0xd8f0f4, 0.25));
  v.position.set(0, 1.12, 0.3);
  v.rotation.x = -0.55;
  g.add(v);
  bloco(g, inox, [comp, 0.04, 0.42], [0, 1.38, -0.08]);
  bloco(g, inox, [comp, 0.53, 0.03], [0, 0.85, -0.43]);
  for (const s of [-1, 1]) bloco(g, inox, [0.04, 0.53, 0.86], [s * (comp / 2 - 0.02), 0.85, 0]);
  placaTexto(g, 'Açougue', 1.4, 0.3, [0, 0.48, 0.452]);
  g.add(pac.malha());
  return g;
}

// freezer horizontal com tampa de vidro (corpo de z -prof/2 a prof/2)
export function freezer(r, { comp = 2.2, prof = 0.9, alt = 0.85 } = {}) {
  const g = new THREE.Group();
  const pac = new Pacotes();
  const corpo = mat(COR.branco);
  bloco(g, corpo, [comp, 0.3, prof], [0, 0, 0]);
  for (const s of [-1, 1]) {
    bloco(g, corpo, [comp, alt - 0.3, 0.07], [0, 0.3, s * (prof / 2 - 0.035)]);
    bloco(g, corpo, [0.07, alt - 0.3, prof], [s * (comp / 2 - 0.035), 0.3, 0]);
  }
  bloco(g, mat(COR.teal), [comp + 0.01, 0.1, prof + 0.01], [0, 0, 0]);
  bloco(g, mat(0xd6ecf2), [comp - 0.14, 0.02, prof - 0.14], [0, 0.3, 0]);
  for (let i = 0; i < 6; i++) {
    for (let j = 0; j < 3; j++) {
      const x = -comp / 2 + 0.25 + i * ((comp - 0.5) / 5), z = -prof / 2 + 0.2 + j * ((prof - 0.4) / 2);
      const cor = PALETA.congelados[(r() * PALETA.congelados.length) | 0];
      const camadas = 1 + ((r() * 3) | 0);
      for (let k = 0; k < camadas; k++) pac.add(x, 0.32 + k * 0.07, z, 0.26, 0.06, 0.18, cor);
    }
  }
  bloco(g, vidro(0xdff3f7, 0.3), [comp - 0.04, 0.03, prof - 0.04], [0, alt, 0]);
  placaTexto(g, 'Congelados', 1.2, 0.26, [0, 0.55, prof / 2 + 0.002], 0, { fundo: '#4aa3c8' });
  g.add(pac.malha());
  return g;
}

export function caixa() {
  const g = new THREE.Group();
  bloco(g, mat(COR.teal), [1.4, 0.9, 0.7], [0, 0, 0]);
  bloco(g, mat(COR.madeira), [1.5, 0.05, 0.8], [0, 0.9, 0]);
  bloco(g, mat(COR.grafite), [0.85, 0.02, 0.4], [-0.25, 0.95, 0.05]);
  bloco(g, mat(COR.grafite), [0.05, 0.22, 0.05], [0.45, 0.95, -0.2]);
  bloco(g, mat(COR.grafite), [0.4, 0.28, 0.04], [0.45, 1.15, -0.2]);
  bloco(g, mat(0x9fd6cf, { emissive: 0x6fbfb4, emissiveIntensity: 0.3 }), [0.34, 0.22, 0.01], [0.45, 1.18, -0.175]);
  return g;
}
