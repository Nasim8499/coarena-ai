import { jsPDF } from "jspdf";

export interface CountryVisaInfo {
  code: string;
  name: string;
  region: string;
  portalName: string;
  portalUrl: string;
  processingTime: string;
  fee: string;
  onlineVerify: boolean;
  docs: string[];
  featured?: boolean;
  steps: string[];
}

export const COUNTRIES_40: CountryVisaInfo[] = [
  {
    code: "AU",
    name: "Australia",
    region: "Oceania",
    portalName: "ImmiAccount · Home Affairs",
    portalUrl: "https://online.immi.gov.au/lusc/login",
    processingTime: "15–28 business days",
    fee: "AUD 195 (Subclass 600)",
    onlineVerify: true,
    featured: true,
    docs: ["Passport bio page", "Bank statements (3 mo)", "Employment/NOC letter", "Travel itinerary"],
    steps: ["Open ImmiAccount portal", "Select Subclass 600 Visitor", "Auto-fill applicant passport details", "Attach financial & employment PDFs", "Pause before AUD 195 payment"],
  },
  {
    code: "RS",
    name: "Serbia",
    region: "Non-Schengen Europe",
    portalName: "WelcomeToSerbia eVisa",
    portalUrl: "https://welcometoserbia.gov.rs/",
    processingTime: "5–10 business days",
    fee: "EUR 50–60",
    onlineVerify: true,
    featured: true,
    docs: ["Valid passport (6+ mo)", "Hotel booking / invitation", "Return flight reservation", "Travel insurance"],
    steps: ["Navigate to WelcomeToSerbia", "Choose Visa C Short-Stay", "Populate passport & entry dates", "Upload hotel & insurance PDF", "Pause for applicant review"],
  },
  {
    code: "MD",
    name: "Moldova",
    region: "Non-Schengen Europe",
    portalName: "Moldova eVisa Portal",
    portalUrl: "https://www.evisa.gov.md/",
    processingTime: "5–10 business days",
    fee: "EUR 40",
    onlineVerify: true,
    featured: true,
    docs: ["Passport scan", "Digital photo 35x45mm", "Invitation or hotel voucher", "Proof of funds"],
    steps: ["Open Moldova eVisa.gov.md", "Select Short-Stay Type C", "Fill MRZ passport fields", "Upload photo & accommodation", "Hold before EUR 40 checkout"],
  },
  {
    code: "SG",
    name: "Singapore",
    region: "Southeast Asia",
    portalName: "ICA e-Service (SAVE)",
    portalUrl: "https://eservices.ica.gov.sg/esvclandingpage/save",
    processingTime: "3–5 business days",
    fee: "SGD 30",
    onlineVerify: true,
    featured: true,
    docs: ["Passport bio page", "Form 14A signed", "V39A letter of introduction", "Flight & hotel booking"],
    steps: ["Open ICA SAVE portal", "Select Entry Visa Application", "Map passport & Form 14A fields", "Attach V39A & itinerary", "Pause before SGD 30 fee"],
  },
  {
    code: "MY",
    name: "Malaysia",
    region: "Southeast Asia",
    portalName: "MyVISA · JIM Malaysia",
    portalUrl: "https://malaysiavisa.imi.gov.my/evisa/evisa.jsp",
    processingTime: "2–4 business days",
    fee: "MYR 20 + processing",
    onlineVerify: true,
    featured: true,
    docs: ["Passport (6+ mo validity)", "Passport photo", "Confirmed return ticket", "Hotel reservation"],
    steps: ["Open MyVISA JIM portal", "Select Tourist eVISA", "Fill passport & flight info", "Upload photo & hotel voucher", "Pause before payment"],
  },
  {
    code: "MN",
    name: "Mongolia",
    region: "East Asia",
    portalName: "eVisa.mn",
    portalUrl: "https://evisa.mn/",
    processingTime: "3 business days",
    fee: "USD 51.50",
    onlineVerify: true,
    featured: true,
    docs: ["Passport bio page", "White-background photo", "Accommodation proof", "Travel schedule"],
    steps: ["Open eVisa.mn", "Select K2 Tourist eVisa", "Enter passport MRZ details", "Upload photo & hotel PDF", "Pause before USD 51.50 checkout"],
  },
  {
    code: "BY",
    name: "Belarus",
    region: "Non-Schengen Europe",
    portalName: "E-Pasluga · Belarus eVisa",
    portalUrl: "https://e-pasluga.by/",
    processingTime: "5–7 business days",
    fee: "EUR 35–60",
    onlineVerify: true,
    featured: true,
    docs: ["Passport scan", "Medical insurance (EUR 10k+)", "Invitation / tour voucher", "Application photo"],
    steps: ["Open Belarus MFA / E-Pasluga", "Select Short-Term Entry Visa", "Fill passport & insurance policy", "Upload tour voucher", "Pause for final approval"],
  },
  {
    code: "FJ",
    name: "Fiji",
    region: "Oceania",
    portalName: "Fiji Immigration Online",
    portalUrl: "https://www.immigration.gov.fj/",
    processingTime: "7–14 business days",
    fee: "FJD 91",
    onlineVerify: false,
    featured: true,
    docs: ["Passport bio page", "Return ticket", "Bank statement", "Consent / sponsor letter"],
    steps: ["Open Fiji Immigration portal", "Select Visitor Permit", "Auto-fill traveler profile", "Attach financial proof", "Pause before submission"],
  },
  {
    code: "AL",
    name: "Albania",
    region: "Non-Schengen Europe",
    portalName: "Albania e-Visa",
    portalUrl: "https://e-visa.al/",
    processingTime: "7–15 business days",
    fee: "EUR 40–80",
    onlineVerify: true,
    featured: true,
    docs: ["Passport scan", "Employment proof", "Bank statement", "Hotel & flight booking"],
    steps: ["Open e-visa.al", "Choose Type C Tourist", "Fill passport & employer info", "Upload supporting PDFs", "Pause before payment"],
  },
  // Additional 31 countries to complete the 40-country verification & workflow directory
  { code: "GB", name: "United Kingdom", region: "Europe", portalName: "GOV.UK Visas", portalUrl: "https://www.gov.uk/check-uk-visa", processingTime: "15 working days", fee: "GBP 115", onlineVerify: true, docs: ["Passport", "Bank statements", "Employment letter", "Accommodation"] },
  { code: "AE", name: "United Arab Emirates", region: "Middle East", portalName: "ICP Smart Services", portalUrl: "https://smartservices.icp.gov.ae/", processingTime: "2–4 business days", fee: "AED 350", onlineVerify: true, docs: ["Passport", "Photo", "Return ticket", "Hotel booking"] },
  { code: "TR", name: "Turkey", region: "Eurasia", portalName: "Turkey e-Visa", portalUrl: "https://www.evisa.gov.tr/en/", processingTime: "Instant–24 hours", fee: "USD 50–60", onlineVerify: true, docs: ["Passport", "Supporting Schengen/US/UK visa if required"] },
  { code: "TH", name: "Thailand", region: "Southeast Asia", portalName: "Thai e-Visa", portalUrl: "https://www.thaievisa.go.th/", processingTime: "5–10 business days", fee: "USD 40", onlineVerify: true, docs: ["Passport", "Photo", "Bank statement", "Flight & hotel"] },
  { code: "SA", name: "Saudi Arabia", region: "Middle East", portalName: "KSA Visa Platform", portalUrl: "https://ksavisa.sa/", processingTime: "1–3 business days", fee: "SAR 300+", onlineVerify: true, docs: ["Passport", "Photo", "Insurance"] },
  { code: "BH", name: "Bahrain", region: "Middle East", portalName: "Bahrain eVisa", portalUrl: "https://www.evisa.gov.bh/", processingTime: "3–5 business days", fee: "BHD 29", onlineVerify: true, docs: ["Passport", "Return ticket", "Hotel booking", "Bank statement"] },
  { code: "QA", name: "Qatar", region: "Middle East", portalName: "Hayya Portal", portalUrl: "https://hayya.qa/", processingTime: "2–5 business days", fee: "QAR 100", onlineVerify: true, docs: ["Passport", "Hotel booking", "Return ticket"] },
  { code: "OM", name: "Oman", region: "Middle East", portalName: "ROP eVisa Oman", portalUrl: "https://evisa.rop.gov.om/", processingTime: "1–4 business days", fee: "OMR 20", onlineVerify: true, docs: ["Passport", "Photo", "Hotel booking"] },
  { code: "VN", name: "Vietnam", region: "Southeast Asia", portalName: "Vietnam Immigration eVisa", portalUrl: "https://evisa.xuatnhapcanh.gov.vn/", processingTime: "3–5 business days", fee: "USD 25", onlineVerify: true, docs: ["Passport bio page", "Portrait photo"] },
  { code: "ID", name: "Indonesia", region: "Southeast Asia", portalName: "Molina e-VOA", portalUrl: "https://molina.imigrasi.go.id/", processingTime: "1–3 business days", fee: "IDR 500,000", onlineVerify: true, docs: ["Passport", "Photo", "Return ticket"] },
  { code: "KH", name: "Cambodia", region: "Southeast Asia", portalName: "Cambodia e-Visa", portalUrl: "https://www.evisa.gov.kh/", processingTime: "3 business days", fee: "USD 36", onlineVerify: true, docs: ["Passport", "Photo"] },
  { code: "LA", name: "Laos", region: "Southeast Asia", portalName: "Lao eVisa", portalUrl: "https://laoevisa.gov.la/", processingTime: "3 business days", fee: "USD 50", onlineVerify: true, docs: ["Passport", "Photo"] },
  { code: "LK", name: "Sri Lanka", region: "South Asia", portalName: "Sri Lanka ETA", portalUrl: "https://www.eta.gov.lk/", processingTime: "1–2 business days", fee: "USD 50", onlineVerify: true, docs: ["Passport", "Return ticket"] },
  { code: "IN", name: "India", region: "South Asia", portalName: "Indian e-Visa", portalUrl: "https://indianvisaonline.gov.in/evisa/", processingTime: "3–5 business days", fee: "USD 25–80", onlineVerify: true, docs: ["Passport", "Photo"] },
  { code: "NP", name: "Nepal", region: "South Asia", portalName: "Nepal Immigration", portalUrl: "https://nepaliport.immigration.gov.np/", processingTime: "1–2 business days", fee: "USD 30", onlineVerify: false, docs: ["Passport", "Photo"] },
  { code: "JP", name: "Japan", region: "East Asia", portalName: "Japan eVISA", portalUrl: "https://www.evisa.mofa.go.jp/", processingTime: "5–7 business days", fee: "JPY 3,000", onlineVerify: true, docs: ["Passport", "Itinerary", "Bank statement", "Employment letter"] },
  { code: "KR", name: "South Korea", region: "East Asia", portalName: "Korea Visa Portal", portalUrl: "https://www.visa.go.kr/", processingTime: "7–10 business days", fee: "USD 40", onlineVerify: true, docs: ["Passport", "Application form", "Financial proof"] },
  { code: "NZ", name: "New Zealand", region: "Oceania", portalName: "Immigration NZ", portalUrl: "https://www.immigration.govt.nz/", processingTime: "15–20 business days", fee: "NZD 211", onlineVerify: true, docs: ["Passport", "Photo", "Bank statement", "Itinerary"] },
  { code: "CA", name: "Canada", region: "North America", portalName: "IRCC Portal", portalUrl: "https://www.canada.ca/en/immigration-refugees-citizenship.html", processingTime: "20–40 business days", fee: "CAD 100", onlineVerify: true, docs: ["Passport", "IMM 5257", "Financial proof", "Purpose of travel"] },
  { code: "US", name: "United States", region: "North America", portalName: "CEAC · DS-160", portalUrl: "https://ceac.state.gov/ceac/", processingTime: "Interview based", fee: "USD 185", onlineVerify: true, docs: ["Passport", "DS-160 confirmation", "Photo", "Financial ties"] },
  { code: "GE", name: "Georgia", region: "Eurasia", portalName: "Georgia e-VISA", portalUrl: "https://www.evisa.gov.ge/", processingTime: "5 business days", fee: "USD 20.50", onlineVerify: true, docs: ["Passport", "Photo", "Insurance", "Accommodation"] },
  { code: "AZ", name: "Azerbaijan", region: "Eurasia", portalName: "ASAN Visa", portalUrl: "https://evisa.gov.az/en/", processingTime: "3 business days", fee: "USD 25", onlineVerify: true, docs: ["Passport"] },
  { code: "AM", name: "Armenia", region: "Eurasia", portalName: "Armenia e-Visa", portalUrl: "https://evisa.mfa.am/", processingTime: "3 business days", fee: "USD 6–31", onlineVerify: true, docs: ["Passport", "Photo", "Itinerary"] },
  { code: "UZ", name: "Uzbekistan", region: "Central Asia", portalName: "E-VISA Uzbekistan", portalUrl: "https://e-visa.gov.uz/", processingTime: "2–3 business days", fee: "USD 20", onlineVerify: true, docs: ["Passport", "Photo"] },
  { code: "KZ", name: "Kazakhstan", region: "Central Asia", portalName: "Visa-Migration Portal", portalUrl: "https://www.vmp.gov.kz/", processingTime: "5 business days", fee: "USD 60", onlineVerify: true, docs: ["Passport", "Invitation code", "Photo"] },
  { code: "EG", name: "Egypt", region: "Africa", portalName: "Egypt e-Visa", portalUrl: "https://visa2egypt.gov.eg/", processingTime: "5–7 business days", fee: "USD 25", onlineVerify: true, docs: ["Passport", "Itinerary", "Hotel booking"] },
  { code: "MA", name: "Morocco", region: "Africa", portalName: "Acces Maroc eVisa", portalUrl: "https://www.acces-maroc.ma/", processingTime: "1–3 business days", fee: "MAD 770", onlineVerify: true, docs: ["Passport", "Photo", "Supporting visa if applicable"] },
  { code: "KE", name: "Kenya", region: "Africa", portalName: "Kenya eTA", portalUrl: "https://www.etakenya.go.ke/", processingTime: "3 business days", fee: "USD 30", onlineVerify: true, docs: ["Passport", "Photo", "Hotel & flight"] },
  { code: "TZ", name: "Tanzania", region: "Africa", portalName: "Tanzania eVisa", portalUrl: "https://visa.immigration.go.tz/", processingTime: "7–10 business days", fee: "USD 50", onlineVerify: true, docs: ["Passport", "Photo", "Return ticket"] },
  { code: "ZA", name: "South Africa", region: "Africa", portalName: "DHA eVisa", portalUrl: "https://ehome.dha.gov.za/epermit", processingTime: "7–14 business days", fee: "ZAR 425", onlineVerify: true, docs: ["Passport", "Bank statement", "Yellow fever cert if applicable"] },
  { code: "BR", name: "Brazil", region: "South America", portalName: "Brazil eVisa VFS", portalUrl: "https://brazil.vfsevisa.com/", processingTime: "5 business days", fee: "USD 80.90", onlineVerify: true, docs: ["Passport", "Photo", "Bank statement"] },
].map((c) => ({
  ...c,
  steps: c.steps ?? [
    `Open ${c.portalName}`,
    "Select Tourist / Short-Stay category",
    "Auto-fill applicant passport details",
    "Attach required supporting PDFs",
    "Pause for human approval before submit",
  ],
}));

