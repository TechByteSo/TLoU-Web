const fs = require('node:fs/promises');
const path = require('node:path');
const { transform } = require('esbuild');
const generateImages = require('./images.cjs');

const root = path.resolve(__dirname, '..');
const output = path.join(root, 'dist');

async function build() {
  try { await fs.access(path.join(root, 'images/optimized/manifest.json')); }
  catch { await generateImages(); }
  // Only the generated directory of this checkout may be cleaned.
  if (path.dirname(output) !== root || path.basename(output) !== 'dist') throw new Error('Invalid output directory');
  const existing = await fs.lstat(output).catch(() => null);
  if (existing?.isSymbolicLink()) throw new Error('dist must not be a symbolic link');
  await fs.rm(output, { recursive: true, force: true });
  await fs.mkdir(output, { recursive: true });
  async function copy(file) {
    await fs.mkdir(path.dirname(path.join(output, file)), { recursive: true });
    await fs.copyFile(path.join(root, file), path.join(output, file));
  }
  await fs.cp(path.join(root, 'images/optimized'), path.join(output, 'images/optimized'), { recursive: true });
  for (const file of ['images/Icons/github_icon_128500.svg', 'images/Icons/telegram_black.svg',
    'images/Icons/LICENSE-octicons.txt', 'images/Icons/LICENSE-simple-icons.txt',
    'fonts/Oswald/static/Oswald-Bold.ttf', 'fonts/Oswald/OFL.txt', 'fonts/Roboto/Roboto-Regular.ttf', 'fonts/Roboto/LICENSE.txt',
    'fonts/the-last-of-us/The Last Of Us.ttf', 'fonts/the-last-of-us/LICENSE.md', 'fonts/the-last-of-us/README.md',
    'favicon.svg', 'robots.txt', 'sitemap.xml']) await copy(file);

  let originalBytes = 0;
  let minifiedBytes = 0;
  for (const file of ['index.html', 'characters.html', 'gallery.html', '404.html']) {
    let html = await fs.readFile(path.join(root, file), 'utf8');
    const assets = [...html.matchAll(/(?:src|href)="((?:scripts|styles)\/[^"?]+\.(?:js|css))"/g)].map(match => match[1]);
    for (const asset of new Set(assets)) {
      const target = asset.replace(/\.(js|css)$/, '.min.$1');
      const input = await fs.readFile(path.join(root, asset), 'utf8');
      const result = await transform(input, { loader: asset.endsWith('.css') ? 'css' : 'js', minify: true, target: ['es2022'], charset: 'utf8' });
      await fs.mkdir(path.dirname(path.join(output, target)), { recursive: true });
      await fs.writeFile(path.join(output, target), result.code);
      html = html.replaceAll(asset, target);
    }
    await fs.writeFile(path.join(output, file), html);
  }
  // Count each source asset once, even when shared between several pages.
  for (const folder of ['scripts', 'styles']) {
    const generated = await fs.readdir(path.join(output, folder));
    for (const name of generated) {
      minifiedBytes += (await fs.stat(path.join(output, folder, name))).size;
      originalBytes += (await fs.stat(path.join(root, folder, name.replace('.min.', '.')))).size;
    }
  }
  console.log(`Built dist. CSS/JS: ${originalBytes} → ${minifiedBytes} bytes. Nothing published.`);
}

if (require.main === module) build().catch(error => { console.error(error); process.exitCode = 1; });
module.exports = build;
