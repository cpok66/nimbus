// Читает открытый плейлист Spotify без ключей.
const HASH = 'a65e12194ed5fc443a1cdebed5fabe33ca5b07b987185d63c72483867ad13cb4';
const PAGE = 100;

async function readPlaylist(id, fetch) {
  const r = await fetch('https://open.spotify.com/embed/playlist/' + id);
  if (r.status === 404) throw Error('Spotify не нашёл такой плейлист. Проверь ссылку и что плейлист открытый.');
  if (!r.ok) throw Error('Spotify ответил ошибкой ' + r.status + '. Попробуй ещё раз.');
  const raw = (await r.text()).match(/<script id="__NEXT_DATA__"[^>]*>([\s\S]*?)<\/script>/);
  const state = raw && JSON.parse(raw[1]).props?.pageProps?.state;
  const entity = state?.data?.entity;
  const token = state?.settings?.session?.accessToken;
  if (!entity && !token) throw Error('Плейлист не открылся. Скорее всего он закрытый: сделай его открытым в Spotify.');

  try { return await readFull(id, token, fetch); }
  catch (e) {
    // запасной путь: только начало плейлиста, которое видно во встроенном плеере
    const tracks = (entity?.trackList || []).filter(t => t.title).map(t => ({
      title: t.title, artists: (t.subtitle || '').split(/,\s*/).filter(Boolean), ms: t.duration || 0 }));
    if (!tracks.length) throw Error('Не получилось прочитать плейлист: ' + e.message);
    return { name: entity.name || 'Плейлист из Spotify', tracks, total: null, partial: true };
  }
}

async function readFull(id, token, fetch) {
  if (!token) throw Error('нет доступа');
  const tracks = []; let name, total = 1, skipped = 0;
  for (let offset = 0; offset < total; offset += PAGE) {
    const q = new URLSearchParams({
      operationName: 'fetchPlaylist',
      variables: JSON.stringify({ uri: 'spotify:playlist:' + id, offset, limit: PAGE, enableWatchFeedEntrypoint: false }),
      extensions: JSON.stringify({ persistedQuery: { version: 1, sha256Hash: HASH } })
    });
    let pl;
    for (let i = 0; ; i++) {
      const r = await fetch('https://api-partner.spotify.com/pathfinder/v1/query?' + q,
        { headers: { Authorization: 'Bearer ' + token, 'app-platform': 'WebPlayer' } });
      if (r.ok) { pl = (await r.json()).data?.playlistV2; break; }
      if (i === 3) throw Error('код ' + r.status);
      await new Promise(f => setTimeout(f, 1500 * (i + 1)));
    }
    if (!pl?.content?.items) throw Error('Spotify не отдал треки');
    name = pl.name; total = pl.content.totalCount;
    for (const it of pl.content.items) { const t = toTrack(it.itemV2?.data); t ? tracks.push(t) : skipped++; }
  }
  return { name, tracks, total, skipped };
}

function toTrack(d) {
  if (!d) return null;
  const artists = (d.artists?.items || []).map(a => a.profile?.name || a.name).filter(Boolean);
  if (d.uri?.startsWith('spotify:local:')) { // свои mp3: spotify:local:артист:альбом:название:секунды
    const p = d.uri.split(':').slice(2).map(s => { try { return decodeURIComponent(s.replace(/\+/g, ' ')); } catch { return s; } });
    const title = d.name || p[2];
    return title ? { title, artists: artists.length ? artists : [p[0]].filter(Boolean), ms: (+p[3] || 0) * 1000 } : null;
  }
  if (d.__typename !== 'Track' || !d.name) return null;
  return { title: d.name, artists, ms: d.trackDuration?.totalMilliseconds || 0 };
}

module.exports = { readPlaylist };
