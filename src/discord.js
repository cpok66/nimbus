// Статус «Слушает» в Discord через его локальный канал. Наружу ничего не отправляется.
const net = require('net'), path = require('path');
let id = '', sock = null, ready = false, want = null, sent = '', log = [], timer = null, retry = null, tried = 0, status = 'off';
const pipe = i => process.platform === 'win32' ? '\\\\?\\pipe\\discord-ipc-' + i : path.join(process.env.XDG_RUNTIME_DIR || '/tmp', 'discord-ipc-' + i);
const frame = (op, o) => { const b = Buffer.from(JSON.stringify(o)), h = Buffer.alloc(8); h.writeUInt32LE(op, 0); h.writeUInt32LE(b.length, 4); return Buffer.concat([h, b]); };
const open = i => new Promise(done => { const s = net.createConnection(pipe(i)); s.once('connect', () => { s.removeAllListeners('error'); done(s); }); s.once('error', () => done(null)); });
function drop() { const s = sock; sock = null; ready = false; sent = ''; if (s) { s.removeAllListeners(); s.on('error', () => {}); s.destroy(); } }
function later(ms) { clearTimeout(retry); if (id) retry = setTimeout(connect, ms); }
async function connect() {
  if (!id || sock) return;
  const my = id; tried = Date.now(); let s = null;
  for (let i = 0; i < 10 && !s; i++) s = await open(i);
  if (my !== id || sock) { s?.destroy(); return; }
  if (!s) { status = 'closed'; return later(15000); }
  sock = s; status = 'wait'; let buf = Buffer.alloc(0);
  s.on('data', d => {
    buf = Buffer.concat([buf, d]);
    while (buf.length >= 8) {
      const op = buf.readUInt32LE(0), n = buf.readUInt32LE(4); if (buf.length < 8 + n) break;
      let m = {}; try { m = JSON.parse(buf.subarray(8, 8 + n).toString()); } catch {} buf = buf.subarray(8 + n);
      if (op === 3) s.write(frame(4, m));
      else if (op === 2) { status = m.code === 4000 ? 'bad' : 'closed'; drop(); if (status !== 'bad') later(35000); return; }
      else if (m.evt === 'READY') { ready = true; status = 'on'; flush(); }
      else if (m.evt === 'ERROR') console.error('Discord:', m.data?.message);
    }
  });
  s.on('error', () => {}); s.on('close', () => { if (sock !== s) return; drop(); status = 'closed'; later(35000); });
  s.write(frame(0, { v: 1, client_id: id }));
}
function flush() { // Discord принимает не больше 5 изменений за 20 секунд, поэтому шлём самое свежее
  clearTimeout(timer); if (!ready) return;
  const key = JSON.stringify(want); if (key === sent) return;
  const now = Date.now(); log = log.filter(x => now - x < 20500);
  if (log.length >= 5) { timer = setTimeout(flush, log[0] + 20500 - now); return; }
  log.push(now);
  sent = key;
  sock.write(frame(1, { cmd: 'SET_ACTIVITY', nonce: String(now) + Math.random(), args: { pid: process.pid, activity: want } }));
}
const cut = (s, n = 128) => { s = String(s || '').trim(); return s.length > n ? s.slice(0, n - 1) + '…' : s.padEnd(2, '\u2800'); };
const web = u => typeof u === 'string' && /^https:\/\//.test(u) && u.length <= 256 ? u : undefined;
module.exports = {
  setup(next) { next = /^\d{17,20}$/.test(next || '') ? next : ''; if (next !== id) { id = next; clearTimeout(retry); drop(); status = id ? 'wait' : 'off'; later(Math.max(0, tried + 3000 - Date.now())); } return status; },
  status: () => status,
  show(p) { // p.start: точное время, когда трек был бы на нуле
    want = p && { type: 2, status_display_type: 2, details: cut(p.title), state: cut(p.artist), details_url: web(p.url), state_url: web(p.artistUrl),
      timestamps: { start: Math.round(p.start), end: Math.round(p.start + p.duration) }, assets: web(p.cover) ? { large_image: p.cover } : undefined,
      buttons: web(p.url) ? [{ label: 'Слушать на SoundCloud', url: p.url }] : undefined, instance: false };
    flush();
  }
};
