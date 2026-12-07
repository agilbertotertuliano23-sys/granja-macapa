// Efeitos da página (GSAP): frases manuscritas que se escrevem, rabisco sob os títulos,
// contagem da energia do ovo, selos que pulam e a salada flutuando.
(() => {
  const { gsap } = window;
  if (!gsap || matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const todos = (s) => [...document.querySelectorAll(s)];
  const cenas = []; // { el, tocar, voltar, ligado }

  /* ---------- frases manuscritas: letra por letra, como quem assina ---------- */
  function separar(el) {
    const letras = [];
    const percorrer = (no) => {
      [...no.childNodes].forEach((filho) => {
        if (filho.nodeType === 1) { percorrer(filho); return; }
        if (filho.nodeType !== 3 || !filho.textContent.trim()) return;
        const pedaco = document.createDocumentFragment();
        filho.textContent.split(/(\s+)/).forEach((parte) => {
          if (!parte) return;
          if (/^\s+$/.test(parte)) { pedaco.append(' '); return; }
          const palavra = document.createElement('span');
          palavra.className = 'palavra';
          palavra.setAttribute('aria-hidden', 'true');
          [...parte].forEach((c) => {
            const letra = document.createElement('span');
            letra.className = 'letra';
            letra.textContent = c;
            palavra.append(letra);
            letras.push(letra);
          });
          pedaco.append(palavra);
        });
        filho.replaceWith(pedaco);
      });
    };
    percorrer(el);
    return letras;
  }

  // folga em "em": letra estreita e inclinada (í, l) passa da própria caixa
  const FECHADA = 'inset(-0.4em 1.3em -0.4em -0.3em)';
  const ABERTA = 'inset(-0.4em -0.5em -0.4em -0.3em)';
  todos('.script, .usos__script, .usos__leg span, .usos__n, .tela__moldura span').forEach((el) => {
    const frase = el.textContent.trim();
    const letras = separar(el);
    if (!letras.length) return;
    el.setAttribute('role', 'img');
    el.setAttribute('aria-label', frase);
    gsap.set(letras, { clipPath: FECHADA });
    const escrita = gsap.fromTo(letras, { clipPath: FECHADA }, {
      clipPath: ABERTA,
      duration: 0.16,
      ease: 'none',
      stagger: Math.min(0.07, 1.4 / letras.length), // frase longa não passa de 1,5 s
      paused: true,
    });
    cenas.push({ el, tocar: () => escrita.restart(true), voltar: () => escrita.pause(0) });
  });

  /* ---------- rabisco de caneta sob alguns títulos ---------- */
  todos('.estados__legenda h2, .empre__cab h2, .mesa__cab h2, .rotulo h2, .contato h2').forEach((titulo) => {
    titulo.insertAdjacentHTML('beforeend',
      '<svg class="rabisco" viewBox="0 0 420 34" aria-hidden="true"><path pathLength="1" d="M6 24 C 80 6, 150 30, 228 15 S 352 4, 414 17"/></svg>');
    const traco = titulo.querySelector('.rabisco path');
    gsap.set(traco, { strokeDasharray: '1 2', strokeDashoffset: 1.02 });
    const riscar = gsap.to(traco, { strokeDashoffset: 0, duration: 0.9, delay: 0.35, ease: 'power2.inOut', paused: true });
    cenas.push({ el: titulo.querySelector('.rabisco'), tocar: () => riscar.restart(true), voltar: () => riscar.pause(0) });
  });

  /* ---------- energia do ovo contando ---------- */
  todos('.nutri__energia b').forEach((el) => {
    const fim = Number(el.textContent);
    if (!fim) return;
    const n = { v: 0 };
    const contar = gsap.fromTo(n, { v: 0 }, {
      v: fim, duration: 1.4, ease: 'power2.out', paused: true,
      onUpdate: () => { el.textContent = Math.round(n.v); },
    });
    cenas.push({ el, tocar: () => contar.restart(), voltar: () => contar.pause(0) });
  });

  /* ---------- selos dos capítulos pulam um a um ---------- */
  todos('.selos').forEach((lista) => {
    const pulo = gsap.from(lista.children, { scale: 0.4, autoAlpha: 0, duration: 0.55, ease: 'back.out(2.2)', stagger: 0.12, paused: true });
    cenas.push({ el: lista, tocar: () => pulo.restart(), voltar: () => pulo.pause(0) });
  });

  /* ---------- salada flutuando de leve ---------- */
  const salada = document.querySelector('.salada__foto img');
  if (salada) gsap.to(salada, { y: -16, rotation: 1.2, duration: 3.4, ease: 'sine.inOut', yoyo: true, repeat: -1 });

  /* ---------- cada efeito toca quando o elemento está de fato à vista ---------- */
  // várias frases aparecem por opacidade dentro de cenas presas, então só a posição não basta
  function visivel(el) {
    const r = el.getBoundingClientRect();
    if (!r.width || r.bottom < 0 || r.top > innerHeight * 0.92 || r.right < 0 || r.left > innerWidth) return false;
    let opacidade = 1;
    for (let no = el; no && no !== document.body; no = no.parentElement) {
      const estilo = getComputedStyle(no);
      if (estilo.visibility === 'hidden') return false;
      opacidade *= Number(estilo.opacity);
      if (opacidade < 0.55) return false;
    }
    return true;
  }
  let ultima = 0;
  gsap.ticker.add((tempo) => {
    if (tempo - ultima < 0.15 || !document.body.classList.contains('pronto')) return;
    ultima = tempo;
    cenas.forEach((cena) => {
      const agora = visivel(cena.el);
      if (agora && !cena.ligado) { cena.ligado = true; cena.tocar(); }
      else if (!agora && cena.ligado) {
        const r = cena.el.getBoundingClientRect();
        if (r.bottom < 0 || r.top > innerHeight) { cena.ligado = false; cena.voltar(); } // saiu da tela: repete na volta
      }
    });
  });
})();
