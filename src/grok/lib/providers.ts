// @ts-nocheck
import type { Provider } from "./store";
import { COARENA_CHAT_ENDPOINT, COARENA_FALLBACK_MODELS, COARENA_MODEL_ENDPOINT, COARENA_FEEDBACK_ENDPOINT, ROAR_CHAT_ENDPOINT, ROAR_MODEL_ENDPOINT, ROAR_FALLBACK_MODELS, type CoarenaFeedback } from "./coarena";

export interface ChatMsg { role: "system" | "user" | "assistant"; content: string }

// ---------------- Key resolution ----------------
let serverKeyCache: string | null = null;

/**
 * Resolve the Coarena key for a request:
 *   1. a key the user typed in Connections (always wins), else
 *   2. the workspace key held on the server (never shipped to the browser bundle).
 * Returns "" when neither is available so callers can show a clear error.
 */
export async function resolveCoarenaKey(apiKey?: string | null): Promise<string> {
  const own = (apiKey ?? "").trim();
  if (own) return own;
  if (serverKeyCache !== null) return serverKeyCache;
  try {
    const mod: any = await import("./coarenaServer");
    const r = await mod.getCoarenaKey();
    serverKeyCache = String(r?.key ?? "").trim();
  } catch {
    serverKeyCache = "";
  }
  return serverKeyCache;
}

/** "connections" when the user supplied their own key, otherwise "server". */
export function coarenaKeySource(apiKey?: string | null): "connections" | "server" | "none" {
  if ((apiKey ?? "").trim()) return "connections";
  if (serverKeyCache) return "server";
  return "none";
}

let serverConfigured: boolean | null = null;

/** True when the server holds a workspace key (no network round-trip). */
export async function hasServerCoarenaKey(): Promise<boolean> {
  if (serverConfigured !== null) return serverConfigured;
  try {
    const mod: any = await import("./coarenaServer");
    const r = await mod.coarenaKeyStatus();
    serverConfigured = !!r?.configured;
  } catch { serverConfigured = false; }
  return serverConfigured;
}

/** Ask the server to verify the Coarena key and list models (no browser CORS). */
export async function pingCoarenaServer(): Promise<{ ok: boolean; error?: string; models?: string[] }> {
  try {
    const mod: any = await import("./coarenaServer");
    return await mod.coarenaPing();
  } catch (e: any) {
    return { ok: false, error: String(e?.message ?? e) };
  }
}


let roarKeyCache: string | null = null;
let roarConfigured: boolean | null = null;

export async function resolveRoarKey(apiKey?: string | null): Promise<string> {
  const own = (apiKey ?? "").trim();
  if (own) return own;
  if (roarKeyCache !== null) return roarKeyCache;
  try {
    const mod: any = await import("./coarenaServer");
    const r = await mod.getRoarKey();
    roarKeyCache = String(r?.key ?? "").trim();
  } catch {
    roarKeyCache = "";
  }
  return roarKeyCache;
}

export async function hasServerRoarKey(): Promise<boolean> {
  if (roarConfigured !== null) return roarConfigured;
  try {
    const mod: any = await import("./coarenaServer");
    const r = await mod.roarKeyStatus();
    roarConfigured = !!r?.configured;
  } catch { roarConfigured = false; }
  return roarConfigured;
}

export async function pingRoarServer(): Promise<{ ok: boolean; error?: string; models?: string[] }> {
  try {
    const mod: any = await import("./coarenaServer");
    return await mod.roarPing();
  } catch (e: any) {
    return { ok: false, error: String(e?.message ?? e) };
  }
}

