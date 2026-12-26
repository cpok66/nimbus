// Очередь и воспроизведение
const Player = (() => {
  const audio = new Audio(); audio.preload = 'auto';
  const S = { queue: [], pos: -1, shuffle: false, repeat: 'off', playing: false, loading: false };
  let hls, gen = 0, skipped = 0, retried = 0, original = null; const subs = [];
  const emit = () => subs.forEach(f => f()), cur = () => S.queue[S.pos];
  const plain = t => (t.media?.transcodings || []).filter(x => /^(hls|progressive)$/.test(x.format.protocol));
  const locked = t => !!t.media?.transcodings?.length && !plain(t).length || t.policy === 'BLOCK';
  const ORDER = ['aac_160k', 'mp3', 'aac_96k', 'opus', 'abr'];
  const best = t => plain(t).sort((a, b) => rank(a) - rank(b))[0];
  const rank = x => { const i = ORDER.findIndex(p => x.preset.startsWith(p)); return i < 0 ? 9 : i; };
  const mix = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  let onLocked = () => {}, onError = () => {}, source = async () => { throw Error(); }, related = async () => [];

  function reset() { hls?.destroy(); hls = null; audio.pause(); audio.removeAttribute('src'); audio.load(); }
  async function load(auto, at = 0, play = true) {
    const my = ++gen, t = cur(); if (!t) return;
    reset(); S.loading = play; S.playing = play; emit(); meta(t);
    try {
      const { track, tr, url } = await source(t, best);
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
        hls = new Hls({ maxBufferLength: 60 }); let healed = false;
        hls.on(Hls.Events.MANIFEST_PARSED, go);
        hls.on(Hls.Events.ERROR, (_, d) => { if (!d.fatal || my !== gen) return;
          if (d.type === 'mediaError' && !healed) { healed = true; hls.recoverMediaError(); } else broken('Трек не загрузился'); });
        hls.loadSource(url); hls.attachMedia(audio);
      }
    } catch (e) { if (my === gen) broken(e.message, true); }
  }
  function broken(msg, final) {
    if (!final && retried++ < 1) return load(false, audio.currentTime || 0); // ссылка на звук могла устареть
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
  audio.onplaying = () => { S.loading = false; S.playing = true; skipped = 0; emit(); };
  audio.onpause = () => { if (!S.loading && !audio.ended) { S.playing = false; emit(); } };
  audio.onwaiting = () => { S.loading = true; emit(); };
  audio.onended = () => { if (S.repeat === 'one') { audio.currentTime = 0; audio.play(); } else next(true); };
  audio.onerror = () => { if (audio.src && !hls) broken('Трек не загрузился'); };
  const ms = navigator.mediaSession;
  ms.setActionHandler('play', toggle); ms.setActionHandler('pause', toggle);
  ms.setActionHandler('nexttrack', () => next()); ms.setActionHandler('previoustrack', prev);

  return {
    audio, S, cur, locked, playList, resolve: t => source(t, best), next: () => next(false), prev, toggle,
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
