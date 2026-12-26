// Обновления лежат в открытом репозитории: latest.json и сам файл приложения
const { app, net } = require('electron'), path = require('path'), fs = require('original-fs'), crypto = require('crypto');
const FEED = 'https://raw.githubusercontent.com/cpok66/nimbus/main/', version = require('../package.json').version;
const { dir, stateFile, newer } = global.nimbus;
let found = null, busy = false;
async function check() {
  const r = await net.fetch(FEED + 'latest.json?t=' + Date.now(), { cache: 'no-store', signal: AbortSignal.timeout(15000) }).catch(() => { throw Error('Не получилось проверить обновления. Проверь интернет.'); });
  if (!r.ok) throw Error('Обновления сейчас недоступны (код ' + r.status + ').');
  const m = await r.json();
  if (!/^\d+\.\d+\.\d+$/.test(m.version) || !/^[0-9a-f]{64}$/.test(m.sha256) || !/^[\w.-]+\.asar$/.test(m.file)) throw Error('Файл обновления повреждён.');
  found = newer(m.version, version) ? m : null;
  return { current: version, version: found?.version || null, notes: found ? String(m.notes || '') : '', reinstall: !!found && newer(m.shell || '0.0.0', global.nimbus.installed) };
}
async function install() {
  if (busy) return; busy = true;
  try {
    if (!found) await check(); if (!found) throw Error('У тебя уже последняя версия.');
    const m = found, r = await net.fetch(FEED + m.file, { signal: AbortSignal.timeout(180000) }).catch(() => null);
    const data = r?.ok ? await r.arrayBuffer().then(b => Buffer.from(b)).catch(() => null) : null;
    if (!data) throw Error('Обновление не скачалось. Попробуй ещё раз.');
    if (crypto.createHash('sha256').update(data).digest('hex') !== m.sha256) throw Error('Обновление скачалось с ошибкой. Попробуй через пару минут.');
    fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(path.join(dir, m.file), data);
    fs.writeFileSync(stateFile, JSON.stringify({ version: m.version, file: m.file, sha256: m.sha256, tries: 0 }));
    app.relaunch(); setTimeout(() => app.quit(), 200); return true;
  } finally { busy = false; }
}
function started() { // открылось нормально: сбрасываем счётчик и чистим старые файлы
  try { const s = JSON.parse(fs.readFileSync(stateFile, 'utf8')); if (s.version === version) fs.writeFileSync(stateFile, JSON.stringify({ ...s, tries: 0 }));
    for (const f of fs.readdirSync(dir)) if (f.endsWith('.asar') && f !== s.file) try { fs.unlinkSync(path.join(dir, f)); } catch {} } catch {}
}
module.exports = { check, install, started, version };
