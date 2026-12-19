/* Audio: usa el mp3 de config.musica; si no hay (o falla), genera música ambiental + cajita musical con WebAudio. */
(function () {
  "use strict";
  let ctx = null, master = null, eco = null, modo = "nada", audioEl = null, programador = null, silenciado = false, pausado = false;
  const NOTA = n => 440 * Math.pow(2, (n - 69) / 12);
  const M = { C3: 48, D3: 50, E3: 52, F3: 53, G3: 55, A3: 57, B3: 59, C4: 60, D4: 62, E4: 64, F4: 65, G4: 67, A4: 69, B4: 71, C5: 72, D5: 74, E5: 76, F5: 77, G5: 79, A5: 81, B5: 83, C6: 84, E6: 88 };

  function crearContexto() {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    ctx = new AC();
    master = ctx.createGain(); master.gain.value = 0; master.connect(ctx.destination);
    // eco suave tipo reverberación
    eco = ctx.createDelay(1.5); eco.delayTime.value = .33;
    const fb = ctx.createGain(); fb.gain.value = .38;
    const filtro = ctx.createBiquadFilter(); filtro.type = "lowpass"; filtro.frequency.value = 2600;
    const mezclaEco = ctx.createGain(); mezclaEco.gain.value = .35;
    eco.connect(filtro); filtro.connect(fb); fb.connect(eco); filtro.connect(mezclaEco); mezclaEco.connect(master);
    return true;
  }

  // Campanita de cajita musical
  function campana(t, midi, vol = .16, dur = 2.4) {
    const f0 = NOTA(midi);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .005); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    [[1, 1], [2.01, .35], [3.98, .12], [5.4, .05]].forEach(([m, a]) => {
      const o = ctx.createOscillator(); o.type = "sine"; o.frequency.value = f0 * m;
      const ga = ctx.createGain(); ga.gain.value = a;
      o.connect(ga); ga.connect(g); o.start(t); o.stop(t + dur + .05);
    });
    g.connect(master); g.connect(eco);
  }
  // Colchón de acordes
  function pad(t, notas, dur) {
    notas.forEach(n => {
      [-4, 4].forEach(det => {
        const o = ctx.createOscillator(); o.type = "triangle"; o.frequency.value = NOTA(n); o.detune.value = det;
        const lp = ctx.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 900;
        const g = ctx.createGain();
        g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.022, t + dur * .4); g.gain.linearRampToValueAtTime(0, t + dur + .8);
        o.connect(lp); lp.connect(g); g.connect(master); g.connect(eco);
        o.start(t); o.stop(t + dur + 1);
      });
    });
  }

  const ACORDES = [
    [M.C3, M.G3, M.E4, M.B4], [M.A3 - 12, M.E3 + 12, M.C4, M.G4], [M.F3, M.C4, M.A4, M.E5 - 12], [M.G3, M.D4, M.B4, M.F4 + 12],
  ];
  let paso = 0, tSig = 0;
  function programar() {
    if (!ctx || pausado) return;
    while (tSig < ctx.currentTime + 1.2) {
      const dur = 4.2, ac = ACORDES[paso % ACORDES.length];
      pad(tSig, ac, dur);
      // arpegio delicado
      const arp = [ac[1] + 12, ac[2] + 12, ac[3] + 12, ac[2] + 24, ac[3], ac[2] + 12];
      for (let i = 0; i < 6; i++) if (Math.random() < .72) campana(tSig + i * .7 + Math.random() * .04, arp[i], .05 + Math.random() * .03, 2.8);
      tSig += dur; paso++;
    }
  }

  const Sonido = {
    iniciar(urlMusica) {
      if (!ctx) crearContexto();
      if (ctx && ctx.state === "suspended") ctx.resume();
      if (ctx && urlMusica) { master.gain.value = silenciado ? 0 : .9; }
      if (urlMusica) {
        audioEl = new Audio(); audioEl.src = urlMusica; audioEl.loop = true; audioEl.volume = 0; audioEl.preload = "auto";
        const p = audioEl.play();
        modo = "mp3";
        const subir = () => { let v = 0; const iv = setInterval(() => { v = Math.min(.85, v + .03); if (!silenciado) audioEl.volume = v; if (v >= .85) clearInterval(iv); }, 120); };
        if (p && p.then) p.then(subir).catch(() => { console.warn("No se pudo reproducir", urlMusica, "— uso música generada"); audioEl = null; Sonido.iniciar(""); });
        else subir();
        audioEl.addEventListener("error", () => { if (modo === "mp3") { console.warn("Música no encontrada:", urlMusica); audioEl = null; Sonido.iniciar(""); } });
        return;
      }
      if (!ctx) return;
      modo = "synth";
      if (ctx.state === "suspended") ctx.resume();
      master.gain.cancelScheduledValues(ctx.currentTime);
      master.gain.setValueAtTime(0, ctx.currentTime);
      master.gain.linearRampToValueAtTime(silenciado ? 0 : .9, ctx.currentTime + 3);
      tSig = ctx.currentTime + .1; paso = 0;
      clearInterval(programador); programador = setInterval(programar, 300); programar();
    },
    /** "Feliz cumpleaños" en cajita musical (solo en modo generado) */
    cumpleanos() {
      if (modo !== "synth" || !ctx) return;
      const b = 60 / 92, t0 = Math.max(ctx.currentTime + .2, tSig - .1);
      const mel = [["G4", .75], ["G4", .25], ["A4", 1], ["G4", 1], ["C5", 1], ["B4", 2],
        ["G4", .75], ["G4", .25], ["A4", 1], ["G4", 1], ["D5", 1], ["C5", 2],
        ["G4", .75], ["G4", .25], ["G5", 1], ["E5", 1], ["C5", 1], ["B4", 1], ["A4", 2],
        ["F5", .75], ["F5", .25], ["E5", 1], ["C5", 1], ["D5", 1], ["C5", 3]];
      const bajos = [[0, "C3"], [3, "G3"], [6, "G3"], [9, "C3"], [12, "C3"], [15, "F3"], [18, "F3"], [21, "C3"], [22, "G3"], [24, "C3"]];
      // pausa el ambiente durante la canción
      clearInterval(programador);
      let t = t0;
      mel.forEach(([n, d]) => { campana(t, M[n] + 12, .2, 2.6); t += d * b; });
      bajos.forEach(([beat, n]) => campana(t0 + beat * b, M[n] + 12, .09, 3.5));
      tSig = t + 1.5; paso = 0;
      setTimeout(() => { if (modo === "synth") { clearInterval(programador); programador = setInterval(programar, 300); } }, (t - ctx.currentTime) * 1000);
    },
    /** campanita al tocar / poner un pétalo */
    nota(i = 0, vol = .14) {
      if (!ctx || pausado) return;
      const esc = [M.C5, M.D5, M.E5, M.G5, M.A5, M.C6, M.E6];
      campana(ctx.currentTime + .01, esc[((i % esc.length) + esc.length) % esc.length], vol, 2.2);
    },
    arpegio() { if (!ctx) return; [M.C5, M.E5, M.G5, M.C6, M.E6].forEach((n, i) => campana(ctx.currentTime + i * .09, n, .12, 2.5)); },
    soplo() {
      if (!ctx) return;
      const len = ctx.sampleRate * .5, buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2);
      const src = ctx.createBufferSource(); src.buffer = buf;
      const f = ctx.createBiquadFilter(); f.type = "bandpass"; f.frequency.value = 900; f.Q.value = .7;
      const g = ctx.createGain(); g.gain.value = .25;
      src.connect(f); f.connect(g); g.connect(master); src.start();
    },
    pausar() { pausado = true; if (audioEl) audioEl.pause(); if (ctx) ctx.suspend(); },
    reanudar() { pausado = false; if (audioEl) audioEl.play().catch(() => {}); if (ctx) { ctx.resume(); tSig = Math.max(tSig, ctx.currentTime + .1); } },
    silenciar(s) {
      silenciado = s;
      if (audioEl) audioEl.volume = s ? 0 : .85;
      if (ctx) master.gain.setTargetAtTime(s ? 0 : .9, ctx.currentTime, .15);
    },
    reiniciar() { if (audioEl) { audioEl.currentTime = 0; } },
    get silenciado() { return silenciado; },
  };
  window.Sonido = Sonido;
})();
