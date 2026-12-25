"use strict";
// Play Store link: see config.js
if (window.PLAY_URL) for (const a of document.querySelectorAll(".play")) { a.href = window.PLAY_URL; a.textContent = a.dataset.get; }

const calm = matchMedia("(prefers-reduced-motion:reduce)").matches;
// Loops run only while they are on screen.
const seen = new IntersectionObserver(list => { for (const e of list) e.isIntersecting ? e.target.play().catch(() => {}) : e.target.pause(); }, {rootMargin: "120px"});
if (!calm) document.querySelectorAll("video.loop").forEach(v => seen.observe(v));

{ // Worlds
  const row = document.querySelector(".worlds"), step = d => row.scrollBy({left: d * (row.children[1].offsetLeft - row.children[0].offsetLeft), behavior: calm ? "auto" : "smooth"});
  for (const b of document.querySelectorAll("[data-go]")) b.onclick = () => step(+b.dataset.go);
}
