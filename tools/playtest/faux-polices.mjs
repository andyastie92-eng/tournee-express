// Faux serveur Google Fonts pour mesurer le chargement des polices hors ligne.
// Usage : node tools/playtest/faux-polices.mjs LATENCE_MS FICHIER_POLICE
// Écoute en HTTPS (certificat autosigné) sur 127.0.0.1:8443 et répond pour fonts.googleapis.com et
// fonts.gstatic.com (Chrome : --host-resolver-rules="MAP fonts.googleapis.com:443 127.0.0.1:8443,
// MAP fonts.gstatic.com:443 127.0.0.1:8443" --ignore-certificate-errors).
// Chaque nouvelle connexion attend 2 × LATENCE (TCP + TLS), chaque requête 1 × LATENCE :
// c'est ce coût d'ouverture que le preconnect permet d'avancer. Valeurs indicatives.
import { createServer as createTls } from 'node:https';
import { createServer as createTcp, connect } from 'node:net';
import { execFileSync } from 'node:child_process';
import { readFileSync, mkdtempSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';

const LAT = Number(process.argv[2] ?? 150);
const font = readFileSync(process.argv[3]);
const dir = mkdtempSync(join(tmpdir(), 'polices-'));
execFileSync('openssl', ['req', '-x509', '-newkey', 'rsa:2048', '-nodes', '-days', '2', '-subj', '/CN=fonts',
  '-keyout', join(dir, 'k.pem'), '-out', join(dir, 'c.pem')], { stdio: 'ignore' });
const families = [['Bricolage Grotesque', '600 800'], ['DM Sans', '400 800'], ['IBM Plex Mono', '500'], ['IBM Plex Mono', '600'], ['IBM Plex Mono', '700']];
const css = families.map(([family, weight], i) => `@font-face{font-family:'${family}';font-style:normal;font-weight:${weight};font-display:swap;src:url(https://fonts.gstatic.com/s/f${i}.woff2);}`).join('\n');
const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
const tls = createTls({ key: readFileSync(join(dir, 'k.pem')), cert: readFileSync(join(dir, 'c.pem')) }, async (req, res) => {
  await wait(LAT);
  const cors = { 'access-control-allow-origin': '*', 'cache-control': 'no-store' };
  if (req.headers.host?.startsWith('fonts.googleapis.com')) { res.writeHead(200, { ...cors, 'content-type': 'text/css' }); res.end(css); }
  else { res.writeHead(200, { ...cors, 'content-type': 'font/woff2' }); res.end(font); }
}).listen(0, '127.0.0.1', () => {
  const inner = tls.address().port;
  createTcp(async socket => {
    socket.pause(); await wait(2 * LAT);
    const target = connect(inner, '127.0.0.1', () => { socket.pipe(target); target.pipe(socket); socket.resume(); });
    socket.on('error', () => target.destroy()); target.on('error', () => socket.destroy());
  }).listen(8443, '127.0.0.1', () => console.log(`Faux Google Fonts sur 127.0.0.1:8443, latence ${LAT} ms`));
});
