// Находит альбомы из genres.js в каталоге Apple и пишет albums.js.
// Запуск: node tools/fetch-albums.mjs  (около 7 минут: API ограничивает частоту запросов)
// PICKS фиксирует номер альбома там, где поиск ошибается.
import { writeFileSync, readFileSync, existsSync } from "node:fs";
import "../genres.js";
const PICKS = existsSync("tools/picks.json") ? JSON.parse(readFileSync("tools/picks.json", "utf8")) : {};
const wait = ms => new Promise(r => setTimeout(r, ms));
const norm = s => s.toLowerCase().replace(/[’']/g, "").replace(/&/g, "and").replace(/[^a-z0-9]+/g, " ").trim();
async function get(path) {
  for (let n = 0; n < 6; n++) {
    await wait(3200);
    try { const r = await fetch("https://itunes.apple.com/" + path); if (r.ok) return (await r.json()).results; } catch {}
    await wait(15000);
  }
  throw new Error("Нет ответа: " + path);
}
let old = {};
if (existsSync("albums.js")) { await import("../albums.js"); old = globalThis.ALBUMS; }
const out = {};
for (const g of GENRES) for (const [artist, album, , , query] of g.artists) {
  const key = artist + "|" + album;
  if (old[key]?.tracks.length && (!PICKS[key] || PICKS[key] === old[key].id)) { out[key] = old[key]; continue; }
  let id = PICKS[key];
  if (!id) {
    const found = await get("search?country=US&entity=album&limit=25&term=" + encodeURIComponent(query || artist + " " + album));
    const want = norm(album), who = norm(artist);
    const score = a => {
      const n = norm(a.collectionName), by = norm(a.artistName);
      return (query || by.includes(who) || who.includes(by) ? 10 : 0) + (n === want ? 6 : n.startsWith(want) ? 4 : n.includes(want) ? 2 : 0)
        - (/live|tribute|karaoke|super deluxe|instrumental/i.test(a.collectionName) && !/live/i.test(album) ? 3 : 0) - (a.trackCount < 4 ? 4 : 0);
    };
    const best = found.sort((a, b) => score(b) - score(a))[0];
    if (!best) { console.log("НЕ НАЙДЕН", key); continue; }
    id = best.collectionId;
  }
  const [al, ...songs] = await get(`lookup?country=US&entity=song&limit=200&id=${id}`);
  if (!al) { console.log("ПУСТО", key); continue; }
  const tracks = songs.filter(s => s.previewUrl).slice(0, 40).map(s => ({ id: s.trackId, name: s.trackName, ms: s.trackTimeMillis, url: s.previewUrl, e: s.trackExplicitness === "explicit" ? 1 : 0 }));
  out[key] = { id, title: al.collectionName, by: al.artistName, date: al.releaseDate?.slice(0, 4), art: al.artworkUrl100.replace("100x100bb", "600x600bb"), link: al.collectionViewUrl, tracks };
  console.log(`${key} => ${al.artistName} / ${al.collectionName} / ${out[key].date} / ${tracks.length}`);
}
writeFileSync("albums.js", "globalThis.ALBUMS = " + JSON.stringify(out, null, 1) + ";\n");
console.log("ГОТОВО", Object.keys(out).length);
