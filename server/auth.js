// Identity. One Google account or one device = one character and one fixed set of powers.
import crypto from 'node:crypto';

const b64 = b => Buffer.from(b).toString('base64url');
export const hmac = (secret, text) => crypto.createHmac('sha256', secret).update(text).digest();

export function sign(secret, data) {
  const body = b64(JSON.stringify(data));
  return `${body}.${b64(hmac(secret, body))}`;
}
export function unsign(secret, token) {
  if (typeof token !== 'string' || token.length > 2000) return null;
  const [body, mac] = token.split('.');
  if (!body || !mac) return null;
  const want = hmac(secret, body), have = Buffer.from(mac, 'base64url');
  if (want.length !== have.length || !crypto.timingSafeEqual(want, have)) return null;
  const data = JSON.parse(Buffer.from(body, 'base64url'));
  return data.exp && data.exp < Date.now() ? null : data;
}

// Checks a Google ID token: signature, audience, issuer, expiry and verified email.
let cache = { until: 0, keys: [] };
async function googleKeys() {
  if (cache.until > Date.now()) return cache.keys;
  const r = await fetch('https://www.googleapis.com/oauth2/v3/certs');
  if (!r.ok) throw new Error('Google sign-in keys are unavailable right now');
  cache = { until: Date.now() + 3600e3, keys: (await r.json()).keys };
  return cache.keys;
}
export async function verifyGoogle(token, clientId, getKeys = googleKeys) {
  const parts = String(token).split('.');
  if (parts.length !== 3) throw new Error('Bad Google token');
  const head = JSON.parse(Buffer.from(parts[0], 'base64url')), c = JSON.parse(Buffer.from(parts[1], 'base64url'));
  const jwk = (await getKeys()).find(k => k.kid === head.kid);
  if (!jwk || head.alg !== 'RS256') throw new Error('Unknown Google signing key');
  const ok = crypto.verify('RSA-SHA256', Buffer.from(`${parts[0]}.${parts[1]}`), crypto.createPublicKey({ key: jwk, format: 'jwk' }), Buffer.from(parts[2], 'base64url'));
  if (!ok) throw new Error('Google signature does not match');
  if (c.aud !== clientId) throw new Error('This token was issued for another app');
  if (!['accounts.google.com', 'https://accounts.google.com'].includes(c.iss)) throw new Error('Wrong issuer');
  if (c.exp * 1000 < Date.now()) throw new Error('Google sign-in expired; try again');
  if (!c.email_verified) throw new Error('That Google email is not verified');
  return { sub: c.sub };
}

/**
 * Finds or creates the account for a sign-in.
 * accounts: { [id]: { id, google, devices: [], ... } }. Only hashes of the Google and device IDs are stored.
 */
export function resolveAccount(state, secret, { sub, device, ipKey, guestAllowed, guestsPerDay = 3 }) {
  const hash = s => b64(hmac(secret, s)).slice(0, 24);
  const dev = hash('device:' + device), goo = sub ? hash('google:' + sub) : null;
  const all = Object.values(state.accounts);
  const byDevice = all.find(a => a.devices.includes(dev));
  const byGoogle = goo && all.find(a => a.google === goo);
  const refuse = m => { throw Object.assign(new Error(m), { user: true }); };

  if (goo) {
    if (byDevice && byDevice !== byGoogle && (byDevice.google || byGoogle))
      refuse(`This device already belongs to ${byDevice.name || 'another player'}. One device holds one character. God can release a device if it is shared.`);
    const acc = byGoogle || byDevice || create(goo);   // a guest who signs in with Google keeps the same character
    acc.google = goo;
    if (!acc.devices.includes(dev)) acc.devices.push(dev);
    return acc;
  }
  if (byDevice) {
    if (byDevice.google && !guestAllowed) refuse('Sign in with Google to continue.');
    return byDevice;
  }
  if (!guestAllowed) refuse('Sign in with Google to continue.');
  const today = new Date().toISOString().slice(0, 10);
  if (state.guestDay !== today) { state.guestDay = today; state.guestCount = {}; }
  const net = hash('net:' + ipKey), n = state.guestCount[net] || 0;
  if (n >= guestsPerDay) refuse('Too many new guest players from this network today. Sign in with an existing device, or come back tomorrow.');
  state.guestCount[net] = n + 1;
  const acc = create(dev); acc.devices.push(dev);
  return acc;

  function create(identity) {
    const id = 'p' + (state.nextAccount = (state.nextAccount || 0) + 1);
    // The seed comes from the identity itself, so the same identity can only ever get the same roll.
    return (state.accounts[id] = { id, google: null, devices: [], seed: b64(hmac(secret, 'roll:' + identity)), created: Date.now() });
  }
}

export function rng(seed) {   // sfc32 seeded from a string
  const h = crypto.createHash('sha256').update(seed).digest();
  let [a, b, c, d] = [0, 4, 8, 12].map(i => h.readUInt32LE(i));
  return () => {
    const t = (a + b | 0) + d | 0; d = d + 1 | 0; a = b ^ b >>> 9; b = c + (c << 3) | 0; c = c << 21 | c >>> 11; c = c + t | 0;
    return (t >>> 0) / 4294967296;
  };
}
