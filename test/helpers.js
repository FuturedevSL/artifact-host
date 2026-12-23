import fs from "node:fs";
import net from "node:net";
import os from "node:os";
import path from "node:path";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";
import { readConfig } from "../src/config.js";
import { createHost } from "../src/server.js";
import { startFakeAi } from "./fake-ai.js";

export const TOKEN = "t".repeat(40);
const freePort = () => new Promise((ok) => {
  const probe = net.createServer().listen(0, "127.0.0.1", () => {
    const { port } = probe.address();
    probe.close(() => ok(port));
  });
});

export async function startHost({ dataDir = fs.mkdtempSync(path.join(os.tmpdir(), "artifact-host-")), aiKey = "ai-key", env = {}, ...options } = {}) {
  const ai = await startFakeAi();
  const port = await freePort();
  const base = `http://127.0.0.1:${port}`;
  const config = readConfig({ PUBLIC_URL: base, MCP_TOKEN: TOKEN, AI_URL: ai.url, AI_KEY: aiKey, AI_MODEL: "fake", DATA_DIR: dataDir, ...env });
  config.ai.retryMs = 10;
  const { server, store, editors } = createHost(config, { gradeWaitMs: 0, ...options });
  await new Promise((ok) => server.listen(port, "127.0.0.1", ok));
  const client = new Client({ name: "test", version: "1" });
  await client.connect(new StreamableHTTPClientTransport(new URL(`${base}/mcp`), { requestInit: { headers: { authorization: `Bearer ${TOKEN}` } } }));
  return {
    base, ai, store, editors, dataDir, client,
    async call(name, args = {}) {
      const result = await client.callTool({ name, arguments: args });
      const text = result.content[0].text;
      if (result.isError) throw new Error(text);
      return JSON.parse(text);
    },
    async post(pageUrl, action, body) {
      const reply = await fetch(`${pageUrl}api/${action}`, { method: "POST", body: typeof body === "string" ? body : JSON.stringify({ puesto: "00000001", ...body }) });
      return reply.json();
    },
    async close() {
      await client.close();
      ai.close();
      server.closeAllConnections();
      await new Promise((ok) => server.close(ok));
    },
  };
}
