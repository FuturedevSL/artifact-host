import crypto from "node:crypto";
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import zlib from "node:zlib";
import { pathToFileURL } from "node:url";
import { Ai, Queue } from "./ai.js";
import { APPS } from "./apps.js";
import { readConfig } from "./config.js";
import { Editors } from "./editors.js";
import { createMcpHandler } from "./mcp.js";
import { fillIn } from "./requests.js";
import { hasStar, MAX_FILE_BYTES, PAGE_ID, Store, UserError } from "./store.js";
import { verifyUpload } from "./uploads.js";

const TYPES = {
  html: "text/html; charset=utf-8", js: "text/javascript; charset=utf-8", mjs: "text/javascript; charset=utf-8", css: "text/css; charset=utf-8",
  json: "application/json", txt: "text/plain; charset=utf-8", md: "text/plain; charset=utf-8", csv: "text/csv; charset=utf-8", svg: "image/svg+xml",
  png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg", gif: "image/gif", webp: "image/webp", ico: "image/x-icon", cur: "image/x-icon",
  woff2: "font/woff2", woff: "font/woff", ttf: "font/ttf", wav: "audio/wav", mp3: "audio/mpeg", ogg: "audio/ogg", mp4: "video/mp4", webm: "video/webm",
  pdf: "application/pdf", zip: "application/zip", wasm: "application/wasm",
};
const COMPRESSIBLE = /^(html|js|mjs|css|json|svg|wasm|txt|md|csv)$/;
// Pages load nothing from other sites: students' browsers talk only to this host.
const PAGE_CSP = "default-src 'self' data: blob:; script-src 'self' 'unsafe-inline' 'unsafe-eval' blob:; style-src 'self' 'unsafe-inline'; connect-src 'self' data: blob:; worker-src 'self' blob:; frame-src 'self' data: blob:; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'self'";
const GRADE_WAIT_MS = 5000;
const DEVICE_PER_DAY = 80;
const QUESTIONS_PER_DAY = 200;
const SUBMIT_PER_PAGE_DAY = 2000;

const digest = (value) => crypto.createHash("sha256").update(String(value)).digest();
const same = (a, b) => crypto.timingSafeEqual(digest(a), digest(b));
const message = (title, line) => `<!DOCTYPE html><html lang="es"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${title}</title><p style="font:20px system-ui;margin:40px">${line}</p></html>`;
const NOT_FOUND = message("No está", "Aquí no hay ninguna página, o ya ha caducado. Abre el enlace de tu clase. Si no lo tienes, pídeselo al profe.");
const NO_EDITOR = message("No está", "Este editor no está, o todavía se está bajando. Prueba otra vez dentro de un minuto.");

