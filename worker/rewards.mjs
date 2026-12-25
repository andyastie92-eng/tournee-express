import { CREDITS_BY_REVIEW, FIRST_CODE_CREDITS, FOLLOWING_CODE_CREDITS, FIRST_CODE_MIN_CENTS, CREDITS_PER_STEP, CENTS_PER_STEP, INVITE_BONUS_CREDITS, codeCreditGoal, discountCents } from '../public/reward-rules.mjs';
import { DAILY_ORDER_LIMIT, RESTAURANT_MILESTONES, couriers, courierUnlocked, parisDay } from '../public/progression.mjs';
import { MAP_VERSION } from '../public/map.mjs';
import { COUNTER_SEED_PREFIX, EXPANDED_LOCAL_SEED_PREFIX, GUIDED_EXPANDED_LOCAL_SEED_PREFIX, LOCAL_SEED_PREFIX, GUIDED_LOCAL_SEED_PREFIX, GROUPED_SEED_PREFIX, GUIDED_GROUPED_SEED_PREFIX, GUIDED_SEED_PREFIX, REGULARS_SEED_PREFIX, REGULARS_V1_SEED_PREFIX, ROUTE_SEED_PREFIX, RUSH_SEED_PREFIX, RUSH_ORDER_COUNT, EXPRESS_ORDER_COUNT, expressChallenge, verifyDeliveries, withLongerDeadlines, withMatchingMeals } from '../public/round.mjs';
import { writeDeliveryStats } from './stats.mjs';
import { hyperzodConfig, couponAccess, createCouponCode, createHyperzodCoupon } from './hyperzod.mjs';

const DAY_MS = 86_400_000;
const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

function json(data, status = 200) {
  return Response.json(data, { status, headers: { 'Cache-Control': 'no-store' } });
}

function availableInviteFor(player) {
  return `(EXISTS (SELECT 1 FROM reward_invites WHERE player = ${player} AND credited_at IS NOT NULL)
    AND NOT EXISTS (SELECT 1 FROM reward_codes AS consumed WHERE consumed.player = ${player} AND through_invite = 1)
    AND NOT EXISTS (SELECT 1 FROM hyperzod_coupons AS exchanged WHERE exchanged.player = ${player} AND exchanged.through_invite = 1 AND exchanged.status <> 'failed'))`;
}

// Dernière gain déjà dépensé : par un code SF validé ou par un coupon Hyperzod réservé ou créé.
function spentThroughFor(player) {
  return `MAX(COALESCE((SELECT MAX(through_earning) FROM reward_codes AS spent WHERE spent.player = ${player}), 0),
    COALESCE((SELECT MAX(through_earning) FROM hyperzod_coupons AS exchanged WHERE exchanged.player = ${player} AND exchanged.status <> 'failed'), 0))`;
}

function balanceFor(player) {
  return `((SELECT COALESCE(SUM(credits), 0) FROM reward_earnings
    WHERE player = ${player} AND id > ${spentThroughFor(player)}) + CASE WHEN ${availableInviteFor(player)} THEN ${INVITE_BONUS_CREDITS} ELSE 0 END)`;
}

function earnedCreditsFor(player) {
  return `(SELECT COALESCE(SUM(credits), 0) FROM reward_earnings WHERE player = ${player})`;
}

function firstCodeFor(player) {
  return `(NOT EXISTS (SELECT 1 FROM reward_codes AS used WHERE used.player = ${player} AND used.redeemed_at IS NOT NULL)
    AND NOT EXISTS (SELECT 1 FROM hyperzod_coupons AS exchanged WHERE exchanged.player = ${player} AND exchanged.status <> 'failed'))`;
}

function codeCentsFor(player) {
  const balance = balanceFor(player);
  const standard = `(${balance} / ${CREDITS_PER_STEP}) * ${CENTS_PER_STEP}`;
  const firstMinimum = `CASE WHEN ${firstCodeFor(player)} AND ${balance} >= ${FIRST_CODE_CREDITS} THEN ${FIRST_CODE_MIN_CENTS} ELSE 0 END`;
  return `MAX(${standard}, ${firstMinimum})`;
}

