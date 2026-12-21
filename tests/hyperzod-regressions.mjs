import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import { DatabaseSync } from 'node:sqlite';
import { rewardsAPI } from '../worker/rewards.mjs';
import { couponPayload, safeReturnUrl, hyperzodConfig } from '../worker/hyperzod.mjs';
import { FIRST_CODE_CREDITS, FOLLOWING_CODE_CREDITS, discountCents } from '../public/reward-rules.mjs';

function database() {
  const db = new DatabaseSync(':memory:');
  return {
    db,
    async migrate() { for (const name of (await readdir('drizzle')).filter(n => n.endsWith('.sql')).sort()) db.exec(await readFile(`drizzle/${name}`, 'utf8')); },
    D1: {
      prepare(sql) {
        const bound = values => ({
          first: async () => db.prepare(sql).get(...values) ?? null,
          run: async () => ({ meta: { changes: db.prepare(sql).run(...values).changes } }),
        });
        return { ...bound([]), bind: (...values) => bound(values) };
      },
    },
  };
}

const SECRET = 'cle-secrete-de-test';
const baseEnv = {
  SPEED_FOOD_ADMIN_EMAIL: 'admin@test.invalid', HYPERZOD_API_KEY: SECRET, HYPERZOD_TENANT: 'speedfood.test',
  HYPERZOD_COUPON_PATH: '/admin/v1/coupon/create', HYPERZOD_COUPON_DAYS: '30', HYPERZOD_STORE_HOSTS: 'commande.speedfood.test, www.speedfood.test',
};

function fakeHyperzod(replies) {
  const calls = [];
  const fetchImpl = async (url, init) => {
    calls.push({ url, headers: init.headers, body: JSON.parse(init.body) });
    const reply = replies.shift() ?? { status: 200, body: { success: true, data: { _id: `hz-${calls.length}` } } };
    if (reply === 'network') throw new TypeError('fetch failed');
    return new Response(JSON.stringify(reply.body), { status: reply.status, headers: { 'content-type': 'application/json' } });
  };
  return { calls, fetchImpl };
}

async function setup(mode, replies = []) {
  const store = database();
  await store.migrate();
  const hz = fakeHyperzod(replies);
  const env = { ...baseEnv, DB: store.D1, HYPERZOD_COUPONS: mode };
  const call = async (path, input, player = 'joueur', admin = false) => {
    const headers = { 'oai-authenticated-user-id': player };
    if (admin) headers['oai-authenticated-user-email'] = 'admin@test.invalid';
    if (input !== undefined) headers['content-type'] = 'application/json';
    const response = await rewardsAPI(new Request(`https://jeu.test${path}`, {
      method: input === undefined ? 'GET' : 'POST', headers, body: input === undefined ? undefined : JSON.stringify(input),
    }), env, hz.fetchImpl);
    return { status: response.status, data: await response.json() };
  };
  const earn = (player, credits) => {
    for (let i = 0; i < credits / 200; i += 1) {
      store.db.prepare('INSERT INTO reward_earnings (player, day, round_id, seq, credits) VALUES (?, ?, ?, ?, 200)').run(player, '2026-12-21', `r-${player}-${Math.floor(i / 12)}-${Date.now()}`, i % 12 + 12 * Math.floor(i / 12));
    }
  };
  return { ...store, hz, call, earn };
}

// Mode « off » : comportement actuel inchangé (code SF-…, mentions visibles).
{
  const t = await setup('off');
  assert.deepEqual((await t.call('/api/rewards/offre')).data, { remises: true, retour: ['commande.speedfood.test', 'www.speedfood.test'] });
  t.earn('joueur', FIRST_CODE_CREDITS);
  const wallet = await t.call('/api/rewards');
  assert.equal(wallet.data.hyperzod, false);
  assert.equal(wallet.data.remises, true);
  assert.equal((await t.call('/api/rewards/coupon', {})).status, 403, 'pas de coupon Hyperzod en mode off');
  const code = await t.call('/api/rewards/code', {});
  assert.match(code.data.code, /^SF-/);
  assert.equal(t.hz.calls.length, 0);
}

// Mode « verification » : mentions masquées aux joueurs, coupons réservés à l'administrateur.
{
  const t = await setup('verification');
  assert.equal((await t.call('/api/rewards/offre')).data.remises, false);
  t.earn('joueur', FIRST_CODE_CREDITS);
  const player = await t.call('/api/rewards');
  assert.equal(player.data.remises, false);
  assert.equal(player.data.hyperzod, false);
  assert.equal((await t.call('/api/rewards/coupon', {})).status, 403);
  assert.equal((await t.call('/api/rewards/code', {})).status, 409, 'pas de code SF pendant la vérification');
  t.earn('andy', FIRST_CODE_CREDITS);
  const admin = await t.call('/api/rewards/coupon', {}, 'andy', true);
  assert.equal(admin.status, 200);
  assert.equal(admin.data.remises, true);
  assert.equal(admin.data.hyperzodCoupons.length, 1);
  assert.equal(t.hz.calls.length, 1);
}

