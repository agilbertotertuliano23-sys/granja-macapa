// Macapá · bandeja de frango já fatiado (isopor amarelo, absorvente, filme e rótulo) montada por código com os cortes do frango-cortes.glb.
// Devolve um grupo com ~1 unidade de largura, deitado e inclinado para a câmera; quem chama posiciona, escala e anima.
import * as THREE from '../vendor/three.module.js';

function retArredondado(w, h, r) {
  const s = new THREE.Shape(), x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.absarc(x + w - r, y + r, r, -Math.PI / 2, 0);
  s.lineTo(x + w, y + h - r); s.absarc(x + w - r, y + h - r, r, 0, Math.PI / 2);
  s.lineTo(x + r, y + h); s.absarc(x + r, y + h - r, r, Math.PI / 2, Math.PI);
  s.lineTo(x, y + r); s.absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5);
  return s;
}
function extrudar(forma, altura, bisel = 0) {
  const g = new THREE.ExtrudeGeometry(forma, { depth: altura, bevelEnabled: bisel > 0, bevelSize: bisel, bevelThickness: bisel, bevelSegments: 3, curveSegments: 24 });
  g.rotateX(-Math.PI / 2);
  return g;
}

async function rotulo() {                 // etiqueta desenhada em canvas
  try { await Promise.all([document.fonts.load('800 80px Outfit'), document.fonts.load('italic 600 80px Fraunces')]); } catch (e) { /* segue com a fonte padrão */ }
  const W = 1024, H = 420, c = document.createElement('canvas');
  c.width = W; c.height = H;
  const g = c.getContext('2d');
  g.fillStyle = '#fbf6e6'; g.beginPath(); g.roundRect(0, 0, W, H, 36); g.fill();
  g.fillStyle = '#e9b50b'; g.fillRect(0, H - 96, W, 96);
  g.fillStyle = '#1f7a70';
  g.font = '800 104px Outfit, sans-serif'; g.fillText('Galinha Macapá', 44, 140);
  g.fillStyle = '#c47a00'; g.font = 'italic 600 96px Fraunces, serif'; g.fillText('já fatiada', 44, 252);
  g.fillStyle = '#0a3320'; g.font = '800 46px Outfit, sans-serif'; g.fillText('Cortes selecionados', 44, H - 36);
  await new Promise((ok) => {
    const im = new Image();
    im.onload = () => { const h2 = 250, w2 = h2 * (im.width / im.height); g.drawImage(im, W - w2 - 30, 40, w2, h2); ok(); };
    im.onerror = ok;
    im.src = 'assets/logo-frango.webp';
  });
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}

// cortes: a cena do frango-cortes.glb (os nós são clonados; a cena original não é alterada)
export function montarBandeja(cortes) {
  const LX = 1.0, LZ = 0.7, ALT = 0.1;
  const raiz = new THREE.Group(), inclina = new THREE.Group();
  inclina.rotation.x = 0.62;
  raiz.add(inclina);
  const amarelo = new THREE.MeshStandardMaterial({ color: 0xf3bf0c, roughness: 0.62 });
  const fundo = new THREE.Mesh(extrudar(retArredondado(LX, LZ, 0.09), 0.02), amarelo);
  const borda = new THREE.Shape(retArredondado(LX, LZ, 0.09).getPoints(40));
  borda.holes.push(new THREE.Path(retArredondado(LX - 0.07, LZ - 0.07, 0.065).getPoints(40).reverse()));
  const aro = new THREE.Mesh(extrudar(borda, ALT - 0.02, 0.004), amarelo);
  aro.position.y = 0.02;
  const absorvente = new THREE.Mesh(extrudar(retArredondado(LX - 0.1, LZ - 0.1, 0.05), 0.008), new THREE.MeshStandardMaterial({ color: 0xf6f2ea, roughness: 0.95 }));
  absorvente.position.y = 0.02;
  for (const m of [fundo, aro, absorvente]) { m.castShadow = true; m.receiveShadow = true; inclina.add(m); }

  const filmeGeo = new THREE.PlaneGeometry(LX - 0.012, LZ - 0.012, 30, 20);
  filmeGeo.rotateX(-Math.PI / 2);
  const pos = filmeGeo.attributes.position;
  const topoFilme = (x, z) => ALT + 0.012 + 0.07 * Math.max(0, 1 - Math.pow((2 * x) / LX, 2)) * Math.max(0, 1 - Math.pow((2 * z) / LZ, 2));
  for (let i = 0; i < pos.count; i++) pos.setY(i, topoFilme(pos.getX(i), pos.getZ(i)));
  filmeGeo.computeVertexNormals();
  const filme = new THREE.Mesh(filmeGeo, new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.06, transparent: true, opacity: 0.16, side: THREE.DoubleSide, depthWrite: false, envMapIntensity: 1.6, clearcoat: 1 }));
  filme.renderOrder = 5;
  inclina.add(filme);

  rotulo().then((tx) => {
    const et = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.172), new THREE.MeshStandardMaterial({ map: tx, roughness: 0.5, transparent: true }));
    et.rotation.x = -Math.PI / 2; et.rotation.z = 0.06;
    et.position.set(0.2, topoFilme(0.2, 0) + 0.004, 0.02);
    et.renderOrder = 6;
    inclina.add(et);
  });

  // [nó, x, z, comprimento alvo, giro]
  const ARRANJO = [['perna', -0.27, -0.12, 0.5, 0.5], ['perna', -0.27, 0.15, 0.4, -0.35], ['coxa', 0.0, -0.17, 0.28, 0.3], ['coxa', 0.04, 0.2, 0.28, -0.4], ['asa', -0.05, 0.02, 0.3, 0.1], ['asa', 0.27, -0.14, 0.3, -0.25]];
  ARRANJO.forEach(([nome, x, z, alvo, giroY], i) => {
    const orig = cortes.getObjectByName(nome);
    if (!orig) return;
    const no = orig.clone(true);
    no.position.set(0, 0, 0); no.rotation.set(0, 0, 0); no.scale.set(1, 1, 1);
    no.updateMatrixWorld(true);
    const caixa = new THREE.Box3().setFromObject(no);
    const t = caixa.getSize(new THREE.Vector3());
    const deitada = new THREE.Group();
    deitada.add(no);
    no.position.sub(caixa.getCenter(new THREE.Vector3()));
    if (t.y > t.x && t.y > t.z) { if (t.x <= t.z) deitada.rotation.z = Math.PI / 2; else deitada.rotation.x = Math.PI / 2; }   // o menor eixo vira a altura
    else if (t.x < t.y && t.x < t.z) deitada.rotation.z = Math.PI / 2;
    else if (t.z < t.y && t.z < t.x) deitada.rotation.x = Math.PI / 2;
    const grupo = new THREE.Group();
    grupo.add(deitada);
    grupo.rotation.y = giroY + i * 0.9;
    grupo.scale.setScalar(alvo / Math.max(t.x, t.y, t.z));
    grupo.position.set(x, 0, z);
    grupo.updateMatrixWorld(true);
    grupo.position.y = 0.03 - new THREE.Box3().setFromObject(grupo).min.y;
    grupo.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    inclina.add(grupo);
  });
  return raiz;
}
