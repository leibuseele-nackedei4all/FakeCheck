import 'dotenv/config';
import http from 'node:http';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { readFile, stat } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { aiConfigured, runSiftCheck } from './server/sift.js';

const root = path.dirname(fileURLToPath(import.meta.url));
const dist = path.join(root, 'dist');
const isProduction = process.env.NODE_ENV === 'production';
const port = Number(process.env.PORT || 3000);
const shareStore = new Map();
let vite;

if (!isProduction) {
  const { createServer } = await import('vite');
  vite = await createServer({
    root,
    server: { middlewareMode: true },
    appType: 'spa',
  });
}

const mimeTypes = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
};

function sendJson(res, status, payload) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  });
  res.end(JSON.stringify(payload));
}

async function readBody(req, maxBytes = 32768) {
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > maxBytes) {
      const error = new Error('Die Anfrage ist zu groß.');
      error.status = 413;
      throw error;
    }
    chunks.push(chunk);
  }
  return Buffer.concat(chunks).toString('utf8');
}

function parseMultipart(body, contentType) {
  const boundary = contentType.match(/boundary=(?:"([^"]+)"|([^;]+))/i);
  if (!boundary) return {};
  const marker = `--${boundary[1] || boundary[2]}`;
  const fields = {};
  for (const part of body.split(marker)) {
    const headerEnd = part.indexOf('\r\n\r\n');
    if (headerEnd < 0) continue;
    const headers = part.slice(0, headerEnd);
    const name = headers.match(/\bname="([^"]+)"/i)?.[1];
    if (!name) continue;
    fields[name] = part.slice(headerEnd + 4).replace(/\r\n$/, '').trim();
  }
  return fields;
}

async function handleShareTarget(req, res) {
  const contentType = req.headers['content-type'] || '';
  const body = await readBody(req, 65536);
  const fields = contentType.includes('application/x-www-form-urlencoded')
    ? Object.fromEntries(new URLSearchParams(body))
    : parseMultipart(body, contentType);
  const token = randomUUID();
  shareStore.set(token, {
    title: String(fields.title || '').slice(0, 500),
    text: String(fields.text || '').slice(0, 16000),
    url: String(fields.url || '').slice(0, 2048),
    expires: Date.now() + 5 * 60 * 1000,
  });
  res.writeHead(303, { Location: `/share-target?shared=${token}` });
  res.end();
}

async function serveStatic(req, res) {
  let pathname;
  try {
    pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
  } catch {
    res.writeHead(400);
    res.end('Bad request');
    return;
  }
  if (pathname === '/share-target') pathname = '/index.html';
  if (pathname === '/') pathname = '/index.html';
  let filePath = path.resolve(dist, `.${pathname}`);
  if (filePath !== dist && !filePath.startsWith(`${dist}${path.sep}`)) {
    res.writeHead(403);
    res.end('Forbidden');
    return;
  }
  try {
    const info = await stat(filePath);
    if (info.isDirectory()) filePath = path.join(filePath, 'index.html');
    const content = await readFile(filePath);
    const extension = path.extname(filePath);
    res.writeHead(200, {
      'Content-Type': mimeTypes[extension] || 'application/octet-stream',
      'Cache-Control': extension === '.html' || filePath.endsWith('sw.js') ? 'no-cache' : 'public, max-age=3600',
    });
    res.end(content);
  } catch {
    // SPA fallback for client-side routes; missing assets still get a useful 404.
    if (path.extname(pathname)) {
      res.writeHead(404);
      res.end('Not found');
      return;
    }
    try {
      const content = await readFile(path.join(dist, 'index.html'));
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-cache' });
      res.end(content);
    } catch {
      res.writeHead(503, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Build missing. Run npm run build first.');
    }
  }
}

async function handleApi(req, res, url) {
  if (url.pathname === '/api/health' && req.method === 'GET') {
    sendJson(res, 200, {
      ok: true,
      service: 'FakeCheck',
      method: 'SIFT',
      aiConfigured: aiConfigured(),
      searchEnabled: process.env.SEARCH_ENABLED !== 'false',
      shareTarget: true,
    });
    return true;
  }
  if (url.pathname === '/api/check' && req.method === 'POST') {
    const body = await readBody(req);
    let input;
    try {
      input = JSON.parse(body || '{}');
    } catch {
      const error = new Error('Der Anfragebody muss gültiges JSON sein.');
      error.status = 400;
      throw error;
    }
    const report = await runSiftCheck(input);
    sendJson(res, 200, report);
    return true;
  }
  const shareMatch = url.pathname.match(/^\/api\/share\/([a-f0-9-]+)$/i);
  if (shareMatch && req.method === 'GET') {
    const token = shareMatch[1];
    const shared = shareStore.get(token);
    if (!shared || shared.expires < Date.now()) {
      shareStore.delete(token);
      sendJson(res, 404, { error: 'Diese geteilte Auswahl ist nicht mehr verfügbar.' });
      return true;
    }
    shareStore.delete(token);
    const { expires, ...payload } = shared;
    sendJson(res, 200, payload);
    return true;
  }
  return false;
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url || '/', 'http://localhost');
  try {
    if (url.pathname === '/share-target' && req.method === 'POST') {
      await handleShareTarget(req, res);
      return;
    }
    if (url.pathname.startsWith('/api/')) {
      const handled = await handleApi(req, res, url);
      if (!handled) sendJson(res, 404, { error: 'API-Endpunkt nicht gefunden.' });
      return;
    }
    if (!isProduction && vite) {
      vite.middlewares(req, res, () => serveStatic(req, res));
      return;
    }
    await serveStatic(req, res);
  } catch (error) {
    console.error(`[FakeCheck] ${error.message}`);
    if (!res.headersSent) {
      sendJson(res, error.status || 500, {
        error: error.status ? error.message : 'Die Prüfung konnte nicht abgeschlossen werden. Bitte versuche es erneut.',
      });
    } else {
      res.end();
    }
  }
});

server.listen(port, '0.0.0.0', () => {
  console.log(`FakeCheck läuft auf http://0.0.0.0:${port} (${isProduction ? 'Production' : 'Development'})`);
  console.log(`KI-Bewertung: ${aiConfigured() ? 'konfiguriert' : 'nicht konfiguriert – geführter SIFT-Modus'}`);
});
