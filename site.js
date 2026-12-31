"use strict";
// Play Store link: see config.js
if (window.PLAY_URL) for (const a of document.querySelectorAll(".play")) { a.href = window.PLAY_URL; a.textContent = a.dataset.get; }

const calm = matchMedia("(prefers-reduced-motion:reduce)").matches, $ = q => document.querySelector(q), $$ = q => document.querySelectorAll(q);
// Loops run only while they are on screen.
const seen = new IntersectionObserver(list => { for (const e of list) e.isIntersecting ? e.target.play().catch(() => {}) : e.target.pause(); }, {rootMargin: "120px"});
if (!calm) $$("video.loop").forEach(v => seen.observe(v)); else $$("video.loop").forEach(v => { v.controls = true; v.removeAttribute("aria-hidden"); });

{ // The story: one press and it plays, with sound
  const film = $(".film"), v = film.querySelector("video"), start = film.querySelector(".start"), go = () => v.play().catch(() => {});
  v.controls = false;
  start.onclick = go;
  v.onplay = () => { v.controls = true; start.hidden = true; };
  v.onended = () => { v.controls = false; start.hidden = false; v.load(); };
  $("[data-watch]").onclick = e => { e.preventDefault(); film.scrollIntoView({behavior: calm ? "auto" : "smooth", block: "center"}); go(); };
}
{ // The fleet: tap a ship, read what it does
  const card = $(".card"), all = [...$$(".ships button")];
  for (const b of all) b.onclick = () => {
    for (const o of all) o.setAttribute("aria-pressed", o === b);
    const pic = b.querySelector("img").cloneNode(); pic.loading = "eager";
    card.querySelector("img").replaceWith(pic);
    card.querySelector("h3").textContent = b.getAttribute("aria-label"); card.querySelector("p").textContent = b.dataset.trick;
  };
}
{ // The worlds: names above, pictures below, both know of each other
  const strip = $(".strip"), pics = [...strip.children], tabs = [...$$(".tabs button")], bar = $(".tabs");
  const to = i => strip.scrollTo({left: pics[i].offsetLeft - pics[0].offsetLeft, behavior: calm ? "auto" : "smooth"});
  tabs.forEach((b, i) => b.onclick = () => to(i));
  let now = -1;
  const mark = () => {
    const end = strip.scrollLeft + strip.clientWidth > strip.scrollWidth - 4;
    const i = end ? pics.length - 1 : pics.reduce((a, p, k) => Math.abs(p.offsetLeft - pics[0].offsetLeft - strip.scrollLeft) < Math.abs(pics[a].offsetLeft - pics[0].offsetLeft - strip.scrollLeft) ? k : a, 0);
    if (i === now) return;
    now = i; tabs.forEach((b, k) => b.setAttribute("aria-current", k === i));
    bar.scrollTo({left: tabs[i].offsetLeft - bar.clientWidth / 2 + tabs[i].clientWidth / 2, behavior: calm ? "auto" : "smooth"});
  };
  strip.addEventListener("scroll", mark, {passive: true}); mark();
}
