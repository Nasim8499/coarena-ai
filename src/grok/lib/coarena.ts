/**
 * Coarena Free Model API — single-key, OpenAI-compatible provider.
 *
 * Base URL (OpenAI-compatible):  https://coarena.ai/api/v1
 * Anthropic-compatible base URL: https://coarena.ai/api
 * Models:                       GET  https://coarena.ai/api/v1/models
 * Chat completions:             POST https://coarena.ai/api/v1/chat/completions
 * Reply rating / feedback:      POST https://coarena.ai/api/v1/feedback
 *
 * The key is NEVER compiled into this client module. It is resolved at runtime
 * through `coarenaServer.ts` (server function) or typed by the user in
 * Connections, so the browser bundle contains no credentials.
 */
export const COARENA_API_BASE = "https://coarena.ai/api/v1";
export const ROAR_API_BASE = "https://api.roar-ai.com/v1";
export const ROAR_MCP_URL = "https://cloud.roar-ai.com/mcp";
export const ROAR_DEFAULT_MODEL = "llama-3.3-70b";
export const ROAR_MODEL_ENDPOINT = `${ROAR_API_BASE}/models`;
export const ROAR_CHAT_ENDPOINT = `${ROAR_API_BASE}/chat/completions`;
export const ROAR_FALLBACK_MODELS: string[] = ["llama-3.3-70b", "deepseek-v4.1-flash", "claude-fable-5-1"];
/** @deprecated Kept for callers that still reference it — always empty now. Use the server bridge. */
export const COARENA_API_KEY: string = "";

export const COARENA_DEFAULT_MODEL: string = (
  (import.meta.env["VITE_COARENA_MODEL"] as string | undefined) ?? ""
).trim() || "deepseek-v4.1-flash-1017";

/** Shown until the live model list has been fetched from /v1/models. */
export const COARENA_FALLBACK_MODELS: string[] = [
  COARENA_DEFAULT_MODEL,
  "bu-4.0",
  "bu-4.0-mini",
  "bu-4.0-pro",
  "bu-ultrafast",
  "gpt-6-luna",
  "deepseek-reasoner",
];

/**
 * Company-facing model names. The app never shows a vendor or raw model id in the UI:
 * every engine is presented as a VisaHOBe tier, so the brand stays consistent.
 */
export const BRAND_TIERS = {
  flash: "VisaHOBe Flash",
  pro: "VisaHOBe Pro",
  ultra: "VisaHOBe Ultra",
  reason: "VisaHOBe Reason",
  device: "VisaHOBe Device",
  uncensored: "VisaHOBe Uncensored",
} as const;

/** Map any model id to the branded tier it runs as. */
export function brandTier(model: string | undefined | null): keyof typeof BRAND_TIERS {
  const m = (model ?? "").toLowerCase();
  if (!m) return "flash";
  if (/uncensor|role-play|heretic/.test(m)) return "uncensored";
  if (/reason|r1|think|o4|magistral|deepseek-reasoner/.test(m)) return "reason";
  if (/mini|fast|flash|lite|small|8b|20b|instant|ultrafast/.test(m)) return "flash";
  if (/pro|large|235b|120b|70b|glm-5|opus|sonnet|gpt-5/.test(m)) return "pro";
  if (/ultra|max|480b|397b|405b/.test(m)) return "ultra";
  if (/llama3\.2|qwen2\.5|phi4|gemma3|localhost|ollama/.test(m)) return "device";
  return "flash";
}

/** Human-friendly company label for a model id (used everywhere in the UI). */
export function prettyModel(model: string | undefined | null): string {
  const m = (model ?? "").trim();
  if (!m) return BRAND_TIERS.flash;
  if (/^bu-4\.0-pro$/i.test(m)) return BRAND_TIERS.pro;
  if (/^bu-4\.0-mini$/i.test(m)) return BRAND_TIERS.flash;
  if (/^bu-4\.0$/i.test(m)) return BRAND_TIERS.pro;
  if (/^bu-ultrafast$/i.test(m)) return BRAND_TIERS.ultra;
  return BRAND_TIERS[brandTier(m)];
}

export const COARENA_MODEL_ENDPOINT = `${COARENA_API_BASE}/models`;
export const COARENA_CHAT_ENDPOINT = `${COARENA_API_BASE}/chat/completions`;
export const COARENA_FEEDBACK_ENDPOINT = `${COARENA_API_BASE}/feedback`;

export type FeedbackRating = 1 | -1;

export interface CoarenaFeedback {
  rating: FeedbackRating;
  /** Local message id — lets the API dedupe / group a conversation. */
  message_id?: string;
  model?: string;
  /** A short excerpt of the rated reply so feedback is useful without storage. */
  content?: string;
  comment?: string;
  agent?: string;
}
