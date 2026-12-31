// Server PUTUS!: menyajikan halaman game dan meneruskan posisi serta skor
// antar pemain dalam satu room. Tidak ada database, tidak ada data yang disimpan.
const http = require('http'), fs = require('fs'), path = require('path'), crypto = require('crypto');
const { WebSocketServer } = require('ws');

const PORT = process.env.PORT || 3000;
const MAX_PLAYERS = 8;       // per room
const MAX_CONN = 1500;       // seluruh server
const MAX_BYTES = 2048;      // per pesan
const MAX_PER_SEC = 50;      // pesan per pemain

// Hanya berkas di daftar ini yang bisa dibuka dari luar.
const FILES = {
  '/': ['index.html', 'text/html; charset=utf-8'],
  '/net.js': ['net.js', 'text/javascript; charset=utf-8'],
};
for (const k in FILES) FILES[k][2] = fs.readFileSync(path.join(__dirname, FILES[k][0]));

const server = http.createServer((req, res) => {
  const url = req.url.split('?')[0];
  if (url === '/sehat') { res.writeHead(200); return res.end('ok'); }
  const f = FILES[url === '/index.html' ? '/' : url];
  if (!f || (req.method !== 'GET' && req.method !== 'HEAD')) { res.writeHead(404); return res.end('Tidak ada'); }
  res.writeHead(200, { 'Content-Type': f[1], 'Cache-Control': 'no-cache', 'X-Content-Type-Options': 'nosniff' });
  res.end(req.method === 'HEAD' ? undefined : f[2]);
});

const rooms = new Map();     // kode room -> Map(id -> { ws, p })
const tell = (ws, o) => { if (ws.readyState === 1 && ws.bufferedAmount < 262144) ws.send(JSON.stringify(o)); };
const others = (room, id, o) => { for (const [k, m] of room) if (k !== id) tell(m.ws, o); };

function leave(ws) {
  const room = rooms.get(ws.room), id = ws.id;
  ws.room = null;
  if (!room || !room.has(id) || room.get(id).ws !== ws) return;
  room.delete(id);
  if (room.size) others(room, id, { t: 'bye', id });
  else for (const [k, r] of rooms) if (r === room) rooms.delete(k);
}

const sameSite = req => {
  try { return !req.headers.origin || new URL(req.headers.origin).host === req.headers.host; } catch { return false; }
};
const wss = new WebSocketServer({ server, path: '/ws', maxPayload: MAX_BYTES, verifyClient: i => sameSite(i.req) && wss.clients.size < MAX_CONN });

wss.on('connection', ws => {
  ws.alive = true; ws.room = null; ws.id = null; ws.n = 0; ws.at = Date.now();
  ws.on('pong', () => { ws.alive = true; });
  ws.on('error', () => {});
  ws.on('close', () => leave(ws));
  ws.on('message', raw => {
    const now = Date.now();
    if (now - ws.at > 1000) { ws.at = now; ws.n = 0; }
    if (++ws.n > MAX_PER_SEC) return ws.close(1008, 'terlalu cepat');
    let m; try { m = JSON.parse(raw); } catch { return; }
    if (!m || typeof m !== 'object') return;

    if (m.t === 'join') {
      if (typeof m.r !== 'string' || !/^[A-Z]{4}$/.test(m.r) || typeof m.key !== 'string' || m.key.length < 16) return tell(ws, { t: 'no', why: 'bad' });
      if (ws.room) leave(ws);
      // Kunci rahasia pemain tidak pernah dikirim ke pemain lain, cuma hasil hash-nya.
      ws.id = crypto.createHash('sha256').update(m.key).digest('hex').slice(0, 16);
      let room = rooms.get(m.r);
      if (!room && m.must) return tell(ws, { t: 'no', why: 'none' });
      if (!room) rooms.set(m.r, room = new Map());
      const old = room.get(ws.id);
      if (!old && room.size >= MAX_PLAYERS) return tell(ws, { t: 'no', why: 'full' });
      ws.room = m.r;
      room.set(ws.id, { ws, p: old ? old.p : {} });
      if (old) { old.ws.room = null; old.ws.close(); }
      tell(ws, { t: 'in', r: m.r, id: ws.id, peers: [...room].filter(([k]) => k !== ws.id).map(([k, v]) => [k, v.p]) });
    } else if (m.t === 'p') {
      const room = rooms.get(ws.room), me = room && room.get(ws.id);
      if (!me || !m.p || typeof m.p !== 'object' || Array.isArray(m.p)) return;
      me.p = m.p;
      others(room, ws.id, { t: 'p', id: ws.id, p: m.p });
    } else if (m.t === 'leave') leave(ws);
  });
});

// Buang koneksi yang sudah mati.
setInterval(() => { for (const ws of wss.clients) { if (!ws.alive) { ws.terminate(); continue; } ws.alive = false; ws.ping(); } }, 25000);
server.listen(PORT, () => console.log('PUTUS! jalan di port ' + PORT));
