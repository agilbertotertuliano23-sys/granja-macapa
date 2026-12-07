// Macapá · abertura em aquarela: a rolagem conduz três vídeos de transição encadeados (o quadro final de cada um é o inicial do próximo).
// Só as passagens: nenhum efeito por cima. Lê do HTML: data-dur (s) e data-src em cada .aq__v; data-de / data-ate (s da linha do tempo) em cada .aq__leg.
(() => {
  const sec = document.getElementById('aquarela');
  if (!sec) return;
  const pin = sec.querySelector('.pin');
  const videos = [...sec.querySelectorAll('.aq__v')];
  const legs = [...sec.querySelectorAll('.aq__leg')];
  const pontos = [...sec.querySelectorAll('.aq__ponto')];
  if (!videos.length) return;
  const movimentoReduzido = matchMedia('(prefers-reduced-motion: reduce)');
  const legendas = legs.map(el => {
    const frase = el.querySelector('span');
    const palavras = frase.textContent.trim().split(/\s+/).map(texto => {
      const palavra = document.createElement('i');
      palavra.textContent = texto;
      return palavra;
    });
    frase.replaceChildren(...palavras.flatMap((palavra, i) => i ? [' ', palavra] : [palavra]));
    return { de: Number(el.dataset.de), ate: Number(el.dataset.ate), palavras };
  });

  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const inicio = [], dur = [];
  let total = 0;
  videos.forEach((v, k) => {
    const d = parseFloat(v.dataset.dur) || 0;
    inicio.push(total); dur.push(d); total += d;
    v.style.zIndex = k;
  });
  sec.style.setProperty('--total', total);

  let alvo = 0, atual = 0, ativo = 0, dentro = false, rodando = false, beatAtivo = -1;

  function medir() {
    const r = sec.getBoundingClientRect();
    const max = r.height - pin.offsetHeight;
    alvo = max > 0 ? clamp(-r.top / max) : 0;
  }
  addEventListener('scroll', medir, { passive: true });
  addEventListener('resize', medir);

  // baixa só o clipe atual e o seguinte
  function garantir() {
    videos.forEach((v, k) => {
      if (k > ativo + 1 || v.getAttribute('src')) return;
      v.preload = 'auto';
      v.setAttribute('src', v.dataset.src);
      v.load();
      // iPhone só decodifica o vídeo depois de um play(): toca mudo e pausa na hora
      v.play().then(() => v.pause()).catch(() => {});
    });
  }

  // pede um quadro novo só quando mudou o bastante e o anterior já foi decodificado
  function buscar(v, t) {
    if (!v.getAttribute('src') || v.readyState < 1 || v.seeking) return;
    if (Math.abs(v.currentTime - t) > 1 / 48) v.currentTime = t;
  }

  let destaque = null;
  function mostrarLegenda(tempo) {
    const indice = legendas.findIndex(l => tempo < l.ate);
    const i = indice < 0 ? legendas.length - 1 : indice;
    if (i < 0) return;
    if (i !== beatAtivo) {
      beatAtivo = i;
      legs.forEach((l, k) => {
        l.classList.toggle('on', k === i);
        l.setAttribute('aria-hidden', String(k !== i));
      });
      pontos.forEach((d, k) => d.classList.toggle('on', k === i));
    }
    const { de, ate, palavras } = legendas[i];
    const fracao = clamp((tempo - de) / (ate - de));
    const proxima = movimentoReduzido.matches ? null : palavras[Math.min(palavras.length - 1, Math.floor(fracao * palavras.length))];
    if (proxima !== destaque) {
      destaque?.classList.remove('acesa');
      proxima?.classList.add('acesa');
      destaque = proxima;
    }
  }

  // tela em pé: o desenho 16:9 não cabe inteiro; o enquadramento acompanha o assunto de cada trecho
  // [segundo da linha do tempo, centro do assunto na largura do desenho (0 a 1)]
  const roteiro = [[0, .5], [3.5, .5], [6.5, .28], [9.5, .66], [12, .62], [15, .76], [17.5, .73], [20, .36], [24, .45]];
  function enquadrar(t) {
    const v = videos[0];
    const largura = Math.max(v.clientWidth, v.clientHeight * 16 / 9);
    const visivel = largura ? v.clientWidth / largura : 1;
    let x = 50;
    if (visivel < 0.95) {
      let k = 1;
      while (k < roteiro.length - 1 && t > roteiro[k][0]) k++;
      const [t0, c0] = roteiro[k - 1], [t1, c1] = roteiro[k];
      const f = clamp((t - t0) / (t1 - t0));
      const centro = c0 + (c1 - c0) * f * f * (3 - 2 * f);
      x = clamp((centro - visivel / 2) / (1 - visivel)) * 100;
    }
    videos.forEach(video => { video.style.objectPosition = `${x.toFixed(2)}% 50%`; });
  }

  function passo() {
    if (!dentro) { rodando = false; return; }
    atual += (alvo - atual) * (movimentoReduzido.matches ? 1 : 0.14);
    if (Math.abs(alvo - atual) < 0.0003) atual = alvo;
    const t = atual * total;
    enquadrar(t);

    let i = 0;
    for (let k = videos.length - 1; k >= 0; k--) if (t >= inicio[k]) { i = k; break; }
    if (i !== ativo) { ativo = i; garantir(); }

    videos.forEach((v, k) => {
      // o clipe anterior fica por baixo: se o novo atrasar um quadro, não há piscada
      v.classList.toggle('is-on', k === ativo || k === ativo - 1);
      const fim = Math.max(0, Math.min(dur[k], v.duration || dur[k]) - 0.04);
      if (k === ativo) buscar(v, clamp(t - inicio[k], 0, fim));
      else if (k === ativo - 1) buscar(v, fim);
      else if (k === ativo + 1) buscar(v, 0);
    });

    const video = videos[ativo];
    const quadroVisivel = video.readyState >= 2 && !video.error;
    mostrarLegenda(quadroVisivel ? inicio[ativo] + (tempoExibido.get(video) ?? video.currentTime) : t);
    requestAnimationFrame(passo);
  }

  function ligar() {
    if (rodando) return;
    rodando = true; medir(); requestAnimationFrame(passo);
  }

  const tempoExibido = new Map();
  videos.forEach(v => {
    v.muted = true;
    v.pause();
    // O vídeo fica pausado. Cada seek concluído fornece o tempo do quadro decodificado.
    for (const evento of ['loadeddata', 'seeked']) {
      v.addEventListener(evento, () => tempoExibido.set(v, v.currentTime));
    }
  });
  new IntersectionObserver((e) => { if (e[0].isIntersecting) garantir(); }, { rootMargin: '100% 0px' }).observe(sec);
  new IntersectionObserver((e) => { dentro = e[0].isIntersecting; if (dentro) ligar(); }).observe(sec);
  medir();
})();
