// Small shared touches: loading ring, page slides, swiping, pull to refresh, messages, vibration and the tour.
const UI = (() => {
  const view = document.querySelector('#view'), calm = matchMedia('(prefers-reduced-motion:reduce)');
  const ring = (label = 'Loading') => `<svg class="ring" viewBox="0 0 50 50" role="img" aria-label="${label}"><circle cx="25" cy="25" r="19"/><circle class="arc" cx="25" cy="25" r="19" pathLength="100"/></svg>`;
  const icon = d => `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;

  // vibration: Android has an API for it; iPhones give a light tap when a switch is flipped
  let on = true, flip = null; const apple = /iPad|iPhone|iPod/.test(navigator.userAgent);
  const buzz = (ms = 12) => { if (!on) return; try {
    if (!apple) { if (navigator.userActivation?.hasBeenActive) navigator.vibrate?.(ms); return; }
    if (!flip) { flip = document.createElement('label'); flip.setAttribute('aria-hidden', 'true'); flip.style.cssText = 'position:fixed;left:-999px;width:1px;height:1px;overflow:hidden'; flip.innerHTML = '<input type="checkbox" switch tabindex="-1">'; document.body.append(flip); }
    flip.click(); } catch {} };

  const box = document.querySelector('#toast'); let bye = 0, born = 0;
  const toast = (text, label, fn) => { clearTimeout(bye); box.innerHTML = '<span></span>'; box.firstChild.textContent = text; if (label) { const b = document.createElement('button'); b.textContent = label; b.onclick = () => { box.hidden = true; fn(); }; box.append(b); } box.hidden = false; born = Date.now(); bye = setTimeout(() => box.hidden = true, label ? 7000 : 4000); };

  // pictures show a ring until they arrive, then fade in
  const waitFor = root => root.querySelectorAll('img').forEach(im => { if (im.complete || im.matches('.over,.det')) return; const p = im.closest('.pic,.hero figure'); im.classList.add('wait'); let r;
    if (p) { p.classList.add('waiting'); r = document.createElement('div'); r.className = 'load'; r.innerHTML = ring(); p.append(r); }
    const done = () => { im.classList.remove('wait'); p?.classList.remove('waiting'); r?.remove(); }; im.addEventListener('load', done, { once: true }); im.addEventListener('error', done, { once: true }); });

  let swiped = false;
  const enter = dir => { view.getAnimations().forEach(a => a.cancel()); view.style.transform = ''; const w = swiped ? innerWidth : 40, full = swiped; swiped = false; if (calm.matches || !dir) return;
    view.animate([{ transform: `translateX(${dir * w}px)`, opacity: full ? 1 : 0 }, { transform: 'none', opacity: 1 }], { duration: full ? 240 : 220, easing: 'cubic-bezier(.2,.8,.3,1)' }); };

  // one finger: sideways turns the page, down from the top refreshes
  const pill = document.querySelector('#pull'); let cfg = null, t0 = null, busy = false;
  const settle = () => { const m = view.style.transform; view.style.transform = ''; if (m && !calm.matches) view.animate([{ transform: m }, { transform: 'none' }], { duration: 200, easing: 'ease-out' }); };
  const gesture = c => { cfg = c;
    view.addEventListener('touchstart', e => { if (t0 && e.touches.length > 1) { if (t0.dir) settle(); pill.hidden = true; t0 = null; return; } if (busy || e.touches.length !== 1) return; const t = e.touches[0], edge = t.clientX < 24;
      if (e.target.closest('#pad,input,select,textarea') || !edge && e.target.closest('.row')) return;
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

  const TOUR = [
    ['<path d="M4 20c4 0 6-2 6-5a3 3 0 0 0-6 0c0 2-1 3-2 4M9.5 12.5 19 3l2 2-9.5 9.5"/>', 'Welcome', 'Every day you get one art style. You learn where it came from, then you make a piece in that style. All levels are welcome.'],
    ['<path d="M8 6 2 12l6 6M16 6l6 6-6 6M2 12h20"/>', 'Swipe to move', 'In a lesson, swipe left to go on and right to go back. On a computer, use the left and right arrow keys.'],
    ['<path d="M3 11 12 4l9 7M6 9.5V20h12V9.5"/>', 'Tap Home to go up', 'Tap the tab you are already on to jump back to the top. On a phone, pull down to refresh.'],
    ['<path d="M7 4v16l13-8z"/>', 'Pick up where you stopped', 'The orange button takes you straight back to your lesson. The circle around it shows how much you have done.']];
  const tour = done => { const d = document.querySelector('#tour'); let i = 0, x = 0;
    const show = () => { const s = TOUR[i], end = i === TOUR.length - 1; d.innerHTML = `<button class="skip">Skip</button><div class="badge">${icon(s[0]).replace('width="24" height="24"', 'width="40" height="40"')}</div><h2 id="tour-title">${s[1]}</h2><p>${s[2]}</p><div class="pips" role="img" aria-label="Card ${i + 1} of ${TOUR.length}">${TOUR.map((_, k) => `<i${k === i ? ' class="on"' : ''}></i>`).join('')}</div><div class="pair">${i ? '<button class="btn" id="tb">Back</button>' : ''}<button class="btn go" id="tn">${end ? 'Start learning' : i ? 'Next' : 'Show me'}</button></div>`;
      d.querySelector('.skip').onclick = () => d.close(); d.querySelector('#tn').onclick = () => end ? d.close() : (i++, show()); if (i) d.querySelector('#tb').onclick = () => { i--; show(); }; d.querySelector('#tn').focus({ focusVisible: false }); };
    d.ontouchstart = e => x = e.touches[0].clientX; d.ontouchend = e => { const k = e.changedTouches[0].clientX - x; if (k < -50 && i < TOUR.length - 1) { i++; show(); } if (k > 50 && i) { i--; show(); } };
    d.onclose = done; show(); d.showModal(); d.querySelector('#tn').focus({ focusVisible: false }); };
  return { hush: () => { if (Date.now() - born > 600) box.hidden = true; }, ring, icon, buzz, toast, waitFor, enter, gesture, tour, setBuzz: v => on = v };
})();
