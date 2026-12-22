// Gathers the app's files into www/. The lessons and pictures are the website's own, one folder up, so every lesson works with no connection.
import { cpSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { buildSync, transformSync } from 'esbuild';

process.chdir(import.meta.dirname);
const site = '..', out = 'www';
rmSync(out, { recursive: true, force: true }); mkdirSync(out);
for (const f of readdirSync(site)) if (/\.(webp|js|woff2)$/.test(f) || f === 'daybrush-logo.svg') cpSync(`${site}/${f}`, `${out}/${f}`);
buildSync({ entryPoints: ['phone.js'], outfile: `${out}/phone.js`, bundle: true, minify: true, format: 'iife', target: 'safari16' });

for (const f of readdirSync(out)) if (f.endsWith('.js')) transformSync(readFileSync(`${out}/${f}`, 'utf8'), { sourcefile: f }); // stops here if a file is broken

let page = readFileSync(`${site}/index.html`, 'utf8');
const swap = (from, to) => { if (!from.test(page)) throw new Error(`index.html changed: ${from} isn't there any more`); page = page.replace(from, to); };
swap(/<meta name="description"[\s\S]*?(?=<meta name="viewport")/, '');
swap(/(<link rel="(icon|apple-touch-icon)"[^>]*>\s*)+/, '');
swap(/<script src="app\.js[^"]*"><\/script>/, ''); // phone.js starts it, once the sketchbook has been read
swap(/(?=<script src="base\.js)/, '<script src="phone.js"></script>\n');
page = page.replace(/((?:src|href)="[\w.-]+)\?v=\d+"/g, '$1"');
// the strip behind the clock stays white when a page scrolls, and text only selects where that helps
swap(/<\/style>/, `body::before{content:"";position:fixed;z-index:7;inset:0 0 auto;height:env(safe-area-inset-top);background:#fff}
button,nav,.btn,.rail,.leaf{-webkit-user-select:none;user-select:none}img{-webkit-touch-callout:none}
.hour{display:flex;align-items:center;justify-content:space-between;gap:20px;width:100%;max-width:340px;min-height:52px}.hour input[type=time]{font:inherit;color:inherit;background:var(--wash);border:0;border-radius:0;padding:8px 14px;min-height:44px}
</style>`);
writeFileSync(`${out}/index.html`, page);

// everything the pages ask for has to be in the app
const have = new Set(readdirSync(out)), gone = [...page.matchAll(/(?:src|href)="([\w.-]+)"/g)].map(m => m[1]).filter(f => !have.has(f) && !/^(terms|privacy)\.html$/.test(f));
if (gone.length) throw new Error('missing from the app: ' + gone.join(', '));
console.log(`${have.size} files, ${Math.round([...have].reduce((n, f) => n + statSync(`${out}/${f}`).size, 0) / 1e6)} MB`);
