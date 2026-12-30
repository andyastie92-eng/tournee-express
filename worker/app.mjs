import { communityAPI } from './community.mjs';
import { rewardsAPI } from './rewards.mjs';
import { statsAPI } from './stats.mjs';

const assetTypes = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.webp': 'image/webp',
};

// Validateur de chaque fichier servi (empreinte SHA-256 du contenu), calculé une fois.
// Le navigateur revalide (Cache-Control: no-cache) et reçoit un 304 sans corps si rien n'a changé.
// Adresse à empreinte (game.mjs?v=<12 premiers caractères de l'empreinte>, écrite dans index.html par
// scripts/module-graph.mjs) : le contenu ne peut plus changer sous cette adresse, le navigateur le garde
// un an sans redemander. Une empreinte périmée ou inventée reste en revalidation, jamais figée.
export const IMMUTABLE = 'public, max-age=31536000, immutable';
export const versionMatches = (url, etag) => url.searchParams.get('v') === etag.slice(1, 13);
export async function assetTag(bytes) {
  const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes));
  return `"${Array.from(digest.subarray(0, 12), byte => byte.toString(16).padStart(2, '0')).join('')}"`;
}

// Comparaison faible (RFC 9110, 13.1.2) : W/"x" et "x" désignent le même contenu.
export function tagMatches(header, tag) {
  if (!header) return false;
  if (header.trim() === '*') return true;
  const bare = value => value.trim().replace(/^W\//, '');
  return header.split(',').some(value => bare(value) === bare(tag));
}

export function createApp(assets) {
  const served = new Map();
  return {
    async fetch(request, env) {
      const url = new URL(request.url);
      const path = url.pathname;
      if(path==='/api/community'||path.startsWith('/api/community/')){
        try{return await communityAPI(request,env);}catch(error){console.error('Community:',error.message);return Response.json({message:'La communauté est momentanément indisponible.'},{status:503,headers:{'Cache-Control':'no-store'}});}
      }
      if (path === '/api/stats' || path === '/api/stats/coins') {
        try {
          return await statsAPI(request, env);
        } catch (error) {
          console.error('Tournée Express statistics:', error.message);
          return Response.json({ message: 'Statistiques momentanément indisponibles.' },
            { status: 503, headers: { 'Cache-Control': 'no-store' } });
        }
      }
      if (path === '/api/rewards' || path.startsWith('/api/rewards/')) {
        try {
          return await rewardsAPI(request, env);
        } catch (error) {
          console.error('Speed Food rewards:', error.message);
          return Response.json({ message: 'Les crédits remise sont momentanément indisponibles.' },
            { status: 503, headers: { 'Cache-Control': 'no-store' } });
        }
      }
      const asset = assets[path === '/' ? '/index.html' : path];
      if (asset === undefined) return new Response('Page introuvable.', { status: 404 });
      if (!['GET', 'HEAD'].includes(request.method)) return new Response(null, { status: 405 });
      const contentType = assetTypes[path.slice(path.lastIndexOf('.'))] ?? assetTypes['.html'];
      const key = path === '/' ? '/index.html' : path;
      if (!served.has(key)) {
        const bytes = typeof asset === 'string' ? new TextEncoder().encode(asset) :
          Uint8Array.from(atob(asset.base64), char => char.charCodeAt(0));
        served.set(key, assetTag(bytes).then(etag => ({ bytes, etag })));
      }
      const { bytes, etag } = await served.get(key);
      const headers = {
        'Content-Type': contentType,
        'Cache-Control': path !== '/' && path !== '/index.html' && versionMatches(url, etag) ? IMMUTABLE : 'no-cache',
        'ETag': etag,
        'X-Content-Type-Options': 'nosniff',
      };
      if (tagMatches(request.headers.get('If-None-Match'), etag)) {
        delete headers['Content-Type'];
        return new Response(null, { status: 304, headers });
      }
      // Copie pour les images : un même tampon n'est jamais confié à deux réponses.
      const body = request.method === 'HEAD' ? null : typeof asset === 'string' ? asset : bytes.slice();
      return new Response(body, { headers });
    },
  };
}
