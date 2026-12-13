const fs = require('node:fs/promises');
const path = require('node:path');
const sharp = require('sharp');

const root = path.resolve(__dirname, '..');
const output = path.join(root, 'images/optimized');

async function generate() {
  const manifest = {};
  async function variants(input, name, widths, extract) {
    await fs.mkdir(path.dirname(path.join(output, name)), { recursive: true });
    for (const width of widths) {
      const base = `${name}-${width}`;
      // Apply documented poster crops. Author screenshots are only resized;
      // card framing belongs to CSS, while dialogs retain the complete image.
      const source = sharp(path.join(root, input));
      if (extract) source.extract(extract);
      source.resize({ width, withoutEnlargement: true });
      const info = await source.clone().webp({ quality: 82 }).toFile(path.join(output, `${base}.webp`));
      await source.clone().flatten({ background: '#0a0a0a' }).jpeg({ quality: 82, mozjpeg: true }).toFile(path.join(output, `${base}.jpg`));
      manifest[base] = { width: info.width, height: info.height };
    }
  }
  for (let number = 1; number <= 15; number++) {
    await variants(`images/Gallery/fallback/${number}.png`, `gallery/${number}`, [400, 800, 1600]);
  }
  console.log('Gallery: thumbnails and full-size variants generated.');
  const sources = JSON.parse(await fs.readFile(path.join(root, 'images/sources/manifest.json'), 'utf8'));
  for (const asset of sources.characters.assets) {
    await variants(asset.file, asset.key, [400, 800]);
  }
  for (const asset of sources.assets) {
    const widths = asset.key.startsWith('index/') ? [600, 1200]
      : asset.key === 'background/intro' ? [800, 1920] : [1920];
    await variants(`images/sources/${asset.file}`, asset.key, widths, asset.extract);
    if (asset.mobileExtract) {
      await variants(`images/sources/${asset.file}`, `${asset.key}-mobile`, [800], asset.mobileExtract);
    }
  }
  await fs.writeFile(path.join(output, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n');
  console.log('Images generated. All original files were preserved.');
}

if (require.main === module) generate().catch(error => { console.error(error); process.exitCode = 1; });
module.exports = generate;
