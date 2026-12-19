/* Guion interactivo por capítulos:
   0 portada → 1 intro (viaje por el espacio) → 2 ella arma la flor con sus fotos → 3 constelación con su nombre
   → 4 pastel: pide un deseo y sopla → 5 final con fuegos, carta y "ver mi flor". */
(function () {
  "use strict";
  const $ = s => document.querySelector(s);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const pausa = s => new Promise(r => setTimeout(r, s * 1000));

  /* ================= Configuración ================= */
  const C = Object.assign({
    nombre: "Leidys", de: "", colorFavorito: "morado", florFavorita: "rosa", petalosConFoto: 6, velas: 5,
    intro: ["Hola ✦"], pedirAyuda: "", textoFlor: "", ayudaFlor: "", florLista: [], constelacion: [], pastel: "", soplar: "", final: "¡Feliz cumpleaños!", carta: [], musica: "",
  }, window.CUMPLE || {});
  const q = new URLSearchParams(location.search);
  if (q.get("color")) C.colorFavorito = q.get("color");
  if (q.get("flor")) C.florFavorita = q.get("flor");
  if (q.get("nombre")) C.nombre = q.get("nombre");
  const N = clamp(parseInt(C.petalosConFoto, 10) || 6, 3, 8);

  const tema = Flores.paletaTema(C.colorFavorito);
  const tipoFlor = Flores.normalizarFlor(C.florFavorita);
  const tonos = Flores.tonosFlor(tema.hex);
  const raiz = document.documentElement.style;
  ["fondo0", "fondo1", "fondo2", "acento", "suave", "texto"].forEach(k => raiz.setProperty("--" + k, tema[k]));
  $('meta[name="theme-color"]').setAttribute("content", tema.fondo0);

  /* ================= Portada ================= */
  $(".portada-nombre").textContent = C.nombre;
  $(".portada-flor").appendChild(Flores.crear(tipoFlor, tema.hex, { tallo: false }).svg);
  gsap.from([".portada-flor", ".portada-para", ".portada-nombre"], { opacity: 0, y: 30, duration: 1.4, stagger: .2, ease: "power3.out" });
  if (Fotos.navegadorInterno()) $("#avisoNavegador").hidden = false;

  Efectos.iniciar({ colores: [tema.acento, tema.suave, tonos.medio], petalo: Flores.petaloCaida(tipoFlor, tema.hex) });
  Efectos.petalos(0);
  const hay3D = Mundo.iniciar({ tema, tonos, tipoFlor, nPetalos: N, nVelas: clamp(parseInt(C.velas, 10) || 5, 1, 9) });
  if (!hay3D) $("#sinWebgl").hidden = false;

  /* ================= Interacción global: paralaje + estela de brillo ================= */
  const p = { x: 0, y: 0, gx: 0, gy: 0, sx: 0, sy: 0 };
  window.addEventListener("pointermove", e => {
    p.x = e.clientX / innerWidth * 2 - 1; p.y = e.clientY / innerHeight * 2 - 1;
    if (e.pointerType === "mouse" || e.buttons) { if (Math.random() < .6) Efectos.rastro(e.clientX, e.clientY); }
  }, { passive: true });
  window.addEventListener("deviceorientation", e => { if (e.gamma == null) return; p.gx = clamp(e.gamma / 30, -1, 1); p.gy = clamp((e.beta - 45) / 30, -1, 1); }, { passive: true });
  (function paralaje() {
    p.sx += (p.x + p.gx - p.sx) * .06; p.sy += (p.y + p.gy - p.sy) * .06;
    raiz.setProperty("--px", p.sx.toFixed(3)); raiz.setProperty("--py", p.sy.toFixed(3));
    requestAnimationFrame(paralaje);
  })();
  $("#mundo").addEventListener("pointerdown", e => {
    if (Mundo.modo === "intro" || Mundo.modo === "cielo" || Mundo.modo === "final" || Mundo.modo === "viaje") {
      Efectos.estallido(e.clientX, e.clientY, 14); Sonido.nota(Math.floor(Math.random() * 7), .07);
    }
  });

  /* ================= Utilidades de texto y UI ================= */
  function partir(el, texto) {
    el.textContent = "";
    const letras = [];
    const palabras = String(texto).split(/\s+/).filter(Boolean);
    palabras.forEach((pal, i) => {
      const w = document.createElement("span"); w.className = "p";
      let limpio = pal;
      if (/\*/.test(pal)) { limpio = pal.replace(/\*/g, ""); w.classList.add("clave"); }
      Array.from(limpio).forEach(ch => { const s = document.createElement("span"); s.className = "c"; s.textContent = ch; w.appendChild(s); letras.push(s); });
      el.appendChild(w);
      if (i < palabras.length - 1) el.appendChild(document.createTextNode(" "));
    });
    return letras;
  }
  function textoPlano(el, texto) { // párrafos: respeta *destacado*
    el.innerHTML = "";
    String(texto).split(/(\*[^*]+\*)/).forEach(t => {
      if (!t) return;
      if (/^\*.*\*$/.test(t)) { const s = document.createElement("span"); s.className = "clave"; s.textContent = t.slice(1, -1); el.appendChild(s); }
      else el.appendChild(document.createTextNode(t));
    });
  }

  let lineaActual = null;
  async function salirLinea() {
    if (!lineaActual) return;
    const l = lineaActual; lineaActual = null;
    await gsap.to(l.querySelectorAll(".c"), { opacity: 0, y: -26, filter: "blur(8px)", duration: .55, stagger: .008, ease: "power2.in" });
    l.remove();
  }
  /** Frase con animación de letras. quedar=true: se queda hasta la siguiente. */
  async function decir(texto, { espera = 2.2, quedar = false, arriba = false } = {}) {
    if (!texto) return;
    await salirLinea();
    $("#capaTexto").classList.toggle("arriba", arriba);
    const l = document.createElement("div"); l.className = "linea";
    $("#texto").appendChild(l);
    const letras = partir(l, texto);
    lineaActual = l;
    await gsap.from(letras, { opacity: 0, y: 50, rotateX: -90, z: -80, filter: "blur(10px)", duration: 1, stagger: .028, ease: "back.out(1.4)" });
    if (!quedar) { await pausa(espera); await salirLinea(); }
  }
  function boton(texto) {
    return new Promise(res => {
      const b = $("#btnAccion"); b.textContent = texto;
      gsap.killTweensOf("#accion");
      gsap.fromTo("#accion", { autoAlpha: 0, y: 20 }, { autoAlpha: 1, y: 0, duration: .7, ease: "back.out(2)" });
      b.onclick = () => { b.onclick = null; Sonido.nota(4); gsap.killTweensOf("#accion"); gsap.to("#accion", { autoAlpha: 0, y: 10, duration: .3 }); res(); };
    });
  }
  function pista(texto) {
    if (!texto) { gsap.to("#pista", { opacity: 0, duration: .4 }); return; }
    $("#pista").textContent = texto; gsap.fromTo("#pista", { opacity: 0 }, { opacity: .85, duration: .8, delay: .4 });
  }
  function capitulo(i) { document.querySelectorAll("#puntos i").forEach((d, k) => d.classList.toggle("on", k <= i)); }
  function mostrarPanel(sel, on) {
    if (on) return gsap.fromTo(sel, { autoAlpha: 0, y: 60, xPercent: -50 }, { autoAlpha: 1, y: 0, xPercent: -50, duration: .9, ease: "expo.out" });
    return gsap.to(sel, { autoAlpha: 0, y: 40, xPercent: -50, duration: .5, ease: "power2.in" });
  }

  /* ================= Inicio ================= */
  $("#btnEmpezar").addEventListener("click", async () => {
    $("#btnEmpezar").disabled = true;
    try { if (window.DeviceOrientationEvent && DeviceOrientationEvent.requestPermission) DeviceOrientationEvent.requestPermission().catch(() => {}); } catch (e) { /* ok */ }
    try { if (document.documentElement.requestFullscreen && !/iPhone|iPad/.test(navigator.userAgent) && matchMedia("(pointer: coarse)").matches) document.documentElement.requestFullscreen({ navigationUI: "hide" }).catch(() => {}); } catch (e) { /* ok */ }
    try { if (navigator.wakeLock) navigator.wakeLock.request("screen").catch(() => {}); } catch (e) { /* ok */ }
    Sonido.iniciar(C.musica);
    gsap.to("#portada", { opacity: 0, duration: 1.4, ease: "power2.inOut", onComplete: () => { $("#portada").style.display = "none"; } });
    $("#puntos").classList.add("visible"); $("#btnSonido").classList.add("visible");
    const saltar = q.get("saltar");
    if (!saltar) { await capIntro(); }
    await capFlor();
    await capCielo();
    await capPastel();
    await capFinal();
  }, { once: true });

  $("#btnSonido").addEventListener("click", () => { const s = !Sonido.silenciado; Sonido.silenciar(s); $("#btnSonido").textContent = s ? "🔇" : "🔊"; });

  /* ================= 1. Intro ================= */
  async function capIntro() {
    capitulo(0);
    Mundo.intro();
    await pausa(1.6);
    for (const linea of C.intro) await decir(linea, { espera: 1.9 });
    await decir(C.pedirAyuda, { quedar: true });
    await boton("Claro, te ayudo ✦");
    await salirLinea();
  }

  /* ================= 2. Armar la flor con sus fotos ================= */
  const fotos = new Array(N).fill(null);   // { canvas, url }
  let cola = Promise.resolve(), ranuraObjetivo = 0, armando = false, alCompletar = null;

  function crearRanuras() {
    const cont = $("#ranuras"); cont.innerHTML = "";
    for (let i = 0; i < N; i++) {
      const r = document.createElement("div"); r.className = "ranura"; r.title = "Pétalo " + (i + 1);
      r.addEventListener("click", () => elegirUna(i));
      cont.appendChild(r);
    }
  }
  function pintarRanura(i, estado) {
    const r = $("#ranuras").children[i]; if (!r) return;
    r.classList.toggle("cargando", estado === "cargando");
    r.classList.toggle("llena", !!fotos[i]);
    r.innerHTML = "";
    if (fotos[i]) { const im = new Image(); im.src = fotos[i].url; r.appendChild(im); }
  }
  function actualizarBotones() {
    const llenas = fotos.filter(Boolean).length;
    const listo = $("#btnListo");
    listo.hidden = llenas < 3;
    listo.textContent = llenas === N ? "¡Lista! Ver cómo florece ✦" : `Así está perfecta ✦ (${llenas}/${N})`;
    listo.className = llenas === N ? "boton" : "boton secundario";
    $("#btnElegir").className = llenas === N ? "boton secundario" : "boton";
    $("#btnElegir").textContent = llenas === N ? "📷 Cambiar alguna" : llenas ? "📷 Elegir más fotos" : "📷 Elegir fotos";
  }
  function elegirUna(i) { if (!armando) return; ranuraObjetivo = i; $("#inputUna").click(); }

  function encolar(file, i) {
    cola = cola.then(async () => {
      if (i == null) { i = fotos.findIndex(f => !f); if (i < 0) return; }
      $("#errorFoto").textContent = "";
      pintarRanura(i, "cargando");
      try {
        const { canvas, blob } = await Fotos.procesar(file);
        const url = blob ? URL.createObjectURL(blob) : canvas.toDataURL("image/jpeg", .85);
        fotos[i] = { canvas, url };
        Fotos.guardar(i, blob);
        pintarRanura(i);
        actualizarBotones();
        const pos = await Mundo.Flor.ponerFoto(i, canvas);
        Efectos.estallido(pos.x, pos.y, 26); Sonido.nota(i);
      } catch (e) {
        pintarRanura(i);
        $("#errorFoto").textContent = e.message || "No pude abrir esa foto, prueba con otra 😊";
      }
    });
    return cola;
  }
  $("#btnElegir").addEventListener("click", () => {
    if (fotos.every(Boolean)) { $("#errorFoto").textContent = ""; pista("Toca el pétalo (o el círculo de arriba) que quieras cambiar"); return; }
    $("#inputVarias").click();
  });
  $("#inputVarias").addEventListener("change", e => {
    const archivos = Array.from(e.target.files || []); e.target.value = "";
    const libres = fotos.filter(f => !f).length;
    if (archivos.length > libres) setTimeout(() => { $("#errorFoto").textContent = `Solo cabían ${libres}, usé las primeras ✦`; }, 50);
    archivos.slice(0, libres).forEach(f => encolar(f));
  });
  $("#inputUna").addEventListener("change", e => {
    const f = (e.target.files || [])[0]; e.target.value = "";
    if (f) encolar(f, ranuraObjetivo);
  });
  $("#btnListo").addEventListener("click", () => { cola.then(() => { if (alCompletar) alCompletar(); }); });

  async function capFlor() {
    capitulo(1);
    crearRanuras(); actualizarBotones();
    textoPlano($("#textoFlor"), C.textoFlor);
    $("#ayudaFlor").textContent = C.ayudaFlor;
    Mundo.alTocarPetalo = i => { if (Mundo.modo === "armar") elegirUna(i); else if (Mundo.modo === "flor") verFoto(i); };
    await Mundo.aFlor(true);
    armando = true;
    mostrarPanel("#panelFotos", true);
    // si ya había elegido fotos antes (recargó la página), se recuperan solas
    Fotos.cargarGuardadas(N).then(guardadas => {
      guardadas.forEach((g, i) => {
        if (!g) return;
        cola = cola.then(async () => {
          if (fotos[i]) return;
          fotos[i] = { canvas: g.canvas, url: URL.createObjectURL(g.blob) };
          pintarRanura(i); actualizarBotones();
          const pos = await Mundo.Flor.ponerFoto(i, g.canvas);
          Efectos.estallido(pos.x, pos.y, 18); Sonido.nota(i);
        });
      });
    });
    await new Promise(res => { alCompletar = res; });
    armando = false;
    await mostrarPanel("#panelFotos", false);
    pista("");
    // completa los pétalos vacíos repitiendo sus fotos
    const llenas = fotos.map((f, i) => f ? i : -1).filter(i => i >= 0);
    const vacias = fotos.map((f, i) => f ? -1 : i).filter(i => i >= 0);
    await Promise.all(vacias.map((i, k) => pausa(k * .25).then(() => { fotos[i] = fotos[llenas[k % llenas.length]]; return Mundo.Flor.ponerFoto(i, fotos[i].canvas); })));
    await Mundo.reencuadrarFlor();
    Mundo.Flor.florecer();
    Sonido.arpegio();
    const c = Mundo.Flor.centroPantalla();
    Efectos.estallido(c.x, c.y, 140);
    setTimeout(() => Efectos.estallido(c.x, c.y, 80), 450);
    Efectos.petalos(18);
    await pausa(1.6);
    await decir(C.florLista[0], { arriba: true, quedar: true });
    pista("👆 " + (C.florLista[1] || "Gírala con el dedo"));
    await pausa(1.5);
    await boton("Seguir ✦");
    pista(""); await salirLinea();
  }

  /* visor al tocar un pétalo */
  function verFoto(i) {
    if (!fotos[i]) return;
    $("#visor img").src = fotos[i].url;
    Sonido.nota(i + 2);
    gsap.fromTo("#visor", { autoAlpha: 0 }, { autoAlpha: 1, duration: .4 });
    gsap.fromTo("#visor img", { scale: .6, rotation: -6 }, { scale: 1, rotation: 0, duration: .7, ease: "back.out(1.7)" });
  }
  $("#visor").addEventListener("click", () => gsap.to("#visor", { autoAlpha: 0, duration: .3 }));

  /* ================= 3. Constelación ================= */
  async function capCielo() {
    capitulo(2);
    Efectos.petalos(0);
    Mundo.Cielo.construirNombre(C.nombre);
    Mundo.Cielo.ponerFotos(fotos.filter(Boolean).map(f => f.canvas));
    await Mundo.aCielo();
    await decir(C.constelacion[0], { arriba: true, espera: 2.2 });
    const dibujo = Mundo.Cielo.dibujar(5.5);
    let k = 0; const iv = setInterval(() => Sonido.nota(k++, .06), 420);
    await decir(C.constelacion[1], { arriba: true, quedar: true });
    await dibujo; clearInterval(iv);
    Sonido.arpegio();
    Mundo.Cielo.mostrarFotos();
    pista("✦ Desliza el dedo para mirar alrededor ✦");
    await pausa(2.5);
    await boton("Seguir ✦");
    pista(""); await salirLinea();
  }

  /* ================= 4. Pastel: pide un deseo y sopla ================= */
  let micro = null;
  async function capPastel() {
    capitulo(3);
    await Mundo.aPastel();
    await decir(C.pastel, { arriba: true, espera: 2.8 });
    await decir(C.soplar, { arriba: true, quedar: true });
    mostrarPanel("#panelVelas", true);
    await new Promise(res => {
      let terminado = false;
      const apagar = i => {
        if (i == null) i = Mundo.Pastel.velas.findIndex(v => v.encendida);
        if (i < 0 || !Mundo.Pastel.apagar(i)) return;
        Sonido.soplo();
        const s = Mundo.Pastel.pantalla(); Efectos.estallido(s.x, s.y, 16, ["#ffd27a", "#ffffff"]);
        if (Mundo.Pastel.quedan() === 0 && !terminado) { terminado = true; pararMicro(); setTimeout(res, 1100); }
      };
      Mundo.alTocarVela = i => apagar(i);
      $("#btnMicro").onclick = async () => {
        try {
          micro = await escucharSoplido(() => apagar());
          $("#btnMicro").textContent = "🌬️ ¡Sopla fuerte!"; $("#btnMicro").disabled = true; $(".medidor").classList.add("on");
        } catch (e) { $("#btnMicro").textContent = "Sin micrófono: toca las velas 🕯️"; $("#btnMicro").disabled = true; }
      };
    });
    mostrarPanel("#panelVelas", false);
    await salirLinea();
  }

  async function escucharSoplido(alSoplar) {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
    const AC = window.AudioContext || window.webkitAudioContext, ac = new AC();
    const an = ac.createAnalyser(); an.fftSize = 1024;
    ac.createMediaStreamSource(stream).connect(an);
    const datos = new Float32Array(an.fftSize);
    let acum = 0, vivo = true, t0 = performance.now();
    (function bucle() {
      if (!vivo) return;
      const t = performance.now(), dt = (t - t0) / 1000; t0 = t;
      an.getFloatTimeDomainData(datos);
      let s = 0; for (let i = 0; i < datos.length; i++) s += datos[i] * datos[i];
      const rms = Math.sqrt(s / datos.length);
      $("#medidor").style.width = Math.min(100, rms * 600) + "%";
      if (rms > .085) acum += dt; else acum = Math.max(0, acum - dt * .6);
      if (acum > .22) { alSoplar(); acum = .05; }
      requestAnimationFrame(bucle);
    })();
    return { parar() { vivo = false; stream.getTracks().forEach(t => t.stop()); ac.close(); } };
  }
  function pararMicro() { if (micro) { micro.parar(); micro = null; } }

  /* ================= 5. Final ================= */
  async function capFinal() {
    capitulo(4);
    await pausa(.6);
    Mundo.alejarPastel();
    Efectos.fuegos(true); Efectos.confeti(innerWidth < 700 ? 130 : 220); Efectos.petalos(26);
    Sonido.cumpleanos();
    const letras = partir($("#feliz"), C.final);
    $("#nombreFinal").textContent = C.nombre;
    $("#cartaCuerpo").innerHTML = "";
    C.carta.forEach(t => { const pp = document.createElement("p"); textoPlano(pp, t); $("#cartaCuerpo").appendChild(pp); });
    $("#firma").textContent = C.de || "";
    gsap.set("#final", { autoAlpha: 1 });
    ajustarNombre($("#nombreFinal"));
    const tl = gsap.timeline();
    tl.from(letras, { opacity: 0, y: 120, rotateX: -90, scale: .4, duration: 1.3, ease: "back.out(2)", stagger: .05 }, .3)
      .fromTo("#nombreFinal", { clipPath: "inset(-30% 100% -30% -10%)", filter: "blur(10px)" }, { clipPath: "inset(-30% -10% -30% -10%)", filter: "blur(0px)", duration: 2.4, ease: "power2.inOut" }, 1.6)
      .call(() => { Efectos.estallido(innerWidth * .3, innerHeight * .35, 70); Efectos.estallido(innerWidth * .7, innerHeight * .35, 70); }, null, 2.4)
      .from("#carta", { opacity: 0, y: 100, duration: 1.4, ease: "expo.out" }, 5.4)
      .from("#cartaCuerpo p", { opacity: 0, y: 20, duration: .9, stagger: .35 }, 5.7)
      .call(() => { const f = $("#final"); gsap.to(f, { scrollTop: $("#carta").offsetTop - innerHeight * .1, duration: 2.6, ease: "power2.inOut" }); }, null, 5.8);
  }
  function ajustarNombre(el) {
    el.style.fontSize = "";
    const sp = document.createElement("span"); sp.textContent = el.textContent; sp.style.whiteSpace = "nowrap";
    el.textContent = ""; el.appendChild(sp);
    const max = innerWidth * .9, w = sp.getBoundingClientRect().width;
    if (w > max) el.style.fontSize = parseFloat(getComputedStyle(el).fontSize) * max / w + "px";
  }

  $("#btnVerFlor").addEventListener("click", async () => {
    gsap.to("#final", { autoAlpha: 0, duration: .6 });
    Efectos.fuegos(false);
    await Mundo.aFlor(false);
    pista("👆 Gírala con el dedo y toca un pétalo");
    $("#btnVolver").hidden = false; gsap.fromTo("#btnVolver", { opacity: 0 }, { opacity: 1, duration: .6 });
  });
  $("#btnVolver").addEventListener("click", async () => {
    $("#btnVolver").hidden = true; pista("");
    await Mundo.aPastel(); Mundo.alejarPastel();
    Efectos.fuegos(true);
    gsap.to("#final", { autoAlpha: 1, duration: .8 });
  });
  $("#btnOtraVez").addEventListener("click", () => location.reload());

  document.addEventListener("visibilitychange", () => { if (document.hidden) Sonido.pausar(); else Sonido.reanudar(); });

  // ganchos para pruebas
  window.__app = { fotos, encolar, alCompletar: () => alCompletar && alCompletar() };
})();
