{
const $ = s => document.querySelector(s), view = $('#view');
const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const calm = matchMedia('(prefers-reduced-motion:reduce)');
const KEY = 'easel-v1', IDS = LESSONS.map(l => l.id), BY = Object.fromEntries(LESSONS.map(l => [l.id, l]));
const ROUTE = [['story', 'Story'], ['look', 'Look'], ['practice', 'Practice'], ['make', 'Make'], ['finish', 'Finish']];
let S = { level: 'new', mat: 'any', L: {}, book: [], last: null, buzz: true, asked: false, rev: {} };
try {
  const old = JSON.parse(localStorage.getItem(KEY) || '{}');
  if (old.seen && !old.L) old.L = { impressionism: { seen: old.seen, step: old.step || 0, checks: old.checks || [], quiz: {} } };
  delete old.seen; delete old.step; delete old.checks; S = { ...S, ...old };
} catch {}
let saveFailed = false;
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); saveFailed = false; } catch { saveFailed = true; } };
const at = id => S.L[id] ||= { seen: [], step: 0, checks: [], quiz: {} };
const lv = () => LEVELS.find(l => l.id === S.level) || LEVELS[0];
const learned = id => S.book.some(b => b.style === BY[id].style);
// one style a day, in order, starting over when the list runs out
const pick = () => { const now = new Date(), day = Math.round((new Date(now.getFullYear(), now.getMonth(), now.getDate()) - new Date(2026, 11, 21)) / 864e5); return LESSONS[((day % LESSONS.length) + LESSONS.length) % LESSONS.length]; };
let TODAY = pick(), order = [...LESSONS], query = '';
UI.setBuzz(S.buzz); if (Object.keys(S.L).length || S.book.length) S.asked = true;
for (const l of LESSONS) if (!S.rev[l.id] && S.book.some(b => b.style === l.style)) S.rev[l.id] = { n: 0, due: 0 };
let photo = null, stop = () => {}, cur = null;

const radios = (name, list, on, legend) => `<fieldset><legend>${legend}</legend><div class="opts">${list.map(o =>
  `<label><input type="radio" name="${name}" id="${name}-${o.id}" value="${o.id}"${o.id === on ? ' checked' : ''}><span>${o.name}</span></label>`).join('')}</div></fieldset>`;
const card = l => `<a class="card" href="#${l.id}" style="${THEME.vars(l.id)}"><img src="${l.img}" alt="${esc(l.by)}" style="object-position:${l.pos}"><div>${THEME.title(l, 'h3')}<p>${l.skill}</p>${learned(l.id) ? '<span class="tag">You know this one</span>' : ''}</div></a>`;
const later = STYLES.filter(s => !LESSONS.some(l => l.style === s.name)).length;

