// Shared choices. lessons.js lists every lesson; opening one loads its own file, which fills in the rest.
const LESSONS = [];
LESSONS.push = (...all) => all.forEach(l => { const was = LESSONS.find(x => x.id === l.id); if (was) Object.assign(was, l); else LESSONS[LESSONS.length] = l; });
const LEVELS = [{ id: 'new', name: 'New to art', min: 15 }, { id: 'some', name: 'Some practice', min: 25 }, { id: 'exp', name: 'Experienced', min: 40 }];
const MATERIALS = [{ id: 'any', name: 'Anything I have' }, { id: 'lead', name: 'Just a pencil' }, { id: 'pencil', name: 'Colored pencils or pastels' }, { id: 'paint', name: 'Paint' }, { id: 'screen', name: 'Tablet or phone' }];
// Loads a script once. The version on app.js is passed along so a browser never mixes old and new files.
const script = (() => { const seen = {}; return src => seen[src] ||= new Promise((yes, no) => { const s = document.createElement('script'), v = document.querySelector('script[src*="app.js"]')?.src.split('?')[1]; s.src = v ? `${src}?${v}` : src; s.onload = yes; s.onerror = () => { delete seen[src]; s.remove(); no(); }; document.head.append(s); }); })();
// A picture comes in two sizes, and the browser picks the one that fits the screen.
const picture = (f, wide = '50vw', narrow = '250px') => { const n = f.replace(/\.\w+$/, ''), z = SIZES[f] || [1000, 1000]; return `src="${n}.webp" srcset="${n}-s.webp ${Math.min(720, z[0])}w, ${n}.webp ${z[0]}w${z[2] ? `, ${n}-big.webp ${z[2]}w` : ''}" sizes="(min-width:820px) ${wide}, ${narrow}" width="${z[0]}" height="${z[1]}" decoding="async"`; };
