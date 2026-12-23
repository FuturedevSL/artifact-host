// Talks to an OpenAI-compatible server. Only { nota, tareas } leaves this file: the model may have
// no content filter and the readers are children, so its free text is never returned.
export class Ai {
  constructor({ url, key, model, timeoutSeconds, extra, retryMs = 1500 }) {
    this.url = url.replace(/\/+$/, "");
    this.key = key;
    this.model = model;
    this.timeoutMs = timeoutSeconds * 1000;
    this.extra = extra;
    this.retryMs = retryMs;
  }

  get configured() {
    return Boolean(this.key);
  }

  #headers() {
    return { authorization: `Bearer ${this.key}`, "content-type": "application/json" };
  }

  async models() {
    const reply = await fetch(`${this.url}/models`, { headers: this.#headers(), signal: AbortSignal.timeout(20_000) });
    if (!reply.ok) throw new Error(`the model list answers ${reply.status}`);
    return (await reply.json()).data.map((m) => m.id);
  }

  async #ask(prompt, model) {
    const once = (extra) => fetch(`${this.url}/chat/completions`, {
      method: "POST",
      headers: this.#headers(),
      signal: AbortSignal.timeout(this.timeoutMs),
      body: JSON.stringify({ model, messages: [{ role: "user", content: prompt }], temperature: 0, max_tokens: 1500, stream: true, ...extra }),
    });
    // A server that is briefly down answers at once with a 5xx or cuts the connection. A timeout is not retried: it already waited.
    const send = async (extra) => {
      try {
        const reply = await once(extra);
        if (reply.status < 500) return reply;
        await reply.body?.cancel();
      } catch (err) {
        if (err.name === "TimeoutError") throw err;
      }
      await new Promise((ok) => setTimeout(ok, this.retryMs));
      return once(extra);
    };
    // A copy: another correction may find out first that the server rejects them.
    const { extra } = this;
    let reply = await send(extra);
    if ((reply.status === 400 || reply.status === 422) && Object.keys(extra).length) {
      // Some servers reject options they don't know.
      await reply.body?.cancel();
      reply = await send({});
      if (reply.ok) this.extra = {};
    }
    if (!reply.ok) {
      await reply.body?.cancel();
      throw new Error(`the AI answers ${reply.status}`);
    }
    let text = "";
    let rest = "";
    const add = (line) => {
      line = line.trim();
      if (!line.startsWith("data:") || line.endsWith("[DONE]")) return;
      try {
        text += JSON.parse(line.slice(5)).choices?.[0]?.delta?.content || "";
      } catch {
        // A chunk that isn't JSON: the final answer is validated anyway.
      }
    };
    const decoder = new TextDecoder();
    for await (const chunk of reply.body) {
      rest += decoder.decode(chunk, { stream: true });
      const lines = rest.split("\n");
      rest = lines.pop();
      lines.forEach(add);
    }
    add(rest);
    return text;
  }

  /**
   * Asks again once when the answer can't be read, contradicts itself, or `doubt` (verdict => question or "")
   * finds something to look at again. The AI has the last word: its second answer stands.
   */
  async grade(prompt, taskCount, { model = this.model, doubt = () => "" } = {}) {
    if (!this.configured) throw new Error("AI_KEY is not set");
    const first = readVerdict(await this.#ask(prompt, model), taskCount);
    const question = first ? doubt(first) : "Revisa que la nota y las tareas digan lo mismo.";
    if (!question) return first;
    const verdict = readVerdict(await this.#ask(`${prompt}\n${question}`, model), taskCount) || first;
    if (!verdict) throw new Error("the AI does not give a valid answer");
    return verdict;
  }
}

export function readVerdict(text, taskCount) {
  const json = text.replace(/<think>[\s\S]*?<\/think>/g, "").match(/\{[\s\S]*\}/);
  let answer;
  try {
    answer = JSON.parse(json[0]);
  } catch {
    return null;
  }
  const { nota, tareas } = answer;
  if (typeof nota !== "number" && !(typeof nota === "string" && nota.trim())) return null;
  const number = Number(nota);
  if (!Number.isFinite(number) || !Array.isArray(tareas) || tareas.length !== taskCount || !tareas.every((t) => typeof t === "boolean")) return null;
  const grade = Math.round(10 * Math.max(0, Math.min(10, number))) / 10;
  const passed = tareas.filter(Boolean).length;
  const contradicts = (passed === taskCount && grade <= 5) || (passed === 0 && grade > 5) || (passed < taskCount && grade >= 9);
  return contradicts ? null : { nota: grade, tareas };
}

/** A few corrections at a time, and the same program is only asked once. */
export class Queue {
  constructor({ parallel, perDay, today, maxWaiting = 60 }) {
    Object.assign(this, { parallel, perDay, today, maxWaiting });
    this.active = 0;
    this.waiting = [];
    this.done = new Map();
    this.day = "";
    this.count = 0;
  }

  run(key, work) {
    if (this.day !== this.today()) {
      this.day = this.today();
      this.count = 0;
      this.done.clear();
    }
    if (!this.done.has(key)) {
      if (this.waiting.length >= this.maxWaiting) throw "ocupado";
      if (this.count >= this.perDay) throw "limite";
      this.count++;
      const result = this.#turn().then(work).finally(() => this.#release());
      result.catch(() => this.done.delete(key));
      this.done.set(key, result);
    }
    return this.done.get(key);
  }

  #turn() {
    if (this.active < this.parallel) {
      this.active++;
      return Promise.resolve();
    }
    return new Promise((resolve) => this.waiting.push(resolve));
  }

  #release() {
    const next = this.waiting.shift();
    if (next) next();
    else this.active--;
  }
}
