#!/bin/sh
# Construit la version de test jouable (serveur du jeu exécuté dans la page, base SQLite de test, crédits fictifs).
# Usage : sh tools/test-page/build.sh DOSSIER_DE_SORTIE   (depuis la racine du projet)
# Le dossier produit se publie tel quel comme page (artifact) : index.html à la racine.
set -e
OUT=${1:?dossier de sortie}
ROOT=$(pwd)
[ -f "$ROOT/package.json" ] || { echo "Lancer depuis la racine du projet" >&2; exit 1; }
rm -rf "$OUT" && mkdir -p "$OUT/worker"
cp "$ROOT"/public/* "$OUT"/
for f in app community rewards stats; do sed "s#'\.\./public/#'../#g" "$ROOT/worker/$f.mjs" > "$OUT/worker/$f.mjs"; done
cp "$ROOT/tools/test-page/test-server.mjs" "$OUT/"
# Moteur SQLite en JavaScript pur (sql.js), sans WebAssembly : les pages bloquent les requêtes externes.
TMP=$(mktemp -d); (cd "$TMP" && npm pack sql.js@1.10.3 --silent >/dev/null && tar xzf sql.js-1.10.3.tgz)
cp "$TMP/package/dist/sql-asm-memory-growth.js" "$OUT/sql-asm.js"; rm -rf "$TMP"
node -e "
const fs=require('fs'),path=require('path');
const dir=path.join(process.argv[1],'drizzle');const files=fs.readdirSync(dir).filter(f=>f.endsWith('.sql')).sort();
fs.writeFileSync(path.join(process.argv[2],'test-migrations.mjs'),'// Migrations SQL du projet (drizzle/), pour la base de test.\nexport const migrations = '+JSON.stringify(files.map(f=>fs.readFileSync(path.join(dir,f),'utf8')))+';\n');
" "$ROOT" "$OUT"
cd "$OUT"
# Chemins d'images relatifs : la page peut être servie depuis un sous-dossier.
sed -i "s#'/speed-food-vehicle-logo.webp#'speed-food-vehicle-logo.webp#" car-logo.mjs
sed -i "s#'/characters-v2.webp#'characters-v2.webp#; s#\`/portrait-\${regular.id}-v2.webp#\`portrait-\${regular.id}-v2.webp#" characters.mjs
sed -i 's#"/habitue-\${regular.id}.webp#"habitue-${regular.id}.webp#' journal.mjs
sed -i 's#`/story-\${story.illustration || story.id}.webp#`story-${story.illustration || story.id}.webp#' local-stories.mjs
sed -i 's#"/portrait-christian-v2.webp#"portrait-christian-v2.webp#' index.html
sed -i "s#'/courier-portraits.webp#'courier-portraits.webp#; s#'/characters-v2.webp#'characters-v2.webp#g" styles.css
node -e "
const fs=require('fs');const t=process.argv[1];
let s=fs.readFileSync('index.html','utf8');
s=s.replace('  <title>Tournée Express</title>\n','  <title>Tournée Express</title>\n'+fs.readFileSync(t+'/head.html','utf8')).replace('</body>',fs.readFileSync(t+'/badge.html','utf8')+'</body>');
if(!s.includes('test-server.mjs')||!s.includes('test-badge'))throw Error('injection impossible');
fs.writeFileSync('index.html',s);
" "$ROOT/tools/test-page"
if grep -no "['\"\`(]/[a-z][a-z0-9-]*[\$.]" *.mjs *.css index.html | grep -v "//\|/api"; then echo "Chemins absolus restants ci-dessus : à corriger dans ce script." >&2; exit 1; fi
echo "Version de test prête dans $OUT ($(find . -type f | wc -l) fichiers)"
