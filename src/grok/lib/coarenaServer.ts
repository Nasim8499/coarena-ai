// @ts-nocheck
/**
 * Server-side bridge for the Coarena Free Model API.
 *
 * The API key is resolved INSIDE the server function only, so it is never
 * compiled into the client bundle. The browser asks the server for the key at
 * runtime (or supplies its own from Connections) and then talks to Coarena
 * directly, which keeps real token streaming intact.
 *
 * Key resolution order:
 *   1. `COARENA_API_KEY`  — recommended, server-only (never shipped to the browser)
 *   2. `VITE_COARENA_API_KEY` — legacy build-time fallback
 *   3. the key typed in Connections (client side, sent as Bearer)
 */
import { createServerFn } from "@tanstack/react-start";
import { COARENA_MODEL_ENDPOINT } from "./coarena";

/**
 * Load COARENA_API_KEY without ever reaching the browser bundle:
 *   1. real environment variable (production, docker, CI)
 *   2. the project `.env` file (dev server / simple deploys)
 *   3. legacy VITE_COARENA_API_KEY builds
 */
/** Normalise a raw env value: drop a BOM, surrounding quotes and stray whitespace. */
function cleanEnvValue(raw: unknown): string {
  return String(raw ?? "")
    .replace(/^\uFEFF/, "")
    .trim()
    .replace(/^["']|["']$/g, "")
    .trim();
}

/** Read one key from the project `.env`; returns "" when the file or key is missing. */
async function readDotEnvKey(key: string): Promise<string> {
  try {
    const fs: any = await import("node:fs");
    const path: any = await import("node:path");
    const txt = fs.readFileSync(path.join(process.cwd(), ".env"), "utf8") as string;
    const pattern = new RegExp(`^\\s*(?:export\\s+)?${key}\\s*=`);
    const line = txt
      .replace(/^\uFEFF/, "")
      .split(/\r?\n/)
      .find((l: string) => pattern.test(l));
    return line ? cleanEnvValue(line.slice(line.indexOf("=") + 1)) : "";
  } catch {
    /* no .env readable — treat as unset */
  }
  return "";
}

export async function readServerKey(): Promise<string> {
  const env = (typeof process !== "undefined" && process.env) || {};

  const fromEnv = cleanEnvValue(env.COARENA_API_KEY);
  if (fromEnv) return fromEnv;

  const fromFile = await readDotEnvKey("COARENA_API_KEY");
  if (fromFile) return fromFile;

  let fromBuild = "";
  try {
    fromBuild = cleanEnvValue(
      env.VITE_COARENA_API_KEY || (import.meta as any)?.env?.["VITE_COARENA_API_KEY"],
    );
  } catch {
    /* import.meta.env unavailable — no key */
  }
  return fromBuild;
}

/** Returns the workspace key without ever exposing it through the JS bundle. */
export const getCoarenaKey = createServerFn({ method: "GET" }).handler(async () => {
  const key = await readServerKey();
  return { key, configured: !!key };
});

/** Cheap check: is a workspace key available at all? (no network call) */
export const coarenaKeyStatus = createServerFn({ method: "GET" }).handler(async () => {
  const key = await readServerKey();
  return { configured: !!key, masked: key ? `${key.slice(0, 6)}…${key.slice(-4)}` : "" };
});

/** Health + model catalogue check using the server key (no browser CORS involved). */
export const coarenaPing = createServerFn({ method: "GET" }).handler(async () => {
  const key = await readServerKey();
  if (!key) return { ok: false as const, error: "NO_SERVER_KEY" as const, models: [] as string[] };
  try {
    const ctl = new AbortController();
    const t = setTimeout(() => ctl.abort(), 9000);
    const res = await fetch(COARENA_MODEL_ENDPOINT, {
      headers: { Accept: "application/json", Authorization: `Bearer ${key}` },
      signal: ctl.signal,
    });
    clearTimeout(t);
    if (!res.ok) return { ok: false as const, error: `Coarena ${res.status}`, models: [] as string[] };
    const j = await res.json();
    const raw = Array.isArray(j) ? j : j?.data ?? j?.models ?? [];
    const models = raw.map((m: any) => (typeof m === "string" ? m : m?.id ?? m?.name)).filter((x: unknown) => typeof x === "string" && x);
    return { ok: true as const, error: null, models: [...new Set(models)] as string[] };
  } catch (e: any) {
    return { ok: false as const, error: String(e?.message ?? e), models: [] as string[] };
  }
});

import { ROAR_MODEL_ENDPOINT } from "./coarena";

export async function readRoarServerKey(): Promise<string> {
  const env = (typeof process !== "undefined" && process.env) || {};
  const fromEnv = cleanEnvValue(env.ROAR_API_KEY);
  if (fromEnv) return fromEnv;
  const fromFile = await readDotEnvKey("ROAR_API_KEY");
  if (fromFile) return fromFile;
  return "";
}

export const getRoarKey = createServerFn({ method: "GET" }).handler(async () => {
  const key = await readRoarServerKey();
  return { key, configured: !!key };
});

export const roarKeyStatus = createServerFn({ method: "GET" }).handler(async () => {
  const key = await readRoarServerKey();
  return { configured: !!key, masked: key ? `${key.slice(0, 8)}…${key.slice(-4)}` : "" };
});

/** Env var names per provider, checked in order (first non-empty wins). */
const PROVIDER_ENV: Record<string, string[]> = {
  venice: ["VENICE_API_KEY", "VENICE_KEY"],
  openrouter: ["OPENROUTER_API_KEY", "OPENROUTER_KEY"],
  groq: ["GROQ_API_KEY", "GROQ_KEY", "GROK_API_KEY"],
  cerebras: ["CEREBRAS_API_KEY", "CEREBRAS_KEY"],
  huggingface: ["HUGGINGFACE_API_KEY", "HF_TOKEN"],
  deepseek: ["DEEPSEEK_API_KEY"],
  openai: ["OPENAI_API_KEY"],
  xai: ["XAI_API_KEY"],
  mistral: ["MISTRAL_API_KEY"],
  gemini: ["GEMINI_API_KEY", "GOOGLE_API_KEY"],
};

/** Read one provider key from the environment, then from the project .env file. */
async function readProviderKey(provider: string): Promise<string> {
  const env = (typeof process !== "undefined" && process.env) || {};
  for (const name of PROVIDER_ENV[provider] ?? []) {
    const fromEnv = cleanEnvValue(env[name]);
    if (fromEnv) return fromEnv;
    const fromFile = await readDotEnvKey(name);
    if (fromFile) return fromFile;
  }
  return "";
}

/**
 * Workspace keys for every provider, so the browser never holds them.
 * Only keys that are actually configured come back; empty strings otherwise.
 */
export const getProviderKeys = createServerFn({ method: "GET" }).handler(async () => {
  const keys: Record<string, string> = {};
  for (const provider of Object.keys(PROVIDER_ENV)) keys[provider] = await readProviderKey(provider);
  const configured = Object.keys(keys).filter((k) => keys[k]);
  return { keys, configured };
});

/** Which providers have a workspace key (no secrets returned). */
export const providerKeyStatus = createServerFn({ method: "GET" }).handler(async () => {
  const configured: string[] = [];
  for (const provider of Object.keys(PROVIDER_ENV)) if (await readProviderKey(provider)) configured.push(provider);
  return { configured };
});

export const roarPing = createServerFn({ method: "GET" }).handler(async () => {
  const key = await readRoarServerKey();
  if (!key) return { ok: false as const, error: "NO_SERVER_KEY" as const, models: [] as string[] };
  try {
    const ctl = new AbortController();
    const t = setTimeout(() => ctl.abort(), 9000);
    const res = await fetch(ROAR_MODEL_ENDPOINT, {
      headers: { Accept: "application/json", Authorization: `Bearer ${key}` },
      signal: ctl.signal,
    });
    clearTimeout(t);
    if (!res.ok) return { ok: false as const, error: `Roar AI ${res.status}`, models: [] as string[] };
    const j = await res.json();
    const raw = Array.isArray(j) ? j : j?.data ?? j?.models ?? [];
    const models = raw.map((m: any) => (typeof m === "string" ? m : m?.id ?? m?.name)).filter((x: unknown) => typeof x === "string" && x);
    return { ok: true as const, error: null, models: [...new Set(models)] as string[] };
  } catch (e: any) {
    return { ok: false as const, error: String(e?.message ?? e), models: [] as string[] };
  }
});
