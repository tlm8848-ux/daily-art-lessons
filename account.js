// Accounts: signing in, and keeping the sketchbook in step with the database.
// Everything still works signed out. localStorage is the working copy; sync() matches it to the account.
// The key below is meant to be public. The database's own rules decide who can read what.
const Account = (() => {
  const Phone = window.Phone, SITE = Phone ? 'https://daybrush.art/' : location.origin + location.pathname; // the iPhone app sends people to the website for links in emails
  const HOST = 'https://eolarkhvlodawusiaxgc.supabase.co', KEY = 'sb_publishable_Lq4v5YhiTHMEjMBcnbRhDw_qLAN4b1h', TERMS = 2;
  const MAIL = true; // Supabase sends email through Resend as noreply@daybrush.art; false makes "forgot password" take a message instead
  const MORNING = false; // the morning email; true once RESEND_API_KEY is set in Supabase
  let app = null, db = null, user = null, loading = null, timer = 0, running = null, again = false, state = '', mode = 'new', typed = {}, stopping = null, link = null;
  const removed = new Map(); // days taken out here, and when, so Undo has time to work
  const $ = s => document.querySelector(s), esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
  const isData = s => !!s && s.startsWith('data:'), piece = d => app.S.book.find(b => b.day === d);
  const unsaved = () => app.S.book.filter(b => b.day >= 0 && (!b.saved || isData(b.img))).length;
  const all = () => sub() && !!app.S.all; // the owner's account also opens lessons still to come
  const sub = () => !!app?.S.sub && new Date(app.S.sub) > new Date();
  const ok = async q => { const { data, error } = await q; if (error) throw error; return data; };

  // photos: the sketchbook shows small copies and the full one is fetched when a piece is opened.
  // Each is downloaded once per device and then kept in the browser's cache, under the time it was last changed.
  const SHELF = 'daybrush-photos', key = (id, b, big) => `${location.origin}${location.pathname}photo/${id}/${b.day}-${b.at || 0}${big ? '' : '-s'}`;
  const recall = async k => { if (Phone) return Phone.recall(k); try { const r = await (await caches.open(SHELF)).match(k); return r && await r.blob(); } catch {} };
  const stash = async (k, blob) => { if (Phone) return Phone.stash(k, blob); try { await (await caches.open(SHELF)).put(k, new Response(blob)); } catch {} };
  const shrink = async blob => { const p = await createImageBitmap(blob), k = Math.min(1, 360 / Math.min(p.width, p.height)), c = document.createElement('canvas'); c.width = Math.round(p.width * k); c.height = Math.round(p.height * k);
    c.getContext('2d').drawImage(p, 0, 0, c.width, c.height); return new Promise(yes => c.toBlob(yes, 'image/jpeg', .78)); };
  const file = (id, b, big) => `${id}/${b.day}${big || !b.at ? '' : '-s'}.jpg`; // photos from before small copies have no time and one file
  async function fetchPhoto(id, b, big) {
    const k = key(id, b, big), path = file(id, b, big), nonce = b.at || 0; let blob = await recall(k);
    if (!blob && db && user?.id === id) { blob = await ok(db.storage.from('pieces').download(path, { cacheNonce: nonce })); await stash(k, blob); }
    return blob && app.S.uid === id ? URL.createObjectURL(blob) : null;
  }
  let hanging = null;
  const photos = () => hanging ||= (async () => {
    const id = app.S.uid, todo = app.S.book.filter(b => b.day >= 0 && b.cloud && !b.img).sort((a, b) => b.day - a.day);
    await Promise.all(Array.from({ length: 5 }, async () => { for (let b; b = todo.shift();) try { const at = b.at, url = await fetchPhoto(id, b);
      if (url && !b.img && b.at === at) { b.img = url; const i = $(`[data-day="${b.day}"] i`); if (i) i.outerHTML = `<img src="${url}" alt="">`; } } catch {} }));
  })().finally(() => { hanging = null; });
  // the full-size picture for one opened piece, or nothing if it's already here
  const photo = async b => { if (!b.cloud || !app.S.uid || isData(b.img)) return null; try { return await fetchPhoto(app.S.uid, b, true); } catch { return null; } };

  // the Supabase library is only fetched when someone has an account or opens the account page
  const load = () => loading ||= new Promise((yes, no) => { const s = document.createElement('script'); s.src = 'supabase.js'; s.onload = yes; s.onerror = no; document.head.append(s); }).then(() => {
    db = supabase.createClient(HOST, KEY, { auth: { flowType: 'implicit', detectSessionInUrl: false, storageKey: 'daybrush-account' } });
    db.auth.onAuthStateChange((what, session) => setTimeout(() => changed(what, session)));
    return db;
  }).catch(e => { loading = null; throw e; });

  // signed in here before, and the key is still in this browser: the account just hasn't answered yet
  const waiting = () => { try { return !user && !!app.S.uid && !!localStorage.getItem('daybrush-account'); } catch { return false; } };
  let nudging = null, later = 0;
  const nudge = () => nudging ||= load().then(() => db.auth.getSession()).then(({ data }) => { if (data.session && !user) changed('', data.session); }).catch(() => {})
    .finally(() => { nudging = null; clearTimeout(later); if (waiting()) { set('failed'); if (location.hash === '#account') page(); later = setTimeout(nudge, 20000); } });

  function changed(what, session) {
    const S = app.S, was = user?.id; user = session?.user || null;
    if (!user) { if (waiting()) nudge(); else if (S.uid) { set('out'); mode = 'in'; if (location.hash === '#account') page(); } else if (was) redraw(); return; }
    if (S.uid && S.uid !== user.id) clear(); // someone else's pages were here
    S.uid = user.id; S.mail = user.email; app.save(true); try { navigator.storage?.persist?.().catch(() => {}); } catch {} // asks the browser not to clear the sign-in when space runs low
    if (was !== user.id) redraw(); sync();
  }

  const WORDS = { saving: 'Saving to your account…', saved: 'Saved to your account.', failed: "Not saved to your account yet. Daybrush will keep trying.", out: "You're signed out, so new pages are only on this device." };
  const set = s => { state = s; const p = $('#kept'); if (p) p.innerHTML = line(); badge(); };
  const line = () => app.S.uid ? `${WORDS[state] || WORDS.saving} <a href="#account">${state === 'out' ? 'Sign in' : 'Account'}</a>` : `Your pages are kept on this device only. <a href="#account">Save them to an account</a>`;
  const badge = () => { $('#me').style.visibility = location.hash === '#account' ? 'hidden' : ''; $('#me').textContent = user ? 'Account' : app.S.uid && state === 'out' ? 'Sign in' : app.S.uid ? 'Account' : 'Sign up'; };
  const redraw = () => { if (location.hash === '#account') page(); else app.redraw(); };

  const touch = (ms = 1500) => { if (!app?.S.uid) return; clearTimeout(timer); timer = setTimeout(sync, ms); };
  function sync() {
    if (!user) { if (waiting()) nudge(); return Promise.resolve(); }
    if (!navigator.onLine) { set('failed'); return Promise.resolve(); }
    if (running) { again = true; return running; }
    clearTimeout(timer); set('saving');
    return running = (async () => { do { again = false; await match(user.id); } while (again && user); })()
      .then(() => { set('saved'); photos(); }, e => { console.warn('Daybrush sync:', e?.message || e); set(user ? 'failed' : app.S.uid ? 'out' : ''); if (user) touch(again ? 1000 : 60000); again = false; }).finally(() => { running = null; });
  }

  async function match(id) {
    const S = app.S, before = JSON.stringify([S.book, S.from, S.sub, S.all, S.name, S.morning]);
    const still = () => { if (user?.id !== id) throw new Error('signed out'); };
    const rows = []; for (let i = 0; ; i += 1000) { const r = await ok(db.from('pieces').select('day,style,level,has_photo,photo_at').order('day').range(i, i + 999)); rows.push(...r); if (r.length < 1000) break; }
    const [me, pass, mail] = await Promise.all([ok(db.from('profiles').select('name,level,materials,first_day').maybeSingle()), ok(db.from('subscriptions').select('status,expires_at,all_days,is_owner').maybeSingle()), MORNING ? ok(db.from('morning_emails').select('enabled,zone').maybeSingle()) : null]);
    still(); if (!me) { await leave(); redraw(); UI.toast('This account was deleted, so its pages are gone from this device too.'); throw new Error('account gone'); }
    const known = S.cloud ||= {}, there = new Map(rows.map(r => [r.day, r]));

    // from the account to this device
    for (const r of rows) {
      const b = piece(r.day);
      if (!b) { if (!known[r.day]) S.book.push({ day: r.day, style: r.style, level: r.level, date: app.date(r.day), img: null, cloud: r.has_photo, at: r.photo_at, saved: true }); }
      else if (b.saved && !isData(b.img) || !known[r.day] && r.has_photo && !b.img) { if (!r.has_photo || b.at !== undefined && b.at !== r.photo_at) b.img = null; Object.assign(b, { style: r.style, level: r.level, cloud: r.has_photo, at: r.photo_at, saved: true }); }
      known[r.day] = 1;
    }
    for (const d of Object.keys(known).map(Number)) if (!there.has(d)) { const b = piece(d); if (b?.saved && !isData(b.img)) S.book.splice(S.book.indexOf(b), 1); delete known[d]; }
    for (const b of S.book) if (b.saved && !there.has(b.day)) b.saved = false;
    S.book.sort((a, b) => (b.day ?? -1) - (a.day ?? -1));
    if (me.level && (!S.prof || S.prof === S.level + '|' + S.mat)) { S.level = me.level; S.mat = me.materials || S.mat; S.asked = true; }
    S.name = me.name || ''; S.from = Math.min(S.from, me.first_day); S.sub = pass && pass.status !== 'expired' ? pass.expires_at : null; S.all = !!S.sub && pass.all_days; S.owner = !!pass?.is_owner; S.morning = !!mail?.enabled; app.save(true);
    if (MORNING && (mail ? mail.enabled && mail.zone !== zone() : user.user_metadata?.morning)) await setMorning(true).catch(() => {}); // asked for at sign-up, or in a new time zone now

    // from this device to the account
    let trouble = null;
    for (const b of S.book.filter(b => b.day >= 0 && (!b.saved || isData(b.img)))) try {
      const img = b.img, fresh = isData(img), blob = fresh && await (await fetch(img)).blob();
      const at = fresh ? Date.now() : b.at ?? there.get(b.day)?.photo_at ?? 0, now = { day: b.day, at };
      if (fresh) { const small = await shrink(blob), put = (big, data) => ok(db.storage.from('pieces').upload(file(id, now, big), data, { upsert: true, contentType: 'image/jpeg', cacheControl: '31536000' }));
        await Promise.all([put(true, blob), put(false, small)]); await stash(key(id, now, true), blob); await stash(key(id, now), small); }
      await ok(db.from('pieces').upsert({ user_id: id, day: b.day, style: b.style, level: b.level, has_photo: fresh || !!b.cloud, photo_at: at })); still();
      known[b.day] = 1; if (b.img === img) { b.saved = true; b.cloud = fresh || !!b.cloud; b.at = at; if (fresh) b.img = URL.createObjectURL(blob); }
      app.save(true);
    } catch (e) { still(); trouble = e; }
    for (const d of Object.keys(known).map(Number)) {
      if (piece(d)) { removed.delete(d); continue; }
      if (!removed.has(d)) removed.set(d, Date.now());
      if (Date.now() - removed.get(d) < 8000) { touch(8500); continue; }
      await ok(db.storage.from('pieces').remove([`${id}/${d}.jpg`, `${id}/${d}-s.jpg`])); await ok(db.from('pieces').delete().eq('day', d)); still(); delete known[d]; removed.delete(d);
    }
    const mine = { level: S.asked ? S.level : null, materials: S.asked ? S.mat : null, first_day: S.from };
    if (mine.level !== me.level || mine.materials !== me.materials || mine.first_day !== me.first_day) await ok(db.from('profiles').update(mine).eq('id', id));
    still(); if (S.asked) S.prof = S.level + '|' + S.mat;

    app.save(true); if (JSON.stringify([S.book, S.from, S.sub, S.all, S.name, S.morning]) !== before) app.redraw();
    if (trouble) throw trouble;
  }

  // takes an account's pages off this device
  function clear() {
    const S = app.S; S.book.splice(0, S.book.length, ...S.book.filter(b => b.day === undefined)); S.D = {}; S.from = app.today();
    for (const k of ['uid', 'prof', 'cloud', 'sub', 'all', 'name', 'mail', 'owner', 'morning']) delete S[k]; removed.clear(); report = null; if (Phone) Phone.forget(); else try { caches.delete(SHELF).catch(() => {}); } catch {} state = ''; app.save(true); badge();
  }
  async function leave() { user = null; clearTimeout(timer); clear(); await db.auth.signOut({ scope: 'local' }); mode = 'in'; }

  // what went wrong, in plain words, and which box it's about
  const plain = e => { const m = e?.message || '', at = (field, say, then) => ({ field, say, then });
    if (/invalid login/i.test(m)) return at('password', "That email and password don't match. Check both and try again.");
    if (/already registered/i.test(m)) return at('email', 'That email already has an account.', 'in');
    if (/not confirmed/i.test(m)) return at('', 'Open the link in the email we sent you first, then sign in.');
    if (/invalid.*email|email.*invalid|validate email/i.test(m)) return at('email', "That email address doesn't look right.");
    if (/same_password|different from the old/i.test(m + e?.code)) return at('password', "That's the password you already have. Pick a new one.");
    if (/password/i.test(m)) return at('password', 'Pick a longer password, at least 8 characters.');
    if (/not authorized|sending|email rate/i.test(m)) return at('', "We can't send that email right now. Please try again later.");
    if (/rate limit|too many/i.test(m) || e?.status === 429) return at('', 'Too many tries. Wait a few minutes, then try again.');
    return at('', "We couldn't reach your account. Check your connection and try again."); };

  const field = (name, label, type, auto, { hint = '', more = '', value = '' } = {}) => `<div class="field"><label for="f-${name}">${label}</label>${hint ? `<span class="small" id="h-${name}">${hint}</span>` : ''}
    <span class="in"><input id="f-${name}" name="${name}" type="${type}" autocomplete="${auto}" aria-describedby="${hint ? `h-${name} ` : ''}e-${name}" value="${esc(value)}" ${more}>${type === 'password' ? `<button type="button" class="peek" aria-label="Show password">Show</button>` : ''}</span><p class="bad" id="e-${name}" role="alert"></p></div>`;
  const emailBox = () => field('email', 'Email', 'email', 'username', { value: typed.email || app.S.mail || '', more: 'autocapitalize="none" spellcheck="false"' });
  const nameBox = value => field('name', 'Name <span class="small">(optional)</span>', 'text', 'name', { value, more: 'maxlength="40"' });
  const born = () => { const one = (n, label, auto, len) => `<label>${label}<input name="${n}" inputmode="numeric" autocomplete="${auto}" maxlength="${len}" aria-describedby="e-born"></label>`;
    return `<fieldset class="field born"><legend>Date of birth</legend><span class="small">We use this to check your age. The date stays on your device.</span><div>${one('bm', 'Month', 'bday-month', 2)}${one('bd', 'Day', 'bday-day', 2)}${one('by', 'Year', 'bday-year', 4)}</div><p class="bad" id="e-born" role="alert"></p></fieldset>`; };

  // a wrong letter in the email would lock someone out for good, so the usual slips get a second look
  const SLIPS = { 'gmial.com': 'gmail.com', 'gmai.com': 'gmail.com', 'gamil.com': 'gmail.com', 'gmail.co': 'gmail.com', 'gmail.con': 'gmail.com', 'gnail.com': 'gmail.com', 'hotmial.com': 'hotmail.com', 'hotmail.con': 'hotmail.com', 'yaho.com': 'yahoo.com', 'yahoo.con': 'yahoo.com', 'outlok.com': 'outlook.com', 'outlook.con': 'outlook.com', 'iclod.com': 'icloud.com', 'icloud.con': 'icloud.com', 'icoud.com': 'icloud.com' };
  let slipped = '';
  const checks = {
    email(v, f, last) { if (!v) return 'Enter your email address.'; if (!/^[^@\s]+@[^@\s]+\.[^@\s]{2,}$/.test(v)) return 'Enter the whole address, like name@example.com.';
      const [who, host] = v.toLowerCase().split('@'); if (mode === 'new' && SLIPS[host] && slipped !== v) { if (last) slipped = v; return `Did you mean ${who}@${SLIPS[host]}? If yours is right, press the button again.`; } },
    password: v => !v ? 'Enter your password.' : mode !== 'in' && v.length < 8 ? 'Use at least 8 characters.' : '',
    message: v => v ? '' : 'Tell us what you need help with.',
    agree: (v, f) => f.elements.agree.checked ? '' : 'Tick the box to agree first.',
    born(v, f) { const [m, d, y] = ['bm', 'bd', 'by'].map(n => +f.elements[n].value), t = new Date(y, m - 1, d); return m && d && y > 1900 && t.getMonth() === m - 1 && t.getDate() === d && t < new Date() ? '' : 'Enter your date of birth, like 3 / 27 / 2001.'; },
  };
  const title = () => app.S.uid && app.S.name ? `${esc(app.S.name)}’s sketchbook` : 'Sketchbook';

  // The morning email: off until someone asks for it, and sent at 8 in their own morning
  const zone = () => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone; } catch { return null; } };
  const setMorning = async on => { await load(); await ok(db.rpc('set_morning_email', { p_on: on, p_zone: zone() })); app.S.morning = on; app.save(true); };
  const PROMISE = "You'll get each day's lesson by email, starting tomorrow morning.";
  // a quiet link for the Today page, or nothing when they already get it
  const morning = () => !MORNING || app.S.morning ? '' : '<button class="quiet" type="button" data-morning>Email me each morning</button>';
  document.addEventListener('click', async e => { const b = e.target.closest?.('[data-morning]'); if (!b) return;
    if (!user) { if (!app.S.uid) { typed.morning = true; mode = 'new'; } location.hash = 'account'; return; }
    b.disabled = true; try { await setMorning(true); UI.toast(PROMISE); app.redraw(); } catch { b.disabled = false; UI.toast("That didn't save. Try again."); } });
  // the link at the bottom of the email, which works without signing in
  const stop = () => { stopping = 'now'; page(); load().then(() => ok(db.rpc('stop_morning_email', { p_token: typed.stop }))).then(() => { stopping = 'done'; app.S.morning = false; app.save(true); }, () => { stopping = 'failed'; }).then(() => { if (mode === 'stop') page(); }); };

  // Links in our emails carry the keys to an account, and anyone can send a link to their own. So a link signs in by itself only
  // when this browser asked for it. Otherwise the page names the account and waits for a yes, before any pages go there.
  const ASKED = 'daybrush-asked', asking = mail => { if (!Phone) try { localStorage.setItem(ASKED, mail.toLowerCase()); } catch {} }, asked = () => { try { return localStorage.getItem(ASKED); } catch { return null; } };
  async function enter() {
    const { access_token, refresh_token, type } = link; link.state = 'busy'; if (mode === 'link') page();
    try { await ok(db.auth.setSession({ access_token, refresh_token })); } catch { if (link) link.state = 'failed'; if (mode === 'link') page(); return; }
    await new Promise(r => setTimeout(r)); // changed() runs first, so the page knows who this is
    link = null; try { localStorage.removeItem(ASKED); } catch {}
    if (type === 'recovery') { mode = 'reset'; if (location.hash === '#account') page(); else location.hash = 'account'; } else { mode = 'in'; location.hash = 'sketchbook'; UI.toast("You're signed in."); }
  }
  async function arrive() {
    const mine = link; mine.state = 'busy';
    try { await load(); mine.mail = (await ok(db.auth.getUser(mine.access_token))).user.email; } catch { mine.state = 'failed'; if (mode === 'link') page(); return; } // the database says whose link it is, not the link
    if (link !== mine) return; // they left the page
    if (asked() === mine.mail.toLowerCase()) return enter();
    mine.state = 'ask'; page();
  }

  // The owner's page: who has an account and which days they made. The database refuses it to every other account.
  let report = null;
  const num = (n, one, many) => `${n} ${n === 1 ? one : many}`;
  const day = t => new Date(t).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
  function people(r) {
    const today = app.today(), row = (when, what, ...more) => `<li style="display:grid;grid-template-columns:72px 1fr;align-items:baseline;padding:12px 0"><time class="small">${when}</time><div style="overflow-wrap:anywhere"><p style="font:400 21px/1.3 var(--serif)">${what}</p>${more.map(m => `<p class="small">${m}</p>`).join('')}</div></li>`;
    const list = (head, rows, none) => `<h2>${head}</h2>${rows.length ? `<ol style="max-width:560px">${rows.join('')}</ol>` : `<p>${none}</p>`}`;
    return `<p class="sum">${num(r.total, 'person has an account', 'people have accounts')}. ${r.week} joined in the last 7 days.${r.waiting ? ` ${num(r.waiting, "more hasn't", "more haven't")} confirmed their email yet.` : ''}${r.mornings ? ` ${num(r.mornings, 'gets', 'get')} the morning email, and there's room for 80 a day.` : ''}</p>
      <p class="small">Your own account isn't counted, and neither are people who use Daybrush without one.</p>
      <h2>Help messages</h2>${r.help.length ? r.help.map(h => `<div class="field"><p class="small">${esc(h.email)}, ${day(h.created_at)}</p><p style="white-space:pre-wrap;overflow-wrap:anywhere">${esc(h.message || (h.topic === 'password' ? 'Needs a link to choose a new password.' : ''))}</p><div class="tools"><a class="quiet" href="mailto:${encodeURIComponent(h.email).replace('%40', '@')}?subject=Daybrush">Reply by email</a><button class="quiet" type="button" data-answered="${+h.id}">Mark as answered</button></div></div>`).join('') : '<p>No messages waiting.</p>'}
      ${list('Lessons', r.days.map(d => row(day(app.date(d.day)), esc(d.style), `${d.made} made it${d.day < today ? `, ${d.back} back the next day` : ' so far'}`)), 'Nobody has saved a piece yet.')}
      ${list('People', r.people.map(p => row(day(p.joined), esc(p.name || p.email), ...(p.name ? [esc(p.email)] : []), p.confirmed ? `${num(p.made, 'piece', 'pieces')}${p.seen ? `, last here ${day(p.seen)}` : ''}` : 'Not confirmed')), 'Nobody else has an account yet.')}<p class="on"></p>`;
  }
  async function showPeople() {
    const put = html => { const p = $('#people'); if (p) p.innerHTML = html; };
    try { report = await ok(db.rpc('owner_report')); if (!$('#people')) return; put(people(report));
      document.querySelectorAll('[data-answered]').forEach(b => b.onclick = async () => { b.disabled = true; try { await ok(db.rpc('owner_answered', { p_id: +b.dataset.answered })); showPeople(); } catch { b.disabled = false; UI.toast("That didn't save. Try again."); } }); }
    catch (e) { put(`<p>${e?.code === '42501' ? 'Only the owner of Daybrush can open this page.' : "This couldn't load. Check your connection and try again."}</p>`); }
  }

  function page() {
    const view = $('#view'), S = app.S, email = esc(user?.email || ''), asked = mode;
    // what's already typed survives a refresh of this page
    const old = $('.acct')?.dataset.for === asked ? [...document.querySelectorAll('.acct input, .acct textarea')].map(i => [i.name, i.type === 'checkbox' ? i.checked : i.value]) : [];
    const other = (m, t) => `<button class="quiet" type="button" data-mode="${m}">${t}</button>`;
    const wrap = (head, body) => { view.innerHTML = `<section class="page acct" data-for="${asked}"><h1>${head}</h1>${body}<p class="foot"><a class="quiet" href="#sketchbook">Back to your sketchbook</a><br><a class="quiet" href="terms.html">Terms</a><a class="quiet" href="privacy.html">Privacy</a>${asked === 'help' ? '' : other('help', 'Help')}</p></section>`;
      for (const [n, v] of old) { const i = view.querySelector(`[name="${n}"]`); if (i) i.type === 'checkbox' ? i.checked = v : i.value = v || i.value; }
      view.querySelectorAll('[data-mode]').forEach(b => b.onclick = () => turn(b.dataset.mode));
      view.querySelectorAll('.peek').forEach(b => b.onclick = () => { const i = b.previousElementSibling, on = i.type === 'password'; i.type = on ? 'text' : 'password'; b.textContent = on ? 'Hide' : 'Show'; b.setAttribute('aria-label', on ? 'Hide password' : 'Show password'); }); };
    const turn = m => { mode = m; page(); scrollTo(0, 0); };
    const err = t => { const p = $('#err'); if (p) p.textContent = t; };
    const form = fn => { const f = $('.acct form'), send = f.querySelector('.go'); f.noValidate = true;
      const names = [...f.querySelectorAll('.bad')].map(p => p.id.slice(2)), value = n => (f.elements[n]?.value || '').trim();
      const mark = (n, t) => { const p = $('#e-' + n); p.textContent = t || ''; p.closest('.field').querySelectorAll('input,textarea').forEach(i => t ? i.setAttribute('aria-invalid', 'true') : i.removeAttribute('aria-invalid')); };
      const look = (n, last) => { const t = checks[n]?.(n === 'password' ? f.elements[n].value : value(n), f, last); mark(n, t); return !t; };
      const keepTyped = () => { for (const n of ['email', 'name']) if (f.elements[n]) typed[n] = value(n); };
      f.addEventListener('input', e => { keepTyped(); const p = e.target.closest('.field')?.querySelector('.bad'); if (p?.textContent) mark(p.id.slice(2)); });
      f.addEventListener('change', e => { const n = e.target.name; if (['email', 'password'].includes(n) && e.target.value) look(n); });
      f.onsubmit = async e => { e.preventDefault(); if (send.disabled) return; err(''); keepTyped();
        const wrong = names.filter(n => !look(n, true)); if (wrong.length) { $('#e-' + wrong[0]).closest('.field').querySelector('input,textarea').focus(); return; }
        const was = send.textContent; send.disabled = true; send.textContent = 'One moment…';
        try { await load(); await fn(new FormData(f)); } catch (x) { const { field: at, say, then } = x.say ? x : plain(x);
          if (at && names.includes(at)) { mark(at, say); if (then) { $('#e-' + at).insertAdjacentHTML('beforeend', ` ${other(then, 'Sign in')}`); $('#e-' + at + ' button').onclick = () => turn(then); } f.elements[at].focus(); } else err(say); }
        send.disabled = false; send.textContent = was; }; };
    const go = '<p id="err" role="alert"></p><button class="btn go">';

    if (mode === 'help') {
      wrap('Help', `<p class="sum">Tell us what's wrong and we'll write back by email.</p><form>${field('email', 'Email', 'email', 'email', { value: user?.email || typed.email || '' })}<div class="field"><label for="f-message">Message</label><textarea id="f-message" name="message" rows="5" maxlength="2000" aria-describedby="e-message"></textarea><p class="bad" id="e-message" role="alert"></p></div>${go}Send</button></form>${user ? other('in', 'Back to your account') : other('in', 'Back to sign in')}`);
      return form(async d => { await ok(db.rpc('ask_for_help', { p_email: d.get('email').trim(), p_topic: 'other', p_message: d.get('message') })); turn('thanks'); });
    }
    if (mode === 'thanks') { wrap('Message sent', `<p class="sum">Thank you. We'll answer by email.</p>`); mode = 'in'; return; }
    if (mode === 'stop') {
      wrap(stopping === 'failed' ? "That didn't go through" : 'Morning emails', stopping === 'done' ? `<p class="sum">You won't get them any more. You can turn them back on whenever you like, on the Account page.</p>` : stopping === 'failed' ? '<p class="sum">Check your connection, then try again.</p><button class="btn go" id="again">Stop the emails</button>' : '<p class="sum">Turning them off…</p>');
      if ($('#again')) $('#again').onclick = stop; return;
    }
    if (mode === 'link') {
      if (link?.state === 'failed') return wrap("That link didn't work", `<p class="sum">Links work once, and only for a short time. Ask for a new one, or sign in with your password.</p>${other('in', user || waiting() ? 'Back to your account' : 'Sign in')}${other('forgot', 'Send a new link')}`);
      if (link?.state !== 'ask') return wrap('Account', '<p>One moment…</p>');
      const n = S.uid ? 0 : S.book.filter(b => b.day >= 0).length, swap = S.uid && S.mail && S.mail.toLowerCase() !== link.mail.toLowerCase(), lost = swap ? unsaved() : 0;
      wrap('Is this your account?', `<p class="sum" style="overflow-wrap:anywhere">The link you opened signs this device in to ${esc(link.mail)}.</p><p>Only say yes if that's your email address.${n ? ` ${n === 1 ? 'The page' : `The ${n} pages`} on this device will go into that account.` : ''}${swap ? ` You'll be signed out of ${esc(S.mail)} here.${lost ? ` ${lost === 1 ? "One page isn't" : `${lost} pages aren't`} saved to it yet and would be lost.` : ''}` : ''}</p><button class="btn go" id="link-yes">Yes, sign in</button><button class="btn" id="link-no" style="margin-left:24px">No</button>`);
      $('#link-yes').onclick = enter; $('#link-no').onclick = () => { link = null; mode = 'in'; location.hash = 'today'; }; return;
    }
    if (waiting()) return wrap('Account', `<p class="sum">${esc(S.mail || '')}</p><p>${state === 'failed' ? "You're still signed in, but Daybrush can't reach your account right now. It will keep trying." : 'Opening your account…'}</p>`);
    if (user && mode === 'people') { wrap("Who's using Daybrush", `<div id="people">${report ? people(report) : '<p>One moment…</p>'}</div>${other('in', 'Back to your account')}`); return showPeople(); }
    if (user && mode === 'reset') {
      wrap('Choose a new password', `<form><input type="email" autocomplete="username" value="${email}" hidden>${field('password', 'New password', 'password', 'new-password', { hint: 'At least 8 characters. Your other devices will ask you to sign in again.' })}${go}Save password</button></form>${other('in', 'Cancel')}`);
      return form(async d => { await ok(db.auth.updateUser({ password: d.get('password') })); turn('in'); UI.toast('Your new password is saved.'); });
    }
    if (user && mode === 'name') {
      wrap(S.name ? 'Change your name' : 'Add your name', `<p class="sum">It goes on your sketchbook. Nobody else using Daybrush sees it.</p><form>${nameBox(S.name || '')}${go}Save</button></form>${other('in', 'Cancel')}`);
      return form(async d => { const name = d.get('name').trim(); await ok(db.from('profiles').update({ name: name || null }).eq('id', user.id)); if (user.user_metadata?.name) await ok(db.auth.updateUser({ data: { name: null } })); S.name = name; app.save(true); turn('in'); UI.toast(name ? 'Your name is saved.' : 'Your name is removed.'); });
    }
    if (user) {
      wrap(S.name ? esc(S.name) : 'Account', `<p class="sum">${email}</p><p id="kept">${line()}</p><div class="tools">${other('name', S.name ? 'Change name' : 'Add your name')}${other('reset', 'Change password')}${S.owner ? other('people', "Who's using Daybrush") : ''}<button class="quiet" id="out">Sign out</button></div>${MORNING ? `<label class="check"><input type="checkbox" id="morning"${S.morning ? ' checked' : ''}>Email me each morning with the day's lesson</label>` : ''}<p id="err" role="alert"></p>
        <details class="extra"><summary>Delete account</summary><p>This removes your account, your sketchbook and every photo in it, here and on your other devices. It can't be undone.</p><button class="btn" id="erase">Delete my account</button></details>`);
      if (MORNING) $('#morning').onchange = async e => { const i = e.target, on = i.checked; i.disabled = true; err('');
        try { await setMorning(on); UI.toast(on ? PROMISE : "You won't get morning emails any more."); } catch { i.checked = !on; err("That didn't save. Check your connection and try again."); } i.disabled = false; };
      let sure = false; $('#kept a')?.remove();
      $('#out').onclick = async e => { const b = e.target; b.disabled = true; b.textContent = 'One moment…'; await sync(); const n = unsaved(); b.disabled = false; b.textContent = 'Sign out';
        if (n && !sure) { sure = true; b.textContent = 'Sign out anyway'; return err(`${n === 1 ? "One page isn't" : `${n} pages aren't`} saved to your account yet, and signing out would remove ${n === 1 ? 'it' : 'them'} from this device.`); }
        await leave(); location.hash = 'sketchbook'; UI.toast("You're signed out. Your sketchbook is safe in your account."); };
      $('#erase').onclick = async e => { const b = e.target; if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Yes, delete everything'; return; }
        b.disabled = true; b.textContent = 'Deleting…'; err(''); clearTimeout(timer); await running;
        try { const id = user.id, box = db.storage.from('pieces'); for (;;) { const files = await ok(box.list(id, { limit: 100 })); if (!files.length) break; const gone = await ok(box.remove(files.map(f => `${id}/${f.name}`))); if (!gone.length) throw new Error('photos not removed'); }
          await ok(db.rpc('delete_my_account')); await leave(); mode = 'new'; typed = {}; location.hash = 'sketchbook'; UI.toast('Your account and everything in it is deleted.'); }
        catch (x) { b.disabled = false; b.textContent = 'Try again'; err("That didn't go through, so your account is still here. " + plain(x).say); } };
      return;
    }
    if (mode === 'sent') { wrap('Check your email', `<p class="sum">We sent you a link. ${Phone ? 'Open it, then come back here and sign in.' : 'Open it on this device to finish.'} If it isn't there in a minute or two, look in your junk folder.</p>`); mode = 'in'; return; }
    if (mode === 'asked') { wrap('We have your address', '<p class="sum">We\'ll email you a link to choose a new password. Your sketchbook is safe until then, and you can keep doing the daily lesson without signing in.</p><a class="btn go" href="#today">Today\'s lesson</a>'); mode = 'in'; return; }
    if (mode === 'forgot') {
      wrap('Forgot your password?', MAIL ? `<p class="sum">We'll email you a link to choose a new one.</p><form>${emailBox()}${go}Send the link</button></form>${other('in', 'Back to sign in')}`
        : `<p class="sum">Still signed in on another phone or computer? Open Account there and choose Change password.</p><p>If not, leave your email. Reset links aren't automatic yet, so it can take a while, but we'll send you one. Your sketchbook stays safe in the meantime.</p><form>${emailBox()}${go}Ask for a link</button></form>${other('in', 'Back to sign in')}`);
      return form(async d => { const to = d.get('email').trim();
        if (MAIL) { asking(to); await ok(db.auth.resetPasswordForEmail(to, { redirectTo: SITE })); turn('sent'); } else { await ok(db.rpc('ask_for_help', { p_email: to, p_topic: 'password' })); turn('asked'); } });
    }
    if (mode !== 'new') mode = 'in';
    const loose = S.uid ? unsaved() : 0;
    if (mode === 'in' || S.uid && asked !== 'new') {
      wrap('Sign in', `${S.uid ? `<p class="sum">You were signed out. Your pages are still here, and signing in saves them again.</p>` : ''}<p class="swap">New here? ${other('new', 'Create an account')}</p><form>${emailBox()}${field('password', 'Password', 'password', 'current-password')}${go}Sign in</button></form>${other('forgot', 'Forgot your password?')}`);
      return form(async d => { await ok(db.auth.signInWithPassword({ email: d.get('email').trim(), password: d.get('password') })); typed = {}; location.hash = 'sketchbook'; UI.toast("You're signed in."); });
    }
    const pages = S.uid ? 0 : unsaved();
    wrap('Create an account', `<p class="sum">${pages ? `${pages === 1 ? 'The page you made goes' : `The ${pages} pages you made go`} into your account, so you can open your sketchbook on any phone or computer.` : 'Your sketchbook gets saved to your account, so you can open it on any phone or computer.'} It's free.</p>
      ${S.uid ? `<p>The sketchbook on this device belongs to another account. A new account starts empty, and those pages come off this device.${loose ? ` ${loose === 1 ? "One of them isn't" : `${loose} of them aren't`} saved to that account yet, so sign in to it first if you want to keep ${loose === 1 ? 'it' : 'them'}.` : ' They stay in that account.'}</p>` : ''}<p class="swap">Already have an account? ${other('in', 'Sign in')}</p>
      <form>${nameBox(typed.name || '')}${emailBox()}${field('password', 'Password', 'password', 'new-password', { hint: 'At least 8 characters.' })}${born()}
      ${MORNING ? `<div class="field"><label class="check"><input type="checkbox" name="morning"${typed.morning ? ' checked' : ''}><span>Email me each morning with the day's lesson. You can stop any time.</span></label></div>` : ''}
      <div class="field"><label class="check"><input type="checkbox" name="agree" aria-describedby="e-agree"><span>I agree to the <a href="terms.html" target="_blank">Terms</a> and the <a href="privacy.html" target="_blank">Privacy Policy</a>.</span></label><p class="bad" id="e-agree" role="alert"></p></div>${go}Create account</button></form>`);
    form(async d => {
      const young = { say: "You need to be 13 or older to have an account. You can still do every day's lesson without one." }, name = d.get('name').trim();
      if (sessionStorage.getItem('daybrush-young') || new Date(+d.get('by') + 13, d.get('bm') - 1, +d.get('bd')) > new Date()) { try { sessionStorage.setItem('daybrush-young', 1); } catch {} throw young; }
      asking(d.get('email').trim());
      const r = await ok(db.auth.signUp({ email: d.get('email').trim(), password: d.get('password'), options: { data: { name, is_13_or_older: true, terms_version: TERMS, ...(d.get('morning') ? { morning: true } : {}) }, emailRedirectTo: SITE } }));
      if (r.user && !r.session && !r.user.identities?.length) throw new Error('User already registered'); // with email confirmation on, a taken address comes back like this instead of as an error
      typed = {}; if (r.session) { location.hash = 'sketchbook'; UI.toast(name ? `Welcome, ${name}. Your account is ready.` : 'Your account is ready.'); } else turn('sent');
    });
  }

  function start(a) {
    app = a; badge(); photos(); if (app.S.uid) mode = 'in'; if (/^\?help\b/.test(location.search)) mode = 'help';
    const off = location.search.match(/[?&]stop=([0-9a-f-]{36})(?:&|$)/i); if (off) { mode = 'stop'; typed.stop = off[1]; history.replaceState(null, '', location.pathname + '#account'); setTimeout(stop); }
    const begin = () => load().catch(() => { if (waiting()) nudge(); else set('failed'); });
    // a link from an email has to be read right away; otherwise the first screen comes first
    if (/access_token=|error_code=/.test(location.hash)) { link = Object.fromEntries(new URLSearchParams(location.hash.slice(1))); mode = 'link'; history.replaceState(null, '', location.pathname + '#account'); // the keys don't stay in the address
      if (link.access_token) arrive(); else link.state = 'failed'; if (app.S.uid) begin(); } else if (app.S.uid) document.readyState === 'complete' ? setTimeout(begin, 300) : addEventListener('load', () => setTimeout(begin, 300));
    addEventListener('hashchange', () => { if (['people', 'stop', 'link'].includes(mode) && location.hash !== '#account') { mode = 'in'; link = null; } badge(); }); addEventListener('online', () => sync()); document.addEventListener('visibilitychange', () => { if (document.hidden ? unsaved() : true) sync(); });
  }
  // in the middle of a link from an email, which a move to a newer version would lose
  const linking = () => !!link || mode === 'reset';
  return { start, linking, touch, page, line, sub, all, photo, title, morning };
})();
