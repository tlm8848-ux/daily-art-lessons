// What the iPhone app adds to the website: files that iOS won't clear, the camera, daily reminders, the share sheet and taps you can feel.
// app.js, account.js and ui.js look for window.Phone and use it when it's there. build.js bundles this file into the app.
import { Capacitor } from '@capacitor/core';
import { App } from '@capacitor/app';
import { Browser } from '@capacitor/browser';
import { Camera } from '@capacitor/camera';
import { Filesystem, Directory, Encoding } from '@capacitor/filesystem';
import { Haptics, ImpactStyle } from '@capacitor/haptics';
import { LocalNotifications } from '@capacitor/local-notifications';
import { Share } from '@capacitor/share';
import { SplashScreen } from '@capacitor/splash-screen';

const SITE = 'https://daybrush.art/';
const say = (what, e) => console.warn(`Daybrush ${what}:`, e?.message || e);
const base64 = blob => new Promise((yes, no) => { const r = new FileReader(); r.onload = () => yes(r.result.split(',')[1]); r.onerror = () => no(r.error); r.readAsDataURL(blob); });
const names = async (path, directory) => { try { return (await Filesystem.readdir({ path, directory })).files.map(f => f.name); } catch { return []; } };

// The sketchbook. iOS can empty a web page's storage when a phone runs low, so it lives in the app's own files, which iCloud and computer backups include.
// Each save writes a new numbered file before the old one goes, so a save cut short never costs anything. Photos are files of their own, written once.
const BOOK = 'sketchbook', book = { directory: Directory.Library };
const photoNames = new Map(); // the photo itself, and the file it's in
let live = null, count = 0, latest = null, writing = false, trouble = false;

async function open() {
  const files = await names(BOOK, book.directory), saves = files.map(f => +f.match(/^save-(\d+)\.json$/)?.[1] || 0).filter(Boolean).sort((a, b) => b - a);
  count = saves[0] || 0;
  for (const n of saves) {
    let S; try { S = JSON.parse((await Filesystem.readFile({ path: `${BOOK}/save-${n}.json`, ...book, encoding: Encoding.UTF8 })).data); } catch (e) { say('could not read a save', e); continue; }
    let whole = true;
    await Promise.all((S.book || []).map(async b => { const name = b.img?.match(/^file:(.+)/)?.[1]; if (!name) return;
      try { b.img = 'data:image/jpeg;base64,' + (await Filesystem.readFile({ path: `${BOOK}/${name}`, ...book })).data; photoNames.set(b.img, name); } catch (e) { b.img = null; whole = false; say('could not read a photo', e); } }));
    // photos nobody points to any more
    if (whole && n === saves[0]) { const used = new Set(photoNames.values()); for (const f of files) if (f.endsWith('.jpg') && !used.has(f)) Filesystem.deleteFile({ path: `${BOOK}/${f}`, ...book }).catch(() => {}); }
    return S;
  }
  return {};
}
function keep(S) {
  live = S;
  latest = JSON.stringify(S, (k, v) => { if (k !== 'img' || !v) return v; if (!v.startsWith('data:')) return null; if (!photoNames.has(v)) photoNames.set(v, null); return v; });
  if (!writing) write();
  remind(S);
}
async function write() {
  writing = true;
  while (latest) { const S = JSON.parse(latest); latest = null;
    try {
      for (const b of S.book) if (b.img) { let name = photoNames.get(b.img);
        if (!name) { name = `photo-${Date.now()}-${Math.random().toString(36).slice(2, 8)}.jpg`; await Filesystem.writeFile({ path: `${BOOK}/${name}`, ...book, data: b.img.split(',')[1], recursive: true }); photoNames.set(b.img, name); }
        b.img = 'file:' + name; }
      const n = count + 1; await Filesystem.writeFile({ path: `${BOOK}/save-${n}.json`, ...book, data: JSON.stringify(S), encoding: Encoding.UTF8, recursive: true });
      count = n; trouble = false; if (n > 2) await Filesystem.deleteFile({ path: `${BOOK}/save-${n - 2}.json`, ...book }).catch(() => {});
    } catch (e) { say('could not save', e); if (!trouble) UI.toast("Your phone couldn't save that. Check that it has some free space."); trouble = true; }
  }
  writing = false;
}

// Copies of photos from someone's account, so they're only downloaded once and show up offline
const SHELF = 'account-photos', shelf = { directory: Directory.LibraryNoCloud }, place = k => `${SHELF}/${k.split('/photo/')[1].replaceAll('/', '_')}.jpg`;
const recall = async k => { try { const { data } = await Filesystem.readFile({ path: place(k), ...shelf }); return await (await fetch('data:image/jpeg;base64,' + data)).blob(); } catch { return undefined; } };
const stash = async (k, blob) => { try { await Filesystem.writeFile({ path: place(k), ...shelf, data: await base64(blob), recursive: true }); } catch (e) { say('could not keep a photo', e); } };
const forget = () => Filesystem.rmdir({ path: SHELF, ...shelf, recursive: true }).catch(() => {});