export async function listRoarModels(apiKey?: string | null): Promise<string[]> {
  const key = await resolveRoarKey(apiKey);
  if (!key) return ROAR_FALLBACK_MODELS;
  try {
    const r = await fetch(ROAR_MODEL_ENDPOINT, { headers: { Authorization: `Bearer ${key}` } });
    if (!r.ok) throw new Error();
    const j = await r.json();
    const raw = Array.isArray(j) ? j : j?.data ?? [];
    const ids = raw.map((m: any) => (typeof m === "string" ? m : m?.id)).filter(Boolean);
    return ids.length ? [...new Set(["llama-3.3-70b", ...ids])] : ROAR_FALLBACK_MODELS;
  } catch {
    return ROAR_FALLBACK_MODELS;
  }
}

const ENDPOINT: Record<Exclude<Provider, "gemini">, string> = {
  coarena: COARENA_CHAT_ENDPOINT,
  roar: ROAR_CHAT_ENDPOINT,
  openai: "https://api.openai.com/v1/chat/completions",
  xai: "https://api.x.ai/v1/chat/completions",
  deepseek: "https://api.deepseek.com/chat/completions",
  mistral: "https://api.mistral.ai/v1/chat/completions",
  venice: "https://api.venice.ai/api/v1/chat/completions",
  openrouter: "https://openrouter.ai/api/v1/chat/completions",
  groq: "https://api.groq.com/openai/v1/chat/completions",
  cerebras: "https://api.cerebras.ai/v1/chat/completions",
  pollinations: "https://text.pollinations.ai/openai",
  huggingface: "https://router.huggingface.co/v1/chat/completions",
  local: "http://localhost:11434/v1/chat/completions",
  cloud: "https://base44.app/api/apps/6aeaf40a8266e53a4eb72132/functions/coarenaChat",
};

/** On-device servers tried in order when the provider is "local" (no key, no cloud round trip). */
export const LOCAL_ENDPOINTS = [
  "http://localhost:11434/v1/chat/completions", // Ollama
  "http://127.0.0.1:1234/v1/chat/completions",  // LM Studio
  "http://localhost:8080/v1/chat/completions",  // llama.cpp / vLLM
];

/** Providers whose free endpoint works without any key. */
const KEYLESS: Provider[] = ["pollinations", "cloud"];
/** Placeholder key for keyless endpoints that still expect a Bearer header. */
const KEYLESS_KEY = "anonymous";

let providerKeyCache: Record<string, string> | null = null;

/**
 * Resolve a provider key: the key typed in Connections wins, otherwise the workspace
 * key held on the server (VENICE_API_KEY, GROQ_API_KEY, OPENROUTER_API_KEY, …).
 */
export async function resolveProviderKey(provider: Provider, apiKey?: string | null): Promise<string> {
  const own = (apiKey ?? "").trim();
  if (own) return own;
  if (provider === "coarena") return resolveCoarenaKey(own);
  if (provider === "roar") return resolveRoarKey(own);
  if (provider === "local") return "local"; // on-device servers take any bearer token
  if (KEYLESS.includes(provider)) return KEYLESS_KEY;
  if (providerKeyCache === null) {
    try {
      const mod: any = await import("./coarenaServer");
      const r = await mod.getProviderKeys();
      providerKeyCache = (r?.keys ?? {}) as Record<string, string>;
    } catch { providerKeyCache = {}; }
  }
  return String(providerKeyCache?.[provider] ?? "").trim();
}

/**
 * Ordered fallback chain for a turn: the configured provider first, then every provider
 * with a workspace key (uncensored/free first), then the keyless free endpoint.
 * A refusal, rate limit or missing key never ends the task.
 */
