{
// Phone is only there in the iPhone app (iphone/phone.js): it brings files, the camera, reminders and the share sheet
const Phone = window.Phone;
const $ = s => document.querySelector(s), view = $('#view');
const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const calm = matchMedia('(prefers-reduced-motion:reduce)');

// One lesson a day, the same for everyone, new at midnight where you are. Lesson 1 was December 21, 2026.
// Everyone can see which lessons come in the next SOON days (eight fills the rows), and every past one, but not open them.
const AHEAD = 48, SOON = 8, DAY1 = [2026, 11, 21];
const dayNow = () => { const n = new Date(); return Math.max(0, Math.round((Date.UTC(n.getFullYear(), n.getMonth(), n.getDate()) - Date.UTC(...DAY1)) / 864e5)); };
const dateOf = n => new Date(DAY1[0], DAY1[1], DAY1[2] + n);
const lessonOf = n => { const { id } = dayPlan(n); return LESSONS.find(l => l.id === id); };
const whyOf = n => { const p = dayPlan(n); return p.why || `This one first came up on ${say(p.again, { month: 'long', day: 'numeric' })}. Make it again and put the two side by side.`; };
const say = (n, o = { weekday: 'long', month: 'long', day: 'numeric' }) => dateOf(n).toLocaleDateString('en-US', o);
const wait = () => { const n = new Date(), m = Math.ceil((new Date(n.getFullYear(), n.getMonth(), n.getDate() + 1) - n) / 6e4), h = Math.floor(m / 60); return h ? `${h} hr ${m % 60} min` : `${m} min`; };

// saved in this browser: D holds progress for each day, book holds finished pieces, from is the first day this person opened the app
const KEY = 'easel-v1';
let S = { level: 'new', mat: 'any', D: {}, book: [], buzz: true, asked: false, from: null };
try { S = { ...S, ...(Phone ? Phone.saved : JSON.parse(localStorage.getItem(KEY) || '{}')) }; } catch {}
let saveFailed = false;
// photos already in someone's account are shown from there, so they take no room here; save(true) means the account doesn't need telling
const save = quiet => { if (Phone) Phone.keep(S); else try { localStorage.setItem(KEY, JSON.stringify(S, (k, v) => k === 'img' && v && !v.startsWith('data:') ? null : v)); saveFailed = false; } catch { saveFailed = true; } if (!quiet) Account.touch(); };
let TODAY = dayNow();
const piece = n => S.book.find(b => b.day === n);
for (const b of S.book) if (b.day === undefined) { // pieces from before lessons had days
  const n = Math.round((new Date(b.date) - dateOf(0)) / 864e5); if (n >= 0 && n <= TODAY && lessonOf(n).style === b.style && !piece(n)) b.day = n;
}
S.from = Math.min(S.from ?? TODAY, TODAY, ...S.book.filter(b => b.day >= 0).map(b => b.day)); save();
UI.setBuzz(S.buzz);
const at = n => S.D[n] ||= { read: false, m: 0 };
const lv = () => LEVELS.find(l => l.id === S.level) || LEVELS[0];
const every = () => !!S.own || Account.all();
const open = n => n === TODAY || n < TODAY && Account.sub() || every() && n < TODAY + AHEAD;
const link = (n, part) => n === TODAY ? part || 'today' : `day-${n}${part ? '-' + part : ''}`;
const HOME = 'https://daybrush.art/';
// opens the device's share menu with a message and the link; where a browser has no such menu, copies both instead
async function send(text, img) {
  if (Phone) return Phone.share(img ? { title: 'Daybrush', text: `${text} ${HOME}` } : { title: 'Daybrush', text, url: HOME }, img);
  if (navigator.share) {
    let d = { title: 'Daybrush', text, url: HOME };
    // some apps drop a separate link when a photo comes along, so then the link goes inside the message
    try { if (img) { const files = [new File([await (await fetch(img)).blob()], 'daybrush.jpg', { type: 'image/jpeg' })], withPhoto = { text: `${text} ${HOME}`, files }; if (navigator.canShare?.(withPhoto)) d = withPhoto; } } catch {}
    try { await navigator.share(d); return; } catch (e) { if (e.name === 'AbortError') return; }
  }
  if (box.open) box.close();
  try { await navigator.clipboard.writeText(`${text} ${HOME}`); UI.toast('Message and link copied. Paste them anywhere to share.'); } catch { UI.toast(HOME.slice(8)); }
}
const share = b => send(`I made ${b.day === TODAY ? "today's" : 'a'} piece on Daybrush: ${b.style}. It's one art lesson a day, and all you need is a pencil.`, b.img);
const invite = n => send(`Learn a new art style every day with Daybrush. ${n === TODAY ? "Today's lesson" : 'This one'}: ${lessonOf(n).style}. All you need is a pencil.`);
let photo = null, stop = () => {}, cur = null;

const radios = (name, list, on, legend) => `<fieldset><legend>${legend}</legend><div class="opts">${list.map(o =>
  `<label><input type="radio" name="${name}" id="${name}-${o.id}" value="${o.id}"${o.id === on ? ' checked' : ''}><span>${o.name}</span></label>`).join('')}</div></fieldset>`;
const WITH = { any: 'whatever you have', lead: 'just a pencil', pencil: 'colored pencils or pastels', paint: 'paint', screen: 'a tablet or phone' };
// asks what you will use at the start of each lesson, and your level the first time; both come back from "Change"
const box = $('#box');
function ask(label, done, what = 'both') {
  box.innerHTML = `<h2 id="box-title">${what === 'mat' ? 'What will you use today?' : 'Before you begin'}</h2>${what === 'mat' ? '' : radios('level', LEVELS, S.level, 'How much art have you made?')}${radios('mat', MATERIALS, S.mat, what === 'mat' ? 'Every step is written for what you pick.' : 'What will you use today? Every step is written for what you pick.')}<button class="btn go">${label}</button>`;
  let ok = false; box.querySelectorAll('.opts input').forEach(i => i.onchange = () => { S[i.name] = i.value; save(); });
  box.querySelector('.go').onclick = () => { ok = true; box.close(); }; box.onclose = () => { if (ok) { S.asked = true; save(); done(); } };
  box.showModal(); box.querySelector('.go').focus({ focusVisible: false });
}
async function readPhoto(file) {
  const b = await createImageBitmap(file), k = Math.min(1, 900 / Math.max(b.width, b.height)), c = document.createElement('canvas');
  c.width = b.width * k; c.height = b.height * k; c.getContext('2d').drawImage(b, 0, 0, c.width, c.height); return c.toDataURL('image/jpeg', .8);
}

const LEGAL = '<p class="legal small"><a href="terms.html">Terms</a><a href="privacy.html">Privacy</a><a href="./?help#account">Help</a></p>';
// iPhone app: one reminder a day, at a time the person picks
const clock = t => new Date(2000, 0, 1, ...t.split(':')).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
function askRemind(then) {
  box.innerHTML = `<h2 id="box-title">A reminder each day</h2><p>We'll tell you which art style is up. Nothing on days you've already made your piece.</p><label class="hour">Remind me at<input type="time" id="hour" value="${S.remind?.at || '18:00'}" required></label><div class="tools"><button class="btn go" id="yes">Remind me</button><button class="btn plain" id="no" style="margin-left:16px">No thanks</button></div>`;
  let ok = false; $('#yes').onclick = () => { ok = $('#hour').value; if (ok) box.close(); }; $('#no').onclick = () => box.close();
  box.onclose = async () => { if (ok) await setRemind(ok); else if (!S.remind?.on) { S.remind = { on: false, at: '18:00' }; save(); } then?.(); };
  box.showModal(); $('#yes').focus({ focusVisible: false });
}
async function setRemind(time) {
  const yes = !!time && await Phone.mayRemind(); S.remind = { on: yes, at: time || S.remind?.at || '18:00' }; save();
  if (yes) UI.toast(`We'll remind you at ${clock(time)}.`); else if (time) UI.toast('Notifications are off for Daybrush. You can turn them on in the Settings app.');
  return yes;
}
// the front wall: the date, one artwork, its title and why it was chosen for today
function cover(n) {
  const l = lessonOf(n), me = at(n), done = piece(n), next = `<a class="quiet" id="all" href="#past">${n === TODAY ? `Tomorrow: ${lessonOf(n + 1).style}` : 'All lessons'}</a>${n === TODAY ? Account.morning() : ''}`;
  view.innerHTML = `<section class="wall"><figure><img ${picture(l.img, '46vw', '230px')} fetchpriority="high" alt="${esc(l.alt)}"></figure>
  <div class="label"><p class="when">${say(n)}</p><h1>${l.style}</h1><p>${whyOf(n)}</p>
  ${done ? `<p>You made this one. The next lesson opens in <span id="wait">${wait()}</span>.</p><a class="btn go" id="start" href="#sketchbook">Open my sketchbook</a>${next}<button class="quiet" id="share">Share my piece</button><a class="quiet" href="#${link(n, 'history')}">See the lesson again</a>`
  : `<a class="btn go" id="start" href="#${link(n, me.read ? 'make' : 'history')}">${me.read ? 'Continue' : n === TODAY ? "Start today's lesson" : 'Start this lesson'}</a>${S.book.length || me.read ? '' : '<p class="small new">New here? There is one art style a day, and it&rsquo;s free. Read its story, then make your own on paper, step by step. It takes about 20 minutes, and beginners are welcome.</p>'}${next}<button class="quiet" id="share">Share this lesson</button>`}</div></section>${LEGAL}`;
  $('#share').onclick = () => done ? share(done) : invite(n);
  if (Phone && !S.remind) { $('#start').insertAdjacentHTML('afterend', '<button class="quiet" id="remind">Remind me every day</button>'); $('#remind').onclick = () => askRemind(() => cover(n)); }
}

const square = (b, n) => { const l = b && LESSONS.find(x => x.style === b.style), name = say(n, { month: 'long', day: 'numeric' }), cap = `<span>${dateOf(n).getDate()}</span>`;
  if (b) return `<li><button data-day="${n}" aria-label="${name}, ${esc(b.style)}">${b.img ? `<img src="${esc(b.img)}" alt="">` : `<i style="background:${TINT[l?.id] || '#999'}"></i>`}${cap}</button></li>`;
  return `<li class="${n === TODAY ? 'now' : 'gap'}"><a href="#${n === TODAY ? 'today' : 'day-' + n}" aria-label="${name}, ${n === TODAY ? 'today, not made yet' : 'missed'}"><i></i>${cap}</a></li>`; };

const P = {
today() { cover(TODAY); },
sketchbook() {
  const months = []; for (let n = S.from; n <= TODAY; n++) { const m = say(n, { month: 'long', year: 'numeric' }); if (months[0]?.m !== m) months.unshift({ m, days: [] }); months[0].days.push(n); }
  const total = TODAY - S.from + 1, full = months.flatMap(m => m.days).filter(piece).length, loose = S.book.filter(b => b.day === undefined);
  view.innerHTML = `<section class="page"><h1>${Account.title()}</h1><p class="sum">${full === total ? (total === 1 ? 'Your first page is filled.' : `All ${total} pages filled.`) : full ? `${full} of ${total} pages filled.` : 'Make today\'s piece to fill your first page.'}${piece(TODAY) ? ` Tomorrow\'s opens in <span id="wait">${wait()}</span>.` : ''}</p><p class="small" id="kept">${Account.line()}</p>
  ${months.map(m => `<h2>${m.m}</h2><ol class="leaf">${m.days.map(n => square(piece(n), n)).join('')}</ol>`).join('')}
  ${loose.length ? `<h2>Earlier pieces</h2><ol class="leaf">${loose.map(b => `<li><button data-loose="${S.book.indexOf(b)}" aria-label="${esc(b.style)}">${b.img ? `<img src="${esc(b.img)}" alt="">` : '<i style="background:#999"></i>'}<span>${esc(b.style)}</span></button></li>`).join('')}</ol>` : ''}
  <p class="on"><a class="quiet" href="#past">All lessons</a></p>
  <details class="extra" id="sets"><summary>Settings</summary>${radios('level', LEVELS, S.level, 'Your level')}${radios('mat', MATERIALS, S.mat, 'What you are using')}
  ${Phone ? `<div class="hour"><label class="check"><input type="checkbox" id="bell"${S.remind?.on ? ' checked' : ''}>Daily reminder</label><input type="time" id="hour" value="${S.remind?.at || '18:00'}" aria-label="Reminder time" required${S.remind?.on ? '' : ' hidden'}></div>` : ''}
  <label class="check"><input type="checkbox" id="buzz"${S.buzz ? ' checked' : ''}>Small vibrations${Phone ? '' : ' on phones that support them'}</label></details></section>${LEGAL}`;
  view.querySelectorAll('.opts input').forEach(i => i.onchange = () => { S[i.name] = i.value; S.asked = true; save(); });
  $('#buzz').onchange = e => { S.buzz = e.target.checked; UI.setBuzz(S.buzz); save(); UI.buzz(); };
  if (Phone) { const bell = $('#bell'), hour = $('#hour'); bell.onchange = async () => { bell.checked = await setRemind(bell.checked && hour.value); hour.hidden = !bell.checked; }; hour.onchange = () => { if (hour.value) setRemind(hour.value); }; }
  view.querySelectorAll('[data-day]').forEach(b => b.onclick = () => show(piece(+b.dataset.day)));
  view.querySelectorAll('[data-loose]').forEach(b => b.onclick = () => show(S.book[+b.dataset.loose]));
},
past(want) {
  const all = every() || Account.sub(), openTo = n => every() || Account.sub() && n < TODAY, short = { month: 'long', day: 'numeric' };
  const soon = [...Array(every() ? AHEAD - 1 : SOON).keys()].map(i => TODAY + 1 + i), gone = [...Array(TODAY).keys()].reverse();
  const tile = n => { const l = lessonOf(n), inside = `<img ${picture(l.img, '220px', '44vw')} style="object-position:${l.pos || '50% 50%'}" loading="lazy" alt=""><time>${say(n, { weekday: 'short', ...short })}${piece(n) ? ', made' : ''}</time><b>${l.style}</b>`;
    return `<li${n === want ? ' class="want"' : ''}>${openTo(n) ? `<a href="#day-${n}">${inside}</a>` : `<button data-shut="${n}">${inside}</button>`}</li>`; };
  view.innerHTML = `<section class="page"><h1>All lessons</h1>
  ${S.own ? '<p class="sum">Testing view. Every lesson is open on this device, including the ones still to come.</p><button class="btn" id="own-off">Turn off testing view</button>'
  : every() ? '<p class="sum">Your account opens every lesson, including the ones still to come.</p>' : ''}
  <h2>Coming up</h2>${every() ? '' : '<p>Each lesson opens on its own day, at midnight.</p>'}<ol class="days">${soon.map(tile).join('')}</ol>
  <h2>Past</h2>${all ? (every() ? '' : `<p>${Phone ? 'Your account' : 'Your subscription'} opens every past lesson.</p>`) : gone.length ? `<p>${Phone ? 'Each lesson is open on its own day, until midnight.' : 'Each lesson is free on its own day. Later on, a subscription will open the ones you missed, so you can fill those pages in.'}</p>` : '<p>Daybrush just started, so there are no past lessons yet.</p>'}${gone.length ? `<ol class="days">${gone.map(tile).join('')}</ol>` : ''}
  <p class="on"><a class="quiet" href="#${tab}">${tab === 'today' ? "Back to today's lesson" : 'Back to your sketchbook'}</a></p></section>`;
  view.querySelectorAll('[data-shut]').forEach(b => b.onclick = () => { const n = +b.dataset.shut; UI.toast(n > TODAY ? `${lessonOf(n).style} opens ${n === TODAY + 1 ? 'tomorrow' : 'on ' + say(n)}.` : `${lessonOf(n).style} was open on ${say(n, short)}.${Phone ? '' : ' Past lessons are locked for now.'}`); });
  if (S.own) $('#own-off').onclick = () => { delete S.own; save(); go(); UI.toast('Testing view is off.'); };
  // coming from a gap in the sketchbook: go to that day
  if (want >= 0) requestAnimationFrame(() => { const w = view.querySelector('.want'); if (w) { w.scrollIntoView({ block: 'center' }); w.firstChild.click(); } });
},
account() { Account.page(); }};

// how to shade, with pictures; the drawings load the first time
function shading() { box.innerHTML = `<div class="load" style="position:relative;min-height:200px;width:100%">${UI.ring()}</div>`; box.onclose = null; box.showModal(); script('shade.js').then(() => { if (box.open) { showShading(box); box.scrollTop = 0; } }, () => { box.close(); UI.toast('That page could not load. Check your connection and try again.'); }); }
const CAMERA = !Phone && matchMedia('(pointer:coarse)').matches ? "If the camera won't open, take the picture in your camera app first, then choose it here." : '';

// iPhone app: the camera and photo library buttons
const fromPhone = (root, use) => root.querySelectorAll('[data-from]').forEach(b => b.onclick = async () => { $('#err').textContent = ''; try { const f = await Phone.picture(b.dataset.from); if (f) await use(f); } catch (e) { $('#err').textContent = e.message; } });
// one finished piece, seen large
function show(b) {
  const day = b.day >= 0 ? say(b.day, { month: 'long', day: 'numeric' }) : b.date;
  // three states: looking at it, asked to remove it, or a new photo waiting for a yes; nothing is lost until someone says so
  const paint = (state, fresh) => { const src = fresh || b.img, on = (id, f) => { const e = box.querySelector(id); if (e) e.onclick = f; };
    box.innerHTML = `<div class="held"><button class="icon" id="shut" aria-label="Close"><svg viewBox="0 0 22 22" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M4 4l14 14M18 4L4 18"/></svg></button>
    ${src ? `<img src="${esc(src)}" alt="Your ${esc(b.style)} piece">` : ''}${state === 'remove' ? `<h2 id="box-title">Remove your ${esc(b.style)}?</h2><p>${b.img ? 'The photo goes too, and ' : ''}${day} will be empty in your sketchbook.</p><div class="tools"><button class="btn go" id="keep">Keep it</button><button class="btn plain" id="drop-yes">Remove it</button></div>`
    : state === 'swap' ? '<h2 id="box-title">Use this photo?</h2><p>It takes the place of the one you have now.</p><div class="tools"><button class="btn go" id="keep">Keep the old one</button><button class="btn plain" id="swap-yes">Use the new one</button></div>'
    : `<h2 id="box-title">${esc(b.style)}</h2><p class="small">${esc(b.date)}, ${esc(b.level)}</p><div class="tools"><button class="btn plain" id="send">Share</button>${Phone ? `<button class="btn plain" data-from="camera">${b.img ? 'New photo' : 'Take a photo'}</button><button class="btn plain" data-from="library">${b.img ? 'Choose another' : 'Choose a photo'}</button>` : `<label class="btn file">${b.img ? 'Change photo' : 'Add a photo'}<input type="file" accept="image/*"></label>`}</div>${b.img || !CAMERA ? '' : `<p class="small">${CAMERA}</p>`}`}
    <p id="err" role="alert"></p>${state ? '' : '<button class="quiet small" id="drop-it">Remove this piece</button>'}</div>`;
    const use = photo => { const was = b.img; b.img = photo; save(); if (saveFailed) { b.img = was; save(); paint(); $('#err').textContent = 'This browser has no room left for that photo.'; } else paint(); };
    on('#shut', () => box.close()); on('#keep', () => paint()); on('#send', () => share(b)); on('#swap-yes', () => use(fresh)); on('#drop-it', () => { paint('remove'); $('#keep').scrollIntoView({ block: 'nearest' }); });
    on('#drop-yes', () => { const i = S.book.indexOf(b); S.book.splice(i, 1); save(); box.close(); UI.buzz(); UI.toast(`${b.style} removed.`, 'Undo', () => { S.book.splice(i, 0, b); save(); if (read().page === 'sketchbook') P.sketchbook(); }); });
    const pick = box.querySelector('input, [data-from]'), got = async f => { if (!f) return; try { const p = await readPhoto(f); if (!pick.isConnected) return; if (b.img) { paint('swap', p); $('#keep').scrollIntoView({ block: 'nearest' }); } else use(p); } catch { $('#err').textContent = 'That file could not be opened as a picture. Try a JPG or PNG.'; } };
    if (Phone) fromPhone(box, got); else if (pick) pick.onchange = e => got(e.target.files[0]); };
  paint(); Account.photo(b).then(big => { const i = box.querySelector('.held img'); if (big && i && i.src === b.img) i.src = big; }); box.onclose = () => { if (read().page === 'sketchbook') P.sketchbook(); }; box.showModal();
}

const step = {
history(l, n) {
  const t = l.story.tryIt, s = t.s || 1, w = 100 / s, L = l.look.dots, q = l.quiz[n % l.quiz.length];
  view.innerHTML = `<article class="room"><section class="hang"><div class="lead"><h1>${l.story.title}</h1>${l.story.body.map(p => `<p>${p}</p>`).join('')}</div>
  <div class="art"><div class="pic show"><div class="lens" id="lens"><img id="main-pic" ${picture(l.story.img || l.img)} alt="${esc(l.story.alt || l.alt)}">${t.over ? `<img class="over" id="over" ${picture(t.over)} alt="">` : ''}${t.type === 'pix' ? '<canvas class="over" id="pix" style="opacity:1"></canvas>' : ''}${t.detail ? `<img class="det" id="det" src="${t.detail.replace(/\.\w+$/, '.webp')}" decoding="async" alt="" style="left:${t.x - w / 2}%;top:${t.y - w / 2}%;width:${w}%">` : ''}</div></div>
  <p class="small">${l.story.by || l.by}</p><p class="cue">${t.ask}</p>
  <input type="range" id="drain" min="0" max="100" value="${t.type === 'spot' ? 100 : 0}" aria-label="${esc(t.ends[0])} to ${esc(t.ends[1])}"><div class="ends"><span>${t.ends[0]}</span><span>${t.ends[1]}</span></div>
  <p id="aha" aria-live="polite"></p></div></section>
  <section><h2>How it happened</h2><ol class="past">${l.history.map(h => `<li><b>${h.y}</b><h3>${h.t}</h3><p>${h.d}</p></li>`).join('')}</ol></section>
  <section class="hang"><div class="lead"><h2>Look closely</h2><p>Tap a number on the picture.</p><div class="found" aria-live="polite"><h3 id="lt"></h3><p id="ld"></p></div></div>
  <div class="art"><div class="pic show"><img ${picture(l.look.img)} loading="lazy" alt="${esc(l.look.alt)}">${L.map((o, i) => `<button class="dot" style="left:${o.x}%;top:${o.y}%" aria-pressed="${!i}" aria-label="${esc(o.t)}">${i + 1}</button>`).join('')}</div><p class="small">${l.look.by}</p></div></section>
  <section class="quiz"><h2>${q.q}</h2><div>${q.a.map(a => `<button>${a}</button>`).join('')}</div><p aria-live="polite"></p></section>
  <details class="extra"><summary>More about ${l.style}</summary><dl>${l.words.map(w => `<div><dt>${w[0]}</dt><dd>${w[1]}</dd></div>`).join('')}</dl>
  <div class="pair">${l.extras.map(e => e.link ? `<p><a href="${e.link}" target="_blank" rel="noopener">${e.label}</a><br><span class="small">${e.cap}</span></p>` : `<figure><button data-zoom="${l.extras.indexOf(e)}" aria-label="Open large: ${esc(e.alt)}"><img ${picture(e.img, '25vw', '45vw')} loading="lazy" alt="" style="object-position:${e.pos}"></button><figcaption>${e.cap}</figcaption></figure>`).join('')}</div></details></article>`;
  view.querySelectorAll('.pic.show>img').forEach(i => { const f = () => i.parentNode.style.setProperty('--r', i.naturalWidth / i.naturalHeight); i.complete && i.naturalWidth ? f() : i.addEventListener('load', f); });
  view.querySelectorAll('[data-zoom]').forEach(b => b.onclick = () => { const e = l.extras[+b.dataset.zoom]; UI.zoom(e.img, e.alt, e.cap); });
  const dots = [...view.querySelectorAll('.dot')], pick = i => { dots.forEach((b, k) => b.setAttribute('aria-pressed', k === i)); $('#lt').textContent = L[i].t; $('#ld').textContent = L[i].d; };
  dots.forEach((b, i) => b.onclick = () => pick(i)); pick(0);
  const bs = [...view.querySelectorAll('.quiz button')]; bs.forEach((b, k) => b.onclick = () => { bs.forEach((x, j) => x.className = j === k ? (k === q.c ? 'right' : 'wrong') : ''); view.querySelector('.quiz>p').textContent = k === q.c ? `Yes. ${q.why}` : 'Not quite. Have another go.'; UI.buzz(k === q.c ? 12 : 40); });
  $('#next').textContent = 'Make one';
  nav.next = () => { const on = () => { at(n).read = true; save(); location.hash = link(n, 'make'); }; at(n).with || at(n).m ? on() : ask('Make it', () => { at(n).with = true; on(); }, S.asked ? 'mat' : 'both'); };
  nav.back = () => location.hash = link(n);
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
// warm-up, six steps, then hanging it up: 0, 1 to 6, 7
make(l, n, dir = 0) {
  stop(); stop = () => {}; const me = at(n); me.read = true; me.m = Math.max(0, Math.min(7, me.m || 0)); save();
  const to = k => { const was = me.m; me.m = k; save(); scrollTo(0, 0); if (was > 0 && was < 7 && k > 0 && k < 7) { turnTo(k); UI.enter(Math.sign(k - was)); } else { step.make(l, n); UI.waitFor(view); UI.enter(Math.sign(k - was)); } };
  // each step is written for the materials the person picked; with just a pencil, colors become light, medium and dark and the demo turns gray
  const mat = S.mat, lead = mat === 'lead', li = LEVELS.indexOf(lv()), M = l.mats?.[mat] || {}, title = s => s.name?.[mat] || s.t;
  const NAMES = k => k ? k < 7 ? `Step ${k}: ${title(l.steps[k - 1])}` : 'Finish' : 'Warm-up';
  const rail = () => `<div class="rail" role="group" aria-label="Parts of making it">${[...Array(8).keys()].map(k => `<button aria-label="${esc(NAMES(k))}"></button>`).join('')}</div>`;
  const mark = () => view.querySelectorAll('.rail button').forEach((b, k) => { b.className = k < me.m ? 'past-it' : ''; k === me.m ? b.setAttribute('aria-current', 'step') : b.removeAttribute('aria-current'); b.onclick = () => to(k); });
  let turnTo = () => {};
  nav.next = () => me.m < 7 ? to(me.m + 1) : keep(); nav.back = () => me.m ? to(me.m - 1) : location.hash = link(n, 'history');
  if (me.m === 0) {
    const p = l.practice;
    view.innerHTML = `${rail()}<section class="bench warm"><div class="lead"><p class="when">Warm-up, here on the screen</p><h1>${p.title}</h1><p>${p.body}</p></div><div class="art"><div class="pic"><canvas id="pad" width="800" height="800" role="img" aria-label="Practice square"></canvas></div>
    <div class="tools">${p.colors.map((c, i) => `<button class="sw" style="background:${c[1]}" aria-label="${c[0]}" aria-pressed="${!i}"></button>`).join('')}</div>
    <div class="tools"><button class="btn" id="act" aria-pressed="false">Step back</button><button class="btn plain" id="undo">Undo</button><button class="btn plain" id="clear">Clear</button><button class="btn plain" id="fill">Fill it for me</button></div></div>
    <div class="lead"><p>${p.drills[lv().id]}</p><p id="msg" aria-live="polite">${p.start}</p>
    <div class="need"><h3>You need</h3><p>${M.kit || l.kit[mat] || 'A pencil, an eraser and a sheet of paper. Where a step names a color, shade that part light, medium or dark instead.'}</p><p class="small">The steps are written for ${WITH[mat] || WITH.any}, and for someone ${['new to art', 'with some practice', 'experienced'][li]}. <button id="change">Change</button></p></div></div></section>`;
    startPractice(p, $, view); $('#change').onclick = () => ask('Done', () => step.make(l, n)); $('#next').textContent = 'Go to step 1';
  } else if (me.m < 7) {
    view.innerHTML = `${rail()}<section class="bench"><div class="art"><div class="pic"><canvas id="easel"${lead ? ' class="gray"' : ''} width="1200" height="930" role="img" aria-label="Step by step demonstration of the finished piece"></canvas><div class="load" id="busy">${UI.ring()}</div></div>
    <div class="tools"><button class="btn plain" id="replay">Replay this step</button><button class="btn plain" id="whole">Show finished</button></div></div>
    <div class="lead" aria-live="polite"><p class="when" id="sn"></p><h1 id="st"></h1><p id="sd"></p><div id="how"></div><p id="sk"></p>${/any|lead|pencil/.test(mat) ? '<p><button class="quiet" id="shade">How to shade</button></p>' : ''}<p id="sm" class="small"></p></div></section>`;
    const cv = $('#easel'), g = cv.getContext('2d', { alpha: false }), shots = []; let D = null, raf = 0, K = 3, full = 0;
    const size = () => { K = Math.min(3, Math.max(1.5, cv.clientWidth * devicePixelRatio / D.w)); cv.width = Math.round(D.w * K); cv.height = Math.round(D.h * K); };
    const wipe = () => { g.fillStyle = D.base; g.fillRect(0, 0, cv.width, cv.height); };
    // a finished step is kept as a picture, so going back or replaying it costs nothing
    const shoot = k => { full = k; if (shots[k]) return; const c = shots[k] = document.createElement('canvas'); c.width = cv.width; c.height = cv.height; c.getContext('2d', { alpha: false }).drawImage(cv, 0, 0); };
    // paints up to step k, then plays step k + 1 when asked; each frame stops after a few milliseconds so the page stays quick
    const paint = (k, then) => { cancelAnimationFrame(raf); let s = k; while (s && !shots[s]) s--; if (s !== full || !s) { s ? g.drawImage(shots[s], 0, 0) : wipe(); } full = -1; let i = 0;
      const f = () => { const end = performance.now() + 7; while (s < k) { const a = D.steps[s]; while (i < a.length) { drawMark(g, a[i], K, i, D.steps); if (!(++i % 8) && performance.now() > end) { raf = requestAnimationFrame(f); return; } } i = 0; shoot(++s); } full = k; then?.(); }; f(); };
    const play = k => { if (!D) return; if (calm.matches) return paint(k + 1); paint(k, () => { const a = D.steps[k], dur = 1500 + Math.min(3200, a.length * 3); let i = 0, t0 = 0; full = -1;
      const f = t => { t0 ||= t; const want = Math.min(a.length, Math.ceil((t - t0) / dur * a.length)), end = performance.now() + 9; while (i < want && performance.now() < end) { drawMark(g, a[i], K, i, D.steps); i++; }
        if (i < a.length) raf = requestAnimationFrame(f); else shoot(k + 1); }; raf = requestAnimationFrame(f); }); };
    turnTo = k => { const s = l.steps[k - 1]; mark();
      $('#sn').textContent = `Step ${k} of 6, ${mat === 'screen' ? 'in your drawing app' : 'on your own paper'}`; $('#st').textContent = title(s);
      const say = s.say?.[mat]?.[li] || s[lv().id], how = s.by?.[mat], own = how || s.say?.[mat]?.[li], tip = !li && how ? '' : lead ? own || !/colou?r|paint|ink|red|blue|green|yellow|orange|pink|purple|brown|gold|white|black/i.test(say) ? '' : 'With one pencil, copy the light, medium and dark you see in the picture.' : s.kit[mat] || '', moves = (how || []).map(t => `<li>${t}</li>`).join('');
      $('#sd').textContent = say; $('#how').innerHTML = !how ? '' : li ? `<details class="extra"><summary>The same step, move by move</summary><ol>${moves}</ol></details>` : `<ol>${moves}</ol>`; $('#how').hidden = !how; $('#sk').textContent = tip; $('#sk').hidden = !tip;
      $('#sm').innerHTML = `About ${s.min[li]} minutes. Written for ${WITH[mat] || WITH.any}. <button id="swap">Change</button>${k === 1 ? '<br>' + l.demoNote : ''}`; $('#swap').onclick = () => ask('Done', () => step.make(l, n), 'mat'); $('#next').textContent = k < 6 ? `Go to step ${k + 1}` : "I'm finished"; play(k - 1); };
    if ($('#shade')) $('#shade').onclick = shading; $('#replay').onclick = () => play(me.m - 1); $('#whole').onclick = () => D && paint(6); stop = () => cancelAnimationFrame(raf);
    const ready = () => { if (!cv.isConnected) return; $('#busy')?.remove(); D = DEMOS[l.id]; if (lead && D.lead) { const [k, cut, marks] = D.lead; D = { ...D, steps: D.steps.map((a, i) => i === k ? [...marks, ...a.slice(cut)] : a) }; } cv.parentNode.style.setProperty('--r', D.w / D.h); cv.style.aspectRatio = D.w + '/' + D.h; size(); play(me.m - 1); };
    turnTo(me.m);
    if (DEMOS[l.id]) ready(); else script(`demo-${l.id}.js`).then(ready, () => { $('#busy')?.remove(); $('#sm').append(' The demo picture could not load, but the steps still work.'); });
  } else {
    view.innerHTML = `${rail()}<section class="bench"><div class="art">${Phone ? '<div class="drop" id="drop"></div><div class="tools"><button class="btn plain" data-from="camera">Take a photo</button><button class="btn plain" data-from="library">Choose a photo</button></div>' : '<label class="drop" id="drop"></label>'}</div>
    <div class="lead"><h1>Hang it up</h1><p>Prop your piece up, walk across the room and turn around. Can you see these?</p><ul class="see">${(M.checks || l.checks).map(c => `<li>${c}</li>`).join('')}</ul><p class="small">${M.next?.[li] || l.next[lv().id]}</p><p id="err" role="alert"></p></div></section>`;
    const drop = $('#drop'), paint = () => { drop.innerHTML = `${photo ? `<img src="${photo}" alt="Your piece">` : `<span>Add a photo of your piece<small>You can also skip this and add one later.${CAMERA ? `<br>${CAMERA}` : ''}</small></span>`}${Phone ? '' : '<input type="file" id="photo-file" accept="image/*" aria-label="Add a photo of your piece">'}`;
      if (!Phone) $('#photo-file').onchange = e => use(e.target.files[0]); };
    const use = async f => { if (!f) return; drop.firstElementChild.outerHTML = UI.ring('Opening your photo'); $('#err').textContent = ''; try { photo = await readPhoto(f); } catch { $('#err').textContent = 'That file could not be opened as a picture. Try a JPG or PNG.'; } paint(); };
    if (Phone) fromPhone(view, use);
    paint(); $('#next').textContent = 'Put it in my sketchbook';
  }
  const keep = () => {
    if (n > TODAY) { location.hash = 'past'; UI.toast('This lesson hasn\'t come up yet, so it won\'t go in your sketchbook.'); return; }
    const was = piece(n), i = S.book.indexOf(was), b = { day: n, style: l.style, mat, level: lv().name, date: say(n, { month: 'long', day: 'numeric', year: 'numeric' }), img: photo, cloud: !!was?.cloud && !photo?.startsWith('data:') };
    if (was) S.book[i] = b; else S.book.unshift(b);
    S.from = Math.min(S.from, n); save();
    if (saveFailed) { if (was) S.book[i] = was; else S.book.shift(); save(); $('#err').textContent = 'This browser has no room left. Remove an older piece from your sketchbook, or save without a photo.'; $('#err').scrollIntoView({ block: 'center' }); return; }
    S.D[n] = { read: false, m: 0 }; save(); location.hash = 'sketchbook'; UI.buzz(30); UI.toast(`${l.style} is in your sketchbook.`);
    if (Phone && !S.remind) setTimeout(() => { if (read().page === 'sketchbook' && !box.open) askRemind(P.sketchbook); }, 1200);
  };
  mark();
}};

const fetchLesson = l => Promise.all([l.steps || script(`lesson-${l.id}.js`), window.startPractice || script('practice.js')]);
const nav = { next: null, back: null }, TABS = ['today', 'sketchbook'], places = {};
let from = null, tab = 'today';
function read() {
  const h = location.hash.slice(1); if (h === 'sketchbook' || h === 'you') return { page: 'sketchbook', d: 1 }; if (h === 'past' || h === 'account') return { page: h, d: 2 };
  const m = h.match(/^(?:day-(\d{1,5}))?-?(history|make)?$/), n = m?.[1] ? +m[1] : TODAY, part = m?.[2];
  if (!open(n)) return n <= TODAY + SOON ? { page: 'past', want: n, d: 2 } : { page: 'today', d: 0 };
  return part ? { n, part, d: part === 'make' ? 21 : 20 } : n === TODAY ? { page: 'today', d: 0 } : { n, d: 3 };
}
function go() {
  stop(); stop = () => {}; nav.next = nav.back = null; if (box.open) { box.onclose = null; box.close(); } UI.zoom();
  if (!/(history|make)$/.test(location.hash)) TODAY = dayNow();
  const w = read(), h = location.hash, n = w.page === 'today' ? TODAY : w.n, dir = from ? Math.sign(w.d - from.d) : 0;
  if (from) places[from.h] = scrollY;
  if (w.page === 'today' || w.page === 'sketchbook') tab = w.page; else if (w.want < TODAY) tab = 'sketchbook';
  if (w.part && cur !== n) { cur = n; photo = piece(n)?.img || null; }
  document.body.classList.toggle('lesson', !!w.part); $('#bar').hidden = $('#foot').hidden = !w.part;
  document.querySelectorAll('#tabs a').forEach(a => a.dataset.tab === (w.page === 'today' ? 'today' : w.page === 'account' ? '' : w.page === 'past' ? tab : 'sketchbook') ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
  if (w.part) {
    $('#crumbs').innerHTML = [['history', 'History'], ['make', 'Make']].map(x => `<li><a href="#${link(n, x[0])}"${x[0] === w.part ? ' aria-current="step"' : ''}>${x[1]}</a></li>`).join('');
    $('#bar .icon').href = '#' + link(n); const l = lessonOf(n);
    if (l.steps && window.startPractice) step[w.part](l, n);
    else { view.innerHTML = `<div class="load still">${UI.ring()}</div>`; const now = () => location.hash === h; $('#next').textContent = '';
      fetchLesson(l).then(() => now() && go(), () => { if (now()) { view.innerHTML = '<section class="page"><h1>This lesson didn\'t load</h1><p class="sum">Check your connection, then try again.</p><button class="btn" id="retry">Try again</button></section>'; $('#retry').onclick = go; } }); }
  } else if (w.page) P[w.page](w.want); else cover(n);
  UI.waitFor(view); UI.hush(); scrollTo(0, w.d === 1 && from?.d > 1 && from.d < 20 ? places[h] || 0 : 0); from = { h, d: w.d }; UI.enter(dir); move(true);
}
const refresh = () => { TODAY = dayNow(); go(); Account.touch(0); newest(true); };
$('#next').onclick = () => nav.next?.(); $('#back').onclick = () => nav.back?.();
const UPTO = { 1: 'today', 2: 'sketchbook', 3: 'past' };
// the last screen of a lesson saves your piece, so that takes a real tap
const can = dir => { const w = read(); return w.part ? dir < 0 || w.part === 'history' || at(w.n).m < 7 : dir < 0 ? w.d > 0 : w.d === 0; };
const turn = dir => { const w = read(); if (w.part) $(dir > 0 ? '#next' : '#back').click(); else location.hash = dir > 0 ? 'sketchbook' : w.page === 'past' ? tab : UPTO[w.d]; };
UI.gesture({ can, turn, refresh, canPull: () => !read().part });
addEventListener('keydown', e => { const dir = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!dir || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || box.open || e.target.closest('input,select,textarea')) return; if (read().part && can(dir)) { e.preventDefault(); turn(dir); } });
const up = () => scrollTo({ top: 0, behavior: calm.matches ? 'auto' : 'smooth' });
document.querySelectorAll('#tabs a').forEach(a => a.addEventListener('click', e => { if (read().page === a.dataset.tab) { e.preventDefault(); up(); } UI.buzz(); }));
$('#mark').onclick = () => read().page === 'today' ? up() : location.hash = 'today';
// A page that is open, or saved to a Home Screen, moves to the newest version by itself. version.txt is written on every publish.
// It waits while you are in a lesson, looking at a piece, filling in a form, able to undo, or touching the screen, so nothing is lost.
const MINE = +($('script[src*="app.js?v="]')?.getAttribute('src').match(/v=(\d+)/)?.[1] || 0);
let looked = 0, ready = 0, touched = 0;
for (const e of ['pointerdown', 'keydown', 'scroll']) addEventListener(e, () => touched = Date.now(), { capture: true, passive: true });
const move = (now = false) => {
  if (ready <= MINE || read().part || box.open || $('#glass')?.open || saveFailed || !$('#toast').hidden || /access_token|code=/.test(location.href) || !now && !document.hidden && Date.now() - touched < 15000) return;
  if ([...document.querySelectorAll('.acct input, .acct textarea')].some(i => i.value && !['checkbox', 'hidden'].includes(i.type) && !i.hidden)) return;
  const [was, when] = (sessionStorage.getItem('daybrush-new') || '').split(' '); if (+was === ready && Date.now() - when < 12e4) return;
  sessionStorage.setItem('daybrush-new', `${ready} ${Date.now()}`);
  // the number in the address gets past every saved copy; it is taken off again as the new page opens
  const u = new URL(location.href); u.searchParams.set('v', ready); location.replace(u);
};
const newest = async (now = false) => { if (!MINE || Date.now() - looked < 1e4) return; looked = Date.now();
  try { const r = await fetch(`version.txt?t=${Date.now()}`, { cache: 'no-store' }), n = r.ok ? +(await r.text()) : 0; if (n > MINE) { ready = n; fetch(location.pathname, { cache: 'reload' }).catch(() => {}); move(now); } } catch {} };
if (/[?&]v=\d+/.test(location.search)) { const u = new URL(location.href); u.searchParams.delete('v'); history.replaceState(null, '', u); }
box.addEventListener('close', () => setTimeout(() => move(true), 400));
// midnight: the front wall changes by itself; a lesson you are in the middle of stays open until you leave it
const tick = () => { const w = read(); if (dayNow() !== TODAY && !w.part) refresh(); else if ($('#wait')) $('#wait').textContent = wait(); };
setInterval(() => { tick(); move(); if (!document.hidden && Date.now() - looked > 9e4) newest(); }, 2e4);
for (const e of ['visibilitychange', 'pageshow', 'focus', 'online']) (e === 'visibilitychange' ? document : window).addEventListener(e, () => { if (!document.hidden) { tick(); newest(true); } }); newest(true);
// testing view, opened by a private link
const KEYSUM = 'f58521664b64d30a9ee58c48ef15ebc3f1eb8796629b0a7481969f186b89127b';
async function unlock() {
  const m = location.hash.match(/^#open=(.+)/); if (!m) return false; history.replaceState(null, '', '#past');
  const sum = [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(m[1])))].map(b => b.toString(16).padStart(2, '0')).join('');
  if (sum === KEYSUM) { S.own = true; save(); } go(); return true;
}
Account.start({ S, save, date: n => say(n, { month: 'long', day: 'numeric', year: 'numeric' }), today: () => TODAY,
  redraw() { const w = read(); if (box.open) return; if (w.page === 'sketchbook') { const y = scrollY, o = $('#sets')?.open; P.sketchbook(); if (o) $('#sets').open = true; scrollTo(0, y); } else if (w.page === 'today') cover(TODAY); else if (w.page === 'past') { const y = scrollY; P.past(w.want); scrollTo(0, y); } else if (!w.part && $('.days')) go(); } });
history.scrollRestoration = 'manual'; addEventListener('hashchange', async () => { if (!await unlock()) go(); });
unlock().then(did => { if (!did) go(); const b = $('#boot'); if (b) { b.classList.add('off'); setTimeout(() => b.remove(), 300); }
  // once the first screen is up, quietly fetch what Start will need
  const im = $('.wall img'), l = lessonOf(TODAY), early = () => (window.requestIdleCallback || setTimeout)(() => fetchLesson(l).then(() => script(`demo-${l.id}.js`)).catch(() => {})); if (!im || im.complete) early(); else im.addEventListener('load', early, { once: true }); });
}
