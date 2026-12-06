// Prédio da Macapá Alimentos FECHADO: térreo com vitrine, letreiro e porta de aço;
// 1º andar com janelas e sacada de vidro; topo com ar-condicionado e caixa d'água.
// Medidas em metros; frente em +z, lateral visível em +x.
import * as THREE from 'three';
import { COR, mat, matTex, vidro, bloco, plano, ancora, semContorno } from './estilo.js';
import * as TX from './texturas.js';

const W = 10, D = 8, H1 = 3.6, LAJE = 0.35, H2 = 3.0;
const Y2 = H1 + LAJE;          // piso do 1º andar (3,95)
const YTOPO = Y2 + H2;         // 6,95

// plano com textura + caixilho de alumínio; normal 'z' | 'x' | '-x'
function janela(g, tex, { w, h, c: [x, y, z], normal = 'z', div = 1 }) {
  const s = new THREE.Group();
  s.position.set(x, y, z);
  s.rotation.y = normal === 'z' ? 0 : normal === 'x' ? Math.PI / 2 : -Math.PI / 2;
  g.add(s);
  plano(s, semContorno(matTex(tex)), w, h, [0, 0, 0]);
  const alu = mat(COR.aluminio), t = 0.07, p = 0.08;
  bloco(s, alu, [w + t, t, p], [0, h / 2 - t / 2, 0]);
  bloco(s, alu, [w + t, t, p], [0, -h / 2 - t / 2, 0]);
  for (let i = 0; i <= div; i++) bloco(s, alu, [t, h, p], [-w / 2 + (i * w) / div, -h / 2, 0]);
  return s;
}

function vasinho(g, x, y, z) {
  const v = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.17, 0.35, 12), mat(COR.tealEsc));
  v.position.set(x, y + 0.175, z);
  v.castShadow = v.receiveShadow = true;
  g.add(v);
  const folha = mat(COR.folha);
  for (const [dx, dy, r] of [[0, 0.5, 0.26], [0.12, 0.42, 0.18], [-0.12, 0.44, 0.18]]) {
    const f = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 0), folha);
    f.position.set(x + dx, y + dy, z);
    f.castShadow = true;
    g.add(f);
  }
}

