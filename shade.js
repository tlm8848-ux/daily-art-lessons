// The "How to shade" page: four small drawings made of pencil lines, with a few words under each.
function showShading(box) {
  const W = 360, H = 200, INK = '#2b2b2b';
  // fills an area with pencil lines; tone(x, y) from 0 to 1 decides how many layers and how hard to press
  const hatch = (g, inside, tone, seed = 1) => { let s = seed; const rnd = () => (s = s * 16807 % 2147483647) / 2147483647 - .5;
    g.save(); g.clip(inside); g.strokeStyle = INK; g.lineCap = 'round';
    [[-.95, .04, .3], [.6, .38, .42], [-.15, .68, .6]].forEach(([angle, from, hard]) => { const c = Math.cos(angle), v = Math.sin(angle);
      for (let d = -W; d < W; d += 3.4) { const o = d + rnd() * 1.3, press = .85 + rnd() * .3;
        for (let t = -W; t < W; t += 6) { const x = W / 2 + c * t - v * o, y = H / 2 + v * t + c * o; if (x < -8 || y < -8 || x > W + 8 || y > H + 8) continue;
          const a = Math.min(1, (tone(x, y) - from) / .3) * hard * press; if (a <= .02) continue;
          g.globalAlpha = Math.min(.95, a); g.lineWidth = 1 + hard * .7; g.beginPath(); g.moveTo(x, y); g.lineTo(x + c * 6.2, y + v * 6.2); g.stroke(); } } });
    g.restore(); };
  const shape = d => new Path2D(d), edge = (g, p) => { g.strokeStyle = INK; g.globalAlpha = .75; g.lineWidth = 1.4; g.lineJoin = 'round'; g.stroke(p); g.globalAlpha = 1; };
  const DRAW = [
    g => [.3, .62, 1].forEach((t, i) => hatch(g, shape(`M${i * 124} 40h112v120h-112z`), () => t, 7 + i)),
    g => hatch(g, shape('M0 40h360v120h-360z'), x => 1.06 - x / 330, 5),
    g => { hatch(g, shape('M96 168a110 15 0 1 0 220 0a110 15 0 1 0 -220 0z'), x => .95 - Math.max(0, x - 200) / 130, 3);
      const ball = shape('M100 98a76 76 0 1 0 152 0a76 76 0 1 0 -152 0z'); g.fillStyle = '#fff'; g.fill(ball); hatch(g, ball, (x, y) => (Math.hypot(x - 150, y - 66) - 24) / 108, 11); edge(g, ball); },
    g => { hatch(g, shape('M176 178L252 150L334 162L262 190z'), () => .5, 3); const S = [['M100 62L176 84L176 178L100 152z', .34], ['M176 84L252 62L252 152L176 178z', .92], ['M100 62L176 40L252 62L176 84z', 0]];
      S.forEach(([d, t], i) => { const p = shape(d); g.fillStyle = '#fff'; g.fill(p); if (t) hatch(g, p, () => t, 20 + i); edge(g, p); }); }];
  const SAY = [
    ['Light, medium, dark', 'For light, barely press and lay your lines close together. For medium, add a second layer across the first. For dark, add a third layer and press harder.'],
    ['Fading out', 'Start dark, then press less and less as you move across. If you can see a hard edge, go back over it lightly or rub it with a finger.'],
    ['Round things', 'Pick the side the light comes from and leave a spot of bare paper there. Get darker little by little as you move away from it. The shadow on the ground goes on the far side.'],
    ['Flat things', 'Give each side one gray. The side facing the light stays white, the next is light, and the one facing away is dark.']];
  box.innerHTML = `<h2 id="box-title">How to shade</h2><p>Try these on scrap paper first. A few minutes is enough.</p><div class="shades">${SAY.map(s => `<div><canvas aria-hidden="true"></canvas><h3>${s[0]}</h3><p>${s[1]}</p></div>`).join('')}</div><button class="btn" id="shut">Close</button>`;
  box.querySelectorAll('canvas').forEach((c, i) => { const k = Math.min(3, Math.max(2, devicePixelRatio)); c.width = W * k; c.height = H * k; const g = c.getContext('2d'); g.scale(k, k); DRAW[i](g); });
  box.querySelector('#shut').onclick = () => box.close();
}
