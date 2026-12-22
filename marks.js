// Drawing engine shared by the demos and the practice pads.
const DEMOS = {};
function dab(g, x, y, deg, len, w, color, seed) {
  g.save(); g.translate(x, y); g.rotate(deg * Math.PI / 180); g.lineCap = 'round'; g.strokeStyle = color;
  g.globalAlpha = .9; g.lineWidth = w * .8; const h = len / 2, bend = ((seed * 7 + x) % 9 - 4) / 110 * len;
  g.beginPath(); g.moveTo(-h, 0); g.quadraticCurveTo(0, bend, h, 0); g.stroke();
  g.lineWidth = Math.max(1, w * .12);
  // the hairs of the brush: two light ones, then two dark ones
  for (const k of [1, 2]) { g.strokeStyle = k === 1 ? '#fff' : '#0b2a33'; g.globalAlpha = k === 1 ? .08 : .07; g.beginPath();
    for (const i of [-k, k]) { const o = i * w * .19, j = ((i * 13 + seed * 5 + y) % 7) / 7 * h * .3; g.moveTo(-h + j, o); g.quadraticCurveTo(0, bend + o, h - j, o); }
    g.stroke(); }
  g.restore();
}
const trace = (g, p, k) => { g.moveTo(p[0] * k, p[1] * k); for (let i = 2; i < p.length; i += 2) g.lineTo(p[i] * k, p[i + 1] * k); };
// Mark kinds: [x,y,angle,length,width,colour] is a brush dab; 'o' dot; 'l' line; 'P' flat shape; 'g' shaded shape; 'm' ink that fades out; 'r' pixel block; 'ref' repeats a step.
function drawMark(g, m, k, seed, steps) {
  if (typeof m[0] === 'number') return dab(g, m[0] * k, m[1] * k, m[2], m[3] * k, m[4] * k, '#' + m[5], seed);
  g.beginPath();
  if (m[0] === 'o') { g.fillStyle = '#' + m[4]; g.arc(m[1] * k, m[2] * k, m[3] * k, 0, 7); g.fill(); }
  else if (m[0] === 'l') { g.strokeStyle = '#' + m[1]; g.lineWidth = m[2] * k; g.lineJoin = g.lineCap = 'round'; trace(g, m[3], k); g.stroke(); }
  else if (m[0] === 'P') { g.fillStyle = '#' + m[1]; m[2].forEach(p => { trace(g, p, k); g.closePath(); }); g.fill('evenodd'); }
  else if (m[0] === 'g') { const q = g.createLinearGradient(m[4] * k, m[5] * k, m[6] * k, m[7] * k); q.addColorStop(0, '#' + m[1]); q.addColorStop(1, '#' + m[2]); g.fillStyle = q; trace(g, m[3], k); g.closePath(); g.fill(); }
  else if (m[0] === 'r') { g.fillStyle = '#' + m[5]; g.fillRect(m[1] * k, m[2] * k, m[3] * k, m[4] * k); }
  else if (m[0] === 'm') { const n = parseInt(m[1], 16), c = a => `rgba(${n >> 16},${n >> 8 & 255},${n & 255},${a})`, q = g.createLinearGradient(m[3] * k, m[4] * k, m[5] * k, m[6] * k); q.addColorStop(0, c(m[7])); q.addColorStop(1, c(m[8])); g.fillStyle = q; trace(g, m[2], k); g.closePath(); g.fill(); }
  else if (m[0] === 'ref') steps[m[1]].forEach((x, i) => drawMark(g, x, k, i, steps));
}
