// Optional accounts: email and password through Firebase, one save per player. No SDK, just its web API.
const SAY = { EMAIL_EXISTS: 'That email already has an account. Try signing in.', INVALID_LOGIN_CREDENTIALS: 'That email and password don’t match.', INVALID_PASSWORD: 'That email and password don’t match.', EMAIL_NOT_FOUND: 'That email and password don’t match.', INVALID_EMAIL: 'That email doesn’t look right.', MISSING_EMAIL: 'Type your email first.', MISSING_PASSWORD: 'Type your password.', WEAK_PASSWORD: 'Use at least 6 characters for the password.', PASSWORD_DOES_NOT_MEET_REQUIREMENTS: 'Pick a longer password with a mix of characters.', TOO_MANY_ATTEMPTS_TRY_LATER: 'Too many tries. Wait a few minutes.', OFFLINE: 'No connection. Try again when you’re online.' };
export const say = e => SAY[e.message] || 'Something went wrong. Try again in a minute.';
export function makeAccount(cfg, { pack, merge, changed }) {
  const KEY = 'pullback-account', read = () => { try { return JSON.parse(localStorage.getItem(KEY)); } catch { return null; } }, keep = () => { try { me ? localStorage.setItem(KEY, JSON.stringify(me)) : localStorage.removeItem(KEY); } catch { } };
  let me = cfg && read(), tok = null, seen, last = null, timer = 0, busy = null, state = '';
  const set = s => { state = s; changed(); }, doc = () => `https://firestore.googleapis.com/v1/projects/${cfg.projectId}/databases/(default)/documents/players/${me.uid}`;
  async function call(url, opt) { let r; try { r = await fetch(url, opt); } catch { throw Error('OFFLINE'); } const j = await r.json().catch(() => ({})); if (!r.ok) { const e = Error(String(j.error?.message || j.error || r.status).split(' ')[0]); e.status = r.status; e.code = j.error?.status; throw e; } return j; }
  const auth = (what, body) => call(`https://identitytoolkit.googleapis.com/v1/accounts:${what}?key=${cfg.apiKey}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
  const gotToken = (id, sec) => { tok = { id, until: Date.now() + (sec - 120) * 1000 }; };
  async function token() {
    if (tok && Date.now() < tok.until) return tok.id;
    try { const j = await call(`https://securetoken.googleapis.com/v1/token?key=${cfg.apiKey}`, { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: `grant_type=refresh_token&refresh_token=${encodeURIComponent(me.refresh)}` }); me.refresh = j.refresh_token; keep(); gotToken(j.id_token, +j.expires_in); return j.id_token; }
    catch (e) { if (e.status === 400 || e.status === 401 || e.status === 403) { me = tok = null; keep(); set('Signed out. Sign in again to keep saving.'); } throw e; }
  }
  const head = async () => ({ authorization: 'Bearer ' + await token(), 'content-type': 'application/json' });
  async function pull() { try { const j = await call(doc(), { headers: await head(), cache: 'no-store' }); seen = j.updateTime; last = j.fields?.save?.stringValue || null; if (last) merge(JSON.parse(last)); } catch (e) { if (e.status !== 404) throw e; seen = last = null; } }
  // Writes only over the version it last read. If another phone saved in between, it merges that first.
  async function push() {
    for (let i = 0; i < 3; i++) {
      const body = JSON.stringify(pack()); if (body === last) return;
      try { const j = await call(`${doc()}?currentDocument.${seen ? 'updateTime=' + encodeURIComponent(seen) : 'exists=false'}`, { method: 'PATCH', headers: await head(), body: JSON.stringify({ fields: { save: { stringValue: body } } }), keepalive: body.length < 5e4 }); seen = j.updateTime; last = body; return; }
      catch (e) { if (![400, 404, 409, 412].includes(e.status)) throw e; await pull(); }
    } throw Error('CONFLICT');
  }
  function sync() { clearTimeout(timer); timer = 0; if (!me) return Promise.resolve(false); return busy ||= (async () => { set('Saving…'); try { if (seen === undefined) await pull(); await push(); if (me) set('Saved to your account.'); return true; } catch (e) { if (me) set(e.message === 'OFFLINE' ? 'Offline. It will save when you’re back.' : 'Couldn’t save just now. It will try again.'); return false; } finally { busy = null; } })(); }
  async function enter(what, email, password) { const j = await auth(what, { email, password, returnSecureToken: true }); me = { uid: j.localId, email: j.email, refresh: j.refreshToken }; seen = undefined; last = null; gotToken(j.idToken, +j.expiresIn); keep(); return sync(); }
  const leave = () => { clearTimeout(timer); timer = 0; me = tok = null; seen = undefined; last = null; keep(); set(''); };
  if (cfg) { addEventListener('online', () => sync()); document.addEventListener('visibilitychange', () => { if (document.hidden) { if (timer) sync(); } else if (me) { seen = undefined; sync(); } }); }
  return {
    on: !!cfg, get email() { return me?.email || ''; }, get state() { return state; }, sync, touch() { if (me && !timer) timer = setTimeout(sync, 6000); },
    create: (e, p) => enter('signUp', e, p), signIn: (e, p) => enter('signInWithPassword', e, p), reset: email => auth('sendOobCode', { requestType: 'PASSWORD_RESET', email }),
    async signOut() { const ok = await sync(); if (ok) leave(); return ok; },
    async remove(password) { const j = await auth('signInWithPassword', { email: me.email, password, returnSecureToken: true }); gotToken(j.idToken, +j.expiresIn); clearTimeout(timer); timer = 0; if (busy) await busy; await call(doc(), { method: 'DELETE', headers: await head() }); await auth('delete', { idToken: j.idToken }); leave(); },
  };
}
