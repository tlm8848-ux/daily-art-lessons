// Each lesson takes its colors from the painting and its lettering from the period.
// c: color field, t: text on it, a: paint for buttons, b: text on that paint, f: typeface, w: weight, own: the name in its own language
const THEME = {
  'impressionism': { c: '#3b6470', t: '#fffaf0', a: '#ff6b3d', b: '#1f0d06', f: 'Bodoni Moda', w: 600, i: 1 },
  'ukiyo-e': { c: '#163a63', t: '#fbf0d8', a: '#d33a22', b: '#ffffff', f: 'Shippori Mincho B1', w: 700, own: '浮世絵', lang: 'ja' },
  'pop-art': { c: '#ffd21f', t: '#17110a', a: '#d8201b', b: '#ffffff', f: 'Bangers', w: 400, k: 1.18 },
  'post-impressionism': { c: '#20418f', t: '#fffbe9', a: '#f7bd1c', b: '#1b1403', f: 'Caveat Brush', w: 400, k: 1.12 },
  'chinese-ink-landscape': { c: '#d8c69e', t: '#1c1a16', a: '#a3271b', b: '#ffffff', f: 'Noto Serif SC', w: 600, own: '山水', lang: 'zh' },
  'pointillism': { c: '#3c6a37', t: '#fdfbe6', a: '#f79a3a', b: '#211000', f: 'Rubik', w: 700 },
  'islamic-geometric-design': { c: '#0d5872', t: '#fff8e6', a: '#efb83c', b: '#1c1403', f: 'Reem Kufi', w: 600 },
  'cubism': { c: '#5f4d38', t: '#fbf3e3', a: '#e0b872', b: '#1b1207', f: 'Stardos Stencil', w: 700 },
  'art-nouveau': { c: '#4c5f36', t: '#fff6dd', a: '#eab35a', b: '#1f1403', f: 'Federo', w: 400, k: 1.08 },
  'tiffany-lamp': { c: '#2b3a55', t: '#fff6e0', a: '#e9a93a', b: '#1f1403', f: 'Limelight', w: 400 },
  'pixel-art': { c: '#37206b', t: '#ffffff', a: '#ff6a97', b: '#22051a', f: 'Pixelify Sans', w: 600 }
};
const DAY = { c: '#12383f', t: '#ffffff', a: '#ff6540', b: '#1f1009' };
{ // only the letters each title needs are fetched, so ten typefaces stay tiny
  const got = new Set();
  THEME.load = id => { const h = THEME[id]; if (!h || got.has(id)) return; got.add(id); const name = LESSONS.find(l => l.id === id).style, s = document.createElement('link'); s.rel = 'stylesheet';
    s.href = `https://fonts.googleapis.com/css2?family=${h.f.replace(/ /g, '+')}:${h.i ? 'ital,' : ''}wght@${h.i ? '1,' : ''}${h.w}&text=${encodeURIComponent([...new Set(name + (h.own || ''))].join(''))}&display=swap`; document.head.append(s); };
  THEME.vars = id => { const h = THEME[id] || DAY; return `--c:${h.c};--t:${h.t};--a:${h.a};--b:${h.b}`; };
  THEME.title = (l, tag) => { const h = THEME[l.id]; THEME.load(l.id); const long = Math.max(...l.style.split(/[ -]/).map(w => w.length)); return `<${tag} class="face" style="font-family:'${h.f}',Rethink Sans,sans-serif;font-weight:${h.w};${h.i ? 'font-style:italic;' : ''}--n:${long};--k:${(h.k || 1) * (l.style.length > 14 ? .74 : 1)}">${l.style}</${tag}>`; };
}