const PLAN = { story: () => 'Where it came from, and who started it', look: () => 'Read a real one up close', practice: l => `Warm up: ${l.skill.toLowerCase()}`, make: () => 'Make this one yourself, in 6 steps', finish: () => 'Hang it up and see what stuck' };
const SHOT = { story: l => l.story.img || l.img, look: l => l.look.img, practice: l => `try-${l.id}.jpg`, make: l => `make-${l.id}.jpg`, finish: () => 'daybrush-icon-180.png' };
const nextPart = id => ROUTE.find(r => !at(id).seen.includes(r[0]));
const setup = () => `${lv().name}, ${(MATERIALS.find(m => m.id === S.mat) || MATERIALS[0]).name.replace(/^./, c => c.toLowerCase())}`;
// asks for level and materials once, when the first lesson starts, and again only from "Change"
function ask(label, done) {
  const d = $('#setup');
  d.innerHTML = `<h2 id="setup-title">Before we start</h2><p>This changes how the steps are written. You can switch later.</p>${radios('level', LEVELS, S.level, 'How much art have you made?')}${radios('mat', MATERIALS, S.mat, 'What will you use?')}<button class="btn go">${label}</button>`;
  let ok = false; d.querySelectorAll('.opts input').forEach(i => i.onchange = () => { S[i.name] = i.value; save(); });
  d.querySelector('.go').onclick = () => { ok = true; d.close(); }; d.onclose = () => { if (ok) { S.asked = true; save(); done(); } };
  d.showModal(); d.querySelector('.go').focus({ focusVisible: false });
}
// memory check: one question from a finished lesson, after 1 day, then 3, 7, 21 and 60
const GAPS = [1, 3, 7, 21, 60], today = () => { const n = new Date(); return Math.round(Date.UTC(n.getFullYear(), n.getMonth(), n.getDate()) / 864e5); };
const due = () => Object.keys(S.rev).filter(id => BY[id] && S.rev[id].due <= today()).sort((a, b) => S.rev[a].due - S.rev[b].due)[0];
function recall(box) {
  const id = due(); if (!id) return; const l = BY[id], r = S.rev[id], q = l.quiz[r.n % l.quiz.length];
  box.innerHTML = `<section class="wrap recall"><div class="note"><p class="small">Still remember ${l.style}?</p><h3>${q.q}</h3><div class="quiz">${q.a.map(a => `<button>${a}</button>`).join('')}</div><p aria-live="polite"></p></div></section>`;
  const bs = [...box.querySelectorAll('.quiz button')]; bs.forEach((b, k) => b.onclick = () => { const right = k === q.c; bs.forEach((x, i) => { x.disabled = true; x.className = i === q.c ? 'right' : i === k ? 'wrong' : ''; }); UI.buzz(right ? 12 : 40);
    S.rev[id] = right ? { n: r.n + 1, due: today() + GAPS[Math.min(r.n + 1, GAPS.length - 1)] } : { n: r.n, due: today() + 1 }; save();
    const gap = S.rev[id].due - today(); box.querySelector('[aria-live]').textContent = `${right ? 'Yes.' : 'Not this time.'} ${q.why} You will see this style again ${gap === 1 ? 'tomorrow' : `in ${gap} days`}.`; });
}
function cover(l) {
  const me = at(l.id), n = nextPart(l.id), home = l === TODAY && read().page === 'today', open = S.last && BY[S.last.id], other = home && open && open !== l ? open : null;
  const names = Object.fromEntries(ROUTE), label = me.seen.length && n ? `Continue: ${names[n[0]]}` : n ? 'Start the lesson' : 'Do it again';
  view.innerHTML = `${other ? `<a class="resume" href="#${other.id}-${ROUTE[S.last.r][0]}"><img src="${other.img}" alt=""><span><b>Go back to ${other.style}</b><small>You left off at ${ROUTE[S.last.r][1]}</small></span>${UI.icon('<path d="M9 5l7 7-7 7"/>')}</a>` : ''}
  <section class="hero"><figure><img src="${l.img}" alt="${esc(l.alt)}" style="object-position:${l.pos}"></figure>
  <div class="pitch"><div>${home ? `<p class="when">${new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}</p>` : ''}${THEME.title(l, 'h1')}${THEME[l.id].own ? `<p class="own" lang="${THEME[l.id].lang}">${THEME[l.id].own}</p>` : ''}</div><p>${l.pitch}</p>
  <button class="btn go" id="start">${label}</button>
  <p class="fit">About ${lv().min} minutes.${S.asked ? ` Set for: ${setup()}. <button id="change">Change</button>` : ''}</p></div></section>
  <div id="recall"></div>
  <section class="wrap plan"><h2>${home ? "What you'll do today" : "What you'll do"}</h2><ol class="path">${ROUTE.map((r, i) => { const done = me.seen.includes(r[0]), on = n && n[0] === r[0]; return `<li class="${done ? 'done' : on ? 'on' : ''}"><a href="#${l.id}-${r[0]}"><i class="shot" aria-hidden="true" style="background-image:url(${SHOT[r[0]](l)})">${done ? '<svg class="tick" viewBox="0 0 34 34" fill="currentColor"><path d="M3 18.5C7 20 10 23 12.5 27.5C17 18 23 10 32 4C24 13 18 22 14 32.5C12.5 33 11.5 32.5 11 31.5C9 27 6 23 3 18.5Z"/></svg>' : ''}</i><span><b>${r[1]}</b><small>${PLAN[r[0]](l)}${done ? '<em>, done</em>' : ''}</small></span></a></li>`; }).join('')}</ol></section>
  <section class="wrap more"><h2>Not in the mood for ${l.style}?</h2><div class="trio">${order.filter(x => x !== l && x !== other).sort((a, b) => learned(a.id) - learned(b.id)).slice(0, 4).map(card).join('')}</div>
  <p style="margin-top:22px"><a class="btn" href="#styles">See all styles</a></p></section>`;
  const start = () => { const p = nextPart(l.id); if (!p) { delete S.L[l.id]; save(); } location.hash = `${l.id}-${p ? p[0] : 'story'}`; };
  $('#start').onclick = () => S.asked ? start() : ask('Start the lesson', start);
  if ($('#change')) $('#change').onclick = () => ask('Done', () => { cover(l); UI.waitFor(view); });
  if (home) recall($('#recall'));
}

