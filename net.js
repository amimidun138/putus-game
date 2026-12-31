/* Sambungan ke server tanding. Game memakainya lewat window.putusNet:
   join(kode, harusAda) -> room dengan presence(), peers(), onPeers(), leave(). */
(() => {
  const key = Array.from(crypto.getRandomValues(new Uint8Array(16)), b => b.toString(16).padStart(2, '0')).join('');
  const url = () => (location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host + '/ws';
  const fail = code => Object.assign(new Error(code), { code });

  function join(code, must) {
    return new Promise((ok, no) => {
      let ws, open = false, closed = false, id = null, mine = {}, timer = null, tries = 0, lostAt = 0;
      const all = new Map(), subs = [], errs = [];
      const peer = (k, p) => ({ peer: k, sameTab: k === id, kind: 'viewer', presence: p });
      const fire = (joined, left) => { const peers = [...all.values()]; for (const f of subs) f({ peers, joined, left }); };
      const flush = () => { timer = null; if (open) ws.send(JSON.stringify({ t: 'p', p: mine })); };
      const push = () => { if (!timer) timer = setTimeout(flush, 40); };
      const room = {
        presence: async patch => { mine = { ...mine }; for (const k in patch) patch[k] === null ? delete mine[k] : mine[k] = patch[k]; if (id) all.set(id, peer(id, mine)); push(); },
        peers: () => [...all.values()],
        onPeers: (f, e) => { subs.push(f); if (e) errs.push(e); setTimeout(() => f({ peers: room.peers(), joined: room.peers(), left: [] }), 0); },
        leave: async () => { closed = true; clearTimeout(timer); subs.length = errs.length = 0; if (open) ws.send('{"t":"leave"}'); ws.close(); },
      };
      const giveUp = c => { if (closed) return; closed = true; if (id) errs.forEach(e => e({ code: c })); else no(fail(c)); };
      function dial() {
        ws = new WebSocket(url());
        const slow = setTimeout(() => ws.close(), 12000);
        ws.onopen = () => ws.send(JSON.stringify({ t: 'join', r: code, key, must: !!must && !id }));
        ws.onmessage = ev => {
          let m; try { m = JSON.parse(ev.data); } catch { return; }
          if (m.t === 'in') {
            clearTimeout(slow); open = true; tries = 0; const first = !id; id = m.id;
            const now = new Set(m.peers.map(x => x[0])), left = [...all.values()].filter(x => x.peer !== id && !now.has(x.peer));
            left.forEach(x => all.delete(x.peer)); all.set(id, peer(id, mine)); m.peers.forEach(([k, p]) => all.set(k, peer(k, p)));
            if (first) ok(room); else push(); fire(room.peers(), left);
          } else if (m.t === 'p') { const n = !all.has(m.id), x = peer(m.id, m.p); all.set(m.id, x); fire(n ? [x] : [], []); }
          else if (m.t === 'bye') { const x = all.get(m.id); all.delete(m.id); if (x) fire([], [x]); }
          else if (m.t === 'no') { giveUp(m.why); ws.close(); }
        };
        ws.onclose = () => {
          clearTimeout(slow); if (open) lostAt = Date.now(); open = false; if (closed) return;
          // Sinyal HP suka putus sebentar: coba sambung lagi dulu sampai sekitar 20 detik.
          if (id ? Date.now() - lostAt > 20000 : tries >= 3) return giveUp('lost');
          setTimeout(() => !closed && dial(), Math.min(3000, 400 * 2 ** tries++));
        };
      }
      dial();
    });
  }
  // Tanda "masih buka" tiap 20 detik buat halaman /statistik. Id-nya acak dan tidak terkait nama.
  const tab = key.slice(0, 16).split('').reverse().join('');
  const hello = () => { if (!document.hidden) fetch('/halo?' + tab, { cache: 'no-store' }).catch(() => {}); };
  hello(); setInterval(hello, 20000); document.addEventListener('visibilitychange', hello);
  window.putusNet = { join };
})();
