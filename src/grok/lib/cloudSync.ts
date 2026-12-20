// @ts-nocheck
import { supabase } from "@/integrations/supabase/client";
import type { PassportRecord, VisaApplicationRecord, VisaCheckRecord } from "./evisaStore";

export interface CloudSyncResult {
  ok: boolean;
  mode: "cloud" | "offline_cache";
  detail: string;
}

export async function checkCloudHealth(): Promise<{ connected: boolean; detail: string }> {
  if (typeof navigator !== "undefined" && !navigator.onLine) {
    return { connected: false, detail: "Browser offline — using IndexedDB/localStorage cache" };
  }
  try {
    const { error } = await (supabase as any).from("passports").select("id", { count: "exact", head: true });
    if (error) {
      // Table may not be migrated yet or RLS requires auth; client endpoint is still reachable
      return { connected: true, detail: `Lovable Cloud reachable (${error.code || "schema pending"})` };
    }
    return { connected: true, detail: "Lovable Cloud PostgreSQL synced" };
  } catch (e: any) {
    return { connected: false, detail: e?.message || "Cloud unreachable — offline cache active" };
  }
}

export async function syncPassportToCloud(p: PassportRecord): Promise<CloudSyncResult> {
  if (typeof navigator !== "undefined" && !navigator.onLine) {
    return { ok: false, mode: "offline_cache", detail: "Saved locally (offline)" };
  }
  try {
    const { error } = await (supabase as any).from("passports").upsert({
      id: p.id,
      full_name: p.fullName,
      passport_number: p.passportNumber,
      nationality: p.nationality,
      dob: p.dob,
      expiry_date: p.expiryDate,
      issue_country: p.issueCountry,
      mrz_raw: p.mrzRaw ?? null,
      updated_at: new Date(p.updatedAt).toISOString(),
    });
    if (error) throw error;
    return { ok: true, mode: "cloud", detail: "Synced to Lovable Cloud passports table" };
  } catch (e: any) {
    return { ok: false, mode: "offline_cache", detail: `Cached locally (${e?.message || "cloud pending"})` };
  }
}

export async function syncApplicationToCloud(app: VisaApplicationRecord): Promise<CloudSyncResult> {
  if (typeof navigator !== "undefined" && !navigator.onLine) {
    return { ok: false, mode: "offline_cache", detail: "Application cached locally (offline)" };
  }
  try {
    const { error } = await (supabase as any).from("visa_applications").upsert({
      id: app.id,
      passport_id: app.passportId || null,
      country_code: app.countryCode,
      country_name: app.countryName,
      portal_url: app.portalUrl,
      status: app.status,
      reference_number: app.referenceNumber ?? null,
      form_data: app.formData ?? {},
      updated_at: new Date(app.updatedAt).toISOString(),
    });
    if (error) throw error;
    return { ok: true, mode: "cloud", detail: "Synced to Lovable Cloud visa_applications" };
  } catch (e: any) {
    return { ok: false, mode: "offline_cache", detail: `Cached locally (${e?.message || "cloud pending"})` };
  }
}

export async function syncVisaCheckToCloud(ck: VisaCheckRecord): Promise<CloudSyncResult> {
  if (typeof navigator !== "undefined" && !navigator.onLine) {
    return { ok: false, mode: "offline_cache", detail: "Check cached locally (offline)" };
  }
  try {
    const { error } = await (supabase as any).from("visa_checks").upsert({
      id: ck.id,
      country_code: ck.countryCode,
      country_name: ck.countryName,
      passport_number: ck.passportNumber,
      visa_ref: ck.visaRef,
      mode: ck.mode,
      result: ck.result,
      portal_url: ck.portalUrl,
      notes: ck.notes,
      checked_at: new Date(ck.checkedAt).toISOString(),
    });
    if (error) throw error;
    return { ok: true, mode: "cloud", detail: "Synced to Lovable Cloud visa_checks" };
  } catch (e: any) {
    return { ok: false, mode: "offline_cache", detail: `Cached locally (${e?.message || "cloud pending"})` };
  }
}

export async function uploadToCloudBucket(bucket: "passport-scans" | "evisa-pdfs", path: string, blob: Blob): Promise<string | null> {
  try {
    const { error } = await supabase.storage.from(bucket).upload(path, blob, { upsert: true });
    if (error) return null;
    return path;
  } catch {
    return null;
  }
}
