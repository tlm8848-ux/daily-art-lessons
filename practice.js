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

  // two painted eyes that follow the finger, the way the wax portraits seem to look back
  if (P.mode === 'gaze') {
    let look = [-.7, .5], big = false, lit = false; const K = '#2a1c15', f = (d, c, w = 0, s = K) => { const p = new Path2D(d); if (c) { g.fillStyle = c; g.fill(p); } if (w) { g.strokeStyle = s; g.lineWidth = w; g.lineCap = g.lineJoin = 'round'; g.stroke(p); } };
    const show = () => { g.fillStyle = '#b8935c'; g.fillRect(0, 0, 800, 800); g.strokeStyle = '#a57f4b'; g.lineWidth = 3; for (const x of [150, 410, 640]) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 8, 800); g.stroke(); }
      f('M70 800C90 700 200 660 310 640H490C600 660 710 700 730 800Z', '#6d3a3c'); f('M310 560H490V650C470 720 330 720 310 650Z', '#b98058'); f('M310 590C350 640 450 640 490 590V612C450 668 350 668 310 612Z', '#94603f');
      f('M160 380C140 150 270 60 400 60C530 60 660 150 640 380C640 440 620 480 600 500H200C180 480 160 440 160 380Z', '#2c211c');
      f('M205 330C205 210 290 175 400 175C510 175 595 210 595 330C595 480 540 610 400 630C260 610 205 480 205 330Z', '#cf9a6e'); f('M205 330C205 230 250 190 310 178C262 250 252 420 300 540C330 590 360 620 400 630C260 610 205 480 205 330Z', '#b27c54');
      f('M392 330C388 400 372 440 366 470C376 488 400 492 428 482', null, 9, '#94603f'); f('M340 548C365 532 385 538 400 542C415 538 435 532 460 548C435 572 365 572 340 548Z', '#a5503f'); f('M338 548C370 554 430 554 462 548', null, 5, '#6c2f28');
      f(big ? 'M232 268C270 232 330 236 368 262' : 'M240 296C274 268 326 270 360 290', null, 20); f(big ? 'M432 262C470 236 530 232 568 268' : 'M440 290C474 270 526 268 560 296', null, 20);
      for (const x of [300, 500]) { const y = 345, a = big ? 72 : 48, b = big ? 40 : 21, r = big ? 31 : 20, e = new Path2D(`M${x - a} ${y}C${x - a * .5} ${y - b * 1.35} ${x + a * .5} ${y - b * 1.35} ${x + a} ${y}C${x + a * .5} ${y + b * 1.2} ${x - a * .5} ${y + b * 1.2} ${x - a} ${y}Z`), ix = x + look[0] * (a - r) * .8, iy = y + look[1] * b * .5 - 2;
        g.save(); g.clip(e); g.fillStyle = '#f1e6d2'; g.fillRect(x - 100, y - 80, 200, 160); g.fillStyle = '#5c3520'; g.beginPath(); g.arc(ix, iy, r, 0, 7); g.fill(); g.fillStyle = '#140c09'; g.beginPath(); g.arc(ix, iy, r * .55, 0, 7); g.fill(); if (lit) { g.fillStyle = '#fffaf0'; g.beginPath(); g.arc(ix - r * .38, iy - r * .4, r * .26, 0, 7); g.fill(); } g.restore();
        g.strokeStyle = K; g.lineWidth = 6; g.stroke(e); f(`M${x - a} ${y}C${x - a * .5} ${y - b * 1.35} ${x + a * .5} ${y - b * 1.35} ${x + a} ${y}`, null, 10); } };
    const aim = p => { look = [Math.max(-1, Math.min(1, (p[0] - 400) / 300)), Math.max(-1, Math.min(1, (p[1] - 345) / 300))]; show(); };
    drag(aim, aim, p => { if (p) msg(Math.hypot(...look) < .3 ? lit ? 'Straight at you, with the light in both eyes. That is the look these portraits are known for.' : 'Straight at you. Now add the light.' : 'Drag to the middle of the face to make it look at you.'); });
    main.textContent = 'Bigger eyes'; main.onclick = () => { big = !big; main.setAttribute('aria-pressed', big); show(); msg(big ? 'Bigger than real eyes, and you hardly notice. The painters did this too.' : 'Back to about the size of real eyes.'); };
    fill.textContent = 'Add the light'; fill.onclick = () => { lit = !lit; fill.textContent = lit ? 'Take out the light' : 'Add the light'; show(); msg(lit ? 'One dot in each eye, on the same side. That is all it takes.' : 'Without the dots the eyes go flat.'); };
    $('#undo').hidden = true; $('#clear').textContent = 'Start again'; $('#clear').onclick = () => { look = [-.7, .5]; big = lit = false; main.setAttribute('aria-pressed', false); fill.textContent = 'Add the light'; show(); }; show();
  }

  // a monster in three parts, each one borrowed from something real
  if (P.mode === 'mix') {
    const K = '#2b2019', f = (d, c, w = 6) => { const p = new Path2D(d); if (c) { g.fillStyle = c; g.fill(p); } if (w) { g.strokeStyle = K; g.lineWidth = w; g.lineCap = g.lineJoin = 'round'; g.stroke(p); } }, o = (x, y, r, c, w = 0) => { g.beginPath(); g.arc(x, y, r, 0, 7); g.fillStyle = c; g.fill(); if (w) { g.strokeStyle = K; g.lineWidth = w; g.stroke(); } };
    const HEAD = [['a fish', () => { f('M480 330C520 250 480 130 380 120C300 118 220 170 180 220L215 240L176 262C230 320 300 330 330 336Z', '#c9a25e'); f('M400 126C370 180 370 260 410 330', null, 5); f('M440 160L520 90L500 210Z', '#a8542f'); o(285, 185, 21, '#f4e9d2', 5); o(281, 186, 9, K); }],
      ['an owl', () => { f('M300 340C260 260 270 180 300 150L290 90L350 130H450L510 90L500 150C530 180 540 260 500 340Z', '#8a6240'); for (const x of [352, 448]) { o(x, 200, 40, '#ead9b4', 5); o(x, 200, 16, K); } f('M388 226L412 226L400 262Z', '#d99a3a', 4); f('M340 290C360 304 380 304 400 290C420 304 440 304 460 290', null, 4); }],
      ['a funnel', () => { f('M385 40H415L425 130H375Z', '#8f9a9d'); f('M375 130H425L520 215H280Z', '#a7b2b4'); f('M310 215H490C500 290 470 336 400 340C330 336 300 290 310 215Z', '#d7a583'); o(365, 262, 8, K); o(435, 262, 8, K); f('M400 262C420 285 412 296 396 296M372 316C392 306 412 306 430 316', null, 5); }],
      ['a long beak', () => { f('M380 340C350 300 340 230 380 180C420 140 490 160 500 220C506 280 470 320 460 340Z', '#dcd5c6'); f('M372 196C290 200 200 240 130 320C220 280 300 262 352 256Z', '#c76a35'); f('M250 262C290 248 320 240 356 230', null, 4); o(430, 206, 14, '#f4d68a', 4); o(428, 206, 6, K); f('M470 170C500 130 540 130 560 150C530 156 512 172 498 200', '#b5352a', 5); }],
      ['a tree', () => { f('M350 340C356 280 340 240 290 190L306 176L356 216C350 160 340 110 316 70L338 66C364 110 380 150 388 196C404 140 430 100 470 60L486 76C452 116 432 160 428 214L500 160L512 178C460 220 446 280 452 340Z', '#7b5a3c'); o(384, 262, 9, K); o(424, 262, 9, K); f('M390 300C402 308 412 308 424 300', null, 5); for (const [x, y] of [[300, 180], [322, 66], [478, 66], [508, 168]]) o(x, y, 13, '#a9452c', 4); }]];
    const BODY = [['an egg', () => { f('M400 320C500 320 545 420 540 480C534 560 470 600 400 600C330 600 266 560 260 480C255 420 300 320 400 320Z', '#eadfc8'); f('M330 420L360 400L380 440L420 410L440 450L480 425L500 500C470 540 340 545 305 500Z', '#3a2a22', 5); f('M375 510H440M390 510V470M425 510V470', null, 6); }],
      ['a barrel', () => { f('M300 322H500C540 400 540 520 500 600H300C260 520 260 400 300 322Z', '#a06b38'); f('M350 322C336 410 336 510 350 600M400 322V600M450 322C464 410 464 510 450 600', null, 4); f('M284 372H516L526 404H274ZM274 518H526L516 550H284Z', '#5c5f5c', 5); o(400, 460, 15, K); }],
      ['a jug', () => { f('M340 320H460V360C540 400 550 520 480 600H320C250 520 260 400 340 360Z', '#4f7a94'); f('M512 410C590 390 600 510 514 530', null, 20); f('M284 440C340 470 460 470 520 440M280 480C340 510 460 510 522 480', null, 5); }],
      ['a snail shell', () => { f('M300 600C230 540 240 380 350 335C470 290 580 380 560 490C546 580 440 620 300 600Z', '#cf8f5a'); f('M330 580C280 520 290 420 370 390C450 364 520 420 505 490C492 545 420 560 385 520C360 480 390 440 425 450C450 460 448 490 428 492', null, 8); }],
      ['a red coat', () => { f('M340 320H460C520 380 560 500 570 600H230C240 500 280 380 340 320Z', '#c23a28'); f('M400 330V600M300 420C280 480 270 540 268 600M500 420C520 480 530 540 532 600', null, 5); for (const y of [380, 440, 500, 560]) o(422, y, 7, '#e8c069', 3); }]];
    const LEGS = [['bird legs', () => { f('M350 590L340 720M340 720L290 745M340 720L330 752M340 720L380 742M450 590L460 720M460 720L415 745M460 720L455 752M460 720L510 742', null, 13); }],
      ['ice skates', () => { for (const x of [330, 440]) { f(`M${x} 580H${x + 50}V690C${x + 20} 690 ${x - 20} 700 ${x - 50} 720H${x + 50}V690`, '#6b3f27'); f(`M${x - 70} 736C${x - 60} 752 ${x - 30} 750 ${x + 62} 750M${x - 30} 722V748M${x + 36} 722V748`, null, 7); } }],
      ['frog legs', () => { f('M340 585C250 560 190 620 230 680L190 745L250 728L300 748L262 690C270 650 320 650 350 620Z', '#6f8a4a'); f('M460 585C550 560 610 620 570 680L610 745L550 728L500 748L538 690C530 650 480 650 450 620Z', '#6f8a4a'); }],
      ['wheels', () => { f('M300 600H500', null, 20); for (const x of [310, 490]) { o(x, 680, 72, '#a77b45', 7); o(x, 680, 50, '#b9ad8a', 5); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 4; f(`M${x - 50 * Math.cos(a)} ${680 - 50 * Math.sin(a)}L${x + 50 * Math.cos(a)} ${680 + 50 * Math.sin(a)}`, null, 6); } o(x, 680, 13, '#6b3f27', 4); } }],
      ['a fish tail', () => { f('M320 580C330 670 420 690 560 660L640 600C630 660 640 700 680 745C620 742 580 730 545 712C420 760 270 720 250 600Z', '#c9a25e'); f('M330 640C350 660 370 660 384 640M400 680C420 696 440 692 452 672M480 690C500 704 520 698 530 680', null, 4); }]];
    const PART = [HEAD, BODY, LEGS], NAME = i => PART.map((p, k) => p[i[k]][0]); let v = [0, 0, 0], past = [];
    const show = () => { const G = g.createLinearGradient(0, 0, 0, 800); G.addColorStop(0, '#8fa39a'); G.addColorStop(.7, '#e3cf9f'); g.fillStyle = G; g.fillRect(0, 0, 800, 800); f('M0 600C120 560 200 600 330 580C500 560 640 610 800 570V800H0Z', '#8f8150', 0); f('M0 690C200 660 500 720 800 680V800H0Z', '#6f5b36', 0); LEGS[v[2]][1](); BODY[v[1]][1](); HEAD[v[0]][1](); };
    const go = n => { past.push(v); v = n; show(); const [a, b, c] = NAME(v); msg(`${a[0].toUpperCase()}${a.slice(1)}, ${b} and ${c}. ${v[0] === 3 && v[2] === 1 ? 'Bosch painted a bird on skates too.' : 'Nothing here is made up except the mix.'}`); };
    cv.onpointerdown = e => { const y = pos(e)[1], k = y < 335 ? 0 : y < 595 ? 1 : 2; go(v.map((x, i) => i === k ? (x + 1) % 5 : x)); }; cv.onpointermove = cv.onpointerup = null;
    main.hidden = true; $('#undo').onclick = () => { if (past.length) { v = past.pop(); show(); } }; $('#clear').textContent = 'Start again'; $('#clear').onclick = () => { past.push(v); v = [0, 0, 0]; show(); };
    fill.textContent = 'Surprise me'; fill.onclick = () => go(v.map(x => (x + 1 + Math.floor(Math.random() * 4)) % 5)); show();
  }

  // cut shapes out of cloth: draw around one and it is stitched down
  if (P.mode === 'patch') {
    const N = '#47566a'; let pts = null;
    const sew = it => { const p = new Path2D(); it.p.forEach((q, i) => i ? p.lineTo(...q) : p.moveTo(...q)); p.closePath(); g.save(); g.shadowColor = 'rgba(20,20,30,.35)'; g.shadowBlur = 7; g.shadowOffsetY = 4; g.fillStyle = C[it.c][1]; g.fill(p); g.restore(); g.save(); g.clip(p); g.strokeStyle = 'rgba(40,28,20,.55)'; g.lineWidth = 3; g.setLineDash([12, 9]); let x = 0, y = 0; it.p.forEach(q => { x += q[0]; y += q[1]; }); x /= it.p.length; y /= it.p.length; let R = 0; it.p.forEach(q => { R = Math.max(R, Math.hypot(q[0] - x, q[1] - y)); }); const k = Math.max(.5, 1 - 16 / R); g.translate(x, y); g.scale(k, k); g.translate(-x, -y); g.stroke(p); g.restore(); };
    basics(() => { paper('#5a1524'); g.fillStyle = N; g.fillRect(56, 56, 688, 688); g.fillStyle = '#d98324'; for (const x of [0, 744]) for (const y of [0, 744]) g.fillRect(x, y, 56, 56); g.fillStyle = '#efe6cf'; for (let i = 0; i < 17; i++) for (const [x, y] of [[80 + i * 40, 28], [80 + i * 40, 772], [28, 80 + i * 40], [772, 80 + i * 40]]) { g.beginPath(); g.arc(x, y, 5, 0, 7); g.fill(); } g.strokeStyle = 'rgba(200,212,226,.4)'; g.lineWidth = 2.5; g.setLineDash([11, 9]); g.strokeRect(72, 72, 656, 656); g.setLineDash([]); items.forEach(sew); });
    const area = p => Math.abs(p.reduce((s, a, i) => { const b = p[(i + 1) % p.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0)) / 2;
    drag(p => { pts = [p]; }, p => { if (!pts || Math.hypot(p[0] - pts.at(-1)[0], p[1] - pts.at(-1)[1]) < 7) return; pts.push(p); draw(); g.strokeStyle = '#fff'; g.lineWidth = 4; g.setLineDash([10, 8]); g.beginPath(); pts.forEach((q, i) => i ? g.lineTo(...q) : g.moveTo(...q)); g.stroke(); g.setLineDash([]); }, () => { if (pts?.length > 4 && area(pts) > 900) { items.push({ p: pts, c: ci }); msg(items.length < 3 ? 'Cut out and stitched down. Now another cloth.' : 'Simple shapes, no details. You can tell what is happening from across the room.'); } else if (pts) msg('Go all the way around the shape, like scissors.'); pts = null; draw(); });
    main.hidden = true; fill.textContent = 'Show me one'; const S = (x, y, k, l) => l.map(([a, b]) => [x + a * k, y + b * k]), ball = (x, y, r) => Array.from({ length: 26 }, (_, i) => [x + (i % 2 ? r * .68 : r) * Math.cos(i * Math.PI / 13), y + (i % 2 ? r * .68 : r) * Math.sin(i * Math.PI / 13)]);
    const WHO = [[-9, -62], [-10, -76], [0, -84], [10, -76], [9, -62], [20, -56], [34, -72], [46, -88], [55, -82], [47, -58], [28, -34], [20, -28], [26, 0], [44, 42], [-44, 42], [-26, 0], [-20, -28], [-28, -34], [-47, -58], [-55, -82], [-46, -88], [-34, -72], [-20, -56]];
    fill.onclick = () => { items.length = 0; for (const [x, y] of [[190, 230], [340, 170], [480, 250], [630, 180]]) items.push({ p: [[x - 14, y], [x - 4, y - 105], [x + 48, y - 98], [x + 14, y]], c: 1 }, { p: ball(x, y + 8, 34), c: 3 }); items.push({ p: S(250, 580, 2.1, WHO), c: 0 }, { p: S(480, 620, 1.3, WHO), c: 2 }, { p: S(640, 640, .95, WHO), c: 0 }); draw(); msg('Stars with tails, and people with their arms up. That is how Harriet Powers told this story.'); };
    items.push({ p: ball(610, 190, 70), c: 0 }); draw();
  }

  // things on a table: turn each one to be seen from the side or from above
  if (P.mode === 'view') {
    const EVEN = () => [.3, .3, .3, .3]; let v = EVEN(), k = -1, from = 0, was = 0, past = [];
    const K = '#2f3b44', el = (x, y, a, b, c, w = 6) => { g.beginPath(); g.ellipse(x, y, a, Math.max(2, b), 0, 0, 7); if (c) { g.fillStyle = c; g.fill(); } if (w) { g.strokeStyle = K; g.lineWidth = w; g.stroke(); } };
    const pot = (x, y, a, a2, h, t, c, dark) => { const b = a * (.08 + .8 * t), b2 = a2 * (.08 + .8 * t), H = h * (1 - .62 * t); g.beginPath(); g.moveTo(x - a, y - H); g.bezierCurveTo(x - a, y - H * .4, x - a2, y - H * .25, x - a2, y); g.ellipse(x, y, a2, Math.max(2, b2), 0, Math.PI, 0, true); g.bezierCurveTo(x + a2, y - H * .25, x + a, y - H * .4, x + a, y - H); g.closePath(); g.fillStyle = c; g.fill(); g.strokeStyle = K; g.lineWidth = 6; g.lineJoin = 'round'; g.stroke(); el(x, y - H, a, b, dark); return [H, b]; };
    const apple = (x, y, r, c) => { el(x, y, r, r * .94, c, 5); g.fillStyle = 'rgba(255,240,200,.5)'; g.beginPath(); g.ellipse(x - r * .3, y - r * .35, r * .3, r * .2, -.6, 0, 7); g.fill(); g.strokeStyle = K; g.lineWidth = 4; g.beginPath(); g.moveTo(x, y - r * .6); g.lineTo(x + 5, y - r * 1.15); g.stroke(); };
    const show = () => { g.fillStyle = '#a9c0bd'; g.fillRect(0, 0, 800, 800); const back = 470 - 300 * v[3]; g.fillStyle = '#b98a4c'; g.beginPath(); g.moveTo(40 + 60 * (1 - v[3]), back); g.lineTo(760 - 60 * (1 - v[3]), back); g.lineTo(800, 720); g.lineTo(0, 720); g.fill(); g.strokeStyle = K; g.lineWidth = 6; g.stroke(); g.fillStyle = '#8d6433'; g.fillRect(0, 720, 800, 80);
      pot(170, 470, 62, 78, 230, v[0], '#5c7f9a', '#2f4657'); { const t = v[1], b = 150 * (.08 + .8 * t); el(560, 500, 150, b, '#f2efe6'); el(560, 498, 104, b * .68, '#dfe4e0', 4); const r = 36; for (const [i, c] of ['#d8a23a', '#c0472f', '#8fa04a', '#c0472f', '#d8a23a'].entries()) { const a = i * 1.257 + .5; apple(560 + 58 * Math.cos(a), 494 + 58 * Math.sin(a) * (.08 + .8 * t) - 22 * (1 - t), r, c); } }
      pot(300, 650, 96, 60, 120, v[2], '#c86a3a', '#7a3a1e'); apple(470, 655, 38, '#c0472f'); apple(560, 672, 36, '#d8a23a'); };
    const hit = ([x, y]) => x < 262 && x > 70 && y > 180 && y < 540 ? 0 : x > 390 && y > 340 && y < 620 ? 1 : x > 190 && x < 410 && y > 500 && y < 720 ? 2 : 3, NAME = ['jug', 'plate', 'bowl', 'table'];
    drag(p => { k = hit(p); from = p[1]; was = v[k]; past.push([...v]); }, p => { v[k] = Math.max(0, Math.min(1, was + (from - p[1]) / 260)); show(); }, () => { const s = v[k]; msg(Math.abs(s - was) < .02 ? 'Drag something up or down.' : Math.max(...v) - Math.min(...v) > .45 ? 'Now you are in two places at once. It looks odd, and it looks alive.' : `${s > .55 ? 'You are looking down on' : s < .2 ? 'You are looking straight at the side of' : 'You turned'} the ${NAME[k]}. Now turn something else the other way.`); });
    main.textContent = 'One view'; main.onclick = () => { past.push([...v]); v = EVEN(); show(); msg('One pair of eyes, standing still. Correct, and a bit stiff.'); };
    fill.textContent = 'Several views'; fill.onclick = () => { past.push([...v]); v = [.12, .74, .4, .62]; show(); msg('The jug is from the side, the plate is from above and the table tips toward you. Cézanne did this on purpose.'); };
    $('#undo').onclick = () => { if (past.length) { v = past.pop(); show(); } }; $('#clear').hidden = true; show();
  }

  // cut lines out of a black block, then print it: the picture comes out the other way around
  if (P.mode === 'carve') {
    let printed = false, pts = null; const line = (it, c) => { g.strokeStyle = c; g.lineWidth = it.w || 13; g.lineCap = g.lineJoin = 'round'; g.beginPath(); it.p.forEach((q, i) => i ? g.lineTo(...q) : g.moveTo(...q)); if (it.p.length < 2) g.lineTo(it.p[0][0] + .1, it.p[0][1]); if (it.f) { g.closePath(); g.fillStyle = c; g.fill(); } g.stroke(); };
    basics(() => { const ink = '#1a1614', bare = printed ? C[ci][1] : '#cdb58c'; paper(printed ? bare : '#cdb58c'); g.save(); if (printed) { g.translate(800, 0); g.scale(-1, 1); } g.fillStyle = printed ? ink : '#26201d'; g.fillRect(44, 44, 712, 712); g.beginPath(); g.rect(44, 44, 712, 712); g.clip(); items.forEach(it => line(it, it.k ? printed ? ink : '#26201d' : bare)); g.restore(); });
    const label = () => { main.textContent = printed ? 'Back to the block' : 'Print it'; main.setAttribute('aria-pressed', printed); };
    const undo = $('#undo').onclick, clear = $('#clear').onclick; $('#undo').onclick = () => { printed = false; label(); undo(); }; $('#clear').onclick = () => { printed = false; label(); clear(); };
    sw.forEach(b => { const old = b.onclick; b.onclick = () => { old(); if (printed) draw(); }; });
    drag(p => { if (printed) { printed = false; label(); draw(); return; } pts = { p: [p] }; line(pts, '#cdb58c'); }, p => { if (!pts) return; pts.p.push(p); draw(); line(pts, '#cdb58c'); }, () => { if (pts) { items.push(pts); if (items.length === 2) msg('What you cut away stays the color of the paper. What you leave is black.'); draw(); } pts = null; });
    main.onclick = () => { printed = !printed; label(); draw(); msg(printed ? 'It came out backward. Printmakers have to think in reverse.' : 'Here is the block again. Keep cutting.'); }; label();
    const arc = (x, y, a, b, t0, t1) => Array.from({ length: 33 }, (_, i) => { const t = t0 + (t1 - t0) * i / 32; return [x + a * Math.cos(t), y + b * Math.sin(t)]; });
    fill.textContent = 'Show me one'; fill.onclick = () => { printed = false; label(); items.length = 0; const T = Math.PI * 2; items.push({ p: arc(400, 330, 190, 200, 0, T), f: 1 }, { p: [[300, 470], [500, 470], [480, 640], [320, 640]], f: 1 }, { p: arc(325, 340, 52, 58, 0, T), f: 1, k: 1 }, { p: arc(475, 340, 52, 58, 0, T), f: 1, k: 1 }, { p: [[400, 400], [372, 455], [400, 440], [428, 455]], f: 1, k: 1, w: 4 }, { p: [[312, 556], [488, 556]], k: 1, w: 9 }, ...[340, 370, 400, 430, 460].map(x => ({ p: [[x, 510], [x, 604]], k: 1, w: 9 })), { p: [[430, 140], [416, 180], [440, 206], [424, 246]], k: 1, w: 7 }, ...[-1, 1].flatMap(s => [0, 1, 2].map(i => ({ p: arc(400 + s * 270, 610, 34 + i * 26, 34 + i * 26, -2.6, -.5), w: 8 }))), { p: arc(660, 150, 30, 30, 0, T), f: 1 }, ...Array.from({ length: 8 }, (_, i) => { const a = i * Math.PI / 4; return { p: [[660 + 48 * Math.cos(a), 150 + 48 * Math.sin(a)], [660 + 70 * Math.cos(a), 150 + 70 * Math.sin(a)]], w: 9 }; })); draw(); msg('Now print it, and watch the sun change sides.'); };
    items.push({ p: arc(400, 360, 170, 190, 0, Math.PI * 2) }); draw();
  }

  // a fashion print: brush color through one copper stencil after another
  if (P.mode === 'stencil') {
    const LAY = [
      ['the sky', 'M60 60H740V430H60Z'],
      ['the trees', 'M90 640V330C90 200 130 130 160 130C190 130 230 200 230 330V640ZM570 640V330C570 200 610 130 640 130C670 130 710 200 710 330V640Z'],
      ['the coat', 'M352 268C300 300 262 400 236 470L300 500L330 440C330 540 350 640 344 700H464C466 640 480 540 476 440L500 500L564 470C540 400 500 300 448 268Z'],
      ['the hat and the collar', 'M330 170C330 90 372 78 410 82C456 88 470 120 470 170C500 172 520 180 536 194C470 214 340 214 268 194C284 180 304 172 330 170ZM356 280C316 284 286 330 308 380C344 380 372 400 400 456C428 400 456 380 492 380C514 330 484 284 444 280L400 366Z'],
      ['the face and the hands', 'M354 206C354 240 366 258 382 268V282H356L400 366L444 280H420V268C436 258 448 240 448 206ZM240 474L292 498C286 530 262 548 240 536C220 522 226 490 240 474ZM508 498L560 474C574 490 580 522 560 536C538 548 514 530 508 498Z']].map(([n, d]) => [n, new Path2D(d)]);
    let k = 0, down = true, pts = null;
    const brush = it => { g.save(); g.clip(LAY[it.k][1]); g.strokeStyle = C[it.c][1]; g.lineWidth = 86; g.lineCap = g.lineJoin = 'round'; g.beginPath(); it.p.forEach((q, i) => i ? g.lineTo(...q) : g.moveTo(...q)); if (it.p.length < 2) g.lineTo(it.p[0][0] + .1, it.p[0][1]); g.stroke(); g.restore(); };
    const line = (d, w = 5) => { g.strokeStyle = '#241f1d'; g.lineWidth = w; g.lineCap = g.lineJoin = 'round'; g.stroke(typeof d === 'string' ? new Path2D(d) : d); };
    basics(() => { paper('#f4eedd'); LAY.forEach((_, i) => items.filter(it => it.k === i).forEach(brush)); if (pts) brush(pts);
      LAY.slice(1).forEach(l => line(l[1])); line('M60 60H740V700H60Z', 7); line('M160 640V700M640 640V700M60 640H336M468 640H740M404 372V700M330 440L322 340M476 440L484 340M376 226C382 222 390 222 394 226M414 226C420 222 428 222 432 226M396 254C402 260 410 260 414 254M386 700V730H362M426 700V730H450', 4);
      if (down) { g.save(); const p = new Path2D('M0 0H800V800H0Z'); p.addPath(LAY[k][1]); g.fillStyle = 'rgba(190,122,78,.9)'; g.fill(p, 'evenodd'); g.strokeStyle = '#8a4f2c'; g.lineWidth = 4; g.stroke(LAY[k][1]); g.restore(); } });
    const label = () => { main.textContent = down ? 'Lift the stencil' : k < LAY.length - 1 || !items.length ? 'Next stencil' : 'Back to the first'; main.setAttribute('aria-pressed', !down); };
    drag(p => { if (!down) { down = true; label(); } pts = { p: [p], c: ci, k }; draw(); }, p => { if (!pts) return; pts.p.push(p); draw(); }, () => { if (pts) { items.push(pts); if (items.length === 1) msg('You can be as messy as you like. The copper keeps the edge clean.'); } pts = null; draw(); });
    main.onclick = () => { if (down) { down = false; msg(items.some(it => it.k === k) ? `That is ${LAY[k][0]}, with a perfect edge.` : 'Nothing there yet. Put the stencil back and brush over the hole.'); } else { k = (k + 1) % LAY.length; down = true; msg(`This one is for ${LAY[k][0]}. Pick a color.`); } label(); draw(); };
    const undo = $('#undo').onclick; $('#undo').onclick = () => { if (items.length) { k = items.at(-1).k; down = true; label(); } undo(); };
    $('#clear').onclick = () => { items.length = 0; k = 0; down = true; label(); draw(); };
    fill.textContent = 'Show me one'; fill.onclick = () => { items.length = 0; const all = Array.from({ length: 22 }, (_, i) => [i % 2 ? 790 : 10, 10 + i * 37]).flatMap((q, i, a) => i ? [[a[i - 1][0], q[1]], q] : [q]); [[0, 1], [1, 2], [2, 0], [3, 4], [4, 3]].forEach(([l, c]) => items.push({ p: all, c, k: l })); k = LAY.length - 1; down = false; label(); draw(); msg('Five stencils, five flat colors. A real plate often needed many more.'); };
    k = 2; items.push({ p: [[300, 330], [470, 360], [320, 420]], c: 0, k: 2 }); label(); draw();
  }

  // a river at dusk: a light on the shore, its reflection, sparks in the sky
  if (P.mode === 'dusk') {
    let night = false; const H = 430, hash = n => { const s = Math.sin(n * 127.1) * 43758.5; return s - Math.floor(s); };
    const bar = (x, y, w, h, a, c) => { g.globalAlpha = a; g.fillStyle = c; g.beginPath(); g.ellipse(x, y, w, h, 0, 0, 7); g.fill(); g.globalAlpha = 1; };
    const lamp = it => { const c = C[it.c][1], [x, y] = it.p; if (y > H + 14) return bar(x, y, 60, 4, .35, c); if (y < H - 130) { for (let i = 0; i < 26; i++) { const t = hash(x + i * 3.1), s = hash(y + i * 7.7); bar(x + (t - .5) * (24 + 90 * s), y + s * s * 170, 1.5 + 3 * hash(i + x), 1.5 + 3 * hash(i + x), .9 - .6 * s, c); } return; }
      bar(x, y, 20, 20, .16, c); bar(x, y, 11, 11, .3, c); bar(x, y, 5, 5, 1, c); const d = 2 * H - y; for (let i = 0; i < 9; i++) bar(x + (hash(x + i) - .5) * 8, Math.max(H + 12, d) + i * 21, 6 - i * .35, 9, .62 - i * .06, c); };
    basics(() => { const top = night ? '#1d2c3a' : '#6f8d9b', low = night ? '#33495a' : '#9fb3b4', deep = night ? '#15222e' : '#4b6c80', G = g.createLinearGradient(0, 0, 0, 800); G.addColorStop(0, top); G.addColorStop(H / 800, low); G.addColorStop(1, deep); g.globalAlpha = 1; g.fillStyle = G; g.fillRect(0, 0, 800, 800);
      for (let i = 0; i < 90; i++) bar(hash(i) * 800, H + 10 + hash(i + 200) * 360, 90 + hash(i + 400) * 160, 3 + hash(i + 600) * 5, .07, i % 2 ? low : deep);
      g.fillStyle = night ? '#1a2834' : '#587483'; g.beginPath(); g.moveTo(0, H + 8); g.lineTo(0, 366); for (const [x, y] of [[70, 366], [74, 330], [112, 330], [116, 372], [210, 380], [214, 352], [260, 352], [262, 386], [380, 392], [470, 384], [474, 340], [482, 300], [490, 340], [494, 388], [610, 394], [614, 362], [676, 362], [680, 380], [800, 372], [800, H + 8]]) g.lineTo(x, y); g.fill();
      g.globalAlpha = .4; g.fillRect(0, H + 8, 800, 34); g.globalAlpha = 1; items.forEach(lamp);
      g.fillStyle = night ? '#101a22' : '#3b5361'; g.beginPath(); g.moveTo(430, 676); g.quadraticCurveTo(560, 704, 700, 664); g.quadraticCurveTo(640, 716, 520, 712); g.quadraticCurveTo(460, 706, 430, 676); g.fill(); g.fillRect(640, 596, 9, 84); g.beginPath(); g.arc(644, 590, 9, 0, 7); g.fill(); g.lineWidth = 4; g.strokeStyle = g.fillStyle; g.beginPath(); g.moveTo(610, 560); g.lineTo(690, 730); g.stroke(); });
    drag(p => { items.push({ p, c: ci }); draw(); msg(p[1] > 444 ? 'That is on the water. Try the shore, where the houses are.' : p[1] < 300 ? 'Sparks from a rocket. Fireworks went up over this river on summer nights.' : items.length < 7 ? 'The water gives you the second half for free.' : 'Careful now. A few lights feel like night, and too many feel like a party.'); }, () => {}, () => {});
    const label = () => { main.textContent = night ? 'Back to dusk' : 'Make it darker'; main.setAttribute('aria-pressed', night); }; label(); main.onclick = () => { night = !night; label(); draw(); msg(night ? 'The same lights, but now they glow.' : 'Lighter again, and the lights go quiet.'); };
    fill.textContent = 'Show me one'; fill.onclick = () => { items.length = 0; for (const [x, y, c] of [[90, 400, 1], [150, 412, 0], [236, 404, 2], [330, 414, 1], [520, 410, 0], [560, 416, 1], [645, 402, 0], [740, 410, 2], [300, 90, 1]]) items.push({ p: [x, y], c }); draw(); msg('Eight small lights and one rocket. Everything else is almost the same color.'); };
    items.push({ p: [236, 404], c: 0 }); draw();
  }

  // a lemon with fewer and fewer tones, until it is almost a playing card
  if (P.mode === 'tones') {
    const STEPS = [40, 6, 4, 3, 2]; let s = 0, lx = -.55, ly = -.6; const N = 400, im = g.createImageData(N, N), off = document.createElement('canvas'); off.width = off.height = N; const q = off.getContext('2d');
    const shape = (x, y) => { const u = (x - 200) / 122, v = (y - 186) / 84, c = Math.cos(.22), n = Math.sin(.22), a = u * c + v * n, b = -u * n + v * c, tip = Math.abs(a) > .8 ? 1 + (Math.abs(a) - .8) * -.9 : 1, r = a * a / (a > 0 ? 1.32 : 1.1) + b * b / (tip * tip); return r < 1 ? [u, v, Math.sqrt(1 - r)] : null; };
    const lerp = (a, b, t) => a + (b - a) * t, ramp = (R, t) => { const i = Math.min(R.length - 2, Math.floor(t * (R.length - 1))), k = t * (R.length - 1) - i; return [0, 1, 2].map(j => lerp(R[i][j], R[i + 1][j], k)); };
    const LEM = [[92, 66, 22], [168, 122, 24], [226, 180, 42], [246, 212, 82], [253, 240, 176]], TIN = [[44, 48, 50], [96, 100, 100], [160, 162, 156], [214, 214, 206]];
    const show = () => { const n = STEPS[s], d = im.data, L = Math.hypot(lx, ly, .75), step = t => { t = Math.max(0, Math.min(.999, t)); return n > 20 ? t : n === 2 ? (t < .3 ? .22 : .68) : (Math.floor(t * n) + .5) / n; };
      for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const o = (y * N + x) * 4, h = shape(x, y); let c;
        if (h) c = ramp(LEM, step(.16 + .9 * Math.max(0, (h[0] * lx + h[1] * ly + h[2] * .75) / L)));
        else { const e = ((x - 200) / 178) ** 2 + ((y - 252) / 70) ** 2; if (e < 1) { const sh = ((x - 200 + lx * 58) / 128) ** 2 + ((y - 262 + ly * 14) / 42) ** 2, rim = e > .84 ? .16 : 0; c = ramp(TIN, step(Math.min(.95, .62 + rim - .24 * (x - 200) / 178 * lx - (sh < 1.35 ? .5 * Math.min(1, 1.35 - sh) : 0)))); } else c = n > 20 ? [lerp(58, 30, y / N), lerp(54, 28, y / N), lerp(50, 27, y / N)] : [46, 43, 40]; }
        d[o] = c[0]; d[o + 1] = c[1]; d[o + 2] = c[2]; d[o + 3] = 255; }
      q.putImageData(im, 0, 0); g.imageSmoothingEnabled = true; g.drawImage(off, 0, 0, 800, 800); };
    const aim = p => { lx = (p[0] - 400) / 400; ly = Math.min(-.05, (p[1] - 400) / 400); show(); }, SAY = ['Every tone there is. Smooth, and a little boring.', 'Six tones. You can start to see the edges between them.', 'Four tones. It still looks round.', 'Three tones: dark, middle, light. This is close to how Manet did it.', 'Two tones. Nearly flat, and still a lemon.'];
    drag(aim, aim, p => { if (p) msg(s ? 'The light moved, and the shapes of the tones moved with it.' : 'You moved the light. Now take some tones out.'); });
    main.textContent = 'Fewer tones'; fill.textContent = 'More tones'; main.onclick = () => { s = Math.min(4, s + 1); show(); msg(SAY[s]); }; fill.onclick = () => { s = Math.max(0, s - 1); show(); msg(SAY[s]); };
    $('#undo').hidden = true; $('#clear').textContent = 'Start again'; $('#clear').onclick = () => { s = 0; lx = -.55; ly = -.6; show(); }; show();
  }

  // a pair of scales: file the brass bird or add lead until it matches the gold dust
  if (P.mode === 'balance') {
    let gold, bird, lead, filed, tilt = 0, raf, past; const f = (d, c, w = 5, k = '#3a2a16') => { const p = new Path2D(d); if (c) { g.fillStyle = c; g.fill(p); } if (w) { g.strokeStyle = k; g.lineWidth = w; g.lineCap = g.lineJoin = 'round'; g.stroke(p); } };
    const off = () => bird - gold, goal = () => Math.max(-1, Math.min(1, off() / 9));
    const pan = (x, y, what) => { g.save(); g.translate(x, y); f('M0 0L-105 230M0 0L105 230', null, 3); what(); f('M-120 230C-90 276 90 276 120 230Z', '#b8863a'); g.restore(); };
    const show = () => { paper('#f3ead8'); g.fillStyle = '#e2d3b6'; g.fillRect(0, 690, 800, 110); const a = tilt * .26, c = Math.cos(a), n = Math.sin(a); f('M400 130V690M330 690H470', null, 14, '#7a5526');
      const L = [400 - 250 * c, 190 - 250 * n], R = [400 + 250 * c, 190 + 250 * n];
      pan(L[0], L[1], () => { g.fillStyle = '#e8b730'; for (let i = 0; i < 90; i++) { const u = Math.sin(i * 12.9) * .5 + .5, v = Math.sin(i * 78.2) * .5 + .5, w = (u - .5) * 2; g.beginPath(); g.arc(w * 70, 228 - v * (1 - Math.abs(w)) * gold * 1.9, 4 + 3 * u, 0, 7); g.fill(); } });
      pan(R[0], R[1], () => { g.save(); g.translate(0, 230); g.scale(1.15, 1.15); f('M-8 0V-26M22 0V-26M-26 0H44', null, 9, '#7a5526'); f('M-62 -78C-84 -92 -96 -84 -100 -68C-80 -66 -70 -54 -58 -40C-30 -8 40 -12 58 -52C70 -84 58 -120 40 -136C24 -150 2 -146 -4 -130L-34 -122L-2 -112C16 -108 26 -92 16 -80C-6 -66 -40 -64 -62 -78Z', '#c99a45'); f('M-34 -46C-14 -34 16 -34 36 -50M-26 -34C-8 -26 12 -26 28 -36', null, 4, '#7a5526'); g.fillStyle = '#3a2a16'; g.beginPath(); g.arc(18, -128, 5, 0, 7); g.fill(); for (let i = 0; i < filed; i++) f(`M${40 - i % 6 * 9} ${-24 - (i / 6 | 0) * 9}l7 -9`, null, 3, '#f6dc97'); for (let i = 0; i < lead; i++) { g.fillStyle = '#7d8488'; g.beginPath(); g.arc(-20 + i * 11, -60 + i % 2 * 7, 8, 0, 7); g.fill(); g.strokeStyle = '#4d5356'; g.lineWidth = 2; g.stroke(); } g.restore(); });
      g.save(); g.translate(400, 190); g.rotate(a); f('M-250 0C-120 -26 120 -26 250 0C120 12 -120 12 -250 0Z', '#b8863a'); f('M0 -10L0 -78', null, 8, '#7a5526'); g.restore(); g.fillStyle = '#7a5526'; g.beginPath(); g.arc(400, 186, 14, 0, 7); g.fill(); };
    const settle = () => { cancelAnimationFrame(raf); const from = tilt, to = goal(), t0 = performance.now(), go = t => { const k = Math.min(1, (t - t0) / 700), e = 1 - Math.exp(-5 * k) * Math.cos(9 * k); tilt = k < 1 ? from + (to - from) * e : to; show(); if (k < 1) raf = requestAnimationFrame(go); }; raf = requestAnimationFrame(go); };
    const say = () => { const d = off(); msg(!d ? 'Level. Now you can buy something with that gold.' : Math.abs(d) < 3 ? d > 0 ? 'Almost. The bird is still a little too heavy.' : 'Almost. The bird is a little too light.' : d > 0 ? 'The bird is too heavy. File some brass off.' : 'The bird is too light. Add some lead.'); };
    const change = d => { past.push([bird, lead, filed]); if (past.length > 60) past.shift(); if (d < 0) { bird--; filed = Math.min(18, filed + 1); } else { bird += 2; lead = Math.min(6, lead + 1); } settle(); say(); };
    const fresh = () => { gold = 22 + Math.floor(Math.random() * 12); bird = gold + (Math.random() < .6 ? 5 + Math.floor(Math.random() * 3) : -7 + Math.floor(Math.random() * 3)); lead = filed = 0; past = []; settle(); };
    drag(p => { if (p[0] > 480 && p[1] > 200) change(-1); else msg('Rub the bird to file it, or use the buttons.'); }, () => {}, () => {});
    main.textContent = 'File a little off'; main.onclick = () => change(-1); fill.textContent = 'Add lead'; fill.onclick = () => change(1);
    $('#undo').onclick = () => { const u = past.pop(); if (u) { [bird, lead, filed] = u; settle(); } }; $('#clear').textContent = 'New weight'; $('#clear').onclick = () => { fresh(); say(); };
    gold = 28; bird = 34; lead = filed = 0; past = []; tilt = goal(); show();
  }

  // a patch of night sky: join the stars, then draw what they look like
  if (P.mode === 'stars') {
    let sky = [], free = false, pts = null, from = null, at = null; const INK = '#f3ead2';
    const fresh = () => { sky = []; for (let i = 0; i < 900 && sky.length < 34; i++) { const x = rnd(50, 750), y = rnd(50, 750); if (sky.every(s => Math.hypot(s[0] - x, s[1] - y) > 88)) sky.push([x, y, sky.length % 5 ? rnd(5, 8) : rnd(11, 14)]); } };
    const star = ([x, y, r]) => { g.fillStyle = r > 10 ? '#f7d98a' : INK; g.beginPath(); for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6, k = i % 2 ? r * .45 : r * 1.35; g.lineTo(x + k * Math.sin(a), y - k * Math.cos(a)); } g.fill(); };
    const near = p => sky.reduce((b, s) => Math.hypot(s[0] - p[0], s[1] - p[1]) < Math.hypot(b[0] - p[0], b[1] - p[1]) ? s : b);
    const line = (p, w) => { g.strokeStyle = INK; g.lineWidth = w; g.lineCap = g.lineJoin = 'round'; g.beginPath(); p.forEach((q, i) => i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])); g.stroke(); };
    basics(() => { paper('#1b2a44'); items.filter(it => it.s).forEach(it => { g.globalAlpha = .55; line(it.s, 3); g.globalAlpha = 1; }); items.filter(it => it.p).forEach(it => line(it.p, 6)); if (pts) line(pts, 6); if (from && at) { g.globalAlpha = .55; line([from, at], 3); g.globalAlpha = 1; } sky.forEach(star); });
    const join = (a, b) => { if (a !== b && !items.some(it => it.s && it.s.includes(a) && it.s.includes(b))) items.push({ s: [a, b] }); };
    const label = () => { main.textContent = free ? 'Tool: Draw' : 'Tool: Join stars'; main.setAttribute('aria-pressed', free); }; label(); main.onclick = () => { free = !free; label(); msg(free ? 'Now draw the creature around your lines.' : 'Drag from one star to the next.'); };
    drag(p => { if (free) pts = [p]; else { from = near(p); at = p; } }, p => { if (free) { pts?.push(p); draw(); return; } if (!from) return; at = p; const s = near(p); if (s !== from && Math.hypot(s[0] - p[0], s[1] - p[1]) < 34) { join(from, s); from = s; } draw(); },
      () => { if (free) { if (pts?.length > 1) items.push({ p: pts }); } else if (from) { const n = items.filter(it => it.s).length; msg(n < 3 ? 'Keep going from star to star.' : n < 8 ? 'Do you see something yet? Change the tool and draw it.' : 'That is a lot of lines. The old constellations often have only a few.'); } pts = from = at = null; draw(); });
    $('#clear').textContent = 'New sky'; $('#clear').onclick = () => { items.length = 0; fresh(); draw(); };
    fill.textContent = 'Show me one'; fill.onclick = () => { items.length = 0; const D = [[96, 330, 12], [196, 306, 12], [270, 326, 12], [362, 352, 9], [386, 440, 12], [520, 446, 12], [534, 338, 13]], B = [[640, 300, 7], [716, 330, 7], [650, 396, 6], [560, 560, 7], [600, 650, 7], [400, 580, 7], [370, 660, 7]]; sky = [...D, ...B, [90, 100, 6], [330, 120, 7], [620, 110, 6], [180, 560, 6], [120, 700, 7], [720, 520, 6], [480, 200, 5]];
      const L = (...i) => i.slice(1).forEach((k, j) => join(sky[i[j]], sky[k])); L(0, 1, 2, 3, 4, 5, 6, 3); L(6, 7, 8, 9, 5); L(5, 10, 11); L(4, 12, 13);
      for (const d of [[[84, 322], [150, 286], [230, 288], [330, 316], [420, 292], [520, 288], [580, 262], [596, 226], [628, 250], [690, 268], [762, 320], [752, 350], [690, 366], [676, 420], [640, 470], [624, 560], [650, 662], [640, 690], [572, 690], [548, 580], [520, 512], [446, 520], [430, 590], [424, 690], [350, 700], [330, 680], [350, 590], [326, 500], [318, 400], [250, 366], [150, 352], [84, 340], [84, 322]]]) items.push({ p: cr(d) }); draw(); msg('The Great Bear, with seven bright stars most people know as the Big Dipper. The handle is the tail.'); };
    const cr = p => { const o = []; for (let i = 0; i < p.length - 1; i++) { const a = p[Math.max(0, i - 1)], b = p[i], c = p[i + 1], d = p[Math.min(p.length - 1, i + 2)]; for (let k = 0; k < 6; k++) { const t = k / 6; o.push([0, 1].map(j => .5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3))); } } o.push(p.at(-1)); return o; };
    fresh(); { const a = near([300, 300]), b = near([440, 380]); join(a, b); } draw();
  }

  // painted cotton: whatever is under the wax keeps its color when the cloth is dyed
  if (P.mode === 'resist') {
    let pts = null, bare = false; const DYE = [['red', '#b4303a'], ['blue', '#2f5d86']], W = document.createElement('canvas'); W.width = W.height = 800; const q = W.getContext('2d');
    const curve = (c, p, w) => { c.lineWidth = w; c.lineCap = c.lineJoin = 'round'; c.beginPath(); p.forEach((a, i) => i ? c.lineTo(...a) : c.moveTo(...a)); if (p.length < 2) c.lineTo(p[0][0] + .1, p[0][1]); c.stroke(); };
    const dips = () => items.filter(it => it.dip).length;
    basics(() => { paper('#f4ead6'); q.clearRect(0, 0, 800, 800); const all = pts ? [...items, { p: pts }] : items;
      for (const it of all) if (it.p) { q.strokeStyle = '#000'; curve(q, it.p, 26); } else { const c = document.createElement('canvas'); c.width = c.height = 800; const k = c.getContext('2d'); k.fillStyle = DYE[it.dip - 1][1]; k.fillRect(0, 0, 800, 800); k.globalCompositeOperation = 'destination-out'; k.drawImage(W, 0, 0); g.globalCompositeOperation = 'multiply'; g.globalAlpha = .92; g.drawImage(c, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }
      if (!bare) for (const it of all) if (it.p) { g.globalAlpha = .75; g.strokeStyle = '#e0a93f'; curve(g, it.p, 26); g.globalAlpha = .5; g.strokeStyle = '#fbe3a4'; curve(g, it.p.map(([x, y]) => [x - 4, y - 5]), 6); g.globalAlpha = 1; } });
    const label = () => { const n = dips(); main.textContent = bare ? 'Start a new cloth' : n < 2 ? `Dip it in ${DYE[n][0]}` : 'Melt the wax'; main.setAttribute('aria-pressed', false); };
    drag(p => { if (bare) return msg('The wax is gone. Start a new cloth to make another.'); pts = [p]; draw(); }, p => { if (!pts) return; pts.push(p); draw(); }, () => { if (pts) { items.push({ p: pts }); pts = null; draw(); msg(dips() ? 'This wax sits on top of the color, so it will save the color underneath.' : 'This part will stay the color of the cloth.'); } });
    main.onclick = () => { const n = dips(); if (bare) { items.length = 0; bare = false; } else if (n < 2) { items.push({ dip: n + 1 }); msg(n ? 'Blue over red goes nearly black. Now melt the wax and look.' : 'All red, except under the wax. Now draw on top of the red.'); } else { bare = true; msg('White from the first wax, red from the second. The rest got both dyes.'); } label(); draw(); };
    const undo = $('#undo').onclick; $('#undo').onclick = () => { if (bare) bare = false; else undo(); label(); draw(); }; $('#clear').onclick = () => { items.length = 0; bare = false; label(); draw(); };
    const petal = (x, y, r, a, b) => Array.from({ length: 13 }, (_, i) => { const t = i / 12 * Math.PI * 2; return [x + Math.cos(a) * (r + b * Math.cos(t)) - Math.sin(a) * b * .55 * Math.sin(t), y + Math.sin(a) * (r + b * Math.cos(t)) + Math.cos(a) * b * .55 * Math.sin(t)]; });
    const flower = (x, y, r) => Array.from({ length: 8 }, (_, i) => ({ p: petal(x, y, r, i * Math.PI / 4, r * .45) })), dot = (x, y) => ({ p: [[x, y]] });
    fill.textContent = 'Show me one'; fill.onclick = () => { items.length = 0; items.push(...flower(400, 300, 130), { p: [[400, 470], [380, 600], [420, 790]] }, { p: [[392, 610], [280, 560], [200, 600], [290, 640], [392, 612]] }, ...[80, 180, 620, 720].flatMap(x => [dot(x, 80), dot(x, 740)]), { dip: 1 }, { p: petal(400, 300, 0, 0, 40) }, ...Array.from({ length: 8 }, (_, i) => ({ p: [[400 + 60 * Math.cos(i * Math.PI / 4), 300 + 60 * Math.sin(i * Math.PI / 4)], [400 + 160 * Math.cos(i * Math.PI / 4), 300 + 160 * Math.sin(i * Math.PI / 4)]] })), { p: [[425, 640], [540, 560], [640, 590], [560, 660], [430, 650]] }, ...[80, 180, 620, 720].flatMap(x => [dot(x, 160), dot(x, 660)]), { dip: 2 }); bare = true; label(); draw(); msg('Two waxes and two dyes. The big cloths took many more rounds than this.'); };
    items.push({ p: petal(400, 380, 0, 0, 130) }); label(); draw();
  }

  // a tile: drag for a leaf with teeth, tap for a flower, then fire it
  if (P.mode === 'saz') {
    let pts = null, fired = false; const cut = (c, k) => { const n = parseInt(c.slice(1), 16); return `rgb(${[n >> 16, n >> 8 & 255, n & 255].map(v => Math.round(v * k + 190 * (1 - k)))})`; }, col = c => fired ? c : cut(c, .42), INK = () => fired ? '#1d2c5e' : '#7d7f8a';
    const leaf = it => { const p = it.p, n = 26, len = [0]; for (let i = 1; i < p.length; i++) len.push(len[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1])); const L = len.at(-1) || 1, at = t => { const d = t * L; let i = 1; while (i < p.length - 1 && len[i] < d) i++; const k = (d - len[i - 1]) / ((len[i] - len[i - 1]) || 1); return [p[i - 1][0] + (p[i][0] - p[i - 1][0]) * k, p[i - 1][1] + (p[i][1] - p[i - 1][1]) * k]; };
      const A = [], B = []; for (let i = 0; i <= n; i++) { const t = i / n, a = at(Math.max(0, t - .04)), b = at(Math.min(1, t + .04)), c = at(t), h = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / h, ny = (b[0] - a[0]) / h, w = L * .15 * Math.sin(Math.PI * t ** .8) * (i % 2 ? 1.22 : .86), f = i % 2 ? L * .02 : 0; A.push([c[0] + nx * w + (b[0] - a[0]) / h * f, c[1] + ny * w + (b[1] - a[1]) / h * f]); B.unshift([c[0] - nx * w + (b[0] - a[0]) / h * f, c[1] - ny * w + (b[1] - a[1]) / h * f]); }
      g.beginPath(); [...A, ...B].forEach((c, i) => i ? g.lineTo(...c) : g.moveTo(...c)); g.closePath(); g.fillStyle = col(C[it.c][1]); g.fill(); g.strokeStyle = INK(); g.lineWidth = 6; g.lineJoin = g.lineCap = 'round'; g.stroke(); g.strokeStyle = fired ? '#fbfaf4' : '#e9e6dd'; g.lineWidth = 7; g.beginPath(); for (let i = 3; i <= 23; i++) { const c = at(i / n); i > 3 ? g.lineTo(...c) : g.moveTo(...c); } g.stroke(); };
    const bloom = it => { const [x, y] = it.p[0]; g.strokeStyle = INK(); g.lineWidth = 5; for (let i = 0; i < 5; i++) { const a = i * Math.PI * .4 - Math.PI / 2; g.beginPath(); g.arc(x + 27 * Math.cos(a), y + 27 * Math.sin(a), 21, 0, 7); g.fillStyle = col(C[it.c][1]); g.fill(); g.stroke(); g.beginPath(); g.arc(x + 25 * Math.cos(a), y + 25 * Math.sin(a), 8, 0, 7); g.fillStyle = fired ? '#fbfaf4' : '#e9e6dd'; g.fill(); } g.beginPath(); g.arc(x, y, 12, 0, 7); g.fillStyle = col(it.c === 2 ? '#2f55a4' : '#c4482a'); g.fill(); g.stroke(); };
    basics(() => { paper(fired ? '#fbfaf4' : '#e9e6dd'); items.forEach(it => it.p.length > 1 ? leaf(it) : bloom(it)); if (pts?.length > 2) leaf({ p: pts, c: ci }); if (fired) { const G = g.createLinearGradient(0, 0, 800, 800); G.addColorStop(.18, 'rgba(255,255,255,0)'); G.addColorStop(.3, 'rgba(255,255,255,.3)'); G.addColorStop(.36, 'rgba(255,255,255,0)'); g.fillStyle = G; g.fillRect(0, 0, 800, 800); } g.strokeStyle = fired ? '#b9b6aa' : '#cfcbc0'; g.lineWidth = 10; g.strokeRect(5, 5, 790, 790); });
    const label = () => { main.textContent = fired ? 'Take a new tile' : 'Glaze and fire it'; main.setAttribute('aria-pressed', false); };
    drag(p => { if (fired) return msg('This one is finished. Take a new tile to make another.'); pts = [p]; }, p => { if (!pts || Math.hypot(p[0] - pts.at(-1)[0], p[1] - pts.at(-1)[1]) < 8) return; pts.push(p); draw(); }, () => { if (!pts) return; const L = Math.hypot(pts.at(-1)[0] - pts[0][0], pts.at(-1)[1] - pts[0][1]); items.push({ p: pts.length > 2 && L > 60 ? pts : [pts[0]], c: ci }); pts = null; draw(); msg(items.length < 3 ? 'Drag for a leaf, tap for a flower. Bend your leaves.' : 'The colors look like chalk now. Put it in the kiln and see.'); });
    main.onclick = () => { fired = !fired; if (!fired) items.length = 0; label(); draw(); msg(fired ? 'The glaze turns to glass and the colors wake up. The painter had to know that in advance.' : 'A clean white tile.'); };
    const undo = $('#undo').onclick; $('#undo').onclick = () => { if (fired) { fired = false; label(); draw(); } else undo(); }; $('#clear').onclick = () => { items.length = 0; fired = false; label(); draw(); };
    const arc = (a, b, c) => Array.from({ length: 24 }, (_, i) => { const t = i / 23, u = 1 - t; return [0, 1].map(k => u * u * a[k] + 2 * u * t * b[k] + t * t * c[k]); });
    fill.textContent = 'Show me one'; fill.onclick = () => { items.length = 0; items.push({ p: arc([60, 250], [360, 260], [740, 620]), c: 1 }, { p: arc([780, 40], [560, 120], [500, 330]), c: 2 }, { p: arc([40, 760], [260, 700], [300, 520]), c: 2 }, ...[[130, 110], [270, 90], [380, 180], [650, 420], [430, 690], [560, 730], [690, 740], [110, 480]].map(p => ({ p: [p], c: 0 }))); fired = true; label(); draw(); msg('One long leaf, two short ones, and small flowers in the gaps. It could go on forever in every direction.'); };
    items.push({ p: arc([150, 520], [380, 200], [660, 400]), c: 1 }); label(); draw();
  }

  // a paper profile: pull on the face and see how little it takes to become someone else
  if (P.mode === 'profile') {
    let hollow = false, k = -1, past = []; const PTS = [[430, 60], [300, 120], [262, 220], [252, 285], [276, 318], [206, 410], [262, 436], [240, 474], [258, 496], [242, 528], [270, 556], [250, 616], [300, 664], [420, 670]], NAME = ['', 'hair', 'forehead', 'forehead', 'bridge of the nose', 'nose', 'lip', 'lips', 'mouth', 'lips', 'chin', 'chin', 'jaw', 'neck'], REST = [[446, 720], [360, 800], [800, 800], [720, 740], [600, 700], [590, 620], [640, 480], [664, 320], [630, 170], [540, 80]]; let p = PTS.map(a => [...a]);
    const show = () => { const ink = '#171514', card = '#f1e4cd'; g.fillStyle = hollow ? ink : card; g.fillRect(0, 0, 800, 800); if (hollow) { g.fillStyle = card; g.fillRect(40, 30, 720, 770); } const a = [...p, ...REST], n = a.length; g.beginPath(); g.moveTo(...a[0]); for (let i = 0; i < n; i++) { const [w, x, y, z] = [-1, 0, 1, 2].map(d => a[(i + d + n) % n]), s = i > 2 && i < 12 ? .13 : .17; g.bezierCurveTo(x[0] + (y[0] - w[0]) * s, x[1] + (y[1] - w[1]) * s, y[0] - (z[0] - x[0]) * s, y[1] - (z[1] - x[1]) * s, ...y); } g.fillStyle = ink; g.fill(); if (hollow) { g.strokeStyle = 'rgba(80,60,40,.45)'; g.lineWidth = 3; g.stroke(); }
      if (k > 0) { g.strokeStyle = '#c0392b'; g.lineWidth = 4; g.beginPath(); g.arc(...p[k], 16, 0, 7); g.stroke(); } };
    drag(q => { k = 1; for (let i = 1; i < 14; i++) if (Math.hypot(p[i][0] - q[0], p[i][1] - q[1]) < Math.hypot(p[k][0] - q[0], p[k][1] - q[1])) k = i; past.push(p.map(a => [...a])); show(); }, q => { if (k < 1) return; const o = PTS[k]; p[k] = [Math.max(o[0] - 130, Math.min(o[0] + 110, q[0])), Math.max(p[k - 1][1] + 8, Math.min((p[k + 1]?.[1] ?? 700) - 8, q[1]))]; show(); }, () => { if (k > 0) msg(`You moved the ${NAME[k]}. ${k === 5 ? 'Now it is somebody else.' : 'Look at the whole face again. Who is it?'}`); k = -1; show(); });
    main.textContent = 'Cut a hole instead'; main.onclick = () => { hollow = !hollow; main.textContent = hollow ? 'Cut out the face' : 'Cut a hole instead'; main.setAttribute('aria-pressed', hollow); show(); msg(hollow ? 'Some cutters threw the face away, kept the hole and laid it over black paper.' : 'Back to black paper on a pale card.'); };
    fill.textContent = 'Somebody else'; fill.onclick = () => { past.push(p.map(a => [...a])); const nose = rnd(-60, 45), chin = rnd(-40, 45); p = PTS.map(([x, y], i) => [x + (i === 5 ? nose : i >= 10 && i < 12 ? chin + rnd(-8, 8) : i > 0 && i < 13 ? rnd(-16, 16) : 0), y + (i === 5 ? rnd(-22, 16) : i > 0 && i < 13 ? rnd(-5, 5) : 0)]); show(); msg('Someone new. Most of it is the nose and the chin.'); };
    $('#undo').onclick = () => { if (past.length) { p = past.pop(); show(); } }; $('#clear').textContent = 'Start again'; $('#clear').onclick = () => { p = PTS.map(a => [...a]); past = []; show(); }; show();
  }

  // irises on gold: one plant, over and over, and the rhythm is up to you
  if (P.mode === 'iris') {
    let bridge = false, last = null; const h = n => { const s = Math.sin(n * 91.7) * 43758.5; return s - Math.floor(s); };
    const gold = () => { for (let y = 0; y < 5; y++) for (let x = 0; x < 5; x++) { const v = h(x * 7 + y * 13 + 1); g.fillStyle = `rgb(${212 + v * 14 | 0},${174 + v * 14 | 0},${98 + v * 12 | 0})`; g.fillRect(x * 160, y * 160, 160, 160); } };
    const plant = ({ x, y, s }) => { for (let i = 0; i < 7; i++) { const a = (i - 3) * 13 + (h(s + i) - .5) * 14, L = 190 + h(s + i * 3) * 90; g.fillStyle = i % 3 ? '#2f7d57' : '#27694a'; g.beginPath(); g.moveTo(x + (i - 3) * 9 - 9, y + 250); g.quadraticCurveTo(x + (i - 3) * 10 - 8, y + 130, x + (i - 3) * 9 + a * 1.4, y + 250 - L); g.quadraticCurveTo(x + (i - 3) * 10 + 14, y + 140, x + (i - 3) * 9 + 10, y + 250); g.fill(); }
      const D = C[0][1], M = C[1][1], el = (dx, dy, a, b, r, c) => { g.fillStyle = c; g.beginPath(); g.ellipse(x + dx, y + dy, a, b, r, 0, 7); g.fill(); }; el(-9, -26, 9, 27, -.35, M); el(11, -25, 9, 27, .4, M); el(0, -30, 9, 29, 0, D); el(-31, 6, 29, 16, -.5, D); el(31, 7, 29, 16, .5, D); el(0, 18, 18, 25, 0, D); el(-20, 0, 12, 6, -.4, M); el(20, 1, 12, 6, .4, M); el(0, 6, 6, 11, 0, M); };
    const boards = () => { g.fillStyle = '#6a6046'; g.beginPath(); [[-10, 470], [180, 470], [430, 180], [620, 180], [810, -40], [810, 60], [650, 262], [470, 262], [220, 552], [-10, 552]].forEach((a, i) => i ? g.lineTo(...a) : g.moveTo(...a)); g.fill(); g.strokeStyle = '#4a432f'; g.lineWidth = 5; g.stroke(); };
    basics(() => { gold(); if (bridge) boards(); [...items].sort((a, b) => a.y - b.y).forEach(plant); });
    const add = p => { items.push({ x: p[0], y: p[1], s: items.length * 5 + 1 }); last = p; draw(); };
    drag(add, p => { if (last && Math.hypot(p[0] - last[0], p[1] - last[1]) > 92) add(p); }, () => { const n = items.length, ys = items.map(i => i.y), flat = Math.max(...ys) - Math.min(...ys) < 60; msg(n < 4 ? 'Keep going. Use the same flower again.' : flat ? 'All at one height. Let some of them climb.' : n < 12 ? 'Same flower every time, and it still moves. That is the spacing.' : 'Stop here and look at the empty gold. It is doing half of the work.'); last = null; });
    main.textContent = 'Add the bridge'; main.onclick = () => { bridge = !bridge; main.textContent = bridge ? 'Take out the bridge' : 'Add the bridge'; main.setAttribute('aria-pressed', bridge); draw(); msg(bridge ? 'One hard diagonal behind all those soft shapes.' : 'Just the flowers and the gold.'); };
    fill.textContent = 'Show me one'; fill.onclick = () => { items.length = 0; [[60, 640], [140, 600], [225, 640], [290, 540], [360, 480], [440, 505], [500, 410], [580, 360], [660, 385], [730, 300], [70, 150], [150, 120]].forEach(([x, y], i) => items.push({ x, y, s: i * 5 + 1 })); bridge = true; main.textContent = 'Take out the bridge'; main.setAttribute('aria-pressed', true); draw(); msg('They climb like a tune. There is no water and no ground, and you don\'t miss them.'); };
    items.push({ x: 250, y: 380, s: 1 }); draw();
  }

  // brass relief: every stroke is a raised ridge, and the light finds it
  if (P.mode === 'relief') {
    let pts = null, a = -2.3, base = null; const N = 400, hc = document.createElement('canvas'); hc.width = hc.height = N; const q = hc.getContext('2d', { willReadFrequently: true }), out = g.createImageData(N, N), oc = document.createElement('canvas'); oc.width = oc.height = N; const o = oc.getContext('2d');
    const rise = it => { q.lineCap = q.lineJoin = 'round'; const w = it.w || 17; for (let i = 0; i < 5; i++) { q.strokeStyle = `rgba(255,255,255,${.16 + i * .06})`; q.lineWidth = w * (1 - i * .19); q.beginPath(); it.p.forEach((c, j) => j ? q.lineTo(c[0] / 2, c[1] / 2) : q.moveTo(c[0] / 2, c[1] / 2)); if (it.p.length < 2) q.lineTo(it.p[0][0] / 2 + .1, it.p[0][1] / 2); if (it.f) { q.closePath(); q.fillStyle = q.strokeStyle; q.fill(); } q.stroke(); } };
    const clean = () => { q.fillStyle = '#000'; q.fillRect(0, 0, N, N); for (let i = 0; i < 420; i++) { q.fillStyle = `rgba(255,255,255,${.05 + .05 * (i % 3)})`; q.beginPath(); q.arc(i * 53.7 % N, i * 97.3 % N, 1.6, 0, 7); q.fill(); } };
    const light = () => { const d = q.getImageData(0, 0, N, N).data, e = out.data, lx = Math.cos(a), ly = Math.sin(a), H = (x, y) => d[(Math.max(0, Math.min(N - 1, y)) * N + Math.max(0, Math.min(N - 1, x))) * 4]; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const dx = (H(x + 1, y) - H(x - 1, y)) / 38, dy = (H(x, y + 1) - H(x, y - 1)) / 38, L = Math.hypot(dx, dy, 1), s = Math.max(0, (-dx * lx - dy * ly) * .75 + .62) / L, z = .5 + H(x, y) / 510, v = Math.min(1.25, s * (.72 + z * .45)), i = (y * N + x) * 4, k = v > .92 ? (v - .92) * 2.4 : 0; e[i] = Math.min(255, 40 + 150 * v + 90 * k); e[i + 1] = Math.min(255, 24 + 104 * v + 95 * k); e[i + 2] = Math.min(255, 14 + 56 * v + 80 * k); e[i + 3] = 255; } o.putImageData(out, 0, 0); g.imageSmoothingEnabled = true; g.drawImage(oc, 0, 0, 800, 800); };
    basics(() => { clean(); items.forEach(rise); if (pts) rise({ p: pts }); light(); });
    let busy = false; const soon = () => { if (busy) return; busy = true; requestAnimationFrame(() => { busy = false; draw(); }); };
    drag(p => { pts = [p]; soon(); }, p => { if (!pts || Math.hypot(p[0] - pts.at(-1)[0], p[1] - pts.at(-1)[1]) < 6) return; pts.push(p); soon(); }, () => { if (pts) { items.push({ p: pts }); pts = null; draw(); msg(items.length < 3 ? 'You are not drawing a line. You are raising the metal.' : 'Move the light and watch the same lines change.'); } });
    main.textContent = 'Move the light'; main.onclick = () => { a += Math.PI / 2; light(); msg('Same brass, new light. In the palace the sun did this all day long.'); };
    const E = (x, y, r, s, t0 = 0, t1 = Math.PI * 2) => Array.from({ length: 30 }, (_, i) => { const t = t0 + (t1 - t0) * i / 29; return [x + r * Math.cos(t), y + s * Math.sin(t)]; });
    fill.textContent = 'Show me one'; fill.onclick = () => { items.length = 0; items.push({ p: E(400, 390, 150, 190), f: 1, w: 40 }, { p: E(335, 365, 44, 22), w: 12 }, { p: E(465, 365, 44, 22), w: 12 }, { p: [[335, 365]], w: 18 }, { p: [[465, 365]], w: 18 }, { p: [[400, 350], [400, 440]], w: 22 }, { p: [[372, 446], [428, 446]], w: 22 }, { p: E(400, 500, 56, 16), w: 14 }, ...[-1, 0, 1].map(i => ({ p: [[335 + i * 16, 300], [335 + i * 16, 325]], w: 8 })), ...[-1, 0, 1].map(i => ({ p: [[465 + i * 16, 300], [465 + i * 16, 325]], w: 8 })), ...[0, 1, 2].map(i => ({ p: E(400, 280 - i * 34, 170 - i * 22, 60, Math.PI * 1.02, Math.PI * 1.98), w: 18 })), ...[0, 1, 2, 3, 4].map(i => ({ p: E(400, 590 + i * 30, 120 + i * 9, 26, .15, Math.PI - .15), w: 17 })), ...[90, 710].flatMap(x => [140, 400, 660].flatMap(y => [0, 1.57, 3.14, 4.71].map(t => ({ p: E(x + 26 * Math.cos(t + .78), y + 26 * Math.sin(t + .78), 20, 20), w: 7 }))))); draw(); msg('Big eyes, a high collar of beads and flowers in the background. All of it raised, nothing drawn.'); };
    items.push({ p: E(400, 400, 170, 170) }); draw();
  }

  // move the moon: everything near turns into a dark shape
  if (P.mode === 'moon') {
    let m = [470, 330], two = true, past = []; const mx = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t)), rgb = (c, al = 1) => `rgba(${c},${al})`;
    const poly = (p, c) => { g.fillStyle = c; g.beginPath(); p.forEach((a, i) => i ? g.lineTo(...a) : g.moveTo(...a)); g.fill(); };
    const limb = (x, y, a, L, w, d, s) => { const x2 = x + Math.cos(a) * L, y2 = y + Math.sin(a) * L; g.lineWidth = w; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a - .3) * L * .5, y + Math.sin(a - .3) * L * .5, x2, y2); g.stroke(); if (d) for (let i = 0; i < 2 + (d > 2); i++) { const v = Math.sin(s * 12.9 + i * 78.2 + d * 3.7), t = .55 + .45 * i / 2; limb(x + (x2 - x) * t, y + (y2 - y) * t, a + (i % 2 ? .62 : -.5) + v * .22, L * (.62 + v * .06), w * .56, d - 1, s * 1.7 + i + 1); } };
    const man = (x, y, s) => { g.beginPath(); g.moveTo(x - 26 * s, y); g.bezierCurveTo(x - 30 * s, y - 70 * s, x - 26 * s, y - 118 * s, x - 9 * s, y - 126 * s); g.lineTo(x + 9 * s, y - 126 * s); g.bezierCurveTo(x + 26 * s, y - 118 * s, x + 30 * s, y - 70 * s, x + 26 * s, y); g.fill(); g.beginPath(); g.arc(x, y - 140 * s, 14 * s, 0, 7); g.fill(); g.beginPath(); g.ellipse(x, y - 150 * s, 21 * s, 8 * s, -.1, 0, 7); g.fill(); };
    const show = () => { const low = Math.max(0, Math.min(1, (m[1] - 90) / 470)), top = mx([70, 84, 122], [104, 82, 104], low), bot = mx([150, 156, 176], [232, 176, 112], low), G = g.createLinearGradient(0, 0, 0, 620); G.addColorStop(0, rgb(top)); G.addColorStop(1, rgb(bot)); g.fillStyle = G; g.fillRect(0, 0, 800, 800);
      const lit = mx([238, 240, 236], [255, 226, 160], low), R = g.createRadialGradient(...m, 20, ...m, 330); R.addColorStop(0, rgb(lit, .85)); R.addColorStop(.25, rgb(lit, .34)); R.addColorStop(1, rgb(lit, 0)); g.fillStyle = R; g.fillRect(0, 0, 800, 800); g.fillStyle = rgb(mx([252, 252, 246], [255, 244, 208], low)); g.beginPath(); g.arc(...m, 27, 0, 7); g.fill();
      poly([[0, 560], [120, 520], [260, 548], [420, 500], [560, 532], [700, 494], [800, 520], [800, 800], [0, 800]], rgb(mx(bot, [40, 38, 44], .55))); poly([[0, 610], [160, 590], [330, 624], [520, 596], [800, 640], [800, 800], [0, 800]], rgb(mx(bot, [30, 26, 26], .82)));
      const K = '#1b1614'; poly([[0, 640], [180, 610], [360, 650], [600, 700], [800, 680], [800, 800], [0, 800]], K); g.strokeStyle = g.fillStyle = K; g.lineCap = 'round'; limb(690, 720, -1.95, 260, 56, 0, 1); limb(604, 500, -2.5, 210, 30, 4, 2); limb(620, 520, -1.35, 230, 32, 4, 5); limb(650, 600, -.6, 150, 20, 3, 8); if (two) { man(236, 640, 1.05); man(292, 648, 1.15); } };
    const go = p => { m = [Math.max(30, Math.min(770, p[0])), Math.max(40, Math.min(610, p[1]))]; show(); };
    drag(p => { past.push([...m]); go(p); }, go, p => { if (p) msg(m[1] > 520 ? 'Half behind the hill. It is warm down here, and the tree goes almost black.' : m[1] < 170 ? 'High up it turns cold and white. The mood is gone too.' : Math.abs(m[0] - 264) < 60 && two ? 'Right behind them. Now you can\'t look anywhere else.' : 'Low and warm. Nothing near it has any detail left, and you still know what everything is.'); });
    main.textContent = 'Take out the people'; main.onclick = () => { two = !two; main.textContent = two ? 'Take out the people' : 'Bring them back'; main.setAttribute('aria-pressed', !two); show(); msg(two ? 'Now you are standing behind them, looking at the same thing.' : 'A nice view, with nobody in it. Does it feel different?'); };
    fill.textContent = 'Where he put it'; fill.onclick = () => { past.push([...m]); m = [376, 472]; show(); msg('Low, between the people and the tree. Everything leans toward it.'); };
    $('#undo').onclick = () => { if (past.length) { m = past.pop(); show(); } }; $('#clear').textContent = 'Start again'; $('#clear').onclick = () => { m = [470, 330]; two = true; main.textContent = 'Take out the people'; show(); }; m = [520, 120]; show();
  }

  // distance: the higher you tap, the farther away it is, so trees get small and pale
  if (P.mode === 'haze') {
    let air = true, last = null; const mx = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t)), rgb = c => `rgb(${c})`, SKY = [206, 212, 214], near = [44, 66, 34];
    const hill = (y, a, s, c) => { g.fillStyle = c; g.beginPath(); g.moveTo(0, 800); for (let x = 0; x <= 800; x += 20) g.lineTo(x, y + a * Math.sin(x / 130 + s) + a * .5 * Math.sin(x / 61 + s * 2)); g.lineTo(800, 800); g.fill(); };
    const tree = ([x, y]) => { const d = Math.max(0, Math.min(1, (y - 300) / 470)), h = 14 + 190 * d ** 1.5, c = air ? mx(SKY, near, .3 + .7 * d) : near; g.fillStyle = rgb(c); g.fillRect(x - h * .035, y - h * .3, h * .07, h * .3); for (const [dx, dy, r] of [[0, -.72, .27], [-.17, -.5, .23], [.18, -.52, .22], [0, -.42, .24]]) { g.beginPath(); g.arc(x + dx * h, y + dy * h, r * h, 0, 7); g.fill(); } };
    basics(() => { const G = g.createLinearGradient(0, 0, 0, 340); G.addColorStop(0, '#9fb0bf'); G.addColorStop(1, '#e6dccb'); g.fillStyle = G; g.fillRect(0, 0, 800, 800); [[290, 22, 1, .12], [350, 20, 3, .3], [440, 22, 5, .5], [560, 22, .4, .72], [680, 18, 2, .95]].forEach(([y, a, s, t]) => hill(y, a, s, rgb(air ? mx(SKY, [92, 112, 52], t) : [92, 112, 52]))); [...items].sort((a, b) => a[1] - b[1]).forEach(tree); });
    const add = p => { if (p[1] < 300) return msg('That is the sky. Try a little lower.'); items.push(p); last = p; draw(); msg(items.length < 4 ? 'Higher up is farther away. Tap near the top, then near the bottom.' : 'Same tree every time. Only the size and the color change.'); };
    drag(add, p => { if (last && p[1] >= 300 && Math.hypot(p[0] - last[0], p[1] - last[1]) > 50) add(p); }, () => { last = null; });
    main.textContent = 'Take out the air'; main.onclick = () => { air = !air; main.textContent = air ? 'Take out the air' : 'Put the air back'; main.setAttribute('aria-pressed', !air); draw(); msg(air ? 'Miles again, just from paler color.' : 'Same trees, same sizes, and it closed up like a wall.'); };
    fill.textContent = 'Show me one'; fill.onclick = () => { items.length = 0; items.push(...[[90, 330], [180, 322], [430, 345], [620, 335], [700, 328], [250, 420], [520, 430], [560, 424], [740, 440], [120, 540], [660, 560], [420, 545], [130, 760], [290, 780]]); air = true; main.textContent = 'Take out the air'; main.setAttribute('aria-pressed', false); draw(); msg('One dark tree in front, and everything behind it a little paler. That is most of the trick.'); };
    items.push([560, 640]); draw();
  }

  // weaving: every line turns into steps, because a loom only goes up and across
  if (P.mode === 'weave') {
    const N = 25, S = 800 / N; let woven = 0, on = false, last = null, raf = 0; const grid = () => { const m = new Map(); items.flat().forEach(([x, y, c]) => m.set(x + ',' + y, c)); return m; };
    const tone = (c, k) => { const n = parseInt(c.slice(1), 16); return `rgb(${[n >> 16, n >> 8 & 255, n & 255].map(v => Math.min(255, Math.round(v * k)))})`; };
    const show = () => { const m = grid(); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const c = C[m.get(x + ',' + y) ?? 0][1], w = N - y <= woven; g.fillStyle = w ? tone(c, .72) : c; g.fillRect(x * S, y * S, S + 1, S + 1); if (w) for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) { g.fillStyle = tone(c, 1.02 + ((x * 7 + y * 3 + i * 5 + j) % 5) * .025); g.beginPath(); g.ellipse(x * S + S * (.25 + j * .5), y * S + S * (.125 + i * .25), S * .25, S * .105, 0, 0, 7); g.fill(); } else { g.strokeStyle = 'rgba(0,0,0,.07)'; g.lineWidth = 1; g.strokeRect(x * S, y * S, S, S); } } };
    basics(show); const cell = p => p.map(v => Math.max(0, Math.min(N - 1, Math.floor(v / S))));
    const put = ([x, y]) => items.at(-1).push([x, y, ci]);
    drag(p => { cancelAnimationFrame(raf); woven = 0; last = cell(p); items.push([]); put(last); show(); }, p => { const q = cell(p); if (!last) return; while (last[0] !== q[0] || last[1] !== q[1]) { const dx = q[0] - last[0], dy = q[1] - last[1]; last = Math.abs(dx) >= Math.abs(dy) ? [last[0] + Math.sign(dx), last[1]] : [last[0], last[1] + Math.sign(dy)]; put(last); } show(); }, () => { last = null; msg('Slanted lines turn into stairs. Threads go up and across, never at an angle.'); });
    main.textContent = 'Weave it'; main.onclick = () => { cancelAnimationFrame(raf); woven = 0; const go = () => { woven++; show(); if (woven < N) raf = requestAnimationFrame(() => setTimeout(go, 24)); else msg('Row by row, from the bottom. On a real loom every row is passed through by hand.'); }; go(); };
    const undo = $('#undo').onclick, clear = $('#clear').onclick; $('#undo').onclick = () => { cancelAnimationFrame(raf); woven = 0; undo(); }; $('#clear').onclick = () => { cancelAnimationFrame(raf); woven = 0; clear(); };
    const CAT = ['....2.....2......', '...212...212.....', '...2112.2112.....', '...211121112.....', '...213111312.....', '...211111112.....', '.222.2111112.....', '2112..21312......', '21122.21112......', '.21112111112.....', '..211131313122...', '...21113131311222', '...2113131313112.', '..21131313111222.', '..2131311122.....', '..21131122.......', '..213112.........', '..211122.........', '..213112..22222..', '..21131222113112.', '...2113111311312.', '....211131113112.', '.....2222222222..'];
    fill.textContent = 'Show me one'; fill.onclick = () => { cancelAnimationFrame(raf); items.length = 0; items.push(CAT.flatMap((r, y) => [...r].flatMap((c, x) => c === '.' ? [] : [[x + 4, y + 1, +c]]))); woven = N; show(); msg('A cat with a long tail. No curves anywhere, and you can still tell it is a cat.'); };
    items.push([...Array(7)].flatMap((_, i) => [[6 + i, 16 - i, 1], [7 + i, 16 - i, 1]])); show();
  }

  // mended with gold: break the bowl, then join it again without hiding anything
  if (P.mode === 'mend') {
    let gold = false; const K = '#a5472f';
    const bowl = () => { g.beginPath(); g.moveTo(120, 230); g.bezierCurveTo(120, 460, 190, 640, 320, 660); g.lineTo(480, 660); g.bezierCurveTo(610, 640, 680, 460, 680, 230); g.bezierCurveTo(600, 206, 200, 206, 120, 230); g.closePath(); };
    const crack = ([x, y], s) => { let r = s; const R = () => (r = (r * 16807) % 2147483647) / 2147483647, L = [], n = 4 + Math.floor(R() * 2), a0 = R() * 6.28; for (let i = 0; i < n; i++) { let a = a0 + i * 6.28 / n + (R() - .5) * .5, p = [x, y], l = [p]; for (let k = 0; k < 16; k++) { a += (R() - .5) * .7; p = [p[0] + Math.cos(a) * 48, p[1] + Math.sin(a) * 48]; l.push(p); } L.push(l); } return L; };
    const line = (l, dx = 0, dy = 0) => { g.beginPath(); l.forEach((p, i) => i ? g.lineTo(p[0] + dx, p[1] + dy) : g.moveTo(p[0] + dx, p[1] + dy)); g.stroke(); };
    basics(() => { paper('#dcd8d1'); g.fillStyle = 'rgba(60,50,45,.18)'; g.beginPath(); g.ellipse(430, 672, 240, 26, 0, 0, 7); g.fill(); g.fillStyle = '#7d3222'; g.fillRect(318, 650, 164, 34); bowl(); const G = g.createLinearGradient(120, 0, 680, 0); G.addColorStop(0, '#8f3a26'); G.addColorStop(.35, '#c4603f'); G.addColorStop(1, '#7f3321'); g.fillStyle = G; g.fill(); g.save(); bowl(); g.clip(); for (let i = 0; i < 90; i++) { g.fillStyle = i % 3 ? 'rgba(60,20,12,.35)' : 'rgba(240,190,160,.25)'; g.beginPath(); g.arc(120 + i * 137.5 % 560, 210 + i * 89.3 % 450, 2 + i % 3, 0, 7); g.fill(); }
      g.lineCap = g.lineJoin = 'round'; for (const it of items) for (const l of it) { if (gold) { g.strokeStyle = '#7a5313'; g.lineWidth = 15; line(l, 1, 2); g.strokeStyle = '#d3a035'; g.lineWidth = 11; line(l); g.strokeStyle = '#f8e29a'; g.lineWidth = 3; line(l, -2, -2); } else { g.strokeStyle = '#2a0f09'; g.lineWidth = 7; line(l); g.strokeStyle = 'rgba(245,205,180,.5)'; g.lineWidth = 2; line(l, 4, 3); } } g.restore();
      g.fillStyle = '#5e2417'; g.beginPath(); g.ellipse(400, 226, 278, 24, 0, 0, 7); g.fill(); });
    const label = () => { main.textContent = gold ? 'Look at the cracks again' : 'Mend it with gold'; main.setAttribute('aria-pressed', gold); };
    drag(p => { const inside = (bowl(), g.isPointInPath(...p)); if (!inside) return msg('Tap the bowl itself.'); if (items.length > 3) return msg('That is enough breaking. Mend it.'); gold = false; items.push(crack(p, Math.round(p[0] * 7 + p[1] * 131 + items.length * 977 + 3))); label(); draw(); msg('It broke. Nobody chooses where the lines go.'); }, () => { });
    main.onclick = () => { if (!items.length) return msg('There is nothing to mend yet. Tap the bowl.'); gold = !gold; label(); draw(); msg(gold ? 'You didn\'t choose that drawing, and now it is the best part of the bowl.' : 'Before the gold.'); }; const u = $('#undo').onclick, c = $('#clear').onclick; $('#undo').onclick = () => { u(); if (!items.length) gold = false; label(); draw(); }; $('#clear').textContent = 'New bowl'; $('#clear').onclick = () => { gold = false; c(); label(); };
    fill.textContent = 'Show me one'; fill.onclick = () => { items.length = 0; items.push(crack([520, 330], 4242)); gold = true; label(); draw(); msg('One bad day, a lot of patience and a little gold.'); }; items.push(crack([330, 400], 77)); label(); draw();
  }

  // a letter rack: the shadow is what makes flat paper look real
  if (P.mode === 'shadow') {
    let lift = 1, k = -1, off = [0, 0], past = []; const START = [[150, 200, 250, 160, -.12, '#f2ecdc', 1], [420, 170, 210, 270, .3, '#e8b02c', 0], [460, 430, 260, 150, -.22, '#6f8fc0', 1], [200, 470, 200, 130, .16, '#cfe0d4', 0], [330, 330, 140, 90, .05, '#cf6a4c', 0]]; let it = START.map(a => [...a]);
    const show = () => { g.fillStyle = '#a27a3c'; g.fillRect(0, 0, 800, 800); g.lineWidth = 2; for (let i = 0; i < 46; i++) { g.strokeStyle = `rgba(80,50,15,${.05 + .05 * (i % 4)})`; g.beginPath(); g.moveTo(0, i * 18); g.bezierCurveTo(260, i * 18 + 9 * Math.sin(i), 520, i * 18 - 9 * Math.cos(i * 2), 800, i * 18 + 5); g.stroke(); } g.fillStyle = 'rgba(50,28,8,.75)'; g.fillRect(396, 0, 4, 800);
      const D = [0, 7, 26][lift], B = [0, 7, 22][lift]; for (const [x, y, w, h, r, c, st] of it) { g.save(); g.translate(x + w / 2, y + h / 2); g.rotate(r); if (lift) { g.shadowColor = `rgba(35,18,4,${lift > 1 ? .5 : .7})`; g.shadowBlur = B * cv.width / 800; g.shadowOffsetX = g.shadowOffsetY = D * cv.width / 800; } g.fillStyle = c; g.fillRect(-w / 2, -h / 2, w, h); g.shadowColor = 'transparent'; if (lift) { g.fillStyle = 'rgba(255,255,255,.45)'; g.fillRect(-w / 2, -h / 2, w, 3); g.fillRect(-w / 2, -h / 2, 3, h); g.fillStyle = 'rgba(60,35,10,.28)'; g.fillRect(-w / 2, h / 2 - 3, w, 3); g.fillRect(w / 2 - 3, -h / 2, 3, h); } g.strokeStyle = 'rgba(50,40,30,.7)'; g.lineWidth = 3; for (let j = 0; j < 2; j++) { g.beginPath(); for (let i = 0; i <= 30; i++) g[i ? 'lineTo' : 'moveTo'](-w * .32 + w * .5 * i / 30, h * (.02 + j * .2) + Math.sin(i * 1.3 + j) * 5); g.stroke(); } if (st) { g.fillStyle = '#8b2f2a'; g.fillRect(w / 2 - 46, -h / 2 + 14, 32, 38); } g.restore(); }
      const strap = (a, b, c, d) => { g.save(); if (lift) { g.shadowColor = 'rgba(35,18,4,.6)'; g.shadowBlur = 5 * cv.width / 800; g.shadowOffsetX = g.shadowOffsetY = 5 * cv.width / 800; } g.strokeStyle = '#c8607a'; g.lineWidth = 20; g.beginPath(); g.moveTo(a, b); g.lineTo(c, d); g.stroke(); g.restore(); }; strap(130, 140, 670, 670); strap(670, 140, 130, 670); for (const [x, y] of [[130, 140], [670, 140], [130, 670], [670, 670], [400, 405]]) { g.fillStyle = '#2a1c12'; g.beginPath(); g.arc(x, y, 9, 0, 7); g.fill(); if (lift) { g.fillStyle = '#c9b48a'; g.beginPath(); g.arc(x - 3, y - 3, 3, 0, 7); g.fill(); } } };
    const hit = ([x, y], [a, b, w, h, r]) => { const dx = x - a - w / 2, dy = y - b - h / 2; return Math.abs(dx * Math.cos(r) + dy * Math.sin(r)) < w / 2 && Math.abs(dy * Math.cos(r) - dx * Math.sin(r)) < h / 2; };
    drag(p => { k = it.findLastIndex(c => hit(p, c)); if (k < 0) return msg('Pick up one of the letters.'); past.push(it.map(a => [...a])); it.push(...it.splice(k, 1)); k = it.length - 1; off = [p[0] - it[k][0], p[1] - it[k][1]]; show(); }, p => { if (k < 0) return; it[k][0] = Math.max(-60, Math.min(700, p[0] - off[0])); it[k][1] = Math.max(-40, Math.min(720, p[1] - off[1])); show(); }, () => { if (k >= 0) msg(lift ? 'The shadow goes with it, always on the same side. That is why you believe it.' : 'It moved, but it is only a colored shape. Give it a shadow.'); k = -1; });
    const NEXT = ['Add small shadows', 'Lift them higher', 'Take away the shadows']; main.textContent = NEXT[lift]; main.onclick = () => { lift = (lift + 1) % 3; main.textContent = NEXT[lift]; main.setAttribute('aria-pressed', false); show(); msg(['Flat. Same colors, same shapes, and nobody would reach for it.', 'Thin and dark. The paper is lying right on the wood.', 'Wide and soft. Now it floats, and Harnett would say that is too much.'][lift]); };
    fill.textContent = 'Shuffle them'; fill.onclick = () => { past.push(it.map(a => [...a])); it = it.map(a => [rnd(80, 480), rnd(110, 520), a[2], a[3], rnd(-.4, .4), a[5], a[6]]).sort(() => Math.random() - .5); show(); msg('Which one is on top? You can tell without thinking.'); };
    $('#undo').onclick = () => { if (past.length) { it = past.pop(); show(); } }; $('#clear').textContent = 'Start again'; $('#clear').onclick = () => { it = START.map(a => [...a]); lift = 1; main.textContent = NEXT[1]; past = []; show(); }; show();
  }

  // a Persian page: far away means higher up, and nobody has to shrink
  if (P.mode === 'stack') {
    let far = false, last = null; const INK = '#2d2a33';
    const land = () => { g.fillStyle = '#d2a544'; g.fillRect(0, 0, 800, 800); g.fillStyle = '#9a9bbd'; g.beginPath(); g.moveTo(0, 250); [[70, 190], [120, 230], [190, 150], [260, 200], [330, 120], [420, 180], [500, 110], [590, 190], [660, 150], [740, 220], [800, 190]].forEach(([x, y]) => g.quadraticCurveTo(x - 34, y - 34, x, y)); g.lineTo(800, 800); g.lineTo(0, 800); g.fill(); g.strokeStyle = '#2f2c26'; g.lineCap = 'round'; g.lineWidth = 46; g.beginPath(); g.moveTo(230, 330); g.bezierCurveTo(250, 520, 520, 450, 560, 640); g.bezierCurveTo(580, 720, 720, 720, 820, 740); g.stroke(); for (let i = 0; i < 40; i++) { const x = i * 197.3 % 800, y = 280 + i * 113.7 % 500; g.strokeStyle = '#6f7f52'; g.lineWidth = 3; for (const a of [-.5, 0, .5]) { g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.sin(a) * 16, y - Math.cos(a) * 16); g.stroke(); } g.fillStyle = i % 2 ? '#c4553d' : '#f3ead6'; g.beginPath(); g.arc(x, y - 18, 4, 0, 7); g.fill(); } };
    const bird = ({ x, y, c, f }) => { const s = far ? .3 + 1.15 * Math.max(0, (y - 130) / 670) : .9; g.save(); g.translate(x, y); g.scale(s * f, s); g.lineWidth = 4; g.lineJoin = 'round'; g.strokeStyle = INK; g.beginPath(); g.moveTo(-6, 26); g.lineTo(-10, 62); g.moveTo(10, 26); g.lineTo(8, 62); g.stroke(); g.fillStyle = C[c][1]; g.beginPath(); g.moveTo(66, -50); g.lineTo(46, -58); g.bezierCurveTo(30, -76, 8, -62, 14, -40); g.bezierCurveTo(14, -22, -20, -22, -44, 4); g.lineTo(-104, 26); g.lineTo(-98, 40); g.bezierCurveTo(-40, 40, 40, 50, 44, -10); g.bezierCurveTo(46, -28, 44, -36, 48, -46); g.closePath(); g.fill(); g.stroke(); g.lineWidth = 3; for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(16 - i * 8, -8 + i * 8); g.quadraticCurveTo(-20, 6 + i * 8, -56 - i * 6, 20 + i * 4); g.stroke(); } g.fillStyle = '#f7ecd0'; g.beginPath(); g.arc(30, -54, 6, 0, 7); g.fill(); g.fillStyle = INK; g.beginPath(); g.arc(31, -54, 3, 0, 7); g.fill(); g.restore(); };
    basics(() => { land(); [...items].sort((a, b) => a.y - b.y).forEach(bird); });
    const add = p => { items.push({ x: p[0], y: p[1], c: ci, f: items.length % 2 ? -1 : 1 }); last = p; draw(); msg(items.length < 5 ? 'Put one near the top too. It is far away, and it stays the same size.' : 'Nobody is hiding behind anybody. You can see every bird.'); };
    drag(add, p => { if (last && Math.hypot(p[0] - last[0], p[1] - last[1]) > 130) add(p); }, () => { last = null; });
    main.textContent = 'Shrink the far ones'; main.onclick = () => { far = !far; main.textContent = far ? 'Same size again' : 'Shrink the far ones'; main.setAttribute('aria-pressed', far); draw(); msg(far ? 'More like a photo, and now the birds at the back don\'t matter.' : 'Everybody counts the same again.'); };
    fill.textContent = 'Show me one'; fill.onclick = () => { items.length = 0; [[180, 290, 0], [420, 230, 1], [640, 280, 2], [120, 470, 3], [420, 380, 2], [660, 460, 0], [300, 590, 1], [160, 690, 2], [440, 710, 3], [690, 610, 1]].forEach(([x, y, c], i) => items.push({ x, y, c, f: i % 2 ? -1 : 1 })); far = false; main.textContent = 'Shrink the far ones'; main.setAttribute('aria-pressed', false); draw(); msg('A meeting of birds. The page is full, and each of them has room.'); };
    items.push({ x: 400, y: 420, c: 0, f: 1 }); draw();
  }

  // blue and white: gray paint under a glaze, and a plate that repeats what you do
  if (P.mode === 'plate') {
    let pts = null, fired = false; const N = 6; const stroke = (p, c) => { g.strokeStyle = g.fillStyle = c; g.lineCap = g.lineJoin = 'round'; for (let n = 0; n < N; n++) { const a = n * Math.PI * 2 / N, R = ([x, y]) => [400 + (x - 400) * Math.cos(a) - (y - 400) * Math.sin(a), 400 + (x - 400) * Math.sin(a) + (y - 400) * Math.cos(a)]; for (let i = 1; i < p.length; i++) { g.lineWidth = p[i][2]; g.beginPath(); g.moveTo(...R(p[i - 1])); g.lineTo(...R(p[i])); g.stroke(); } if (p.length < 3) { g.beginPath(); g.arc(...R(p[0]), 11, 0, 7); g.fill(); } } };
    basics(() => { paper('#8b8a88'); g.fillStyle = fired ? '#f6f8f8' : '#ddd8cd'; g.beginPath(); g.arc(400, 400, 385, 0, 7); g.fill(); const c = fired ? '#24469a' : '#77736d'; g.strokeStyle = c; g.lineWidth = 5; for (const r of [372, 330, 205, 196]) { g.beginPath(); g.arc(400, 400, r, 0, 7); g.stroke(); } g.save(); g.beginPath(); g.arc(400, 400, 384, 0, 7); g.clip(); (pts ? [...items, pts] : items).forEach(p => { stroke(p, c); if (fired) for (const q of p) if (q[2] > 17) stroke([[q[0], q[1], 9], [q[0] + 1, q[1], 9], [q[0] + 2, q[1], 9]], 'rgba(14,24,70,.35)'); }); g.restore(); if (fired) { g.fillStyle = 'rgba(255,255,255,.35)'; g.beginPath(); g.ellipse(250, 210, 90, 26, -.75, 0, 7); g.fill(); } });
    const label = () => { main.textContent = fired ? 'Take a new plate' : 'Glaze and fire it'; main.setAttribute('aria-pressed', false); }; let w = 14;
    drag(p => { if (fired) return msg('This one is done. Take a new plate.'); w = 14; pts = [[...p, w]]; draw(); }, p => { if (!pts) return; const q = pts.at(-1), d = Math.hypot(p[0] - q[0], p[1] - q[1]); if (d < 6) return; w += (Math.max(4, Math.min(26, 30 - d * .8)) - w) * .3; pts.push([...p, w]); draw(); }, () => { if (!pts) return; items.push(pts); pts = null; draw(); msg('Slow strokes come out fat, fast ones thin. It looks gray now. Wait for the kiln.'); });
    main.onclick = () => { fired = !fired; if (!fired) items.length = 0; label(); draw(); msg(fired ? 'Gray goes in, blue comes out. The dark spots are where the brush was heavy.' : 'A clean plate.'); };
    const u = $('#undo').onclick; $('#undo').onclick = () => { if (fired) { fired = false; label(); draw(); } else u(); }; $('#clear').onclick = () => { items.length = 0; fired = false; label(); draw(); };
    const L = (a, b, c, w0, w1) => Array.from({ length: 16 }, (_, i) => { const t = i / 15, v = 1 - t; return [v * v * a[0] + 2 * v * t * b[0] + t * t * c[0], v * v * a[1] + 2 * v * t * b[1] + t * t * c[1], w0 + (w1 - w0) * Math.sin(t * Math.PI)]; });
    fill.textContent = 'Show me one'; fill.onclick = () => { items.length = 0; items.push(L([400, 170], [372, 130], [400, 92], 4, 22), L([400, 170], [360, 160], [350, 110], 4, 20), L([400, 170], [440, 160], [450, 110], 4, 20), L([392, 172], [345, 182], [318, 150], 4, 16), L([408, 172], [455, 182], [482, 150], 4, 16), L([500, 120], [520, 190], [560, 200], 4, 8), L([400, 380], [380, 300], [400, 230], 4, 20), L([400, 350], [430, 300], [450, 250], 4, 12), [[400, 52, 10]], [[470, 60, 10]]); fired = true; label(); draw(); msg('Six flowers, painted once each. A real painter had to do all six by hand.'); };
    items.push(L([400, 340], [360, 280], [400, 220], 4, 22)); label(); draw();
  }

  // one vanishing point: move it and the whole room follows
  if (P.mode === 'vanish') {
    let v = [250, 250], lines = false, past = []; const lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], poly = (p, c) => { g.fillStyle = c; g.beginPath(); p.forEach((a, i) => i ? g.lineTo(...a) : g.moveTo(...a)); g.closePath(); g.fill(); };
    const show = () => { const Q = [[0, 0], [800, 0], [800, 800], [0, 800]], dep = z => 1 - 1 / (1 + z * .42), at = (x, y, z) => lerp([x, y], v, dep(z)), E = 6; poly(Q, '#8f8da6');
      const face = (a, b, c) => { for (let z = 0; z < E; z++) poly([at(...a, z), at(...b, z), at(...b, z + 1), at(...a, z + 1)], c(z)); }; const sh = (r, k, z) => { const m = 1 - z * .06; return `rgb(${r.map(x => Math.round(x * k * m))})`; };
      face([0, 0], [800, 0], z => sh([112, 104, 116], z % 2 ? .8 : .95, z)); face([0, 0], [0, 800], z => sh([140, 138, 164], z % 2 ? .62 : .95, z)); face([800, 0], [800, 800], z => sh([150, 148, 176], z % 2 ? .7 : 1.05, z));
      for (let z = 0; z < E; z++) for (let i = 0; i < 6; i++) poly([at(i * 800 / 6, 800, z), at((i + 1) * 800 / 6, 800, z), at((i + 1) * 800 / 6, 800, z + 1), at(i * 800 / 6, 800, z + 1)], (i + z) % 2 ? sh([196, 104, 78], 1, z) : sh([236, 214, 196], 1, z));
      poly(Q.map(q => at(...q, E)), '#5c5a70'); const a = at(300, 330, E), b = at(500, 800, E); poly([[a[0], a[1]], [b[0], a[1]], [b[0], b[1]], [a[0], b[1]]], '#dfe6dc');
      if (lines) { g.strokeStyle = '#d5321f'; g.lineWidth = 3; for (const q of [...Q, ...[1, 2, 3, 4, 5].map(i => [i * 800 / 6, 800]), [0, 400], [800, 400], [400, 0]]) { g.beginPath(); g.moveTo(...q); g.lineTo(...v); g.stroke(); } g.setLineDash([14, 12]); g.beginPath(); g.moveTo(0, v[1]); g.lineTo(800, v[1]); g.stroke(); g.setLineDash([]); g.fillStyle = '#d5321f'; g.beginPath(); g.arc(...v, 12, 0, 7); g.fill(); } };
    const go = p => { v = [Math.max(110, Math.min(690, p[0])), Math.max(110, Math.min(690, p[1]))]; show(); };
    drag(p => { past.push([...v]); go(p); }, go, p => { if (p) msg(v[1] < 260 ? 'You are looking down from high up, maybe from a ladder.' : v[1] > 540 ? 'Now your eyes are close to the floor, like a cat.' : v[0] < 280 || v[0] > 520 ? 'You are standing to one side.' : 'Right in the middle, at eye level. Calm, and a little stiff.'); });
    main.textContent = 'Show the lines'; main.onclick = () => { lines = !lines; main.textContent = lines ? 'Hide the lines' : 'Show the lines'; main.setAttribute('aria-pressed', lines); show(); msg(lines ? 'Everything that goes away from you runs to one point. The dotted line is how high your eyes are.' : 'Lines gone, room still there.'); };
    fill.textContent = 'Put it in the middle'; fill.onclick = () => { past.push([...v]); v = [400, 400]; lines = true; main.textContent = 'Hide the lines'; main.setAttribute('aria-pressed', true); show(); msg('This is the version everybody learns first.'); };
    $('#undo').onclick = () => { if (past.length) { v = past.pop(); show(); } }; $('#clear').textContent = 'Start again'; $('#clear').onclick = () => { v = [250, 250]; lines = false; past = []; main.textContent = 'Show the lines'; main.setAttribute('aria-pressed', false); show(); }; show();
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