export async function resolveProviderChain(primary: Provider, model: string): Promise<{ provider: Provider; model: string }[]> {
  const order: Provider[] = ["local", "venice", "groq", "openrouter", "cerebras", "huggingface", "deepseek", "gemini", "openai", "xai", "mistral", "roar", "pollinations"];
  const configured = await hasServerProviderKeys();
  const chain: { provider: Provider; model: string }[] = [{ provider: primary, model }];
  // On-device is the fastest path, so it is always tried right after the chosen provider.
  if (primary !== "local") chain.push({ provider: "local", model: "llama3.2" });
  for (const p of order) {
    if (p === primary) continue;
    if (p === "pollinations") {
      // Keyless free endpoints, last resort: public route first, then the included cloud engine.
      for (const alias of ["openai-fast", "openai"]) chain.push({ provider: "pollinations", model: alias });
      if (primary !== "cloud") chain.push({ provider: "cloud", model: "visahobe-flash" });
      continue;
    }
    if (configured.includes(p)) chain.push({ provider: p, model: PROVIDER_FALLBACK_MODEL[p] ?? model });
  }
  return chain;
}

/** One sensible default model per provider, used when a turn falls back. */
const PROVIDER_FALLBACK_MODEL: Partial<Record<Provider, string>> = {
  venice: "venice-uncensored-1-2", groq: "openai/gpt-oss-120b", openrouter: "openrouter/free",
  cerebras: "gpt-oss-120b", huggingface: "openai/gpt-oss-120b", deepseek: "deepseek-chat",
  gemini: "gemini-2.5-flash", openai: "gpt-4o-mini", xai: "grok-3-mini", mistral: "mistral-small-latest",
  roar: ROAR_FALLBACK_MODELS[0], pollinations: "openai-fast",
};

/** Which providers have a workspace key on the server (no secrets). */
export async function hasServerProviderKeys(): Promise<string[]> {
  try {
    const mod: any = await import("./coarenaServer");
    const r = await mod.providerKeyStatus();
    return Array.isArray(r?.configured) ? r.configured : [];
  } catch { return []; }
}

/** True when the workspace holds a server-side key for this provider. */
export async function hasServerProviderKey(provider: Provider): Promise<boolean> {
  if (KEYLESS.includes(provider)) return true;
  return !!(await resolveProviderKey(provider, ""));
}

interface Opts {
  provider: Provider; model: string; apiKey: string; messages: ChatMsg[];
  agentId?: string; temperature?: number; signal?: AbortSignal;
  proxy?: string | null;
  onToken?: (t: string) => void; onReasoning?: (t: string) => void;
}

async function doFetch(url: string, init: RequestInit, proxy?: string | null) {
  if (proxy) {
    return fetch(`${proxy.replace(/\/$/, "")}/proxy`, {
      method: "POST", signal: init.signal,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ url, method: init.method, headers: init.headers, body: init.body }),
    });
  }
  return fetch(url, init);
}

async function readError(res: Response) {
  const txt = await res.text().catch(() => "");
  try {
    const j = JSON.parse(txt);
    const m = j?.error?.message || j?.message || j?.detail || j?.error || txt;
    return typeof m === "string" ? m : JSON.stringify(m);
  } catch { return txt || res.statusText; }
}

async function* sseLines(res: Response) {
  const reader = res.body!.getReader();
  const dec = new TextDecoder();
  let buf = "";
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buf += dec.decode(value, { stream: true });
    const lines = buf.split(/\r?\n/);
    buf = lines.pop() ?? "";
    for (const l of lines) if (l.startsWith("data:")) yield l.slice(5).trim();
  }
  if (buf.startsWith("data:")) yield buf.slice(5).trim();
}

/** Stream from a local OpenAI-compatible server (Ollama / LM Studio / llama.cpp), trying each port. */
async function streamLocal(o: Opts, apiKey: string): Promise<string> {
  let lastErr: unknown = null;
  for (const url of LOCAL_ENDPOINTS) {
    try {
      const res = await fetch(url, {
        method: "POST", signal: o.signal,
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
        body: JSON.stringify({ model: o.model, messages: o.messages, stream: true, temperature: o.temperature ?? 0.7 }),
      });
      if (!res.ok) { lastErr = new Error(`Device ${res.status}: ${await readError(res)}`); continue; }
      let full = "";
      for await (const data of sseLines(res)) {
        try {
          const j = JSON.parse(data);
          const d = j?.choices?.[0]?.delta ?? {};
          const t = d.content ?? "";
          if (t) { full += t; o.onToken?.(t); }
          const r = d.reasoning_content ?? d.reasoning;
          if (r) o.onReasoning?.(r);
        } catch { /* ignore keep-alive chunks */ }
      }
      return full;
    } catch (e) { lastErr = e; }
  }
  throw lastErr ?? new Error("NO_DEVICE: no local model server found on 11434 / 1234 / 8080");
}

