import http from 'http';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PIXEL_DIR = path.join(__dirname, 'PixelWorld');
const WEB2D_DIR = path.join(__dirname, 'Web2D');
const UNITY_DIR = path.join(__dirname, 'Builds', 'WebGL');
const ASSET_ROUTES = [
  { prefix: '/assets/sprites/', dir: path.join(__dirname, 'Assets', 'Resources', 'CharacterSprites') },
  { prefix: '/assets/portraits/', dir: path.join(__dirname, 'Assets', 'Resources', 'Portraits') },
  { prefix: '/assets/ui/', dir: path.join(__dirname, 'Assets', 'Resources', 'UI') },
  { prefix: '/assets/maps/', dir: path.join(__dirname, 'Assets', '_Project', 'Art', 'Maps') },
];
const PORT = process.env.PORT || 8095;

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.wasm': 'application/wasm',
  '.data': 'application/octet-stream',
  '.json': 'application/json',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.ico': 'image/x-icon',
  '.svg': 'image/svg+xml'
};

function resolveRequestPath(cleanUrl) {
  for (const r of ASSET_ROUTES) {
    if (cleanUrl.startsWith(r.prefix)) {
      const rel = cleanUrl.slice(r.prefix.length);
      const full = path.resolve(r.dir, rel);
      return full.startsWith(path.resolve(r.dir)) ? full : null;
    }
  }
  if (cleanUrl === '/hd' || cleanUrl.startsWith('/hd/')) {
    const rel = cleanUrl.replace(/^\/hd\/?/, '') || 'index.html';
    const full = path.resolve(WEB2D_DIR, rel);
    return full.startsWith(path.resolve(WEB2D_DIR)) ? full : null;
  }
  if (cleanUrl === '/unity' || cleanUrl.startsWith('/unity/')) {
    const rel = cleanUrl.replace(/^\/unity\/?/, '') || 'index.html';
    const full = path.resolve(UNITY_DIR, rel);
    return full.startsWith(path.resolve(UNITY_DIR)) ? full : null;
  }
  const rel = cleanUrl === '/' ? 'index.html' : cleanUrl.replace(/^\/+/, '');
  const full = path.resolve(PIXEL_DIR, rel);
  return full.startsWith(path.resolve(PIXEL_DIR)) ? full : null;
}

http.createServer((req, res) => {
  const cleanUrl = decodeURIComponent((req.url || '/').split('?')[0]);
  const fullPath = resolveRequestPath(cleanUrl);

  if (!fullPath || !fs.existsSync(fullPath) || fs.statSync(fullPath).isDirectory()) {
    res.writeHead(404);
    res.end('Not found');
    return;
  }

  const headers = { 'Cache-Control': 'no-store' };
  let baseName = fullPath;
  if (fullPath.endsWith('.gz')) {
    headers['Content-Encoding'] = 'gzip';
    baseName = fullPath.slice(0, -3);
  } else if (fullPath.endsWith('.br')) {
    headers['Content-Encoding'] = 'br';
    baseName = fullPath.slice(0, -3);
  }

  const ext = path.extname(baseName).toLowerCase();
  headers['Content-Type'] = MIME[ext] || 'application/octet-stream';

  res.writeHead(200, headers);
  fs.createReadStream(fullPath).pipe(res);
}).listen(PORT, () => {
  console.log(`\n⚔️  CỬU GIỚI KÝ (PIXEL OPEN-WORLD) đang chạy tại: http://localhost:${PORT}\n`);
});
