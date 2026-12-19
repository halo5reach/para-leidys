/* Fotos que sube la cumpleañera: decodificación a prueba de fallos + guardado local.
   Capas de seguridad:
   1. createImageBitmap con orientación EXIF  → 2. <img> clásico  → 3. conversión HEIC (iPhone) con heic2any
   4. Redimensiona a 1280px (evita que el celular se quede sin memoria) y re-codifica a JPG
   5. Guarda en IndexedDB del propio celular: si recarga la página, no tiene que volver a elegirlas
   Las fotos NUNCA salen del dispositivo. */
(function () {
  "use strict";
  const MAX = 1280;

  const conTiempo = (p, ms, msg) => Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error(msg || "tiempo")), ms))]);

  function esHeic(file) { return /hei[cf]/i.test(file.type || "") || /\.(heic|heif)$/i.test(file.name || ""); }

  async function decodificar(blob) {
    // 1) createImageBitmap (rápido, respeta rotación)
    if (window.createImageBitmap) {
      try { return await conTiempo(createImageBitmap(blob, { imageOrientation: "from-image" }), 20000); } catch (e) { /* sigue */ }
      try { return await conTiempo(createImageBitmap(blob), 20000); } catch (e) { /* sigue */ }
    }
    // 2) <img>
    const url = URL.createObjectURL(blob);
    try {
      const img = await conTiempo(new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = url; }), 20000);
      if (!img.naturalWidth) throw new Error("vacía");
      return img;
    } finally { setTimeout(() => URL.revokeObjectURL(url), 2000); }
  }

  let heicCargado = null;
  function cargarHeic2any() {
    if (window.heic2any) return Promise.resolve();
    if (!heicCargado) heicCargado = new Promise((res, rej) => { const s = document.createElement("script"); s.src = "vendor/heic2any.min.js"; s.onload = res; s.onerror = rej; document.head.appendChild(s); });
    return heicCargado;
  }

  function aCanvas(fuente) {
    const w0 = fuente.width || fuente.naturalWidth, h0 = fuente.height || fuente.naturalHeight;
    if (!w0 || !h0) throw new Error("imagen sin tamaño");
    const k = Math.min(1, MAX / Math.max(w0, h0));
    const c = document.createElement("canvas");
    c.width = Math.max(1, Math.round(w0 * k)); c.height = Math.max(1, Math.round(h0 * k));
    const ctx = c.getContext("2d");
    ctx.drawImage(fuente, 0, 0, c.width, c.height);
    if (fuente.close) fuente.close();
    return c;
  }
  function aBlob(canvas) {
    return new Promise(res => {
      if (canvas.toBlob) canvas.toBlob(b => res(b), "image/jpeg", .88);
      else res(null);
    });
  }

  /** Procesa un archivo. Devuelve { canvas, blob } o lanza un Error con mensaje amable. */
  async function procesar(file) {
    let fuente = null;
    try { fuente = await decodificar(file); } catch (e) { /* quizá es HEIC: siguiente capa */ }
    if (!fuente && (esHeic(file) || !file.type)) {
      try {
        await cargarHeic2any();
        const jpg = await conTiempo(window.heic2any({ blob: file, toType: "image/jpeg", quality: .9 }), 45000);
        fuente = await decodificar(Array.isArray(jpg) ? jpg[0] : jpg);
      } catch (e) { /* sin suerte */ }
    }
    if (!fuente) throw new Error("No pude abrir esa foto 😅 Prueba con otra, o con una captura de pantalla de ella.");
    const canvas = aCanvas(fuente);
    const blob = await aBlob(canvas);
    return { canvas, blob };
  }

  /* ---------- guardado local (IndexedDB) ---------- */
  const DB = "sorpresa-cumple", ST = "fotos";
  let dbPromesa = null;
  function abrir() {
    if (dbPromesa) return dbPromesa;
    return (dbPromesa = new Promise((res, rej) => {
      if (!window.indexedDB) return rej(new Error("sin idb"));
      const r = indexedDB.open(DB, 1);
      r.onupgradeneeded = () => r.result.createObjectStore(ST);
      r.onsuccess = () => res(r.result); r.onerror = () => { dbPromesa = null; rej(r.error); };
    }));
  }
  async function guardar(i, blob) {
    if (!blob) return;
    try {
      const db = await abrir();
      await new Promise((res, rej) => { const tx = db.transaction(ST, "readwrite"); tx.objectStore(ST).put(blob, i); tx.oncomplete = res; tx.onerror = () => rej(tx.error); tx.onabort = () => rej(tx.error); });
    } catch (e) { console.warn("No se pudo guardar la foto", i, e); }
  }
  async function cargarGuardadas(n) {
    try {
      const db = await abrir();
      const st = db.transaction(ST, "readonly").objectStore(ST);
      const blobs = await Promise.all(Array.from({ length: n }, (_, i) => new Promise(r => { const q = st.get(i); q.onsuccess = () => r(q.result || null); q.onerror = () => r(null); })));
      const out = [];
      for (let i = 0; i < n; i++) {
        if (!blobs[i]) { out.push(null); continue; }
        try { out.push({ canvas: aCanvas(await decodificar(blobs[i])), blob: blobs[i] }); } catch (e) { out.push(null); }
      }
      return out;
    } catch (e) { return []; }
  }
  async function borrarTodas() { try { const db = await abrir(); db.transaction(ST, "readwrite").objectStore(ST).clear(); } catch (e) { /* ok */ } }

  function navegadorInterno() {
    const ua = navigator.userAgent || "";
    return /Instagram|FBAN|FBAV|FB_IAB|Line\/|TikTok|musical_ly|Snapchat|Twitter/i.test(ua);
  }

  window.Fotos = { procesar, guardar, cargarGuardadas, borrarTodas, navegadorInterno };
})();