// Mode « actif » : échange vérifié côté serveur, seuils et montants inchangés, un seul débit.
{
  const t = await setup('actif');
  assert.equal((await t.call('/api/rewards/coupon', {})).status, 409, 'solde insuffisant');
  assert.equal(t.hz.calls.length, 0, 'aucun appel Hyperzod sans solde suffisant');
  t.earn('joueur', FIRST_CODE_CREDITS - 200);
  assert.equal((await t.call('/api/rewards/coupon', {})).status, 409, 'seuil de 14 000 crédits respecté');
  t.earn('joueur', 200);
  t.store = t.db.prepare("INSERT INTO reward_codes (code, player) VALUES ('SF-AAAA-BBBB', 'joueur')").run();
  const first = await t.call('/api/rewards/coupon', {});
  assert.equal(first.status, 200);
  const [coupon] = first.data.hyperzodCoupons;
  assert.match(coupon.code, /^TE-[A-Z2-9]{5}-[A-Z2-9]{5}$/);
  assert.equal(coupon.cents, discountCents(FIRST_CODE_CREDITS, true), 'première remise : 1 €');
  assert.equal(coupon.status, 'issued');
  assert.equal(first.data.credits, 0, 'crédits débités');
  assert.equal(first.data.code, null, 'ancienne réservation SF remplacée');
  assert.ok(!JSON.stringify(first.data).includes(SECRET), 'la clé ne sort jamais du serveur');
  const sent = t.hz.calls[0];
  assert.equal(sent.url, 'https://api.hyperzod.com/admin/v1/coupon/create');
  assert.equal(sent.headers['X-API-KEY'], SECRET);
  assert.equal(sent.headers['x-tenant'], 'speedfood.test');
  assert.equal(sent.body.discount_value, 1);
  assert.equal(sent.body.total_apply_limit, 1);
  assert.equal(sent.body.customer_apply_limit, 1);
  assert.equal(sent.body.is_public, 0);
  assert.equal((await t.call('/api/rewards/coupon', {})).status, 409, 'pas de second coupon sans nouveaux crédits');
  t.earn('joueur', FOLLOWING_CODE_CREDITS);
  const second = await t.call('/api/rewards/coupon', {});
  assert.equal(second.data.hyperzodCoupons[0].cents, discountCents(FOLLOWING_CODE_CREDITS, false), 'remises suivantes selon reward-rules');
  assert.equal(second.data.firstCode, false);
}

// Refus définitif de Hyperzod : les crédits reviennent, rien n'est créé.
{
  const t = await setup('actif', [{ status: 422, body: { success: false, message: 'Invalid field' } }]);
  t.earn('joueur', FIRST_CODE_CREDITS);
  const refused = await t.call('/api/rewards/coupon', {});
  assert.equal(refused.status, 502);
  assert.equal(refused.data.credits, FIRST_CODE_CREDITS, 'crédits rendus');
  assert.equal(refused.data.hyperzodCoupons.length, 0);
  assert.equal(t.db.prepare("SELECT status FROM hyperzod_coupons").get().status, 'failed');
}

// Réponse incertaine : crédits réservés, nouvel essai avec le même code, jamais deux coupons.
{
  const t = await setup('actif', ['network', { status: 409, body: { success: false, message: 'Coupon already exists' } }]);
  t.earn('joueur', FIRST_CODE_CREDITS);
  const waiting = await t.call('/api/rewards/coupon', {});
  assert.equal(waiting.status, 202);
  assert.equal(waiting.data.credits, 0, 'crédits réservés pendant l’incertitude');
  assert.equal(waiting.data.hyperzodCoupons[0].status, 'pending');
  const retried = await t.call('/api/rewards/coupon', {});
  assert.equal(retried.status, 200);
  assert.equal(t.hz.calls[0].body.coupon_code, t.hz.calls[1].body.coupon_code, 'même code au nouvel essai');
  assert.equal(retried.data.hyperzodCoupons[0].status, 'issued');
  assert.equal(t.db.prepare('SELECT COUNT(*) AS n FROM hyperzod_coupons').get().n, 1);
}

// Deux demandes simultanées : un seul coupon, un seul débit.
{
  const t = await setup('actif');
  t.earn('joueur', FIRST_CODE_CREDITS);
  const both = await Promise.all([t.call('/api/rewards/coupon', {}), t.call('/api/rewards/coupon', {})]);
  assert.equal(t.db.prepare("SELECT COUNT(*) AS n FROM hyperzod_coupons WHERE status <> 'failed'").get().n, 1);
  assert.ok(both.some(result => result.status === 200));
  assert.equal((await t.call('/api/rewards')).data.credits, 0);
}

// Configuration manquante : aucun appel, rien d'ouvert.
{
  const store = database(); await store.migrate();
  const response = await rewardsAPI(new Request('https://jeu.test/api/rewards/coupon', {
    method: 'POST', headers: { 'oai-authenticated-user-id': 'joueur', 'content-type': 'application/json' }, body: '{}',
  }), { DB: store.D1, HYPERZOD_COUPONS: 'actif' }, () => { throw new Error('ne doit pas appeler Hyperzod'); });
  assert.equal(response.status, 403);
}

// Retour au suivi de commande : seulement en https vers la boutique.
{
  const hosts = hyperzodConfig(baseEnv).storeHosts;
  assert.equal(safeReturnUrl('https://commande.speedfood.test/order/123', hosts), 'https://commande.speedfood.test/order/123');
  assert.equal(safeReturnUrl('http://commande.speedfood.test/order/123', hosts), null);
  assert.equal(safeReturnUrl('https://pirate.test/commande.speedfood.test', hosts), null);
  assert.equal(safeReturnUrl('javascript:alert(1)', hosts), null);
  assert.equal(couponPayload({ code: 'TE-AAAAA-BBBBB', cents: 105, startsAt: Date.UTC(2026, 11, 21), expiresAt: Date.UTC(2027, 0, 20) }).end_date, '2027-01-20');
}

console.log('OK · Hyperzod : modes off/vérification/actif, seuils inchangés, débit unique côté serveur, échec = crédits rendus, nouvel essai sans doublon, demandes simultanées, clé jamais exposée, retour sûr');
