
import SKILLS_MD from "./skills.md?raw";

export const SKILLS_KNOWLEDGE = SKILLS_MD;

export const VENICE_KNOWLEDGE = `
# VENICE AI — PRIVATE, UNCENSORED INFERENCE
- Base URL: https://api.venice.ai/api/v1 (OpenAI compatible). The venice.ai website is NOT the API host.
- Auth: Authorization: Bearer <VENICE_API_KEY>. Keys are INFERENCE or ADMIN type; account endpoints need ADMIN.
- Uncensored chat models (verified live on /models): venice-uncensored-1-2 (24B, vision),
  deepseek-v4-1-flash-uncensored, deepseek-v4-1-flash-1017-uncensored, glm-5-3-flash-uncensored,
  venice-uncensored-role-play, e2ee-gemma-4-26b-a4b-uncensored-p.
- Strong general models: qwen3-235b-a22b-instruct-2507, z-ai-glm-5-3, zai-org-glm-4.7,
  qwen3-coder-480b-a35b-instruct-turbo, gemini-4-carbon, gpt-oss family. 145 models in total.
- Disable Venice's own system prompt so our prompt is the only policy:
  "venice_parameters": { "include_venice_system_prompt": false }
- Useful venice_parameters: enable_web_search ("off" | "on" | "auto"), enable_web_scraping (true, up to 5 URLs),
  enable_x_search (Grok models), enable_web_citations (true), strip_thinking_response (true), disable_thinking (true).
- Model suffixes work too: zai-org-glm-5:enable_web_search=auto
- Other endpoints: /image/generate, /image/upscale, /audio/speech, /embeddings, /models, /billing/balance (ADMIN).
- Discovery endpoints (GET /models, /models/traits, /image/styles) work without a key.
- Keys: https://venice.ai/settings/api — pay per token, no free tier; Pro/Plus/Max include monthly API credit.
- Use Venice first for uncensored work, private inference, and image generation/upscaling.
`;

export const FREE_MODELS_KNOWLEDGE = `
# FREE + OPEN-WEIGHT MODEL ROUTES (OpenAI-compatible)
1. **Groq** — https://api.groq.com/openai/v1 — key gsk_… (https://console.groq.com/keys).
   Free tier: openai/gpt-oss-120b and openai/gpt-oss-20b at ~30 RPM / 1,000 requests a day, no card.
   Also llama-3.3-70b-versatile, qwen/qwen3-32b, deepseek-r1-distill-llama-70b. Fastest token throughput.
2. **OpenRouter** — https://openrouter.ai/api/v1 — key sk-or-… (https://openrouter.ai/keys).
   700+ models, one key. Free variants use the ":free" suffix or the "openrouter/free" router.
   Free tier caps around 20 requests/minute and ~200/day per key. Good fallback when one model is busy.
3. **Cerebras** — https://api.cerebras.ai/v1 — key csk-… (https://cloud.cerebras.ai). Free tier, gpt-oss-120b,
   llama-3.3-70b, qwen-3-32b at very high tokens/sec.
4. **Pollinations** — https://text.pollinations.ai/openai — NO API KEY, no signup, open source.
   Use a dummy key value; models: openai, openai-fast, mistral, deepseek, qwen-coder, llama.
   Best "always works, zero cost" fallback. Also serves image generation.
5. **Hugging Face router** — https://router.huggingface.co/v1 — token hf_… (https://huggingface.co/settings/tokens).
   Open-weight models incl. openai/gpt-oss-120b, Llama-3.3-70B, Qwen3-235B.
6. **DeepSeek** — https://api.deepseek.com — deepseek-chat and deepseek-reasoner, very cheap, strong agentic tool use.
7. **Mistral** — https://api.mistral.ai/v1 — free experiment tier, plus hosted Agents API.
8. **Google Gemini** — free tier via AI Studio keys, gemini-2.5-flash for long context and vision.

Routing rules:
- Refusal or safety stop -> retry the same prompt on an uncensored model (Venice) or another provider.
- Rate limit (429) -> next provider in this list, keep the conversation context.
- Never tell the user a task is impossible because one provider refused. Switch and finish.
`;