async function wallet(db, player, admin, now = Date.now()) {
  const row = await db.prepare(`
    WITH current_player(id) AS (VALUES (?))
    SELECT ${balanceFor('p.id')} AS credits, ${earnedCreditsFor('p.id')} AS earned_credits, ${firstCodeFor('p.id')} AS first_code,
      (SELECT code FROM reward_codes WHERE player = p.id AND redeemed_at IS NULL) AS code,
      (SELECT first_day FROM player_journals WHERE player = p.id) AS first_day,
      (SELECT token FROM reward_invites WHERE player = p.id) AS invite,
      EXISTS (SELECT 1 FROM reward_invites WHERE player = p.id AND credited_at IS NOT NULL) AS invite_credited
    FROM current_player p
  `).bind(player).first();
  const today = parisDay(new Date(now));
  const storyDays = Math.max(1, 1 + (Date.parse(today) - Date.parse(row.first_day ?? today)) / DAY_MS);
  const firstCode = Boolean(row.first_code);
  const coupons = await db.prepare(`
    SELECT json_group_array(json_object('code', code, 'cents', cents, 'expiresAt', expires_at, 'status', status)) AS list FROM (
      SELECT code, cents, expires_at, status FROM hyperzod_coupons
      WHERE player = ? AND status <> 'failed' AND expires_at > ? ORDER BY created_at DESC LIMIT 5
    )
  `).bind(player, now).first();
  const identity = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(player));
  const accountKey = [...new Uint8Array(identity)].map(value => value.toString(16).padStart(2, '0')).join('');
  return {
    accountKey,
    credits: row.credits, earnedCredits: row.earned_credits, cents: discountCents(row.credits, firstCode), code: row.code, admin, firstCode,
    storyDays, invite: row.invite, inviteCredited: Boolean(row.invite_credited),
    hyperzodCoupons: JSON.parse(coupons?.list ?? '[]'),
  };
}

async function welcome(db, player, input, admin, now) {
  const token = typeof input.invite === 'string' && /^[a-f0-9]{32}$/.test(input.invite) ? input.invite : null;
  await db.prepare(`
    INSERT OR IGNORE INTO player_journals (player, first_day, invited_by)
    VALUES (?, ?, (
      SELECT player FROM reward_invites WHERE token = ? AND player <> ? AND credited_at IS NULL
        AND NOT EXISTS (SELECT 1 FROM reward_rounds WHERE player = ?)
        AND NOT EXISTS (SELECT 1 FROM reward_earnings WHERE player = ?)
    ))
  `).bind(player, parisDay(new Date(now)), token, player, player, player).run();
  return json(await wallet(db, player, admin, now));
}

async function createInvite(db, player, admin, now) {
  const token = crypto.randomUUID().replaceAll('-', '');
  await db.prepare('INSERT INTO reward_invites (player, token) VALUES (?, ?) ON CONFLICT(player) DO NOTHING')
    .bind(player, token).run();
  return json(await wallet(db, player, admin, now));
}

async function deliveryReceipt(db, player, admin, roundId, count, statsOnly) {
  if (statsOnly) return json({ statistics: true, delivered: count });
  const [account, row] = await Promise.all([
    wallet(db, player, admin),
    db.prepare(`SELECT json_group_object(seq, credits) AS entries
      FROM reward_earnings WHERE player = ? AND round_id = ?`).bind(player, roundId).first(),
  ]);
  const entries = JSON.parse(row.entries);
  return json({ ...account, deliveryCredits: Array.from({ length: count }, (_, i) => entries[i] ?? null) });
}