export function createHost(config, { gradeWaitMs = GRADE_WAIT_MS, editors: editorOptions } = {}) {
  const store = new Store(config.dataDir, config);
  const ai = new Ai(config.ai);
  const today = (date = new Date()) => date.toLocaleDateString("sv", { timeZone: config.timeZone });
  const queue = new Queue({ parallel: config.parallel, perDay: config.gradesPerDay, today });
  const editors = new Editors(config.dataDir, editorOptions);
  editors.start();
  const handleMcp = createMcpHandler({ config, store, ai, queue, today, editors });

  function send(res, status, type, body, headers = {}) {
    res.writeHead(status, { "content-type": type, "x-content-type-options": "nosniff", "referrer-policy": "no-referrer", "x-robots-tag": "noindex", ...(status >= 400 ? { "cache-control": "no-store" } : {}), ...headers });
    res.end(body);
  }

  async function readBody(req, max) {
    const chunks = [];
    let bytes = 0;
    for await (const chunk of req) {
      bytes += chunk.length;
      if (bytes > max) throw "grande";
      chunks.push(chunk);
    }
    try {
      return JSON.parse(Buffer.concat(chunks));
    } catch {
      throw "peticion";
    }
  }

  /* ---------- files ---------- */
  const zipped = new Map();
  async function sendFile(req, res, file, headers = {}) {
    const stat = await fs.promises.stat(file).catch(() => null);
    if (!stat?.isFile()) return send(res, 404, TYPES.html, NOT_FOUND);
    const extension = path.extname(file).slice(1).toLowerCase();
    const etag = `"${stat.size}-${Math.round(stat.mtimeMs)}"`;
    const all = { etag, "cache-control": "no-cache", "content-security-policy": PAGE_CSP, vary: "accept-encoding", ...headers };
    if (req.headers["if-none-match"] === etag) {
      res.writeHead(304, all);
      return res.end();
    }
    const type = TYPES[extension] || "application/octet-stream";
    // Only the apps and the editors are kept compressed in memory: a small set of files that don't change.
    if ((file.startsWith(APPS_ROOT) || file.startsWith(editors.root)) && COMPRESSIBLE.test(extension) && /\bgzip\b/.test(req.headers["accept-encoding"] || "")) {
      if (zipped.size > 300) zipped.clear();
      if (!zipped.has(file)) {
        zipped.set(file, fs.promises.readFile(file).then((raw) => new Promise((ok, no) => zlib.gzip(raw, (err, out) => (err ? no(err) : ok(out))))));
      }
      return send(res, 200, type, await zipped.get(file), { ...all, "content-encoding": "gzip" });
    }
    return stream(req, res, file, stat.size, { ...all, "content-type": type });
  }

  function stream(req, res, file, size, headers) {
    const range = /^bytes=(\d+)-(\d*)$/.exec(req.headers.range || "");
    const start = range ? Number(range[1]) : 0;
    const end = range && range[2] ? Math.min(Number(range[2]), size - 1) : size - 1;
    if (range && (start >= size || end < start)) return send(res, 416, TYPES.txt, "", { "content-range": `bytes */${size}` });
    res.writeHead(range ? 206 : 200, {
      ...headers, "content-length": Math.max(0, end - start + 1), "accept-ranges": "bytes", "x-content-type-options": "nosniff", "referrer-policy": "no-referrer", "x-robots-tag": "noindex",
      ...(range ? { "content-range": `bytes ${start}-${end}/${size}` } : {}),
    });
    if (req.method === "HEAD" || size === 0) return res.end();
    fs.createReadStream(file, { start, end }).on("error", () => res.destroy()).pipe(res);
  }

  /* ---------- pages ---------- */
  function sendApp(res, page, name = "index.html") {
    const html = fs.readFileSync(path.join(APPS[page.app].dir, name), "utf8")
      .replace("<head>", `<head>\n<base href="/apps/${page.app}/">`)
      .replace(/<title>[^<]*<\/title>/, () => `<title>${page.title.replace(/[&<>]/g, (c) => `&#${c.charCodeAt(0)};`)}</title>`)
      .replace('src="niveles.js"', `src="/p/${page.id}/niveles.js"`);
    send(res, 200, TYPES.html, html, { "cache-control": "no-cache", "content-security-policy": PAGE_CSP });
  }

  function servePage(req, res, page, rest) {
    if (rest === null) return send(res, 302, TYPES.txt, "", { location: `/p/${page.id}/` });
    if (page.app && rest === "") return sendApp(res, page);
    if (page.app && rest === "proyector" && hasStar(page)) return sendApp(res, page, "proyector.html");
    if (page.app && rest === "niveles.js") return send(res, 200, TYPES.js, APPS[page.app].data(page), { "cache-control": "no-cache" });
    let file;
    try {
      file = store.filePath(page.id, rest === "" ? "index.html" : rest.endsWith("/") ? `${rest}index.html` : rest);
    } catch {
      return send(res, 404, TYPES.html, NOT_FOUND);
    }
    return sendFile(req, res, file);
  }

  function serveEditor(req, res, rest, search) {
    const found = editors.find(rest);
    if (!found) return send(res, 404, TYPES.html, NO_EDITOR);
    if (found.redirect) return send(res, 302, TYPES.txt, "", { location: found.redirect + search, "cache-control": "no-cache" });
    return sendFile(req, res, found.file, { "cache-control": "public, max-age=31536000, immutable" });
  }

  /* ---------- what pages send ---------- */
  const devices = new Map();
  function countDevice(device, mustWait = true, { kind = "", perDay = DEVICE_PER_DAY, waitMs = gradeWaitMs } = {}) {
    if (typeof device !== "string" || !/^[0-9a-f]{8}$/.test(device)) throw "peticion";
    device = kind + device;
    if (devices.size > 5000) devices.clear();
    const now = Date.now();
    const seen = devices.get(device)?.day === today() ? devices.get(device) : { day: today(), count: 0, last: 0 };
    if (mustWait && now - seen.last < waitMs) throw "espera";
    if (seen.count >= perDay) throw "limite";
    devices.set(device, { ...seen, count: seen.count + 1, last: mustWait ? now : seen.last });
  }

  // Programs the AI could not grade: only those levels can be skipped.
  const ungraded = new Map();
  const ungradedKey = (page, body) => `${page.id} ${body.puesto} ${body.n}`;
  function skip(page, body) {
    const key = ungradedKey(page, body ?? {});
    const submission = ungraded.get(key);
    if (!submission) throw "corrige";
    store.addSubmission(submission);
    ungraded.delete(key);
    return { ok: true };
  }

  const about = (page, level, body) => ({ pagina: page.id, tipo: page.app, grupo: page.group, clase: page.date, nivel: level.titulo, n: body.n });

  /** The project of the class: nobody grades it, it is only stored. */
  function handIn(page, body) {
    const level = page.levels?.niveles[body?.n - 1];
    if (!level?.estrella) throw "niveles";
    const app = APPS[page.app];
    const sent = app.read(body, level);
    countDevice(body.puesto);
    store.addSubmission({ ...about(page, level, body), estrella: true, nota: null, ok: null, fallos: [], modelo: "ninguno", ...app.stored(sent, level), intento: sent.intento, seg: sent.seg, puesto: body.puesto });
    return { ok: true };
  }

  async function grade(page, body) {
    const app = APPS[page.app];
    const level = page.levels?.niveles[body?.n - 1];
    if (!app || !level || level.estrella) throw "niveles";
    const sent = app.read(body, level);
    countDevice(body.puesto, !sent.error);
    const started = Date.now();
    const common = about(page, level, body);
    const own = { ...app.stored(sent, level), intento: sent.intento, seg: sent.seg, puesto: body.puesto };
    if (sent.error) {
      store.addSubmission({ ...common, nota: null, ok: false, fallos: [], modelo: "ninguno", ...own });
      return { ok: true };
    }
    const key = digest(JSON.stringify([page.id, body.n, level, app.cacheKey(sent)])).toString("hex");
    let verdict;
    try {
      if (!ai.configured) throw "ia";
      verdict = app.finish(await queue.run(key, () => ai.grade(app.prompt(level, sent), level.tareas.length, { doubt: (v) => app.doubt(v, level, sent) })));
    } catch (err) {
      if (typeof err === "string" && err !== "ia") throw err;
      if (ungraded.size >= 1000) ungraded.delete(ungraded.keys().next().value);
      ungraded.set(ungradedKey(page, body), { ...common, nota: null, ok: null, sin_corregir: true, fallos: [], modelo: "ninguno", ...own });
      devices.get(body.puesto).last = 0;
      throw err;
    }
    ungraded.delete(ungradedKey(page, body));
    store.addSubmission({
      ...common, nota: verdict.nota, ok: verdict.nota > 5, fallos: level.tareas.filter((_t, i) => !verdict.tareas[i]).map((t) => t.texto), modelo: ai.model,
      ...own, tardo: Math.round((Date.now() - started) / 100) / 10,
    });
    return verdict;
  }

  const received = new Map();
  function submit(page, body) {
    if (body?.datos === undefined || JSON.stringify(body.datos).length > 10_000) throw "peticion";
    countDevice(body.puesto);
    const key = `${page.id} ${today()}`;
    if (!received.has(key) && received.size > 500) received.clear();
    if ((received.get(key) || 0) >= SUBMIT_PER_PAGE_DAY) throw "limite";
    received.set(key, (received.get(key) || 0) + 1);
    store.addSubmission({ pagina: page.id, tipo: "pagina", grupo: page.group, clase: page.date, datos: body.datos, puesto: body.puesto });
    return { ok: true };
  }

  /** What a page with "shared_answers" received today, for the page itself: whoever has its link can read it. The device goes scrambled, so nobody can send in its place. */
  function shared(page) {
    const envios = store.submissions
      .filter((s) => s.pagina === page.id && s.tipo === "pagina" && today(new Date(s.ts)) === today())
      .map(({ id, puesto, datos, ts }) => ({ id, puesto: digest(`${config.token} ${page.id} ${puesto}`).toString("hex").slice(0, 8), datos, ts }));
    return { envios };
  }

  /** One of the page's own questions to the AI. What the student writes is not stored, and only answers of a fixed list come back. */
  async function askAi(page, body) {
    const request = Object.hasOwn(page.ai_requests ?? {}, body?.pedido) && page.ai_requests[body.pedido];
    if (!request) throw "cerrado";
    const prompt = fillIn(request, body.campos);
    if (!prompt) throw "peticion";
    countDevice(body.puesto, true, { kind: "ia ", perDay: QUESTIONS_PER_DAY, waitMs: gradeWaitMs / 2 });
    if (!ai.configured) throw "ia";
    return queue.run(`ia ${JSON.stringify([request, prompt])}`, () => ai.count(prompt, request));
  }

  async function answer(req, res, page, action) {
    // A space every 10 s: proxies cut connections that stay silent while the AI thinks.
    res.writeHead(200, { "content-type": "application/json", "cache-control": "no-store", "x-accel-buffering": "no", "x-content-type-options": "nosniff" });
    const beat = setInterval(() => res.write(" "), 10_000);
    let result;
    try {
      const body = await readBody(req, 60_000);
      result = action === "corrige" ? await grade(page, body) : action === "ia" ? await askAi(page, body) : action === "salta" ? skip(page, body) : action === "entrega" ? handIn(page, body) : submit(page, body);
    } catch (err) {
      if (typeof err !== "string") console.error(new Date().toISOString(), "request failed:", err.message);
      result = { error: typeof err === "string" ? err : "ia" };
    }
    clearInterval(beat);
    res.end(JSON.stringify(result));
  }

  /* ---------- signed uploads ---------- */
  async function upload(req, res, url) {
    const [, id, name] = /^\/upload\/([^/]+)\/(.+)$/.exec(url.pathname) || [];
    if (!verifyUpload(config.token, id, name, url.searchParams) || !store.page(id)) return send(res, 403, TYPES.json, '{"error":"invalid or expired link"}');
    const chunks = [];
    let bytes = 0;
    for await (const chunk of req) {
      bytes += chunk.length;
      if (bytes > MAX_FILE_BYTES) return send(res, 413, TYPES.json, '{"error":"file too large"}', { connection: "close" });
      chunks.push(chunk);
    }
    store.writeFile(id, name, Buffer.concat(chunks));
    return send(res, 201, TYPES.json, JSON.stringify({ path: name, bytes }));
  }

  async function route(req, res) {
    const url = new URL(req.url, "http://host");
    const pathname = decodeURIComponent(url.pathname);
    if (pathname === "/health") return send(res, 200, TYPES.json, '{"ok":true}');
    if (pathname === "/mcp") {
      const header = req.headers.authorization || "";
      if (!header.startsWith("Bearer ") || !same(header.slice(7), config.token)) return send(res, 401, TYPES.json, '{"error":"unauthorized"}');
      return handleMcp(req, res);
    }
    if (pathname.startsWith("/upload/") && req.method === "PUT") return upload(req, res, url);
    const [, id, slash, rest] = /^\/p\/([^/]+)(\/(.*))?$/s.exec(pathname) || [];
    const page = id && PAGE_ID.test(id) ? store.page(id) : undefined;
    const action = /^api\/(corrige|envia|salta|entrega|ia)$/.exec(rest || "")?.[1];
    if (page && action && req.method === "POST") return answer(req, res, page, action);
    if (req.method !== "GET" && req.method !== "HEAD") return send(res, 405, TYPES.txt, "", { allow: "GET, HEAD" });
    if (page?.shared_answers && rest === "api/envios") return send(res, 200, TYPES.json, JSON.stringify(shared(page)), { "cache-control": "no-store" });
    if (page) return servePage(req, res, page, slash ? rest : null);
    if (pathname.startsWith("/editor/")) return serveEditor(req, res, pathname.slice(8), url.search);
    // The Scratch editor asks for its chunks at the root.
    const asset = pathname.startsWith("/chunks/") ? `/apps/scratch${pathname}` : pathname;
    const file = path.join(APPS_ROOT, path.normalize(asset).replace(/^\/apps\//, ""));
    if (asset.startsWith("/apps/") && file.startsWith(APPS_ROOT) && !file.endsWith(".html")) return sendFile(req, res, file);
    return send(res, 404, TYPES.html, NOT_FOUND);
  }

  const server = http.createServer((req, res) => {
    route(req, res).catch((err) => {
      const known = err instanceof UserError || err instanceof URIError || typeof err === "string";
      if (!known) console.error(err);
      if (res.headersSent) res.destroy();
      else send(res, known ? 400 : 500, TYPES.json, JSON.stringify({ error: err instanceof UserError ? err.message : "error" }));
    });
  });
  server.requestTimeout = 300_000;
  const cleaning = setInterval(() => {
    try {
      store.purge();
      store.expirePages();
    } catch (err) {
      console.error("cleaning failed:", err);
    }
  }, 3_600_000);
  cleaning.unref();
  server.on("close", () => editors.stop());
  return { server, store, editors };
}

const APPS_ROOT = path.resolve(import.meta.dirname, "../apps") + path.sep;

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const config = readConfig(process.env);
  const { server } = createHost(config);
  server.listen(config.port, config.host, () => console.log(`artifact-host on port ${config.port}, pages at ${config.publicUrl}, AI ${config.ai.key ? config.ai.model : "not configured"}`));
  // Docker sends SIGTERM and waits 10 s: let the corrections in flight finish if they can.
  process.on("SIGTERM", () => {
    server.close(() => process.exit(0));
    setTimeout(() => process.exit(0), 8000).unref();
  });
}
