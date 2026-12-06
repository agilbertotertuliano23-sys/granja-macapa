// Texturas desenhadas em canvas: azulejo, piso, madeira, vidro, letreiros.
import * as THREE from 'three';
import { rng } from './estilo.js';

export const FONTE = '"Nunito", "Trebuchet MS", sans-serif';
export const SERIFA = '"Fraunces", Georgia, serif';

function tela(w, h, desenhar) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  desenhar(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

export function repetir(t, metrosX, metrosY = metrosX) {
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(1 / metrosX, 1 / metrosY);
  return t;
}

function retRedondo(c, x, y, w, h, r) {
  c.beginPath();
  c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r);
  c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r);
  c.arcTo(x, y, x + w, y, r);
  c.closePath();
}

// símbolo das folhas sobrepostas (mesmo traçado de assets/folhas.svg)
const FOLHAS = {
  caixa: [290, 100, 980, 850],
  contornos: [
    'M480 880 C380 680 410 420 565 292 C700 410 720 650 665 930',
    'M770 890 C560 700 690 250 1155 122 C1290 330 1180 820 770 890 Z',
    'M975 375 C870 470 800 620 790 830',
  ],
  cheio: 'M308 603 C520 580 660 760 665 930 C470 880 320 760 308 603 Z',
  traco: 46,
};

// desenha com o canto superior esquerdo em (x, y); devolve a largura ocupada
export function folhas(c, x, y, altura, cor, brilho = 0) {
  const [bx, by, bw, bh] = FOLHAS.caixa;
  const s = altura / bh;
  c.save();
  c.translate(x, y);
  c.scale(s, s);
  c.translate(-bx, -by);
  c.strokeStyle = cor;
  c.fillStyle = cor;
  c.lineWidth = FOLHAS.traco;
  c.lineCap = 'round';
  c.lineJoin = 'round';
  if (brilho) {
    c.shadowColor = cor;
    c.shadowBlur = brilho;
  }
  for (const d of FOLHAS.contornos) c.stroke(new Path2D(d));
  c.fill(new Path2D(FOLHAS.cheio));
  c.restore();
  return bw * s;
}

export function azulejos() {
  return tela(128, 128, (c, w) => {
    const r = rng(7);
    const n = 4, s = w / n;
    c.fillStyle = '#cdbfa6';
    c.fillRect(0, 0, w, w);
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) {
        const v = 236 + Math.floor(r() * 12);
        c.fillStyle = `rgb(${v},${v - 9},${v - 24})`;
        c.fillRect(i * s + 1.5, j * s + 1.5, s - 3, s - 3);
        c.fillStyle = 'rgba(255,255,255,0.35)';
        c.fillRect(i * s + 4, j * s + 4, s - 12, 3);
      }
    }
  });
}

export function hexagonos() {
  const R = 20, W = 240, H = 242, dy = Math.sqrt(3) * R;
  return tela(W, H, (c) => {
    const r = rng(3);
    c.fillStyle = '#a49b8d';
    c.fillRect(0, 0, W, H);
    for (let i = -1; i <= W / (1.5 * R) + 1; i++) {
      for (let j = -1; j <= H / dy + 1; j++) {
        const cx = i * 1.5 * R, cy = j * dy + (i % 2 ? dy / 2 : 0);
        const v = 198 + Math.floor(r() * 20);
        c.fillStyle = `rgb(${v},${v - 5},${v - 14})`;
        c.beginPath();
        for (let k = 0; k < 6; k++) {
          const a = (Math.PI / 3) * k;
          const px = cx + (R - 1.8) * Math.cos(a), py = cy + (R - 1.8) * Math.sin(a);
          if (k) c.lineTo(px, py); else c.moveTo(px, py);
        }
        c.closePath();
        c.fill();
      }
    }
  });
}

