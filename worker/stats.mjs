import { customerReview } from '../public/progression.mjs';
import { ROUND_TIME, verifyDeliveries } from '../public/round.mjs';

const metrics = {
  deliveries: 'deliveries',
  coins: 'coins',
  ratio: 'ratio',
  positive: 'positive',
};

function json(data, status = 200) {
  return Response.json(data, { status, headers: { 'Cache-Control': 'no-store' } });
}

export function writeDeliveryStats(db, round, verified, offset, trace = null) {
  const rows = verified.slice(offset).map(({ points, review }) => ({
    points,
    review: customerReview({ id: review }, round.courier).id,
  }));
  return db.prepare(`
    INSERT OR IGNORE INTO stats_deliveries (round_id, seq, player, points, review)
    SELECT ?, CAST(key AS INTEGER) + ?, ?, value ->> '$.points', value ->> '$.review'
    FROM json_each(?)
    WHERE ? IS NULL OR EXISTS (SELECT 1 FROM reward_rounds WHERE id = ? AND trace = ?)
  `).bind(round.id, offset, round.player, JSON.stringify(rows), trace, round.id, trace);
}

export async function recoverDeliveryStats(db, player) {
  const result = await db.prepare(`
    SELECT json_group_array(json_object(
      'id', id, 'player', player, 'seed', seed, 'total', total, 'remaining', remaining,
      'speed', speed, 'trace', trace
    )) AS rounds
    FROM (
      SELECT * FROM reward_rounds
      WHERE player = ? AND stats_backfilled = 0 AND trace <> '[]'
      ORDER BY started_at LIMIT 16
    )
  `).bind(player).first();
  const rounds = JSON.parse(result.rounds);
  if (!rounds.length) return;
  await db.batch(rounds.flatMap(round => {
    const verified = verifyDeliveries(round, JSON.parse(round.trace), ROUND_TIME);
    const mark = db.prepare('UPDATE reward_rounds SET stats_backfilled = 1 WHERE id = ?').bind(round.id);
    return verified ? [writeDeliveryStats(db, round, verified, 0), mark] : [mark];
  }));
}

async function readStats(db, player, metric) {
  const result = await db.prepare(`
    WITH players AS (
      SELECT player, nickname FROM stats_profiles
      UNION ALL
      SELECT ?, NULL WHERE NOT EXISTS (SELECT 1 FROM stats_profiles WHERE player = ?)
    ), deliveries AS (
      SELECT d.player, d.points, d.review
      FROM players p JOIN stats_deliveries d ON d.player = p.player
      UNION ALL
      SELECT e.player, NULL, CASE
        WHEN e.credits IN (200, 500) THEN 'happy'
        WHEN e.credits IN (100, 250) THEN 'neutral'
        ELSE 'angry'
      END
      FROM players p JOIN reward_earnings e ON e.player = p.player
      WHERE NOT EXISTS (
        SELECT 1 FROM stats_deliveries d WHERE d.round_id = e.round_id AND d.seq = e.seq
      )
    ), totals AS (
      SELECT p.player, p.nickname, COUNT(d.player) AS deliveries, SUM(d.points) AS coins,
        COUNT(d.points) AS scored,
        ROUND(AVG(d.points), 2) AS ratio,
        SUM(CASE WHEN d.review = 'happy' THEN 1 ELSE 0 END) AS positive,
        SUM(CASE WHEN d.review = 'neutral' THEN 1 ELSE 0 END) AS neutral,
        SUM(CASE WHEN d.review = 'angry' THEN 1 ELSE 0 END) AS negative
      FROM players p LEFT JOIN deliveries d ON d.player = p.player
      GROUP BY p.player
    ), ranked AS (
      SELECT player, nickname, ${metric} AS score,
        DENSE_RANK() OVER (ORDER BY ${metric} DESC) AS rank
      FROM totals WHERE nickname IS NOT NULL AND deliveries > 0 AND ${metric} IS NOT NULL
    )
    SELECT (SELECT json_object(
      'nickname', nickname, 'deliveries', deliveries, 'coins', coins, 'scored', scored,
      'ratio', ratio, 'positive', positive, 'neutral', neutral, 'negative', negative
    ) FROM totals WHERE player = ?) AS personal,
    (SELECT json_group_array(json_object('nickname', nickname, 'score', score, 'rank', rank, 'mine', player = ?))
      FROM (
        SELECT * FROM ranked ORDER BY rank, nickname
        LIMIT 10
      )) AS leaders,
    (SELECT json_object('nickname', nickname, 'score', score, 'rank', rank, 'mine', 1)
      FROM ranked WHERE player = ?) AS my_rank
  `).bind(player, player, player, player, player).first();
  return {
    personal: JSON.parse(result.personal),
    leaders: JSON.parse(result.leaders),
    myRank: JSON.parse(result.my_rank),
  };
}

export async function statsAPI(request, env) {
  const player = request.headers.get('oai-authenticated-user-id');
  if (!player) return json({ message: 'Connecte-toi pour ouvrir tes statistiques.' }, 401);
  const db = env.DB;
  if (!db) return json({ message: 'Statistiques momentanément indisponibles.' }, 503);
  const url = new URL(request.url);
  if (request.method === 'GET') {
    await recoverDeliveryStats(db, player);
    if (url.pathname === '/api/stats/coins') {
      const { coins } = await db.prepare('SELECT SUM(points) AS coins FROM stats_deliveries WHERE player = ?')
        .bind(player).first();
      return json({ coins: coins ?? 0 });
    }
    const sort = url.searchParams.get('sort');
    const metric = Object.hasOwn(metrics, sort) ? metrics[sort] : metrics.deliveries;
    return json(await readStats(db, player, metric));
  }
  if (request.method !== 'POST' || url.pathname !== '/api/stats') {
    return json({ message: 'Action indisponible.' }, 405);
  }
  if (request.headers.get('sec-fetch-site') === 'cross-site' ||
      !request.headers.get('content-type')?.startsWith('application/json')) {
    return json({ message: 'Requête non autorisée.' }, 403);
  }
  const body = await request.text();
  if (body.length > 512) return json({ message: 'Requête trop longue.' }, 413);
  let input;
  try {
    input = JSON.parse(body);
  } catch {
    return json({ message: 'Requête invalide.' }, 400);
  }
  if (input?.nickname === null) {
    await db.prepare('DELETE FROM stats_profiles WHERE player = ?').bind(player).run();
    return json({ nickname: null });
  }
  const nickname = typeof input?.nickname === 'string'
    ? input.nickname.normalize('NFKC').trim().replace(/ +/g, ' ') : '';
  if (!/^[\p{L}\p{N}][\p{L}\p{M}\p{N} -]{1,18}[\p{L}\p{M}\p{N}]$/u.test(nickname)) {
    return json({ message: 'Choisis 3 à 20 caractères avec des lettres, des chiffres, des espaces ou des tirets.' }, 400);
  }
  const result = await db.prepare(`
    INSERT INTO stats_profiles (player, nickname, nickname_key)
    SELECT ?, ?, ? WHERE NOT EXISTS (
      SELECT 1 FROM stats_profiles WHERE nickname_key = ? AND player <> ?
    )
    ON CONFLICT (player) DO UPDATE SET nickname = excluded.nickname, nickname_key = excluded.nickname_key
  `).bind(player, nickname, nickname.toLowerCase(), nickname.toLowerCase(), player).run();
  return result.meta.changes ? json({ nickname }) : json({ message: 'Ce pseudo est déjà utilisé.' }, 409);
}
