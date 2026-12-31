// Очередь и воспроизведение
const Player = (() => {
  const audio = new Audio(); audio.preload = 'auto';
  const S = { queue: [], pos: -1, shuffle: false, repeat: 'off', playing: false, loading: false };
  let hls, gen = 0, skipped = 0, retried = 0, original = null; const subs = [];
  const emit = () => subs.forEach(f => f()), cur = () => S.queue[S.pos];
  const plain = t => (t.media?.transcodings || []).filter(x => /^(hls|progressive)$/.test(x.format.protocol));
  const locked = t => !!t.media?.transcodings?.length && !plain(t).length || t.policy === 'BLOCK';
  const ORDER = ['aac_256k', 'aac_160k', 'mp3', 'aac_96k', 'opus', 'abr'];
  let low = 0; // если сеть не тянет, на 10 минут берём версию полегче
  const best = t => { const p = plain(t).sort((a, b) => rank(a) - rank(b)); return Date.now() < low && p.find(x => x.preset.startsWith('aac_96k')) || p[0]; };

  // Следующий трек готовится заранее: ссылка и первые куски уже в памяти
  const plans = new Map(), mem = new Map(), FRESH = 4 * 60e3;
  class Loader extends Hls.DefaultConfig.loader {
    load(ctx, cfg, cb) {
      const hit = !ctx.rangeEnd && mem.get(ctx.url); if (!hit) return super.load(ctx, cfg, cb);
      const n = performance.now(), s = this.stats; Object.assign(s, { loaded: hit.byteLength ?? hit.length, total: hit.byteLength ?? hit.length }); s.loading.start = n - 2; s.loading.first = n - 1; s.loading.end = n;
      this.context = ctx; setTimeout(() => { if (!s.aborted && this.context) cb.onSuccess({ url: ctx.url, data: typeof hit === 'string' ? hit : hit.slice(0), code: 200 }, s, ctx, null); });
    }
  }
  const POLICY = (n, ms) => ({ default: { maxTimeToFirstByteMs: ms, maxLoadTimeMs: ms * 4, timeoutRetry: { maxNumRetry: n, retryDelayMs: 0, maxRetryDelayMs: 0 }, errorRetry: { maxNumRetry: n, retryDelayMs: 600, maxRetryDelayMs: 5000 } } });
  const HLS = { loader: Loader, maxBufferLength: 600, maxMaxBufferLength: 600, maxBufferSize: 80e6, startFragPrefetch: true, fragLoadPolicy: POLICY(7, 9000), manifestLoadPolicy: POLICY(3, 9000), playlistLoadPolicy: POLICY(3, 9000) };
  function plan(t) {
    const p = plans.get(t.id); if (p && Date.now() - p.at < FRESH) return p.job;
    const job = source(t, best); plans.set(t.id, { at: Date.now(), job }); job.catch(() => plans.delete(t.id)); if (plans.size > 12) plans.delete(plans.keys().next().value); return job;
  }
  async function warm(t, sound) {
    try {
      const { tr, url } = await plan(t); if (!sound || !tr || tr.format.protocol === 'progressive' || mem.has(url)) return;
      const text = await (await fetch(url)).text(), abs = u => new URL(u, url).href, map = text.match(/#EXT-X-MAP:.*URI="([^"]+)"/)?.[1]; if (/#EXT-X-STREAM-INF|BYTERANGE/.test(text)) return;
      const list = [...(map ? [map] : []), ...text.split('\n').map(l => l.trim()).filter(l => l && l[0] !== '#').slice(0, 3)].map(abs), got = await Promise.all(list.map(async u => { const r = await fetch(u); if (!r.ok) throw Error(); return [u, await r.arrayBuffer()]; }));
      if (mem.size > 24) mem.clear(); mem.set(url, text); got.forEach(([u, b]) => mem.set(u, b));
    } catch {}
  }
  const ahead = () => { const b = audio.buffered, c = audio.currentTime; for (let i = 0; i < b.length; i++) if (b.start(i) <= c + .5 && b.end(i) > c) return b.end(i) - c; return 0; };
  let warmed = 0;
  setInterval(() => { // сначала запас для текущего трека, потом следующий
    if (audio.paused || !cur()) return; const nx = S.queue[S.pos + 1] || (S.repeat === 'all' ? S.queue[0] : null), left = (audio.duration || 0) - audio.currentTime;
    if (!nx || (ahead() < 30 && ahead() < left - 2)) return; if (warmed !== nx.id || (left < 45 && Date.now() - (plans.get(nx.id)?.at || 0) > FRESH - 60e3)) { if (warmed === nx.id) plans.delete(nx.id); warmed = nx.id; warm(nx, true); }
  }, 2000);
  const rank = x => { const i = ORDER.findIndex(p => x.preset.startsWith(p)); return i < 0 ? 9 : i; };
  const mix = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  let onLocked = () => {}, onError = () => {}, source = async () => { throw Error(); }, related = async () => [];

  function reset() { hls?.destroy(); hls = null; audio.pause(); audio.removeAttribute('src'); audio.load(); }
  async function load(auto, at = 0, play = true) {
    const my = ++gen, t = cur(); if (!t) return;
    reset(); S.loading = play; S.playing = play; emit(); meta(t);
    try {
      const { track, tr, url } = await plan(t);
      if (my !== gen) return;
      Object.assign(t, track);
      if (!tr) { // защищённый трек: играет только на сайте
        S.loading = S.playing = false; emit(); onLocked(t, auto);
        if (auto && skipped++ < 15) next(true); else skipped = 0;
        return;
      }
      const go = () => { if (my !== gen) return; if (at) audio.currentTime = at; if (play) audio.play().catch(() => {}); };
      if (tr.format.protocol === 'progressive') { audio.src = url; go(); }
      else {
        hls = new Hls(HLS); let healed = false;
        hls.on(Hls.Events.MANIFEST_PARSED, go);
        hls.on(Hls.Events.ERROR, (_, d) => { if (!d.fatal || my !== gen) return;
          if (d.type === 'mediaError' && !healed) { healed = true; hls.recoverMediaError(); } else broken('Трек не загрузился'); });
        hls.loadSource(url); hls.attachMedia(audio);
      }
    } catch (e) { if (my === gen) broken(e.message, true); }
  }
  function broken(msg, final) {
    const t = cur(); if (t) plans.delete(t.id);
    if (!final && retried++ < 3) return load(false, audio.currentTime || 0, S.playing || S.loading); // ссылка на звук могла устареть
    S.playing = S.loading = false; emit(); onError(msg);
  }
  function meta(t) {
    navigator.mediaSession.metadata = new MediaMetadata({ title: t.title, artist: t.user?.username || '', artwork: t.artwork_url ? [{ src: t.artwork_url.replace('-large', '-t500x500'), sizes: '500x500' }] : [] });
    document.title = t.title + ' · ' + (t.user?.username || 'Nimbus');
  }
  function playList(list, i = 0) {
    skipped = retried = 0; original = null; let q = list.slice();
    if (S.shuffle) { original = q.slice(); const [f] = q.splice(i, 1); q = [f, ...mix(q)]; i = 0; }
    S.queue = q; S.pos = i; load(false);
  }
  async function next(auto) {
    if (!cur()) return;
    retried = 0;
    if (S.pos + 1 < S.queue.length) S.pos++;
    else if (S.repeat === 'all') S.pos = 0;
    else {
      const my = gen, have = new Set(S.queue.map(t => t.id));
      const more = (await related(cur()).catch(() => [])).filter(t => !have.has(t.id));
      if (my !== gen) return;
      if (!more.length) { S.playing = false; emit(); return; }
      S.queue.push(...more); S.pos++;
    }
    load(auto);
  }
  function prev() { retried = 0; if (audio.currentTime > 4 || S.pos <= 0) audio.currentTime = 0; else { S.pos--; load(false); } }
  function toggle() {
    if (!cur()) return;
    if (!audio.src) return load(false);
    if (audio.paused) audio.play().catch(() => {}); else { audio.pause(); S.loading = false; }
  }
  audio.onplay = () => { S.playing = true; emit(); };
  audio.onplaying = () => { calm(); setTimeout(() => { if (!audio.paused && !S.loading) retried = 0; }, 8000); S.loading = false; S.playing = true; skipped = 0; emit(); };
  audio.onpause = () => { if (!S.loading && !audio.ended) { S.playing = false; emit(); } };
  let stall; const calm = () => { clearTimeout(stall); stall = null; };
  audio.onwaiting = () => { S.loading = true; emit(); calm(); const my = gen; stall = setTimeout(() => { if (my !== gen || audio.paused) return; hls?.startLoad(audio.currentTime); stall = setTimeout(() => { if (my !== gen || audio.paused || ahead() > 1) return; low = Date.now() + 600e3; broken('Интернет слишком медленный, трек не грузится'); }, 9000); }, 6000); };
  audio.onended = () => { if (S.stopAfter) { S.stopAfter = false; S.playing = false; emit(); return; } if (S.repeat === 'one') { audio.currentTime = 0; audio.play(); } else next(true); };
  audio.onerror = () => { if (audio.src && !hls) broken('Трек не загрузился'); };
  const ms = navigator.mediaSession;
  ms.setActionHandler('play', toggle); ms.setActionHandler('pause', toggle);
  ms.setActionHandler('nexttrack', () => next()); ms.setActionHandler('previoustrack', prev);

  return {
    audio, S, cur, locked, playList, resolve: t => source(t, best), warm, forget() { plans.clear(); mem.clear(); warmed = 0; }, next: () => next(true), prev, toggle,
    on: f => subs.push(f), hooks: h => { ({ onLocked, onError, source, related } = h); },
    jump(i) { S.pos = i; skipped = retried = 0; load(false); },
    addNext(t) { if (!cur()) return playList([t]); S.queue.splice(S.pos + 1, 0, t); emit(); },
    addEnd(t) { if (!cur()) return playList([t]); S.queue.push(t); emit(); },
    remove(i) { if (i === S.pos) return; S.queue.splice(i, 1); if (i < S.pos) S.pos--; emit(); },
    replace(t) { S.queue[S.pos] = t; load(false); },
    shuffle() {
      S.shuffle = !S.shuffle; const c = cur();
      if (c && S.shuffle) { original = S.queue.slice(); S.queue = [c, ...mix(S.queue.filter((_, i) => i !== S.pos))]; S.pos = 0; }
      else if (c && original) { const extra = S.queue.filter(t => !original.includes(t)); S.queue = [...original, ...extra]; S.pos = S.queue.indexOf(c); original = null; }
      emit();
    },
    repeat() { S.repeat = { off: 'all', all: 'one', one: 'off' }[S.repeat]; emit(); },
    restore(q, pos) { S.queue = q; S.pos = pos; emit(); }
  };
})();