export function criarPredio() {
  const g = new THREE.Group();
  g.name = 'predio';
  const azul = matTex(TX.repetir(TX.azulejos(), 1.2));
  const concreto = mat(COR.concreto), alu = mat(COR.aluminio);
  const teal = mat(COR.teal), tealEsc = mat(COR.tealEsc);
  const texVitrine = TX.vitrine(), texCeu = TX.vidroCeu();

  // ---------- térreo ----------
  bloco(g, azul, [W, H1, D - 0.5], [0, 0, -0.25], true);          // núcleo (frente em z = 3,5)
  bloco(g, azul, [0.8, H1, 0.5], [-4.6, 0, 3.75], true);           // pilar esquerdo
  bloco(g, azul, [3.2, H1, 0.5], [3.4, 0, 3.75], true);            // parede da porta de aço
  bloco(g, tealEsc, [0.82, 0.9, 0.04], [-4.6, 0, 4.02]);           // barra do pilar

  // vitrine recuada + porta de vidro dupla
  janela(g, texVitrine, { w: 6.0, h: 2.75, c: [-1.2, 1.375, 3.51], div: 6 });
  bloco(g, alu, [2.0, 0.07, 0.1], [-1.2, 2.36, 3.53]);
  for (const x of [-1.36, -1.04]) bloco(g, alu, [0.04, 0.55, 0.06], [x, 0.85, 3.6]);
  bloco(g, mat(COR.teal), [1.6, 0.02, 0.6], [-1.2, 0, 3.85]);      // capacho

  // porta de aço fechada
  const aco = matTex(TX.repetir(TX.portaAco(), 1, 0.8));
  bloco(g, aco, [2.4, 2.55, 0.06], [3.4, 0, 4.03], true);
  bloco(g, tealEsc, [2.6, 0.25, 0.22], [3.4, 2.55, 4.11]);
  bloco(g, alu, [0.3, 0.05, 0.04], [3.4, 0.25, 4.08]);

  // letreiro
  bloco(g, teal, [9.8, 0.72, 0.4], [0, 2.85, 4.2]);
  plano(g, semContorno(matTex(TX.placa())), 9.6, 0.64, [0, 3.21, 4.405]);

  // laje entre pavimentos
  bloco(g, concreto, [W + 0.2, LAJE, D + 0.2], [0, H1, 0]);

  // lateral direita (+x): barra teal, duas janelas, painel pintado no alto
  bloco(g, tealEsc, [0.04, 0.9, D], [5.02, 0, 0]);
  bloco(g, tealEsc, [0.04, 0.9, D], [-5.02, 0, 0]);
  janela(g, texVitrine, { w: 2.2, h: 1.4, c: [5.02, 1.8, -2.2], normal: 'x', div: 2 });
  janela(g, texVitrine, { w: 2.2, h: 1.4, c: [5.02, 1.8, 0.8], normal: 'x', div: 2 });

  // ---------- 1º andar ----------
  bloco(g, azul, [W, H2, D - 1.0], [0, Y2, -0.5], true);           // frente em z = 3,0
  janela(g, texCeu, { w: 9.2, h: 2.2, c: [0, Y2 + 1.4, 3.01], div: 8 });
  janela(g, texCeu, { w: 4.0, h: 1.8, c: [-5.01, Y2 + 1.4, -0.5], normal: '-x', div: 3 });
  plano(g, semContorno(matTex(TX.painelGranja())), 5.0, 1.6, [5.015, Y2 + 1.4, -0.5], Math.PI / 2);

  // sacada com guarda-corpo de vidro
  bloco(g, concreto, [7.2, 0.2, 1.5], [-1.4, 3.8, 3.75]);
  const vd = vidro(0xcfeaf0, 0.3);
  bloco(g, vd, [7.2, 0.95, 0.03], [-1.4, 4.0, 4.47]);
  for (const x of [2.185, -4.985]) {
    bloco(g, vd, [0.03, 0.95, 1.45], [x, 4.0, 3.75]);
    bloco(g, alu, [0.07, 0.05, 1.5], [x, 4.95, 3.75]);
  }
  bloco(g, alu, [7.25, 0.05, 0.07], [-1.4, 4.95, 4.47]);
  for (const x of [-4.98, -3.2, -1.4, 0.4, 2.18]) bloco(g, alu, [0.05, 0.95, 0.05], [x, 4.0, 4.47]);
  vasinho(g, -4.4, 4.0, 3.4);
  vasinho(g, 1.6, 4.0, 3.4);

  // ---------- cobertura ----------
  bloco(g, concreto, [W + 0.3, 0.5, 7.6], [0, YTOPO, -0.35]);
  bloco(g, teal, [W + 0.32, 0.06, 7.62], [0, YTOPO + 0.12, -0.35]);
  const yT = YTOPO + 0.5;
  bloco(g, concreto, [W + 0.3, 0.25, 0.12], [0, yT, 3.39]);
  bloco(g, concreto, [W + 0.3, 0.25, 0.12], [0, yT, -4.09]);
  for (const s of [-1, 1]) bloco(g, concreto, [0.12, 0.25, 7.6], [s * 5.09, yT, -0.35]);
  for (const x of [-3.6, -2.4]) {
    bloco(g, mat(0xe9e9e4), [1.0, 0.7, 0.45], [x, yT, -2.5]);
    const ventoinha = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.03, 18), mat(COR.grafite));
    ventoinha.rotation.x = Math.PI / 2;
    ventoinha.position.set(x + 0.15, yT + 0.35, -2.26);
    g.add(ventoinha);
  }
  bloco(g, concreto, [1.6, 0.2, 1.6], [2.8, yT, -2.2]);
  const tanque = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.6, 1.1, 20), mat(0x4f8fa6));
  tanque.position.set(2.8, yT + 0.75, -2.2);
  tanque.castShadow = tanque.receiveShadow = true;
  g.add(tanque);
  const tampa = new THREE.Mesh(new THREE.CylinderGeometry(0.67, 0.67, 0.1, 20), mat(0x6fa9bd));
  tampa.position.set(2.8, yT + 1.35, -2.2);
  tampa.castShadow = true;
  g.add(tampa);

  const partes = [
    { texto: 'Letreiro', ancora: ancora(g, -3.0, 3.6, 4.4) },
    { texto: 'Vitrine e porta de vidro', ancora: ancora(g, -1.2, 2.5, 3.6) },
    { texto: 'Porta de aço', ancora: ancora(g, 3.4, 2.4, 4.1) },
    { texto: 'Sacada de vidro', ancora: ancora(g, -1.4, 5.0, 4.47) },
    { texto: 'Painel “Direto da granja”', ancora: ancora(g, 5.05, Y2 + 2.2, -0.5) },
    { texto: 'Caixa d’água e ar-condicionado', ancora: ancora(g, 1.0, yT + 1.5, -2.3) },
  ];
  return { grupo: g, partes, titulo: ancora(g, 0, 9.6, 0) };
}
