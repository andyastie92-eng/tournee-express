// Graphe des imports statiques de public/ : sert à générer et vérifier les préchargements
// <link rel="modulepreload"> de index.html (premier lancement sans cascade d'imports),
// ainsi que les adresses à empreinte (?v=…) et la carte d'imports qui permettent de garder
// les modules en cache longtemps (visite suivante sans aucune revalidation).
// Régénérer index.html après tout changement d'un module ou de styles.css :
//   node scripts/module-graph.mjs --write
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';

export const ENTRY_SCRIPTS = ['boot.mjs', 'game.mjs', 'stats.mjs'];
// Longueur de l'empreinte ?v= : début de l'empreinte SHA-256 du fichier (le même calcul que l'ETag du Worker).
export const VERSION_LENGTH = 12;

export function importsOf(dir, file) {
  const source = readFileSync(`${dir}/${file}`, 'utf8');
  return [...source.matchAll(/(?:\bfrom\s*|\bimport\s*\(?\s*)['"]\.\/([^'"?#]+)['"]/g)].map(match => match[1]);
}

// Dépendances transitives des scripts d'entrée, les plus profondes d'abord (ordre conseillé par web.dev),
// à profondeur égale par ordre alphabétique pour une liste stable.
export function preloadList(dir = 'public') {
  const depth = new Map();
  const visit = (file, stack = []) => {
    if (depth.has(file)) return depth.get(file);
    if (stack.includes(file)) return 0;
    const children = importsOf(dir, file);
    const value = 1 + Math.max(0, ...children.map(child => visit(child, [...stack, file])));
    depth.set(file, value);
    return value;
  };
  ENTRY_SCRIPTS.forEach(file => visit(file));
  return [...depth.keys()].filter(file => !ENTRY_SCRIPTS.includes(file))
    .sort((a, b) => depth.get(a) - depth.get(b) || a.localeCompare(b));
}

export function versionOf(dir, file) {
  return createHash('sha256').update(readFileSync(`${dir}/${file}`)).digest('hex').slice(0, VERSION_LENGTH);
}

export const versioned = (dir, file) => `${file}?v=${versionOf(dir, file)}`;

// Tous les modules du dossier (pas seulement ceux du graphe) : un module importé plus tard reste couvert.
export function importMap(dir = 'public') {
  const modules = readdirSync(dir).filter(name => name.endsWith('.mjs')).sort();
  const imports = Object.fromEntries(modules.map(file => [`./${file}`, `./${versioned(dir, file)}`]));
  return `  <script type="importmap">${JSON.stringify({ imports })}</script>`;
}

export function preloadTags(dir = 'public') {
  return preloadList(dir).map(file => `  <link rel="modulepreload" href="${versioned(dir, file)}">`).join('\n');
}

// Réécrit dans index.html : carte d'imports, feuille de style et scripts d'entrée versionnés, préchargements.
export function refreshIndex(html, dir = 'public') {
  const lines = html.split('\n').filter(line => !/^\s*<link rel="modulepreload" /.test(line) && !/^\s*<script type="importmap">/.test(line));
  let page = lines.join('\n')
    .replace(/<link rel="stylesheet" href="styles\.css(\?v=[^"]*)?">/, `<link rel="stylesheet" href="${versioned(dir, 'styles.css')}">`);
  for (const file of ENTRY_SCRIPTS) {
    page = page.replace(new RegExp(`<script type="module" src="${file.replace('.', '\\.')}(\\?v=[^"]*)?"></script>`), `<script type="module" src="${versioned(dir, file)}"></script>`);
  }
  // La carte d'imports précède tout chargement de module (exigé par Safari), juste après l'icône.
  page = page.replace(/(  <link rel="icon" [^\n]*\n)/, `$1${importMap(dir)}\n`);
  return page.replace(/(\n<\/head>)/, `\n${preloadTags(dir)}$1`);
}

if (process.argv[1] && import.meta.url.endsWith(process.argv[1].split('/').pop())) {
  if (process.argv.includes('--write')) {
    const before = readFileSync('public/index.html', 'utf8');
    const after = refreshIndex(before);
    writeFileSync('public/index.html', after);
    console.log(before === after ? 'index.html déjà à jour' : 'index.html régénéré (versions et préchargements)');
  } else console.log(preloadTags());
}
