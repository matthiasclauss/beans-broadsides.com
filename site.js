"use strict";
// Play Store link: see config.js
if (window.PLAY_URL) for (const a of document.querySelectorAll(".play")) { a.href = window.PLAY_URL; a.textContent = a.dataset.get; }

const calm = matchMedia("(prefers-reduced-motion:reduce)").matches;
// Loops run only while they are on screen.
const seen = new IntersectionObserver(list => { for (const e of list) e.isIntersecting ? e.target.play().catch(() => {}) : e.target.pause(); }, {rootMargin: "120px"});
if (!calm) document.querySelectorAll("video.loop").forEach(v => seen.observe(v));

{ // Trailer
  const film = document.getElementById("film"), go = document.querySelector(".go");
  go.onclick = () => { go.hidden = true; film.controls = true; film.play().catch(() => {}); film.focus(); };
  film.onplay = () => go.hidden = true;
}
{ // Worlds
  const row = document.querySelector(".worlds"), step = d => row.scrollBy({left: d * (row.children[1].offsetLeft - row.children[0].offsetLeft), behavior: calm ? "auto" : "smooth"});
  for (const b of document.querySelectorAll("[data-go]")) b.onclick = () => step(+b.dataset.go);
}
{ // The captain toss, a paper version of the one in the game
  const cv = document.getElementById("sea"), g = cv.getContext("2d"), fire = document.getElementById("fire"), far = document.getElementById("far"), bestEl = document.getElementById("best");
  const pic = n => { const i = new Image(); i.src = "img/" + n + ".webp"; return i; };
  const man = pic("fly-captain"), gun = pic("super"), whale = pic("whale"), gull = pic("gull");
  const INK = "#20122e", fmt = n => Math.round(n).toLocaleString(document.documentElement.lang) + " m";
  let W = 0, H = 0, S = 1, state = "idle", power = 0, t = 0, x, y, vx, vy, turn, beans, best = 0, cam = 0, zoom = 1, last = 0, on = false, words = [], things = [], puffs = [];
  const size = () => { const d = Math.min(devicePixelRatio || 1, 2); W = cv.clientWidth; H = cv.clientHeight; S = Math.min(1, Math.max(.62, W / 1100)); cv.width = W * d; cv.height = H * d; g.setTransform(d, 0, 0, d, 0, 0); draw(); };
  const sea = () => H * .74;
  const start = () => { x = 0; y = 190; vx = vy = turn = cam = 0; beans = 3; state = "idle"; words = []; puffs = [];
    things = []; for (let q = 1400; q < 60000; q += 1100 + Math.random() * 1700) things.push({x: q, k: Math.random() < .6 ? "whale" : "gull", y: 260 + Math.random() * 200}); };
  const say = (s, c) => words = [{s, c, t: 0}];
  const launch = () => { state = "fly"; const p = .35 + .65 * power; vx = 1150 * p; vy = 640 * p; for (let i = 0; i < 9; i++) puffs.push({x: 60, y, r: 20 + Math.random() * 40, t: Math.random() * .2}); fire.textContent = fire.dataset.beans + " 3"; };
  const boost = () => { if (beans < 1) return; beans--; vy = Math.max(vy, 0) + 430; vx += 260; say(fire.dataset.beans, "#9bd83a"); for (let i = 0; i < 5; i++) puffs.push({x: x - 20 * i, y: y - 10 * i, r: 14 + i * 6, t: 0, c: "#9bd83a"}); fire.textContent = beans ? fire.dataset.beans + " " + beans : "…"; };
  const down = e => { if (e.type === "pointerdown" && e.button > 0) return; if (state === "idle") { state = "load"; t = 0; } else if (state === "fly") boost(); };
  const up = () => { if (state === "load") launch(); else if (state === "done" && t > .5) { start(); fire.textContent = fire.dataset.load; far.textContent = fmt(0); } wake(); };
  fire.onpointerdown = e => { fire.setPointerCapture(e.pointerId); down(e); wake(); }; fire.onpointerup = up; fire.onpointercancel = up; fire.oncontextmenu = e => e.preventDefault();
  fire.onkeydown = e => { if ((e.key === " " || e.key === "Enter")) { e.preventDefault(); if (!e.repeat) { down(e); wake(); } } }; fire.onkeyup = e => { if (e.key === " " || e.key === "Enter") up(); };
  cv.onpointerdown = () => { if (state === "fly") boost(); };

  function move(dt) {
    t += dt;
    if (state === "load") power = .5 - .5 * Math.cos(t * 3.4);
    if (state === "fly") {
      vy -= 1000 * dt; x += vx * dt; y += vy * dt; turn += vx * dt * .006;
      for (const q of things) if (!q.hit && Math.abs(q.x - x) < 120) {
        if (q.k === "whale" && y < 60) { q.hit = 1; vy = 560; vx += 90; say("PFFFT!", "#2a7de1"); }
        if (q.k === "gull" && Math.abs(q.y - y) < 80) { q.hit = 1; vy = Math.max(vy, 330); vx += 60; say(fire.dataset.mine, "#ffc420"); }
      }
      if (y < 0) { y = 0; for (let i = 0; i < 6; i++) puffs.push({x: x + i * 14 - 40, y: 8, r: 10 + Math.random() * 18, t: 0, c: "#fff"});
        if (vx > 260 && vy < -120) { vy = -vy * .45; vx *= .66; } else { state = "done"; t = 0; best = Math.max(best, x / 10); bestEl.textContent = bestEl.dataset.l + " " + fmt(best); fire.textContent = fire.dataset.again; } }
      far.textContent = fmt(x / 10);
    }
    zoom += (Math.min(1, sea() * .56 / ((y + 90) * S)) - zoom) * Math.min(1, dt * 8);
    cam += (Math.max(0, x - W * .22 / (S * zoom)) - cam) * Math.min(1, dt * 9);
    for (const p of puffs) p.t += dt; puffs = puffs.filter(p => p.t < .8);
    for (const w of words) w.t += dt; words = words.filter(w => w.t < 1);
  }
  const put = (im, cx, cy, w, a = 0) => { if (!im.naturalWidth) return; const h = w * im.naturalHeight / im.naturalWidth; g.save(); g.translate(cx, cy); g.rotate(a); g.drawImage(im, -w / 2, -h / 2, w, h); g.restore(); };
  function waves(base, color, shift, w, high) {
    g.beginPath(); g.moveTo(-w, H + 20); const o = -(((cam * S * shift) % w) + w) % w;
    for (let i = o - w; i < W + w; i += w) { g.lineTo(i, base); g.quadraticCurveTo(i + w / 2, base - high, i + w, base); }
    g.lineTo(W + w, H + 20); g.fillStyle = color; g.fill(); g.lineWidth = 5; g.strokeStyle = INK; g.stroke();
  }
  function draw() {
    if (!W) return; const U = S * zoom, s0 = sea(), X = q => (q - cam) * U + W * (W < 700 ? .26 : .17), Y = q => s0 - q * U;
    g.fillStyle = "#7fd0ff"; g.fillRect(0, 0, W, H);
    g.fillStyle = "#a5e0ff"; const sun = [W * .72, s0]; for (let i = 0; i < 15; i++) { const a = i / 15 * 6.283 + .1; g.beginPath(); g.moveTo(...sun); g.lineTo(sun[0] + Math.cos(a) * (W + H) * 1.2, sun[1] + Math.sin(a) * (W + H) * 1.2); g.lineTo(sun[0] + Math.cos(a + .21) * (W + H) * 1.2, sun[1] + Math.sin(a + .21) * (W + H) * 1.2); g.fill(); }
    g.fillStyle = "#fff"; for (let i = 0; i < 7; i++) { const span = W + 500, q = ((i * 397 - cam * S * .12) % span + span) % span - 250, h = H * (.3 + (i * 37 % 23) / 100); for (const [a, b, r] of [[0, 0, 30], [34, -12, 38], [74, 0, 28]]) { g.beginPath(); g.arc(q + a, h + b, r * S, 0, 7); g.fill(); } }
    waves(s0 - 8, "#2a9be1", .55, 130 * S + 30, 34);
    for (const q of things) { const px = X(q.x); if (px > -200 && px < W + 200) q.k === "whale" ? put(whale, px, Y(8), 210 * U) : put(gull, px, Y(q.y + Math.sin(performance.now() / 300 + q.x) * 8), 90 * U); }
    if (X(0) > -300) put(gun, X(-30), Y(60), 300 * U);
    if (state === "load") { const w = 34 * S + 8, h = 230 * S, bx = X(0) + 150 * S + 16, by = s0 - 40 - h; g.fillStyle = INK; g.fillRect(bx - 6, by - 6, w + 12, h + 12); const q = g.createLinearGradient(0, by + h, 0, by); q.addColorStop(0, "#1fc8b4"); q.addColorStop(.6, "#ffc420"); q.addColorStop(1, "#ff4f3f"); g.fillStyle = "#fff0cd"; g.fillRect(bx, by, w, h); g.fillStyle = q; g.fillRect(bx, by + h * (1 - power), w, h * power); }
    if (state === "idle" || state === "load") put(man, X(66) + (state === "load" ? Math.sin(t * 60) * 2 * power : 0), Y(168), 84 * S, .5); else put(man, X(x), Y(y + 34), Math.max(120 * U, 70), state === "done" ? .2 : turn);
    for (const p of puffs) { g.globalAlpha = 1 - p.t / .8; g.fillStyle = p.c || "#fff"; g.beginPath(); g.arc(X(p.x), Y(p.y) - p.t * 50, p.r * S * (1 + p.t), 0, 7); g.fill(); } g.globalAlpha = 1;
    waves(s0 + 26, "#1f7fd6", 1, 150 * S + 30, 40); waves(s0 + 74, "#1560b4", 1.25, 180 * S + 30, 46);
    g.textAlign = "center"; g.lineJoin = "round"; for (const w of words) { g.font = `${64 * S}px Buccaneer`; g.lineWidth = 14; g.strokeStyle = INK; const wy = Math.max(H * .42, Math.min(s0 - 60, Y(y) - 90 * S)) - w.t * 40; g.strokeText(w.s, X(x) + 60, wy); g.fillStyle = w.c; g.fillText(w.s, X(x) + 60, wy); }
  }
  let running = false;
  function tick(now) { const dt = Math.min(.033, (now - last) / 1000 || 0); last = now; move(dt); draw(); if (on && (!calm || state === "load" || state === "fly")) requestAnimationFrame(tick); else running = false; }
  function wake() { if (!running && on) { running = true; last = performance.now(); requestAnimationFrame(tick); } }
  start(); new ResizeObserver(size).observe(cv); man.onload = gun.onload = whale.onload = gull.onload = () => draw();
  new IntersectionObserver(l => { on = l[0].isIntersecting; wake(); }).observe(cv);
}
