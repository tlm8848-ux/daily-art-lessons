// Small shared touches: loading ring, page slides, swiping, pull to refresh, messages and vibration.
const UI = (() => {
  const view = document.querySelector('#view'), calm = matchMedia('(prefers-reduced-motion:reduce)');
  const ring = (label = 'Loading') => `<svg class="ring" viewBox="0 0 50 50" role="img" aria-label="${label}"><g><circle cx="25" cy="25" r="18.5" pathLength="100"/><circle cx="25" cy="25" r="21.2" pathLength="100"/><circle cx="25" cy="25" r="15.8" pathLength="100"/></g></svg>`;
  const icon = d => `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;

  // outlines show only while someone is using the keyboard (see .keys in the page's styles)
  const keys = v => document.documentElement.classList.toggle('keys', v);
  addEventListener('keydown', e => { if (/^(Tab|Arrow|Enter$|Escape$| $)/.test(e.key) && !e.target.matches?.('input:not([type=radio],[type=checkbox],[type=range],[type=file]),textarea') || e.key === 'Tab') keys(true); }, true);
  addEventListener('pointerdown', () => keys(false), true);

  // vibration: Android has an API for it; iPhones give a light tap when a switch is flipped
  let on = true, flip = null; const apple = /iPad|iPhone|iPod/.test(navigator.userAgent);
  const buzz = (ms = 12) => { if (!on) return; if (window.Phone) return Phone.buzz(ms); try {
    if (!apple) { if (navigator.userActivation?.hasBeenActive) navigator.vibrate?.(ms); return; }
    if (!flip) { flip = document.createElement('label'); flip.setAttribute('aria-hidden', 'true'); flip.style.cssText = 'position:fixed;left:-999px;width:1px;height:1px;overflow:hidden'; flip.innerHTML = '<input type="checkbox" switch tabindex="-1">'; document.body.append(flip); }
    flip.click(); } catch {} };

  const box = document.querySelector('#toast'); let bye = 0, born = 0;
  const toast = (text, label, fn) => { clearTimeout(bye); box.innerHTML = '<span></span>'; box.firstChild.textContent = text; if (label) { const b = document.createElement('button'); b.textContent = label; b.onclick = () => { box.hidden = true; fn(); }; box.append(b); } box.hidden = false; born = Date.now(); bye = setTimeout(() => box.hidden = true, label ? 7000 : 4000); };

  // pictures show a ring until they arrive, then fade in
  const waitFor = root => root.querySelectorAll('img').forEach(im => { if (im.complete || im.matches('.over,.det') || im.loading === 'lazy' && im.closest('details')) return; const p = im.closest('.pic,.hero figure'); im.classList.add('wait'); let r;
    if (p) { p.classList.add('waiting'); r = document.createElement('div'); r.className = 'load'; r.innerHTML = ring(); p.append(r); }
    const done = () => { im.classList.remove('wait'); p?.classList.remove('waiting'); r?.remove(); }; im.addEventListener('load', done, { once: true }); im.addEventListener('error', done, { once: true }); });

  let swiped = false;
  const enter = dir => { view.getAnimations().forEach(a => a.cancel()); view.style.transform = ''; const w = swiped ? innerWidth : 40, full = swiped; swiped = false; if (calm.matches || !dir) return;
    view.animate([{ transform: `translateX(${dir * w}px)`, opacity: full ? 1 : 0 }, { transform: 'none', opacity: 1 }], { duration: full ? 240 : 220, easing: 'cubic-bezier(.2,.8,.3,1)' }); };

  // one finger: sideways turns the page, down from the top refreshes
  const pill = document.querySelector('#pull'); let cfg = null, t0 = null, busy = false;
  const settle = () => { const m = view.style.transform; view.style.transform = ''; if (m && !calm.matches) view.animate([{ transform: m }, { transform: 'none' }], { duration: 200, easing: 'ease-out' }); };
  const gesture = c => { cfg = c;
    view.addEventListener('touchstart', e => { if (t0 && e.touches.length > 1) { if (t0.dir) settle(); pill.hidden = true; t0 = null; return; } if (busy || e.touches.length !== 1) return; const t = e.touches[0];
      if (e.target.closest('#pad,input,select,textarea')) return;
      t0 = { x: t.clientX, y: t.clientY, at: e.timeStamp, top: scrollY <= 0, dir: null, d: 0 }; }, { passive: true });
    view.addEventListener('touchmove', e => { if (!t0) return; const t = e.touches[0], dx = t.clientX - t0.x, dy = t.clientY - t0.y;
      if (!t0.dir) { if (Math.max(Math.abs(dx), Math.abs(dy)) < 9) return; t0.dir = Math.abs(dx) > 1.5 * Math.abs(dy) ? 'x' : dy > 0 && t0.top && cfg.canPull() ? 'y' : 'no'; if (t0.dir === 'no') { t0 = null; return; } }
      if (e.cancelable) e.preventDefault();
      if (t0.dir === 'x') { t0.d = dx; view.style.transform = `translateX(${cfg.can(dx < 0 ? 1 : -1) ? dx : dx * .18}px)`; }
      else { const was = t0.d; t0.d = Math.max(0, Math.min(130, dy * .5)); view.style.transform = `translateY(${t0.d}px)`; pill.hidden = t0.d < 10; pill.style.top = `${document.querySelector('#top').getBoundingClientRect().bottom + Math.max(4, t0.d / 2 - 17)}px`; const go = t0.d >= 70; if (go !== was >= 70 || !pill.textContent) pill.innerHTML = `<b>${go ? '↻ Let go to refresh' : '↓ Pull to refresh'}</b>`; if (go && was < 70) buzz(20); } }, { passive: false });
    const end = async e => { const g = t0; t0 = null; if (!g?.dir) return;
      if (g.dir === 'x') { const dir = g.d < 0 ? 1 : -1, far = Math.abs(g.d) > innerWidth / 4 || Math.abs(g.d) > 30 && Math.abs(g.d) / (e.timeStamp - g.at) > .5;
        if (e.type === 'touchcancel' || !far || !cfg.can(dir)) return settle();
        busy = true; buzz(); const from = view.style.transform, out = `translateX(${-dir * innerWidth}px)`; view.style.transform = out;
        if (!calm.matches) await view.animate([{ transform: from }, { transform: out }], { duration: 130, easing: 'ease-in' }).finished.catch(() => {});
        busy = false; swiped = true; cfg.turn(dir); setTimeout(() => { if (swiped) enter(0); }, 500); return; }
      if (g.d < 70 || e.type === 'touchcancel') { pill.hidden = true; return settle(); }
      busy = true; pill.innerHTML = ring('Refreshing'); pill.style.top = `${document.querySelector('#top').getBoundingClientRect().bottom + 12}px`; view.style.transform = 'translateY(72px)';
      await new Promise(r => setTimeout(r, 800)); pill.hidden = true; pill.innerHTML = ''; view.style.transform = ''; busy = false; cfg.refresh(); };
    view.addEventListener('touchend', end); view.addEventListener('touchcancel', end); };

  // a picture opened large: tap or double click to go in, pinch or scroll for more, drag to look around
  let glass = null;
  const zoom = (file, alt = '', cap = '') => {
    if (!file) { if (glass?.open) glass.close(); return; }
    if (!glass) { glass = document.createElement('dialog'); glass.id = 'glass'; document.body.append(glass); }
    glass.innerHTML = `<div class="stage"><img ${picture(file, '100vw', '300vw')} draggable="false"></div><div class="under"><p class="small"></p><div class="tools"><button class="btn" id="closer">Zoom in</button><button class="btn" id="shut-glass">Close</button></div></div>`;
    const stage = glass.querySelector('.stage'), im = stage.firstChild, more = glass.querySelector('#closer'); im.alt = alt; glass.querySelector('p').innerHTML = cap;
    let k = 1, x = 0, y = 0, moved = false, gap = 0; const fingers = new Map();
    const put = ease => { const r = stage.getBoundingClientRect(), mx = Math.max(0, (im.offsetWidth * k - r.width) / 2), my = Math.max(0, (im.offsetHeight * k - r.height) / 2); x = Math.max(-mx, Math.min(mx, x)); y = Math.max(-my, Math.min(my, y));
      im.style.transition = ease && !calm.matches ? 'transform .25s ease-out' : 'none'; im.style.transform = `translate(${x}px,${y}px) scale(${k})`; stage.classList.toggle('in', k > 1); more.textContent = k > 1 ? 'Zoom out' : 'Zoom in'; };
    const to = (n, cx, cy, ease) => { const r = stage.getBoundingClientRect(), px = (cx ?? r.left + r.width / 2) - r.left - r.width / 2, py = (cy ?? r.top + r.height / 2) - r.top - r.height / 2; n = Math.max(1, Math.min(6, n)); x = px - (px - x) * n / k; y = py - (py - y) * n / k; k = n; put(ease); };
    more.onclick = () => to(k > 1 ? 1 : 2.5, null, null, true); glass.querySelector('#shut-glass').onclick = () => glass.close();
    const span = () => { const [a, b] = [...fingers.values()]; return [Math.hypot(a.x - b.x, a.y - b.y), (a.x + b.x) / 2, (a.y + b.y) / 2]; };
    stage.onpointerdown = e => { if (e.button) return; stage.setPointerCapture(e.pointerId); if (!fingers.size) moved = false; fingers.set(e.pointerId, { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY }); if (fingers.size === 2) { gap = span()[0]; moved = true; } };
    stage.onpointermove = e => { const f = fingers.get(e.pointerId); if (!f) return; const dx = e.clientX - f.x, dy = e.clientY - f.y; f.x = e.clientX; f.y = e.clientY;
      if (fingers.size === 2) { const [d, cx, cy] = span(); x += dx / 2; y += dy / 2; to(k * d / (gap || d), cx, cy); gap = d; return; }
      if (Math.hypot(f.x - f.x0, f.y - f.y0) > 6) moved = true; if (moved && k > 1) { x += dx; y += dy; put(); } };
    stage.onpointerup = e => { fingers.delete(e.pointerId); if (!moved && !fingers.size) to(k > 1 ? 1 : 2.5, e.clientX, e.clientY, true); }; stage.onpointercancel = e => fingers.delete(e.pointerId);
    stage.onwheel = e => { e.preventDefault(); to(k * Math.exp(-e.deltaY * (e.ctrlKey ? .01 : .0022)), e.clientX, e.clientY); };
    glass.onclose = () => { glass.innerHTML = ''; }; glass.onclick = e => { if (e.target === glass) glass.close(); };
    glass.onkeydown = e => { const s = { ArrowLeft: [80, 0], ArrowRight: [-80, 0], ArrowUp: [0, 80], ArrowDown: [0, -80] }[e.key]; if (e.key === '+' || e.key === '=') to(k * 1.5, null, null, true); else if (e.key === '-') to(k / 1.5, null, null, true); else if (s && k > 1) { x += s[0]; y += s[1]; put(true); e.preventDefault(); } e.stopPropagation(); };
    glass.showModal(); buzz(); };

  return { hush: () => { if (Date.now() - born > 600) box.hidden = true; }, ring, icon, buzz, toast, waitFor, enter, gesture, zoom, setBuzz: v => on = v };
})();
