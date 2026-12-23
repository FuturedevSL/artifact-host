// Stands in for the AI server. Grades by looking for marks in the student's program.
import http from "node:http";

export async function startFakeAi({ delayMs = 30 } = {}) {
  const seen = { prompts: [], active: 0, most: 0, rejected: 0, words: 0, delayMs };
  let failOnce = 0;
  const server = http.createServer(async (req, res) => {
    if (req.headers.authorization !== "Bearer ai-key") return res.writeHead(401).end();
    if (req.url.endsWith("/models")) return res.end('{"data":[{"id":"fake"}]}');
    let raw = "";
    for await (const chunk of req) raw += chunk;
    const body = JSON.parse(raw);
    if (body.chat_template_kwargs) {
      // The second one hears later, when the first has already been graded.
      await new Promise((ok) => setTimeout(ok, 200 * seen.rejected++));
      return res.writeHead(400).end();
    }
    const prompt = body.messages[0].content;
    seen.prompts.push(prompt);
    seen.most = Math.max(seen.most, ++seen.active);
    await new Promise((ok) => setTimeout(ok, seen.delayMs));
    seen.active--;
    if (prompt.includes("<frase>")) {
      const phrase = prompt.split("<frase>")[1].split("</frase>")[0];
      if (/ROMPE/.test(phrase)) return res.writeHead(500).end();
      if (/CUELGA/.test(phrase)) return;
      const words = /RARA/.test(phrase) ? ["PALABROTA"] : /CALLA/.test(phrase) ? [""] : /OPCIONES/.test(phrase) ? ["No lo dice el correo", "no.", "SÍ", "nombre", "Tal vez no"] : ["vez", "**Vez**.", " vez", "PALABROTA y más texto", "<think>no</think>patata"];
      const said = words[seen.words++ % words.length];
      res.writeHead(200, { "content-type": "text/event-stream" });
      return res.end(`data: ${JSON.stringify({ choices: [{ delta: { content: said } }] })}\n\ndata: [DONE]\n\n`);
    }
    const program = prompt.split("<alumno>")[1].split("</alumno>")[0];
    if (/TROPIEZA/.test(program) && failOnce++ === 0) return res.writeHead(502).end();
    if (/CUELGA/.test(program)) return;
    if (/ROMPE/.test(program)) return res.writeHead(500).end();
    const tasks = /"tareas": \[([^\]]*)\]/.exec(prompt)[1].split(",").length;
    const retry = /Revisa que|Has dado por|Has marcado/.test(prompt.split("</alumno>").at(-1));
    const good = !/MAL/.test(program);
    // CIEGA: says everything is fine until it is asked to look again. BLANDA: misses the last task but passes it.
    const last = (value) => Array.from({ length: tasks }, (_, i) => i < tasks - 1 || value);
    const answer = /CIEGA/.test(program) ? { tareas: last(!retry), nota: retry ? 6 : 9 } : /BLANDA/.test(program) ? { tareas: last(false), nota: 7 } : /DUDA/.test(program) && !retry
      ? { tareas: Array(tasks).fill(true), nota: 2 }
      : { pasos: "TEXTO DEL MODELO", tareas: Array.from({ length: tasks }, (_, i) => good || i > 0), nota: good ? 9.3 : 4 };
    const text = `<think>{"nota":1}</think>\`\`\`json\n${JSON.stringify(answer)}\n\`\`\``;
    res.writeHead(200, { "content-type": "text/event-stream" });
    for (let i = 0; i < text.length; i += 9) res.write(`data: ${JSON.stringify({ choices: [{ delta: { content: text.slice(i, i + 9) } }] })}\n\n`);
    res.end("data: [DONE]\n\n");
  });
  await new Promise((ok) => server.listen(0, "127.0.0.1", ok));
  return { seen, url: `http://127.0.0.1:${server.address().port}/v1`, close: () => server.close() };
}
