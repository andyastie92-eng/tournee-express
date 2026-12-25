import { CREDITS_BY_REVIEW, FIRST_CODE_CREDITS, FOLLOWING_CODE_CREDITS, codeCreditGoal } from './reward-rules.mjs';
import { createPendingStore } from './progress-store.mjs';
import { applyRemises } from './shop-link.mjs';

const $ = id => document.getElementById(id);
const creditFormat = new Intl.NumberFormat('fr-FR');
const euroFormat = new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' });
const pendingStore = createPendingStore(
  { getItem: key => localStorage.getItem(key), setItem: (key, value) => localStorage.setItem(key, value) },
  { getItem: key => sessionStorage.getItem(key), setItem: (key, value) => sessionStorage.setItem(key, value), removeItem: key => sessionStorage.removeItem(key) },
);
let accountKey;
let migratedPending = false;
let wallet = null;
let walletRevision = 0;
let checkedCode = null;
let round = null;
let syncError = false;
let walletStatus = 'Chargement du solde…';
const pending = new Map();
let transfer = Promise.resolve();
let registerRequest;
let registered = false;
let retryTimer, retryAttempts = 0;
let onWallet = () => {};
let inviteMessage;
const shareText = 'Viens livrer avec moi sur Tournée Express, le jeu Speed Food de Biscarrosse et Parentis !';
const inviteToken = new URLSearchParams(location.search).get('invitation');

function euros(cents) {
  return euroFormat.format(cents / 100);
}

function creditsText(credits) {
  return `${creditFormat.format(credits)} crédit${credits === 1 ? '' : 's'}`;
}

async function api(path = '', input) {
  const options = input === undefined ? {} : {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  };
  const response = await fetch(`/api/rewards${path}`, {
    ...options, keepalive: path === '/deliveries', signal: AbortSignal.timeout(5500),
  });
  const data = await response.json().catch(() => null);
  if (!response.ok || !data) {
    const error = new Error(data?.message ?? 'Service de remise indisponible.');
    error.status = !data && response.redirected ? 401 : response.status;
    throw error;
  }
  return data;
}

function showWallet(value) {
  if (value.accountKey && value.accountKey !== accountKey) {
    if (accountKey) persistPending();
    accountKey = value.accountKey;
    pending.clear();
    for (const payload of pendingStore.read(accountKey, !migratedPending)) pending.set(payload.roundId, payload);
    migratedPending = true;
    persistPending();
  }
  wallet = value;
  if (typeof value.remises === 'boolean') applyRemises(value.remises, true);
  onWallet(value);
  if (value.inviteCredited) {
    $('invite-summary').textContent = 'Ton bonus de 900 crédits de remise a été ajouté. Tu peux continuer à inviter tes amis.';
  }
  walletRevision += 1;
  walletStatus = '';
  const goal = codeCreditGoal(value.firstCode);
  const unlocked = value.credits >= goal;
  $('reward-credit').textContent = creditsText(value.credits);
  $('reward-target').textContent = unlocked ? euros(value.cents) + ' de remise' : `1 € dès ${creditsText(goal)}`;
  $('reward-bar').max = goal;
  $('reward-bar').value = Math.min(value.credits, goal);
  const coupon = shopCoupon(value);
  $('reward-code-button').hidden = !unlocked && !coupon;
  $('reward-code-button').firstChild.nodeValue = value.hyperzod
    ? (coupon?.status === 'issued' ? 'Voir mon code de remise ' : coupon ? 'Code en préparation… ' : 'Obtenir mon code de remise ')
    : value.code ? 'Voir mon code ' : 'Obtenir mon code ';
  $('reward-sign-in').hidden = true;
  $('redeem-open').hidden = !value.admin;
  $('reward-retry').hidden = true;
  if (unlocked) {
    $('reward-status').textContent = value.firstCode && value.credits < FOLLOWING_CODE_CREDITS
      ? 'Ton premier euro est disponible. Au-delà de 20 000 crédits, chaque tranche de 1 000 ajoute 0,05 €.'
      : 'Chaque tranche de 1 000 crédits ajoute 0,05 €.';
  } else {
    const deliveries = Math.ceil((goal - value.credits) / CREDITS_BY_REVIEW.happy);
    const objective = value.firstCode ? 'ta première remise' : 'ta prochaine remise';
    $('reward-status').textContent = `Encore ${deliveries} livraison${deliveries === 1 ? '' : 's'} à l’heure pour ${objective}.`;
  }
  if (value.hyperzod && coupon?.status === 'issued') {
    const until = new Date(coupon.expiresAt).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', timeZone: 'Europe/Paris' });
    $('reward-code-value').textContent = coupon.code;
    $('reward-code-amount').textContent = `${euros(coupon.cents)} de remise sur ta prochaine commande Speed Food.`;
    $('reward-code-help').textContent = `Saisis ce code au moment de payer ta prochaine commande sur la boutique Speed Food. Il est valable une seule fois, jusqu’au ${until}. Les crédits correspondants ont déjà été échangés.`;
  } else if (value.code && !value.hyperzod) {
    $('reward-code-value').textContent = value.code;
    $('reward-code-amount').textContent = `${euros(value.cents)} de remise au solde actuel.`;
  } else if ($('reward-dialog').open) {
    $('reward-dialog').close();
  }
  renderRoundRewards();
}

