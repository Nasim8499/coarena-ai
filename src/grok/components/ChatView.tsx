// @ts-nocheck
import { useEffect, useRef, useState } from "react";
import { ArrowUp, Mic, Paperclip, Square, SlidersHorizontal, X, Trash2, ChevronDown, Smartphone, Monitor, Tablet, RefreshCw, Download, Loader2, PanelRight, Sparkles } from "lucide-react";
import { useStore, useRuntime, PROVIDERS, type Provider } from "../lib/store";
import { hasServerProviderKeys } from "../lib/providers";
import { runBot, stopBot } from "../lib/agent";
import { listCoarenaModels, hasServerCoarenaKey, listRoarModels, hasServerRoarKey } from "../lib/providers";
import { prettyModel } from "../lib/coarena";
import BotAvatar, { StatusDot } from "./BotAvatar";
import MessageItem from "./MessageItem";
import { Sheet, MenuButton } from "./ui";
import { cn } from "../utils/cn";

/** On-device models are presented as branded sizes, never vendor ids. */
const DEVICE_LABEL: Record<string, string> = {
  "llama3.2": "VisaHOBe Device · Fast",
  "qwen2.5": "VisaHOBe Device · Balanced",
  phi4: "VisaHOBe Device · Compact",
  mistral: "VisaHOBe Device · Lite",
  gemma3: "VisaHOBe Device · Large",
  "deepseek-r1:8b": "VisaHOBe Device · Reason",
};

