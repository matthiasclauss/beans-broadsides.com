"use strict";
// Two pictures of the story come alive: the same layers and the same camera as in the game (shaders/story.gdshader, assets/art/story.json).
// Every layer stands in space as a flat card or as a floor, and the camera glides past. Without WebGL the still picture stays.
const SCENES = {
  fleet: {water: 1, zoom: 1.10, wide: [.53, .665, .10], tall: [.535, .5, 0], down: .004, bob: [0, .12, .35, .6], mist: [1, .72, .5, .28],
    box: [[0, 0, 1, 1], [.12792, .46723, .74761, .36723], [.14171, .10336, .70739, .77059], [.33627, 0, .3918, .98655]],
    plane: [[-1.16466, .15253, 4.52176, 0], [.06302, .02259, -.01269, -99], [.13599, .0621, .05354, -99], [.31841, .77097, .11793, -99]]},
  you: {water: 0, zoom: 1.09, wide: [.55, .70, .10], tall: [.55, .5, 0], down: -.004, bob: [0, 0, 0], mist: [0, 0, 0, 0],
    box: [[0, 0, 1, 1], [0, 0, 1, 1], [.32784, .06218, .473, .93697]],
    plane: [[.03932, -.09702, .00422, .05564], [.13901, -.02971, .23069, -99], [.95389, -.33637, .03235, -99]]}
};
const VERT = "attribute vec2 v;varying vec2 u;void main(){u=vec2(v.x,1.-v.y);gl_Position=vec4(v*2.-1.,0.,1.);}";
const FRAG = `precision highp float;
varying vec2 u;uniform sampler2D l0,l1,l2,l3,water,noise;uniform float many,dolly,t,wet;uniform vec4 box[4],plane[4],sway[4],mist;uniform vec2 fit,slide;uniform vec3 eye;
vec2 at(vec4 pl,vec4 sw,vec2 p){
  vec2 way=slide/eye.z-p*dolly,g=pl.yz;float q=pl.x+dot(g,eye.xy);
  vec2 m=p+way*(q-.35),w=m+way*dot(g,m)/(1.-dot(g,way));
  if(q+dot(g,w)<pl.w)w=p+way*(pl.w-.35);
  w+=eye.xy+.5;vec2 r=(w-sw.xy)*vec2(2.1935,1.);float c=cos(sw.z),s=sin(sw.z);
  return sw.xy+vec2(r.x*c-r.y*s,r.x*s+r.y*c)/vec2(2.1935,1.)+vec2(0.,sw.w);}
float n(vec2 p){return texture2D(noise,p).g;}
vec3 hazy(vec3 c,vec2 w,float k){vec2 f=w*vec2(1.7,2.4);float s=n(f*.55+vec2(t*.01,0.))*.6+n(f*1.3+vec2(t*.022,t*.004))*.4;return mix(c,mist.rgb,smoothstep(.42,.78,s)*mist.a*k*smoothstep(.15,.75,w.y));}
vec3 over(vec3 c,sampler2D pic,vec4 b,vec2 w){w=(w-b.xy)/b.zw;vec2 e=step(vec2(0.),w)*step(w,vec2(1.));vec4 k=texture2D(pic,w)*e.x*e.y;return c*(1.-k.a)+k.rgb;}
void main(){
  vec2 p=(u-.5)*fit/eye.z,w=at(plane[0],sway[0],p);vec3 c=texture2D(l0,w).rgb;
  if(wet>.5){float near=max(plane[0].x+dot(plane[0].yz,w-.5),0.);vec2 q=vec2((w.x-.5)/(near+.1),1./(near+.1))*.16;
    float s=n(q+vec2(t*.02,t*.031))+n(q*1.7+vec2(-t*.027,t*.018))-1.;
    c*=1.+clamp(s*1.5,-.3,.55)*texture2D(water,w).g*mix(.25,1.,smoothstep(.25,.9,dot(c,vec3(.33))))*smoothstep(0.,.1,near);
    c=hazy(c,w,1.);}
  c=over(c,l1,box[1],at(plane[1],sway[1],p));
  if(wet>.5)c=hazy(c,w+vec2(.37,0.),.45);
  c=over(c,l2,box[2],at(plane[2],sway[2],p));
  if(many>3.5)c=over(c,l3,box[3],at(plane[3],sway[3],p));
  gl_FragColor=vec4(c,1.);}`;

