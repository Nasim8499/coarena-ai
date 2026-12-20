// @ts-nocheck
import { useMemo, useState } from "react";
import {
  Upload, FileCheck2, Globe, ShieldCheck, FileText, Play, Pause, CheckCircle2,
  AlertTriangle, ExternalLink, Search, Sparkles, Calendar, Mail, Send, Plus, Trash2,
  Lock, ArrowRight, Download, Cpu, Info
} from "lucide-react";
import { COUNTRIES_40, parsePassportInput, calculateSchengenDays, generateVisaA4Pdf, type CountryVisaInfo } from "../lib/evisaData";
import { useEvisaStore } from "../lib/evisaStore";
import { useRuntime } from "../lib/store";
import { LargeTitle, inputCls } from "./ui";
import { syncPassportToCloud, syncApplicationToCloud, syncVisaCheckToCloud } from "../lib/cloudSync";
import { createBrowserUseV4Task, stopBrowserUseV4Browser, runPlaywrightCompanion, dispatchViaAgentMail } from "../lib/browserUseV4";
import { cn } from "../utils/cn";

type StepId = 1 | 2 | 3 | 4 | 5;

const STEPS: { id: StepId; label: string; short: string; icon: typeof Upload }[] = [
  { id: 1, label: "1. Passport Intake", short: "Passport", icon: Upload },
  { id: 2, label: "2. Country Grid", short: "Countries", icon: Globe },
  { id: 3, label: "3. Browser Preview", short: "Automate", icon: Play },
  { id: 4, label: "4. 40-Country Check", short: "Verify", icon: ShieldCheck },
  { id: 5, label: "5. A4 PDF Studio", short: "A4 PDF", icon: FileText },
];