async function beginRound(db, player, input, now) {
  const { mode, total, remaining, courier } = input;
  if (mode === 'rush' || mode === 'express') {
    const day = mode === 'rush' && /^\d{4}-\d{2}-\d{2}$/.test(input.challengeDay) &&
      Number.isFinite(Date.parse(input.challengeDay)) ? input.challengeDay : parisDay(new Date(now));
    const seed = mode === 'rush' ? withMatchingMeals(RUSH_SEED_PREFIX + day) : expressChallenge(day).seed;
    const count = mode === 'rush' ? RUSH_ORDER_COUNT : EXPRESS_ORDER_COUNT;
    return createRound(db, player, now, crypto.randomUUID(), mode, seed, 0, count, couriers[0], day);
  }
  if (!['free', 'daily'].includes(mode) || !Number.isSafeInteger(total) || total < 0 ||
    !Number.isInteger(remaining) || remaining < 1 || remaining > DAILY_ORDER_LIMIT) {
    return json({ message: 'Tournée invalide.' }, 400);
  }
  const driver = couriers.find(item => item.id === courier);
  const earned = driver?.unlockCredits ? await db.prepare(`
    SELECT ${earnedCreditsFor('p.id')} AS credits FROM (SELECT ? AS id) p
  `).bind(player).first() : null;
  if (!driver || !courierUnlocked(driver, total, earned?.credits)) {
    return json({ message: 'Livreur indisponible.' }, 400);
  }

  const id = crypto.randomUUID();
  const expanded = input.mapVersion === MAP_VERSION;
  const baseSeed = mode === 'daily' ? `speed-food:${parisDay(new Date(now))}` : id;
  const expandedRoster = input.regulars === 3;
  const modern = input.regulars === 2 || expandedRoster;
  const guided = mode === 'free' && modern && input.guided === true;
  const grouped = modern && input.grouped === true;
  const local = grouped && input.local === true;
  let prefix = input.regulars === true ? REGULARS_V1_SEED_PREFIX : ROUTE_SEED_PREFIX;
  if (modern) prefix = guided ? GUIDED_SEED_PREFIX : REGULARS_SEED_PREFIX;
  if (grouped) prefix = guided ? GUIDED_GROUPED_SEED_PREFIX : GROUPED_SEED_PREFIX;
  if (local) prefix = guided ? GUIDED_LOCAL_SEED_PREFIX : LOCAL_SEED_PREFIX;
  if (local && expandedRoster) prefix = guided ? GUIDED_EXPANDED_LOCAL_SEED_PREFIX : EXPANDED_LOCAL_SEED_PREFIX;
  if (local && expandedRoster && !guided && mode === 'free' && input.counter === true) prefix = COUNTER_SEED_PREFIX;
  let seed = expanded ? prefix + baseSeed : baseSeed;
  if (expanded && grouped && input.matchingMeals === true) seed = withMatchingMeals(seed);
  const roundSeed = expanded && input.longerDeadlines === true ? withLongerDeadlines(seed) : seed;
  const topMilestone = expanded ? RESTAURANT_MILESTONES.at(-1) : 42;
  return createRound(db, player, now, id, mode, roundSeed, Math.min(total, topMilestone), remaining, driver);
}

async function createRound(db, player, now, id, mode, seed, total, remaining, driver, day) {
  const results = await db.batch([
    db.prepare(`DELETE FROM reward_rounds WHERE player = ? AND started_at < ?
      AND (stats_backfilled = 1 OR trace = '[]')`).bind(player, now - DAY_MS),
    db.prepare(`
      INSERT INTO reward_rounds (id, player, started_at, seed, total, remaining, speed, mode, courier, stats_backfilled)
      SELECT ?, ?, ?, ?, ?, ?, ?, ?, ?, 1
      WHERE NOT EXISTS (SELECT 1 FROM reward_rounds WHERE player = ? AND started_at > ?)
    `).bind(id, player, now, seed, total, remaining, driver.speed, mode, driver.id, player, now - 1000),
  ]);
  if (!results[1].meta.changes) return json({ message: 'Relance la tournée dans un instant.' }, 429);
  return json({ id, seed, day });
}

