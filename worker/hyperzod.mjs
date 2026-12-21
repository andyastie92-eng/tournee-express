// Coupons Hyperzod : un code à usage unique, créé côté serveur quand un joueur échange ses crédits.
// La clé d'API n'est jamais envoyée au navigateur. Hyperzod n'a pas d'environnement de test :
// chaque appel réussi crée un vrai coupon sur la boutique.
//
// Réglages (variables d'environnement du Worker) :
//   HYPERZOD_COUPONS        'off' (défaut : ancien code SF-… validé par le personnel),
//                           'verification' (coupons Hyperzod pour l'administrateur seulement, mentions des remises masquées aux joueurs),
//                           'actif' (coupons Hyperzod pour tous, mentions des remises affichées).
//   HYPERZOD_API_KEY        secret (wrangler secret put HYPERZOD_API_KEY), en-tête X-API-KEY.
//   HYPERZOD_TENANT         identifiant, slug ou domaine de la boutique (en-tête x-tenant).
//   HYPERZOD_API_BASE       défaut https://api.hyperzod.com
//   HYPERZOD_COUPON_PATH    chemin de l'opération Admin « Create Coupon » (à recopier depuis docs.hyperzod.com).
//   HYPERZOD_COUPON_DAYS    validité du coupon en jours (défaut 30).
//   HYPERZOD_STORE_HOSTS    domaines de la boutique, séparés par des virgules (retour vers le suivi de commande).

export const COUPON_MODES = ['off', 'verification', 'actif'];
const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export function hyperzodConfig(env = {}) {
  const mode = COUPON_MODES.includes(env.HYPERZOD_COUPONS) ? env.HYPERZOD_COUPONS : 'off';
  const days = Number.parseInt(env.HYPERZOD_COUPON_DAYS ?? '30', 10);
  const hosts = String(env.HYPERZOD_STORE_HOSTS ?? '').split(',').map(host => host.trim().toLowerCase())
    .filter(host => /^[a-z0-9.-]+\.[a-z]{2,}$/.test(host));
  return {
    mode,
    apiKey: env.HYPERZOD_API_KEY ?? '',
    tenant: env.HYPERZOD_TENANT ?? '',
    base: String(env.HYPERZOD_API_BASE || 'https://api.hyperzod.com').replace(/\/+$/, ''),
    couponPath: env.HYPERZOD_COUPON_PATH ?? '',
    days: Number.isFinite(days) && days >= 1 && days <= 365 ? days : 30,
    storeHosts: hosts,
  };
}

// Les coupons sont-ils proposés à ce joueur ? Les mentions des remises sont-elles visibles ?
export function couponAccess(config, admin) {
  const ready = Boolean(config.apiKey && config.tenant && config.couponPath);
  return {
    coupons: ready && (config.mode === 'actif' || (config.mode === 'verification' && admin)),
    mentions: config.mode !== 'verification' || admin,
  };
}

export function createCouponCode() {
  const bytes = crypto.getRandomValues(new Uint8Array(10));
  const value = Array.from(bytes, byte => CODE_ALPHABET[byte & 31]).join('');
  return `TE-${value.slice(0, 5)}-${value.slice(5)}`;
}

const day = timestamp => new Date(timestamp).toISOString().slice(0, 10);

// Corps de la requête « Create Coupon ». Les noms de champs suivent les réglages du coupon dans l'administration
// Hyperzod (nom, statut, public, montant fixe, plafond d'utilisation total et par client, période).
// À CONFIRMER avec la référence Admin > Promotional > Create Coupon de docs.hyperzod.com avant de passer en mode actif :
// si un nom diffère, ne modifier que cette fonction et son test.
export function couponPayload({ code, cents, startsAt, expiresAt }) {
  return {
    coupon_name: code,
    coupon_code: code,
    status: 1,
    is_public: 0,
    discount_type: 'flat',
    discount_value: cents / 100,
    min_order_amount: 0,
    total_apply_limit: 1,
    customer_apply_limit: 1,
    start_date: day(startsAt),
    end_date: day(expiresAt),
  };
}

// Résultat : { outcome: 'issued', id } | { outcome: 'failed', reason } (définitif, crédits rendus)
// | { outcome: 'retry', reason } (incertain : le coupon a peut-être été créé, on garde les crédits réservés).
export async function createHyperzodCoupon(config, coupon, fetchImpl = fetch) {
  let response;
  try {
    response = await fetchImpl(`${config.base}${config.couponPath}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json', Accept: 'application/json',
        'X-API-KEY': config.apiKey, 'x-tenant': config.tenant, 'x-client-device': 'web',
      },
      body: JSON.stringify(couponPayload(coupon)),
      signal: AbortSignal.timeout(8000),
    });
  } catch {
    return { outcome: 'retry', reason: 'hyperzod_injoignable' };
  }
  let data = null;
  try { data = await response.json(); } catch {}
  const text = JSON.stringify(data ?? '').toLowerCase();
  if (response.ok && data?.success !== false) {
    const id = data?.data?._id ?? data?.data?.id ?? data?._id ?? data?.id ?? null;
    return { outcome: 'issued', id: id === null ? null : String(id) };
  }
  // Un nouvel essai avec le même code, après une réponse incertaine, peut tomber sur le coupon déjà créé.
  if (/already|exist|duplicate|déjà|taken/.test(text)) return { outcome: 'issued', id: null };
  if (response.status === 429 || response.status >= 500) return { outcome: 'retry', reason: `hyperzod_${response.status}` };
  return { outcome: 'failed', reason: `hyperzod_${response.status}` };
}

// Adresse de retour vers le suivi de commande : seulement en https et vers un domaine de la boutique.
export function safeReturnUrl(value, hosts) {
  try {
    const url = new URL(String(value));
    return url.protocol === 'https:' && hosts.includes(url.hostname.toLowerCase()) ? url.href : null;
  } catch {
    return null;
  }
}
