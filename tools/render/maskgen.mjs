import { createRequire } from 'node:module';
import fs from 'node:fs';
const { chromium } = createRequire('/opt/node-tools/')('playwright');

const symbols = fs.readFileSync(new URL('symbols.svg', import.meta.url), 'utf8');
const IDS = [...symbols.matchAll(/id="(gm-[a-z]+)"/g)].map(m => m[1]);
const W = 900, H = 1170;                    // 400x520 viewBox at 2.25x

const page = (id, layer) => `<!DOCTYPE html><html><head><style>
  html,body{margin:0;background:transparent}
  svg.s{display:block;width:${W}px;height:${H}px}
  .defs{position:absolute;width:0;height:0;overflow:hidden}
  /* every layer off, then one back on, filled flat white */
  .gm-b,.gm-a,.gm-l,.gm-s,.gm-btn,.gm-face,.gm-hand{fill:none;stroke:none;filter:none}
  ${layer === 'body'  ? '.gm-b{fill:#fff}.gm-s{stroke:#fff;stroke-width:7;fill:none;stroke-linecap:round}' : ''}
  ${layer === 'accent'? '.gm-a{fill:#fff}' : ''}
  ${layer === 'seam'  ? '.gm-l{stroke:#fff;stroke-width:2.6;fill:none;stroke-linecap:round}.gm-hand{stroke:#fff;stroke-width:2.6;fill:none}' : ''}
  ${layer === 'face'  ? '.gm-face{fill:#fff}' : ''}
  ${layer === 'stud'  ? '.gm-btn{fill:#fff}' : ''}
</style></head><body>
  <svg class="defs">${symbols}</svg>
  <svg class="s" viewBox="0 0 400 520"><use href="#${id}"/></svg>
</body></html>`;

const b = await chromium.launch({ args: ['--no-sandbox'] });
const ctx = await b.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
const OUT = new URL('masks/', import.meta.url).pathname;
fs.mkdirSync(OUT, { recursive: true });
for (const id of IDS) {
  for (const layer of ['body', 'accent', 'face', 'seam', 'stud']) {
    const p = await ctx.newPage();
    await p.setContent(page(id, layer), { waitUntil: 'load' });
    await p.screenshot({ path: OUT + `${id}-${layer}.png`, omitBackground: true });
    await p.close();
  }
}
await b.close();
console.log(IDS.length + ' garments x 5 layers =', IDS.length * 5, 'masks');
