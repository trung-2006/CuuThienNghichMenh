import http from 'http';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const BUILD_DIR = path.join(__dirname, 'Builds', 'WebGL');
const PORT = process.env.PORT || 8095;

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.wasm': 'application/wasm',
  '.data': 'application/octet-stream',
  '.json': 'application/json',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.svg': 'image/svg+xml'
};

http.createServer((req, res) => {
  const cleanUrl = decodeURIComponent((req.url || '/').split('?')[0]);
  const rel = cleanUrl === '/' ? 'index.html' : cleanUrl.replace(/^\/+/, '');
  const fullPath = path.join(BUILD_DIR, rel);

  if (!fullPath.startsWith(BUILD_DIR) || !fs.existsSync(fullPath) || fs.statSync(fullPath).isDirectory()) {
    res.writeHead(404);
    res.end('Not found');
    return;
  }

  const headers = { 'Cache-Control': 'no-cache' };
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
  console.log(`\n⚔️  CỬU THIÊN NGHỊCH MỆNH (UNITY 6.7 URP 3D WEBGL) đang chạy tại: http://localhost:${PORT}\n`);
});
