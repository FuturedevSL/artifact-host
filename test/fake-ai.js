// Stands in for the AI server. Grades by looking for marks in the student's program.
import http from "node:http";

export async function startFakeAi({ delayMs = 30 } = {}) {
  const seen = { prompts: [], active: 0, most: 0 };
  const server = http.createServer(async (req, res) => {
    if (req.headers.authorization !== "Bearer ai-key") return res.writeHead(401).end();
    if (req.url.endsWith("/models")) return res.end('{"data":[{"id":"fake"}]}');
    let raw = "";
    for await (const chunk of req) raw += chunk;
    const body = JSON.parse(raw);
    if (body.chat_template_kwargs) return res.writeHead(400).end();
    const prompt = body.messages[0].content;
    seen.prompts.push(prompt);
    seen.most = Math.max(seen.most, ++seen.active);
    await new Promise((ok) => setTimeout(ok, delayMs));
    seen.active--;
    const program = prompt.split("<alumno>")[1].split("</alumno>")[0];
    if (/ROMPE/.test(program)) return res.writeHead(500).end();
    const tasks = /"tareas": \[([^\]]*)\]/.exec(prompt)[1].split(",").length;
    const retry = /Revisa que/.test(prompt);
    const good = !/MAL/.test(program);
    const answer = /DUDA/.test(program) && !retry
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
