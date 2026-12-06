// Etiquetas em HTML presas a pontos da cena (projetadas a cada quadro).
import * as THREE from 'three';

export class Rotulos {
  constructor(camada, camera, canvas) {
    this.camada = camada;
    this.camera = camera;
    this.canvas = canvas;
    this.itens = [];
    this.modo = 'geral';
    this.v = new THREE.Vector3();
  }

  add(texto, alvo, modos, classe = '') {
    const el = document.createElement('div');
    el.className = `rotulo ${classe}`;
    el.textContent = texto;
    this.camada.appendChild(el);
    this.itens.push({ el, alvo, modos });
    return el;
  }

  atualizar() {
    const w = this.canvas.clientWidth, h = this.canvas.clientHeight;
    for (const it of this.itens) {
      if (!it.modos.includes(this.modo)) {
        it.el.classList.remove('on');
        continue;
      }
      it.alvo.getWorldPosition(this.v);
      this.v.project(this.camera);
      const fora = this.v.z > 1 || Math.abs(this.v.x) > 1.05 || Math.abs(this.v.y) > 1.05;
      it.el.classList.toggle('on', !fora);
      it.el.style.transform = `translate(${(this.v.x * 0.5 + 0.5) * w}px, ${(-this.v.y * 0.5 + 0.5) * h}px) translate(-50%, -100%)`;
    }
  }
}
