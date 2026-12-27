// Optional family sign-in: syncs ticks, sends reminders, says well done.
(() => {
  const C = window.BIBLE_CLOUD, B = window.__bible, $ = i => document.getElementById(i);
  const DAY = 864e5, LIMIT = 30 * DAY, get = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, put = (k, v) => { try { v === null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); } catch {} };

  /* ----- well done ----- */
  const words = ['Well done', 'Beautiful work', 'You did it', 'Wonderful', 'Keep going'];
  let hide = 0, me = null;
  B.onRead = i => {
    const n = B.count(), who = me ? ', ' + me.name : '';
    const big = n === 365 ? 'You have read the whole Bible' + who + '!' : n % 100 === 0 || [7, 30, 50, 150, 182, 250].includes(n) ? `${n} days finished${who}!` : `${words[i % words.length]}${who}!`;
    $('cheer-t').textContent = big; $('cheer-b').textContent = `Day ${i + 1} is done: ${B.label(i)}. ${n === 1 ? 'That is your first day.' : `${n} days finished so far.`}`;
    $('cheer').classList.add('on'); clearTimeout(hide); hide = setTimeout(() => $('cheer').classList.remove('on'), 6000);
  };
  $('cheer').onclick = () => $('cheer').classList.remove('on');
  if (!C || !window.supabase) return;

  /* ----- account ----- */
  const sb = window.supabase.createClient(C.url, C.key, { auth: { storageKey: 'bible2027-auth', persistSession: true, autoRefreshToken: true } });
  const note = (t, bad) => { $('me-note').textContent = t; $('me-note').classList.toggle('bad', !!bad); };
  const dlg = $('me-dlg'), open = () => { if (!dlg.open) dlg.showModal(); };
  $('me-open').hidden = false; $('me-open').onclick = open;
  $('rd-meb').onclick = open; $('rd-bellb').onclick = () => $('me-bell').click();
  $('me-close').onclick = () => { put('bible2027-later', 1); dlg.close(); };
  dlg.oncancel = () => put('bible2027-later', 1);
  const used0 = !!get('bible2027-used');
  let join = false, busy = false, ready = false;
  const mode = j => { join = j; $('me-join').hidden = !j; $('me-go').textContent = j ? 'Create account' : 'Sign in'; $('me-swap').textContent = j ? 'I already have an account' : 'Create an account'; $('me-h').textContent = j ? 'Create your account' : 'Sign in'; $('me-name').required = j; $('me-mail').value ||= get('bible2027-mail') || ''; $('me-codet').textContent = j ? 'Pick a 4-digit code only you will use' : 'Your 4-digit code'; note(''); };
  $('me-swap').onclick = () => mode(!join);
  // fields follow the account until someone starts typing in them
  const fill = (id, v) => { const e = $(id); if (e.value === (e.dataset.was || '')) { e.value = v; e.dataset.was = v; } };
  const view = () => {
    $('me-out').hidden = $('me-swap').hidden = !!me; $('me-in').hidden = !me; $('me-close').textContent = me ? 'Close' : 'Not now';
    dlg.setAttribute('aria-labelledby', me ? 'me-hello' : 'me-h');
    const o = $('me-open'); o.classList.toggle('on', !!me); o.textContent = me ? '' : 'Sign in';
    if (me) {
      const a = document.createElement('span'), n = document.createElement('span'); a.className = 'av'; a.innerHTML = B.face(me.avatar); n.className = 'nm'; n.textContent = me.name; o.append(a, n);
      $('p-pic').innerHTML = B.face(me.avatar); $('p-add').textContent = /^data:/.test(me.avatar) ? 'Change your photo' : 'Add your photo';
      for (const b of $('p-faces').children) b.setAttribute('aria-pressed', b.dataset.a === me.avatar);
      fill('p-name', me.name); fill('p-mail', me.email || '');
      $('me-hello').textContent = `Hello, ${me.name}`; $('me-as').textContent = me.email || ''; $('me-pin').textContent = me.code || ''; $('me-remind').checked = me.remind;
    } else for (const id of ['p-name', 'p-mail']) { $(id).value = ''; $(id).dataset.was = ''; }
    $('rd-me').hidden = false; $('rd-met').textContent = me ? `Signed in as ${me.name}` : used0 ? 'Sign in to your account' : 'Create your account'; $('rd-meb').textContent = me ? 'View' : 'Start';
    if (ready) B.trial(me?.trial); bell();
  };

  /* ----- profile: name, email, picture ----- */
  const change = async (v, done) => {
    const id = me.id, { error } = await sb.from('profiles').update(v).eq('id', id);
    if (error) return note(error.code === '23505' ? 'Someone else is already using this email.' : error.code === '23514' ? 'Please check that and try again.' : 'That did not save. Check your internet.', true), false;
    if (me?.id !== id) return false;
    me = { ...me, ...v }; put('bible2027-me', me); view(); note(done); return true;
  };
  $('p-faces').innerHTML = Object.entries(B.FACES).map(([k, f]) => `<button type="button" data-a="${k}" aria-label="${f[0]}" title="${f[0]}"><span class="av">${B.face(k)}</span></button>`).join('');
  $('p-faces').onclick = e => { const b = e.target.closest('button'); if (b && b.dataset.a !== me.avatar) change({ avatar: b.dataset.a }, 'Your picture is saved.'); };
  $('p-add').onclick = () => $('p-file').click();
  $('p-file').onchange = async e => {
    const f = e.target.files[0]; e.target.value = ''; if (!f) return;
    const u = URL.createObjectURL(f), im = new Image(); $('p-add').disabled = true; note('Saving your photo…');
    try {
      im.src = u; await im.decode();
      // the middle square, made small on this device before it is sent
      const c = document.createElement('canvas'), x = c.getContext('2d'), w = im.naturalWidth, h = im.naturalHeight, s = Math.min(w, h); c.width = c.height = 256;
      x.fillStyle = '#fff'; x.fillRect(0, 0, 256, 256); x.imageSmoothingQuality = 'high'; x.drawImage(im, (w - s) / 2, (h - s) / 2, s, s, 0, 0, 256, 256);
      let q = .85, d; do { d = c.toDataURL('image/jpeg', q); q -= .15; } while (d.length > 60000 && q > .1);
      await change({ avatar: d }, 'Your photo is saved.');
    } catch { note('That photo could not be opened. Please choose another one, such as a JPG or PNG.', true); }
    URL.revokeObjectURL(u); $('p-add').disabled = false;
  };
  $('p-form').onsubmit = async e => {
    e.preventDefault(); const name = $('p-name').value.trim(), email = $('p-mail').value.trim().toLowerCase(), v = {};
    if (!name) return note('Please enter your name.', true);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return note('Please enter a valid email.', true);
    if (name !== me.name) v.name = name; if (email !== me.email) v.email = email;
    if (!Object.keys(v).length) return note('Nothing to change.');
    $('p-save').disabled = true; note('Saving…');
    if (await change(v, v.email ? `Saved. From now on, sign in with ${email} and your code.` : 'Your name is saved.')) {
      $('p-name').value = $('p-name').dataset.was = name; $('p-mail').value = $('p-mail').dataset.was = email; if (v.email) put('bible2027-mail', email);
    }
    $('p-save').disabled = false;
  };

  $('me-form').onsubmit = async e => {
    e.preventDefault(); if (busy) return; busy = true; $('me-go').disabled = true; note(join ? 'Creating your account…' : 'Signing in…');
    try {
      // email + 4-digit code gives a one-time pass, which becomes this device's sign-in
      const r = await fetch(C.url + '/functions/v1/join', { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: C.key }, body: JSON.stringify({ create: join, name: join ? $('me-name').value : '', email: $('me-mail').value.trim(), code: $('me-code').value.trim() }) });
      const b = await r.json().catch(() => ({})); if (!r.ok) throw new Error(b.error || 'Could not sign in. Please try again.');
      const { error } = await sb.auth.verifyOtp({ token_hash: b.token_hash, type: 'magiclink' });
      if (error) throw new Error('Could not sign in. Check your internet and try again.');
      $('me-code').value = ''; put('bible2027-mail', $('me-mail').value.trim()); put('bible2027-used', Date.now()); note(''); await start();
    } catch (x) { note(x.message === 'Failed to fetch' ? 'Could not reach the service. Check your internet.' : x.message, true); }
    busy = false; $('me-go').disabled = false;
  };
  async function leave(msg) {
    const s = await sub(); if (s) { try { await sb.rpc('drop_push', { p_endpoint: s.endpoint }); } catch {} await s.unsubscribe().catch(() => {}); }
    const sent = !Object.keys(ops()).length || await flush();              // never throw away ticks that are not online yet
    await sb.auth.signOut({ scope: 'local' }).catch(() => {});
    if (sent && !B.pc && get('bible2027-owner')) {      // the PC copy keeps its own progress.json
      put('bible2027-owner', null); put('bible2027-ops', null); B.replace({}); }
    put('bible2027-me', null); me = null; mode(false); view(); note(msg || ''); if (msg) open();
  }
  $('me-leave').onclick = async () => {
    if (Object.keys(ops()).length && !await flush()) return note('Some ticks are not saved online yet. Connect to the internet first, then sign out.', true);
    leave('You are signed out.');
  };

  /* ----- ticks: saved here first, then online ----- */
  const ops = () => get('bible2027-ops') || {};
  let flushing = null;
  // a key is the day, with "order:" or "chrono:" in front for the other two plans
  const PK = ['mixed', 'order', 'chrono'], key2 = (plan, day) => plan === 'mixed' ? day : plan + ':' + day, flat = b => Object.fromEntries(PK.flatMap(p => Object.entries(b[p] || {}).map(([d, at]) => [key2(p, d), at])));
  const row = k => k.includes(':') ? { plan: k.split(':')[0], day: k.split(':')[1] } : { plan: 'mixed', day: k };
  B.onTick = (day, at, plan) => { if (!get('bible2027-owner')) return; put('bible2027-ops', { ...ops(), [key2(plan, day)]: at || 0 }); flush(); };
  const flush = () => flushing ||= (async () => {
    await null;                                                           // so `flushing` is set before it can be cleared
    try {
      const uid = get('bible2027-owner');
      for (let o = ops(); Object.keys(o).length; o = ops()) {
        const add = Object.entries(o).filter(x => x[1]).map(([k, read_at]) => ({ user_id: uid, ...row(k), read_at })), del = Object.keys(o).filter(k => !o[k]);
        if (add.length) { const { error } = await sb.from('ticks').upsert(add); if (error) throw error; }
        for (const p of PK) { const days = del.map(row).filter(x => x.plan === p).map(x => x.day); if (days.length) { const { error } = await sb.from('ticks').delete().eq('user_id', uid).eq('plan', p).in('day', days); if (error) throw error; } }
        const now = ops(); for (const k in o) if (now[k] === o[k]) delete now[k]; put('bible2027-ops', now);
      }
      B.say('Saved to your account'); return true;
    } catch { B.say('Saved on this device. It will go to your account when you are online.'); return false; }
    finally { flushing = null; }
  })();
  async function pull(uid) {
    const owner = get('bible2027-owner');
    if (!owner) put('bible2027-ops', { ...flat(B.ticks()), ...ops() });        // first sign-in here: keep what this phone had
    else if (owner !== uid) { put('bible2027-ops', null); B.replace({}); }
    put('bible2027-owner', uid);
    if (!await flush()) return;
    let data = [], error = null;                                               // one plan at a time: three full years are more than one page of rows
    for (const p of PK) { const r = await sb.from('ticks').select('day,read_at,plan').eq('plan', p); if (r.error) { error = r.error; break; } data = data.concat(r.data); }
    if (!error && !Object.keys(ops()).length) { const b = Object.fromEntries(PK.map(p => [p, {}])); for (const r of data) b[r.plan][r.day] = r.read_at; B.replace(b); }
  }

  /* ----- reading order: the last choice on any device wins ----- */
  const sendPlan = async () => {
    const p = get('bible2027-plan'); if (!p || !me?.id) return !!p;
    const { error } = await sb.from('profiles').update({ plan: p }).eq('id', me.id); if (!error && get('bible2027-plan') === p) put('bible2027-plan', null);
    return true;
  };
  B.onPlan = p => { put('bible2027-plan', p); sendPlan().catch(() => {}); };

  /* ----- notifications ----- */
  const can = 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
  const ios = /iPhone|iPad/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const sub = async () => can ? (await navigator.serviceWorker.getRegistration())?.pushManager.getSubscription() ?? null : null;
  const key = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
  async function subscribe() {
    const reg = await navigator.serviceWorker.ready;
    const s = await reg.pushManager.getSubscription() || await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key(C.vapid) }), j = s.toJSON();
    const { error } = await sb.rpc('save_push', { p_endpoint: s.endpoint, p_p256dh: j.keys.p256dh, p_auth: j.keys.auth }); if (error) throw error;
  }
  async function bell() {
    const b = $('me-bell'), t = $('me-bellt'), rd = (show, on) => { $('rd-bell').hidden = !show; $('rd-bellb').hidden = !!on; $('rd-bellt').textContent = on ? 'Reminders are on' : 'Turn on reminders'; };
    if (!me) return rd(false);
    if (B.pc) { rd(false); b.hidden = true; t.textContent = 'Notifications come to your phone. Sign in there with the same email and code, and turn them on.'; return; }
    if (!can) { rd(false); b.hidden = true; t.textContent = ios ? 'To get notifications on iPhone, tap Share, choose Add to Home Screen, then open the app from that icon.' : 'This browser cannot show notifications.'; return; }
    if (Notification.permission === 'denied') { rd(false); b.hidden = true; t.textContent = 'Notifications are blocked. Allow them for this site in your phone settings.'; return; }
    const on = Notification.permission === 'granted' && await sub(); b.hidden = !!on; rd(true, on);
    t.textContent = on ? 'Notifications are on for this phone.' : 'Notifications are off on this phone.';
  }
  $('me-bell').onclick = async () => {
    if (await Notification.requestPermission() === 'granted') {
      try { await subscribe(); (await navigator.serviceWorker.ready).showNotification(`Reminders are on, ${me.name}`, { body: B.wait ? 'You will hear from us at 7 AM, starting on 1 January 2027.' : 'You will hear from us at 7 AM each day.', icon: 'icon-192.png' }); }
      catch { note('Could not turn on notifications. Please try again.', true); }
    }
    bell();
  };
  $('me-remind').onchange = async e => {
    const v = e.target.checked, { error } = await sb.from('profiles').update({ remind: v }).eq('id', me.id);
    if (error) { e.target.checked = !v; note('That did not save. Check your internet.', true); } else { me.remind = v; put('bible2027-me', me); note(v ? 'Daily reminders are on.' : 'Daily reminders are off.'); }
  };

  /* ----- start ----- */
  async function start() {
    await B.loaded; ready = true;
    const { data: { session } } = await sb.auth.getSession(), used = get('bible2027-used'), owner = get('bible2027-owner');
    if (session && used && Date.now() - used > LIMIT) return leave('You were signed out because the app was not opened for 30 days. Your ticks are safe in your account.');
    if (!session) { if (owner && navigator.onLine && get('bible2027-me')) return leave('Please sign in again. Your ticks are safe in your account.'); me = owner ? get('bible2027-me') : null; return view(); }
    put('bible2027-used', Date.now()); me = get('bible2027-me'); if (me?.id !== session.user.id) me = null; if (me) view();
    const { data: ok, error } = await sb.rpc('touch', { p_tz: Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Kolkata' });
    if (error) return view();                                             // offline: carry on with what is on the phone
    if (ok === false) return leave('You were signed out because the app was not opened for 30 days. Your ticks are safe in your account.');
    const { data: p } = await sb.from('profiles').select('id,name,remind,email,code,trial,plan,avatar').single(); if (p) { me = p; put('bible2027-me', p); if (!await sendPlan()) B.plan(p.plan); }
    view(); await pull(session.user.id);
    if (!B.pc && can && Notification.permission === 'granted') subscribe().then(bell).catch(() => {});
  }
  let last = Date.now();
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && Date.now() - last > 3e4) { last = Date.now(); start().catch(() => {}); } });
  addEventListener('online', () => { if (me) { flush(); sendPlan().catch(() => {}); } });
  const used = get('bible2027-used'); mode(!used); view();                // someone new most likely needs an account
  start().catch(() => view()).then(async () => {
    while (document.body.classList.contains('intro')) await new Promise(r => setTimeout(r, 300));
    if (!me && !B.wait && !get('bible2027-later')) open();      // before 1 January the page itself asks
  });
})();
