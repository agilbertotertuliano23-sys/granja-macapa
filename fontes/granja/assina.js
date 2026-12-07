// Assinaturas da granja: cada uma se escreve sozinha quando a sua cena abre.
(() => {
  // frango assado (seção "nossa cultura"): usos.js publica em --foto quanto a foto já apareceu
  const passagem = document.querySelector('#usos .usos__passagem');
  const mesa = passagem && passagem.querySelector('.usos__quadro');
  if (mesa) {
    new MutationObserver(() => {
      const foto = Number(passagem.style.getPropertyValue('--foto'));
      if (foto >= 0.45) mesa.classList.add('assinando');
      else if (foto < 0.2) mesa.classList.remove('assinando'); // fechou: escreve de novo na volta
    }).observe(passagem, { attributes: true, attributeFilter: ['style'] });
  }

  // capítulo do frango
  const cena = document.querySelector('.cap--frango .cap__pin');
  if (cena) {
    new IntersectionObserver(([e]) => {
      if (e.intersectionRatio >= 0.6) cena.classList.add('assinando');
      else if (!e.isIntersecting) cena.classList.remove('assinando');
    }, { threshold: [0, 0.6] }).observe(cena);
  }
})();
