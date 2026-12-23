// Editors that live in other repositories, served at /editor/<name>/. This host only downloads files and serves them: it never runs anything from there.
// DATA_DIR/editors.json says which: { "mobs": { "repo": "git@github.com:owner/repo.git", "branch": "publicado" } }. add-editor.sh writes it.
// The branch has one folder per version (5.0.0/index.html, ...) and versiones.json with { "ultima": "5.0.0" }. A published version never changes.
import { execFile } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const NAME = /^[a-z][a-z0-9-]{0,29}$/;
const VERSION = /^\d{1,4}\.\d{1,4}\.\d{1,4}$/;
const compare = (a, b) => {
  const [x, y] = [a, b].map((v) => v.split(".").map(Number));
  return x[0] - y[0] || x[1] - y[1] || x[2] - y[2];
};

export class Editors {
  constructor(dataDir, { everyMs = 600_000, protocols = "ssh:https" } = {}) {
    Object.assign(this, { dataDir, everyMs, protocols, root: path.join(dataDir, "editors") + path.sep, all: new Map(), syncing: null });
    for (const [name, { repo, branch = "publicado" }] of Object.entries(this.#read())) {
      if (!NAME.test(name) || typeof repo !== "string" || repo.startsWith("-") || !/^[\w./-]+$/.test(branch) || branch.startsWith("-")) {
        console.error(`editors.json: "${name}" is not valid, ignored`);
        continue;
      }
      const editor = { name, repo, branch, dir: this.root + name, versions: [], synced: null, error: null };
      this.all.set(name, editor);
      this.#list(editor);
    }
  }

  #read() {
    try {
      return JSON.parse(fs.readFileSync(path.join(this.dataDir, "editors.json"), "utf8"));
    } catch (err) {
      if (err.code !== "ENOENT") console.error("editors.json can't be read:", err.message);
      return {};
    }
  }

  #git(editor, args) {
    const key = path.join(this.dataDir, "keys", editor.name);
    const ssh = ["ssh", "-F", "/dev/null", "-o", "BatchMode=yes", "-o", "ConnectTimeout=20", "-o", "StrictHostKeyChecking=yes", "-o", `UserKnownHostsFile="${path.join(this.dataDir, "keys", "known_hosts")}"`, "-o", "IdentitiesOnly=yes", "-i", `"${key}"`].join(" ");
    const env = { PATH: process.env.PATH, HOME: this.dataDir, GIT_TERMINAL_PROMPT: "0", GIT_CONFIG_NOSYSTEM: "1", GIT_ALLOW_PROTOCOL: this.protocols, GIT_SSH_COMMAND: ssh, LC_ALL: "C" };
    // Links in the branch are written as plain text files: they can't point to other files of this machine.
    const safe = ["-c", "core.symlinks=false", "-c", "core.hooksPath=/dev/null", "-c", "submodule.recurse=false"];
    return new Promise((ok, no) => execFile("git", [...safe, ...args], { env, timeout: 180_000, maxBuffer: 1 << 20 }, (err, _out, stderr) => (err ? no(new Error((stderr || err.message).trim().split("\n").slice(-2).join(" ").slice(0, 300))) : ok())));
  }

  #list(editor) {
    const names = fs.existsSync(editor.dir) ? fs.readdirSync(editor.dir) : [];
    const versions = names.filter((v) => VERSION.test(v) && fs.existsSync(path.join(editor.dir, v, "index.html"))).sort(compare);
    let last;
    try {
      last = JSON.parse(fs.readFileSync(path.join(editor.dir, "versiones.json"), "utf8")).ultima;
    } catch {
      // Without the file, the last one is the highest.
    }
    editor.versions = versions;
    editor.latest = versions.includes(last) ? last : versions.at(-1);
  }

  async #syncOne(editor) {
    try {
      if (!fs.existsSync(path.join(editor.dir, ".git"))) {
        fs.mkdirSync(this.root, { recursive: true });
        const fresh = `${editor.dir}.new`;
        fs.rmSync(fresh, { recursive: true, force: true });
        await this.#git(editor, ["clone", "--quiet", "--depth", "1", "--single-branch", "--no-tags", "--branch", editor.branch, "--", editor.repo, fresh]);
        fs.rmSync(editor.dir, { recursive: true, force: true });
        fs.renameSync(fresh, editor.dir);
      } else {
        await this.#git(editor, ["-C", editor.dir, "fetch", "--quiet", "--depth", "1", "--no-tags", "--", editor.repo, `refs/heads/${editor.branch}`]);
        await this.#git(editor, ["-C", editor.dir, "reset", "--quiet", "--hard", "FETCH_HEAD"]);
      }
      this.#list(editor);
      Object.assign(editor, { synced: new Date().toISOString(), error: null });
    } catch (err) {
      // What was downloaded before is still served.
      if (editor.error !== err.message) console.error(`editor ${editor.name} can't be updated:`, err.message);
      editor.error = err.message;
    }
  }

  sync() {
    this.syncing ??= Promise.all([...this.all.values()].map((e) => this.#syncOne(e))).finally(() => { this.syncing = null; });
    return this.syncing;
  }

  start() {
    if (!this.all.size) return;
    this.sync();
    this.timer = setInterval(() => this.sync(), this.everyMs);
    this.timer.unref();
  }

  stop() {
    clearInterval(this.timer);
  }

  /** { redirect } or { file } for the rest of an address after /editor/, or null. */
  find(rest) {
    const [, name, slash, asked = "", file] = /^([^/]+)(\/)?([^/]*)(\/.*)?$/s.exec(rest) || [];
    const editor = this.all.get(name);
    if (!editor?.versions.length) return null;
    if (editor.versions.includes(asked)) {
      if (!file) return { redirect: `/editor/${name}/${asked}/` };
      const inside = path.join(editor.dir, asked) + path.sep;
      const full = path.join(inside, file.endsWith("/") ? `${file}index.html` : file);
      return full.startsWith(inside) && !full.includes("\0") ? { file: full } : null;
    }
    if (file && file !== "/") return null;
    // Without a version, the last one; with "5" or "5.1", the last one of those. The address of the exact version is the one that opens.
    const version = asked === "" && (slash || !file) ? editor.latest : /^\d+(\.\d+)?$/.test(asked) ? editor.versions.findLast((v) => v.startsWith(`${asked}.`)) : undefined;
    return version ? { redirect: `/editor/${name}/${version}/` } : null;
  }

  status() {
    return [...this.all.values()].map(({ name, latest, versions, synced, error }) => ({ name, latest: latest ?? null, versions, synced, ...(error ? { error } : {}) }));
  }
}
