// Assinatura da granja no capítulo do frango: escreve sozinha quando a cena abre.
(() => {
  const cena = document.querySelector('.cap--frango .cap__pin');
  if (!cena) return;
  new IntersectionObserver(([e]) => {
    if (e.intersectionRatio >= 0.6) cena.classList.add('assinando');
    else if (!e.isIntersecting) cena.classList.remove('assinando'); // saiu da tela: escreve de novo na volta
  }, { threshold: [0, 0.6] }).observe(cena);
})();
