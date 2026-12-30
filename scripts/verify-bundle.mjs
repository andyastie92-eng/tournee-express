import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { loadAssets } from './site-assets.mjs';
import { refreshIndex } from './module-graph.mjs';

// Catch stale dist output before uploading it: the deployment must contain the
// exact browser modules and images that were reviewed in the source preview.
const source=await readFile('dist/server/index.js','utf8');
const prefix='const assets = ',first=source.split('\n')[0];
assert.ok(first.startsWith(prefix),'Rebuild the Worker before publishing.');
const assets=JSON.parse(first.slice(prefix.length,-1));
assert.deepEqual(assets,await loadAssets(),'The built assets are stale. Run npm run build.');
// Empreintes ?v= de index.html à jour : sinon un ancien module pourrait rester en cache sous une adresse réutilisée.
assert.equal(refreshIndex(assets['/index.html']),assets['/index.html'],'Empreintes périmées dans index.html : node scripts/module-graph.mjs --write');
assert.ok(assets['/npc-life.mjs']&&assets['/npc-models.mjs'],'NPC modules are missing.');
assert.ok(!Object.keys(assets).some(name=>name.startsWith('/qa-')),'Remove temporary visual fixtures before publishing.');
const {default:worker}=await import('../dist/server/index.js');
for(const name of['npc-life.mjs','npc-models.mjs','game.mjs','human-hub.mjs','scenic-journey.mjs','face-math.mjs','boot.mjs','tour-play.mjs','local-stories.mjs','journal.mjs']){
  const response=await worker.fetch(new Request('https://build-check.invalid/'+name,{headers:{'oai-authenticated-user-id':'build-check'}}),{});
  assert.equal(response.status,200,`${name} is unavailable in the built Worker.`);
  assert.equal(await response.text(),await readFile('public/'+name,'utf8'));
}
console.log('OK · bundle à jour, nouveaux personnages servis, aucun fichier de contrôle');