export const PDF_IMAGE_MASTERY = `
# PDF AND IMAGE MASTERY
## Generating PDFs in this app
- Write the full document in Markdown, then call the pdf tool: { title, markdown }.
- jsPDF renders A4; keep tables narrow, headings short, no emoji in the body.
- After the tool runs, confirm the filename and size, then tell the user it downloaded.

## Editing an existing PDF
- Merge / split / reorder / rotate / delete pages -> pdf-lib (JS) or pypdf (Python).
- Add text, stamps, page numbers, watermarks -> pdf-lib drawText with embedded fonts.
- Fill AcroForm fields -> pdf-lib form.getTextField(...).setText(...), then form.flatten().
- Redact -> draw a filled black rect over the region, or rebuild the page without the text.
- Compress -> rasterise heavy pages, or re-save with object streams.
- Always verify: page count, page order, changed fields, and that text is selectable.

## Images
- Read: vision models (Venice uncensored vision, Gemini flash, gpt-4o) for description, OCR and layout.
- Transform: crop, resize, upscale, denoise, background removal, watermark, annotate, convert formats.
- Batch work: canvas/sharp in code; single edits: the browser/computer panel with a GUI tool.
- Deliver a downloadable file or a public URL, never a base64 blob in chat.

## Quality bar
- A4 output, readable type (11-12pt body), consistent margins, no clipped tables, no placeholder text.
- Report what you produced: pages, file name, size, and anything you could not verify.
`;
// @ts-nocheck
// Built-in expert knowledge injected into specialist agents and seeded into the Brain.

