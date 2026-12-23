CLASES['vie-1730-python'] = {
  dia: '2027-01-15', nombre: 'Python · viernes 17:30', titulo: 'Contar, buscar y dibujar con texto',
  niveles: [
  { titulo: 'Suma la lista', min: 3, pide: 'Suma todos los puntos con un for y escribe el total.',
    idea: 'total = total + p añade un número a lo que ya llevas.',
    inicial: `puntos = [1, 3, 3, 5, 9]
total = 0

print(total)
`,
    solucion: `puntos = [1, 3, 3, 5, 9]
total = 0
for p in puntos:
    total = total + p
print(total)
`,
    pistas: ['Entre total = 0 y print va un for.', 'for p in puntos: recorre la lista.', 'Dentro del for: total = total + p'],
    tareas: [
      { texto: 'Escribe 21', puntos: 5, prueba: `assert 21 in numeros_, 'tiene que salir 21'` },
      { texto: 'Funciona con otra lista', puntos: 5, prueba: `assert con(puntos=[10, 20, 4]).numeros[-1:] == [34], 'con [10, 20, 4] tiene que salir 34'` }],
    malos: [`puntos = [1, 3, 3, 5, 9]\nprint(21)\n`] },
  { titulo: 'Cuenta los peones', min: 3, pide: 'Cuenta cuántas veces sale "peon" en la lista y escríbelo.',
    idea: 'if dentro de un for: solo cuenta cuando se cumple.',
    inicial: `piezas = ["peon", "torre", "peon", "dama", "peon", "alfil"]
cuantos = 0
for p in piezas:
    cuantos = cuantos + 1
print(cuantos)
`,
    solucion: `piezas = ["peon", "torre", "peon", "dama", "peon", "alfil"]
cuantos = 0
for p in piezas:
    if p == "peon":
        cuantos = cuantos + 1
print(cuantos)
`,
    pistas: ['Ahora las cuenta todas. Falta un if.', 'Para comparar se usan dos iguales: ==', 'if p == "peon": y debajo, con 4 espacios más, la suma.'],
    tareas: [
      { texto: 'Escribe 3', puntos: 5, prueba: `assert numeros_[-1:] == [3], 'tiene que salir 3'` },
      { texto: 'Funciona con otra lista', puntos: 5, prueba: `assert con(piezas=['peon', 'rey']).numeros[-1:] == [1], 'con ["peon", "rey"] tiene que salir 1'` }],
    malos: [`print(3)\n`] },
  { titulo: 'Cuánto vale', min: 4, pide: 'Completa valor(letra): devuelve los puntos de esa pieza. Si la letra no está, devuelve 0.',
    idea: 'valores["T"] saca lo que vale la T. "X" in valores dice si está.',
    inicial: `valores = {"P": 1, "C": 3, "A": 3, "T": 5, "D": 9}

def valor(letra):
    return 0

print(valor("T"))
print(valor("X"))
`,
    solucion: `valores = {"P": 1, "C": 3, "A": 3, "T": 5, "D": 9}

def valor(letra):
    if letra in valores:
        return valores[letra]
    return 0

print(valor("T"))
print(valor("X"))
`,
    pistas: ['Primero pregunta si la letra está: if letra in valores:', 'Dentro del if: return valores[letra]', 'El return 0 se queda al final, fuera del if.'],
    tareas: [
      { texto: 'valor("T") da 5 y valor("D") da 9', puntos: 6, prueba: `assert valor('T') == 5 and valor('D') == 9 and valor('P') == 1, 'valor("T") da %r' % valor('T')` },
      { texto: 'Una letra que no está da 0', puntos: 4, prueba: `assert valor('T') == 5, 'primero, que funcione con las que sí están'\nassert valor('X') == 0, 'valor("X") tiene que dar 0'` }],
    malos: [`valores = {"P": 1, "C": 3, "A": 3, "T": 5, "D": 9}\ndef valor(letra):\n    print(valores[letra])\nvalor("T")\n`] },
  { titulo: 'El material', min: 5, pide: 'Completa material(piezas): suma lo que valen todas las letras del texto.',
    idea: 'Un texto se recorre igual que una lista: for letra in "TDP".',
    inicial: `valores = {"P": 1, "C": 3, "A": 3, "T": 5, "D": 9, "R": 0}

def material(piezas):
    total = 0
    return total

print(material("TDP"))
`,
    solucion: `valores = {"P": 1, "C": 3, "A": 3, "T": 5, "D": 9, "R": 0}

def material(piezas):
    total = 0
    for letra in piezas:
        total = total + valores[letra]
    return total

print(material("TDP"))
`,
    pistas: ['Es el nivel 1, pero dentro de una función.', 'for letra in piezas:', 'Suma valores[letra]. El return va fuera del for.'],
    tareas: [
      { texto: 'material("TDP") da 15', puntos: 5, prueba: `x = material('TDP')\nassert x == 15, 'da %r' % x` },
      { texto: 'Funciona con otras piezas', puntos: 4, prueba: `x = material('PPPPCCAATTDR')\nassert x == 35, 'material("PPPPCCAATTDR") tiene que dar 35 y da %r' % x` },
      { texto: 'Un texto vacío da 0', puntos: 1, prueba: `assert material('') == 0 and material('P') == 1` }],
    malos: [`valores = {"P": 1, "C": 3, "A": 3, "T": 5, "D": 9, "R": 0}\ndef material(piezas):\n    total = 0\n    for letra in piezas:\n        total = total + valores[letra]\n        return total\nprint(material("TDP"))\n`] },
  { titulo: 'Tablero de texto', min: 6, pide: 'Escribe un tablero de 8 filas y 8 columnas con # y puntos que se turnan.',
    idea: 'Un for dentro de otro: el de fuera hace filas y el de dentro, casillas. (f + c) % 2 da 0 y 1 por turnos.',
    inicial: `for f in range(8):
    fila = ""
    for c in range(8):
        fila = fila + "#"
    print(fila)
`,
    solucion: `for f in range(8):
    fila = ""
    for c in range(8):
        if (f + c) % 2 == 0:
            fila = fila + "#"
        else:
            fila = fila + "."
    print(fila)
`,
    pistas: ['Dentro del for de c hace falta un if y un else.', 'La pregunta es: if (f + c) % 2 == 0:', 'En el else, suma un "." a la fila.'],
    tareas: [
      { texto: 'Hay 8 filas de 8', puntos: 2, prueba: `assert len(lineas) == 8 and all(len(l) == 8 for l in lineas), 'tienen que salir 8 filas de 8'` },
      { texto: 'En cada fila se turnan', puntos: 3, prueba: `assert lineas and all(a != b for l in lineas for a, b in zip(l, l[1:])), 'hay dos iguales seguidas en una fila'` },
      { texto: 'También hacia abajo', puntos: 5, prueba: `assert len(lineas) > 1 and all(a != b for l, m in zip(lineas, lineas[1:]) for a, b in zip(l, m)), 'hay dos iguales una encima de otra'` }],
    malos: [`for f in range(8):\n    print("#.#.#.#.")\n`] }
  ] };
