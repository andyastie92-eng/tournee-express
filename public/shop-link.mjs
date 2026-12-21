// Lien avec la boutique Speed Food (Hyperzod) :
// - bandeau « Revenir à mon suivi de commande » quand le jeu est ouvert depuis le suivi ;
// - mentions des remises affichées seulement quand le serveur les autorise.
const RETURN_KEY = 'tournee-express-retour';
const MENTIONS_KEY = 'tournee-express-remises';

export function remisesVisible() {
  return !document.body.classList.contains('remises-masquees');
}

let decidedByWallet = false;
// Le solde du joueur connecté fait foi (un administrateur voit les remises pendant la vérification).
export function applyRemises(visible, fromWallet = false) {
  if (fromWallet) decidedByWallet = true;
  else if (decidedByWallet) return;
  document.body.classList.toggle('remises-masquees', !visible);
  try { localStorage.setItem(MENTIONS_KEY, visible ? '1' : '0'); } catch {}
}

function safeReturn(value, hosts) {
  try {
    const url = new URL(String(value));
    return url.protocol === 'https:' && hosts.includes(url.hostname.toLowerCase()) ? url.href : null;
  } catch {
    return null;
  }
}

export async function initShopLink() {
  // Dernier réglage connu, appliqué tout de suite pour éviter un affichage bref de mentions masquées.
  try { if (localStorage.getItem(MENTIONS_KEY) === '0') applyRemises(false); } catch {}
  const params = new URLSearchParams(location.search);
  let candidate = params.get('retour');
  if (candidate) {
    params.delete('retour');
    params.delete('depuis');
    const query = params.toString();
    try { history.replaceState(history.state, '', `${location.pathname}${query ? `?${query}` : ''}${location.hash}`); } catch {}
  } else {
    try { candidate = sessionStorage.getItem(RETURN_KEY); } catch {}
  }
  let offer;
  try {
    const response = await fetch('/api/rewards/offre', { signal: AbortSignal.timeout(5500) });
    offer = response.ok ? await response.json() : null;
  } catch {
    offer = null;
  }
  if (!offer) return;
  if (typeof offer.remises === 'boolean') applyRemises(offer.remises);
  const target = candidate ? safeReturn(candidate, Array.isArray(offer.retour) ? offer.retour : []) : null;
  if (!target) return;
  try { sessionStorage.setItem(RETURN_KEY, target); } catch {}
  const link = document.getElementById('order-return');
  link.href = target;
  link.hidden = false;
  document.body.classList.add('has-order-return');
}
