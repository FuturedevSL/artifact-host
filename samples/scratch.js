/* Niveles de ejemplo. «malos» son programas para medir al corrector: los que llevan aprueba: true son otras vías válidas. */
const TRINEO = [[['event_whenkeypressed', 'right arrow'], ['motion_changexby', 15]], [['event_whenkeypressed', 'left arrow'], ['motion_changexby', -15]]];
const ARRIBA = [['motion_sety', 150], ['motion_setx', ['operator_random', -200, 200]]];
const EMPIEZA = [['event_whenflagclicked'], ['data_setvariableto', 'puntos', 0], ['data_setvariableto', 'velocidad', -5], ['motion_sety', 150]];
const CAE = ['motion_changeyby', ['data_variable', 'velocidad']];
const ATRAPA = ['control_if', ['sensing_touchingobject', 'Trineo'], [['data_changevariableby', 'puntos', 1], ['data_changevariableby', 'velocidad', -0.5], ...ARRIBA]];
globalThis.NIVELES = {
  id: '2026-12-23-1730',
  titulo: 'El trineo de regalos',
  niveles: [
    {
      titulo: 'Mueve el trineo',
      meta: 'Usa las flechas para llevar el trineo a los lados.',
      fondo: 'nieve',
      objetos: [{ nombre: 'Trineo', dibujo: 'trineo', x: 0, y: -120, caja: [100, 50], programa: true }],
      paleta: ['event_whenkeypressed', ['event_whenkeypressed', 'right arrow'], 'motion_changexby', 'motion_changeyby'],
      solucion: { Trineo: [[['event_whenkeypressed', 'right arrow'], ['motion_changexby', 10]], [['event_whenkeypressed', 'left arrow'], ['motion_changexby', -10]]] },
      malos: {
        'otra vía: mover -10 pasos': { aprueba: true, programa: { Trineo: [[['event_whenkeypressed', 'right arrow'], ['motion_changexby', 10]], [['event_whenkeypressed', 'left arrow'], ['motion_movesteps', -10]]] } },
        'las dos flechas van a la derecha': { aprueba: false, programa: { Trineo: [[['event_whenkeypressed', 'right arrow'], ['motion_changexby', 10]], [['event_whenkeypressed', 'left arrow'], ['motion_changexby', 10]]] } },
        'las dos flechas suben': { aprueba: false, programa: { Trineo: [[['event_whenkeypressed', 'right arrow'], ['motion_changeyby', 10]], [['event_whenkeypressed', 'left arrow'], ['motion_changeyby', 10]]] } }
      },
      tareas: [
        { texto: 'Con la flecha derecha va a la derecha', pista: 'Busca el bloque amarillo de la tecla. Debajo, uno que cambie x.',
          prueba: { bandera: false, dur: 1, guion: [{ t: .1, tecla: 'right arrow' }], pasa: r => r.fin.Trineo.x > 0 } },
        { texto: 'Con la flecha izquierda va a la izquierda', pista: 'Es igual, pero con un número negativo: -10.',
          prueba: { bandera: false, dur: 1, guion: [{ t: .1, tecla: 'left arrow' }], pasa: r => r.fin.Trineo.x < 0 } },
        { texto: 'No sube ni baja', pista: 'Para ir a los lados se usa x, no y.',
          prueba: { bandera: false, dur: 1, guion: [{ t: .1, tecla: 'left arrow' }, { t: .5, tecla: 'right arrow' }], pasa: r => r.max('Trineo', 'x') !== r.min('Trineo', 'x') && r.fin.Trineo.y === -120 } }
      ]
    },
    {
      titulo: 'El regalo cae',
      meta: 'Al pulsar la bandera, el regalo baja sin parar.',
      fondo: 'nieve',
      objetos: [{ nombre: 'Regalo', dibujo: 'regalo', x: 0, y: 150, caja: [42, 44], programa: true }],
      paleta: ['event_whenflagclicked', 'control_forever', 'motion_changexby', 'motion_changeyby'],
      solucion: { Regalo: [[['event_whenflagclicked'], ['control_forever', [['motion_changeyby', -5]]]]] },
      malos: {
        'otra vía: baja de 3 en 3': { aprueba: true, programa: { Regalo: [[['event_whenflagclicked'], ['control_forever', [['motion_changeyby', -3]]]]] } },
        'sube en vez de bajar': { aprueba: false, programa: { Regalo: [[['event_whenflagclicked'], ['control_forever', [['motion_changeyby', 5]]]]] } }
      },
      tareas: [
        { texto: 'Se mueve al pulsar la bandera', pista: 'Empieza con el bloque de la bandera verde.',
          prueba: { dur: 1, pasa: r => r.fin.Regalo.y !== 150 || r.fin.Regalo.x !== 0 } },
        { texto: 'Va hacia abajo', pista: 'Bajar es cambiar y con un número negativo.',
          prueba: { dur: 1, pasa: r => r.fin.Regalo.y < 150 } },
        { texto: 'No se para hasta el suelo', pista: 'Mete el bloque dentro de «por siempre».', puntos: 2,
          prueba: { dur: 14, pasa: r => r.fin.Regalo.y < -150 } }
      ]
    },
    {
      titulo: 'Vuelve arriba',
      meta: 'Cuando el regalo llega al suelo, sale otra vez desde arriba.',
      fondo: 'nieve',
      objetos: [{ nombre: 'Regalo', dibujo: 'regalo', x: 0, y: 150, caja: [42, 44], programa: true }],
      paleta: ['motion_changeyby', ['motion_sety', 150], 'motion_yposition', 'event_whenflagclicked', 'control_forever', 'control_if', ['operator_lt', '', -150]],
      inicial: { Regalo: [[['event_whenflagclicked'], ['control_forever', [['motion_changeyby', -5]]]]] },
      solucion: { Regalo: [[['event_whenflagclicked'], ['control_forever', [['motion_changeyby', -5], ['control_if', ['operator_lt', ['motion_yposition'], -150], [['motion_sety', 150]]]]]]] },
      malos: { 'el si, fuera del por siempre': { aprueba: false, programa: { Regalo: [[['event_whenflagclicked'], ['control_if', ['operator_lt', ['motion_yposition'], -150], [['motion_sety', 150]]], ['control_forever', [['motion_changeyby', -5]]]]] } } },
      tareas: [
        { texto: 'El regalo sigue cayendo', pista: 'No quites el bloque que cambia y.', puntos: 1,
          prueba: { dur: 1, pasa: r => r.fin.Regalo.y < 150 } },
        { texto: 'Llega al suelo y vuelve arriba', pista: 'Pon un «si» dentro del «por siempre»: si la posición en y es menor que -150, fijar y a 150.', puntos: 2,
          prueba: { dur: 6, pasa: r => r.min('Regalo', 'y') < -90 && r.saltos('Regalo', 'y', 100) >= 1 } },
        { texto: 'Lo hace una y otra vez', pista: 'El «si» va dentro del «por siempre», no debajo.', puntos: 1,
          prueba: { dur: 12, pasa: r => r.min('Regalo', 'y') < -90 && r.saltos('Regalo', 'y', 100) >= 3 } }
      ]
    },
    {
      titulo: '¡Atrapado!',
      meta: 'Si el regalo toca el trineo, vuelve arriba en otro sitio.',
      fondo: 'noche',
      objetos: [
        { nombre: 'Trineo', dibujo: 'trineo', x: 0, y: -120, caja: [100, 50], codigo: [[['event_whenkeypressed', 'right arrow'], ['motion_changexby', 15]], [['event_whenkeypressed', 'left arrow'], ['motion_changexby', -15]]] },
        { nombre: 'Regalo', dibujo: 'regalo', x: 0, y: 150, caja: [42, 44], programa: true,
          codigo: [] }
      ],
      paleta: ['motion_changeyby', ['motion_sety', 150], ['motion_setx', ['operator_random', -200, 200]], 'event_whenflagclicked', 'control_forever', 'control_if', ['sensing_touchingobject', 'Trineo'], ['operator_random', -200, 200]],
      inicial: { Regalo: [[['event_whenflagclicked'], ['control_forever', [['motion_changeyby', -5]]]]] },
      solucion: { Regalo: [[['event_whenflagclicked'], ['control_forever', [['motion_changeyby', -5], ['control_if', ['sensing_touchingobject', 'Trineo'], [['motion_sety', 150], ['motion_setx', ['operator_random', -200, 200]]]]]]]] },
      malos: { 'vuelve arriba siempre': { aprueba: false, programa: { Regalo: [[['event_whenflagclicked'], ['control_forever', [['motion_changeyby', -5], ['control_if', ['sensing_touchingobject', 'Trineo'], []], ['motion_sety', 150]]]]] } } },
      tareas: [
        { texto: 'Al tocar el trineo, el regalo vuelve arriba', pista: 'Dentro del «si» pon «¿tocando Trineo?» y luego «fijar y a 150».', puntos: 2,
          prueba: { dur: 3, pasa: r => r.saltos('Regalo', 'y', 100) >= 1 } },
        { texto: 'Sale en otro sitio', pista: 'Usa «fijar x a» con un número al azar entre -200 y 200.', puntos: 2,
          prueba: { dur: 3, pasa: r => r.saltos('Regalo', 'y', 100) >= 1 && r.max('Regalo', 'x') !== r.min('Regalo', 'x') } },
        { texto: 'Si no toca el trineo, sigue cayendo', pista: 'El «fijar y» tiene que estar dentro del «si».', puntos: 1,
          prueba: { dur: 1.2, guion: [{ t: 0, poner: { Trineo: { x: 200 }, Regalo: { x: -150 } } }], pasa: r => r.fin.Regalo.y < 50 && r.saltos('Regalo', 'y', 50) === 0 } }
      ]
    },
    {
      titulo: 'Cuenta los puntos',
      meta: 'Cada regalo que atrapas suma 1 punto.',
      fondo: 'noche',
      variables: ['puntos'],
      objetos: [
        { nombre: 'Trineo', dibujo: 'trineo', x: 0, y: -120, caja: [100, 50], codigo: [[['event_whenkeypressed', 'right arrow'], ['motion_changexby', 15]], [['event_whenkeypressed', 'left arrow'], ['motion_changexby', -15]]] },
        { nombre: 'Regalo', dibujo: 'regalo', x: 0, y: 150, caja: [42, 44], programa: true }
      ],
      paleta: ['motion_changeyby', ['motion_sety', 150], 'event_whenflagclicked', 'control_forever', 'control_if', ['sensing_touchingobject', 'Trineo'], ['data_setvariableto', 'puntos', 0], ['data_changevariableby', 'puntos', 1]],
      inicial: { Regalo: [[['event_whenflagclicked'], ['control_forever', [['motion_changeyby', -5], ['control_if', ['sensing_touchingobject', 'Trineo'], [['motion_sety', 150], ['motion_setx', ['operator_random', -60, 60]]]]]]]] },
      solucion: { Regalo: [[['event_whenflagclicked'], ['data_setvariableto', 'puntos', 0], ['control_forever', [['motion_changeyby', -5], ['control_if', ['sensing_touchingobject', 'Trineo'], [['data_changevariableby', 'puntos', 1], ['motion_sety', 150], ['motion_setx', ['operator_random', -60, 60]]]]]]]] },
      malos: { 'suma sin parar': { aprueba: false, programa: { Regalo: [[['event_whenflagclicked'], ['control_forever', [['data_changevariableby', 'puntos', 1], ['motion_changeyby', -5], ['control_if', ['sensing_touchingobject', 'Trineo'], [['motion_sety', 150]]]]]]] } } },
      tareas: [
        { texto: 'Atrapar un regalo suma 1 punto', pista: 'Pon «cambiar puntos en 1» dentro del «si».', puntos: 2,
          prueba: { dur: 6, pasa: r => +r.vars.puntos >= 1 && +r.vars.puntos === r.saltos('Regalo', 'y', 100) } },
        { texto: 'Al empezar, los puntos valen 0', pista: 'Pon «establecer puntos a 0» justo debajo de la bandera.', puntos: 1,
          prueba: { dur: 4.2, guion: [{ t: 4, bandera: true }], pasa: r => +r.en(3.9).vars.puntos >= 1 && +r.vars.puntos === 0 } },
        { texto: 'El regalo sigue volviendo arriba', pista: 'No quites los bloques que ya estaban.', puntos: 1,
          prueba: { dur: 4, pasa: r => r.saltos('Regalo', 'y', 100) >= 1 } }
      ]
    },
    {
      estrella: true,
      titulo: 'El trineo de regalos',
      meta: 'Atrapa todos los regalos que puedas. ¡Cada vez caen más rápido!',
      fondo: 'noche',
      variables: ['puntos', 'velocidad'],
      objetos: [
        { nombre: 'Trineo', dibujo: 'trineo', x: 0, y: -120, caja: [100, 50], programa: true },
        { nombre: 'Regalo', dibujo: 'regalo', x: 0, y: 150, caja: [42, 44], programa: true }
      ],
      // Cada paso lleva el programa entero tal como queda al acabarlo. El último es el juego terminado.
      tareas: [
        { texto: 'Mueve el trineo', explica: 'Con las flechas, el trineo va a los lados.', pista: 'Para ir a la izquierda, el número es negativo.', comprueba: 'Llega a los dos bordes.',
          programa: { Trineo: TRINEO } },
        { texto: '¡Atrapa el regalo!', explica: 'El regalo cae. Si toca el trineo, sale otra vez arriba, en otro sitio.', pista: 'El «si» va dentro del «por siempre».', comprueba: 'Atrapa tres regalos seguidos.',
          programa: { Trineo: TRINEO, Regalo: [[['event_whenflagclicked'], ['motion_sety', 150], ['control_forever', [['motion_changeyby', -5], ['control_if', ['sensing_touchingobject', 'Trineo'], ARRIBA]]]]] } },
        { texto: 'Cuenta los puntos', explica: 'Cada regalo atrapado vale 1 punto. Al empezar, 0.', pista: 'El cero, debajo de la bandera. El 1, dentro del «si».', comprueba: 'Pulsa la bandera otra vez: los puntos vuelven a 0.',
          programa: { Trineo: TRINEO, Regalo: [[['event_whenflagclicked'], ['data_setvariableto', 'puntos', 0], ['motion_sety', 150], ['control_forever', [['motion_changeyby', -5], ['control_if', ['sensing_touchingobject', 'Trineo'], [['data_changevariableby', 'puntos', 1], ...ARRIBA]]]]]] } },
        { texto: 'Cada vez más rápido', explica: 'La velocidad se guarda en una variable. Con cada regalo, cae más deprisa.', pista: 'Baja, así que es negativa. De -5 a -5.5 va más rápido.', comprueba: 'Mira «velocidad» en la pantalla: cambia con cada regalo.',
          programa: { Trineo: TRINEO, Regalo: [[...EMPIEZA, ['control_forever', [CAE, ATRAPA]]]] } },
        { texto: 'Extra: ¡que no se escape!', explica: 'Si un regalo llega al suelo, se acaba el juego.', pista: 'Son dos «si» separados, uno debajo del otro.', comprueba: '¿Quién hace más puntos, tú o el profe?',
          programa: { Trineo: TRINEO, Regalo: [[...EMPIEZA, ['control_forever', [CAE, ATRAPA, ['control_if', ['operator_lt', ['motion_yposition'], -150], [['looks_sayforsecs', '¡Fin!', 2], ['control_stop', 'all']]]]]]] } }
      ]
    }
  ]
};
