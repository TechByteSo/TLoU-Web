const { spawnSync } = require('node:child_process');
const build = require('./build.cjs');

build().then(() => {
  const result = spawnSync(process.execPath, [require.resolve('@playwright/test/cli'), 'test', ...process.argv.slice(2)], {
    stdio: 'inherit', env: { ...process.env, TEST_DIST: '1' }, windowsHide: true
  });
  if (result.error) throw result.error;
  process.exitCode = result.status ?? 1;
}).catch(error => { console.error(error); process.exitCode = 1; });
