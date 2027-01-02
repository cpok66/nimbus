const $ = s => document.querySelector(s), wait = ms => new Promise(f => setTimeout(f, ms));
const el = (tag, p = {}, ...kids) => { const n = Object.assign(document.createElement(tag), p); n.append(...kids.flat().filter(k => k != null && k !== false)); return n; };
const ICON = {
  home: '<path d="M4 11l8-7 8 7v9h-5v-6H9v6H4z"/>', search: '<circle cx="11" cy="11" r="6"/><path d="M20 20l-4.5-4.5"/>', heart: '<path d="M12 20S4 15 4 9a4 4 0 0 1 8-1 4 4 0 0 1 8 1c0 6-8 11-8 11z"/>',
  move: '<path d="M4 8h13l-4-4M20 16H7l4 4"/>', play: '<path class="f" d="M7 4l13 8-13 8z"/>', pause: '<path class="f" d="M7 5h3v14H7zM14 5h3v14h-3z"/>',
  next: '<path class="f" d="M5 5l10 7-10 7z"/><path d="M18 5v14"/>', prev: '<path class="f" d="M19 5L9 12l10 7z"/><path d="M6 5v14"/>', shuffle: '<path d="M3 7h4l10 10h4M3 17h4l3-3M14 10l3-3h4M18 4l3 3-3 3M18 14l3 3-3 3"/>',
  repeat: '<path d="M4 12V9a2 2 0 0 1 2-2h13l-3-3M20 12v3a2 2 0 0 1-2 2H5l3 3"/>', one: '<path d="M4 12V9a2 2 0 0 1 2-2h13l-3-3M20 12v3a2 2 0 0 1-2 2H5l3 3M12 10v4"/>',
  vol: '<path class="f" d="M4 9h4l5-4v14l-5-4H4z"/><path d="M16.5 9a4 4 0 0 1 0 6M19 6a8 8 0 0 1 0 12"/>', mute: '<path class="f" d="M4 9h4l5-4v14l-5-4H4z"/><path d="M17 9l5 6M22 9l-5 6"/>',
  tiles: '<rect class="f" x="4" y="4" width="7" height="7" rx="1"/><rect class="f" x="13" y="4" width="7" height="7" rx="1"/><rect class="f" x="4" y="13" width="7" height="7" rx="1"/><rect class="f" x="13" y="13" width="7" height="7" rx="1"/>', list: '<path d="M4 6h16M4 12h16M4 18h10"/>', more: '<circle class="f" cx="5" cy="12" r="1"/><circle class="f" cx="12" cy="12" r="1"/><circle class="f" cx="19" cy="12" r="1"/>', note: '<path d="M9 18V6l10-2v12"/><circle class="f" cx="6.5" cy="18" r="2.5"/><circle class="f" cx="16.5" cy="16" r="2.5"/>', spark: '<path d="M12 3l2 6.5 6.5 2.5-6.5 2.5L12 21l-2-6.5L3.5 12 10 9.5z"/>', radar: '<circle cx="12" cy="12" r="2"/><path d="M7.5 16.5a6.4 6.4 0 0 1 0-9M16.5 7.5a6.4 6.4 0 0 1 0 9M4.5 19.5a10.6 10.6 0 0 1 0-15M19.5 4.5a10.6 10.6 0 0 1 0 15"/>', chart: '<path d="M5 20v-7M12 20V4M19 20v-11"/>', moon: '<path d="M20 14a8 8 0 1 1-10-10 7 7 0 0 0 10 10z"/>', snow: '<path d="M12 3v18M4.2 7.5l15.6 9M19.8 7.5l-15.6 9M9.5 4.5L12 7l2.5-2.5M9.5 19.5L12 17l2.5 2.5"/>', focus: '<path d="M8 4v16M16 4v16M2 12h3M4 10l2 2-2 2M22 12h-3M20 10l-2 2 2 2"/>', gear: '<path d="M4 7h9M19 7h1M4 17h1M11 17h9"/><circle cx="16" cy="7" r="3"/><circle cx="8" cy="17" r="3"/>', down: '<path d="M12 4v11M7 11l5 5 5-5M5 20h14"/>', text: '<path d="M4 6h16M4 11h11M4 16h14M4 21h7"/>', full: '<path d="M9 4H4v5M15 20h5v-5M4 4l6 6M20 20l-6-6"/>', panel: '<path d="M4 5h16v14H4zM14.5 5v14"/>', back: '<path d="M15 5l-7 7 7 7"/>'
};
const icon = n => { const s = document.createElement('span'); s.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true">' + ICON[n] + '</svg>'; return s.firstChild; };
const ib = (name, label, onclick, cls = '') => el('button', { className: cls, title: label, ariaLabel: label, onclick }, icon(name));
const store = { get(k, d) { try { return JSON.parse(localStorage[k]) ?? d; } catch { return d; } }, set(k, v) { try { localStorage[k] = JSON.stringify(v); } catch {} } };
const time = ms => { const s = Math.floor((ms || 0) / 1000), h = Math.floor(s / 3600); return (h ? h + ':' + String(Math.floor(s / 60) % 60).padStart(2, '0') : Math.floor(s / 60)) + ':' + String(s % 60).padStart(2, '0'); };
const plural = (n, a, b, c) => n + ' ' + (n % 10 === 1 && n % 100 !== 11 ? a : n % 10 > 1 && n % 10 < 5 && (n % 100 < 12 || n % 100 > 14) ? b : c);
const tracksN = n => plural(n, 'трек', 'трека', 'треков');

// Свои лайки и плейлисты хранятся в самом приложении, вход для них не нужен
const own = store.get('own', { likes: [], sets: [] }), real = () => !!me && !me.guest;
const slim = ({ id, title, artwork_url, waveform_url, duration, full_duration, policy, permalink_url, playback_count, user }) => ({ id, title, artwork_url, waveform_url, duration, full_duration, policy, permalink_url, playback_count, user: user && { id: user.id, username: user.username, avatar_url: user.avatar_url } });
const keep = () => { store.set('own', own); drawSide(); };
const isOwnLike = id => own.likes.some(t => t.id === id);
function newOwn(title, tracks) { const p = { id: 'l' + Date.now() + Math.floor(Math.random() * 1000), local: true, title, tracks: tracks.map(slim) }; own.sets.unshift(p); keep(); return p; }
const allSets = () => [...own.sets, ...mine];
const compact = n => new Intl.NumberFormat('ru', { notation: 'compact', maximumFractionDigits: 1 }).format(n);
let me = null, liked = new Set(), mine = [], view = 0, current = '', back = [];

function toast(text, ...acts) {
  const t = el('div', { className: 'toast' }, el('span', { textContent: text }), acts.map(([l, f]) => el('button', { textContent: l, onclick: () => { t.remove(); f(); } })));
  $('#toasts').append(t); while ($('#toasts').children.length > 3) $('#toasts').firstChild.remove();
  setTimeout(() => t.remove(), acts.length ? 9000 : 4500);
}
async function call(name, ...a) { const r = await host[name](...a); if (r.error) throw Error(r.error); return r.ok; }
class ApiError extends Error { constructor(m, status) { super(m); this.status = status; } }
let loginAt = 0; // после входа треки надо спросить заново: с подпиской их отдают целиком
const seen = new WeakMap(), stamp = d => { const n = Date.now(); for (const x of Array.isArray(d) ? d : d?.collection || d?.tracks || [d]) { const t = x?.track || x; if (t?.media) seen.set(t, n); } return d; };
async function api(method, url, q, body) {
  if (q) url += '?' + new URLSearchParams(q);
  for (let i = 0; ; i++) {
    const r = await call('api', method, url, body);
    if (method !== 'GET') kept.clear();
    if (r.status >= 200 && r.status < 300) return r.data ?? {};
    if (method === 'GET' && (r.status === 429 || r.status >= 500) && i < 3) { await wait(1500 * 2 ** i); continue; }
    throw new ApiError({ 401: 'Войди в SoundCloud и попробуй ещё раз.', 403: 'SoundCloud хочет проверить, что ты не бот.', 404: 'Это удалили или закрыли.', 429: 'SoundCloud просит подождать пару минут.' }[r.status] || 'SoundCloud ответил ошибкой ' + r.status + '.', r.status);
  }
}
// Страницы помним 3 минуты: «Назад» открывается сразу
const kept = new Map();
function get(url, q) {
  if (!/^\/(users|playlists|system-playlists|search|mixed-selections|resolve)/.test(url)) return api('GET', url, q).then(stamp);
  const k = url + '?' + new URLSearchParams(q || {}), h = kept.get(k); if (h && Date.now() - h.at < 180e3) return h.job;
  const job = api('GET', url, q).then(stamp); kept.set(k, { at: Date.now(), job }); job.catch(() => kept.delete(k)); if (kept.size > 80) kept.delete(kept.keys().next().value); return job;
}
function fail(e) {
  if (e.status === 403) toast(e.message, ['Пройти проверку', () => call('check')]);
  else if (e.status === 401) toast(e.message, ['Войти', () => go('login')]);
  else toast(e.message);
}
const cover = (o, size = 't300x300') => (o?.artwork_url || o?.calculated_artwork_url || o?.tracks?.find(t => t.artwork_url)?.artwork_url || o?.user?.avatar_url || o?.avatar_url || '').replace(/-large(?=\.)/, '-' + size);
const noArt = () => el('div', { className: 'art' }, icon('note'));
const art = (o, size) => {
  const src = cover(o, size); if (!src) return noArt();
  const i = el('img', { className: 'art', alt: '', loading: 'lazy', draggable: false }); i.onerror = () => i.replaceWith(noArt()); i.src = src; return i;
};
// Главный цвет обложки: им красятся страница, панель и активные кнопки
const colors = new Map();
function tint(o) {
  const src = cover(o, 't120x120'); if (!src) return Promise.resolve(null);
  if (!colors.has(src)) colors.set(src, new Promise(done => {
    const i = new Image(); i.crossOrigin = 'anonymous'; i.onerror = () => done(null);
    i.onload = () => { try {
      const c = document.createElement('canvas'); c.width = c.height = 32; const x = c.getContext('2d'); x.drawImage(i, 0, 0, 32, 32); const d = x.getImageData(0, 0, 32, 32).data;
      const bins = Array.from({ length: 24 }, () => ({ w: 0, h: 0, s: 0 })); let all = 0;
      for (let p = 0; p < d.length; p += 4) {
        const r = d[p] / 255, g = d[p + 1] / 255, b = d[p + 2] / 255, mx = Math.max(r, g, b), k = mx - Math.min(r, g, b), l = mx - k / 2, sat = k ? k / (1 - Math.abs(2 * l - 1) || 1) : 0; all++;
        if (k < .12) continue;
        const hue = 60 * (mx === r ? ((g - b) / k + 6) % 6 : mx === g ? (b - r) / k + 2 : (r - g) / k + 4), bin = bins[Math.floor(hue / 15) % 24];
        bin.w += k; bin.h += hue * k; bin.s += sat * k;
      }
      const top = bins.sort((a, b) => b.w - a.w)[0];
      if (top.w / all < .02) return done({ page: '#4a4a4a', acc: '#ffffff' });
      const H = Math.round(top.h / top.w), S = top.s / top.w * 100;
      done({ page: `hsl(${H} ${Math.round(Math.min(58, S * .75))}% 27%)`, acc: `hsl(${H} ${Math.round(Math.max(60, Math.min(90, S)))}% 70%)` });
    } catch { done(null); } };
    i.src = src;
  }));
  return colors.get(src);
}
async function hydrate(list) { // в больших плейлистах SoundCloud отдаёт только номера треков
  const need = list.filter(t => !t.title).map(t => t.id), got = new Map(), parts = [];
  for (let i = 0; i < need.length; i += 50) parts.push(need.slice(i, i + 50));
  for (let i = 0; i < parts.length; i += 4) (await Promise.all(parts.slice(i, i + 4).map(p => get('/tracks', { ids: p.join(',') })))).flat().forEach(t => got.set(t.id, t));
  return list.map(t => t.title ? t : got.get(t.id)).filter(Boolean);
}

// Если трек закрыт для других приложений, ищем на SoundCloud другую открытую загрузку той же песни
const alts = store.get('alts2', {});
// У исполнителя часто два аккаунта с одним именем: свой, где всё открыто, и от лейбла, где закрыто
const flat = x => (x || '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ''), kin = (a, b) => a.user?.id === b.user?.id ? 2 : flat(a.user?.username) && flat(a.user?.username) === flat(b.user?.username) ? 1 : 0;
async function altFor(t, sameOnly) {
  const ok = x => x.id !== t.id && x.media && !Player.locked(x) && x.policy !== 'SNIP' && (!sameOnly || kin(x, t));
  if (alts[t.id]) { try { const a = await get('/tracks/' + alts[t.id]); if (ok(a)) return a; } catch (e) { if (e.status !== 404) throw e; } }
  else if (alts[t.id] === 0 && altFor.tried?.has(t.id)) return null;
  const sp = { title: t.title, artists: [t.publisher_metadata?.artist, t.user?.username].filter(Boolean), ms: t.full_duration || t.duration }; let pool = [], a = null;
  for (const q of Match.queries(sp)) { pool.push(...((await get('/search/tracks', { q, limit: 25 })).collection || []).filter(ok)); a = Match.rank(sp, pool, 40).filter(x => x.s >= Match.SURE).sort((x, y) => kin(y.t, t) - kin(x.t, t) || y.s - x.s)[0] || null; if (a) break; }
  (altFor.tried ||= new Set()).add(t.id); alts[t.id] = a ? a.t.id : 0; store.set('alts2', alts); return a?.t || null;
}

// ---------- плеер ----------
const source30 = {}; // про отрывок говорим один раз за запуск
Player.hooks({
  async source(t, best) {
    // данные из списка свежие: лишний запрос не нужен
    let track = t.media && t.track_authorization && Date.now() - (seen.get(t) || 0) < 20 * 60e3 && (seen.get(t) || 0) > loginAt ? t : await get('/tracks/' + t.id), from = track, r;
    const cutUp = track.snip || track.policy === 'SNIP';
    if (Player.locked(track)) { from = await altFor(track); t.alt = from && !kin(from, track) ? from.user?.username || '' : ''; if (!from) return { track }; }
    else if (cutUp) { // отдают только отрывок: берём полную загрузку, если её выложил сам исполнитель
      from = await altFor(track, true).catch(() => null) || track; t.alt = '';
      if (from === track && !source30.told && t === Player.cur()) { source30.told = true; call('geo').then(g => 'Страна для SoundCloud: ' + country(g.code) + '. ', () => '').then(x => toast('SoundCloud отдаёт этот трек только отрывком. ' + x + 'В другой стране он может играть целиком.', ['Настроить сеть', () => go('settings')])); }
      if (from !== track) { track = { ...track, snip: true, policy: 'ALLOW' }; document.querySelectorAll('[data-id="' + t.id + '"] .tag').forEach(x => { const m = x.parentNode.querySelector('.time'); if (m) m.textContent = time(t.full_duration || t.duration); x.textContent = ''; x.className = ''; }); }
    } else t.alt = '';
    const tr = best(from); if (!tr) return { track };
    const link = x => get(tr.url, { track_authorization: x.track_authorization });
    try { r = await link(from); } catch (e) { if (from !== t) throw e; track = from = await get('/tracks/' + t.id); r = await get(best(from).url, { track_authorization: from.track_authorization }); }
    if (!r.url) throw Error('SoundCloud не отдал звук.');
    return { track, tr, url: r.url };
  },
  related: async t => ((await get('/tracks/' + t.id + '/related', { limit: 20 })).collection || []).filter(x => !Player.locked(x)),
  onLocked: (t, auto) => auto ? toast('Пропустил «' + t.title + '»: играет только на сайте') :
    toast('Трек закрыт для приложений, и точной замены на SoundCloud нет', ['Поискать самому', () => go('search', (t.user?.username || '') + ' ' + t.title)], ['Открыть сайт', () => call('open', t.permalink_url)]),
  onError: m => toast(m, ['Ещё раз', () => Player.toggle()])
});

const waves = new Map();
async function waveOf(t) {
  if (!waves.has(t.id)) {
    let url = t.waveform_url; if (!url) url = (await get('/tracks/' + t.id)).waveform_url;
    const d = await (await fetch(url.replace(/\.png$/, '.json'))).json(); waves.set(t.id, d.samples.map(v => v / d.height));
  }
  return waves.get(t.id);
}
// ---------- текст песни ----------
const lyricCache = new Map(), lyricChosen = store.get('lyrics', {});
function makeLyrics(small) { // small: карточка в панели справа
  const cache = lyricCache, chosen = lyricChosen, self = {}; let box, t, lines = null, rows = [], at = -2, hold = 0, timer, gen = 0;
  const clean = s => s.replace(/[([][^)\]]*[)\]]/g, ' ').replace(/\s(prod|feat|ft)\.?\s.*$/i, ' ').replace(/\s+/g, ' ').trim() || s;
  const parse = s => { const out = []; for (const l of (s || '').split('\n')) { const text = l.replace(/\[[^\]]*\]/g, '').trim(); for (const m of l.matchAll(/\[(\d+):(\d+(?:\.\d+)?)\]/g)) out.push({ at: m[1] * 60 + +m[2], text }); } return out.sort((a, b) => a.at - b.at); };
  const len = t => (t.full_duration || t.duration || 0) / 1000, close = (l, t) => Math.abs(l.duration - len(t)) <= 3 && t.policy !== 'SNIP';
  const has = l => l.instrumental || l.plainLyrics || l.syncedLyrics;
  async function find(t) {
    if (chosen[t.id]) { const l = await call('lyrics', 'id', chosen[t.id]); if (l) return l; }
    const who = t.publisher_metadata?.artist || t.user?.username || '', name = clean(t.title), known = name.toLowerCase().includes(who.toLowerCase());
    for (const q of [...new Set([known ? name : who + ' ' + name, name])]) {
      const best = (await call('lyrics', 'search', q)).filter(has).map(l => ({ l, s: Match.score({ title: l.trackName || l.name || '', artists: [l.artistName || ''], ms: l.duration * 1000 }, t) + (l.syncedLyrics && close(l, t) ? .1 : 0) })).sort((a, b) => b.s - a.s)[0];
      if (best?.s >= .62) return best.l;
    }
    return null;
  }
  const again = text => el('button', { className: 'lnk', textContent: text, onclick: () => manual() });
  function draw(l) {
    box.closest('.lcard')?.classList.toggle('none', !l || !!l.instrumental);
    lines = null; rows = []; at = -2; box.scrollTop = 0; box.className = 'lyr';
    if (small && (!l || l.instrumental)) return box.replaceChildren(el('p', { className: 'info', textContent: l ? 'В этом треке нет слов.' : 'Текст не нашёлся.' }));
    if (!l) return manual('Текст сам не нашёлся. Попробуй написать по-другому:');
    if (l.instrumental) return box.replaceChildren(el('p', { className: 'info', textContent: 'В этом треке нет слов.' }), again('Найти другой текст'));
    const sync = parse(l.syncedLyrics);
    if (sync.length && close(l, t)) {
      lines = sync; box.classList.add('sync');
      rows = sync.map(x => el('button', { className: 'line', textContent: x.text || '♪', onclick: () => { if (Player.audio.src) { Player.audio.currentTime = x.at; hold = 0; step(); } } }));
      box.replaceChildren(...rows);
    } else box.replaceChildren(el('div', { className: 'plain', textContent: l.plainLyrics || sync.map(x => x.text).join('\n') }));
    if (!small) box.append(el('p', { className: 'info' }, 'Текст из LRCLIB. ', again('Не тот текст?'))); step();
  }
  function manual(why) {
    lines = null; const mine = t, res = el('div'), inp = el('input', { className: 'field', ariaLabel: 'Поиск текста', value: ((t.user?.username || '') + ' ' + clean(t.title)).trim() });
    const run = async () => { res.replaceChildren(el('p', { className: 'info', textContent: 'Ищу…' }));
      try { const f = (await call('lyrics', 'search', inp.value)).filter(has); if (mine !== t) return;
        res.replaceChildren(...(f.length ? f.slice(0, 12).map(l => el('button', { className: 'mini', onclick: () => { chosen[t.id] = l.id; store.set('lyrics', chosen); cache.set(t.id, Promise.resolve(l)); draw(l); if (Player.cur()?.id === t.id) panelLyrics.reload(); } }, el('div', { className: 't' }, el('b', { textContent: l.trackName || l.name }), el('small', { textContent: (l.artistName || '') + ', ' + time(l.duration * 1000) + (l.syncedLyrics ? ', по строчкам' : '') })))) : [el('p', { className: 'info', textContent: 'Ничего не нашлось.' })]));
      } catch (e) { res.replaceChildren(el('p', { className: 'info', textContent: e.message })); } };
    box.className = 'lyr'; box.replaceChildren(el('form', { className: 'hunt', onsubmit: e => { e.preventDefault(); run(); } }, el('p', { textContent: why || 'Исполнитель и название:' }), inp, el('button', { className: 'btn', textContent: 'Найти текст' })), res);
  }
  function step(jump) {
    if (!lines || !box?.isConnected) return;
    const now = Player.audio.currentTime + .15; let i = lines.length - 1; while (i >= 0 && lines[i].at > now) i--;
    if (i === at && !(hold && Date.now() > hold)) return;
    if (i !== at) { rows[at]?.classList.remove('on'); rows.forEach((r, k) => r.classList.toggle('past', k < i)); rows[i]?.classList.add('on'); at = i; }
    if (Date.now() < hold) return; hold = 0; // пока сам листаешь, текст не прыгает
    const r = rows[Math.max(0, i)]; box.scrollTo({ top: r.offsetTop - box.clientHeight * (small ? .3 : .38), behavior: jump || matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  }
  return Object.assign(self, {
    async open(track, target) {
      const my = ++gen; box = target; t = track; lines = null; clearInterval(timer); timer = setInterval(() => step(), 120);
      box.onwheel = box.onpointerdown = () => { hold = Date.now() + 4000; };
      box.replaceChildren(el('p', { className: 'info', textContent: 'Ищу текст…' }));
      try { if (!cache.has(t.id)) { const p = find(track); cache.set(track.id, p); p.catch(() => cache.delete(track.id)); } const l = await cache.get(track.id); if (my === gen) draw(l); }
      catch (e) { if (my === gen) box.replaceChildren(el('p', { className: 'info', textContent: e.message }), el('button', { className: 'btn', textContent: 'Попробовать ещё раз', onclick: () => self.open(track, target) })); }
    },
    close() { gen++; clearInterval(timer); lines = null; },
    reload() { if (t && box) self.open(t, box); },
    recenter() { at = -2; step(true); }
  });
}
const Lyrics = makeLyrics(false), panelLyrics = makeLyrics(true);

function buildBar() {
  const A = Player.audio, seek = el('input', { type: 'range', min: 0, max: 1000, value: 0, ariaLabel: 'Перемотка' }), vol = el('input', { className: 'vol', type: 'range', min: 0, max: 100, ariaLabel: 'Громкость' });
  const cv = el('canvas'), wv = el('div', { className: 'wave' }, cv, seek), t0 = el('span', { textContent: '0:00' }), t1 = el('span', { textContent: '0:00' }); let drag = false, last, samples = null, hover = -1, key = '', acc = '#fff';
  const play = ib('play', 'Играть', Player.toggle, 'play'), sh = ib('shuffle', 'Вперемешку', Player.shuffle), rp = ib('repeat', 'Повтор', Player.repeat);
  const ql = ib('panel', 'Сейчас играет', () => buildBar.panel($('#now').hidden)), fs = ib('full', 'Обложка на весь экран', () => fullscreen()), tx = ib('text', 'Текст песни', () => fullscreen('text')), mute = ib('vol', 'Без звука', () => { A.muted = !A.muted; paintVol(); });
  const paintVol = () => { mute.replaceChildren(icon(A.muted || !+vol.value ? 'mute' : 'vol')); vol.style.setProperty('--v', vol.value + '%'); };
  vol.value = store.get('vol', 70); vol.oninput = () => { A.muted = false; A.volume = (vol.value / 100) ** 2; store.set('vol', +vol.value); paintVol(); }; vol.oninput();
  const dur = () => isFinite(A.duration) && A.duration ? A.duration : (Player.cur()?.duration || 0) / 1000;
  function paint() {
    const w = wv.clientWidth, h = wv.clientHeight, r = devicePixelRatio; if (!w) return;
    if (cv.width !== Math.round(w * r)) { cv.width = Math.round(w * r); cv.height = Math.round(h * r); }
    const x = cv.getContext('2d'); x.setTransform(r, 0, 0, r, 0, 0); x.clearRect(0, 0, w, h);
    const n = Math.floor(w / 4), at = seek.value / 1000;
    for (let i = 0; i < n; i++) {
      let v = 0; if (samples) { const a = Math.floor(i / n * samples.length), b = Math.max(a + 1, Math.floor((i + 1) / n * samples.length)); for (let k = a; k < b; k++) v += samples[k]; v /= b - a; }
      const H = Math.max(3, v ** 1.4 * h), p = (i + .5) / n;
      x.fillStyle = p <= at ? acc : hover >= 0 && p <= hover ? '#a0a0a0' : '#5a5a5a'; x.beginPath(); x.roundRect(i * 4, (h - H) / 2, 2.6, H, 1.3); x.fill();
    }
  }
  const tick = () => { if (!drag) { seek.value = dur() ? A.currentTime / dur() * 1000 : 0; t0.textContent = time(A.currentTime * 1000); } t1.textContent = time(dur() * 1000); paint(); };
  seek.oninput = () => { drag = true; t0.textContent = time(seek.value / 1000 * dur() * 1000); paint(); };
  seek.onchange = () => { drag = false; if (A.src) A.currentTime = seek.value / 1000 * dur(); };
  wv.onpointermove = e => { hover = e.offsetX / wv.clientWidth; paint(); }; wv.onpointerleave = () => { hover = -1; paint(); };
  A.ontimeupdate = A.ondurationchange = tick; new ResizeObserver(paint).observe(wv);
  $('#bar').append(el('div', { className: 'ctl' }, sh, ib('prev', 'Назад', Player.prev), play, ib('next', 'Дальше', Player.next), rp), el('div', { className: 'seek' }, t0, wv, t1), el('div', { className: 'right' }, tx, ql, fs, mute, vol));

  const lbox = el('div', { className: 'lyr' }), lcard = el('section', { className: 'lcard' }, el('header', {}, el('h3', { textContent: 'Текст' }), ib('full', 'Текст на весь экран', () => fullscreen('text'), 'rnd')), lbox); let lfor;
  function paintNow() {
    const n = $('#now'), S = Player.S, t = Player.cur(); n.hidden = !t || !store.get('panel', innerWidth > 1100); ql.className = n.hidden ? '' : 'on';
    const k = [t?.id, S.pos, S.queue.length, S.shuffle, liked.has(t?.id), n.hidden, t?.alt].join(); if (n.hidden) { panelLyrics.close(); lfor = null; key = ''; return; } if (k === key) return; key = k;
    const rest = S.queue.slice(S.pos + 1, S.pos + 40);
    n.replaceChildren(el('button', { className: 'cover', ariaLabel: 'Обложка на весь экран', onclick: () => fullscreen() }, art(t, 't500x500')),
      el('div', { className: 'who' }, el('div', { className: 't' }, el('b', { textContent: t.title }), artist(t), t.alt && el('small', { textContent: 'Загрузка: ' + t.alt, title: 'Оригинал закрыт для приложений, поэтому играет другая загрузка этой песни' })), likeBtn(t)), lcard, rest.length ? el('h3', { textContent: 'Дальше' }) : '',
      ...rest.map((q, i) => el('div', { className: 'mini' }, art(q, 't120x120'), el('button', { className: 't', onclick: () => Player.jump(S.pos + 1 + i) }, el('b', { textContent: q.title }), el('small', { textContent: q.user?.username || '' })), el('button', { className: 'x dim', textContent: '✕', ariaLabel: 'Убрать из очереди', onclick: () => Player.remove(S.pos + 1 + i) }))));
    if (lfor !== t.id) { lfor = t.id; n.scrollTop = 0; panelLyrics.open(t, lbox); } else panelLyrics.recenter();
  }
  buildBar.panel = v => { store.set('panel', v); key = ''; paintNow(); };
  let mode = '';
  function fullscreen(want = 'cover', keep) { // want: обложка или текст
    const f = $('#full'), t = Player.cur();
    if (!t || !want || !keep && !f.hidden && mode === want) { f.hidden = true; mode = ''; Lyrics.close(); }
    else {
      mode = want; const who = artist(t), go0 = who.onclick; who.onclick = e => { fullscreen(''); go0(e); };
      const head = [el('h1', { textContent: t.title }), who], x = el('button', { className: 'rnd close', textContent: '✕', ariaLabel: 'Закрыть', onclick: () => fullscreen('') });
      f.className = want; f.hidden = false;
      if (want === 'text') { const l = el('div', { className: 'lyr' }); f.replaceChildren(el('div', { className: 'left' }, art(t, 't500x500'), ...head), l, x); Lyrics.open(t, l); }
      else { Lyrics.close(); f.replaceChildren(art(t, 't500x500'), el('div', {}, ...head), x); }
    }
    fs.className = mode === 'cover' ? 'on' : ''; tx.className = mode === 'text' ? 'on' : '';
  }
  buildBar.close = () => { if (!$('#full').hidden) fullscreen(''); };
  let saver;
  Player.on(() => {
    const t = Player.cur(), S = Player.S;
    if (t && t.id !== last) {
      last = t.id; samples = waves.get(t.id) || null;
      tint(t).then(c => { if (Player.cur()?.id !== t.id) return; acc = c?.acc || '#fff'; const st = document.documentElement.style; st.setProperty('--acc', acc); st.setProperty('--now', c?.page || '#2b2b2b'); paint(); });
      waveOf(t).then(w => { if (Player.cur()?.id === t.id) { samples = w; paint(); } }).catch(() => {});
      if (!$('#full').hidden) fullscreen(mode, true);
    }
    play.replaceChildren(icon(S.playing ? 'pause' : 'play')); play.ariaLabel = play.title = S.playing ? 'Пауза' : 'Играть'; play.style.opacity = S.loading ? .6 : 1;
    sh.className = S.shuffle ? 'on' : ''; rp.className = S.repeat !== 'off' ? 'on' : ''; rp.replaceChildren(icon(S.repeat === 'one' ? 'one' : 'repeat'));
    rp.title = { off: 'Повтор', all: 'Повторять всё', one: 'Повторять трек' }[S.repeat];
    document.querySelectorAll('.tr,.tc').forEach(r => r.classList.toggle('on', +r.dataset.id === t?.id));
    tick(); paintNow();
    clearTimeout(saver); saver = setTimeout(() => { const from = Math.max(0, S.pos - 20); store.set('queue', { q: S.queue.slice(from, from + 200).map(slim), pos: S.pos - from }); }, 1000);
  });
}

// ---------- треки и карточки ----------
const artist = t => el('button', { className: 'lnk', textContent: t.user?.username || '', onclick: e => { e.stopPropagation(); if (t.user) go('user', t.user.id); } });
function likeBtn(t) {
  const on = liked.has(t.id), b = ib('heart', on ? 'Убрать лайк' : 'Лайк', async e => {
    e.stopPropagation(); const add = !liked.has(t.id);
    if (!real() && !add && !isOwnLike(t.id)) return toast('Этот лайк стоит в SoundCloud, убрать его можно на сайте', ['Открыть сайт', () => call('open', t.permalink_url)]);
    b.disabled = true;
    Sync.touch(t.id, add);
    try {
      if (!real()) { if (add) own.likes.unshift(slim(t)); else own.likes = own.likes.filter(x => x.id !== t.id); keep(); }
      else try { await api(add ? 'PUT' : 'DELETE', '/users/' + me.id + '/track_likes/' + t.id); Sync.forget(t.id); }
        catch (err) { if (!add && err.status === 404) Sync.forget(t.id); else { Sync.later(t, add); if (!likeBtn.told) { likeBtn.told = true; toast('SoundCloud сейчас не принял лайк. Запомнил его и отправлю позже'); } } }
      add ? liked.add(t.id) : liked.delete(t.id); drawSide();
      document.querySelectorAll('.like[data-id="' + t.id + '"]').forEach(x => { x.classList.toggle('on', add); x.title = x.ariaLabel = add ? 'Убрать лайк' : 'Лайк'; });
    } catch (err) { Sync.touch(t.id); fail(err); }
    b.disabled = false;
  }, 'like i' + (on ? ' on' : ''));
  b.dataset.id = t.id; return b;
}
const playFrom = (t, list) => Player.cur()?.id === t.id && Player.audio.src ? Player.toggle() : Player.playList(list, list.indexOf(t));
let hoverT; // навёл на трек: ссылку на звук берём заранее
function trackRow(t, i, list) {
  const play = () => playFrom(t, list);
  const r = el('div', { className: 'tr' + (Player.cur()?.id === t.id ? ' on' : ''), ondblclick: e => { if (!e.target.closest('button')) play(); }, oncontextmenu: e => { e.preventDefault(); trackMenu(t, e.clientX, e.clientY); }, onpointerenter: () => { clearTimeout(hoverT); if (!Player.locked(t) && t.policy !== 'SNIP') hoverT = setTimeout(() => Player.warm(t), 180); }, onpointerleave: () => clearTimeout(hoverT) },
    el('button', { className: 'n', ariaLabel: 'Играть ' + t.title, onclick: play }, el('span', { textContent: i + 1 }), icon('play')), art(t, 't120x120'),
    el('div', { className: 't' }, el('b', { textContent: t.title, title: t.title }), artist(t)),
    Player.locked(t) && alts[t.id] === 0 ? el('span', { className: 'tag', textContent: 'на сайте', title: 'Играет только на сайте SoundCloud' }) : t.policy === 'SNIP' && !alts[t.id] ? el('span', { className: 'tag', textContent: 'отрывок', title: 'Целиком только с подпиской SoundCloud' }) : el('span'),
    el('span', { className: 'plays', textContent: t.playback_count ? compact(t.playback_count) : '', title: 'Прослушивания' }), likeBtn(t), el('span', { className: 'time', textContent: time(t.policy === 'SNIP' && !alts[t.id] ? t.duration : t.full_duration || t.duration) }), ib('more', 'Ещё', e => { const b = e.currentTarget.getBoundingClientRect(); trackMenu(t, b.right, b.bottom); }, 'i'));
  r.dataset.id = t.id; return r;
}
// В своих плейлистах данные старые: обновляем, иначе висят прошлые пометки «отрывок»
async function renew(list) {
  const old = list.filter(t => !t.media || Date.now() - (seen.get(t) || 0) > 20 * 60e3), parts = []; for (let i = 0; i < old.length; i += 50) parts.push(old.slice(i, i + 50));
  for (const p of parts) { const by = new Map((await get('/tracks', { ids: p.map(t => t.id).join(',') })).map(t => [t.id, t])); for (const t of p) { const n = by.get(t.id); if (n) { delete t.snip; Object.assign(t, n); seen.set(t, Date.now()); } } }
  return old.length;
}
const country = c => { try { return new Intl.DisplayNames(['ru'], { type: 'region' }).of(c); } catch { return c; } };
function trackCard(t, list) {
  const play = () => playFrom(t, list), at = e => { const b = e.currentTarget.getBoundingClientRect(); trackMenu(t, b.right, b.bottom); };
  const tag = Player.locked(t) && alts[t.id] === 0 ? 'на сайте' : t.policy === 'SNIP' && !alts[t.id] ? 'отрывок' : '', go1 = ib('play', 'Играть ' + t.title, play, 'go');
  const c = el('div', { className: 'tc' + (Player.cur()?.id === t.id ? ' on' : ''), oncontextmenu: e => { e.preventDefault(); trackMenu(t, e.clientX, e.clientY); }, onpointerenter: () => { clearTimeout(hoverT); if (!Player.locked(t) && t.policy !== 'SNIP') hoverT = setTimeout(() => Player.warm(t), 180); }, onpointerleave: () => clearTimeout(hoverT) },
    el('div', { className: 'pic' }, el('button', { className: 'open', ariaLabel: 'Играть ' + t.title, tabIndex: -1, onclick: play }, art(t)), tag && el('span', { className: 'tag', textContent: tag }), go1),
    el('div', { className: 'nm' }, likeBtn(t), el('b', { textContent: t.title, title: t.title }), ib('more', 'Ещё', at, 'i')), artist(t));
  c.dataset.id = t.id; return c;
}
// Песни плиткой или списком. Выбор общий для всего приложения и запоминается
const viewMode = () => store.get('view', 'grid');
function trackList(list, { tools, filter, onFilter } = {}) {
  const box = el('div', { className: 'tview' }), body = el('div'), none = el('div', { className: 'empty', textContent: 'Ничего не нашлось.', hidden: true }); let q = '';
  const one = (t, i) => viewMode() === 'grid' ? trackCard(t, list) : trackRow(t, i, list), fits = t => !q || (t.title + ' ' + (t.user?.username || '')).toLowerCase().includes(q);
  const sift = () => { let n = 0; list.forEach((t, i) => { const ok = fits(t); n += ok; if (body.children[i]) body.children[i].hidden = !ok; }); none.hidden = n > 0 || !q; };
  box.add = t => { const n = one(t, list.length - 1); n.hidden = !fits(t); if (!n.hidden) none.hidden = true; body.append(n); };
  const bt = !tools ? null : ['grid', 'list'].map(m => { const b = ib(m === 'grid' ? 'tiles' : 'list', m === 'grid' ? 'Плиткой' : 'Списком', () => { store.set('view', m); document.querySelectorAll('.tview').forEach(x => x.redraw()); }, 'vb'); b.dataset.m = m; return b; });
  box.redraw = () => { const m = viewMode(); body.className = m === 'grid' ? 'tiles' : ''; body.replaceChildren(...list.map(one)); bt?.forEach(b => { b.classList.toggle('on', b.dataset.m === m); b.ariaPressed = String(b.dataset.m === m); }); sift(); };
  if (tools) box.append(el('div', { className: 'tools' }, bt, filter && el('input', { className: 'field', type: 'search', placeholder: 'Фильтр', ariaLabel: 'Фильтр по названию и исполнителю', oninput: e => { q = e.target.value.trim().toLowerCase(); sift(); if (q) onFilter?.(); } })));
  if (filter && list[0] && !Player.locked(list[0]) && list[0].policy !== 'SNIP') setTimeout(() => { if (box.isConnected) Player.warm(list[0]); }, 400); // первый трек готовим сразу
  box.append(body, none); box.redraw(); return box;
}
function menu(x, y, items) {
  document.querySelector('.menu')?.remove();
  const m = el('div', { className: 'menu', role: 'menu' }, items.map(([l, f]) => el('button', { role: 'menuitem', textContent: l, onclick: () => { m.remove(); f(); } })));
  document.body.append(m); const b = m.getBoundingClientRect();
  m.style.left = Math.max(8, Math.min(x, innerWidth - b.width - 8)) + 'px'; m.style.top = Math.max(8, Math.min(y, innerHeight - b.height - 8)) + 'px'; m.firstChild.focus();
}
addEventListener('pointerdown', e => { if (!e.target.closest('.menu')) document.querySelector('.menu')?.remove(); });
function trackMenu(t, x, y) {
  menu(x, y, [['Играть следующим', () => Player.addNext(t)], ['В конец очереди', () => Player.addEnd(t)],
    ['Добавить в плейлист', () => menu(x, y, [['+ Новый плейлист', () => newPlaylist(t)], ...[...own.sets, ...(real() ? mine.filter(p => p.user?.id === me.id) : [])].map(p => [p.title, () => addTo(p, t)])])],
    ...(ownSet() ? [['Убрать из плейлиста', () => { const p = ownSet(); p.tracks = p.tracks.filter(q => q.id !== t.id); keep(); go('set', p.id, 1); }]] : []),
    ...(current === 'foryou' ? ForYou.menu(t) : []),
    ...(current === 'radar' && t.user ? [['Не показывать в радаре', () => Radar.hide(t.user)]] : []),
    ['Открыть исполнителя', () => t.user && go('user', t.user.id)], ['Открыть на SoundCloud', () => call('open', t.permalink_url)]]);
}
const ownSet = () => own.sets.find(p => current === 'set:' + p.id);
async function addTo(p, t) {
  if (p.local) { if (p.tracks.some(x => x.id === t.id)) return toast('Трек уже есть в этом плейлисте'); p.tracks.push(slim(t)); keep(); return toast('Добавил в «' + p.title + '»'); }
  try {
    const full = await get('/playlists/' + p.id, { representation: 'full' }), ids = (full.tracks || []).map(x => x.id);
    if (ids.length < full.track_count) throw Error('SoundCloud отдал плейлист не целиком, поэтому я ничего не менял.');
    if (ids.includes(t.id)) return toast('Трек уже есть в этом плейлисте');
    if (ids.length >= 500) throw Error('В плейлисте уже 500 треков, больше SoundCloud не даёт.');
    await api('PUT', '/playlists/' + p.id, null, { playlist: { tracks: [...ids, t.id] } }); toast('Добавил в «' + p.title + '»');
  } catch (e) { fail(e); }
}
const createPlaylist = (title, ids, hidden) => api('POST', '/playlists', null, { playlist: { title, sharing: hidden ? 'private' : 'public', tracks: ids, _resource_id: 'f-', _resource_type: 'playlist' } });
async function newPlaylist(t) { if (!real()) { newOwn(t.title, [t]); return toast('Создал плейлист «' + t.title + '»'); } try { await createPlaylist(t.title, [t.id], true); toast('Создал приватный плейлист «' + t.title + '»'); loadMine(); } catch (e) { if (e.status !== 403) return fail(e); newOwn(t.title, [t]); toast('SoundCloud не дал создать плейлист, сохранил его в Nimbus'); } }
const openSet = p => go('set', p.kind === 'system-playlist' ? p.urn || p.id : p.id);
async function playSet(o) {
  try {
    if (o.local) return o.tracks.length ? Player.playList(o.tracks) : toast('Тут пока нет треков');
    const list = o.username ? (await get('/users/' + o.id + '/toptracks', { limit: 30 })).collection || []
      : await hydrate((await get((o.kind === 'system-playlist' ? '/system-playlists/' + (o.urn || o.id) : '/playlists/' + o.id), { representation: 'full' })).tracks || []);
    if (!list.length) return toast('Тут пока нет треков'); Player.playList(list);
  } catch (e) { fail(e); }
}
const playBtn = (o, name) => ib('play', 'Играть ' + name, () => playSet(o), 'go');
const card = o => { const u = !!o.username, n = o.username || o.title;
  return el('div', { className: 'card' + (u ? ' round' : '') }, el('button', { className: 'open', onclick: () => u ? go('user', o.id) : openSet(o) }, art(o), el('div', { className: 't' }, el('b', { textContent: n }), el('small', { textContent: u ? 'Исполнитель' : o.user?.username || 'SoundCloud' }))), playBtn(o, n)); };
const quick = (o, n, a, open) => el('div', { className: 'q' }, a, el('b', { textContent: n }), el('button', { className: 'open', ariaLabel: n, onclick: open }));
const favArt = () => el('div', { className: 'art fav' }, icon('heart'));
const grid = (list, one) => {
  const g = el('div', { className: one ? 'row1' : 'grid' }, list.map(card)); if (!one) return g;
  const move = d => g.scrollBy({ left: d * Math.max(192, Math.floor(g.clientWidth / 196) * 196), behavior: 'smooth' });
  const l = ib('back', 'Листать назад', () => move(-1), 'rnd'), r = ib('back', 'Листать вперёд', () => move(1), 'rnd flip'), a = el('div', { className: 'arrows' }, l, r);
  const upd = () => { a.hidden = g.scrollWidth <= g.clientWidth + 2; l.disabled = g.scrollLeft < 2; r.disabled = g.scrollLeft + g.clientWidth > g.scrollWidth - 2; };
  g.onscroll = upd; new ResizeObserver(upd).observe(g); return el('div', { className: 'shelf' }, a, g);
};
const empty = (text, btn, f) => el('div', { className: 'empty' }, text, btn && el('br'), btn && el('button', { className: 'btn', textContent: btn, onclick: f }));

// ---------- страницы ----------
const pages = {
  async home() {
    // подборки показываем с прошлого раза сразу, а свежие подтягиваем следом
    const mini = x => ({ id: x.id, urn: x.urn, kind: x.kind, title: x.title, username: x.username, artwork_url: x.artwork_url || x.calculated_artwork_url || x.tracks?.find(t => t.artwork_url)?.artwork_url, avatar_url: x.avatar_url, user: x.user && { username: x.user.username, avatar_url: x.user.avatar_url } });
    const load = () => get('/mixed-selections', { limit: 12 }).then(d => { const s = { at: Date.now(), collection: (d.collection || []).map(s => ({ title: s.title, items: { collection: (s.items?.collection || []).map(mini) } })) }; store.set('home', s); return s; });
    let d = store.get('home'); if (!d?.collection?.length) d = await load(); else if (Date.now() - d.at > 3 * 36e5) { const my = view; load().then(() => { if (my === view && current === 'home' && $('#main').scrollTop < 40) go('home', undefined, 1); }).catch(() => {}); }
    const H = new Date().getHours();
    const out = [el('h1', { textContent: H < 5 ? 'Доброй ночи' : H < 12 ? 'Доброе утро' : H < 18 ? 'Добрый день' : 'Добрый вечер' })];
    const rows = (d.collection || []).map(s => [s.title, (s.items?.collection || []).filter(x => (x.title && x.kind !== 'track') || x.username)]).filter(r => r[1].length);
    const top = allSets().length ? allSets() : rows.flatMap(r => r[1]).slice(0, 6);
    out.push(el('div', { className: 'quick' }, quick(null, 'Лайки', favArt(), () => go('likes')), top.slice(0, 7).map(p => quick(p, p.title || p.username, art(p, 't120x120'), () => p.username ? go('user', p.id) : openSet(p)))));
    for (const [t, it] of rows) out.push(el('h2', { textContent: t }), grid(it, true));
    tintPage(top[0] || rows[0]?.[1][0]);
    if (!rows.length) out.push(empty('SoundCloud сейчас ничего не советует. Найди что-нибудь через поиск.')); return out;
  },
  async search(v = '') {
    if (!v) return [empty('Напиши сверху трек, исполнителя или плейлист.')];
    const [t, u, p] = await Promise.all([get('/search/tracks', { q: v, limit: 40 }), get('/search/users', { q: v, limit: 10 }).catch(() => ({})), get('/search/playlists_without_albums', { q: v, limit: 12 }).catch(() => ({}))]);
    const T = t.collection || [], U = u.collection || [], P = p.collection || []; if (!T.length && !U.length && !P.length) return [empty('Ничего не нашлось. Попробуй написать по-другому.')];
    return [...(U.length ? [el('h2', { textContent: 'Исполнители', style: 'margin-top:4px' }), grid(U, true)] : []), ...(T.length ? [el('h2', { textContent: 'Треки' }), trackList(T, { tools: true })] : []), ...(P.length ? [el('h2', { textContent: 'Плейлисты' }), grid(P)] : [])];
  },
  async likes() {
    const list = [...own.likes], my = view, sub = el('span', { className: 'dim' }), btn = el('button', { className: 'btn sec', textContent: 'Показать ещё', hidden: true });
    let next = me && '/users/' + me.id + '/track_likes?limit=100', busy = null, box = null;
    const label = () => { sub.textContent = tracksN(list.length) + (next ? ', это не все' : ''); btn.hidden = !next; };
    const more = () => busy ||= (async () => { btn.disabled = true; try { const d = await get(next); if (my !== view) return; for (const x of d.collection || []) if (x.track && !Sync.gone(x.track.id) && !list.some(t => t.id === x.track.id)) { liked.add(x.track.id); list.push(x.track); box?.add(x.track); } next = d.next_href; } catch (e) { fail(e); return false; } finally { btn.disabled = false; busy = null; label(); } })();
    const all = async () => { while (next && my === view) if (await more() === false) break; };
    btn.onclick = more; if (next) await more(); label(); tintPage(list[0]); box = trackList(list, { tools: true, filter: true, onFilter: all });
    renew(own.likes).then(n => { if (n && box.isConnected) box.redraw(); }).catch(() => {});
    new IntersectionObserver(e => { if (e[0].isIntersecting && next) more(); }, { root: $('#main'), rootMargin: '700px' }).observe(btn);
    return [...head({ title: 'Лайки', likes: true }, sub, list), Sync.bar(), box, btn, !list.length && empty(me ? 'Лайков нет, или они скрыты в профиле.' : 'Нажми на сердечко у любого трека, и он появится тут.', !me && 'Подключить мой SoundCloud', () => go('login'))].filter(Boolean);
  },
  async login() {
    const inp = el('input', { className: 'field', placeholder: 'soundcloud.com/твой-ник', ariaLabel: 'Ссылка на профиль' }), msg = el('div', { className: 'bad' }), b = el('button', { className: 'btn', textContent: 'Подключить' });
    const f = el('form', { className: 'imp', onsubmit: async e => {
      e.preventDefault(); msg.textContent = '';
      const nick = inp.value.trim().replace(/^https?:\/\//i, '').replace(/^(www\.|m\.)?soundcloud\.com\//i, '').split(/[/?#]/)[0].replace(/^@/, '');
      if (!/^[\w-]+$/.test(nick) || nick === 'you') { msg.textContent = 'Нужна ссылка на профиль, например soundcloud.com/твой-ник'; return; }
      b.disabled = true;
      try { const u = await get('/resolve', { url: 'https://soundcloud.com/' + nick }); if (u.kind !== 'user') throw Error('Это ссылка не на профиль.'); store.set('profile', u.id); await loadMe(); toast('Подключил профиль ' + u.username); go('home'); }
      catch (err) { msg.textContent = err.status === 404 ? 'Такого профиля нет. Проверь ссылку.' : err.message; } b.disabled = false;
    } }, el('h1', { textContent: 'Подключить SoundCloud' }), el('div', { className: 'dim', textContent: 'Вставь ссылку на свой профиль. Входить и вводить пароль не нужно. Появятся твои открытые плейлисты и лайки, а новые лайки и плейлисты будут храниться в Nimbus.' }), inp, el('div', {}, b), msg);
    if (real()) return accountPage();
    // вход: человек входит в обычном браузере и переносит ключ сюда
    const key = el('input', { className: 'field', type: 'password', autocomplete: 'off', spellcheck: false, placeholder: 'Значение oauth_token', ariaLabel: 'Ключ входа' }), km = el('div', { className: 'bad', role: 'status' }), kb = el('button', { className: 'btn', textContent: 'Войти' });
    const step = (...x) => el('li', {}, ...x), cp = t => el('b', { textContent: t });
    const k = el('form', { className: 'imp', onsubmit: async e => {
      e.preventDefault(); km.textContent = ''; if (!key.value.trim()) { km.textContent = 'Сначала вставь ключ.'; return; } kb.disabled = true; kb.textContent = 'Проверяю…';
      try { await call('loginKey', key.value); key.value = ''; kept.clear(); loginAt = Date.now(); await loadMe(); toast('Вошёл как ' + me.username); go('login', undefined, 1); }
      catch (err) { km.textContent = err.message; } kb.disabled = false; kb.textContent = 'Войти';
    } }, el('h1', { textContent: 'Войти в SoundCloud' }), el('div', { className: 'dim', textContent: 'Лайки и плейлисты будут общими с сайтом, и заработает твоя подписка.' }),
      el('ol', { className: 'steps' }, step('Открой SoundCloud в своём браузере и войди там как обычно. ', el('button', { type: 'button', className: 'lnk', textContent: 'Открыть SoundCloud', onclick: () => call('open', 'https://soundcloud.com/discover') })),
        step('На этой странице нажми ', cp('F12'), ' и вверху выбери вкладку ', cp('Application'), ' (по-русски «Приложение»). Если её не видно, нажми ', cp('»'), '.'),
        step('Слева открой ', cp('Cookies'), ' (Файлы cookie), потом ', cp('https://soundcloud.com'), '.'),
        step('Найди строку ', cp('oauth_token'), ', дважды нажми на её значение и скопируй.'), step('Вставь сюда:')),
      key, el('div', {}, kb), km, el('div', { className: 'dim', textContent: 'Этот ключ работает как пароль. Никому его не отправляй. Nimbus хранит его только на этом компьютере и показывает только SoundCloud.' }));
    f.querySelector('h1').replaceWith(el('h2', { textContent: 'Или без входа' }));
    return [k, f];
  },
  async set(id) {
    const o = own.sets.find(p => p.id === id);
    if (o) {
      tintPage(o); const h = head(o, el('span', { className: 'dim', textContent: tracksN(o.tracks.length) + ', хранится в Nimbus' }), o.tracks);
      h[1].append(el('button', { className: 'lnk', textContent: 'Удалить плейлист', onclick: () => toast('Удалить «' + o.title + '»?', ['Удалить', () => { own.sets = own.sets.filter(p => p !== o); keep(); go('home'); }]) }));
      const tv = o.tracks.length && trackList(o.tracks, { tools: true, filter: true }); if (tv) renew(o.tracks).then(n => { if (n) { store.set('own', { ...own, likes: own.likes.map(slim), sets: own.sets.map(s => ({ ...s, tracks: s.tracks.map(slim) })) }); if (tv.isConnected) tv.redraw(); } }).catch(() => {});
      return [...h, o.tracks.length ? tv : empty('Тут пока нет треков.')];
    }
    const sys = String(id).includes('system-playlists'), p = await get((sys ? '/system-playlists/' : '/playlists/') + id, { representation: 'full' });
    const list = await hydrate(p.tracks || []);
    tintPage(p); return [...head(p, el('span', { className: 'dim', textContent: [p.user?.username, tracksN(list.length), time(list.reduce((s, t) => s + (t.full_duration || t.duration || 0), 0))].filter(Boolean).join(', ') }), list), list.length ? trackList(list, { tools: true, filter: true }) : empty('Тут пока нет треков.')];
  },
  async user(id) {
    const c = q => get('/users/' + id + q).then(d => d.collection || []).catch(() => []);
    const [u, top, fresh, al, pl] = await Promise.all([get('/users/' + id), c('/toptracks?limit=10'), c('/tracks?limit=30'), c('/albums?limit=20'), c('/playlists_without_albums?limit=20')]);
    const pop = top.slice(0, 10);
    tintPage(u); return [...head(u, el('span', { className: 'dim', textContent: (u.followers_count || 0).toLocaleString('ru') + ' подписчиков' }), pop.length ? pop : fresh, true),
      pop.length > 0 && el('h2', { textContent: 'Популярное' }), pop.length > 0 && trackList(pop, { tools: true }), al.length > 0 && el('h2', { textContent: 'Альбомы' }), al.length > 0 && grid(al, true),
      fresh.length > 0 && el('h2', { textContent: 'Новое' }), fresh.length > 0 && trackList(fresh, { tools: !pop.length }), pl.length > 0 && el('h2', { textContent: 'Плейлисты' }), pl.length > 0 && grid(pl, true)].filter(Boolean);
  },
  async settings() {
    const c = Presence.cfg, on = el('input', { type: 'checkbox', checked: c.on }), id = el('input', { className: 'field', placeholder: 'Application ID, 17–20 цифр', value: c.id, ariaLabel: 'Application ID', inputMode: 'numeric' }), st = el('div', { className: 'dim', role: 'status' }), my = view;
    const text = { off: 'Выключено.', wait: 'Подключаюсь к Discord…', on: 'Работает. Включи трек и посмотри свой профиль.', closed: 'Discord не найден. Открой его на этом компьютере, Nimbus подключится сам.', bad: 'Discord не знает такой ID. Проверь, что скопировал Application ID.' };
    const show = async () => { if (my !== view) return clearInterval(tm); const s = await call('discordStatus').catch(() => 'off'); st.textContent = on.checked && !/^\d{17,20}$/.test(id.value.trim()) ? 'Вставь Application ID, там только цифры.' : text[s]; st.className = s === 'bad' ? 'bad' : 'dim'; };
    const save = async () => { await Presence.save({ on: on.checked, id: /^\d{17,20}$/.test(id.value.trim()) ? id.value.trim() : '' }); show(); };
    const tm = setInterval(show, 1000); on.onchange = save; id.oninput = save; show();
    // сеть
    const px = el('input', { className: 'field', placeholder: 'socks5://127.0.0.1:1080', ariaLabel: 'Адрес прокси', value: await call('proxyGet').catch(() => '') }), ns = el('div', { className: 'dim', role: 'status', textContent: 'Проверяю…' }), sv = el('button', { className: 'btn', textContent: 'Сохранить и проверить' });
    const look = async () => { ns.className = 'dim'; ns.textContent = 'Проверяю…'; try { const g = await call('geo'); ns.textContent = 'SoundCloud видит Nimbus в стране: ' + country(g.code) + '. Ответил за ' + (g.ms / 1000).toFixed(1).replace('.', ',') + ' с.'; } catch (e) { ns.className = 'bad'; ns.textContent = px.value.trim() ? 'Через этот прокси SoundCloud не открылся. ' + e.message : e.message; } };
    const fp = el('form', { className: 'imp', onsubmit: async e => { e.preventDefault(); sv.disabled = true; try { await call('proxySet', px.value); kept.clear(); store.set('home', null); Player.forget(); (altFor.tried || new Set()).clear(); await look(); if (ns.className !== 'bad') loadMe().catch(() => {}); } catch (err) { ns.className = 'bad'; ns.textContent = err.message; } sv.disabled = false; } }, el('h2', { textContent: 'Сеть', style: 'margin:22px 0 0' }), ns,
      el('div', { className: 'dim', textContent: 'От страны зависит, какие треки SoundCloud отдаёт целиком. Если Nimbus ходит мимо твоего VPN, впиши сюда адрес прокси. Пустое поле: как вся система.' }), px, el('div', {}, sv)); look();
    return [el('div', { className: 'imp' }, el('h1', { textContent: 'Настройки' }), el('h2', { textContent: 'Discord', style: 'margin:14px 0 0' }), el('label', {}, on, 'Показывать в Discord, что я слушаю'), id, st,
      el('div', { className: 'dim', textContent: 'Статус виден, только пока играет музыка. На паузе он пропадает.' })), fp];
  },
  move: async () => [importer]
};
const head = (o, sub, list, round) => { const n = o.title || o.username;
  return [el('div', { className: 'head' + (round ? ' round' : '') }, o.likes ? favArt() : art(o, 't500x500'), el('div', { className: 'in' }, el('h1', { textContent: n, className: n.length > 22 ? 'long' : '' }), sub)),
    el('div', { className: 'acts' }, el('button', { className: 'go', ariaLabel: 'Играть', title: 'Играть', disabled: !list.length, onclick: () => Player.playList(list, Player.S.shuffle ? Math.floor(Math.random() * list.length) : 0) }, icon('play')))]; };
function tintPage(o) { const my = view; pageTinted = true; tint(o).then(c => { if (my === view) $('#main').style.setProperty('--page', c?.page || '#333'); }); }
let pageTinted = false;

async function go(name, arg, isBack) {
  const my = ++view, m = $('#main'); buildBar.close(); pageTinted = false;
  if (name !== 'search') box.value = ''; else if (document.activeElement !== box) box.value = arg || '';
  if (!isBack && current && !(name === 'search' && current.startsWith('search'))) { back.push([current, m.scrollTop]); if (back.length > 50) back.shift(); }
  current = name + (arg != null ? ':' + arg : ''); m.scrollTop = 0;
  document.querySelectorAll('[data-p]').forEach(b => b.classList.toggle('on', b.dataset.p === name));
  document.querySelectorAll('#mine .mini').forEach(b => b.classList.toggle('on', name === 'set' && b.dataset.id === String(arg)));
  const slow = setTimeout(() => { if (my === view) m.replaceChildren(el('div', { className: 'empty', textContent: 'Загружаю…' })); }, 250);
  try { const c = await pages[name](arg); clearTimeout(slow); if (my === view) { if (!pageTinted) m.style.setProperty('--page', '#131313'); m.replaceChildren(...c); if (isBack) m.scrollTop = isBack; } }
  catch (e) { clearTimeout(slow); if (my === view) m.replaceChildren(empty(e.message, e.status === 403 ? 'Пройти проверку' : 'Попробовать ещё раз', async () => { if (e.status === 403) await call('check').catch(() => {}); go(name, arg, 1); })); }
  bk.disabled = !back.length;
}
const goBack = () => { const b = back.pop(); if (!b) return; const i = b[0].indexOf(':'); i < 0 ? go(b[0], undefined, b[1] || 1) : go(b[0].slice(0, i), b[0].slice(i + 1), b[1] || 1); };
const bk = ib('back', 'Назад', goBack, 'rnd'), hm = ib('home', 'Главная', () => go('home'), 'rnd'), box = el('input', { type: 'search', placeholder: 'Что включим?', ariaLabel: 'Поиск' }), acct = el('div'); hm.dataset.p = 'home';
let typing; box.oninput = () => { clearTimeout(typing); typing = setTimeout(() => go('search', box.value.trim() || undefined), 350); };
$('#top').append(el('div', { className: 'brand' }, el('img', { src: 'icon.png', alt: '' }), 'Nimbus'), el('div', { className: 'mid0' }, bk, hm, el('div', { className: 'find' }, icon('search'), box)), acct);

// ---------- аккаунт ----------
// ---------- статус в Discord ----------
const Presence = (() => {
  const A = Player.audio, cfg = store.get('discord', { on: false, id: '' }); let shown = null, off = null;
  const active = () => cfg.on && cfg.id;
  function push(force) {
    clearTimeout(off); off = null; if (!active()) return;
    const t = Player.cur(); force = force === true;
    if (!t || A.paused || A.ended || A.readyState < 3) { // короткая пауза между треками не мигает
      off = setTimeout(() => { if (shown) { shown = null; call('presence', null).catch(() => {}); } }, A.paused && !Player.S.loading ? 250 : 1500); return;
    }
    const start = Date.now() - A.currentTime * 1000, duration = (isFinite(A.duration) && A.duration ? A.duration : (t.duration || 0) / 1000) * 1000; if (!duration) return;
    if (!force && shown && shown.id === t.id && Math.abs(shown.start - start) < 300 && Math.abs(shown.duration - duration) < 1000) return;
    shown = { id: t.id, start, duration }; const open = t.sharing !== 'private';
    call('presence', { title: t.title, artist: t.user?.username || '', start, duration, url: open ? (t.permalink_url || '').split('?')[0] : '', artistUrl: open ? t.user?.permalink_url : '', cover: cover(t, 't500x500') }).catch(() => {});
  }
  let settle; const soon = () => { clearTimeout(settle); settle = setTimeout(push, 350); }; // ждём, пока звук реально пойдёт
  for (const e of ['playing', 'seeked', 'durationchange']) A.addEventListener(e, soon);
  for (const e of ['pause', 'waiting', 'ended']) A.addEventListener(e, () => { clearTimeout(settle); push(); });
  setInterval(() => { if (!off) push(); }, 1000); // если звук подвис или сбился, время в Discord поправится само
  const apply = () => { shown = null; return call('discord', active() ? cfg.id : '').then(() => push(true)); };
  return { cfg, apply, save(v) { Object.assign(cfg, v); store.set('discord', cfg); return apply(); } };
})();

// ---------- обновления ----------
let upd = null, version = '', updBusy = false;
async function checkUpdate(quiet) {
  if (updBusy) return; updBusy = true; drawSide();
  try { upd = await call('updateCheck'); if (upd.version && quiet) toast('Вышла новая версия ' + upd.version, ['Обновить', doUpdate]); else if (!quiet && !upd.version) toast('У тебя последняя версия ' + upd.current); }
  catch (e) { if (!quiet) toast(e.message); }
  updBusy = false; drawSide();
}
async function doUpdate() {
  if (updBusy || !upd?.version) return;
  if (upd.reinstall) return toast('Для версии ' + upd.version + ' нужен новый установщик. Попроси его у Claude.');
  updBusy = true; drawSide();
  try { await call('updateInstall'); toast('Готово, перезапускаюсь'); } catch (e) { toast(e.message); updBusy = false; drawSide(); }
}

function drawSide() {
  const row = (p, a, title, sub, f) => { const b = el('button', { className: 'mini', onclick: f }, a, el('div', { className: 't' }, el('b', { textContent: title }), el('small', { textContent: sub }))); if (p) b.dataset.id = p.id; return b; };
  const fav = row(null, favArt(), 'Лайки', real() ? tracksN(liked.size) : me ? 'SoundCloud и Nimbus' : tracksN(own.likes.length), () => go('likes')); fav.dataset.p = 'likes';
  const mv = el('button', { className: 'move', onclick: () => go('move') }, icon('move'), 'Перенести из Spotify'); mv.dataset.p = 'move';
  const sb = el('button', { className: 'move', onclick: () => go('stats') }, icon('chart'), 'Статистика'); sb.dataset.p = 'stats';
  $('#side').replaceChildren(el('h2', { textContent: 'Моя музыка' }), el('div', { id: 'mine' }, fav, allSets().map(p => row(p, art(p, 't120x120'), p.title, tracksN(p.local ? p.tracks.length : p.track_count || 0), () => openSet(p)))), typeof ForYou === 'undefined' ? '' : ForYou.button(), typeof Radar === 'undefined' ? '' : Radar.button(), sb, mv,
    upd?.version ? el('button', { className: 'move new', disabled: updBusy, title: upd.notes, onclick: doUpdate }, icon('down'), el('div', { className: 't' }, el('span', { textContent: updBusy ? 'Обновляю…' : 'Обновить до ' + upd.version }), upd.notes && el('small', { textContent: upd.notes })))
      : el('button', { className: 'ver', disabled: updBusy, onclick: () => checkUpdate() }, updBusy ? 'Проверяю…' : 'Проверить обновления', el('span', { textContent: version })));
  const gear = ib('gear', 'Настройки', () => go('settings'), 'rnd'); gear.dataset.p = 'settings';
  acct.replaceChildren(gear, me ? el('button', { className: 'ava', title: me.username, ariaLabel: 'Аккаунт ' + me.username, onclick: e => { const r = e.currentTarget.getBoundingClientRect(); menu(r.right - 230, r.bottom + 6, [['Мой профиль', () => go('user', me.id)], [me.guest ? 'Войти в аккаунт' : 'Вход и подписка', () => go('login')], [me.guest ? 'Отключить профиль' : 'Выйти', signOut]]); } }, art(me, 't120x120')) : el('button', { className: 'pill', textContent: 'Войти', onclick: () => go('login') }));
  document.querySelectorAll('[data-p]').forEach(b => b.classList.toggle('on', b.dataset.p === current.split(':')[0]));
  document.querySelectorAll('#mine [data-id]').forEach(b => b.classList.toggle('on', current === 'set:' + b.dataset.id));
}
async function loadMine() {
  if (!me) return;
  const grab = async first => { const out = []; let url = first; for (let i = 0; url && i < 10; i++) { const d = await get(url); out.push(...(d.collection || [])); url = d.next_href; } return out; };
  const [a, b] = await Promise.allSettled([grab('/users/' + me.id + '/playlists_without_albums?limit=50'), grab('/users/' + me.id + (me.guest ? '/playlist_likes?limit=50' : '/playlists/liked_and_owned?limit=50'))]);
  const all = new Map(); for (const r of [a, b]) for (const x of r.value || []) { const p = x.playlist || x; if (p?.id && p.title) all.set(p.id, p); }
  mine = [...all.values()]; drawSide();
}
let loginTry = 0, loginT = 0;
function relogin() { clearTimeout(loginT); loginT = setTimeout(() => loadMe().catch(() => {}), [8e3, 30e3, 120e3][loginTry] || 600e3); loginTry++; }
async function loadMe() {
  Sync.reset(); me = null; liked = new Set(own.likes.map(t => t.id)); mine = []; let site = await call('logged'); const id = store.get('profile');
  if (site || id) {
    // нет связи или SoundCloud разово не узнал вход: ничего не стираем, показываем запомненный аккаунт и пробуем ещё
    if (site) try { me = await get('/me'); store.set('me', { id: me.id, username: me.username, avatar_url: me.avatar_url, consumer_subscription: me.consumer_subscription }); store.set('profile', me.id); loginTry = 0; }
      catch (e) { const m = store.get('me'); relogin(); if (e.status === 401) { site = false; if (loginTry === 3) toast('SoundCloud не принимает вход. Похоже, ключ устарел', ['Войти снова', () => go('login')]); if (!id) return drawSide(); } else if (m) me = m; else throw e; }
    if (!site) me = { ...await get('/users/' + id).catch(e => { relogin(); const m = store.get('me'); if (!m) throw e; return m; }), guest: true }; drawSide();
    await Promise.allSettled([loadMine(), Sync.pull()]); Sync.run();
    if (current === 'home') go('home', undefined, 1);
    document.querySelectorAll('.like').forEach(b => b.classList.toggle('on', liked.has(+b.dataset.id)));
  }
  drawSide();
}
const planOf = m => { const p = (m.consumer_subscription || m.consumer_subscriptions?.[0])?.product; if (!p) return 'SoundCloud не сказал'; const id = String(p.id || ''); return /dj/i.test(id) ? 'DJ' : /high/i.test(id) ? 'Go+' : /mid/i.test(id) ? 'Go' : /free/i.test(id) || !id ? 'нет' : p.name || id; };
function accountPage() { // что даёт подписка, видно по настоящим трекам Go+
  const res = el('div', { className: 'dim', role: 'status' }), b = el('button', { className: 'btn', textContent: 'Проверить Go+' });
  const run = async () => {
    b.disabled = true; res.textContent = 'Проверяю…';
    try {
      const L = []; for (const q of ['Miguel Sky Walker', 'Travis Scott', 'The Weeknd', 'Drake']) L.push(...((await api('GET', '/search/tracks', { q, limit: 50 })).collection || []).filter(t => t.monetization_model === 'SUB_HIGH_TIER'));
      const seenId = new Set(); for (let i = L.length; i--;) seenId.has(L[i].id) ? L.splice(i, 1) : seenId.add(L[i].id);
      const full = L.filter(t => t.policy !== 'SNIP' && t.policy !== 'BLOCK'), here = full.filter(t => !Player.locked(t));
      res.textContent = !L.length ? 'SoundCloud не показал треков Go+, проверить не на чем.' : !full.length ? 'Go+ не работает: из ' + L.length + ' треков Go+ все отдаются отрывками или закрыты.' : 'Go+ работает: целиком открыто ' + full.length + ' из ' + L.length + ' треков Go+. В Nimbus играет ' + here.length + (here.length < full.length ? ', остальные защищены и играют только на сайте.' : '.');
    } catch (e) { res.textContent = e.message; } b.disabled = false;
  };
  b.onclick = run; run();
  return [el('div', { className: 'imp' }, el('h1', { textContent: me.username }), el('div', { className: 'dim', textContent: 'Ты вошёл в SoundCloud. Подписка: ' + planOf(me) + '.' }), res, el('div', {}, b, ' ', el('button', { className: 'btn sec', textContent: 'Выйти', onclick: signOut })))];
}
async function signOut() { try { clearTimeout(loginT); loginTry = 0; store.set('profile', null); store.set('me', null); await call('logout'); kept.clear(); loginAt = Date.now(); await loadMe(); go('home'); } catch (e) { fail(e); } }

// ---------- общие лайки с SoundCloud ----------
// Из SoundCloud сюда: список лайков перечитывается сам. Отсюда в SoundCloud: лайки, которые лежат только в Nimbus, уходят по одному.
const Sync = (() => {
  const fresh = new Map(), bad = new Set(); let busy = null, at = 0, note = '', wait4 = 0, line = null;
  const gone = id => (own.unlikes || []).includes(id);
  const touch = (id, add) => add === undefined ? fresh.delete(id) : fresh.set(id, { add, at: Date.now() });
  const forget = id => { const n = own.likes.length + (own.unlikes?.length || 0); own.likes = own.likes.filter(x => x.id !== id); if (own.unlikes) own.unlikes = own.unlikes.filter(x => x !== id); if (n !== own.likes.length + (own.unlikes?.length || 0)) keep(); };
  const later = (t, add) => { const had = own.likes.some(x => x.id === t.id); own.likes = own.likes.filter(x => x.id !== t.id); own.unlikes = (own.unlikes || []).filter(x => x !== t.id); if (add) own.likes.unshift(slim(t)); else if (!had || real()) own.unlikes.push(t.id); keep(); };
  const waiting = () => real() ? own.likes.filter(t => !bad.has(t.id)).length + (own.unlikes?.length || 0) : 0;
  const clock = () => new Date(at).toLocaleTimeString('ru', { hour: '2-digit', minute: '2-digit' });
  const paint = () => { if (!line?.isConnected) return; line.textContent = note || (!me ? 'Лайки пока только в Nimbus.' : me.guest ? 'Лайки из SoundCloud приходят сюда. Чтобы лайки отсюда уходили в SoundCloud, войди в аккаунт.' : waiting() ? 'Ждут отправки в SoundCloud: ' + waiting() + '.' : at ? 'Лайки такие же, как в SoundCloud. Проверено в ' + clock() + '.' : ''); };

  async function serverIds() {
    const ids = new Set(); let u = me.guest ? '/users/' + me.id + '/track_likes?limit=200' : '/me/track_likes/ids?limit=5000';
    for (let i = 0; u && i < 25; i++) { const d = await api('GET', u); if (!Array.isArray(d.collection)) throw Error('SoundCloud не отдал лайки.'); d.collection.forEach(x => { const id = x?.track?.id ?? x; if (typeof id === 'number') ids.add(id); }); u = d.next_href; }
    return ids;
  }
  async function pull() {
    if (!me) return null; const who = me.id, ids = await serverIds(); if (me?.id !== who) return null;
    const next = new Set([...ids].filter(i => !gone(i))); own.likes.forEach(t => next.add(t.id));
    for (const [id, f] of fresh) if (Date.now() - f.at > 120e3) fresh.delete(id); else f.add ? next.add(id) : next.delete(id); // только что нажатое важнее ответа сервера
    const diff = next.size !== liked.size || [...next].some(i => !liked.has(i)), first = !at; liked = next; at = Date.now();
    if (diff) {
      for (const k of kept.keys()) if (k.includes('/track_likes')) kept.delete(k); drawSide();
      document.querySelectorAll('.like').forEach(b => { const on = liked.has(+b.dataset.id); b.classList.toggle('on', on); b.title = b.ariaLabel = on ? 'Убрать лайк' : 'Лайк'; });
      if (!first && current === 'likes' && $('#main').scrollTop < 60) go('likes', undefined, 1);
    }
    paint(); return ids;
  }
  async function push(ids) {
    const who = me.id, sent = [], todo = [...own.likes].reverse().filter(t => !bad.has(t.id)), off = [...(own.unlikes || [])], all = todo.length + off.length; let n = 0;
    const step = async (method, id) => { await api(method, '/users/' + who + '/track_likes/' + id); await wait(1200); }; // не спешим, чтобы SoundCloud не решил, что это спам
    for (const id of off) { if (!real() || me.id !== who) return; if (!gone(id)) continue; note = 'Отправляю в SoundCloud: ' + ++n + ' из ' + all; paint(); if (ids.has(id)) try { await step('DELETE', id); } catch (e) { if (e.status !== 404) throw e; } if (gone(id)) forget(id); }
    for (const t of todo) { // сначала старые, чтобы порядок остался тем же
      if (!real() || me.id !== who) return; if (!isOwnLike(t.id)) continue; note = 'Отправляю в SoundCloud: ' + ++n + ' из ' + all; paint();
      if (ids.has(t.id)) { forget(t.id); continue; }
      try { await step('PUT', t.id); sent.push(t.id); } catch (e) { if (e.status !== 404) throw e; bad.add(t.id); } // трек удалили: лайк остаётся в Nimbus
    }
    if (!sent.length) return; const now = await serverIds(); let ok = 0; // из Nimbus убираем только то, что точно дошло
    for (const id of sent) if (now.has(id) && isOwnLike(id)) { touch(id, true); forget(id); ok++; } else if (!now.has(id)) bad.add(id);
    if (ok) toast(plural(ok, 'лайк ушёл', 'лайка ушли', 'лайков ушли') + ' в SoundCloud');
  }
  function run(hand) {
    if (!me || (!hand && Date.now() < wait4)) return busy; if (hand) bad.clear();
    return busy ||= (async () => {
      note = hand ? 'Сверяю лайки…' : ''; paint();
      try { const ids = await pull(); if (ids && waiting()) { await push(ids); note = ''; await pull(); } }
      catch (e) { wait4 = Date.now() + 15 * 60e3; if (hand || (e.status === 403 && !run.told)) { run.told = true; fail(e); } }
    })().finally(() => { busy = null; note = ''; paint(); });
  }
  const bar = () => { line = el('span', { role: 'status' }); setTimeout(paint);
    return el('div', { className: 'syncbar dim' }, icon('repeat'), line, me ? el('button', { className: 'lnk', textContent: 'Сверить сейчас', onclick: () => run(true) }) : '', !real() ? el('button', { className: 'lnk', textContent: 'Войти', onclick: () => go('login') }) : ''); };
  const soon = () => { if (me && !document.hidden && Date.now() - at > 60e3) run(); };
  addEventListener('focus', soon); setInterval(() => { if (Date.now() - at > 5 * 60e3) run(); }, 60e3);
  return { run, pull, touch, forget, later, gone, bar, reset() { at = 0; wait4 = 0; fresh.clear(); bad.clear(); } };
})();

// ---------- перенос из Spotify ----------
const importer = (() => {
  let rows = [], busy = false, stop = false, done = null;
  const input = el('textarea', { className: 'field', placeholder: 'Ссылка на открытый плейлист Spotify', ariaLabel: 'Ссылка на плейлист Spotify' }), msg = el('div', { className: 'dim' }), bar = el('progress', { max: 1, hidden: true }), ul = el('ul');
  const start = el('button', { className: 'btn', textContent: 'Найти треки' }), only = el('input', { type: 'checkbox' }), name = el('input', { className: 'field', ariaLabel: 'Название плейлиста' }), priv = el('input', { type: 'checkbox', checked: true }), save = el('button', { className: 'btn' });
  const privL = el('label', {}, priv, 'Приватный плейлист'), filter = el('label', { hidden: true }, only, 'Только спорные и ненайденные'), fin = el('div', { className: 'imp', hidden: true }, name, privL, el('div', {}, save));
  const say = (t, bad) => { msg.textContent = t; msg.className = bad ? 'bad' : 'dim'; }, ids = () => [...new Set(rows.map(r => r.pick).filter(Boolean))];
  only.onchange = () => { ul.className = only.checked ? 'only' : ''; };
  const key = () => JSON.stringify([ids(), name.value, priv.checked]);
  const count = () => { const n = ids().length; fin.hidden = !n; privL.hidden = !real(); save.disabled = busy || (done?.key === key() && done.made * 500 >= n); save.textContent = 'Создать плейлист · ' + n; };
  name.oninput = priv.onchange = count;
  function draw(r) {
    const li = el('li', { className: r.state }, el('div', { className: 't' }, el('b', { textContent: r.sp.title }), el('small', { textContent: r.sp.artists.join(', ') })));
    if (r.state === 'none') li.append(el('span', { textContent: 'Не нашёл' }), el('span')); else if (r.found.length) {
      const s = el('select', { ariaLabel: 'Трек в SoundCloud' }, el('option', { value: '', textContent: r.state === 'maybe' ? 'Не уверен: выбери сам' : 'Не переносить' }), r.found.map(({ t }) => el('option', { value: t.id, textContent: t.user?.username + ' — ' + t.title + ' · ' + time(t.full_duration || t.duration) + (t.policy === 'SNIP' ? ' · отрывок' : '') })));
      s.value = r.pick || ''; s.onchange = () => { r.pick = +s.value || null; count(); };
      li.append(s, ib('play', 'Послушать', () => Player.playList([(r.found.find(f => f.t.id === r.pick) || r.found[0]).t])));
    }
    r.li ? r.li.replaceWith(li) : ul.append(li); r.li = li;
  }
  start.onclick = async () => {
    if (busy) { stop = true; start.disabled = true; return; }
    const id = input.value.match(/spotify(?:\.com\/(?:[\w-]+\/)*|:)playlist[/:]([A-Za-z0-9]{22})/)?.[1];
    if (!id) return say('Нужна ссылка на плейлист: open.spotify.com/playlist/…', true);
    busy = true; stop = false; done = null; rows = []; ul.replaceChildren(); fin.hidden = filter.hidden = true; start.textContent = 'Остановить'; say('Читаю плейлист…');
    try {
      const pl = await call('spotify', id); if (!pl.tracks.length) throw Error('В плейлисте нет треков.');
      name.value = pl.name; rows = pl.tracks.map(sp => ({ sp, state: 'wait', found: [], pick: null })); rows.forEach(draw); bar.hidden = filter.hidden = false; bar.value = 0;
      let n = 0, ok = 0, err;
      await Promise.all(Array.from({ length: 5 }, async () => { while (n < rows.length && !stop && !err) { const r = rows[n++]; try {
        let pool = [], best; for (const q of Match.queries(r.sp)) { pool.push(...((await get('/search/tracks', { q, limit: 15 })).collection || [])); r.found = Match.rank(r.sp, pool); best = r.found[0]; if (best?.s >= Match.SURE) break; }
        r.state = !best || best.s < Match.MAYBE ? 'none' : best.s >= Match.SURE ? 'sure' : 'maybe'; r.pick = r.state === 'sure' ? best.t.id : null; draw(r); bar.value = ++ok / rows.length; say('Ищу треки: ' + ok + ' из ' + rows.length);
      } catch (e) { err = err || e; } } }));
      const c = s => rows.filter(r => r.state === s).length;
      say('Найдено: ' + c('sure') + '. Под вопросом: ' + c('maybe') + '. Не нашёл: ' + c('none') + '.' + (pl.partial ? ' Spotify отдал только начало плейлиста.' : ''));
      if (err) { say(err.message + ' Найденное осталось в списке.', true); if (err.status === 403) fail(err); }
    } catch (e) { say(e.message, true); }
    busy = false; start.disabled = false; start.textContent = 'Найти треки'; bar.hidden = true; count();
  };
  save.onclick = async () => {
    const local = () => { // без входа плейлист сохраняется в самом приложении
      const by = new Map(); rows.forEach(r => r.found.forEach(f => by.set(f.t.id, f.t))); const p = newOwn(name.value.trim() || 'Из Spotify', ids().map(i => by.get(i)));
      done = { key: key(), made: 1e6 }; count(); say('Готово, плейлист слева в меню.'); return toast('Перенёс: ' + tracksN(p.tracks.length), ['Открыть', () => go('set', p.id)]);
    };
    if (!real()) return local();
    const all = ids(), k = key(), n = Math.ceil(all.length / 500); if (done?.key !== k) done = { key: k, made: 0 };
    busy = true; start.disabled = true; count();
    try {
      for (let i = done.made; i < n; i++) { say('Создаю плейлист…'); await createPlaylist((name.value.trim() || 'Из Spotify') + (n > 1 ? ' (' + (i + 1) + ')' : ''), all.slice(i * 500, i * 500 + 500), priv.checked); done.made++; }
      say('Готово, плейлист слева в меню. Перенесено: ' + tracksN(all.length) + '.'); loadMine();
    } catch (e) { busy = false; if (e.status === 403 && !done.made) { local(); say('SoundCloud не дал создать плейлист, поэтому он сохранён в Nimbus. Он слева в меню.'); } else { say(e.message, true); if ([401, 403].includes(e.status)) fail(e); } }
    busy = false; start.disabled = false; count();
  };
  return el('div', { className: 'imp' }, el('h1', { textContent: 'Перенос из Spotify' }), input, el('div', {}, start), bar, msg, filter, ul, fin);
})();

// Пробел всегда ставит музыку на паузу, даже если до этого нажал какую-то кнопку. Кнопки с клавиатуры нажимает Enter
const spaceFree = e => e.code === 'Space' && !e.ctrlKey && !e.altKey && !e.metaKey && !$('#wrap') && !document.querySelector('.menu') && !e.target.closest?.('textarea,select,input:not([type=range]):not([type=checkbox])');
addEventListener('keydown', e => { if (!spaceFree(e)) return; e.preventDefault(); e.stopPropagation(); if (!e.repeat) Player.toggle(); }, true);
addEventListener('keyup', e => { if (spaceFree(e)) e.preventDefault(); }, true);
addEventListener('keydown', e => {
  if (e.key === 'Escape') document.querySelector('.menu') ? document.querySelector('.menu').remove() : buildBar.close();
  if (e.ctrlKey && e.code === 'KeyF') { e.preventDefault(); box.focus(); return box.select(); }
  if (e.altKey && e.code === 'ArrowLeft') return goBack();
  if (e.target.matches('input,textarea,select')) return;
  if (e.ctrlKey && e.code === 'ArrowRight') Player.next(); if (e.ctrlKey && e.code === 'ArrowLeft') Player.prev();
});
addEventListener('mouseup', e => { if (e.button === 3) goBack(); });
buildBar(); drawSide();
const saved = store.get('queue'); if (saved?.q?.length && saved.q[saved.pos]) Player.restore(saved.q, saved.pos);
loadMe().catch(fail); go('home');
Presence.apply().catch(() => {}); call('ready').then(v => { version = v; drawSide(); }); setTimeout(() => checkUpdate(true), 4000); setInterval(() => { if (!upd?.version) checkUpdate(true); }, 3 * 3600e3);
