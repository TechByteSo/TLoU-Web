const path = require('node:path');
const { spawn } = require('node:child_process');

const url = new URL(process.argv[2] || 'https://techbyteso.github.io/TLoU-Web/');
if (url.protocol !== 'https:' && url.hostname !== '127.0.0.1') throw new Error('Use HTTPS for the public site');
const child = spawn(process.execPath, [path.join(path.dirname(require.resolve('@playwright/test/package.json')), 'cli.js'), 'test'], {
  env: { ...process.env, TEST_BASE_URL: url.href }, stdio: 'inherit', windowsHide: true
});
child.once('error', error => { console.error(error); process.exitCode = 1; });
child.once('exit', code => { process.exitCode = code ?? 1; });