const P = {
today() { cover(TODAY); },
styles() {
  view.innerHTML = `<section class="wrap"><h1>Styles</h1><div class="find"><input type="search" id="find-text" placeholder="Search styles" aria-label="Search styles"></div>
  <h2 style="margin-top:32px">Ready to learn</h2><div class="trio all4" id="ready"></div>
  <h2 style="margin-top:52px">Coming later</h2><p style="margin-top:8px;max-width:52ch">${later} more. No lessons for these yet, but you can read what each one is.</p><div id="list"></div></section>`;
  const draw = () => { const q = $('#find-text').value.trim().toLowerCase(), hit = STYLES.filter(s => !q || [s.name, s.skill, s.what, s.region].join(' ').toLowerCase().includes(q)), les = hit.map(s => LESSONS.find(l => l.style === s.name)).filter(Boolean), rest = hit.filter(s => !LESSONS.some(l => l.style === s.name));
    $('#ready').innerHTML = (q ? les : LESSONS).map(card).join('') || '<p>No finished lesson matches that yet.</p>';
    $('#list').innerHTML = REGIONS.map(r => { const a = rest.filter(s => s.region === r); return a.length ? `<details class="reg"${q ? ' open' : ''}><summary>${r}<span>${a.length}</span></summary><ul class="all">${a.map(s =>
      `<li><i aria-hidden="true">${s.c.map(c => `<span style="background:${c}"></span>`).join('')}</i><div><b>${s.name}</b><p class="small">${s.when}</p><p>${s.what}</p><p><strong>${s.skill}</strong></p></div></li>`).join('')}</ul></details>` : ''; }).join('') || '<p style="margin-top:20px">Nothing here matches. Try a shorter word, such as "ink" or "pattern".</p>'; };
  $('#find-text').value = query; $('#find-text').oninput = () => { query = $('#find-text').value; draw(); }; draw();
},
sketchbook() {
  const n = IDS.filter(learned).length;
  view.innerHTML = `<section class="wrap"><h1>My work</h1>
  ${S.book.length ? `<div class="book">${S.book.map((b, i) => `<article>${b.img ? `<img src="${esc(b.img)}" alt="Your ${esc(b.style)} piece">` : '<div class="blank">No photo added</div>'}<h3>${esc(b.style)}</h3><p class="small">${esc(b.date)}, ${esc(b.level)}</p><button class="btn" data-i="${i}" style="margin-top:10px">Remove</button></article>`).join('')}</div>`
  : `<p style="margin:14px 0 24px;max-width:48ch">Nothing on the wall yet. Finish a lesson and hang your first piece.</p><a class="btn go" href="#today">Go to today's lesson</a>`}
  <div class="cols"><div><div class="score">${dial(n / LESSONS.length)}<div><h2>${n} of ${LESSONS.length} skills</h2><p>Skills you learn stay learned, even if you take a break.</p></div></div>
  <ul class="skills">${LESSONS.map(l => `<li><div><b>${l.skill}</b><p class="small">${l.style}</p></div>${learned(l.id) ? '<span class="tag on">Learned</span>' : `<a class="btn" href="#${l.id}">Learn it</a>`}</li>`).join('')}</ul></div>
  <div class="sets"><h2>Settings</h2>${radios('level', LEVELS, S.level, 'Your level')}${radios('mat', MATERIALS, S.mat, 'What you are using')}
  <label class="check"><input type="checkbox" id="buzz"${S.buzz ? ' checked' : ''}>Small vibrations on phones that support them</label>
  <p class="small">Your progress and photos are kept in this browser, on this device only.</p></div></div></section>`;
  view.querySelectorAll('.opts input').forEach(i => i.onchange = () => { S[i.name] = i.value; S.asked = true; save(); });
  $('#buzz').onchange = e => { S.buzz = e.target.checked; UI.setBuzz(S.buzz); save(); UI.buzz(); };
  view.querySelectorAll('[data-i]').forEach(b => b.onclick = () => {
    const i = +b.dataset.i, [gone] = S.book.splice(i, 1); save(); P.sketchbook(); UI.buzz();
    UI.toast(`${gone.style} piece removed.`, 'Undo', () => { S.book.splice(i, 0, gone); save(); if (location.hash === '#sketchbook') P.sketchbook(); });
  });
}};
const dial = f => `<svg class="dial" viewBox="0 0 50 50" aria-hidden="true"><circle cx="25" cy="25" r="22"/><circle class="arc" cx="25" cy="25" r="22" pathLength="100" stroke-dasharray="${f * 100} 100"${f ? '' : ' style="stroke:none"'}/></svg>`;

const step = {
story(l) {
  const t = l.story.tryIt, sb = l.story.by || l.by, s = t.s || 1, w = 100 / s;
  view.innerHTML = `<section class="stage led"><div class="lead"><h2>${l.story.title}</h2><p>${l.story.body[0]}</p></div><div class="left"><div class="pic show${t.type === 'spot' ? ' veil' : ''}"><div class="lens" id="lens"><img id="main-pic" src="${l.story.img || l.img}" alt="${esc(l.story.alt || l.alt)}">${t.over ? `<img class="over" id="over" src="${t.over}" alt="">` : ''}${t.type === 'pix' ? '<canvas class="over" id="pix" style="opacity:1"></canvas>' : ''}${t.detail ? `<img class="det" id="det" src="${t.detail}" alt="" style="left:${t.x - w / 2}%;top:${t.y - w / 2}%;width:${w}%">` : ''}</div></div>
  <div class="note" style="margin-top:14px"><h3>${t.title.replace(/^Try this: ./, m => m.at(-1).toUpperCase())}</h3><p style="margin-top:6px">${t.ask}</p>
  <input type="range" id="drain" min="0" max="100" value="${t.type === 'spot' ? 100 : 0}" aria-label="${esc(t.ends[0])} to ${esc(t.ends[1])}"><div class="ends"><span>${t.ends[0]}</span><span>${t.ends[1]}</span></div>
  <p id="aha" style="margin-top:10px" aria-live="polite"></p></div></div>
  <div class="text">${l.story.body.slice(1).map(p => `<p>${p}</p>`).join('')}<p class="small">${sb}</p></div>
  <div class="full"><h2>How it happened</h2><ol class="past">${l.history.map(h => `<li><b>${h.y}</b><div><h3>${h.t}</h3><p>${h.d}</p></div></li>`).join('')}</ol></div></section>`;
  const d = $('#drain'), im = $('#main-pic'); let used = false;
  const fit = () => { im.closest('.pic')?.style.setProperty('--r', im.naturalWidth / im.naturalHeight); if (t.type === 'pix') d.oninput(); }; 
  d.oninput = () => { const v = d.value / 100;
    if (t.type === 'gray') im.style.filter = `grayscale(${v})`;
    if (t.type === 'zoom') { const k = 1 + (s - 1) * v * v, f = (k - 1) / (s - 1), tx = -(t.x - w / 2) * s / (s - 1), ty = -(t.y - w / 2) * s / (s - 1); $('#lens').style.transform = `translate(${tx * (k - 1)}%,${ty * (k - 1)}%) scale(${k})`; $('#det').style.opacity = f > .35 ? Math.min(1, (f - .35) * 4) : 0; }
    if (t.type === 'fade') $('#over').style.opacity = v;
    if (t.type === 'pix') { const c = $('#pix'), n = Math.round(8 * Math.pow(24, v)); c.style.opacity = v > .97 ? 0 : 1; c.width = n; c.height = Math.max(1, Math.round(n * im.naturalHeight / im.naturalWidth)); const g = c.getContext('2d'); let sw = im.naturalWidth, sh = im.naturalHeight, src = im;
      while (sw / 2 > n) { const q = document.createElement('canvas'); sw = q.width = Math.ceil(sw / 2); sh = q.height = Math.ceil(sh / 2); q.getContext('2d').drawImage(src, 0, 0, sw, sh); src = q; } g.drawImage(src, 0, 0, c.width, c.height); }
    if (t.type === 'spot') { im.style.clipPath = v > .97 ? '' : `circle(${8 + v * 92}% at ${t.x}% ${t.y}%)`; if (v < .4) used = true; }
    const say = (t.type === 'spot' ? used && v > .6 : v > .85) ? t.aha : ''; if ($('#aha').textContent !== say) $('#aha').textContent = say; };
  im.complete && im.naturalWidth ? fit() : im.onload = fit;
},
look(l) {
  const L = l.look.dots;
  view.innerHTML = `<section class="stage led"><div class="lead"><h2>Three things to spot</h2><p>Tap the numbers on the picture.</p></div><div class="left"><div class="pic tall"><img src="${l.look.img}" alt="${esc(l.look.alt)}">${L.map((o, i) => `<button class="dot" style="left:${o.x}%;top:${o.y}%" aria-pressed="${!i}" aria-label="${esc(o.t)}">${i + 1}</button>`).join('')}</div></div>
  <div class="text"><div class="note" aria-live="polite"><h3 id="lt"></h3><p id="ld" style="margin-top:6px"></p></div>
  <p class="small">${l.look.by}</p><details class="extra"><summary>Words to know</summary><dl>${l.words.map(w => `<div><dt>${w[0]}</dt><dd>${w[1]}</dd></div>`).join('')}</dl></details>
  <details class="extra" open><summary>More examples</summary>
  <div style="display:grid;grid-template-columns:1fr 1fr;gap:14px">${l.extras.map(e => e.link ? `<div><a class="btn see" href="${e.link}" target="_blank" rel="noopener">${e.label}</a><p class="small" style="margin-top:8px">${e.cap}</p></div>` : `<div><img src="${e.img}" alt="${esc(e.alt)}" style="border-radius:14px;aspect-ratio:1;width:100%;object-fit:cover;object-position:${e.pos}"><p class="small" style="margin-top:8px">${e.cap}</p></div>`).join('')}</div></details></div></section>`;
  const dots = [...view.querySelectorAll('.dot')], show = i => { dots.forEach((b, k) => b.setAttribute('aria-pressed', k === i)); $('#lt').textContent = L[i].t; $('#ld').textContent = L[i].d; };
  dots.forEach((b, i) => b.onclick = () => show(i)); show(0);
},
practice(l) {
  const p = l.practice;
  view.innerHTML = `<section class="stage led"><div class="lead"><h2>${p.title}</h2><p>${p.body}</p></div><div class="left"><div class="pic"><canvas id="pad" width="800" height="800" role="img" aria-label="Practice square"></canvas></div>
  ${p.colors.length ? `<div class="tools" style="margin-top:14px">${p.colors.map((c, i) => `<button class="sw" style="background:${c[1]}" aria-label="${c[0]}" aria-pressed="${!i}"></button>`).join('')}</div>` : ''}
  <div class="tools" style="margin-top:12px"><button class="btn go" id="act" aria-pressed="false">Step back</button><button class="btn" id="undo">Undo</button><button class="btn" id="clear">Clear</button><button class="btn" id="fill">Fill it for me</button></div></div>
  <div class="text"><p id="msg" aria-live="polite">${p.start}</p><div class="note"><h3>Your warm-up</h3><p style="margin-top:6px">${p.drills[lv().id]}</p></div>
  <details class="extra"><summary>Practice away from the screen</summary><p>${p.kit[S.mat]}</p></details></div></section>`;
  startPractice(p, $, view);
},
make(l) {
  const me = at(l.id);
  view.innerHTML = `<section class="stage"><div class="left"><div class="pic"><canvas id="easel" width="1200" height="930" role="img" aria-label="Step by step demonstration of the finished piece"></canvas><div class="load" id="wait">${UI.ring()}</div></div>
  <div class="tools" style="margin-top:12px"><button class="btn" id="replay">Replay this step</button><button class="btn" id="whole">Show finished</button></div></div>
  <div class="text"><div class="steps" role="group" aria-label="Steps">${l.steps.map((s, i) => `<button aria-label="Step ${i + 1}: ${esc(s.t)}">${i + 1}</button>`).join('')}</div>
  <div aria-live="polite" style="display:grid;gap:14px"><h2 id="st"></h2><p id="sd" style="font-size:19px"></p><p id="sk"></p><p id="sm" class="small" style="font-size:16px"></p></div>
  <div class="note"><h3>What you need</h3><p style="margin-top:6px">${l.kit[S.mat]}</p></div><p class="small">${l.demoNote}</p></div></section>`;
  const cv = $('#easel'), g = cv.getContext('2d'), K = 3; let D = null, raf = 0, n = 0;
  const one = (m, i) => drawMark(g, m, K, i, D.steps);
  const base = k => { cancelAnimationFrame(raf); g.fillStyle = D.base; g.fillRect(0, 0, cv.width, cv.height); for (let i = 0; i < k; i++) D.steps[i].forEach(one); };
  const play = k => { if (!D) return; base(k); const a = D.steps[k]; if (calm.matches) { a.forEach(one); return; }
    let i = 0, t0 = 0; const dur = 1500 + Math.min(3200, a.length * 3);
    const f = t => { t0 ||= t; const to = Math.min(a.length, Math.ceil((t - t0) / dur * a.length)); for (; i < to; i++) one(a[i], i); if (i < a.length) raf = requestAnimationFrame(f); }; raf = requestAnimationFrame(f); };
  const btn = [...view.querySelectorAll('.steps button')];
  const show = k => { n = me.step = Math.max(0, Math.min(5, k)); save(); const s = l.steps[n];
    btn.forEach((b, i) => i === n ? b.setAttribute('aria-current', 'step') : b.removeAttribute('aria-current'));
    $('#st').textContent = s.t; $('#sd').textContent = s[lv().id]; $('#sk').textContent = s.kit[S.mat] || ''; $('#sk').hidden = !s.kit[S.mat];
    $('#sm').textContent = `Take about ${s.min[LEVELS.indexOf(lv())]} minutes.`; $('#next').textContent = n < 5 ? `Next: step ${n + 2} of 6` : 'I finished my piece'; play(n); };
  btn.forEach((b, i) => b.onclick = () => show(i));
  $('#replay').onclick = () => play(n); $('#whole').onclick = () => D && base(6);
  nav.next = () => n < 5 ? (show(n + 1), scrollTo(0, 0), UI.enter(1), true) : false; nav.back = () => n > 0 ? (show(n - 1), scrollTo(0, 0), UI.enter(-1), true) : false;
  stop = () => cancelAnimationFrame(raf);
  const ready = () => { if (!cv.isConnected) return; $('#wait')?.remove(); D = DEMOS[l.id]; cv.width = D.w * K; cv.height = D.h * K; cv.parentNode.style.setProperty('--ew', `${Math.round(66 * D.w / D.h)}vh`); play(n); };
  show(me.step);
  if (DEMOS[l.id]) ready(); else { const s = document.createElement('script'); s.src = `demo-${l.id}.js`; s.onload = ready; s.onerror = () => { $('#wait')?.remove(); $('#sm').textContent += ' The demo picture could not load, but the steps still work.'; }; document.head.append(s); }
},
finish(l) {
  const me = at(l.id);
  view.innerHTML = `<section class="stage"><div class="left"><label class="drop" id="drop"></label></div>
  <div class="text"><h2>Step back and look</h2><p>Prop your piece up, walk across the room and check what you see.</p>
  <div>${l.checks.map((c, i) => `<label class="check"><input type="checkbox" id="check-${i}"${me.checks.includes(i) ? ' checked' : ''}>${c}</label>`).join('')}</div>
  <div class="note"><h3>Skill practiced: ${l.skill}</h3><p style="margin-top:6px">${l.next[lv().id]}</p></div><p id="err" role="alert"></p></div>
  <div class="full"><h2>What do you remember?</h2><div class="quiz">${l.quiz.map((q, i) => `<div data-q="${i}"><h3>${q.q}</h3>${q.a.map((a, k) => `<button data-a="${k}">${a}</button>`).join('')}<p aria-live="polite"></p></div>`).join('')}</div></div></section>`;
  const drop = $('#drop'), paint = () => { drop.innerHTML = `${photo ? `<img src="${photo}" alt="Your piece">` : '<span>Add a photo of your piece<br><small style="font-weight:400">Optional. It stays in this browser.</small></span>'}<input type="file" id="photo-file" accept="image/*" aria-label="Add a photo of your piece">`;
    $('#photo-file').onchange = async e => { const f = e.target.files[0]; if (!f) return; drop.firstElementChild.outerHTML = UI.ring('Opening your photo'); try { const b = await createImageBitmap(f), k = Math.min(1, 900 / Math.max(b.width, b.height)), c = document.createElement('canvas'); c.width = b.width * k; c.height = b.height * k; c.getContext('2d').drawImage(b, 0, 0, c.width, c.height); photo = c.toDataURL('image/jpeg', .8); $('#err').textContent = ''; paint(); } catch { paint(); $('#err').textContent = 'That file could not be opened as a picture. Try a JPG or PNG.'; } }; };
  paint();
  view.querySelectorAll('.check input').forEach((c, i) => c.onchange = () => { me.checks = me.checks.filter(x => x !== i); if (c.checked) me.checks.push(i); save(); });
  view.querySelectorAll('[data-q]').forEach((box, i) => { const q = l.quiz[i], bs = [...box.querySelectorAll('button')];
    const mark = k => { bs.forEach((b, j) => b.className = j === k ? (k === q.c ? 'right' : 'wrong') : ''); box.querySelector('p').textContent = k === q.c ? `Yes. ${q.why}` : 'Not quite. Have another go.'; };
    bs.forEach((b, k) => b.onclick = () => { me.quiz[i] = k; save(); mark(k); UI.buzz(k === q.c ? 12 : 40); }); if (i in me.quiz) mark(me.quiz[i]); });
  nav.next = () => { S.book.unshift({ style: l.style, level: lv().name, date: new Date().toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' }), img: photo });
    save(); if (saveFailed) { S.book.shift(); $('#err').textContent = 'This browser has no room left to save it. Remove an older piece from your sketchbook, or save without a photo.'; $('#err').scrollIntoView({ block: 'center' }); return true; }
    S.L[l.id] = { seen: ROUTE.map(r => r[0]), step: 0, checks: [], quiz: {} }; photo = null; S.last = null; S.rev[l.id] ||= { n: 0, due: today() + 1 }; save(); location.hash = 'sketchbook'; UI.buzz(30); UI.toast(`It's on your wall. ${l.style}, done.`); return true; };
}};

