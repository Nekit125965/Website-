/* Start an isolated server, verify syntax and run the real integration suite. */
const fs = require('node:fs');
const path = require('node:path');
const { spawn, spawnSync } = require('node:child_process');
const ROOT = path.resolve(__dirname, '..');
process.chdir(ROOT);

async function main() {
  const files = ['server.cjs', ...fs.readdirSync('scripts').filter(file => file.endsWith('.cjs')).map(file => 'scripts/' + file), 'assets/local-runtime.js', 'assets/improved.js'];
  for (const file of files) {
    const result = spawnSync(process.execPath, ['--check', file], { stdio: 'inherit' });
    if (result.status !== 0) throw new Error('Syntax check failed: ' + file);
  }
  console.log('Syntax checks passed for ' + files.length + ' files.');

  const port = process.env.CI_PORT || '4183';
  const origin = 'http://127.0.0.1:' + port;
  const server = spawn(process.execPath, ['server.cjs'], {
    cwd: ROOT,
    env: { ...process.env, PORT: port },
    stdio: ['ignore', 'inherit', 'inherit'],
  });
  let serverError;
  server.on('error', error => { serverError = error; });
  try {
    let ready = false;
    for (let attempt = 0; attempt < 100; attempt++) {
      if (serverError) throw serverError;
      if (server.exitCode !== null) throw new Error('Test server exited before becoming ready.');
      try {
        const response = await fetch(origin + '/improved/', { signal: AbortSignal.timeout(1000) });
        if (response.ok) { await response.body?.cancel(); ready = true; break; }
      } catch {}
      await new Promise(resolve => setTimeout(resolve, 100));
    }
    if (!ready) throw new Error('Test server did not become ready.');
    const status = await new Promise((resolve, reject) => {
      const test = spawn(process.execPath, ['scripts/test.cjs'], {
        cwd: ROOT,
        env: { ...process.env, TEST_BASE_URL: origin },
        stdio: 'inherit',
      });
      test.on('error', reject);
      test.on('exit', code => resolve(code ?? 1));
    });
    if (status !== 0) throw new Error('Integration tests failed (exit ' + status + ').');
  } finally {
    server.kill('SIGTERM');
  }
}
main().catch(error => { console.error(error.message); process.exitCode = 1; });
