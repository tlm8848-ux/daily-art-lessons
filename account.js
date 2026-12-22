// Accounts: signing in, and keeping the sketchbook in step with the database.
// Everything still works signed out. localStorage is the working copy; sync() matches it to the account.
// The key below is meant to be public. The database's own rules decide who can read what.
const Account = (() => {
  const HOST = 'https://eolarkhvlodawusiaxgc.supabase.co', KEY = 'sb_publishable_Lq4v5YhiTHMEjMBcnbRhDw_qLAN4b1h', TERMS = 1;
  const HELP = 'https://github.com/tlm8848-ux/daily-art-lessons/issues';
  let app = null, db = null, user = null, loading = null, timer = 0, running = null, again = false, state = '', mode = 'new', signedAt = 0;
  const removed = new Map(); // days taken out here, and when, so Undo has time to work
  const $ = s => document.querySelector(s), esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
  const isData = s => !!s && s.startsWith('data:'), piece = d => app.S.book.find(b => b.day === d);
  const unsaved = () => app.S.book.filter(b => b.day >= 0 && (!b.saved || isData(b.img))).length;
  const sub = () => !!app?.S.sub && new Date(app.S.sub) > new Date();
  const ok = async q => { const { data, error } = await q; if (error) throw error; return data; };

  // the Supabase library is only fetched when someone has an account or opens the account page
  const load = () => loading ||= new Promise((yes, no) => { const s = document.createElement('script'); s.src = 'supabase.js'; s.onload = yes; s.onerror = no; document.head.append(s); }).then(() => {
    db = supabase.createClient(HOST, KEY, { auth: { flowType: 'implicit', storageKey: 'daybrush-account' } });
    db.auth.onAuthStateChange((what, session) => setTimeout(() => changed(what, session)));
    return db;
  }).catch(e => { loading = null; throw e; });

  function changed(what, session) {
    const S = app.S, was = user?.id; user = session?.user || null;
    if (what === 'PASSWORD_RECOVERY') { mode = 'reset'; location.hash = 'account'; }
    if (!user) { if (S.uid) set('out'); else if (was) redraw(); return; }
    if (S.uid && S.uid !== user.id) clear(); // someone else's pages were here
    S.uid = user.id; app.save(true); if (was !== user.id) redraw(); sync();
  }

  const WORDS = { saving: 'Saving to your account…', saved: 'Saved to your account.', failed: "Not saved to your account yet. Daybrush will keep trying.", out: "You're signed out, so new pages are only on this device." };
  const set = s => { state = s; const p = $('#kept'); if (p) p.innerHTML = line(); badge(); };
  const line = () => app.S.uid ? `${WORDS[state] || WORDS.saving} <a href="#account">${state === 'out' ? 'Sign in' : 'Account'}</a>` : `Your pages are kept on this device only. <a href="#account">Save them to an account</a>`;
  const badge = () => { $('#me').style.visibility = location.hash === '#account' ? 'hidden' : ''; $('#me').textContent = user ? 'Account' : app.S.uid && state === 'out' ? 'Sign in' : app.S.uid ? 'Account' : 'Sign up'; };
  const redraw = () => { if (location.hash === '#account') page(); else app.redraw(); };

  const touch = (ms = 1500) => { if (!app?.S.uid) return; clearTimeout(timer); timer = setTimeout(sync, ms); };
  function sync() {
    if (!user) return Promise.resolve();
    if (!navigator.onLine) { set('failed'); return Promise.resolve(); }
    if (running) { again = true; return running; }
    clearTimeout(timer); set('saving');
    return running = (async () => { do { again = false; await match(user.id); } while (again && user); })()
      .then(() => set('saved'), e => { console.warn('Daybrush sync:', e?.message || e); set(user ? 'failed' : app.S.uid ? 'out' : ''); if (user) touch(again ? 1000 : 60000); again = false; }).finally(() => { running = null; });
  }

  async function match(id) {
    const S = app.S, path = d => `${id}/${d}.jpg`, before = JSON.stringify([S.book, S.from, S.sub]);
    const still = () => { if (user?.id !== id) throw new Error('signed out'); };
    const rows = []; for (let i = 0; ; i += 1000) { const r = await ok(db.from('pieces').select('day,style,level,has_photo').order('day').range(i, i + 999)); rows.push(...r); if (r.length < 1000) break; }
    const [me, pass] = await Promise.all([ok(db.from('profiles').select('level,materials,first_day').maybeSingle()), ok(db.from('subscriptions').select('status,expires_at').maybeSingle())]);
    still(); if (!me) { await leave(); redraw(); UI.toast('This account was deleted, so its pages are gone from this device too.'); throw new Error('account gone'); }
    const known = S.cloud ||= {}, there = new Set(rows.map(r => r.day));

    // from the account to this device
    for (const r of rows) {
      const b = piece(r.day);
      if (!b) { if (!known[r.day]) S.book.push({ day: r.day, style: r.style, level: r.level, date: app.date(r.day), img: null, cloud: r.has_photo, saved: true }); }
      else if (b.saved && !isData(b.img) || !known[r.day] && r.has_photo && !b.img) Object.assign(b, { style: r.style, level: r.level, cloud: r.has_photo, saved: true });
      known[r.day] = 1;
    }
    for (const d of Object.keys(known).map(Number)) if (!there.has(d)) { const b = piece(d); if (b?.saved && !isData(b.img)) S.book.splice(S.book.indexOf(b), 1); delete known[d]; }
    for (const b of S.book) if (b.saved && !there.has(b.day)) b.saved = false;
    S.book.sort((a, b) => (b.day ?? -1) - (a.day ?? -1));
    if (me.level && (!S.prof || S.prof === S.level + '|' + S.mat)) { S.level = me.level; S.mat = me.materials || S.mat; S.asked = true; }
    S.from = Math.min(S.from, me.first_day); S.sub = pass && pass.status !== 'expired' ? pass.expires_at : null; app.save(true);

    // from this device to the account
    let trouble = null;
    for (const b of S.book.filter(b => b.day >= 0 && (!b.saved || isData(b.img)))) try {
      const img = b.img, fresh = isData(img), blob = fresh && await (await fetch(img)).blob();
      if (fresh) await ok(db.storage.from('pieces').upload(path(b.day), blob, { upsert: true, contentType: 'image/jpeg' }));
      await ok(db.from('pieces').upsert({ user_id: id, day: b.day, style: b.style, level: b.level, has_photo: fresh || !!b.cloud })); still();
      known[b.day] = 1; if (b.img === img) { b.saved = true; b.cloud = fresh || !!b.cloud; if (fresh) b.img = URL.createObjectURL(blob); }
      app.save(true);
    } catch (e) { still(); trouble = e; }
    for (const d of Object.keys(known).map(Number)) {
      if (piece(d)) { removed.delete(d); continue; }
      if (!removed.has(d)) removed.set(d, Date.now());
      if (Date.now() - removed.get(d) < 8000) { touch(8500); continue; }
      await ok(db.storage.from('pieces').remove([path(d)])); await ok(db.from('pieces').delete().eq('day', d)); still(); delete known[d]; removed.delete(d);
    }
    const mine = { level: S.asked ? S.level : null, materials: S.asked ? S.mat : null, first_day: S.from };
    if (mine.level !== me.level || mine.materials !== me.materials || mine.first_day !== me.first_day) await ok(db.from('profiles').update(mine).eq('id', id));
    still(); if (S.asked) S.prof = S.level + '|' + S.mat;

    // photos are private, so each one needs a link that runs out after a day
    const old = Date.now() - signedAt > 72e6, need = S.book.filter(b => b.day >= 0 && b.cloud && (!b.img || old && b.img.startsWith('https:')));
    if (need.length) { const links = await ok(db.storage.from('pieces').createSignedUrls(need.map(b => path(b.day)), 86400)); still(); need.forEach((b, i) => { if (!isData(b.img) && links[i].signedUrl) b.img = links[i].signedUrl; }); signedAt = Date.now(); }
    app.save(true); if (JSON.stringify([S.book, S.from, S.sub]) !== before) app.redraw();
    if (trouble) throw trouble;
  }

  // takes an account's pages off this device
  function clear() {
    const S = app.S; S.book.splice(0, S.book.length, ...S.book.filter(b => b.day === undefined)); S.D = {}; S.from = app.today();
    for (const k of ['uid', 'prof', 'cloud', 'sub']) delete S[k]; removed.clear(); state = ''; app.save(true); badge();
  }
  async function leave() { user = null; clearTimeout(timer); clear(); await db.auth.signOut({ scope: 'local' }); mode = 'in'; }

  const plain = e => { const m = e?.message || '';
    if (/invalid login/i.test(m)) return "That email and password don't match.";
    if (/already registered/i.test(m)) return 'That email already has an account. Sign in instead.';
    if (/not confirmed/i.test(m)) return 'Open the link in the email we sent you first, then sign in.';
    if (/invalid.*email|email.*invalid|validate email/i.test(m)) return "That email address doesn't look right.";
    if (/same_password|different from the old/i.test(m + e?.code)) return 'Pick a password you were not already using.';
    if (/password/i.test(m)) return 'Pick a longer password, at least 8 characters.';
    if (/not authorized|sending|email rate/i.test(m)) return "We can't send that email right now. Please try again later.";
    if (/rate limit|too many/i.test(m) || e?.status === 429) return 'Too many tries. Wait a minute, then try again.';
    return "We couldn't reach your account. Check your connection and try again."; };
  const field = (name, label, type, auto, more = '') => `<label class="field">${label}<input name="${name}" type="${type}" autocomplete="${auto}" required ${more}></label>`;
  const old13 = born => { const [y, m, d] = born.split('-').map(Number), n = new Date(); return new Date(y + 13, m - 1, d) <= n; };

  function page() {
    const view = $('#view'), S = app.S, email = esc(user?.email || '');
    const wrap = (title, body) => { view.innerHTML = `<section class="page acct"><h1>${title}</h1>${body}<p class="foot"><a class="quiet" href="#sketchbook">Back to your sketchbook</a><br><a class="quiet" href="terms.html">Terms</a><a class="quiet" href="privacy.html">Privacy</a><a class="quiet" href="${HELP}" target="_blank" rel="noopener">Help</a></p></section>`; };
    const err = t => { const p = $('#err'); if (p) p.textContent = t; };
    const form = fn => { const f = $('.acct form'); f.onsubmit = async e => { e.preventDefault(); const b = f.querySelector('.go'), was = b.textContent; err(''); b.disabled = true; b.textContent = 'One moment…';
      try { await load(); await fn(new FormData(f)); } catch (x) { err(x.say || plain(x)); } b.disabled = false; b.textContent = was; }; };
    const swap = () => view.querySelectorAll('[data-mode]').forEach(b => b.onclick = () => { mode = b.dataset.mode; page(); scrollTo(0, 0); });

    if (user && mode === 'reset') {
      wrap('Choose a new password', `<form>${field('password', 'New password', 'password', 'new-password', 'minlength="8"')}<p id="err" role="alert"></p><button class="btn go">Save password</button></form><button class="quiet" data-mode="in">Cancel</button>`);
      form(async d => { await ok(db.auth.updateUser({ password: d.get('password') })); mode = 'in'; page(); UI.toast('Your new password is saved.'); }); return swap();
    }
    if (user) {
      wrap('Account', `<p class="sum">${email}</p><p id="kept">${line()}</p><div class="tools"><button class="btn" id="out">Sign out</button><button class="btn" data-mode="reset">Change password</button></div><p id="err" role="alert"></p>
        <details class="extra"><summary>Delete account</summary><p>This removes your account, your sketchbook and every photo in it, here and on your other devices. It can't be undone.</p><button class="btn" id="erase">Delete my account</button></details>`);
      let sure = false; swap(); $('#kept a')?.remove();
      $('#out').onclick = async e => { const b = e.target; b.disabled = true; b.textContent = 'One moment…'; await sync(); const n = unsaved(); b.disabled = false; b.textContent = 'Sign out';
        if (n && !sure) { sure = true; b.textContent = 'Sign out anyway'; return err(`${n === 1 ? "One page isn't" : `${n} pages aren't`} saved to your account yet, and signing out would remove ${n === 1 ? 'it' : 'them'} from this device.`); }
        await leave(); location.hash = 'sketchbook'; UI.toast("You're signed out."); };
      $('#erase').onclick = async e => { const b = e.target; if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Yes, delete everything'; return; }
        b.disabled = true; b.textContent = 'Deleting…'; err(''); clearTimeout(timer); await running;
        try { const id = user.id, box = db.storage.from('pieces'); for (;;) { const files = await ok(box.list(id, { limit: 100 })); if (!files.length) break; const gone = await ok(box.remove(files.map(f => `${id}/${f.name}`))); if (!gone.length) throw new Error('photos not removed'); }
          await ok(db.rpc('delete_my_account')); await leave(); mode = 'new'; location.hash = 'sketchbook'; UI.toast('Your account and everything in it is deleted.'); }
        catch (x) { b.disabled = false; b.textContent = 'Try again'; err("That didn't go through, so your account is still here. " + plain(x)); } };
      return;
    }
    const other = (m, t) => `<button class="quiet" data-mode="${m}">${t}</button>`;
    if (mode === 'sent') { wrap('Check your email', '<p class="sum">We sent you a link. Open it on this device to finish.</p>'); mode = 'in'; return; }
    if (mode === 'forgot') {
      wrap('Forgot your password?', `<p class="sum">We'll email you a link to choose a new one.</p><form>${field('email', 'Email', 'email', 'email')}<p id="err" role="alert"></p><button class="btn go">Send the link</button></form>${other('in', 'Back to sign in')}`);
      form(async d => { await ok(db.auth.resetPasswordForEmail(d.get('email').trim(), { redirectTo: location.origin + location.pathname })); mode = 'sent'; page(); }); return swap();
    }
    if (mode === 'in' || S.uid) {
      wrap('Sign in', `${S.uid ? '' : `<p class="swap">New here? ${other('new', 'Create an account')}</p>`}<form>${field('email', 'Email', 'email', 'username')}${field('password', 'Password', 'password', 'current-password')}<p id="err" role="alert"></p><button class="btn go">Sign in</button></form>${other('forgot', 'Forgot your password?')}`);
      form(async d => { await ok(db.auth.signInWithPassword({ email: d.get('email').trim(), password: d.get('password') })); location.hash = 'sketchbook'; }); return swap();
    }
    wrap('Create an account', `<p class="sum">Your sketchbook gets saved to your account, so you can open it on any phone or computer. It's free, and every day's lesson is open without one.</p><p class="swap">Already have an account? ${other('in', 'Sign in')}</p>
      <form>${field('email', 'Email', 'email', 'username')}${field('password', 'Password, at least 8 characters', 'password', 'new-password', 'minlength="8"')}${field('born', 'Date of birth', 'date', 'bday', `min="1900-01-01" max="${new Date().toISOString().slice(0, 10)}"`)}<p class="small">Accounts are for people 13 and older. We check the date, but we don't keep it.</p>
      <label class="check"><input type="checkbox" name="agree" required><span>I agree to the <a href="terms.html" target="_blank">Terms</a> and the <a href="privacy.html" target="_blank">Privacy Policy</a>.</span></label><p id="err" role="alert"></p><button class="btn go">Create account</button></form>`);
    form(async d => {
      const young = { say: "You need to be 13 or older to have an account. You can still do every day's lesson without one." };
      if (sessionStorage.getItem('daybrush-young') || !old13(d.get('born'))) { try { sessionStorage.setItem('daybrush-young', 1); } catch {} throw young; }
      const r = await ok(db.auth.signUp({ email: d.get('email').trim(), password: d.get('password'), options: { data: { is_13_or_older: true, terms_version: TERMS }, emailRedirectTo: location.origin + location.pathname } }));
      if (r.session) { location.hash = 'sketchbook'; UI.toast('Your account is ready.'); } else { mode = 'sent'; page(); }
    }); swap();
  }

  function start(a) {
    app = a; badge();
    const begin = () => load().catch(() => set('failed'));
    // a link from an email has to be read right away; otherwise the first screen comes first
    if (/access_token=|error_code=/.test(location.hash)) begin(); else if (app.S.uid) addEventListener('load', () => setTimeout(begin, 300));
    addEventListener('hashchange', badge); addEventListener('online', () => sync()); document.addEventListener('visibilitychange', () => { if (document.hidden ? unsaved() : true) sync(); });
  }
  return { start, touch, page, line, sub };
})();
