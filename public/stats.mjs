const $ = id => document.getElementById(id);
const dialog = $('stats-dialog');
const nicknameInput = $('stats-nickname');
const buttons = [...$('stats-metrics').querySelectorAll('button')];
const integer = new Intl.NumberFormat('fr-FR');
const decimal = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 2 });
const labels = {
  deliveries: 'Livraisons',
  coins: 'Pièces',
  ratio: 'Pièces par livraison',
  positive: 'Avis positifs',
};

let sort = 'deliveries';
let requestNumber = 0;
let saving = false;
let lifetimeCoins = 0;

async function requestStats(query = '', input) {
  const options = input === undefined ? {} : {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  };
  const response = await fetch(`/api/stats${query}`, { ...options, signal: AbortSignal.timeout(8000) });
  const data = await response.json().catch(() => null);
  if (!response.ok || !data) throw new Error(data?.message ?? 'Statistiques momentanément indisponibles.');
  return data;
}

function renderCoinTotal(coins) {
  lifetimeCoins = Math.max(lifetimeCoins, coins);
  $('coin-total').textContent = integer.format(lifetimeCoins);
  $('result-lifetime').textContent = integer.format(lifetimeCoins);
}

async function refreshCoinTotal() {
  try {
    const { coins } = await requestStats('/coins');
    renderCoinTotal(coins);
  } catch {
    // Keep the last verified total visible if a refresh fails.
  }
}

function setProfile(nickname) {
  if (document.activeElement !== nicknameInput) nicknameInput.value = nickname ?? '';
  $('stats-join').textContent = nickname ? 'Enregistrer' : 'Participer';
  $('stats-leave').hidden = !nickname;
  $('stats-profile-help').textContent = nickname
    ? 'Ton pseudo est affiché au classement.'
    : 'Choisis un pseudo pour apparaître au classement.';
}

function renderPersonal(personal) {
  renderCoinTotal(personal.coins ?? 0);
  for (const key of ['deliveries', 'coins', 'positive']) {
    $(`stats-${key}`).textContent = personal[key] === null ? (personal.deliveries ? '—' : '0') : integer.format(personal[key]);
  }
  $('stats-ratio').textContent = personal.ratio === null ? '—' : decimal.format(personal.ratio);
  const reviewCounts = [['positif', personal.positive], ['mitigé', personal.neutral], ['négatif', personal.negative]];
  $('stats-reviews').textContent = reviewCounts
    .map(([label, count]) => `${integer.format(count)} ${label}${count === 1 ? '' : 's'}`).join(' · ');
  const missing = personal.deliveries - personal.scored;
  $('stats-history').hidden = missing === 0;
  $('stats-history').textContent = missing === 0 ? '' :
    `Détail des pièces disponible pour ${integer.format(personal.scored)} livraison${personal.scored === 1 ? '' : 's'} sur ${integer.format(personal.deliveries)}. Le ratio utilise ces livraisons.`;
  setProfile(personal.nickname);
}

function renderLeaderboard(leaders, myRank) {
  const rows = [...leaders];
  if (myRank && !rows.some(entry => entry.mine)) rows.push(myRank);
  $('stats-score-title').textContent = labels[sort];
  $('stats-leaders').replaceChildren(...rows.map(entry => {
    const row = document.createElement('tr');
    if (entry.mine) row.className = 'stats-your-row';
    for (const value of [entry.rank, entry.nickname + (entry.mine ? ' (toi)' : ''), decimal.format(entry.score)]) {
      row.insertCell().textContent = value;
    }
    return row;
  }));
  $('stats-board').hidden = !rows.length;
  $('stats-board-status').textContent = rows.length ? '' : 'Aucun score dans ce classement pour le moment.';
}

async function loadStats({ switchMetric = false } = {}) {
  const current = ++requestNumber;
  const visible = !$('stats-content').hidden;
  if (switchMetric) {
    $('stats-board').hidden = true;
    $('stats-board-status').textContent = 'Chargement du classement…';
  }
  if (!visible) $('stats-status').textContent = 'Chargement des statistiques…';
  $('stats-retry').hidden = true;
  try {
    const { personal, leaders, myRank } = await requestStats(`?sort=${sort}`);
    if (current !== requestNumber) return;
    renderPersonal(personal);
    renderLeaderboard(leaders, myRank);
    $('stats-status').textContent = '';
    $('stats-content').hidden = false;
  } catch (error) {
    if (current !== requestNumber) return;
    $('stats-status').textContent = error.message;
    $('stats-board-status').textContent = '';
    $('stats-retry').hidden = false;
  }
}

async function changeNickname(nickname) {
  if (saving) return;
  saving = true;
  $('stats-join').disabled = true;
  $('stats-leave').disabled = true;
  $('stats-profile-status').textContent = '';
  try {
    const profile = await requestStats('', { nickname });
    nicknameInput.value = profile.nickname ?? '';
    setProfile(profile.nickname);
    $('stats-profile-status').textContent = profile.nickname ? 'Pseudo enregistré.' : 'Pseudo retiré du classement.';
    await loadStats();
  } catch (error) {
    $('stats-profile-status').textContent = error.message;
  } finally {
    $('stats-join').disabled = false;
    $('stats-leave').disabled = false;
    saving = false;
  }
}

$('stats-open').addEventListener('click', () => {
  $('stats-profile-status').textContent = '';
  dialog.showModal();
  void loadStats();
});
$('stats-retry').addEventListener('click', () => void loadStats());
$('stats-profile').addEventListener('submit', event => {
  event.preventDefault();
  void changeNickname(nicknameInput.value);
});
$('stats-leave').addEventListener('click', () => void changeNickname(null));
for (const button of buttons) {
  button.addEventListener('click', () => {
    if (button.dataset.metric === sort) return;
    sort = button.dataset.metric;
    for (const option of buttons) option.setAttribute('aria-pressed', String(option === button));
    void loadStats({ switchMetric: true });
  });
}
document.addEventListener('delivery-synced', () => {
  if (dialog.open && !saving) void loadStats();
  else void refreshCoinTotal();
});
window.addEventListener('online', refreshCoinTotal);
window.addEventListener('pageshow', event => {
  if (event.persisted) void refreshCoinTotal();
});
void refreshCoinTotal();
