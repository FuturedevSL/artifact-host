CLASES['lun-1730-python'] = {
  dia: '2027-01-11', nombre: 'Python · lunes 17:30', titulo: 'Del diccionario a la clase',
  niveles: [
  { titulo: 'Cuántas unidades', min: 3, pide: 'Suma todas las cantidades del almacén y escribe el total.',
    idea: 'almacen.values() da los números; almacen.items() da nombre y número.',
    inicial: `almacen = {"tornillos": 40, "tuercas": 25, "clavos": 60}
total = 0

print(total)
`,
    solucion: `almacen = {"tornillos": 40, "tuercas": 25, "clavos": 60}
total = 0
for n in almacen.values():
    total += n
print(total)
`,
    pistas: ['Falta un for que recorra el diccionario.', 'for n in almacen.values():', 'Dentro: total += n'],
    tareas: [
      { texto: 'Escribe 125', puntos: 5, prueba: `assert 125 in numeros_, 'tiene que salir 125'` },
      { texto: 'Funciona con otro almacén', puntos: 5, prueba: `assert con(almacen={'a': 7, 'b': 8}).numeros[-1:] == [15], 'con {"a": 7, "b": 8} tiene que salir 15'` }],
    malos: [`almacen = {"tornillos": 40, "tuercas": 25, "clavos": 60}\nprint(40 + 25 + 60)\n`] },
  { titulo: 'El más barato', min: 4, pide: 'Completa mas_barato(precios): devuelve el nombre del producto con el precio más bajo.',
    idea: 'Guarda el mejor que llevas y cámbialo cuando aparezca uno mejor.',
    inicial: `def mas_barato(precios):
    mejor = None
    return mejor

print(mas_barato({"goma": 0.8, "lapiz": 0.5, "regla": 1.2}))
`,
    solucion: `def mas_barato(precios):
    mejor = None
    for nombre in precios:
        if mejor is None or precios[nombre] < precios[mejor]:
            mejor = nombre
    return mejor

print(mas_barato({"goma": 0.8, "lapiz": 0.5, "regla": 1.2}))
`,
    pistas: ['Recorre los nombres: for nombre in precios:', 'La primera vez mejor es None: ese caso siempre se cambia.', 'if mejor is None or precios[nombre] < precios[mejor]:'],
    tareas: [
      { texto: 'Encuentra "lapiz"', puntos: 5, prueba: `x = mas_barato({'goma': 0.8, 'lapiz': 0.5, 'regla': 1.2})\nassert x == 'lapiz', 'devuelve %r' % (x,)` },
      { texto: 'Lo encuentra esté donde esté', puntos: 5, prueba: `assert mas_barato({'a': 1, 'b': 2}) == 'a' and mas_barato({'a': 300, 'b': 200, 'c': 100}) == 'c', 'falla si el más barato es el primero o el último'` }],
    malos: [`def mas_barato(precios):\n    return "lapiz"\n`, `def mas_barato(precios):\n    return min(precios.values())\n`] },
  { titulo: 'Tu clase Producto', min: 4, pide: 'Completa la clase: guarda nombre, precio y cantidad, y haz que valor() devuelva precio × cantidad.',
    idea: '__init__ se ejecuta al crear el objeto. self.precio es el precio de ese objeto.',
    inicial: `class Producto:
    def __init__(self, nombre, precio, cantidad):
        self.nombre = nombre

    def valor(self):
        return 0

p = Producto("tornillo", 0.5, 40)
print(p.nombre, p.valor())
`,
    solucion: `class Producto:
    def __init__(self, nombre, precio, cantidad):
        self.nombre = nombre
        self.precio = precio
        self.cantidad = cantidad

    def valor(self):
        return self.precio * self.cantidad

p = Producto("tornillo", 0.5, 40)
print(p.nombre, p.valor())
`,
    pistas: ['El nombre ya se guarda. Haz lo mismo con los otros dos.', 'self.precio = precio', 'En valor: return self.precio * self.cantidad'],
    tareas: [
      { texto: 'Guarda precio y cantidad', puntos: 4, prueba: `q = Producto('x', 2, 3)\nassert q.nombre == 'x' and q.precio == 2 and q.cantidad == 3` },
      { texto: 'valor() multiplica', puntos: 6, prueba: `x = Producto('x', 2, 3).valor()\nassert x == 6, 'con precio 2 y cantidad 3 tiene que dar 6 y da %r' % x` }],
    malos: [`class Producto:\n    def __init__(self, nombre, precio, cantidad):\n        self.nombre = nombre\n        self.precio = precio\n        self.cantidad = cantidad\n    def valor(self):\n        return 20\n`] },
  { titulo: 'Vender sin pasarse', min: 5, pide: 'Completa vender(n): si hay bastantes, réstalos y devuelve True. Si no, no toques nada y devuelve False.',
    idea: 'Un método puede cambiar el objeto: self.cantidad -= n',
    inicial: `class Producto:
    def __init__(self, nombre, cantidad):
        self.nombre = nombre
        self.cantidad = cantidad

    def vender(self, n):
        self.cantidad -= n

p = Producto("tuerca", 10)
print(p.vender(4), p.cantidad)
print(p.vender(50), p.cantidad)
`,
    solucion: `class Producto:
    def __init__(self, nombre, cantidad):
        self.nombre = nombre
        self.cantidad = cantidad

    def vender(self, n):
        if n > self.cantidad:
            return False
        self.cantidad -= n
        return True

p = Producto("tuerca", 10)
print(p.vender(4), p.cantidad)
print(p.vender(50), p.cantidad)
`,
    pistas: ['Pregunta antes de restar: ¿n es mayor que self.cantidad?', 'Si es mayor: return False', 'Si no, resta y al final return True.'],
    tareas: [
      { texto: 'Si hay bastantes, vende y da True', puntos: 4, prueba: `q = Producto('x', 10)\nassert q.vender(4) is True, 'tiene que devolver True'\nassert q.cantidad == 6, 'quedan %r' % q.cantidad` },
      { texto: 'Si no hay, da False y no resta', puntos: 4, prueba: `q = Producto('x', 3)\nassert q.vender(5) is False, 'tiene que devolver False'\nassert q.cantidad == 3, 'la cantidad no debería cambiar'` },
      { texto: 'Se puede vender justo todo', puntos: 2, prueba: `q = Producto('x', 3)\nassert q.vender(3) is True and q.cantidad == 0, 'vender los 3 que quedan tiene que valer'` }],
    malos: [] },
  { titulo: 'Un almacén de objetos', min: 7, pide: 'Completa Almacen: meter(p) guarda un producto y valor_total() suma el valor de todos.',
    idea: 'Un objeto puede guardar una lista de otros objetos y pedirle a cada uno su valor.',
    inicial: `class Producto:
    def __init__(self, nombre, precio, cantidad):
        self.nombre = nombre
        self.precio = precio
        self.cantidad = cantidad

    def valor(self):
        return self.precio * self.cantidad


class Almacen:
    def __init__(self):
        self.productos = []

    def meter(self, p):
        pass

    def valor_total(self):
        return 0

a = Almacen()
a.meter(Producto("tornillo", 0.5, 40))
a.meter(Producto("martillo", 12, 3))
print(len(a.productos), a.valor_total())
`,
    solucion: `class Producto:
    def __init__(self, nombre, precio, cantidad):
        self.nombre = nombre
        self.precio = precio
        self.cantidad = cantidad

    def valor(self):
        return self.precio * self.cantidad


class Almacen:
    def __init__(self):
        self.productos = []

    def meter(self, p):
        self.productos.append(p)

    def valor_total(self):
        total = 0
        for p in self.productos:
            total += p.valor()
        return total

a = Almacen()
a.meter(Producto("tornillo", 0.5, 40))
a.meter(Producto("martillo", 12, 3))
print(len(a.productos), a.valor_total())
`,
    pistas: ['meter es una línea: self.productos.append(p)', 'valor_total recorre self.productos con un for.', 'Suma p.valor() de cada uno y devuelve el total.'],
    tareas: [
      { texto: 'meter guarda el producto', puntos: 4, prueba: `b = Almacen()\nb.meter(Producto('x', 2, 3))\nassert len(b.productos) == 1, 'la lista sigue vacía'` },
      { texto: 'valor_total suma todos', puntos: 4, prueba: `b = Almacen()\nb.meter(Producto('x', 2, 3))\nb.meter(Producto('y', 10, 1))\nx = b.valor_total()\nassert x == 16, 'tiene que dar 16 y da %r' % x` },
      { texto: 'Dos almacenes no se mezclan', puntos: 2, prueba: `b, c = Almacen(), Almacen()\nb.meter(Producto('x', 2, 3))\nassert len(b.productos) == 1 and len(c.productos) == 0 and c.valor_total() == 0` }],
    malos: [] },
  { estrella: true, titulo: 'La caja de la tienda', min: 45, pide: 'Haz el programa de una tienda: enseña lo que hay, vende y lleva la cuenta de la caja.',
    inicial: `class Producto:
    def __init__(self, nombre, precio, cantidad):
        self.nombre = nombre
        self.precio = precio
        self.cantidad = cantidad

almacen = [
    Producto("tornillo", 0.5, 40),
    Producto("martillo", 12, 3),
]
`,
    // Cada paso lleva el programa entero tal como queda al acabarlo. El último es el proyecto terminado.
    tareas: [
      { texto: 'Enseña lo que hay', explica: 'Una función recorre el almacén y escribe una línea por producto.', pista: 'for p in almacen: y dentro, un print con p.nombre.', comprueba: 'Salen los dos productos.',
        programa: `class Producto:
    def __init__(self, nombre, precio, cantidad):
        self.nombre = nombre
        self.precio = precio
        self.cantidad = cantidad

almacen = [
    Producto("tornillo", 0.5, 40),
    Producto("martillo", 12, 3),
]

def ver():
    for p in almacen:
        print(p.nombre, p.precio, "euros, quedan", p.cantidad)

ver()
` },
      { texto: 'Un menú que se repite', explica: 'El programa pregunta qué quieres hacer hasta que eliges salir.', pista: 'while True se repite siempre; break lo corta.', comprueba: 'El 1 enseña la lista y el 3 acaba.',
        entradas: ['1', '3'], programa: `class Producto:
    def __init__(self, nombre, precio, cantidad):
        self.nombre = nombre
        self.precio = precio
        self.cantidad = cantidad

almacen = [
    Producto("tornillo", 0.5, 40),
    Producto("martillo", 12, 3),
]

def ver():
    for p in almacen:
        print(p.nombre, p.precio, "euros, quedan", p.cantidad)

while True:
    print("1 ver  2 vender  3 salir")
    opcion = input("¿Qué quieres hacer? ")
    if opcion == "1":
        ver()
    elif opcion == "3":
        break
` },
      { texto: 'Vender', explica: 'Al vender, baja la cantidad y se cobra. Si no hay bastantes, se cobra 0.', pista: 'Lo que llega de input es texto: usa int().', comprueba: 'Vende 2 martillos y mira la lista: queda 1.',
        entradas: ['2', 'martillo', '2', '1', '3'], programa: `class Producto:
    def __init__(self, nombre, precio, cantidad):
        self.nombre = nombre
        self.precio = precio
        self.cantidad = cantidad

almacen = [
    Producto("tornillo", 0.5, 40),
    Producto("martillo", 12, 3),
]

def ver():
    for p in almacen:
        print(p.nombre, p.precio, "euros, quedan", p.cantidad)

def vender(nombre, cuantos):
    for p in almacen:
        if p.nombre == nombre and p.cantidad >= cuantos:
            p.cantidad -= cuantos
            return p.precio * cuantos
    return 0

while True:
    print("1 ver  2 vender  3 salir")
    opcion = input("¿Qué quieres hacer? ")
    if opcion == "1":
        ver()
    elif opcion == "2":
        nombre = input("¿Qué vendes? ")
        cuantos = int(input("¿Cuántos? "))
        cobrado = vender(nombre, cuantos)
        print("Cobras", cobrado)
    elif opcion == "3":
        break
` },
      { texto: 'La caja', explica: 'Una variable guarda todo lo que se ha cobrado.', pista: 'caja = 0 va antes del while, o empezaría de cero cada vez.', comprueba: 'Haz dos ventas: la caja suma las dos.',
        entradas: ['2', 'martillo', '2', '2', 'tornillo', '10', '3'], programa: `class Producto:
    def __init__(self, nombre, precio, cantidad):
        self.nombre = nombre
        self.precio = precio
        self.cantidad = cantidad

almacen = [
    Producto("tornillo", 0.5, 40),
    Producto("martillo", 12, 3),
]

def ver():
    for p in almacen:
        print(p.nombre, p.precio, "euros, quedan", p.cantidad)

def vender(nombre, cuantos):
    for p in almacen:
        if p.nombre == nombre and p.cantidad >= cuantos:
            p.cantidad -= cuantos
            return p.precio * cuantos
    return 0

caja = 0
while True:
    print("1 ver  2 vender  3 salir")
    opcion = input("¿Qué quieres hacer? ")
    if opcion == "1":
        ver()
    elif opcion == "2":
        nombre = input("¿Qué vendes? ")
        cuantos = int(input("¿Cuántos? "))
        cobrado = vender(nombre, cuantos)
        caja += cobrado
        print("Cobras", cobrado, "y en la caja hay", caja)
    elif opcion == "3":
        break
` } ] }
  ] };