export interface ParsedMrz {
  fullName?: string | undefined;
  passportNumber?: string | undefined;
  nationality?: string | undefined;
  dob?: string | undefined;
  expiryDate?: string | undefined;
  issueCountry?: string | undefined;
}

/** Parse standard TD3 2-line passport MRZ (44 chars per line) or key-value passport text. */
export function parsePassportInput(raw: string): ParsedMrz {
  const lines = raw.trim().split(/\r?\n/).map((l) => l.trim().toUpperCase()).filter(Boolean);
  const mrz1 = lines.find((l) => /^P<[A-Z]{3}/.test(l) && l.length >= 20);
  const mrz2 = lines.find((l) => l !== mrz1 && /^[A-Z0-9<]{20,}$/.test(l) && /\d{6}/.test(l));

  if (mrz1 && mrz2) {
    const issueCountry = mrz1.slice(2, 5).replace(/</g, "");
    const namePart = mrz1.slice(5).split("<<");
    const surname = (namePart[0] ?? "").replace(/<+/g, " ").trim();
    const given = (namePart.slice(1).join(" ") ?? "").replace(/<+/g, " ").trim();
    const fullName = [given, surname].filter(Boolean).join(" ");
    const passportNumber = mrz2.slice(0, 9).replace(/</g, "");
    const nationality = mrz2.slice(10, 13).replace(/</g, "");
    const fmtDate = (yyMMdd: string, future = false) => {
      if (!/^\d{6}$/.test(yyMMdd)) return "";
      const yy = Number(yyMMdd.slice(0, 2));
      const mm = yyMMdd.slice(2, 4);
      const dd = yyMMdd.slice(4, 6);
      const year = future ? 2000 + yy : yy > 30 ? 1900 + yy : 2000 + yy;
      return `${year}-${mm}-${dd}`;
    };
    const dob = fmtDate(mrz2.slice(13, 19), false);
    const expiryDate = fmtDate(mrz2.slice(21, 27), true);
    return { fullName, passportNumber, nationality, dob, expiryDate, issueCountry };
  }

  // Fallback key-value extraction
  const pick = (re: RegExp) => raw.match(re)?.[1]?.trim();
  return {
    fullName: pick(/(?:name|full name)[:\s]+([A-Za-z\s.-]{3,})/i),
    passportNumber: pick(/(?:passport(?:\s*no\.?|\s*number)?)[:\s]+([A-Z0-9]{6,12})/i),
    nationality: pick(/(?:nationality|citizen)[:\s]+([A-Za-z\s]{2,})/i),
    dob: pick(/(?:dob|date of birth|birth)[:\s]+(\d{4}-\d{2}-\d{2}|\d{2}[/-]\d{2}[/-]\d{4})/i),
    expiryDate: pick(/(?:expiry|expires|valid until)[:\s]+(\d{4}-\d{2}-\d{2}|\d{2}[/-]\d{2}[/-]\d{4})/i),
    issueCountry: pick(/(?:issue country|issuing)[:\s]+([A-Za-z\s]{2,})/i),
  };
}