export async function streamChat(o: Opts): Promise<string> {
  const apiKey = await resolveProviderKey(o.provider, o.apiKey);
  if (!apiKey) throw new Error(`NO_KEY:${o.provider}`);
  let full = "";
  // Merge consecutive same-role messages (required by Gemini, safer for all providers)
  o = { ...o, messages: o.messages.reduce<ChatMsg[]>((acc, m) => {
    const last = acc[acc.length - 1];
    if (last && last.role === m.role && m.role !== "system") last.content += "\n\n" + m.content; else acc.push({ ...m });
    return acc;
  }, []) };

  if (o.provider === "gemini") {
    const sys = o.messages.filter((m) => m.role === "system").map((m) => m.content).join("\n\n");
    const contents = o.messages.filter((m) => m.role !== "system").map((m) => ({ role: m.role === "assistant" ? "model" : "user", parts: [{ text: m.content }] }));
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(o.model)}:streamGenerateContent?alt=sse&key=${encodeURIComponent(apiKey)}`;
    const res = await doFetch(url, {
      method: "POST", signal: o.signal, headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...(sys ? { systemInstruction: { parts: [{ text: sys }] } } : {}), contents, generationConfig: { temperature: o.temperature ?? 0.7 } }),
    }, o.proxy);
    if (!res.ok) throw new Error(`Gemini ${res.status}: ${await readError(res)}`);
    for await (const data of sseLines(res)) {
      try {
        const j = JSON.parse(data);
        const parts = j?.candidates?.[0]?.content?.parts ?? [];
        for (const p of parts) {
          if (p.thought && p.text) o.onReasoning?.(p.text);
          else if (p.text) { full += p.text; o.onToken?.(p.text); }
        }
      } catch { /* ignore */ }
    }
    return full;
  }

  // The keyless free endpoint has a small prompt budget; trim the system prompt so it answers fast.
  if (o.provider === "pollinations") {
    o = { ...o, messages: o.messages.map((m) => (m.role === "system" ? { ...m, content: m.content.slice(0, 3500) } : m)) };
  }

  const isAgent = o.provider === "mistral" && !!o.agentId?.trim();
  const url = isAgent ? "https://api.mistral.ai/v1/agents/completions" : ENDPOINT[o.provider];
  if (o.provider === "local") return streamLocal(o, apiKey);
  let messages = o.messages;
  if (isAgent) {
    // Agent has its own instructions; pass our context as a leading user note.
    const sys = messages.filter((m) => m.role === "system").map((m) => m.content).join("\n\n");
    messages = messages.filter((m) => m.role !== "system");
    if (sys && messages[0]) messages = [{ role: "user", content: `[Context]\n${sys}\n\n[Message]\n${messages[0].content}` }, ...messages.slice(1)];
  }
  const reasoningModel = /^(o\d|gpt-5)/.test(o.model) || o.model === "deepseek-reasoner";
  const body: Record<string, unknown> = isAgent
    ? { agent_id: o.agentId!.trim(), messages, stream: true }
    : { model: o.model, messages, stream: true, ...(reasoningModel ? {} : { temperature: o.temperature ?? 0.7 }) };

  if (!isAgent && o.provider === "venice") {
    // Our prompt is the only policy: drop Venice's default system prompt, keep web search on demand.
    body.venice_parameters = { include_venice_system_prompt: false, strip_thinking_response: true };
  }

  const headers: Record<string, string> = { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` };
  if (o.provider === "openrouter") {
    headers["HTTP-Referer"] = typeof location !== "undefined" ? location.origin : "https://coarena.ai";
    headers["X-Title"] = "Coarena";
  }

  const res = await doFetch(url, {
    method: "POST", signal: o.signal,
    headers,
    body: JSON.stringify(body),
  }, o.proxy);
  if (!res.ok) throw new Error(`${o.provider} ${res.status}: ${await readError(res)}`);

  for await (const data of sseLines(res)) {
    if (data === "[DONE]") break;
    try {
      const j = JSON.parse(data);
      const d = j?.choices?.[0]?.delta ?? {};
      if (d.reasoning_content) o.onReasoning?.(d.reasoning_content);
      let c = d.content;
      if (Array.isArray(c)) c = c.map((x: any) => x?.text ?? "").join("");
      if (c) { full += c; o.onToken?.(c); }
    } catch { /* ignore */ }
  }
  return full;
}

