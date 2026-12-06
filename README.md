# WEB-MacapaAlimentos

Loja da Macapá Alimentos modelada em Three.js, toda em código, sem arquivos 3D. A referência é `assets/referencia.png`.

- **Prédio fechado** (esquerda): o térreo tem vitrine, porta de vidro, letreiro e porta de aço. O 1º andar tem janelas e sacada de vidro. No topo ficam o ar-condicionado e a caixa d'água. Em volta há a calçada de hexágonos, uma árvore, floreiras, balões e um poste.
- **Linha de produtos** (direita): o salão por dentro, sem teto. Tem geladeiras de frios, mercearia na parede e na ilha, açougue, freezer de congelados e caixa. Uma vitrine de destaque mostra os 8 produtos da imagem: bandeja de ovos, frango inteiro, filé de peito, coxa e sobrecoxa, linguiça, empanados, cortes congelados e ovos caipiras.

Visual ilustrado: material toon de 3 tons com contorno (`OutlineEffect`).

## Rodar

`iniciar.bat` ou `python -m http.server 18911` → http://localhost:18911/ (página principal) e http://localhost:18911/loja.html (maquete 3D da loja)

## Arquivos

| arquivo | o quê |
|---|---|
| `src/main.js` | renderizador, luz, câmera, vistas, painel |
| `src/estilo.js` | paleta, materiais, `bloco()` com UV em metros |
| `src/texturas.js` | azulejo, hexágono, madeira, vidro, letreiros (canvas) |
| `src/predio.js` | prédio fechado |
| `src/entorno.js` | calçada, rua, árvore, floreiras, balões, poste |
| `src/linha.js` | salão + vitrine de destaque |
| `src/moveis.js` | gôndola, geladeira, açougue, freezer, caixa |
| `src/produtos.js` | os 8 produtos |
| `src/rotulos.js` | etiquetas HTML presas à cena |

## Pesquisa de marca

Briefing para o site, feito com base no Instagram, no Facebook e nos sites da empresa: [docs/pesquisa-marca.md](docs/pesquisa-marca.md).

Referências de sites premiados (Awwwards/FWA) de granjas, ovos e carnes: [docs/referencias-sites.md](docs/referencias-sites.md).
