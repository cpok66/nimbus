// Считает, что и сколько ты слушаешь. Прослушивание засчитывается с 30 секунд (или с половины короткого трека).
const Stats = (() => {
  const A = Player.audio, meta = new Map(), plays = [], byKey = new Map();
  let p = null, prev = 0, fresh = true, unsaved = 0, ready = false, waiting = [];
  const now = () => Date.now(), lenOf = t => (t.policy === 'SNIP' ? t.duration : t.full_duration || t.duration || 0) / 1000;
  const write = lines => ready ? call('statsAdd', lines).catch(() => {}) : waiting.push(...lines);
  function add(t, id, s) { const k = t + '.' + id; let x = byKey.get(k); if (!x) { x = { t, id, s: 0 }; byKey.set(k, x); plays.push(x); } x.s += s; return x; }
  function flush() { if (p && unsaved >= .5) write([[p.t, p.id, Math.round(unsaved * 10) / 10]]); unsaved = 0; }
  function begin(t) {
    flush(); p = add(now(), t.id, 0); fresh = false;
    if (!meta.has(t.id)) { const m = { ...slim(t), genre: t.genre || '' }; meta.set(t.id, m); write([{ m }]); }
  }
  A.addEventListener('timeupdate', () => {
    const t = Player.cur(), c = A.currentTime; if (!t || A.paused || A.seeking) { prev = c; return; }
    if (!p || p.id !== t.id || (fresh && c < 5)) begin(t);
    fresh = false; const d = c - prev; prev = c; if (d <= 0 || d > 2) return; // перемотка не считается
    p.s += d; unsaved += d; if (unsaved >= 15) flush();
  });
  A.addEventListener('seeking', () => { prev = A.currentTime; }); A.addEventListener('emptied', () => { fresh = true; prev = 0; });
  A.addEventListener('ended', () => { flush(); fresh = true; prev = 0; }); A.addEventListener('pause', flush); addEventListener('pagehide', flush);
  const load = call('statsLoad').then(text => {
    for (const l of text.split('\n')) { if (!l) continue; try { const x = JSON.parse(l); if (Array.isArray(x)) add(x[0], x[1], x[2]); else if (x.m) meta.set(x.m.id, x.m); } catch {} }
    plays.sort((a, b) => a.t - b.t);
  }).catch(() => {}).then(() => { ready = true; if (waiting.length) write(waiting.splice(0)); });
  const good = x => { const d = lenOf(meta.get(x.id) || {}); return x.s >= 30 || (d > 0 && x.s >= d / 2); };
  const day = t => { const d = new Date(t); return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime(); };
  const nextDay = t => { const d = new Date(t); return new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1).getTime(); };
  function sum(from = 0, to = Infinity) {
    const R = { sec: 0, plays: 0, skips: 0, hours: Array(24).fill(0), days: new Map(), tracks: [], artists: [], longest: 0, streak: 0, list: [] }, T = new Map(), U = new Map(); let sess = 0, end = 0;
    for (const x of plays) {
      if (x.t < from || x.t >= to || x.s < 1 || !meta.has(x.id)) continue; const t = meta.get(x.id), ok = good(x);
      R.list.push(x); R.sec += x.s; R.hours[new Date(x.t).getHours()] += x.s; R.days.set(day(x.t), (R.days.get(day(x.t)) || 0) + x.s);
      ok ? R.plays++ : R.skips++; sess = x.t - end < 15 * 60e3 ? sess + x.s : x.s; end = x.t + x.s * 1000; R.longest = Math.max(R.longest, sess);
      let a = T.get(x.id); if (!a) T.set(x.id, a = { t, n: 0, s: 0, first: x.t }); a.s += x.s; a.n += ok;
      if (t.user) { let u = U.get(t.user.id); if (!u) U.set(t.user.id, u = { u: t.user, n: 0, s: 0, set: new Set(), art: t }); u.s += x.s; u.n += ok; u.set.add(x.id); }
    }
    R.tracks = [...T.values()].sort((a, b) => b.n - a.n || b.s - a.s); R.artists = [...U.values()].sort((a, b) => b.s - a.s);
    let run = 0, last = 0; for (const d of [...R.days.keys()].sort((a, b) => a - b)) { run = last && nextDay(last) === d ? run + 1 : 1; last = d; R.streak = Math.max(R.streak, run); }
    return R;
  }
  return { load, sum, plays, meta, day, nextDay, good, clear() { flush(); plays.length = 0; byKey.clear(); meta.clear(); p = null; fresh = true; return call('statsClear'); } };
})();