const SUGGEST_EN: Record<string, string[]> = {
  coarena: [
    "Parse my passport MRZ & prepare an Australia Subclass 600 eVisa checklist",
    "Verify a Serbia, Moldova, or Singapore eVisa across the 40-country directory",
    "Calculate my Schengen 90/180-day rolling stay allowance and export A4 PDF",
    "My UK or US visa was refused — run a refusal analysis & reapplication plan",
  ],
  browser: [
    "Open welcometoserbia.gov.rs and summarise Short-Stay Visa C requirements",
    "Check official Moldova eVisa (evisa.gov.md) fees and document rules",
    "Launch Browser Use V4 on Singapore ICA SAVE portal and pause before submit",
    "Find official Schengen visa fees and processing times for 2026",
  ],
  portal: [
    "Verify my UK / Schengen / Australia visa status on the official portal",
    "Run a 40-country visual & portal audit for a Bangladesh passport holder",
    "Open the destination eVisa portal, pause at payment, and generate an A4 PDF report",
    "Check what documents are missing before my VFS / Embassy submission",
  ],
  visa: [
    "My UK visit visa was refused under Para V4.2(a)(c) — build my reapplication plan",
    "Analyse my US B1/B2 INA 214(b) refusal and give 10 embassy interview answers",
    "GCC / Serbia / Moldova work visa checklist (PCC, MOFA, BMET, medical)",
    "Draft an Australia Subclass 500 Genuine Student (GS) statement as A4 PDF",
  ],
  legal: [
    "Draft an Employer NOC & Approved Leave Letter for a Schengen visitor visa",
    "Create a Sponsorship & Financial Support Affidavit for a family visit",
    "Write a formal Visa Refusal Appeal Letter citing new material evidence",
    "Draft a mutual NDA or overseas employment service agreement",
  ],
  pdf: [
    "Generate an A4 Visa Cover Letter + Day-by-Day Travel Itinerary PDF",
    "Create a Schengen 90/180-Day Compliance Report A4 PDF",
    "Export a 40-Country Visa Verification Certificate as A4 PDF",
    "Produce a professional CV & Sponsorship Dossier PDF",
  ],
  base44: [
    "Build a client passport & eVisa tracker with expiry alerts",
    "Create a Schengen 90/180-day trip calculator widget",
    "Make a visa agency fee & receipt invoice generator",
    "Build a Kanban pipeline for visa document verification",
  ],
  default: [
    "How can VisaHOBe automate my eVisa application & A4 PDF dossier?",
    "Check 40-country visa rules for Australia, Serbia, Moldova, and Singapore",
    "Run a Schengen 90/180-day calculation and summarise remaining days",
    "Prepare a complete visitor visa checklist and cover letter as A4 PDF",
  ],
};
const SUGGEST_BN: Record<string, string[]> = {
  coarena: [
    "পাসপোর্ট MRZ যাচাই করে অস্ট্রেলিয়া বা সার্বিয়া ই-ভিসার চেকলিস্ট তৈরি করো",
    "৪০টি দেশের ডিরেক্টরি থেকে সিঙ্গাপুর, মালয়েশিয়া বা মলদোভা ই-ভিসা যাচাই করো",
    "শেনজেন ৯০/১৮০ দিনের হিসাব বের করে A4 PDF রিপোর্ট তৈরি করো",
    "UK বা US ভিসা রিফিউজ হয়েছে — কারণ বিশ্লেষণ ও পুনঃআবেদনের পরিকল্পনা দাও",
  ],
  browser: [
    "welcometoserbia.gov.rs খুলে ভিসার প্রয়োজনীয় কাগজপত্র ও ফি সারাংশ দাও",
    "Moldova eVisa (evisa.gov.md) এর অফিসিয়াল নিয়ম ও ফি খুঁজে দাও",
    "Browser Use V4 দিয়ে ভিসা পোর্টাল ওপেন করে পেমেন্টের আগে থামাও",
    "২০২৬ সালের অফিসিয়াল শেনজেন ভিসা ফি ও প্রসেসিং সময় খুঁজে দাও",
  ],
  portal: [
    "অফিসিয়াল পোর্টালে আমার UK / শেনজেন / অস্ট্রেলিয়া ভিসার স্ট্যাটাস চেক করো",
    "বাংলাদেশি পাসপোর্টের জন্য ৪০ দেশের ভিসা অডিট ও A4 PDF সার্টিফিকেট বানাও",
    "ভিসা পোর্টাল খুলে টার্মস ও পেমেন্টের আগে থামাও এবং রিপোর্ট তৈরি করো",
    "VFS বা দূতাবাসে জমা দেওয়ার আগে কী কী কাগজ বাকি আছে যাচাই করো",
  ],
  visa: [
    "আমার UK ভিজিট ভিসা V4.2(a)(c) কারণে রিজেক্ট হয়েছে — নতুন পরিকল্পনা দাও",
    "US B1/B2 214(b) রিফিউজাল বিশ্লেষণ ও ইন্টারভিউয়ের ১০টি সম্ভাব্য প্রশ্ন-উত্তর দাও",
    "GCC / সার্বিয়া / মলদোভা ওয়ার্ক ভিসার পূর্ণ চেকলিস্ট (PCC, MOFA, BMET)",
    "অস্ট্রেলিয়া স্টুডেন্ট ভিসার (GS) জন্য স্টেটমেন্ট অফ পারপাস A4 PDF বানাও",
  ],
  legal: [
    "ভিসার জন্য এমপ্লয়ার NOC ও ছুটির অনুমোদনপত্র তৈরি করো",
    "ভিজিট ভিসার জন্য স্পনসরশিপ ও অ্যাফিডেভিট অফ সাপোর্ট লেখো",
    "নতুন প্রমাণসহ ভিসা রিফিউজাল আপিল লেটার তৈরি করো",
    "বিদেশি নিয়োগ চুক্তি বা মিউচুয়াল NDA ড্রাফট করো",
  ],
  pdf: [
    "ভিসা কভার লেটার ও ভ্রমণ পরিকল্পনা A4 PDF আকারে তৈরি করো",
    "শেনজেন ৯০/১৮০ দিনের কমপ্লায়েন্স রিপোর্ট A4 PDF বানাও",
    "৪০ দেশের ভিসা ভেরিফিকেশন সার্টিফিকেট PDF এক্সপোর্ট করো",
    "প্রফেশনাল CV ও স্পনসরশিপ ডসিয়ার PDF তৈরি করো",
  ],
  base44: [
    "পাসপোর্ট ও ই-ভিসা ট্র্যাকার অ্যাপ বানাও",
    "শেনজেন ৯০/১৮০ দিনের ক্যালকুলেটর অ্যাপ তৈরি করো",
    "ভিসা এজেন্সির ফি ও রসিদ ইনভয়েস অ্যাপ বানাও",
    "ভিসা ডকুমেন্ট চেকলিস্ট কানবান বোর্ড তৈরি করো",
  ],
  default: [
    "VisaHOBe কীভাবে আমার ই-ভিসা ও A4 PDF ডকুমেন্ট অটোমেট করতে পারে?",
    "অস্ট্রেলিয়া, সার্বিয়া, মলদোভা ও সিঙ্গাপুরের ই-ভিসা নিয়ম দেখাও",
    "শেনজেন ৯০/১৮০ দিনের হিসাব বের করো",
    "ভিজিট ভিসার চেকলিস্ট ও কভার লেটার A4 PDF তৈরি করো",
  ],
};

