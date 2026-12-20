import { communityAPI } from './community.mjs';
import { rewardsAPI } from './rewards.mjs';
import { statsAPI } from './stats.mjs';

const assetTypes = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.webp': 'image/webp',
};

export function createApp(assets) {
  return {
    async fetch(request, env) {
      const path = new URL(request.url).pathname;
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
      const body = request.method === 'HEAD' ? null :
        typeof asset === 'string' ? asset : Uint8Array.from(atob(asset.base64), char => char.charCodeAt(0));
      return new Response(body, {
        headers: {
          'Content-Type': contentType,
          'Cache-Control': 'no-cache',
          'X-Content-Type-Options': 'nosniff',
        },
      });
    },
  };
}
