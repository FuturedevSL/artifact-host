/* Nivel ↔ proyecto de Scratch (.sb3). Los programas van como listas, en el orden de CATALOGO (motor.js). */
(function (raiz) {
'use strict';
const { CATALOGO } = raiz.Motor;
const SONIDOS = { pop: [[500, .07]], moneda: [[990, .07], [1320, .22]], campana: [[1568, .5]], salto: [[300, .06], [520, .06], [760, .08]], explosion: [[90, .3]], fin: [[440, .15], [349, .15], [262, .35]] };
const HZ = 22050;
function wav(notas) {
  const n = Math.round(notas.reduce((s, x) => s + x[1], 0) * HZ), b = new Uint8Array(44 + n * 2), v = new DataView(b.buffer), pon = (p, s) => [...s].forEach((c, i) => b[p + i] = c.charCodeAt(0));
  pon(0, 'RIFF'); v.setUint32(4, 36 + n * 2, true); pon(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, HZ, true); v.setUint32(28, HZ * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); pon(36, 'data'); v.setUint32(40, n * 2, true);
  let k = 0; for (const [f, d] of notas) { const m = Math.round(d * HZ); for (let i = 0; i < m && k < n; i++, k++) v.setInt16(44 + k * 2, 9000 * Math.exp(-4 * i / m) * Math.asin(Math.sin(2 * Math.PI * f * i / HZ)) / 1.571, true); }
  return { b, n };
}
const svg = (w, h, s) => `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" version="1.1" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${s}</svg>`;
const TIPO = { STEPS: 4, DEGREES: 4, TIMES: 6, DURATION: 5, SECS: 5 };
/* mete: (tipo, formato, bytes) => assetId, guarda el dibujo o sonido donde lo lee el editor. */
function aProyecto(nv, programas, DIB, FON, mete) {
  const idV = Object.fromEntries((nv.variables || []).map((n, i) => [n, 'var' + i])), idL = Object.fromEntries((nv.listas || []).map((n, i) => [n, 'lista' + i])), idM = Object.fromEntries((nv.mensajes || []).map((n, i) => [n, 'msj' + i]));
  const txt = s => new TextEncoder().encode(s); let c = 0;
  const sonidos = Object.entries(SONIDOS).map(([name, l]) => { const { b, n } = wav(l), id = mete('Sound', 'WAV', b); return { name, assetId: id, dataFormat: 'wav', format: '', rate: HZ, sampleCount: n, md5ext: id + '.wav' }; });
  const disfraz = (name, w, h, s) => { const id = mete('ImageVector', 'SVG', txt(svg(w, h, s))); return { name, bitmapResolution: 1, dataFormat: 'svg', assetId: id, md5ext: id + '.svg', rotationCenterX: w / 2, rotationCenterY: h / 2 }; };
  function bloques(progs) {
    const B = {}, nuevo = (op, padre) => { const id = 'b' + (++c); B[id] = { opcode: op, next: null, parent: padre, inputs: {}, fields: {}, shadow: false, topLevel: false }; return id; };
    const cadena = (l, padre) => { let ini = null, ant = padre; for (const b of l) { const id = uno(b, ant); if (ini) B[ant].next = id; else ini = id; ant = id; } return ini; };
    function uno(b, padre) {
      const [op, ...args] = b, id = nuevo(op, padre), y = B[id];
      CATALOGO[op].forEach(([k, t, d, sombra, campo], i) => {
        const a = args[i] === undefined ? d : args[i];
        if (t === 'f') y.fields[k] = [a, null];
        else if (t === 'var') y.fields[k] = [a ?? nv.variables[0], idV[a ?? nv.variables[0]]];
        else if (t === 'lis') y.fields[k] = [a ?? nv.listas[0], idL[a ?? nv.listas[0]]];
        else if (t === 'msgf') y.fields[k] = [a ?? nv.mensajes[0], idM[a ?? nv.mensajes[0]]];
        else if (t === 'msg') { const m = a ?? nv.mensajes[0]; y.inputs[k] = [1, [11, m, idM[m]]]; }
        else if (t === 's') { if (a && a.length) y.inputs[k] = [2, cadena(a, id)]; }
        else if (t === 'b') { if (Array.isArray(a)) y.inputs[k] = [2, uno(a, id)]; }
        else {
          const dato = Array.isArray(a) ? (d === '' && t === 'n' ? '' : d) : a; let sh;
          if (t === 'm') { sh = nuevo(sombra, id); B[sh].shadow = true; B[sh].fields[campo] = [dato, null]; }
          else sh = t === 'n' ? [op === 'motion_pointindirection' ? 8 : TIPO[k] || 4, String(dato)] : [10, String(dato)];
          if (!Array.isArray(a)) y.inputs[k] = [1, sh];
          else if (a[0] === 'data_variable') y.inputs[k] = [3, [12, a[1], idV[a[1]]], sh];
          else y.inputs[k] = [3, uno(a, id), sh];
        }
      });
      return id;
    }
    let y = 40;
    for (const p of progs) { const id = cadena(p, null); Object.assign(B[id], { topLevel: true, x: 40, y }); y += 90 + JSON.stringify(p).split('[').length * 34; }
    return B;
  }
  const targets = [{ isStage: true, name: 'Stage', variables: Object.fromEntries((nv.variables || []).map(n => [idV[n], [n, 0]])), lists: Object.fromEntries((nv.listas || []).map(n => [idL[n], [n, []]])), broadcasts: Object.fromEntries((nv.mensajes || []).map(n => [idM[n], n])),
    blocks: {}, comments: {}, currentCostume: 0, costumes: [disfraz(nv.fondo, 480, 360, FON[nv.fondo])], sounds: [], volume: 100, layerOrder: 0, tempo: 60, videoTransparency: 50, videoState: 'on', textToSpeechLanguage: null }];
  nv.objetos.forEach((o, i) => targets.push({ isStage: false, name: o.nombre, variables: {}, lists: {}, broadcasts: {}, blocks: bloques([...(o.codigo || []), ...((programas || {})[o.nombre] || [])]), comments: {}, currentCostume: 0,
    costumes: (o.disfraces || [o.dibujo]).map(d => disfraz(d, ...DIB[d])), sounds: sonidos, volume: 100, layerOrder: i + 1, visible: o.visible !== false, x: o.x || 0, y: o.y || 0, size: o.tamano ?? 100, direction: o.direccion ?? 90, draggable: false, rotationStyle: o.giro || 'left-right' }));
  const monitors = (nv.variables || []).map((n, i) => ({ id: idV[n], mode: 'default', opcode: 'data_variable', params: { VARIABLE: n }, spriteName: null, value: 0, width: 0, height: 0, x: 5, y: 5 + i * 27, visible: true, sliderMin: 0, sliderMax: 100, isDiscrete: true }));
  return JSON.stringify({ targets, monitors, extensions: [], meta: { semver: '3.0.0', vm: '0.2.0', agent: '' } });
}
/* Lo que hay ahora en el editor: programas de cada objeto (como listas) y bloques sueltos. */
const EMPIEZA = op => /^(event_when|control_start_as_clone|procedures_definition)/.test(op);
function deVM(vm) {
  const programas = {}, sueltos = {};
  for (const t of vm.runtime.targets) {
    if (!t.isOriginal) continue;
    const B = t.blocks, uno = b => {
      if (b.opcode === 'procedures_call') return [b.opcode, b.mutation?.proccode || '', ...Object.keys(b.inputs).map(k => entrada(b, k))];
      if (b.opcode === 'procedures_definition') return [b.opcode, B.getBlock(b.inputs.custom_block?.block)?.mutation?.proccode || ''];
      const c = CATALOGO[b.opcode]; if (!c) return [b.opcode, ...Object.values(b.fields).map(f => f.value), ...Object.keys(b.inputs).map(k => entrada(b, k, /^SUBSTACK/.test(k) ? 's' : 't'))];
      return [b.opcode, ...c.map(([k, tp]) => ['f', 'var', 'lis', 'msgf'].includes(tp) ? b.fields[k]?.value ?? null : entrada(b, k, tp))];
    };
    const entrada = (b, k, tp = 't') => {
      const h = b.inputs[k]?.block && B.getBlock(b.inputs[k].block); if (tp === 's') return cadena(h); if (!h) return tp === 'b' ? null : ''; if (!h.shadow) return uno(h);
      const v = Object.values(h.fields)[0]?.value ?? ''; return tp !== 'm' && tp !== 'msg' && String(v).trim() !== '' && !isNaN(v) ? Number(v) : v;
    };
    const cadena = b => { const l = []; for (; b; b = b.next && B.getBlock(b.next)) l.push(uno(b)); return l; };
    const arriba = B.getScripts().map(id => B.getBlock(id)).filter(b => b && !b.shadow), nombre = t.isStage ? 'Escenario' : t.getName();
    programas[nombre] = arriba.filter(b => EMPIEZA(b.opcode)).map(cadena); const u = arriba.filter(b => !EMPIEZA(b.opcode)).map(cadena); if (u.length) sueltos[nombre] = u;
  }
  return { programas, sueltos };
}
/* Programa en palabras, con los nombres de la plataforma. Así lo lee Claude. */
const NOMBRES = {
  motion_movesteps: 'mover % pasos', motion_turnright: 'girar a la derecha % grados', motion_turnleft: 'girar a la izquierda % grados', motion_goto: 'ir a %', motion_gotoxy: 'ir a x: % y: %', motion_glideto: 'deslizar en % segs a %', motion_glidesecstoxy: 'deslizar en % segs a x: % y: %',
  motion_pointindirection: 'apuntar en dirección %', motion_pointtowards: 'apuntar hacia %', motion_changexby: 'cambiar x en %', motion_setx: 'fijar x a %', motion_changeyby: 'cambiar y en %', motion_sety: 'fijar y a %', motion_ifonedgebounce: 'rebotar si toca un borde', motion_setrotationstyle: 'fijar estilo de rotación: %',
  motion_xposition: 'posición en x', motion_yposition: 'posición en y', motion_direction: 'dirección',
  looks_sayforsecs: 'decir % por % segundos', looks_say: 'decir %', looks_thinkforsecs: 'pensar % por % segundos', looks_think: 'pensar %', looks_switchcostumeto: 'cambiar disfraz a %', looks_nextcostume: 'siguiente disfraz', looks_changesizeby: 'cambiar tamaño en %', looks_setsizeto: 'fijar tamaño a % por ciento',
  looks_changeeffectby: 'cambiar el efecto % en %', looks_seteffectto: 'fijar efecto % a %', looks_cleargraphiceffects: 'quitar efectos gráficos', looks_show: 'mostrar', looks_hide: 'ocultar', looks_size: 'tamaño', looks_nextbackdrop: 'fondo siguiente', looks_switchbackdropto: 'cambiar fondo a %',
  sound_play: 'tocar sonido %', sound_playuntildone: 'tocar sonido % hasta terminar', sound_stopallsounds: 'detener todos los sonidos',
  event_whenflagclicked: 'al presionar bandera verde', event_whenkeypressed: 'al presionar la tecla %', event_whenthisspriteclicked: 'al hacer clic en este objeto', event_whenstageclicked: 'al hacer clic en el escenario', event_whenbroadcastreceived: 'al recibir %', event_broadcast: 'enviar %', event_broadcastandwait: 'enviar % y esperar', event_whenbackdropswitchesto: 'cuando el fondo cambie a %', event_whengreaterthan: 'cuando % > %',
  control_wait: 'esperar % segundos', control_repeat: 'repetir %', control_forever: 'por siempre', control_if: 'si % entonces', control_if_else: 'si % entonces', control_wait_until: 'esperar hasta que %', control_repeat_until: 'repetir hasta que %', control_stop: 'detener %', control_start_as_clone: 'al comenzar como clon', control_create_clone_of: 'crear clon de %', control_delete_this_clone: 'eliminar este clon',
  sensing_touchingobject: '¿tocando %?', sensing_touchingcolor: '¿tocando el color %?', sensing_distanceto: 'distancia a %', sensing_askandwait: 'preguntar % y esperar', sensing_answer: 'respuesta', sensing_keypressed: '¿tecla % presionada?', sensing_mousedown: '¿ratón presionado?', sensing_mousex: 'posición x del ratón', sensing_mousey: 'posición y del ratón', sensing_timer: 'cronómetro', sensing_resettimer: 'reiniciar cronómetro', sensing_of: '% de %',
  operator_add: '% + %', operator_subtract: '% - %', operator_multiply: '% * %', operator_divide: '% / %', operator_random: 'número al azar entre % y %', operator_gt: '% > %', operator_lt: '% < %', operator_equals: '% = %', operator_and: '% y %', operator_or: '% o %', operator_not: 'no %', operator_join: 'unir % %', operator_letter_of: 'letra % de %', operator_length: 'longitud de %', operator_contains: '¿% contiene %?', operator_mod: '% mód %', operator_round: 'redondear %', operator_mathop: '% de %',
  data_variable: 'variable «%»', data_setvariableto: 'establecer % a %', data_changevariableby: 'cambiar % en %', data_showvariable: 'mostrar variable %', data_hidevariable: 'ocultar variable %', data_addtolist: 'añadir % a %', data_deletealloflist: 'eliminar todos de %', data_itemoflist: 'elemento % de %', data_lengthoflist: 'longitud de %', data_listcontainsitem: '¿% contiene %?',
  procedures_definition: 'definir «%»', procedures_call: 'usar mi bloque «%»'
};
const VALOR = { _mouse_: 'puntero del ratón', _edge_: 'borde', _random_: 'posición aleatoria', _myself_: 'mí mismo', 'right arrow': 'flecha derecha', 'left arrow': 'flecha izquierda', 'up arrow': 'flecha arriba', 'down arrow': 'flecha abajo', space: 'espacio', any: 'cualquiera', all: 'todos', 'this script': 'este programa', 'other scripts in sprite': 'otros programas en el objeto', GHOST: 'desvanecer', COLOR: 'color', 'left-right': 'izquierda-derecha', "don't rotate": 'no rotar', 'all around': 'en todas las direcciones' };
const esCadena = a => Array.isArray(a) && (a.length === 0 || Array.isArray(a[0]));
/* limpia(op, texto): qué se enseña de lo que ha escrito el alumno. */
function enPalabras(programas, limpia = (op, t) => t) {
  const uno = (b, dentro) => { const [op, ...args] = b, sueltas = args.filter(a => !esCadena(a)), n = NOMBRES[op] ?? op + ' %'.repeat(sueltas.length); let i = 0;
    const f = a => Array.isArray(a) ? uno(a, true) : a === null || a === '' ? '[vacío]' : `[${VALOR[a] ?? limpia(op, a)}]`; let t = n.replace(/%/g, () => f(sueltas[i++] ?? '')); for (; i < sueltas.length; i++) t += ' ' + f(sueltas[i]); return dentro ? `(${t})` : t; };
  const cadena = (l, s) => l.flatMap(b => { const c = b.slice(1).filter(esCadena); return [s + uno(b), ...c.flatMap((x, i) => [...(i ? [s + 'si no'] : []), ...(x.length ? cadena(x, s + '    ') : [s + '    (nada dentro)'])])]; });
  return Object.entries(programas).filter(([, p]) => p?.length).map(([o, ps]) => `Objeto ${o}:\n` + ps.map(p => cadena(p, '  ').join('\n')).join('\n\n')).join('\n') || '(ningún bloque)';
}
raiz.Proyecto = { aProyecto, deVM, enPalabras, wav, SONIDOS, NOMBRES, VALOR, esCadena };
})(typeof globalThis !== 'undefined' ? globalThis : window);
