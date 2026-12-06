// Macapá · ovos: a rolagem conduz as imagens da produção, da entrada da granja ao rótulo, uma a uma, em tela cheia (mesmo jeito da loja, sem a maquete 3D).
(() => {
  const sec = document.getElementById('ovos-seq');
  if (!sec) return;
  const cenas = [...sec.querySelectorAll('.loja__cena')];
  const tunel = sec.querySelector('.loja__tunel');
  const intro = sec.querySelector('.loja__intro');
  const leg = sec.querySelector('.loja__legenda');
  const nome = leg.querySelector('[data-nome]');
  const sub = leg.querySelector('[data-sub]');
  const fim = sec.querySelector('.loja__fim');
  const pts = [...sec.querySelectorAll('.loja__pts i')];
  const N = cenas.length;
  const reduzir = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const suave = (k) => k * k * (3 - 2 * k);

  let alvo = 0, atual = 0, dentro = false, rodando = false, ativo = -1;

  function medir() {
    const r = sec.getBoundingClientRect();
    const max = r.height - innerHeight;
    alvo = max > 0 ? clamp(-r.top / max) : 0;
  }
  addEventListener('scroll', medir, { passive: true });
  addEventListener('resize', medir);

  function mostrar(i) {
    if (i === ativo) return;
    ativo = i;
    pts.forEach((d, k) => d.classList.toggle('on', k === i));
    nome.textContent = cenas[i].dataset.nome;
    sub.textContent = cenas[i].dataset.sub;
  }

  function quadro() {
    // t: 0 = primeira imagem inteira (a entrada da granja, com o texto por cima); N-1 = a última (o rótulo)
    const t = clamp((atual - 0.03) / 0.94) * (N - 0.4);

    // cada imagem chega pequena e nítida, recebe um avanço lento e, ao sair, passa por cima da câmera
    cenas.forEach((c, i) => {
      const d = t - i;
      let o, s;
      if (d < -0.5) { o = 0; s = 0.8; }
      else if (d < 0) { const e = suave((d + 0.5) / 0.5); o = e; s = 0.8 + 0.2 * e; }
      else if (d < 0.5 || i === N - 1) { o = 1; s = 1 + Math.min(d, 1.2) * 0.1; }
      else { const l = suave(clamp((d - 0.5) / 0.5)); o = 1 - l; s = 1.05 + l * 0.55; }
      c.style.opacity = o.toFixed(3);
      c.style.visibility = o < 0.01 ? 'hidden' : 'visible';
      c.style.transform = `scale(${s.toFixed(4)})`;
      c.style.zIndex = i + 1;
    });

    // escuridão rápida a cada passagem de uma imagem para a outra
    let tn = 0;
    for (let k = 0; k < N - 1; k++) tn = Math.max(tn, 1 - Math.abs(t - (k + 0.75)) / 0.3);
    tunel.style.opacity = (clamp(tn) * 0.6).toFixed(3);
    tunel.style.zIndex = 20;

    // o texto do capítulo abre a sequência e sai logo que a primeira imagem se vai
    const ai = suave(clamp(t / 0.45));
    intro.style.opacity = (1 - ai).toFixed(3);
    intro.style.transform = `translateY(${(-ai * 30).toFixed(1)}px)`;
    leg.classList.toggle('on', t > 0.35);
    mostrar(clamp(Math.round(t), 0, N - 1));
    fim.classList.toggle('on', t > N - 1.45);
  }

  function passo() {
    if (!dentro) { rodando = false; return; }
    atual += (alvo - atual) * (reduzir ? 1 : 0.14);
    if (Math.abs(alvo - atual) < 0.0003) atual = alvo;
    quadro();
    requestAnimationFrame(passo);
  }
  function ligar() { if (rodando) return; rodando = true; medir(); requestAnimationFrame(passo); }

  new IntersectionObserver((e) => { dentro = e[0].isIntersecting; if (dentro) ligar(); }, { rootMargin: '10% 0px' }).observe(sec);
  medir(); atual = alvo; quadro();
})();
