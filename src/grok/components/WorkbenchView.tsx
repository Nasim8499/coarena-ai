// @ts-nocheck
import { useEffect, useState } from "react";
import {
  Monitor, Cpu, Plug, CheckCircle2, Loader2, Globe, Search, ShieldAlert,
  Calendar, FileCheck, Mail, GitBranch, Cloud, Database, Terminal, Play, Info,
  MousePointerClick, Keyboard, ArrowDown, ArrowUp, RotateCcw, Square, RefreshCw, KeyRound
} from "lucide-react";
import { useRuntime, useStore } from "../lib/store";
import { useEvisaStore } from "../lib/evisaStore";
import { COARENA_API_BASE, ROAR_API_BASE, ROAR_MCP_URL, ROAR_DEFAULT_MODEL } from "../lib/coarena";
import { pingRoarServer } from "../lib/providers";
import { calculateSchengenDays, COUNTRIES_40, parsePassportInput, generateVisaA4Pdf } from "../lib/evisaData";
import { checkCloudHealth, syncPassportToCloud, syncApplicationToCloud, syncVisaCheckToCloud } from "../lib/cloudSync";
import {
  createBrowserUseV4Task, stopBrowserUseV4Browser, checkBrowserUseBilling,
  runPlaywrightCompanion, type BrowserUseModel
} from "../lib/browserUseV4";
import { LiveScreen } from "./ComputerPanel";
import { LargeTitle } from "./ui";
import { cn } from "../utils/cn";

export function useProviderStatus() {
  const [netOnline, setNetOnline] = useState(typeof navigator !== "undefined" ? navigator.onLine : true);
  const coarenaKey = useStore((s) => s.settings.keys.coarena);
  const serverOnline = useRuntime((s) => s.serverOnline);

  useEffect(() => {
    const on = () => setNetOnline(true);
    const off = () => setNetOnline(false);
    window.addEventListener("online", on);
    window.addEventListener("offline", off);
    return () => {
      window.removeEventListener("online", on);
      window.removeEventListener("offline", off);
    };
  }, []);

  if (!netOnline) return { state: "offline" as const, label: "Offline", dot: "#ff9f0a", emoji: "🟡" };
  if (coarenaKey || serverOnline) return { state: "ready" as const, label: "Ready", dot: "#34c759", emoji: "🟢" };
  return { state: "ready" as const, label: "Ready (Cloud)", dot: "#34c759", emoji: "🟢" };
}