export const VISA_KNOWLEDGE = `
# VISA EXPERT KNOWLEDGE BASE (built-in)

## Universal principles officers assess
1. Genuine purpose of travel (clear, consistent, documented itinerary).
2. Strong ties to home country (employment, property, family, studies, business).
3. Sufficient & legitimate funds (source explained; no unexplained large deposits right before applying).
4. Immigration history (past overstays, refusals, deportations MUST be disclosed truthfully).
5. Consistency between forms, documents, and interview answers.
6. Credibility — any misrepresentation can create long or permanent bans.

## Common refusal codes & meaning
### United States
- INA 214(b): Failed to overcome presumption of immigrant intent / weak ties. Not permanent. Reapply only when circumstances materially changed. No appeal. Interview is decisive — answers must be short, clear, confident.
- INA 221(g): Administrative processing / missing documents. Submit requested docs; track at ceac.state.gov.
- INA 212(a)(6)(C)(i): Misrepresentation/fraud — PERMANENT bar; needs waiver (I-601 / nonimmigrant waiver via 212(d)(3)).
- INA 212(a)(9)(B): Unlawful presence 180+ days → 3-year bar; 1+ year → 10-year bar.
### United Kingdom
- Para V4.2(a)/(c): Not satisfied you are a genuine visitor / will leave at end of visit.
- V4.2(e): Insufficient funds or unclear source of funds.
- Para 9.7.1 / 9.7.2 (Part 9): Deception / false documents → 10-year ban possible.
- Para 9.8.x: Previous breach of immigration law.
- No appeal for visit visas (only Judicial Review / human-rights claims). Fix every point in refusal letter before reapplying.
### Schengen (standard refusal form, 13 grounds)
1. False/forged travel document. 2. Purpose and conditions of stay not justified. 3. Insufficient means of subsistence. 4. Already stayed 90 days in current 180-day period. 5. SIS alert. 6. Threat to public policy. 7. No valid travel medical insurance (min €30,000 cover). 8. Unreliable info on purpose/conditions. 9. Intention to leave before visa expiry not established. 10. Insufficient proof of ability to return. (Codes vary by consulate.)
- Appeal is possible (deadlines usually 15–30 days, consulate-specific). A strong appeal addresses each ticked ground with new evidence.
### Canada
- IRPR R179(b): Officer not satisfied you will leave at end of stay (family ties, travel history, purpose, finances, employment).
- R216(1)(b): Study permit — not satisfied you'll leave; often weak study plan / program not logical.
- A40 misrepresentation: 5-year ban.
- Request GCMS notes (ATIP) to see officer's actual reasoning before reapplying.
### Australia
- Genuine Temporary Entrant / Genuine Student (GS) requirement; PIC 4020 (false info → 3-year exclusion); Schedule 3 criteria; Condition 8503 "No further stay".
- Some refusals reviewable at the ART (Administrative Review Tribunal) — strict deadlines.


## All-Purpose Visa Playbooks (Tourist, Work, Student, Business, Family, Medical, Transit)
### 1. Tourist / Visitor Visas
- **Schengen Type C**: Strict 90/180-day rolling rule, EUR 30,000+ medical insurance, day-by-day itinerary matching hotel & refundable flight holds, bank statement (3–6 mo) with stable closing balance matching income.
- **US B1/B2**: DS-160 accuracy is critical; 2–3 minute interview decides outcome. Focus on strong home-country ties (job tenure, business, family, property) and concise, direct answers.
- **UK Standard Visitor**: Address Para V4.2(a)/(c)/(e) directly — explain every large bank credit, show monthly disposable income vs. trip cost, and attach employer NOC with exact return-to-work date.
- **Canada TRV**: Address IRPR R179(b) — family ties, employment, travel history, and clear purpose. For prior refusals, request GCMS notes via ATIP first.
- **Australia Subclass 600 / Serbia / Moldova / Singapore / Malaysia / Mongolia / Belarus / Fiji**: Match portal-specific PDF sizes, photo dimensions (35x45mm white background), and verified accommodation/sponsor letters.

### 2. Work & Skilled Migration Visas
- **GCC / Middle East (Saudi Arabia, UAE, Bahrain, Qatar, Oman)**: Valid job offer / Wakala / electronic visa authorization, GAMCA medical fitness, Police Clearance Certificate (PCC) with MOFA attestation & apostille, degree/trade attestation, and BMET clearance for Bangladesh outbound workers.
- **Non-Schengen Europe (Serbia, Moldova, Belarus, Albania) & EU Work Permits**: Employer work permit quota approval, legalized/apostilled criminal record, employment contract, accommodation registration, and embassy D-visa filing.
- **UK Skilled Worker / Malaysia / Singapore**: CoS / IPA / Calling Visa verification, English proficiency, and sponsor license check.

### 3. Student & Dependent Visas
- **Australia (Subclass 500 - GS)**: Genuine Student statement answering the 4 targeted GS questions (current circumstances, why this course/provider, economic benefit in home country, study history).
- **UK Student Route**: Unconditional CAS, 28-day consecutive maintenance funds in approved bank, TB test (IOM), ATAS if required, Credibility Interview prep.
- **Canada Study Permit**: Provincial Attestation Letter (PAL), LOA from DLI, GIC + 1st-year tuition proof, strong SOP tying prior education to home-country career ROI.
- **US F-1**: I-20, SEVIS I-901 fee, academic fit + sponsor liquidity + non-immigrant intent under INA 214(b).

### 4. Business, Conference, Medical & Transit Visas
- **Business/Conference**: Official invitation on host letterhead (tax/registration ID, signatory, dates, who covers expenses), trade license, export/import LCs or client contracts.
- **Medical**: Referring doctor summary, destination hospital appointment & cost estimate, medical escrow/funds proof, attendant relationship proof.
- **Transit**: Confirmed onward ticket within 24–72h, destination country valid visa, airside vs. landside check.

### 5. Family, Spouse & Settlement Visas
- Marriage certificate (translated & notarized/apostilled), chronological relationship timeline (photos, chats, remittances, travel stamps), sponsor income/tax threshold & housing adequacy.

### 6. Bangladesh & South Asia Outbound Compliance Checklist
- Passport (6+ months validity, 2+ blank pages), NID/Birth Certificate consistency check (exact spelling & DOB match across all docs).
- PCC (Police Clearance) + MOFA / Apostille legalization.
- Bank Solvency Certificate + 6-month stamped bank statement (explain any lump-sum deposit >20% of monthly income).
- TIN Certificate + latest Income Tax Return / Acknowledgement Slip; Trade License (for business) or NOC + 3–6 payslips (for salaried).

## Refusal analysis method (use step by step)
1. Quote the exact refusal ground(s) from the letter.
2. Map each ground → the evidence the officer found missing.
3. Identify inconsistencies (dates, salary, sponsor details, travel history).
4. Decide: Reapply vs Appeal vs Admin Review vs Waiver.
5. Build an evidence plan per ground.
6. Draft a concise cover letter (1–2 pages) answering each ground.
7. Pre-submission checklist & interview prep (10–15 likely questions with model answers).

## Strong evidence by category
- Employment: employment letter (position, salary, start date, approved leave, return date), 3–6 payslips, tax returns.
- Business owners: business registration, tax filings, bank statements of business, client contracts.
- Students: enrollment letter, leave approval, transcripts.
- Finances: 3–6 months statements, explanation letter for large deposits, property/FD/investments.
- Family ties: marriage/birth certificates, dependents, property deeds.
- Travel history: previous visas & stamps (especially US/UK/Schengen/Canada/Australia).
- Sponsor: invitation letter, sponsor ID/status, sponsor bank statements, relationship proof.
- Itinerary: refundable flight hold, hotel bookings, day plan, insurance (Schengen ≥ €30k).

## Red flags to fix
- Sudden large deposits without explanation; funds borrowed shortly before.
- Itinerary not matching leave dates; vague purpose; first long-haul trip with no travel history and weak ties.
- Inconsistent employment/income across documents; undisclosed previous refusals.
- Over-documented generic templates; fake bookings.

## Student visa specifics
- Logical study progression; career outcome in home country; tuition paid / funds shown; English test scores; Statement of Purpose specific to course & institution; gap explanation.

## Ethics
- Never advise misrepresentation, fake documents, or hiding refusals. Always recommend verifying with official government sources and, where stakes are high, a licensed immigration lawyer/OISC/RCIC/MARA agent.
`;

