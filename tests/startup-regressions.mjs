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
assert.match(html, /<script type="module" src="game\.mjs\?v=59"><\/script>/);
console.log('Premier lancement : préchargement des modules OK');