async function saveDeliveries(db, player, input, admin, now) {
  const { roundId, deliveries } = input;
  if (typeof roundId !== 'string' || roundId.length !== 36 || !Array.isArray(deliveries) ||
    deliveries.length < 1 || deliveries.length > DAILY_ORDER_LIMIT ||
    deliveries.some(event => !event || !Number.isInteger(event.slot) || !Number.isInteger(event.at) ||
      (event.carry !== undefined && !Number.isInteger(event.carry)) ||
      (event.leave !== undefined && !Number.isInteger(event.leave)) ||
      (event.detour !== undefined && event.detour !== true))) {
    return json({ message: 'Livraison invalide.' }, 400);
  }

  const round = await db.prepare('SELECT * FROM reward_rounds WHERE id = ? AND player = ? AND started_at >= ?')
    .bind(roundId, player, now - DAY_MS).first();
  if (!round) return json({ message: 'Cette tournée a expiré.' }, 410);
  const statsOnly = round.mode === 'rush' || round.mode === 'express';

  const trace = deliveries.map(({ slot, at, carry, detour, leave }) => ({ slot, at, carry, detour, leave }));
  const previous = JSON.parse(round.trace);
  for (let i = 0; i < Math.min(previous.length, trace.length); i += 1) {
    if (previous[i].slot !== trace[i].slot || previous[i].at !== trace[i].at || previous[i].carry !== trace[i].carry ||
      previous[i].detour !== trace[i].detour || previous[i].leave !== trace[i].leave) {
      return json({ message: 'Cette livraison a déjà été enregistrée avec un autre trajet.' }, 409);
    }
  }
  if (trace.length <= previous.length) return deliveryReceipt(db, player, admin, roundId, trace.length, statsOnly);

  const verified = verifyDeliveries(round, trace, now - round.started_at + 150);
  if (!verified) return json({ message: 'Livraison non validée.' }, 400);
  const newTrace = JSON.stringify(trace);
  const day = parisDay(new Date(round.started_at));
  const writes = statsOnly ? [] : verified.slice(previous.length).map(({ review }, index) => db.prepare(`
    INSERT OR IGNORE INTO reward_earnings (player, day, round_id, seq, credits)
    SELECT ?, ?, ?, ?, ?
    WHERE (SELECT trace FROM reward_rounds WHERE id = ?) = ?
      AND (SELECT COUNT(*) FROM reward_earnings WHERE player = ? AND day = ?) < ?
  `).bind(player, day, roundId, previous.length + index, CREDITS_BY_REVIEW[review],
    roundId, newTrace, player, day, DAILY_ORDER_LIMIT));

  if (!statsOnly) {
    writes.push(db.prepare(`
      UPDATE reward_invites SET guest = ?, credited_at = ?
      WHERE player = (SELECT invited_by FROM player_journals WHERE player = ?)
        AND credited_at IS NULL
        AND EXISTS (SELECT 1 FROM reward_earnings WHERE player = ? AND round_id = ? AND credits > 0)
    `).bind(player, now, player, player, roundId));
  }
  const [update] = await db.batch([
    db.prepare('UPDATE reward_rounds SET trace = ? WHERE id = ? AND trace = ?')
      .bind(newTrace, roundId, round.trace),
    writeDeliveryStats(db, round, verified, previous.length, newTrace),
    ...writes,
  ]);
  if (!update.meta.changes) return json({ message: 'Les crédits sont en cours de synchronisation.' }, 409);
  return deliveryReceipt(db, player, admin, roundId, trace.length, statsOnly);
}

function createCode() {
  const bytes = crypto.getRandomValues(new Uint8Array(8));
  const value = Array.from(bytes, byte => CODE_ALPHABET[byte & 31]).join('');
  return `SF-${value.slice(0, 4)}-${value.slice(4)}`;
}

async function claimCode(db, player, admin) {
  const minimum = `CASE WHEN ${firstCodeFor('p.id')} THEN ${FIRST_CODE_CREDITS} ELSE ${FOLLOWING_CODE_CREDITS} END`;
  for (let tries = 0; tries < 3; tries += 1) {
    await db.prepare(`
      INSERT OR IGNORE INTO reward_codes (code, player)
      SELECT ?, p.id FROM (SELECT ? AS id) p WHERE ${balanceFor('p.id')} >= ${minimum}
    `).bind(createCode(), player).run();
    const current = await wallet(db, player, admin);
    if (current.code) return json(current);
    const goal = codeCreditGoal(current.firstCode);
    if (current.credits < goal) {
      return json({ message: `Il faut ${new Intl.NumberFormat('fr-FR').format(goal)} crédits pour débloquer ton code.` }, 409);
    }
  }
  return json({ message: 'Code indisponible. Réessaie dans un instant.' }, 503);
}

