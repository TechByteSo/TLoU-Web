const http = require('node:http');
const fs = require('node:fs/promises');
const path = require('node:path');

const root = path.resolve(__dirname, '..', process.argv[2] || '.');
const port = Number(process.env.PORT || 4173);
const mount = '/TLoU-Web';
const types = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json', '.svg': 'image/svg+xml', '.jpg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.ttf': 'font/ttf', '.txt': 'text/plain', '.xml': 'application/xml' };

http.createServer(async (request, response) => {
  if (!['GET', 'HEAD'].includes(request.method)) { response.writeHead(405); response.end(); return; }
  try {
    let url = decodeURIComponent(new URL(request.url, 'http://localhost').pathname);
    if (url === '/') { response.writeHead(302, { Location: `${mount}/` }); response.end(); return; }
    if (url.startsWith(`${mount}/`)) url = url.slice(mount.length);
    if (url.endsWith('/')) url += 'index.html';
    const file = path.resolve(root, '.' + url);
    const relative = path.relative(root, file).replaceAll('\\', '/');
    const allowed = /^(?:images\/|fonts\/|styles\/|scripts\/|(?:index|characters|gallery|404)\.html$|favicon\.svg$|robots\.txt$|sitemap\.xml$)/.test(relative);
    if (relative.startsWith('..') || !allowed) throw new Error('Not found');
    const data = await fs.readFile(file);
    response.writeHead(200, { 'Content-Type': types[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
    response.end(request.method === 'HEAD' ? undefined : data);
  } catch {
    const data = await fs.readFile(path.join(root, '404.html'));
    response.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' });
    response.end(request.method === 'HEAD' ? undefined : data);
  }
}).listen(port, '127.0.0.1', () => console.log(`Preview: http://127.0.0.1:${port}${mount}/ (${root})`));