/** Exact Schengen 90/180-day rolling window calculator. */
export function calculateSchengenDays(
  trips: { entryDate: string; exitDate: string }[],
  referenceDate = new Date().toISOString().slice(0, 10)
): { usedDays: number; remainingDays: number; overstayDays: number; windowStart: string } {
  const ref = new Date(referenceDate + "T00:00:00Z");
  const windowStartDate = new Date(ref);
  windowStartDate.setUTCDate(windowStartDate.getUTCDate() - 179);
  const daySet = new Set<string>();

  for (const t of trips) {
    if (!t.entryDate || !t.exitDate) continue;
    const start = new Date(t.entryDate + "T00:00:00Z");
    const end = new Date(t.exitDate + "T00:00:00Z");
    if (isNaN(start.getTime()) || isNaN(end.getTime()) || end < start) continue;
    const cur = new Date(Math.max(start.getTime(), windowStartDate.getTime()));
    const limit = new Date(Math.min(end.getTime(), ref.getTime()));
    while (cur <= limit) {
      daySet.add(cur.toISOString().slice(0, 10));
      cur.setUTCDate(cur.getUTCDate() + 1);
    }
  }
  const usedDays = daySet.size;
  return {
    usedDays,
    remainingDays: Math.max(0, 90 - usedDays),
    overstayDays: Math.max(0, usedDays - 90),
    windowStart: windowStartDate.toISOString().slice(0, 10),
  };
}

