/* Flores procedurales en SVG + utilidades de color.
   Cada flor devuelve sus partes para poder animarlas (tallo, hojas, capas de pétalos, centro). */
(function () {
  "use strict";
  const NS = "http://www.w3.org/2000/svg";
  let uid = 0;

  /* ---------------- Color ---------------- */
  const NOMBRES = {
    rosado: "#ff7eb3", rosa: "#ff7eb3", "rosa pastel": "#ffb3cf", palo: "#e8a0b4", "palo de rosa": "#d8919f",
    fucsia: "#ff2e93", magenta: "#e0218a", rojo: "#e8283c", vinotinto: "#8e1b3a", vino: "#8e1b3a", granate: "#8e1b3a",
    morado: "#9b5de5", violeta: "#8b5cf6", purpura: "#9b5de5", "púrpura": "#9b5de5", lila: "#c8a2f0", lavanda: "#b9a3f5",
    azul: "#3b82f6", "azul rey": "#2747d8", "azul oscuro": "#1e3a8a", marino: "#1e3a8a", "azul marino": "#1e3a8a",
    celeste: "#7cc6fe", "azul cielo": "#7cc6fe", turquesa: "#1fc8b8", aguamarina: "#5ee0c8", menta: "#7ee8b5",
    verde: "#2fbf71", "verde oliva": "#7a8f3b", esmeralda: "#13a36e", amarillo: "#ffd23f", dorado: "#e3b448", oro: "#e3b448",
    naranja: "#ff8a3d", anaranjado: "#ff8a3d", coral: "#ff6f61", durazno: "#ffb38a", melocoton: "#ffb38a", salmon: "#ff8c7a",
    negro: "#111114", blanco: "#ffffff", gris: "#9ca3af", plateado: "#c9ccd6", plata: "#c9ccd6", beige: "#e8d5b5",
    cafe: "#8b5a3c", "café": "#8b5a3c", marron: "#8b5a3c", "marrón": "#8b5a3c",
  };
  function quitarTildes(s) { return s.normalize("NFD").replace(/[̀-ͯ]/g, ""); }
  function aHex(c) {
    if (!c) return "#9b5de5";
    const s = String(c).trim().toLowerCase();
    if (/^#?[0-9a-f]{6}$/.test(s)) return s[0] === "#" ? s : "#" + s;
    if (/^#?[0-9a-f]{3}$/.test(s)) { const t = s.replace("#", ""); return "#" + t.split("").map(x => x + x).join(""); }
    return NOMBRES[s] || NOMBRES[quitarTildes(s)] || "#9b5de5";
  }
  function hexAHsl(hex) {
    const n = parseInt(hex.slice(1), 16);
    let r = (n >> 16 & 255) / 255, g = (n >> 8 & 255) / 255, b = (n & 255) / 255;
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b);
    let h = 0, s = 0; const l = (mx + mn) / 2;
    if (mx !== mn) {
      const d = mx - mn;
      s = l > .5 ? d / (2 - mx - mn) : d / (mx + mn);
      h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
      h *= 60;
    }
    return { h, s, l };
  }
  const cl = (v, a, b) => Math.max(a, Math.min(b, v));
  const hsl = (h, s, l, a) => a == null
    ? `hsl(${h.toFixed(1)} ${(s * 100).toFixed(1)}% ${(l * 100).toFixed(1)}%)`
    : `hsl(${h.toFixed(1)} ${(s * 100).toFixed(1)}% ${(l * 100).toFixed(1)}% / ${a})`;

  /** Paleta del tema a partir del color favorito */
  function paletaTema(colorFav) {
    const hex = aHex(colorFav);
    let { h, s, l } = hexAHsl(hex);
    if (s < 0.1) {
      // Negro / blanco / gris: tema elegante
      if (l < 0.35) return { hex, h: 42, acento: "#e3b448", suave: "#f6e2b3", fondo0: "#07070a", fondo1: "#17151c", fondo2: "#2a2418", texto: "#fbf6ea" };
      return { hex, h: 230, acento: "#e8e9f3", suave: "#ffffff", fondo0: "#0a0c14", fondo1: "#1a1e2e", fondo2: "#2b3047", texto: "#ffffff" };
    }
    return {
      hex, h,
      acento: hsl(h, cl(s, .55, .95), cl(l, .58, .72)),
      suave: hsl(h, cl(s, .5, .9), .87),
      fondo0: hsl(h, cl(s * .55, .25, .5), .045),
      fondo1: hsl(h, cl(s * .6, .3, .55), .12),
      fondo2: hsl((h + 28) % 360, cl(s * .6, .3, .6), .2),
      texto: hsl(h, .6, .97),
    };
  }

  const NATURAL = {
    rosa: "#e3243f", tulipan: "#ff4f6d", girasol: "#ffc21a", margarita: "#ffffff", lirio: "#ffd2df", orquidea: "#d873e0",
    cerezo: "#ffc4d6", lavanda: "#9b7fe0", peonia: "#ff9fbf", gerbera: "#ff7a3d", hortensia: "#8fa8ff", clavel: "#ff4d6d",
  };
  const ALIAS = {
    rosas: "rosa", "tulipán": "tulipan", tulipanes: "tulipan", girasoles: "girasol", margaritas: "margarita",
    lirios: "lirio", azucena: "lirio", "orquídea": "orquidea", orquideas: "orquidea", sakura: "cerezo", "flor de cerezo": "cerezo",
    "peonía": "peonia", peonias: "peonia", gerberas: "gerbera", hortensias: "hortensia", claveles: "clavel",
    rose: "rosa", tulip: "tulipan", sunflower: "girasol", daisy: "margarita", lily: "lirio", orchid: "orquidea",
    lavender: "lavanda", peony: "peonia", carnation: "clavel", hydrangea: "hortensia", cherry: "cerezo",
  };
  function normalizarFlor(f) {
    const s = quitarTildes(String(f || "rosa").trim().toLowerCase());
    const k = ALIAS[s] || ALIAS[String(f || "").trim().toLowerCase()] || s;
    return NATURAL[k] ? k : "rosa";
  }

  /** Tonos para pétalos: base (oscura), medio, punta (clara) */
  function tonosFlor(hex) {
    const { h, s, l } = hexAHsl(aHex(hex));
    if (l > .9) return { h, base: hsl(h, .25, .8), medio: "#fffdfb", punta: "#ffffff", borde: hsl(h, .2, .7), oscuro: hsl(h, .3, .55) };
    if (l < .14) return { h, base: "#050506", medio: "#26252b", punta: "#4f4c57", borde: "#000", oscuro: "#000" };
    const S = cl(s, .35, 1);
    return {
      h,
      base: hsl(h, S, cl(l * .5, .14, .42)),
      medio: hsl(h, S, cl(l, .3, .75)),
      punta: hsl(h, cl(S * .9, .3, 1), cl(l + .17, .55, .92)),
      borde: hsl(h, S, cl(l * .4, .1, .35)),
      oscuro: hsl(h, S, cl(l * .35, .08, .3)),
    };
  }

  /* ---------------- Formas ---------------- */
  const f = n => +n.toFixed(2);
  const PETALO = {
    redondo: (L, W) => `M0 0C${f(W)} ${f(-L * .15)} ${f(W * 1.15)} ${f(-L * .85)} 0 ${f(-L)}C${f(-W * 1.15)} ${f(-L * .85)} ${f(-W)} ${f(-L * .15)} 0 0Z`,
    punta: (L, W) => `M0 0C${f(W)} ${f(-L * .3)} ${f(W * .6)} ${f(-L * .8)} 0 ${f(-L)}C${f(-W * .6)} ${f(-L * .8)} ${f(-W)} ${f(-L * .3)} 0 0Z`,
    largo: (L, W) => `M0 0C${f(W)} ${f(-L * .22)} ${f(W * .95)} ${f(-L * .68)} ${f(W * .12)} ${f(-L * .97)}Q0 ${f(-L * 1.04)} ${f(-W * .1)} ${f(-L * .97)}C${f(-W * .95)} ${f(-L * .68)} ${f(-W)} ${f(-L * .22)} 0 0Z`,
    muesca: (L, W) => `M0 0C${f(W)} ${f(-L * .25)} ${f(W * 1.05)} ${f(-L * .9)} ${f(W * .35)} ${f(-L)}Q${f(W * .12)} ${f(-L * 1.02)} 0 ${f(-L * .86)}Q${f(-W * .12)} ${f(-L * 1.02)} ${f(-W * .35)} ${f(-L)}C${f(-W * 1.05)} ${f(-L * .9)} ${f(-W)} ${f(-L * .25)} 0 0Z`,
    rizado: (L, W, n = 5, prof = .09) => {
      let d = `M0 0C${f(W * .8)} ${f(-L * .2)} ${f(W * 1.1)} ${f(-L * .45)} ${f(W)} ${f(-L * .7)}`;
      for (let i = 1; i <= n; i++) {
        const a0 = (i - 1) / n * Math.PI, a1 = i / n * Math.PI, am = (a0 + a1) / 2;
        const x1 = W * Math.cos(a1), y1 = -L * .7 - L * .3 * Math.sin(a1);
        const xm = W * 1.12 * Math.cos(am), ym = -L * .7 - L * (.3 + prof * 2) * Math.sin(am) - L * prof;
        d += `Q${f(xm)} ${f(ym)} ${f(x1)} ${f(y1)}`;
      }
      return d + `C${f(-W * 1.1)} ${f(-L * .45)} ${f(-W * .8)} ${f(-L * .2)} 0 0Z`;
    },
    copa: (L, W) => `M0 0C${f(W * 1.15)} ${f(-L * .12)} ${f(W * 1.05)} ${f(-L * .78)} 0 ${f(-L)}C${f(-W * 1.05)} ${f(-L * .78)} ${f(-W * 1.15)} ${f(-L * .12)} 0 0Z`,
  };

  function el(tag, attrs, parent) {
    const e = document.createElementNS(NS, tag);
    for (const k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  }
  function gradRadial(defs, r, stops, cx = 0, cy = 0) {
    const id = "g" + (++uid);
    const g = el("radialGradient", { id, gradientUnits: "userSpaceOnUse", cx, cy, r }, defs);
    stops.forEach(([o, c, a]) => el("stop", { offset: o, "stop-color": c, "stop-opacity": a == null ? 1 : a }, g));
    return `url(#${id})`;
  }
  function gradLineal(defs, x1, y1, x2, y2, stops) {
    const id = "g" + (++uid);
    const g = el("linearGradient", { id, gradientUnits: "userSpaceOnUse", x1, y1, x2, y2 }, defs);
    stops.forEach(([o, c, a]) => el("stop", { offset: o, "stop-color": c, "stop-opacity": a == null ? 1 : a }, g));
    return `url(#${id})`;
  }
  // semilla aleatoria estable (misma flor cada vez)
  function azar(seed) { return () => (seed = (seed * 16807) % 2147483647) / 2147483647; }

  /** Anillo de pétalos: devuelve un <g> con un <path class=petalo> por pétalo */
  function anillo(padre, { n, L, W, forma = "redondo", rot = 0, fill, stroke, sw = 1, jitter = 0, rnd, extra = [], vena }) {
    const g = el("g", {}, padre);
    const petalos = [];
    for (let i = 0; i < n; i++) {
      const a = rot + i * 360 / n + (rnd ? (rnd() - .5) * jitter : 0);
      const k = rnd ? 1 + (rnd() - .5) * .12 : 1;
      const gi = el("g", { transform: `rotate(${f(a)})`, "data-o": "0 0" }, g);
      const p = el("path", { d: PETALO[forma](L * k, W * k, ...extra), fill, class: "petalo" }, gi);
      if (stroke) { p.setAttribute("stroke", stroke); p.setAttribute("stroke-width", sw); p.setAttribute("stroke-opacity", .45); }
      if (vena) el("path", { d: `M0 ${-L * .08}Q${W * .05} ${-L * .5} 0 ${-L * .8}`, stroke: vena, "stroke-width": 1.2, fill: "none", opacity: .35, class: "vena" }, gi);
      petalos.push(gi);
    }
    return petalos;
  }

  /* ---------------- Constructor de flores ---------------- */
  /**
   * crear(tipo, colorHex, { tallo:true }) -> { svg, capas:[[g...]], centro:[el], tallo, hojas:[g], origen:{x,y} }
   * viewBox de cabeza centrado en 0,0 (≈ ±210). Con tallo, se extiende hacia abajo.
   */
  function crear(tipoIn, colorHex, opt = {}) {
    const tipo = normalizarFlor(tipoIn);
    const T = tonosFlor(colorHex || NATURAL[tipo]);
    const conTallo = opt.tallo !== false;
    const svg = el("svg", { viewBox: conTallo ? "-230 -230 460 820" : "-220 -220 440 440", class: "flor flor-" + tipo, "aria-hidden": "true" });
    const defs = el("defs", {}, svg);
    const rnd = azar(tipo.length * 7919 + 13);
    const res = { svg, capas: [], centro: [], hojas: [], tallo: null, tipo, base: { x: 0, y: 0 } };

    // brillo detrás
    const brillo = el("circle", { r: 215, fill: gradRadial(defs, 215, [[0, T.punta, .45], [.45, T.medio, .12], [1, T.medio, 0]]), class: "brillo" }, svg);
    res.brillo = brillo;

    const gTallo = el("g", { class: "tallo-g" }, svg);
    const cabeza = el("g", { class: "cabeza" }, svg);
    res.cabeza = cabeza;
    const vVerde = gradLineal(defs, -40, 0, 40, 0, [[0, "#2d6a3e"], [.5, "#56a86a"], [1, "#2a5e37"]]);
    const hojaFill = gradLineal(defs, 0, 0, 120, -40, [[0, "#2e6b3f"], [1, "#7cc58d"]]);

    const pg = (stops, r) => gradRadial(defs, r, stops);
    const std = r => pg([[0, T.base], [.35, T.medio], [1, T.punta]], r);

    switch (tipo) {
      case "rosa": case "peonia": case "clavel": {
        const rizo = tipo !== "rosa";
        const capas = tipo === "rosa"
          ? [[5, 165, 118, 0], [5, 140, 102, 36], [5, 113, 84, 12], [4, 86, 66, 50], [4, 62, 50, 8], [3, 40, 34, 70]]
          : [[8, 175, 72, 0], [8, 150, 64, 22], [7, 125, 58, 8], [7, 100, 50, 30], [6, 76, 42, 12], [5, 54, 34, 40], [4, 34, 26, 5]];
        capas.forEach(([n, L, W, r0], i) => {
          const oscur = i / capas.length;
          const fill = pg([[0, T.oscuro], [.3, T.base], [.75 - oscur * .2, T.medio], [1, i > 3 ? T.medio : T.punta]], L);
          res.capas.push(anillo(cabeza, {
            n, L, W, rot: r0, fill, stroke: T.borde, sw: 1.2, jitter: 14, rnd,
            forma: rizo ? "rizado" : "redondo", extra: rizo ? [tipo === "clavel" ? 9 : 5, tipo === "clavel" ? .07 : .05] : [],
          }));
        });
        // espiral central
        const c = el("path", { d: "M0 0C10 -8 18 4 8 14C-6 24 -24 8 -18 -10C-10 -30 20 -32 30 -10", fill: "none", stroke: T.oscuro, "stroke-width": 3, "stroke-linecap": "round", opacity: .55 }, cabeza);
        res.centro.push(c);
        break;
      }
      case "margarita": case "gerbera": {
        const L = tipo === "margarita" ? 165 : 158, W = tipo === "margarita" ? 17 : 15;
        res.capas.push(anillo(cabeza, { n: 22, L: L * .93, W, forma: "punta", rot: 8, fill: std(L), stroke: T.borde, sw: .8, rnd, jitter: 4, vena: T.base }));
        res.capas.push(anillo(cabeza, { n: 22, L, W: W * 1.05, forma: "punta", rot: 0, fill: std(L), stroke: T.borde, sw: .8, rnd, jitter: 4, vena: T.base }));
        if (tipo === "gerbera") res.capas.push(anillo(cabeza, { n: 26, L: 72, W: 8, forma: "punta", rot: 4, fill: pg([[0, T.oscuro], [1, T.medio]], 72) }));
        const disco = el("circle", { r: tipo === "gerbera" ? 46 : 42, fill: gradRadial(defs, 46, tipo === "gerbera" ? [[0, "#b8d14a"], [.45, "#6b5a14"], [1, "#2b1d07"]] : [[0, "#ffe680"], [.7, "#f5b50f"], [1, "#c27c00"]]) }, cabeza);
        res.centro.push(disco);
        const puntos = el("g", {}, cabeza);
        for (let i = 0; i < 70; i++) {
          const a = i * 137.508 * Math.PI / 180, r = 4.6 * Math.sqrt(i);
          el("circle", { cx: f(r * Math.cos(a)), cy: f(r * Math.sin(a)), r: 1.8, fill: tipo === "gerbera" ? "#f7e27a" : "#a36400", opacity: .8 }, puntos);
        }
        res.centro.push(puntos);
        break;
      }
      case "girasol": {
        const fillP = pg([[0, "#7a3d00"], [.4, T.base], [.7, T.medio], [1, T.punta]], 175);
        res.capas.push(anillo(cabeza, { n: 24, L: 168, W: 26, forma: "punta", rot: 7.5, fill: fillP, stroke: T.borde, sw: .8, rnd, jitter: 6, vena: T.oscuro }));
        res.capas.push(anillo(cabeza, { n: 24, L: 150, W: 28, forma: "punta", rot: 0, fill: fillP, stroke: T.borde, sw: .8, rnd, jitter: 6, vena: T.oscuro }));
        const disco = el("circle", { r: 82, fill: gradRadial(defs, 82, [[0, "#6b3d12"], [.6, "#3d200a"], [1, "#1c0e04"]]) }, cabeza);
        res.centro.push(disco);
        const semillas = el("g", { class: "semillas" }, cabeza);
        for (let i = 0; i < 230; i++) {
          const a = i * 137.508 * Math.PI / 180, r = 5.2 * Math.sqrt(i);
          el("circle", { cx: f(r * Math.cos(a)), cy: f(r * Math.sin(a)), r: f(1.6 + r / 60), fill: i % 3 ? "#8a5a1f" : "#c58a2e", opacity: .9 }, semillas);
        }
        res.centro.push(semillas);
        break;
      }
      case "cerezo": {
        res.capas.push(anillo(cabeza, { n: 5, L: 160, W: 112, forma: "muesca", rot: 0, fill: pg([[0, T.base], [.3, T.medio], [1, T.punta]], 160), stroke: T.borde, sw: 1, vena: T.base }));
        const est = el("g", {}, cabeza);
        for (let i = 0; i < 18; i++) {
          const a = i * 20 * Math.PI / 180, r = 50 + (i % 3) * 10;
          el("line", { x1: 0, y1: 0, x2: f(r * Math.cos(a)), y2: f(r * Math.sin(a)), stroke: T.oscuro, "stroke-width": 2, opacity: .75 }, est);
          el("circle", { cx: f(r * Math.cos(a)), cy: f(r * Math.sin(a)), r: 4.5, fill: "#ffd35c" }, est);
        }
        res.centro.push(el("circle", { r: 16, fill: T.oscuro }, cabeza), est);
        break;
      }
      case "lirio": {
        const fill = pg([[0, "#f6e27a"], [.25, T.medio], [1, T.punta]], 180);
        res.capas.push(anillo(cabeza, { n: 3, L: 180, W: 56, forma: "largo", rot: 60, fill, stroke: T.borde, sw: 1, vena: T.oscuro }));
        res.capas.push(anillo(cabeza, { n: 3, L: 172, W: 48, forma: "largo", rot: 0, fill, stroke: T.borde, sw: 1, vena: T.oscuro }));
        const manchas = el("g", {}, cabeza);
        for (let i = 0; i < 36; i++) {
          const a = (i * 60 + rnd() * 30) * Math.PI / 180, r = 30 + rnd() * 50;
          el("circle", { cx: f(r * Math.cos(a)), cy: f(r * Math.sin(a)), r: f(1.5 + rnd() * 2), fill: T.oscuro, opacity: .7 }, manchas);
        }
        const est = el("g", {}, cabeza);
        for (let i = 0; i < 6; i++) {
          const a = (i * 60 + 30) * Math.PI / 180, r = 95;
          const x = r * Math.cos(a), y = r * Math.sin(a);
          el("path", { d: `M0 0Q${f(x * .4 + 10)} ${f(y * .4 - 10)} ${f(x)} ${f(y)}`, stroke: "#c9d88a", "stroke-width": 2.5, fill: "none" }, est);
          el("ellipse", { cx: f(x), cy: f(y), rx: 10, ry: 4, transform: `rotate(${i * 60 + 120} ${f(x)} ${f(y)})`, fill: "#b4521f" }, est);
        }
        res.centro.push(manchas, est);
        break;
      }
      case "orquidea": {
        const fill = std(170);
        const g1 = el("g", {}, cabeza), sep = [];
        [0, 125, 235].forEach(a => { const gi = el("g", { transform: `rotate(${a})`, "data-o": "0 0" }, g1); el("path", { d: PETALO.punta(165, 40), fill, stroke: T.borde, "stroke-opacity": .4, class: "petalo" }, gi); sep.push(gi); });
        res.capas.push(sep);
        const g2 = el("g", {}, cabeza), pet = [];
        [62, 298].forEach(a => { const gi = el("g", { transform: `rotate(${a})`, "data-o": "0 0" }, g2); el("path", { d: PETALO.redondo(140, 92), fill, stroke: T.borde, "stroke-opacity": .4, class: "petalo" }, gi); pet.push(gi); });
        res.capas.push(pet);
        const labio = el("g", { transform: "rotate(180)", "data-o": "0 0" }, cabeza);
        el("path", { d: PETALO.rizado(120, 62, 7, .06), fill: pg([[0, "#ffe36b"], [.35, T.oscuro], [1, T.base]], 120), class: "petalo" }, labio);
        for (let i = 0; i < 14; i++) el("circle", { cx: f((rnd() - .5) * 60), cy: f(-30 - rnd() * 60), r: f(1.5 + rnd() * 2.5), fill: T.oscuro, opacity: .8 }, labio);
        res.capas.push([labio]);
        res.centro.push(el("ellipse", { rx: 14, ry: 22, cy: -4, fill: "#fff6ea" }, cabeza));
        break;
      }
      case "hortensia": {
        const flores = [];
        const n = 34;
        for (let i = 0; i < n; i++) {
          const a = i * 137.508 * Math.PI / 180, r = 26 * Math.sqrt(i) * .98;
          const x = r * Math.cos(a), y = r * Math.sin(a);
          const tono = rnd();
          const g = el("g", { transform: `translate(${f(x)} ${f(y)}) rotate(${f(rnd() * 90)})`, "data-o": `${f(x)} ${f(y)}` }, cabeza);
          const fill = tono > .5 ? std(40) : pg([[0, T.base], [.5, T.punta], [1, T.medio]], 40);
          for (let k = 0; k < 4; k++) {
            const gi = el("g", { transform: `rotate(${k * 90})` }, g);
            el("path", { d: PETALO.redondo(34, 24), fill, stroke: T.borde, "stroke-opacity": .35, class: "petalo" }, gi);
          }
          el("circle", { r: 4, fill: T.punta }, g);
          flores.push(g);
        }
        res.capas.push(flores);
        break;
      }
      case "tulipan": {
        res.base = { x: 0, y: 70 };
        const back = pg([[0, T.oscuro], [.55, T.base], [1, T.medio]], 200);
        const front = gradRadial(defs, 230, [[0, T.base], [.5, T.medio], [1, T.punta]], 0, 70);
        const mk = (rot, L, W, fill) => {
          const g = el("g", { transform: `translate(0 70) rotate(${rot})`, "data-o": "0 70" }, cabeza);
          el("path", { d: PETALO.copa(L, W), fill, stroke: T.borde, "stroke-width": 1.2, "stroke-opacity": .5, class: "petalo" }, g);
          el("path", { d: `M0 -10Q4 ${-L * .5} 0 ${-L * .85}`, stroke: T.punta, "stroke-width": 2, fill: "none", opacity: .35 }, g);
          return g;
        };
        res.capas.push([mk(-22, 200, 64, back), mk(22, 200, 64, back)]);
        res.capas.push([mk(-9, 215, 70, front), mk(9, 215, 70, front)]);
        res.capas.push([mk(0, 226, 76, front)]);
        break;
      }
      case "lavanda": {
        res.base = { x: 0, y: 200 };
        const botones = [];
        const tallos = [[-60, -150, -14], [0, -185, 0], [60, -155, 14], [-30, -120, -7], [32, -128, 7]];
        tallos.forEach(([dx, top, inc]) => {
          el("path", { d: `M0 200Q${dx * .3} 40 ${dx} ${top + 160}`, stroke: "#5b8f5f", "stroke-width": 3, fill: "none" }, cabeza);
          for (let i = 0; i < 14; i++) {
            const t = i / 13;
            const y = top + 160 - t * 160, x = dx + inc * t * 0.4;
            for (const s of [-1, 1]) {
              const g = el("g", { transform: `translate(${f(x + s * (7 - t * 3))} ${f(y)}) rotate(${s * 28 + inc})`, "data-o": `${f(x + s * (7 - t * 3))} ${f(y)}` }, cabeza);
              el("ellipse", { rx: f(6.5 - t * 2.5), ry: f(11 - t * 3.5), fill: std(16), stroke: T.borde, "stroke-opacity": .3, class: "petalo" }, g);
              botones.push(g);
            }
          }
        });
        botones.sort((a, b) => parseFloat(b.getAttribute("data-o").split(" ")[1]) - parseFloat(a.getAttribute("data-o").split(" ")[1]));
        res.capas.push(botones);
        res.botonesLavanda = true;
        break;
      }
    }

    // Tallo y hojas
    if (conTallo) {
      const by = res.base.y;
      res.tallo = el("path", { d: `M0 ${by}C8 ${by + 140} -18 ${by + 300} 4 590`, stroke: vVerde, "stroke-width": 11, "stroke-linecap": "round", fill: "none", class: "tallo" }, gTallo);
      const hoja = (y, lado) => {
        const g = el("g", { transform: `translate(${lado * 2} ${y}) scale(${lado} 1)`, "data-o": `${lado * 2} ${y}` }, gTallo);
        el("path", { d: "M0 0C40 -70 110 -80 150 -60C110 -20 60 10 0 0Z", fill: hojaFill }, g);
        el("path", { d: "M0 0C50 -30 100 -50 145 -60", stroke: "#a8e0b4", "stroke-width": 2, fill: "none", opacity: .45 }, g);
        res.hojas.push(g);
      };
      hoja(by + 230, 1); hoja(by + 330, -1);
    }
    return res;
  }

  /** Forma de pétalo para el canvas de partículas que caen */
  function petaloCaida(tipoIn, colorHex) {
    const tipo = normalizarFlor(tipoIn);
    const T = tonosFlor(colorHex || NATURAL[tipo]);
    const formas = {
      rosa: PETALO.redondo(20, 15), peonia: PETALO.rizado(20, 10, 4, .06), clavel: PETALO.rizado(20, 10, 6, .07),
      margarita: PETALO.punta(22, 4), gerbera: PETALO.punta(22, 4), girasol: PETALO.punta(22, 5),
      cerezo: PETALO.muesca(20, 14), lirio: PETALO.largo(24, 8), orquidea: PETALO.redondo(20, 13),
      hortensia: PETALO.redondo(14, 10), tulipan: PETALO.copa(22, 9), lavanda: "M0 0C4 -3 4 -11 0 -14C-4 -11 -4 -3 0 0Z",
    };
    return { d: formas[tipo], colores: [T.medio, T.punta, T.base] };
  }

  window.Flores = { crear, petaloCaida, paletaTema, tonosFlor, normalizarFlor, aHex, NATURAL };
})();
