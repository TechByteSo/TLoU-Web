/** Explicitly refresh the documented official source images. Builds use local files. */
const fs = require('node:fs/promises');
const path = require('node:path');
const { createHash } = require('node:crypto');
const sharp = require('sharp');

(async () => {
  const directory = path.resolve(__dirname, '../images/sources');
  const manifestPath = path.join(directory, 'manifest.json');
  const manifest = JSON.parse(await fs.readFile(manifestPath, 'utf8'));
  for (const asset of manifest.assets) {
    const url = new URL(asset.url);
    const target = path.resolve(directory, asset.file);
    const relative = path.relative(directory, target);
    if (url.protocol !== 'https:' || url.hostname !== 'gmedia.playstation.com' || relative.startsWith('..') || path.isAbsolute(relative)) throw new Error('Invalid source asset');
    const response = await fetch(url, { signal: AbortSignal.timeout(30000) });
    if (!response.ok || !response.headers.get('content-type')?.startsWith('image/')) throw new Error(`Image request failed: ${asset.key}, HTTP ${response.status}`);
    const data = Buffer.from(await response.arrayBuffer());
    const metadata = await sharp(data).metadata();
    await fs.mkdir(path.dirname(target), { recursive: true });
    await fs.writeFile(target, data);
    asset.sha256 = createHash('sha256').update(data).digest('hex');
    asset.width = metadata.width;
    asset.height = metadata.height;
    asset.retrieved = new Date().toISOString().slice(0, 10);
    console.log(`${asset.key}: ${metadata.width}×${metadata.height}`);
  }
  await fs.writeFile(manifestPath, JSON.stringify(manifest, null, 2) + '\n');
})().catch(error => { console.error(error); process.exitCode = 1; });
