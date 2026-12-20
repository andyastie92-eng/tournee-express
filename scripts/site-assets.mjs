import { readdir, readFile } from 'node:fs/promises';

export async function loadAssets() {
  const names = await readdir('public');
  return Object.fromEntries(await Promise.all(names.map(async name => {
    const file = `public/${name}`;
    const asset = name.endsWith('.webp')
      ? { base64: (await readFile(file)).toString('base64') }
      : await readFile(file, 'utf8');
    return [`/${name}`, asset];
  })));
}
