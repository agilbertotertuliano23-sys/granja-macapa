// Desenha a cena uma vez, com tudo visível, num momento ocioso: o navegador compila os programas e envia as
// texturas antes de o visitante chegar na seção, e a rolagem não engasga na primeira passada.
export function aquecer(renderer, cena, camera) {
  const quando = window.requestIdleCallback || ((f) => setTimeout(f, 300));
  quando(() => {
    const antes = [];
    cena.traverse((o) => { antes.push([o, o.visible, o.frustumCulled]); o.visible = true; o.frustumCulled = false; });
    renderer.render(cena, camera);
    for (const [o, visivel, corte] of antes) { o.visible = visivel; o.frustumCulled = corte; }
    renderer.render(cena, camera);   // mesmo quadro do navegador: o desenho de aquecimento não chega à tela
  }, { timeout: 2500 });
}
