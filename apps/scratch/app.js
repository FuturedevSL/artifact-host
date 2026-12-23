/* Capa sobre el editor oficial de Scratch (@scratch/scratch-gui): ejemplo, instrucciones, pistas y corrección. */
const { palabra, aprueba } = globalThis.Motor;
const { aProyecto, deVM, enPalabras, wav, SONIDOS } = globalThis.Proyecto;
const G = globalThis.GUI, $ = id => document.getElementById(id);
document.body.classList.add('cerrada'); $('tirador').hidden = true;
const DATOS = globalThis.NIVELES ?? null, ESTRELLA = DATOS.niveles.map(n => !!n.estrella);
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
// De las otras clases solo se conservan los proyectos («-e»), mientras quepan.
const ajenos = re => { try { for (const k of Object.keys(localStorage)) if (re.test(k) && k !== 'niveles-uso' && !k.startsWith(CLAVE)) localStorage.removeItem(k); } catch { /* sin memoria */ } };
ajenos(/^niveles(?!.*-e\d+$)/);
const cajon = i => CLAVE + (ESTRELLA[i] ? '-e' : '-p') + i;
Object.assign(e, lee(CLAVE) || {}); { const u = lee('niveles-uso'); if (u && u.dia === HOY) uso = u; }

/* ---------- editor oficial ---------- */
const almacen = new G.ScratchStorage(), base = new Set();
const mete = (tipo, formato, bytes) => { const a = almacen.createAsset(almacen.AssetType[tipo], almacen.DataFormat[formato], bytes, null, true); if (!base.has(a.assetId)) { base.add(a.assetId); almacen.builtinHelper._store(a.assetType, a.dataFormat, a.data, a.assetId); } return a.assetId; };
// Con lo que Scratch empieza un objeto pintado: un disfraz vacío y un «pop».
for (const [tipo, f, id, bytes] of [['ImageVector', 'SVG', 'cd21514d0531fdffb22204e0ec5ed84a', new TextEncoder().encode('<svg version="1.1" width="2" height="2" viewBox="-1 -1 2 2" xmlns="http://www.w3.org/2000/svg"></svg>')], ['Sound', 'WAV', '83a9787d4cb6f3b7632b4ddfebf74367', wav(SONIDOS.pop).b]]) { almacen.builtinHelper._store(almacen.AssetType[tipo], almacen.DataFormat[f], bytes, id); base.add(id); }
const deCero = i => { const n = DATOS.niveles[i]; return aProyecto(n, n.inicial, DIB, FON, mete); };
/* Dibujos o sonidos hechos por el alumno: se guardan con el proyecto. */
const b64 = u => { let s = ''; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode(...u.subarray(i, i + 8192)); return btoa(s); };
const suyos = () => { const l = []; for (const a of vm.assets || []) if (a && !base.has(a.assetId)) l.push([a.assetType.name, a.dataFormat, b64(a.data), a.assetId]); return l; };
const devuelve = l => { for (const [t, f, d, id] of l || []) almacen.builtinHelper._store(almacen.AssetType[t], f, Uint8Array.from(atob(d), c => c.charCodeAt(0)), id); };
let vm, estado, listo = false, firma = '', ahora = { programas: {}, sueltos: {} };
const proyectoDe = i => { const t = trabajo[i] || lee(cajon(i)); if (t?.p) { trabajo[i] = t; deCero(i); devuelve(t.a); return t.p; } return deCero(i); };
function mira() { ahora = deVM(vm); return JSON.stringify(ahora); }
function guardaTodo() {
  if (!listo) return; clearTimeout(reloj); const f = mira(); if (f !== firma) { firma = f; tocado(); }
  const t = trabajo[e.nivel] = { p: vm.toJSON(), a: suyos() }; if (!pon(cajon(e.nivel), t)) { ajenos(/^niveles/); if (!pon(cajon(e.nivel), t)) pon(cajon(e.nivel), { p: t.p.length < 4e5 && !t.a.length ? t.p : null }); }
  guarda();
}
let reloj; const luego = () => { if (listo) { clearTimeout(reloj); reloj = setTimeout(guardaTodo, 350); } };
function trasCargar() {
  const o = nv.objetos.find(o => o.programa), t = vm.runtime.targets.find(t => t.isOriginal && t.getName() === o?.nombre); if (t) vm.setEditingTarget(t.id);
  firma = mira(); listo = true; $('corregir').disabled = false;
}
/* Al pulsar la bandera, cada objeto vuelve a su sitio de salida (igual que en la corrección). */
function aSuSitio() {
  if (nv.estrella) return; // en su juego manda su programa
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
  $('tirador').setAttribute('aria-label', cerrada ? 'Abrir la barra del nivel' : 'Cerrar la barra del nivel'); $('tirador').lastChild.textContent = ESTRELLA[e.nivel] ? 'El juego' : 'Nivel ' + (e.nivel + 1);
  estado?.dispatch({ type: 'scratch-gui/StageSize/SET_STAGE_SIZE', stageSize: !cerrada && innerWidth < 1700 ? 'small' : 'large' });
  requestAnimationFrame(() => dispatchEvent(new Event('resize')));
}
$('tirador').onclick = () => { barra(!e.cerrada); guarda(); };

