const { app, BrowserWindow, ipcMain, session, shell, protocol, net, Menu, safeStorage } = require('electron');
const fs = require('fs'), path = require('path'), { pathToFileURL } = require('url');
const { readPlaylist } = require('./spotify'), update = require('./update'), discord = require('./discord');
const SITE = 'https://soundcloud.com', API = 'https://api-v2.soundcloud.com', ORIGIN = 'app://nimbus';
let win, helper, loginWin, sc, clientId;

protocol.registerSchemesAsPrivileged([{ scheme: 'app', privileges: { standard: true, secure: true, supportFetchAPI: true } }]);
if (!app.requestSingleInstanceLock()) app.quit();
app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });
app.on('window-all-closed', () => app.quit());

const cookie = async name => (await sc.cookies.get({ url: SITE, name }))[0]?.value || null;
// Вход лежит отдельным файлом, зашифрованным Windows. Сайт SoundCloud не может его стереть, как куки
const keyFile = () => path.join(app.getPath('userData'), 'login.bin'); let keyMem, keyBad = false; // keyBad: SoundCloud сейчас не узнаёт вход, пробуем позже
const canHide = () => { try { return safeStorage.isEncryptionAvailable(); } catch { return false; } };
async function saveKey(key) {
  keyMem = key; keyBad = false; let ok = false;
  if (canHide()) try { const f = keyFile(); fs.writeFileSync(f + '.new', safeStorage.encryptString(key)); fs.renameSync(f + '.new', f); ok = safeStorage.decryptString(fs.readFileSync(f)) === key; } catch {}
  if (ok) await sc.cookies.remove(SITE, 'oauth_token').catch(() => {});
  else await sc.cookies.set({ url: SITE, domain: '.soundcloud.com', name: 'oauth_token', value: key, secure: true, sameSite: 'lax', expirationDate: Date.now() / 1000 + 365 * 86400 });
  await sc.cookies.flushStore();
}
async function getKey() {
  if (keyMem) return keyMem;
  try { keyMem = safeStorage.decryptString(fs.readFileSync(keyFile())) || null; } catch { keyMem = null; }
  if (!keyMem) { const c = await cookie('oauth_token'); if (c && canHide()) await saveKey(c); else return c; } // вход из прошлых версий
  return keyMem;
}
const okHost = (u, test) => { try { const x = new URL(u); return x.protocol === 'https:' && test(x.hostname); } catch { return false; } };
const isSC = h => h === 'soundcloud.com' || h.endsWith('.soundcloud.com');

