importScripts('lib/pyodide.js', 'nucleo.js');
let py;
const listo = (async () => {
  py = await loadPyodide({ indexURL: new URL('lib/', location.href).href });
  py.FS.writeFile('/home/pyodide/turtle.py', NUCLEO.turtle); py.FS.writeFile('/home/pyodide/nucleo.py', NUCLEO.nucleo);
  py.runPython('import sys\nsys.path.insert(0, "/home/pyodide")\nimport nucleo');
})();
listo.then(() => postMessage({ listo: true }), e => postMessage({ fallo: String(e) }));
onmessage = async ({ data: { id, fn, args } }) => {
  await listo;
  const m = py.pyimport('nucleo');
  try { postMessage({ id, r: JSON.parse(m[fn](...args)) }); } catch (e) { postMessage({ id, error: String(e) }); }
};