const nav = { next: null, back: null };
const LABEL = { story: 'Next: Look', look: 'Next: Practice', practice: 'Next: Make', make: 'Next step', finish: 'Save to My work' };
function read() {
  const h = location.hash.slice(1), r = ROUTE.findIndex(x => h === x[0] || h.endsWith('-' + x[0]));
  if (r >= 0) { const id = h === ROUTE[r][0] ? 'impressionism' : h.slice(0, -ROUTE[r][0].length - 1); if (BY[id]) return { l: BY[id], r }; }
  return { l: BY[h], r: -1, page: h === 'you' ? 'sketchbook' : P[h] ? h : BY[h] ? '' : 'today' };
}
const TABS = ['today', 'styles', 'sketchbook'], places = {};
let lastTab = 'today', from = null;
const depth = w => w.r >= 0 ? 20 + w.r : w.page ? TABS.indexOf(w.page) : 10;
function go() {
  stop(); stop = () => {}; nav.next = nav.back = null;
  const w = read(), inLesson = w.r >= 0, d = depth(w), dir = from === null ? 0 : Math.sign(d - from.d);
  if (from) places[from.h] = scrollY;
  if (cur !== w.l) photo = null; cur = w.l;
  if (w.page) lastTab = w.page;
  if (inLesson) { S.last = { id: w.l.id, r: w.r }; save(); }
  document.documentElement.style.cssText = THEME.vars(w.l?.id || (w.page === 'today' ? TODAY.id : ''));
  document.body.classList.toggle('lesson', inLesson); $('#bar').hidden = $('#foot').hidden = !inLesson;
  document.querySelectorAll('#tabs a[data-tab]').forEach(a => a.dataset.tab === (w.page || lastTab) ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
  if (inLesson) {
    $('#crumbs').innerHTML = ROUTE.map((x, k) => `<li class="${k === w.r ? 'on' : k < w.r ? 'done' : ''}"><a href="#${w.l.id}-${x[0]}"${k === w.r ? ' aria-current="step"' : ''}>${x[1]}</a></li>`).join('');
    $('#bar .icon').href = '#' + w.l.id; $('#next').textContent = LABEL[ROUTE[w.r][0]]; step[ROUTE[w.r][0]](w.l);
  } else { if (w.page) P[w.page](); else cover(w.l); }
  UI.waitFor(view); UI.hush();
  if (inLesson && !S.swipeTip && matchMedia('(pointer:coarse)').matches) { S.swipeTip = true; save(); setTimeout(() => location.hash === h && UI.toast('Tip: you can also swipe left and right.'), 1500); }
  const h = location.hash; scrollTo(0, w.page && from && from.d === 10 ? places[h] || 0 : 0); from = { h, d };
  UI.enter(dir);
}
const refresh = () => { TODAY = pick(); order = order.map(l => [Math.random(), l]).sort((a, b) => a[0] - b[0]).map(x => x[1]); go(); };
const turn = dir => { const { r, page } = read();
  if (r >= 0) $(dir > 0 ? '#next' : '#back').click(); else if (page) location.hash = TABS[TABS.indexOf(page) + dir]; else if (dir > 0) $('#start').click(); else location.hash = lastTab; };
// the last page of a lesson saves your work, so that takes a real tap
const can = dir => { const { r, page } = read(); return r >= 0 ? dir < 0 || r < 4 : page ? !!TABS[TABS.indexOf(page) + dir] : true; };
UI.gesture({ can, turn, refresh, canPull: () => read().r < 0 });
addEventListener('keydown', e => { const dir = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!dir || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || e.target.closest('input,select,textarea,dialog,.row')) return; if (read().r >= 0 && can(dir)) { e.preventDefault(); turn(dir); } });
const up = () => scrollTo({ top: 0, behavior: calm.matches ? 'auto' : 'smooth' });
document.querySelectorAll('#tabs a[data-tab]').forEach(a => a.addEventListener('click', e => { if (read().page === a.dataset.tab) { e.preventDefault(); up(); } UI.buzz(); }));
$('#mark').onclick = () => read().page === 'today' ? up() : location.hash = 'today';
document.addEventListener('visibilitychange', () => { if (!document.hidden && pick() !== TODAY && read().page === 'today') refresh(); });
$('#next').onclick = () => { if (nav.next?.()) return; const { l, r } = read(), me = at(l.id); if (!me.seen.includes(ROUTE[r][0])) me.seen.push(ROUTE[r][0]); save(); location.hash = `${l.id}-${ROUTE[r + 1][0]}`; };
$('#back').onclick = () => { if (nav.back?.()) return; const { l, r } = read(); location.hash = r ? `${l.id}-${ROUTE[r - 1][0]}` : l.id; };
addEventListener('claude:export', e => { if ($('#list')) e.detail.setRows('#list', STYLES.map(s => ({ Style: s.name, When: s.when, Region: s.region, Skill: s.skill, About: s.what }))); });
history.scrollRestoration = 'manual'; addEventListener('hashchange', go); go();
{ const im = $('.hero img'), hide = () => { const b = $('#boot'); if (b) { b.classList.add('off'); setTimeout(() => b.remove(), 300); } }; let once = false; const ready = () => { if (!once) { once = true; hide(); } }; !im || im.complete ? ready() : (im.addEventListener('load', ready), im.addEventListener('error', ready), setTimeout(ready, 2500)); }
}
