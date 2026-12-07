// A rolagem atravessa o título e revela a mesma mesa que aparece dentro das letras.
(() => {
  const sec = document.getElementById('usos');
  if (!sec) return;
  const letras = sec.querySelector('.usos__letras');
  const passagem = sec.querySelector('.usos__passagem');
  const palco = sec.querySelector('.usos__quadro');
  const rodape = sec.querySelector('.usos__rodape');
  if (!letras || !passagem || !palco) return;
  const animar = matchMedia('(prefers-reduced-motion: no-preference) and (forced-colors: none)');
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  let pendente = false;

  function quadro() {
    pendente = false;
    if (!animar.matches) return;
    const r = passagem.getBoundingClientRect();
    const p = clamp(-r.top / Math.max(1, r.height - palco.offsetHeight));
    const suave = n => n * n * (3 - 2 * n);
    const aproximacao = suave(clamp((p - 0.15) / 0.73));
    // --k vai de 0 (o título entra na tela) a 1 (começa a aumentar): a foto corre dentro das letras nesse trecho
    letras.style.setProperty('--k', clamp((innerHeight - r.top) / (innerHeight + 0.15 * (r.height - palco.offsetHeight))).toFixed(4));
    passagem.style.setProperty('--zoom', (1 + 7 * aproximacao * aproximacao).toFixed(4));
    const apoio = 1 - suave(clamp((p - 0.12) / 0.22));
    passagem.style.setProperty('--apoio', apoio.toFixed(4));
    rodape.inert = apoio === 0 && !rodape.contains(document.activeElement);
    passagem.style.setProperty('--foto', suave(clamp((p - 0.49) / 0.34)).toFixed(4));
    passagem.style.setProperty('--tinta-visivel', (1 - suave(clamp((p - 0.58) / 0.25))).toFixed(4));
    passagem.style.setProperty('--mesa-zoom', (1.12 - 0.12 * suave(clamp((p - 0.49) / 0.51))).toFixed(4));
  }
  const pedir = () => { if (!pendente) { pendente = true; requestAnimationFrame(quadro); } };
  addEventListener('scroll', pedir, { passive: true });
  addEventListener('resize', pedir);
  addEventListener('load', pedir);
  function preferencia() {
    passagem.classList.toggle('com-movimento', animar.matches);
    if (!animar.matches) {
      letras.style.removeProperty('--k');
      rodape.inert = false;
    }
    pedir();
  }
  animar.addEventListener('change', preferencia);
  preferencia();
})();
