/* Test the actual static export, including project-path routing and browser MIME rules. */
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const assert = require('node:assert/strict');
const { chromium } = require('./deps.cjs')('playwright');
const ROOT = path.resolve(__dirname, '..');
process.chdir(ROOT);
const OUT = path.join(ROOT, '_site');
const types = { '.html': 'text/html', '.css': 'text/css', '.js': 'application/javascript', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.avif': 'image/avif', '.svg': 'image/svg+xml', '.woff': 'font/woff', '.woff2': 'font/woff2', '.ttf': 'font/ttf', '.mp4': 'video/mp4', '.ico': 'image/x-icon' };

async function main() {
  const live = process.env.LIVE_PAGES_URL;
  const metadata = JSON.parse(fs.readFileSync(path.join(OUT, 'export.json'), 'utf8'));
  const prefix = metadata.base;
  let server;
  if (!live) {
    server = http.createServer((req, res) => {
      const url = new URL(req.url, 'http://localhost');
      if (!['GET', 'HEAD'].includes(req.method)) { res.writeHead(405); return res.end(); }
      if (!url.pathname.startsWith(prefix + '/')) { res.writeHead(404); return res.end(); }
      let file = path.resolve(OUT, '.' + decodeURIComponent(url.pathname.slice(prefix.length)));
      if (!file.startsWith(OUT + path.sep) && file !== OUT) { res.writeHead(403); return res.end(); }
      if (fs.existsSync(file) && fs.statSync(file).isDirectory()) file = path.join(file, 'index.html');
      if (!fs.existsSync(file)) { res.writeHead(404); return res.end('Not found'); }
      const size = fs.statSync(file).size;
      const headers = { 'Content-Type': types[path.extname(file)] || 'application/octet-stream', 'X-Content-Type-Options': 'nosniff', 'Accept-Ranges': 'bytes' };
      const range = /^bytes=(\d+)-(\d*)$/.exec(req.headers.range || '');
      if (range) {
        const start = Number(range[1]), end = range[2] ? Math.min(Number(range[2]), size - 1) : size - 1;
        if (start >= size) { res.writeHead(416); return res.end(); }
        res.writeHead(206, { ...headers, 'Content-Range': `bytes ${start}-${end}/${size}`, 'Content-Length': end - start + 1 });
        return fs.createReadStream(file, { start, end }).pipe(res);
      }
      res.writeHead(200, { ...headers, 'Content-Length': size });
      if (req.method === 'HEAD') return res.end();
      fs.createReadStream(file).pipe(res);
    });
    await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  }
  const origin = live ? new URL(live).origin : 'http://127.0.0.1:' + server.address().port;
  const base = live ? live.replace(/\/$/, '') : origin + prefix;
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  const page = await browser.newPage({ reducedMotion: 'reduce', locale: 'en-US' });
  const report = { date: new Date().toISOString(), base, live: !!live, pages: [], errors: [], missing: [], outsideMount: [], checks: [] };
  page.on('pageerror', error => report.errors.push(error.message));
  page.on('response', response => { if (response.status() >= 400) report.missing.push({ url: response.url(), status: response.status() }); });
  page.on('request', request => { if (!request.url().startsWith(base + '/') && !/^(data:|blob:)/.test(request.url())) report.outsideMount.push(request.url()); });
  try {
    const manifest = JSON.parse(fs.readFileSync('docs/capture-manifest.json', 'utf8'));
    const routes = live ? ['/', '/lv/', '/reviews/', '/resources/'] : manifest.pages.map(p => p.route);
    for (const viewport of [{ width: 1440, height: 1000 }, { width: 768, height: 1024 }, { width: 390, height: 844 }]) {
      if (live && viewport.width === 768) continue;
      await page.setViewportSize(viewport);
      for (const route of routes) {
        const response = await page.goto(base + '/improved' + route, { waitUntil: 'networkidle' });
        assert.equal(response.status(), 200);
        const dimensions = await page.evaluate(() => ({ width: innerWidth, actual: document.documentElement.scrollWidth }));
        assert.ok(dimensions.actual <= dimensions.width + 1, 'Horizontal overflow on ' + route);
        report.pages.push({ route, viewport });
      }
    }
    report.checks.push('Published route matrix');
    await page.goto(base + '/#growth-lab', { waitUntil: 'networkidle' });
    assert.ok(page.url().startsWith(base + '/improved/'));
    assert.equal(await page.locator('#out-roi').evaluate(el => el.value), '500%');
    await page.locator('#roi-cpl').fill('100');
    assert.equal(await page.locator('#out-roi').evaluate(el => el.value), '200%');
    report.checks.push('Root redirect, mount path and ROI');
    await page.locator('#tab-services').click();
    for (let i = 0; i < 3; i++) await page.locator('.gl-next').click();
    assert.ok(await page.locator('.gl-recommend').isVisible());
    const download = page.waitForEvent('download');
    await page.locator('.gl-download').click();
    assert.equal((await download).suggestedFilename(), 'sharpify-growth-plan.txt');
    report.checks.push('Service recommendation and download');
    await page.locator('#tab-cases').click();
    await page.locator('[data-filter=services]').click();
    assert.equal(await page.locator('.gl-case-card').count(), 1);
    await page.locator('.gl-case-card').click();
    assert.ok(await page.locator('.gl-story-dialog').isVisible());
    await page.keyboard.press('Escape');
    report.checks.push('Case filtering and dialog');
    await page.locator('.gl-theme').click();
    await page.reload({ waitUntil: 'networkidle' });
    assert.equal(await page.locator('html').getAttribute('data-theme'), 'light');
    await page.locator('.gl-theme').click();
    report.checks.push('Persistent theme');
    await page.setViewportSize({ width: 1440, height: 1000 });
    await page.locator('.sf-hdr a[href="' + prefix + '/improved/lv/"]').click();
    await page.waitForLoadState('networkidle');
    assert.match(await page.locator('#gl-title').innerText(), /Mazāk minējumu/);
    await page.goto(base + '/improved/reviews/?lang=en', { waitUntil: 'networkidle' });
    await page.locator('.v-card').first().click();
    assert.ok(await page.locator('.local-testimonial').isVisible());
    await page.keyboard.press('Escape');
    report.checks.push('Language switch and local testimonial preview');
    await page.goto(base + '/improved/', { waitUntil: 'networkidle' });
    const video = await page.locator('video').first().getAttribute('src');
    assert.ok(video.startsWith(prefix + '/assets/'));
    const metadataResponse = await page.request.head(origin + video);
    assert.equal(metadataResponse.status(), 200);
    assert.match(metadataResponse.headers()['content-type'], /video\/mp4/);
    report.checks.push('Video URL and hosted MIME type');
    await page.locator('#growth-lab').scrollIntoViewIfNeeded();
    fs.mkdirSync('test-results', { recursive: true });
    await page.screenshot({ path: 'test-results/pages-' + (live ? 'live' : 'local') + '-desktop.png' });
    assert.deepEqual(report.errors, []);
    assert.deepEqual(report.missing, []);
    assert.deepEqual(report.outsideMount, []);
    report.checks.push('No runtime errors, missing assets or requests outside project path');
    report.passed = true;
    console.log('Pages checks passed: ' + report.pages.length + ' route loads and ' + report.checks.length + ' feature checks.');
  } finally {
    fs.mkdirSync('test-results', { recursive: true });
    fs.writeFileSync('test-results/pages-' + (live ? 'live' : 'local') + '-report.json', JSON.stringify(report, null, 2));
    await browser.close();
    if (server) { server.closeAllConnections(); await new Promise(resolve => server.close(resolve)); }
  }
}
main().catch(error => { console.error(error); process.exitCode = 1; });
