// «Для меня»: похожие треки, которые SoundCloud советует к твоим лайкам и плейлистам. Того, что у тебя уже есть, тут нет
const ForYou = (() => {
  const LIFE = 20 * 36e5, F = Object.assign({ at: 0, best: [], groups: [], old: [], hidden: [], noArtist: [], base: 0 }, store.get('foryou', {})), save = () => store.set('foryou', F);
  let busy = null, note = '', trouble = '', tried = 0, st = null; const due = () => !busy && Date.now() - F.at > LIFE && Date.now() - tried > 15 * 60e3;
  const paint = () => { if (st?.isConnected) st.textContent = note; }, say = t => { note = t; paint(); }, same = t => flat(t.user?.username) + '|' + flat(t.title), name = t => '«' + t.title + '»' + (t.user?.username ? ', ' + t.user.username : '');

  // ---------- что у тебя есть ----------
  async function library() {
    const L = new Map(), add = (t, w, from) => { if (!t?.id) return; const x = L.get(t.id) || { t, w: 0, from }; if (!x.t.title && t.title) x.t = t; x.w += w; L.set(t.id, x); };
    own.likes.forEach(t => add(t, 3, 'из твоих лайков')); own.sets.forEach(s => s.tracks.forEach(t => add(t, 2, 'из плейлиста «' + s.title + '»')));
    if (me) {
      let u = '/users/' + me.id + '/track_likes?limit=200'; for (let i = 0; u && i < 5; i++) { const d = await get(u); (d.collection || []).forEach(x => x.track && !Sync.gone(x.track.id) && add(x.track, 3, 'из твоих лайков')); u = d.next_href; }
      for (const p of mine.slice(0, 20)) try { ((await get('/playlists/' + p.id, { representation: 'full' })).tracks || []).forEach(t => add(t, p.user?.id === me.id ? 2 : 1, 'из плейлиста «' + p.title + '»')); } catch (e) { if ([401, 403, 429].includes(e.status)) throw e; }
    }
    await Stats.load; for (const x of Stats.sum(Date.now() - 120 * 864e5).tracks) { const l = L.get(x.t.id); if (l) { l.n = x.n; l.w += Math.log2(1 + x.n) * 1.5; } }
    return L;
  }
  function pick(L, n) { // чаще берём любимое, но не больше двух треков одного исполнителя
    const by = new Map(), out = []; for (const x of [...L].map(x => [x, Math.random() ** (1 / x.w)]).sort((a, b) => b[1] - a[1]).map(x => x[0])) { const k = flat(x.t.user?.username); if (k) { if ((by.get(k) || 0) >= 2) continue; by.set(k, (by.get(k) || 0) + 1); } out.push(x); if (out.length >= n) break; }
    return out;
  }
  // ---------- подбор ----------
  function refresh() {
    return busy ||= (async () => {
      tried = Date.now(); trouble = ''; say('Смотрю твои лайки и плейлисты…');
      try {
        const L = await library(); F.base = L.size; if (!L.size) { Object.assign(F, { best: [], groups: [], old: [] }); return; }
        const seeds = pick(L.values(), 24), full = new Map((await hydrate(seeds.map(x => x.t))).map(t => [t.id, t])); seeds.forEach(x => { x.t = full.get(x.t.id) || x.t; });
        const have = new Set([...L.values()].filter(x => x.t.title).map(x => same(x.t))), heard = new Set(Stats.sum(0).tracks.filter(x => x.n > 1).map(x => x.t.id)), C = new Map(); let n = 0, done = 0, stop = null;
        const fits = t => t?.id && t.title && !L.has(t.id) && !have.has(same(t)) && !heard.has(t.id) && !F.hidden.includes(t.id) && !F.noArtist.includes(t.user?.id) && !Player.locked(t) && !['SNIP', 'BLOCK'].includes(t.policy) && (t.full_duration || t.duration) > 40e3 && (t.full_duration || t.duration) < 12 * 60e3;
        await Promise.all([0, 1, 2].map(async () => { while (n < seeds.length && !stop) { const s = seeds[n++]; if (!s.t.title) continue;
          try { const R = (await get('/tracks/' + s.t.id + '/related', { limit: 30 })).collection || []; R.forEach((t, i) => { if (!fits(t)) return; const k = same(t), c = C.get(k) || { t, s: 0, why: [] }; c.s += (1 + Math.min(s.w, 9) / 9) * (1 - i / 45); c.why.push(s); C.set(k, c); }); }
          catch (e) { if ([401, 403, 429].includes(e.status)) stop = e; else if (e.status !== 404) trouble = e.message; } say('Подбираю похожее: ' + ++done + ' из ' + seeds.length); } }));
        if (stop && !C.size) throw stop; if (!C.size && trouble) return;
        const used = new Set(), cap = new Map(), A = [...C.values()].sort((a, b) => b.why.length * 2 + b.s - a.why.length * 2 - a.s), row = (c, s) => ({ t: slim(c.t), why: name(s.t) + ' ' + s.from });
        const best = []; for (const c of A) { const k = c.t.user?.id; if ((cap.get(k) || 0) >= 2) continue; cap.set(k, (cap.get(k) || 0) + 1); used.add(c); best.push(row(c, c.why[0])); if (best.length >= 30) break; }
        const groups = []; for (const s of [...seeds].sort((a, b) => b.w - a.w)) { const G = A.filter(c => !used.has(c) && c.why.includes(s)).slice(0, 12); if (G.length < 5) continue; G.forEach(c => used.add(c)); groups.push({ title: 'Похоже на ' + name(s.t), list: G.map(c => row(c, s)) }); if (groups.length >= 4) break; }
        const rest = [...L.values()].filter(x => x.t.title && !x.n); F.old = pick(rest, 12).map(x => ({ t: slim(x.t), why: '' })); Object.assign(F, { best, groups, at: Date.now() }); save();
      } catch (e) { trouble = e.message; if (e.status === 403 && current === 'foryou') fail(e); }
    })().finally(() => { busy = null; note = ''; if (current === 'foryou') go('foryou', undefined, 1); });
  }
  const shown = L => L.filter(x => !F.hidden.includes(x.t.id) && !F.noArtist.includes(x.t.user?.id)), T = L => shown(L).map(x => x.t);
  pages.foryou = async () => {
    if (due()) refresh(); st = el('div', { className: 'dim', role: 'status', textContent: note }); const best = T(F.best), all = [...best, ...F.groups.flatMap(g => T(g.list))], out = [];
    out.push(el('h1', { textContent: 'Для меня' }), el('p', { className: 'dim', style: 'margin:12px 0 18px;max-width:680px', textContent: 'Новые для тебя треки, похожие на твои лайки и плейлисты. Каждый день подборка другая.' + (F.base ? ' Сейчас она собрана по ' + F.base + ' твоим трекам.' : '') }),
      el('div', { className: 'acts' }, all.length > 0 && el('button', { className: 'go', ariaLabel: 'Играть подборку', title: 'Играть подборку', onclick: () => Player.playList(all) }, icon('play')), el('button', { className: 'btn sec', style: 'margin:0', textContent: busy ? 'Подбираю…' : 'Подобрать другие', disabled: !!busy, onclick: () => { refresh(); go('foryou', undefined, 1); } }),
        all.length > 0 && el('button', { className: 'lnk', textContent: 'Сохранить как плейлист', onclick: () => { newOwn('Для меня, ' + new Date().toLocaleDateString('ru', { day: 'numeric', month: 'long' }), all); toast('Сохранил плейлист слева'); } })), st);
    if (trouble && !busy) out.push(el('div', { className: 'bad', textContent: trouble })); if (best[0]) tintPage(best[0]);
    let tools = true; const sect = (title, L) => { const X = T(L); if (X.length) { out.push(el('h2', { textContent: title }), trackList(X, { tools })); tools = false; } };
    sect('Лучшее на сегодня', F.best); F.groups.forEach(g => sect(g.title, g.list)); sect('Твоё, но давно не включал', F.old);
    if (!all.length && !busy) out.push(empty('Поставь лайки или собери плейлист, и тут появится похожая музыка.', !me && 'Войти в SoundCloud', () => go('login')));
    return out;
  };
  const menu = t => { const x = [...F.best, ...F.groups.flatMap(g => g.list)].find(x => x.t.id === t.id); if (!x) return []; const hide = f => { f(); save(); toast('Понял, больше не покажу'); go('foryou', undefined, $('#main').scrollTop || 1); };
    return [['Почему этот трек', () => toast('Похоже на ' + x.why)], ['Не нравится', () => hide(() => { F.hidden = [t.id, ...F.hidden].slice(0, 2000); })], ...(t.user ? [['Не советовать исполнителя', () => hide(() => F.noArtist.push(t.user.id))]] : [])]; };
  const button = () => { const b = el('button', { className: 'move', title: 'Для меня', onclick: () => go('foryou') }, icon('spark'), 'Для меня'); b.dataset.p = 'foryou'; return b; };
  setTimeout(() => { if (due() && !$('#wrap')) refresh(); }, 45e3); setTimeout(drawSide);
  return { button, menu, refresh, state: F };
})();