// Dernier coupon Hyperzod encore valable (créé ou en préparation).
function shopCoupon(value) {
  return (value?.hyperzodCoupons ?? []).find(coupon => coupon.status === 'issued' || coupon.status === 'pending') ?? null;
}

function renderRoundRewards() {
  $('game-reward-credit').textContent = wallet ? creditFormat.format(wallet.credits) : '—';
  const awaiting = round?.id && round.receipts.length < round.deliveries;
  const last = round?.receipts.at(-1);
  let status = walletStatus || `À l’heure +${CREDITS_BY_REVIEW.happy} · Petit retard +${CREDITS_BY_REVIEW.neutral}`;
  if (round?.practice) status = 'Tournée sans crédits de remise.';
  else if (awaiting) status = syncError ? 'Crédits en attente de synchronisation.' : 'Vérification des crédits…';
  else if (last === null) status = 'Quota de remise du jour atteint.';
  else if (last === 0) status = '0 crédit de remise · plus de 5 s de retard.';
  else if (last > 0) status = `+${creditsText(last)} de remise ajoutés.`;
  $('game-reward-status').textContent = status;
  $('game-reward-retry').hidden = !syncError;

  const result = $('result-rewards');
  result.hidden = !round?.deliveries;
  if (result.hidden) return;
  if (round.statsOnly) {
    result.textContent = !round.id ? 'Statistiques indisponibles au départ de cette tournée.' :
      round.saved >= round.deliveries ? 'Livraisons ajoutées à tes statistiques.' :
        'Synchronisation de tes statistiques…';
    return;
  }
  if (round.practice) {
    result.textContent = 'Tournée sans crédits de remise.';
    return;
  }
  const sum = round.receipts.reduce((total, credits) => total + (credits ?? 0), 0);
  if (awaiting && !round.receipts.length) {
    result.textContent = syncError ? 'Crédits de remise en attente de synchronisation.' : 'Vérification des crédits de remise…';
    return;
  }
  result.textContent = `+${creditsText(sum)} de remise pour cette tournée${awaiting ? ' · synchronisation en cours' : ''}.`;
}

function showWalletIssue(error) {
  const signedOut = error.status === 401;
  if (signedOut) {
    wallet = null;
    onWallet(null);
    walletRevision += 1;
    $('reward-credit').textContent = '—';
    $('reward-target').textContent = `Première remise dès ${creditsText(FIRST_CODE_CREDITS)}`;
    $('reward-bar').max = FIRST_CODE_CREDITS;
    $('reward-bar').value = 0;
    $('reward-code-button').hidden = true;
    $('redeem-open').hidden = true;
  }
  walletStatus = signedOut ? 'Connecte-toi avec ChatGPT pour gagner des crédits.' : 'Solde de remise indisponible.';
  $('reward-status').textContent = walletStatus;
  $('reward-sign-in').hidden = !signedOut;
  $('reward-retry').hidden = signedOut;
  renderRoundRewards();
}

export function lifetimeDeliveryCredits() {
  return wallet?.earnedCredits ?? null;
}

function persistPending() {
  pendingStore.write(accountKey, [...pending.values()]);
}