const spent = s => { const m = Math.floor(s / 60); return m < 60 ? m + ' мин' : Math.floor(m / 60) + ' ч ' + (m % 60 ? m % 60 + ' мин' : ''); };
const timesN = n => plural(n, 'раз', 'раза', 'раз');
let statsPeriod = 'week';
pages.stats = async () => {
  await Stats.load; const d0 = Stats.day(Date.now()), D = new Date(), ago = n => new Date(D.getFullYear(), D.getMonth(), D.getDate() - n).getTime();
  const P = { day: ['Сегодня', d0], week: ['7 дней', ago(6)], month: ['30 дней', ago(29)], year: ['Этот год', new Date(D.getFullYear(), 0, 1).getTime()], all: ['Всё время', 0] };
  const R = Stats.sum(P[statsPeriod][1]), seg = el('div', { className: 'seg' }, Object.entries(P).map(([k, [l]]) => el('button', { className: k === statsPeriod ? 'on' : '', textContent: l, onclick: () => { statsPeriod = k; go('stats', undefined, 1); } })));
  const out = [el('h1', { textContent: 'Статистика' }), seg]; if (R.tracks[0]) tintPage(R.tracks[0].t);
  const num = (v, l, big) => el('div', { className: big ? 'big' : '' }, el('b', { textContent: v }), l), mins = Math.floor(R.sec / 60);
  if (!R.list.length) out.push(empty(Stats.plays.length ? 'За это время ты ничего не слушал.' : 'Включи музыку, и тут появятся твои минуты, треки и исполнители.'));
  else {
    out.push(el('div', { className: 'nums' }, num(mins.toLocaleString('ru'), plural(mins, 'минута', 'минуты', 'минут').replace(/^\S+ /, '') + ' музыки', true), num(R.plays, 'прослушиваний'), num(R.tracks.length, 'разных треков'), num(R.artists.length, 'исполнителей'), num(R.streak, 'дней подряд')));
    let B = [];
    const mon = t => new Date(t).toLocaleDateString('ru', { month: 'short' }).replace('.', ''), dm = t => new Date(t).toLocaleDateString('ru', { day: 'numeric', month: 'short' }).replace('.', '');
    if (statsPeriod === 'day') B = R.hours.map((s, h) => [s, h % 3 ? '' : h + ':00', h + ':00']);
    else if (statsPeriod === 'week' || statsPeriod === 'month') for (let t = P[statsPeriod][1], i = 0; t <= d0; t = Stats.nextDay(t), i++) B.push([R.days.get(t) || 0, statsPeriod === 'week' ? new Date(t).toLocaleDateString('ru', { weekday: 'short' }) : i % 5 ? '' : dm(t), dm(t)]);
    else { const f = new Date(statsPeriod === 'year' ? P.year[1] : Math.max(R.list[0].t, new Date(D.getFullYear(), D.getMonth() - 23, 1).getTime())); for (let m = new Date(f.getFullYear(), f.getMonth(), 1); m <= D; m = new Date(m.getFullYear(), m.getMonth() + 1, 1)) { let s = 0; for (const [d, v] of R.days) { const x = new Date(d); if (x.getMonth() === m.getMonth() && x.getFullYear() === m.getFullYear()) s += v; } B.push([s, mon(m), m.toLocaleDateString('ru', { month: 'long', year: 'numeric' })]); } }
    const mx = Math.max(...B.map(b => b[0]), 1);
    if (B.length > 1) out.push(el('h2', { textContent: statsPeriod === 'day' ? 'По часам' : ['year', 'all'].includes(statsPeriod) ? 'По месяцам' : 'По дням' }), el('div', { className: 'bars' }, B.map(([s, l, full]) => el('div', { className: s ? '' : 'zero' }, el('em', { textContent: full + ': ' + spent(s) }), el('i', { style: 'height:' + s / mx * 100 * .82 + '%' }), el('span', { textContent: l })))));
    const tt = R.tracks.slice(0, 10), list = tt.map(x => x.t);
    out.push(el('div', { className: 'two' }, el('section', {}, el('h2', { textContent: 'Топ треков' }), tt.map((x, i) => el('button', { className: 'top', onclick: () => Player.playList(list, i) }, el('span', { textContent: i + 1 }), art(x.t, 't120x120'), el('div', { className: 't' }, el('b', { textContent: x.t.title }), el('small', { textContent: x.t.user?.username || '' })), el('small', { textContent: x.n ? timesN(x.n) : spent(x.s) })))),
      el('section', {}, el('h2', { textContent: 'Топ исполнителей' }), R.artists.slice(0, 10).map((x, i) => el('button', { className: 'top round', onclick: () => go('user', x.u.id) }, el('span', { textContent: i + 1 }), art(x.u.avatar_url ? { avatar_url: x.u.avatar_url } : x.art, 't120x120'), el('div', { className: 't' }, el('b', { textContent: x.u.username }), el('small', { textContent: tracksN(x.set.size) })), el('small', { textContent: spent(x.s) }))))));
    const hist = R.list.filter(Stats.good).slice(-20).reverse();
    if (hist.length) out.push(el('h2', { textContent: 'Недавно слушал' }), el('div', {}, hist.map(x => { const t = Stats.meta.get(x.id); return el('button', { className: 'top', onclick: () => Player.playList([t]) }, el('span'), art(t, 't120x120'), el('div', { className: 't' }, el('b', { textContent: t.title }), el('small', { textContent: t.user?.username || '' })), el('small', { textContent: new Date(x.t).toLocaleString('ru', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) })); })));
  }
  out.push(...Wrapped.shelf());
  if (Stats.plays.length) out.push(el('button', { className: 'lnk', style: 'margin-top:34px', textContent: 'Очистить статистику', onclick: () => toast('Стереть всю статистику?', ['Стереть', async () => { try { await Stats.clear(); go('stats', undefined, 1); } catch (e) { fail(e); } }]) }));
  return out;
};