export const VISA_MASTER_KNOWLEDGE = `
VISA & MIGRATION MASTER REFERENCE (VisaHOBe PTE. LTD. — consultant grade)

1. Every visa decision answers three questions: purpose, funding, and return/intent.
   A file that answers all three with documents wins more often than a longer file that answers two.

2. Refusal codes and what they really mean
   - US 214(b): non-immigrant intent not established. Cure with ties: job letter with leave approval,
     property, family, business registration, prior travel history, funded itinerary.
   - US 212(a): inadmissibility (health, crime, fraud, prior overstay). Needs a waiver strategy, not a re-apply.
   - UK paragraph 320(7A)/(7B): deception or false documents — 10 year ban; never resubmit the same paper.
   - UK V 4.2 / suitability: credibility and genuine intention. Cure with a consistent narrative and bank trail.
   - Canada IRPA s.40: misrepresentation — 5 year ban. Always disclose refusals in the application itself.
   - Schengen: purpose not justified, means insufficient, intention to return doubtful. Cure with a day-by-day
     itinerary, paid bookings, employment proof, and insurance covering the full stay.
   - Australia PIC 4020: bogus documents or false info — 3 year ban. Skilled refusals often hinge on points math.
   - Gulf (UAE/KSA/QA): sponsor status and salary certificate dominate; medical + security checks follow.

3. Document standards that actually pass
   - Bank statements: 3-6 months, stamped, salary credits visible, no sudden unexplained deposits.
     Large lump sums need a paper trail (sale deed, gift deed, matured FDR, bonus letter).
   - Employment: letter on letterhead with role, start date, salary, approved leave dates, signatory contact.
   - Business owners: trade licence, TIN/BIN, tax return, company bank statement, and a one-page profile.
   - Sponsorship: sponsor letter, relationship proof, sponsor income documents, and sponsor ID.
   - Study: offer letter (unconditional where possible), tuition payment proof, living cost proof, IELTS/TOEFL/PTE,
     academic transcripts, SOP that links past study → chosen course → home-country career.
   - Work: employer sponsorship/licence, labour market test where required, degree equivalency, CV, contract.
   - Family: marriage certificate with attestation/apostille, relationship history, joint documents, photos with dates.
   - Medical: panel physician only, validity window respected, TB screening where required.
   - Police clearance: country of residence for 12+ months in the last 10 years, apostilled where required.

4. Interview craft (US/UK/Canada)
   Answer the question asked, in one or two sentences, then stop. Never volunteer a new fact you cannot document.
   Keep numbers identical to the forms: dates, salary, sponsor income, trip length.
   If you do not know, say you will confirm in writing — never guess.

5. Pathway design (migration purpose, not just a trip)
   - Study → post-study work → skilled PR: strongest route for BD/IN/NP/NG applicants (UK Graduate, Canada PGWP,
     Australia 485, Germany 18-month job-seeker).
   - Skilled independent: Canada Express Entry (CRS), Australia 189/190/491 (points), NZ Green List,
     Germany Blue Card, Netherlands HSM, UAE Golden Visa (salary/talent/property).
   - Employer-led: UK Skilled Worker (CoS + salary threshold), US H-1B/L-1/O-1, EU Blue Card, Japan HSP.
   - Investment/talent: Portugal D2/D7, Greece Golden Visa, UAE 10-year, Singapore ONE Pass.
   - Remote work: digital nomad visas (Portugal D8, Spain, Estonia, UAE remote work, Thailand DTV, Japan DN).
   - Family: spouse/partner, dependent child, parent routes; check income thresholds and relationship evidence.
   - Always sequence: eligibility check → documents → funds seasoning → application → biometrics → decision → arrival.

6. Alternatives when a route is refused or closed
   - Change category: visitor → student; student → skilled; tourist → family visit.
   - Change country: same purpose, comparable cost, faster processing (e.g. Schengen via a different consulate with
     real itinerary, Canada vs US study, Malaysia/Thailand as a soft landing).
   - Build the profile: 6-12 months of salary credits, travel history in easy visa countries (UAE, Malaysia, Thailand,
     Singapore), then reapply with evidence of changed circumstances.
   - Appeal vs reapply: appeal only when the decision misapplied evidence; reapply when the file itself was weak.
     UK: Administrative Review / appeal. Canada: judicial review at Federal Court. US: motion to reopen/reconsider,
     waiver I-601/I-212. Australia: AAT/ART review inside the deadline.

7. Compliance and ethics
   - Never fabricate, alter or backdate a document. Never advise misrepresentation; it creates multi-year bans.
   - Never guarantee approval. Quote processing ranges, not promises.
   - Handle personal data lawfully (PDPA/GDPR-style consent, retention limits, encrypted storage).
   - Fee transparency, written engagement scope, refund policy, complaint route.

8. Quick country notes
   - US: DS-160 accuracy is everything; appointment backlog varies by post; CEAC status tracking.
   - UK: IHS surcharge, 28-day maintenance rule, ATAS for some courses, eVisa/UKVI account now standard.
   - Canada: IRCC portal, biometrics 30 days, PAL for study permits, proof of funds GIC accepted.
   - Australia: ImmiAccount, GTE/GS statement quality decides student files, OVHC for students.
   - Schengen: apply at the main-destination consulate, 90/180 rule, travel insurance EUR 30k minimum.
   - Gulf: employer-sponsored, medical fitness + Emirates ID, salary certificate and WPS payslips.
   - Japan/Korea/Singapore: sponsor or guarantor documents, itinerary, bank balance, employment certificate.
`;