// The reminder. It's set on the phone itself, so it needs no server and no connection. iOS holds up to 64, so the next 60 days are set each time.
let plan = '', planning = Promise.resolve();
const DAYS = 60;
async function mayRemind() { try { return (await LocalNotifications.requestPermissions()).display === 'granted'; } catch (e) { say('could not ask about reminders', e); return false; } }
function remind(S) {
  const now = new Date(), made = S.book.map(b => b.day), on = !!S.remind?.on, list = [];
  const start = Math.round((Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) - Date.UTC(2026, 11, 21)) / 864e5);
  if (on) { const [h, m] = S.remind.at.split(':').map(Number);
    for (let n = Math.max(0, start); list.length < DAYS && n < start + DAYS + 1; n++) { const at = new Date(2026, 11, 21 + n, h, m); if (at <= now || made.includes(n)) continue;
      const p = dayPlan(n), l = LESSONS.find(x => x.id === p.id); list.push({ id: 1000 + n, title: `Today: ${l.style}`, body: p.why || "Today's lesson is ready. It takes about 20 minutes.", schedule: { at }, extra: { day: n } }); } }
  const next = on ? list.map(x => x.id + '@' + +x.schedule.at).join() : 'off'; if (next === plan) return; plan = next;
  planning = planning.then(async () => {
    const old = (await LocalNotifications.getPending()).notifications; if (old.length) await LocalNotifications.cancel({ notifications: old.map(({ id }) => ({ id })) });
    if (list.length) await LocalNotifications.schedule({ notifications: list });
  }).catch(e => { plan = ''; say('could not set reminders', e); });
}

// A photo from the camera or the photo library, or nothing if the person backs out
async function picture(from) {
  let shot;
  try { shot = from === 'camera' ? await Camera.takePhoto({ quality: 90, targetWidth: 1600, targetHeight: 1600, correctOrientation: true }) : (await Camera.chooseFromGallery({ quality: 90, targetWidth: 1600, targetHeight: 1600, correctOrientation: true, limit: 1 })).results[0]; }
  catch (e) { const code = String(e?.code || '').slice(-4);
    if (code === '0006' || code === '0020') return null;
    if (code === '0003') throw new Error("Daybrush isn't allowed to use the camera. You can change that in the Settings app, under Daybrush.");
    if (code === '0005') throw new Error("Daybrush isn't allowed to see your photos. You can change that in the Settings app, under Daybrush.");
    if (code === '0007') throw new Error("This device doesn't have a camera Daybrush can use. You can choose a photo instead.");
    say('could not get a photo', e); throw new Error("That photo didn't come through. Try again."); }
  return shot?.webPath ? (await fetch(shot.webPath)).blob() : null;
}

async function share({ title, text, url }, img) {
  const files = [];
  if (img) try { files.push((await Filesystem.writeFile({ path: 'daybrush.jpg', directory: Directory.Cache, data: await base64(await (await fetch(img)).blob()) })).uri); } catch (e) { say('could not add the photo', e); }
  try { await Share.share({ title, text, url, ...(files.length && { files }) }); } catch (e) { if (!/cancel/i.test(e?.message)) { say('could not share', e); UI.toast("That couldn't be shared. Try again."); } }
}
const buzz = ms => { Haptics.impact({ style: ms >= 30 ? ImpactStyle.Medium : ImpactStyle.Light }).catch(() => {}); };

// Museums, Terms and Privacy open on a sheet over the app, so nobody loses their place
document.addEventListener('click', e => { const a = e.target.closest?.('a[href]'); if (!a) return; const h = a.getAttribute('href');
  const to = /^https?:/.test(h) ? h : /^(terms|privacy)\.html/.test(h) ? SITE + h : null; if (!to) return;
  e.preventDefault(); Browser.open({ url: to }).catch(x => say('could not open a page', x)); }, true);

const Phone = window.Phone = { saved: {}, keep, recall, stash, forget, mayRemind, picture, share, buzz };
if (!Capacitor.isNativePlatform()) say('is running outside the app', 'some parts will not work');

// app.js starts once the sketchbook has been read
(async () => {
  try { Phone.saved = await open(); } catch (e) { say('could not open the sketchbook', e); }
  if (document.readyState !== 'complete') await new Promise(r => addEventListener('load', r, { once: true }));
  setTimeout(() => SplashScreen.hide(), 4000);
  const s = document.createElement('script'); s.src = 'app.js';
  s.onload = () => {
    LocalNotifications.addListener('localNotificationActionPerformed', () => { location.hash = 'today'; });
    // coming back to the app sets the next 60 days again
    App.addListener('resume', () => { plan = ''; if (live) remind(live); });
    requestAnimationFrame(() => requestAnimationFrame(() => SplashScreen.hide()));
  };
  document.body.append(s);
})();