export function madeira() {
  return tela(256, 256, (c, w) => {
    const r = rng(11);
    const n = 8, s = w / n;
    for (let i = 0; i < n; i++) {
      const v = r();
      c.fillStyle = `rgb(${(222 + v * 16) | 0},${(180 + v * 14) | 0},${(124 + v * 12) | 0})`;
      c.fillRect(0, i * s, w, s);
      c.strokeStyle = 'rgba(150,100,55,0.22)';
      c.lineWidth = 1;
      for (let k = 0; k < 3; k++) {
        const y = i * s + 4 + r() * (s - 8);
        c.beginPath();
        c.moveTo(0, y);
        c.bezierCurveTo(w * 0.3, y + 2, w * 0.6, y - 2, w, y);
        c.stroke();
      }
      c.fillStyle = 'rgba(120,78,40,0.45)';
      c.fillRect(0, i * s, w, 1.5);
      c.fillRect(r() * w, i * s, 1.5, s);
    }
  });
}

export function portaAco() {
  return tela(32, 64, (c, w, h) => {
    for (let y = 0; y < h; y += 8) {
      c.fillStyle = '#21766c';
      c.fillRect(0, y, w, 8);
      c.fillStyle = '#185a52';
      c.fillRect(0, y + 6, w, 2);
      c.fillStyle = 'rgba(255,255,255,0.18)';
      c.fillRect(0, y, w, 1.5);
    }
  });
}

// interior visto pela vitrine (prédio fechado: o salão aparece só pelo vidro)
export function vitrine() {
  return tela(1024, 480, (c, w, h) => {
    const r = rng(21);
    const g = c.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#f6e6c8');
    g.addColorStop(1, '#e6cb9c');
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
    for (let x = 60; x < w; x += 140) {
      c.fillStyle = 'rgba(255,250,230,0.95)';
      c.beginPath();
      c.ellipse(x, 20, 26, 7, 0, 0, Math.PI * 2);
      c.fill();
    }
    const pal = ['#d2493c', '#f1c24b', '#5f9a4a', '#e8853a', '#f3e3c0', '#2f8a7e', '#9a5b34'];
    for (let m = 0; m < 4; m++) {
      const x0 = 30 + m * 250, x1 = x0 + 220;
      c.fillStyle = '#3b3f3d';
      c.fillRect(x0 - 6, 70, x1 - x0 + 12, h - 70);
      for (let s = 0; s < 5; s++) {
        const y = 100 + s * 72;
        c.fillStyle = '#d9d4ca';
        c.fillRect(x0, y + 50, x1 - x0, 6);
        let x = x0 + 4;
        while (x < x1 - 16) {
          const bw = 14 + r() * 18, bh = 26 + r() * 22, cor = pal[(r() * pal.length) | 0];
          const k = 1 + ((r() * 3) | 0);
          for (let q = 0; q < k && x < x1 - 16; q++) {
            c.fillStyle = cor;
            c.fillRect(x, y + 50 - bh, bw, bh);
            c.fillStyle = 'rgba(255,255,255,0.35)';
            c.fillRect(x + 2, y + 54 - bh, bw - 4, 4);
            x += bw + 3;
          }
        }
      }
    }
    c.fillStyle = 'rgba(120,175,200,0.26)';
    c.fillRect(0, 0, w, h);
    c.fillStyle = 'rgba(255,255,255,0.22)';
    for (const x of [140, 480, 780]) {
      c.beginPath();
      c.moveTo(x, 0);
      c.lineTo(x + 90, 0);
      c.lineTo(x - 60, h);
      c.lineTo(x - 150, h);
      c.closePath();
      c.fill();
    }
  });
}

export function vidroCeu() {
  return tela(512, 256, (c, w, h) => {
    const g = c.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#a6d0de');
    g.addColorStop(1, '#5f93ad');
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
    const r = rng(5);
    c.fillStyle = 'rgba(40,80,100,0.26)';
    let x = 0;
    while (x < w) {
      const bw = 20 + r() * 50, bh = 40 + r() * 110;
      c.fillRect(x, h - bh, bw, bh);
      x += bw + 4;
    }
    c.fillStyle = 'rgba(255,255,255,0.3)';
    for (const x0 of [70, 240, 410]) {
      c.beginPath();
      c.moveTo(x0, 0);
      c.lineTo(x0 + 50, 0);
      c.lineTo(x0 - 40, h);
      c.lineTo(x0 - 90, h);
      c.closePath();
      c.fill();
    }
  });
}

