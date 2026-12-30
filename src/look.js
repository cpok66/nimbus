// Оформление: ширина панелей, темы, живой фон и таймер сна
const Look = (() => {
  const B = document.body, still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const cfg = Object.assign({ theme: 'soft', fx: still ? 'none' : 'snow', amount: 25, beat: true, tint: true, dim: 0, L: 296, R: 328 }, store.get('look', {})), keepCfg = () => store.set('look', cfg);
  if (cfg.v !== 2) { if (cfg.theme === 'black') cfg.theme = 'soft'; cfg.amount = Math.min(cfg.amount, 25); cfg.v = 2; } // первая версия была слишком резкой для глаз
  const THEMES = { soft: 'Мягкая чёрная', black: 'Полностью чёрная', dark: 'Тёмно-серая' }, FX = { none: 'Без эффекта', snow: 'Снег', rain: 'Дождь', stars: 'Звёзды', ember: 'Искры' };

  // ---------- ширина панелей ----------
  const SLIM = 76, MIN = 210, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), now = $('#now');
  function size() {
    const W = innerWidth, open = !now.hidden, room = W - 40 - 380; let L = cfg.L < MIN ? SLIM : clamp(cfg.L, MIN, 460), R = clamp(cfg.R, 230, 560);
    if (open && L + R > room) { R = clamp(room - L, 230, R); if (L + R > room) L = Math.max(SLIM, room - R) < MIN ? SLIM : room - R; }
    B.style.setProperty('--L', L + 'px'); B.style.setProperty('--R', R + 'px'); B.classList.toggle('slim', L === SLIM);
    gl.style.left = 8 + L - 2 + 'px'; gr.hidden = !open; gr.style.right = 8 + R - 2 + 'px'; gl.ariaValueNow = L; gr.ariaValueNow = R;
  }
  function grip(k, label, reset) {
    const g = el('div', { className: 'grip', tabIndex: 0, role: 'separator', ariaLabel: label, title: 'Тяни, чтобы изменить ширину. Двойной клик вернёт как было' }); g.ariaOrientation = 'vertical'; let x0 = 0, v0 = 0;
    const put = v => { if (k === 'L') cfg.L = v < 150 ? SLIM : Math.max(MIN, v); else { if (v < 170) { buildBar.panel(false); size(); return false; } cfg.R = Math.max(230, v); } size(); return true; };
    g.onpointerdown = e => { if (e.button) return; g.setPointerCapture(e.pointerId); x0 = e.clientX; v0 = k === 'L' ? $('#side').offsetWidth : now.offsetWidth; g.classList.add('drag'); B.classList.add('sizing'); };
    g.onpointermove = e => { if (g.classList.contains('drag') && !put(v0 + (e.clientX - x0) * (k === 'L' ? 1 : -1))) g.onpointerup(); };
    g.onpointerup = g.onpointercancel = () => { g.classList.remove('drag'); B.classList.remove('sizing'); keepCfg(); };
    g.ondblclick = () => { cfg[k] = reset; keepCfg(); size(); };
    g.onkeydown = e => { const d = { ArrowLeft: -24, ArrowRight: 24 }[e.key]; if (!d) return; e.preventDefault(); e.stopPropagation(); const w = k === 'L' ? $('#side').offsetWidth : now.offsetWidth, up = d * (k === 'L' ? 1 : -1); put(k === 'L' && w === SLIM && up > 0 ? MIN : k === 'L' && w <= MIN && up < 0 ? SLIM : w + up); keepCfg(); };
    B.append(g); return g;
  }
  const gl = grip('L', 'Ширина списка плейлистов', 296), gr = grip('R', 'Ширина панели трека', 328);
  const focused = () => cfg.L < MIN && now.hidden;
  function focus() { // песни на весь экран, края свёрнуты
    if (focused()) { cfg.L = cfg.wasL || 296; if (cfg.wasR !== false) buildBar.panel(true); } else { cfg.wasL = cfg.L; cfg.wasR = !now.hidden; cfg.L = SLIM; buildBar.panel(false); }
    keepCfg(); size(); mark();
  }
  new MutationObserver(() => { size(); mark(); }).observe(now, { attributes: true, attributeFilter: ['hidden'] }); addEventListener('resize', size);

  // ---------- живой фон ----------
  const cv = el('canvas', { id: 'fx' }), dv = el('canvas', { id: 'drift' }), g = cv.getContext('2d'), d = dv.getContext('2d'); shade = el('div', { id: 'shade', hidden: true }); B.prepend(cv); B.append(dv, shade);
  let P = [], W = 0, H = 0, raf = 0, asleep = false, last = 0, energy = 0, mean = .4, pile = new Float32Array(0), fallen = [], track = 0, wind = 0, shot = null, tone = '#ffb27a', dirty = true;
  const STEP = 4, floor = () => H - 84, rnd = (a, b) => a + Math.random() * (b - a);
  function spawn(p = {}, any) {
    const k = cfg.fx; p.x = rnd(-40, W + 40); p.y = any ? rnd(0, H) : -10; p.z = Math.random();
    if (k === 'snow') { p.r = .9 + p.z * 2.6; p.v = 22 + p.z * 58; p.a = .3 + p.z * .6; p.s = rnd(0, 7); }
    if (k === 'rain') { p.v = 700 + p.z * 700; p.l = 10 + p.z * 20; p.a = .22 + p.z * .4; if (!any) p.y = rnd(-200, -10); }
    if (k === 'stars') { p.x = rnd(0, W); p.y = rnd(0, H); p.r = .6 + p.z ** 3 * 1.9; p.a = .4 + p.z * .6; p.s = rnd(0, 7); }
    if (k === 'ember') { p.r = 1 + p.z * 2.4; p.v = 25 + p.z * 60; p.s = rnd(0, 7); p.y = any ? rnd(0, H) : H + 10; p.life = rnd(.5, 1); }
    return p;
  }
  function fit() { W = innerWidth; H = innerHeight; cv.width = W; cv.height = H; dv.width = W - 16; dv.height = 44; const n = Math.ceil(dv.width / STEP); if (pile.length !== n) { const o = pile; pile = new Float32Array(n); for (let i = 0; i < n; i++) pile[i] = o.length ? o[Math.floor(i / n * o.length)] : 0; } dirty = true; }
  function fill() { const per = { snow: 5200, rain: 5200, stars: 5600, ember: 7000 }[cfg.fx]; const n = per ? Math.min(420, Math.round(W * H / per * (cfg.amount / 50))) : 0; while (P.length > n) P.pop(); while (P.length < n) P.push(spawn({}, true)); }
  function loud() { // громкость берём из волны трека: звук не трогаем
    const t = Player.cur(), a = Player.audio, w = t && !a.paused && waves.get(t.id), D = a.duration; if (!cfg.beat || !w || !D) return 0;
    const v = w[Math.min(w.length - 1, Math.floor(a.currentTime / D * w.length))] || 0; mean += (v - mean) * .01; return clamp((v - mean * .8) * 1.1, 0, .5);
  }
  function shake(power = 1) { // сугроб осыпается вниз
    for (let i = 0; i < pile.length; i += 2) if (pile[i] > 1.5 && fallen.length < 500) fallen.push({ x: i * STEP, y: 44 - pile[i], v: rnd(-60, -10) * power, u: rnd(-40, 40), r: rnd(.8, 2.2) });
    pile.fill(0); dirty = true;
  }
  function frame(t) {
    raf = requestAnimationFrame(frame); const dt = Math.min(.07, (t - last) / 1000); if (dt < .031) return; last = t; // 30 кадров в секунду хватает
    energy += (loud() - energy) * Math.min(1, dt * 2); const id = Player.cur()?.id || 0; if (id !== track) { if (track && cfg.fx === 'snow') shake(); track = id; }
    wind = Math.sin(t / 5200) * 16 + Math.sin(t / 1900) * 6; const k = cfg.fx, e = energy, F = floor(); g.clearRect(0, 0, W, H);
    if (k === 'snow') { g.fillStyle = '#fff'; for (const p of P) { p.y += p.v * (1 + e * 1.5) * dt; p.x += (wind * (.4 + p.z) + Math.sin(t / 900 + p.s) * (10 + e * 26)) * dt; if (p.y > F - 2) { const i = Math.floor((p.x - 8) / STEP); if (i >= 0 && i < pile.length && pile[i] < 17) { pile[i] += p.r * .55; dirty = true; } spawn(p); continue; } if (p.x < -50) p.x = W + 40; if (p.x > W + 50) p.x = -40; g.globalAlpha = p.a; g.beginPath(); g.arc(p.x, p.y, p.r, 0, 6.3); g.fill(); } }
    if (k === 'rain') { const sx = .09 + wind / 400; g.lineWidth = 1.1; g.strokeStyle = '#b9cdf2'; for (const p of P) { p.y += p.v * (1 + e * .35) * dt; p.x += p.v * sx * dt; if (p.y > F) { if (fallen.length < 90) fallen.push({ x: p.x - 8, y: 42, ring: 0, a: p.a * 2 }); spawn(p); p.x -= H * sx * .5; continue; } g.globalAlpha = Math.min(1, p.a * (1 + e)); g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(p.x - p.l * sx, p.y - p.l * (1 + e * .5)); g.stroke(); } }
    if (k === 'stars') { g.fillStyle = '#fff'; for (const p of P) { g.globalAlpha = p.a * (.55 + .45 * Math.sin(t / 1100 * (.5 + p.z) + p.s)); const r = p.r * (1 + e * .9 * p.z); g.beginPath(); g.arc(p.x, p.y, r, 0, 6.3); g.fill(); }
      if (!shot && Math.random() < dt / 9) shot = { x: rnd(W * .2, W), y: rnd(0, H * .35), n: 0 }; if (shot) { shot.n += dt; const q = shot.n / .9, x = shot.x - q * 460, y = shot.y + q * 190; if (q >= 1) shot = null; else { const l = g.createLinearGradient(x, y, x + 120, y - 50); l.addColorStop(0, '#fff'); l.addColorStop(1, '#fff0'); g.globalAlpha = Math.sin(q * 3.14) * .8; g.strokeStyle = l; g.lineWidth = 1.6; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 120, y - 50); g.stroke(); } } }
    if (k === 'ember') { g.fillStyle = tone; for (const p of P) { p.y -= p.v * (1 + e * 2) * dt; p.x += (Math.sin(t / 700 + p.s) * 18 + wind) * dt; if (p.y < H * (1 - p.life) - 10) { spawn(p); continue; } g.globalAlpha = clamp((p.y / H - (1 - p.life)) * 2.4, 0, .85) * (.6 + .4 * Math.sin(t / 130 + p.s)); g.beginPath(); g.arc(p.x, p.y, p.r * (1 + e * .5), 0, 6.3); g.fill(); } }
    g.globalAlpha = 1; ground(dt);
  }
  function ground(dt) {
    if (!dirty && !fallen.length) return; d.clearRect(0, 0, dv.width, 44); d.fillStyle = '#eef3fb'; d.strokeStyle = '#b9cdf2';
    if (cfg.fx === 'snow') { for (let i = 1; i < pile.length - 1; i++) { const m = (pile[i - 1] + pile[i + 1]) / 2; pile[i] += (m - pile[i]) * .06; } d.globalAlpha = .92; d.beginPath(); d.moveTo(0, 44); for (let i = 0; i < pile.length; i++) d.lineTo(i * STEP, 44 - pile[i]); d.lineTo(dv.width, 44); d.fill(); }
    fallen = fallen.filter(f => { if (f.ring != null) { f.ring += dt * 26; d.globalAlpha = Math.max(0, f.a * (1 - f.ring / 8)); d.beginPath(); d.ellipse(f.x, f.y, f.ring, f.ring * .3, 0, 0, 6.3); d.stroke(); return f.ring < 8; } f.v += 420 * dt; f.y += f.v * dt; f.x += f.u * dt; d.globalAlpha = .85; d.beginPath(); d.arc(f.x, f.y, f.r, 0, 6.3); d.fill(); return f.y < 48; });
    d.globalAlpha = 1; dirty = false;
  }
  // мышка разгребает сугроб
  addEventListener('pointermove', e => { if (cfg.fx !== 'snow' || Math.abs(e.clientY - floor() + 6) > 16) return; const c = (e.clientX - 8) / STEP; for (let i = Math.max(0, Math.floor(c - 7)); i < Math.min(pile.length, c + 7); i++) { if (pile[i] > 2 && Math.random() < .25 && fallen.length < 300) fallen.push({ x: i * STEP, y: 44 - pile[i], v: rnd(-90, -30), u: clamp(e.movementX * 12, -160, 160), r: rnd(.8, 2) }); pile[i] *= .35; } dirty = true; });
  let away = false; addEventListener('blur', () => { away = true; run(); }); addEventListener('focus', () => { away = false; run(); }); // ушёл в игру или браузер: фон замирает и ничего не тратит
  const run = () => { cancelAnimationFrame(raf); raf = 0; B.classList.toggle('rest', asleep || away); if (cfg.fx !== 'none' && !asleep && !away) { last = performance.now(); raf = requestAnimationFrame(frame); } };
  window.onSleep?.(v => { asleep = v; run(); });
  new MutationObserver(() => { const w = !!$('#wrap'); if (w !== covered) { covered = w; asleep = w; run(); } }).observe(B, { childList: true }); let covered = false; // во время итогов фон отдыхает
  addEventListener('resize', () => { fit(); fill(); });
  Player.on(() => { const c = getComputedStyle(document.documentElement).getPropertyValue('--acc').trim(); if (Player.cur()) tint(Player.cur()).then(x => { if (x) tone = x.acc === '#ffffff' ? '#ffb27a' : x.acc; }); });

  function apply(restart = true) {
    B.classList.toggle('black', cfg.theme !== 'dark'); B.classList.toggle('soft', cfg.theme === 'soft'); shade.style.opacity = cfg.dim / 100; shade.hidden = !cfg.dim; B.classList.toggle('fx', cfg.fx !== 'none'); B.classList.toggle('plain', !cfg.tint); dv.hidden = !['snow', 'rain'].includes(cfg.fx);
    if (restart) { P = []; fallen = []; pile.fill(0); g.clearRect(0, 0, W, H); d.clearRect(0, 0, dv.width, 44); } fit(); fill(); run(); mark();
  }
  const set = (k, v, restart) => { cfg[k] = v; keepCfg(); apply(restart); };

  // ---------- таймер сна ----------
  let until = 0, snooze = null, vol0 = null;
  const moon = ib('moon', 'Таймер сна', e => { const r = e.currentTarget.getBoundingClientRect(), a = [15, 30, 45, 60, 90].map(m => ['Через ' + m + ' мин', () => sleepIn(m)]); menu(r.left - 90, r.top - 300, [...a, ['Когда закончится трек', () => { cancel(); Player.S.stopAfter = true; paintMoon(); toast('Остановлюсь после этого трека'); }], ...(until || Player.S.stopAfter ? [['Выключить таймер', () => { cancel(); paintMoon(); }]] : [])]); }, 'moon');
  function cancel() { clearInterval(snooze); snooze = null; until = 0; Player.S.stopAfter = false; if (vol0 != null) Player.audio.volume = vol0; vol0 = null; }
  function paintMoon() { const m = until ? Math.max(1, Math.ceil((until - Date.now()) / 60e3)) : 0; moon.classList.toggle('on', !!until || !!Player.S.stopAfter); moon.replaceChildren(icon('moon'), ...(m ? [m + ' мин'] : [])); }
  function sleepIn(m) { cancel(); until = Date.now() + m * 60e3; toast('Музыка плавно выключится через ' + m + ' мин'); paintMoon();
    snooze = setInterval(() => { const left = until - Date.now(), A = Player.audio; paintMoon(); if (left < 20e3 && !A.paused) { vol0 ??= A.volume; A.volume = vol0 * clamp(left / 20e3, 0, 1); } if (left <= 0) { if (!A.paused) Player.toggle(); setTimeout(() => { cancel(); paintMoon(); }, 300); clearInterval(snooze); } }, 500); }
  Player.on(paintMoon); $('#bar .right').prepend(moon);

  // ---------- кнопки и настройки ----------
  const fb = ib('focus', 'Только песни (F)', focus, 'rnd'), sb = ib('snow', 'Живой фон', e => { const r = e.currentTarget.getBoundingClientRect(); menu(r.left - 60, r.bottom + 6, Object.entries(FX).map(([k, n]) => [(cfg.fx === k ? '✓ ' : '') + n, () => set('fx', k)])); }, 'rnd');
  $('.mid0').append(fb, sb);
  function mark() { fb.classList.toggle('on', focused()); fb.title = fb.ariaLabel = focused() ? 'Вернуть панели (F)' : 'Только песни (F)'; sb.classList.toggle('on', cfg.fx !== 'none'); }
  addEventListener('keydown', e => { if (e.code === 'KeyF' && !e.ctrlKey && !e.altKey && !e.metaKey && !e.target.matches('input,textarea,select') && !$('#wrap')) focus(); });
  const old = pages.settings;
  pages.settings = async () => {
    const out = await old(), pick = (names, k) => { const box = el('div', { className: 'sw' }); const draw = () => box.replaceChildren(...Object.entries(names).map(([v, n]) => { const b = el('button', { className: cfg[k] === v ? 'on' : '', ariaPressed: String(cfg[k] === v), onclick: () => { set(k, v); draw(); } }, thumb(k, v), el('span', { textContent: n })); return b; })); draw(); return box; };
    const am = el('input', { className: 'vol', style: 'width:100%', type: 'range', min: 10, max: 100, value: cfg.amount, ariaLabel: 'Сколько частиц' }), pv = () => am.style.setProperty('--v', (am.value - 10) / .9 + '%'); pv(); am.oninput = () => { pv(); set('amount', +am.value, false); };
    const dm = el('input', { className: 'vol', style: 'width:100%', type: 'range', min: 0, max: 60, value: cfg.dim, ariaLabel: 'Затемнение' }), pd = () => dm.style.setProperty('--v', dm.value / .6 + '%'); pd(); dm.oninput = () => { pd(); set('dim', +dm.value, false); };
    const chk = (k, t) => { const c = el('input', { type: 'checkbox', checked: cfg[k] }); c.onchange = () => set(k, c.checked, false); return el('label', {}, c, t); };
    out[0].firstChild.after(el('h2', { textContent: 'Оформление', style: 'margin:14px 0 0' }), pick(THEMES, 'theme'), pick(FX, 'fx'), el('div', { className: 'rowset' }, 'Затемнение', dm, 'Сколько частиц', am), chk('beat', 'Фон двигается под музыку'), chk('tint', 'Красить страницу под обложку')); return out;
  };
  function thumb(k, v) { // маленькая картинка вместо названия цвета
    const c = el('canvas', { width: 256, height: 140 }), x = c.getContext('2d'); let s = 5; const r = () => (s = s * 16807 % 2147483647) / 2147483647; x.fillStyle = k === 'theme' && v === 'dark' ? '#1c1c1c' : '#000'; x.fillRect(0, 0, 256, 140);
    if (k === 'theme') { x.fillStyle = v === 'dark' ? '#2b2b2b' : v === 'soft' ? '#1d1d1f' : '#0d0d0d'; x.fillRect(16, 18, 50, 104); x.fillRect(76, 18, 104, 104); x.fillRect(190, 18, 50, 104); }
    else for (let i = 0; i < 46; i++) { const a = r() * 256, b = r() * 140, z = r(); x.globalAlpha = .25 + z * .7; x.fillStyle = x.strokeStyle = v === 'ember' ? '#ff9a5c' : v === 'rain' ? '#b9cdf2' : '#fff'; x.beginPath(); if (v === 'rain') { x.moveTo(a, b); x.lineTo(a - 4, b - 18 - z * 14); x.stroke(); } else if (v !== 'none') { x.arc(a, b, v === 'stars' ? .6 + z * 1.6 : 1.2 + z * 3, 0, 6.3); x.fill(); } } return c;
  }
  size(); apply(); return { cfg, focus, set, size, shake, stats: () => ({ n: P.length, pile: Math.max(0, ...pile), energy, raf: !!raf }) };
})();
