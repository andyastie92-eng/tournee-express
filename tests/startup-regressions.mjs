// Premier lancement : index.html précharge exactement les modules importés (pas d'oubli, pas de fichier mort),
// en chemins relatifs, après les scripts d'entrée, sans toucher aux scripts eux-mêmes.
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { ENTRY_SCRIPTS, importsOf, preloadList } from '../scripts/module-graph.mjs';

const html = readFileSync('public/index.html', 'utf8');
const listed = [...html.matchAll(/<link rel="modulepreload" href="([^"]+)">/g)].map(match => match[1]);
const expected = preloadList('public');

assert.ok(expected.length >= 40, 'Le graphe des imports semble incomplet.');
assert.deepEqual(listed, expected, 'Préchargements à régénérer : node scripts/module-graph.mjs');
assert.equal(new Set(listed).size, listed.length, 'Préchargement en double.');
for (const file of listed) {
  assert.ok(!file.startsWith('/') && !file.includes('?'), `${file} : chemin relatif sans version, identique à l'import.`);
  assert.ok(existsSync(`public/${file}`), `${file} introuvable.`);
  assert.ok(!ENTRY_SCRIPTS.includes(file), `${file} est déjà un script d'entrée.`);
}
// Chaque module de public/ importé quelque part est préchargé (un module ajouté plus tard ne sera pas oublié).
const imported = new Set(readdirSync('public').filter(name => name.endsWith('.mjs')).flatMap(name => importsOf('public', name)));
for (const file of imported) assert.ok(listed.includes(file), `${file} est importé mais pas préchargé.`);
// Les scripts d'entrée passent avant les préchargements : ils gardent la priorité de téléchargement.
const lastEntry = Math.max(...ENTRY_SCRIPTS.map(file => html.indexOf(`src="${file}`)));
assert.ok(lastEntry > 0 && lastEntry < html.indexOf('rel="modulepreload"'), 'Les scripts d\'entrée doivent précéder les préchargements.');
assert.ok(html.indexOf('rel="modulepreload"') < html.indexOf('</head>'), 'Préchargements dans <head>.');
// Polices : découvertes par index.html (plus d'@import en cascade dans styles.css), connexions ouvertes d'avance.
const css = readFileSync('public/styles.css', 'utf8');
assert.ok(!/@import/.test(css), 'Pas d\'@import dans styles.css : la feuille des polices est liée depuis index.html.');
const fontSheet = html.indexOf('<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,600..800&amp;family=DM+Sans:wght@400..800&amp;family=IBM+Plex+Mono:wght@500;600;700&amp;display=swap">');
assert.ok(fontSheet > 0, 'Feuille des polices (mêmes familles, display=swap) liée dans index.html.');
const preApi = html.indexOf('<link rel="preconnect" href="https://fonts.googleapis.com">');
const preStatic = html.indexOf('<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>');
assert.ok(preApi > 0 && preStatic > 0 && Math.max(preApi, preStatic) < fontSheet, 'Preconnect (gstatic en crossorigin) avant la feuille des polices.');
assert.ok(fontSheet < html.indexOf('href="styles.css?v=59"'), 'Polices déclarées avant styles.css, comme avec l\'ancien @import.');
assert.match(html, /<script type="module" src="game\.mjs\?v=59"><\/script>/);
// Icône d'onglet intégrée à la page : sans elle, le navigateur demande /favicon.ico (404 au chargement et au départ de la tournée).
const icons = [...html.matchAll(/<link rel="icon" href="([^"]+)">/g)].map(match => match[1]);
assert.equal(icons.length, 1, 'Une icône d\'onglet déclarée dans index.html.');
assert.ok(icons[0].startsWith('data:image/svg+xml,') && icons[0].includes('%23ff895a'), 'Icône SVG intégrée (aucune requête), orange Speed Food.');
assert.ok(html.indexOf('rel="icon"') < html.indexOf('</head>'), 'Icône dans <head>.');
console.log('Premier lancement : préchargement des modules, polices et icône OK');
// Écran de chargement vivant : la voiture est décorative (aria-hidden), animée seulement sans réduction des mouvements,
// et coupée par le réglage du jeu (appliqué dès boot.mjs).
const loading = html.slice(html.indexOf('<div id="game-loading"'), html.indexOf('</div>', html.indexOf('class="loading-road"')) + 6);
assert.match(loading, /<div class="loading-road" aria-hidden="true">/, 'Route du chargement décorative, ignorée des lecteurs d\'écran.');
assert.ok(loading.includes('class="loading-car"') && loading.includes('#ff895a'), 'Voiture orange Speed Food sur l\'écran de chargement.');
const motionBlock = css.slice(css.indexOf('@media (prefers-reduced-motion: no-preference){\n  .is-loading .loading-car'));
assert.ok(motionBlock.startsWith('@media (prefers-reduced-motion: no-preference)') && motionBlock.indexOf('loading-drive') < motionBlock.indexOf('}\n}'), 'Animation du chargement réservée à « pas de réduction des mouvements ».');
assert.match(css, /\.motion-reduced \.loading-car,\.motion-reduced \.loading-car svg\{animation:none!important;\}/, 'Réglage « réduire les mouvements » respecté.');
assert.ok(!/@keyframes loading-drive\{[^}]*(left|width|margin)/.test(css), 'La voiture ne bouge que par transform.');
const boot = readFileSync('public/boot.mjs', 'utf8');
assert.match(boot, /localStorage\.getItem\('tournee-express-motion'\)==='reduced'\)document\.body\.classList\.add\('motion-reduced'\)/, 'Préférence de mouvement appliquée dès le chargement.');
// Guide raccourci : « Je connais déjà » visible seulement à la première étape, quitte le guide sans le marquer terminé et lance une tournée.
assert.match(html, /<button id="driver-guide-known" class="secondary" type="button" hidden>Je connais déjà : jouer<\/button>/);
const guide = readFileSync('public/driver-guide.mjs', 'utf8');
assert.match(guide, /\$\('driver-guide-known'\)\.hidden = step !== 0;/);
assert.match(guide, /\$\('driver-guide-known'\)\.addEventListener\('click', \(\) => void exit\(false, true\)\);/);
console.log('Premier lancement : préchargements, polices, icône, chargement vivant et guide raccourci vérifiés.');