// letreiro da fachada: folhas + "macapá alimentos", centralizados
export function placa() {
  return tela(2048, 136, (c, w, h) => {
    const g = c.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#24837a');
    g.addColorStop(1, '#1a6058');
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
    c.strokeStyle = 'rgba(255,255,255,0.35)';
    c.lineWidth = 4;
    c.strokeRect(10, 10, w - 20, h - 20);
    const texto = 'macapá alimentos';
    c.font = `900 96px ${FONTE}`;
    c.textBaseline = 'middle';
    const tw = c.measureText(texto).width;
    const altFolhas = h - 30, largFolhas = altFolhas * (980 / 850), vao = 40;
    const xt = (w - (largFolhas + vao + tw)) / 2 + largFolhas + vao;   // início do texto
    folhas(c, xt - vao - largFolhas, 15, altFolhas, '#ffffff', 14);
    c.fillStyle = '#ffffff';
    c.fillText(texto, xt, h / 2 - 4);
    c.strokeStyle = '#ffffff';
    c.lineWidth = 5;
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(xt + tw * 0.3, h - 18);
    c.quadraticCurveTo(xt + tw * 0.6, h - 6, xt + tw * 0.92, h - 24);
    c.stroke();
  });
}

// faixa de texto com proporção igual à do plano onde vai
export function faixa(texto, { aspecto = 6, fundo = '#1f7a70', cor = '#ffffff', borda = 'rgba(255,255,255,0.4)', fonte = `800 84px ${FONTE}` } = {}) {
  const w = 1024, h = Math.max(48, Math.round(w / aspecto));
  return tela(w, h, (c) => {
    c.fillStyle = fundo;
    retRedondo(c, 3, 3, w - 6, h - 6, Math.min(26, h / 4));
    c.fill();
    c.strokeStyle = borda;
    c.lineWidth = 4;
    retRedondo(c, 14, 14, w - 28, h - 28, Math.min(18, h / 5));
    c.stroke();
    c.fillStyle = cor;
    c.font = fonte;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    const largura = c.measureText(texto).width;
    const k = Math.min(1, (w - 90) / largura, (h * 0.62) / 84);
    c.save();
    c.translate(w / 2, h / 2 + 3);
    c.scale(k, k);
    c.fillText(texto, 0, 0);
    c.restore();
  });
}

// painel pintado na lateral do prédio
export function painelGranja() {
  return tela(1000, 320, (c, w, h) => {
    const g = c.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#e2efe8');
    g.addColorStop(1, '#f6ecd8');
    c.fillStyle = g;
    retRedondo(c, 0, 0, w, h, 36);
    c.fill();
    c.save();
    retRedondo(c, 0, 0, w, h, 36);
    c.clip();
    c.fillStyle = '#9cc06a';
    c.beginPath();
    c.ellipse(760, 370, 430, 150, 0, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = '#7fa94e';
    c.beginPath();
    c.ellipse(990, 380, 300, 150, 0, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = '#b8443a';
    c.fillRect(700, 150, 150, 100);
    c.beginPath();
    c.moveTo(688, 152);
    c.lineTo(775, 95);
    c.lineTo(862, 152);
    c.closePath();
    c.fill();
    c.strokeStyle = '#ffffff';
    c.lineWidth = 6;
    c.strokeRect(745, 185, 60, 65);
    c.beginPath();
    c.moveTo(745, 185);
    c.lineTo(805, 250);
    c.moveTo(805, 185);
    c.lineTo(745, 250);
    c.stroke();
    c.fillStyle = '#cfd3cf';
    c.fillRect(872, 112, 54, 140);
    c.beginPath();
    c.arc(899, 112, 27, Math.PI, 0);
    c.fill();
    c.restore();
    c.fillStyle = '#1f6f66';
    c.font = `italic 600 76px ${SERIFA}`;
    c.textBaseline = 'alphabetic';
    c.fillText('Direto da granja', 48, 128);
    c.fillText('para sua mesa', 48, 216);
    c.strokeStyle = '#1f6f66';
    c.lineWidth = 6;
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(58, 258);
    c.quadraticCurveTo(250, 288, 470, 248);
    c.stroke();
    c.lineWidth = 8;
    retRedondo(c, 4, 4, w - 8, h - 8, 34);
    c.stroke();
  });
}
