// Macapá · valor nutricional: a pintura passa de lado por trás das letras conforme a rolagem; as pílulas entram e flutuam em velocidades diferentes.
(() => {
  const sec = document.getElementById('nutri');
  if (!sec) return;
  const fundo = sec.querySelector('.nutri__fundo');
  const pil = [...sec.querySelectorAll('.nutri__p')];
  const reduzir = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const toque = matchMedia('(pointer: coarse)').matches;   // no celular nada se mexe junto com o dedo: trava o Safari
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  let pendente = false;

  new IntersectionObserver((es) => { if (es[0].isIntersecting) sec.classList.add('vis'); }, { threshold: 0.12 }).observe(sec);

  function quadro() {
    pendente = false;
    const r = sec.getBoundingClientRect();
    // k: 0 quando o topo da seção entra pela base da tela, 1 quando o fim da seção sai pelo topo
    const k = clamp((innerHeight - r.top) / (innerHeight + r.height));
    if (!reduzir && !toque) {
      fundo.style.transform = `translateX(${(-k * 70).toFixed(2)}vw)`;               // a imagem "passa" por trás
      const c = (k - 0.5) * 2;                                                         // -1 a 1 em torno do centro
      pil.forEach((p) => p.style.setProperty('--dy', `${(c * parseFloat(p.style.getPropertyValue('--v')) * -42).toFixed(1)}px`));
    }
  }
  const pedir = () => { if (!pendente) { pendente = true; requestAnimationFrame(quadro); } };
  addEventListener('scroll', pedir, { passive: true });
  addEventListener('resize', pedir);
  addEventListener('load', pedir);
  quadro();
})();
