const BASE = (import.meta.env.VITE_BACKEND_URL || '')
  .replace(/\/api\/generate-clue\/?$/, '')
  .replace(/\/$/, '');
const SITE_KEY = import.meta.env.VITE_TURNSTILE_SITE_KEY;

let token = null;
let queue = Promise.resolve();
let scriptPromise = null;

const loadTurnstile = () => {
  scriptPromise ??= new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
    s.onload = resolve;
    s.onerror = () => {
      scriptPromise = null;
      s.remove();
      reject(new Error('Turnstile gagal dimuat'));
    };
    document.head.appendChild(s);
  });
  return scriptPromise;
};

const solveTurnstile = async () => {
  await loadTurnstile();
  const el = document.createElement('div');
  document.body.appendChild(el);
  let id;
  try {
    return await new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error('Turnstile timeout')), 10000);
      id = window.turnstile.render(el, {
        sitekey: SITE_KEY,
        callback: (t) => { clearTimeout(timer); resolve(t); },
        'error-callback': () => { clearTimeout(timer); reject(new Error('Turnstile gagal')); },
      });
    });
  } finally {
    if (id) window.turnstile.remove(id);
    el.remove();
  }
};

const createSession = async () => {
  const res = await fetch(`${BASE}/api/session`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ turnstile_token: await solveTurnstile() }),
    signal: AbortSignal.timeout(10000),
  });
  if (!res.ok) throw new Error(`Gagal membuat sesi: ${res.status}`);
  return (await res.json()).token;
};

const send = async (path, body, timeoutMs, retry = true) => {
  if (!token) {
    token = await createSession().catch((e) => {
      console.warn('[apiClient]', e.message);
      return null;
    });
  }
  const used = token;
  token = null; // kalau request putus, token lama dianggap hangus

  const res = await fetch(`${BASE}${path}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-App-Token': import.meta.env.VITE_APP_SECRET_TOKEN, // hapus setelah REQUIRE_SESSION=true
      ...(used && { 'X-Session-Token': used }),
    },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(timeoutMs),
  });

  token = res.headers.get('x-session-token') ?? (res.status === 401 ? null : used);
  if (res.status === 401 && retry) return send(path, body, timeoutMs, false);
  return res;
};

// Token cuma sekali pakai, jadi request harus antre.
export const aiFetch = (path, body, timeoutMs) => {
  const run = queue.then(() => send(path, body, timeoutMs));
  queue = run.catch(() => {});
  return run;
};