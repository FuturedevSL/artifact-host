/* La parte en Python: ejecuta el programa del alumno, dibuja con una tortuga propia y pasa las pruebas de cada nivel. */
globalThis.NUCLEO = {
turtle: String.raw`
import math as _m
_ops = []
_Y = {}
def _reset():
    _ops.clear(); _Y.clear(); _Y['t'] = Turtle()
def _col(c):
    if len(c) == 1: c = c[0]
    if isinstance(c, str): return c
    c = tuple(c)
    if all(isinstance(v, float) or v in (0, 1) for v in c): c = tuple(round(v * 255) for v in c)
    return 'rgb(%d,%d,%d)' % c
class Vec2D(tuple):
    def __new__(cls, x, y): return tuple.__new__(cls, (x, y))
class Turtle:
    def __init__(self, *a, **k):
        self._x = self._y = 0.0; self._a = 0.0; self._d = True; self._w = 1; self._c = self._f = 'black'; self._p = None
    def _go(self, x, y):
        x, y = float(x), float(y)
        if len(_ops) > 20000: raise RuntimeError('demasiadas cosas dibujadas')
        if self._d: _ops.append(dict(t='l', x0=self._x, y0=self._y, x1=x, y1=y, c=self._c, w=self._w))
        self._x, self._y = x, y
        if self._p: self._p[1].append([x, y])
    def forward(self, d): self._go(self._x + d * _m.cos(_m.radians(self._a)), self._y + d * _m.sin(_m.radians(self._a)))
    def backward(self, d): self.forward(-d)
    def right(self, a): self._a = (self._a - a) % 360
    def left(self, a): self._a = (self._a + a) % 360
    def goto(self, x, y=None):
        if y is None: x, y = x
        self._go(x, y)
    def setx(self, x): self._go(x, self._y)
    def sety(self, y): self._go(self._x, y)
    def setheading(self, a): self._a = a % 360
    def home(self): self._go(0, 0); self._a = 0.0
    def circle(self, r, extent=None, steps=None):
        e = 360 if extent is None else extent
        n = steps or max(6, int(abs(e) / 10))
        w = e / n; l = 2 * r * _m.sin(_m.radians(w / 2))
        if r < 0: w, l = -w, -l
        self.left(w / 2)
        for _ in range(n): self.forward(l); self.left(w)
        self.right(w / 2)
    def dot(self, size=None, *c):
        if isinstance(size, (str, tuple)): c = (size,); size = None
        if size is None: size = max(self._w + 4, 2 * self._w)
        _ops.append(dict(t='d', x=self._x, y=self._y, r=float(size), c=_col(c) if c else self._c))
    def stamp(self): self.dot(10)
    def write(self, arg, move=False, align='left', font=('Arial', 8, 'normal')):
        _ops.append(dict(t='w', x=self._x, y=self._y, s=str(arg), c=self._c, a=align, f=int(font[1]) if len(font) > 1 else 8, b='bold' in font))
    def penup(self): self._d = False
    def pendown(self): self._d = True
    def isdown(self): return self._d
    def pensize(self, w=None):
        if w is None: return self._w
        self._w = w
    def pencolor(self, *c):
        if not c: return self._c
        self._c = _col(c)
    def fillcolor(self, *c):
        if not c: return self._f
        self._f = _col(c)
    def color(self, *c):
        if not c: return self._c, self._f
        if len(c) == 2: self._c, self._f = _col((c[0],)), _col((c[1],))
        else: self._c = self._f = _col(c)
    def begin_fill(self): self._p = [len(_ops), [[self._x, self._y]]]
    def end_fill(self):
        if self._p: _ops.insert(self._p[0], dict(t='f', p=self._p[1], c=self._f)); self._p = None
    def position(self): return Vec2D(self._x, self._y)
    def xcor(self): return self._x
    def ycor(self): return self._y
    def heading(self): return self._a
    def distance(self, x, y=None):
        if y is None: x, y = x if isinstance(x, tuple) else x.position()
        return _m.hypot(x - self._x, y - self._y)
    def towards(self, x, y=None):
        if y is None: x, y = x
        return _m.degrees(_m.atan2(y - self._y, x - self._x)) % 360
    def clear(self): _ops.clear()
    def reset(self): _ops.clear(); self.__init__()
    def _nada(self, *a, **k): pass
    speed = hideturtle = showturtle = ht = st = shape = shapesize = turtlesize = _nada
    fd = forward; bk = back = backward; rt = right; lt = left
    setpos = setposition = teleport = goto; seth = setheading
    pu = up = penup; pd = down = pendown; width = pensize; pos = position
Pen = Turtle
class _Pantalla:
    def bgcolor(self, *c):
        if c: _ops.append(dict(t='bg', c=_col(c)))
    def clear(self): _ops.clear()
    def _nada(self, *a, **k): pass
    title = setup = tracer = update = mainloop = exitonclick = colormode = screensize = listen = _nada
    onscreenclick = onclick = onkey = onkeypress = delay = bye = _nada
    def ontimer(self, f, t=0): pass
    def window_width(self): return 500
    def window_height(self): return 500
_S = _Pantalla()
def Screen(): return _S
def _pasa(n): return lambda *a, **k: getattr(_Y['t'], n)(*a, **k)
for _n in dir(Turtle):
    if not _n.startswith('_'): globals()[_n] = _pasa(_n)
for _n in dir(_Pantalla):
    if not _n.startswith('_') and _n != 'clear': globals()[_n] = getattr(_S, _n)
done = _S.mainloop
_reset()
`,
nucleo: String.raw`
import sys, ast, io, json, re, builtins, random, turtle
YO = '<tu programa>'
class Bucle(BaseException): pass
TOPE = 400000
_cuenta = [0]
def _traza(f, e, a):
    if f.f_code.co_filename != YO: return None
    if e == 'line':
        _cuenta[0] += 1
        if _cuenta[0] > TOPE: raise Bucle()
    return _traza
class _Vigila:
    def __enter__(self): _cuenta[0] = 0; sys.settrace(_traza)
    def __exit__(self, *a): sys.settrace(None)
class _Salida(io.StringIO):
    def write(self, s):
        if self.tell() > 20000: raise Bucle()
        return super().write(s)

class Dibujo:
    def __init__(self, ops):
        self.ops = ops
        self.lineas = [o for o in ops if o['t'] == 'l']; self.puntos = [o for o in ops if o['t'] == 'd']
        self.textos = [o['s'] for o in ops if o['t'] == 'w']; self.rellenos = [o for o in ops if o['t'] == 'f']
        self.fondo = ([None] + [o['c'] for o in ops if o['t'] == 'bg'])[-1]
        self.colores = {o['c'] for o in ops if o['t'] in 'ldfw'}
class Res: pass

AYUDA = {
 'NameError': 'Usas un nombre que Python no conoce. ¿Está bien escrito? ¿Lo has creado antes?',
 'IndentationError': 'Los espacios del principio de la línea no cuadran. Dentro de for, if o def van 4 espacios.',
 'TabError': 'Hay tabuladores mezclados con espacios. Usa solo 4 espacios.',
 'SyntaxError': 'Python no entiende esa línea. Mira los dos puntos, los paréntesis y las comillas (también en la línea de arriba).',
 'TypeError': 'Mezclas cosas que no van juntas, o a una función le faltan o le sobran datos.',
 'IndexError': 'Pides una posición que la lista no tiene. Recuerda que empieza en 0.',
 'KeyError': 'El diccionario no tiene esa clave.',
 'ValueError': 'El dato es del tipo correcto, pero su valor no vale ahí.',
 'AttributeError': 'Ese objeto no tiene lo que pones después del punto. ¿Está bien escrito? ¿Lo creas en __init__?',
 'ZeroDivisionError': 'Estás dividiendo entre 0.',
 'RecursionError': 'La función se llama a sí misma sin parar.',
 'ModuleNotFoundError': 'Ese módulo no está en esta página.',
 'Bucle': 'El programa no termina nunca. Mira la condición del bucle: ¿algo cambia en cada vuelta?'}
def _error(e):
    n = type(e).__name__; linea = None
    if isinstance(e, SyntaxError): linea = e.lineno; msg = e.msg
    else:
        msg = str(e); t = e.__traceback__
        while t:
            if t.tb_frame.f_code.co_filename == YO: linea = t.tb_lineno
            t = t.tb_next
    if n == 'Bucle': return dict(tipo='Bucle sin fin', msg='', linea=linea, ayuda=AYUDA[n])
    return dict(tipo=n, msg=msg, linea=linea, ayuda=AYUDA.get(n, ''))

class _Cambia(ast.NodeTransformer):
    def __init__(self, c): self.c = dict(c)
    def visit_FunctionDef(self, n): return n
    visit_ClassDef = visit_FunctionDef
    def visit_Assign(self, n):
        t = n.targets[0]
        if isinstance(t, ast.Name) and t.id in self.c:
            n.value = ast.copy_location(ast.parse(repr(self.c.pop(t.id)), mode='eval').body, n.value)
        return ast.fix_missing_locations(n)

def corre(codigo, entradas=(), cambios=None):
    r = Res(); r.error = None; r.ns = {'__name__': '__main__'}
    out = _Salida(); viejo = sys.stdout; pend = list(entradas); viejo_in = builtins.input
    def _input(p=''):
        print(p, end='')
        if not pend: raise ValueError('input() no tiene más respuestas: escríbelas debajo del programa, una por línea')
        v = pend.pop(0); print(v); return v
    turtle._reset(); random.seed()
    try:
        arbol = ast.parse(codigo, YO)
        if cambios: arbol = _Cambia(cambios).visit(arbol)
        c = compile(arbol, YO, 'exec')
        sys.stdout = out; builtins.input = _input
        with _Vigila(): exec(c, r.ns)
    except SystemExit: pass
    except BaseException as e: r.error = _error(e)
    finally: sys.stdout = viejo; builtins.input = viejo_in; sys.settrace(None)
    r.salida = out.getvalue()
    r.lineas = [l.rstrip() for l in r.salida.splitlines() if l.strip()]
    r.numeros = [float(x) for x in re.findall(r'-?\d+(?:\.\d+)?', r.salida)]
    r.dib = Dibujo(list(turtle._ops))
    return r

def _forma(r): return dict(salida=r.salida, error=r.error, ops=r.dib.ops)
def ejecutar(codigo, entradas='[]'): return json.dumps(_forma(corre(codigo, json.loads(entradas))))

def _norma(codigo):
    try: return ast.dump(ast.parse(codigo))
    except SyntaxError: return codigo

def corregir(codigo, nivel):
    nivel = json.loads(nivel); ent = nivel.get('entradas', [])
    r = corre(codigo, ent); tareas = []
    try: arbol = ast.parse(codigo)
    except SyntaxError: arbol = ast.parse('')
    nombres = {type(n).__name__ for n in ast.walk(arbol)}
    base = dict(r.ns)
    def con(**c):
        q = corre(codigo, ent, c)
        if q.error: raise AssertionError('con otros datos el programa da error')
        return q
    def cerca(a, b): return isinstance(a, (int, float)) and abs(a - b) < 1e-3 * max(1, abs(b))
    base.update(R=r, salida=r.salida, lineas=r.lineas, numeros_=r.numeros, dib=r.dib, con=con, cerca=cerca,
                usa=lambda *n: any(x in nombres for x in n), codigo=codigo)
    for t in nivel['tareas']:
        ok, det = True, ''
        if r.error: ok = False
        else:
            viejo = sys.stdout; sys.stdout = _Salida()
            try:
                with _Vigila(): exec(compile(t['prueba'], '<prueba>', 'exec'), dict(base))
            except AssertionError as e: ok, det = False, str(e)
            except BaseException as e:
                ok = False; x = _error(e)
                det = 'Falta crear ' + e.name if isinstance(e, NameError) and x['linea'] is None else x['tipo'] + (': ' + x['msg'] if x['msg'] else '')
            finally: sys.stdout = viejo; sys.settrace(None)
        tareas.append(dict(ok=ok, detalle=det))
    d = _forma(r); d.update(tareas=tareas, igual=_norma(codigo) == _norma(nivel['solucion']), intacto=_norma(codigo) == _norma(nivel['inicial']))
    return json.dumps(d)
`};
