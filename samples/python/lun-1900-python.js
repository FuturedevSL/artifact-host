CLASES['lun-1900-python'] = {
  dia: '2027-01-11', nombre: 'Python · lunes 19:00', titulo: 'Python para ciencia',
  niveles: [
  { titulo: 'De Celsius a Kelvin', min: 3, pide: 'Con una comprensión, crea la lista kelvin con las temperaturas válidas (≥ −273,15 °C) convertidas a kelvin.',
    idea: '[f(x) for x in datos if condición]. K = °C + 273,15.',
    inicial: `celsius = [25.0, -300.0, 100.0, -273.15, 0.0]
kelvin = []
print(kelvin)
`,
    solucion: `celsius = [25.0, -300.0, 100.0, -273.15, 0.0]
kelvin = [t + 273.15 for t in celsius if t >= -273.15]
print(kelvin)
`,
    pistas: ['La estructura es [expresión for t in celsius if condición].', 'La condición descarta lo que está por debajo del cero absoluto.', 'El cero absoluto sí es válido: usa >=.'],
    tareas: [
      { texto: 'Convierte bien', puntos: 4, prueba: `assert len(kelvin) > 0 and cerca(kelvin[0], 298.15), 'el primero tiene que ser 298,15'` },
      { texto: 'Descarta lo imposible y conserva el cero absoluto', puntos: 4, prueba: `assert len(kelvin) == 4 and all(k >= 0 for k in kelvin), 'tienen que quedar 4 valores'` },
      { texto: 'Usa una comprensión y vale para otros datos', puntos: 2, prueba: `assert usa('ListComp'), 'falta la comprensión'\nk = con(celsius=[1.0, -500.0]).ns['kelvin']\nassert len(k) == 1 and cerca(k[0], 274.15)` }],
    malos: [`celsius = [25.0, -300.0, 100.0, -273.15, 0.0]\nkelvin = [t + 273.15 for t in celsius]\n`] },
  { titulo: 'Masa molar', min: 4, pide: 'Completa masa_molar(formula): recibe un diccionario elemento → número de átomos y devuelve la masa en g/mol.',
    idea: 'M = Σ nᵢ · Aᵢ. Con .items() tienes el elemento y su número a la vez.',
    inicial: `MASAS = {"H": 1.008, "C": 12.011, "N": 14.007, "O": 15.999, "Na": 22.990, "Cl": 35.45}

def masa_molar(formula):
    return 0

print(masa_molar({"H": 2, "O": 1}))
`,
    solucion: `MASAS = {"H": 1.008, "C": 12.011, "N": 14.007, "O": 15.999, "Na": 22.990, "Cl": 35.45}

def masa_molar(formula):
    return sum(MASAS[e] * n for e, n in formula.items())

print(masa_molar({"H": 2, "O": 1}))
`,
    pistas: ['Recorre formula.items().', 'Cada elemento aporta MASAS[e] * n.', 'sum(...) acepta una expresión generadora.'],
    tareas: [
      { texto: 'El agua da 18,015', puntos: 5, prueba: `x = masa_molar({'H': 2, 'O': 1})\nassert cerca(x, 18.015), 'da %r' % x` },
      { texto: 'La glucosa da 180,156', puntos: 5, prueba: `x = masa_molar({'C': 6, 'H': 12, 'O': 6})\nassert cerca(x, 180.156), 'da %r' % x` }],
    malos: [`def masa_molar(formula):\n    return 18.015\n`] },
  { titulo: 'Desintegración', min: 5, pide: 'Completa semividas(n0, limite): cuántas semividas pasan hasta que queden menos núcleos que limite. En cada una queda la mitad.',
    idea: 'while repite mientras se cumpla la condición. Aquí no sabes de antemano cuántas vueltas serán.',
    inicial: `def semividas(n0, limite):
    n = n0
    k = 0
    return k

print(semividas(1000, 100))
`,
    solucion: `def semividas(n0, limite):
    n = n0
    k = 0
    while n >= limite:
        n = n / 2
        k += 1
    return k

print(semividas(1000, 100))
`,
    pistas: ['Se repite mientras n >= limite.', 'En cada vuelta cambian dos cosas: n y k.', 'Divide con /, no con //: el modelo es continuo.'],
    tareas: [
      { texto: 'De 1000 a menos de 100: 4', puntos: 5, prueba: `x = semividas(1000, 100)\nassert x == 4, 'da %r' % x` },
      { texto: 'El límite exacto', puntos: 3, prueba: `x = semividas(800, 100)\nassert x == 4, 'con 800 y 100, tras 3 semividas quedan justo 100, que no es menos: tiene que dar 4 y da %r' % x` },
      { texto: 'Si ya está por debajo, 0', puntos: 2, prueba: `assert semividas(1000, 100) == 4 and semividas(5, 100) == 0` }],
    malos: [`def semividas(n0, limite):\n    n = n0\n    k = 0\n    while n > 1:\n        n = n / 2\n        k += 1\n    return k\n`] },
  { titulo: 'Media y desviación', min: 5, pide: 'Completa estadistica(datos): devuelve una tupla con la media y la desviación típica muestral (divide entre n − 1).',
    idea: 's = √( Σ(xᵢ − x̄)² / (n − 1) ). return a, b devuelve una tupla.',
    inicial: `import math

def estadistica(datos):
    media = sum(datos) / len(datos)
    return media, 0

m, s = estadistica([9.8, 10.1, 9.9, 10.2])
print(m, s)
`,
    solucion: `import math

def estadistica(datos):
    media = sum(datos) / len(datos)
    suma = sum((x - media) ** 2 for x in datos)
    return media, math.sqrt(suma / (len(datos) - 1))

m, s = estadistica([9.8, 10.1, 9.9, 10.2])
print(m, s)
`,
    pistas: ['Primero la suma de (x - media) ** 2.', 'Divide entre len(datos) - 1.', 'Y por último math.sqrt.'],
    tareas: [
      { texto: 'La media sigue bien', puntos: 1, prueba: `assert cerca(estadistica([1, 2, 3, 4])[0], 2.5)` },
      { texto: 'La desviación es correcta', puntos: 6, prueba: `x = estadistica([2, 4, 4, 4, 5, 5, 7, 9])[1]\nassert cerca(x, 2.13809), 'con [2,4,4,4,5,5,7,9] tiene que dar 2,138 y da %.4f' % x` },
      { texto: 'Datos iguales: desviación 0', puntos: 3, prueba: `assert cerca(estadistica([1, 3])[1], 1.41421) and cerca(estadistica([5, 5, 5])[1], 0)` }],
    malos: [`import math\ndef estadistica(datos):\n    media = sum(datos) / len(datos)\n    return media, math.sqrt(sum((x - media) ** 2 for x in datos) / len(datos))\n`] },
  { titulo: 'Clase Disolucion', min: 7, pide: 'Completa la clase: molaridad() en mol/L, y diluir(litros), que añade agua y devuelve la molaridad nueva.',
    idea: 'Al diluir cambia el volumen, no los moles: M = n / V.',
    inicial: `class Disolucion:
    def __init__(self, moles, litros):
        self.moles = moles
        self.litros = litros

    def molaridad(self):
        return 0

    def diluir(self, litros):
        return 0

d = Disolucion(0.5, 0.25)
print(d.molaridad())
print(d.diluir(0.75))
`,
    solucion: `class Disolucion:
    def __init__(self, moles, litros):
        self.moles = moles
        self.litros = litros

    def molaridad(self):
        return self.moles / self.litros

    def diluir(self, litros):
        self.litros += litros
        return self.molaridad()

d = Disolucion(0.5, 0.25)
print(d.molaridad())
print(d.diluir(0.75))
`,
    pistas: ['molaridad: self.moles / self.litros', 'diluir cambia self.litros; los moles se quedan igual.', 'Reutiliza: return self.molaridad()'],
    tareas: [
      { texto: 'molaridad() es correcta', puntos: 4, prueba: `x = Disolucion(0.5, 0.25).molaridad()\nassert cerca(x, 2), 'da %r' % x` },
      { texto: 'diluir devuelve la nueva', puntos: 3, prueba: `x = Disolucion(0.5, 0.25).diluir(0.75)\nassert x is not None and cerca(x, 0.5), 'tiene que dar 0,5 y da %r' % x` },
      { texto: 'El objeto queda cambiado', puntos: 3, prueba: `e = Disolucion(1, 1)\ne.diluir(1)\ne.diluir(2)\nassert cerca(e.litros, 4) and cerca(e.moles, 1) and cerca(e.molaridad(), 0.25), 'tras dos diluciones no cuadra'` }],
    malos: [] }
  ] };
