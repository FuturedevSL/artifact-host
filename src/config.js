import path from "node:path";

function number(value, fallback) {
  const parsed = Number(value);
  return value !== undefined && value !== "" && Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

export function readConfig(env) {
  const secret = (name, min) => {
    if (!env[name] || env[name].length < min) throw new Error(`${name} must be set, with ${min} characters or more`);
    return env[name];
  };
  const publicUrl = (env.PUBLIC_URL || "").replace(/\/+$/, "");
  if (!/^https?:\/\/[^/]+$/.test(publicUrl)) throw new Error("PUBLIC_URL must be the public address of this host, like https://clases.example.com, without a path");
  return {
    port: number(env.PORT, 8080),
    host: env.HOST || "127.0.0.1",
    dataDir: path.resolve(env.DATA_DIR || "data"),
    publicUrl,
    token: secret("MCP_TOKEN", 32),
    timeZone: env.TIME_ZONE || "Europe/Madrid",
    retentionDays: number(env.RETENTION_DAYS, 90),
    pageHours: number(env.PAGE_HOURS, 48),
    parallel: number(env.AI_PARALLEL, 2),
    gradesPerDay: number(env.AI_MAX_PER_DAY, 1500),
    ai: {
      url: env.AI_URL || "https://inference.skycloud.es/v1",
      key: env.AI_KEY || "",
      model: env.AI_MODEL || "qwen4-35b-a3b-abliterated",
      maxSeconds: number(env.AI_MAX_SECONDS, 30),
      extra: JSON.parse(env.AI_EXTRA || '{"chat_template_kwargs":{"enable_thinking":false}}'),
    },
  };
}
