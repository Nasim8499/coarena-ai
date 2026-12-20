// @ts-nocheck
/**
 * Browser Use Cloud API V4 + Local Playwright Companion + Connector Dispatch
 * Auth: X-Browser-Use-API-Key (no Bearer prefix)
 * Models: bu-4.0 (default), bu-4.0-mini, bu-4.0-pro, bu-ultrafast
 */

export const BROWSER_USE_V4_BASE = "https://api.browser-use.com/api/v4";
export const BROWSER_USE_V2_BILLING = "https://api.browser-use.com/api/v2/billing/account";

export type BrowserUseModel = "bu-4.0" | "bu-4.0-mini" | "bu-4.0-pro" | "bu-ultrafast";

export interface V4TaskResponse {
  id: string;
  status?: string;
  browserId?: string;
  liveUrl?: string;
  output?: any;
}

export async function createBrowserUseV4Task(opts: {
  apiKey: string;
  task: string;
  model?: BrowserUseModel;
  startUrl?: string;
  keepAlive?: number;
  record?: boolean;
  allowedDomains?: string[];
}): Promise<V4TaskResponse> {
  const body: Record<string, any> = {
    task: opts.task,
    model: opts.model || "bu-4.0",
    keepAlive: Math.min(14400, Math.max(120, opts.keepAlive ?? 120)),
  };
  if (opts.startUrl) body.startUrl = opts.startUrl;
  if (opts.model !== "bu-ultrafast") {
    body.modelParams = { reasoning: { effort: "high" } };
  }
  if (opts.record) {
    body.browserSettings = { record: true };
  }
  if (opts.allowedDomains?.length) {
    body.secretBindings = { allowedDomains: opts.allowedDomains };
  }

  const res = await fetch(`${BROWSER_USE_V4_BASE}/tasks`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Browser-Use-API-Key": opts.apiKey.trim(),
    },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data?.detail || data?.message || `Browser Use V4 ${res.status}`);
  return data;
}

export async function getBrowserUseV4Task(apiKey: string, taskId: string): Promise<V4TaskResponse> {
  const res = await fetch(`${BROWSER_USE_V4_BASE}/tasks/${encodeURIComponent(taskId)}`, {
    headers: { "X-Browser-Use-API-Key": apiKey.trim() },
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data?.detail || `Browser Use V4 ${res.status}`);
  return data;
}

export async function stopBrowserUseV4Browser(apiKey: string, browserId: string): Promise<void> {
  const res = await fetch(`${BROWSER_USE_V4_BASE}/browsers/${encodeURIComponent(browserId)}`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      "X-Browser-Use-API-Key": apiKey.trim(),
    },
    body: JSON.stringify({ action: "stop" }),
  });
  if (!res.ok) {
    const d = await res.json().catch(() => ({}));
    throw new Error(d?.detail || `Stop browser failed (${res.status})`);
  }
}

export async function checkBrowserUseBilling(apiKey: string): Promise<{
  projectId: string;
  concurrentSessionLimit: number;
  activeSessionCount: number;
  creditBalance?: number;
}> {
  const res = await fetch(BROWSER_USE_V2_BILLING, {
    headers: { "X-Browser-Use-API-Key": apiKey.trim() },
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data?.detail || `Billing check failed (${res.status})`);
  return data;
}

export async function runPlaywrightCompanion(
  serverUrl: string,
  action: "goto" | "click" | "type" | "keys" | "scroll" | "back" | "screenshot",
  payload: Record<string, any> = {}
) {
  const base = serverUrl.replace(/\/$/, "");
  const res = await fetch(`${base}/browser/${action}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || data.error) throw new Error(data.error || `Playwright ${action} failed`);
  return data;
}

export async function dispatchViaAgentMail(opts: {
  apiKey?: string;
  inboxId?: string;
  to: string;
  subject: string;
  text: string;
}): Promise<{ ok: boolean; mode: "api" | "mailto"; detail: string }> {
  if (opts.apiKey && opts.inboxId) {
    const res = await fetch(`https://api.agentmail.to/v0/inboxes/${encodeURIComponent(opts.inboxId)}/messages/send`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${opts.apiKey.trim()}`,
      },
      body: JSON.stringify({ to: [opts.to], subject: opts.subject, text: opts.text }),
    });
    if (!res.ok) {
      const err = await res.text().catch(() => "");
      throw new Error(err || `AgentMail ${res.status}`);
    }
    return { ok: true, mode: "api", detail: `Sent via AgentMail to ${opts.to}` };
  }
  const mailto = `mailto:${encodeURIComponent(opts.to)}?subject=${encodeURIComponent(opts.subject)}&body=${encodeURIComponent(opts.text)}`;
  window.open(mailto, "_blank");
  return { ok: true, mode: "mailto", detail: `Opened email draft for ${opts.to}` };
}