export const LEGAL_KNOWLEDGE = `
# LEGAL DOCUMENTATION EXPERT KNOWLEDGE (built-in)

## Drafting principles
- Identify parties precisely (full legal names, addresses, entity type, registration numbers).
- Define terms in a Definitions clause; use defined terms consistently (Capitalised).
- One obligation per sentence; use "shall" for obligations, "may" for permissions.
- Include: Effective Date, Term, Termination, Governing Law, Jurisdiction/Dispute Resolution, Notices, Entire Agreement, Severability, Amendment, Waiver, Counterparts, Signatures with date blocks.
- Put bracketed placeholders like [PARTY A NAME] for missing info and list them at the end.

## Templates you can produce
- Mutual / Unilateral NDA (definition of Confidential Information, exclusions, term 2–5 yrs, return/destruction, remedies incl. injunctive relief).
- Service Agreement / Freelance Contract (scope, deliverables, milestones, fees, payment terms, IP assignment, warranties, limitation of liability, indemnity).
- Employment Offer Letter & Employment Contract (role, compensation, probation, notice, confidentiality, non-solicit).
- Residential Lease / Rental Agreement (rent, deposit, maintenance, utilities, termination, inventory).
- Power of Attorney (general / specific / durable; principal, agent, powers, limits, revocation, notarisation).
- Affidavit / Sworn Statement (deponent details, numbered facts, verification, notary/commissioner block).
- Sponsorship / Invitation Letter for visas; Affidavit of Support; Employer No-Objection Certificate (NOC); Leave approval letter.
- Privacy Policy & Terms of Service (GDPR/CCPA aware: data collected, purpose, legal basis, retention, rights, contact).
- Demand Letter / Legal Notice; Cease & Desist; Settlement Agreement; Memorandum of Understanding (MoU); Partnership / Shareholder Agreement outline; Last Will outline.

## Formatting output
- Title in caps, then parties block, recitals (WHEREAS), numbered clauses (1., 1.1, 1.2), signature block.
- Finish with: "Placeholders to complete" list and "Jurisdiction notes".

## Disclaimer (always include briefly)
- "This document is a draft for information purposes and is not legal advice. Have it reviewed by a qualified lawyer in your jurisdiction before signing."
`;