const idFile = () => path.join(app.getPath('userData'), 'client.txt');
let idJob = null;
function getClientId(fresh) { // один запрос на всех, а между запусками номер лежит на диске
  if (!fresh && !clientId) try { const s = fs.readFileSync(idFile(), 'utf8'); if (/^\w{20,}$/.test(s)) clientId = s; } catch {}
  if (clientId && !fresh) return clientId;
  return idJob ||= loadClientId().finally(() => { idJob = null; });
}
async function loadClientId() {
  const html = await (await sc.fetch(SITE + '/discover')).text();
  const id = html.match(/"hydratable":"apiClient","data":\{"id":"(\w{20,})"/)?.[1];
  if (!id) throw Error('SoundCloud не открылся. Проверь интернет или VPN.');
  try { fs.writeFileSync(idFile(), id); } catch {}
  return clientId = id;
}

async function read(url, again) {
  const u = new URL(url);
  u.searchParams.set('client_id', await getClientId(again));
  const my = u.pathname === '/me', key = await getKey(), token = keyBad && !my ? null : key;
  const ask = () => sc.fetch(u.href, { headers: token ? { Authorization: 'OAuth ' + token } : {}, signal: AbortSignal.timeout(12000) });
  const r = await ask().catch(() => ask()); // сеть моргнула: ещё одна попытка
  if (r.status === 401 && !again) return read(url, true);
  if (my && key) keyBad = r.status === 401;
  if (r.status === 401 && token && !my) { // вход не приняли: музыка должна играть и без него
    const g = await sc.fetch(u.href, { credentials: 'omit', signal: AbortSignal.timeout(12000) }); return { status: g.status, data: await g.json().catch(() => null) };
  }
  return { status: r.status, data: await r.json().catch(() => null) };
}

// Изменения (лайки, плейлисты) отправляются из настоящей страницы SoundCloud, где пользователь уже вошёл.
async function write(method, url, body) {
  const token = await getKey();
  if (!token) return { status: 401 };
  if (!helper || helper.isDestroyed()) {
    helper = siteWindow({ show: false, title: 'SoundCloud' });
    helper.webContents.setAudioMuted(true);
    helper.on('close', e => { if (win && !win.isDestroyed()) { e.preventDefault(); helper.hide(); } });
    try { await helper.loadURL(SITE + '/discover'); } catch (e) { helper.destroy(); throw e; }
  }
  const u = new URL(url); u.searchParams.set('client_id', await getClientId());
  const args = { url: u.href, method, body: body ?? null, token, dd: await cookie('datadome') };
  return helper.webContents.executeJavaScript(`(async a => {
    const headers = { Authorization: 'OAuth ' + a.token };
    if (a.body) headers['Content-Type'] = 'application/json';
    if (a.dd) headers['x-datadome-clientid'] = a.dd;
    const r = await fetch(a.url, { method: a.method, headers, body: a.body ? JSON.stringify(a.body) : undefined });
    return { status: r.status, data: await r.json().catch(() => null) };
  })(${JSON.stringify(args)})`);
}

function siteWindow(opts) {
  const w = new BrowserWindow({ width: 1000, height: 760, autoHideMenuBar: true, ...opts,
    webPreferences: { session: sc, sandbox: true, backgroundThrottling: false } });
  w.webContents.setWindowOpenHandler(({ url }) => ({ action: /^https:/.test(url) || url === 'about:blank' ? 'allow' : 'deny',
    overrideBrowserWindowOptions: { autoHideMenuBar: true } }));
  return w;
}

function login() {
  if (loginWin) { loginWin.focus(); return loginWin.result; }
  const w = loginWin = siteWindow({ parent: win, title: 'Вход в SoundCloud' });
  w.result = new Promise(done => {
    const changed = (_, c, why, removed) => {
      if (c.name === 'oauth_token' && !removed && c.value) setTimeout(() => { if (!w.isDestroyed()) w.close(); }, 1500);
    };
    sc.cookies.on('changed', changed);
    w.on('closed', async () => { loginWin = null; sc.cookies.off('changed', changed); await sc.cookies.flushStore(); done(!!await cookie('oauth_token')); });
  });
  w.loadURL(SITE + '/signin').catch(() => {});
  return w.result;
}

function handle(name, fn) {
  ipcMain.handle(name, async (e, ...a) => {
    if (!e.senderFrame?.url.startsWith(ORIGIN + '/')) return { error: 'Нет доступа' };
    try { return { ok: await fn(...a) }; }
    catch (err) { return { error: /net::|fetch failed|Failed to fetch|aborted|timeout/i.test(err.message) ? 'Нет связи с SoundCloud. Проверь интернет или VPN.' : err.message }; }
  });
}
handle('api', (method, url, body) => {
  const full = url.startsWith('/') ? API + url : url;
  if (!okHost(full, h => h === 'api-v2.soundcloud.com')) throw Error('Неверный адрес');
  if (method === 'GET') return read(full);
  if (!['POST', 'PUT', 'DELETE'].includes(method)) throw Error('Неверный запрос');
  return write(method, full, body);
});
handle('logged', async () => !!await getKey());
handle('login', login);
handle('loginKey', async raw => { // человек вошёл в своём браузере и сам перенёс ключ входа сюда
  const key = String(raw || '').trim().replace(/^oauth_token[\s=:]+/i, '').replace(/^OAuth\s+/i, '').replace(/^["']|["';]+$/g, '');
  if (!/^[\w.~-]{15,1500}$/.test(key)) throw Error('Это не похоже на ключ. Скопируй значение из строки oauth_token целиком.');
  const u = new URL(API + '/me'); u.searchParams.set('client_id', await getClientId());
  const r = await sc.fetch(u.href, { credentials: 'omit', headers: { Authorization: 'OAuth ' + key }, signal: AbortSignal.timeout(15000) });
  if (r.status === 401) throw Error('SoundCloud не принял ключ. Проверь, что ты вошёл в браузере, и скопируй его ещё раз.');
  if (!r.ok) throw Error('SoundCloud ответил ошибкой ' + r.status + '. Попробуй позже.');
  const me = await r.json(); if (!me?.id) throw Error('SoundCloud не отдал профиль. Попробуй ещё раз.');
  if (helper && !helper.isDestroyed()) helper.destroy(); helper = null;
  await saveKey(key);
  return true;
});
handle('logout', async () => { if (helper && !helper.isDestroyed()) helper.destroy(); helper = null; keyMem = null; keyBad = false; try { fs.unlinkSync(keyFile()); } catch {} await sc.clearStorageData(); return true; });
handle('check', async () => {
  if (helper && !helper.isDestroyed()) { helper.show(); helper.reload(); } else siteWindow({ parent: win, title: 'SoundCloud' }).loadURL(SITE + '/discover').catch(() => {});
  return true;
});
handle('spotify', id => { if (!/^[A-Za-z0-9]{22}$/.test(id)) throw Error('Неверная ссылка'); return readPlaylist(id, net.fetch); });
handle('lyrics', async (kind, q) => { // открытая база текстов LRCLIB
  const url = kind === 'id' ? 'https://lrclib.net/api/get/' + Number(q) : 'https://lrclib.net/api/search?' + new URLSearchParams({ q: String(q).slice(0, 200) });
  const r = await net.fetch(url, { headers: { 'User-Agent': 'Nimbus/' + update.version + ' (https://github.com/cpok66)' }, signal: AbortSignal.timeout(12000) }).catch(() => { throw Error('База текстов не отвечает. Попробуй ещё раз.'); });
  if (r.status === 404) return kind === 'id' ? null : [];
  if (!r.ok) throw Error('База текстов ответила ошибкой ' + r.status + '. Попробуй позже.');
  return r.json();
});
handle('updateCheck', update.check);
handle('updateInstall', update.install);
handle('ready', () => { update.started(); return update.version; });
handle('discord', id => discord.setup(id));
handle('discordStatus', () => discord.status());
handle('presence', p => { discord.show(p); return true; });
// Статистика лежит только на этом компьютере: каждая строчка файла это кусочек прослушивания
const statsFile = () => path.join(app.getPath('userData'), 'stats.jsonl');
// Свой прокси. По умолчанию Nimbus ходит как вся система
const netFile = () => path.join(app.getPath('userData'), 'net.json');
let proxy = null;
function parseProxy(s) {
  s = String(s || '').trim(); if (!s) return null; if (!/^\w+:\/\//.test(s)) s = 'http://' + s;
  let u; try { u = new URL(s.replace(/^socks5h?:/i, 'socks5x:').replace(/^socks4a?:/i, 'socks4x:').replace(/^(https?):/i, '$1x:')); } catch { throw Error('Не понял адрес. Пример: socks5://127.0.0.1:1080'); }
  const kind = u.protocol.slice(0, -2); if (!['http', 'https', 'socks4', 'socks5'].includes(kind) || !/^[\w.-]+$|^\[[\da-f:]+\]$/i.test(u.hostname) || !u.port) throw Error('Не понял адрес. Пример: socks5://127.0.0.1:1080');
  if (u.username) throw Error('Прокси с логином и паролем не поддерживается. Нужен адрес без пароля.');
  return { rule: kind + '://' + u.hostname + ':' + u.port };
}
async function useProxy(p) {
  proxy = p; const c = p ? { proxyRules: p.rule, proxyBypassRules: '<local>' } : { mode: 'system' };
  for (const s of [sc, session.defaultSession]) { await s.setProxy(c); await s.closeAllConnections(); }
  if (helper && !helper.isDestroyed()) helper.destroy(); helper = null;
}
function savedProxy() { try { return parseProxy(JSON.parse(fs.readFileSync(netFile(), 'utf8')).rule); } catch { return null; } }
handle('proxySet', async s => {
  const p = parseProxy(s); await useProxy(p);
  if (p) fs.writeFileSync(netFile(), JSON.stringify(p)); else fs.rmSync(netFile(), { force: true });
  return p ? p.rule : '';
});
handle('proxyGet', () => proxy ? proxy.rule : '');
handle('channel', async (name, before) => { // открытая веб-версия телеграм-канала
  if (!/^[A-Za-z]\w{3,31}$/.test(name)) throw Error('Неверное имя канала'); const u = 'https://t.me/s/' + name + (Number(before) > 0 ? '?before=' + Number(before) : '');
  const r = await session.defaultSession.fetch(u, { signal: AbortSignal.timeout(15000) }).catch(() => { throw Error('Телеграм не отвечает.'); }); const h = await r.text(); if (!r.ok || !h.includes('tgme_channel_info')) throw Error('Канал @' + name + ' не открылся. Он точно открытый?'); return h.slice(0, 3e6);
});
handle('geo', async () => { // какую страну видит SoundCloud
  const t = Date.now(), r = await sc.fetch(SITE + '/discover', { cache: 'no-store', signal: AbortSignal.timeout(20000) }), h = await r.text(), m = h.match(/"country_code":"(\w\w)"/);
  if (!r.ok || !m) throw Error('SoundCloud не открылся (код ' + r.status + ').'); return { code: m[1], ms: Date.now() - t };
});
handle('statsLoad', () => { try { return fs.readFileSync(statsFile(), 'utf8'); } catch { return ''; } });
handle('statsAdd', lines => { const s = lines.map(x => JSON.stringify(x)).join('\n') + '\n'; if (s.length > 1e6) throw Error('Слишком много данных'); fs.appendFileSync(statsFile(), s); return true; });
handle('statsClear', () => { try { fs.renameSync(statsFile(), statsFile() + '.old'); } catch {} return true; });
handle('open', url => { if (okHost(url, isSC)) shell.openExternal(url); return true; });

app.whenReady().then(async () => {
  sc = session.fromPartition('persist:soundcloud');
  const kept = savedProxy(); if (kept) await useProxy(kept).catch(() => {});
  Menu.setApplicationMenu(null);
  protocol.handle('app', req => {
    const name = path.basename(decodeURIComponent(new URL(req.url).pathname)) || 'index.html';
    return net.fetch(pathToFileURL(path.join(__dirname, name)).href);
  });
  // звук лежит на серверах SoundCloud, разрешаем окну плеера его читать
  session.defaultSession.webRequest.onHeadersReceived({ urls: ['https://*.sndcdn.com/*', 'https://*.soundcloud.cloud/*'] }, (d, cb) => {
    const h = Object.fromEntries(Object.entries(d.responseHeaders).filter(([k]) => !/^access-control-allow-(origin|credentials)$/i.test(k)));
    h['Access-Control-Allow-Origin'] = [ORIGIN];
    cb({ responseHeaders: h });
  });
  for (const s of [sc, session.defaultSession]) s.setPermissionRequestHandler((_, p, cb) => cb(false));
  win = new BrowserWindow({ width: 1440, height: 880, minWidth: 900, minHeight: 560, backgroundColor: '#000000', show: false, title: 'Nimbus',
    icon: path.join(__dirname, 'icon.png'),
    titleBarStyle: 'hidden', titleBarOverlay: { color: '#000000', symbolColor: '#ababab', height: 48 },
    webPreferences: { preload: path.join(__dirname, 'preload.js'), sandbox: true, contextIsolation: true, backgroundThrottling: false, autoplayPolicy: 'no-user-gesture-required' } });
  win.once('ready-to-show', () => win.show());
  for (const [e, v] of [['minimize', true], ['hide', true], ['restore', false], ['show', false]]) win.on(e, () => win?.webContents.send('sleep', v));
  win.webContents.on('will-navigate', e => e.preventDefault());
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  win.on('closed', () => { win = null; app.quit(); if (helper && !helper.isDestroyed()) helper.destroy(); });
  win.loadURL(ORIGIN + '/index.html');
});