function flushPending() {
  if (!pending.size || !accountKey) return transfer;
  transfer = transfer.then(async () => {
    const owner = accountKey;
    let expired = false;
    let synced = false;
    for (const payload of [...pending.values()]) {
      if (accountKey !== owner) break;
      try {
        const value = await api('/deliveries', payload);
        if (accountKey !== owner) break;
        if (value.statistics === true) {
          if (round?.id === payload.roundId) round.saved = Math.max(round.saved, value.delivered);
        } else {
          if (!Array.isArray(value.deliveryCredits)) throw new Error('Confirmation des crédits indisponible.');
          if (round?.id === payload.roundId && value.deliveryCredits.length >= round.receipts.length) {
            round.receipts = value.deliveryCredits;
          }
          showWallet(value);
        }
        if (pending.get(payload.roundId) === payload) pending.delete(payload.roundId);
        synced = true;
      } catch (error) {
        if (accountKey !== owner) break;
        if (error.status === 410) {
          pending.delete(payload.roundId);
          expired = true;
        }
        if (error.status === 401) showWalletIssue(error);
      }
    }
    persistPending();
    syncError = pending.size > 0;
    clearTimeout(retryTimer);
    if (!syncError) retryAttempts = 0;
    else if (navigator.onLine && !document.hidden && retryAttempts < 3) {
      retryTimer = setTimeout(() => { void flushPending(); }, [2000, 8000, 20000][retryAttempts++]);
    }
    if (pending.size || expired) {
      $('reward-status').textContent = pending.size
        ? 'Tes dernières livraisons attendent d’être synchronisées.'
        : 'Une ancienne tournée est arrivée à expiration.';
      $('reward-retry').hidden = false;
    }
    renderRoundRewards();
    if (synced) document.dispatchEvent(new Event('delivery-synced'));
  });
  return transfer;
}

function registerWallet() {
  if (registered) return Promise.resolve();
  registerRequest ??= api('/welcome', { invite: inviteToken }).then(value => {
    registered = true;
    showWallet(value);
    return value;
  }).finally(() => { registerRequest = null; });
  return registerRequest;
}

async function loadWallet() {
  const revision = walletRevision;
  try {
    const account = await registerWallet() ?? await api();
    if (walletRevision === revision) showWallet(account);
    await flushPending();
  } catch (error) {
    if (walletRevision === revision) showWalletIssue(error);
  }
}

export async function beginRewardRound(settings) {
  void flushPending();
  try {
    await registerWallet();
    return await api('/round', settings);
  } catch (error) {
    if (error.status === 401) showWalletIssue(error);
    throw error;
  }
}

export function trackRewardRound(id, practice = false, statsOnly = false) {
  round = id || practice || statsOnly ? { id, practice, statsOnly, deliveries: 0, saved: 0, receipts: [] } : null;
  renderRoundRewards();
}

export function recordRewardDelivery(deliveries) {
  if (!round) return;
  round.deliveries = deliveries.length;
  renderRoundRewards();
  if (!round.id) return;
  pending.set(round.id, { roundId: round.id, deliveries: deliveries.slice() });
  persistPending();
  void flushPending();
}

export function finishRewardRound() {
  void flushPending();
}

export async function openInviteDialog(message = shareText) {
  inviteMessage = message;
  const dialog = $('invite-dialog');
  $('invite-feedback').textContent = 'Préparation de ton lien…';
  for (const id of ['invite-link-label', 'invite-link', 'invite-actions', 'invite-sign-in']) $(id).hidden = true;
  if (!dialog.open) dialog.showModal();
  try {
    await registerWallet();
    const value = await api('/invite', {});
    showWallet(value);
    const url = new URL('/', location.origin);
    url.searchParams.set('invitation', value.invite);
    $('invite-link').value = url.href;
    $('invite-feedback').textContent = value.inviteCredited
      ? 'Ton bonus de 900 crédits a déjà été ajouté.'
      : 'Le bonus sera ajouté à ton solde après sa première livraison avec des crédits.';
    for (const id of ['invite-link-label', 'invite-link', 'invite-actions']) $(id).hidden = false;
  } catch (error) {
    $('invite-sign-in').hidden = error.status !== 401;
    $('invite-feedback').textContent = error.status === 401
      ? 'Connecte-toi pour obtenir ton lien d’invitation.'
      : 'Lien momentanément indisponible. Réessaie dans un instant.';
  }
}

async function copyInvite(text) {
  try {
    await navigator.clipboard.writeText(text);
    $('invite-feedback').textContent = 'Copié. Tu peux maintenant l’envoyer à un ami.';
  } catch {
    $('invite-link').focus();
    $('invite-link').select();
    $('invite-feedback').textContent = 'Sélectionne et copie le lien affiché.';
  }
}

