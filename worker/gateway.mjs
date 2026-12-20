// Passerelle d'identité pour un hébergement hors ChatGPT Sites (par exemple Cloudflare Workers + D1).
// Le jeu (worker/app.mjs) lit l'identité dans les en-têtes oai-authenticated-user-id / -email.
// Ici, ces en-têtes sont TOUJOURS retirés de la requête du visiteur, puis remis uniquement
// à partir d'une identité vérifiée côté serveur. Une valeur envoyée par le navigateur n'est jamais crue.
//
// `authenticate(request, env)` est à fournir selon le mode de connexion choisi
// (lien par e-mail, Google, compte client Speed Food…). Elle renvoie { id, email } ou null.
// Tant qu'aucun mode n'est branché, les joueurs ne sont pas connectés : le jeu reste
// jouable sans crédits (« Jouer sans crédits de remise »), comme pour un visiteur non connecté.

const identityHeaders = ['oai-authenticated-user-id', 'oai-authenticated-user-email'];

export function withVerifiedIdentity(app, authenticate = async () => null) {
  return {
    async fetch(request, env, context) {
      const headers = new Headers(request.headers);
      for (const name of identityHeaders) headers.delete(name);
      let identity = null;
      try { identity = await authenticate(request, env); } catch { identity = null; }
      const id = typeof identity?.id === 'string' ? identity.id.trim() : '';
      if (id && id.length <= 200) {
        headers.set('oai-authenticated-user-id', id);
        const email = typeof identity.email === 'string' ? identity.email.trim().toLowerCase() : '';
        if (email && email.length <= 320) headers.set('oai-authenticated-user-email', email);
      }
      return app.fetch(new Request(request, { headers }), env, context);
    },
  };
}
