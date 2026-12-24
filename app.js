{
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const view = $("view"), audio = $("audio");
const PLAY = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4v16l13-8z"/></svg>';
const PAUSE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 4h4v16H6zM14 4h4v16h-4z"/></svg>';
const paint = g => `--c:${g.color};--ci:${g.ink}`;
const time = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
const FACTS = [["sound", "Инструменты"], ["rhythm", "Ритм"], ["voice", "Голос"], ["focus", "Что главное"], ["born", "Где появился"]];
const facts = g => FACTS.map(([k, label]) => `<div><dt>${label}</dt><dd>${esc(g[k])}</dd></div>`).join("");
const albumOf = ([artist, title]) => ALBUMS[artist + "|" + title];

/* ---------- Главная ---------- */
const pair = ["rock", "metal"];
function home() {
  document.title = "Полка жанров";
  const heights = [0, 34, 12, 48, 22, 6, 40, 16, 52, 26];
  const pos = v => (v - 40) / 180 * 100;
  const options = i => GENRES.map(g => `<option value="${g.id}"${g.id === pair[i] ? " selected" : ""}>${esc(g.name)}</option>`).join("");
  view.innerHTML = `
  <header class="band intro"><h1 tabindex="-1">Выбери жанр и послушай, как он звучит</h1>
    <p>На полке ${GENRES.length} жанров. В каждом есть объяснение, лучшие артисты, их главный альбом и музыка.</p></header>
  <nav class="shelf" aria-label="Жанры">${GENRES.map((g, i) => `<a class="spine" href="#${g.id}" style="${paint(g)};--h:${heights[i % 10]}px"><b>${esc(g.name)}</b><span class="disc"></span></a>`).join("")}</nav>
  <section class="band"><div class="wrap"><h2>В чём разница</h2>
    <div class="pick"><label for="cmp0">Сравнить</label><select id="cmp0">${options(0)}</select><label for="cmp1">и</label><select id="cmp1">${options(1)}</select></div>
    <div class="duel" id="duel" aria-live="polite"></div></div></section>
  <section class="band" style="padding-top:0"><div class="wrap"><h2>Кто быстрее</h2>
    <div class="tempo">${[...GENRES].sort((a, b) => a.bpm[0] + a.bpm[1] - b.bpm[0] - b.bpm[1]).map(g => `<div style="${paint(g)};--l:${pos(g.bpm[0])}%;--r:${100 - pos(g.bpm[1])}%"><span>${esc(g.name)}</span><i></i><span>${g.bpm[0]}–${g.bpm[1]}</span></div>`).join("")}</div>
    <p class="note">Обычный темп жанра в ударах в минуту. Исключения есть везде.</p></div></section>`;
  const duel = () => $("duel").innerHTML = pair.map(id => GENRES.find(g => g.id === id))
    .map(g => `<article style="${paint(g)}"><h3>${esc(g.name)}</h3><dl>${facts(g)}<div><dt>Чем отличается</dt><dd>${esc(g.differs)}</dd></div></dl></article>`).join("");
  [0, 1].forEach(i => $("cmp" + i).onchange = e => { pair[i] = e.target.value; duel(); });
  duel();
}

/* ---------- Жанр ---------- */
function genre(g) {
  document.title = `${g.name}: лучшие артисты и альбомы`;
  const cover = g.artists.map(albumOf).find(Boolean);
  const h = g.id === "rap" ? "Лучшие рэперы и их главный альбом" : g.id === "classical" ? "Великие композиторы и записи" : "Лучшие артисты и их главный альбом";
  view.innerHTML = `<div style="${paint(g)}">
  <header class="band hero"><div class="wrap"><div><a class="back" href="#">← Все жанры</a><h1 tabindex="-1">${esc(g.name)}</h1><p>${esc(g.about)}</p></div>
    ${cover ? `<div class="sleeve"><img src="${esc(cover.art)}" alt="Обложка: ${esc(cover.title)}"></div>` : ""}</div></header>
  <section class="band facts"><div class="wrap"><div class="differs"><h2>Чем отличается от других</h2><p>${esc(g.differs)}</p></div>
    <dl>${facts(g)}<div><dt>Темп</dt><dd>${g.bpm[0]}–${g.bpm[1]} ударов в минуту</dd></div></dl></div></section>
  <section class="band" style="padding-top:0"><div class="wrap"><h2>${h}</h2><div class="list">${g.artists.map((a, i) => row(a, i)).join("")}</div></div></section></div>
  <section class="band" style="padding-top:0"><div class="wrap"><h2>Другие жанры</h2><nav class="more" aria-label="Другие жанры">${GENRES.filter(x => x !== g).map(x => `<a href="#${x.id}" style="${paint(x)}">${esc(x.name)}</a>`).join("")}</nav></div></section>`;
  mark();
}
function row(a, i) {
  const [artist, title, year, why] = a, al = albumOf(a), key = esc(artist + "|" + title);
  if (!al) return "";
  return `<details${i ? "" : " open"}><summary><img src="${esc(al.art.replace("600x600", "300x300"))}" alt="" loading="lazy">
    <div><h3>${esc(artist)}</h3><p>${esc(why)}</p></div>
    <div class="rec"><small>${year ? "Главный альбом" : "Запись"}</small><strong>${esc(title)}</strong><small>${year || esc(al.by)}</small></div>
    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 9 7 7 7-7"/></svg></summary>
    <div class="album"><div class="go"><button data-key="${key}" data-n="0">Слушать альбом</button><a href="${esc(al.link)}" target="_blank" rel="noopener">Полностью в Apple Music</a></div>
    <ol>${al.tracks.map((t, n) => `<li><button class="track" data-key="${key}" data-n="${n}"><span class="ic">${PLAY}</span><span>${esc(t.name)}</span><span>${t.e ? "18+ · " : ""}${time(t.ms / 1000)}</span></button></li>`).join("")}</ol></div></details>`;
}

/* ---------- Плеер ---------- */
let now = null; // { key, n }
let retried = false;
const track = () => ALBUMS[now.key].tracks[now.n];
const say = text => $("p-msg").textContent = text;
function start() {
  audio.play().catch(e => { if (e.name === "NotAllowedError") say("Браузер не дал включить звук. Нажмите кнопку воспроизведения."); });
}
function play(key, n) {
  now = { key, n }; retried = false; say("");
  const al = ALBUMS[key], t = track();
  $("player").hidden = false; document.body.classList.add("playing");
  $("p-art").src = al.art.replace("600x600", "200x200");
  $("p-name").textContent = t.name;
  $("p-by").textContent = `${key.split("|")[0]}, фрагмент 30 секунд`;
  audio.src = t.url; start(); mark();
}
function step(d) {
  const n = now.n + d;
  if (n >= 0 && n < ALBUMS[now.key].tracks.length) play(now.key, n);
}
function mark() {
  const on = !audio.paused;
  $("p-play").innerHTML = on ? PAUSE : PLAY;
  $("p-play").setAttribute("aria-label", on ? "Пауза" : "Играть");
  if (now) { $("p-prev").disabled = now.n === 0; $("p-next").disabled = now.n === ALBUMS[now.key].tracks.length - 1; }
  for (const b of view.querySelectorAll(".track")) {
    const mine = !!now && b.dataset.key === now.key && +b.dataset.n === now.n;
    b.classList.toggle("on", mine);
    b.toggleAttribute("aria-current", mine);
    b.querySelector(".ic").innerHTML = mine && on ? PAUSE : PLAY;
  }
}
const toggle = () => audio.paused ? start() : audio.pause();
view.addEventListener("click", e => {
  const b = e.target.closest("[data-key]");
  if (!b) return;
  if (b.classList.contains("track") && now && b.dataset.key === now.key && +b.dataset.n === now.n) toggle();
  else play(b.dataset.key, +b.dataset.n);
});
$("p-play").onclick = toggle;
$("p-prev").onclick = () => step(-1);
$("p-next").onclick = () => step(1);
$("p-seek").oninput = e => audio.currentTime = +e.target.value;
audio.onplay = audio.onpause = mark;
audio.onended = () => { mark(); step(1); };
audio.ontimeupdate = () => {
  if (isFinite(audio.duration)) $("p-seek").max = audio.duration;
  $("p-seek").value = audio.currentTime; $("p-time").textContent = time(audio.currentTime);
};
// Ссылка на фрагмент могла устареть: один раз берём свежую из каталога.
audio.onerror = async () => {
  const t = track();
  if (!retried) {
    retried = true;
    try {
      const r = await fetch(`https://itunes.apple.com/lookup?country=US&id=${t.id}`);
      const url = (await r.json()).results[0]?.previewUrl;
      if (t !== track()) return;
      if (url) { t.url = audio.src = url; start(); return; }
    } catch {}
  }
  if (t === track()) say("Этот фрагмент не загрузился. Проверьте интернет или выберите другой трек.");
};

/* ---------- Навигация ---------- */
function route(first) {
  const g = GENRES.find(x => x.id === location.hash.slice(1));
  g ? genre(g) : home();
  if (first !== true) { scrollTo({ top: 0, behavior: "instant" }); view.querySelector("h1").focus({ preventScroll: true }); }
}
addEventListener("hashchange", route);
route(true);
}