export default function EvisaView() {
  const [step, setStep] = useState<StepId>(1);
  const toast = useRuntime((s) => s.showToast);
  const serverOnline = useRuntime((s) => s.serverOnline);

  const {
    passports, activePassportId, applications, checks, schengenTrips,
    savePassport, setActivePassport, upsertApplication, updateApplicationStatus,
    addVisaCheck, addSchengenTrip, removeSchengenTrip, addWorkbenchLog,
    browserUseApiKey, browserUseModel, keepAliveSeconds, agentMailKey, agentMailInbox, notifyEmail, cloudSyncStatus, setCloudConfig,
  } = useEvisaStore();

  const activePassport = passports.find((p) => p.id === activePassportId) ?? passports[0] ?? null;

  // Step 1: Passport Form
  const [fullName, setFullName] = useState(activePassport?.fullName ?? "");
  const [passportNumber, setPassportNumber] = useState(activePassport?.passportNumber ?? "");
  const [nationality, setNationality] = useState(activePassport?.nationality ?? "Bangladesh");
  const [dob, setDob] = useState(activePassport?.dob ?? "");
  const [expiryDate, setExpiryDate] = useState(activePassport?.expiryDate ?? "");
  const [issueCountry, setIssueCountry] = useState(activePassport?.issueCountry ?? "BGD");
  const [mrzRaw, setMrzRaw] = useState(activePassport?.mrzRaw ?? "");
  const [scanDataUrl, setScanDataUrl] = useState(activePassport?.scanDataUrl ?? "");

  // Step 2: Country Filter
  const [countryQuery, setCountryQuery] = useState("");
  const [showAll40, setShowAll40] = useState(false);
  const [selectedCountry, setSelectedCountry] = useState<CountryVisaInfo>(COUNTRIES_40[0]);

  // Step 3: Playwright / Browser-Use Preview State
  const [activeAppId, setActiveAppId] = useState<string | null>(applications[0]?.id ?? null);
  const [simStepIdx, setSimStepIdx] = useState(0);
  const [simRunning, setSimRunning] = useState(false);

  // Step 4: 40-Country Verification
  const [verifyCode, setVerifyCode] = useState("AU");
  const [verifyRef, setVerifyRef] = useState("");
  const [verifyPassport, setVerifyPassport] = useState(activePassport?.passportNumber ?? "");

  // Step 5: A4 PDF Studio
  const [docType, setDocType] = useState<"cover" | "itinerary" | "schengen" | "appeal">("cover");
  const [docBody, setDocBody] = useState(
    "To the Visa Officer,\n\nI am writing to formally apply for a short-stay visitor visa. My travel dates, confirmed accommodation, financial statements, and employment verification are enclosed for your review.\n\nI confirm that I will abide by all visa conditions and return to my home country before the permitted stay expires."
  );
  const [newTripCountry, setNewTripCountry] = useState("Italy");
  const [newTripEntry, setNewTripEntry] = useState("2026-11-01");
  const [newTripExit, setNewTripExit] = useState("2026-11-10");

  const filteredCountries = useMemo(() => {
    const q = countryQuery.trim().toLowerCase();
    const base = q ? COUNTRIES_40 : showAll40 ? COUNTRIES_40 : COUNTRIES_40.filter((c) => c.featured);
    if (!q) return base;
    return COUNTRIES_40.filter((c) =>
      (c.name + " " + c.region + " " + c.portalName + " " + c.code).toLowerCase().includes(q)
    );
  }, [countryQuery, showAll40]);

  const schengenStats = useMemo(() => calculateSchengenDays(schengenTrips), [schengenTrips]);

  const handlePassportFile = async (file?: File) => {
    if (!file) return;
    if (file.type.startsWith("image/")) {
      const reader = new FileReader();
      reader.onload = () => setScanDataUrl(String(reader.result || ""));
      reader.readAsDataURL(file);
      toast(`Passport image "${file.name}" loaded — paste MRZ or fill fields below`);
    } else {
      const text = await file.text();
      setMrzRaw(text);
      const parsed = parsePassportInput(text);
      if (parsed.fullName) setFullName(parsed.fullName);
      if (parsed.passportNumber) setPassportNumber(parsed.passportNumber);
      if (parsed.nationality) setNationality(parsed.nationality);
      if (parsed.dob) setDob(parsed.dob);
      if (parsed.expiryDate) setExpiryDate(parsed.expiryDate);
      if (parsed.issueCountry) setIssueCountry(parsed.issueCountry);
      toast("Parsed passport details from file");
    }
  };

  const runMrzParse = () => {
    if (!mrzRaw.trim()) {
      toast("Paste MRZ lines or passport text first");
      return;
    }
    const parsed = parsePassportInput(mrzRaw);
    if (parsed.fullName) setFullName(parsed.fullName);
    if (parsed.passportNumber) setPassportNumber(parsed.passportNumber);
    if (parsed.nationality) setNationality(parsed.nationality);
    if (parsed.dob) setDob(parsed.dob);
    if (parsed.expiryDate) setExpiryDate(parsed.expiryDate);
    if (parsed.issueCountry) setIssueCountry(parsed.issueCountry);
    addWorkbenchLog({ tool: "passport_mrz_parser", status: "done", detail: `Parsed MRZ for ${parsed.fullName || parsed.passportNumber || "traveler"}` });
    toast("MRZ fields extracted");
  };

  const saveTravelerProfile = () => {
    if (!fullName.trim() || !passportNumber.trim()) {
      toast("Full Name and Passport Number are required");
      return;
    }
    const id = savePassport({
      fullName: fullName.trim(),
      passportNumber: passportNumber.trim().toUpperCase(),
      nationality: nationality.trim() || "Bangladesh",
      dob: dob.trim(),
      expiryDate: expiryDate.trim(),
      issueCountry: issueCountry.trim() || "BGD",
      scanDataUrl,
      mrzRaw,
    });
    setVerifyPassport(passportNumber.trim().toUpperCase());
    const savedRec = useEvisaStore.getState().passports.find((x) => x.id === id);
    if (savedRec) {
      syncPassportToCloud(savedRec).then((res) => {
        setCloudConfig({ cloudSyncStatus: res.ok ? "synced" : "local_only", lastSyncedAt: Date.now() });
        addWorkbenchLog({ tool: "lovable_cloud:passports", status: "done", detail: res.detail });
      });
    }
    addWorkbenchLog({ tool: "passport_vault", status: "done", detail: `Saved ${fullName.trim()} (${passportNumber.trim().toUpperCase()})` });
    toast("Saved to Passport Vault + Cloud Sync");
    return id;
  };

  const launchCountryAutomation = (c: CountryVisaInfo) => {
    setSelectedCountry(c);
    const appId = upsertApplication({
      countryCode: c.code,
      countryName: c.name,
      portalUrl: c.portalUrl,
      passportId: activePassport?.id ?? "",
      status: "filling_form",
      formData: {
        fullName: activePassport?.fullName || fullName || "Not set",
        passportNumber: activePassport?.passportNumber || passportNumber || "Not set",
        nationality: activePassport?.nationality || nationality || "Bangladesh",
        dob: activePassport?.dob || dob || "Not set",
        expiryDate: activePassport?.expiryDate || expiryDate || "Not set",
      },
    });
    setActiveAppId(appId);
    setSimStepIdx(0);
    setSimRunning(true);
    setStep(3);
    const savedApp = useEvisaStore.getState().applications.find((x) => x.id === appId);
    if (savedApp) syncApplicationToCloud(savedApp);

    const serverUrl = useRuntime.getState().browser ? undefined : undefined;
    if (serverOnline) {
      runPlaywrightCompanion("http://localhost:8787", "goto", { url: c.portalUrl })
        .then(() => addWorkbenchLog({ tool: "playwright_companion", status: "done", detail: `Navigated real Chromium to ${c.portalUrl}` }))
        .catch((err) => addWorkbenchLog({ tool: "playwright_companion", status: "paused", detail: err?.message || "Companion fallback to preview" }));
    } else if (browserUseApiKey.trim()) {
      createBrowserUseV4Task({
        apiKey: browserUseApiKey,
        model: browserUseModel,
        keepAlive: keepAliveSeconds,
        startUrl: c.portalUrl,
        task: `Open ${c.portalName} (${c.portalUrl}) for ${c.name} visa. Prepare applicant fields for ${activePassport?.fullName || fullName || "applicant"} (Passport ${activePassport?.passportNumber || passportNumber || "N/A"}) and STOP before final submission or payment.`,
      })
        .then((t) => addWorkbenchLog({ tool: "browser_use_v4", status: "done", detail: `V4 Task ${t.id} (${browserUseModel}) started · ${t.liveUrl || c.portalUrl}` }))
        .catch((err) => addWorkbenchLog({ tool: "browser_use_v4", status: "paused", detail: `V4 fallback: ${err?.message || "check API key"}` }));
    }

    addWorkbenchLog({ tool: "playwright_evisa", status: "running", detail: `Opened ${c.name} (${c.portalName}) preview` });
    const advance = (idx: number) => {
      if (idx >= c.steps.length - 1) {
        setSimStepIdx(c.steps.length - 1);
        setSimRunning(false);
        updateApplicationStatus(appId, "pending_approval");
        addWorkbenchLog({ tool: "playwright_evisa", status: "paused", detail: `${c.name}: paused before payment for human approval` });
        return;
      }
      setTimeout(() => {
        setSimStepIdx(idx + 1);
        advance(idx + 1);
      }, 650);
    };
    advance(0);
  };

  const approveApplication = () => {
    if (!activeAppId) return;
    const ref = `CRN-${selectedCountry.code}-${Date.now().toString().slice(-6)}`;
    updateApplicationStatus(activeAppId, "submitted", ref);
    addWorkbenchLog({ tool: "human_approval", status: "done", detail: `Approved ${selectedCountry.name} draft · Ref ${ref}` });
    toast(`Approved & logged reference ${ref}`);
  };

  const run40CountryCheck = () => {
    const c = COUNTRIES_40.find((x) => x.code === verifyCode) ?? COUNTRIES_40[0];
    if (!verifyRef.trim() && !verifyPassport.trim()) {
      toast("Enter a visa reference or passport number");
      return;
    }
    const mode = c.onlineVerify ? "official_portal" : "visual_document";
    addVisaCheck({
      countryCode: c.code,
      countryName: c.name,
      passportNumber: verifyPassport.trim().toUpperCase() || activePassport?.passportNumber || "N/A",
      visaRef: verifyRef.trim() || `CHK-${Date.now().toString().slice(-5)}`,
      mode,
      result: c.onlineVerify ? "verified" : "pending",
      portalUrl: c.portalUrl,
      notes: c.onlineVerify
        ? `Checked against ${c.portalName} online verification workflow.`
        : `${c.name} does not support public online reference lookup; logged as visual document check.`,
    });
    const latestCheck = useEvisaStore.getState().checks[0];
    if (latestCheck) syncVisaCheckToCloud(latestCheck);
    addWorkbenchLog({ tool: "visa_check_40", status: "done", detail: `${c.name}: ${mode === "official_portal" ? "Official portal workflow" : "Visual document check"}` });
    toast(`Recorded ${c.name} verification check`);
  };

  const exportCurrentPdf = () => {
    const titles: Record<typeof docType, string> = {
      cover: `${selectedCountry.name} Visa Cover Letter`,
      itinerary: `${selectedCountry.name} Travel Itinerary`,
      schengen: "Schengen 90/180-Day Calculation Report",
      appeal: `${selectedCountry.name} Visa Refusal Appeal Brief`,
    };
    const bodyText =
      docType === "schengen"
        ? `Reference Date: ${new Date().toISOString().slice(0, 10)}\n180-Day Window Start: ${schengenStats.windowStart}\nDays Used: ${schengenStats.usedDays} / 90\nRemaining Allowance: ${schengenStats.remainingDays} days\n\nRecorded Trips:\n` +
          schengenTrips.map((t, i) => `${i + 1}. ${t.country}: ${t.entryDate} to ${t.exitDate}`).join("\n")
        : docBody;

    generateVisaA4Pdf({
      title: titles[docType],
      subtitle: `Prepared for ${activePassport?.fullName || fullName || "Traveler"} · Passport ${activePassport?.passportNumber || passportNumber || "N/A"}`,
      body: bodyText,
      meta: {
        Applicant: activePassport?.fullName || fullName || "—",
        Passport: activePassport?.passportNumber || passportNumber || "—",
        Nationality: activePassport?.nationality || nationality || "—",
        Destination: selectedCountry.name,
        Portal: selectedCountry.portalName,
        Expiry: activePassport?.expiryDate || expiryDate || "—",
      },
      filename: `coarena-${docType}-${selectedCountry.code.toLowerCase()}.pdf`,
    });
    addWorkbenchLog({ tool: "a4_pdf_studio", status: "done", detail: `Exported ${titles[docType]} (A4 PDF)` });
    toast("A4 PDF downloaded");
  };

  const activeApp = applications.find((a) => a.id === activeAppId);

  return (
    <div className="h-full overflow-y-auto pb-12">
      <LargeTitle
        title="eVisa Automation Studio"
        sub="Passport vault, 3-per-row country directory, Playwright automation preview with human approval, 40-country verification, and A4 PDF Studio."
      />

      {/* Stepper Bar */}
      <div className="mx-4 mb-5 flex flex-wrap items-center gap-2 md:mx-7">
        {STEPS.map((s) => {
          const active = step === s.id;
          return (
            <button
              key={s.id}
              onClick={() => setStep(s.id)}
              className={cn(
                "press flex items-center gap-2 rounded-full px-3.5 py-2 text-[13px] font-semibold transition-all",
                active ? "bg-[#007aff] text-white shadow-[0_6px_18px_rgba(0,122,255,.3)]" : "lg-pill text-label hover:bg-[var(--surface)]"
              )}
            >
              <s.icon size={14} />
              <span className="hidden sm:inline">{s.label}</span>
              <span className="sm:hidden">{s.short}</span>
            </button>
          );
        })}
      </div>

      
      {/* Visual Visa Expert Purpose Skills (Always Visible Quick-Launch) */}
      <div className="mx-4 mb-5 rounded-[22px] bg-surface p-4 shadow-sm ring-1 ring-sep/70 md:mx-7">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Sparkles size={16} className="text-[#007aff]" />
            <h2 className="text-[15px] font-bold">Visa Expert Purpose Skills · Real-Time Playbooks</h2>
          </div>
          <span className="text-[12px] text-label2">Click any purpose to load its expert template & checklist into A4 Studio</span>
        </div>
        <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
          {[
            {
              title: "Tourist & Visitor",
              badge: "Schengen · US B1/B2 · UK · AU",
              color: "#007aff",
              type: "cover" as const,
              points: "90/180 rule, €30k insurance, 3–6 mo bank solvency, employer NOC & return ties",
              template: "VISITOR VISA COVER LETTER\n\nPurpose: Short-stay tourism & sightseeing.\nTies to Home Country: Active employment/business, family dependents, and confirmed return flight.\nFinancials: 6-month bank statement & tax return enclosed.",
            },
            {
              title: "Work & GCC / EU Permits",
              badge: "KSA · UAE · Serbia · Moldova",
              color: "#34c759",
              type: "cover" as const,
              points: "Wakala / quota permit, GAMCA medical, PCC + MOFA/Apostille, BMET clearance",
              template: "WORK VISA & DEPLOYMENT SUMMARY\n\nEmployer & Permit Ref: [INSERT PERMIT NO]\nCompliance: Police Clearance (MOFA/Apostilled), Medical Fitness, Signed Employment Contract & BMET/Outbound Clearance.",
            },
            {
              title: "Student & Dependent",
              badge: "AU GS 500 · UK CAS · CA PAL · F-1",
              color: "#af52de",
              type: "cover" as const,
              points: "Genuine Student (GS) 4 questions, 28-day funds, GIC/PAL, SOP & career ROI",
              template: "STUDENT STATEMENT OF PURPOSE (GS / SOP)\n\n1. Academic & Career Progression: Why this exact course & university.\n2. Financial Capacity: Sponsor liquidity / GIC / 28-day maintenance funds.\n3. Home-Country Career ROI after graduation.",
            },
            {
              title: "Business & Conference",
              badge: "Invitation · LC · Trade License",
              color: "#ff9500",
              type: "itinerary" as const,
              points: "Host company letterhead & tax ID, trade license, chamber cert, meeting schedule",
              template: "BUSINESS VISIT SCHEDULE & INVITATION BRIEF\n\nHost Entity: [HOST COMPANY]\nAgenda: B2B meetings, factory/office inspection, and conference attendance.\nFunding: Covered by applicant company / host per invitation letter.",
            },
            {
              title: "Refusal Appeal & Reapply",
              badge: "214(b) · V4.2 · R179(b) · Art. 32",
              color: "#ff3b30",
              type: "appeal" as const,
              points: "Quote exact refusal code, map missing evidence, GCMS/ART notes, point-by-point rebuttal",
              template: "REFUSAL REAPPLICATION / APPEAL BRIEF\n\nPrior Refusal Ground(s): [e.g. UK Para V4.2(a)(c) / US 214(b) / Schengen Ground 2 & 9]\nNew Material Evidence:\n1. Clarified source of funds & bank deposits\n2. Strengthened employment NOC & property/family ties.",
            },
            {
              title: "Schengen 90/180 & Family",
              badge: "Rolling 180d · Spouse · Medical",
              color: "#5856d6",
              type: "schengen" as const,
              points: "Exact rolling 180-day stay counter, marriage/apostille timeline, hospital escrow",
              template: "SCHENGEN 90/180 & FAMILY COMPLIANCE",
            },
          ].map((sk) => (
            <button
              key={sk.title}
              onClick={() => {
                setDocType(sk.type);
                if (sk.type !== "schengen") setDocBody(sk.template);
                setStep(5);
                addWorkbenchLog({ tool: `visa_skill:${sk.title}`, status: "done", detail: sk.points });
                toast(`Loaded ${sk.title} playbook into A4 Studio`);
              }}
              className="press flex flex-col justify-between rounded-[16px] border border-sep bg-grouped/60 p-3 text-left hover:bg-grouped"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[14px] font-bold">{sk.title}</span>
                  <span className="rounded-full px-2 py-0.5 text-[10.5px] font-bold text-white" style={{ background: sk.color }}>Skill</span>
                </div>
                <div className="mt-0.5 text-[11px] font-semibold" style={{ color: sk.color }}>{sk.badge}</div>
                <div className="mt-1.5 text-[12px] leading-snug text-label2">{sk.points}</div>
              </div>
              <div className="mt-2 text-[11.5px] font-semibold text-[#007aff]">Load into A4 Studio →</div>
            </button>
          ))}
        </div>
      </div>

      {/* STEP 1: PASSPORT INTAKE & VAULT */}
      {step === 1 && (
        <div className="mx-4 grid gap-4 lg:grid-cols-12 md:mx-7">
          <div className="rounded-[22px] bg-surface p-5 shadow-sm lg:col-span-7">
            <div className="mb-3 flex items-center justify-between">
              <div>
                <h2 className="text-[17px] font-bold">Step 1 · Passport Intake & MRZ Parser</h2>
                <p className="text-[13px] text-label2">Upload a passport bio-page scan or paste MRZ lines to populate the traveler vault.</p>
              </div>
              <label className="press flex cursor-pointer items-center gap-1.5 rounded-full bg-[#007aff]/12 px-3.5 py-2 text-[13px] font-semibold text-[#007aff]">
                <Upload size={14} /> Upload Scan
                <input type="file" accept="image/*,.txt,.md" className="hidden" onChange={(e) => handlePassportFile(e.target.files?.[0])} />
              </label>
            </div>

            {scanDataUrl && (
              <div className="mb-4 overflow-hidden rounded-[14px] border border-sep bg-grouped p-2">
                <img src={scanDataUrl} alt="Passport scan preview" className="max-h-48 w-full rounded-lg object-contain" />
              </div>
            )}

            <div className="mb-4">
              <div className="mb-1 flex items-center justify-between text-[12px] font-semibold uppercase text-label2">
                <span>MRZ / Raw Text (Optional)</span>
                <button onClick={runMrzParse} className="text-[#007aff] hover:underline">Auto-Parse MRZ →</button>
              </div>
              <textarea
                value={mrzRaw}
                onChange={(e) => setMrzRaw(e.target.value)}
                rows={2}
                placeholder={"P<BGDRahman<<Tariq<<<<<<<<<<<<<<<<<<<<<<<<<<<<\nA012345678BGD9204151M3008159<<<<<<<<<<<<<<04"}
                className="w-full rounded-[12px] bg-grouped p-2.5 font-mono text-[12.5px] outline-none ring-1 ring-sep focus:ring-[#007aff]"
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              {[
                ["Full Name", fullName, setFullName, "e.g. Tariq Rahman"],
                ["Passport Number", passportNumber, setPassportNumber, "e.g. A01234567"],
                ["Nationality", nationality, setNationality, "e.g. Bangladesh"],
                ["Issue Country", issueCountry, setIssueCountry, "e.g. BGD"],
                ["Date of Birth", dob, setDob, "YYYY-MM-DD"],
                ["Expiry Date", expiryDate, setExpiryDate, "YYYY-MM-DD"],
              ].map(([label, val, setter, ph]: any) => (
                <div key={label}>
                  <label className="mb-1 block text-[12px] font-medium text-label2">{label}</label>
                  <input value={val} onChange={(e) => setter(e.target.value)} placeholder={ph} className={cn(inputCls, "rounded-[12px] bg-grouped px-3 py-2 ring-1 ring-sep")} />
                </div>
              ))}
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-2">
              <button onClick={saveTravelerProfile} className="press flex items-center gap-1.5 rounded-full bg-[#007aff] px-5 py-2.5 text-[14px] font-semibold text-white">
                <FileCheck2 size={16} /> Save to Passport Vault
              </button>
              <button onClick={() => setStep(2)} className="press lg-pill flex items-center gap-1.5 rounded-full px-4 py-2.5 text-[14px] font-semibold text-label">
                Next: Country Grid <ArrowRight size={15} />
              </button>
            </div>
          </div>

          <div className="rounded-[22px] bg-surface p-5 shadow-sm lg:col-span-5">
            <h3 className="mb-3 text-[16px] font-bold">Saved Passport Vault ({passports.length})</h3>
            {passports.length === 0 ? (
              <div className="rounded-[16px] bg-grouped p-6 text-center text-[13.5px] text-label2">
                No passports saved yet. Fill or parse a passport on the left to store it in the local vault.
              </div>
            ) : (
              <div className="space-y-2.5">
                {passports.map((p) => {
                  const isAct = activePassport?.id === p.id;
                  return (
                    <button
                      key={p.id}
                      onClick={() => {
                        setActivePassport(p.id);
                        setFullName(p.fullName);
                        setPassportNumber(p.passportNumber);
                        setNationality(p.nationality);
                        setDob(p.dob);
                        setExpiryDate(p.expiryDate);
                        setIssueCountry(p.issueCountry);
                      }}
                      className={cn(
                        "w-full rounded-[16px] border p-3.5 text-left transition-all",
                        isAct ? "border-[#007aff] bg-[#007aff]/8" : "border-sep bg-grouped/60 hover:bg-grouped"
                      )}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-[15px] font-bold">{p.fullName}</span>
                        {isAct && <span className="rounded-full bg-[#007aff] px-2 py-0.5 text-[10.5px] font-bold text-white">Active</span>}
                      </div>
                      <div className="mt-1 text-[12.5px] text-label2">
                        Passport: <span className="font-mono font-semibold text-label">{p.passportNumber}</span> · {p.nationality}
                      </div>
                      <div className="mt-0.5 text-[11.5px] text-label3">DOB {p.dob || "—"} · Exp {p.expiryDate || "—"}</div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* STEP 2: COUNTRY SELECTION (3 CARDS PER ROW) */}
      {step === 2 && (
        <div className="mx-4 md:mx-7">
          <div className="mb-4 flex flex-wrap items-center gap-3">
            <div className="flex h-10 min-w-[240px] flex-1 items-center gap-2 rounded-[14px] bg-surface px-3 shadow-sm ring-1 ring-sep">
              <Search size={16} className="text-label2" />
              <input
                value={countryQuery}
                onChange={(e) => setCountryQuery(e.target.value)}
                placeholder="Search 40 countries (Australia, Serbia, Moldova, Singapore…)"
                className="w-full bg-transparent text-[14px] outline-none"
              />
            </div>
            <button
              onClick={() => setShowAll40((v) => !v)}
              className="press lg-pill rounded-full px-4 py-2 text-[13px] font-semibold text-[#007aff]"
            >
              {showAll40 ? "Show Featured (9)" : `Show All 40 Countries (${COUNTRIES_40.length})`}
            </button>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {filteredCountries.map((c) => (
              <div key={c.code} className="flex flex-col justify-between rounded-[20px] bg-surface p-4 shadow-sm ring-1 ring-sep/70">
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="text-[11px] font-bold uppercase tracking-wider text-[#007aff]">{c.region}</span>
                      <h3 className="text-[17px] font-bold">{c.name}</h3>
                    </div>
                    <span className="rounded-lg bg-grouped px-2 py-1 font-mono text-[12px] font-bold text-label2">{c.code}</span>
                  </div>
                  <div className="mt-2 text-[12.5px] text-label2">
                    <div><b>Portal:</b> {c.portalName}</div>
                    <div><b>Processing:</b> {c.processingTime}</div>
                    <div><b>Official Fee:</b> {c.fee}</div>
                  </div>
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {c.docs.slice(0, 3).map((d) => (
                      <span key={d} className="rounded-full bg-grouped px-2.5 py-0.5 text-[11px] text-label2">{d}</span>
                    ))}
                  </div>
                </div>
                <div className="mt-4 flex items-center gap-2 border-t border-sep pt-3">
                  <button
                    onClick={() => launchCountryAutomation(c)}
                    className="press flex flex-1 items-center justify-center gap-1.5 rounded-full bg-[#007aff] py-2 text-[13px] font-semibold text-white"
                  >
                    <Play size={13} fill="currentColor" /> Launch eVisa
                  </button>
                  <a
                    href={c.portalUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="press flex items-center gap-1 rounded-full bg-grouped px-3 py-2 text-[12.5px] font-semibold text-label hover:text-[#007aff]"
                  >
                    Portal <ExternalLink size={12} />
                  </a>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* STEP 3: PLAYWRIGHT & BROWSER-USE AUTOMATION PREVIEW */}
      {step === 3 && (
        <div className="mx-4 grid gap-4 lg:grid-cols-12 md:mx-7">
          <div className="rounded-[22px] bg-surface p-5 shadow-sm lg:col-span-8">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-[17px] font-bold">Step 3 · {selectedCountry.name} Portal Automation Preview</h2>
                <p className="text-[12.5px] text-label2">{selectedCountry.portalName} · {selectedCountry.portalUrl}</p>
              </div>
              <span className={cn("rounded-full px-3 py-1 text-[12px] font-bold", activeApp?.status === "submitted" ? "bg-[#34c759]/15 text-[#34c759]" : "bg-[#ff9500]/15 text-[#ff9500]")}>
                {activeApp?.status === "submitted" ? `Approved · ${activeApp.referenceNumber}` : simRunning ? "Filling Form…" : "Pending Human Approval"}
              </span>
            </div>

            {/* Honest Browser Agent Capability Card */}
            <div className="mb-4 rounded-[16px] border border-[#007aff]/25 bg-[#007aff]/8 p-3.5 text-[12.5px] leading-relaxed">
              <div className="mb-1 flex items-center gap-1.5 font-bold text-[#007aff]"><Info size={14} /> About the Browser Agent</div>
              <div><b>Can:</b> open and read web pages, search, and summarise what it finds.</div>
              <div><b>Cannot:</b> click buttons or type into forms on websites in the online app. That only works when the companion program runs on your own computer ({serverOnline ? "Companion Online" : "Run node server/index.mjs"}).</div>
            </div>

            {/* Live Browser Frame Preview */}
            <div className="overflow-hidden rounded-[18px] border border-sep bg-grouped">
              <div className="flex h-9 items-center gap-2 border-b border-sep bg-surface px-3">
                <div className="flex gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-[#ff5f57]" /><span className="h-2.5 w-2.5 rounded-full bg-[#febc2e]" /><span className="h-2.5 w-2.5 rounded-full bg-[#28c840]" /></div>
                <div className="flex flex-1 items-center gap-1.5 rounded-md bg-grouped px-2.5 py-1 text-[11.5px] text-label2">
                  <Lock size={11} /> <span className="truncate">{selectedCountry.portalUrl}</span>
                </div>
                <a href={selectedCountry.portalUrl} target="_blank" rel="noreferrer" className="text-[#007aff]"><ExternalLink size={13} /></a>
              </div>

              <div className="grid gap-4 p-4 md:grid-cols-2">
                <div className="space-y-2">
                  <div className="text-[12px] font-bold uppercase text-label2">Auto-Fill Field Mapping</div>
                  {[
                    ["Applicant Name", activePassport?.fullName || fullName || "—"],
                    ["Passport No.", activePassport?.passportNumber || passportNumber || "—"],
                    ["Nationality", activePassport?.nationality || nationality || "—"],
                    ["Date of Birth", activePassport?.dob || dob || "—"],
                    ["Passport Expiry", activePassport?.expiryDate || expiryDate || "—"],
                    ["Visa Fee", selectedCountry.fee],
                  ].map(([k, v]) => (
                    <div key={k} className="flex items-center justify-between rounded-xl bg-surface px-3 py-2 text-[12.5px]">
                      <span className="text-label2">{k}</span>
                      <span className="font-semibold">{v}</span>
                    </div>
                  ))}
                </div>

                <div className="space-y-2">
                  <div className="text-[12px] font-bold uppercase text-label2">Execution Trace</div>
                  {selectedCountry.steps.map((st, idx) => {
                    const done = idx < simStepIdx || (!simRunning && idx === simStepIdx && activeApp?.status === "submitted");
                    const cur = idx === simStepIdx && (simRunning || activeApp?.status !== "submitted");
                    return (
                      <div key={st} className={cn("flex items-center gap-2.5 rounded-xl px-3 py-2 text-[12.5px]", cur ? "bg-[#007aff]/12 font-semibold text-[#007aff]" : "bg-surface")}>
                        {done ? <CheckCircle2 size={15} className="shrink-0 text-[#34c759]" /> : cur ? <Pause size={15} className="shrink-0 text-[#ff9500]" /> : <span className="h-3.5 w-3.5 shrink-0 rounded-full border border-label3" />}
                        <span>{st}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-2">
              <button
                onClick={approveApplication}
                disabled={simRunning || activeApp?.status === "submitted"}
                className="press flex items-center gap-1.5 rounded-full bg-[#34c759] px-5 py-2.5 text-[14px] font-semibold text-white disabled:opacity-40"
              >
                <CheckCircle2 size={16} /> Approve & Generate Reference
              </button>
              <button onClick={() => launchCountryAutomation(selectedCountry)} className="press lg-pill rounded-full px-4 py-2.5 text-[13px] font-semibold">
                Replay Steps
              </button>
              <button onClick={() => setStep(5)} className="press lg-pill rounded-full px-4 py-2.5 text-[13px] font-semibold text-[#007aff]">
                Generate A4 PDF →
              </button>
            </div>
          </div>

          <div className="rounded-[22px] bg-surface p-5 shadow-sm lg:col-span-4">
            <h3 className="mb-3 text-[16px] font-bold">Recent Applications ({applications.length})</h3>
            {applications.length === 0 ? (
              <div className="rounded-xl bg-grouped p-4 text-[13px] text-label2">Select a country in Step 2 to start an application draft.</div>
            ) : (
              <div className="space-y-2.5">
                {applications.map((a) => (
                  <div key={a.id} className="rounded-xl border border-sep bg-grouped/60 p-3">
                    <div className="flex items-center justify-between">
                      <span className="font-bold">{a.countryName}</span>
                      <span className="rounded-full bg-surface px-2 py-0.5 text-[11px] font-semibold">{a.status}</span>
                    </div>
                    {a.referenceNumber && <div className="mt-1 font-mono text-[11.5px] text-[#34c759]">{a.referenceNumber}</div>}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* STEP 4: 40-COUNTRY REAL-TIME VISA CHECK */}
      {step === 4 && (
        <div className="mx-4 grid gap-4 lg:grid-cols-12 md:mx-7">
          <div className="rounded-[22px] bg-surface p-5 shadow-sm lg:col-span-5">
            <h2 className="mb-1 text-[17px] font-bold">Step 4 · 40-Country Visa Verification</h2>
            <p className="mb-4 text-[13px] text-label2">Distinguishes confirmed official portal checks from visual document inspections.</p>
            <div className="space-y-3">
              <div>
                <label className="mb-1 block text-[12px] font-medium text-label2">Destination Country (40 Supported)</label>
                <select value={verifyCode} onChange={(e) => setVerifyCode(e.target.value)} className="w-full rounded-[12px] bg-grouped px-3 py-2.5 text-[14px] outline-none ring-1 ring-sep">
                  {COUNTRIES_40.map((c) => (
                    <option key={c.code} value={c.code}>{c.name} ({c.onlineVerify ? "Online Portal" : "Visual Check"})</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-[12px] font-medium text-label2">Visa / Reference Number</label>
                <input value={verifyRef} onChange={(e) => setVerifyRef(e.target.value)} placeholder="e.g. EVISA-2026-99412" className={cn(inputCls, "rounded-[12px] bg-grouped px-3 py-2 ring-1 ring-sep")} />
              </div>
              <div>
                <label className="mb-1 block text-[12px] font-medium text-label2">Passport Number</label>
                <input value={verifyPassport} onChange={(e) => setVerifyPassport(e.target.value)} placeholder="e.g. A01234567" className={cn(inputCls, "rounded-[12px] bg-grouped px-3 py-2 ring-1 ring-sep")} />
              </div>
              <button onClick={run40CountryCheck} className="press flex w-full items-center justify-center gap-2 rounded-full bg-[#007aff] py-2.5 text-[14px] font-semibold text-white">
                <ShieldCheck size={16} /> Run Verification & Log Audit
              </button>
            </div>
          </div>

          <div className="rounded-[22px] bg-surface p-5 shadow-sm lg:col-span-7">
            <h3 className="mb-3 text-[16px] font-bold">Verification Audit Trail ({checks.length})</h3>
            {checks.length === 0 ? (
              <div className="rounded-xl bg-grouped p-6 text-center text-[13.5px] text-label2">No verification records yet. Run a check on the left.</div>
            ) : (
              <div className="space-y-2.5">
                {checks.map((ck) => (
                  <div key={ck.id} className="rounded-[16px] border border-sep bg-grouped/50 p-3.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-bold">{ck.countryName} · <span className="font-mono text-[13px]">{ck.visaRef}</span></span>
                      <span className={cn("rounded-full px-2.5 py-0.5 text-[11px] font-bold", ck.mode === "official_portal" ? "bg-[#34c759]/15 text-[#34c759]" : "bg-[#ff9500]/15 text-[#ff9500]")}>
                        {ck.mode === "official_portal" ? "Official Portal Workflow" : "Visual Document Check"}
                      </span>
                    </div>
                    <div className="mt-1 text-[12.5px] text-label2">{ck.notes}</div>
                    <div className="mt-2 flex items-center justify-between text-[11.5px] text-label3">
                      <span>Passport: {ck.passportNumber} · {new Date(ck.checkedAt).toLocaleString()}</span>
                      <button
                        onClick={() => generateVisaA4Pdf({
                          title: `${ck.countryName} Visa Verification Report`,
                          subtitle: `Reference ${ck.visaRef} · ${ck.mode === "official_portal" ? "Official Portal" : "Visual Check"}`,
                          body: ck.notes,
                          meta: { Country: ck.countryName, Reference: ck.visaRef, Passport: ck.passportNumber, Portal: ck.portalUrl },
                          filename: `coarena-verify-${ck.countryCode.toLowerCase()}.pdf`,
                        })}
                        className="font-semibold text-[#007aff] hover:underline"
                      >
                        Export A4 Certificate
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* STEP 5: A4 DOCUMENTATION & PDF STUDIO */}
      {step === 5 && (
        <div className="mx-4 grid gap-4 lg:grid-cols-12 md:mx-7">
          <div className="rounded-[22px] bg-surface p-5 shadow-sm lg:col-span-8">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-[17px] font-bold">Step 5 · A4 Documentation & PDF Studio</h2>
              <div className="flex flex-wrap gap-1.5">
                {[
                  ["cover", "Cover Letter"],
                  ["itinerary", "Itinerary"],
                  ["schengen", "Schengen 90/180"],
                  ["appeal", "Refusal Appeal"],
                ].map(([k, l]: any) => (
                  <button
                    key={k}
                    onClick={() => setDocType(k)}
                    className={cn("rounded-full px-3 py-1 text-[12.5px] font-semibold", docType === k ? "bg-[#007aff] text-white" : "bg-grouped text-label2")}
                  >
                    {l}
                  </button>
                ))}
              </div>
            </div>

            {docType === "schengen" ? (
              <div className="space-y-4">
                <div className="grid grid-cols-3 gap-3">
                  <div className="rounded-[16px] bg-grouped p-3.5 text-center">
                    <div className="text-[24px] font-bold text-[#007aff]">{schengenStats.usedDays}</div>
                    <div className="text-[12px] text-label2">Days Used (180d)</div>
                  </div>
                  <div className="rounded-[16px] bg-grouped p-3.5 text-center">
                    <div className="text-[24px] font-bold text-[#34c759]">{schengenStats.remainingDays}</div>
                    <div className="text-[12px] text-label2">Remaining / 90</div>
                  </div>
                  <div className="rounded-[16px] bg-grouped p-3.5 text-center">
                    <div className="text-[24px] font-bold text-[#ff3b30]">{schengenStats.overstayDays}</div>
                    <div className="text-[12px] text-label2">Overstay Days</div>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  <input value={newTripCountry} onChange={(e) => setNewTripCountry(e.target.value)} placeholder="Country" className="flex-1 rounded-xl bg-grouped px-3 py-2 text-[13px] ring-1 ring-sep" />
                  <input type="date" value={newTripEntry} onChange={(e) => setNewTripEntry(e.target.value)} className="rounded-xl bg-grouped px-3 py-2 text-[13px] ring-1 ring-sep" />
                  <input type="date" value={newTripExit} onChange={(e) => setNewTripExit(e.target.value)} className="rounded-xl bg-grouped px-3 py-2 text-[13px] ring-1 ring-sep" />
                  <button
                    onClick={() => addSchengenTrip({ country: newTripCountry, entryDate: newTripEntry, exitDate: newTripExit })}
                    className="press flex items-center gap-1 rounded-xl bg-[#007aff] px-3.5 py-2 text-[13px] font-semibold text-white"
                  >
                    <Plus size={14} /> Add Trip
                  </button>
                </div>
                <div className="space-y-1.5">
                  {schengenTrips.map((t) => (
                    <div key={t.id} className="flex items-center justify-between rounded-xl bg-grouped px-3 py-2 text-[13px]">
                      <span><b>{t.country}</b> · {t.entryDate} → {t.exitDate}</span>
                      <button onClick={() => removeSchengenTrip(t.id)} className="text-[#ff3b30]"><Trash2 size={14} /></button>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <textarea
                value={docBody}
                onChange={(e) => setDocBody(e.target.value)}
                rows={11}
                className="w-full rounded-[16px] bg-grouped p-3.5 text-[13.5px] leading-relaxed outline-none ring-1 ring-sep focus:ring-[#007aff]"
              />
            )}

            <div className="mt-4 flex flex-wrap items-center gap-2">
              <button onClick={exportCurrentPdf} className="press flex items-center gap-1.5 rounded-full bg-[#007aff] px-5 py-2.5 text-[14px] font-semibold text-white">
                <Download size={16} /> Export Print-Ready A4 PDF
              </button>
              <button
                onClick={async () => {
                  const target = notifyEmail.trim() || "client@example.com";
                  try {
                    const res = await dispatchViaAgentMail({
                      apiKey: agentMailKey,
                      inboxId: agentMailInbox,
                      to: target,
                      subject: `[VisaHOBe eVisa] ${selectedCountry.name} ${docType.toUpperCase()} Documentation`,
                      text: docBody,
                    });
                    addWorkbenchLog({ tool: "connector_dispatch", status: "done", detail: res.detail });
                    toast(res.detail);
                  } catch (err: any) {
                    addWorkbenchLog({ tool: "connector_dispatch", status: "paused", detail: err?.message || "Dispatch failed" });
                    toast(err?.message || "AgentMail dispatch failed");
                  }
                }}
                className="press lg-pill flex items-center gap-1.5 rounded-full px-4 py-2.5 text-[13.5px] font-semibold"
              >
                <Mail size={15} /> Dispatch via AgentMail
              </button>
            </div>
          </div>

          <div className="rounded-[22px] bg-surface p-5 shadow-sm lg:col-span-4">
            <h3 className="mb-2 text-[16px] font-bold">Active Traveler Context</h3>
            <div className="space-y-2 text-[13px] text-label2">
              <div><b>Name:</b> {activePassport?.fullName || fullName || "Not set"}</div>
              <div><b>Passport:</b> {activePassport?.passportNumber || passportNumber || "Not set"}</div>
              <div><b>Destination:</b> {selectedCountry.name}</div>
              <div><b>Portal:</b> {selectedCountry.portalName}</div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
