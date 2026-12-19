// Only built sample pages and static assets can be read from this server.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';

const [host = '127.0.0.1', port = '4384', slug='admin'] = process.argv.slice(2);
if (!/^[a-z0-9-]+$/.test(slug)) throw Error('Invalid path');
const base = '/' + slug + '/';
const mime = {html:'text/html; charset=utf-8', css:'text/css',js:'text/javascript',svg:'image/svg+xml',
  webp:'image/webp',gif:'image/gif',png:'image/png',woff2:'font/woff2'};
createServer(async (req,res) => {
  const path = req.url.split('?')[0];
  res.setHeader('Cache-Control','no-store');
  res.setHeader('Content-Security-Policy',"default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; object-src 'none'; connect-src 'none'; form-action 'none'; frame-ancestors 'none'; base-uri 'none'");
  res.setHeader('X-Content-Type-Options','nosniff');
  const file = path.startsWith(base) ? path.slice(base.length) || 'index.html' : '';
  if (!['GET','HEAD'].includes(req.method) || !/^(index\.html|tillo_icon\.png|assets\/[\w.-]+\.(?:png|gif|webp|svg|woff2|js|css))$/.test(file)) {
    return res.writeHead(404).end();
  }
  try {
    const bytes = await readFile(new URL('./.showcase/dist/' + file,import.meta.url));
    res.writeHead(200,{'Content-Type':mime[file.split('.').pop()]});
    res.end(req.method === 'HEAD' ? undefined : bytes);
  } catch { res.writeHead(404).end(); }
}).listen(Number(port),host,()=>console.log('http://' + host + ':' + port + base));
