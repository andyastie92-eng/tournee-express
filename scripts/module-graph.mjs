// Graphe des imports statiques de public/ : sert à générer et vérifier les préchargements
// <link rel="modulepreload"> de index.html (premier lancement sans cascade d'imports).
import { readFileSync } from 'node:fs';

export const ENTRY_SCRIPTS = ['boot.mjs', 'game.mjs', 'stats.mjs'];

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

export function preloadTags(dir = 'public') {
  return preloadList(dir).map(file => `  <link rel="modulepreload" href="${file}">`).join('\n');
}

if (process.argv[1] && import.meta.url.endsWith(process.argv[1].split('/').pop())) console.log(preloadTags());
