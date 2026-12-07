// Fluidez da página com GSAP, nos mesmos ajustes da referência (b-egg.farm):
// rolagem com inércia, seção seguinte deslizando por cima da anterior e conteúdo surgindo.
(() => {
  const { gsap, ScrollTrigger } = window;
  if (!gsap || !ScrollTrigger) return;
  gsap.registerPlugin(ScrollTrigger);
  ScrollTrigger.config({ ignoreMobileResize: true });   // barra de endereço que some não recalcula a página

  const raiz = document.documentElement;
  const semMovimento = matchMedia('(prefers-reduced-motion: reduce)');
  const mouse = matchMedia('(pointer: fine)'); // no toque, a rolagem nativa do aparelho já tem inércia
  const desacelera = (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t));
  const cubica = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

  /* ---------- rolagem com inércia (a posição continua sendo a nativa: os "sticky" funcionam) ---------- */
  const pos = { y: 0 };
  let destino = 0, escrito = 0, tween = null;
  const limite = (v) => Math.max(0, Math.min(raiz.scrollHeight - innerHeight, v));
  const parar = () => { if (tween) tween.kill(); tween = null; };

  function deslizar(alvo, duracao, curva) {
    if (!tween) { pos.y = scrollY; escrito = scrollY; }
    else tween.kill();
    destino = limite(alvo);
    tween = gsap.to(pos, {
      y: destino,
      duration: duracao,
      ease: curva,
      onUpdate() {
        // alguém mexeu na barra de rolagem (ou outro script): solta
        if (Math.abs(scrollY - escrito) > 3) { parar(); return; }
        scrollTo({ top: pos.y, behavior: 'instant' });
        escrito = scrollY;
      },
      onComplete() { tween = null; },
    });
  }

  function temRolagemPropria(alvo) {
    for (let el = alvo; el && el !== document.body; el = el.parentElement) {
      if (el.scrollHeight > el.clientHeight + 1 && /^(auto|scroll)$/.test(getComputedStyle(el).overflowY)) return true;
    }
    return false;
  }

  addEventListener('wheel', (e) => {
    if (semMovimento.matches || !mouse.matches || !e.cancelable || e.defaultPrevented || e.ctrlKey || e.shiftKey ||
        !e.deltaY || Math.abs(e.deltaX) > Math.abs(e.deltaY) || !document.body.classList.contains('pronto') ||
        raiz.classList.contains('menu-aberto') ||
        e.target.closest?.('input,textarea,select,iframe,[contenteditable="true"]') || temRolagemPropria(e.target)) {
      parar();
      return;
    }
    const unidade = e.deltaMode === 1 ? 18 : e.deltaMode === 2 ? innerHeight : 1;
    const base = tween && Math.abs(scrollY - escrito) <= 3 ? destino : scrollY;
    e.preventDefault();
    deslizar(base + e.deltaY * unidade, 1.2, desacelera);
  }, { passive: false });

  for (const nome of ['pointerdown', 'touchstart', 'keydown', 'pagehide']) {
    addEventListener(nome, parar, { passive: true });
  }

  /* ---------- links internos e menu deslizam até a seção ---------- */
  window.rolarSuave = (alvo) => {
    const topo = alvo.getBoundingClientRect().top + scrollY - (parseFloat(getComputedStyle(alvo).scrollMarginTop) || 0);
    if (semMovimento.matches) scrollTo({ top: topo, behavior: 'instant' });
    else deslizar(topo, 2, cubica);
  };
  document.addEventListener('click', (e) => {
    const link = e.target.closest?.('a[href^="#"]');
    if (!link || e.defaultPrevented) return;
    const alvo = document.getElementById(link.getAttribute('href').slice(1));
    if (!alvo) return;
    e.preventDefault();
    window.rolarSuave(alvo);
    history.replaceState(null, '', link.getAttribute('href'));
  });

  /* ---------- passagem entre seções ---------- */
  gsap.matchMedia().add('(prefers-reduced-motion: no-preference)', () => {
    const um = (s) => document.querySelector(s);

    // a seção de baixo sobe com borda em onda enquanto o conteúdo da de cima fica para trás
    const cobre = [
      ['#nutri .nutri__miolo', '#estados'],
      ['#estados .estados__miolo', '#empreendimentos'],
      ['#contato', '.rodape'],
    ];
    if (mouse.matches) cobre.forEach(([atras, frente]) => {   // no toque, o parallax preso à rolagem treme
      if (!um(atras) || !um(frente)) return;
      gsap.fromTo(atras, { y: 0 }, {
        y: () => innerHeight * 0.18,
        ease: 'none',
        scrollTrigger: { trigger: frente, start: 'top bottom', end: 'top 20%', scrub: true, invalidateOnRefresh: true },
      });
    });

    // textos e imagens entram subindo, um depois do outro
    const grupos = [
      ['.salada__texto', '.salada__texto > *'],
      ['.salada__foto', '.salada__foto'],
      ['.estados__legenda', '.estados__legenda h2, .estados__legenda li'],
      ['.estados__mapa', '.estados__mapa'],
      ['.empre__cab', '.empre__cab > *'],
      ['.rotulo', '.rotulo > :not(.rev)'],
      ['.contato', '.contato > * > *'],
      ['.rodape', '.rodape > *'],
    ];
    grupos.forEach(([gatilho, alvos]) => {
      const itens = document.querySelectorAll(alvos);
      if (!um(gatilho) || !itens.length) return;
      gsap.from(itens, {
        y: 70,
        autoAlpha: 0,
        duration: 1.2,
        ease: 'expo.out',
        stagger: 0.1,
        clearProps: 'transform,opacity,visibility',
        scrollTrigger: { trigger: gatilho, start: 'top 88%', once: true },
      });
    });
  });

  // a altura da página muda quando imagens e cenas 3D carregam: recalcula os pontos
  let espera = 0, altura = 0, rolou = 0;
  addEventListener('scroll', () => { rolou = performance.now(); }, { passive: true });
  const recalcular = () => {                          // recalcular no meio da rolagem dá tranco: espera parar
    if (performance.now() - rolou < 500) { espera = setTimeout(recalcular, 300); return; }
    ScrollTrigger.refresh();
  };
  new ResizeObserver(() => {
    if (document.body.scrollHeight === altura) return;
    altura = document.body.scrollHeight;
    clearTimeout(espera);
    espera = setTimeout(recalcular, 250);
  }).observe(document.body);
})();
