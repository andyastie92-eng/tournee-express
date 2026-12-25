import { cp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { loadAssets } from './site-assets.mjs';

await rm('dist', { force: true, recursive: true });
await mkdir('dist/server', { recursive: true });
await mkdir('dist/.openai', { recursive: true });
await cp('.openai/hosting.json', 'dist/.openai/hosting.json');

const assets = await loadAssets();

// Package the Worker as one ES module. The browser modules are served as text.
const modules = new Map([
  ['public/living-world.mjs', 'livingWorld'],
  ['public/coast.mjs', 'coast'],
  ['public/map-design.mjs', 'mapDesign'],
  ['public/map.mjs', 'map'],
  ['public/progression.mjs', 'progression'],
  ['public/reward-rules.mjs', 'rules'],
  ['public/regulars.mjs', 'regularsData'],
  ['public/neighborhoods.mjs', 'neighborhoodData'],
  ['public/round.mjs', 'round'],
  ['worker/stats.mjs', 'stats'],
  ['worker/hyperzod.mjs', 'hyperzod'],
  ['worker/rewards.mjs', 'rewards'],
  ['worker/community.mjs', 'community'],
  ['worker/app.mjs', 'app'],
]);
const sections = [`const assets = ${JSON.stringify(assets)};`];
for (const [file, name] of modules) {
  const exports = [];
  const content = (await readFile(file, 'utf8'))
    .replace(/^import\s*\{([^}]+)\}\s*from\s*'([^']+)';/gm, (_, bindings, importPath) => {
      const dependency = modules.get(join(dirname(file), importPath));
      if (!dependency) throw new Error(`Missing Worker module ${importPath} from ${file}`);
      return `const {${bindings}} = ${dependency};`;
    })
    .replace(/^export (const |(?:async )?function )(\w+)/gm, (_, declaration, exported) => {
      exports.push(exported);
      return `${declaration}${exported}`;
    });
  sections.push(`const ${name} = (() => {\n${content}\nreturn { ${exports.join(', ')} };\n})();`);
}
sections.push('export default app.createApp(assets);');
await writeFile('dist/server/index.js', sections.join('\n\n') + '\n');
