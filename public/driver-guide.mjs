import { remisesVisible } from './shop-link.mjs';
import { DAILY_ORDER_LIMIT, ANDY_CREDIT_GOAL, couriers, teamTokensFor } from './progression.mjs';
import { CREDITS_BY_REVIEW, FIRST_CODE_CREDITS, FOLLOWING_CODE_CREDITS } from './reward-rules.mjs';

const $ = id => document.getElementById(id);
const number = new Intl.NumberFormat('fr-FR');
const steps = ['Bienvenue dans l’équipe', 'Choisis ton client', 'Récupère sa commande', 'Suis la livraison',
  'Comprends tes gains', 'Prépare une double livraison', 'Développe ton équipe', 'Retrouve ta progression', 'À toi de jouer'];

export function initDriverGuide({ onTrain, onExit, onComplete, onPlay, onOrders = () => {} }) {
  const dialog = $('driver-guide-dialog');
  let step = 0;
  let running = false;
  let selection = {};
  let delivery;
  let lastFocus;
  let renderedStep;

  function addDetail(title, description) {
    const item = document.createElement('div');
    const heading = document.createElement('strong');
    heading.textContent = title;
    const copy = document.createElement('p');
    copy.textContent = description;
    item.append(heading, copy);
    $('driver-guide-details').append(item);
  }

  function render() {
    const modal = [0, 4, 6, 7, 8].includes(step);
    const badge = `Étape ${step + 1} sur ${steps.length}`;
    $('driver-guide-step').textContent = badge;
    $('driver-guide-progress').value = step + 1;
    $('driver-guide-title').textContent = steps[step];
    $('driver-guide-details').replaceChildren();
    $('driver-guide-next').textContent = 'Continuer';
    $('driver-guide-back').hidden = step < 7;
    $('driver-guide-known').hidden = step !== 0;
    $('driver-guide-feature').hidden = ![6, 7].includes(step);
    $('driver-guide-exit').textContent = step === 8 ? 'Revenir à la carte' : 'Faire le guide plus tard';

    if (step === 0) {
      $('driver-guide-copy').textContent = 'Apprends à livrer avec Christian, puis regroupe deux commandes sur la carte.';
      addDetail('À ton rythme', 'Le chrono attend pendant les consignes et le choix des clients.');
      addDetail('Entraînement', 'Les pièces, les jetons et les crédits présentés sont des exemples de gains.');
      $('driver-guide-next').textContent = 'Commencer le guide';
    } else if (step === 4) {
      $('driver-guide-copy').textContent = 'Christian a reçu sa pizza. Voici ce que cette livraison rapporterait dans une vraie tournée.';
      addDetail(`+${number.format(delivery.points)} pièces`, 'Elles augmentent ton score et ton cumul. Une livraison rapide et les séries à l’heure rapportent davantage.');
      addDetail(`+${teamTokensFor(delivery.points)} jeton d’équipe`, 'Chaque tranche de 100 pièces gagnées dans la tournée rapporte un jeton pour personnaliser la voiture.');
      if (remisesVisible()) addDetail(`+${CREDITS_BY_REVIEW[delivery.review.id]} crédits de remise · ${delivery.review.icon} ${delivery.review.label}`,
        `À l’heure, +${CREDITS_BY_REVIEW.happy} crédits. Jusqu’à 5 secondes de retard, +${CREDITS_BY_REVIEW.neutral}. Au-delà, 0 crédit.`);
      $('driver-guide-next').textContent = 'Essayer une double livraison';
    } else if (step === 6) {
      $('driver-guide-copy').textContent = 'Tu viens de livrer deux clients avec un seul retrait. Tes prochaines livraisons feront grandir ton équipe.';
      addDetail('Restaurants et livreurs', `Camille se débloque après ${couriers[1].unlock} livraisons et Sam après ${couriers[2].unlock}. Les restaurants se débloquent aussi au fil des livraisons.`);
      addDetail('Andy Premium', `Il se débloque à ${number.format(ANDY_CREDIT_GOAL)} crédits${remisesVisible() ? ' de remise' : ''} cumulés et améliore les avis reçus, même avec un peu de retard.`);
      addDetail('Finitions et écussons', 'Équipe permet de choisir ton livreur et ta voiture. Cinq livraisons dans un quartier débloquent son écusson. Un habitué livre son petit mot après trois commandes.');
      addDetail('Un petit défi, si tu veux', 'Avant une tournée, choisis une envie dans Tournée : retrouver un habitué, découvrir deux secteurs ou livrer deux repas à l’heure. Les tampons sont décoratifs. Les petits mots des clients sont facultatifs.');
      addDetail('Ton carnet d’escales', 'Une livraison dans chacun des cinq coins du jeu révèle une carte souvenir décorative. Retrouve Mon carnet sur la carte ou dans Tournée. Les gains restent identiques.');
      $('driver-guide-feature').textContent = 'Ouvrir Équipe';
    } else if (step === 7) {
      $('driver-guide-copy').textContent = 'Tu peux suivre ce que tu gagnes et comparer tes résultats avec tes amis.';
      addDetail('Statistiques et classement', 'Retrouve ton cumul de pièces, tes livraisons et tes avis. Le ratio indique les pièces gagnées par livraison. Choisis un pseudo pour participer au classement.');
      if (remisesVisible()) addDetail('Remises Speed Food', `La première remise de 1 € se débloque à ${number.format(FIRST_CODE_CREDITS)} crédits. Les suivantes à ${number.format(FOLLOWING_CODE_CREDITS)} crédits. Présente ton code à ton livreur Speed Food pour utiliser la remise.`);
      addDetail('Médailles', 'Enchaîne 2, 4 ou 6 livraisons à l’heure pour décrocher le bronze, l’argent ou l’or.');
      $('driver-guide-feature').textContent = 'Ouvrir Statistiques';
    } else if (step === 8) {
      $('driver-guide-copy').textContent = 'Tu sais choisir un client, récupérer un plat et regrouper deux livraisons. Choisis maintenant ta tournée.';
      addDetail('Tournée libre et Défi Speed Food', `Tu disposes de 90 secondes par tournée. Ces deux modes partagent ${DAILY_ORDER_LIMIT} livraisons par jour et permettent de gagner des crédits de remise.`);
      addDetail('Rush et Défi express', 'Le Rush propose 3 commandes. Le Défi express dure 30 secondes avec 2 commandes. Ces modes alimentent tes pièces et tes statistiques.');
      addDetail('Pendant la tournée', 'Surveille le délai de chaque client et les éventuels ralentissements. Le jeu te proposera les détours, les commandes au comptoir et les livraisons de dernière minute quand ils sont disponibles.');
      $('driver-guide-next').textContent = 'Jouer une tournée';
    }

    $('delivery-guide').hidden = !running || modal;
    if (!modal) {
      let instruction;
      let title = steps[step];
      if (step === 1) instruction = 'Ouvre Clients en haut à droite et touche le portrait de Christian. Le symbole pizza indique ce qu’il souhaite manger.';
      if (step === 2) instruction = 'Touche la pizzeria en surbrillance ou Récupérer la commande. Le délai du client indique le temps pour le livrer.';
      if (step === 3) instruction = selection.pickedUp
        ? 'La pizza est à bord. La voiture se dirige vers Christian et livre automatiquement à son arrivée.'
        : 'La voiture va chercher la pizza, puis rejoint Christian. Tu peux zoomer et activer Suivre la voiture.';
      if (step === 5) {
        title = selection.active ? 'Livre les deux clients' : selection.paired ? 'Récupère les deux plats' : steps[step];
        instruction = selection.active
          ? 'Un seul retrait, puis deux arrêts. La voiture suit l’ordre des clients que tu as choisis.'
          : selection.paired ? 'Appuie sur Récupérer les 2 commandes. Les deux clients souhaitent le même plat au même restaurant.'
            : selection.selected ? 'Touche maintenant le deuxième client marqué + pour l’ajouter à ta tournée.'
              : 'Dans Clients en haut à droite, touche un des deux portraits. Tu vas regrouper deux commandes du même plat.';
      }
      $('guide-title').textContent = `${badge} · ${title}`;
      $('guide-instruction').textContent = instruction;
    }
    if (modal && running && !dialog.open) dialog.showModal();
    if (!modal && dialog.open) dialog.close();
    const changed = renderedStep !== step;
    renderedStep = step;
    if (running && changed && [1, 5].includes(step) && !selection.active) onOrders();
  }

  function open() {
    lastFocus = document.activeElement;
    selection = {};
    step = 0;
    renderedStep = undefined;
    running = true;
    render();
  }

  async function exit(completed = false, play = false) {
    running = false;
    dialog.close();
    $('delivery-guide').hidden = true;
    if (completed) await onComplete();
    else await onExit();
    if (play) onPlay();
    else if (lastFocus?.isConnected && !lastFocus.disabled) lastFocus.focus({ preventScroll: true });
  }

  $('driver-guide-next').addEventListener('click', () => {
    if (step === 0) {
      step = 1;
      onTrain();
    } else if (step === 8) {
      void exit(true, true);
      return;
    } else {
      step += 1;
    }
    render();
  });
  $('driver-guide-back').addEventListener('click', () => {
    step -= 1;
    render();
  });
  // Joueur qui connaît déjà le jeu : quitter le guide (comme « plus tard ») et lancer directement une tournée.
  $('driver-guide-known').addEventListener('click', () => void exit(false, true));
  $('driver-guide-exit').addEventListener('click', () => void exit(step === 8));
  $('driver-guide-close').addEventListener('click', () => void exit());
  $('guide-skip').addEventListener('click', () => void exit());
  dialog.addEventListener('cancel', event => {
    event.preventDefault();
    void exit();
  });
  $('driver-guide-feature').addEventListener('click', () => {
    const feature = step === 6 ? 'team' : 'stats';
    const featureDialog = $(`${feature}-dialog`);
    dialog.close();
    featureDialog.addEventListener('close', () => {
      if (running) {
        step += 1;
        render();
      }
    }, { once: true });
    $(feature === 'team' ? 'team' : 'stats-open').click();
  });

  return {
    open,
    update(state) {
      if (!running) return;
      selection = state;
      if (step < 4) step = state.active ? 3 : state.selected ? 2 : 1;
      render();
    },
    delivered(outcome, count) {
      if (!running) return;
      if (count === 1) {
        delivery = outcome;
        step = 4;
        render();
      }
      if (count === 3) {
        step = 6;
        render();
      }
    },
  };
}