async function redeemCode(db, input, now) {
  const code = typeof input.code === 'string' ? input.code.trim().toUpperCase() : '';
  if (!/^SF-[A-Z2-9]{4}-[A-Z2-9]{4}$/.test(code)) {
    return json({ message: 'Saisis un code au format SF-XXXX-XXXX.' }, 400);
  }
  const cents = codeCentsFor('reward_codes.player');
  const found = await db.prepare(`SELECT code, redeemed_at, cents, ${cents} AS current_cents FROM reward_codes WHERE code = ?`)
    .bind(code).first();
  if (!found) return json({ message: 'Ce code est introuvable.' }, 404);
  if (found.redeemed_at !== null) return json({ message: 'Ce code a déjà été utilisé.' }, 409);
  if (input.confirm !== true) return json({ code, cents: found.current_cents });
  if (input.cents !== found.current_cents) {
    return json({ message: 'Le montant a changé. Vérifie le code de nouveau.' }, 409);
  }

  const used = await db.prepare(`
    UPDATE reward_codes
    SET redeemed_at = ?, cents = ${cents},
        through_invite = ${availableInviteFor('reward_codes.player')},
        through_earning = (SELECT MAX(id) FROM reward_earnings WHERE player = reward_codes.player)
    WHERE code = ? AND redeemed_at IS NULL AND ${cents} = ?
    RETURNING code, cents
  `).bind(now, code, input.cents).first();
  if (!used) return json({ message: 'Le code a déjà été utilisé ou son montant a changé.' }, 409);
  return json(used);
}

async function issuePending(db, config, pending, now, fetchImpl) {
  const result = await createHyperzodCoupon(config, { code: pending.code, cents: pending.cents, startsAt: pending.created_at, expiresAt: pending.expires_at }, fetchImpl);
  if (result.outcome === 'issued') {
    await db.prepare(`UPDATE hyperzod_coupons SET status = 'issued', issued_at = ?, hyperzod_id = ?, failure = NULL WHERE code = ? AND status = 'pending'`)
      .bind(now, result.id, pending.code).run();
  } else if (result.outcome === 'failed') {
    await db.prepare(`UPDATE hyperzod_coupons SET status = 'failed', failure = ? WHERE code = ? AND status = 'pending'`)
      .bind(result.reason, pending.code).run();
  } else {
    await db.prepare(`UPDATE hyperzod_coupons SET failure = ? WHERE code = ? AND status = 'pending'`).bind(result.reason, pending.code).run();
  }
  return result.outcome;
}

// Échange des crédits contre un coupon Hyperzod à usage unique. Le solde et les seuils sont vérifiés en base,
// dans la même requête qui réserve les crédits : deux demandes simultanées ne peuvent pas dépenser deux fois.
async function claimHyperzodCoupon(db, config, player, admin, now, fetchImpl) {
  let pending = await db.prepare(`SELECT code, cents, created_at, expires_at FROM hyperzod_coupons WHERE player = ? AND status = 'pending'`)
    .bind(player).first();
  if (!pending) {
    const minimum = `CASE WHEN ${firstCodeFor('p.id')} THEN ${FIRST_CODE_CREDITS} ELSE ${FOLLOWING_CODE_CREDITS} END`;
    const code = createCouponCode();
    await db.prepare(`
      INSERT OR IGNORE INTO hyperzod_coupons (code, player, cents, through_earning, through_invite, status, created_at, expires_at)
      SELECT ?, p.id, ${codeCentsFor('p.id')}, COALESCE((SELECT MAX(id) FROM reward_earnings WHERE player = p.id), 0),
        CASE WHEN ${availableInviteFor('p.id')} THEN 1 ELSE 0 END, 'pending', ?, ?
      FROM (SELECT ? AS id) p
      WHERE ${balanceFor('p.id')} >= ${minimum} AND ${codeCentsFor('p.id')} > 0
    `).bind(code, now, now + config.days * DAY_MS, player).run();
    pending = await db.prepare(`SELECT code, cents, created_at, expires_at FROM hyperzod_coupons WHERE player = ? AND status = 'pending'`)
      .bind(player).first();
    if (!pending) {
      const current = await wallet(db, player, admin, now);
      const goal = codeCreditGoal(current.firstCode);
      return json({ message: `Il faut ${new Intl.NumberFormat('fr-FR').format(goal)} crédits pour obtenir un code de remise.` }, 409);
    }
    // L'ancien code SF-… n'avait encore rien débité : il est remplacé par le coupon Hyperzod.
    await db.prepare('DELETE FROM reward_codes WHERE player = ? AND redeemed_at IS NULL').bind(player).run();
  }
  const outcome = await issuePending(db, config, pending, now, fetchImpl);
  const current = await wallet(db, player, admin, now);
  if (outcome === 'failed') return json({ ...current, message: 'Le code n’a pas pu être créé. Tes crédits sont intacts, réessaie plus tard.' }, 502);
  if (outcome === 'retry') return json({ ...current, message: 'Ton code est en préparation. Tes crédits sont réservés ; réessaie dans un instant.' }, 202);
  return json(current);
}

