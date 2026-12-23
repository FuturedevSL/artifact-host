/* Los pasos del proyecto, uno a uno y en grande, para enseñarlos en el proyector.
   Cada app pone VISTA: { marca(nivel), pinta(sitio, antes, ahora), ejemplo(nivel, programa) }. */
{
const $ = id => document.getElementById(id), VISTA = globalThis.VISTA;
const PROYECTOS = globalThis.NIVELES.niveles.filter(n => n.estrella);
let p = 0, i = 0;
/* Qué líneas de «ahora» ya estaban en «antes», en el mismo orden. */
globalThis.iguales = (antes, ahora) => {
  const t = Array.from({ length: antes.length + 1 }, () => new Array(ahora.length + 1).fill(0));
  for (let a = antes.length - 1; a >= 0; a--) for (let b = ahora.length - 1; b >= 0; b--) t[a][b] = antes[a] === ahora[b] ? t[a + 1][b + 1] + 1 : Math.max(t[a + 1][b], t[a][b + 1]);
  const s = new Set(); for (let a = 0, b = 0; a < antes.length && b < ahora.length;) antes[a] === ahora[b] ? (s.add(b), a++, b++) : t[a + 1][b] >= t[a][b + 1] ? a++ : b++;
  return s;
};
/* La letra más grande con la que cabe todo. */
function ajusta() {
  const s = $('programa'); if (!s.childElementCount) return;
  const cabe = m => { s.style.fontSize = m + 'px'; return s.scrollHeight <= s.clientHeight + 1 && s.scrollWidth <= s.clientWidth + 1; };
  let a = 13, b = 46; while (b - a > .5) { const m = (a + b) / 2; cabe(m) ? a = m : b = m; }
  if (cabe(a)) s.scrollTop = 0; else s.querySelector('.nuevo')?.scrollIntoView({ block: 'center' });
}
/* Paso 0: el proyecto terminado. */
function va(k) {
  const nv = PROYECTOS[p], pasos = nv.tareas; i = Math.max(0, Math.min(pasos.length, k)); const t = pasos[i - 1];
  document.body.classList.toggle('portada', !t);
  $('titulo').textContent = t ? t.texto : nv.titulo; $('num').textContent = t ? i : '★';
  $('explica').textContent = t ? t.explica || '' : VISTA.pide(nv); $('explica').hidden = !$('explica').textContent;
  $('pista').hidden = !t; $('comprueba').hidden = !t?.comprueba;
  if (t) { $('pista').lastChild.textContent = t.pista; $('comprueba').lastChild.textContent = t.comprueba || ''; }
  $('programa').replaceChildren(); if (t) VISTA.pinta($('programa'), i > 1 ? pasos[i - 2].programa : nv.inicial, t.programa);
  VISTA.ejemplo(nv, t ? t.programa : nv.solucion);
  $('puntos').replaceChildren(...[nv, ...pasos].map((x, n) => { const b = document.createElement('button'); b.textContent = n || '★'; b.setAttribute('aria-label', n ? `Paso ${n}: ${x.texto}` : 'Cómo queda'); if (n === i) b.setAttribute('aria-current', 'step'); b.onclick = () => va(n); return b; }));
  $('antes').disabled = i === 0; $('despues').disabled = i === pasos.length;
  $('juegos').hidden = PROYECTOS.length < 2;
  $('juegos').replaceChildren(...PROYECTOS.map((x, n) => { const b = document.createElement('button'); b.textContent = x.titulo; if (n === p) b.setAttribute('aria-current', 'true'); b.onclick = () => { p = n; va(0); }; return b; }));
  history.replaceState(null, '', `${location.pathname}#${p + 1}.${i}`); ajusta();
}
$('antes').onclick = () => va(i - 1); $('despues').onclick = () => va(i + 1);
$('grande-todo').onclick = () => document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen();
document.addEventListener('fullscreenchange', () => { $('grande-todo').textContent = document.fullscreenElement ? 'Salir de pantalla completa' : 'Pantalla completa'; });
addEventListener('keydown', ev => {
  if (ev.ctrlKey || ev.metaKey || ev.altKey || /^(INPUT|TEXTAREA)$/.test(ev.target.tagName)) return;
  // Con las flechas se juega si se ha pulsado en el ejemplo; el mando del proyector manda siempre AvPág y RePág.
  const flechas = !ev.target.closest('#muestra');
  const d = ev.key === 'PageDown' || flechas && ev.key === 'ArrowRight' ? 1 : ev.key === 'PageUp' || flechas && ev.key === 'ArrowLeft' ? -1 : 0;
  if (d) { ev.preventDefault(); va(i + d); } else if (ev.key === 'Escape') document.activeElement.blur();
});
addEventListener('resize', ajusta); document.fonts?.ready.then(ajusta);
addEventListener('DOMContentLoaded', () => { const [, a, b] = /^#(\d+)\.(\d+)$/.exec(location.hash) || [, 1, 0]; p = Math.min(PROYECTOS.length, Math.max(1, a)) - 1; va(+b); });
}
