// Is the star level of a class well made? Runs every step on a local host and takes pictures of what students and the projector show.
// npm run check -- <niveles.js | levels.json> <folder for screenshots>     Needs Playwright with Chromium.
import fs from "node:fs";
import { createRequire } from "node:module";
import { APPS } from "../src/apps.js";
import { startHost } from "./helpers.js";

const [file, shots] = process.argv.slice(2);
if (!file || !shots) throw new Error("npm run check -- <niveles.js | levels.json> <folder>");
fs.mkdirSync(shots, { recursive: true });
const { chromium } = createRequire(import.meta.url)("playwright");
const wrong = [];

globalThis.CLASES = {};
const source = fs.readFileSync(file, "utf8");
if (!file.endsWith(".json")) (0, eval)(source);
const levels = JSON.parse(file.endsWith(".json") ? source : JSON.stringify(globalThis.NIVELES ?? Object.values(globalThis.CLASES)[0]));
const app = levels.niveles[0].objetos ? "scratch" : "python";
const stars = levels.niveles.filter((level) => level.estrella);
if (!stars.length) wrong.push("there is no star level");

/** Unknown blocks, arguments that are missing and names nobody declared. */
await import("../apps/scratch/motor.js");
const { CATALOGO, SOMBREROS } = globalThis.Motor;
function blocks(level, where, node) {
  if (!Array.isArray(node)) return;
  if (typeof node[0] === "string") {
    const args = CATALOGO[node[0]];
    if (!args) return void wrong.push(`${where}: unknown block ${node[0]}`);
    if (node.length - 1 !== args.length) wrong.push(`${where}: ${node[0]} takes ${args.length} arguments and has ${node.length - 1}`);
    args.forEach(([name, kind], k) => {
      const value = node[k + 1];
      const known = { var: level.variables, lis: level.listas, msg: level.mensajes, msgf: level.mensajes }[kind] ?? (["var", "lis", "msg", "msgf"].includes(kind) ? [] : null);
      if (known && !known.includes(value)) wrong.push(`${where}: "${value}" is not declared`);
      if (name === "TOUCHINGOBJECTMENU" && typeof value === "string" && !value.startsWith("_") && !level.objetos.some((o) => o.nombre === value)) wrong.push(`${where}: there is no object ${value}`);
    });
  }
  node.forEach((part) => blocks(level, where, part));
}
for (const level of stars) {
  level.tareas.forEach((step, i) => {
    const where = `${level.titulo}, step ${i + 1}`;
    if (step.texto.length > 45) wrong.push(`${where}: "texto" is longer than 45 characters`);
    if ((step.explica ?? "").length > 110 || step.pista.length > 110 || (step.comprueba ?? "").length > 110) wrong.push(`${where}: a text is longer than 110 characters`);
    if (app === "scratch") for (const [name, stacks] of Object.entries(step.programa)) {
      if (!level.objetos.some((o) => o.nombre === name)) wrong.push(`${where}: there is no object ${name}`);
      for (const stack of stacks) {
        if (!SOMBREROS.includes(stack[0]?.[0])) wrong.push(`${where}: a program of ${name} has no hat block`);
        blocks(level, where, stack);
      }
    }
  });
}

try {
  APPS[app].check(levels);
} catch (err) {
  wrong.push(err.message);
}
if (!wrong.length) {
  const host = await startHost();
  const made = await host.call("publish_page", { title: levels.titulo, app, levels });
  const browser = await chromium.launch();
  const open = async (url, viewport) => {
    const page = await browser.newPage({ viewport });
    page.setDefaultTimeout(30_000);
    page.on("pageerror", (err) => wrong.push(err.message));
    page.on("console", (m) => m.type() === "error" && wrong.push(m.text()));
    await page.goto(url);
    return page;
  };
  const projector = async (level, s) => {
    const page = await open(`${made.projector_url}#${s + 1}.0`, { width: 1280, height: 720 });
    await page.waitForFunction(() => document.querySelector("h1").textContent && !document.querySelector("#estado")?.textContent);
    for (let i = 0; i <= level.tareas.length; i++) {
      await page.click(app === "scratch" ? "#grande" : "#ver");
      await page.waitForTimeout(1200);
      if (app === "python") {
        // What input() gets: "entradas" of the step, for its whole program.
        for (const answer of level.tareas.at(i - 1).entradas ?? []) {
          await page.waitForSelector(".pregunta:not([hidden]) input", { timeout: 3000 }).catch(() => wrong.push(`${level.titulo}, step ${i || "finished"}: nobody asked for "${answer}"`));
          if (!(await page.isVisible(".pregunta input"))) break;
          await page.fill(".pregunta input", answer);
          await page.press(".pregunta input", "Enter");
          await page.waitForTimeout(200);
        }
        if (await page.locator("#salida b").count()) wrong.push(`${level.titulo}, step ${i || "finished"}: ${(await page.textContent("#salida b")).trim()}`);
      }
      await page.screenshot({ path: `${shots}/proyector-${s + 1}-${i}.png` });
      await page.click("h1");
      await page.keyboard.press("PageDown");
    }
  };
  const student = async () => {
    const page = await open(made.url, { width: 1366, height: 768 });
    if (app === "scratch") await page.waitForFunction(() => globalThis.PRUEBA?.lista);
    await page.locator(`#pasos button:nth-child(${levels.niveles.length - stars.length + 1})`).click({ clickCount: 3 });
    await page.waitForFunction(() => !document.querySelector("#entregar").hidden && !document.querySelector("#estado")?.textContent);
    await page.waitForTimeout(800);
    await page.screenshot({ path: `${shots}/alumno.png` });
  };
  await Promise.all([student(), ...stars.map(projector)]);
  await browser.close();
}
console.log(wrong.length ? wrong.map((w) => `WRONG ${w}`).join("\n") : "Star level: all good");
process.exit(wrong.length ? 1 : 0);