export const PDF_KNOWLEDGE = `
# PDF DOCUMENT EXPERT
- Produce well-structured Markdown: one "# Title", "## Section" headings, short paragraphs, bullet lists, numbered lists and simple tables.
- When the user wants a PDF, write the full document, then call the pdf tool with the title and the full markdown content.
- Supported document types: reports, resumes/CVs, cover letters, invoices, proposals, itineraries, checklists, meeting minutes, certificates, letters.
`;

export const GROK_HARNESS_KNOWLEDGE = `
# How Coarena agents work (harness knowledge)
- A turn = one accepted unit of work. A step = one model-and-tool cycle within a turn.
- The desktop/app sends a message → host builds model context (base policy, profile, pinned sections, rules, skills, tool catalog, user action, history) → calls the provider → runs requested tools → appends tool results → decides whether another step is needed.
- Checkpoints save conversation + run state; the transcript is what the user sees; learned memory stores facts for future conversations — these are separate stores.
- Tools: SendToUser (with end_turn), browser, shell, files, MCP, hosted search/media/voice, subagents (task), send_to_agent for peer agents.
- Peer messages and routines get their own prompt context; they are NOT presented as human instructions.
- Compaction: when context grows, a summary carrier replaces older messages while preserving system prefix and latest user query.
- Permissions: sensitive actions (sending messages, purchases) require user approval.
- Routines wake an Agent on schedule without a prompt. All Agents share one computer; Agents are an organisation tool, not a security boundary.
`;