export default function ChatView({ botId, onEdit, onOpenKeys }: { botId: string; onEdit: () => void; onOpenKeys: () => void }) {
  const bot = useStore((s) => s.bots.find((b) => b.id === botId));
  const thread = useStore((s) => s.threads[botId]) ?? [];
  const keys = useStore((s) => s.settings.keys);
  const lang = useStore((s) => s.settings.language);
  const updateBot = useStore((s) => s.updateBot);
  const clearThread = useStore((s) => s.clearThread);
  const liveId = useRuntime((s) => s.live[botId]);
  const rightOpen = useRuntime((s) => s.rightOpen);
  const setRT = useRuntime((s) => s.set);
  const showToast = useRuntime((s) => s.showToast);
  const [input, setInput] = useState("");
  const [files, setFiles] = useState<{ name: string; size: number; text: string }[]>([]);
  const [listening, setListening] = useState(false);
  const [preview, setPreview] = useState<string | null>(null);
  const [device, setDevice] = useState<"phone" | "tablet" | "desktop">("desktop");
  const [modelOpen, setModelOpen] = useState(false);
  const [customModel, setCustomModel] = useState("");
  const models = useRuntime((s) => s.models);
  const modelsLoading = useRuntime((s) => s.modelsLoading);
  const setRTModels = useRuntime((s) => s.set);
  const [pKey, setPKey] = useState(0);
  const scrollRef = useRef<HTMLDivElement>(null);
  const taRef = useRef<HTMLTextAreaElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const recRef = useRef<any>(null);
  const stick = useRef(true);

  useEffect(() => {
    (window as any).__activeBot = botId; updateBot(botId, { unread: 0 }); stick.current = true;
    return () => { if ((window as any).__activeBot === botId) (window as any).__activeBot = null; };
  }, [botId]);
  useEffect(() => { const el = scrollRef.current; if (el && stick.current) el.scrollTop = el.scrollHeight; }, [thread, botId]);
  useEffect(() => { const ta = taRef.current; if (ta) { ta.style.height = "auto"; ta.style.height = Math.min(ta.scrollHeight, 200) + "px"; } }, [input]);

  if (!bot) return null;
  const busy = !!liveId;
  const [serverKey, setServerKey] = useState(false);
  const [roarServerKey, setRoarServerKey] = useState(false);
  const [serverProviders, setServerProviders] = useState<Record<string, boolean>>({});
  const [roarModels, setRoarModels] = useState<string[]>([]);
  useEffect(() => {
    let on = true;
    hasServerCoarenaKey().then((r) => on && setServerKey(r));
    hasServerRoarKey().then((r) => on && setRoarServerKey(r));
    hasServerProviderKeys().then((list) => on && setServerProviders(Object.fromEntries(list.map((p) => [p, true]))));
    return () => { on = false; };
  }, []);
  const hasKey = bot.provider === "pollinations" || !!keys[bot.provider] || (bot.provider === "coarena" && serverKey) || (bot.provider === "roar" && roarServerKey) || !!serverProviders[bot.provider];
  const liveMsg = busy ? thread.find((m) => m.id === liveId) : null;
  const liveStep = liveMsg?.steps?.slice().reverse().find((s) => s.status === "running" || s.status === "approval");
  const liveLabel = liveStep ? liveStep.label : liveMsg?.content ? (lang === "bn" ? "উত্তর লিখছে…" : "Writing response…") : (lang === "bn" ? "ভাবছে…" : "Thinking…");

  const send = (text = input) => {
    const t = text.trim(); if ((!t && !files.length) || busy) return;
    setInput(""); const f = files; setFiles([]); stick.current = true;
    navigator.vibrate?.(10);
    runBot(botId, t || `Please review the attached file${f.length > 1 ? "s" : ""}.`, { attachments: f });
  };
  const retry = () => { const u = [...thread].reverse().find((m) => m.role === "user"); if (u) runBot(botId, u.content); };

  const onFiles = async (list: FileList | null) => {
    if (!list) return;
    const out: typeof files = [];
    for (const f of Array.from(list)) {
      if (f.size > 2_000_000) { showToast(`${f.name} is too large (2MB max)`); continue; }
      if (!/^text\/|json|csv|xml|markdown|javascript|typescript/.test(f.type) && !/\.(txt|md|csv|json|ts|tsx|js|html|css|py|xml|yml|yaml)$/i.test(f.name)) { showToast("Text-based files only (txt, md, csv, json, code)"); continue; }
      out.push({ name: f.name, size: f.size, text: await f.text() });
    }
    setFiles((p) => [...p, ...out]);
  };

  const toggleMic = () => {
    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SR) { showToast("Voice input isn't supported in this browser"); return; }
    if (listening) { recRef.current?.stop(); return; }
    const r = new SR(); r.lang = lang === "bn" ? "bn-BD" : navigator.language || "en-US"; r.interimResults = true; r.continuous = false;
    const base = input;
    r.onresult = (e: any) => { const t = Array.from(e.results).map((x: any) => x[0].transcript).join(""); setInput((base ? base + " " : "") + t); };
    r.onend = () => setListening(false); r.onerror = () => setListening(false);
    recRef.current = r; r.start(); setListening(true);
  };

  const S = lang === "bn" ? SUGGEST_BN : SUGGEST_EN;
  const sugg = S[bot.id] ?? S[bot.knowledge ?? ""] ?? S.default;
  const lastMsg = thread[thread.length - 1];
  const followUps = lastMsg && lastMsg.role === "assistant" && !busy && !lastMsg.error && lastMsg.content
    ? (() => {
        const t = lastMsg.content.toLowerCase();
        const out: string[] = [];
        if (/checklist|document|কাগজ/.test(t)) out.push(lang === "bn" ? "এই চেকলিস্টটি A4 PDF বানাও" : "Export this checklist as A4 PDF");
        if (/refus|reject|214\(b\)|v4\.2|রিজেক্ট|রিফিউজ/.test(t)) out.push(lang === "bn" ? "পুনঃআবেদনের কভার লেটার লিখে দাও" : "Draft the refusal reapplication cover letter");
        if (/schengen|90|180|শেনজেন/.test(t)) out.push(lang === "bn" ? "শেনজেন ৯০/১৮০ দিনের হিসাব যাচাই করো" : "Calculate my Schengen 90/180-day balance");
        if (/portal|verify|evisa|ভিসা/.test(t)) out.push(lang === "bn" ? "৪০ দেশের পোর্টাল স্ট্যাটাস যাচাই করো" : "Run 40-country portal verification");
        if (/interview|ইন্টারভিউ/.test(t)) out.push(lang === "bn" ? "মডেল উত্তরগুলো দাও" : "Give me model answers for these questions");
        if (!out.length) out.push(lang === "bn" ? "৫টি পয়েন্টে সারাংশ ও A4 PDF দাও" : "Summarise in 5 bullets & prepare A4 PDF", lang === "bn" ? "পরবর্তী ধাপ কী হবে?" : "What is the next step in eVisa Studio?");
        return out.slice(0, 3);
      })()
    : [];
  const deviceW = { phone: 390, tablet: 820, desktop: "100%" }[device];

  return (
    <div className="relative flex h-full min-w-0 flex-1 flex-col">
      {/* Header */}
      <header className="lg-bar pt-safe z-10 shrink-0">
        <div className="flex h-[60px] items-center gap-2 px-3 md:px-5">
          <MenuButton />
          <button onClick={onEdit} className="press flex min-w-0 items-center gap-2.5 rounded-xl px-1 py-1 text-left">
            <BotAvatar shape={bot.shape} color={bot.color} status={busy ? "working" : bot.status} size={34} ring={false} />
            <div className="min-w-0">
              <div className="truncate text-[16px] font-semibold leading-tight">{bot.name}</div>
              <div className="flex items-center gap-1.5 text-[12px] text-label2"><StatusDot status={busy ? "working" : bot.status} /><span className="truncate">{busy ? liveLabel : bot.title}</span></div>
            </div>
          </button>
          <div className="flex-1" />
          <button onClick={() => setModelOpen(true)} className="press lg-pill hidden h-8 items-center gap-1.5 rounded-full px-3 text-[12.5px] font-medium lg:flex">
            <span className="h-1.5 w-1.5 rounded-full" style={{ background: hasKey ? "#34c759" : "#ff9500" }} />{bot.agentId ? "Mistral Agent" : prettyModel(bot.model)}<ChevronDown size={12} />
          </button>
          <button onClick={() => { if (confirm(`Clear chat with ${bot.name}?`)) clearThread(botId); }} title="Clear chat" className="press flex h-9 w-9 items-center justify-center rounded-full text-label2 hover:bg-fill"><Trash2 size={17} /></button>
          <button onClick={onEdit} title="Agent settings" className="press flex h-9 w-9 items-center justify-center rounded-full text-label2 hover:bg-fill"><SlidersHorizontal size={17} /></button>
          <button onClick={() => window.dispatchEvent(new CustomEvent("coarena:navigate", { detail: "workbench" }))} title="Open Full-Screen Agent Workbench" className="press lg-pill hidden h-9 items-center gap-1.5 rounded-full px-3 text-[12.5px] font-semibold text-label sm:flex"><span className={cn("h-2 w-2 rounded-full", typeof navigator !== "undefined" && !navigator.onLine ? "bg-[#ff9f0a]" : "bg-[#34c759]")} /><span>{typeof navigator !== "undefined" && !navigator.onLine ? "Offline" : "Ready"}</span></button>
          <button onClick={() => setRT({ rightOpen: !rightOpen, rightTab: "computer" })} title="Computer"
            className={cn("press relative flex h-9 items-center gap-1.5 rounded-full px-3 text-[13px] font-semibold transition-all", rightOpen ? "bg-[#007aff] text-white shadow-[0_6px_18px_rgba(0,122,255,.35)]" : "lg-pill text-label")}>
            <Monitor size={16} /><span className="hidden sm:inline">Computer</span>
            {busy && <span className="absolute -top-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-[var(--surface)] bg-[#34c759]" />}
          </button>
        </div>
      </header>

      {/* Thread */}
      <div ref={scrollRef} onScroll={(e) => { const el = e.currentTarget; stick.current = el.scrollHeight - el.scrollTop - el.clientHeight < 80; }} className="min-h-0 flex-1 overflow-y-auto">
        <div className="mx-auto w-full max-w-[800px] px-4 pt-6 pb-4 md:px-8">
          {thread.length === 0 ? (
            <div className="fade-up flex min-h-[55vh] flex-col items-center justify-center text-center">
              <div className="relative"><div className="absolute inset-0 scale-150 rounded-full blur-2xl" style={{ background: bot.color, opacity: 0.25 }} /><BotAvatar shape={bot.shape} color={bot.color} status={bot.status} size={92} /></div>
              <div className="mt-5 text-[28px] font-bold tracking-tight">{bot.name}</div>
              <div className="mt-1 max-w-sm text-[15px] text-label2">{bot.title} · {PROVIDERS[bot.provider].label}{bot.agentId ? " Agent" : ""}</div>
              {!bot.agentId && <div className="mt-0.5 text-[12.5px] text-label3">{bot.model}</div>}
              {!hasKey && <button onClick={onOpenKeys} className="press mt-4 rounded-full bg-[#ff9500]/15 px-4 py-2 text-[14px] font-semibold text-[#ff9500]">Add {PROVIDERS[bot.provider].label} API key to start →</button>}
              <div className="mt-8 grid w-full max-w-[640px] grid-cols-1 gap-2.5 sm:grid-cols-2">
                {sugg.map((s, i) => (
                  <button key={s} onClick={() => send(s)} style={{ animationDelay: `${i * 60}ms` }} className="fade-up press lg-pill flex items-start gap-2 rounded-[18px] px-4 py-3 text-left text-[14.5px] leading-snug hover:-translate-y-0.5">
                    <Sparkles size={15} className="mt-0.5 shrink-0 text-[#007aff]" />{s}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="space-y-6">
              {thread.map((m) => <MessageItem key={m.id} m={m} bot={bot} live={liveId === m.id} onPreview={setPreview} onOpenKeys={onOpenKeys} onRetry={retry} onToast={showToast} />)}
              {followUps.length > 0 && (
                <div className="fade-up flex flex-wrap gap-2 pl-1">
                  {followUps.map((f) => (
                    <button key={f} onClick={() => send(f)} className="press lg-pill flex items-center gap-1.5 rounded-full px-3.5 py-2 text-[13.5px] font-medium hover:-translate-y-0.5">
                      <Sparkles size={13} className="text-[#007aff]" />{f}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Fixed composer */}
      <div className="pb-safe relative z-10 shrink-0 px-3 pt-1 md:px-8">
        <div className="mx-auto w-full max-w-[800px]">
          {busy && (
            <button onClick={() => setRT({ rightOpen: true, rightTab: "activity" })} className="pop press lg-pill mx-auto mb-2 flex max-w-full items-center gap-2 rounded-full py-1.5 pr-3.5 pl-2 text-[13px]">
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#007aff] text-white"><Loader2 size={13} className="animate-spin" /></span>
              <span className="shimmer-text truncate font-semibold">{liveLabel}</span>
              <span className="shrink-0 text-label2">· {liveMsg?.steps?.length ?? 0} steps</span>
              <PanelRight size={14} className="shrink-0 text-[#007aff]" />
            </button>
          )}
          {files.length > 0 && (
            <div className="mb-2 flex flex-wrap gap-1.5">
              {files.map((f, i) => (
                <span key={i} className="pop lg-pill flex items-center gap-1.5 rounded-full py-1 pr-1 pl-3 text-[13px]">
                  <Paperclip size={12} className="text-[#007aff]" />{f.name}
                  <button onClick={() => setFiles(files.filter((_, j) => j !== i))} className="flex h-5 w-5 items-center justify-center rounded-full bg-fill2"><X size={11} /></button>
                </span>
              ))}
            </div>
          )}
          <div className={cn("lg-card rounded-[26px] px-2 pt-2 pb-2 transition-shadow", listening && "ring-2 ring-[#ff3b30]/60")}>
            <textarea
              ref={taRef} rows={1} value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey && !(e.nativeEvent as any).isComposing && window.innerWidth >= 768) { e.preventDefault(); send(); } }}
              placeholder={listening ? (lang === "bn" ? "শুনছি…" : "Listening…") : lang === "bn" ? `${bot.name} কে বার্তা লিখুন` : `Message ${bot.name}`}
              className="block max-h-[200px] w-full resize-none bg-transparent px-3 py-1.5 text-[16px] leading-6 outline-none placeholder:text-label3"
            />
            <div className="mt-1 flex items-center gap-1">
              <button onClick={() => fileRef.current?.click()} title="Attach" className="press flex h-9 w-9 items-center justify-center rounded-full text-label2 hover:bg-fill"><Paperclip size={18} /></button>
              <input ref={fileRef} type="file" multiple hidden onChange={(e) => { onFiles(e.target.files); e.target.value = ""; }} />
              <button onClick={() => setModelOpen(true)} className="press flex h-8 min-w-0 items-center gap-1.5 rounded-full bg-fill px-2.5 text-[12.5px] font-medium text-label">
                <span className="h-1.5 w-1.5 shrink-0 rounded-full" style={{ background: hasKey ? "#34c759" : "#ff9500" }} />
                <span className="truncate">{bot.provider === "coarena" ? "VisaHOBe" : PROVIDERS[bot.provider].label.replace(" · xAI", "")} · {bot.agentId ? "Agent" : prettyModel(bot.model)}</span><ChevronDown size={12} className="shrink-0" />
              </button>
              <div className="flex-1" />
              <button onClick={toggleMic} title="Voice" className={cn("press flex h-9 w-9 items-center justify-center rounded-full", listening ? "bg-[#ff3b30] text-white" : "text-label2 hover:bg-fill")}><Mic size={18} /></button>
              {busy ? (
                <button onClick={() => stopBot(botId)} className="press flex h-9 w-9 items-center justify-center rounded-full bg-label text-[var(--surface)]"><Square size={12} fill="currentColor" /></button>
              ) : (
                <button onClick={() => send()} disabled={!input.trim() && !files.length} className="press flex h-9 w-9 items-center justify-center rounded-full bg-[#007aff] text-white shadow-[0_4px_14px_rgba(0,122,255,.4)] transition-all disabled:bg-fill2 disabled:text-label3 disabled:shadow-none"><ArrowUp size={19} strokeWidth={2.6} /></button>
              )}
            </div>
          </div>
          <div className="mt-1.5 pb-0.5 text-center text-[11px] text-label3">VisaHOBe · {bot.name} {lang === "bn" ? "বাংলায় উত্তর দেবে" : "may make mistakes — verify important info"}</div>
        </div>
      </div>

      {/* Model switcher */}
      <Sheet open={modelOpen} onClose={() => setModelOpen(false)} title="Model">
        <div className="p-4">
          {((["coarena", "local", "roar"] as Provider[]).filter((p) => p !== "roar" || !!keys.roar || roarServerKey)).map((p) => {
            const list = p === "coarena" ? (models.length ? models : PROVIDERS[p].models) : p === "roar" ? (roarModels.length ? roarModels : PROVIDERS[p].models) : PROVIDERS[p].models;
            return (
              <div key={p} className="mb-4">
                <div className="mb-1.5 flex items-center gap-2 px-2 text-[13px] uppercase text-label2">
                  {p === "coarena" ? "VisaHOBe AI" : p === "local" ? "VisaHOBe Device · on-device" : PROVIDERS[p].label}
                  {p === "coarena" && <span className="rounded-full bg-[#0a84ff]/12 px-1.5 py-px text-[10px] font-bold normal-case tracking-wide text-[#0a84ff]">DEFAULT</span>}
                  {p === "pollinations" && <span className="normal-case text-[#34c759]">· no key needed</span>}
                  {p === "roar" && !keys[p] && !roarServerKey && <span className="normal-case text-[#ff9500]">· no key</span>}
                  {p !== "coarena" && p !== "roar" && !keys[p] && serverProviders[p] && <span className="normal-case text-[#34c759]">· workspace key</span>}
                  {p === "coarena" && !keys[p] && serverKey && <span className="normal-case text-[#34c759]">· workspace key</span>}
                  {p === "roar" && !keys[p] && roarServerKey && <span className="normal-case text-[#34c759]">· workspace key</span>}
                  {p === "roar" && (
                    <button onClick={async () => { const m = await listRoarModels(keys.roar); setRoarModels(m); showToast(`${m.length} Roar AI models loaded`); }}
                      className="ml-auto flex items-center gap-1 normal-case text-[#ff6b35]">
                      <RefreshCw size={12} />Refresh
                    </button>
                  )}
                  {p === "coarena" && (
                    <button onClick={async () => { setRTModels({ modelsLoading: true }); const m = await listCoarenaModels(keys.coarena); setRTModels({ models: m, modelsLoading: false }); showToast(m.length > 1 ? `${m.length} models loaded` : "Using the built-in model list"); }}
                      className="ml-auto flex items-center gap-1 normal-case text-[#007aff] disabled:opacity-40" disabled={modelsLoading}>
                      <RefreshCw size={12} className={modelsLoading ? "animate-spin" : ""} />{modelsLoading ? "Loading" : "Refresh"}
                    </button>
                  )}
                </div>
                <div className="overflow-hidden rounded-[14px] bg-surface">
                  {list.map((m) => (
                    <button key={m} onClick={() => { updateBot(botId, { provider: p, model: m }); setModelOpen(false); }} className="flex w-full items-center justify-between gap-3 px-4 py-2.5 text-left text-[15px] shadow-[inset_0_-0.5px_0_var(--sep)] last:shadow-none active:bg-fill">
                      <span className="truncate">{p === "local" ? DEVICE_LABEL[m] ?? "VisaHOBe Device" : prettyModel(m)}</span>
                      {bot.provider === p && bot.model === m && <span className="shrink-0 text-[#007aff]">✓</span>}
                    </button>
                  ))}
                </div>
                {p === "coarena" && (
                  <form onSubmit={(e) => { e.preventDefault(); if (customModel.trim()) { updateBot(botId, { provider: "coarena", model: customModel.trim() }); setCustomModel(""); setModelOpen(false); } }}
                    className="mt-2 flex items-center gap-2 rounded-[12px] bg-fill px-3">
                    <span className="shrink-0 text-[12px] text-label2">Custom</span>
                    <input value={customModel} onChange={(e) => setCustomModel(e.target.value)} placeholder="model id from /v1/models" className="h-10 w-full bg-transparent text-[14px] outline-none placeholder:text-label3" />
                    <button className="shrink-0 text-[13px] font-semibold text-[#007aff]">Use</button>
                  </form>
                )}
              </div>
            );
          })}
        </div>
      </Sheet>

      {/* App preview */}
      <Sheet open={!!preview} onClose={() => setPreview(null)} title="App preview" size="full"
        right={<button onClick={() => { const b = new Blob([preview ?? ""], { type: "text/html" }); const a = document.createElement("a"); a.href = URL.createObjectURL(b); a.download = "app.html"; a.click(); }} className="press flex h-8 w-8 items-center justify-center rounded-full text-[#007aff]"><Download size={18} /></button>}>
        <div className="flex h-full flex-col">
          <div className="flex items-center justify-center gap-2 px-4 pb-3">
            {([["phone", Smartphone], ["tablet", Tablet], ["desktop", Monitor]] as const).map(([d, I]) => (
              <button key={d} onClick={() => setDevice(d)} className={cn("press flex h-8 w-10 items-center justify-center rounded-lg", device === d ? "bg-surface text-[#007aff] shadow-sm" : "text-label2")}><I size={16} /></button>
            ))}
            <button onClick={() => setPKey((k) => k + 1)} className="press flex h-8 w-10 items-center justify-center rounded-lg text-label2"><RefreshCw size={15} /></button>
          </div>
          <div className="flex min-h-[60vh] flex-1 justify-center overflow-auto bg-fill p-3">
            <iframe key={pKey} title="preview" srcDoc={preview ?? ""} sandbox="allow-scripts allow-forms allow-modals allow-popups allow-same-origin" className="h-full min-h-[60vh] rounded-xl bg-white shadow-xl transition-all duration-300" style={{ width: deviceW, maxWidth: "100%" }} />
          </div>
        </div>
      </Sheet>
    </div>
  );
}
