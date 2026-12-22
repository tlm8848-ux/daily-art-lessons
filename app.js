{
const $ = s => document.querySelector(s), view = $('#view');
const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const calm = matchMedia('(prefers-reduced-motion:reduce)');
const KEY = 'easel-v1', IDS = LESSONS.map(l => l.id), BY = Object.fromEntries(LESSONS.map(l => [l.id, l]));
const ROUTE = [['story', 'Story'], ['look', 'Look'], ['practice', 'Practice'], ['make', 'Make'], ['finish', 'Finish']];
let S = { level: 'new', mat: 'any', L: {}, book: [], last: null, buzz: true, toured: false };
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
let TODAY = pick(), order = [...LESSONS], query = ['', ''];
UI.setBuzz(S.buzz);
let photo = null, stop = () => {}, cur = null;

const radios = (name, list, on, legend) => `<fieldset><legend>${legend}</legend><div class="opts">${list.map(o =>
  `<label><input type="radio" name="${name}" id="${name}-${o.id}" value="${o.id}"${o.id === on ? ' checked' : ''}><span>${o.name}</span></label>`).join('')}</div></fieldset>`;
const card = l => `<a class="card" href="#${l.id}"><img src="${l.img}" alt="${esc(l.by)}" style="object-position:${l.pos}"><h3>${l.style}</h3><p>${l.skill}</p>${learned(l.id) ? '<span class="tag">Skill learned</span>' : ''}</a>`;
const later = STYLES.filter(s => !LESSONS.some(l => l.style === s.name)).length;

function cover(l) {
  const me = at(l.id), next = () => ROUTE.find(r => !me.seen.includes(r[0]));
  const label = () => me.seen.length && next() ? 'Continue lesson' : next() ? `Start, about ${lv().min} minutes` : 'Do it again';
  view.innerHTML = `<section class="hero"><figure><img src="${l.img}" alt="${esc(l.alt)}" style="object-position:${l.pos}"></figure>
  <div class="pitch"><div>${l === TODAY ? "<p>Today's style</p>" : ''}<h1${l.style.length > 14 ? ' style="font-size:clamp(34px,4.4vw,52px)"' : ''}>${l.style}</h1></div><p>${l.pitch}</p>
  ${radios('level', LEVELS, S.level, 'Your level')}${radios('mat', MATERIALS, S.mat, 'What you are using')}
  <button class="btn go" id="start">${label()}</button></div></section>
  <section class="wrap"><h2>${l === TODAY ? 'Or pick another style' : 'More styles'}</h2><div class="shelf"><button class="arrow" data-by="-1" aria-label="Earlier styles">${UI.icon('<path d="M15 5l-7 7 7 7"/>')}</button><div class="row">${order.filter(x => x !== l).map(card).join('')}</div><button class="arrow" data-by="1" aria-label="More styles">${UI.icon('<path d="M9 5l7 7-7 7"/>')}</button></div>
  <p style="margin-top:18px"><a class="btn" href="#styles">See all ${STYLES.length} styles</a></p></section>`;
  view.querySelectorAll('.opts input').forEach(i => i.onchange = () => { S[i.name] = i.value; save(); $('#start').textContent = label(); });
  const row = $('.row'), arrows = [...view.querySelectorAll('.arrow')], ends = () => { arrows[0].hidden = row.scrollLeft < 8; arrows[1].hidden = row.scrollLeft + row.clientWidth > row.scrollWidth - 8; };
  arrows.forEach(b => b.onclick = () => row.scrollBy({ left: b.dataset.by * row.clientWidth * .8, behavior: calm.matches ? 'auto' : 'smooth' })); row.onscroll = ends; ends();
  $('#start').onclick = () => { const p = next(); if (!p) { S.L[l.id] = null; delete S.L[l.id]; save(); } location.hash = `${l.id}-${p ? p[0] : 'story'}`; };
}

const P = {
today() { cover(TODAY); },
styles() {
  view.innerHTML = `<section class="wrap"><h1>Styles</h1><p style="margin-top:14px;max-width:56ch">Every style teaches one skill you can keep. ${LESSONS.length} full lessons are ready and ${later} more styles are on the list.</p>
  <h2 style="margin-top:36px">Ready to learn</h2><div class="book" style="grid-template-columns:repeat(auto-fill,minmax(min(46%,200px),1fr))">${LESSONS.map(card).join('')}</div>
  <h2 style="margin-top:52px">The full list</h2><div class="find"><input type="search" id="find-text" placeholder="Search a style, skill or idea" aria-label="Search styles"><select id="find-region" aria-label="Region or era"><option value="">Everywhere</option>${REGIONS.map(r => `<option>${r}</option>`).join('')}</select></div><div id="list" aria-live="off"></div></section>`;
  const draw = () => { const q = $('#find-text').value.trim().toLowerCase(), rg = $('#find-region').value;
    const hit = STYLES.filter(s => (!rg || s.region === rg) && (!q || [s.name, s.skill, s.what, s.region].join(' ').toLowerCase().includes(q)));
    $('#list').innerHTML = REGIONS.map(r => { const a = hit.filter(s => s.region === r); return a.length ? `<h3 class="reg">${r}</h3><ul class="all">${a.map(s => { const l = LESSONS.find(x => x.style === s.name);
      return `<li><i aria-hidden="true">${s.c.map(c => `<span style="background:${c}"></span>`).join('')}</i><div><b>${l ? `<a href="#${l.id}">${s.name}</a>` : s.name}${l ? ' <span class="tag on" style="margin:0 0 0 4px">Ready</span>' : ''}</b><p class="small">${s.when}</p><p>${s.what}</p><p><strong>${s.skill}</strong></p></div></li>`; }).join('')}</ul>` : ''; }).join('') || '<p style="margin-top:28px">No style matches that. Try a shorter word, such as "ink" or "pattern".</p>'; };
  $('#find-text').value = query[0]; $('#find-region').value = query[1];
  $('#find-text').oninput = $('#find-region').onchange = () => { query = [$('#find-text').value, $('#find-region').value]; draw(); }; draw();
},
sketchbook() {
  view.innerHTML = `<section class="wrap"><h1>Sketchbook</h1>${S.book.length ? `<div class="book">${S.book.map((b, i) => `<article>${b.img ? `<img src="${esc(b.img)}" alt="Your ${esc(b.style)} piece">` : '<div class="blank">No photo added</div>'}<h3>${esc(b.style)}</h3><p class="small">${esc(b.date)}, ${esc(b.level)}</p><button class="btn" data-i="${i}" style="margin-top:10px">Remove</button></article>`).join('')}</div>`
  : `<p style="margin:14px 0 24px;max-width:48ch">Your finished pieces will collect here, one for each lesson, so you can see yourself improve.</p><a class="btn go" href="#today">Go to today's lesson</a>`}</section>`;
  view.querySelectorAll('[data-i]').forEach(b => b.onclick = () => {
    const i = +b.dataset.i, [gone] = S.book.splice(i, 1); save(); P.sketchbook(); UI.buzz();
    UI.toast(`${gone.style} piece removed.`, 'Undo', () => { S.book.splice(i, 0, gone); save(); if (location.hash === '#sketchbook') P.sketchbook(); });
  });
},
you() {
  const n = IDS.filter(learned).length;
  view.innerHTML = `<section class="wrap you"><div class="score">${dial(n / LESSONS.length)}<div><h1>${n} of ${LESSONS.length}</h1><p>${n ? 'skills learned so far' : 'skills learned. Your first one is waiting.'}</p></div></div>
  <div class="cols"><div><h2>Your skills</h2><ul class="skills">${LESSONS.map(l => `<li><div><b>${l.skill}</b><p class="small">${l.style}</p></div>${learned(l.id) ? '<span class="tag on">Learned</span>' : `<a class="btn" href="#${l.id}">Learn it</a>`}</li>`).join('')}</ul></div>
  <div class="sets"><h2>Settings</h2>${radios('level', LEVELS, S.level, 'Your level')}${radios('mat', MATERIALS, S.mat, 'What you are using')}
  <label class="check"><input type="checkbox" id="buzz"${S.buzz ? ' checked' : ''}>Small vibrations on phones that support them</label>
  <button class="btn" id="again">Show the tour again</button><p class="small">Your progress and photos are kept in this browser, on this device only.</p></div></div></section>`;
  view.querySelectorAll('.opts input').forEach(i => i.onchange = () => { S[i.name] = i.value; save(); });
  $('#buzz').onchange = e => { S.buzz = e.target.checked; UI.setBuzz(S.buzz); save(); UI.buzz(); };
  $('#again').onclick = () => UI.tour(() => {});
}};
const dial = f => `<svg class="dial" viewBox="0 0 50 50" aria-hidden="true"><circle cx="25" cy="25" r="22"/><circle class="arc" cx="25" cy="25" r="22" pathLength="100" stroke-dasharray="${f * 100} 100"${f ? '' : ' style="stroke:none"'}/></svg>`;

const step = {
story(l) {
  const t = l.story.tryIt, sb = l.story.by || l.by, s = t.s || 1, w = 100 / s;
  view.innerHTML = `<section class="stage"><div class="left"><div class="pic show${t.type === 'spot' ? ' veil' : ''}"><div class="lens" id="lens"><img id="main-pic" src="${l.story.img || l.img}" alt="${esc(l.story.alt || l.alt)}">${t.over ? `<img class="over" id="over" src="${t.over}" alt="">` : ''}${t.type === 'pix' ? '<canvas class="over" id="pix" style="opacity:1"></canvas>' : ''}${t.detail ? `<img class="det" id="det" src="${t.detail}" alt="" style="left:${t.x - w / 2}%;top:${t.y - w / 2}%;width:${w}%">` : ''}</div></div>
  <div class="note" style="margin-top:14px"><h3>${t.title}</h3><p style="margin-top:6px">${t.ask}</p>
  <input type="range" id="drain" min="0" max="100" value="${t.type === 'spot' ? 100 : 0}" aria-label="${esc(t.ends[0])} to ${esc(t.ends[1])}"><div class="ends"><span>${t.ends[0]}</span><span>${t.ends[1]}</span></div>
  <p id="aha" style="margin-top:10px" aria-live="polite"></p></div></div>
  <div class="text"><h2>${l.story.title}</h2>${l.story.body.map(p => `<p>${p}</p>`).join('')}<p class="small">${sb}</p></div>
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
  view.innerHTML = `<section class="stage"><div class="pic tall"><img src="${l.look.img}" alt="${esc(l.look.alt)}">${L.map((o, i) => `<button class="dot" style="left:${o.x}%;top:${o.y}%" aria-pressed="${!i}" aria-label="${esc(o.t)}">${i + 1}</button>`).join('')}</div>
  <div class="text"><h2>Three things to spot</h2><p>Tap the numbers on the picture.</p><div class="note" aria-live="polite"><h3 id="lt"></h3><p id="ld" style="margin-top:6px"></p></div>
  <p class="small">${l.look.by}</p><h3 style="margin-top:10px">Words to know</h3><dl>${l.words.map(w => `<div><dt>${w[0]}</dt><dd>${w[1]}</dd></div>`).join('')}</dl>
  <h3 style="margin-top:10px">See more</h3>
  <div style="display:grid;grid-template-columns:1fr 1fr;gap:14px">${l.extras.map(e => e.link ? `<div><a class="btn see" href="${e.link}" target="_blank" rel="noopener">${e.label}</a><p class="small" style="margin-top:8px">${e.cap}</p></div>` : `<div><img src="${e.img}" alt="${esc(e.alt)}" style="border-radius:14px;aspect-ratio:1;width:100%;object-fit:cover;object-position:${e.pos}"><p class="small" style="margin-top:8px">${e.cap}</p></div>`).join('')}</div></div></section>`;
  const dots = [...view.querySelectorAll('.dot')], show = i => { dots.forEach((b, k) => b.setAttribute('aria-pressed', k === i)); $('#lt').textContent = L[i].t; $('#ld').textContent = L[i].d; };
  dots.forEach((b, i) => b.onclick = () => show(i)); show(0);
},
practice(l) {
  const p = l.practice;
  view.innerHTML = `<section class="stage"><div class="left"><div class="pic"><canvas id="pad" width="800" height="800" role="img" aria-label="Practice square"></canvas></div>
  ${p.colors.length ? `<div class="tools" style="margin-top:14px">${p.colors.map((c, i) => `<button class="sw" style="background:${c[1]}" aria-label="${c[0]}" aria-pressed="${!i}"></button>`).join('')}</div>` : ''}
  <div class="tools" style="margin-top:12px"><button class="btn go" id="act" aria-pressed="false">Step back</button><button class="btn" id="undo">Undo</button><button class="btn" id="clear">Clear</button><button class="btn" id="fill">Fill it for me</button></div></div>
  <div class="text"><h2>${p.title}</h2><p>This is today's skill: ${l.skill.toLowerCase()}. ${p.body}</p>
  <div class="note"><h3>Your warm-up</h3><p style="margin-top:6px">${p.drills[lv().id]}</p></div>
  <p id="msg" aria-live="polite">${p.start}</p><h3>Away from this screen</h3><p>${p.kit[S.mat]}</p></div></section>`;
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
    $('#sm').textContent = `Take about ${s.min[LEVELS.indexOf(lv())]} minutes.`; $('#next').textContent = n < 5 ? 'Next step' : 'I finished my piece'; play(n); };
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
    S.L[l.id] = { seen: ROUTE.map(r => r[0]), step: 0, checks: [], quiz: {} }; photo = null; S.last = null; save(); location.hash = 'sketchbook'; UI.buzz(30); UI.toast(`Saved. You learned: ${l.skill.toLowerCase()}.`); return true; };
}};

const nav = { next: null, back: null };
const LABEL = { story: 'See how it works', look: 'Try the skill', practice: 'Make your piece', make: 'Next step', finish: 'Save to sketchbook' };
function read() {
  const h = location.hash.slice(1), r = ROUTE.findIndex(x => h === x[0] || h.endsWith('-' + x[0]));
  if (r >= 0) { const id = h === ROUTE[r][0] ? 'impressionism' : h.slice(0, -ROUTE[r][0].length - 1); if (BY[id]) return { l: BY[id], r }; }
  return { l: BY[h], r: -1, page: P[h] ? h : BY[h] ? '' : 'today' };
}
const TABS = ['today', 'styles', 'sketchbook', 'you'], places = {};
let lastTab = 'today', from = null;
const depth = w => w.r >= 0 ? 20 + w.r : w.page ? TABS.indexOf(w.page) : 10;
// the orange button: back to the unfinished lesson, or on to today's
function resume() {
  const id = S.last && BY[S.last.id] ? S.last.id : null, l = id ? BY[id] : TODAY, f = id ? Math.min(1, (S.last.r + (S.last.r === 3 ? at(id).step / 6 : 0)) / 5) : 0;
  $('#resume').href = id ? `#${id}-${ROUTE[S.last.r][0]}` : `#${l.id}-story`; $('#resume').setAttribute('aria-label', `${id ? 'Continue' : 'Start'} ${l.style}`);
  $('#resume span').textContent = id ? 'Continue' : 'Start'; $('#resume i').innerHTML = dial(f);
}
function go() {
  stop(); stop = () => {}; nav.next = nav.back = null;
  const w = read(), inLesson = w.r >= 0, d = depth(w), dir = from === null ? 0 : Math.sign(d - from.d);
  if (from) places[from.h] = scrollY;
  if (cur !== w.l) photo = null; cur = w.l;
  if (w.page) lastTab = w.page;
  if (inLesson) { S.last = { id: w.l.id, r: w.r }; save(); }
  document.body.classList.toggle('lesson', inLesson); $('#bar').hidden = $('#foot').hidden = !inLesson;
  document.querySelectorAll('#tabs a[data-tab]').forEach(a => a.dataset.tab === (w.page || lastTab) ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
  if (inLesson) {
    $('#crumbs').innerHTML = ROUTE.map((x, k) => `<li class="${k === w.r ? 'on' : k < w.r ? 'done' : ''}"><a href="#${w.l.id}-${x[0]}"${k === w.r ? ' aria-current="step"' : ''}>${x[1]}</a></li>`).join('');
    $('#bar .icon').href = '#' + w.l.id; $('#next').textContent = LABEL[ROUTE[w.r][0]]; step[ROUTE[w.r][0]](w.l);
  } else { resume(); if (w.page) P[w.page](); else cover(w.l); }
  UI.waitFor(view); UI.hush();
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
$('#resume').addEventListener('click', () => UI.buzz(20));
$('#mark').onclick = () => read().page === 'today' ? up() : location.hash = 'today';
document.addEventListener('visibilitychange', () => { if (!document.hidden && pick() !== TODAY && read().page === 'today') refresh(); });
$('#next').onclick = () => { if (nav.next?.()) return; const { l, r } = read(), me = at(l.id); if (!me.seen.includes(ROUTE[r][0])) me.seen.push(ROUTE[r][0]); save(); location.hash = `${l.id}-${ROUTE[r + 1][0]}`; };
$('#back').onclick = () => { if (nav.back?.()) return; const { l, r } = read(); location.hash = r ? `${l.id}-${ROUTE[r - 1][0]}` : l.id; };
addEventListener('claude:export', e => { if ($('#list')) e.detail.setRows('#list', STYLES.map(s => ({ Style: s.name, When: s.when, Region: s.region, Skill: s.skill, About: s.what }))); });
history.scrollRestoration = 'manual'; addEventListener('hashchange', go); go();
{ const im = $('.hero img'), hide = () => { const b = $('#boot'); if (b) { b.classList.add('off'); setTimeout(() => b.remove(), 300); } if (!S.toured) UI.tour(() => { S.toured = true; save(); }); }; let once = false; const ready = () => { if (!once) { once = true; hide(); } }; !im || im.complete ? ready() : (im.addEventListener('load', ready), im.addEventListener('error', ready), setTimeout(ready, 2500)); }
}
