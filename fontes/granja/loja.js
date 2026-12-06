// Macapá · a loja: a rolagem conduz a câmera. Primeiro a maquete 3D (a vista de antes), depois a câmera entra no salão e as imagens do interior passam, uma a uma.
(() => {
  const sec = document.getElementById('loja');
  if (!sec) return;
  const maq = sec.querySelector('.loja__3d');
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
    if (i > 0) { nome.textContent = cenas[i - 1].dataset.nome; sub.textContent = cenas[i - 1].dataset.sub; }
    leg.classList.toggle('on', i > 0);
  }

  let ultimaMaq = -1, pausada = false;
  const enviar = (msg) => { if (maq.contentWindow) maq.contentWindow.postMessage(msg, location.origin); };
  maq.addEventListener('load', () => { ultimaMaq = -1; pausada = false; });

  function quadro() {
    // u: 0 = maquete na vista de frente; 0 a 1,3 = a câmera 3D entra no salão; depois cada imagem do interior (a 1ª chega em u 1 a 1,5)
    const u = clamp((atual - 0.05) / 0.9) * (N + 0.5);
    const t = u - 0.5;                                  // t = 1 é a primeira imagem inteira, N a última

    const m = clamp(u / 1.3);
    if (Math.abs(m - ultimaMaq) > 0.002 || (m === 0 && ultimaMaq !== 0) || (m === 1 && ultimaMaq !== 1)) { ultimaMaq = m; enviar({ maq: m }); }
    const coberta = t >= 0.9;                           // a 1ª imagem já cobre a maquete: ela para de desenhar
    if (coberta !== pausada) { pausada = coberta; enviar({ pausa: coberta }); }

    // interior: cada imagem chega pequena e nítida, recebe um avanço lento e, ao sair, passa por cima da câmera
    cenas.forEach((c, i) => {
      const d = t - (i + 1);
      let o, s;
      if (d < -0.5) { o = 0; s = 0.8; }
      else if (d < 0) { const e = suave((d + 0.5) / 0.5); o = e; s = 0.8 + 0.2 * e; }
      else if (d < 0.5 || i === N - 1) { o = 1; s = 1 + Math.min(d, 1.2) * 0.12; }
      else { const l = suave(clamp((d - 0.5) / 0.5)); o = 1 - l; s = 1.06 + l * 0.55; }
      c.style.opacity = o.toFixed(3);
      c.style.visibility = o < 0.01 ? 'hidden' : 'visible';
      c.style.transform = `scale(${s.toFixed(4)})`;
      c.style.zIndex = i + 1;
    });

    // escuridão rápida a cada passagem entre uma vista e a outra
    let tn = 0;
    for (let k = 0; k < N; k++) tn = Math.max(tn, 1 - Math.abs(u - (k + 1.25)) / 0.3);
    tunel.style.opacity = (clamp(tn) * 0.6).toFixed(3);
    tunel.style.zIndex = 20;

    const ai = suave(clamp(u / 0.25));
    intro.style.opacity = (1 - ai).toFixed(3);
    intro.style.transform = `translateY(${(-ai * 30).toFixed(1)}px)`;
    mostrar(clamp(Math.round(t), 0, N));
    fim.classList.toggle('on', t > N - 0.3);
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