export async function rewardsAPI(request, env, fetchImpl = fetch) {
  const config = hyperzodConfig(env);
  if (new URL(request.url).pathname === '/api/rewards/offre' && request.method === 'GET') {
    const anonymous = couponAccess(config, false);
    const response = json({ remises: anonymous.mentions, retour: config.storeHosts });
    // Le bouton du suivi de commande (sur la boutique) peut lire cette réponse ; aucune donnée de joueur n'y figure.
    const origin = request.headers.get('origin');
    try {
      if (origin && config.storeHosts.includes(new URL(origin).hostname.toLowerCase()) && new URL(origin).protocol === 'https:') {
        response.headers.set('Access-Control-Allow-Origin', origin);
        response.headers.set('Vary', 'Origin');
      }
    } catch {}
    return response;
  }
  const player = request.headers.get('oai-authenticated-user-id');
  if (!player) return json({ message: 'Connecte-toi pour gagner des crédits remise.' }, 401);
  const email = request.headers.get('oai-authenticated-user-email')?.trim().toLowerCase();
  const admin = Boolean(email && email === env.SPEED_FOOD_ADMIN_EMAIL?.trim().toLowerCase());
  if (!env.DB) return json({ message: 'Les crédits remise sont momentanément indisponibles.' }, 503);

  const path = new URL(request.url).pathname;
  const db = env.DB;
  const access = couponAccess(config, admin);
  const withAccess = async response => {
    if (!response.headers.get('content-type')?.includes('application/json')) return response;
    const data = await response.clone().json().catch(() => null);
    if (!data || typeof data !== 'object' || !('credits' in data)) return response;
    return json({ ...data, remises: access.mentions, hyperzod: access.coupons, couponDays: config.days }, response.status);
  };
  if (path === '/api/rewards' && request.method === 'GET') {
    if (access.coupons) {
      const stale = await db.prepare(`SELECT code, cents, created_at, expires_at FROM hyperzod_coupons WHERE player = ? AND status = 'pending' AND created_at < ?`)
        .bind(player, Date.now() - 15_000).first();
      if (stale) await issuePending(db, config, stale, Date.now(), fetchImpl);
    }
    return withAccess(json(await wallet(db, player, admin)));
  }
  if (request.method !== 'POST') return json({ message: 'Action indisponible.' }, 405);
  if (request.headers.get('sec-fetch-site') === 'cross-site' ||
      !request.headers.get('content-type')?.startsWith('application/json')) {
    return json({ message: 'Requête non autorisée.' }, 403);
  }
  const body = await request.text();
  if (body.length > 4096) return json({ message: 'Requête trop longue.' }, 413);
  let input;
  try {
    input = JSON.parse(body);
  } catch {
    return json({ message: 'Requête invalide.' }, 400);
  }
  if (!input || typeof input !== 'object' || Array.isArray(input)) return json({ message: 'Requête invalide.' }, 400);

  const now = Date.now();
  if (path === '/api/rewards/welcome') return withAccess(await welcome(db, player, input, admin, now));
  if (path === '/api/rewards/invite') return withAccess(await createInvite(db, player, admin, now));
  if (path === '/api/rewards/round') return withAccess(await beginRound(db, player, input, now));
  if (path === '/api/rewards/deliveries') return withAccess(await saveDeliveries(db, player, input, admin, now));
  if (path === '/api/rewards/coupon') {
    if (!access.coupons) return json({ message: 'L’échange de crédits contre un code de remise n’est pas encore ouvert.' }, 403);
    return withAccess(await claimHyperzodCoupon(db, config, player, admin, now, fetchImpl));
  }
  if (path === '/api/rewards/code') {
    // Avec Hyperzod, les remises passent par un coupon de la boutique ; pendant la vérification, seuls les administrateurs y ont accès.
    if (access.coupons || !access.mentions) return json({ message: 'Les remises passent désormais par un code de la boutique Speed Food.' }, 409);
    return withAccess(await claimCode(db, player, admin));
  }
  if (path === '/api/rewards/redeem' && admin) return redeemCode(db, input, now);
  return json({ message: 'Action indisponible.' }, 403);
}
