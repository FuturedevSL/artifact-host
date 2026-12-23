{
const $ = id => document.getElementById(id);
/* Límites en cada ordenador (el servidor tiene los suyos). */
const LIMITE = { espera: 30000, porDia: 30 };
const lee = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
const pon = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
const HOY = new Date().toLocaleDateString('sv');
const coma = n => String(n).replace('.', ',');

const { py, corta, calla, vive, muestra } = Python({ avisa: s => { $('estado').textContent = s; } });

/* ---------- clase y nivel ---------- */
const C = globalThis.NIVELES;
let e, i = 0, nv, uso = lee('py-uso') || {}, ocupado = false, marca;
if (uso.dia !== HOY) uso = { dia: HOY, n: 0, ultima: 0 };
const clave = () => 'py-' + C.id, guarda = () => { pon(clave(), e); pon('py-uso', uso); };
const abierto = n => n === 0 || e.llave.includes(n) || (e.nota[n - 1] ?? 0) > 5 || Boolean(e.saltados?.[n - 1]) || Boolean(e.hechos?.[n - 1]);
const cm = CodeMirror($('codigo'), { mode: 'python', lineNumbers: true, indentUnit: 4, matchBrackets: true, autoCloseBrackets: true, lineWrapping: true, inputStyle: 'contenteditable',
  extraKeys: { Tab: c => c.somethingSelected() ? c.indentSelection('add') : c.replaceSelection('    '), 'Shift-Tab': 'indentLess', 'Ctrl-Enter': () => $('ejecutar').click(), 'Cmd-Enter': () => $('ejecutar').click() } });
cm.getInputField().setAttribute('aria-label', 'Tu programa');

function empieza() {
  $('titulo').textContent = C.titulo; document.querySelector('main').hidden = $('cero').hidden = false;
  e = lee(clave()) || { i: 0, codigo: {}, nota: {}, frase: {}, visto: {}, intentos: {}, seg: {}, llave: [], puesto: [...crypto.getRandomValues(new Uint8Array(4))].map(x => x.toString(16).padStart(2, '0')).join('') };
  va(abierto(e.i) ? e.i : 0);
}
function va(n) {
  calla(); $('saltar').hidden = true; $('corregir').textContent = 'Corregir';
  i = e.i = n; nv = C.niveles[n]; document.body.classList.toggle('proyecto', !!nv.estrella); marca = Date.now(); guarda();
  cm.setValue(e.codigo[n] ?? nv.inicial); cm.clearHistory(); setTimeout(() => cm.refresh());
  $('cual').textContent = `${nv.estrella ? 'El proyecto' : `Nivel ${n + 1} de ${C.niveles.length}`} · unos ${nv.min} min`;
  $('nivel').textContent = nv.titulo; $('pide').textContent = nv.pide; $('idea').textContent = nv.idea || ''; $('idea').hidden = !nv.idea;
  if (nv.estrella) return proyecto();
  $('asi').textContent = nv.libre ? 'Un ejemplo' : 'Así debe quedar';
  $('entregar').hidden = $('bajar').hidden = $('ver').hidden = true; $('corregir').hidden = $('h-pistas').hidden = $('pistas').hidden = $('muestra').hidden = false; $('h-tareas').textContent = 'Tiene que cumplir'; $('aviso-ia').textContent = AVISO_IA;
  $('tareas').replaceChildren(...nv.tareas.map(t => Object.assign(document.createElement('li'), { textContent: t.texto })));
  const q = document.createElement('p'); q.hidden = true;
  $('pistas').replaceChildren(...nv.pistas.map((p, k) => { const b = document.createElement('button'); b.textContent = `Pista ${k + 1}`; b.setAttribute('aria-expanded', 'false');
    b.onclick = () => { const cierra = b.getAttribute('aria-expanded') === 'true'; $('pistas').querySelectorAll('button').forEach(x => x.setAttribute('aria-expanded', 'false')); q.hidden = cierra; if (!cierra) { b.setAttribute('aria-expanded', 'true'); q.textContent = p; } }; return b; }), q);
  $('lienzo').hidden = true; $('salida').hidden = false; $('salida').textContent = 'Aquí sale lo que hace tu programa.';
  $('lienzo2').hidden = true; $('salida2').hidden = false; $('salida2').textContent = 'Cargando…';
  $('entradas').value = (nv.entradas || []).join('\n'); cajaInput(); pasos();
  n in e.nota ? pinta1(e.nota[n], e.frase[n], e.fallos?.[n] || []) : $('nota').hidden = true;
  const este = nv; py('ejecutar', nv.solucion, JSON.stringify(nv.entradas || [])).then(r => { if (este === nv) { nv.esperado = r; muestra(r, $('lienzo2'), $('salida2')); } }, () => {});
}
/* El proyecto de la clase: el nivel de la estrella. No lleva nota. Los pasos los enseña el profe en el proyector. */
const AVISO_IA = 'Corrige una inteligencia artificial y se puede equivocar: si no lo ves claro, avisa al profe. Se guardan tu código y tu nota. No escribas tu nombre ni datos personales.';
function proyecto() {
  $('corregir').hidden = $('h-pistas').hidden = $('pistas').hidden = $('muestra').hidden = $('caja-input').hidden = $('nota').hidden = true; $('entregar').hidden = $('bajar').hidden = $('ver').hidden = false;
  $('asi').textContent = 'El proyecto terminado'; $('ver').textContent = 'Verlo en marcha'; $('h-tareas').textContent = 'Los pasos'; $('entregar').textContent = 'He terminado';
  $('aviso-ia').textContent = 'Tu proyecto se guarda solo en este ordenador. Al pulsar «He terminado» le llega al profe tu código. No escribas tu nombre ni datos personales.';
  $('tareas').replaceChildren(...nv.tareas.map((t, k) => { const li = document.createElement('li'), d = document.createElement('details'), s = document.createElement('summary'), p = document.createElement('p'), num = document.createElement('span'); num.textContent = k + 1; s.append(num, t.texto); p.textContent = t.pista; d.append(s, p); li.append(d); return li; }));
  $('lienzo').hidden = $('lienzo2').hidden = true; $('salida').hidden = false; $('salida').textContent = 'Aquí sale lo que hace tu programa.'; pasos();
}
async function enMarcha(codigo, sitio, mio) {
  ocupa(true, 'En marcha…'); $('ejecutar').disabled = $('ver').disabled = false;
  const este = nv, r = await vive(codigo, sitio).catch(() => { if (este === nv) { sitio.pre.hidden = false; sitio.pre.textContent = 'Programa parado. ¿Hay un bucle que no termina?'; } return {}; });
  return r.parado ? null : (mio && senala(r.error), ocupa(false), r);
}
$('ver').onclick = () => { $('muestra').hidden = false; $('ver').textContent = 'Verlo otra vez'; enMarcha(nv.solucion, { cv: $('lienzo2'), pre: $('salida2') }); };
$('entregar').onclick = async () => {
  const cod = cm.getValue(), n = i, este = nv;
  if (!cod.trim() || cod.trim() === nv.inicial.trim()) return ensena(null, 'Todavía no has cambiado nada. Sigue los pasos con el profe.');
  if (cod.length > 12000) return ensena(null, 'Tu programa es demasiado largo para enviarlo. Descárgalo y enséñaselo al profe.');
  $('entregar').disabled = true; tiempo(); const r = await manda(n, { programa: cod }, 'entrega').catch(() => ({}));
  $('entregar').disabled = false; (e.hechos ||= {})[n] = true; guarda(); if (este !== nv) return; pasos();
  if (r.ok) $('entregar').textContent = 'Enviado';
  ensena(null, r.ok ? '¡Proyecto terminado! El profe ya puede mirar tu código. Si lo cambias, envíalo otra vez.' : 'No se ha podido enviar al profe, pero tu proyecto sigue guardado aquí.'); $('nota').className = 'perfecta';
};
$('bajar').onclick = () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([cm.getValue()], { type: 'text/x-python' })); a.download = nv.titulo.replace(/[^\p{L}\p{N} ._-]/gu, '').trim() + '.py'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); };
const ASTRO = '<svg class="astro" viewBox="0 0 24 24"><path d="M12 1.800l3.100 6.500 7.100 .9-5.200 4.900 1.300 7.100L12 17.700l-6.300 3.500L7 14.100 1.800 9.200l7.100-.9z" fill="currentColor" stroke="currentColor" stroke-width="1.600" stroke-linejoin="round"/></svg>';
function pasos() {
  $('pasos').replaceChildren(...C.niveles.map((n, k) => {
    const b = document.createElement('button'); b.textContent = k + 1; const ok = (e.nota[k] ?? 0) > 5, si = abierto(k);
    const salto = !(k in e.nota) && e.saltados?.[k]; b.className = !si ? 'cerrado' : salto ? 'saltado' : color(e.nota[k]); if (k === i) b.setAttribute('aria-current', 'step');
    b.setAttribute('aria-label', `Nivel ${k + 1}${e.nota[k] >= 9 ? ', perfecto' : ok ? ', aprobado, falta algo' : salto ? ', saltado, sin nota' : si ? '' : ', cerrado'}`);
    if (n.estrella) { b.innerHTML = ASTRO; b.className = `estrella ${si ? '' : 'cerrado'} ${e.hechos?.[k] ? 'hecho' : ''}`; b.setAttribute('aria-label', `El proyecto: ${n.titulo}${!si ? ', cerrado' : e.hechos?.[k] ? ', terminado' : ''}`); }
    b.onclick = ev => { if (!abierto(k)) { if (ev.detail < 3) return; e.llave.push(k); } tiempo(); va(k); };   // llave del profe: tres clics
    return b;
  }));
  $('siguiente').hidden = !(((e.nota[i] ?? 0) > 5 || e.hechos?.[i]) && i < C.niveles.length - 1); $('siguiente').textContent = C.niveles[i + 1]?.estrella ? (nv.estrella ? 'Otro proyecto' : '¡A por el proyecto!') : 'Siguiente nivel';
}
function tiempo() { if (marca && !document.hidden) e.seg[i] = (e.seg[i] || 0) + Math.min(600, (Date.now() - marca) / 1000); marca = Date.now(); guarda(); }
document.addEventListener('visibilitychange', () => { if (!C) return; if (document.hidden) { e.seg[i] = (e.seg[i] || 0) + Math.min(600, (Date.now() - marca) / 1000); guarda(); } marca = Date.now(); });
const cajaInput = () => { $('caja-input').hidden = nv.estrella || !/\binput\s*\(/.test(cm.getValue()); };
const entradas = () => $('entradas').value ? $('entradas').value.split('\n') : [];
cm.on('change', () => { if (!C) return; e.codigo[i] = cm.getValue(); guarda(); cajaInput(); limpia(); if (nv.estrella) $('entregar').textContent = 'He terminado'; });
let mala = null; const limpia = () => { if (mala !== null) cm.removeLineClass(mala, 'background', 'malo'); mala = null; };
const senala = err => { limpia(); if (err?.linea) { mala = err.linea - 1; cm.addLineClass(mala, 'background', 'malo'); } };
/* Verde: perfecto. Amarillo: pasa, pero falta algo. Rojo: todavía no. Siempre con icono y texto, no solo color. */
const color = n => n == null ? '' : n >= 9 ? 'perfecta' : n > 5 ? 'casi' : 'mal';
function ensena(nota, frase) {
  const n = $('nota'); n.hidden = false; n.className = color(nota);
  n.children[0].textContent = nota == null ? '' : `${coma(nota)} / 10`; n.children[1].textContent = frase;
}

$('ejecutar').onclick = async () => {
  if (nv.estrella) return enMarcha(cm.getValue(), { cv: $('lienzo'), pre: $('salida') }, true);
  if (ocupado) return; ocupa(true, 'Ejecutando…');
  try { const r = await py('ejecutar', cm.getValue(), JSON.stringify(entradas())); muestra(r, $('lienzo'), $('salida'), true); senala(r.error); $('estado').textContent = ''; }
  catch { $('salida').hidden = false; $('salida').textContent = 'Programa parado.'; }
  ocupa(false);
};
$('parar').onclick = () => { corta(); if (nv.estrella) ocupa(false); };
function ocupa(v, t) { ocupado = v; $('ejecutar').disabled = $('corregir').disabled = v; $('parar').hidden = !v; if (t) $('estado').textContent = t; else if ($('estado').textContent.endsWith('…')) $('estado').textContent = ''; }

/* ---------- corregir: decide la IA del servidor. Aquí solo llegan la nota y qué tareas pasan. ---------- */
const FRASES = { todo: '¡Perfecto! Hace todo lo que se pide.', casi: 'Pasas de nivel, pero se puede mejorar. Compáralo con cómo debe quedar.', mal: 'Arregla lo que está en rojo en «Tiene que cumplir». Prueba con una pista.' };
const fraseDe = (nota, n) => nota >= 9 ? FRASES.todo : !(nota > 5) ? FRASES.mal : n ? `Pasas de nivel. Para que sea perfecto te falta${n > 1 ? 'n ' + n + ' cosas' : ' una cosa'}, en amarillo.` : FRASES.casi;
const AVISOS = { limite: 'Hoy ya no quedan correcciones. Avisa a tu profe.', espera: 'Vas muy rápido. Espera unos segundos y prueba otra vez.', ocupado: 'Hay muchas correcciones a la vez. Espera un poco y prueba otra vez.', niveles: 'Los niveles han cambiado. Recarga la página.', otro: 'No se ha podido corregir. Prueba otra vez en un momento.' };
/* La IA no contesta o da error: se puede reintentar o saltar el nivel, que se queda sin nota. */
function sinIA(n) {
  const pasado = (e.nota[n] ?? 0) > 5;
  ensena(null, 'La IA no contesta. No es culpa tuya: prueba otra vez' + (pasado ? '.' : ' o salta el nivel, que se queda sin nota.'));
  $('corregir').textContent = 'Reintentar'; $('saltar').hidden = pasado; $('saltar').textContent = n === C.niveles.length - 1 ? 'Terminar sin nota' : 'Saltar nivel';
}
$('saltar').onclick = async () => {
  const n = i; $('saltar').disabled = true;
  // El servidor solo deja saltar si la IA ha fallado. Si no se llega ni al servidor, se salta igual.
  const r = await fetch(`/p/${C.id}/api/salta`, { method: 'POST', body: JSON.stringify({ n: n + 1, puesto: e.puesto }), signal: AbortSignal.timeout(10000) }).then(x => x.json()).catch(() => ({ ok: true }));
  $('saltar').disabled = false; if (i !== n) return;
  $('saltar').hidden = true; $('corregir').textContent = 'Corregir';
  if (!r.ok) return ensena(null, 'La IA ya funciona. Pulsa «Corregir» otra vez.');
  (e.saltados ||= {})[n] = true; guarda(); tiempo();
  if (n < C.niveles.length - 1) { va(n + 1); document.querySelector('.desliza').scrollTop = 0; } else { pasos(); ensena(null, 'Terminado sin nota. Tu programa está guardado y el profe lo puede mirar.'); }
};
const resume = r => JSON.stringify({ escribe: r.salida.slice(0, 1200), dibuja: r.ops.slice(0, 40).map(o => o.t === 'f' ? { t: 'f', c: o.c } : o), cosas_dibujadas: r.ops.length }).slice(0, 6000);
async function manda(n, datos, accion = 'corrige') {
  e.intentos[n] = (e.intentos[n] || 0) + 1; guarda();
  const r = await fetch(`/p/${C.id}/api/${accion}`, { method: 'POST', headers: { 'content-type': 'application/json' }, signal: AbortSignal.timeout(120000), body: JSON.stringify({ n: n + 1, puesto: e.puesto, intento: e.intentos[n], seg: Math.round(e.seg[n] || 0), ...datos }) });
  const v = await r.json(); if (v.error) throw { code: v.error }; return v;
}
$('corregir').onclick = async () => {
  if (ocupado) return;
  const cod = cm.getValue(), n = i, este = nv;
  if (!cod.trim() || cod.trim() === nv.inicial.trim()) return ensena(null, 'Todavía no has cambiado nada. Empieza por la pista 1.');
  if (cod.length > 6000) return ensena(null, 'Tu programa es demasiado largo para corregirlo. Quita lo que no haga falta.');
  if (e.visto[n]?.[cod]) return pinta1(...e.visto[n][cod]);
  if (uso.ultima > Date.now()) uso.ultima = 0;
  const falta = Math.ceil((LIMITE.espera - (Date.now() - uso.ultima)) / 1000);
  if (falta > 0) return ensena(null, `Repásalo un poco más. Podrás corregir en ${falta} segundos.`);
  if (uso.n >= LIMITE.porDia) return ensena(null, AVISOS.limite);
  ocupa(true); $('corregir').textContent = 'Corrigiendo…'; $('nota').hidden = $('saltar').hidden = true; tiempo(); let pedido = false, roto = false;
  try {
    const r = await py('corregir', cod, JSON.stringify({ tareas: nv.tareas, solucion: nv.solucion, inicial: nv.inicial, entradas: nv.entradas || [] }));
    muestra(r, $('lienzo'), $('salida')); senala(r.error);
    if (r.error) {
      const donde = `${r.error.tipo}${r.error.linea ? ' en la línea ' + r.error.linea : ''}`;
      manda(n, { programa: cod, error: `${donde}${r.error.msg ? ': ' + r.error.msg : ''}`.slice(0, 400) }).catch(() => {});
      return ensena(null, `Todavía no arranca: ${donde}. ${r.error.ayuda}`);
    }
    uso.n++; uso.ultima = Date.now(); guarda(); pedido = true;
    const v = await manda(n, { programa: cod, produce: resume(r), comprobaciones: r.tareas.map(t => ({ ok: t.ok, detalle: t.detalle || '' })) });
    const fallos = este.tareas.map(t => t.texto).filter((_, k) => !v.tareas[k]), frase = fraseDe(v.nota, fallos.length);
    (e.visto[n] ||= {})[cod] = [v.nota, frase, fallos];
    if (!(e.nota[n] > v.nota)) { e.nota[n] = v.nota; e.frase[n] = frase; (e.fallos ||= {})[n] = fallos; }
    guarda(); if (este === nv) { pinta1(v.nota, frase, fallos); $('tareas').querySelector('.casi,.mal')?.scrollIntoView({ block: 'center' }); }
  } catch (x) {
    roto = pedido && (!x?.code || x.code === 'ia');
    if (roto) { uso.n--; uso.ultima = 0; guarda(); if (este === nv) sinIA(n); }   // un fallo de la IA no gasta intentos ni obliga a esperar
    else ensena(null, x === 'parado' ? 'Tu programa tarda demasiado. ¿Hay un bucle que no termina?' : AVISOS[x?.code] || AVISOS.otro);
  } finally { if (!roto || este !== nv) $('corregir').textContent = 'Corregir'; ocupa(false); }
};
function pinta1(nota, frase, fallos) {
  ensena(nota, frase); pasos();
  [...$('tareas').children].forEach((li, k) => { const falta = fallos.includes(nv.tareas[k].texto); li.className = falta ? (nota > 5 ? 'casi' : 'mal') : 'hecha'; li.textContent = (falta ? 'Te falta: ' : '') + nv.tareas[k].texto; });
}
$('siguiente').onclick = () => { tiempo(); va(i + 1); document.querySelector('.desliza').scrollTop = 0; };

/* ---------- arranque ---------- */
function pregunta(t) { $('aviso').hidden = false; $('aviso').querySelector('p').textContent = t; $('no').focus(); return new Promise(s => { $('si').onclick = () => { $('aviso').hidden = true; s(true); }; $('no').onclick = () => { $('aviso').hidden = true; s(false); }; }); }
$('reiniciar').onclick = async () => { if (await pregunta('¿Borrar tu código de este nivel y volver al del principio?')) cm.setValue(nv.inicial); };
$('cero').onclick = async () => { if (await pregunta(`¿Borrar todo lo hecho en esta clase en este ordenador?${C.niveles.some(n => n.estrella) ? ' También el proyecto.' : ''}`)) { try { localStorage.removeItem(clave()); } catch {} marca = 0; empieza(); } };
$('estado').textContent = 'Preparando Python…'; empieza();
}
