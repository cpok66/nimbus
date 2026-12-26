// Итоги. Открываются сами 1 числа: в январе за весь год, в другие месяцы за прошлый месяц.
const Wrapped = (() => {
  const MIN = 600, still = matchMedia('(prefers-reduced-motion: reduce)').matches; let root = null, running = null;
  const key = p => p.kind + p.from, cap = s => s[0].toUpperCase() + s.slice(1);
  function periods() {
    if (!Stats.plays.length) return []; const out = [], n = Date.now(), f = new Date(Stats.plays[0].t);
    for (let y = f.getFullYear(); ; y++) { const from = new Date(y, 0, 1).getTime(), to = new Date(y + 1, 0, 1).getTime(); if (to > n) break; out.push({ kind: 'y', from, to, name: String(y), of: y + ' года' }); }
    for (let m = new Date(f.getFullYear(), f.getMonth(), 1); ; ) { const e = new Date(m.getFullYear(), m.getMonth() + 1, 1); if (e.getTime() > n) break; if (m.getMonth() !== 11) out.push({ kind: 'm', from: m.getTime(), to: e.getTime(), name: cap(m.toLocaleDateString('ru', { month: 'long' })), of: m.toLocaleDateString('ru', { month: 'long', day: 'numeric' }).replace(/^\d+ /, '') }); m = e; }
    return out.sort((a, b) => b.to - a.to).filter(p => Stats.sum(p.from, p.to).sec >= MIN);
  }
  function shelf() {
    const P = periods(), d = new Date(), nx = new Date(d.getFullYear(), d.getMonth() + 1, 1), left = Math.ceil((nx - d) / 864e5);
    return [...P.slice(0, 6).map(p => el('div', { className: 'soon' }, el('b', { textContent: 'Итоги: ' + p.name }), el('button', { className: 'btn', textContent: 'Смотреть', onclick: () => open(p) }))),
      el('div', { className: 'soon' }, el('span', { textContent: (d.getMonth() === 11 ? 'Итоги года' : 'Итоги месяца') + ' откроются ' + nx.toLocaleDateString('ru', { day: 'numeric', month: 'long' }) }), el('span', { className: 'dim', textContent: 'через ' + plural(left, 'день', 'дня', 'дней') }))];
  }

  // ---------- музыка: играет самый громкий кусок трека ----------
  function dj() {
    const a = new Audio(); let hls, g = 0, fade, mute = false, vol = 0, held = false; const max = () => mute ? 0 : Math.max(.05, Player.audio.volume);
    const to = (v, ms, done) => { clearInterval(fade); const s = a.volume, t0 = performance.now(); fade = setInterval(() => { const k = Math.min(1, (performance.now() - t0) / ms); a.volume = s + (v - s) * k; if (k === 1) { clearInterval(fade); done?.(); } }, 30); };
    const kill = () => { hls?.destroy(); hls = null; a.pause(); a.removeAttribute('src'); };
    return {
      audio: a,
      async play(t) {
        const my = ++g; to(0, 350, () => { if (my === g || !hls) return; });
        try {
          const [{ tr, url }, w] = await Promise.all([Player.resolve({ ...t }), waveOf(t).catch(() => null)]); if (my !== g || !url) return;
          let at = 0; if (w && t.policy !== 'SNIP') { const len = (t.full_duration || t.duration) / 1000, n = Math.max(1, Math.round(w.length * 12 / len)); let s = 0, best = -1; for (let i = 0; i < w.length; i++) { s += w[i] - (i >= n ? w[i - n] : 0); if (i >= n && i < w.length * .85 && s > best) { best = s; at = Math.max(0, (i - n) / w.length * len - .5); } } }
          kill(); a.volume = 0; const go = () => { if (my !== g) return; a.currentTime = at; if (!held) a.play().catch(() => {}); to(max(), 900); };
          if (tr.format.protocol === 'progressive') { a.src = url; a.onloadedmetadata = go; } else { hls = new Hls({ startPosition: at }); hls.on(Hls.Events.MANIFEST_PARSED, go); hls.loadSource(url); hls.attachMedia(a); }
        } catch {}
      },
      hold(v) { held = v; if (!a.src) return; v ? a.pause() : a.play().catch(() => {}); },
      mute() { mute = !mute; to(max(), 200); return mute; },
      stop() { g++; to(0, 500, kill); }
    };
  }

  // ---------- помощники ----------
  const big = (t, c = '') => el('h1', { className: 'w-big ' + c, textContent: t }), line = (t, c = '') => el('p', { className: 'w-line ' + c, textContent: t });
  const rise = (els, step = 130, from = 150) => els.flat().forEach((e, i) => still || e.animate([{ opacity: 0, transform: 'translateY(46px) rotate(1.2deg)' }, { opacity: 1, transform: 'none' }], { duration: 620, delay: from + i * step, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'backwards' }));
  const words = t => { const h = el('h1', { className: 'w-big' }); t.split(' ').forEach((w, i) => { const s = el('span', { textContent: w }); h.append(el('span', { className: 'w-mask' }, s), ' '); still || s.animate([{ transform: 'translateY(110%)' }, { transform: 'none' }], { duration: 700, delay: 250 + i * 90, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'backwards' }); }); return h; };
  const count = (n, v, ms, live) => { const t0 = performance.now(), f = () => { if (!live()) return; const k = still ? 1 : Math.min(1, (performance.now() - t0) / ms); n.textContent = Math.round(v * (1 - (1 - k) ** 4)).toLocaleString('ru'); if (k < 1) requestAnimationFrame(f); }; f(); };
  const canvas = (box, draw, live) => { const c = el('canvas', { className: 'w-canvas' }); box.append(c); const t0 = performance.now(); const f = () => { if (!live()) return; const r = devicePixelRatio, w = box.clientWidth, h = box.clientHeight; if (c.width !== Math.round(w * r) || c.height !== Math.round(h * r)) { c.width = Math.round(w * r); c.height = Math.round(h * r); } const x = c.getContext('2d'); x.setTransform(r, 0, 0, r, 0, 0); x.clearRect(0, 0, w, h); draw(x, w, h, (performance.now() - t0) / 1000); requestAnimationFrame(f); }; requestAnimationFrame(f); return c; };
  const face = u => u.u.avatar_url ? { avatar_url: u.u.avatar_url } : u.art;

  function persona(R) {
    const share = R.sec ? [23, 0, 1, 2, 3, 4].reduce((s, h) => s + R.hours[h], 0) / R.sec : 0, top = R.tracks[0], rep = R.plays ? top.n / R.plays : 0, uniq = R.plays ? Math.min(1, R.tracks.filter(x => x.n).length / R.plays) : 0, skip = R.skips / Math.max(1, R.skips + R.plays), fan = R.artists[0] ? R.artists[0].s / R.sec : 0;
    const pc = v => Math.round(v * 100) + '%';
    return [[share / .35, 'Ночной житель', 'Город спит, а у тебя самое интересное только начинается.', pc(share) + ' музыки ночью'], [rep / .2, 'Заевшая пластинка', 'Нашёл свой трек и не отпускаешь. Зачем искать другой, если этот идеальный?', pc(rep) + ' прослушиваний у одного трека'],
      [uniq / .8, 'Искатель', 'Повторы не для тебя. Каждый раз что-то новое.', tracksN(R.tracks.length) + ' за это время'], [skip / .5, 'Нетерпеливый', 'Трек должен зацепить сразу. Не зацепил, значит, следующий.', pc(skip) + ' треков переключил'],
      [fan / .45, 'Верный фанат', 'Исполнителей много, но сердце занято.', pc(fan) + ' времени у ' + (R.artists[0]?.u.username || '')], [R.longest / 10800, 'Марафонец', 'Если включил музыку, то надолго.', spent(R.longest) + ' без остановки']].sort((a, b) => b[0] - a[0])[0];
  }

  // ---------- слайды ----------
  function slides(p, R, wave) {
    const T = R.tracks, top = T[0], mins = Math.floor(R.sec / 60), S = [], who = persona(R), best = [...R.days].sort((a, b) => b[1] - a[1])[0], peak = R.hours.indexOf(Math.max(...R.hours));
    const bars = (x, w, h, t, col, amp = 1, base = h) => { const n = Math.ceil(w / 18); x.fillStyle = col; for (let i = 0; i < n; i++) { const v = wave[Math.floor((i / n + t * .02) % 1 * wave.length)] || .3, H = Math.max(8, v ** 1.6 * h * .55 * amp * (.75 + .25 * Math.sin(t * 2.6 + i * .55)) * Math.min(1, Math.max(0, t * 1.6 - i / n))); x.beginPath(); x.roundRect(i * 18, base - H, 11, H + 12, 5.5); x.fill(); } };
    S.push({ bg: '#2a21ff', fg: '#fff', ms: 6000, tune: T[Math.min(2, T.length - 1)].t, build(b, live) { canvas(b, (x, w, h, t) => bars(x, w, h, t, '#ff9ad5', .72), live); b.append(el('div', { className: 'w-col high' }, words(p.kind === 'y' ? 'Твой ' + p.name + ' в музыке' : p.name + ' в музыке'), line('Садись удобнее, включай звук.'))); rise([b.querySelector('.w-line')], 0, 900); } });
    S.push({ bg: '#ff9ad5', fg: '#1b0a4a', ms: 8000, build(b, live) {
      const n = el('h1', { className: 'w-num', textContent: '0' }), L = (top.t.full_duration || top.t.duration) / 1000, k = Math.floor(R.sec / L), l1 = line(plural(mins, 'минуту', 'минуты', 'минут').replace(/^\S+ /, '') + ' ты слушал музыку', 'lg'), l2 = line(k > 1 ? 'За это время «' + top.t.title + '» можно включить ' + timesN(k) + ' подряд.' : 'И это только начало.'), l3 = line(R.list[0].t > p.from + 14 * 864e5 ? 'Nimbus считает с ' + new Date(R.list[0].t).toLocaleDateString('ru', { day: 'numeric', month: 'long' }) + '.' : '');
      canvas(b, (x, w, h, t) => { x.strokeStyle = '#1b0a4a'; x.lineWidth = 3; const cx = w * .82, cy = h * .32; for (let i = 0; i < 9; i++) { const r = ((t * 60 + i * 70) % 630); x.globalAlpha = Math.max(0, .5 * (1 - r / 630)); x.beginPath(); x.arc(cx, cy, r, 0, 7); x.stroke(); } x.globalAlpha = 1; }, live);
      b.append(el('div', { className: 'w-col' }, line('За ' + (p.kind === 'y' ? 'год' : 'месяц') + ' набралось'), n, l1, l2, l3)); count(n, mins, 2400, live); rise([l1, l2, l3], 700, 1500); } });
    if (T.length >= 3) S.push({ bg: '#1b0a4a', fg: '#fff', ask: true, build(b, live, next) {
      const opts = T.slice(0, 3).map(x => x).sort((a, c) => a.t.id % 97 - c.t.id % 97), res = line(' '), row = el('div', { className: 'w-guess' }, opts.map(o => { const c = el('button', { className: 'w-cover', ariaLabel: o.t.title }, art(o.t, 't500x500'), el('b', { textContent: o.t.title })); c.onclick = e => { e.stopPropagation(); if (row.dataset.done) return; row.dataset.done = 1; [...row.children].forEach((k, i) => k.classList.add(opts[i] === top ? 'yes' : 'no')); if (o !== top) c.classList.add('miss'); res.textContent = o === top ? 'Угадал. Хорошо себя знаешь.' : 'Мимо! А на деле вот он.'; setTimeout(() => live() && next(), 2300); }; return c; }));
      b.append(el('div', { className: 'w-col mid' }, words('Какой трек у тебя первый?'), row, res)); rise([...row.children], 140, 500); } });
    S.push({ bg: 'tint', fg: '#fff', ms: 10000, tune: top.t, build(b, live) {
      const disc = el('div', { className: 'w-disc' }, art(top.t, 't500x500')), f = new Date(top.first).toLocaleDateString('ru', { day: 'numeric', month: 'long' });
      canvas(b, (x, w, h, t) => bars(x, w, h, t, '#ffffff30', .42), live); const col = el('div', { className: 'w-col' }, line('Трек номер один'), big(top.t.title, top.t.title.length > 24 ? 'sm' : ''), line(top.t.user?.username || '', 'lg'), line('Включал ' + timesN(top.n) + ', впервые ' + f + '. Вместе вы провели ' + spent(top.s).trim() + '.'));
      b.append(el('div', { className: 'w-split' }, disc, col)); still || disc.animate([{ transform: 'translateX(-70vw) rotate(-300deg)' }, { transform: 'none' }], { duration: 1300, easing: 'cubic-bezier(.16,1,.3,1)' }); rise([...col.children], 160, 600); } });
    if (T.length >= 3) S.push({ bg: '#ffd84d', fg: '#1b0a4a', ms: 9500, build(b) {
      const five = T.slice(0, 5), mx = five[0].n || 1, rows = five.map((x, i) => { const bar = el('i', { style: 'width:' + Math.max(16, x.n / mx * 100) + '%' }), r = el('div', { className: 'w-race' }, el('em', { textContent: i + 1 }), art(x.t, 't300x300'), el('div', {}, bar, el('b', { textContent: x.t.title }), el('span', { textContent: timesN(x.n) }))); still || bar.animate([{ width: 0 }, {}], { duration: 1300, delay: 500 + (five.length - 1 - i) * 380, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'backwards' }); return r; });
      b.append(el('div', { className: 'w-col' }, words('Их ты крутил чаще всего'), el('div', { className: 'w-races' }, rows))); rise([...rows].reverse(), 380, 400); } });
    if (R.artists.length) S.push({ bg: '#0c6b50', fg: '#fff', ms: 13000, tune: R.artists[0].art === top.t ? null : R.artists[0].art, build(b, live) {
      const A = R.artists.slice(0, 8), a0 = A[0], play = el('div', { className: 'w-balls' }); b.append(play, el('div', { className: 'w-col low' }, big(a0.u.username, a0.u.username.length > 16 ? 'sm' : ''), line('Твой главный исполнитель. ' + cap(spent(a0.s).trim()) + ' и ' + tracksN(a0.set.size) + '.', 'lg'), line(A.length > 1 ? 'Чем больше шар, тем больше ты слушал. Их можно кидать мышкой.' : '')));
      const W = () => play.clientWidth, H = () => play.clientHeight, unit = Math.min(innerWidth * .15, innerHeight * .2), B = A.map((x, i) => { const r = Math.max(34, unit * Math.sqrt(x.s / a0.s)), n = el('div', { className: 'w-ball', title: x.u.username }, art(face(x), 't500x500')); n.style.width = n.style.height = r * 2 + 'px'; play.append(n); return { n, r, x: innerWidth * (.3 + .4 * ((i * .37) % 1)), y: -r - i * 130, vx: (i % 2 ? 60 : -60), vy: 0 }; });
      let hold = null, lx = 0, ly = 0, lt = 0; B.forEach(o => { o.n.onpointerdown = e => { e.stopPropagation(); hold = o; o.n.setPointerCapture(e.pointerId); lx = e.clientX; ly = e.clientY; lt = performance.now(); }; o.n.onpointermove = e => { if (hold !== o) return; const t = performance.now(), d = Math.max(8, t - lt) / 1000; o.vx = (e.clientX - lx) / d * .6; o.vy = (e.clientY - ly) / d * .6; o.x += e.clientX - lx; o.y += e.clientY - ly; lx = e.clientX; ly = e.clientY; lt = t; }; o.n.onpointerup = e => { e.stopPropagation(); hold = null; }; o.n.onclick = e => e.stopPropagation(); });
      let last = performance.now(); const f = t => { if (!live()) return; const d = Math.min(.03, (t - last) / 1000); last = t;
        for (const o of B) { if (o !== hold) { o.vy += 1500 * d; o.vx *= .996; o.x += o.vx * d; o.y += o.vy * d; } if (o.x < o.r) { o.x = o.r; o.vx = Math.abs(o.vx) * .7; } if (o.x > W() - o.r) { o.x = W() - o.r; o.vx = -Math.abs(o.vx) * .7; } if (o.y > H() - o.r) { o.y = H() - o.r; o.vy = Math.abs(o.vy) < 60 ? 0 : -Math.abs(o.vy) * .55; o.vx *= .985; } }
        for (let k = 0; k < 4; k++) for (let i = 0; i < B.length; i++) for (let j = i + 1; j < B.length; j++) { const p = B[i], q = B[j], dx = q.x - p.x, dy = q.y - p.y, D = Math.hypot(dx, dy) || 1, o = p.r + q.r - D; if (o <= 0) continue; const nx = dx / D, ny = dy / D, mp = p === hold ? 0 : q.r ** 2, mq = q === hold ? 0 : p.r ** 2, m = mp + mq || 1; p.x -= nx * o * mp / m; p.y -= ny * o * mp / m; q.x += nx * o * mq / m; q.y += ny * o * mq / m; const v = (q.vx - p.vx) * nx + (q.vy - p.vy) * ny; if (v < 0) { const im = v * 1.35; p.vx += im * nx * mp / m; p.vy += im * ny * mp / m; q.vx -= im * nx * mq / m; q.vy -= im * ny * mq / m; } }
        for (const o of B) o.n.style.transform = `translate(${o.x - o.r}px,${o.y - o.r}px)`; requestAnimationFrame(f); }; requestAnimationFrame(f); } });
    S.push({ bg: '#0a1238', fg: '#dfe7ff', ms: 9000, build(b, live) {
      const say = peak < 5 || peak === 23 ? 'Твоё время\u00a0— глубокая ночь' : peak < 11 ? 'Твоё время\u00a0— утро' : peak < 17 ? 'Твоё время\u00a0— день' : 'Твоё время\u00a0— вечер', mx = Math.max(...R.hours), dial = el('div', { className: 'w-dial' });
      b.append(el('div', { className: 'w-split' }, dial, el('div', { className: 'w-col' }, words(say), line('Чаще всего музыка играла с ' + peak + ':00 до ' + (peak + 1) % 24 + ':00. На эти часы пришлось ' + spent(R.hours[peak]).trim() + '.'))));
      canvas(dial, (x, w, h, t) => { const c = w / 2, r0 = w * .17, r1 = w * .33; x.lineCap = 'round'; for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2 - Math.PI / 2, k = Math.min(1, Math.max(0, t * 1.5 - i * .05)), e = 1 - (1 - k) ** 3, L = r0 + r1 * (R.hours[i] / mx) * e * (i === peak ? .97 + .03 * Math.sin(t * 5) : 1); x.strokeStyle = i === peak ? '#ffd84d' : '#6f8cff'; x.lineWidth = w * .026; x.beginPath(); x.moveTo(c + Math.cos(a) * r0, c + Math.sin(a) * r0); x.lineTo(c + Math.cos(a) * Math.max(r0 + 1, L), c + Math.sin(a) * Math.max(r0 + 1, L)); x.stroke(); }
        x.fillStyle = '#dfe7ff'; x.font = '600 ' + w * .036 + 'px Onest'; x.textAlign = 'center'; x.textBaseline = 'middle'; for (const q of [0, 6, 12, 18]) { const a = q / 24 * Math.PI * 2 - Math.PI / 2; x.fillText(q, c + Math.cos(a) * r0 * .7, c + Math.sin(a) * r0 * .7); } }, live); } });
    if (best && R.days.size > 1) S.push({ bg: '#ff5a36', fg: '#220600', ms: 8500, build(b) {
      const g = el('div', { className: 'w-cal' + (p.kind === 'm' ? ' month' : '') }), cells = [], start = p.kind === 'y' ? Math.max(p.from, Stats.day(R.list[0].t)) : p.from, n = Math.round((p.to - start) / 864e5); g.classList.toggle('few', n <= 14);
      for (let d = start; d < p.to; d = Stats.nextDay(d)) { const v = (R.days.get(d) || 0) / best[1], c = el('i', { title: new Date(d).toLocaleDateString('ru', { day: 'numeric', month: 'long' }) + ': ' + spent(R.days.get(d) || 0) }); c.style.background = v ? `rgba(34,6,0,${.25 + .75 * v})` : '#22060014'; if (d === best[0]) c.className = 'best'; if (n <= 31) c.textContent = new Date(d).getDate(); if (v < .4) c.style.color = '#220600'; cells.push(c); } g.append(...cells);
      const dt = new Date(best[0]).toLocaleDateString('ru', { day: 'numeric', month: 'long' }); b.append(el('div', { className: 'w-col' }, words(dt.replace(' ', '\u00a0') + '\u00a0— самый музыкальный день'), line('Наслушал ' + spent(best[1]).trim() + '. ' + (R.streak > 1 ? 'А подряд ты слушал ' + plural(R.streak, 'день', 'дня', 'дней') + '.' : ''), 'lg'), g)); still || cells.forEach((c, i) => c.animate([{ transform: 'scale(0)' }, { transform: 'none' }], { duration: 420, delay: 700 + i * Math.min(40, 1500 / cells.length), easing: 'cubic-bezier(.3,1.6,.6,1)', fill: 'backwards' })); } });
    S.push({ bg: '#d9d1ff', fg: '#1b0a4a', ms: 11000, build(b, live) {
      const card = el('div', { className: 'w-flip' }, el('div', { className: 'back' }, '?'), el('div', { className: 'front' }, el('h2', { textContent: who[1] }), el('p', { textContent: who[2] }), el('strong', { textContent: who[3] }))), wrap = el('div', { className: 'w-stage' }, card);
      canvas(card.firstChild, (x, w, h, t) => { for (let i = 0; i < 12; i++) { const H = h * (.2 + .3 * Math.abs(Math.sin(t * 2 + i * .7))); x.fillStyle = '#ffffff30'; x.beginPath(); x.roundRect(w * .08 + i * w * .072, h - H - 24, w * .045, H, 9); x.fill(); } }, live);
      b.append(el('div', { className: 'w-split rev' }, el('div', { className: 'w-col' }, words('А какой ты слушатель?'), line('Смотрим по тому, что, когда и сколько ты включал.')), wrap)); const t = setTimeout(() => card.classList.add('open'), still ? 0 : 2200); wrap.onpointermove = e => { const r = wrap.getBoundingClientRect(); wrap.style.setProperty('--ry', ((e.clientX - r.left) / r.width - .5) * 18 + 'deg'); wrap.style.setProperty('--rx', -((e.clientY - r.top) / r.height - .5) * 14 + 'deg'); }; return () => clearTimeout(t); } });
    S.push({ bg: '#2a21ff', fg: '#fff', last: true, tune: top.t, build(b) {
      const pic = el('canvas', { className: 'w-poster' }), save = el('button', { className: 'btn', textContent: 'Сохранить картинку', disabled: true, onclick: e => { e.stopPropagation(); pic.toBlob(x => { const u = URL.createObjectURL(x), a = el('a', { href: u, download: 'Nimbus ' + p.name + '.png' }); a.click(); setTimeout(() => URL.revokeObjectURL(u), 60e3); }, 'image/png'); } });
      const mix = el('button', { className: 'btn sec', style: 'margin:0', textContent: 'Сделать плейлист из топа', onclick: e => { e.stopPropagation(); newOwn('Мой топ, ' + p.name, T.slice(0, 50).map(x => x.t)); mix.textContent = 'Плейлист готов'; mix.disabled = true; } });
      b.append(el('div', { className: 'w-split rev' }, el('div', { className: 'w-col' }, words('Вот и весь ' + (p.kind === 'y' ? 'год' : 'месяц')), line('Забирай на память или кидай друзьям.', 'lg'), el('div', { className: 'w-btns' }, save, mix, el('button', { className: 'btn sec', style: 'margin:0', textContent: 'Сначала', onclick: e => { e.stopPropagation(); running?.go(0); } }))), pic));
      still || pic.animate([{ transform: 'translateY(110vh) rotate(16deg)' }, { transform: 'rotate(3deg)' }], { duration: 1200, easing: 'cubic-bezier(.16,1,.3,1)' }); poster(pic, p, R, who, wave).finally(() => { save.disabled = false; }); } });
    return S;
  }
  const img = src => new Promise(done => { if (!src) return done(null); const i = new Image(); i.crossOrigin = 'anonymous'; i.onload = () => done(i); i.onerror = () => done(null); i.src = src; });
  async function poster(c, p, R, who, wave) {
    c.width = 1080; c.height = 1920; const x = c.getContext('2d'), fit = (t, w) => { if (x.measureText(t).width <= w) return t; while (t && x.measureText(t + '…').width > w) t = t.slice(0, -1); return t + '…'; }, F = (w, s) => { x.font = w + ' ' + s + 'px Onest'; };
    const top = R.tracks.slice(0, 5), pics = await Promise.all(top.map(t => img(cover(t.t, 't500x500')))); await document.fonts.load('800 60px Onest', 'Аa');
    x.fillStyle = '#ff9ad5'; x.fillRect(0, 0, 1080, 1920); x.fillStyle = '#1b0a4a'; F(800, 104); x.fillText(p.kind === 'y' ? 'Мой ' + p.name : p.name, 72, 170);
    const S = 560; x.save(); x.beginPath(); x.roundRect(72, 230, S, S, 24); x.clip(); x.fillStyle = '#1b0a4a'; x.fillRect(72, 230, S, S); if (pics[0]) x.drawImage(pics[0], 72, 230, S, S); x.restore();
    F(800, 118); const m = Math.floor(R.sec / 60).toLocaleString('ru'); let z = 118; while (x.measureText(m).width > 340 && z > 50) F(800, z -= 6); x.fillText(m, 672, 340); F(500, 36); x.fillText('минут музыки', 672, 392); F(800, 84); x.fillText(R.tracks.length, 672, 540); F(500, 36); x.fillText('разных треков', 672, 590); F(700, 40); let y0 = 700, l = ''; for (const w of who[1].split(' ')) { if (x.measureText(l + w).width > 330) { x.fillText(l, 672, y0); y0 += 48; l = ''; } l += w + ' '; } x.fillText(l, 672, y0);
    x.fillStyle = '#2a21ff'; for (let i = 0; i < 78; i++) { const H = Math.max(8, (wave[Math.floor(i / 78 * wave.length)] || .3) ** 1.4 * 190); x.beginPath(); x.roundRect(72 + i * 12, 935 - H / 2, 7.5, H, 3.7); x.fill(); }
    x.fillStyle = '#1b0a4a'; F(800, 46); x.fillText('Треки', 72, 1120); x.fillText('Исполнители', 640, 1120);
    top.forEach((t, i) => { const y = 1165 + i * 118; x.save(); x.beginPath(); x.roundRect(72, y, 92, 92, 10); x.clip(); x.fillStyle = '#1b0a4a'; x.fillRect(72, y, 92, 92); if (pics[i]) x.drawImage(pics[i], 72, y, 92, 92); x.restore(); x.fillStyle = '#1b0a4a'; F(700, 34); x.fillText(fit(t.t.title, 400), 186, y + 42); F(500, 28); x.fillText(fit(t.t.user?.username || '', 400), 186, y + 78); });
    R.artists.slice(0, 5).forEach((a, i) => { const y = 1165 + i * 118; F(700, 34); x.fillText(fit(a.u.username, 368), 640, y + 42); F(500, 28); x.fillText(spent(a.s), 640, y + 78); });
    F(700, 34); x.fillText('Nimbus', 72, 1850);
  }

  // ---------- показ ----------
  async function open(p) {
    if (root) return; const R = Stats.sum(p.from, p.to); if (!R.tracks.length) return;
    store.set('wrapped', [...new Set([...store.get('wrapped', []), key(p)])]); buildBar.close(); document.querySelector('.menu')?.remove(); if (!Player.audio.paused) Player.toggle();
    const was = document.activeElement, D = dj(), wave = await waveOf(R.tracks[0].t).catch(() => null) || Array.from({ length: 200 }, (_, i) => .45 + .4 * Math.sin(i * .5) * Math.sin(i * .13)), tn = await tint(R.tracks[0].t).catch(() => null), S = slides(p, R, wave);
    let i = -1, cur = null, clean = null, left = 0, t0 = 0, timer = null, held = false;
    const segs = S.map(() => el('i', {}, el('b'))), st = el('div', { className: 'w-view' }), snd = ib('vol', 'Звук', e => { e.stopPropagation(); snd.replaceChildren(icon(D.mute() ? 'mute' : 'vol')); }, 'rnd'), x = el('button', { className: 'rnd', textContent: '✕', ariaLabel: 'Закрыть итоги', onclick: e => { e.stopPropagation(); close(); } });
    root = el('section', { id: 'wrap', role: 'dialog', ariaLabel: 'Итоги', tabIndex: -1 }, st, el('div', { className: 'w-top' }, el('div', { className: 'w-segs' }, segs), snd, x)); document.body.append(root); root.focus();
    const arm = ms => { clearTimeout(timer); left = ms; t0 = performance.now(); timer = setTimeout(() => go(i + 1), ms); };
    function go(n) {
      if (n < 0) n = 0; if (n >= S.length || !root) return; clean?.(); clearTimeout(timer); held = false; D.hold(false); i = n; const s = S[n], old = cur, box = el('div', { className: 'w-slide' }); cur = box; box.style.background = s.bg === 'tint' ? tn?.page || '#333' : s.bg; box.style.color = s.fg; st.append(box);
      const live = () => root && box.isConnected && cur === box; clean = s.build(box, () => root && box.isConnected, () => { if (live()) go(i + 1); }) || null;
      if (old) { const from = ['circle(0 at 50% 100%)', 'inset(0 0 0 100%)', 'circle(0 at 100% 0)', 'inset(100% 0 0 0)'][n % 4], to = ['circle(150% at 50% 100%)', 'inset(0)', 'circle(150% at 100% 0)', 'inset(0)'][n % 4]; const an = box.animate([{ clipPath: from }, { clipPath: to }], { duration: still ? 1 : 750, easing: 'cubic-bezier(.7,0,.2,1)' }); an.onfinish = () => old.remove(); }
      root.style.setProperty('--wfg', s.fg); segs.forEach((g, k) => { const b = g.firstChild; b.getAnimations().forEach(q => q.cancel()); b.style.width = k < n || s.last ? '100%' : '0'; if (k === n && s.ms) b.animate([{ width: 0 }, { width: '100%' }], { duration: s.ms, fill: 'forwards' }); });
      if (s.ms) arm(s.ms); if (s.tune) D.play(s.tune);
    }
    const hold = v => { if (v === held) return; held = v; D.hold(v); segs[i].firstChild.getAnimations().forEach(q => v ? q.pause() : q.play()); if (!S[i].ms) return; if (v) { clearTimeout(timer); left -= performance.now() - t0; } else arm(Math.max(50, left)); };
    let down = 0, ht; st.onpointerdown = () => { down = performance.now(); clearTimeout(ht); ht = setTimeout(() => hold(true), 260); }; addEventListener('pointerup', up); function up() { clearTimeout(ht); if (held && down) hold(false); }
    st.onclick = e => { if (performance.now() - down > 260 || e.target.closest('button,.w-ball')) return; e.clientX < innerWidth * .28 ? go(i - 1) : go(i + 1); };
    const keys = e => { e.stopImmediatePropagation(); if (e.key === 'Escape') close(); else if (e.key === 'ArrowRight') go(i + 1); else if (e.key === 'ArrowLeft') go(i - 1); else if (e.code === 'Space' && !e.target.closest('button')) { e.preventDefault(); down = 0; hold(!held); } };
    addEventListener('keydown', keys, true);
    function close() { clearTimeout(timer); clean?.(); D.stop(); removeEventListener('keydown', keys, true); removeEventListener('pointerup', up); const r = root; root = running = null; const a = r.animate([{ opacity: 1 }, { opacity: 0 }], { duration: still ? 1 : 260, fill: 'forwards' }); a.onfinish = () => r.remove(); was?.focus?.(); if (current === 'stats') go2(); }
    const go2 = () => window.dispatchEvent(new Event('stats-refresh')); running = { go, dj: D }; go(0);
  }
  addEventListener('stats-refresh', () => go('stats', undefined, 1));
  const due = () => periods().find(p => Date.now() - p.to < 31 * 864e5 && !store.get('wrapped', []).includes(key(p)));
  Stats.load.then(() => { setTimeout(() => { const p = due(); if (p) open(p); }, 1800); let told = ''; setInterval(() => { const p = due(); if (p && !root && told !== key(p)) { told = key(p); toast('Твои итоги готовы', ['Смотреть', () => open(p)]); } }, 60e3); });
  return { shelf };
})();