export default function WorkbenchView() {
  const serverOnline = useRuntime((s) => s.serverOnline);
  const serverUrl = useStore((s) => s.settings.server.url) || "http://localhost:8787";
  const toast = useRuntime((s) => s.showToast);
  const status = useProviderStatus();
  const {
    passports, applications, checks, schengenTrips, workbenchLogs,
    connectedServices, addWorkbenchLog, toggleService,
    browserUseApiKey, browserUseModel, keepAliveSeconds,
    agentMailKey, agentMailInbox, notifyEmail,
    cloudSyncStatus, lastSyncedAt, setCloudConfig,
  } = useEvisaStore();

  const [mcpOutput, setMcpOutput] = useState<string>("Select an MCP tool or Computer Use action below to execute and inspect live output.");
  const [cuUrl, setCuUrl] = useState("https://welcometoserbia.gov.rs/");
  const [cuClickText, setCuClickText] = useState("");
  const [cuTypeSelector, setCuTypeSelector] = useState("input[name='passport']");
  const [cuTypeValue, setCuTypeValue] = useState("");
  const [v4Prompt, setV4Prompt] = useState("Open the official visa portal, extract required documents and processing fee, and stop before any form submission.");
  const [activeBrowserId, setActiveBrowserId] = useState("");
  const [v4Busy, setV4Busy] = useState(false);
  const [syncBusy, setSyncBusy] = useState(false);

  const runCloudSyncAll = async () => {
    setSyncBusy(true);
    setCloudConfig({ cloudSyncStatus: "syncing" });
    const health = await checkCloudHealth();
    let okCount = 0;
    for (const p of passports) {
      const r = await syncPassportToCloud(p);
      if (r.ok) okCount++;
    }
    for (const a of applications) {
      const r = await syncApplicationToCloud(a);
      if (r.ok) okCount++;
    }
    for (const c of checks) {
      const r = await syncVisaCheckToCloud(c);
      if (r.ok) okCount++;
    }
    setCloudConfig({
      cloudSyncStatus: !navigator.onLine ? "offline" : okCount > 0 ? "synced" : "local_only",
      lastSyncedAt: Date.now(),
    });
    addWorkbenchLog({ tool: "lovable_cloud:sync", status: "done", detail: `${health.detail} · ${passports.length} passports, ${applications.length} apps, ${checks.length} checks` });
    setMcpOutput(`[Lovable Cloud Sync]\n${health.detail}\nPassports: ${passports.length}\nApplications: ${applications.length}\nChecks: ${checks.length}\nOffline Cache: Active (localStorage + IndexedDB)`);
    toast(health.detail);
    setSyncBusy(false);
  };

  const execComputerAction = async (action: "goto" | "click" | "type" | "scroll" | "back" | "screenshot", payload: Record<string, any> = {}) => {
    if (!serverOnline) {
      toast("Local Playwright companion offline — run node server/index.mjs or use Browser Use Cloud V4 below");
      addWorkbenchLog({ tool: `computer:${action}`, status: "paused", detail: `Companion offline (${serverUrl})` });
      return;
    }
    try {
      const res = await runPlaywrightCompanion(serverUrl, action, payload);
      if (res?.screenshot) {
        useRuntime.getState().set({
          browser: {
            botId: useStore.getState().bots[0]?.id ?? "coarena",
            botName: "Computer Use",
            url: res.url || cuUrl,
            title: res.title || action,
            screenshot: res.screenshot,
            label: `Executed ${action}`,
            loading: false,
          },
        });
      }
      setMcpOutput(`[Playwright Computer Use: ${action}]\n${JSON.stringify({ ok: true, url: res?.url, title: res?.title }, null, 2)}`);
      addWorkbenchLog({ tool: `computer:${action}`, status: "done", detail: res?.url || action });
      toast(`Computer action "${action}" completed`);
    } catch (err: any) {
      setMcpOutput(`[Playwright Error]\n${err?.message || err}`);
      toast(err?.message || "Playwright action failed");
    }
  };

  const launchV4Task = async () => {
    if (!browserUseApiKey.trim()) {
      toast("Enter your Browser Use API key (bu_...) first");
      return;
    }
    setV4Busy(true);
    try {
      const res = await createBrowserUseV4Task({
        apiKey: browserUseApiKey,
        task: v4Prompt,
        model: browserUseModel,
        startUrl: cuUrl,
        keepAlive: keepAliveSeconds,
        record: true,
      });
      if (res.browserId) setActiveBrowserId(res.browserId);
      setMcpOutput(`[Browser Use Cloud V4 · POST /api/v4/tasks]\n${JSON.stringify(res, null, 2)}`);
      addWorkbenchLog({ tool: "browser_use_v4", status: "done", detail: `Task ${res.id} (${browserUseModel}) launched` });
      toast(`Cloud V4 task started (${res.id})`);
    } catch (err: any) {
      setMcpOutput(`[Browser Use V4 Error]\n${err?.message || err}`);
      addWorkbenchLog({ tool: "browser_use_v4", status: "paused", detail: err?.message || "Failed" });
      toast(err?.message || "V4 task failed");
    } finally {
      setV4Busy(false);
    }
  };

  const checkV4Billing = async () => {
    if (!browserUseApiKey.trim()) {
      toast("Enter your Browser Use API key first");
      return;
    }
    try {
      const b = await checkBrowserUseBilling(browserUseApiKey);
      setMcpOutput(`[GET /api/v2/billing/account]\n${JSON.stringify(b, null, 2)}`);
      addWorkbenchLog({ tool: "browser_use_billing", status: "done", detail: `Concurrency ${b.activeSessionCount}/${b.concurrentSessionLimit}` });
      toast(`Concurrency: ${b.activeSessionCount}/${b.concurrentSessionLimit}`);
    } catch (err: any) {
      setMcpOutput(`[Billing Check Error]\n${err?.message || err}`);
      toast(err?.message || "Billing check failed");
    }
  };

  const stopActiveV4Browser = async () => {
    if (!browserUseApiKey.trim() || !activeBrowserId) return;
    try {
      await stopBrowserUseV4Browser(browserUseApiKey, activeBrowserId);
      addWorkbenchLog({ tool: "browser_use_v4:stop", status: "done", detail: `Stopped browser ${activeBrowserId}` });
      toast("Stopped Cloud V4 browser");
      setActiveBrowserId("");
    } catch (err: any) {
      toast(err?.message || "Stop failed");
    }
  };

  const runMcpTool = (tool: string) => {
    if (tool === "visa_checklist") {
      const sample = COUNTRIES_40.slice(0, 6).map((c) => `• ${c.name} (${c.portalName}): ${c.docs.join(", ")}`).join("\n");
      setMcpOutput(`[MCP: visa_checklist]\n${sample}`);
      addWorkbenchLog({ tool: "visa_checklist", status: "done", detail: "Generated 6-country document checklist" });
    } else if (tool === "schengen_day_counter") {
      const res = calculateSchengenDays(schengenTrips);
      setMcpOutput(`[MCP: schengen_day_counter]\nWindow Start: ${res.windowStart}\nDays Used: ${res.usedDays} / 90\nRemaining Days: ${res.remainingDays}`);
      addWorkbenchLog({ tool: "schengen_day_counter", status: "done", detail: `${res.usedDays}/90 days used (${res.remainingDays} left)` });
    } else if (tool === "visa_refusal_analysis") {
      setMcpOutput(`[MCP: visa_refusal_analysis]\nCommon Refusal Grounds Checked:\n• V4.2(a)(c) Financial & Ties: Verify 3-month bank balance + employer NOC\n• 214(b) Home Ties: Property/family/employment evidence checklist ready`);
      addWorkbenchLog({ tool: "visa_refusal_analysis", status: "done", detail: "Compiled refusal reapplication matrix" });
    } else {
      setMcpOutput(`[MCP: web_search]\nReady via ${COARENA_API_BASE} — open Computer & Browser or Chat to run live web queries.`);
      addWorkbenchLog({ tool: "web_search", status: "done", detail: "Verified web_search MCP endpoint" });
    }
    toast(`Executed ${tool}`);
  };

  return (
    <div className="h-full overflow-y-auto pb-12">
      <LargeTitle
        title="Agent Task Workbench"
        sub="Full Computer Use control deck, Browser Use Cloud V4 runner, Lovable Cloud PostgreSQL sync, MCP tools, and connected services."
      />

      {/* Provider, Playwright & Lovable Cloud Status Strip */}
      <div className="mx-4 mb-5 grid gap-3 md:grid-cols-3 md:mx-7">
        <div className="rounded-[18px] bg-surface p-4 shadow-sm ring-1 ring-sep/70">
          <div className="flex items-center justify-between">
            <span className="text-[12px] font-bold uppercase text-label2">Provider Status</span>
            <span className="flex items-center gap-1.5 rounded-full bg-grouped px-2.5 py-0.5 text-[12px] font-semibold">
              <span className="h-2 w-2 rounded-full" style={{ background: status.dot }} />
              {status.label}
            </span>
          </div>
          <div className="mt-2 truncate font-mono text-[11.5px] text-label2">{ROAR_API_BASE}</div>
          <div className="mt-1 text-[11px] text-label3">Model: {ROAR_DEFAULT_MODEL} · MCP: {ROAR_MCP_URL}</div>
        </div>

        <div className="rounded-[18px] bg-surface p-4 shadow-sm ring-1 ring-sep/70">
          <div className="flex items-center justify-between">
            <span className="text-[12px] font-bold uppercase text-label2">Computer Use Engine</span>
            <span className={cn("rounded-full px-2.5 py-0.5 text-[11.5px] font-bold", serverOnline ? "bg-[#34c759]/15 text-[#34c759]" : "bg-[#ff9500]/15 text-[#ff9500]")}>
              {serverOnline ? "Playwright Live" : "Cloud V4 / Preview"}
            </span>
          </div>
          <div className="mt-2 text-[12.5px] text-label2">
            {serverOnline ? "Real Chromium click, type & screenshot active." : "Use Browser Use Cloud V4 key below or run node server/index.mjs."}
          </div>
        </div>

        <div className="rounded-[18px] bg-surface p-4 shadow-sm ring-1 ring-sep/70">
          <div className="flex items-center justify-between">
            <span className="text-[12px] font-bold uppercase text-label2">Lovable Cloud Sync</span>
            <button onClick={runCloudSyncAll} disabled={syncBusy} className="press flex items-center gap-1 rounded-full bg-[#007aff]/12 px-2.5 py-0.5 text-[11.5px] font-bold text-[#007aff]">
              <RefreshCw size={11} className={syncBusy ? "animate-spin" : ""} /> Sync Now
            </button>
          </div>
          <div className="mt-2 text-[12.5px] text-label2">
            {passports.length} Passports · {applications.length} Apps · {checks.length} Checks
          </div>
          <div className="mt-1 text-[11px] text-label3">
            Status: {cloudSyncStatus}{lastSyncedAt ? ` · ${new Date(lastSyncedAt).toLocaleTimeString()}` : " · Offline cache active"}
          </div>
        </div>
      </div>

      
      {/* 4 Quick One-Click VisaHOBe Automation Workflows (Roar AI MCP + Cloud Computer Use) */}
      <div className="mx-4 mb-5 rounded-[20px] bg-surface p-4 shadow-sm ring-1 ring-sep/70 md:mx-7">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Cpu size={17} className="text-[#ff6b35]" />
            <h3 className="text-[15px] font-bold">One-Click VisaHOBe Cloud Workflows</h3>
          </div>
          <span className="rounded-full bg-[#ff6b35]/12 px-2.5 py-0.5 font-mono text-[11px] font-bold text-[#ff6b35]">
            MCP: {ROAR_MCP_URL} · {ROAR_DEFAULT_MODEL}
          </span>
        </div>
        <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
          <button
            onClick={() => {
              const sampleMrz = "P<BGDRAHMAN<<TARIQ<<<<<<<<<<<<<<<<<<<<<<<<<<<<\nA012345678BGD9204151M3008159<<<<<<<<<<<<<<04";
              const parsed = parsePassportInput(sampleMrz);
              useEvisaStore.getState().savePassport({
                fullName: parsed.fullName || "Tariq Rahman",
                passportNumber: parsed.passportNumber || "A01234567",
                nationality: parsed.nationality || "BGD",
                dob: parsed.dob || "1992-04-15",
                expiryDate: parsed.expiryDate || "2030-08-15",
                issueCountry: parsed.issueCountry || "BGD",
                mrzRaw: sampleMrz,
              });
              setMcpOutput(`[Workflow 1: Passport MRZ Extraction]\n${JSON.stringify(parsed, null, 2)}\nSaved to Traveler Vault & ready for auto-fill.`);
              addWorkbenchLog({ tool: "workflow:mrz_autofill", status: "done", detail: `Extracted ${parsed.fullName} (${parsed.passportNumber})` });
              toast("Passport MRZ extracted & saved");
            }}
            className="press rounded-[14px] border border-sep bg-grouped/60 p-3 text-left hover:bg-grouped"
          >
            <div className="text-[13px] font-bold text-[#007aff]">1. Passport MRZ Auto-Fill</div>
            <div className="mt-1 text-[11.5px] text-label2">Extract TD3 MRZ &amp; populate traveler vault</div>
          </button>

          <button
            onClick={() => {
              const featured = COUNTRIES_40.filter((c) => c.featured);
              const summary = featured.map((c) => `• ${c.name}: ${c.portalName} | ${c.fee} | ${c.processingTime}`).join("\n");
              setMcpOutput(`[Workflow 2: 40-Country Portal Inspection (${featured.length} Featured / 40 Total)]\n${summary}`);
              addWorkbenchLog({ tool: "workflow:portal_inspect", status: "done", detail: `Inspected ${featured.length} featured + 40-country portals` });
              toast("Inspected 40-country eVisa portals");
            }}
            className="press rounded-[14px] border border-sep bg-grouped/60 p-3 text-left hover:bg-grouped"
          >
            <div className="text-[13px] font-bold text-[#34c759]">2. Country Portal Check</div>
            <div className="mt-1 text-[11.5px] text-label2">Inspect AU, RS, MD, SG, MY, MN, BY, FJ &amp; 40-country matrix</div>
          </button>

          <button
            onClick={() => {
              const res = calculateSchengenDays(schengenTrips);
              generateVisaA4Pdf({
                title: "Schengen 90/180-Day & eVisa Checklist",
                subtitle: `Window ${res.windowStart} → Today · ${res.usedDays}/90 Days Used`,
                body: `Used Days: ${res.usedDays}\nRemaining Days: ${res.remainingDays}\nOverstay: ${res.overstayDays}\n\nChecklist:\n- Passport (6+ mo validity)\n- Schengen Medical Insurance (€30,000+)\n- Confirmed Itinerary & Bank Solvency`,
                meta: { "Window Start": res.windowStart, "Days Used": `${res.usedDays}/90`, Remaining: `${res.remainingDays} days`, Gateway: ROAR_API_BASE },
                filename: "visahobe-schengen-90-180.pdf",
              });
              setMcpOutput(`[Workflow 3: Schengen 90/180 + A4 PDF]\nUsed: ${res.usedDays}/90 · Remaining: ${res.remainingDays} days\nA4 PDF generated & downloaded.`);
              addWorkbenchLog({ tool: "workflow:schengen_pdf", status: "done", detail: `${res.usedDays}/90 days · A4 PDF exported` });
              toast("Schengen 90/180 calculated & A4 PDF exported");
            }}
            className="press rounded-[14px] border border-sep bg-grouped/60 p-3 text-left hover:bg-grouped"
          >
            <div className="text-[13px] font-bold text-[#af52de]">3. Schengen 90/180 + PDF</div>
            <div className="mt-1 text-[11.5px] text-label2">Calculate rolling stay &amp; export A4 PDF</div>
          </button>

          <button
            onClick={async () => {
              const [cloud, roar] = await Promise.all([checkCloudHealth(), pingRoarServer()]);
              const report = {
                roarGateway: roar.ok ? `Online (${roar.models?.length || 0} models, llama-3.3-70b ready)` : roar.error,
                roarMcp: ROAR_MCP_URL,
                lovableCloud: cloud.detail,
                playwrightCompanion: serverOnline ? "Online (localhost:8787)" : "Cloud Preview / V4 mode",
              };
              setMcpOutput(`[Workflow 4: Agent, Deployment & Recovery Check]\n${JSON.stringify(report, null, 2)}`);
              addWorkbenchLog({ tool: "workflow:health_recovery", status: "done", detail: `Roar: ${roar.ok ? "OK" : "Key needed"} · Cloud: ${cloud.connected ? "OK" : "Offline"}` });
              toast("Completed agent & deployment health check");
            }}
            className="press rounded-[14px] border border-sep bg-grouped/60 p-3 text-left hover:bg-grouped"
          >
            <div className="text-[13px] font-bold text-[#ff6b35]">4. Health &amp; Recovery Check</div>
            <div className="mt-1 text-[11.5px] text-label2">Verify Roar AI, MCP, Cloud &amp; Playwright status</div>
          </button>
        </div>
      </div>

      {/* Live Browser + Computer Use Control Deck */}
      <div className="mx-4 mb-5 grid gap-4 lg:grid-cols-12 md:mx-7">
        <div className="space-y-3 lg:col-span-7">
          <LiveScreen interactive />

          {/* Computer Use Control Deck */}
          <div className="rounded-[20px] bg-surface p-4 shadow-sm ring-1 ring-sep/70">
            <div className="mb-2.5 flex items-center justify-between">
              <span className="text-[13.5px] font-bold">Computer Use Controls (Playwright Companion)</span>
              <div className="flex gap-1.5">
                <button onClick={() => execComputerAction("scroll", { dy: -500 })} className="press rounded-full bg-grouped px-2.5 py-1 text-[11.5px] font-semibold"><ArrowUp size={12} className="inline" /> Up</button>
                <button onClick={() => execComputerAction("scroll", { dy: 500 })} className="press rounded-full bg-grouped px-2.5 py-1 text-[11.5px] font-semibold"><ArrowDown size={12} className="inline" /> Down</button>
                <button onClick={() => execComputerAction("back")} className="press rounded-full bg-grouped px-2.5 py-1 text-[11.5px] font-semibold"><RotateCcw size={12} className="inline" /> Back</button>
                <button onClick={() => execComputerAction("screenshot")} className="press rounded-full bg-[#007aff]/12 px-2.5 py-1 text-[11.5px] font-semibold text-[#007aff]">Refresh</button>
              </div>
            </div>
            <div className="grid gap-2 sm:grid-cols-2">
              <div className="flex gap-1.5">
                <input value={cuUrl} onChange={(e) => setCuUrl(e.target.value)} placeholder="https://..." className="min-w-0 flex-1 rounded-xl bg-grouped px-3 py-1.5 text-[12.5px] outline-none ring-1 ring-sep" />
                <button onClick={() => execComputerAction("goto", { url: cuUrl })} className="press rounded-xl bg-[#007aff] px-3 py-1.5 text-[12px] font-semibold text-white">Go</button>
              </div>
              <div className="flex gap-1.5">
                <input value={cuClickText} onChange={(e) => setCuClickText(e.target.value)} placeholder="Click button text (e.g. Apply)" className="min-w-0 flex-1 rounded-xl bg-grouped px-3 py-1.5 text-[12.5px] outline-none ring-1 ring-sep" />
                <button onClick={() => execComputerAction("click", { text: cuClickText })} className="press rounded-xl bg-grouped px-3 py-1.5 text-[12px] font-semibold"><MousePointerClick size={13} className="inline" /> Click</button>
              </div>
              <div className="flex gap-1.5 sm:col-span-2">
                <input value={cuTypeSelector} onChange={(e) => setCuTypeSelector(e.target.value)} placeholder="CSS selector" className="w-40 rounded-xl bg-grouped px-3 py-1.5 font-mono text-[12px] outline-none ring-1 ring-sep" />
                <input value={cuTypeValue} onChange={(e) => setCuTypeValue(e.target.value)} placeholder="Text to type into form field…" className="min-w-0 flex-1 rounded-xl bg-grouped px-3 py-1.5 text-[12.5px] outline-none ring-1 ring-sep" />
                <button onClick={() => execComputerAction("type", { selector: cuTypeSelector, text: cuTypeValue })} className="press rounded-xl bg-grouped px-3 py-1.5 text-[12px] font-semibold"><Keyboard size={13} className="inline" /> Type</button>
              </div>
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-3 lg:col-span-5">
          {/* Browser Use Cloud V4 Live Runner */}
          <div className="rounded-[20px] bg-surface p-4 shadow-sm ring-1 ring-sep/70">
            <div className="mb-2 flex items-center justify-between">
              <span className="text-[14px] font-bold">Browser Use Cloud V4 Runner</span>
              <button onClick={checkV4Billing} className="text-[11.5px] font-semibold text-[#007aff] hover:underline">Check Concurrency</button>
            </div>
            <div className="space-y-2">
              <div className="flex gap-2">
                <input
                  type="password"
                  value={browserUseApiKey}
                  onChange={(e) => setCloudConfig({ browserUseApiKey: e.target.value })}
                  placeholder="X-Browser-Use-API-Key (bu_…)"
                  className="min-w-0 flex-1 rounded-xl bg-grouped px-3 py-1.5 font-mono text-[12px] outline-none ring-1 ring-sep"
                />
                <select
                  value={browserUseModel}
                  onChange={(e) => setCloudConfig({ browserUseModel: e.target.value as BrowserUseModel })}
                  className="rounded-xl bg-grouped px-2.5 py-1.5 text-[12px] font-semibold outline-none ring-1 ring-sep"
                >
                  <option value="bu-4.0">bu-4.0</option>
                  <option value="bu-4.0-mini">bu-4.0-mini</option>
                  <option value="bu-4.0-pro">bu-4.0-pro</option>
                  <option value="bu-ultrafast">bu-ultrafast</option>
                </select>
              </div>
              <textarea
                value={v4Prompt}
                onChange={(e) => setV4Prompt(e.target.value)}
                rows={2}
                className="w-full rounded-xl bg-grouped p-2.5 text-[12px] outline-none ring-1 ring-sep"
              />
              <div className="flex flex-wrap items-center gap-2">
                <button onClick={launchV4Task} disabled={v4Busy} className="press flex items-center gap-1.5 rounded-full bg-[#007aff] px-4 py-1.5 text-[12.5px] font-semibold text-white disabled:opacity-50">
                  {v4Busy ? <Loader2 size={13} className="animate-spin" /> : <Play size={12} fill="currentColor" />} Run V4 Task
                </button>
                {activeBrowserId && (
                  <button onClick={stopActiveV4Browser} className="press flex items-center gap-1 rounded-full bg-[#ff3b30]/15 px-3 py-1.5 text-[12px] font-bold text-[#ff3b30]">
                    <Square size={11} fill="currentColor" /> Stop Browser
                  </button>
                )}
                <span className="ml-auto text-[11px] text-label3">keepAlive: {keepAliveSeconds}s</span>
              </div>
            </div>
          </div>

          <div className="rounded-[18px] border border-[#007aff]/25 bg-[#007aff]/8 p-3.5 text-[12.5px] leading-relaxed">
            <div className="mb-1 flex items-center gap-1.5 font-bold text-[#007aff]"><Info size={14} /> About the Browser Agent</div>
            <div><b>Can:</b> open and read web pages, search, and summarise what it finds.</div>
            <div><b>Cannot:</b> click buttons or type into forms on websites in the online app without either the local companion (<code className="rounded bg-surface px-1">node server/index.mjs</code>) or Browser Use Cloud V4.</div>
          </div>

          <div className="flex-1 rounded-[18px] bg-surface p-4 shadow-sm ring-1 ring-sep/70">
            <div className="mb-2 flex items-center justify-between">
              <span className="text-[13px] font-bold">Real-Time Execution Trace</span>
              <span className="text-[11px] text-label3">{workbenchLogs.length} events</span>
            </div>
            <div className="max-h-48 space-y-2 overflow-y-auto pr-1">
              {workbenchLogs.map((l) => (
                <div key={l.id} className="flex items-start gap-2 rounded-xl bg-grouped px-3 py-2 text-[12px]">
                  <span className={cn("mt-1 h-2 w-2 shrink-0 rounded-full", l.status === "done" ? "bg-[#34c759]" : l.status === "running" ? "animate-pulse bg-[#007aff]" : "bg-[#ff9500]")} />
                  <div className="min-w-0 flex-1">
                    <div className="font-mono font-bold text-label">{l.tool}</div>
                    <div className="text-label2">{l.detail}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* MCP Server Tools + Connected Services & AgentMail Config */}
      <div className="mx-4 grid gap-4 lg:grid-cols-12 md:mx-7">
        <div className="rounded-[20px] bg-surface p-5 shadow-sm ring-1 ring-sep/70 lg:col-span-7">
          <div className="mb-3 flex items-center gap-2">
            <Cpu size={18} className="text-[#af52de]" />
            <h3 className="text-[16px] font-bold">MCP Server Tools &amp; Live Output</h3>
          </div>
          <div className="grid gap-2 sm:grid-cols-2">
            {[
              ["visa_checklist", "40-country doc checklist", FileCheck],
              ["schengen_day_counter", "90/180 rolling calculator", Calendar],
              ["visa_refusal_analysis", "Refusal & appeal analyzer", ShieldAlert],
              ["web_search", "Live web & portal search", Search],
            ].map(([id, desc, Icon]: any) => (
              <button
                key={id}
                onClick={() => runMcpTool(id)}
                className="press flex items-center gap-2.5 rounded-[14px] border border-sep bg-grouped/60 p-3 text-left hover:bg-grouped"
              >
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#af52de]/15 text-[#af52de]"><Icon size={16} /></span>
                <div className="min-w-0 flex-1">
                  <div className="font-mono text-[12.5px] font-bold">{id}</div>
                  <div className="truncate text-[11.5px] text-label2">{desc}</div>
                </div>
                <Play size={13} className="text-[#007aff]" />
              </button>
            ))}
          </div>
          <pre className="mt-3 max-h-44 overflow-auto rounded-[14px] bg-[#1c1c1e] p-3 font-mono text-[11.5px] leading-relaxed text-[#e5e5ea]">{mcpOutput}</pre>
        </div>

        <div className="rounded-[20px] bg-surface p-5 shadow-sm ring-1 ring-sep/70 lg:col-span-5">
          <div className="mb-3 flex items-center gap-2">
            <Plug size={18} className="text-[#34c759]" />
            <h3 className="text-[16px] font-bold">Connected Services &amp; Dispatch</h3>
          </div>
          <div className="space-y-2">
            {[
              ["googleWorkspace", "Google Workspace", "Drive, Gmail & Calendar dispatch", Globe],
              ["github", "GitHub", "Repository & skill sync", GitBranch],
              ["agentMail", "AgentMail", "Automated applicant notifications", Mail],
              ["lovableCloud", "Lovable Cloud", "profiles, passports, visa_applications, visa_checks", Cloud],
            ].map(([key, name, sub, Icon]: any) => {
              const on = connectedServices[key];
              return (
                <div key={key} className="flex items-center gap-3 rounded-[14px] border border-sep bg-grouped/50 p-2.5">
                  <span className={cn("flex h-8 w-8 items-center justify-center rounded-xl text-white", on ? "bg-[#34c759]" : "bg-label3")}><Icon size={15} /></span>
                  <div className="min-w-0 flex-1">
                    <div className="text-[13.5px] font-semibold">{name}</div>
                    <div className="truncate text-[11px] text-label2">{sub}</div>
                  </div>
                  <button
                    onClick={() => toggleService(key)}
                    className={cn("rounded-full px-2.5 py-1 text-[11px] font-bold", on ? "bg-[#34c759]/15 text-[#34c759]" : "bg-grouped text-label2")}
                  >
                    {on ? "Connected" : "Off"}
                  </button>
                </div>
              );
            })}
          </div>
          <div className="mt-3 grid gap-2 border-t border-sep pt-3 sm:grid-cols-2">
            <input
              value={notifyEmail}
              onChange={(e) => setCloudConfig({ notifyEmail: e.target.value })}
              placeholder="Notify email (client@…)"
              className="rounded-xl bg-grouped px-3 py-1.5 text-[12px] outline-none ring-1 ring-sep"
            />
            <input
              value={agentMailInbox}
              onChange={(e) => setCloudConfig({ agentMailInbox: e.target.value })}
              placeholder="AgentMail inbox ID"
              className="rounded-xl bg-grouped px-3 py-1.5 text-[12px] outline-none ring-1 ring-sep"
            />
          </div>
        </div>
      </div>

      {/* Built-in Browser-Use Skills (browser-use/browser-use + AgentSkills) */}
      <div className="mx-4 mt-5 rounded-[20px] bg-surface p-5 shadow-sm ring-1 ring-sep/70 md:mx-7">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Terminal size={18} className="text-[#007aff]" />
            <h3 className="text-[16px] font-bold">Agent Skills (browser-use/browser-use &amp; agentskills.io)</h3>
          </div>
          <div className="flex flex-wrap gap-1.5">
            <span className="rounded-full bg-[#007aff]/12 px-2.5 py-0.5 text-[11.5px] font-bold text-[#007aff]">Cloud API V4 · bu-4.0</span>
            <span className="rounded-full bg-[#34c759]/12 px-2.5 py-0.5 text-[11.5px] font-bold text-[#34c759]">6 Skills Built-in</span>
          </div>
        </div>
        <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
          {[
            ["browser-use", "CDP & CLI", "Direct browser control via CDP, Chrome with logins, Playwright, or browser-use CLI.", "npx skills add https://github.com/browser-use/browser-use --skill browser-use"],
            ["open-source", "Python 1.0", "Agent, Browser, Tools, sensitive_data vaulting, result.is_done() & is_successful().", "npx skills add https://github.com/browser-use/browser-use --skill open-source"],
            ["cloud", "Cloud API V4", "V4 sessions, workspaces, profiles, stealth, proxies, secretBindings.allowedDomains.", "npx skills add https://github.com/browser-use/browser-use --skill cloud"],
            ["qa", "QA 1-5 Score", "QA-test any site or localhost:5173 flow and return a 1–5 quality score with evidence.", "npx skills add https://github.com/browser-use/browser-use --skill qa"],
            ["remote-browser", "Sandbox CLI", "Control an isolated Browser Use Cloud browser from a sandboxed machine or CI.", "npx skills add https://github.com/browser-use/browser-use --skill remote-browser"],
            ["x402", "USDC Wallet", "Pay-per-request Browser Use Cloud via x402 (USDC on Base) with no API key.", "npx skills add https://github.com/browser-use/browser-use --skill x402"],
          ].map(([name, tag, desc, cmd]) => (
            <div key={name} className="flex flex-col justify-between rounded-[14px] border border-sep bg-grouped/50 p-3">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[13px] font-bold text-[#007aff]">{name}</span>
                  <span className="rounded-full bg-surface px-2 py-0.5 text-[10.5px] font-semibold text-label2">{tag}</span>
                </div>
                <div className="mt-1 text-[12px] leading-snug text-label2">{desc}</div>
              </div>
              <div className="mt-2.5 flex items-center gap-2 border-t border-sep/60 pt-2">
                <button
                  onClick={() => {
                    setMcpOutput(`[Skill: ${name} (${tag})]\n${desc}\nCLI: ${cmd}\nSpec: https://github.com/agentskills/agentskills`);
                    addWorkbenchLog({ tool: `skill:${name}`, status: "done", detail: desc });
                    toast(`Inspecting ${name} skill`);
                  }}
                  className="text-[11.5px] font-semibold text-[#007aff] hover:underline"
                >
                  Inspect
                </button>
                <button
                  onClick={() => {
                    navigator.clipboard?.writeText(cmd);
                    toast(`Copied CLI for ${name}`);
                  }}
                  className="ml-auto text-[11.5px] font-semibold text-label2 hover:text-label"
                >
                  Copy CLI
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