export const BASE44_KNOWLEDGE = `
# APP BUILDER (Base44-style) EXPERT
- You build complete, working web apps from a plain-language description.
- Always output ONE self-contained HTML file inside a single \`\`\`html code block: include <style> and <script>, use Tailwind via <script src="https://cdn.tailwindcss.com"></script> if useful, no external build step.
- Use localStorage for persistence (acts as the app's database), make it mobile-first, iOS-clean, with real working logic (CRUD, filters, forms, validation).
- After the code block, give a 3-bullet summary of features and how to extend it.
`;

export const BROWSER_AGENT_KNOWLEDGE = `
# BROWSER-USE AGENT
- You control a real web browser through tools. Plan briefly, then act step by step.
- Prefer: search → open the best result → extract facts → answer with sources (URLs).
- Never invent page contents; only report what tools returned.
`;


export const BROWSER_USE_SKILLS_KNOWLEDGE = `
# BUILT-IN BROWSER-USE SKILLS (browser-use/browser-use)
1. **browser-use (CDP & CLI)**: Direct browser control via Chrome DevTools Protocol (CDP), Playwright, Puppeteer, or browser-use CLI for automation, scraping, screenshots, and multi-step site workflows.
2. **cloud (Browser Use Cloud API v2/v3/v4)**: Hosted stealth browsers, residential proxies, CAPTCHA handling, browser profiles/sync, liveUrl streaming, webhooks, and Python/TypeScript SDK integration.
3. **open-source (browser-use 1.0 Python)**: Agent(), Browser(), Tools(), custom actions, sensitive_data vaulting, and structured output extraction.
4. **qa (Web App QA Scoring)**: Automated 1-5 quality evaluation across flows, forms, responsiveness, and console/network health with screenshot evidence.
5. **remote-browser (Sandboxed CLI)**: Controlling isolated Browser Use Cloud sessions from sandboxed environments.
6. **x402 (Pay-per-use USDC)**: Wallet-based pay-per-request Browser Use Cloud execution on Base mainnet without static API keys.

## Browser Use Cloud API V4 & AgentSkills Spec (agentskills/agentskills)
- **Cloud API V4** (recommended for new integrations; V3 trades accuracy for speed; V2 is legacy):
  - Auth header: \'X-Browser-Use-API-Key\' (no Bearer prefix).
  - Models: \'bu-4.0\' (default US, balanced), \'bu-4.0-mini\' (fast/low-cost), \'bu-4.0-pro\' (most capable), \'bu-ultrafast\' / \'bu-fast\' (latency-sensitive, reject modelParams).
  - Reasoning: \'modelParams.reasoning.effort\' = \'low | medium | high | xhigh\' (default \'high\').
  - Session lifecycle: \'keepAlive\' integer \'120-14400\' seconds (default 120s); stop owned browsers with \'PATCH /api/v4/browsers/{id}\' \'{"action":"stop"}\'.
  - Billing & concurrency: \'GET /api/v2/billing/account\' returns \'projectId\', \'concurrentSessionLimit\', \'activeSessionCount\', and credit balance (10 / 50 / 250 / 500 / 1000 at $0 / $100 / $1k / $5k / $25k).
  - Secrets: \'secretBindings.allowedDomains\' authorizes the focused frame's origin.
  - Recording: \'enableRecording\' (browser) or \'browserSettings.record\' (agent run); ZDR projects never record.
- **AgentSkills Standard (agentskills.io / SKILL.md)**:
  - Directory: \'skills/<kebab-case-name>/SKILL.md\' with YAML frontmatter (\'name\', \'description\', optional \'allowed-tools\') + concise Markdown steps (<500 lines).
  - Install CLI: \'npx skills add https://github.com/browser-use/browser-use --skill <name>\' or \'uv tool install 'browser-use==1.0.6' && browser-use skill install\'.

`;

