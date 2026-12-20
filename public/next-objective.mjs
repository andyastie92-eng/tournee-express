import { RESTAURANT_MILESTONES, couriers, ANDY_CREDIT_GOAL } from './progression.mjs';
import { restaurants } from './map.mjs';

export function nextObjective(progress, earnedCredits) {
  const total = progress.totalDelivered;
  const next = RESTAURANT_MILESTONES.find(goal => goal > total);
  if (next !== undefined) {
    const driver = couriers.find(item => item.unlock === next);
    const name = restaurants[RESTAURANT_MILESTONES.indexOf(next)].general + (driver ? ` et ${driver.name}` : '');
    const before = RESTAURANT_MILESTONES.filter(goal => goal < next).at(-1) ?? 0;
    return { title: `Débloque ${name}`, text: `Encore ${next - total} livraison${next - total === 1 ? '' : 's'}.`, value: total - before, max: next - before };
  }
  if (earnedCredits !== null && earnedCredits < ANDY_CREDIT_GOAL) {
    return { title: 'Andy Premium', text: `${new Intl.NumberFormat('fr-FR').format(earnedCredits)} / 30 000 crédits de livraison cumulés.`, value: earnedCredits, max: ANDY_CREDIT_GOAL };
  }
  return { title: 'Les écussons de quartier', text: 'Livre cinq fois dans un quartier pour gagner son écusson.', value: Math.max(0, ...Object.values(progress.badges ?? {})), max: 5 };
}
