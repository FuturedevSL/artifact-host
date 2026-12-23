import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { after, before, test } from "node:test";
import { startHost } from "./helpers.js";

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "editors-"));
const repo = path.join(tmp, "repo");
const dataDir = path.join(tmp, "data");
const git = (...args) => execFileSync("git", ["-C", repo, "-c", "user.name=t", "-c", "user.email=t@example.com", ...args]);
function publish(version, latest = version) {
  fs.mkdirSync(path.join(repo, version, "media"), { recursive: true });
  fs.writeFileSync(path.join(repo, version, "index.html"), `<h1>${version}</h1>`);
  fs.writeFileSync(path.join(repo, version, "editor.js"), `const v = "${version}";`.repeat(200));
  fs.writeFileSync(path.join(repo, "versiones.json"), JSON.stringify({ ultima: latest }));
  git("add", "-A");
  git("commit", "-qm", version);
}
let host;
let at;
before(async () => {
  fs.mkdirSync(repo);
  fs.mkdirSync(dataDir);
  execFileSync("git", ["init", "-q", "-b", "publicado", repo]);
  fs.writeFileSync(path.join(tmp, "secret.txt"), "secret");
  publish("5.0.0");
  publish("5.2.0");
  publish("5.10.0");
  fs.symlinkSync(path.join(tmp, "secret.txt"), path.join(repo, "5.10.0", "link.txt"));
  publish("6.0.0", "5.10.0");
  fs.writeFileSync(path.join(dataDir, "editors.json"), JSON.stringify({ mobs: { repo }, "../bad": { repo }, option: { repo: "--upload-pack=x" }, gone: { repo: path.join(tmp, "nothing") } }));
  host = await startHost({ dataDir, editors: { protocols: "file" } });
  await host.editors.sync();
  at = (p, init) => fetch(`${host.base}/editor/${p}`, { redirect: "manual", ...init });
});
after(async () => {
  await host.close();
  fs.rmSync(tmp, { recursive: true, force: true });
});
const goes = async (p) => (await at(p)).headers.get("location");

test("opens the exact version, the last of a line, or the last one", async () => {
  assert.equal(await goes("mobs"), "/editor/mobs/5.10.0/");
  assert.equal(await goes("mobs/?v=adaptada&reto=a%20b"), "/editor/mobs/5.10.0/?v=adaptada&reto=a%20b");
  assert.equal(await goes("mobs/5/"), "/editor/mobs/5.10.0/");
  assert.equal(await goes("mobs/5"), "/editor/mobs/5.10.0/");
  assert.equal(await goes("mobs/5.2/"), "/editor/mobs/5.2.0/");
  assert.equal(await goes("mobs/6/"), "/editor/mobs/6.0.0/");
  assert.equal(await goes("mobs/5.0.0"), "/editor/mobs/5.0.0/");
  const reply = await at("mobs/5.0.0/");
  assert.equal(await reply.text(), "<h1>5.0.0</h1>");
  assert.match(reply.headers.get("cache-control"), /immutable/);
  assert.match(reply.headers.get("content-security-policy"), /frame-ancestors 'self'/);
  const js = await at("mobs/5.0.0/editor.js", { headers: { "accept-encoding": "gzip" } });
  assert.equal(js.headers.get("content-encoding"), "gzip");
  assert.match(await js.text(), /^const v = "5\.0\.0"/);
});

test("serves nothing else", async () => {
  for (const p of ["", "other/", "mobs/4/", "mobs/1.2.3/", "mobs/versiones.json", "mobs/.git/config", "mobs/5.0.0/no.js", "mobs/5.0.0/%2e%2e/versiones.json", "mobs/5.0.0/..%2f..%2f..%2feditors.json", "mobs/5.0.0/%00", "..%2fbad/", "option/", "gone/"]) assert.equal((await at(p)).status, 404, p);
  // The link is served as a text with its target, not as the file it points to.
  assert.equal(await (await at("mobs/5.10.0/link.txt")).text(), path.join(tmp, "secret.txt"));
  // A proxy in front must not remember that a file was missing: it may be published a minute later.
  assert.equal((await at("mobs/7.0.0/x.jar")).headers.get("cache-control"), "no-store");
  assert.equal((await at("mobs/", { method: "POST" })).status, 405);
});

test("gets new versions and keeps the old ones if the repository fails", async () => {
  publish("5.11.0");
  await host.editors.sync();
  assert.equal(await goes("mobs/5/"), "/editor/mobs/5.11.0/");
  const [mobs, gone] = (await host.call("host_status")).editors;
  assert.deepEqual([mobs.name, mobs.latest, mobs.versions.length, mobs.address, mobs.error], ["mobs", "5.11.0", 5, "/editor/mobs/", undefined]);
  assert.ok(gone.error && gone.latest === null);
  fs.renameSync(repo, `${repo}-away`);
  await host.editors.sync();
  assert.equal((await at("mobs/5.0.0/")).status, 200);
  assert.ok((await host.call("host_status")).editors[0].error);
  const again = await startHost({ dataDir, editors: { protocols: "file" } });
  assert.equal((await fetch(`${again.base}/editor/mobs/5/`)).status, 200, "after a restart without the repository");
  await again.close();
});
