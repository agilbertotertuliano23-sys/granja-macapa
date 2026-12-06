// Macapá · jeitos de usar: a faixa de pinturas desliza por dentro das letras gigantes conforme a rolagem (a imagem "passa").
(() => {
  const sec = document.getElementById('usos');
  if (!sec) return;
  const letras = sec.querySelector('.usos__letras');
  if (!letras || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  let pendente = false;

  function quadro() {
    pendente = false;
    const r = letras.getBoundingClientRect();
    // 0 quando as letras entram pela base da tela, 1 quando saem pelo topo
    const k = clamp((innerHeight - r.top) / (innerHeight + r.height));
    letras.style.setProperty('--k', k.toFixed(4));
  }
  const pedir = () => { if (!pendente) { pendente = true; requestAnimationFrame(quadro); } };
  addEventListener('scroll', pedir, { passive: true });
  addEventListener('resize', pedir);
  addEventListener('load', pedir);
  quadro();
})();
