// Practice pads. Every mode returns nothing and wires up the controls it needs.
function startPractice(P, $, view) {
  const cv = $('#pad'), g = cv.getContext('2d'), C = P.colors, msg = t => $('#msg').textContent = t;
  const rnd = (a, b) => a + Math.random() * (b - a);
  const pos = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * 800, (e.clientY - r.top) / r.height * 800]; };
  const main = $('#act'), fill = $('#fill'); let ci = 0;
  const sw = [...view.querySelectorAll('.sw')]; sw.forEach((b, i) => b.onclick = () => { ci = i; sw.forEach((x, k) => x.setAttribute('aria-pressed', k === i)); });
  const drag = (down, move, up) => { let on = false;
    cv.onpointerdown = e => { on = true; cv.setPointerCapture(e.pointerId); down(pos(e)); };
    cv.onpointermove = e => { if (on) move(pos(e)); };
    cv.onpointerup = e => { if (on) { on = false; up && up(pos(e)); } }; cv.onpointercancel = () => { on = false; up && up(null); }; };

  if (P.mode === 'dab' || P.mode === 'flow' || P.mode === 'dot') {
    let marks = [], group = 0, last = null;
    const size = { dab: 74, flow: 34, dot: 25 }[P.mode];
    const mark = m => { if (P.mode === 'dot') { g.beginPath(); g.fillStyle = C[m[3]][1]; g.arc(m[0], m[1], 11.5, 0, 7); g.fill(); } else dab(g, m[0], m[1], m[2], P.mode === 'flow' ? 44 : 52, P.mode === 'flow' ? 13 : 24, C[m[3]][1], m[4]); };
    const draw = () => { g.clearRect(0, 0, 800, 800); marks.forEach(mark); };
    const add = (x, y, a, c = ci) => { const m = [x, y, a, c, group]; marks.push(m); mark(m); };
    const near = () => { cv.classList.remove('far'); if (P.mode !== 'flow') { main.textContent = 'Step back'; main.setAttribute('aria-pressed', false); } };
    drag(p => { near(); group++; last = p; if (P.mode !== 'flow') add(p[0], p[1], rnd(-25, -5)); },
      p => { const dx = p[0] - last[0], dy = p[1] - last[1], d = Math.hypot(dx, dy), n = Math.floor(d / size); if (!n) return;
        for (let i = 1; i <= n; i++) add(last[0] + dx * i / n, last[1] + dy * i / n, Math.atan2(dy, dx) * 57.3); last = p; });
    $('#undo').onclick = () => { const l = marks.at(-1); if (l) { marks = marks.filter(m => m[4] !== l[4]); draw(); } };
    $('#clear').onclick = () => { marks = []; draw(); near(); };
    const swirl = (cx, cy, r0, r1) => { for (let r = r0; r < r1; r += 17) for (let t = r * .02; t < r * .02 + 6.28; t += 48 / r) { const x = cx + r * Math.cos(t), y = cy + r * Math.sin(t); if (x > -20 && x < 820 && y > -20 && y < 820) add(x, y, t * 57.3 + 96, [0, 1, 2, 1][Math.floor((r / 17 + t * .8) % 4)]); } };
    if (P.mode === 'flow') {
      main.hidden = true; fill.textContent = 'Show a swirl';
      fill.onclick = () => { group++; swirl(400, 400, 20, 580); msg('Follow one ring with your eye. Nothing is moving, but the direction of the strokes carries you round.'); };
      swirl(400, 400, 20, 170);
    } else {
      fill.onclick = () => { near(); group++; const dot = P.mode === 'dot';
        if (dot) for (let y = 12; y < 800; y += 23) for (let x = 12; x < 800; x += 23) add(x + rnd(-3, 3), y + rnd(-3, 3), 0, (x / 23 + y / 23 | 0) % 2 ? 1 : 2);
        else for (let r = 0; r < 32; r++) for (let q = 0; q < 19; q++) add(q * 45 + rnd(0, 14), 8 + r * 26 + rnd(0, 8), rnd(-20, 4), Math.random() < .04 ? 2 : (q + r) % 2); };
      main.onclick = () => { const f = cv.classList.toggle('far'); main.textContent = f ? 'Come closer' : 'Step back'; main.setAttribute('aria-pressed', f);
        const n = c => marks.filter(m => m[3] === c).length > 9;
        msg(!f ? 'Up close it is separate marks again.' : P.mode === 'dot' ? (n(1) && n(2) ? 'From here the red and yellow dots join into orange. You never used orange.' : 'Colors that sit close together start to join. Try mixing two in one area.') :
          n(0) && n(1) ? 'From here the blue and yellow join into green, but it still has more life than one flat color.' : 'Add more blue and yellow, side by side, then step back again.'); };
      if (P.mode === 'dot') for (let y = 40; y < 300; y += 25) for (let x = 40; x < 640 - y; x += 25) add(x + rnd(-3, 3), y + rnd(-3, 3), 0, Math.random() < .5 ? 1 : 2);
      else for (let r = 0; r < 14; r++) for (let q = 0; q < 16 - r; q++) add(38 + q * 47 + rnd(0, 12), 38 + r * 30 + rnd(0, 8), rnd(-20, 0), (q + r) % 2);
    }
  }

  if (P.mode === 'ink') {
    const PAPER = [246, 240, 226]; let undo = [], filling = false, last, w;
    const keep = () => { undo.push(g.getImageData(0, 0, 800, 800)); if (undo.length > 12) undo.shift(); };
    const blank = () => { g.fillStyle = `rgb(${PAPER})`; g.fillRect(0, 0, 800, 800); };
    const bucket = (px, py, hex) => {
      const im = g.getImageData(0, 0, 800, 800), d = im.data, n = parseInt(hex.slice(1), 16), c = [n >> 16, n >> 8 & 255, n & 255];
      const at = (px | 0) + (py | 0) * 800, s = [d[at * 4], d[at * 4 + 1], d[at * 4 + 2]]; if (s.every((v, i) => v === c[i])) return 0;
      const ok = i => Math.abs(d[i * 4] - s[0]) + Math.abs(d[i * 4 + 1] - s[1]) + Math.abs(d[i * 4 + 2] - s[2]) < 90, seen = new Uint8Array(640000), st = [at]; let k = 0; seen[at] = 1;
      while (st.length) { const i = st.pop(), x = i % 800; d[i * 4] = c[0]; d[i * 4 + 1] = c[1]; d[i * 4 + 2] = c[2]; k++;
        for (const [j, good] of [[i - 1, x > 0], [i + 1, x < 799], [i - 800, i >= 800], [i + 800, i < 639200]]) if (good && !seen[j]) { seen[j] = 1; if (ok(j)) st.push(j); } }
      g.putImageData(im, 0, 0); return k; };
    const setMode = f => { filling = f; main.textContent = f ? 'Tool: Fill' : 'Tool: Line'; main.setAttribute('aria-pressed', f); };
    main.onclick = () => setMode(!filling);
    drag(p => { keep(); if (filling) { if (p[0] < 0 || p[1] < 0 || p[0] > 799 || p[1] > 799) return; const k = bucket(p[0], p[1], C[ci][1]); if (k > 420000) msg('The color ran everywhere. Undo, then close the gap in your line.'); else if (k) msg(P.pre === 'lamp' ? "That's one pane. Make the one beside it a little different." : 'One flat color, no shading. That is the whole trick.'); return; } last = p; w = 5; },
      p => { if (filling || !last) return; const d = Math.hypot(p[0] - last[0], p[1] - last[1]); w += (Math.max(4, 11 - d * .16) - w) * .25; g.lineCap = 'round'; g.lineWidth = w; g.strokeStyle = C[ci][1]; g.beginPath(); g.moveTo(...last); g.lineTo(...p); g.stroke(); last = p; });
    $('#undo').onclick = () => { const u = undo.pop(); if (u) g.putImageData(u, 0, 0); };
    $('#clear').onclick = () => { keep(); blank(); setMode(false); };
    const wave = () => { blank(); g.strokeStyle = C[0][1]; g.lineWidth = 7; g.lineJoin = g.lineCap = 'round';
      g.stroke(new Path2D('M0 520C60 330 180 160 380 140C500 130 600 190 640 290L606 280L612 322L570 300L566 344L528 312L512 352C480 300 420 300 390 360C350 450 420 590 560 640C650 670 740 640 800 590'));
      g.stroke(new Path2D('M130 800C190 560 240 400 390 360')); g.stroke(new Path2D('M0 700C40 640 90 610 166 690')); g.stroke(new Path2D('M560 640C540 700 520 740 530 800'));
      g.stroke(new Path2D('M520 500L590 420L612 420L690 500Z')); };
    fill.onclick = () => { keep(); wave(); bucket(700, 80, C[3][1]); bucket(300, 200, C[2][1]); bucket(270, 700, C[1][1]); bucket(60, 760, C[1][1]); bucket(660, 760, C[2][1]); setMode(true); msg('Three flat colors and some bare paper. Change any area by tapping it.'); };
    // a leaded glass panel: one flower, two leaves, and a grid of background pieces
    const panel = () => { blank(); g.strokeStyle = C[0][1]; g.lineWidth = 12; g.lineJoin = g.lineCap = 'round'; const line = d => g.stroke(new Path2D(d));
      line('M20 20H780V780H20Z'); g.beginPath(); g.arc(400, 330, 58, 0, 7); g.stroke();
      for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3 - Math.PI / 2, q = (r, t) => `${400 + r * Math.cos(a + t)} ${330 + r * Math.sin(a + t)}`; line(`M${q(58, -.5)}C${q(150, -.62)} ${q(235, -.3)} ${q(235, 0)}C${q(235, .3)} ${q(150, .62)} ${q(58, .5)}`); }
      line('M400 565C400 640 396 700 392 780'); line('M398 640C330 560 230 540 130 560C180 660 290 700 396 690'); line('M130 560C230 590 320 630 397 660');
      line('M398 640C470 560 570 540 670 560C620 660 510 700 396 690'); line('M670 560C570 590 480 630 397 660');
      line('M400 95V20M196 212L20 120M604 212L780 120M196 448L20 480M604 448L780 480M130 560L20 640M670 560L780 640'); };
    const pre = P.pre === 'lamp' ? panel : wave;
    if (P.pre === 'lamp') { $('#clear').onclick = () => { keep(); panel(); setMode(true); }; $('#clear').textContent = 'Start again'; fill.onclick = () => { keep(); panel();
      for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3 - Math.PI / 2; bucket(400 + 150 * Math.cos(a), 330 + 150 * Math.sin(a), k % 2 ? '#e56a86' : C[1][1]); }
      bucket(400, 330, C[2][1]); [[250, 575], [230, 620], [550, 575], [570, 620]].forEach((q, i) => bucket(...q, i % 2 ? '#79b65e' : C[3][1]));
      [[200, 80], [600, 80], [60, 300], [740, 300], [60, 560], [740, 560], [200, 750], [600, 750]].forEach((q, i) => bucket(...q, ['#a5d3de', '#bfe0e2', '#84bfd2', '#cfe6da'][(i * 3) % 4])); setMode(true); msg('Look at the petals: two pinks, side by side, look more like glass than one would.'); }; }
    pre(); setMode(true); if (P.pre === 'lamp') sw[1].click();
  }

  if (P.mode === 'slice') {
    const F = [[[340, 60], [460, 60], [460, 230], [340, 230], '#3a6660'], [[340, 230], [460, 230], [540, 330], [260, 330], '#457a72'], [[260, 330], [540, 330], [540, 500], [260, 500], '#3a6660'], [[285, 500], [515, 500], [515, 640], [285, 640], '#e6d8b4'], [[260, 640], [540, 640], [540, 720], [260, 720], '#2f5650'], [[260, 500], [285, 500], [285, 640], [260, 640], '#3a6660'], [[515, 500], [540, 500], [540, 640], [515, 640], '#3a6660']];
    const start = () => F.map(f => ({ p: f.slice(0, 4), c: f[4], k: Math.random() })).concat([{ p: [[0, 0], [260, 0], [260, 800], [0, 800]], c: '#b9ab8d', k: .3, bg: 1 }, { p: [[540, 0], [800, 0], [800, 800], [540, 800]], c: '#96a0a0', k: .6, bg: 1 }]);
    let S = start(), undo = [], shade = false, a = null, b = null;
    const tone = (hex, m) => { const n = parseInt(hex.slice(1), 16); return `rgb(${[n >> 16, n >> 8 & 255, n & 255].map(v => Math.min(255, v * m) | 0)})`; };
    const draw = () => { g.fillStyle = '#d9cbaa'; g.fillRect(0, 0, 800, 800);
      [...S].sort((x, y) => (y.bg || 0) - (x.bg || 0)).forEach(f => { g.beginPath(); f.p.forEach((q, i) => i ? g.lineTo(...q) : g.moveTo(...q)); g.closePath();
        if (shade) { const i = Math.floor(f.k * f.p.length), p = f.p[i], q = f.p[(i + 2) % f.p.length], G = g.createLinearGradient(...p, ...q); G.addColorStop(0, tone(f.c, .5)); G.addColorStop(1, tone(f.c, 1.35)); g.fillStyle = G; } else g.fillStyle = f.c;
        g.fill(); g.strokeStyle = '#2b241f'; g.lineWidth = shade ? 2 : 3; g.lineJoin = 'round'; g.stroke(); });
      if (a && b) { g.strokeStyle = '#ff6540'; g.lineWidth = 5; g.beginPath(); g.moveTo(...a); g.lineTo(...b); g.stroke(); } };
    const cut = (A, B) => { const nx = B[1] - A[1], ny = A[0] - B[0], L = Math.hypot(nx, ny), side = q => ((q[0] - A[0]) * nx + (q[1] - A[1]) * ny) / L, ux = -ny / L, uy = nx / L, m = rnd(9, 17), out = [];
      for (const f of S) { const s = [[], []]; f.p.forEach((q, i) => { const r = f.p[(i + 1) % f.p.length], d = side(q), e = side(r); s[d >= 0 ? 0 : 1].push(q); if (d >= 0 !== e >= 0) { const t = d / (d - e), z = [q[0] + (r[0] - q[0]) * t, q[1] + (r[1] - q[1]) * t]; s[0].push(z); s[1].push([...z]); } });
        s.forEach((p, i) => { if (p.length > 2) out.push({ ...f, p: p.map(q => i ? [q[0] + ux * m, q[1] + uy * m] : [q[0] - ux * m, q[1] - uy * m]), k: s[1 - i].length > 2 ? Math.random() : f.k }); }); }
      S = out; };
    const slice = (A, B) => { undo.push(S); cut(A, B); };
    drag(p => { a = p; b = null; }, p => { b = p; draw(); }, p => { const q = p || b; if (a && q && Math.hypot(q[0] - a[0], q[1] - a[1]) > 60) { if (S.length < 160) { slice(a, q); msg(undo.length < 4 ? 'Good. Now slice at a different angle.' : 'Can you still see a bottle? Your eye is doing the repair work.'); } else msg('That is plenty of pieces. Undo a slice or start again.'); } a = b = null; draw(); });
    main.textContent = 'Shade the planes'; main.onclick = () => { shade = !shade; main.textContent = shade ? 'Flat color' : 'Shade the planes'; main.setAttribute('aria-pressed', shade); draw(); if (shade) msg('Dark to light inside each piece makes it look folded, like stiff paper.'); };
    $('#undo').onclick = () => { if (undo.length) { S = undo.pop(); draw(); } };
    $('#clear').onclick = () => { S = start(); undo = []; draw(); }; $('#clear').textContent = 'Start again';
    fill.textContent = 'Slice it for me'; fill.onclick = () => { if (S.length > 80) S = start(); [[[0, 150], [800, 330]], [[180, 0], [560, 800]], [[0, 610], [800, 420]], [[620, 0], [250, 800]]].forEach(l => slice(...l)); shade = false; main.click(); };
    slice([0, 380], [800, 250]); undo = []; draw();
  }

  // The remaining modes redraw everything from a list of items, so undo is just "remove the last one".
  const items = []; let draw;
  const basics = d => { draw = d; $('#undo').onclick = () => { items.pop(); draw(); }; $('#clear').onclick = () => { items.length = 0; draw(); }; };
  const paper = c => { g.globalAlpha = 1; g.fillStyle = c; g.fillRect(0, 0, 800, 800); };
  const rgba = (h, a) => { const n = parseInt(h.slice(1), 16); return `rgba(${n >> 16},${n >> 8 & 255},${n & 255},${a})`; };

  if (P.mode === 'ridge') {
    let pts = [];
    const paint = it => {
      if (it.mist) { const G = g.createLinearGradient(0, it.y - 90, 0, it.y + 90); G.addColorStop(0, rgba('#ece4d1', 0)); G.addColorStop(.5, rgba('#ece4d1', .92)); G.addColorStop(1, rgba('#ece4d1', 0)); g.fillStyle = G; g.fillRect(0, it.y - 90, 800, 180); return; }
      const c = C[it.c][1], p = it.p, xs = p.map(q => q[0]), wide = Math.max(...xs) - Math.min(...xs) > 260;
      if (wide) { const top = Math.min(...p.map(q => q[1])), G = g.createLinearGradient(0, top, 0, top + 330); G.addColorStop(0, rgba(c, .95)); G.addColorStop(1, rgba(c, 0));
        const s = [...p].sort((a, b) => a[0] - b[0]); g.fillStyle = '#ece4d1'; const shape = () => { g.beginPath(); g.moveTo(s[0][0] < 130 ? -5 : s[0][0], s[0][0] < 130 ? s[0][1] : top + 330); s.forEach(q => g.lineTo(...q)); const e = s.at(-1); if (e[0] > 670) g.lineTo(805, e[1]); g.lineTo(e[0] > 670 ? 805 : e[0], top + 330); g.lineTo(s[0][0] < 130 ? -5 : s[0][0], top + 330); g.closePath(); g.fill(); };
        g.fillStyle = G; shape(); }
      g.strokeStyle = rgba(c, wide ? .8 : 1); g.lineWidth = wide ? 3 : 7; g.lineCap = g.lineJoin = 'round'; g.beginPath(); p.forEach((q, i) => i ? g.lineTo(...q) : g.moveTo(...q)); if (p.length < 2) g.lineTo(p[0][0] + 1, p[0][1]); g.stroke(); };
    basics(() => { paper('#ece4d1'); items.forEach(paint); });
    drag(p => { pts = [p]; }, p => { if (Math.hypot(p[0] - pts.at(-1)[0], p[1] - pts.at(-1)[1]) > 5) { pts.push(p); draw(); paint({ p: pts, c: ci }); } }, () => { if (pts.length) items.push({ p: pts, c: ci }); draw(); if (ci < 4 && items.length) msg('Now pick a darker ink and draw the next ridge lower down.'); });
    const range = (y, c, a) => { const k = rnd(0, 9), p = []; for (let x = 0; x <= 800; x += 10) p.push([x, y - Math.abs(Math.sin(x / 130 + k)) * a - Math.sin(x / 37 + k * 2) * 12 - Math.sin(x / 13 + k) * 4]); return { p, c }; };
    main.textContent = 'Add mist'; main.onclick = () => { const r = items.filter(i => i.p).at(-1); items.push({ mist: 1, y: r ? Math.max(...r.p.map(q => q[1])) + 40 : 400 }); draw(); msg('Mist is only bare paper color laid over the ink. Emptiness makes distance.'); };
    fill.textContent = 'Show me a range'; fill.onclick = () => { items.length = 0; items.push(range(300, 0, 130), range(400, 1, 120), range(510, 2, 110), { mist: 1, y: 560 }, range(650, 3, 90), range(780, 4, 70)); draw(); msg('Five inks, pale to dark. Only the tone changes, and the space opens up.'); };
    items.push(range(300, 0, 120)); draw();
  }

  if (P.mode === 'mirror') {
    const O = 400, rings = [80, 160, 240, 320, 392]; let tile = false, from = null, to = null;
    const snap = p => { const dx = p[0] - O, dy = p[1] - O, d = Math.hypot(dx, dy); if (d < 40) return [O, O]; const r = rings.reduce((a, b) => Math.abs(b - d) < Math.abs(a - d) ? b : a), t = Math.round(Math.atan2(dy, dx) / (Math.PI / 8)) * Math.PI / 8; return [O + r * Math.cos(t), O + r * Math.sin(t)]; };
    const lines = (list, w) => { g.lineCap = 'round'; for (const it of list) { g.strokeStyle = C[it.c][1]; g.lineWidth = w; for (let k = 0; k < 8; k++) for (const m of [1, -1]) { g.save(); g.translate(O, O); g.rotate(k * Math.PI / 4); g.scale(1, m); g.beginPath(); g.moveTo(it.a[0] - O, it.a[1] - O); g.lineTo(it.b[0] - O, it.b[1] - O); g.stroke(); g.restore(); } } };
    basics(() => { paper('#f6efdf');
      if (tile) { for (let y = 0; y < 3; y++) for (let x = 0; x < 3; x++) { g.save(); g.translate(x * 266.7, y * 266.7); g.scale(266.7 / 784, 266.7 / 784); g.translate(-8, -8); lines(items, 13); g.restore(); } return; }
      g.strokeStyle = '#cdbf9d'; g.lineWidth = 1.5; rings.forEach(r => { g.beginPath(); g.arc(O, O, r, 0, 7); g.stroke(); }); g.fillStyle = '#a8946a'; for (const r of rings) for (let k = 0; k < 16; k++) { g.beginPath(); g.arc(O + r * Math.cos(k * Math.PI / 8), O + r * Math.sin(k * Math.PI / 8), 5, 0, 7); g.fill(); }
      lines(items, 7); if (from && to) lines([{ a: from, b: to, c: ci }], 7); });
    const untile = () => { tile = false; main.textContent = 'Tile it'; main.setAttribute('aria-pressed', false); };
    drag(p => { if (tile) { untile(); draw(); return; } from = snap(p); to = null; }, p => { if (from) { to = snap(p); draw(); } }, () => { if (from && to && (from[0] !== to[0] || from[1] !== to[1])) { items.push({ a: from, b: to, c: ci }); msg('One line, repeated. Press Tile it to see what happens between the stars.'); } from = to = null; draw(); });
    main.textContent = 'Tile it'; main.onclick = () => { tile = !tile; main.textContent = tile ? 'Back to one' : 'Tile it'; main.setAttribute('aria-pressed', tile); draw(); if (tile) msg('Look at the gaps. They have become shapes you did not draw.'); };
    const pt = (r, k) => [O + rings[r] * Math.cos(k * Math.PI / 8), O + rings[r] * Math.sin(k * Math.PI / 8)];
    fill.textContent = 'Show me a star'; fill.onclick = () => { items.length = 0; untile(); items.push({ a: pt(4, 0), b: pt(4, 6), c: 0 }, { a: pt(4, 0), b: pt(4, 4), c: 1 }, { a: pt(1, 0), b: pt(2, 1), c: 2 }); draw(); };
    items.push({ a: pt(4, 0), b: pt(4, 4), c: 0 }); draw();
  }

  if (P.mode === 'whip') {
    let pts = [], mir = false;
    const smooth = p => { let q = p; for (let n = 0; n < 6; n++) q = q.map((v, i) => i && i < q.length - 1 ? [(q[i - 1][0] + v[0] * 2 + q[i + 1][0]) / 4, (q[i - 1][1] + v[1] * 2 + q[i + 1][1]) / 4] : v); return q; };
    const one = (p, c, f) => { const n = p.length - 1, A = [], B = []; p.forEach((q, i) => { const a = p[Math.max(0, i - 1)], b = p[Math.min(n, i + 1)], d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, w = 1.5 + 11 * Math.pow(Math.sin(Math.PI * Math.min(1, i / n)), .8); A.push([q[0] - (b[1] - a[1]) / d * w, q[1] + (b[0] - a[0]) / d * w]); B.unshift([q[0] + (b[1] - a[1]) / d * w, q[1] - (b[0] - a[0]) / d * w]); });
      g.fillStyle = c; g.beginPath(); [...A, ...B].forEach((q, i) => { const x = f ? 800 - q[0] : q[0]; i ? g.lineTo(x, q[1]) : g.moveTo(x, q[1]); }); g.closePath(); g.fill(); };
    const paint = it => { if (it.p.length < 3) return; one(it.p, C[it.c][1], false); if (it.m) one(it.p, C[it.c][1], true); };
    basics(() => { paper('#f7ecd2'); g.strokeStyle = '#d9c398'; g.lineWidth = 5; g.beginPath(); g.moveTo(40, 780); g.lineTo(40, 400); g.arc(400, 400, 360, Math.PI, 0); g.lineTo(760, 780); g.stroke(); items.forEach(paint); });
    drag(p => { pts = [p]; }, p => { if (Math.hypot(p[0] - pts.at(-1)[0], p[1] - pts.at(-1)[1]) > 9) { pts.push(p); draw(); paint({ p: pts, c: ci, m: mir }); } }, () => { if (pts.length > 3) { let bend = 0; items.push({ p: smooth(pts), c: ci, m: mir }); for (let i = 2; i < pts.length; i++) { const a = Math.atan2(pts[i - 1][1] - pts[i - 2][1], pts[i - 1][0] - pts[i - 2][0]), b = Math.atan2(pts[i][1] - pts[i - 1][1], pts[i][0] - pts[i - 1][0]); bend += Math.abs(Math.atan2(Math.sin(b - a), Math.cos(b - a))); } msg(bend < 1.2 ? 'Bend it more. Let it swing one way, then the other.' : 'That has some spring. Now try one that curls back at the end.'); } draw(); });
    main.textContent = 'Mirror: off'; main.onclick = () => { mir = !mir; main.textContent = `Mirror: ${mir ? 'on' : 'off'}`; main.setAttribute('aria-pressed', mir); };
    const bz = (a, b, c, d) => Array.from({ length: 41 }, (_, i) => { const t = i / 40, u = 1 - t; return [0, 1].map(k => u ** 3 * a[k] + 3 * u * u * t * b[k] + 3 * u * t * t * c[k] + t ** 3 * d[k]); });
    const main1 = { p: bz([400, 770], [250, 560], [560, 430], [400, 200]), c: 0 };
    fill.textContent = 'Show me a plant'; fill.onclick = () => { items.length = 0; items.push(main1, { p: [...bz([385, 770], [120, 760], [60, 520], [200, 500]), ...bz([200, 500], [300, 490], [300, 620], [215, 600]).slice(1)], c: 0, m: true }, { p: bz([370, 700], [180, 560], [330, 400], [170, 300]), c: 0, m: true });
      for (const [a, b, e, f] of [[[400, 205], [300, 150], [340, 60], [400, 40]], [[170, 300], [100, 250], [110, 190], [170, 160]], [[170, 300], [220, 250], [220, 200], [170, 160]]]) items.push({ p: bz(a, b, e, f), c: 2, m: true }); draw(); msg('Every line here is one of three curves, mirrored.'); };
    items.push(main1); draw();
  }

  if (P.mode === 'pop') {
    let dots = false; const K = '#1a1420', parts = ['bg', 'body', 'lid', 'band', 'star'];
    const el = (p, y, a, b, s, e, ccw) => p.ellipse(200, y, a, b, 0, s, e, ccw), shapes = {};
    { const bg = new Path2D('M0 0H400V400H0Z'), body = new Path2D('M88 80V340'), lid = new Path2D('M118 52L88 80'), band = new Path2D('M88 152'), star = new Path2D();
      el(body, 340, 112, 28, Math.PI, 0, true); body.lineTo(312, 80); body.closePath(); el(lid, 80, 112, 28, Math.PI, 0, true); lid.lineTo(282, 52); el(lid, 52, 82, 18, 0, Math.PI, true); lid.closePath();
      el(band, 152, 112, 28, Math.PI, 0, true); band.lineTo(312, 268); el(band, 268, 112, 28, 0, Math.PI, false); band.closePath();
      for (let i = 0; i < 10; i++) { const r = i % 2 ? 20 : 48; star.lineTo(200 + r * Math.sin(i * Math.PI / 5), 242 - r * Math.cos(i * Math.PI / 5)); } star.closePath(); Object.assign(shapes, { bg, body, lid, band, star }); }
    const plain = () => [0, 1, 2, 3].map(() => ({ bg: '#e4ddd0', body: '#cfc6b6', lid: '#f2ede2', band: '#f8f4ea', star: '#cfc6b6' }));
    let now = plain(), past = [];
    const show = () => { now.forEach((c, i) => { g.save(); g.translate(i % 2 * 400, (i >> 1) * 400); parts.forEach(k => { g.fillStyle = c[k]; g.fill(shapes[k]); if (k === 'bg' && dots) { g.fillStyle = 'rgba(26,20,32,.28)'; for (let y = 0; y < 21; y++) for (let x = 0; x < 21; x++) { g.beginPath(); g.arc(x * 20 + (y % 2) * 10, 10 + y * 20, 1.5 + y * .36, 0, 7); g.fill(); } } if (k !== 'bg') { g.strokeStyle = K; g.lineWidth = 7; g.lineJoin = 'round'; g.stroke(shapes[k]); } }); g.restore(); }); g.strokeStyle = K; g.lineWidth = 10; g.beginPath(); g.moveTo(400, 0); g.lineTo(400, 800); g.moveTo(0, 400); g.lineTo(800, 400); g.stroke(); };
    const keep = () => { past.push(now.map(o => ({ ...o }))); };
    cv.onpointerdown = e => { const p = pos(e), i = (p[0] >= 400 ? 1 : 0) + (p[1] >= 400 ? 2 : 0), x = p[0] % 400, y = p[1] % 400; if (!now[i]) return; g.save(); g.setTransform(1, 0, 0, 1, 0, 0); const k = [...parts].reverse().find(k => g.isPointInPath(shapes[k], x, y)); g.restore(); if (!k) return; keep(); now[i][k] = C[ci][1]; show(); const used = new Set(Object.values(now[i])); if (used.size === 1) msg('It vanished. Change one part to bring it back.'); else if (past.length === 6) msg('Try putting the same color next to something different. It will not look the same.'); };
    $('#undo').onclick = () => { if (past.length) { now = past.pop(); show(); } }; $('#clear').onclick = () => { keep(); now = plain(); show(); };
    main.textContent = 'Add dots'; main.onclick = () => { dots = !dots; main.textContent = dots ? 'Remove dots' : 'Add dots'; main.setAttribute('aria-pressed', dots); show(); if (dots) msg('One dark ink, many sizes of dot. That is how comics were shaded.'); };
    fill.textContent = 'Surprise me'; fill.onclick = () => { keep(); now = now.map(() => { const c = C.map(x => x[1]).sort(() => Math.random() - .5); return { bg: c[0], body: c[1], lid: c[2], band: c[3], star: c[4] }; }); show(); };
    Object.assign(now[0], { bg: C[1][1], body: C[0][1], band: C[5][1], star: C[3][1] }); show();
  }

  if (P.mode === 'pixel') {
    const N = 16, Q = 50, HALF = ['........', '...000..', '..01110.', '.0133110', '01331111', '01311111', '01111111', '01111111', '.0111111', '..011111', '...01111', '....0111', '.....011', '......01', '.......0', '........'];
    let px, past = [], tool = 0, small = false;
    const blank = () => Array.from({ length: N }, () => Array(N).fill(-1)), half = () => HALF.map(r => [...r].map(c => c === '.' ? -1 : +c).concat(Array(8).fill(-1)));
    const show = () => { g.clearRect(0, 0, 800, 800); g.fillStyle = '#eef0f4'; g.fillRect(0, 0, 800, 800); px.forEach((r, y) => r.forEach((c, x) => { if (c >= 0) { g.fillStyle = C[c][1]; g.fillRect(x * Q, y * Q, Q, Q); } })); if (!small) { g.strokeStyle = 'rgba(29,27,51,.13)'; g.lineWidth = 1.5; g.beginPath(); for (let i = 0; i <= N; i++) { g.moveTo(i * Q, 0); g.lineTo(i * Q, 800); g.moveTo(0, i * Q); g.lineTo(800, i * Q); } g.stroke(); } };
    const keep = () => { past.push(px.map(r => [...r])); if (past.length > 60) past.shift(); };
    const put = p => { const x = Math.floor(p[0] / Q), y = Math.floor(p[1] / Q); if (px[y] && x >= 0 && x < N) { px[y][x] = tool; show(); } };
    const big = () => { small = false; cv.classList.remove('tiny'); main.textContent = 'Shrink it'; main.setAttribute('aria-pressed', false); };
    drag(p => { if (small) { big(); show(); return; } keep(); const x = Math.floor(p[0] / Q), y = Math.floor(p[1] / Q); tool = px[y]?.[x] === ci ? -1 : ci; put(p); }, p => { if (!small) put(p); }, () => { if (px.every(r => r.slice(0, 8).every((c, i) => (c >= 0) === (r[15 - i] >= 0))) && px.some(r => r.some(c => c >= 0))) msg('Both sides match. Now add a shadow or a square of shine.'); });
    $('#undo').onclick = () => { if (past.length) { px = past.pop(); show(); } }; $('#clear').onclick = () => { keep(); px = blank(); show(); };
    main.textContent = 'Shrink it'; main.onclick = () => { if (small) big(); else { small = true; cv.classList.add('tiny'); main.textContent = 'Make it big'; main.setAttribute('aria-pressed', true); msg('This is how it would look in a game. If you can still read it, the shape is good.'); } show(); };
    fill.textContent = 'Finish it for me'; fill.onclick = () => { keep(); big(); px = half().map((r, y) => r.map((c, x) => { if (x < 8) return c; const m = r[15 - x]; if (m < 1) return m; const s = (x - 6) * .8 + (y - 5); return s > 8 || (s > 6.6 && (x + y) % 2) ? 2 : 1; })); show(); msg('The shadow side uses a darker red, with a checked edge where the two meet.'); };
    px = half(); show();
  }
}
