// Сравнение трека Spotify с результатами поиска SoundCloud.
const Match = (() => {
  const CYR = { а:'a',б:'b',в:'v',г:'g',д:'d',е:'e',ё:'e',ж:'zh',з:'z',и:'i',й:'i',к:'k',л:'l',м:'m',н:'n',о:'o',п:'p',р:'r',с:'s',т:'t',у:'u',ф:'f',х:'h',ц:'ts',ч:'ch',ш:'sh',щ:'sch',ъ:'',ы:'y',ь:'',э:'e',ю:'yu',я:'ya',і:'i',ї:'i',є:'e' };
  const VERSIONS = [/\bremix\b|\bremiks\b|\brmx\b|\bbootleg\b|\bflip\b|\bmashup\b/, /\bslowed\b|\bslow\b|\bzamedlen/, /\bsped\b|\bspeed ?up\b|\bnightcore\b|\buskoren/, /\breverb\b/,
    /\bcover\b|\bkaver\b|\bkaraoke\b/, /\blive\b/, /\binstrumental\b|\bminus\b/, /\bacoustic\b|\bakustik/, /\b8d\b/, /\bbass ?boost/, /\bextended\b/, /\bpreview\b|\bsnippet\b/];
  const NOISE = new Set('official audio video lyrics lyric music prod by feat ft featuring and the a x hd hq free download out now explicit clean remastered remaster version original mix'.split(' '));

  const norm = s => (s || '').toLowerCase().replace(/[а-яёіїє]/g, c => CYR[c] ?? c)
    .normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/['’`]/g, '')
    .replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
  const core = t => t.replace(/[([]\s*(feat|ft|with|prod|from|при уч)[^)\]]*[)\]]/gi, ' ')
    .replace(/\s-\sfrom\s.*$/i, ' ')
    .replace(/\s(feat|ft)\.?\s.*$/i, ' ')
    .replace(/\s-\s[^-]*(remaster|version|mono|stereo|single)[^-]*$/i, ' ').replace(/\s+/g, ' ').trim() || t;

  function near(a, b) { // одинаковые слова или одна опечатка
    if (a === b) return true;
    if (Math.min(a.length, b.length) < 5 || Math.abs(a.length - b.length) > 1) return false;
    let i = 0; while (i < a.length && a[i] === b[i]) i++;
    const x = a.length >= b.length ? a.slice(i + 1) : a.slice(i), y = b.length >= a.length ? b.slice(i + 1) : b.slice(i);
    return x === y;
  }
  function cover(need, have) {
    const n = need.split(' ').filter(Boolean), h = have.split(' ');
    if (!n.length) return 0;
    const c = need.replace(/ /g, '');
    if (c.length >= 5 && have.replace(/ /g, '').includes(c)) return 1;
    return n.filter(w => h.some(v => near(w, v))).length / n.length;
  }

  function score(sp, sc) {
    if (sc.policy === 'BLOCK' || sc.streamable === false) return 0;
    const want = norm(core(sp.title)), got = norm(sc.title);
    const who = norm([sc.user?.username, sc.publisher_metadata?.artist].join(' '));
    const title = cover(want, got);
    if (!want || title < 0.5) return 0;
    const all = got + ' ' + who;
    const artist = sp.artists.length ? Math.max(...sp.artists.map(a => cover(norm(a), all))) : null;
    const len = sc.full_duration || sc.duration, d = Math.abs(len - sp.ms) / 1000;
    const time = sp.ms && len ? (d <= 3 ? 1 : d <= 8 ? 0.8 : d <= 20 ? 0.4 : 0) : null;
    let sum = 0.45 * title, w = 0.45;
    if (artist !== null) { sum += 0.3 * artist; w += 0.3; }
    if (time !== null) { sum += 0.25 * time; w += 0.25; }
    let s = sum / w;
    const full = norm(sp.title + ' ' + sp.artists.join(' '));
    if (VERSIONS.some(v => v.test(full) !== v.test(got))) s -= 0.35;
    const known = (full + ' ' + who).split(' ');
    const extra = got.split(' ').filter(t => !NOISE.has(t) && !known.some(k => near(k, t))).length;
    s -= Math.min(0.12, extra * 0.03);
    if (sc.policy === 'SNIP') s -= 0.05; // только отрывок без подписки
    if (artist !== null && artist < 0.5) s = Math.min(s, 0.65);
    if (time === 0) s = Math.min(s, 0.68);
    return Math.max(0, s);
  }

  function queries(sp) {
    const t = core(sp.title), a = sp.artists;
    return [...new Set([[a[0], t].filter(Boolean).join(' '), [t, ...a.slice(0, 2)].join(' '), t])];
  }
  function rank(sp, list, max = 6) {
    const seen = new Set();
    return list.filter(t => t?.id && !seen.has(t.id) && seen.add(t.id))
      .map(t => ({ t, s: score(sp, t) })).filter(x => x.s >= 0.4)
      .sort((x, y) => y.s - x.s || (y.t.playback_count || 0) - (x.t.playback_count || 0)).slice(0, max);
  }
  return { score, rank, queries, SURE: 0.72, MAYBE: 0.5 };
})();
if (typeof module !== 'undefined') module.exports = Match;