export function generateVisaA4Pdf(opts: {
  title: string;
  subtitle: string;
  body: string;
  meta?: Record<string, string>;
  filename?: string;
}) {
  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
  const w = doc.internal.pageSize.getWidth();
  let y = 20;

  doc.setFillColor(10, 132, 255);
  doc.rect(0, 0, w, 14, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(10);
  doc.setFont("helvetica", "bold");
  doc.text("VISAHOBe eVISA WORKSPACE · OFFICIAL A4 DOCUMENTATION", 15, 9);

  y = 28;
  doc.setTextColor(20, 20, 28);
  doc.setFontSize(18);
  doc.text(opts.title, 15, y);
  y += 7;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(10.5);
  doc.setTextColor(95, 100, 115);
  doc.text(opts.subtitle, 15, y);
  y += 8;

  if (opts.meta && Object.keys(opts.meta).length > 0) {
    doc.setDrawColor(220, 224, 232);
    doc.setFillColor(246, 248, 252);
    const entries = Object.entries(opts.meta);
    const boxH = Math.ceil(entries.length / 2) * 8 + 8;
    doc.roundedRect(15, y, w - 30, boxH, 2, 2, "FD");
    doc.setFontSize(9.5);
    entries.forEach(([k, v], idx) => {
      const col = idx % 2 === 0 ? 19 : w / 2 + 4;
      const rowY = y + 7 + Math.floor(idx / 2) * 8;
      doc.setFont("helvetica", "bold");
      doc.setTextColor(70, 75, 90);
      doc.text(`${k}:`, col, rowY);
      doc.setFont("helvetica", "normal");
      doc.setTextColor(20, 20, 28);
      doc.text(String(v || "—").slice(0, 38), col + 32, rowY);
    });
    y += boxH + 10;
  }

  doc.setFont("helvetica", "normal");
  doc.setFontSize(10.5);
  doc.setTextColor(28, 30, 38);
  const lines = doc.splitTextToSize(opts.body, w - 30);
  for (const line of lines) {
    if (y > 275) {
      doc.addPage();
      y = 20;
    }
    doc.text(line, 15, y);
    y += 5.6;
  }

  doc.setFontSize(8.5);
  doc.setTextColor(130, 135, 150);
  doc.text(`Generated by VisaHOBe AI Agent Workspace · ${new Date().toISOString().slice(0, 10)}`, 15, 287);

  doc.save(opts.filename || "coarena-evisa-document.pdf");
}
