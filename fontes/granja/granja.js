// Macapá · página da granja. Rolagem -> variável CSS --p, vídeos tocam só quando aparecem.
(() => {
  const clamp = (v) => Math.min(1, Math.max(0, v));
  const vh = () => window.innerHeight;

  // A rolagem com inércia fica em granja/fluido.js (GSAP).

  // seções presas: p = quanto da rolagem interna já passou
  const pins = [...document.querySelectorAll('[data-pin]')];
  const caps = [...document.querySelectorAll('[data-cap]')];
  const ano = document.querySelector('[data-ano]');
  const passos = [...document.querySelectorAll('.passo')];
  const anos = ['2013', 'Cedro', '5+', 'Loja', '2026'];
  let passoAtual = -1, ultimoMaq = -1;

  function mostrarPasso(i) {
    if (i === passoAtual) return;
    passoAtual = i;
    passos.forEach((el, k) => {
      el.classList.toggle('ativo', k === i);
      el.classList.toggle('passou', k < i);
    });
    ano.classList.add('troca');
    setTimeout(() => { ano.textContent = anos[i]; ano.classList.remove('troca'); }, 260);
  }

  function quadro() {
    const medidas = [...pins, ...caps].map((s) => s.getBoundingClientRect());   // lê tudo antes de escrever
    const escrever = (s, p) => { const v = p.toFixed(4); if (s._p !== v) { s._p = v; s.style.setProperty('--p', v); } };
    for (const [i, s] of pins.entries()) {
      const r = medidas[i];
      const p = clamp(-r.top / (r.height - vh()));
      escrever(s, p);
      if (s.id === 'historia') mostrarPasso(Math.min(passos.length - 1, Math.floor(p * passos.length * 0.9999)));
    }
    for (const [i, c] of caps.entries()) {
      const r = medidas[pins.length + i];
      const p = clamp(-r.top / (r.height - vh()));
      escrever(c, p);
      if (c.classList.contains('cap--loja')) {          // a maquete 3D se aproxima conforme o capítulo rola
        const f = c.querySelector('iframe');
        if (f && f.contentWindow && Math.abs(p - ultimoMaq) > 0.004) { ultimoMaq = p; f.contentWindow.postMessage({ maq: p }, location.origin); }
      }
    }
    ticking = false;
  }

  let ticking = false;
  const pedir = () => { if (!ticking) { ticking = true; requestAnimationFrame(quadro); } };
  addEventListener('scroll', pedir, { passive: true });
  addEventListener('resize', pedir);
  quadro();

  // vídeos: se o arquivo não existir, mostra a arte de reserva
  const io = new IntersectionObserver((es) => es.forEach((e) => {
    const v = e.target.querySelector('video');
    if (!v || e.target.classList.contains('sem-video')) return;
    if (e.isIntersecting) v.play().catch(() => {}); else v.pause();
  }), { threshold: 0.35 });

  document.querySelectorAll('.tela').forEach((tela) => {
    const v = tela.querySelector('video');
    if (!v) return;                       // quadro da maquete 3D (iframe) não tem vídeo
    const larga = tela.dataset.videoWide && matchMedia('(min-width:821px)').matches;     // computador: versão 16:9; celular: vertical
    const src = larga ? tela.dataset.videoWide : tela.dataset.video;
    v.addEventListener('error', () => tela.classList.add('sem-video'), { once: true });
    v.src = src;
    v.load();
    io.observe(tela);
  });

  // cartões "por dentro": entram suave; vídeos carregam e tocam só quando aparecem
  document.documentElement.classList.add('js');
  const revelar = new IntersectionObserver((es) => es.forEach((e) => {
    if (!e.isIntersecting) return;
    e.target.classList.add('vis');
    revelar.unobserve(e.target);
  }), { threshold: 0.15 });
  document.querySelectorAll('.rev').forEach((el) => revelar.observe(el));

  const tocar = new IntersectionObserver((es) => es.forEach((e) => {
    const v = e.target;
    if (e.isIntersecting) {
      if (!v.src && v.dataset.src) { v.src = v.dataset.src; v.load(); }
      v.play().catch(() => {});
    } else v.pause();
  }), { threshold: 0.4 });
  document.querySelectorAll('.cartao video').forEach((v) => tocar.observe(v));

  // maquete 3D: por padrão a rolagem passa por cima; o botão liga o arrastar/zoom
  const maq = document.querySelector('.tela--maquete');
  if (maq) {
    const bt = maq.querySelector('.tela__explorar');
    bt.addEventListener('click', () => {
      const on = maq.classList.toggle('ativa');
      bt.setAttribute('aria-pressed', on);
      bt.textContent = on ? 'Voltar a rolar a página' : 'Toque para girar a maquete';
    });
  }

  // bandeja inclina com o mouse
  const t = document.querySelector('[data-tilt]');
  if (t && matchMedia('(pointer:fine)').matches) {
    t.parentElement.addEventListener('mousemove', (e) => {
      const r = t.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5;
      const y = (e.clientY - r.top) / r.height - 0.5;
      t.style.setProperty('--ry', (x * 22).toFixed(1) + 'deg');
      t.style.setProperty('--rx', (10 - y * 18).toFixed(1) + 'deg');
    });
  }
  // menu: o link da seção que está na tela fica marcado
  const elos = [...document.querySelectorAll('.menu__links a')];
  const alvos = elos.map((a) => document.querySelector(a.getAttribute('href')));
  function marcar() {
    const ref = innerHeight * 0.4;
    let ativo = -1;
    alvos.forEach((s, i) => { if (s) { const r = s.getBoundingClientRect(); if (r.top <= ref && r.bottom > ref) ativo = i; } });
    elos.forEach((a, i) => a.setAttribute('aria-current', i === ativo ? 'true' : 'false'));
  }
  addEventListener('scroll', marcar, { passive: true });
  marcar();
  // menu lateral: o botão abre e fecha; escolher um link, apertar Esc ou voltar à página fecha
  const botao = document.querySelector('.topo__burger'), menu = document.getElementById('menu');
  function menuAbrir(abrir) {
    menu.classList.toggle('on', abrir);
    menu.inert = !abrir;
    menu.setAttribute('aria-hidden', String(!abrir));
    document.documentElement.classList.toggle('menu-aberto', abrir);
    botao.setAttribute('aria-expanded', String(abrir));
    botao.setAttribute('aria-label', abrir ? 'Fechar menu' : 'Abrir menu');
    if (abrir) marcar();
  }
  botao.addEventListener('click', () => menuAbrir(!menu.classList.contains('on')));
  menu.querySelectorAll('a[href^="#"]').forEach((a) => a.addEventListener('click', (e) => {
    const alvo = document.querySelector(a.getAttribute('href'));
    menuAbrir(false);
    if (!alvo) return;
    e.preventDefault();                                   // pula direto: rolar suave por dezenas de milhares de px atravessa todas as seções presas
    if (window.rolarSuave) window.rolarSuave(alvo);
    else scrollTo({ top: alvo.getBoundingClientRect().top + scrollY, behavior: 'instant' });
    history.replaceState(null, '', a.getAttribute('href'));
  }));
  menu.querySelectorAll('a[target]').forEach((a) => a.addEventListener('click', () => menuAbrir(false)));
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && menu.classList.contains('on')) { menuAbrir(false); botao.focus(); } });
})();

// Imagens "lazy" chegavam e eram decodificadas em cima da rolagem: carrega e decodifica antes, uma a uma, com folga.
addEventListener('load', () => setTimeout(async () => {
  for (const img of document.querySelectorAll('img[loading="lazy"]')) {
    img.loading = 'eager';
    try { await img.decode(); } catch (e) { /* imagem que falhar segue o carregamento normal */ }
    await new Promise((pronto) => (window.requestIdleCallback || setTimeout)(pronto, { timeout: 400 }));
  }
}, 1500));
