/* Capa sobre el editor oficial de Scratch (@scratch/scratch-gui): ejemplo, instrucciones, pistas y corrección. */
const { Motor, junta, palabra, aprueba } = globalThis.Motor;
const { aProyecto, deVM, enPalabras, SONIDOS } = globalThis.Proyecto;
const G = globalThis.GUI, $ = id => document.getElementById(id);
document.body.classList.add('cerrada'); $('tirador').hidden = true;
const DATOS = globalThis.NIVELES ?? null;
const DIB = { ...DIBUJOS, ...(DATOS.dibujos || {}) }, FON = { ...FONDOS, ...(DATOS.fondos || {}) };
const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');

/* ---------- límites por ordenador (el servidor tiene los suyos) ---------- */
const LIMITE = { espera: 15000, porNivel: 10, porDia: 60 };

/* ---------- lo que se recuerda en este ordenador (sin nombres) ---------- */
const CLAVE = 'niveles2-' + DATOS.id, HOY = new Date().toLocaleDateString('sv');
let e = { nivel: 0, notas: {}, pedidas: {}, vistas: {}, cerrada: false }, uso = { dia: HOY, n: 0, ultima: 0 }, nv;
const lee = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
const pon = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } };
const guarda = () => { pon(CLAVE, e); pon('niveles-uso', uso); };
const trabajo = {}; // proyectos por nivel, también aquí por si el navegador no deja guardar
try { for (const k of Object.keys(localStorage)) if (/^niveles/.test(k) && k !== 'niveles-uso' && !k.startsWith(CLAVE)) localStorage.removeItem(k); } catch { /* sin memoria */ }
Object.assign(e, lee(CLAVE) || {}); { const u = lee('niveles-uso'); if (u && u.dia === HOY) uso = u; }

/* ---------- editor oficial ---------- */
const almacen = new G.ScratchStorage(), base = new Set();
const mete = (tipo, formato, bytes) => { const a = almacen.createAsset(almacen.AssetType[tipo], almacen.DataFormat[formato], bytes, null, true); if (!base.has(a.assetId)) { base.add(a.assetId); almacen.builtinHelper._store(a.assetType, a.dataFormat, a.data, a.assetId); } return a.assetId; };
const deCero = i => { const n = DATOS.niveles[i]; return aProyecto(n, n.inicial, DIB, FON, mete); };
/* Dibujos o sonidos hechos por el alumno: se guardan con el proyecto. */
const b64 = u => { let s = ''; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode(...u.subarray(i, i + 8192)); return btoa(s); };
const suyos = () => { const l = []; for (const a of vm.assets || []) if (a && !base.has(a.assetId)) l.push([a.assetType.name, a.dataFormat, b64(a.data), a.assetId]); return l; };
const devuelve = l => { for (const [t, f, d, id] of l || []) almacen.builtinHelper._store(almacen.AssetType[t], f, Uint8Array.from(atob(d), c => c.charCodeAt(0)), id); };
let vm, estado, listo = false, firma = '', ahora = { programas: {}, sueltos: {} };
const proyectoDe = i => { const t = trabajo[i] || lee(CLAVE + '-p' + i); if (t?.p) { trabajo[i] = t; deCero(i); devuelve(t.a); return t.p; } return deCero(i); };
function mira() { ahora = deVM(vm); return JSON.stringify(ahora); }
function guardaTodo() {
  if (!listo) return; clearTimeout(reloj); const f = mira(); if (f !== firma) { firma = f; tocado(); }
  const t = trabajo[e.nivel] = { p: vm.toJSON(), a: suyos() }; if (!pon(CLAVE + '-p' + e.nivel, t)) pon(CLAVE + '-p' + e.nivel, { p: t.p.length < 4e5 && !t.a.length ? t.p : null });
  guarda();
}
let reloj; const luego = () => { if (listo) { clearTimeout(reloj); reloj = setTimeout(guardaTodo, 350); } };
function trasCargar() {
  const o = nv.objetos.find(o => o.programa), t = vm.runtime.targets.find(t => t.isOriginal && t.getName() === o?.nombre); if (t) vm.setEditingTarget(t.id);
  firma = mira(); listo = true; $('corregir').disabled = false;
}
/* Al pulsar la bandera, cada objeto vuelve a su sitio de salida (igual que en la corrección). */
function aSuSitio() {
  for (const o of nv.objetos) { const t = vm.runtime.targets.find(t => t.isOriginal && !t.isStage && t.getName() === o.nombre); if (!t) continue;
    t.setXY(o.x || 0, o.y || 0); t.setDirection(o.direccion ?? 90); t.setSize(o.tamano ?? 100); t.setVisible(o.visible !== false); t.setCostume(0); t.setRotationStyle(o.giro || 'left-right'); }
}
function monta() {
  estado = new G.EditorState({ locale: 'es-419' }, () => ({ storage: { scratchStorage: almacen, saveProject: () => Promise.resolve({ id: '0' }), getLibraryAssetUrl: () => 'data:,' }, onAnalyticsEvent: () => {} }));
  almacen.builtinHelper._store(almacen.AssetType.Project, almacen.DataFormat.JSON, proyectoDe(e.nivel), 0);
  G.setAppElement($('editor'));
  return new Promise(ok => {
    let ya = false; const raiz = G.createStandaloneRoot(estado, $('editor'));
    raiz.render({ projectId: '0', canEditTitle: false, canSave: false, canManageFiles: false, canChangeLanguage: false, canChangeTheme: false, canChangeColorMode: false, backpackVisible: false, showComingSoon: false,
      onVmInit: v => { vm = v; v.on('PROJECT_CHANGED', luego); v.runtime.on('PROJECT_START', () => { if (listo) aSuSitio(); }); }, onProjectLoaded: () => { if (!ya) { ya = true; ok(); } } });
  });
}

