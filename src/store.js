// Pages and submissions, as plain files under DATA_DIR. No database.
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";

// No 0/O, 1/l/i: people sometimes type these links. 12 characters of 31 = 59 bits.
const ALPHABET = "23456789abcdefghjkmnpqrstuvwxyz";
export const PAGE_ID = /^[2-9a-hjkmnp-z]{4}-[2-9a-hjkmnp-z]{4}-[2-9a-hjkmnp-z]{4}$/;
// Every segment starts with a letter, digit, - or _: no dot files, no way out of the folder.
const FILE_PATH = /^(?!.{181})[A-Za-z0-9_-][A-Za-z0-9._-]*(\/[A-Za-z0-9_-][A-Za-z0-9._-]*){0,5}$/;
export const MAX_FILE_BYTES = 100 * 1024 * 1024;

export class UserError extends Error {}

export function newPageId() {
  const letters = Array.from({ length: 12 }, () => ALPHABET[crypto.randomInt(ALPHABET.length)]).join("");
  return letters.replace(/(.{4})(?=.)/g, "$1-");
}

export function checkPath(name) {
  if (typeof name !== "string" || !FILE_PATH.test(name)) {
    throw new UserError(`Invalid path "${String(name).slice(0, 80)}": use letters, digits, - _ . and /, without spaces or accents`);
  }
  return name;
}

function writeAtomic(file, content) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const temporary = `${file}.${crypto.randomUUID()}.tmp`;
  fs.writeFileSync(temporary, content);
  fs.renameSync(temporary, file);
}

/** The steps of a star level are shown on the projector, at the page's address plus "proyector". */
export const hasStar = (page) => Boolean(page.levels?.niveles.some((level) => level.estrella));

export class Store {
  constructor(dir, retentionDays) {
    this.dir = path.resolve(dir);
    this.retentionDays = retentionDays;
    this.submissionsFile = path.join(this.dir, "submissions.jsonl");
    this.stateFile = path.join(this.dir, "state.json");
    fs.mkdirSync(path.join(this.dir, "pages"), { recursive: true });
    this.pages = new Map();
    for (const id of fs.readdirSync(path.join(this.dir, "pages"))) {
      if (!PAGE_ID.test(id)) continue;
      try {
        this.pages.set(id, JSON.parse(fs.readFileSync(path.join(this.dir, "pages", id, "page.json"), "utf8")));
      } catch (err) {
        console.error(`page ${id} is damaged and was skipped: ${err.message}`);
      }
    }
    this.state = fs.existsSync(this.stateFile) ? JSON.parse(fs.readFileSync(this.stateFile, "utf8")) : { lastId: 0 };
    this.submissions = this.#readSubmissions();
    // The log is the truth: state.json may lag behind it after a crash.
    this.state.lastId = this.submissions.reduce((max, s) => Math.max(max, s.id), this.state.lastId);
    this.purge();
  }

  #readSubmissions() {
    if (!fs.existsSync(this.submissionsFile)) return [];
    const raw = fs.readFileSync(this.submissionsFile, "utf8");
    const good = raw.split("\n").flatMap((line) => {
      try {
        return line ? [JSON.parse(line)] : [];
      } catch {
        return [];
      }
    });
    // A power cut can leave half a line at the end, and the next submission would be glued to it.
    const clean = good.map((s) => `${JSON.stringify(s)}\n`).join("");
    if (clean !== raw) {
      console.error("submissions.jsonl had damaged lines, now removed");
      writeAtomic(this.submissionsFile, clean);
    }
    return good;
  }

  #saveState() {
    writeAtomic(this.stateFile, JSON.stringify(this.state));
  }

  #rewriteSubmissions(keep) {
    if (keep.length === this.submissions.length) return 0;
    const removed = this.submissions.length - keep.length;
    this.#saveState();
    writeAtomic(this.submissionsFile, keep.map((s) => `${JSON.stringify(s)}\n`).join(""));
    this.submissions = keep;
    return removed;
  }

  /** Drops submissions older than the retention period. */
  purge(now = Date.now()) {
    const oldest = new Date(now - this.retentionDays * 86_400_000).toISOString();
    return this.#rewriteSubmissions(this.submissions.filter((s) => s.ts >= oldest));
  }

  page(id) {
    return this.pages.get(id);
  }

  requirePage(id) {
    const page = this.pages.get(id);
    if (!page) throw new UserError(`There is no page "${id}"`);
    return page;
  }

  savePage(page) {
    writeAtomic(path.join(this.dir, "pages", page.id, "page.json"), JSON.stringify(page));
    this.pages.set(page.id, page);
    return page;
  }

  deletePage(id) {
    this.requirePage(id);
    this.pages.delete(id);
    fs.rmSync(path.join(this.dir, "pages", id), { recursive: true, force: true });
    return this.#rewriteSubmissions(this.submissions.filter((s) => s.pagina !== id));
  }

  filesDir(id) {
    return path.join(this.dir, "pages", id, "files");
  }

  filePath(id, name) {
    return path.join(this.filesDir(id), checkPath(name));
  }

  listFiles(id) {
    const root = this.filesDir(id);
    if (!fs.existsSync(root)) return [];
    return fs.readdirSync(root, { recursive: true, withFileTypes: true })
      .filter((entry) => entry.isFile() && !entry.name.endsWith(".tmp"))
      .map((entry) => {
        const full = path.join(entry.parentPath, entry.name);
        return { path: path.relative(root, full).split(path.sep).join("/"), bytes: fs.statSync(full).size };
      })
      .sort((a, b) => a.path.localeCompare(b.path));
  }

  writeFile(id, name, content) {
    const target = this.filePath(id, name);
    if (fs.existsSync(target) && fs.statSync(target).isDirectory()) throw new UserError(`"${name}" is a folder`);
    try {
      writeAtomic(target, content);
    } catch (err) {
      if (err.code === "ENOTDIR" || err.code === "EEXIST") throw new UserError(`"${name}" goes inside something that is a file`);
      throw err;
    }
  }

  readFile(id, name) {
    return fs.readFileSync(this.filePath(id, name));
  }

  removeFile(id, name) {
    fs.rmSync(this.filePath(id, name), { force: true });
  }

  addSubmission(record) {
    const submission = { id: ++this.state.lastId, ...record, ts: new Date().toISOString() };
    fs.appendFileSync(this.submissionsFile, `${JSON.stringify(submission)}\n`);
    this.submissions.push(submission);
    return submission;
  }

  deleteSubmissions(ids) {
    const gone = new Set(ids);
    return this.#rewriteSubmissions(this.submissions.filter((s) => !gone.has(s.id)));
  }
}
