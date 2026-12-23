/* Dibuja un programa con el aspecto de los bloques de Scratch, para el proyector. */
(function (raiz) {
'use strict';
const { CATALOGO } = raiz.Motor, { NOMBRES, VALOR, esCadena } = raiz.Proyecto;
const COLOR = { motion: ['#4c97ff', '#3373cc'], looks: ['#9966ff', '#774dcb'], sound: ['#cf63cf', '#bd42bd'], event: ['#ffbf00', '#cc9900'], control: ['#ffab19', '#cf8b17'], sensing: ['#5cb1d6', '#2e8eb8'], operator: ['#59c059', '#389438'], data: ['#ff8c1a', '#db6e00'], lista: ['#ff661a', '#e64d00'] };
const LISTA = /^data_(addtolist|deletealloflist|itemoflist|lengthoflist|listcontainsitem)$/;
const BANDERA = '<svg class="bandera" viewBox="0 0 24 24"><path d="M5 2v20" stroke="#2f7d32" stroke-width="2.600" stroke-linecap="round"/><path d="M6 3q5-2.500 8 0t7 0v10q-4 2.500-7 0t-8 0z" fill="#4cbf56" stroke="#2f7d32" stroke-width="1.400"/></svg>';
const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const tinte = op => { const [c, d] = COLOR[LISTA.test(op) ? 'lista' : op.split('_')[0]] || COLOR.control; return `--c:${c};--d:${d}`; };
/* Lo que se lee en un bloque: su nombre, con los huecos rellenos. */
function texto(b) {
  const [op, ...args] = b, tipos = CATALOGO[op] || []; let k = 0;
  const huecos = args.map((a, i) => [a, tipos[i]?.[1]]).filter(([a, t]) => t !== 's' && !esCadena(a));
  if (op === 'data_variable') return esc(args[0]);
  return esc(NOMBRES[op] ?? op).replace('bandera verde', BANDERA).replace(/%/g, () => hueco(...(huecos[k++] || ['', 't'])));
}
function hueco(a, tipo) {
  if (Array.isArray(a)) return `<span class="${/^(sensing_(touching|key|mousedown)|operator_(gt|lt|equals|and|or|not|contains)|data_listcontains)/.test(a[0]) ? 'pico' : 'bola'}" style="${tinte(a[0])}">${texto(a)}</span>`;
  if (tipo === 'b') return '<span class="pico vacio"></span>';
  const v = esc(VALOR[a] ?? a ?? '') || '&nbsp;';
  return /^(f|m|var|lis|msg|msgf)$/.test(tipo) ? `<span class="lista">${v} ▾</span>` : `<span class="dato">${v}</span>`;
}
/* Todos los bloques en orden, cada uno con lo que dice y lo hondo que está. */
const enFila = (l, hondo = 0) => l.flatMap(b => [{ b, clave: hondo + texto(b) }, ...b.slice(1).filter(esCadena).flatMap(x => enFila(x, hondo + 1))]);
function bloque(b, nuevos, i) {
  const dentro = b.slice(1).filter((a, k) => CATALOGO[b[0]]?.[k]?.[1] === 's'), nuevo = nuevos.has(b) ? ' nuevo' : '';
  return `<div class="bloque${i === 0 && /^(event_when|control_start_as)/.test(b[0]) ? ' gorro' : ''}${nuevo}" style="${tinte(b[0])}"><div class="fila">${texto(b)}</div>${dentro.map((l, k) => `${k ? '<div class="fila">si no</div>' : ''}<div class="dentro">${pila(l || [], nuevos, 1)}</div>`).join('')}${dentro.length ? '<div class="pata"></div>' : ''}</div>`;
}
const pila = (l, nuevos, desde = 0) => l.map((b, i) => bloque(b, nuevos, i + desde)).join('');
/* Los programas que cambian de un paso a otro, con lo nuevo marcado. */
raiz.dibujaBloques = (antes, ahora) => Object.entries(ahora).map(([objeto, pilas]) => {
  // Cada objeto se copia: dos bloques iguales tienen que ser cosas distintas para marcarlos por separado.
  pilas = JSON.parse(JSON.stringify(pilas));
  const viejos = (antes?.[objeto] || []).flatMap(p => enFila(p)), filas = pilas.flatMap(p => enFila(p));
  const quedan = raiz.iguales(viejos.map(x => x.clave), filas.map(x => x.clave)), nuevos = new Set(filas.filter((_, i) => !quedan.has(i)).map(x => x.b));
  const cambian = pilas.filter(p => enFila(p).some(x => nuevos.has(x.b)));
  return cambian.length ? `<section><h3>${esc(objeto)}</h3><div class="pilas">${cambian.map(p => `<div class="pila">${pila(p, nuevos)}</div>`).join('')}</div></section>` : '';
}).join('');
})(globalThis);
