import { create } from "zustand";
import { persist } from "zustand/middleware";

export interface PassportRecord {
  id: string;
  fullName: string;
  passportNumber: string;
  nationality: string;
  dob: string;
  expiryDate: string;
  issueCountry: string;
  scanDataUrl?: string;
  mrzRaw?: string;
  updatedAt: number;
}

export type ApplicationStatus = "draft" | "filling_form" | "pending_approval" | "submitted";

export interface VisaApplicationRecord {
  id: string;
  countryCode: string;
  countryName: string;
  portalUrl: string;
  passportId: string;
  status: ApplicationStatus;
  referenceNumber?: string | undefined;
  formData: Record<string, string>;
  updatedAt: number;
}

export interface VisaCheckRecord {
  id: string;
  countryCode: string;
  countryName: string;
  passportNumber: string;
  visaRef: string;
  mode: "official_portal" | "visual_document";
  result: "verified" | "pending" | "mismatch";
  portalUrl: string;
  notes: string;
  checkedAt: number;
}

export interface SchengenTrip {
  id: string;
  country: string;
  entryDate: string;
  exitDate: string;
}

export interface WorkbenchLog {
  id: string;
  tool: string;
  status: "running" | "done" | "paused";
  detail: string;
  time: number;
}

interface EvisaState {
  passports: PassportRecord[];
  activePassportId: string | null;
  applications: VisaApplicationRecord[];
  checks: VisaCheckRecord[];
  schengenTrips: SchengenTrip[];
  workbenchLogs: WorkbenchLog[];
  connectedServices: {
    googleWorkspace: boolean;
    github: boolean;
    agentMail: boolean;
    lovableCloud: boolean;
  };
  browserUseApiKey: string;
  browserUseModel: "bu-4.0" | "bu-4.0-mini" | "bu-4.0-pro" | "bu-ultrafast";
  keepAliveSeconds: number;
  agentMailKey: string;
  agentMailInbox: string;
  notifyEmail: string;
  cloudSyncStatus: "synced" | "local_only" | "syncing" | "offline";
  lastSyncedAt: number | null;
  setCloudConfig: (patch: Partial<Pick<EvisaState, "browserUseApiKey" | "browserUseModel" | "keepAliveSeconds" | "agentMailKey" | "agentMailInbox" | "notifyEmail" | "cloudSyncStatus" | "lastSyncedAt">>) => void;
  savePassport: (p: Omit<PassportRecord, "id" | "updatedAt"> & { id?: string }) => string;
  setActivePassport: (id: string) => void;
  upsertApplication: (app: Omit<VisaApplicationRecord, "id" | "updatedAt"> & { id?: string }) => string;
  updateApplicationStatus: (id: string, status: ApplicationStatus, referenceNumber?: string) => void;
  addVisaCheck: (check: Omit<VisaCheckRecord, "id" | "checkedAt">) => string;
  addSchengenTrip: (trip: Omit<SchengenTrip, "id">) => void;
  removeSchengenTrip: (id: string) => void;
  addWorkbenchLog: (log: Omit<WorkbenchLog, "id" | "time">) => void;
  toggleService: (key: keyof EvisaState["connectedServices"]) => void;
}

const uid = (p: string) => `${p}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;

export const useEvisaStore = create<EvisaState>()(
  persist(
    (set, get) => ({
      passports: [],
      activePassportId: null,
      applications: [],
      checks: [],
      schengenTrips: [
        { id: "tr_demo_1", country: "France", entryDate: "2026-09-04", exitDate: "2026-09-14" },
        { id: "tr_demo_2", country: "Germany", entryDate: "2026-10-12", exitDate: "2026-10-20" },
      ],
      workbenchLogs: [
        { id: "wb_1", tool: "visa_checklist", status: "done", detail: "Loaded 40-country official portal requirements", time: Date.now() - 180000 },
        { id: "wb_2", tool: "schengen_day_counter", status: "done", detail: "Rolling 180-day window initialized (20/90 days used)", time: Date.now() - 120000 },
      ],
      connectedServices: {
        googleWorkspace: true,
        github: true,
        agentMail: true,
        lovableCloud: true,
      },
      browserUseApiKey: "",
      browserUseModel: "bu-4.0",
      keepAliveSeconds: 300,
      agentMailKey: "",
      agentMailInbox: "",
      notifyEmail: "",
      cloudSyncStatus: "local_only",
      lastSyncedAt: null,
      setCloudConfig: (patch) => set((s) => ({ ...s, ...patch })),
      savePassport: (p) => {
        const id = p.id || uid("pp");
        const rec: PassportRecord = { ...p, id, updatedAt: Date.now() };
        const existing = get().passports.filter((x) => x.id !== id);
        set({ passports: [rec, ...existing], activePassportId: id });
        return id;
      },
      setActivePassport: (id) => set({ activePassportId: id }),
      upsertApplication: (app) => {
        const id = app.id || uid("va");
        const rec: VisaApplicationRecord = { ...app, id, updatedAt: Date.now() };
        const existing = get().applications.filter((x) => x.id !== id);
        set({ applications: [rec, ...existing] });
        return id;
      },
      updateApplicationStatus: (id, status, referenceNumber) =>
        set((s) => ({
          applications: s.applications.map((a) =>
            a.id === id ? { ...a, status, referenceNumber: referenceNumber ?? a.referenceNumber, updatedAt: Date.now() } : a
          ),
        })),
      addVisaCheck: (check) => {
        const id = uid("vc");
        set((s) => ({ checks: [{ ...check, id, checkedAt: Date.now() }, ...s.checks] }));
        return id;
      },
      addSchengenTrip: (trip) =>
        set((s) => ({ schengenTrips: [...s.schengenTrips, { ...trip, id: uid("tr") }] })),
      removeSchengenTrip: (id) =>
        set((s) => ({ schengenTrips: s.schengenTrips.filter((t) => t.id !== id) })),
      addWorkbenchLog: (log) =>
        set((s) => ({ workbenchLogs: [{ ...log, id: uid("wb"), time: Date.now() }, ...s.workbenchLogs].slice(0, 30) })),
      toggleService: (key) =>
        set((s) => ({
          connectedServices: { ...s.connectedServices, [key]: !s.connectedServices[key] },
        })),
    }),
    { name: "coarena-evisa-vault-v1" }
  )
);
