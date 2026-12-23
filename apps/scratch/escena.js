/* El escenario que enseña un programa en marcha. Lo usan la barra del alumno y el proyector. */
(function (raiz) {
'use strict';
const { Motor, junta } = raiz.Motor, { SONIDOS } = raiz.Proyecto;
/* cv: el lienzo. grande y otra: los botones que lo ponen en marcha. activa: si hay que moverlo ahora. */
raiz.Escenario = (cv, { DIB, FON, grande, otra, activa = () => true }) => {
  const imgs = {}, url = (w, h, s) => 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w * 3}" height="${h * 3}">${s}</svg>`);
  const img = (k, w, h, s) => { if (!imgs[k]) { imgs[k] = new Image(); imgs[k].src = url(w, h, s); } return imgs[k]; };
  let escena, audio, nv, programa;
  function suena(s) {
    try {
      audio = audio || new AudioContext(); let t = audio.currentTime;
      for (const [f, d] of SONIDOS[s] || SONIDOS.pop) { const o = audio.createOscillator(), g = audio.createGain(); o.frequency.value = f; o.type = s === 'explosion' ? 'sawtooth' : 'triangle'; g.gain.setValueAtTime(.12, t); g.gain.exponentialRampToValueAtTime(.001, t + d); o.connect(g).connect(audio.destination); o.start(t); o.stop(t + d); t += d; }
    } catch { /* sin sonido */ }
  }
  function arranca(bandera) { escena = new Motor(nv, junta(nv, programa), { sonido: suena }); grande.hidden = bandera; otra.hidden = !bandera; if (bandera) { escena.bandera(); cv.focus({ preventScroll: true }); } }
  const cx = cv.getContext('2d');
  function pinta() {
    const c = cv, k = Math.min(3, (c.clientWidth || 380) / 480 * (devicePixelRatio || 1)), W = Math.round(480 * k), H = Math.round(360 * k);
    if (c.width !== W) { c.width = W; c.height = H; }
    cx.setTransform(k, 0, 0, k, 0, 0); cx.clearRect(0, 0, 480, 360);
    const f = img('f:' + nv.fondo, 480, 360, FON[nv.fondo]); if (f.complete && f.naturalWidth) cx.drawImage(f, 0, 0, 480, 360);
    for (const o of escena.objs) {
      if (!o.visible) continue;
      const n = (o.def.disfraces || [o.def.dibujo])[o.disfraz], [w, h, s] = DIB[n], im = img(n, w, h, s), z = o.tam / 100;
      cx.save(); cx.translate(240 + o.x, 180 - o.y); cx.globalAlpha = Math.max(0, Math.min(1, 1 - (o.efectos.GHOST || 0) / 100));
      if (o.efectos.COLOR) cx.filter = `hue-rotate(${o.efectos.COLOR * 1.8}deg)`;
      if (o.estilo === 'all around') cx.rotate((o.dir - 90) * Math.PI / 180); else if (o.estilo === 'left-right' && o.dir < 0) cx.scale(-1, 1);
      if (im.complete && im.naturalWidth) cx.drawImage(im, -w * z / 2, -h * z / 2, w * z, h * z); cx.restore();
    }
    cx.font = '600 15px Lexend,sans-serif'; cx.textBaseline = 'middle';
    for (const o of escena.objs) if (o.visible && o.dice) {
      const t = o.dice.slice(0, 40), w = cx.measureText(t).width + 22, k2 = escena.caja(o), x = Math.max(4, Math.min(476 - w, 240 + o.x + 14)), y = Math.max(4, 180 - k2.d - 40);
      cx.fillStyle = '#fff'; cx.strokeStyle = '#b9bfd0'; cx.lineWidth = 2; cx.beginPath(); cx.roundRect(x, y, w, 32, 14); cx.fill(); cx.stroke(); cx.fillStyle = '#1d2333'; cx.fillText(t, x + 11, y + 17);
    }
    let y = 6;
    for (const [n, v] of Object.entries(escena.vars)) { if (escena.ocultas.has(n)) continue; const t = String(v).slice(0, 12), a = cx.measureText(n).width, b = Math.max(30, cx.measureText(t).width + 16); cx.fillStyle = '#e6f0ff'; cx.beginPath(); cx.roundRect(6, y, a + b + 24, 28, 6); cx.fill(); cx.fillStyle = '#ff8c1a'; cx.beginPath(); cx.roundRect(a + 20, y + 4, b, 20, 5); cx.fill(); cx.fillStyle = '#3b4260'; cx.fillText(n, 13, y + 15); cx.fillStyle = '#fff'; cx.fillText(t, a + 20 + (b - cx.measureText(t).width) / 2, y + 15); y += 33; }
  }
  let antes = performance.now(), cola = 0;
  function bucle(t) { cola = Math.min(.1, cola + (t - antes) / 1000); antes = t; if (escena && activa()) { while (cola >= 1 / 30) { cola -= 1 / 30; escena.paso(); } pinta(); } requestAnimationFrame(bucle); }
  const TECLA = { ArrowRight: 'right arrow', ArrowLeft: 'left arrow', ArrowUp: 'up arrow', ArrowDown: 'down arrow', ' ': 'space' };
  const cualTecla = ev => TECLA[ev.key] || (/^[a-z0-9]$/i.test(ev.key) ? ev.key.toLowerCase() : null);
  // Las teclas van al ejemplo solo si se ha pulsado en él; si no, son para el escenario de Scratch.
  cv.onkeydown = ev => { const k = cualTecla(ev); if (!k || ev.ctrlKey || ev.metaKey || ev.altKey) return; grande.hidden = true; otra.hidden = false; escena.tecla(k, true); ev.preventDefault(); ev.stopPropagation(); };
  cv.onkeyup = ev => { const k = cualTecla(ev); if (k) escena.tecla(k, false); }; cv.onblur = () => escena.teclas.clear();
  const punto = ev => { const r = cv.getBoundingClientRect(); escena.raton.x = Math.round((ev.clientX - r.left) / r.width * 480 - 240); escena.raton.y = Math.round(180 - (ev.clientY - r.top) / r.height * 360); };
  cv.onpointermove = punto; cv.onpointerdown = ev => { punto(ev); escena.raton.abajo = true; escena.clic(escena.raton.x, escena.raton.y); };
  addEventListener('pointerup', () => { if (escena) escena.raton.abajo = false; });
  grande.onclick = otra.onclick = () => arranca(true);
  requestAnimationFrame(bucle);
  return { pon(nivel, prog) { nv = nivel; programa = prog; arranca(false); }, arranca, vars: () => escena.vars };
};
})(globalThis);
