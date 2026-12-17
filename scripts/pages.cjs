/* Export only the working improved site and assets for a GitHub project Pages URL. */
const fs = require('node:fs/promises');
const path = require('node:path');
const ROOT = path.resolve(__dirname, '..');
const OUT = path.resolve(ROOT, '_site');
const CSP = "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:; media-src 'self' blob:; connect-src 'self'; frame-src 'none'; object-src 'none'; form-action 'none'; base-uri 'self'";
async function files(dir) {
  const result = [];
  for (const entry of await fs.readdir(dir, { withFileTypes: true })) {
    const file = path.join(dir, entry.name);
    if (entry.isSymbolicLink()) throw new Error('Pages export cannot include symlinks: ' + file);
    if (entry.isDirectory()) result.push(...await files(file));
    else if (entry.isFile()) result.push(file);
  }
  return result;
}
const escaped = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

async function main() {
  const rawBase = process.env.BASE_PATH ?? '/Website-';
  const base = rawBase === '/' ? '' : rawBase.replace(/\/$/, '');
  if (base && !/^\/[A-Za-z0-9._-]+$/.test(base)) throw new Error('BASE_PATH must be a single safe path segment.');
  // Only this generated directory can be removed, never a caller-provided path.
  if (OUT !== path.join(ROOT, '_site') || !OUT.startsWith(ROOT + path.sep)) throw new Error('Unsafe export directory.');
  await fs.rm(OUT, { recursive: true, force: true });
  await fs.mkdir(OUT, { recursive: true });
  const manifest = JSON.parse(await fs.readFile(path.join(ROOT, 'docs/capture-manifest.json'), 'utf8'));
  const types = new Map(manifest.assets.filter(a => a.size).map(a => [a.path, a.type]));
  const assetFiles = await files(path.join(ROOT, 'assets'));
  const mapping = new Map();
  const destinations = new Set();
  for (const file of assetFiles) {
    const relative = path.relative(ROOT, file).split(path.sep).join('/');
    const mime = types.get(relative) || '';
    let target = relative;
    if (/javascript/.test(mime) && !/\.(?:m?js)$/.test(target)) target += '.js';
    if (/text\/css/.test(mime) && !target.endsWith('.css')) target += '.css';
    if (/image\/jpeg/.test(mime) && !/\.jpe?g$/i.test(target)) target += '.jpg';
    if (destinations.has(target)) throw new Error('Duplicate Pages asset: ' + target);
    destinations.add(target);
    mapping.set('/' + relative, '/' + target);
  }
  const matchAsset = new RegExp([...mapping.keys()].sort((a, b) => b.length - a.length).map(escaped).join('|'), 'g');
  const rebase = text => text.replace(matchAsset, source => base + mapping.get(source)).replace(/(["'`])\/(assets|improved|original)\//g, '$1' + base + '/$2/');
  for (const file of assetFiles) {
    const relative = path.relative(ROOT, file).split(path.sep).join('/');
    const destination = path.join(OUT, mapping.get('/' + relative).slice(1));
    await fs.mkdir(path.dirname(destination), { recursive: true });
    if (/\.css$|\.js$|\.js\.download$/.test(relative) || /text\/css|javascript/.test(types.get(relative) || '')) {
      let text = await fs.readFile(file, 'utf8');
      // These scripts use the injected mount path and need no literal path rewriting.
      if (!['assets/local-runtime.js', 'assets/improved.js'].includes(relative)) text = rebase(text);
      await fs.writeFile(destination, text);
    } else await fs.copyFile(file, destination);
  }
  for (const page of manifest.pages) {
    const relative = 'improved' + page.route + (page.route.endsWith('/') ? 'index.html' : '/index.html');
    let html = rebase(await fs.readFile(path.join(ROOT, relative), 'utf8'));
    html = html.replace(/<head\b[^>]*>/i, match => match + '<meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="' + CSP + '"><script>window.SHARPIFY_BASE_PATH=' + JSON.stringify(base) + ';</script>');
    const destination = path.join(OUT, relative);
    await fs.mkdir(path.dirname(destination), { recursive: true });
    await fs.writeFile(destination, html);
  }
  const start = base + '/improved/';
  await fs.writeFile(path.join(OUT, 'index.html'), '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><meta http-equiv="Content-Security-Policy" content="' + CSP + '"><meta http-equiv="refresh" content="0;url=' + start + '"><title>Sharpify — local demo</title><script>location.replace(' + JSON.stringify(start) + '+location.search+location.hash)</script></head><body><a href="' + start + '">Open Sharpify demo</a></body></html>');
  await fs.writeFile(path.join(OUT, '.nojekyll'), '');
  await fs.writeFile(path.join(OUT, 'robots.txt'), 'User-agent: *\nDisallow: /\n');
  await fs.writeFile(path.join(OUT, '404.html'), '<!doctype html><html lang="en"><meta charset="utf-8"><title>Page not found</title><h1>Page not found</h1><a href="' + start + '">Return to Sharpify</a></html>');
  const summary = { base, pages: manifest.pages.length, assets: assetFiles.length, output: '_site' };
  await fs.writeFile(path.join(OUT, 'export.json'), JSON.stringify(summary));
  console.log(JSON.stringify(summary));
}
main().catch(error => { console.error(error); process.exitCode = 1; });
