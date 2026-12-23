/* Motor de los niveles: catálogo de bloques, intérprete y corrector.
   Sirve igual en la página y en Node (probar.mjs). Sin red ni dependencias.
   Un programa se escribe como listas: ['control_forever', [ ['motion_changeyby', -5] ]].
   Los argumentos van en el orden de CATALOGO. */
(function (raiz) {
'use strict';
// tipos: n número, t texto, b condición, s bloques dentro, f desplegable propio,
// m desplegable en hueco [sombra, campo], var variable, lis lista, msg / msgf mensaje
const N = (k, d) => [k, 'n', d], T = (k, d) => [k, 't', d], B = k => [k, 'b', null], S = k => [k, 's', null];
const F = (k, d) => [k, 'f', d], M = (k, sombra, campo, d) => [k, 'm', d, sombra, campo], V = k => [k, 'var', null], L = k => [k, 'lis', null];
const CATALOGO = {
  motion_movesteps: [N('STEPS', 10)], motion_turnright: [N('DEGREES', 15)], motion_turnleft: [N('DEGREES', 15)],
  motion_goto: [M('TO', 'motion_goto_menu', 'TO', '_random_')], motion_gotoxy: [N('X', 0), N('Y', 0)],
  motion_glideto: [N('SECS', 1), M('TO', 'motion_glideto_menu', 'TO', '_random_')],
  motion_glidesecstoxy: [N('SECS', 1), N('X', 0), N('Y', 0)],
  motion_pointindirection: [N('DIRECTION', 90)], motion_pointtowards: [M('TOWARDS', 'motion_pointtowards_menu', 'TOWARDS', '_mouse_')],
  motion_changexby: [N('DX', 10)], motion_setx: [N('X', 0)], motion_changeyby: [N('DY', 10)], motion_sety: [N('Y', 0)],
  motion_ifonedgebounce: [], motion_setrotationstyle: [F('STYLE', 'left-right')],
  motion_xposition: [], motion_yposition: [], motion_direction: [],
  looks_sayforsecs: [T('MESSAGE', '¡Hola!'), N('SECS', 2)], looks_say: [T('MESSAGE', '¡Hola!')],
  looks_thinkforsecs: [T('MESSAGE', 'Umm...'), N('SECS', 2)], looks_think: [T('MESSAGE', 'Umm...')],
  looks_switchcostumeto: [M('COSTUME', 'looks_costume', 'COSTUME', '')], looks_nextcostume: [],
  looks_changesizeby: [N('CHANGE', 10)], looks_setsizeto: [N('SIZE', 100)],
  looks_changeeffectby: [F('EFFECT', 'COLOR'), N('CHANGE', 25)], looks_seteffectto: [F('EFFECT', 'COLOR'), N('VALUE', 0)],
  looks_cleargraphiceffects: [], looks_show: [], looks_hide: [], looks_size: [],
  sound_play: [M('SOUND_MENU', 'sound_sounds_menu', 'SOUND_MENU', 'pop')], sound_playuntildone: [M('SOUND_MENU', 'sound_sounds_menu', 'SOUND_MENU', 'pop')],
  event_whenflagclicked: [], event_whenkeypressed: [F('KEY_OPTION', 'space')], event_whenthisspriteclicked: [],
  event_whenbroadcastreceived: [['BROADCAST_OPTION', 'msgf', null]],
  event_broadcast: [['BROADCAST_INPUT', 'msg', null]], event_broadcastandwait: [['BROADCAST_INPUT', 'msg', null]],
  control_wait: [N('DURATION', 1)], control_repeat: [N('TIMES', 10), S('SUBSTACK')], control_forever: [S('SUBSTACK')],
  control_if: [B('CONDITION'), S('SUBSTACK')], control_if_else: [B('CONDITION'), S('SUBSTACK'), S('SUBSTACK2')],
  control_wait_until: [B('CONDITION')], control_repeat_until: [B('CONDITION'), S('SUBSTACK')], control_stop: [F('STOP_OPTION', 'all')],
  control_start_as_clone: [], control_create_clone_of: [M('CLONE_OPTION', 'control_create_clone_of_menu', 'CLONE_OPTION', '_myself_')], control_delete_this_clone: [],
  sensing_touchingobject: [M('TOUCHINGOBJECTMENU', 'sensing_touchingobjectmenu', 'TOUCHINGOBJECTMENU', '_mouse_')],
  sensing_distanceto: [M('DISTANCETOMENU', 'sensing_distancetomenu', 'DISTANCETOMENU', '_mouse_')],
  sensing_keypressed: [M('KEY_OPTION', 'sensing_keyoptions', 'KEY_OPTION', 'space')], sensing_mousedown: [], sensing_mousex: [], sensing_mousey: [],
  sensing_timer: [], sensing_resettimer: [],
  operator_add: [N('NUM1', ''), N('NUM2', '')], operator_subtract: [N('NUM1', ''), N('NUM2', '')], operator_multiply: [N('NUM1', ''), N('NUM2', '')], operator_divide: [N('NUM1', ''), N('NUM2', '')],
  operator_random: [N('FROM', 1), N('TO', 10)], operator_gt: [T('OPERAND1', ''), T('OPERAND2', '50')], operator_lt: [T('OPERAND1', ''), T('OPERAND2', '50')], operator_equals: [T('OPERAND1', ''), T('OPERAND2', '50')],
  operator_and: [B('OPERAND1'), B('OPERAND2')], operator_or: [B('OPERAND1'), B('OPERAND2')], operator_not: [B('OPERAND')],
  operator_join: [T('STRING1', 'manzana '), T('STRING2', 'banana')], operator_mod: [N('NUM1', ''), N('NUM2', '')], operator_round: [N('NUM', '')],
  data_variable: [V('VARIABLE')], data_setvariableto: [V('VARIABLE'), T('VALUE', '0')], data_changevariableby: [V('VARIABLE'), N('VALUE', 1)],
  data_showvariable: [V('VARIABLE')], data_hidevariable: [V('VARIABLE')],
  data_addtolist: [T('ITEM', 'cosa'), L('LIST')], data_deletealloflist: [L('LIST')], data_itemoflist: [N('INDEX', 1), L('LIST')], data_lengthoflist: [L('LIST')], data_listcontainsitem: [L('LIST'), T('ITEM', 'cosa')]
};
const SOMBREROS = ['event_whenflagclicked', 'event_whenkeypressed', 'event_whenthisspriteclicked', 'event_whenbroadcastreceived', 'control_start_as_clone'];
const PARAR = {}; // señal interna: termina el programa

const num = v => { if (v === true) return 1; const n = Number(v); return Number.isFinite(n) ? n : 0; };
const acota = (v, a, b) => Math.min(b, Math.max(a, v));
const igual = (a, b) => { const x = Number(a), y = Number(b); return String(a).trim() !== '' && String(b).trim() !== '' && !isNaN(x) && !isNaN(y) ? x === y : String(a).toLowerCase() === String(b).toLowerCase(); };
const compara = (a, b) => { const x = Number(a), y = Number(b); return String(a).trim() !== '' && String(b).trim() !== '' && !isNaN(x) && !isNaN(y) ? x - y : String(a).toLowerCase().localeCompare(String(b).toLowerCase()); };

class Motor {
  /* def: nivel (objetos, variables, listas). programas: {objeto: [programa, ...]} */
  constructor(def, programas, op = {}) {
    this.def = def; this.programas = programas; this.op = op;
    this.azar = op.semilla == null ? Math.random : semilla(op.semilla);
    this.reinicia();
  }
  reinicia() {
    this.t = 0; this.cron = 0; this.hilos = []; this.registro = []; this.teclas = new Set(); this.raton = { x: 0, y: 0, abajo: false };
    this.vars = {}; this.listas = {}; this.ocultas = new Set();
    for (const v of this.def.variables || []) this.vars[v] = 0;
    for (const v of this.def.listas || []) this.listas[v] = [];
    this.objs = this.def.objetos.map(o => ({
      nombre: o.nombre, def: o, x: o.x || 0, y: o.y || 0, dir: o.direccion ?? 90, tam: o.tamano ?? 100, visible: o.visible !== false,
      disfraz: 0, dice: '', estilo: o.giro || 'left-right', efectos: {}, clon: false, vivo: true
    }));
  }
  apunta(tipo, dato, obj) { this.registro.push({ t: this.t, tipo, dato, obj: obj && obj.nombre }); }
  lanza(op, filtro, reinicia) {
    const nuevos = [];
    for (const o of this.objs.slice()) for (const p of this.programas[o.nombre] || []) {
      if (!p.length || p[0][0] !== op || (filtro && !filtro(p[0], o))) continue;
      const ya = this.hilos.find(h => h.p === p && h.o === o && !h.fin);
      if (ya) { if (!reinicia) continue; ya.fin = true; }
      const h = { p, o, fin: false, desde: this.t }; h.g = this.corre(p.slice(1), o, h); this.hilos.push(h); nuevos.push(h);
    }
    return nuevos;
  }
  bandera() { this.para(); this.cron = this.t; this.lanza('event_whenflagclicked', null, true); }
  para() { this.hilos.forEach(h => h.fin = true); this.hilos = []; this.objs = this.objs.filter(o => !o.clon); this.objs.forEach(o => { o.dice = ''; o.efectos = {}; }); }
  tecla(k, abajo) {
    if (!abajo) { this.teclas.delete(k); return; }
    this.teclas.add(k); this.lanza('event_whenkeypressed', c => c[1] === k || c[1] === 'any', false);
  }
  clic(x, y) {
    for (let i = this.objs.length - 1; i >= 0; i--) { const o = this.objs[i]; if (o.visible && this.dentro(o, x, y)) { this.lanza('event_whenthisspriteclicked', (c, q) => q === o, true); return o.nombre; } }
    return null;
  }
  mensaje(m) { this.apunta('mensaje', m); return this.lanza('event_whenbroadcastreceived', c => String(c[1]).toLowerCase() === String(m).toLowerCase(), true); }
  paso(dt = 1 / 30) {
    for (const h of this.hilos.slice()) {
      if (h.fin || !h.o.vivo) { h.fin = true; continue; }
      try { if (h.g.next().done) h.fin = true; } catch (e) { if (e !== PARAR) throw e; h.fin = true; }
    }
    this.hilos = this.hilos.filter(h => !h.fin);
    this.objs = this.objs.filter(o => o.vivo);
    this.t += dt;
  }
  caja(o) {
    const d = o.def, c = d.caja || [50, 50], e = o.tam / 100;
    return { a: o.x - c[0] * e / 2, b: o.x + c[0] * e / 2, c: o.y - c[1] * e / 2, d: o.y + c[1] * e / 2 };
  }
  dentro(o, x, y) { const k = this.caja(o); return x >= k.a && x <= k.b && y >= k.c && y <= k.d; }
  toca(o, que) {
    if (!o.visible) return false;
    const k = this.caja(o);
    if (que === '_edge_') return k.a <= -240 || k.b >= 240 || k.c <= -180 || k.d >= 180;
    if (que === '_mouse_') return this.dentro(o, this.raton.x, this.raton.y);
    return this.objs.some(q => { if (q === o || q.nombre !== que || !q.visible) return false; const z = this.caja(q); return k.a < z.b && k.b > z.a && k.c < z.d && k.d > z.c; });
  }
  mueve(o, x, y) { const m = 15; o.x = acota(x, -240 - m, 240 + m); o.y = acota(y, -180 - m, 180 + m); }
  destino(que) {
    if (que === '_random_') return [Math.round(this.azar() * 480 - 240), Math.round(this.azar() * 360 - 180)];
    if (que === '_mouse_') return [this.raton.x, this.raton.y];
    const q = this.objs.find(z => z.nombre === que); return q ? [q.x, q.y] : null;
  }
  /* valor de un argumento: dato suelto o bloque redondo / condición */
  v(a, o) {
    if (!Array.isArray(a)) return a == null ? '' : a;
    const [op, p, q] = a, n = z => num(this.v(z, o)), t = z => this.v(z, o);
    switch (op) {
      case 'motion_xposition': return Math.round(o.x); case 'motion_yposition': return Math.round(o.y); case 'motion_direction': return o.dir; case 'looks_size': return o.tam;
      case 'sensing_touchingobject': return this.toca(o, t(p));
      case 'sensing_distanceto': { const d = this.destino(t(p)); return d ? Math.hypot(d[0] - o.x, d[1] - o.y) : 10000; }
      case 'sensing_keypressed': { const k = t(p); return k === 'any' ? this.teclas.size > 0 : this.teclas.has(k); }
      case 'sensing_mousedown': return this.raton.abajo; case 'sensing_mousex': return this.raton.x; case 'sensing_mousey': return this.raton.y;
      case 'sensing_timer': return this.t - this.cron;
      case 'operator_add': return n(p) + n(q); case 'operator_subtract': return n(p) - n(q); case 'operator_multiply': return n(p) * n(q); case 'operator_divide': return n(p) / n(q);
      case 'operator_mod': { const d = n(q); return ((n(p) % d) + d) % d; } case 'operator_round': return Math.round(n(p));
      case 'operator_random': { let a1 = n(p), b1 = n(q); if (a1 > b1) [a1, b1] = [b1, a1]; const ent = Number.isInteger(a1) && Number.isInteger(b1); return ent ? a1 + Math.floor(this.azar() * (b1 - a1 + 1)) : a1 + this.azar() * (b1 - a1); }
      case 'operator_gt': return compara(t(p), t(q)) > 0; case 'operator_lt': return compara(t(p), t(q)) < 0; case 'operator_equals': return igual(t(p), t(q));
      case 'operator_and': return !!t(p) && !!t(q); case 'operator_or': return !!t(p) || !!t(q); case 'operator_not': return !t(p);
      case 'operator_join': return String(t(p)) + String(t(q));
      case 'data_variable': return this.vars[p] ?? 0;
      case 'data_itemoflist': return (this.listas[q] || [])[n(p) - 1] ?? ''; case 'data_lengthoflist': return (this.listas[p] || []).length;
      case 'data_listcontainsitem': return (this.listas[p] || []).some(z => igual(z, t(q)));
    }
    return '';
  }
  *corre(lista, o, h) {
    for (const b of lista || []) {
      const [op, p, q, r] = b, n = z => num(this.v(z, o)), t = z => this.v(z, o);
      const rad = () => (90 - o.dir) * Math.PI / 180, fijaDir = d => { d = ((d + 179) % 360 + 360) % 360 - 179; o.dir = d; };
      switch (op) {
        case 'motion_movesteps': { const s = n(p); this.mueve(o, o.x + s * Math.cos(rad()), o.y + s * Math.sin(rad())); break; }
        case 'motion_turnright': fijaDir(o.dir + n(p)); break; case 'motion_turnleft': fijaDir(o.dir - n(p)); break;
        case 'motion_goto': { const d = this.destino(t(p)); if (d) this.mueve(o, d[0], d[1]); break; }
        case 'motion_gotoxy': this.mueve(o, n(p), n(q)); break;
        case 'motion_glideto': case 'motion_glidesecstoxy': {
          const s = n(p), d = op === 'motion_glideto' ? this.destino(t(q)) : [n(q), n(r)], x0 = o.x, y0 = o.y, t0 = this.t;
          if (!d) break;
          while (this.t - t0 < s) { const f = (this.t - t0) / s; this.mueve(o, x0 + (d[0] - x0) * f, y0 + (d[1] - y0) * f); yield; }
          this.mueve(o, d[0], d[1]); break;
        }
        case 'motion_pointindirection': fijaDir(n(p)); break;
        case 'motion_pointtowards': { const d = this.destino(t(p)); if (d) fijaDir(90 - Math.atan2(d[1] - o.y, d[0] - o.x) * 180 / Math.PI); break; }
        case 'motion_changexby': this.mueve(o, o.x + n(p), o.y); break; case 'motion_setx': this.mueve(o, n(p), o.y); break;
        case 'motion_changeyby': this.mueve(o, o.x, o.y + n(p)); break; case 'motion_sety': this.mueve(o, o.x, n(p)); break;
        case 'motion_ifonedgebounce': {
          const k = this.caja(o); let dx = Math.cos(rad()), dy = Math.sin(rad()), toca = false;
          if (k.a <= -240) { dx = Math.max(.2, Math.abs(dx)); toca = true; } else if (k.b >= 240) { dx = -Math.max(.2, Math.abs(dx)); toca = true; }
          else if (k.d >= 180) { dy = -Math.max(.2, Math.abs(dy)); toca = true; } else if (k.c <= -180) { dy = Math.max(.2, Math.abs(dy)); toca = true; }
          if (toca) { fijaDir(90 - Math.atan2(dy, dx) * 180 / Math.PI); const w = (k.b - k.a) / 2, a = (k.d - k.c) / 2; o.x = acota(o.x, -240 + w, 240 - w); o.y = acota(o.y, -180 + a, 180 - a); }
          break;
        }
        case 'motion_setrotationstyle': o.estilo = p; break;
        case 'looks_think': case 'looks_say': o.dice = String(t(p)); this.apunta('dice', o.dice, o); break;
        case 'looks_thinkforsecs': case 'looks_sayforsecs': { o.dice = String(t(p)); const mio = o.dice; this.apunta('dice', mio, o); yield* this.espera(n(q)); if (o.dice === mio) o.dice = ''; break; }
        case 'looks_switchcostumeto': { const l = o.def.disfraces || [o.def.dibujo], i = l.indexOf(t(p)); if (i >= 0) o.disfraz = i; break; }
        case 'looks_nextcostume': o.disfraz = (o.disfraz + 1) % (o.def.disfraces || [0]).length; break;
        case 'looks_changesizeby': o.tam = acota(o.tam + n(p), 5, 500); break; case 'looks_setsizeto': o.tam = acota(n(p), 5, 500); break;
        case 'looks_changeeffectby': o.efectos[p] = (o.efectos[p] || 0) + n(q); break; case 'looks_seteffectto': o.efectos[p] = n(q); break;
        case 'looks_cleargraphiceffects': o.efectos = {}; break;
        case 'looks_show': o.visible = true; break; case 'looks_hide': o.visible = false; break;
        case 'sound_playuntildone': case 'sound_play': { const s = t(p); this.apunta('sonido', s, o); if (this.op.sonido) this.op.sonido(s); break; }
        case 'event_broadcast': this.mensaje(p); break;
        case 'event_broadcastandwait': { const l = this.mensaje(p); do yield; while (l.some(z => !z.fin)); break; }
        case 'control_wait': yield* this.espera(n(p)); break;
        case 'control_repeat': { const c = Math.round(n(p)); for (let i = 0; i < c; i++) { yield* this.corre(q, o, h); yield; } break; }
        case 'control_forever': while (true) { yield* this.corre(p, o, h); yield; }
        case 'control_if': if (this.v(p, o)) yield* this.corre(q, o, h); break;
        case 'control_if_else': yield* this.corre(this.v(p, o) ? q : r, o, h); break;
        case 'control_wait_until': while (!this.v(p, o)) yield; break;
        case 'control_repeat_until': while (!this.v(p, o)) { yield* this.corre(q, o, h); yield; } break;
        case 'control_stop':
          if (p === 'other scripts in sprite') { this.hilos.forEach(z => { if (z !== h && z.o === o) z.fin = true; }); break; }
          if (p === 'all') this.hilos.forEach(z => z.fin = true);
          throw PARAR;
        case 'control_create_clone_of': {
          const quien = t(p), de = quien === '_myself_' ? o : this.objs.find(z => z.nombre === quien && !z.clon);
          if (!de || this.objs.length > 300) break;
          const c = { ...de, efectos: { ...de.efectos }, dice: '', clon: true, vivo: true }; this.objs.splice(this.objs.indexOf(de), 0, c); this.apunta('clon', de.nombre, o);
          this.lanza('control_start_as_clone', (x, z) => z === c, true); break;
        }
        case 'control_delete_this_clone': if (o.clon) { o.vivo = false; throw PARAR; } break;
        case 'sensing_resettimer': this.cron = this.t; break;
        case 'data_setvariableto': this.vars[p] = t(q); break; case 'data_changevariableby': this.vars[p] = +(num(this.vars[p]) + n(q)).toFixed(6); break;
        case 'data_showvariable': this.ocultas.delete(p); break; case 'data_hidevariable': this.ocultas.add(p); break;
        case 'data_addtolist': (this.listas[q] = this.listas[q] || []).push(t(p)); break; case 'data_deletealloflist': this.listas[p] = []; break;
      }
    }
  }
  *espera(s) { const f = this.t + s; do yield; while (this.t < f - 1e-6); }
  foto() {
    const objs = {};
    for (const o of this.objs) {
      if (o.clon) { (objs[o.nombre] = objs[o.nombre] || {}).clones = ((objs[o.nombre] || {}).clones || 0) + 1; continue; }
      objs[o.nombre] = { clones: (objs[o.nombre] || {}).clones || 0, x: o.x, y: o.y, dir: o.dir, tam: o.tam, visible: o.visible, disfraz: o.disfraz, dice: o.dice, fantasma: o.efectos.GHOST || 0 };
    }
    return { t: this.t, objs, vars: { ...this.vars }, listas: Object.fromEntries(Object.entries(this.listas).map(([k, v]) => [k, v.slice()])) };
  }
}
function semilla(s) { return () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

/* Une lo que hace el alumno con lo que ya viene hecho (codigo de cada objeto). */
function junta(def, suyo) {
  const p = {};
  for (const o of def.objetos) p[o.nombre] = [...(o.codigo || []), ...((suyo || {})[o.nombre] || [])];
  return p;
}
/* Ejecuta un programa sin pantalla. guion: [{t, bandera|tecla+dur|clic|raton|poner}] */
function simula(def, suyo, esc = {}) {
  const m = new Motor(def, junta(def, suyo), { semilla: esc.semilla ?? 7 });
  const dur = esc.dur ?? 3, acc = [];
  if (esc.bandera !== false) acc.push({ t: 0, f: () => m.bandera() });
  for (const g of esc.guion || []) {
    const t = g.t || 0;
    if (g.bandera) acc.push({ t, f: () => m.bandera() });
    if (g.tecla) {
      const d = g.dur ?? .1; acc.push({ t, f: () => m.tecla(g.tecla, true) });
      for (let r = .4; r < d; r += 1 / 30) acc.push({ t: t + r, f: () => m.tecla(g.tecla, true) });
      acc.push({ t: t + d, f: () => m.tecla(g.tecla, false) });
    }
    if (g.clic) acc.push({ t, f: () => { const o = m.objs.find(z => z.nombre === g.clic); if (o) { m.raton = { x: o.x, y: o.y, abajo: true }; m.clic(o.x, o.y); } } }, { t: t + .1, f: () => { m.raton.abajo = false; } });
    if (g.raton) acc.push({ t, f: () => { m.raton.x = g.raton[0]; m.raton.y = g.raton[1]; } });
    if (g.poner) acc.push({ t, f: () => { for (const [k, v] of Object.entries(g.poner)) Object.assign(m.objs.find(z => z.nombre === k), v); } });
  }
  acc.sort((a, b) => a.t - b.t);
  const fotos = [m.foto()]; let i = 0;
  while (m.t < dur - 1e-6) { while (i < acc.length && acc[i].t <= m.t + 1e-6) acc[i++].f(); m.paso(); fotos.push(m.foto()); }
  return new Resultado(fotos, m.registro, suyo || {});
}
/* Lo que reciben las pruebas (r). */
class Resultado {
  constructor(f, reg, prog) { this.fotos = f; this.reg = reg; this.prog = prog; }
  get ini() { return this.fotos[0].objs; } get fin() { return this.fotos[this.fotos.length - 1].objs; }
  get vars() { return this.fotos[this.fotos.length - 1].vars; }
  en(t) { return this.fotos[Math.min(this.fotos.length - 1, Math.round(t * 30))]; }
  serie(o, k) { return this.fotos.map(f => f.objs[o][k]); }
  max(o, k) { return Math.max(...this.serie(o, k)); } min(o, k) { return Math.min(...this.serie(o, k)); }
  saltos(o, k, d) { const s = this.serie(o, k); let c = 0; for (let i = 1; i < s.length; i++) if (d > 0 ? s[i] - s[i - 1] > d : s[i] - s[i - 1] < d) c++; return c; }
  dijo(o, re) { return this.reg.some(e => e.tipo === 'dice' && e.obj === o && e.dato && (!re || re.test(e.dato))); }
  sono(s) { return this.reg.some(e => e.tipo === 'sonido' && (!s || e.dato === s)); }
  mando(m) { return this.reg.some(e => e.tipo === 'mensaje' && (!m || e.dato === m)); }
  usa(op) { return usa(this.prog, op); }
}
function usa(prog, op) { const mira = z => Array.isArray(z) && (z[0] === op || z.some(mira)); return Object.values(prog).some(mira); }

const PALABRAS = [[9, '¡Perfecto!'], [7, '¡Bien hecho!'], [5.01, 'Aprobado, puedes hacerlo mejor'], [0, 'Todavía no es válido']];
const palabra = n => PALABRAS.find(p => n >= p[0])[1];
const aprueba = n => n > 5;
/* Corrige sin Claude: ejecuta el programa con las pruebas de cada tarea. */
function corrige(nivel, suyo) {
  const tareas = nivel.tareas.map(t => {
    let ok = false;
    try { ok = [].concat(t.prueba).every(p => !!p.pasa(simula(nivel, suyo, p))); } catch (e) { ok = false; }
    return { texto: t.texto, pista: t.pista, puntos: t.puntos ?? 1, ok };
  });
  const total = tareas.reduce((s, t) => s + t.puntos, 0), nota = Math.round(100 * tareas.reduce((s, t) => s + (t.ok ? t.puntos : 0), 0) / total) / 10;
  return { nota, tareas, palabra: palabra(nota), aprueba: aprueba(nota) };
}
raiz.Motor = { Motor, CATALOGO, SOMBREROS, simula, corrige, junta, usa, palabra, aprueba };
})(typeof globalThis !== 'undefined' ? globalThis : window);
