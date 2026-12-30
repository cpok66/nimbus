// Радар новинок: свежие треки тех, кого ты слушаешь, и тех, о ком пишут в телеграм-каналах
const Radar = (() => {
  const DAY = 864e5, SPAN = 30 * DAY, FRESH = 6 * 36e5;
  const R = Object.assign({ at: 0, items: [], seen: [], hidden: [], channels: ['durka_public'], names: {}, talk: {} }, store.get('radar', {})), save = () => store.set('radar', R);
  let busy = null, note = '', trouble = '', tried = 0; const due = () => !busy && Date.now() - R.at > FRESH && Date.now() - tried > 15 * 60e3; // сам пробует не чаще раза в 15 минут
  const when = t => Date.parse(t.display_date || t.created_at || t.release_date || 0) || 0, ok = t => { const s = (t.full_duration || t.duration || 0) / 1000; return s >= 40 && s <= 900; };

  // ---------- за кем следим ----------
  async function people() {
    const W = new Map(), add = (u, w) => { if (!u?.id || R.hidden.includes(u.id) || u.id === me?.id) return; const x = W.get(u.id) || { u, w: 0 }; x.w += w; W.set(u.id, x); };
    await Stats.load; for (const a of Stats.sum(Date.now() - 180 * DAY).artists) add(a.u, a.s / 60);
    own.likes.forEach(t => add(t.user, 5)); own.sets.forEach(s => s.tracks.forEach(t => add(t.user, 1)));
    if (me) { const grab = async (u, n, f) => { for (let i = 0; u && i < n; i++) { const d = await get(u); (d.collection || []).forEach(f); u = d.next_href; } };
      await Promise.allSettled([grab('/users/' + me.id + '/followings?limit=200', 2, u => add(u, 8)), grab('/users/' + me.id + '/track_likes?limit=100', 3, x => add(x.track?.user, 4))]); }
    return [...W.values()].sort((a, b) => b.w - a.w).slice(0, 80).map(x => x.u.id);
  }
  // ---------- телеграм ----------
  const STOP = new Set('youtube tiktok telegram spotify soundcloud instagram twitch vk ferrari lamborghini gucci iphone feat prod official video live new top the and album single trap rap ep lp mp3 nft dj mc ok bmw nike dior balenciaga rolex apple google online премьера новый новая сниппет'.split(' '));
  function names(text) {
    const lines = text.replace(/https?:\/\/\S+|t\.me\/\S+|@\w+/g, ' ').replace(/©[\s\S]*$/, '').split('\n').map(l => l.replace(/[^\p{L}\p{N}$&.'’_\- —–|,"«»()]/gu, ' ').replace(/\s+/g, ' ').trim()).filter(Boolean).slice(0, 4), out = new Set();
    const put = s => { s = s.replace(/^[\s\-.,'"&]+|[\s\-.,'"&]+$/g, ''); if (flat(s).length >= 3 && s.length <= 30 && !/^\d+$/.test(s) && !STOP.has(s.toLowerCase())) out.add(s); };
    for (const l of lines) for (const m of l.matchAll(/(?:^|[\s"«(|,])((?=[\w$]*[A-Za-z])[A-Za-z0-9$][\w$.&'’\-]*(?: (?:[A-Z0-9$][\w$.&'’\-]*|\d+))*)/g)) { put(m[1]); const w = m[1].split(' '); if (w.length > 2) put(w.slice(0, 2).join(' ')); }
    const h = (lines[0] || '').match(/^([\p{L}\p{N}$.' ]{3,30}?) [—–-] /u); if (h) put(h[1]); return [...out].slice(0, 4);
  }
  async function posts(ch) {
    let before = 0; const out = [], old = R.talk[ch]?.last || 0;
    for (let i = 0; i < 4; i++) { const doc = new DOMParser().parseFromString(await call('channel', ch, before), 'text/html'), L = [...doc.querySelectorAll('.tgme_widget_message[data-post]')];
      for (const m of L) { m.querySelectorAll('br').forEach(b => b.replaceWith('\n')); out.push({ id: +m.dataset.post.split('/')[1], at: Date.parse(m.querySelector('time[datetime]')?.getAttribute('datetime')) || 0, text: m.querySelector('.tgme_widget_message_text')?.textContent || '' }); }
      const min = Math.min(...L.map(m => +m.dataset.post.split('/')[1])); if (!L.length || !(min > 1) || min <= old) break; before = min; }
    return out.filter(p => p.id > old && p.at > Date.now() - SPAN);
  }
  async function talked() { // имя из поста должно точно совпасть с именем заметного аккаунта
    for (const ch of R.channels) { const T = R.talk[ch] ||= { last: 0, who: {} };
      try { const P = await posts(ch); for (const p of P) for (const n of names(p.text)) { const k = flat(n); let c = R.names[k];
          if (!c || Date.now() - c.at > 14 * DAY) { const L = (await get('/search/users', { q: n, limit: 10 })).collection || []; c = R.names[k] = { at: Date.now(), ids: L.filter(u => flat(u.username) === k && (u.followers_count || 0) >= 1500).sort((a, b) => b.followers_count - a.followers_count).slice(0, 2).map(u => u.id) }; }
          for (const id of c.ids) if (!T.who[id] || T.who[id] < p.at) T.who[id] = p.at; }
        if (P.length) T.last = Math.max(...P.map(p => p.id));
      } catch (e) { trouble = e.message; if ([401, 403].includes(e.status)) throw e; }
      for (const id in T.who) if (T.who[id] < Date.now() - SPAN) delete T.who[id]; }
    for (const ch in R.talk) if (!R.channels.includes(ch)) delete R.talk[ch]; const N = Object.entries(R.names); if (N.length > 500) R.names = Object.fromEntries(N.sort((a, b) => b[1].at - a[1].at).slice(0, 400));
    const by = new Map(); for (const ch in R.talk) for (const id in R.talk[ch].who) by.set(+id, ch); return by;
  }
  // ---------- сбор ----------
  function refresh() {
    return busy ||= (async () => {
      tried = Date.now(); trouble = ''; note = 'Собираю исполнителей…'; paint(); const had = new Set(R.items.map(x => x.t.id)), first = !R.at;
      try {
        const mineIds = await people(), chan = await talked(), ids = [...new Set([...mineIds, ...[...chan.keys()].filter(i => !R.hidden.includes(i)).slice(0, 60)])], own1 = new Set(mineIds), got = []; let n = 0, done = 0, stop = null;
        if (!ids.length) { note = ''; return; }
        await Promise.all([0, 1, 2].map(async () => { while (n < ids.length && !stop) { const id = ids[n++]; try { const L = ((await get('/users/' + id + '/tracks?limit=12')).collection || []).filter(t => when(t) > Date.now() - SPAN && when(t) < Date.now() + DAY && ok(t)); L.sort((a, b) => when(b) - when(a)); L.slice(0, 5).forEach(t => got.push({ t, d: when(t), ch: own1.has(id) ? '' : chan.get(id) || '' })); } catch (e) { if ([401, 403].includes(e.status)) stop = e; else trouble = e.message; } note = 'Проверяю исполнителей: ' + ++done + ' из ' + ids.length; paint(); } }));
        if (stop) throw stop;
        const uniq = new Map(); for (const x of got.sort((a, b) => Player.locked(a.t) - Player.locked(b.t) || b.d - a.d)) { const k = flat(x.t.user?.username) + '|' + flat(x.t.title); const o = uniq.get(k); if (!o) uniq.set(k, x); else if (!x.ch) o.ch = ''; }
        R.items = [...uniq.values()].sort((a, b) => b.d - a.d).slice(0, 250).map(x => ({ ...x, t: slim(x.t) })); R.at = Date.now(); R.seen = R.seen.filter(i => R.items.some(x => x.t.id === i)); save();
        const add = R.items.filter(x => !had.has(x.t.id)).length; if (!first && add && current !== 'radar') toast(plural(add, 'новый трек', 'новых трека', 'новых треков') + ' в радаре', ['Открыть', () => go('radar')]);
      } catch (e) { trouble = e.message; if (e.status === 403) fail(e); } note = '';
    })().finally(() => { busy = null; note = ''; drawSide(); if (current === 'radar') go('radar', undefined, 1); });
  }
  let st = null; const paint = () => { if (st?.isConnected) st.textContent = note; };
  const fresh = () => R.items.filter(x => !R.seen.includes(x.t.id) && x.d > Date.now() - 14 * DAY).length;
  pages.radar = async () => {
    if (due()) refresh(); st = el('div', { className: 'dim', role: 'status', textContent: note }); const I = R.items.filter(x => !R.hidden.includes(x.t.user?.id)), out = [], T = L => L.map(x => x.t), week = Date.now() - 7 * DAY;
    const all = T(I), btn = el('button', { className: 'btn sec', style: 'margin:0', textContent: busy ? 'Обновляю…' : 'Обновить', disabled: !!busy, onclick: () => { refresh(); go('radar', undefined, 1); } });
    out.push(el('h1', { textContent: 'Радар новинок' }), el('p', { className: 'dim', style: 'margin:12px 0 18px', textContent: 'Треки за последние 30 дней от тех, кого ты слушаешь и лайкаешь.' + (R.at ? ' Обновлено ' + new Date(R.at).toLocaleString('ru', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }) + '.' : '') }),
      el('div', { className: 'acts' }, all.length > 0 && el('button', { className: 'go', ariaLabel: 'Играть все новинки', title: 'Играть все новинки', onclick: () => Player.playList(all) }, icon('play')), btn, all.length > 0 && el('button', { className: 'lnk', textContent: 'Сохранить как плейлист', onclick: () => { newOwn('Новинки, ' + new Date().toLocaleDateString('ru', { day: 'numeric', month: 'long' }), all); toast('Сохранил плейлист слева'); } })), st);
    if (trouble && !busy) out.push(el('div', { className: 'bad', textContent: trouble }));
    if (all[0]) tintPage(all[0]); let tools = true; const sect = (name, L) => { if (L.length) { out.push(el('h2', { textContent: name }), trackList(T(L), { tools })); tools = false; } };
    sect('За эту неделю', I.filter(x => !x.ch && x.d > week)); sect('Раньше в этом месяце', I.filter(x => !x.ch && x.d <= week)); sect('О них пишут в телеграме', I.filter(x => x.ch));
    if (!all.length && !busy) out.push(empty(R.at ? 'За месяц у твоих исполнителей ничего не вышло.' : 'Послушай музыку, поставь лайки или подключи профиль, и радар поймёт, за кем следить.', !me && 'Подключить мой SoundCloud', () => go('login')));
    const f = el('input', { className: 'field', placeholder: 't.me/канал', ariaLabel: 'Телеграм-канал' });
    out.push(el('h2', { textContent: 'Телеграм-каналы' }), el('p', { className: 'dim', style: 'margin:0 0 12px', textContent: 'Радар ищет в постах имена артистов и показывает их новые треки. Подходят только открытые каналы.' }), el('form', { className: 'chips', onsubmit: e => { e.preventDefault(); const n = f.value.trim().replace(/^(https?:\/\/)?(t\.me|telegram\.me)\/(s\/)?/i, '').replace(/^@/, '').split(/[/?]/)[0]; if (!/^[A-Za-z]\w{3,31}$/.test(n)) return toast('Нужна ссылка на открытый канал, например t.me/durka_public'); if (!R.channels.includes(n)) { R.channels.push(n); save(); } R.at = 0; refresh(); go('radar', undefined, 1); } },
      R.channels.map(c => el('span', {}, '@' + c, el('button', { type: 'button', className: 'dim', textContent: '✕', ariaLabel: 'Убрать @' + c, onclick: () => { R.channels = R.channels.filter(x => x !== c); R.items = R.items.filter(x => x.ch !== c); delete R.talk[c]; save(); go('radar', undefined, 1); } }))), f, el('button', { className: 'btn', textContent: 'Добавить' })));
    if (R.hidden.length) out.push(el('button', { className: 'lnk', style: 'margin-top:20px', textContent: 'Вернуть скрытых исполнителей (' + R.hidden.length + ')', onclick: () => { R.hidden = []; save(); refresh(); go('radar', undefined, 1); } }));
    R.seen = [...new Set([...R.seen, ...all.map(t => t.id)])]; save(); setTimeout(drawSide); return out;
  };
  const button = () => { const n = fresh(), b = el('button', { className: 'move', title: 'Радар новинок', onclick: () => go('radar') }, icon('radar'), 'Радар новинок', n > 0 && el('span', { className: 'cnt', textContent: n > 99 ? '99+' : n })); b.dataset.p = 'radar'; return b; };
  setTimeout(() => { if (due() && !$('#wrap')) refresh(); }, 25e3); setInterval(() => { if (due()) refresh(); }, 30 * 60e3); setTimeout(drawSide);
  return { button, refresh, names, state: R, hide(u) { R.hidden.push(u.id); save(); toast('Больше не покажу ' + u.username + ' в радаре'); go('radar', undefined, 1); } };
})();
