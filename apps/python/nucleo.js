/* La parte en Python: ejecuta el programa del alumno, dibuja con una tortuga propia y pasa las pruebas de cada nivel. */
globalThis.NUCLEO = {
turtle: String.raw`
import math as _m
_ops = []
_Y = {}
_todas = []
_visto = [0, 0]
class _Op(dict): de = None
def _mete(op, de=None, donde=None):
    o = _Op(op); o.de = de
    if donde is None: _ops.append(o)
    else: _ops.insert(donde, o); _visto[1] = -1
def _borra(de=None):
    _ops[:] = [o for o in _ops if de is not None and o.de is not de]; _visto[1] = -1
def _reset():
    _ops.clear(); _Y.clear(); _todas.clear(); _visto[:] = [0, -1]; _S._limpio(); _Y['t'] = Turtle(); _todas.clear()
def _estado():
    # Solo lo dibujado desde la última vez, salvo que se haya borrado algo.
    desde = _visto[1] if 0 <= _visto[1] <= len(_ops) else 0
    _visto[1] = len(_ops); nuevos = _S._nuevos; _S._nuevos = []
    return dict(desde=desde, ops=_ops[desde:], tortugas=[t._ver() for t in _todas if t._v and t._forma != 'blank'],
                relojes=nuevos, vivo=bool(_S._relojes or _S._teclas or _S._clics))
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
        self._v = True; self._forma = 'classic'; self._ex = (1, 1, 1); _todas.append(self)
    def _ver(self): return dict(x=self._x, y=self._y, a=self._a, f=self._forma, c=self._c, r=self._f, w=self._ex[0], l=self._ex[1])
    def _go(self, x, y):
        x, y = float(x), float(y)
        if len(_ops) > 20000: raise RuntimeError('demasiadas cosas dibujadas')
        if self._d: _mete(dict(t='l', x0=self._x, y0=self._y, x1=x, y1=y, c=self._c, w=self._w), self)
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
        _mete(dict(t='d', x=self._x, y=self._y, r=float(size), c=_col(c) if c else self._c), self)
    def stamp(self): self.dot(10)
    def write(self, arg, move=False, align='left', font=('Arial', 8, 'normal')):
        _mete(dict(t='w', x=self._x, y=self._y, s=str(arg), c=self._c, a=align, f=int(font[1]) if len(font) > 1 else 8, b='bold' in font), self)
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
        if self._p: _mete(dict(t='f', p=self._p[1], c=self._f), self, min(self._p[0], len(_ops))); self._p = None
    def position(self): return Vec2D(self._x, self._y)
    def xcor(self): return self._x
    def ycor(self): return self._y
    def heading(self): return self._a
    def distance(self, x, y=None):
        if y is None: x, y = x.position() if isinstance(x, Turtle) else x
        return _m.hypot(x - self._x, y - self._y)
    def towards(self, x, y=None):
        if y is None: x, y = x.position() if isinstance(x, Turtle) else x
        return _m.degrees(_m.atan2(y - self._y, x - self._x)) % 360
    def clear(self): _borra(self)
    def reset(self):
        _borra(self)
        if self in _todas: _todas.remove(self)
        self.__init__()
    def _nada(self, *a, **k): pass
    speed = _nada
    def hideturtle(self): self._v = False
    def showturtle(self): self._v = True
    def isvisible(self): return self._v
    def shape(self, f=None):
        if f is None: return self._forma
        self._forma = f
    def shapesize(self, w=None, l=None, o=None):
        if w is None: return self._ex
        self._ex = (w, w if l is None else l, o or 1)
    def onclick(self, f, *a, **k):
        _S._clics.append((self, f)) if f else None
    ht = hideturtle; st = showturtle; turtlesize = shapesize
    fd = forward; bk = back = backward; rt = right; lt = left
    setpos = setposition = teleport = goto; seth = setheading
    pu = up = penup; pd = down = pendown; width = pensize; pos = position
Pen = Turtle
class _Pantalla:
    def _limpio(self): self._teclas = {}; self._clics = []; self._relojes = {}; self._nuevos = []; self._n = 0
    def bgcolor(self, *c):
        if not c: return next((o['c'] for o in reversed(_ops) if o['t'] == 'bg'), 'white')
        _ops[:] = [o for o in _ops if o['t'] != 'bg']; _mete(dict(t='bg', c=_col(c)), None, 0)
    def clear(self): _borra(); _todas.clear(); self._limpio()
    def _nada(self, *a, **k): pass
    title = setup = tracer = update = mainloop = exitonclick = colormode = screensize = listen = delay = _nada
    # Lo que pasa después: solo ocurre si la página deja vivo el programa (nucleo.empezar y nucleo.evento).
    def onscreenclick(self, f, *a, **k):
        if f: self._clics.append((None, f))
    onclick = onscreenclick
    def onkeypress(self, f, key=None): self._tecla('baja', f, key)
    def onkeyrelease(self, f, key): self._tecla('sube', f, key)
    def onkey(self, f, key): self._tecla('una', f, key)
    def _tecla(self, cuando, f, key):
        if f: self._teclas[cuando, key] = f
        else: self._teclas.pop((cuando, key), None)
    def ontimer(self, f, t=0): self._n += 1; self._relojes[self._n] = f; self._nuevos.append([self._n, t])
    def bye(self): self._limpio()
    def turtles(self): return list(_todas)
    def window_width(self): return 500
    def window_height(self): return 500
_S = _Pantalla()
def Screen(): return _S
def _pasa(n):
    def f(*a, **k):
        if _Y['t'] not in _todas: _todas.append(_Y['t'])
        return getattr(_Y['t'], n)(*a, **k)
    return f
for _n in dir(Turtle):
    if not _n.startswith('_'): globals()[_n] = _pasa(_n)
for _n in dir(_Pantalla):
    if not _n.startswith('_') and _n != 'clear': globals()[_n] = getattr(_S, _n)
done = _S.mainloop
_reset()
`,
nucleo: String.raw`
import sys, ast, io, json, re, builtins, random, time, turtle
time.sleep = lambda s: None   # aquí no se ve nada hasta que acaba: esperar solo haría perder tiempo
YO = '<tu programa>'
class Bucle(BaseException): pass
class Pregunta(BaseException): pass
TOPE = 400000
_cuenta = [0, TOPE]
def _traza(f, e, a):
    if f.f_code.co_filename != YO: return None
    if e == 'line':
        _cuenta[0] += 1
        if _cuenta[0] > _cuenta[1]: raise Bucle()
    return _traza
class _Vigila:
    def __init__(self, tope=TOPE): self.tope = tope
    def __enter__(self): _cuenta[:] = 0, self.tope; sys.settrace(_traza)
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

def corre(codigo, entradas=(), cambios=None, semilla=None):
    r = Res(); r.error = None; r.pregunta = False; r.ns = {'__name__': '__main__'}
    out = _Salida(); viejo = sys.stdout; pend = list(entradas); viejo_in = builtins.input
    def _input(p=''):
        print(p, end='')
        if not pend and semilla is not None: raise Pregunta()
        if not pend: raise ValueError('input() no tiene más respuestas: escríbelas debajo del programa, una por línea')
        v = pend.pop(0); print(v); return v
    turtle._reset(); random.seed(semilla)
    try:
        arbol = ast.parse(codigo, YO)
        if cambios: arbol = _Cambia(cambios).visit(arbol)
        c = compile(arbol, YO, 'exec')
        sys.stdout = out; builtins.input = _input
        with _Vigila(TOPE if semilla is None else TOPE * 5): exec(c, r.ns)
    except SystemExit: pass
    except Pregunta: r.pregunta = True
    except BaseException as e: r.error = _error(e)
    finally: sys.stdout = viejo; builtins.input = viejo_in; sys.settrace(None)
    r.salida = out.getvalue()
    r.lineas = [l.rstrip() for l in r.salida.splitlines() if l.strip()]
    r.numeros = [float(x) for x in re.findall(r'-?\d+(?:\.\d+)?', r.salida)]
    r.dib = Dibujo(list(turtle._ops))
    return r

def _forma(r): return dict(salida=r.salida, error=r.error, ops=r.dib.ops)
def ejecutar(codigo, entradas='[]'): return json.dumps(_forma(corre(codigo, json.loads(entradas))))

# El proyecto sigue vivo después de ejecutarse. input() se contesta en la página: el programa empieza otra vez,
# con el mismo azar y las respuestas que ya hay, y llega hasta la siguiente pregunta.
def empezar(codigo, entradas, semilla):
    r = corre(codigo, json.loads(entradas), None, semilla)
    return json.dumps(dict(salida=r.salida, error=r.error, pregunta=r.pregunta, **turtle._estado()))
def _sin_input(p=''): raise ValueError('input() solo se puede usar antes de que empiece el movimiento')
def evento(tipo, a=None, b=None):
    S = turtle._S; error = None; out = _Salida(); viejo = sys.stdout, builtins.input; hacer = []
    if tipo == 'reloj': hacer = [(S._relojes.pop(a, None), ())]
    elif tipo == 'clic':
        for t, f in S._clics:
            if t is None or (abs(t._x - a) <= 10 * t._ex[1] and abs(t._y - b) <= 10 * t._ex[0]): hacer.append((f, (a, b)))
    else:
        for cuando in (['sube'] if tipo == 'sube' else ['baja'] if b else ['baja', 'una']):
            for k in dict.fromkeys([a, a.lower(), None]):
                f = S._teclas.get((cuando, k))
                if f: hacer.append((f, ())); break
    try:
        sys.stdout = out; builtins.input = _sin_input
        with _Vigila():
            for f, x in hacer:
                if f: f(*x)
    except SystemExit: S._limpio()
    except BaseException as e: error = _error(e); S._limpio()
    finally: sys.stdout, builtins.input = viejo; sys.settrace(None)
    return json.dumps(dict(salida=out.getvalue(), error=error, pregunta=False, **turtle._estado()))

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
