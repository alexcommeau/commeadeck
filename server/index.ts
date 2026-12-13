import express from 'express';
import httpProxy from 'http-proxy';
import { createServer } from 'node:http';
import { networkInterfaces } from 'node:os';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const PORT = Number(process.env.PORT ?? 3455);
const OBS_URL = process.env.OBS_URL ?? 'ws://127.0.0.1:4455';
const distDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'dist');

const app = express();
app.use(express.static(distDir));
app.use((_req, res) => res.sendFile(path.join(distDir, 'index.html')));

const proxy = httpProxy.createProxyServer({ target: OBS_URL, ws: true });
proxy.on('error', (err, _req, target) => {
  console.error('[obs proxy]', err.message);
  // target is a Socket for WebSocket upgrades
  if (target && 'destroy' in target) target.destroy();
});

const server = createServer(app);
server.on('upgrade', (req, socket, head) => {
  if (req.url?.startsWith('/obs')) {
    req.url = '/';
    proxy.ws(req, socket, head);
  } else {
    socket.destroy();
  }
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`CommeaDeck prêt — OBS relayé depuis ${OBS_URL}`);
  console.log(`  Local :   http://localhost:${PORT}`);
  for (const nets of Object.values(networkInterfaces())) {
    for (const n of nets ?? []) {
      if (n.family === 'IPv4' && !n.internal) console.log(`  Réseau :  http://${n.address}:${PORT}`);
    }
  }
});
