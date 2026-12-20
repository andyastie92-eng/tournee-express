export const PROGRESS_KEY = 'tournee-express-v1';
const backupKey = PROGRESS_KEY + '-backup';
const object = value => Boolean(value && typeof value === 'object' && !Array.isArray(value));
const count = value => Number.isSafeInteger(value) && value >= 0 ? value : 0;

export function normalizeProgress(value) {
  if (!object(value)) return null;
  const best = object(value.best) ? value.best : {};
  const daily = object(best.daily) ? best.daily : {};
  const days = {};
  for (const [day, entry] of Object.entries(object(value.days) ? value.days : {})) {
    if (!object(entry) || !/^\d{4}-\d{2}-\d{2}$/.test(day)) continue;
    const challenge = object(entry.challenge) ? entry.challenge : {};
    days[day] = { ...entry, delivered: count(entry.delivered), localDelivered: count(entry.localDelivered),
      challenge: { ...challenge, happy: count(challenge.happy), delivered: count(challenge.delivered),
        points: count(challenge.points), combo: count(challenge.combo) } };
  }
  return { ...value, balance: count(value.balance), totalDelivered: count(value.totalDelivered),
    best: { ...best, free: count(best.free), rush: count(best.rush), express: count(best.express),
      daily: Object.fromEntries(Object.entries(daily).map(([day, score]) => [day, count(score)])) },
    owned: [...new Set(['forest', ...(Array.isArray(value.owned) ? value.owned.filter(item => typeof item === 'string') : [])])],
    skin: typeof value.skin === 'string' ? value.skin : 'forest',
    courier: typeof value.courier === 'string' ? value.courier : 'alex',
    badges: object(value.badges) ? value.badges : {}, regulars: object(value.regulars) ? value.regulars : {}, days };
}

export function createProgressStore(storage, notify = () => {}) {
  let revision = 0;
  function decode(key) {
    try { return normalizeProgress(JSON.parse(storage.getItem(key))); } catch { return null; }
  }
  return {
    read() {
      const primary = decode(PROGRESS_KEY), backup = decode(backupKey);
      const recovered = backup && (!primary || count(backup._saveRevision) > count(primary._saveRevision));
      const saved = recovered ? backup : primary;
      revision = Math.max(revision, count(saved?._saveRevision));
      if (recovered) notify('recovered');
      return saved;
    },
    write(state) {
      revision = Math.max(revision, count(decode(PROGRESS_KEY)?._saveRevision), count(decode(backupKey)?._saveRevision));
      const saved = { ...state, _saveRevision: ++revision, _savedAt: Date.now() };
      const encoded = JSON.stringify(saved);
      let copies = 0;
      for (const key of [backupKey, PROGRESS_KEY]) {
        try { storage.setItem(key, encoded); copies++; } catch {}
      }
      notify(copies ? 'saved' : 'error', saved._savedAt);
      return copies > 0;
    },
  };
}

export function createPendingStore(local, session) {
  const keyFor = account => 'tournee-express-pending-rewards-' + account;
  function read(storage, key) {
    try { const values = JSON.parse(storage.getItem(key)); return Array.isArray(values) ? values : []; } catch { return []; }
  }
  function valid(payload) {
    return payload && typeof payload.roundId === 'string' && /^[a-f\d-]{36}$/i.test(payload.roundId)
      && Array.isArray(payload.deliveries) && payload.deliveries.length > 0 && payload.deliveries.length <= 12;
  }
  return {
    read(account, migrateLegacy = false) {
      const key = keyFor(account), pending = new Map();
      const values = [...read(local, key), ...read(session, key),
        ...(migrateLegacy ? read(session, 'tournee-express-pending-reward') : [])];
      for (const value of values.filter(valid)) {
        if ((pending.get(value.roundId)?.deliveries.length ?? 0) <= value.deliveries.length) pending.set(value.roundId, value);
      }
      return [...pending.values()];
    },
    write(account, values) {
      if (!account) return false;
      const key = keyFor(account), encoded = JSON.stringify(values);
      let saved = false;
      for (const storage of [local, session]) {
        try { storage.setItem(key, encoded); saved = true; } catch {}
      }
      if (saved) { try { session.removeItem('tournee-express-pending-reward'); } catch {} }
      return saved;
    },
  };
}
