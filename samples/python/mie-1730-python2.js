CLASES['mie-1730-python2'] = {
  dia: '2026-12-23', nombre: 'Python II · miércoles 17:30', titulo: 'Dibuja con código',
  niveles: [
  { titulo: 'Una bola de cada color', min: 3, pide: 'Dibuja todas las bolas de la lista, una al lado de otra.',
    idea: 'for c in colores: repite lo de dentro con cada color de la lista.',
    inicial: `from turtle import *

colores = ["hotpink", "gold", "teal", "orangered", "purple"]
speed(0)
hideturtle()
penup()

goto(-160, 0)
dot(60, colores[0])
`,
    solucion: `from turtle import *

colores = ["hotpink", "gold", "teal", "orangered", "purple"]
speed(0)
hideturtle()
penup()

goto(-160, 0)
for c in colores:
    dot(60, c)
    forward(80)
`,
    pistas: ['Pon for c in colores: y mete el dot dentro, con 4 espacios.', 'Dentro del dot, usa c en vez de colores[0].', 'Después de cada bola, avanza: forward(80).'],
    tareas: [
      { texto: 'Salen todos los colores', puntos: 3, prueba: `cs = [p['c'] for p in dib.puntos]\nassert all(c in cs for c in colores), 'faltan colores'` },
      { texto: 'Las bolas no se pisan', puntos: 5, prueba: `assert len({(round(p['x']), round(p['y'])) for p in dib.puntos}) >= 5, 'hay bolas en el mismo sitio'` },
      { texto: 'Vale para cualquier lista de colores', puntos: 2, prueba: `d = con(colores=['red', 'blue', 'green']).dib\nassert len(d.puntos) == 3 and {p['c'] for p in d.puntos} == {'red', 'blue', 'green'}, 'con otra lista no salen sus colores'` }],
    malos: [`from turtle import *\ncolores = ["hotpink", "gold", "teal", "orangered", "purple"]\npenup()\nfor c in colores:\n    dot(60, c)\n`] },
  { titulo: 'Tres copos', min: 4, pide: 'Usa la función copo para dibujar 3 copos en sitios distintos y de tamaños distintos.',
    idea: 'Una función se escribe una vez y se usa muchas: copo(x, y, tam).',
    inicial: `from turtle import *

speed(0)
hideturtle()
Screen().bgcolor("midnightblue")
color("white")
pensize(3)

def copo(x, y, tam):
    penup()
    goto(x, y)
    pendown()
    for i in range(6):
        forward(tam)
        backward(tam)
        right(60)

copo(0, 0, 40)
`,
    solucion: `from turtle import *

speed(0)
hideturtle()
Screen().bgcolor("midnightblue")
color("white")
pensize(3)

def copo(x, y, tam):
    penup()
    goto(x, y)
    pendown()
    for i in range(6):
        forward(tam)
        backward(tam)
        right(60)

copo(-130, 90, 40)
copo(100, 60, 80)
copo(-40, -110, 60)
`,
    pistas: ['La función ya está hecha. Solo hay que llamarla más veces, abajo.', 'copo(-130, 90, 40) dibuja uno arriba a la izquierda.', 'Cambia los tres números en cada llamada.'],
    tareas: [
      { texto: 'Hay al menos 3 copos en sitios distintos', puntos: 5, prueba: `s = {}\nfor l in dib.lineas: s[(round(l['x0']), round(l['y0']))] = s.get((round(l['x0']), round(l['y0'])), 0) + 1\nassert sum(v >= 6 for v in s.values()) >= 3, 'veo menos de 3 copos'` },
      { texto: 'Son de tamaños distintos', puntos: 3, prueba: `import math\nassert len({round(math.hypot(l['x1']-l['x0'], l['y1']-l['y0'])) for l in dib.lineas}) >= 3, 'todos los copos miden lo mismo'` },
      { texto: 'La función copo sigue ahí', puntos: 2, prueba: `assert callable(copo) and codigo.count('copo(') >= 3, 'usa la función copo'` }],
    malos: [] },
  { titulo: 'Luces que se turnan', min: 4, pide: 'Dibuja 8 luces en fila: una roja, una verde, una roja, una verde…',
    idea: 'if elige un camino. else es el otro. encendida = not encendida cambia de True a False.',
    inicial: `from turtle import *

speed(0)
hideturtle()
penup()
goto(-175, 0)

roja = True
for i in range(8):
    dot(40, "red")
    forward(50)
`,
    solucion: `from turtle import *

speed(0)
hideturtle()
penup()
goto(-175, 0)

roja = True
for i in range(8):
    if roja:
        dot(40, "red")
    else:
        dot(40, "green")
    roja = not roja
    forward(50)
`,
    pistas: ['Dentro del for, pregunta: if roja:', 'En el else, pinta la verde.', 'Al final de cada vuelta: roja = not roja'],
    tareas: [
      { texto: 'Hay 8 luces', puntos: 1, prueba: `assert len(dib.puntos) == 8, 'hay %d luces' % len(dib.puntos)` },
      { texto: 'Hay dos colores', puntos: 3, prueba: `assert len({p['c'] for p in dib.puntos}) == 2, 'tiene que haber 2 colores'` },
      { texto: 'Se turnan: nunca dos iguales seguidas', puntos: 6, prueba: `c = [p['c'] for p in dib.puntos]\nassert len(c) > 1 and all(a != b for a, b in zip(c, c[1:])), 'hay dos iguales seguidas'` }],
    malos: [`from turtle import *\npenup()\ngoto(-175, 0)\nfor i in range(8):\n    if i < 4:\n        dot(40, "red")\n    else:\n        dot(40, "green")\n    forward(50)\n`] },
  { titulo: 'Fichas de burbujas', min: 5, pide: 'Cada burbuja tiene su ficha. Dibuja todas en su sitio, con su color y su tamaño.',
    idea: 'b["color"] saca el color de la ficha b.',
    inicial: `from turtle import *

burbujas = [
    {"x": -120, "y": 40, "color": "hotpink", "tam": 60},
    {"x": 0, "y": -60, "color": "teal", "tam": 110},
    {"x": 130, "y": 70, "color": "gold", "tam": 40},
    {"x": 90, "y": -130, "color": "purple", "tam": 80},
]
speed(0)
hideturtle()
penup()

for b in burbujas:
    goto(0, 0)
    dot(50, b["color"])
`,
    solucion: `from turtle import *

burbujas = [
    {"x": -120, "y": 40, "color": "hotpink", "tam": 60},
    {"x": 0, "y": -60, "color": "teal", "tam": 110},
    {"x": 130, "y": 70, "color": "gold", "tam": 40},
    {"x": 90, "y": -130, "color": "purple", "tam": 80},
]
speed(0)
hideturtle()
penup()

for b in burbujas:
    goto(b["x"], b["y"])
    dot(b["tam"], b["color"])
`,
    pistas: ['El color ya sale de la ficha. Haz lo mismo con lo demás.', 'El sitio: goto(b["x"], b["y"])', 'El tamaño va donde ahora pone 50.'],
    tareas: [
      { texto: 'Cada una está en su sitio', puntos: 5, prueba: `assert [(p['x'], p['y']) for p in dib.puntos] == [(b['x'], b['y']) for b in burbujas], 'alguna no está en su x, y'` },
      { texto: 'Cada una tiene su tamaño', puntos: 3, prueba: `assert dib.puntos and [p['r'] for p in dib.puntos] == [b['tam'] for b in burbujas], 'alguna no tiene su tam'` },
      { texto: 'Si añado una ficha, sale sola', puntos: 2, prueba: `d = con(burbujas=[{'x': 5, 'y': 6, 'color': 'red', 'tam': 7}]).dib\nassert len(d.puntos) == 1 and d.puntos[0]['x'] == 5 and d.puntos[0]['r'] == 7, 'no usa los datos de la lista'` }],
    malos: [] },
  { titulo: 'Lo más raro que puedas', min: 8, libre: true, pide: 'Inventa un dibujo rarísimo. El de la muestra es solo un ejemplo: el tuyo tiene que ser distinto.',
    idea: 'random.choice(lista) elige algo al azar. random.randint(1, 9) da un número al azar.',
    inicial: `from turtle import *
import random

speed(0)
hideturtle()
Screen().bgcolor("black")
colores = ["hotpink", "gold", "cyan", "lime"]

def cosa(x, y):
    penup()
    goto(x, y)
    dot(30, random.choice(colores))

cosa(0, 0)
`,
    solucion: `from turtle import *
import random

speed(0)
hideturtle()
Screen().bgcolor("black")
colores = ["hotpink", "gold", "cyan", "lime"]

def cosa(x, y):
    penup()
    goto(x, y)
    pendown()
    pensize(random.randint(2, 6))
    color(random.choice(colores))
    for i in range(12):
        forward(random.randint(10, 60))
        right(random.randint(60, 170))
    dot(random.randint(10, 40), random.choice(colores))

for n in range(12):
    cosa(random.randint(-180, 180), random.randint(-180, 180))
`,
    pistas: ['Llama a cosa muchas veces con un for.', 'Para el sitio: random.randint(-180, 180)', 'Haz que cosa dibuje algo más que un punto: líneas, círculos, letras…'],
    tareas: [
      { texto: 'Hay al menos 20 trazos o puntos', puntos: 3, prueba: `assert len(dib.lineas) + len(dib.puntos) + len(dib.textos) >= 20, 'hay pocas cosas todavía'` },
      { texto: 'Se ven 3 colores o más', puntos: 2, prueba: `assert len(dib.colores) >= 3, 'faltan colores'` },
      { texto: 'Usas una función tuya más de una vez', puntos: 3, prueba: `import ast\na = ast.parse(codigo)\nfs = {n.name for n in ast.walk(a) if isinstance(n, ast.FunctionDef)}\nll = [n for n in ast.walk(a) if isinstance(n, ast.Call) and getattr(n.func, 'id', '') in fs]\nassert fs and (len(ll) > 1 or (ll and usa('For', 'While'))), 'llama a tu función varias veces'` },
      { texto: 'Algo sale al azar', puntos: 2, prueba: `assert 'random.' in codigo or 'randint(' in codigo or 'choice(' in codigo` }],
    malos: [] },
  { estrella: true, titulo: 'El bicho que esquiva', min: 45, pide: 'Haz un juego: tu bicho se mueve con las flechas y esquiva lo que cae.',
    inicial: `from turtle import *
import random

tracer(0)
hideturtle()
penup()
bgcolor("midnightblue")

yo = {"x": 0, "y": -180}
`,
    // Cada paso lleva el programa entero tal como queda al acabarlo. El último es el proyecto terminado.
    tareas: [
      { texto: 'Dibuja tu bicho', explica: 'Una función lo dibuja en su sitio. Hazlo lo más raro que puedas.', pista: 'goto lleva la tinta a un punto y dot pinta una bola.', comprueba: 'Se ve abajo, en el centro.',
        programa: `from turtle import *
import random

tracer(0)
hideturtle()
penup()
bgcolor("midnightblue")

yo = {"x": 0, "y": -180}

def bicho():
    goto(yo["x"], yo["y"])
    dot(50, "hotpink")
    goto(yo["x"], yo["y"] + 5)
    dot(24, "white")
    dot(10, "black")

bicho()
update()
` },
      { texto: 'Muévelo con las flechas', explica: 'Cada flecha cambia su x. Se borra y se pinta otra vez muchas veces por segundo.', pista: 'ontimer vuelve a llamar a pinta pasados 40 milisegundos.', comprueba: 'Va a los dos lados sin dejar rastro.',
        programa: `from turtle import *
import random

tracer(0)
hideturtle()
penup()
bgcolor("midnightblue")

yo = {"x": 0, "y": -180}

def bicho():
    goto(yo["x"], yo["y"])
    dot(50, "hotpink")
    goto(yo["x"], yo["y"] + 5)
    dot(24, "white")
    dot(10, "black")

def izquierda():
    yo["x"] -= 20

def derecha():
    yo["x"] += 20

onkeypress(izquierda, "Left")
onkeypress(derecha, "Right")
listen()

def pinta():
    clear()
    bicho()
    update()
    ontimer(pinta, 40)

pinta()
` },
      { texto: 'Que caigan cosas', explica: 'Una lista guarda dónde está cada bola. Bajan, y al salir por abajo vuelven arriba.', pista: 'Todo va dentro de pinta, antes de update.', comprueba: 'Caen sin parar.',
        programa: `from turtle import *
import random

tracer(0)
hideturtle()
penup()
bgcolor("midnightblue")

yo = {"x": 0, "y": -180}

bolas = []
for i in range(6):
    bolas.append({"x": random.randint(-230, 230), "y": random.randint(250, 700)})

def bicho():
    goto(yo["x"], yo["y"])
    dot(50, "hotpink")
    goto(yo["x"], yo["y"] + 5)
    dot(24, "white")
    dot(10, "black")

def izquierda():
    yo["x"] -= 20

def derecha():
    yo["x"] += 20

onkeypress(izquierda, "Left")
onkeypress(derecha, "Right")
listen()

def pinta():
    clear()
    bicho()
    for b in bolas:
        b["y"] -= 6
        if b["y"] < -250:
            b["y"] = 250
            b["x"] = random.randint(-230, 230)
        goto(b["x"], b["y"])
        dot(30, "lime")
    update()
    ontimer(pinta, 40)

pinta()
` },
      { texto: 'Puntos y choque', explica: 'Cada momento que aguantas suma un punto. Si te toca una bola, se acaba.', pista: 'return sale de pinta: ya no se vuelve a llamar.', comprueba: '¿Quién aguanta más, tú o el profe?',
        programa: `from turtle import *
import random

tracer(0)
hideturtle()
penup()
bgcolor("midnightblue")

yo = {"x": 0, "y": -180}
puntos = {"n": 0}

bolas = []
for i in range(6):
    bolas.append({"x": random.randint(-230, 230), "y": random.randint(250, 700)})

def bicho():
    goto(yo["x"], yo["y"])
    dot(50, "hotpink")
    goto(yo["x"], yo["y"] + 5)
    dot(24, "white")
    dot(10, "black")

def izquierda():
    yo["x"] -= 20

def derecha():
    yo["x"] += 20

onkeypress(izquierda, "Left")
onkeypress(derecha, "Right")
listen()

def pinta():
    clear()
    bicho()
    for b in bolas:
        b["y"] -= 6
        if b["y"] < -250:
            b["y"] = 250
            b["x"] = random.randint(-230, 230)
        goto(b["x"], b["y"])
        dot(30, "lime")
    puntos["n"] += 1
    goto(0, 200)
    color("white")
    write(puntos["n"], align="center", font=("Arial", 24, "bold"))
    for b in bolas:
        if abs(b["x"] - yo["x"]) < 38 and abs(b["y"] - yo["y"]) < 38:
            write("¡PLOF!", align="center", font=("Arial", 60, "bold"))
            update()
            return
    update()
    ontimer(pinta, 40)

pinta()
` } ] }
  ] };
