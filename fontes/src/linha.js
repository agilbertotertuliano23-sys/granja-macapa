// Linha de produtos: o salão da loja por dentro, sem teto e sem as paredes da frente,
// montado ao lado do prédio. Piso 12 × 9 m; paredes no fundo (-z) e à esquerda (-x).
import * as THREE from 'three';
import { COR, mat, matTex, bloco, rng, ancora } from './estilo.js';
import * as TX from './texturas.js';
import { gondola, geladeira, balcao, freezer, caixa, placaTexto, PALETA } from './moveis.js';
import { PRODUTOS } from './produtos.js';
import { SERIFA } from './texturas.js';

export const PISO = 0.35;
const W = 12, D = 9;

// degrau de madeira com os 8 produtos da imagem (fundo: Mais pedidos; frente: Do nosso mercado)
function vitrineDestaque() {
  const g = new THREE.Group();
  const madeira = mat(COR.madeira), escura = mat(COR.madeiraEsc);
  bloco(g, escura, [3.6, 0.08, 1.2], [0, 0, 0]);
  bloco(g, madeira, [3.6, 0.67, 1.2], [0, 0.08, 0]);
  bloco(g, madeira, [3.6, 0.42, 0.55], [0, 0.75, -0.325]);
  bloco(g, escura, [3.66, 0.04, 0.6], [0, 1.17, -0.325]);
  bloco(g, escura, [3.66, 0.04, 0.62], [0, 0.75, 0.3]);
  const cartaz = { fundo: '#f6ecd8', cor: '#1f3a33', borda: 'rgba(31,122,112,0.55)', fonte: `italic 600 84px ${SERIFA}` };
  placaTexto(g, 'Mais pedidos', 1.6, 0.28, [0, 0.98, -0.048], 0, cartaz);
  placaTexto(g, 'Do nosso mercado', 2.0, 0.3, [0, 0.42, 0.602], 0, cartaz);

  const S = 1.6;
  const produtos = PRODUTOS.map((p, i) => {
    const cima = p.grupo === 'Mais pedidos';
    const k = cima ? i : i - 4;
    const obj = p.criar();
    obj.scale.setScalar(S);
    obj.position.set(-1.32 + k * 0.88, cima ? 1.21 : 0.79, cima ? -0.33 : 0.3);
    g.add(obj);
    return { ...p, obj, ancora: ancora(g, obj.position.x, obj.position.y + 0.42, obj.position.z) };
  });
  return { grupo: g, produtos };
}

export function criarLinha() {
  const g = new THREE.Group();
  g.name = 'linha';
  const r = rng(42);
  const F = PISO;

  // base e piso de madeira
  bloco(g, mat(COR.concreto), [W + 0.4, F - 0.05, D + 0.4], [0, 0, 0]);
  bloco(g, matTex(TX.repetir(TX.madeira(), 2.4)), [W, 0.05, D], [0, F - 0.05, 0], true);

  // paredes: barra teal embaixo, azulejo em cima, arremate no topo
  const azul = matTex(TX.repetir(TX.azulejos(), 1.2));
  const tealEsc = mat(COR.tealEsc), concreto = mat(COR.concreto);
  bloco(g, tealEsc, [W, 1.1, 0.25], [0, F, -D / 2 + 0.125]);
  bloco(g, azul, [W, 2.3, 0.25], [0, F + 1.1, -D / 2 + 0.125], true);
  bloco(g, concreto, [W, 0.12, 0.35], [0, F + 3.4, -D / 2 + 0.125]);
  bloco(g, tealEsc, [0.25, 1.1, D], [-W / 2 + 0.125, F, 0]);
  bloco(g, azul, [0.25, 2.3, D], [-W / 2 + 0.125, F + 1.1, 0], true);
  bloco(g, concreto, [0.35, 0.12, D], [-W / 2 + 0.125, F + 3.4, 0]);

  placaTexto(g, 'macapá alimentos · frios e laticínios', 6.8, 0.55, [2.3, F + 2.78, -D / 2 + 0.252]);
  placaTexto(g, 'Mercearia', 3.4, 0.5, [-W / 2 + 0.252, F + 2.75, -1.0], Math.PI / 2);

  const colocar = (obj, x, z, rotY = 0) => {
    obj.position.set(x, F, z);
    obj.rotation.y = rotY;
    g.add(obj);
    return obj;
  };

  for (let i = 0; i < 5; i++) colocar(geladeira(r), -0.6 + i * 1.45, -D / 2 + 0.25);
  colocar(gondola(r, { comp: 3.6, prof: 0.5, alt: 2.1, n: 5 }), -3.3, -D / 2 + 0.25);
  colocar(gondola(r, { comp: 6.4, prof: 0.5, alt: 2.1, n: 5 }), -W / 2 + 0.25, -1.0, Math.PI / 2);
  colocar(gondola(r, { comp: 3.2, prof: 0.42, alt: 1.5, n: 4, dupla: true }), -2.2, -0.9);
  colocar(balcao(r, { comp: 3.6 }), 2.9, -1.2);
  colocar(freezer(r), 3.8, 1.5);
  colocar(caixa(), -4.4, 3.4);
  const destaque = vitrineDestaque();
  colocar(destaque.grupo, -0.7, 2.3);

  const secoes = [
    { texto: 'Geladeiras · frios', ancora: ancora(g, 2.3, F + 3.3, -4.0) },
    { texto: 'Mercearia', ancora: ancora(g, -5.5, F + 3.2, 0.6) },
    { texto: 'Ilha de mercearia', ancora: ancora(g, -2.2, F + 1.8, -0.9) },
    { texto: 'Açougue', ancora: ancora(g, 2.9, F + 1.6, -1.2) },
    { texto: 'Congelados', ancora: ancora(g, 3.8, F + 1.1, 1.5) },
    { texto: 'Caixa', ancora: ancora(g, -4.4, F + 1.5, 3.4) },
  ];
  return { grupo: g, produtos: destaque.produtos, secoes, titulo: ancora(g, 0, F + 4.4, 0) };
}
