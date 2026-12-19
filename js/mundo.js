/* Mundo 3D (Three.js): espacio, viaje de cámara, flor con pétalos-foto, constelación del nombre y pastel con velas. */
(function () {
  "use strict";
  const T = THREE;
  const R = (a, b) => a + Math.random() * (b - a);
  const css2hex = (() => { const c = document.createElement("canvas").getContext("2d"); return s => { c.fillStyle = "#000"; c.fillStyle = s; return c.fillStyle; }; })();
  const col = s => new T.Color(css2hex(s));

  let renderer, scene, camera, reloj, canvas;
  let opts, tonos, tema;
  const objetivo = new T.Vector3(), camBase = new T.Vector3();
  const puntero = { x: 0, y: 0, sx: 0, sy: 0 };   // -1..1 suavizado
  const giro = { x: 0, y: 0 };                     // giroscopio
  let modo = "libre", warp = 0, tiempo = 0;
  const actualizables = [];
  const LUGARES = {};

  /* ================= Inicio ================= */
  function iniciar(o) {
    opts = o; tema = o.tema; tonos = o.tonos;
    canvas = document.getElementById("mundo");
    try {
      renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: "high-performance" });
    } catch (e) { return false; }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
    renderer.setSize(window.innerWidth, window.innerHeight, false);
    renderer.outputColorSpace = T.SRGBColorSpace;
    renderer.setClearColor(col(tema.fondo0), 1);

    scene = new T.Scene();
    scene.fog = new T.FogExp2(col(tema.fondo0).getHex(), 0.0045);
    camera = new T.PerspectiveCamera(50, window.innerWidth / window.innerHeight, 0.1, 2000);
    reloj = new T.Clock();

    scene.add(new T.AmbientLight(0xffffff, 0.55));
    const sol = new T.DirectionalLight(0xffffff, 1.3); sol.position.set(5, 10, 12); scene.add(sol);
    const luzAcento = new T.PointLight(col(tema.acento), 30, 40); luzAcento.position.set(0, 2, 6); scene.add(luzAcento);

    LUGARES.intro = { pos: new T.Vector3(0, 6, 190), mira: new T.Vector3(0, 2, 0) };
    LUGARES.cielo = new T.Vector3(0, 85, -60);
    LUGARES.pastel = new T.Vector3(75, 80, -55);

    crearEstrellas(); crearNebulosa(); crearWarp(); crearPetalosFlotantes();
    Flor.crear(); Cielo.crear(); Pastel.crear();

    camera.position.copy(LUGARES.intro.pos); camBase.copy(LUGARES.intro.pos); objetivo.copy(LUGARES.intro.mira);
    window.addEventListener("resize", alRedimensionar);
    escucharPuntero();
    renderer.setAnimationLoop(bucle);
    return true;
  }

  function alRedimensionar() {
    camera.aspect = window.innerWidth / window.innerHeight; camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight, false);
    if (modo === "flor" || modo === "armar") { const v = vistaFlor(modo === "armar"); camBase.copy(v.pos); objetivo.copy(v.mira); }
  }

  /* distancia para que un objeto de "radio" r quepa en pantalla */
  function distanciaPara(r) {
    const t = Math.tan(T.MathUtils.degToRad(camera.fov / 2));
    return Math.max(r / t, r / (t * camera.aspect)) * 1.08;
  }

  /* ================= Fondo ================= */
  function texturaPunto() {
    const c = document.createElement("canvas"); c.width = c.height = 64;
    const g = c.getContext("2d"), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(.25, "rgba(255,255,255,.75)"); gr.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
    return new T.CanvasTexture(c);
  }
  const TEX_PUNTO = () => (TEX_PUNTO.t = TEX_PUNTO.t || texturaPunto());

  function crearEstrellas() {
    const n = 5000, pos = new Float32Array(n * 3), fase = new Float32Array(n), tam = new Float32Array(n), color = new Float32Array(n * 3);
    const cA = col(tema.suave), cB = new T.Color(0xffffff), cC = col(tema.acento);
    for (let i = 0; i < n; i++) {
      const r = R(180, 700), th = R(0, Math.PI * 2), ph = Math.acos(R(-1, 1));
      pos.set([r * Math.sin(ph) * Math.cos(th), r * Math.cos(ph) * .7 + 40, r * Math.sin(ph) * Math.sin(th)], i * 3);
      fase[i] = R(0, 6.28); tam[i] = R(1.2, 3.6) * (Math.random() < .05 ? 2.2 : 1);
      const c = Math.random() < .6 ? cB : Math.random() < .5 ? cA : cC; color.set([c.r, c.g, c.b], i * 3);
    }
    const geo = new T.BufferGeometry();
    geo.setAttribute("position", new T.BufferAttribute(pos, 3));
    geo.setAttribute("fase", new T.BufferAttribute(fase, 1));
    geo.setAttribute("tam", new T.BufferAttribute(tam, 1));
    geo.setAttribute("color", new T.BufferAttribute(color, 3));
    const mat = new T.ShaderMaterial({
      uniforms: { uT: { value: 0 }, uPR: { value: renderer.getPixelRatio() } },
      vertexShader: `attribute float fase; attribute float tam; attribute vec3 color; uniform float uT; uniform float uPR; varying float vA; varying vec3 vC;
        void main(){ vec4 mv = modelViewMatrix*vec4(position,1.); vA = .45+.55*sin(uT*1.7+fase); vC=color; gl_PointSize = tam*uPR*(1.+.25*vA); gl_Position = projectionMatrix*mv; }`,
      fragmentShader: `varying float vA; varying vec3 vC; void main(){ float d=length(gl_PointCoord-.5); float a=smoothstep(.5,0.,d); gl_FragColor=vec4(vC, a*vA); }`,
      transparent: true, depthWrite: false, blending: T.AdditiveBlending, fog: false,
    });
    const pts = new T.Points(geo, mat); pts.frustumCulled = false; scene.add(pts);
    actualizables.push(() => { mat.uniforms.uT.value = tiempo; });
  }

  function crearNebulosa() {
    const mk = (color, a) => {
      const c = document.createElement("canvas"); c.width = c.height = 256;
      const g = c.getContext("2d"), gr = g.createRadialGradient(128, 128, 0, 128, 128, 128);
      gr.addColorStop(0, color); gr.addColorStop(1, "rgba(0,0,0,0)");
      g.globalAlpha = a; g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
      return new T.CanvasTexture(c);
    };
    const colores = [css2hex(tema.acento), css2hex(tema.fondo2), css2hex(tema.suave)];
    for (let i = 0; i < 14; i++) {
      const s = new T.Sprite(new T.SpriteMaterial({ map: mk(colores[i % 3], i % 3 === 2 ? .25 : .55), transparent: true, depthWrite: false, blending: T.AdditiveBlending, opacity: .55, fog: false }));
      const th = R(0, Math.PI * 2), r = R(220, 380);
      s.position.set(Math.cos(th) * r, R(-60, 160), Math.sin(th) * r);
      s.scale.setScalar(R(160, 320));
      scene.add(s);
    }
  }

  /* Estelas de velocidad (hiperespacio) */
  let warpLineas;
  function crearWarp() {
    const n = 700, pos = new Float32Array(n * 6), datos = [];
    for (let i = 0; i < n; i++) { const a = R(0, 6.28), r = R(2.5, 30); datos.push({ x: Math.cos(a) * r, y: Math.sin(a) * r, z: R(-160, 0) }); }
    const geo = new T.BufferGeometry(); geo.setAttribute("position", new T.BufferAttribute(pos, 3));
    const mat = new T.LineBasicMaterial({ color: col(tema.suave), transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false, fog: false });
    warpLineas = new T.LineSegments(geo, mat); warpLineas.frustumCulled = false;
    camera.add(warpLineas); scene.add(camera);
    actualizables.push(dt => {
      mat.opacity = Math.min(1, warp) * .85;
      warpLineas.visible = warp > .01;
      if (!warpLineas.visible) return;
      const v = 40 + warp * 260;
      for (let i = 0; i < n; i++) {
        const d = datos[i]; d.z += v * dt;
        if (d.z > 0) { d.z = -160; }
        const largo = 1 + warp * 14;
        pos.set([d.x, d.y, d.z, d.x, d.y, d.z - largo], i * 6);
      }
      geo.attributes.position.needsUpdate = true;
    });
  }

  /* Pétalos flotando por todo el espacio */
  function crearPetalosFlotantes() {
    const forma = new T.Shape();
    forma.moveTo(0, 0); forma.bezierCurveTo(.35, .15, .4, .7, 0, 1); forma.bezierCurveTo(-.4, .7, -.35, .15, 0, 0);
    const geo = new T.ShapeGeometry(forma, 8); geo.translate(0, -.5, 0);
    const n = 90;
    const mat = new T.MeshBasicMaterial({ side: T.DoubleSide, transparent: true, opacity: .9, depthWrite: false });
    const im = new T.InstancedMesh(geo, mat, n);
    const cols = [tonos.medio, tonos.punta, tonos.base].map(col);
    const datos = [];
    const m = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), s = new T.Vector3();
    for (let i = 0; i < n; i++) {
      im.setColorAt(i, cols[i % 3]);
      datos.push({ p: new T.Vector3(R(-25, 25), R(-15, 15), R(-30, 10)), v: new T.Vector3(R(-.3, .3), R(-.9, -.3), R(-.2, .2)), r: new T.Vector3(R(0, 6), R(0, 6), R(0, 6)), w: new T.Vector3(R(-1, 1), R(-1.5, 1.5), R(-1, 1)), s: R(.18, .42) });
    }
    im.frustumCulled = false; scene.add(im);
    const centro = new T.Vector3();
    actualizables.push(dt => {
      centro.copy(camera.position);
      for (let i = 0; i < n; i++) {
        const d = datos[i];
        d.p.addScaledVector(d.v, dt); d.p.x += Math.sin(tiempo * .7 + i) * dt * .3;
        d.r.addScaledVector(d.w, dt);
        // envolver alrededor de la cámara
        const rel = d.p;
        if (rel.y < -15) rel.y += 30; if (rel.y > 15) rel.y -= 30;
        if (rel.x < -25) rel.x += 50; if (rel.x > 25) rel.x -= 50;
        e.set(d.r.x, d.r.y, d.r.z); q.setFromEuler(e); s.setScalar(d.s);
        m.compose(new T.Vector3(centro.x + rel.x, centro.y + rel.y, centro.z - 8 + rel.z), q, s);
        im.setMatrixAt(i, m);
      }
      im.instanceMatrix.needsUpdate = true;
    });
  }

  /* ================= Cámara ================= */
  function volarA(pos, mira, dur = 4, conWarp = true) {
    return new Promise(res => {
      const tl = gsap.timeline({ onComplete: res });
      tl.to(camBase, { x: pos.x, y: pos.y, z: pos.z, duration: dur, ease: "power3.inOut" }, 0)
        .to(objetivo, { x: mira.x, y: mira.y, z: mira.z, duration: dur, ease: "power3.inOut" }, 0);
      if (conWarp) {
        const w = { v: warp };
        tl.to(w, { v: 1, duration: dur * .45, ease: "power2.in", onUpdate: () => { warp = w.v; } }, 0)
          .to(w, { v: 0, duration: dur * .55, ease: "power2.out", onUpdate: () => { warp = w.v; } }, dur * .45);
      }
    });
  }

  function escucharPuntero() {
    window.addEventListener("pointermove", e => { puntero.x = e.clientX / window.innerWidth * 2 - 1; puntero.y = e.clientY / window.innerHeight * 2 - 1; }, { passive: true });
    window.addEventListener("deviceorientation", e => {
      if (e.gamma == null) return;
      giro.x = Math.max(-1, Math.min(1, e.gamma / 30));
      giro.y = Math.max(-1, Math.min(1, (e.beta - 45) / 30));
    }, { passive: true });
    // arrastre (girar flor / mirar alrededor) y toques
    let abajo = null, movido = 0, ultimo = null;
    canvas.addEventListener("pointerdown", e => { abajo = { x: e.clientX, y: e.clientY }; ultimo = { x: e.clientX, y: e.clientY }; movido = 0; });
    window.addEventListener("pointermove", e => {
      if (!abajo) return;
      const dx = e.clientX - ultimo.x, dy = e.clientY - ultimo.y; ultimo = { x: e.clientX, y: e.clientY };
      movido += Math.abs(dx) + Math.abs(dy);
      if (modo === "flor" || modo === "armar") Flor.arrastrar(dx, dy);
      if (modo === "cielo" || modo === "final") { mirada.yaw -= dx * .004; mirada.pitch -= dy * .003; mirada.pitch = Math.max(-.5, Math.min(.5, mirada.pitch)); }
    });
    window.addEventListener("pointerup", e => {
      if (!abajo) return;
      if (movido < 12) tocar(e.clientX, e.clientY);
      abajo = null;
    });
  }
  const mirada = { yaw: 0, pitch: 0 };

  const ray = new T.Raycaster(), v2 = new T.Vector2();
  let alTocarPetalo = null, alTocarVela = null;
  function tocar(x, y) {
    v2.set(x / window.innerWidth * 2 - 1, -(y / window.innerHeight) * 2 + 1);
    ray.setFromCamera(v2, camera);
    if ((modo === "flor" || modo === "armar") && alTocarPetalo) {
      const h = ray.intersectObjects(Flor.petalosFoto, false)[0];
      if (h) alTocarPetalo(h.object.userData.i);
    }
    if (modo === "pastel" && alTocarVela) {
      const h = ray.intersectObjects(Pastel.zonas, false)[0];
      if (h) alTocarVela(h.object.userData.i);
      else if (ray.intersectObject(Pastel.grupo, true).length) alTocarVela(null);
    }
  }

  /* ================= Bucle ================= */
  const tmp = new T.Vector3();
  function bucle() {
    const dt = Math.min(.05, reloj.getDelta());
    tiempo += dt;
    puntero.sx += ((puntero.x + giro.x) - puntero.sx) * .05;
    puntero.sy += ((puntero.y + giro.y) - puntero.sy) * .05;
    // paralaje: la escena responde al dedo / al giro del celular
    const fuerza = modo === "intro" ? 2.2 : 0.9;
    camera.position.set(camBase.x + puntero.sx * fuerza, camBase.y - puntero.sy * fuerza * .6, camBase.z);
    tmp.copy(objetivo);
    if (modo === "cielo" || modo === "final") {
      const d = camBase.distanceTo(objetivo);
      tmp.x += Math.sin(mirada.yaw) * d; tmp.y += Math.sin(mirada.pitch) * d * .8;
    } else { mirada.yaw *= .95; mirada.pitch *= .95; }
    camera.lookAt(tmp);
    if (warp > .01) camera.rotation.z += Math.sin(tiempo * 2) * .004 * warp;
    for (const f of actualizables) f(dt);
    renderer.render(scene, camera);
  }

  /* ======================================================================
     FLOR: pétalos con las fotos
     ====================================================================== */
  const FORMAS = { // A,B = perfil del pétalo; muesca; ancho/largo
    redondo: { A: .55, B: .36, n: 0, W: 2.5, L: 3.3 },
    punta: { A: .7, B: .78, n: 0, W: 2.2, L: 3.6 },
    muesca: { A: .6, B: .42, n: .13, W: 2.5, L: 3.3 },
    copa: { A: .38, B: .42, n: 0, W: 2.4, L: 3.5 },
    tulipan: { A: .52, B: .62, n: 0, W: 2.6, L: 3.8 },
  };
  const FORMA_DE = { rosa: "redondo", peonia: "redondo", clavel: "redondo", hortensia: "redondo", orquidea: "redondo", tulipan: "tulipan",
    girasol: "punta", margarita: "punta", gerbera: "punta", lirio: "punta", lavanda: "punta", cerezo: "muesca" };

  const VERT_PETALO = `varying vec2 vUv; varying vec3 vN; varying vec3 vV;
    void main(){ vUv=uv; vec4 mv=modelViewMatrix*vec4(position,1.); vV=-mv.xyz; vN=normalMatrix*normal; gl_Position=projectionMatrix*mv; }`;
  const FRAG_PETALO = `uniform sampler2D uMap; uniform float uTiene, uFant, uT, uAsp, uPAsp, uA, uB, uMuesca, uBrillo, uOp;
    uniform vec3 uC1, uC2, uC3; varying vec2 vUv; varying vec3 vN; varying vec3 vV;
    float semi(float v){ float n=pow(uA/(uA+uB),uA)*pow(uB/(uA+uB),uB); return .5*pow(v,uA)*pow(1.-v,uB)/n; }
    void main(){
      float v=clamp(vUv.y,.001,.999); float x=vUv.x-.5;
      float hw=semi(v);
      float d=hw-abs(x);
      if(uMuesca>0.){ d=min(d, length(vec2(x*1.3,(v-1.02)))-uMuesca); }
      float aa=fwidth(d)*1.5+.0005; float a=smoothstep(0.,aa,d);
      if(a<.02) discard;
      bool interior = !gl_FrontFacing;
      // luz: difusa suave + brillo satinado de pétalo + borde
      vec3 N=normalize(vN); if(interior) N=-N;
      vec3 V=normalize(vV); vec3 L=normalize(vec3(.35,.65,.75));
      float dif=.55+.45*max(dot(N,L),0.);
      float esp=pow(max(dot(N,normalize(L+V)),0.),28.)*.35;
      float fr=pow(1.-abs(dot(N,V)),3.);
      // nervaduras finas a lo largo del pétalo
      float xn=x/max(hw,.02);
      float nerv=.5+.5*sin(xn*26.+sin(v*7.)*.6); nerv=pow(nerv,6.)*(1.-v*.6);
      vec3 g=mix(uC1,uC2,smoothstep(0.,.5,v)); g=mix(g,uC3,smoothstep(.5,1.,v));
      g*=1.-nerv*.12; g+=uC3*smoothstep(.035,0.,d)*.3;            // filo claro en el borde
      g=mix(g*.55, g, smoothstep(0.,.25,v));                       // base más oscura (profundidad)
      vec3 c=g;
      if(interior && uTiene>.5){
        float v0=.28;
        vec2 p=vec2(1.-vUv.x, (vUv.y-v0)/(1.-v0));
        float pa=uPAsp/(1.-v0);
        vec2 s = uAsp>pa ? vec2(pa/uAsp,1.) : vec2(1.,uAsp/pa);
        vec2 t=clamp((p-.5)*s*.94+.5, 0., 1.);
        vec3 ft=texture2D(uMap,t).rgb;
        // ventana de la foto: dentro del pétalo, con un filo de luz fino
        float dv=d-.028; float base=smoothstep(v0-.02, v0+.16, vUv.y);
        float ventana=smoothstep(0.,.02,dv)*base;
        float filo=(smoothstep(-.012,0.,dv)-smoothstep(0.,.012,dv))*base;
        ft=mix(ft, ft*.75+g*.25, smoothstep(.35,0.,dv)*.6);         // viñeta suave hacia el borde
        ft*=1.-nerv*.05;
        c=mix(g, ft, ventana);
        c+=uC3*filo*.9 + vec3(1.)*filo*.35;
        dif=mix(dif, .82+.18*dif, ventana);                          // la foto se ve clara y fiel
      }
      c=c*dif + vec3(1.)*esp + uC3*fr*.3 + uBrillo*.18;
      if(uFant>0.){
        float pul=.5+.5*sin(uT*2.6);
        float borde=1.-smoothstep(0.,.07,d);
        vec3 gc=uC3*(borde*1.6+.12+.1*pul);
        c=mix(c,gc,uFant); a*=mix(1.,borde*.95+.16+.12*pul,uFant);
      }
      gl_FragColor=vec4(c,a*uOp);
    }`;

  function geometriaPetalo(W, L, curva, copa) {
    const g = new T.PlaneGeometry(W, L, 12, 18);
    g.translate(0, L / 2, 0);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i);
      p.setZ(i, curva * Math.pow(y / L, 2) * L * .28 - copa * Math.pow(x / W * 2, 2) * W * .18);
    }
    g.computeVertexNormals();
    return g;
  }
  function materialPetalo(forma, c1, c2, c3, conFoto) {
    return new T.ShaderMaterial({
      uniforms: {
        uMap: { value: null }, uTiene: { value: 0 }, uFant: { value: conFoto ? 1 : 0 }, uT: { value: 0 }, uAsp: { value: 1 }, uPAsp: { value: forma.W / forma.L },
        uA: { value: forma.A }, uB: { value: forma.B }, uMuesca: { value: forma.n }, uBrillo: { value: 0 }, uOp: { value: 1 },
        uC1: { value: col(c1) }, uC2: { value: col(c2) }, uC3: { value: col(c3) },
      },
      vertexShader: VERT_PETALO, fragmentShader: FRAG_PETALO, side: T.DoubleSide, transparent: true, extensions: { derivatives: true },
    });
  }

  const Flor = {
    grupo: null, cabeza: null, giro: null, petalosFoto: [], anillos: [], vel: 0, inclin: 0, abierta: false,
    crear() {
      const tipo = opts.tipoFlor, n = opts.nPetalos;
      const forma = FORMAS[FORMA_DE[tipo] || "redondo"];
      this.forma = forma;
      const esTulipan = tipo === "tulipan";
      // inclinación de los pétalos: armando / abierta (el tulipán es una copa, no se abre plano)
      this.abre = esTulipan ? { armar: .72, abierta: .9, capa: .18 } : { armar: 1.05, abierta: 1.28, capa: 0 };
      const g = this.grupo = new T.Group(); scene.add(g);
      const cabeza = this.cabeza = new T.Group(); g.add(cabeza);
      cabeza.rotation.x = Math.PI / 2 - .32;
      const giro = this.giro = new T.Group(); cabeza.add(giro);

      // Anillo exterior: pétalos con foto
      const geo = esTulipan ? geometriaPetalo(forma.W, forma.L, .55, .9) : geometriaPetalo(forma.W, forma.L, .9, .35);
      for (let i = 0; i < n; i++) {
        const sost = new T.Group(); sost.rotation.y = i / n * Math.PI * 2; giro.add(sost);
        const piv = new T.Group(); piv.position.y = .05; sost.add(piv);
        // tulipán: 3 pétalos por fuera y 3 por dentro, un poco más cerrados
        piv.userData.ajuste = (i % 2) ? -this.abre.capa : 0;
        piv.rotation.x = this.abre.armar + piv.userData.ajuste;
        const m = new T.Mesh(geo, materialPetalo(forma, tonos.base, tonos.medio, tonos.punta, true));
        m.position.z = .15; m.userData.i = i; m.renderOrder = 2;
        piv.add(m); this.petalosFoto.push(m);
        m.userData.piv = piv;
      }
      // Anillos interiores de color
      const capas = esTulipan ? [] : [[n, .5, .95, .32, Math.PI / n], [Math.max(5, n - 1), .36, .7, .2, 0]];
      capas.forEach(([k, esc, abre, cierra, off], ci) => {
        const f2 = Object.assign({}, forma, { W: forma.W * esc, L: forma.L * esc });
        const geo2 = geometriaPetalo(f2.W, f2.L, .6, .6);
        const anillo = [];
        for (let i = 0; i < k; i++) {
          const sost = new T.Group(); sost.rotation.y = off + i / k * Math.PI * 2 + ci * .3; giro.add(sost);
          const piv = new T.Group(); piv.rotation.x = cierra; sost.add(piv);
          const m = new T.Mesh(geo2, materialPetalo(f2, tonos.oscuro, tonos.base, tonos.medio, false));
          m.position.z = .08; m.renderOrder = 1;
          piv.add(m); anillo.push({ piv, abre, cierra });
        }
        this.anillos.push(anillo);
      });
      // Centro según la flor
      const centro = new T.Group(); giro.add(centro); this.centro = centro;
      if (["girasol", "margarita", "gerbera"].includes(tipo)) {
        const rD = tipo === "girasol" ? .95 : .6;
        const disco = new T.Mesh(new T.SphereGeometry(rD, 32, 16), new T.MeshStandardMaterial({ color: tipo === "girasol" ? 0x3d220c : 0xf5b50f, roughness: .9 }));
        disco.scale.y = .35; centro.add(disco);
        const sem = new T.InstancedMesh(new T.SphereGeometry(.035, 6, 4), new T.MeshStandardMaterial({ color: tipo === "girasol" ? 0xb07a2a : 0xffe27a }), 160);
        const mm = new T.Matrix4();
        for (let i = 0; i < 160; i++) { const a = i * 2.39996, r = rD * .95 * Math.sqrt(i / 160); mm.makeTranslation(Math.cos(a) * r, rD * .33 * Math.sqrt(1 - (r / rD) ** 2) + .02, Math.sin(a) * r); sem.setMatrixAt(i, mm); }
        centro.add(sem);
      } else if (["rosa", "peonia", "clavel"].includes(tipo)) {
        const geo3 = geometriaPetalo(forma.W * .3, forma.L * .3, .3, .9);
        for (let i = 0; i < 7; i++) {
          const s = new T.Group(); s.rotation.y = i * 2.2; centro.add(s);
          const p = new T.Group(); p.rotation.x = .12 + i * .02; s.add(p);
          const m = new T.Mesh(geo3, materialPetalo(forma, tonos.oscuro, tonos.base, tonos.medio, false)); m.position.z = .05; p.add(m);
        }
      } else if (esTulipan) {
        // pistilo verde crema con estigma de 3 lóbulos + 6 estambres de anteras oscuras
        const matV = new T.MeshStandardMaterial({ color: 0xd9e6a6, roughness: .6 });
        const pistilo = new T.Mesh(new T.CylinderGeometry(.13, .18, 1.1, 14), matV); pistilo.position.y = .55; centro.add(pistilo);
        for (let k = 0; k < 3; k++) { const l = new T.Mesh(new T.SphereGeometry(.12, 10, 8), matV); const a = k / 3 * Math.PI * 2; l.position.set(Math.cos(a) * .1, 1.13, Math.sin(a) * .1); l.scale.set(1, .7, 1.4); l.rotation.y = -a; centro.add(l); }
        const matF = new T.MeshStandardMaterial({ color: 0xcfd9a0 }), matA = new T.MeshStandardMaterial({ color: 0x2a1630, roughness: .5 });
        for (let k = 0; k < 6; k++) {
          const a = (k + .5) / 6 * Math.PI * 2;
          const fil = new T.Mesh(new T.CylinderGeometry(.025, .04, .7, 6), matF);
          fil.position.set(Math.cos(a) * .32, .35, Math.sin(a) * .32); fil.rotation.set(Math.sin(a) * .25, 0, -Math.cos(a) * .25); centro.add(fil);
          const ant = new T.Mesh(new T.CapsuleGeometry(.06, .32, 4, 8), matA);
          ant.position.set(Math.cos(a) * .42, .78, Math.sin(a) * .42); centro.add(ant);
        }
      } else {
        const matE = new T.MeshStandardMaterial({ color: 0xf3e6a0, emissive: 0x554400 });
        const matP = new T.MeshStandardMaterial({ color: 0xffc94a, emissive: 0x996600 });
        for (let i = 0; i < 9; i++) {
          const a = i / 9 * Math.PI * 2, h = R(.7, 1.1);
          const tallo = new T.Mesh(new T.CylinderGeometry(.018, .025, h, 6), matE);
          tallo.position.set(Math.cos(a) * .18, h / 2, Math.sin(a) * .18); tallo.rotation.set(Math.sin(a) * .35, 0, -Math.cos(a) * .35);
          centro.add(tallo);
          const punta = new T.Mesh(new T.SphereGeometry(.07, 8, 6), matP);
          punta.position.set(Math.cos(a) * (.18 + h * .34), h * .94, Math.sin(a) * (.18 + h * .34)); centro.add(punta);
        }
      }
      const luzCentro = new T.PointLight(col(tonos.punta), 6, 8); luzCentro.position.set(0, 1.2, 0); giro.add(luzCentro); this.luz = luzCentro;
      const halo = new T.Sprite(new T.SpriteMaterial({ map: TEX_PUNTO(), color: col(tonos.punta), transparent: true, opacity: .35, depthWrite: false, blending: T.AdditiveBlending }));
      halo.scale.setScalar(4); halo.position.y = .5; giro.add(halo); this.halo = halo;

      // Tallo y hojas
      const curva = new T.CatmullRomCurve3([new T.Vector3(0, 0, -.2), new T.Vector3(0, -1.2, -1.4), new T.Vector3(.4, -5, -1.8), new T.Vector3(-.2, -10, -1.2), new T.Vector3(.1, -18, -.6)]);
      const verde = new T.MeshStandardMaterial({ color: 0x3f8f55, roughness: .6 });
      g.add(new T.Mesh(new T.TubeGeometry(curva, 60, .13, 10, false), verde));
      const hoja = new T.Shape(); hoja.moveTo(0, 0);
      if (esTulipan) { hoja.bezierCurveTo(1.2, .75, 4, .8, 5.6, .15); hoja.bezierCurveTo(3.8, -.25, 1.2, -.6, 0, 0); } // hoja larga de tulipán
      else { hoja.bezierCurveTo(.9, .5, 2.6, .9, 3.6, 0); hoja.bezierCurveTo(2.6, -.6, 1, -.6, 0, 0); }
      const geoH = new T.ShapeGeometry(hoja, 16);
      const matH = new T.MeshStandardMaterial({ color: 0x56a86a, side: T.DoubleSide, roughness: .7 });
      [[-5, 1, .4], [-7.5, -1, -.3]].forEach(([y, lado, rz]) => {
        const h = new T.Mesh(geoH, matH); const p = curva.getPoint((-y) / 18);
        h.position.copy(p); h.scale.set(lado, 1, 1); h.rotation.set(-.4, lado > 0 ? -.4 : .4, rz + .35 * lado);
        g.add(h);
      });

      actualizables.push(dt => {
        this.petalosFoto.forEach(m => { m.material.uniforms.uT.value = tiempo; });
        if (!this.arrastrando) this.vel *= .96;
        this.giro.rotation.y += (this.abierta ? .12 : .05) * dt + this.vel;
        this.inclin *= .94;
        this.cabeza.rotation.x = Math.PI / 2 - .32 + this.inclin;
        this.grupo.position.y = Math.sin(tiempo * .8) * .12;
        this.halo.material.opacity = .28 + .1 * Math.sin(tiempo * 2);
      });
    },
    arrastrar(dx, dy) { this.vel = dx * .0009; this.giro.rotation.y += dx * .008; this.inclin = Math.max(-.5, Math.min(.5, this.inclin + dy * .004)); },

    /** Pone una foto en un pétalo con animación de vuelo desde la pantalla */
    ponerFoto(i, canvasFoto) {
      return new Promise(res => {
        const m = this.petalosFoto[i];
        const tex = new T.CanvasTexture(canvasFoto);
        tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
        tex.colorSpace = T.SRGBColorSpace;
        // tarjeta voladora
        const asp = canvasFoto.width / canvasFoto.height;
        const tarjeta = new T.Mesh(new T.PlaneGeometry(asp >= 1 ? 1.6 : 1.6 * asp, asp >= 1 ? 1.6 / asp : 1.6), new T.MeshBasicMaterial({ map: tex, transparent: true, side: T.DoubleSide }));
        scene.add(tarjeta);
        const ini = new T.Vector3(0, -.6, -3.2).applyMatrix4(camera.matrixWorld);
        tarjeta.position.copy(ini); tarjeta.quaternion.copy(camera.quaternion);
        const fin = new T.Vector3(0, this.forma.L * .55, .4); m.localToWorld(fin);
        const qFin = new T.Quaternion(); m.getWorldQuaternion(qFin);
        const qIni = tarjeta.quaternion.clone(), k = { t: 0 };
        gsap.fromTo(tarjeta.scale, { x: .2, y: .2 }, { x: 1, y: 1, duration: .35, ease: "back.out(2)" });
        gsap.to(k, {
          t: 1, duration: 1.15, delay: .3, ease: "power2.inOut",
          onUpdate: () => {
            const p = ini.clone().lerp(fin, k.t); p.y += Math.sin(k.t * Math.PI) * 1.2;
            tarjeta.position.copy(p); tarjeta.quaternion.copy(qIni).slerp(qFin, k.t);
            tarjeta.scale.setScalar(1 - k.t * .4); tarjeta.material.opacity = 1 - Math.max(0, (k.t - .75) / .25);
          },
          onComplete: () => {
            scene.remove(tarjeta); tarjeta.geometry.dispose(); tarjeta.material.dispose();
            const u = m.material.uniforms;
            if (u.uMap.value && u.uMap.value !== tex) u.uMap.value.dispose();
            u.uMap.value = tex; u.uTiene.value = 1; u.uAsp.value = asp;
            gsap.to(u.uFant, { value: 0, duration: .6 });
            gsap.fromTo(u.uBrillo, { value: 1.4 }, { value: 0, duration: 1.2 });
            const fin = (this.abierta ? this.abre.abierta : this.abre.armar) + m.userData.piv.userData.ajuste;
            gsap.fromTo(m.userData.piv.rotation, { x: fin - .35 }, { x: fin, duration: 1.2, ease: "elastic.out(1,.4)" });
            res(this.posPantalla(m));
          },
        });
      });
    },
    posPantalla(obj) {
      const v = new T.Vector3(0, this.forma.L * .5, 0); obj.localToWorld(v); v.project(camera);
      return { x: (v.x + 1) / 2 * window.innerWidth, y: (1 - v.y) / 2 * window.innerHeight };
    },
    resaltar(i, on) { const u = this.petalosFoto[i].material.uniforms.uBrillo; gsap.to(u, { value: on ? .6 : 0, duration: .3 }); },
    florecer() {
      this.abierta = true;
      const tl = gsap.timeline();
      this.petalosFoto.forEach((m, i) => tl.to(m.userData.piv.rotation, { x: this.abre.abierta + m.userData.piv.userData.ajuste, duration: 2.2, ease: "elastic.out(1,.5)" }, i * .06));
      this.anillos.forEach((an, ai) => an.forEach((p, i) => tl.to(p.piv.rotation, { x: p.abre, duration: 2.4, ease: "elastic.out(1,.45)" }, .3 + ai * .35 + i * .04)));
      tl.fromTo(this, { vel: .25 }, { vel: 0, duration: 3, ease: "power2.out" }, 0);
      tl.to(this.luz, { intensity: 22, duration: .4, yoyo: true, repeat: 1 }, .2);
      tl.fromTo(this.halo.scale, { x: 4, y: 4 }, { x: 9, y: 9, duration: 1.4, yoyo: true, repeat: 1, ease: "power2.out" }, .2);
      return tl;
    },
    centroPantalla() { const v = new T.Vector3(); this.giro.getWorldPosition(v); v.project(camera); return { x: (v.x + 1) / 2 * window.innerWidth, y: (1 - v.y) / 2 * window.innerHeight }; },
  };

  function vistaFlor(armar) {
    const radio = camera.aspect < 1 ? Flor.forma.L * 1.02 + .3 : Flor.forma.L * 1.25 + .6;
    const d = distanciaPara(radio) * (armar ? 1.12 : 1);
    const t = Math.tan(T.MathUtils.degToRad(camera.fov / 2));
    const bajar = armar ? d * t * (camera.aspect < 1 ? .34 : .18) : d * t * (camera.aspect < 1 ? .08 : 0);
    return { pos: new T.Vector3(0, .6 - bajar, d), mira: new T.Vector3(0, .4 - bajar, 0) };
  }

  /* ======================================================================
     CIELO: constelación con el nombre + fotos flotando
     ====================================================================== */
  const LETRAS = {
    A: [[[0, 0], [2, 6], [4, 0]], [[1, 3], [3, 3]]], B: [[[0, 0], [0, 6], [3, 6], [4, 5], [3, 3], [0, 3]], [[3, 3], [4, 1.5], [3, 0], [0, 0]]],
    C: [[[4, 5], [3, 6], [1, 6], [0, 5], [0, 1], [1, 0], [3, 0], [4, 1]]], D: [[[0, 0], [0, 6], [2.5, 6], [4, 4], [4, 2], [2.5, 0], [0, 0]]],
    E: [[[4, 6], [0, 6], [0, 0], [4, 0]], [[0, 3], [3, 3]]], F: [[[4, 6], [0, 6], [0, 0]], [[0, 3], [3, 3]]],
    G: [[[4, 5], [3, 6], [1, 6], [0, 5], [0, 1], [1, 0], [3, 0], [4, 1], [4, 3], [2, 3]]], H: [[[0, 0], [0, 6]], [[4, 0], [4, 6]], [[0, 3], [4, 3]]],
    I: [[[2, 0], [2, 6]], [[1, 6], [3, 6]], [[1, 0], [3, 0]]], J: [[[1, 6], [4, 6]], [[3, 6], [3, 1], [2, 0], [1, 0], [0, 1]]],
    K: [[[0, 0], [0, 6]], [[4, 6], [0, 2.5]], [[1.3, 3.5], [4, 0]]], L: [[[0, 6], [0, 0], [4, 0]]],
    M: [[[0, 0], [0, 6], [2, 3], [4, 6], [4, 0]]], N: [[[0, 0], [0, 6], [4, 0], [4, 6]]], "Ñ": [[[0, 0], [0, 6], [4, 0], [4, 6]], [[1, 7.2], [3, 7.6]]],
    O: [[[1, 0], [0, 1], [0, 5], [1, 6], [3, 6], [4, 5], [4, 1], [3, 0], [1, 0]]], P: [[[0, 0], [0, 6], [3, 6], [4, 5], [4, 4], [3, 3], [0, 3]]],
    Q: [[[1, 0], [0, 1], [0, 5], [1, 6], [3, 6], [4, 5], [4, 1], [3, 0], [1, 0]], [[2.5, 1.5], [4, -.5]]],
    R: [[[0, 0], [0, 6], [3, 6], [4, 5], [4, 4], [3, 3], [0, 3]], [[2, 3], [4, 0]]],
    S: [[[4, 5], [3, 6], [1, 6], [0, 5], [0, 4], [1, 3], [3, 3], [4, 2], [4, 1], [3, 0], [1, 0], [0, 1]]],
    T: [[[0, 6], [4, 6]], [[2, 6], [2, 0]]], U: [[[0, 6], [0, 1], [1, 0], [3, 0], [4, 1], [4, 6]]], V: [[[0, 6], [2, 0], [4, 6]]],
    W: [[[0, 6], [1, 0], [2, 3], [3, 0], [4, 6]]], X: [[[0, 0], [4, 6]], [[0, 6], [4, 0]]], Y: [[[0, 6], [2, 3], [4, 6]], [[2, 3], [2, 0]]],
    Z: [[[0, 6], [4, 6], [0, 0], [4, 0]]],
  };

  const Cielo = {
    grupo: null, prog: { v: 0 }, fotos: [],
    crear() { this.grupo = new T.Group(); this.grupo.position.copy(LUGARES.cielo); scene.add(this.grupo); },
    construirNombre(nombre) {
      if (this.nombreHecho) return;
      this.nombreHecho = true;
      const texto = nombre.toUpperCase().normalize("NFD").replace(/[̀-̂̄-ͯ]/g, "").replace(/Ñ/g, "Ñ");
      const segs = [], estrellas = [];
      let x = 0;
      for (const ch of texto) {
        if (ch === " ") { x += 3; continue; }
        const L = LETRAS[ch]; if (!L) { x += 3; continue; }
        const vistos = {};
        L.forEach(linea => {
          for (let k = 0; k < linea.length; k++) {
            const [px, py] = linea[k], clave = px + "," + py;
            if (!vistos[clave]) { vistos[clave] = [x + px + R(-.15, .15), py + R(-.15, .15)]; estrellas.push(vistos[clave]); }
            if (k > 0) segs.push([vistos[linea[k - 1][0] + "," + linea[k - 1][1]], vistos[clave]]);
          }
        });
        x += 5.6;
      }
      const ancho = x - 1.6;
      this.anchoNombre = ancho;
      const g = new T.Group(); g.position.set(-ancho / 2, -3, 0); this.nombre = g; this.grupo.add(g);
      // líneas de luz (cintas suaves que se dibujan una a una)
      const texL = (() => { const c = document.createElement("canvas"); c.width = 4; c.height = 64; const x = c.getContext("2d"); const gr = x.createLinearGradient(0, 0, 0, 64); gr.addColorStop(0, "rgba(255,255,255,0)"); gr.addColorStop(.5, "rgba(255,255,255,1)"); gr.addColorStop(1, "rgba(255,255,255,0)"); x.fillStyle = gr; x.fillRect(0, 0, 4, 64); return new T.CanvasTexture(c); })();
      const matL = new T.MeshBasicMaterial({ map: texL, color: col(tema.suave), transparent: true, opacity: .9, blending: T.AdditiveBlending, depthWrite: false, fog: false, side: T.DoubleSide });
      const geoSeg = new T.PlaneGeometry(1, .22); geoSeg.translate(.5, 0, 0);
      const cintas = segs.map(([a, b]) => {
        const m = new T.Mesh(geoSeg, matL);
        const dx = b[0] - a[0], dy = b[1] - a[1];
        m.position.set(a[0], a[1], 0); m.rotation.z = Math.atan2(dy, dx); m.userData.L = Math.hypot(dx, dy);
        m.scale.set(.0001, 1, 1); g.add(m); return m;
      });
      // estrellas con brillo
      const ps = new Float32Array(estrellas.length * 3), ord = new Float32Array(estrellas.length);
      estrellas.forEach((s, i) => { ps.set([s[0], s[1], 0], i * 3); ord[i] = i / estrellas.length; });
      const geoP = new T.BufferGeometry(); geoP.setAttribute("position", new T.BufferAttribute(ps, 3)); geoP.setAttribute("orden", new T.BufferAttribute(ord, 1));
      const mat = new T.ShaderMaterial({
        uniforms: { uP: { value: 0 }, uT: { value: 0 }, uPR: { value: renderer.getPixelRatio() }, uC: { value: col(tema.suave) } },
        vertexShader: `attribute float orden; uniform float uP, uT, uPR; varying float vA;
          void main(){ vec4 mv=modelViewMatrix*vec4(position,1.); float s=smoothstep(orden, orden+.04, uP); vA=s;
          gl_PointSize = (22.+7.*sin(uT*3.+orden*40.)) * uPR * s * (40./-mv.z) * (1.+ (1.-smoothstep(0.,.08,uP-orden))*1.5); gl_Position=projectionMatrix*mv; }`,
        fragmentShader: `uniform vec3 uC; varying float vA; void main(){ vec2 p=gl_PointCoord-.5; float d=length(p);
          float a=smoothstep(.5,.0,d); float cruz=max(0.,1.-abs(p.x)*14.)*max(0.,1.-abs(p.y)*2.)+max(0.,1.-abs(p.y)*14.)*max(0.,1.-abs(p.x)*2.);
          gl_FragColor=vec4(mix(uC,vec3(1.),.6), (a*a+cruz*.6)*vA); }`,
        transparent: true, depthWrite: false, blending: T.AdditiveBlending, fog: false,
      });
      const pts = new T.Points(geoP, mat); pts.frustumCulled = false; g.add(pts);
      actualizables.push(() => {
        mat.uniforms.uT.value = tiempo; mat.uniforms.uP.value = this.prog.v;
        const pr = this.prog.v * segs.length;
        cintas.forEach((m, i) => { const k = Math.max(0, Math.min(1, pr - i)); m.scale.x = Math.max(.0001, k * m.userData.L); });
        g.position.y = -3 + Math.sin(tiempo * .5) * .2;
      });
    },
    ponerFotos(canvases) {
      this.fotos.forEach(f => this.grupo.remove(f)); this.fotos = [];
      const n = Math.max(6, canvases.length);
      for (let i = 0; i < n; i++) {
        const c = canvases[i % canvases.length];
        const pc = document.createElement("canvas"); pc.width = 420; pc.height = 500;
        const g = pc.getContext("2d"); g.fillStyle = "#fbf8f2"; g.fillRect(0, 0, 420, 500);
        const s = Math.max(380 / c.width, 380 / c.height), w = c.width * s, h = c.height * s;
        g.save(); g.beginPath(); g.rect(20, 20, 380, 380); g.clip(); g.drawImage(c, 20 + (380 - w) / 2, 20 + (380 - h) / 2, w, h); g.restore();
        const tex = new T.CanvasTexture(pc); tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 4;
        const m = new T.Mesh(new T.PlaneGeometry(4.2, 5), new T.MeshBasicMaterial({ map: tex, side: T.DoubleSide, transparent: true, opacity: 0, fog: false }));
        // fotos arriba y abajo del nombre (nunca encima de las letras)
        const vertical = camera.aspect < 1, A = (this.anchoNombre || 30);
        const arriba = i % 2 === 0, k = Math.floor(i / 2), filas = Math.ceil(n / 2);
        const fx = filas > 1 ? (k / (filas - 1) - .5) : 0;
        const x = fx * A * (vertical ? .85 : 1.05) + R(-1, 1);
        const y = (arriba ? 1 : -1) * (vertical ? R(9, 13) : R(7, 9)) + (arriba ? 1 : -3);
        m.position.set(x, y, R(-6, 2));
        m.rotation.set(R(-.2, .2), R(-.4, .4), R(-.25, .25));
        m.userData = { base: m.position.clone(), f: R(0, 6) };
        this.grupo.add(m); this.fotos.push(m);
      }
      actualizables.push(() => this.fotos.forEach(m => { m.position.y = m.userData.base.y + Math.sin(tiempo * .6 + m.userData.f) * .4; m.rotation.z += Math.sin(tiempo + m.userData.f) * .0006; }));
    },
    mostrarFotos() { this.fotos.forEach((m, i) => gsap.to(m.material, { opacity: 1, duration: 1.4, delay: i * .15 })); },
    dibujar(dur = 5) { return gsap.to(this.prog, { v: 1.08, duration: dur, ease: "power1.inOut" }); },
  };

  /* ======================================================================
     PASTEL con velas
     ====================================================================== */
  const Pastel = {
    grupo: null, velas: [], zonas: [], humo: [],
    crear() {
      const g = this.grupo = new T.Group(); g.position.copy(LUGARES.pastel); scene.add(g);
      const crema = col(tonos.punta), base = col(tema.suave), acento = col(tema.acento);
      const matBase = new T.MeshStandardMaterial({ color: base, roughness: .55 });
      const matCrema = new T.MeshStandardMaterial({ color: crema, roughness: .35 });
      const matAc = new T.MeshStandardMaterial({ color: acento, roughness: .4 });
      // plato brillante
      const plato = new T.Mesh(new T.CylinderGeometry(4.1, 3.8, .25, 64), new T.MeshStandardMaterial({ color: 0xf4f1ff, roughness: .2, metalness: .3 }));
      plato.position.y = -.12; g.add(plato);
      // pisos
      const p1 = new T.Mesh(new T.CylinderGeometry(3.1, 3.1, 2, 64), matBase); p1.position.y = 1; g.add(p1);
      const p2 = new T.Mesh(new T.CylinderGeometry(2.15, 2.15, 1.6, 64), matBase); p2.position.y = 2.8; g.add(p2);
      // crema arriba y chorreados
      [[3.12, 2, 1], [2.17, 3.6, .8]].forEach(([r, y, k]) => {
        const tapa = new T.Mesh(new T.CylinderGeometry(r + .02, r + .02, .14, 64), matCrema); tapa.position.y = y; g.add(tapa);
        const n = Math.round(r * 9);
        for (let i = 0; i < n; i++) {
          const a = i / n * Math.PI * 2, largo = R(.25, .75) * k;
          const gota = new T.Mesh(new T.CapsuleGeometry(.13, largo, 4, 8), matCrema);
          gota.position.set(Math.cos(a) * (r + .01), y - largo / 2 - .05, Math.sin(a) * (r + .01)); g.add(gota);
        }
        const borde = new T.Mesh(new T.TorusGeometry(r, .12, 10, 64), matAc); borde.rotation.x = Math.PI / 2; borde.position.y = y - (y < 3 ? 2 : 1.6) + .08; g.add(borde);
        for (let i = 0; i < n; i++) { const a = (i + .5) / n * Math.PI * 2; const b = new T.Mesh(new T.SphereGeometry(.16, 10, 8), matCrema); b.position.set(Math.cos(a) * (r - .2), y + .12, Math.sin(a) * (r - .2)); g.add(b); }
      });
      // chispitas de colores
      const chis = new T.InstancedMesh(new T.CapsuleGeometry(.03, .12, 2, 4), new T.MeshStandardMaterial({ color: 0xffffff }), 140);
      const mm = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), cs = [0xffd166, 0xff6fa5, 0x7bdff2, 0xb2f7ef, 0xffffff, acento.getHex()];
      for (let i = 0; i < 140; i++) {
        const a = R(0, 6.28), r = Math.sqrt(Math.random()) * 1.95, top = i < 100;
        const rr = top ? r : 3.0 + R(0, .1);
        e.set(R(0, 3), R(0, 3), R(0, 3)); q.setFromEuler(e);
        mm.compose(new T.Vector3(Math.cos(a) * (top ? r : 2.9), top ? 3.69 : R(.3, 1.5), Math.sin(a) * (top ? r : 2.9)), q, new T.Vector3(1, 1, 1));
        chis.setMatrixAt(i, mm); chis.setColorAt(i, new T.Color(cs[i % cs.length])); void rr;
      }
      g.add(chis);
      // velas
      const n = opts.nVelas;
      const tex = (() => { const c = document.createElement("canvas"); c.width = 32; c.height = 128; const x = c.getContext("2d"); x.fillStyle = "#fff"; x.fillRect(0, 0, 32, 128); x.fillStyle = css2hex(tema.acento); for (let i = -2; i < 10; i++) { x.beginPath(); x.moveTo(0, i * 16); x.lineTo(32, i * 16 + 16); x.lineTo(32, i * 16 + 24); x.lineTo(0, i * 16 + 8); x.fill(); } const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t; })();
      const llamaTex = (() => { const c = document.createElement("canvas"); c.width = 64; c.height = 128; const x = c.getContext("2d"); const gr = x.createRadialGradient(32, 84, 2, 32, 74, 50); gr.addColorStop(0, "rgba(255,255,245,1)"); gr.addColorStop(.3, "rgba(255,225,130,1)"); gr.addColorStop(.65, "rgba(255,150,40,.95)"); gr.addColorStop(1, "rgba(255,90,0,.15)"); x.fillStyle = gr; x.beginPath(); x.moveTo(32, 4); x.bezierCurveTo(52, 50, 60, 80, 32, 124); x.bezierCurveTo(4, 80, 12, 50, 32, 4); x.fill(); return new T.CanvasTexture(c); })();
      for (let i = 0; i < n; i++) {
        const a = i / n * Math.PI * 2 + .3, r = n > 1 ? 1.25 : 0;
        const vela = new T.Mesh(new T.CylinderGeometry(.09, .09, 1.3, 12), new T.MeshStandardMaterial({ map: tex, roughness: .5 }));
        vela.position.set(Math.cos(a) * r, 3.67 + .65, Math.sin(a) * r); g.add(vela);
        const mecha = new T.Mesh(new T.CylinderGeometry(.015, .015, .14, 4), new T.MeshBasicMaterial({ color: 0x222222 }));
        mecha.position.set(vela.position.x, 4.38, vela.position.z); g.add(mecha);
        const llama = new T.Sprite(new T.SpriteMaterial({ map: llamaTex, transparent: true, depthWrite: false }));
        llama.position.set(vela.position.x, 4.68, vela.position.z); llama.scale.set(.42, .8, 1); llama.renderOrder = 5; g.add(llama);
        const brillo = new T.Sprite(new T.SpriteMaterial({ map: TEX_PUNTO(), color: 0xffb347, transparent: true, opacity: .3, depthWrite: false, blending: T.AdditiveBlending }));
        brillo.position.copy(llama.position); brillo.scale.setScalar(1.2); g.add(brillo);
        const zona = new T.Mesh(new T.CylinderGeometry(.6, .6, 2.6, 8), new T.MeshBasicMaterial({ visible: false }));
        zona.position.set(vela.position.x, 4.3, vela.position.z); zona.userData.i = i; g.add(zona); this.zonas.push(zona);
        this.velas.push({ llama, brillo, encendida: true, f: R(0, 6) });
      }
      this.luz = new T.PointLight(0xffaa55, 14, 14); this.luz.position.set(0, 5.4, 0); g.add(this.luz);
      // disco mágico debajo
      const anillo = new T.Mesh(new T.RingGeometry(4.4, 4.6, 96), new T.MeshBasicMaterial({ color: col(tema.acento), transparent: true, opacity: .6, side: T.DoubleSide, blending: T.AdditiveBlending, depthWrite: false }));
      anillo.rotation.x = -Math.PI / 2; anillo.position.y = -.3; g.add(anillo); this.anillo = anillo;

      actualizables.push(dt => {
        this.velas.forEach(v => {
          if (!v.encendida) return;
          const f = 1 + Math.sin(tiempo * 18 + v.f) * .06 + Math.sin(tiempo * 7.3 + v.f) * .05;
          v.llama.scale.set(.42 * (2 - f), .8 * f, 1);
          v.brillo.material.opacity = .25 + .08 * f;
        });
        const vivas = this.velas.filter(v => v.encendida).length;
        this.luz.intensity += ((vivas / Math.max(1, this.velas.length)) * 14 * (1 + Math.sin(tiempo * 12) * .05) - this.luz.intensity) * .1;
        this.anillo.material.opacity = .45 + .2 * Math.sin(tiempo * 1.5);
        g.rotation.y += dt * .08;
        for (let i = this.humo.length - 1; i >= 0; i--) {
          const h = this.humo[i]; h.vida -= dt * .5;
          h.s.position.y += dt * .8; h.s.position.x += Math.sin(tiempo * 3 + i) * dt * .2;
          h.s.scale.setScalar(.3 + (1 - h.vida) * 1.2); h.s.material.opacity = Math.max(0, h.vida * .45);
          if (h.vida <= 0) { g.remove(h.s); this.humo.splice(i, 1); }
        }
      });
    },
    apagar(i) {
      const v = this.velas[i]; if (!v || !v.encendida) return false;
      v.encendida = false;
      gsap.to(v.llama.scale, { x: 0, y: 0, duration: .25, ease: "power2.in" });
      gsap.to(v.brillo.material, { opacity: 0, duration: .4 });
      for (let k = 0; k < 4; k++) {
        const s = new T.Sprite(new T.SpriteMaterial({ map: TEX_PUNTO(), color: 0xcccccc, transparent: true, opacity: .4, depthWrite: false }));
        s.position.copy(v.llama.position); s.position.y += k * .1; this.grupo.add(s);
        this.humo.push({ s, vida: 1 + k * .15 });
      }
      return true;
    },
    quedan() { return this.velas.filter(v => v.encendida).length; },
    pantalla() { const v = this.grupo.position.clone(); v.y += 4.5; v.project(camera); return { x: (v.x + 1) / 2 * window.innerWidth, y: (1 - v.y) / 2 * window.innerHeight }; },
  };

  /* ================= API pública ================= */
  window.Mundo = {
    iniciar,
    set modo(m) { modo = m; }, get modo() { return modo; },
    set alTocarPetalo(f) { alTocarPetalo = f; }, set alTocarVela(f) { alTocarVela = f; },
    Flor, Cielo, Pastel,
    async intro() {
      modo = "intro";
      const w = { v: 1.2 }; warp = 1.2;
      gsap.to(w, { v: 0, duration: 5, ease: "power2.out", onUpdate: () => { warp = w.v; } });
      camBase.set(0, 6, 260);
      await volarA(new T.Vector3(0, 3, 70), new T.Vector3(0, 0, 0), 6, false);
    },
    async aFlor(armar = true) {
      const v = vistaFlor(armar);
      modo = "viaje";
      await volarA(v.pos, v.mira, armar ? 4.5 : 2.2, armar);
      modo = armar ? "armar" : "flor";
    },
    reencuadrarFlor() { modo = "flor"; const v = vistaFlor(false); return volarA(v.pos, v.mira, 1.8, false); },
    async aCielo() {
      modo = "viaje";
      const c = LUGARES.cielo, d = Math.max(30, distanciaPara((Cielo.anchoNombre || 30) / 2 + 4));
      await volarA(new T.Vector3(c.x, c.y, c.z + d), new T.Vector3(c.x, c.y, c.z), 5, true);
      modo = "cielo";
    },
    async aPastel() {
      modo = "viaje"; mirada.yaw = 0; mirada.pitch = 0;
      const p = LUGARES.pastel, d = distanciaPara(5.4);
      await volarA(new T.Vector3(p.x, p.y + d * .4, p.z + d * .92), new T.Vector3(p.x, p.y + 2.2, p.z), 4.5, true);
      modo = "pastel";
    },
    async alejarPastel() {
      const p = LUGARES.pastel, d = distanciaPara(4.6) * 1.9;
      await volarA(new T.Vector3(p.x, p.y + d * .3, p.z + d), new T.Vector3(p.x, p.y + 6, p.z), 3, false);
      modo = "final";
    },
    pulso(fuerza = 1) { const w = { v: fuerza }; warp = Math.max(warp, fuerza); gsap.to(w, { v: 0, duration: 1.2, onUpdate: () => { warp = w.v; } }); },
  };
})();