/* ---------- barra ---------- */
function barra(cerrada) {
  e.cerrada = cerrada; document.body.classList.toggle('cerrada', cerrada); $('tirador').setAttribute('aria-expanded', !cerrada);
  $('tirador').setAttribute('aria-label', cerrada ? 'Abrir la barra del nivel' : 'Cerrar la barra del nivel'); $('tirador').lastChild.textContent = 'Nivel ' + (e.nivel + 1);
  estado?.dispatch({ type: 'scratch-gui/StageSize/SET_STAGE_SIZE', stageSize: !cerrada && innerWidth < 1700 ? 'small' : 'large' });
  requestAnimationFrame(() => dispatchEvent(new Event('resize')));
}
$('tirador').onclick = () => { barra(!e.cerrada); guarda(); };

/* ---------- ejemplo ---------- */
const imgs = {}, url = (w, h, s) => 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w * 3}" height="${h * 3}">${s}</svg>`);
const img = (k, w, h, s) => { if (!imgs[k]) { imgs[k] = new Image(); imgs[k].src = url(w, h, s); } return imgs[k]; };
let escena, audio;
function suena(s) {
  try {
    audio = audio || new AudioContext(); let t = audio.currentTime;
    for (const [f, d] of SONIDOS[s] || SONIDOS.pop) { const o = audio.createOscillator(), g = audio.createGain(); o.frequency.value = f; o.type = s === 'explosion' ? 'sawtooth' : 'triangle'; g.gain.setValueAtTime(.12, t); g.gain.exponentialRampToValueAtTime(.001, t + d); o.connect(g).connect(audio.destination); o.start(t); o.stop(t + d); t += d; }
  } catch { /* sin sonido */ }
}
function arranca(bandera) { escena = new Motor(nv, junta(nv, nv.solucion), { sonido: suena }); $('grande').hidden = bandera; $('otra').hidden = !bandera; if (bandera) { escena.bandera(); $('escena').focus({ preventScroll: true }); } }
const cx = $('escena').getContext('2d');
function pinta() {
  const c = $('escena'), k = Math.min(3, (c.clientWidth || 380) / 480 * (devicePixelRatio || 1)), W = Math.round(480 * k), H = Math.round(360 * k);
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
let antes = 0, cola = 0;
function bucle(t) { cola = Math.min(.1, cola + (t - antes) / 1000); antes = t; if (!e.cerrada) { while (cola >= 1 / 30) { cola -= 1 / 30; escena.paso(); } pinta(); } requestAnimationFrame(bucle); }
const TECLA = { ArrowRight: 'right arrow', ArrowLeft: 'left arrow', ArrowUp: 'up arrow', ArrowDown: 'down arrow', ' ': 'space' };
const cualTecla = ev => TECLA[ev.key] || (/^[a-z0-9]$/i.test(ev.key) ? ev.key.toLowerCase() : null);
// Las teclas van al ejemplo solo si se ha pulsado en él; si no, son para el escenario de Scratch.
$('escena').onkeydown = ev => { const k = cualTecla(ev); if (!k || ev.ctrlKey || ev.metaKey || ev.altKey) return; $('grande').hidden = true; $('otra').hidden = false; escena.tecla(k, true); ev.preventDefault(); ev.stopPropagation(); };
$('escena').onkeyup = ev => { const k = cualTecla(ev); if (k) escena.tecla(k, false); }; $('escena').onblur = () => escena.teclas.clear();
const punto = ev => { const r = $('escena').getBoundingClientRect(); escena.raton.x = Math.round((ev.clientX - r.left) / r.width * 480 - 240); escena.raton.y = Math.round(180 - (ev.clientY - r.top) / r.height * 360); };
$('escena').onpointermove = punto; $('escena').onpointerdown = ev => { punto(ev); escena.raton.abajo = true; escena.clic(escena.raton.x, escena.raton.y); };
addEventListener('pointerup', () => { if (escena) escena.raton.abajo = false; });
$('grande').onclick = $('otra').onclick = () => arranca(true);

/* ---------- niveles ---------- */
const abierto = i => i === 0 || aprueba(e.notas[i - 1] ?? 0) || e.libre?.[i] || e.saltados?.[i - 1];
const SI = '<svg viewBox="0 0 26 26"><circle cx="13" cy="13" r="12" fill="#2f9e54"/><path d="M7 13.500l4 4 8-9" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const CASI = '<svg viewBox="0 0 26 26"><circle cx="13" cy="13" r="12" fill="#ffc21a"/><path d="M13 6.500v8M13 19.200v.1" stroke="#3d2c00" stroke-width="3.200" stroke-linecap="round"/></svg>';
const NO = '<svg viewBox="0 0 26 26"><circle cx="13" cy="13" r="12" fill="#d1343f"/><path d="M8.500 8.500l9 9m0-9l-9 9" stroke="#fff" stroke-width="3" stroke-linecap="round"/></svg>';
/* Verde: perfecto. Amarillo: pasa, pero falta algo. Rojo: todavía no. Siempre con icono y texto, no solo color. */
const color = n => n >= 9 ? 'perfecta' : aprueba(n) ? 'casi' : 'mal';
const NADA = '<svg viewBox="0 0 26 26"><rect x="2" y="2" width="22" height="22" rx="6" fill="#eceef5" stroke="#c9cddd" stroke-width="2"/></svg>';
const CANDADO = '<svg width="20" viewBox="0 0 20 22"><path d="M5 10V7a5 5 0 0 1 10 0v3" fill="none" stroke="currentColor" stroke-width="2.600"/><rect x="2" y="10" width="16" height="11" rx="3" fill="currentColor"/></svg>';
let toques = [];
function pasos() {
  $('pasos').innerHTML = DATOS.niveles.map((n, i) => `<button type="button" class="${abierto(i) ? '' : 'cerrado'} ${i in e.notas ? color(e.notas[i]) : e.saltados?.[i] ? 'saltado' : ''}" ${i === e.nivel ? 'aria-current="step"' : ''} aria-label="Nivel ${i + 1}${!abierto(i) ? ', cerrado' : e.notas[i] >= 9 ? ', perfecto' : aprueba(e.notas[i] ?? 0) ? ', aprobado, falta algo' : e.saltados?.[i] ? ', saltado, sin nota' : ''}">${abierto(i) ? i + 1 : CANDADO}</button>`).join('');
  [...$('pasos').children].forEach((b, i) => b.onclick = () => {
    if (abierto(i)) return i !== e.nivel && abre(i);
    // Llave del profe: tres clics seguidos en el candado abren el nivel.
    toques = [...toques.filter(t => t.i === i && Date.now() - t.t < 900), { i, t: Date.now() }];
    if (toques.length >= 3) { toques = []; (e.libre = e.libre || {})[i] = true; abre(i); }
  });
}
function tareas(r, nota) {
  const abiertas = [...$('tareas').querySelectorAll('details')].map(d => d.open);
  $('tareas').innerHTML = nv.tareas.map((t, i) => `<details ${r && !r[i].ok ? `class="${color(nota) === 'mal' ? 'mal' : 'casi'}"` : ''} ${r ? (r[i].ok ? '' : 'open') : abiertas[i] ? 'open' : ''}><summary>${!r ? NADA : r[i].ok ? SI : color(nota) === 'mal' ? NO : CASI}<span>${r && !r[i].ok ? '<b>Te falta</b> ' : ''}${esc(t.texto)}</span></summary><p>${esc(t.pista)}</p></details>`).join('');
}
let vuelta = 0;
function tocado() { vuelta++; $('nota').hidden = true; $('siguiente').hidden = $('saltar').hidden = true; $('corregir').disabled = !listo; $('corregir').className = ''; $('corregir').textContent = 'Corregir'; tareas(); }
function ficha(i) {
  e.nivel = i; nv = DATOS.niveles[i]; desde = Date.now(); $('tareas').replaceChildren(); $('nivel').textContent = nv.titulo; $('meta').textContent = nv.meta;
  tocado(); pasos(); arranca(false); document.querySelector('.desliza').scrollTop = 0; barra(e.cerrada); guarda();
}
async function carga(p) { listo = false; vm.stopAll(); $('corregir').disabled = true; await vm.loadProject(p); trasCargar(); }
let cambio = Promise.resolve();
const abre = i => cambio = cambio.then(async () => { guardaTodo(); ficha(i); await carga(proyectoDe(i)); }).catch(err => { console.error(err); return carga(deCero(e.nivel)); });
const mio = () => Object.fromEntries(nv.objetos.filter(o => o.programa).map(o => [o.nombre, ahora.programas[o.nombre] || []]));
/* Lo que venía puesto al abrir el nivel, para saber si el alumno ha hecho algo. */
const programas = p => Object.fromEntries(nv.objetos.map(o => [o.nombre, [...(o.codigo || []), ...((p || {})[o.nombre] || [])]]));
const orden = p => JSON.stringify(Object.entries(p).filter(([, l]) => l.length).sort().map(([o, l]) => [o, l.map(z => JSON.stringify(z)).sort()]));
const sinTocar = () => !Object.keys(ahora.sueltos).length && orden(ahora.programas) === orden(programas(nv.inicial));

/* ---------- corregir: solo la IA, en el servidor. Compara con la solución esperada y acepta otras vías que hagan lo mismo. ---------- */
function ensena(nota, frase) {
  const ok = aprueba(nota), i = e.nivel;
  $('nota').hidden = false; $('nota').className = color(nota); $('palabra').textContent = palabra(nota); $('frase').textContent = frase;
  if (nota > (e.notas[i] ?? -1)) e.notas[i] = nota;
  const ultimo = i === DATOS.niveles.length - 1;
  $('siguiente').hidden = !ok; $('siguiente').textContent = ultimo ? '¡Terminado!' : 'Siguiente nivel'; $('siguiente').disabled = ultimo;
  $('corregir').className = ok ? 'segundo' : ''; pasos(); guarda();
}
/* La IA no contesta o da error: se puede reintentar o saltar el nivel, que se queda sin nota. */
function sinIA(n) {
  const pasado = aprueba(e.notas[n] ?? 0);
  avisa('La IA no contesta', 'No es culpa tuya. Prueba otra vez' + (pasado ? '.' : ' o salta el nivel: se queda sin nota.'));
  $('corregir').textContent = 'Reintentar'; $('saltar').hidden = pasado; $('saltar').textContent = n === DATOS.niveles.length - 1 ? 'Terminar sin nota' : 'Saltar nivel';
}
$('saltar').onclick = async () => {
  const n = e.nivel; $('saltar').disabled = true;
  // El servidor solo deja saltar si la IA ha fallado. Si no se llega ni al servidor, se salta igual.
  const r = await fetch('/p/' + DATOS.id + '/api/salta', { method: 'POST', body: JSON.stringify({ n: n + 1, puesto: e.puesto }), signal: AbortSignal.timeout(10000) }).then(x => x.json()).catch(() => ({ ok: true }));
  $('saltar').disabled = false; if (e.nivel !== n) return;
  if (!r.ok) { avisa('La IA ya funciona', 'Pulsa «Corregir» otra vez.'); $('saltar').hidden = true; return; }
  (e.saltados = e.saltados || {})[n] = true; $('saltar').hidden = true; pasos(); guarda();
  if (n < DATOS.niveles.length - 1) abre(n + 1); else avisa('Terminado sin nota', 'Tu programa está guardado. El profe lo puede mirar.');
};
function avisa(titulo, frase) { $('nota').hidden = false; $('nota').className = ''; $('palabra').textContent = titulo; $('frase').textContent = frase; $('siguiente').hidden = true; $('corregir').textContent = 'Corregir'; }
// Lo que el alumno escribe a mano no sale de la página (puede poner su nombre): va como «texto 1», «texto 2»…, salvo que sea algo del nivel.
let escrito = [];
const limpia = (op, t) => {
  if (typeof t === 'number' || !isNaN(t) || !/^(looks_(say|think)|sensing_ask|operator_|data_|procedures_|event_(broadcast|whenbroadcast))/.test(op)) return t;
  if (JSON.stringify(nv).toLowerCase().includes('"' + String(t).toLowerCase() + '"')) return t;
  if (!escrito.includes(t)) escrito.push(t); return 'texto ' + (escrito.indexOf(t) + 1);
};
/* El servidor hace la pregunta a la IA, guarda la clave y anota el envío. Aquí solo llegan la nota y qué tareas pasan. */
const FRASES = { todo: '¡Funciona como el ejemplo!', casi: 'Pasas de nivel, pero se puede mejorar. Compáralo con el ejemplo.', mal: 'Arregla lo que está en rojo. Tienes la pista debajo.' };
const frase = v => { const n = v.tareas.filter(t => !t).length; return v.nota >= 9 ? FRASES.todo : !aprueba(v.nota) ? FRASES.mal : n ? `Pasas de nivel. Para que sea perfecto te falta${n > 1 ? 'n ' + n + ' cosas' : ' una cosa'}, en amarillo.` : FRASES.casi; };
async function pide(clave) {
  escrito = []; const n = e.nivel; uso.n++; uso.ultima = Date.now(); e.pedidas[n] = (e.pedidas[n] || 0) + 1; e.envios = e.envios || {}; e.envios[n] = (e.envios[n] || 0) + 1;
  e.puesto = e.puesto || [...crypto.getRandomValues(new Uint8Array(4))].map(x => x.toString(16).padStart(2, '0')).join(''); guarda();
  const r = await fetch('/p/' + DATOS.id + '/api/corrige', { method: 'POST', headers: { 'content-type': 'application/json' }, signal: AbortSignal.timeout(120000), body: JSON.stringify({ n: n + 1, programa: enPalabras(ahora.programas, limpia).slice(0, 5000), sueltos: Object.keys(ahora.sueltos).length ? enPalabras(ahora.sueltos, limpia).slice(0, 1000) : '', puesto: e.puesto, intento: e.envios[n], seg: Math.round((Date.now() - desde) / 1000) }) });
  const v = await r.json(); if (v.error) throw { code: v.error };
  return (e.vistas[clave] = { nota: v.nota, tareas: v.tareas, frase: frase(v) });
}
let desde = Date.now();
const espera = ms => new Promise(ok => setTimeout(ok, ms));
$('corregir').onclick = async () => {
  guardaTodo(); const n0 = e.nivel, clave = n0 + JSON.stringify(ahora), v0 = vuelta, sigue = () => vuelta === v0 && e.nivel === n0;
  if (sinTocar()) return avisa('Aún no has empezado', 'Pon tus bloques y pulsa «Corregir».');
  const acaba = c => { tareas(c.tareas.map(ok => ({ ok })), c.nota); ensena(c.nota, c.frase); $('corregir').textContent = 'Corregir de nuevo'; if (c.nota < 9) document.querySelectorAll('#capa h2')[1].scrollIntoView({ block: 'start' }); };
  if (e.vistas[clave]) return acaba(e.vistas[clave]); // el mismo programa no se manda dos veces
  $('nota').hidden = true; $('siguiente').hidden = $('saltar').hidden = true; $('corregir').disabled = true; $('corregir').textContent = 'Corrigiendo…';
  try {
    if (uso.n >= LIMITE.porDia || (e.pedidas[n0] || 0) >= LIMITE.porNivel) return avisa('Demasiados intentos', 'Avisa al profe para que lo mire contigo.');
    const falta = uso.ultima + LIMITE.espera - Date.now(); if (falta > 0) await espera(falta);
    if (!sigue()) return;
    const c = await pide(clave); guarda(); if (sigue()) acaba(c);
  } catch (err) {
    // Un fallo de la IA no gasta intentos ni obliga a esperar.
    const fallo = !err?.code || err.code === 'ia'; if (fallo) { uso.n--; uso.ultima = 0; e.pedidas[n0]--; guarda(); }
    if (!sigue()) return; if (fallo) sinIA(n0); else if (err?.code === 'niveles') avisa('Hay niveles nuevos', 'Recarga la página.'); else if (err?.code === 'limite') avisa('Demasiados intentos', 'Avisa al profe para que lo mire contigo.'); else avisa('Hay muchas correcciones a la vez', 'Espera un poco y pulsa «Corregir» otra vez.');
  }
  finally { if (sigue()) $('corregir').disabled = false; }
};
$('siguiente').onclick = () => { if (e.nivel < DATOS.niveles.length - 1) abre(e.nivel + 1); };
$('cero').onclick = () => { $('aviso').hidden = false; $('no').focus(); }; $('no').onclick = () => { $('aviso').hidden = true; };
$('si').onclick = () => { $('aviso').hidden = true; cambio = cambio.then(async () => { delete trabajo[e.nivel]; try { localStorage.removeItem(CLAVE + '-p' + e.nivel); } catch { /* nada */ } ficha(e.nivel); await carga(deCero(e.nivel)); }); };
addEventListener('keydown', ev => { if (ev.key === 'Escape') $('aviso').hidden = true; });

/* ---------- arranque ---------- */
async function empieza(d) {
  if (d?.e) { e = d.e; Object.assign(trabajo, d.trabajo); } if (!DATOS.niveles[e.nivel]) e.nivel = 0;
  $('tirador').hidden = false; ficha(e.nivel); requestAnimationFrame(t => { antes = t; bucle(t); });
  await monta(); barra(e.cerrada); trasCargar(); $('carga').hidden = true; globalThis.PRUEBA.lista = true;
}
const hot = globalThis.claude?.hot; hot?.snapshot?.(() => { guardaTodo(); return { e, trabajo }; });
globalThis.PRUEBA = { store: () => estado.store, abre, mio, vm: () => vm, nv: () => nv, estado: () => e, pon: p => carga(aProyecto(nv, p, DIB, FON, mete)), guarda: guardaTodo };
if (hot?.ready) hot.ready(empieza); else empieza(hot?.data);
