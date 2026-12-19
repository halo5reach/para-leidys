/* Partículas: fondo (bokeh + estrellas) y efectos (pétalos que caen, chispas, confeti, fuegos artificiales). */
(function () {
  "use strict";
  const fondo = document.getElementById("fondo"), fx = document.getElementById("fx");
  const cf = fondo ? fondo.getContext("2d") : null, cx = fx.getContext("2d");
  let W = 0, H = 0, DPR = 1, pausado = false, colores = ["#fff"], petaloPath = null, petaloColores = ["#f9c"];
  const bokeh = [], estrellas = [], petalos = [], chispas = [], confeti = [], cohetes = [];
  let objetivoPetalos = 0, fuegosOn = false, tFuego = 0, sprites = [];
  const R = (a, b) => a + Math.random() * (b - a);

  function medir() {
    DPR = Math.min(window.devicePixelRatio || 1, 1.6);
    W = window.innerWidth; H = window.innerHeight;
    [fondo, fx].filter(Boolean).forEach(c => { c.width = Math.round(W * DPR); c.height = Math.round(H * DPR); });
    if (cf) cf.setTransform(DPR, 0, 0, DPR, 0, 0); cx.setTransform(DPR, 0, 0, DPR, 0, 0);
  }
  function sprite(color) {
    const s = document.createElement("canvas"); s.width = s.height = 128;
    const g = s.getContext("2d"), gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    gr.addColorStop(0, color); gr.addColorStop(.35, color); gr.addColorStop(1, "rgba(0,0,0,0)");
    g.globalAlpha = 1; g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
    return s;
  }
  function colorCSS(c) { // convierte cualquier color CSS a rgb usable en canvas
    const t = document.createElement("canvas").getContext("2d"); t.fillStyle = c; return t.fillStyle;
  }

  function iniciar(opts) {
    colores = opts.colores.map(colorCSS);
    petaloColores = opts.petalo.colores.map(colorCSS);
    petaloPath = new Path2D(opts.petalo.d);
    medir();
    window.addEventListener("resize", medir);
    sprites = colores.map(sprite);
    const nB = W < 700 ? 14 : 24;
    for (let i = 0; i < nB; i++) bokeh.push({ x: R(0, 1), y: R(0, 1), r: R(30, 140), a: R(.05, .16), vx: R(-.008, .008), vy: R(-.012, -.002), s: i % sprites.length, f: R(0, 6) });
    for (let i = 0; i < (W < 700 ? 70 : 140); i++) estrellas.push({ x: R(0, 1), y: R(0, 1), r: R(.4, 1.6), f: R(0, 6), v: R(.5, 2) });
    requestAnimationFrame(bucle);
  }

  function nuevoPetalo(arriba) {
    return { x: R(-.1, 1.1) * W, y: arriba ? R(-H * .3, -20) : R(0, H), vx: R(-.3, .6), vy: R(.6, 1.5), rot: R(0, 6.28), vr: R(-.03, .03), fl: R(0, 6.28), vf: R(.02, .06), s: R(.6, 1.4), c: petaloColores[(Math.random() * petaloColores.length) | 0], o: R(.6, .95), sw: R(0, 6.28) };
  }

  function estallido(x, y, n = 40, cols) {
    const cs = (cols || colores.concat(["#ffffff", "#ffe9a8"])).map(colorCSS);
    for (let i = 0; i < n; i++) {
      const a = R(0, 6.28), v = R(1.5, 7);
      chispas.push({ x, y, px: x, py: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vida: 1, d: R(.012, .025), c: cs[i % cs.length], g: .05, r: R(1, 2.6) });
    }
  }
  function lanzarConfeti(n = 120) {
    const cs = colores.concat(["#ffffff", "#ffd66b", ...petaloColores]);
    for (let i = 0; i < n; i++) {
      const lado = i % 2 ? 1 : -1;
      confeti.push({ x: lado > 0 ? -10 : W + 10, y: H * R(.55, .9), vx: lado * R(4, 13), vy: R(-16, -7), rot: R(0, 6.28), vr: R(-.2, .2), fl: R(0, 6.28), vf: R(.1, .3), w: R(6, 11), h: R(10, 18), c: cs[(Math.random() * cs.length) | 0], vida: 1 });
    }
  }
  function cohete() {
    const x = R(.15, .85) * W;
    cohetes.push({ x, y: H + 10, vx: R(-.6, .6), vy: -R(H * .016, H * .021), py: H, c: colores[(Math.random() * colores.length) | 0] });
  }
  function explotar(k) {
    const n = W < 700 ? 60 : 95, base = [k.c, "#ffffff", colores[(Math.random() * colores.length) | 0]];
    const tipo = Math.random();
    for (let i = 0; i < n; i++) {
      const a = (i / n) * 6.28 + R(-.05, .05);
      let v = R(2, 6.2);
      if (tipo < .3) v = 5.2; // anillo perfecto
      chispas.push({ x: k.x, y: k.y, px: k.x, py: k.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vida: 1, d: R(.009, .016), c: base[i % 3], g: .045, r: R(1.2, 2.4), brilla: Math.random() < .3 });
    }
  }

  let ult = performance.now();
  function bucle(t) {
    requestAnimationFrame(bucle);
    const dt = Math.min(3, (t - ult) / 16.67); ult = t;
    if (pausado) return;

    /* ---- fondo ---- */
    if (cf) {
    cf.clearRect(0, 0, W, H);
    cf.globalCompositeOperation = "lighter";
    for (const b of bokeh) {
      b.x += b.vx * dt * .01; b.y += b.vy * dt * .01; b.f += .01 * dt;
      if (b.y < -.2) { b.y = 1.2; b.x = R(0, 1); }
      if (b.x < -.2) b.x = 1.2; if (b.x > 1.2) b.x = -.2;
      cf.globalAlpha = b.a * (.75 + .25 * Math.sin(b.f));
      const r = b.r * (W < 700 ? .7 : 1);
      cf.drawImage(sprites[b.s], b.x * W - r, b.y * H - r, r * 2, r * 2);
    }
    for (const e of estrellas) {
      e.f += .02 * e.v * dt;
      cf.globalAlpha = .25 + .55 * (.5 + .5 * Math.sin(e.f));
      cf.fillStyle = "#fff"; cf.beginPath(); cf.arc(e.x * W, e.y * H, e.r, 0, 6.28); cf.fill();
    }
    cf.globalAlpha = 1; cf.globalCompositeOperation = "source-over";
    }

    /* ---- efectos ---- */
    cx.clearRect(0, 0, W, H);
    // pétalos
    while (petalos.length < objetivoPetalos) petalos.push(nuevoPetalo(true));
    for (let i = petalos.length - 1; i >= 0; i--) {
      const p = petalos[i];
      p.sw += .02 * dt; p.x += (p.vx + Math.sin(p.sw) * .8) * dt; p.y += p.vy * dt; p.rot += p.vr * dt; p.fl += p.vf * dt;
      if (p.y > H + 40) { if (petalos.length > objetivoPetalos) { petalos.splice(i, 1); continue; } Object.assign(p, nuevoPetalo(true)); }
      cx.save(); cx.translate(p.x, p.y); cx.rotate(p.rot); cx.scale(p.s * Math.cos(p.fl), p.s);
      cx.globalAlpha = p.o; cx.fillStyle = p.c; cx.fill(petaloPath); cx.restore();
    }
    // confeti
    for (let i = confeti.length - 1; i >= 0; i--) {
      const c = confeti[i];
      c.vy += .32 * dt; c.vx *= .985; c.vy = Math.min(c.vy, 3.2); c.x += c.vx * dt; c.y += c.vy * dt; c.rot += c.vr * dt; c.fl += c.vf * dt;
      if (c.y > H + 30) { confeti.splice(i, 1); continue; }
      cx.save(); cx.translate(c.x, c.y); cx.rotate(c.rot); cx.scale(1, Math.cos(c.fl));
      cx.fillStyle = c.c; cx.fillRect(-c.w / 2, -c.h / 2, c.w, c.h); cx.restore();
    }
    // fuegos
    if (fuegosOn) { tFuego -= dt; if (tFuego <= 0) { cohete(); tFuego = R(28, 60); } }
    cx.globalCompositeOperation = "lighter";
    for (let i = cohetes.length - 1; i >= 0; i--) {
      const k = cohetes[i];
      k.py = k.y; k.x += k.vx * dt; k.y += k.vy * dt; k.vy += .16 * dt;
      cx.strokeStyle = k.c; cx.lineWidth = 2; cx.globalAlpha = .9;
      cx.beginPath(); cx.moveTo(k.x, k.y); cx.lineTo(k.x - k.vx * 3, k.y - k.vy * 3); cx.stroke();
      if (k.vy >= -1.2) { explotar(k); cohetes.splice(i, 1); }
    }
    for (let i = chispas.length - 1; i >= 0; i--) {
      const s = chispas[i];
      s.px = s.x; s.py = s.y; s.vx *= .975; s.vy = s.vy * .975 + s.g * dt; s.x += s.vx * dt; s.y += s.vy * dt; s.vida -= s.d * dt;
      if (s.vida <= 0) { chispas.splice(i, 1); continue; }
      cx.globalAlpha = s.vida * (s.brilla ? (.5 + .5 * Math.sin(t * .05 + i)) : 1);
      cx.strokeStyle = s.c; cx.lineWidth = s.r; cx.lineCap = "round";
      cx.beginPath(); cx.moveTo(s.px - s.vx * 1.5, s.py - s.vy * 1.5); cx.lineTo(s.x, s.y); cx.stroke();
    }
    cx.globalAlpha = 1; cx.globalCompositeOperation = "source-over";
  }

  function rastro(x, y) {
    if (chispas.length > 400) return;
    for (let i = 0; i < 2; i++) {
      const a = R(0, 6.28), v = R(.2, 1.2);
      chispas.push({ x, y, px: x, py: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - .3, vida: 1, d: R(.025, .045), c: colores[(Math.random() * colores.length) | 0], g: .01, r: R(1, 2.2), brilla: true });
    }
  }
  window.Efectos = {
    iniciar, rastro,
    petalos(n) { objetivoPetalos = W < 700 ? Math.round(n * .65) : n; },
    fuegos(on) { if (on && !fuegosOn) tFuego = 0; fuegosOn = on; },
    estallido, confeti: lanzarConfeti,
    pausar(p) { pausado = p; ult = performance.now(); },
    limpiar() { chispas.length = 0; confeti.length = 0; cohetes.length = 0; },
    get ancho() { return W; }, get alto() { return H; },
  };
})();
