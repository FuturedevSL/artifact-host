// The two level apps in a real browser, against the fake AI. Needs Playwright with Chromium.
// npm run test:browser [folder for screenshots]
import fs from "node:fs";
import { createRequire } from "node:module";
import { startHost } from "./helpers.js";

const { chromium } = createRequire(import.meta.url)("playwright");
const shots = process.argv[2];
if (shots) fs.mkdirSync(shots, { recursive: true });
const host = await startHost();
const browser = await chromium.launch();
let failures = 0;
const check = (ok, what) => {
  if (!ok) failures++;
  console.log(ok ? "ok  " : "FAIL", what);
};

async function open(url, viewport = { width: 1366, height: 768 }) {
  const page = await (await browser.newContext({ viewport })).newPage();
  const problems = [];
  page.setDefaultTimeout(40_000);
  page.on("pageerror", (err) => problems.push(err.message));
  page.on("response", (r) => r.status() >= 400 && problems.push(`${r.status()} ${r.url()}`));
  page.on("console", (m) => m.type() === "error" && problems.push(m.text()));
  page.on("request", (r) => /^http/.test(r.url()) && !r.url().startsWith(host.base) && problems.push(`outside: ${r.url()}`));
  await page.goto(url);
  return { page, problems };
}
const shot = (page, name) => shots && page.screenshot({ path: `${shots}/${name}.png` });
const later = (page) => page.evaluate(() => {
  window.jump = (window.jump || 0) + 60_000;
  if (!window.realNow) {
    window.realNow = Date.now;
    Date.now = () => window.realNow.call(Date) + window.jump;
  }
});

async function scratch() {
  const levels = await host.call("get_levels_example", { app: "scratch" });
  const { url, page_id: id } = await host.call("publish_page", { title: "El trineo & <b>", app: "scratch", levels });
  const { page, problems } = await open(url);
  await page.waitForFunction(() => globalThis.PRUEBA?.lista);
  check((await page.title()) === "El trineo & <b>", "scratch: the title is the page's");
  const put = (...stacks) => page.evaluate(async (x) => {
    await PRUEBA.pon({ Trineo: x });
    PRUEBA.guarda();
  }, stacks);
  const right = [["event_whenkeypressed", "right arrow"], ["motion_changexby", 10]];
  const grade = async () => {
    await later(page);
    await page.click("#corregir");
    await page.waitForFunction(() => !document.querySelector("#nota").hidden);
    return page.textContent("#nota");
  };
  await put(right, [["event_whenflagclicked"], ["looks_say", "me llamo Hugo"]]);
  const good = await grade();
  check(/Funciona como el ejemplo/.test(good) && !/MODELO/.test(good) && await page.isVisible("#siguiente"), "scratch: a good program passes, with fixed sentences");
  await shot(page, "scratch");
  const [{ programa }] = (await host.call("list_submissions", { page_id: id })).submissions;
  check(/texto 1/.test(programa) && !/Hugo/.test(programa), "scratch: what the student types stays in the computer");
  await page.reload();
  await page.waitForFunction(() => globalThis.PRUEBA?.lista);
  check((await page.evaluate(() => PRUEBA.mio().Trineo.length)) === 2, "scratch: the work is still there after reloading");
  check(!problems.length, `scratch: no errors ${problems.join(" | ")}`);
}

async function python() {
  const levels = await host.call("get_levels_example", { app: "python" });
  const { url, page_id: id } = await host.call("publish_page", { title: "Python", app: "python", levels });
  const { page, problems } = await open(url);
  await page.waitForFunction(() => document.getElementById("salida2").textContent !== "Cargando…" || !document.getElementById("lienzo2").hidden);
  const put = (code) => page.evaluate((c) => document.querySelector(".CodeMirror").CodeMirror.setValue(c), code);
  const grade = async (pattern) => {
    await later(page);
    await page.click("#corregir");
    await page.waitForFunction((p) => !document.getElementById("nota").hidden && new RegExp(p).test(document.getElementById("nota").textContent) && !document.getElementById("corregir").disabled, pattern);
  };
  await grade("no has cambiado");
  await put("print(pepe");
  await grade("Todavía no arranca");
  await put(`${levels.niveles[0].solucion}\n# MAL`);
  await grade("4 / 10");
  check(await page.isHidden("#siguiente") && (await page.locator("#tareas .falta").count()) === 1, "python: a 4 does not pass and marks what is missing");
  await shot(page, "python-4");
  for (let i = 0; i < levels.niveles.length; i++) {
    await put(`${levels.niveles[i].solucion}\n`);
    await grade("9,5 / 10");
    if (i < levels.niveles.length - 1) await page.click("#siguiente");
  }
  await shot(page, "python");
  await page.waitForFunction(() => document.getElementById("estado").textContent === "");
  await put("while True: pass");
  await page.click("#ejecutar");
  await page.waitForFunction(() => /Bucle|parado/.test(document.getElementById("salida").textContent));
  const { submissions } = await host.call("list_submissions", { page_id: id });
  check(submissions.length === levels.niveles.length + 2 && submissions[0].nota === null && /SyntaxError/.test(submissions[0].frase), "python: every try is stored, also the one that doesn't start");
  check(!submissions.some((s) => JSON.stringify(s).includes("MODELO")) && !/MODELO/.test(await page.textContent("body")), "python: the model's words are nowhere");
  check(!problems.length, `python: no errors ${problems.join(" | ")}`);
  const phone = await open(url, { width: 390, height: 800 });
  await phone.page.waitForSelector("#corregir");
  check(await phone.page.evaluate(() => document.documentElement.scrollWidth <= 390), "python: fits in a phone");
}

const results = await Promise.allSettled([scratch(), python()]);
for (const r of results) if (r.status === "rejected") check(false, r.reason.message);
await browser.close();
console.log(failures ? `${failures} failures` : "Browser: all good");
process.exit(failures ? 1 : 0);
