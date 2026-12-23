// Levels that ship with the host. test_grader uses them to measure a model before any class does.
import fs from "node:fs";
import path from "node:path";

const DIR = path.resolve(import.meta.dirname, "../samples");

/** What each Python sample really prints or draws, and its checks. Written by samples/build-python-results.js. */
export const pythonResults = JSON.parse(fs.readFileSync(path.join(DIR, "python-results.json"), "utf8"));

export async function loadSamples() {
  globalThis.CLASES = {};
  await import("../samples/scratch.js");
  for (const file of fs.readdirSync(path.join(DIR, "python"))) await import(`../samples/python/${file}`);
  const samples = {
    scratch: [{ name: "scratch", levels: globalThis.NIVELES }],
    python: Object.entries(globalThis.CLASES).map(([name, levels]) => ({ name, levels })),
  };
  delete globalThis.CLASES;
  delete globalThis.NIVELES;
  return samples;
}
