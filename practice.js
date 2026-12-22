// Practice pads. Every mode returns nothing and wires up the controls it needs.
function startPractice(P, $, view) {
  const cv = $('#pad'), g = cv.getContext('2d', { willReadFrequently: P.mode === 'ink' }), C = P.colors, msg = t => $('#msg').textContent = t;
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
    const bucket = (px, py, hex, im = g.getImageData(0, 0, 800, 800), last = true) => {
      const d = im.data, n = parseInt(hex.slice(1), 16), R = n >> 16, G = n >> 8 & 255, B = n & 255, at = (px | 0) + (py | 0) * 800, s0 = d[at * 4], s1 = d[at * 4 + 1], s2 = d[at * 4 + 2];
      if (s0 === R && s1 === G && s2 === B) return 0;
      const seen = new Uint8Array(640000), st = [at], near = i => Math.abs(d[i * 4] - s0) + Math.abs(d[i * 4 + 1] - s1) + Math.abs(d[i * 4 + 2] - s2) < 90; let k = 0;
      const put = i => { seen[i] = 1; const o = i * 4; d[o] = R; d[o + 1] = G; d[o + 2] = B; k++; };
      while (st.length) { let i = st.pop(); if (seen[i]) continue; const row = i - i % 800, end = row + 799; while (i > row && !seen[i - 1] && near(i - 1)) i--;
        let up = false, down = false;
        for (; i <= end && !seen[i] && near(i); i++) { put(i);
          if (row) { const j = i - 800, ok = !seen[j] && near(j); if (ok && !up) st.push(j); if (!ok && !seen[j]) put(j); up = ok; }
          if (row < 639200) { const j = i + 800, ok = !seen[j] && near(j); if (ok && !down) st.push(j); if (!ok && !seen[j]) put(j); down = ok; } } }
      if (last) g.putImageData(im, 0, 0); return k; };
    const setMode = f => { filling = f; main.textContent = f ? 'Tool: Fill' : 'Tool: Line'; main.setAttribute('aria-pressed', f); };
    main.onclick = () => setMode(!filling);
    drag(p => { keep(); if (filling) { if (p[0] < 0 || p[1] < 0 || p[0] > 799 || p[1] > 799) return; const k = bucket(p[0], p[1], C[ci][1]); if (k > 420000) msg('The color ran everywhere. Undo, then close the gap in your line.'); else if (k) msg(now.tap); return; } last = p; w = 5; },
      p => { if (filling || !last) return; const d = Math.hypot(p[0] - last[0], p[1] - last[1]); w += (Math.max(4, 11 - d * .16) - w) * .25; g.lineCap = 'round'; g.lineWidth = w; g.strokeStyle = C[ci][1]; g.beginPath(); g.moveTo(...last); g.lineTo(...p); g.stroke(); last = p; });
    $('#undo').onclick = () => { const u = undo.pop(); if (u) g.putImageData(u, 0, 0); };
    $('#clear').onclick = () => { keep(); blank(); setMode(false); };
    const wave = () => { blank(); g.strokeStyle = C[0][1]; g.lineWidth = 7; g.lineJoin = g.lineCap = 'round';
      g.stroke(new Path2D('M0 520C60 330 180 160 380 140C500 130 600 190 640 290L606 280L612 322L570 300L566 344L528 312L512 352C480 300 420 300 390 360C350 450 420 590 560 640C650 670 740 640 800 590'));
      g.stroke(new Path2D('M130 800C190 560 240 400 390 360')); g.stroke(new Path2D('M0 700C40 640 90 610 166 690')); g.stroke(new Path2D('M560 640C540 700 520 740 530 800'));
      g.stroke(new Path2D('M520 500L590 420L612 420L690 500Z')); };
    // a leaded glass panel: one flower, two leaves, and a grid of background pieces
    const panel = () => { blank(); g.strokeStyle = C[0][1]; g.lineWidth = 12; g.lineJoin = g.lineCap = 'round'; const line = d => g.stroke(new Path2D(d));
      line('M20 20H780V780H20Z'); g.beginPath(); g.arc(400, 330, 58, 0, 7); g.stroke();
      for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3 - Math.PI / 2, q = (r, t) => `${400 + r * Math.cos(a + t)} ${330 + r * Math.sin(a + t)}`; line(`M${q(58, -.5)}C${q(150, -.62)} ${q(235, -.3)} ${q(235, 0)}C${q(235, .3)} ${q(150, .62)} ${q(58, .5)}`); }
      line('M400 565C400 640 396 700 392 780'); line('M398 640C330 560 230 540 130 560C180 660 290 700 396 690'); line('M130 560C230 590 320 630 397 660');
      line('M398 640C470 560 570 540 670 560C620 660 510 700 396 690'); line('M670 560C570 590 480 630 397 660');
      line('M400 95V20M196 212L20 120M604 212L780 120M196 448L20 480M604 448L780 480M130 560L20 640M670 560L780 640'); };
    const line = (d, w = 6) => { g.strokeStyle = C[0][1]; g.lineWidth = w; g.lineJoin = g.lineCap = 'round'; g.stroke(new Path2D(d)); }, over = (d, w) => { g.fillStyle = `rgb(${PAPER})`; g.fill(new Path2D(d)); line(d, w); };
    const round = (x, y, r) => `M${x - r} ${y}A${r} ${r} 0 1 1 ${x + r} ${y}A${r} ${r} 0 1 1 ${x - r} ${y}Z`;
    // a framed letter D with a flower and two leaves inside it
    const letter = () => { blank(); line('M30 30H770V770H30ZM80 80H720V720H80Z'); line('M190 150H300C660 130 660 670 300 650H190ZM300 240C540 230 540 570 300 560Z', 7);
      line(round(385, 400, 45)); line('M385 355C335 320 335 285 372 268C405 290 410 320 385 355ZM385 445C335 480 335 515 372 532C405 510 410 480 385 445Z'); line('M600 120C660 115 700 150 700 210C645 215 610 180 600 120ZM600 680C660 685 700 650 700 590C645 585 610 620 600 680Z'); };
    // hills, a tree, a house and a sun
    const hills = () => { blank(); line('M0 420C150 300 300 300 430 400C560 330 700 330 800 400M0 560C200 440 420 470 800 600M0 700C300 590 560 640 800 720'); over(round(610, 180, 82)); over('M172 650V460H200V650Z'); over(round(186, 385, 95)); over('M525 560V450H660V590Z'); over('M500 452L592 368L685 452Z'); };
    // two sets of rings, cut into quarters
    const RINGS = [[290, 300, [70, 140, 210, 270]], [580, 570, [60, 120, 185]]];
    const discs = () => { blank(); for (const [x, y, R] of RINGS) { [...R].reverse().forEach(r => over(round(x, y, r))); const r = R.at(-1); line(`M${x - r} ${y}H${x + r}M${x} ${y - r}V${y + r}`); } };
    // rays behind a stepped tower
    const RAYS = 18, burst = () => { blank(); let d = ''; for (let i = 0; i <= RAYS; i++) { const a = Math.PI * i / RAYS; d += `M400 640L${400 - 1100 * Math.cos(a)} ${640 - 1100 * Math.sin(a)}`; } line(d, 5); g.fillStyle = `rgb(${PAPER})`; g.fillRect(0, 640, 800, 160); line('M0 640H800M0 780L50 690L100 780L150 690L200 780L250 690L300 780L350 690L400 780L450 690L500 780L550 690L600 780L650 690L700 780L750 690L800 780');
      over('M300 640V430H500V640Z'); over('M330 430V290H470V430Z'); over('M360 290C360 170 440 170 440 290Z'); over('M392 200L400 60L408 200Z'); };
    // a figure in a long robe, with a halo and wings, split into patches
    const wall = () => { blank(); line('M30 30H770V770H30Z'); over('M300 320C200 330 150 460 170 640C220 600 270 520 300 440ZM500 320C600 330 650 460 630 640C580 600 530 520 500 440Z'); over(round(400, 190, 125)); over('M300 300C330 270 470 270 500 300L510 430L575 770H225L290 430Z'); over('M345 200C345 110 455 110 455 200C455 250 430 280 400 280C370 280 345 250 345 200Z');
      line('M290 430H510M400 282V360M310 430L300 770M365 430L370 770M435 430L430 770M490 430L500 770'); over('M365 360H435V410H365Z'); };
    // a cross-eyed tiger, seen from the front
    const tiger = () => { blank(); line('M30 30H770V770H30Z'); over(round(195, 175, 72)); over(round(605, 175, 72)); over(round(195, 180, 34), 5); over(round(605, 180, 34), 5); over('M400 120C190 120 90 270 105 430C120 610 260 720 400 720C540 720 680 610 695 430C710 270 610 120 400 120Z');
      over('M400 440C300 430 235 500 260 570C285 640 350 650 400 650C450 650 515 640 540 570C565 500 500 430 400 440Z'); over(round(270, 365, 74)); over(round(530, 365, 74)); g.fillStyle = C[0][1]; for (const x of [292, 508]) { g.beginPath(); g.arc(x, 372, 24, 0, 7); g.fill(); }
      g.fill(new Path2D('M352 455C370 440 430 440 448 455C440 490 415 500 400 505C385 500 360 490 352 455Z')); line('M400 505V545'); over('M300 545C340 580 460 580 500 545C500 640 440 690 400 690C360 690 300 640 300 545Z');
      g.fillStyle = C[0][1]; for (const d of ['M385 125C375 170 380 205 400 235C420 205 425 170 415 125Z', 'M300 145C315 185 335 205 360 220C350 185 340 160 330 135Z', 'M500 145C485 185 465 205 440 220C450 185 460 160 470 135Z', 'M112 360C140 355 160 365 180 385C155 395 130 392 106 400Z', 'M688 360C660 355 640 365 620 385C645 395 670 392 694 400Z', 'M118 490C150 475 180 480 205 500C175 512 150 520 128 530Z', 'M682 490C650 475 620 480 595 500C625 512 650 520 672 530Z', 'M165 600C190 575 215 570 240 580C220 600 205 620 192 640Z', 'M635 600C610 575 585 570 560 580C580 600 595 620 608 640Z']) g.fill(new Path2D(d)); };
    const pinks = Array.from({ length: 6 }, (_, k) => { const a = k * Math.PI / 3 - Math.PI / 2; return [400 + 150 * Math.cos(a), 330 + 150 * Math.sin(a), k % 2 ? '#e56a86' : 1]; });
    // each picture: how to draw it, where "Fill it for me" puts color, and what to say
    const SET = {
      wave: { draw: wave, fills: [[700, 80, 3], [300, 200, 2], [270, 700, 1], [60, 760, 1], [660, 760, 2]], tap: 'One flat color, no shading. That is the whole trick.', done: 'Three flat colors and some bare paper. Change any area by tapping it.' },
      lamp: { draw: panel, fills: [...pinks, [400, 330, 2], [250, 575, 3], [230, 620, '#79b65e'], [550, 575, 3], [570, 620, '#79b65e'], ...[[200, 80], [600, 80], [60, 300], [740, 300], [60, 560], [740, 560], [200, 750], [600, 750]].map((q, i) => [...q, ['#a5d3de', '#bfe0e2', '#84bfd2', '#cfe6da'][(i * 3) % 4]])], tap: "That's one pane. Make the one beside it a little different.", done: 'Look at the petals: two pinks, side by side, look more like glass than one would.' },
      letter: { draw: letter, fills: [[120, 120, 1], [240, 400, 2], [55, 400, 2], [315, 400, 3], [385, 400, 1], [372, 300, 4], [372, 500, 4], [660, 160, 3], [660, 640, 3]], tap: 'Flat color, right up to the line. The ink edge will tidy it.', done: 'Gold behind, blue in front, red inside. Medieval artists used the same few colors again and again.' },
      hills: { draw: hills, fills: [[300, 100, 3], [610, 180, 2], [30, 440, 5], [420, 445, 5], [750, 450, 5], [30, 610, 1], [400, 560, 1], [400, 750, 0], [186, 385, 0], [186, 600, 3], [590, 520, 2], [592, 420, 4]], tap: 'Does it feel right? That matters more than whether it looks right.', done: 'A red sky and a blue tree, and you can still tell what everything is.' },
      discs: { draw: discs, fills: RINGS.flatMap(([x, y, R], c) => R.flatMap((r, i) => [0, 1, 2, 3].map(q => { const m = (r + (R[i - 1] || 0)) / 2, a = Math.PI / 4 + q * Math.PI / 2; return [x + m * Math.cos(a), y + m * Math.sin(a), [[1, 2], [5, 4], [3, 0], [2, 1]][(i + c) % 4][q % 2]]; }))).filter(([x, y], i) => i > 15 || Math.hypot(x - 580, y - 570) > 192), tap: 'Now color the piece next to it, and watch this one change.', done: 'Look where red meets green. The edge seems to buzz, though both colors are flat.' },
      sunburst: { draw: burst, fills: [...Array.from({ length: RAYS }, (_, i) => { const a = Math.PI * (i + .5) / RAYS, r = Math.abs(Math.cos(a)) < .3 ? 590 : 380; return [400 - r * Math.cos(a), 640 - r * Math.sin(a), i % 2 ? 2 : 1]; }), [400, 540, 3], [400, 360, 3], [400, 270, 1], [400, 150, 1], ...Array.from({ length: 9 }, (_, i) => [i * 100 - (i === 8 ? 8 : -8), 700, 0]), ...Array.from({ length: 8 }, (_, i) => [50 + i * 100, 760, 5])], tap: 'Now find its twin on the other side and fill that too.', done: 'Two colors, taking turns, and the whole sky moves.' },
      fresco: { draw: wall, fills: [[120, 120, 4], [680, 120, 4], [90, 600, 4], [720, 600, 4], [400, 105, 3], [400, 190, 1], [330, 335, 1], [470, 335, 2], ...[275, 340, 400, 460, 525].map((x, i) => [x, 640, i % 2 ? 2 : 1]), [230, 470, 0], [575, 470, 0], [400, 385, 3]], tap: 'That patch is dry now. On to the next one.', done: 'Pale, gray, pale, gray. Those stripes are all it takes to make the robe look round.' },
      tiger: { draw: tiger, fills: [[90, 90, 5], [230, 210, 1], [570, 210, 1], [400, 250, 1], [300, 530, 2], [235, 365, 3], [565, 365, 3], [400, 640, 4]], tap: 'Good. Folk painters used a few strong colors and kept them flat.', done: 'Big eyes, a wonky smile and thick stripes. Now add whiskers with the Line tool.' }
    }, now = SET[P.pre] || SET.wave;
    if (now !== SET.wave) { $('#clear').textContent = 'Start again'; $('#clear').onclick = () => { keep(); now.draw(); setMode(true); }; }
    fill.onclick = () => { keep(); now.draw(); const im = g.getImageData(0, 0, 800, 800); now.fills.forEach(([x, y, c]) => bucket(x, y, C[c]?.[1] || c, im, false)); g.putImageData(im, 0, 0); setMode(true); msg(now.done); };
    now.draw(); setMode(true); if (now !== SET.wave) sw[1].click();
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

  if (P.mode === 'bar') {
    const W = [['thick', 120], ['medium', 46], ['thin', 9]]; let w = 0, a = null, b = null;
    const ends = it => { const dx = it.b[0] - it.a[0], dy = it.b[1] - it.a[1], d = Math.hypot(dx, dy); return d > it.w * .4 ? [it.a, it.b] : [[it.a[0] - it.w / 2, it.a[1]], [it.a[0] + it.w / 2, it.a[1]]]; };
    const paint = it => { const [p, q] = ends(it); g.lineCap = 'butt'; g.lineWidth = it.w; g.strokeStyle = C[it.c][1]; g.beginPath(); g.moveTo(...p); g.lineTo(...q); g.stroke(); };
    basics(() => { paper('#f3f0e6'); items.forEach(paint); });
    // bigger, darker and farther from the middle all count for more
    const weigh = () => { let x = 0, y = 0; for (const it of items) { const [p, q] = ends(it), m = it.w * Math.hypot(p[0] - q[0], p[1] - q[1]) * [1, .8, .5, .85][it.c]; x += m * ((p[0] + q[0]) / 2 - 400); y += m * ((p[1] + q[1]) / 2 - 400); } x /= 2.6e6; y /= 2.6e6; const h = Math.abs(x) > Math.abs(y);
      msg(items.length < 2 ? P.start : Math.hypot(x, y) < 1 ? 'That feels steady. Nothing is about to tip over.' : h ? `It leans to the ${x < 0 ? 'left' : 'right'}. Try something far out on the other side.` : `It's heavy at the ${y < 0 ? 'top' : 'bottom'}. Try something at the other end.`); };
    drag(p => { a = p; b = p; }, p => { b = p; draw(); paint({ a, b, w: W[w][1], c: ci }); }, () => { if (a) { items.push({ a, b, w: W[w][1], c: ci }); draw(); weigh(); } a = null; });
    const label = () => main.textContent = `Bar: ${W[w][0]}`; label(); main.onclick = () => { w = (w + 1) % 3; label(); };
    const first = { a: [190, 400], b: [330, 270], w: 170, c: 0 };
    fill.textContent = 'Show me one'; fill.onclick = () => { items.length = 0; items.push({ a: [230, 440], b: [400, 330], w: 190, c: 0 }, { a: [500, 520], b: [590, 462], w: 100, c: 0 }, { a: [190, 220], b: [380, 97], w: 60, c: 2 }, { a: [560, 250], b: [615, 215], w: 62, c: 2 }, { a: [640, 380], b: [740, 315], w: 20, c: 3 }, { a: [90, 640], b: [230, 550], w: 22, c: 3 }, { a: [260, 700], b: [480, 558], w: 14, c: 1 }, { a: [120, 760], b: [690, 60], w: 4, c: 1 }); draw(); msg('Everything leans the same way except one thin red line. Cover it with your finger and see what you lose.'); };
    items.push(first); draw();
  }

  if (P.mode === 'tile') {
    let last = null, group = 0; const S0 = 30, tint = (hex, j) => { const n = parseInt(hex.slice(1), 16), v = 1 + j * .2; return `rgb(${[n >> 16, n >> 8 & 255, n & 255].map(q => Math.min(255, q * v) | 0)})`; };
    const paint = t => { g.save(); g.translate(t.x, t.y); g.rotate(t.a); g.fillStyle = tint(C[t.c][1], t.j); g.fillRect(-13, -13, 26, 26); g.restore(); };
    basics(() => { paper('#d3c9b5'); items.forEach(paint); });
    const add = (x, y, a, c = ci) => { const t = { x, y, a: a + rnd(-.06, .06), c, j: rnd(-1, 1), n: group }; items.push(t); paint(t); };
    const near = () => { cv.classList.remove('far'); main.textContent = 'Step back'; main.setAttribute('aria-pressed', false); };
    drag(p => { near(); group++; last = p; }, p => { let dx = p[0] - last[0], dy = p[1] - last[1], d = Math.hypot(dx, dy); while (d >= S0) { last = [last[0] + dx / d * S0, last[1] + dy / d * S0]; add(last[0], last[1], Math.atan2(dy, dx)); dx = p[0] - last[0]; dy = p[1] - last[1]; d = Math.hypot(dx, dy); } }, () => { if (items.length > 60) msg('Now step back and see if the rows join up.'); });
    $('#undo').onclick = () => { const n = items.at(-1)?.n; while (items.length && items.at(-1).n === n) items.pop(); draw(); };
    const ring = (r, c) => { const n = Math.floor(6.283 * r / S0); for (let i = 0; i < n; i++) { const t = i / n * 6.283; add(400 + r * Math.cos(t), 400 + r * Math.sin(t), t, typeof c === 'function' ? c(t) : c); } };
    main.onclick = () => { const f = cv.classList.toggle('far'); main.textContent = f ? 'Come closer' : 'Step back'; main.setAttribute('aria-pressed', f); msg(f ? 'The gaps are gone. This is how it looks from the floor of a church.' : 'Up close it is separate pieces again.'); };
    fill.onclick = () => { near(); group++; items.length = 0; draw(); add(400, 400, 0, 4); ring(31, 4); ring(63, 1); for (let r = 95; r < 250; r += 31) ring(r, t => Math.cos(t * 8) > (r - 150) / 110 ? (r > 180 ? 3 : 4) : 0); for (let r = 250; r < 570; r += 31) ring(r, r < 300 ? 2 : 0); draw(); msg('Every row bends around the middle. That is what makes the gold look like light coming off it.'); };
    ring(63, 0); ring(95, 0); draw();
  }

  // one lamp, a pear, a ball and a box: every dot of the picture is worked out from where the lamp is
  if (P.mode === 'light') {
    const N = 200, TB = 138, small = document.createElement('canvas'), q = small.getContext('2d'); small.width = small.height = N; const im = q.createImageData(N, N), d = im.data;
    const wide = y => y < 58 || y > 152 ? 0 : y < 66 ? 5 + (y - 58) * .9 : y < 95 ? 12 + (y - 66) * .32 : y < 128 ? 21.5 + 10 * Math.sin((y - 95) / 33 * 1.57) : 31.5 * Math.sqrt(Math.max(0, 1 - ((y - 128) / 24.5) ** 2));
    // for every point: which thing it is, how deep it sits, and which way it faces
    const MAP = []; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { let o = y > TB ? { c: [150, 98, 60], z: (y - TB) * 1.6 - 20, n: [0, -1, .12] } : { c: [92, 78, 66], z: -45, n: [0, 0, 1] };
      const r = wide(y), u = (x - 118) / (r || 1); if (r && Math.abs(u) < 1) { const k = (wide(y + 1) - wide(y - 1)) / 2, z = Math.sqrt(1 - u * u), L = Math.hypot(1, k * .9); o = { c: [205, 172, 74], z: z * r, n: [u / L, -k * .9 / L, z / L], s: 1 }; }
      const bx = (x - 58) / 19, by = (y - 137) / 19, b2 = bx * bx + by * by; if (b2 < 1) { const z = Math.sqrt(1 - b2); o = { c: [176, 62, 46], z: 14 + z * 19, n: [bx, by, z], s: 1 }; } MAP.push(o); }
    let at = [.18, .3], soft = false, past = [];
    const show = () => { const lx = at[0] * N, ly = at[1] * N, lz = 46, hex = parseInt(C[ci][1].slice(1), 16), tint = [hex >> 16, hex >> 8 & 255, hex & 255], amb = soft ? .3 : .05;
      // soft round shadows on the table, stretched away from the lamp
      const cast = [[118, 150, 30], [58, 154, 18]].map(([x, y, r]) => { const h = Math.max(.25, (y - ly) / 90), dx = (x - lx) / h * .42; return [x + dx, y + 2, r + Math.abs(dx) * .62, r * .34, ly < y - 6 ? 1 : .4]; });
      for (let i = 0; i < MAP.length; i++) { const o = MAP[i], x = i % N, y = i / N | 0, vx = lx - x, vy = ly - y, vz = lz - o.z, D = Math.hypot(vx, vy, vz), dot = Math.max(0, (o.n[0] * vx + o.n[1] * vy + o.n[2] * vz) / D); let l = dot * 2.1 / (1 + (D / 74) ** 2);
        if (!o.s && y > TB) for (const [cx, cy, a, b, w] of cast) l *= 1 - .88 * w * Math.exp(-((((x - cx) / a) ** 2 + ((y - cy) / b) ** 2) ** 2)); if (o.s && dot > .965) l += (dot - .965) * 16; l = l * (soft ? .75 : 1) + amb;
        const gl = Math.max(0, 1 - Math.hypot(x - lx, y - ly) / 9); for (let k = 0; k < 3; k++) d[i * 4 + k] = Math.min(255, o.c[k] * l * tint[k] / 255 + gl * tint[k] * 1.3); d[i * 4 + 3] = 255; }
      q.putImageData(im, 0, 0); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.drawImage(small, 0, 0, 800, 800); };
    let due = false; const soon = () => { if (due) return; due = true; requestAnimationFrame(() => { due = false; show(); }); };
    const talk = () => { const [x, y] = at; msg(y < .2 && x > .4 && x < .75 ? 'From straight above, the shadows shrink and faces would look tired. Films use this for villains.' : y > .6 ? 'From below, everything looks a bit spooky. We are used to light from the sky.' : x > .5 && x < .68 && y > .3 ? 'The light is in front of the pear now, so it looks flat. Move it to one side.' : 'From the side, light and shadow split the pear in two. That is what makes it look round.'); };
    const go = p => { at = [Math.max(.02, Math.min(.98, p[0] / 800)), Math.max(.02, Math.min(.95, p[1] / 800))]; soon(); };
    drag(p => { past.push(at); go(p); }, go, talk); sw.forEach((b, i) => b.addEventListener('click', soon));
    $('#undo').onclick = () => { if (past.length) { at = past.pop(); soon(); } }; $('#clear').textContent = 'Start again'; $('#clear').onclick = () => { past.push(at); at = [.18, .3]; soon(); };
    main.textContent = 'Room light: off'; main.onclick = () => { soft = !soft; main.textContent = `Room light: ${soft ? 'on' : 'off'}`; main.setAttribute('aria-pressed', soft); soon(); msg(soft ? 'Now you can see everything, and nothing stands out.' : 'Back in the dark, the light chooses what matters.'); };
    fill.textContent = 'Show me one'; fill.onclick = () => { past.push(at); at = [.12, .42]; soon(); msg('Low and to the left, like the candle in the demo. Half of each shape is gone, and you still know what they are.'); };
    show();
  }

  // leaves on light-sensitive paper: lay them down, then let the sun turn the paper blue
  if (P.mode === 'sun') {
    let sun = 0, raf = 0, a = null, b = null; const mix = (p, r, t) => p.map((v, i) => Math.round(v + (r[i] - v) * t));
    const leaf = (it, c) => { const [x, y] = it.a, dx = it.b[0] - x, dy = it.b[1] - y, l = Math.hypot(dx, dy); if (l < 20) return; g.save(); g.translate(x, y); g.rotate(Math.atan2(dy, dx)); g.fillStyle = g.strokeStyle = c; g.lineCap = 'round'; g.lineWidth = Math.max(3, l / 90); g.beginPath(); g.moveTo(-l * .08, 0); g.lineTo(l * .97, 0); g.stroke();
      const one = (u, ang, len, w) => { g.save(); g.translate(u, 0); g.rotate(ang); g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(len * .4, -w, len, 0); g.quadraticCurveTo(len * .4, w, 0, 0); g.fill(); g.restore(); };
      if (l > 260) { const n = Math.round(l / 17); for (let i = 1; i <= n; i++) { const t = i / (n + .5), s = l * .27 * Math.sin(Math.PI * Math.min(1, .24 + t * .76)) ** .8 + 6; one(t * l, 1.12 - t * .3, s, 11); one(t * l, -1.12 + t * .3, s, 11); } }
      else one(l * .04, 0, l * .96, l * .34); g.restore(); };
    basics(() => { paper(`rgb(${mix([208, 210, 152], [28, 88, 152], sun)})`); const c = `rgb(${mix([88, 96, 52], [236, 244, 240], sun)})`; items.forEach(it => leaf(it, c)); });
    const rise = to => { cancelAnimationFrame(raf); const from = sun, t0 = performance.now(); const f = t => { const k = Math.min(1, (t - t0) / 1400); sun = from + (to - from) * k; draw(); if (k < 1) raf = requestAnimationFrame(f); }; raf = requestAnimationFrame(f); main.textContent = to ? 'Take a new sheet' : 'Put it in the sun'; main.setAttribute('aria-pressed', !!to); };
    drag(p => { if (sun) return; a = b = p; }, p => { if (!a) return; b = p; draw(); leaf({ a, b }, 'rgb(88,96,52)'); }, () => { if (sun) return msg('This one is finished. Take a new sheet to make another.'); if (a && Math.hypot(b[0] - a[0], b[1] - a[1]) > 20) items.push({ a, b }); a = null; draw(); if (items.length > 2) msg('Ready? Put it in the sun.'); });
    main.textContent = 'Put it in the sun'; main.onclick = () => { if (sun) { cancelAnimationFrame(raf); sun = 0; items.length = 0; draw(); main.textContent = 'Put it in the sun'; main.setAttribute('aria-pressed', false); } else { rise(1); msg('Blue where the light landed, white where the leaves were in the way.'); } };
    const clear = $('#clear').onclick; $('#clear').onclick = () => { if (sun) main.click(); else clear(); };
    fill.textContent = 'Show me one'; fill.onclick = () => { cancelAnimationFrame(raf); sun = 0; items.length = 0; items.push({ a: [360, 760], b: [250, 60] }, { a: [400, 760], b: [680, 250] }, { a: [330, 740], b: [60, 430] }, { a: [520, 700], b: [660, 590] }, { a: [560, 740], b: [730, 710] }); draw(); rise(1); msg('Blue where the light landed, white where the leaves were in the way.'); };
    items.push({ a: [420, 740], b: [300, 180] }); draw();
  }

  // a black-figure pot: scratch through the black to the clay underneath
  if (P.mode === 'scratch') {
    const SHAPE = new Path2D('M95 430C105 405 130 395 165 380C190 330 240 285 320 262C330 220 350 180 410 150C405 200 420 235 445 262C530 280 600 320 640 370C670 330 710 310 750 312C725 350 722 395 745 440C700 440 665 420 645 405C600 425 540 432 480 440C500 480 505 520 495 565C450 545 410 500 395 452C330 465 260 470 200 460C160 462 120 452 95 430Z'), clay = '#d9803a'; let pts = null;
    const cut = it => { g.save(); g.clip(SHAPE); g.strokeStyle = it.c ? C[it.c][1] : '#efa765'; g.lineWidth = it.c ? 26 : 6; g.lineCap = g.lineJoin = 'round'; g.beginPath(); it.p.forEach((q, i) => i ? g.lineTo(...q) : g.moveTo(...q)); if (it.p.length < 2) g.lineTo(it.p[0][0] + .1, it.p[0][1]); g.stroke(); g.restore(); };
    basics(() => { paper(clay); g.strokeStyle = '#17120f'; g.lineWidth = 10; g.beginPath(); g.arc(400, 400, 372, 0, 7); g.stroke(); g.fillStyle = '#17120f'; g.fill(SHAPE); items.forEach(cut); });
    drag(p => { pts = { p: [p], c: ci }; }, p => { if (!pts) return; pts.p.push(p); draw(); cut(pts); }, () => { if (pts) { items.push(pts); draw(); if (items.length === 3) msg('Every line shows the clay again. Keep them thin and few.'); if (pts.c) msg('White and red went on top, in small amounts.'); } pts = null; });
    main.hidden = true; fill.textContent = 'Show me one';
    const L = d => { const e = document.createElementNS('http://www.w3.org/2000/svg', 'path'); e.setAttribute('d', d); const n = e.getTotalLength(), k = Math.ceil(n / 8); return Array.from({ length: k + 1 }, (_, i) => { const q = e.getPointAtLength(n * i / k); return [q.x, q.y]; }); };
    fill.onclick = () => { items.length = 0; items.push(...['M230 455C330 440 470 430 610 405', 'M235 435C330 420 470 410 590 395'].map(d => ({ p: L(d), c: 1 })), { p: L('M360 250C370 230 385 205 398 185'), c: 2 }, ...['M100 432C140 425 170 422 200 412', 'M262 305C285 350 285 400 262 455', 'M262 420C360 400 500 390 640 392', 'M212 372a16 16 0 1 0 .1 0Z', 'M355 262C372 235 385 210 400 180', 'M392 262C400 240 404 225 408 205', 'M415 460C435 495 455 520 480 540', 'M445 455C455 485 470 510 488 525', 'M680 385C700 365 720 345 738 325', 'M690 402C710 410 725 420 738 430'].map(d => ({ p: L(d), c: 0 }))); draw(); msg('Ten thin lines, some white, a touch of red. That is enough to turn a shadow into a dolphin.'); };
    draw();
  }

  // draw on a flat wall and see it the way a round mirror shows it
  if (P.mode === 'bulge') {
    let round = true, pts = null; const bend = ([x, y]) => { if (!round) return [x, y]; const u = (x - 400) / 400, v = (y - 400) / 400, r = Math.hypot(u, v), k = r < 1e-3 ? 1.75 : Math.atan(r * 2.2) / 1.32 / r * .93; return [400 + u * k * 400, 400 + v * k * 400]; };
    // a finger touches the picture, so work back to the point on the flat wall
    const flat = ([x, y]) => { if (!round) return [x, y]; const u = (x - 400) / 400, v = (y - 400) / 400, r = Math.min(.985, Math.hypot(u, v)), k = r < 1e-3 ? .57 : Math.tan(r * 1.32 / .93) / 2.2 / r; return [400 + u * k * 400, 400 + v * k * 400]; };
    const trail = (p, w, c, shut) => { g.beginPath(); p.forEach((q, i) => { const a = p[i - 1] || q, n = Math.max(1, Math.ceil(Math.hypot(q[0] - a[0], q[1] - a[1]) / 14)); for (let j = i ? 1 : 0; j <= (i ? n : 0); j++) { const b = bend([a[0] + (q[0] - a[0]) * j / n, a[1] + (q[1] - a[1]) * j / n]); i || j ? g.lineTo(...b) : g.moveTo(...b); } if (!i) g.moveTo(...bend(q)); }); g.lineWidth = w; g.strokeStyle = c; g.lineCap = g.lineJoin = 'round'; if (shut) { g.fillStyle = shut; g.fill(); } g.stroke(); };
    const ROOM = [[[-900, 640], [1700, 640]], [[-900, 40], [1700, 40]], [[60, 40], [60, 640]], [[740, 40], [740, 640]], [[60, 640], [-600, 1300]], [[740, 640], [1400, 1300]], [[60, 40], [-600, -600]], [[740, 40], [1400, -600]], [[260, 130], [540, 130], [540, 420], [260, 420], [260, 130]], [[400, 130], [400, 420]], [[260, 275], [540, 275]], ...[-300, -100, 100, 300, 500, 700, 900, 1100].map(x => [[x < 400 ? 60 + (x - 60) * .1 + 60 : 640 + (x - 740) * .1, 640], [(x - 400) * 3 + 400, 1300]])].map(p => p);
    basics(() => { paper('#efe8da'); g.save(); if (round) { g.beginPath(); g.arc(400, 400, 396, 0, 7); g.clip(); const G = g.createRadialGradient(330, 300, 40, 400, 400, 400); G.addColorStop(0, '#f8f4ea'); G.addColorStop(.75, '#e4dac5'); G.addColorStop(1, '#b7a585'); g.fillStyle = G; g.fillRect(0, 0, 800, 800); } ROOM.forEach(p => trail(p, 3, '#a4957a')); items.forEach(it => trail(it.p, 11, C[it.c][1])); if (pts) trail(pts, 11, C[ci][1]); g.restore(); if (round) { g.strokeStyle = '#6d4c22'; g.lineWidth = 8; g.beginPath(); g.arc(400, 400, 395, 0, 7); g.stroke(); } });
    drag(p => { pts = [flat(p)]; }, p => { if (!pts) return; pts.push(flat(p)); draw(); }, () => { if (pts?.length > 1) { items.push({ p: pts, c: ci }); msg(round ? 'Now press the button and see what you drew on the flat wall.' : 'Now press the button and see what the mirror does to it.'); } pts = null; draw(); });
    const label = () => { main.textContent = round ? 'Mirror: round' : 'Mirror: flat'; main.setAttribute('aria-pressed', round); }; label(); main.onclick = () => { round = !round; label(); draw(); msg(round ? 'The middle swells and the edges squeeze together. Only lines through the very center stay straight.' : 'Flat again. Every line in the room is straight.'); };
    const oval = (x, y, a, b) => Array.from({ length: 41 }, (_, i) => [x + a * Math.cos(i * Math.PI / 20), y + b * Math.sin(i * Math.PI / 20)]);
    fill.textContent = 'Draw a face'; fill.onclick = () => { items.push(...[oval(400, 350, 92, 122), oval(365, 330, 15, 9), oval(435, 330, 15, 9), [[400, 340], [392, 378], [406, 380]], [[372, 414], [400, 424], [428, 414]], [[330, 455], [240, 520], [180, 700]], [[470, 455], [560, 520], [620, 700]]].map(p => ({ p, c: ci }))); draw(); msg('Switch the mirror between round and flat. The nose grows and the ears shrink.'); };
    draw();
  }

  // see-through paint: every layer lets the one below shine through
  if (P.mode === 'wash') {
    let wet = false, pts = null;
    const lay = it => { const s = document.createElement('canvas'); s.width = s.height = 400; const q = s.getContext('2d'); q.lineCap = q.lineJoin = 'round'; q.strokeStyle = C[it.c][1]; q.scale(.5, .5);
      const go = () => { q.beginPath(); it.p.forEach((a, i) => i ? q.lineTo(...a) : q.moveTo(...a)); if (it.p.length < 2) q.lineTo(it.p[0][0] + .1, it.p[0][1]); q.stroke(); };
      g.globalCompositeOperation = 'multiply'; g.imageSmoothingEnabled = true;
      if (it.wet) { q.globalAlpha = .11; for (let w = 150; w > 20; w -= 16) { q.lineWidth = w; go(); } g.globalAlpha = .8; g.drawImage(s, 0, 0, 800, 800); }
      else { q.lineWidth = 76; go(); g.globalAlpha = .3; g.drawImage(s, 0, 0, 800, 800); q.globalCompositeOperation = 'destination-out'; q.lineWidth = 68; go(); g.globalAlpha = .3; g.drawImage(s, 0, 0, 800, 800); }
      g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; };
    let base = null; basics(() => { paper('#fbf9f3'); items.forEach(lay); base = null; });
    drag(p => { base = g.getImageData(0, 0, 800, 800); pts = [p]; }, p => { if (!pts || Math.hypot(p[0] - pts.at(-1)[0], p[1] - pts.at(-1)[1]) < 9) return; pts.push(p); g.putImageData(base, 0, 0); lay({ p: pts, c: ci, wet }); }, () => { if (pts) { const it = { p: pts, c: ci, wet }; items.push(it); if (base) g.putImageData(base, 0, 0); lay(it); msg(wet ? 'On wet paper the edges melt. Good for skies and far away things.' : items.length < 3 ? 'Dry edges stay sharp. Now cross it with another color.' : 'Look where the layers cross. You got a new color for free.'); } pts = null; });
    const label = () => { main.textContent = `Paper: ${wet ? 'wet' : 'dry'}`; main.setAttribute('aria-pressed', wet); }; label(); main.onclick = () => { wet = !wet; label(); };
    const row = (y, x0, x1, c, w, a = 6) => { const p = []; for (let x = x0; x <= x1; x += 20) p.push([x, y + Math.sin(x / 60) * a]); items.push({ p, c, wet: w }); };
    fill.textContent = 'Show me one'; fill.onclick = () => { items.length = 0; row(70, 0, 800, 0, true); row(150, 0, 800, 0, true); row(270, 0, 800, 1, true, 4); row(400, 60, 330, 2, false, 24); row(410, 430, 760, 3, false, 24); row(450, 0, 800, 0, false, 4); for (let i = 0; i < 6; i++) row(530 + i * 48, 40 + i * 37 % 120, 760 - i * 53 % 160, i % 3 === 1 ? 1 : 0, false, 5); row(560, 480, 720, 3, false, 4); row(640, 120, 300, 2, false, 4); draw(); msg('Wet paper for the sky, dry paper for the water. The brightest places are just bare paper.'); };
    row(150, 60, 740, 0, false, 14); draw();
  }

  // paint one square of the border and the whole frame fills up
  if (P.mode === 'border') {
    let pts = null; const T = 100, cells = []; for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) if (!i || !j || i === 7 || j === 7) cells.push([i * T, j * T]);
    const mark = it => { g.strokeStyle = g.fillStyle = C[it.c][1]; g.lineWidth = 9; g.lineCap = g.lineJoin = 'round'; for (const [x, y] of cells) { g.save(); g.beginPath(); g.rect(x, y, T, T); g.clip(); g.translate(x + 50, y + 50); for (const m of [1, -1]) { g.save(); g.scale(m, 1); g.beginPath(); it.p.forEach((q, i) => i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])); if (it.p.length < 2) g.lineTo(it.p[0][0] + .1, it.p[0][1]); g.stroke(); g.restore(); } g.restore(); } };
    const inner = () => { g.fillStyle = '#9db7ad'; g.fillRect(T, T, 600, 600); g.fillStyle = '#5f8257'; g.fillRect(T, 600, 600, 100); g.fillStyle = '#efe2c8'; g.beginPath(); g.moveTo(230, 640); g.lineTo(230, 330); g.bezierCurveTo(230, 250, 330, 260, 400, 180); g.bezierCurveTo(470, 260, 570, 250, 570, 330); g.lineTo(570, 640); g.fill(); g.fillStyle = '#33507e'; g.beginPath(); g.moveTo(270, 640); g.lineTo(270, 350); g.bezierCurveTo(270, 290, 350, 300, 400, 240); g.bezierCurveTo(450, 300, 530, 290, 530, 350); g.lineTo(530, 640); g.fill(); g.fillStyle = '#f3e3b0'; g.beginPath(); g.arc(440, 390, 34, 0, 7); g.fill(); g.fillStyle = '#33507e'; g.beginPath(); g.arc(456, 380, 30, 0, 7); g.fill(); g.strokeStyle = '#2a1d19'; g.lineWidth = 6; g.strokeRect(T, T, 600, 600); };
    basics(() => { paper('#a8402c'); items.forEach(mark); inner(); });
    const cell = p => { const i = Math.max(0, Math.min(7, p[0] / T | 0)), j = Math.max(0, Math.min(7, p[1] / T | 0)); return i && j && i < 7 && j < 7 ? null : [i * T + 50, j * T + 50]; }; let o = null;
    drag(p => { o = cell(p); if (!o) return msg('Paint in the red border. The middle is already done.'); pts = [[p[0] - o[0], p[1] - o[1]]]; draw(); mark({ p: pts, c: ci }); inner(); }, p => { if (!pts) return; pts.push([p[0] - o[0], p[1] - o[1]]); mark({ p: pts, c: ci }); inner(); }, () => { if (pts) { items.push({ p: pts, c: ci }); draw(); msg(items.length < 3 ? 'One mark, 28 times over. Add another color.' : 'It already looks like a lot of work. A real border was done by hand, square after square.'); } pts = null; });
    main.hidden = true; const curl = (a, b, r, t0, t1) => Array.from({ length: 16 }, (_, i) => { const t = t0 + (t1 - t0) * i / 15; return [a + r * Math.cos(t), b + r * Math.sin(t)]; });
    fill.textContent = 'Show me one'; fill.onclick = () => { items.length = 0; items.push({ p: curl(26, 8, 17, 2.6, 6.6), c: 2 }, { p: [[0, 44], [6, 26], [16, 16]], c: 2 }, { p: curl(0, -12, 17, 0, 6.3), c: 1 }, { p: curl(0, -12, 7, 0, 6.3), c: 3 }, { p: [[40, -36]], c: 1 }, { p: [[42, 38]], c: 3 }); draw(); msg('A flower, two leaves and some dots. Repeat anything small and it turns into a pattern.'); };
    items.push({ p: [[0, 0]], c: 1 }); draw();
  }

  // an Egyptian figure: turn each part of the body to the side it is easiest to recognize from
  if (P.mode === 'turn') {
    const K = '#3a2318', SK = '#a8502f', LN = '#f4ecd8', NAMES = ['Head', 'Eye', 'Shoulders', 'Legs'], GOOD = [1, 0, 0, 1]; let v = [0, 0, 0, 0], past = []; // 0 is from the front, 1 from the side
    const WHY = ['A nose, a chin and a brow are easiest to see from the side.', 'An eye looks most like an eye from the front.', 'From the front you can see both arms.', 'From the side you can see that he is walking.'];
    const f = (d, c, w = 5) => { const p = new Path2D(d); if (c) { g.fillStyle = c; g.fill(p); } g.strokeStyle = K; g.lineWidth = w; g.lineJoin = g.lineCap = 'round'; if (w) g.stroke(p); };
    basics(() => { paper('#ecdcb9'); g.strokeStyle = '#d6b79a'; g.lineWidth = 2; g.beginPath(); for (let i = 40; i < 800; i += 40) { g.moveTo(i, 0); g.lineTo(i, 800); g.moveTo(0, i); g.lineTo(800, i); } g.stroke();
      if (v[3]) { f('M400 560L330 740H290V765H375L440 590Z', SK); f('M400 560L470 740V765H560V745L505 735L455 545Z', SK); } else { f('M345 560V735L325 765H390L392 560Z', SK); f('M408 560L410 765H475L455 735V560Z', SK); }
      f(v[3] ? 'M345 440H455L500 620H335Z' : 'M340 440H460L480 620H320Z', LN); f(v[3] ? 'M430 440L480 620M405 440L440 620' : 'M385 440L370 620M415 440L430 620', null, 3);
      if (v[2]) { f('M362 250C345 300 350 390 352 445H448C452 390 455 300 438 250Z', SK); f('M385 262C375 320 380 380 395 430L470 505L486 488L425 415C425 360 428 310 422 262Z', SK); } else { f('M290 245H510L455 350L452 445H348L345 350Z', SK); f('M292 245C270 320 262 400 262 500H288C296 410 312 340 330 292Z', SK); f('M508 245C540 300 580 330 660 345L664 320C610 308 570 270 548 245Z', SK); f('M664 150V560', null, 8); }
      f(v[2] ? 'M365 232H436L442 262H358Z' : 'M345 235H455C450 285 350 285 345 235Z', '#4f8f9d', 4); f('M378 200H424V240H378Z', SK);
      if (v[0]) { f('M365 92C420 75 455 100 455 130L472 160L456 168C458 190 445 206 415 206H380Z', SK); f('M452 122C445 78 390 62 352 84C322 105 322 170 326 232H384C388 195 392 172 398 150C420 146 440 136 452 122Z', K); } else { f('M345 120C345 60 455 60 455 120V160C455 200 425 218 400 218C375 218 345 200 345 160Z', SK); f('M330 232C318 60 482 60 470 232H446V130C420 118 380 118 354 130V232Z', K); f('M392 176H408M382 194H418', null, 4); }
      const eye = (x, y) => { if (v[1]) { f(`M${x + 14} ${y - 11}L${x - 12} ${y}L${x + 14} ${y + 10}`, LN, 4); g.fillStyle = K; g.beginPath(); g.arc(x + 9, y, 5, 0, 7); g.fill(); } else { f(`M${x - 21} ${y}C${x - 8} ${y - 13} ${x + 10} ${y - 12} ${x + 20} ${y}C${x + 8} ${y + 10} ${x - 8} ${y + 10} ${x - 21} ${y}ZM${x - 21} ${y}H${x - 34}`, LN, 4); g.fillStyle = K; g.beginPath(); g.arc(x, y - 1, 7, 0, 7); g.fill(); } };
      if (v[0]) eye(428, 152); else { eye(375, 152); eye(425, 152); } });
    const right = () => v.every((x, i) => x === GOOD[i]);
    const turn = i => { past.push([...v]); v[i] = 1 - v[i]; draw(); msg(right() ? 'That is him. No one can stand like this, but every part is easy to read.' : v[i] === GOOD[i] ? `${NAMES[i]}: yes. ${WHY[i]}` : `${NAMES[i]}: a painter in Egypt would turn that back. ${WHY[i]}`); };
    cv.onpointerdown = e => { const [x, y] = pos(e); turn(y < 225 ? (Math.abs(y - 150) < 24 && x > 340 && x < 470 ? 1 : 0) : y < 520 ? 2 : 3); }; cv.onpointermove = cv.onpointerup = null;
    main.hidden = true; $('#undo').onclick = () => { if (past.length) { v = past.pop(); draw(); } }; $('#clear').textContent = 'Start again'; $('#clear').onclick = () => { past.push(v); v = [0, 0, 0, 0]; draw(); };
    fill.textContent = 'Show me one'; fill.onclick = () => { past.push(v); v = [...GOOD]; draw(); msg('Head from the side, eye from the front, shoulders from the front, legs from the side.'); };
    draw();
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