function scene(canvas) {
  const name = canvas.dataset.scene, S = SCENES[name], still = matchMedia("(prefers-reduced-motion:reduce)").matches;
  const gl = canvas.getContext("webgl", {alpha: false, antialias: false, powerPreference: "low-power"});
  if (!gl) return;
  const prog = gl.createProgram();
  for (const [kind, text] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]]) { const s = gl.createShader(kind); gl.shaderSource(s, text); gl.compileShader(s); gl.attachShader(prog, s); }
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;
  gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.bindAttribLocation(prog, 0, "v"); const v = gl.getAttribLocation(prog, "v"); gl.enableVertexAttribArray(v); gl.vertexAttribPointer(v, 2, gl.FLOAT, false, 0, 0);
  const U = k => gl.getUniformLocation(prog, k), four = a => { while (a.length < 4) a = a.concat([a[a.length - 1]]); return a.flat(); };
  const many = S.box.length, names = S.box.map((_, k) => name + k).concat(S.water ? [name + "w"] : [], ["noise"]);
  gl.uniform1f(U("many"), many); gl.uniform1f(U("wet"), S.water); gl.uniform4fv(U("mist"), S.mist); gl.uniform4fv(U("box"), four(S.box)); gl.uniform4fv(U("plane"), four(S.plane));
  const uFit = U("fit"), uEye = U("eye"), uSlide = U("slide"), uDolly = U("dolly"), uT = U("t"), uSway = U("sway");
  let width = 0, height = 0, on = false, lost = false, raf = 0, clock = 0, last = 0, mx = 0, my = 0, sx = 0, sy = 0;
  const load = k => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = "scene/" + k + ".webp"; });
  Promise.all(names.map(load)).then(pics => {
    pics.forEach((pic, i) => {
      const k = names[i], unit = k === "noise" ? 5 : k === name + "w" ? 4 : i, tile = unit === 5;
      gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, pic);
      for (const q of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, q, tile ? gl.REPEAT : gl.CLAMP_TO_EDGE);
      if (tile) gl.generateMipmap(gl.TEXTURE_2D); else gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.uniform1i(U(tile ? "noise" : unit === 4 ? "water" : "l" + i), unit);
    });
    if (!S.water) gl.uniform1i(U("water"), 5);
    if (many < 4) gl.uniform1i(U("l3"), 2);
    new ResizeObserver(size).observe(canvas); size();
    draw(); canvas.classList.add("live");
    if (still) return;
    new IntersectionObserver(l => { on = l[0].isIntersecting; if (on && !raf) { last = 0; raf = requestAnimationFrame(tick); } }).observe(canvas);
    if (matchMedia("(hover:hover)").matches) addEventListener("pointermove", e => { mx = e.clientX / innerWidth - .5; my = e.clientY / innerHeight - .5; }, {passive: true});
  }).catch(() => {});
  canvas.addEventListener("webglcontextlost", () => { lost = true; canvas.classList.remove("live"); });
  function size() {
    const r = canvas.getBoundingClientRect(), k = Math.min(devicePixelRatio || 1, 2, Math.sqrt(2.6e6 / Math.max(r.width * r.height, 1)));
    const w = Math.round(r.width * k), h = Math.round(r.height * k);
    if (w === width && h === height || !w || !h) return;
    canvas.width = width = w; canvas.height = height = h; gl.viewport(0, 0, w, h); draw();
  }
  function draw() {
    if (lost || !width) return;
    const k = width / height / 2.1935, fx = Math.min(k, 1), fy = Math.min(1 / k, 1), z = S.zoom;
    const [from, to, room] = width > height * 1.05 ? S.wide : S.tall;  // where the ship stands in the picture and on the screen
    const spare = Math.max((1 - fx / z) / 2 - .025, 0), way = Math.max(-spare, Math.min(spare, from - .5 - (to - .5) * fx / z));
    const gone = Math.min(Math.max(-canvas.getBoundingClientRect().top / Math.max(canvas.clientHeight, 1), 0), 1);
    gl.uniform2f(uFit, fx, fy); gl.uniform3f(uEye, way, S.down, z);
    gl.uniform2f(uSlide, Math.sin(clock * .16) * .022 + sx * .05, Math.sin(clock * .11) * .003 + sy * .012);
    gl.uniform1f(uDolly, .04 + .035 * Math.sin(clock * .13 - 1.2) + gone * .16); gl.uniform1f(uT, clock);
    const sw = []; for (let i = 0; i < 4; i++) { const b = S.box[Math.min(i, many - 1)], w = S.bob[i] || 0; sw.push(b[0] + b[2] * .5, b[1] + b[3] * .92, w * .011 * Math.sin(clock * .83 + 5 + i * 1.9), w * .0045 * Math.sin(clock * 1.07 + 10 + i)); }
    gl.uniform4fv(uSway, sw); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }
  function tick(now) {
    raf = 0; if (!on || lost) return;
    const d = last ? Math.min((now - last) / 1000, .05) : 0; last = now; clock += d;
    sx += (mx - sx) * Math.min(d * 2.5, 1); sy += (my - sy) * Math.min(d * 2.5, 1);
    draw(); raf = requestAnimationFrame(tick);
  }
}
{ // each scene loads shortly before it comes into view
  const near = new IntersectionObserver(l => { for (const e of l) if (e.isIntersecting) { near.unobserve(e.target); scene(e.target); } }, {rootMargin: "600px"});
  document.querySelectorAll("canvas[data-scene]").forEach(c => near.observe(c));
}
