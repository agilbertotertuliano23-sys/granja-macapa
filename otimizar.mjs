// Gera os arquivos servidos (JS e CSS minificados) a partir de fontes/.
// Uso: npm i && npm run otimizar   (o site publicado é a própria raiz do repositório)
import { build } from 'esbuild';
import { readdirSync } from 'node:fs';
const js = [
  ...readdirSync('fontes/granja').filter((f) => f.endsWith('.js')).map((f) => ['fontes/granja/' + f, 'granja/' + f]),
  ...readdirSync('fontes/src').filter((f) => f.endsWith('.js')).map((f) => ['fontes/src/' + f, 'src/' + f]),
];
const css = [['fontes/granja/granja.css', 'granja/granja.css'], ['fontes/styles.css', 'styles.css']];
for (const [entrada, saida] of [...js, ...css]) {
  await build({ entryPoints: [entrada], outfile: saida, minify: true, legalComments: 'none', allowOverwrite: true, logLevel: 'error' });
}
console.log('ok:', js.length, 'scripts e', css.length, 'folhas de estilo');