export function initRewards(updateWallet) {
  onWallet = updateWallet;
  $('help-delivery-credits').textContent = `Tes crédits de remise dépendent de ton heure d’arrivée. À l’heure, tu gagnes ${creditsText(CREDITS_BY_REVIEW.happy)}. Jusqu’à 5 secondes de retard, tu gagnes ${creditsText(CREDITS_BY_REVIEW.neutral)}. Au-delà, tu ne gagnes aucun crédit.`;
  if (inviteToken && /^[a-f0-9]{32}$/.test(inviteToken)) {
    for (const id of ['reward-sign-in', 'round-sign-in', 'invite-sign-in']) {
      const link = new URL($(id).href);
      link.searchParams.set('return_to', '/?invitation=' + inviteToken);
      $(id).href = link.href;
    }
  }
  $('invite-open').addEventListener('click', () => void openInviteDialog());
  $('invite-copy').addEventListener('click', () => void copyInvite($('invite-link').value));
  $('invite-share').addEventListener('click', async () => {
    const url = $('invite-link').value;
    if (navigator.share) {
      try {
        await navigator.share({ title: 'Tournée Express', text: inviteMessage, url });
        return;
      } catch (error) {
        if (error.name === 'AbortError') return;
      }
    }
    await copyInvite(`${inviteMessage} ${url}`);
  });
  $('reward-retry').addEventListener('click', loadWallet);
  $('game-reward-retry').addEventListener('click', loadWallet);
  window.addEventListener('online', loadWallet);
  window.addEventListener('pagehide', persistPending);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { retryAttempts = 0; void loadWallet(); } });
  $('reward-code-button').addEventListener('click', async () => {
    const button = $('reward-code-button');
    button.disabled = true;
    try {
      if (wallet?.hyperzod) {
        if (shopCoupon(wallet)?.status !== 'issued') showWallet(await api('/coupon', {}));
        if (shopCoupon(wallet)?.status !== 'issued') {
          $('reward-status').textContent = 'Ton code est en préparation. Tes crédits sont réservés ; réessaie dans un instant.';
          return;
        }
      } else {
        showWallet(await api('/code', {}));
      }
      $('reward-copy-status').textContent = '';
      $('reward-dialog').showModal();
    } catch (error) {
      $('reward-status').textContent = error.status ? error.message : 'Le code est momentanément indisponible.';
    } finally {
      button.disabled = false;
    }
  });
  $('reward-copy').addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText($('reward-code-value').textContent);
      $('reward-copy-status').textContent = 'Code copié.';
    } catch {
      $('reward-copy-status').textContent = 'Tu peux aussi sélectionner et copier le code affiché.';
    }
  });

  $('redeem-open').addEventListener('click', () => {
    checkedCode = null;
    $('redeem-form').reset();
    $('redeem-confirm').hidden = true;
    $('redeem-result').textContent = '';
    $('redeem-dialog').showModal();
  });
  $('redeem-code').addEventListener('input', () => {
    checkedCode = null;
    $('redeem-confirm').hidden = true;
    $('redeem-result').textContent = '';
  });
  $('redeem-form').addEventListener('submit', async event => {
    event.preventDefault();
    const input = $('redeem-code');
    const button = $('redeem-check');
    const value = input.value;
    button.disabled = true;
    $('redeem-confirm').hidden = true;
    try {
      const code = await api('/redeem', { code: value });
      if (input.value !== value) return;
      checkedCode = code;
      $('redeem-result').textContent = `Code valide · ${euros(code.cents)} à déduire de la commande.`;
      $('redeem-confirm').hidden = false;
    } catch (error) {
      $('redeem-result').textContent = error.status ? error.message : 'Impossible de vérifier le code.';
    } finally {
      button.disabled = false;
    }
  });
  $('redeem-confirm').addEventListener('click', async () => {
    if (!checkedCode) return;
    const button = $('redeem-confirm');
    button.disabled = true;
    $('redeem-check').disabled = true;
    $('redeem-code').disabled = true;
    try {
      const used = await api('/redeem', { ...checkedCode, confirm: true });
      $('redeem-result').textContent = `Remise de ${euros(used.cents)} validée. Le code est maintenant utilisé.`;
      $('redeem-code').value = '';
      void loadWallet();
    } catch (error) {
      $('redeem-result').textContent = error.status ? error.message : 'Impossible de valider le code.';
    } finally {
      checkedCode = null;
      button.disabled = false;
      button.hidden = true;
      $('redeem-check').disabled = false;
      $('redeem-code').disabled = false;
    }
  });
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) void loadWallet();
  });
  setInterval(() => {
    if (!document.hidden && wallet) void loadWallet();
  }, 15000);
  void loadWallet();
}
