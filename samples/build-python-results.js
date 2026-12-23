// Runs every Python sample with Pyodide and stores what the browser would send with it.
// Run it after changing samples/python: npm run samples
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { createRequire } from "node:module";
import "../apps/python/nucleo.js";
import { resultKey } from "../src/apps.js";

const HERE = import.meta.dirname;
globalThis.CLASES = {};
for (const file of fs.readdirSync(path.join(HERE, "python"))) await import(`./python/${file}`);

// Pyodide's files are CommonJS and this package is not, so they are loaded from a copy outside it.
const copy = fs.mkdtempSync(path.join(os.tmpdir(), "pyodide-"));
fs.cpSync(path.resolve(HERE, "../apps/python/lib"), copy, { recursive: true });
const { loadPyodide } = createRequire(import.meta.url)(path.join(copy, "pyodide.js"));
const py = await loadPyodide({ indexURL: `${copy}/` });
fs.rmSync(copy, { recursive: true });
py.FS.writeFile("/home/pyodide/turtle.py", globalThis.NUCLEO.turtle);
py.FS.writeFile("/home/pyodide/nucleo.py", globalThis.NUCLEO.nucleo);
py.runPython('import sys\nsys.path.insert(0, "/home/pyodide")\nimport nucleo');
const nucleo = py.pyimport("nucleo");

// The same summary as resume() in apps/python/app.js
const summary = (r) => JSON.stringify({ escribe: r.salida.slice(0, 1200), dibuja: r.ops.slice(0, 40).map((o) => (o.t === "f" ? { t: "f", c: o.c } : o)), cosas_dibujadas: r.ops.length }).slice(0, 6000);
const results = {};
for (const level of Object.values(globalThis.CLASES).flatMap((c) => c.niveles)) {
  for (const program of [level.solucion, level.inicial, ...(level.malos || [])]) {
    const r = JSON.parse(nucleo.corregir(program, JSON.stringify(level)));
    results[resultKey(level, program)] = {
      produce: r.error ? `Error: ${r.error.tipo} ${r.error.msg}` : summary(r),
      comprobaciones: r.tareas.map((t) => ({ ok: t.ok, detalle: t.detalle.slice(0, 200) })),
    };
  }
}
fs.writeFileSync(path.join(HERE, "python-results.json"), `${JSON.stringify(results, null, 1)}\n`);
console.log(`${Object.keys(results).length} programs`);
process.exit(0);