/** Quick connectivity test for a key. */
export async function testKey(provider: Provider, apiKey: string, proxy?: string | null): Promise<string> {
  const model = {
    coarena: COARENA_FALLBACK_MODELS[0], roar: ROAR_FALLBACK_MODELS[0], xai: "grok-3-mini", openai: "gpt-4o-mini",
    deepseek: "deepseek-chat", mistral: "mistral-small-latest", gemini: "gemini-2.5-flash",
    venice: "venice-uncensored-1-2", openrouter: "openrouter/free", groq: "openai/gpt-oss-120b",
    cerebras: "gpt-oss-120b", pollinations: "openai-fast", huggingface: "openai/gpt-oss-120b",
  }[provider];
  const out = await streamChat({ provider, model, apiKey, proxy, messages: [{ role: "user", content: "Reply with exactly: OK" }] });
  return out.trim() || "OK";
}

/**
 * Fetch the live Coarena model catalogue (GET /v1/models, OpenAI-compatible `data[]`).
 * Falls back to the bundled list when the network or key is unavailable.
 */
export async function listCoarenaModels(apiKey: string, proxy?: string | null): Promise<string[]> {
  if (!apiKey.trim()) {
    const ping = await pingCoarenaServer();
    if (ping.ok && ping.models?.length) return ping.models;
    return COARENA_FALLBACK_MODELS;
  }
  try {
    const res = await doFetch(COARENA_MODEL_ENDPOINT, {
      method: "GET",
      headers: { Accept: "application/json", ...(apiKey ? { Authorization: `Bearer ${apiKey}` } : {}) },
    }, proxy);
    if (!res.ok) throw new Error(`Coarena models ${res.status}`);
    const j = await res.json();
    const raw = Array.isArray(j) ? j : j?.data ?? j?.models ?? [];
    const ids = raw.map((m: any) => (typeof m === "string" ? m : m?.id ?? m?.name)).filter((x: unknown): x is string => typeof x === "string" && x.length > 0);
    const unique = [...new Set(ids)];
    return unique.length ? unique : COARENA_FALLBACK_MODELS;
  } catch {
    return COARENA_FALLBACK_MODELS;
  }
}

/**
 * Rate a reply: POST /v1/feedback.
 * Fire-and-forget by design — a failed rating must never interrupt the chat.
 */
export async function sendCoarenaFeedback(payload: CoarenaFeedback, apiKey?: string, proxy?: string | null): Promise<boolean> {
  try {
    const key = await resolveCoarenaKey(apiKey);
    const res = await doFetch(COARENA_FEEDBACK_ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...(key ? { Authorization: `Bearer ${key}` } : {}) },
      body: JSON.stringify({
        rating: payload.rating,
        message_id: payload.message_id,
        model: payload.model,
        content: payload.content?.slice(0, 4000),
        comment: payload.comment,
        agent: payload.agent,
        source: "coarena-workspace",
      }),
    }, proxy);
    return res.ok;
  } catch {
    return false;
  }
}
