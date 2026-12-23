/* Python en un hilo aparte, el dibujo y los programas que siguen vivos: los que preguntan, se mueven o hacen caso a las teclas.
   Lo usan la página del alumno y el proyector. */
globalThis.Python = (({ avisa }) => {
/* ---------- el hilo ---------- */
let obrero, listo, numero = 0; const espera = new Map();
function arranca() {
  obrero = new Worker('obrero.js');
  listo = new Promise((si, no) => {
    obrero.onmessage = ({ data }) => {
      if (data.listo) return si();
      if (data.fallo) return no(data.fallo);
      const p = espera.get(data.id); espera.delete(data.id);
      if (p) data.error ? p.no(data.error) : p.si(data.r);
    };
    obrero.onerror = e => no(e.message || 'error');
  });
  listo.then(() => avisa(''), () => avisa('Python no ha podido cargar. Recarga la página; si sigue igual, avisa a tu profe.'));
}
function para() { obrero.terminate(); for (const p of espera.values()) p.no('parado'); espera.clear(); arranca(); }
async function py(fn, ...args) {
  await listo;
  const id = ++numero, reloj = setTimeout(() => espera.has(id) && para(), 20000);
  try { return await new Promise((si, no) => { espera.set(id, { si, no }); obrero.postMessage({ id, fn, args }); }); } finally { clearTimeout(reloj); }
}

/* ---------- dibujo ---------- */
const FORMAS = { classic: [[0, 0], [-9, -5], [-7, 0], [-9, 5]], arrow: [[0, 0], [-10, -10], [-10, 10]], triangle: [[10, 0], [-8, -10], [-8, 10]], square: [[-10, -10], [10, -10], [10, 10], [-10, 10]] };
function pinta(cv, ops, animar, tortugas = []) {
  const L = 500, k = 2, c = cv.getContext('2d'); cv.width = cv.height = L * k;
  const X = x => (x + L / 2) * k, Y = y => (L / 2 - y) * k;
  const fondo = ops.filter(o => o.t === 'bg').at(-1); const cosas = ops.filter(o => o.t !== 'bg');
  c.fillStyle = '#fff'; c.fillRect(0, 0, L * k, L * k); if (fondo) { c.fillStyle = fondo.c; c.fillRect(0, 0, L * k, L * k); }
  c.lineCap = 'round';
  const uno = o => {
    c.fillStyle = c.strokeStyle = o.c; c.beginPath();
    if (o.t === 'l') { c.lineWidth = o.w * k; c.moveTo(X(o.x0), Y(o.y0)); c.lineTo(X(o.x1), Y(o.y1)); c.stroke(); }
    if (o.t === 'd') { c.arc(X(o.x), Y(o.y), Math.max(0, o.r / 2 * k), 0, 7); c.fill(); }
    if (o.t === 'f') { o.p.forEach((p, i) => c[i ? 'lineTo' : 'moveTo'](X(p[0]), Y(p[1]))); c.fill(); }
    if (o.t === 'w') { c.font = `${o.b ? 'bold ' : ''}${o.f * 1.33 * k}px sans-serif`; c.textAlign = o.a; c.fillText(o.s, X(o.x), Y(o.y)); }
  };
  const tortuga = o => {
    c.save(); c.translate(X(o.x), Y(o.y)); c.rotate(-o.a * Math.PI / 180); c.scale(k * o.l, k * o.w); c.fillStyle = o.r; c.strokeStyle = o.c; c.lineWidth = 1; c.beginPath();
    if (o.f === 'circle') c.arc(0, 0, 10, 0, 7);
    else if (o.f === 'turtle') { for (const [x, y, r] of [[13, 0, 4], [7, 8, 3], [7, -8, 3], [-7, 8, 3], [-7, -8, 3]]) { c.moveTo(x + r, y); c.arc(x, y, r, 0, 7); } c.moveTo(11, 0); c.ellipse(0, 0, 11, 9, 0, 0, 7); }
    else (FORMAS[o.f] || FORMAS.classic).forEach((p, i) => c[i ? 'lineTo' : 'moveTo'](...p));
    c.closePath(); c.fill(); c.stroke(); c.restore();
  };
  const turno = cv.turno = (cv.turno || 0) + 1;
  if (!animar || matchMedia('(prefers-reduced-motion: reduce)').matches) { cosas.forEach(uno); return tortugas.forEach(tortuga); }
  let i = 0; const paso = Math.max(1, cosas.length / 70), t0 = [0];
  (function sigue() { if (cv.turno !== turno) return; t0[0] += paso; while (i < Math.min(cosas.length, t0[0])) uno(cosas[i++]); if (i < cosas.length) requestAnimationFrame(sigue); })();
}
const queja = (pre, error) => { const b = document.createElement('b'); b.textContent = `${error.tipo}${error.linea ? ' en la línea ' + error.linea : ''}. ${error.ayuda}`; pre.append(b, error.msg); };
function muestra(r, cv, pre, animar) {
  cv.hidden = !r.ops.length; if (r.ops.length) pinta(cv, r.ops, animar);
  pre.textContent = r.salida; pre.hidden = !r.salida && !r.error && !!r.ops.length;
  if (r.error) queja(pre, r.error);
  else if (!r.salida && !r.ops.length) pre.textContent = 'El programa ha terminado sin escribir nada.';
}

/* ---------- programas vivos ---------- */
const TECLA = { ArrowUp: 'Up', ArrowDown: 'Down', ArrowLeft: 'Left', ArrowRight: 'Right', ' ': 'space', Enter: 'Return', Escape: 'Escape', Backspace: 'BackSpace' };
let actual = 0, soltar = () => {};
/* Para el programa vivo, si lo hay. */
function calla() { actual++; soltar(); soltar = () => {}; }
/* Ejecuta y no lo suelta mientras tenga algo que hacer. Acaba cuando termina, falla o se para. */
function vive(codigo, { cv, pre }) {
  calla(); const yo = actual, sigo = () => yo === actual, semilla = crypto.getRandomValues(new Uint32Array(1))[0], respuestas = [];
  let ops = [], tortugas = [], texto = '', pendiente = false, primera = true;
  return new Promise((fin, mal) => {
    const relojes = new Set(), abajo = new Set(), form = document.createElement('form');
    form.className = 'pregunta'; form.hidden = true; form.innerHTML = '<input aria-label="Tu respuesta" autocomplete="off" spellcheck="false"><button>Contestar</button>'; pre.after(form);
    const limpia = () => { relojes.forEach(clearTimeout); form.remove(); cv.onkeydown = cv.onkeyup = cv.onpointerdown = null; cv.removeAttribute('tabindex'); };
    soltar = () => { limpia(); fin({ parado: true }); };
    const acaba = r => { limpia(); soltar = () => {}; actual++; fin(r); };
    const dibuja = () => { if (pendiente) return; pendiente = true; requestAnimationFrame(() => { pendiente = false; if (sigo()) { cv.hidden = !ops.length && !tortugas.length; if (!cv.hidden) pinta(cv, ops, false, tortugas); } }); };
    const evento = (...a) => py('evento', ...a).then(r => sigo() && toma(r), e => sigo() && (limpia(), mal(e)));
    function toma(r) {
      ops = r.desde ? ops.slice(0, r.desde).concat(r.ops) : r.ops; tortugas = r.tortugas; texto = (texto + r.salida).slice(-20000);
      const quieto = !r.vivo && !r.pregunta;
      if (primera && quieto && !r.error && !tortugas.length) { muestra({ salida: texto, ops }, cv, pre, true); return acaba({}); }
      pre.textContent = texto; pre.hidden = !texto && !r.error && !r.pregunta; if (r.error) queja(pre, r.error);
      dibuja(); if (r.error || quieto) return requestAnimationFrame(() => requestAnimationFrame(() => sigo() && acaba({ error: r.error })));
      if (r.pregunta) { form.hidden = false; form.firstChild.value = ''; form.firstChild.focus({ preventScroll: true }); form.scrollIntoView({ block: 'nearest' }); return; }
      for (const [id, ms] of r.relojes) { const t = setTimeout(() => { relojes.delete(t); evento('reloj', id); }, Math.max(10, ms)); relojes.add(t); }
      if (primera) {
        primera = false; cv.hidden = false; cv.tabIndex = 0; cv.focus({ preventScroll: true });
        const tecla = ev => ev.ctrlKey || ev.metaKey || ev.altKey ? null : TECLA[ev.key] || (ev.key.length === 1 ? ev.key : null);
        cv.onkeydown = ev => { const k = tecla(ev); if (!k) return; ev.preventDefault(); ev.stopPropagation(); evento('tecla', k, abajo.has(k)); abajo.add(k); };
        cv.onkeyup = ev => { const k = tecla(ev); if (k) { abajo.delete(k); evento('sube', k); } };
        cv.onpointerdown = ev => { const q = cv.getBoundingClientRect(); evento('clic', Math.round((ev.clientX - q.left) / q.width * 500 - 250), Math.round(250 - (ev.clientY - q.top) / q.height * 500)); };
      }
    }
    const ronda = () => py('empezar', codigo, JSON.stringify(respuestas), semilla).then(r => { if (sigo()) { texto = ''; toma(r); } }, e => sigo() && (limpia(), mal(e)));
    form.onsubmit = ev => { ev.preventDefault(); respuestas.push(form.firstChild.value); form.hidden = true; ronda(); };
    ronda();
  });
}
/* «Parar»: un programa vivo se suelta; uno que está dando vueltas obliga a empezar Python de nuevo. */
function corta() { const ocupado = espera.size > 0; calla(); if (ocupado) para(); }
arranca();
return { py, corta, calla, vive, pinta, muestra };
});