/* ---------- ejemplo ---------- */
const ejemplo = Escenario($('escena'), { DIB, FON, grande: $('grande'), otra: $('otra'), activa: () => !e.cerrada });

/* ---------- niveles ---------- */
const abierto = i => i === 0 || aprueba(e.notas[i - 1] ?? 0) || e.libre?.[i] || e.saltados?.[i - 1] || e.hechos?.[i - 1];
const SI = '<svg viewBox="0 0 26 26"><circle cx="13" cy="13" r="12" fill="#2f9e54"/><path d="M7 13.500l4 4 8-9" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const CASI = '<svg viewBox="0 0 26 26"><circle cx="13" cy="13" r="12" fill="#ffc21a"/><path d="M13 6.500v8M13 19.200v.1" stroke="#3d2c00" stroke-width="3.200" stroke-linecap="round"/></svg>';
const NO = '<svg viewBox="0 0 26 26"><circle cx="13" cy="13" r="12" fill="#d1343f"/><path d="M8.500 8.500l9 9m0-9l-9 9" stroke="#fff" stroke-width="3" stroke-linecap="round"/></svg>';
/* Verde: perfecto. Amarillo: pasa, pero falta algo. Rojo: todavía no. Siempre con icono y texto, no solo color. */
const color = n => n >= 9 ? 'perfecta' : aprueba(n) ? 'casi' : 'mal';
const ASTRO = '<svg class="astro" viewBox="0 0 24 24"><path d="M12 1.800l3.100 6.500 7.100 .9-5.200 4.900 1.300 7.100L12 17.700l-6.300 3.500L7 14.100 1.800 9.200l7.100-.9z" fill="currentColor" stroke="currentColor" stroke-width="1.600" stroke-linejoin="round"/></svg>';
const NADA = '<svg viewBox="0 0 26 26"><rect x="2" y="2" width="22" height="22" rx="6" fill="#eceef5" stroke="#c9cddd" stroke-width="2"/></svg>';
const CANDADO = '<svg width="20" viewBox="0 0 20 22"><path d="M5 10V7a5 5 0 0 1 10 0v3" fill="none" stroke="currentColor" stroke-width="2.600"/><rect x="2" y="10" width="16" height="11" rx="3" fill="currentColor"/></svg>';
let toques = [];
function pasos() {
  $('pasos').classList.toggle('muchos', DATOS.niveles.length > 6);
  $('pasos').innerHTML = DATOS.niveles.map((n, i) => ESTRELLA[i] ? `<button type="button" class="estrella ${abierto(i) ? '' : 'cerrado'} ${e.hechos?.[i] ? 'hecho' : ''}" ${i === e.nivel ? 'aria-current="step"' : ''} aria-label="El juego: ${esc(n.titulo)}${!abierto(i) ? ', cerrado' : e.hechos?.[i] ? ', terminado' : ''}">${ASTRO}</button>` : `<button type="button" class="${abierto(i) ? '' : 'cerrado'} ${i in e.notas ? color(e.notas[i]) : e.saltados?.[i] ? 'saltado' : ''}" ${i === e.nivel ? 'aria-current="step"' : ''} aria-label="Nivel ${i + 1}${!abierto(i) ? ', cerrado' : e.notas[i] >= 9 ? ', perfecto' : aprueba(e.notas[i] ?? 0) ? ', aprobado, falta algo' : e.saltados?.[i] ? ', saltado, sin nota' : ''}">${abierto(i) ? i + 1 : CANDADO}</button>`).join('');
  [...$('pasos').children].forEach((b, i) => b.onclick = () => {
    if (abierto(i)) return i !== e.nivel && abre(i);
    // Llave del profe: tres clics seguidos en el candado abren el nivel.
    toques = [...toques.filter(t => t.i === i && Date.now() - t.t < 900), { i, t: Date.now() }];
    if (toques.length >= 3) { toques = []; (e.libre = e.libre || {})[i] = true; abre(i); }
  });
}
function tareas(r, nota) {
  const abiertas = [...$('tareas').querySelectorAll('details')].map(d => d.open);
  $('tareas').innerHTML = nv.tareas.map((t, i) => `<details ${r && !r[i].ok ? `class="${color(nota) === 'mal' ? 'mal' : 'casi'}"` : ''} ${r ? (r[i].ok ? '' : 'open') : abiertas[i] ? 'open' : ''}><summary>${nv.estrella ? `<span class="numero">${i + 1}</span>` : !r ? NADA : r[i].ok ? SI : color(nota) === 'mal' ? NO : CASI}<span>${r && !r[i].ok ? '<b>Te falta</b> ' : ''}${esc(t.texto)}</span></summary><p>${esc(t.pista)}</p></details>`).join('');
}
let vuelta = 0;
/* El juego de la clase no lleva nota: se avisa de que está terminado y se guarda o se descarga. */
function botones() {
  document.body.classList.toggle('juego', !!nv.estrella); $('entregar').hidden = $('bajar').hidden = !nv.estrella; $('corregir').hidden = !!nv.estrella;
  $('h-asi').textContent = nv.estrella ? 'El juego terminado' : 'Así debe quedar'; $('h-que').textContent = nv.estrella ? 'Los pasos' : 'Qué tienes que hacer';
  $('aviso-reg').textContent = nv.estrella ? 'Tu juego se guarda solo en este ordenador. Al pulsar «He terminado» le llega al profe tu programa, sin tu nombre.' : 'Corrige una inteligencia artificial y se puede equivocar: si no lo ves claro, avisa al profe. Se guardan tu programa y la nota, sin tu nombre.';
}
function tocado() { botones(); $('entregar').textContent = 'He terminado'; vuelta++; $('nota').hidden = true; $('siguiente').hidden = $('saltar').hidden = true; $('corregir').disabled = !listo; $('corregir').className = ''; $('corregir').textContent = 'Corregir'; tareas(); }
function ficha(i) {
  e.nivel = i; nv = DATOS.niveles[i]; desde = Date.now(); $('tareas').replaceChildren(); $('nivel').textContent = nv.titulo; $('meta').textContent = nv.meta;
  tocado(); pasos(); ejemplo.pon(nv, nv.solucion); document.querySelector('.desliza').scrollTop = 0; barra(e.cerrada); guarda();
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
  $('siguiente').hidden = !ok; $('siguiente').textContent = ultimo ? '¡Terminado!' : ESTRELLA[i + 1] ? '¡A por el juego!' : 'Siguiente nivel'; $('siguiente').disabled = ultimo;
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
const suNombre = {};
const conocido = o => o === 'Escenario' || nv.objetos.some(x => x.nombre === o);
const sinNombres = p => Object.fromEntries(Object.entries(p).map(([o, l]) => [suNombre[o] ?? o, l]));
const enTexto = (p, max) => enPalabras(sinNombres(p), limpia).slice(0, max);
const limpia = (op, t) => {
  if (Object.hasOwn(suNombre, t)) return suNombre[t];
  if (typeof t === 'number' || !isNaN(t) || !/^(looks_(say|think)|sensing_ask|operator_|data_|procedures_|event_(broadcast|whenbroadcast))/.test(op)) return t;
  if (JSON.stringify(nv).toLowerCase().includes('"' + String(t).toLowerCase() + '"')) return t;
  if (!escrito.includes(t)) escrito.push(t); return 'texto ' + (escrito.indexOf(t) + 1);
};
/* El servidor hace la pregunta a la IA, guarda la clave y anota el envío. Aquí solo llegan la nota y qué tareas pasan. */
const FRASES = { todo: '¡Funciona como el ejemplo!', casi: 'Pasas de nivel, pero se puede mejorar. Compáralo con el ejemplo.', mal: 'Arregla lo que está en rojo. Tienes la pista debajo.' };
const frase = v => { const n = v.tareas.filter(t => !t).length; return v.nota >= 9 ? FRASES.todo : !aprueba(v.nota) ? FRASES.mal : n ? `Pasas de nivel. Para que sea perfecto te falta${n > 1 ? 'n ' + n + ' cosas' : ' una cosa'}, en amarillo.` : FRASES.casi; };
function paquete(n, max) {
  escrito = []; e.envios = e.envios || {}; e.envios[n] = (e.envios[n] || 0) + 1;
  e.puesto = e.puesto || [...crypto.getRandomValues(new Uint8Array(4))].map(x => x.toString(16).padStart(2, '0')).join(''); guarda();
  Object.keys(ahora.programas).forEach(o => conocido(o) || (suNombre[o] ??= 'nuevo ' + (Object.keys(suNombre).length + 1)));
  return { n: n + 1, programa: enTexto(ahora.programas, max), sueltos: Object.keys(ahora.sueltos).length ? enTexto(ahora.sueltos, 1000) : '', puesto: e.puesto, intento: e.envios[n], seg: Math.round((Date.now() - desde) / 1000) };
}
async function pide(clave) {
  const n = e.nivel; uso.n++; uso.ultima = Date.now(); e.pedidas[n] = (e.pedidas[n] || 0) + 1;
  const r = await fetch('/p/' + DATOS.id + '/api/corrige', { method: 'POST', headers: { 'content-type': 'application/json' }, signal: AbortSignal.timeout(120000), body: JSON.stringify(paquete(n, 5000)) });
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
/* ---------- el juego de la clase ---------- */
// La biblioteca de dibujos y sonidos no está aquí: el botón grande pinta (o graba) uno propio.
document.addEventListener('click', ev => {
  const b = ev.target.closest?.('#editor [class*="action-menu_main-button"]'); if (!b) return;
  ev.stopImmediatePropagation(); ev.preventDefault(); b.parentElement.querySelectorAll('button[class*="action-menu_more-button_"]')[2]?.click();
}, true);
$('entregar').onclick = async () => {
  guardaTodo(); const n = e.nivel, v0 = vuelta;
  if (sinTocar()) return avisa('Aún no has empezado', 'Sigue los pasos con el profe.');
  $('entregar').disabled = true; $('entregar').textContent = 'Enviando…';
  const r = await fetch('/p/' + DATOS.id + '/api/entrega', { method: 'POST', body: JSON.stringify(paquete(n, 12000)), signal: AbortSignal.timeout(10000) }).then(x => x.json()).catch(() => ({ error: 'red' }));
  $('entregar').disabled = false; (e.hechos = e.hechos || {})[n] = true; guarda(); pasos(); if (e.nivel !== n || vuelta !== v0) return;
  $('entregar').textContent = r.ok ? 'Enviado' : 'He terminado';
  avisa('¡Juego terminado!', r.ok ? 'El profe ya puede mirar tu programa. Si lo cambias, envíalo otra vez.' : 'No se ha podido enviar al profe, pero tu juego sigue guardado aquí.'); $('nota').className = 'perfecta';
  if (n < DATOS.niveles.length - 1) { $('siguiente').hidden = $('siguiente').disabled = false; $('siguiente').textContent = 'Otro juego'; }
};
$('bajar').onclick = async () => {
  guardaTodo(); const a = document.createElement('a'); a.href = URL.createObjectURL(await vm.saveProjectSb3());
  a.download = nv.titulo.replace(/[^\p{L}\p{N} ._-]/gu, '').trim() + '.sb3'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 60000);
};
$('siguiente').onclick = () => { if (e.nivel < DATOS.niveles.length - 1) abre(e.nivel + 1); };
$('cero').onclick = () => { $('aviso').hidden = false; $('no').focus(); }; $('no').onclick = () => { $('aviso').hidden = true; };
$('si').onclick = () => { $('aviso').hidden = true; cambio = cambio.then(async () => { delete trabajo[e.nivel]; try { localStorage.removeItem(cajon(e.nivel)); } catch { /* nada */ } ficha(e.nivel); await carga(deCero(e.nivel)); }); };
addEventListener('keydown', ev => { if (ev.key === 'Escape') $('aviso').hidden = true; });

/* ---------- arranque ---------- */
async function empieza(d) {
  if (d?.e) { e = d.e; Object.assign(trabajo, d.trabajo); } if (!DATOS.niveles[e.nivel]) e.nivel = 0;
  $('tirador').hidden = false; ficha(e.nivel);
  await monta(); barra(e.cerrada); trasCargar(); $('carga').hidden = true; globalThis.PRUEBA.lista = true;
}
const hot = globalThis.claude?.hot; hot?.snapshot?.(() => { guardaTodo(); return { e, trabajo }; });
globalThis.PRUEBA = { store: () => estado.store, abre, mio, vm: () => vm, nv: () => nv, estado: () => e, pon: p => carga(aProyecto(nv, p, DIB, FON, mete)), guarda: guardaTodo };
if (hot?.ready) hot.ready(empieza); else empieza(hot?.data);
