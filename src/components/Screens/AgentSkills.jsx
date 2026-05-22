import { useState, useRef } from 'react';

// ── Domain & type styling ─────────────────────────────────────────────────────
const DOMAIN_STYLE = {
  'GST Compliance':       { pill: 'bg-blue-100 text-blue-700 border border-blue-200',    icon: 'bg-blue-600',   card: 'border-blue-100' },
  'Finance':              { pill: 'bg-orange-100 text-orange-700 border border-orange-200', icon: 'bg-orange-500', card: 'border-orange-100' },
  'Sales and Management': { pill: 'bg-teal-100 text-teal-700 border border-teal-200',    icon: 'bg-teal-600',   card: 'border-teal-100' },
};

const TYPE_STYLE = {
  'Agentic AI':          'bg-rose-100 text-rose-700 border border-rose-200',
  'Gen AI':              'bg-teal-100 text-teal-700 border border-teal-200',
  'ML Model':            'bg-purple-100 text-purple-700 border border-purple-200',
  'Sub-function Gen AI': 'bg-amber-100 text-amber-700 border border-amber-200',
};

const FILTERS = ['All', 'GST Compliance', 'Finance', 'Sales and Management'];

// ── Agent definitions ─────────────────────────────────────────────────────────
const AGENTS = [
  {
    code: 'CER',
    name: 'Compliance Exception Resolver',
    domain: 'GST Compliance',
    type: 'Agentic AI',
    description: 'Investigates every compliance block, traces root cause across SAP and portal data, looks up historical patterns, and produces a step-by-step resolution package with assigned owner and SLA.',
    triggers: ['Exception raised by dispatch gate', 'Unresolved error aging beyond SLA', 'Manual escalation from compliance team'],
    skill: {
      overview: `CER is TKM's primary compliance resolution agent. It activates whenever the dispatch gate raises a compliance block — such as an IRN failure, GSTIN mismatch, or HSN error — and autonomously traces the root cause across SAP SD tables, the IRP portal, and historical resolution records. CER does not wait for a human to diagnose the problem; it surfaces the most likely cause, retrieves the standard resolution checklist for that error type, assigns the correct resolution team with SLA, and packages everything into a single resolution card for the operations team to act on. CER learns from historical resolution patterns to improve its root cause accuracy over time.`,
      reads: ['SAP SD tables: VBRK (invoice header), VBRP (invoice line items)', 'IRP portal: IRN status, rejection codes, e-invoice schema errors', 'GSTIN portal: GSTIN active/inactive status', 'Compliance error log: current and historical exceptions', 'Resolution history: past resolutions for the same error type at the same dealer', 'Knowledge graph: entity relationships between invoices, dealers, chassis, and errors', 'HSN master: classification and rate table'],
      produces: {
        label: 'Resolution Package — structured card with root cause, checklist, assigned team, and SLA',
        example: `┌─────────────────────────────────────────────────────────────┐
│  CER Resolution Card                    TKM-CER-2026-004712 │
├─────────────────────────────────────────────────────────────┤
│  Invoice:    INV/2526/KA/004712                              │
│  Chassis:    MA3FJEB1S00004712                               │
│  Dealer:     Virat Toyota, Bangalore                         │
│  Error:      IRN Pending — IRP portal timeout (Code 2150)   │
├─────────────────────────────────────────────────────────────┤
│  Root Cause  NIC portal high-load timeout (10–12am window)  │
│  Confidence  87%  (matches 14 similar events; last: 14-Mar) │
├─────────────────────────────────────────────────────────────┤
│  Resolution Steps                                            │
│  1. Retry IRN generation via IRP portal (immediate)          │
│  2. If retry fails: raise NIC helpdesk ticket (1800-103-4786)│
│  3. Update SAP billing doc once IRN received (T-code VF02)  │
├─────────────────────────────────────────────────────────────┤
│  Assigned To  Billing Team · billing.team@tkm.co.in         │
│  SLA          Resolve within 2 hours · Auto-escalate: Yes   │
│  Severity     Hard Block — dispatch prevented               │
└─────────────────────────────────────────────────────────────┘`,
      },
      sla: 'Initial diagnosis and resolution package generated within 90 seconds of trigger. Assigned team notified immediately via automated email.',
      cannotDo: 'CER cannot modify SAP data directly or approve invoices. All resolution steps must be executed by the assigned human team. CER can recommend but cannot act.',
    },
  },
  {
    code: 'IRA',
    name: 'Invoice Reconciliation Agent',
    domain: 'GST Compliance',
    type: 'Agentic AI',
    description: 'Autonomously downloads government portal data, matches every invoice against platform data, classifies discrepancies as eligible, ineligible, or exempted, and produces a reconciliation report.',
    triggers: ['Monthly GSTR reconciliation cycle', 'Manual trigger from taxation team', 'New government portal data available'],
    skill: {
      overview: `IRA handles TKM's monthly invoice reconciliation process — the mandatory matching of invoices filed with the GST network against what appears in GSTR-2A and GSTR-2B. This process, when done manually, takes the TKM taxation team several days. IRA completes it autonomously by downloading GSTR-2A/2B data from the government portal, matching each record against TKM's own invoice data, classifying every discrepancy as eligible for ITC, ineligible, or exempted under a circular, and generating a fully formatted reconciliation report ready for human review. IRA also flags invoices that appear in TKM records but are absent on the portal — a common cause of ITC rejections.`,
      reads: ["GSTR-2A portal: supplier-filed invoices as seen by TKM", "GSTR-2B portal: system-generated ITC statement", "SAP VBRK/VBRP: TKM's own invoice records", "IRP portal: IRN confirmation records", "E-Way Bill portal: EWB generation and cancellation records", "GST council notifications: exemption circulars relevant to current period", "Knowledge graph: entity linkage between supplier GSTIN and invoice records"],
      produces: {
        label: 'Reconciliation Report — matched, mismatched, and missing invoice summary with ITC classification',
        example: `┌─────────────────────────────────────────────────────────────┐
│  IRA Reconciliation Report — May 2026          IRA-2026-005 │
├─────────────────────────────────────────────────────────────┤
│  Period:         May 2026 (01-May to 31-May)                 │
│  Run At:         01-Jun-2026 02:15 AM                        │
│  Total Invoices: 1,847                                       │
├────────────────────────┬────────┬───────────────────────────┤
│  Category              │ Count  │ ITC Amount                │
├────────────────────────┼────────┼───────────────────────────┤
│  ✅ Matched (GSTR-2B)  │ 1,791  │ ₹14,23,18,400            │
│  ⚠️  In 2A not 2B      │    28  │ ₹    22,41,200 (at risk) │
│  ❌ Missing from portal │    18  │ ₹    14,87,600 (blocked) │
│  🔵 Exempted (Cir.172) │    10  │ ₹     4,12,800 (ok)      │
├────────────────────────┴────────┴───────────────────────────┤
│  Action Required: 46 invoices need taxation team review     │
│  Estimated ITC at Risk: ₹37,28,800                          │
└─────────────────────────────────────────────────────────────┘`,
      },
      sla: 'Full GSTR-2B reconciliation completed within 4 hours of cycle trigger. Report available in the platform by 6am on the 1st of each month.',
      cannotDo: 'IRA cannot file GST returns or post ITC journal entries in SAP. It cannot approve ITC claims. All reconciliation findings must be reviewed and actioned by the TKM taxation team before filing.',
    },
  },
  {
    code: 'AQA',
    name: 'Analytics Q&A Agent',
    domain: 'Sales and Management',
    type: 'Gen AI',
    description: 'Answers any operational or compliance question in plain language by traversing the knowledge graph and Gold tables. Returns sourced answers citing SAP document numbers, agent report IDs, and portal records.',
    triggers: ['User query via chat interface', 'Follow-up drill-down from dashboard', 'Scheduled recurring management queries'],
    skill: {
      overview: `AQA is the natural-language interface to TKM's entire compliance and sales data estate. It takes a question from a TKM manager, dealer relationship officer, or compliance analyst and answers it by traversing the knowledge graph and Gold tables, retrieving specific SAP document references, agent report IDs, and portal records to support every answer. AQA is not a generic chatbot; it is grounded in TKM's actual data and will refuse to speculate. It supports multi-turn conversations and can drill down from a high-level management summary to individual invoice lines or chassis records in a single session.`,
      reads: ['Knowledge graph: entity relationships across all platform data', 'Gold tables: pre-computed KPIs — state-wise stock, dealer performance, GST liability', 'SAP SD documents: VBRK, VBRP, LIPS, delivery records', 'IRP portal: IRN status and e-invoice records', 'FR pipeline: funding request status and exception list', 'Compliance error log: current and historical exceptions', 'Agent reports: CER resolution cards, IRA reconciliation reports, AUD evidence packages'],
      produces: {
        label: 'Sourced natural-language answer with cited references and optional drill-down links',
        example: `AQA Response — 14-May-2026 09:42 AM

Q: "How many Fortuners are stuck in West Bengal right now?"

A: There are 7 Fortuner vehicles currently stuck in the West Bengal
   pipeline as of this morning's data sync (14-May-2026 06:00 AM).

   Breakdown:
   • 3 vehicles — IRN Pending (Howrah Toyota, invoices
     INV/2526/WB/003–005)
   • 2 vehicles — SAP Interface Failure (Kolkata Central Toyota)
   • 2 vehicles — Fund Error (Durgapur Toyota)

   The IRN Pending cases are linked to the NIC portal timeout that
   affected the 10–12am window today (same pattern as 14-Mar-2026,
   resolved in 47 min by Billing Team).

   Sources: FR pipeline snapshot 06:00 AM · CER cards
   TKM-CER-2026-004689 to 004691 · SAP delivery 8000234–8000240`,
      },
      sla: 'First response within 8 seconds for standard queries. Complex multi-hop queries (cross-state, multi-period) within 20 seconds.',
      cannotDo: "AQA is strictly read-only. It cannot trigger escalations, modify data, approve invoices, or initiate any platform action. It cannot answer questions about data outside TKM's platform scope.",
    },
  },
  {
    code: 'SPA',
    name: 'Sales Projection Agent',
    domain: 'Sales and Management',
    type: 'ML Model',
    description: 'Forecasts month-end sales volume using historical monthly patterns, current FR pipeline, stock availability, and seasonal effects. More accurate than linear extrapolation.',
    triggers: ['Daily at 6am for updated month projection', 'Management query for projection via AQA', 'MTDP gap threshold crossed'],
    skill: {
      overview: `SPA generates TKM's month-end sales projection by combining three inputs: the historical monthly sales pattern for the current period drawn from 36 months of actuals, the live FR pipeline showing vehicles already in progress, and the current stock availability by state and model. SPA applies seasonal adjustment factors learned from past years to correct for period-end effects — the last 3 days of the month typically account for 18–22% of monthly volume at TKM. The output is a projection figure with a confidence band rather than a single number, which allows management to plan for both the upside and downside scenario.`,
      reads: ['Historical monthly sales data: 36 months of actuals by model and state', 'Current FR pipeline: live count of vehicles in Invoiced and SAP Interfaced stages', 'Stock availability: current stock by model, state, and dealer', 'Seasonal indices: learned adjustment factors by month and model', 'MTDP plan: monthly target by model to compute gap', 'Working day calendar: remaining selling days in the current period'],
      produces: {
        label: 'Month-end projection with confidence band and MTDP gap analysis by model',
        example: `┌─────────────────────────────────────────────────────────────┐
│  SPA Projection — May 2026           Updated: 14-May 06:00  │
├─────────────────────────────────────────────────────────────┤
│  MTD Actual:           1,247 units                           │
│  In Pipeline (FR):       312 units (confirmed)               │
│  Projected Month-End:  1,680 – 1,740 units  (P80 range)     │
│  MTDP Target:          1,850 units                           │
│  Gap to Target:          110 – 170 units                     │
├─────────────────────────────────────────────────────────────┤
│  Model breakdown (projected):                                │
│    Fortuner       680 – 700  (MTDP: 720  | Gap: 20–40)      │
│    Innova Crysta  540 – 560  (MTDP: 580  | Gap: 20–40)      │
│    Camry           220 – 230  (MTDP: 210  | On track ✅)     │
│    Lexus            50 – 55   (MTDP: 60   | At risk ⚠️)      │
├─────────────────────────────────────────────────────────────┤
│  Confidence: 83%  |  Model: SPA-v3.1  |  Next: 15-May 06:00│
└─────────────────────────────────────────────────────────────┘`,
      },
      sla: 'Daily projection updated by 6:05am. On-demand projection via AQA within 2 minutes.',
      cannotDo: 'SPA cannot modify MTDP targets or release stock. It cannot access external economic data or competitor information. Projections are probabilistic estimates — final production planning decisions require human sign-off.',
    },
  },
  {
    code: 'REG',
    name: 'Regulation Monitor Agent',
    domain: 'GST Compliance',
    type: 'Gen AI',
    description: 'Monitors GST council notification feeds, reads new circulars in unstructured text, extracts what changed (HSN code, rate, effective date), and alerts the taxation team before the next billing cycle.',
    triggers: ['New GST council notification published', 'Manual scan request from taxation team', 'Pre-filing cycle start'],
    skill: {
      overview: `REG monitors the GST council notification feeds and CBIC circular publications continuously, reading each new document in unstructured text. When a notification is published, REG extracts the structured changes — which HSN codes are affected, what the new rate is, the effective date, and any transitional provisions — and translates them into a plain-language summary for the TKM taxation team. REG also cross-references each change against TKM's current HSN master to identify which of TKM's active product codes are affected, flagging any that require an update before the next billing cycle. This prevents TKM from filing returns with stale rate configurations.`,
      reads: ['GST council notification feed: official government notification portal', 'CBIC circular publications: unstructured PDF documents', "Current TKM HSN master: active codes and rates in use", 'E-invoice schema updates: changes to IRP portal required fields', 'State-specific GST notifications: individual state tax authority circulars'],
      produces: {
        label: 'Regulation alert — plain-language change summary with HSN impact list and required action',
        example: `REG Alert — 12-May-2026 11:23 AM

  GST Council Notification 15/2026-CT(Rate) published

  What changed:
  HSN 87032300 (Petrol vehicles above 1500cc)
  Old rate: 28% + 3% cess
  New rate: 28% + 5% cess
  Effective: 01-Jun-2026

  TKM Impact:
  • Fortuner (1GD-FTV engine) — AFFECTED ❌
  • Camry Hybrid — NOT AFFECTED (separate HSN) ✅

  Action Required by 31-May-2026:
  1. Update HSN master for code 87032300
  2. Reconfigure SAP pricing condition ZWST
  3. Brief dealer network on revised ex-showroom pricing

  Sources: Notification 15/2026-CT · CBIC circular ref 22/2026`,
      },
      sla: 'Alert generated within 30 minutes of notification publication on the government portal. Taxation team notified via platform and email.',
      cannotDo: 'REG cannot update the HSN master, SAP configuration, or price lists directly. All changes identified by REG must be reviewed, validated, and applied by the TKM taxation or IT team before taking effect.',
    },
  },
  {
    code: 'AUD',
    name: 'Audit Support Agent',
    domain: 'GST Compliance',
    type: 'Agentic AI',
    description: 'Receives a government audit query, traverses the knowledge graph to find all relevant invoices and documents, assembles a complete evidence package with IRN confirmations, EWB records, and classification history, and produces a formatted response document.',
    triggers: ['Government audit query received', 'Internal audit review requested', 'Litigation support required'],
    skill: {
      overview: `AUD handles TKM's most sensitive compliance events: government audit queries, internal audit reviews, and litigation support requests. When an audit query arrives — typically requesting proof of ITC claims, IRN confirmations, or EWB records for a specific period — AUD traverses the knowledge graph to locate every relevant invoice, cross-checks IRN status on the IRP portal, retrieves EWB records, and assembles a complete evidence package. The package is formatted as a structured response document with exhibit labels ready for the TKM taxation team to review and submit. AUD reduces the time from audit query receipt to draft response from days to under an hour.`,
      reads: ['Knowledge graph: entity traversal across all invoice, dealer, and portal records', 'IRP portal: IRN confirmation and e-invoice records', 'E-Way Bill portal: EWB generation, amendment, and cancellation history', 'SAP documents: VBRK, VBRP, FI posting records, G/L entries', 'Historical GSTR filings: filed return records for the period under audit', 'CER resolution cards: documented resolution history for error cases', 'IRA reconciliation reports: ITC claim substantiation records'],
      produces: {
        label: 'Evidence package — structured response document with exhibits, references, and ITC substantiation',
        example: `AUD Evidence Package — AUD-2026-012
  Query: GST Audit Notice No. KA/AUDIT/2026/4471
  Period: April–June 2025
  Query Type: ITC Claim Substantiation

  Exhibit A — Invoice Records (147 invoices)
    ✅ IRN confirmed: 144 invoices
    ⚠️  IRN absent (pre-mandate): 3 invoices (pre Aug-2023)

  Exhibit B — E-Way Bill Records
    Total EWBs: 147 | Matched: 147 | Cancelled: 0

  Exhibit C — Supplier GSTIN Status
    All 12 supplier GSTINs verified active on portal
    As of query date (14-May-2026)

  Exhibit D — ITC Claimed vs Available
    ITC Claimed:     ₹ 8,42,17,400
    GSTR-2B Amount:  ₹ 8,42,17,400
    Variance:        ₹ 0  (Nil)

  Status: READY FOR TAXATION TEAM REVIEW
  Generated: 14-May-2026 14:37 · AUD-2026-012`,
      },
      sla: 'Initial evidence package assembled within 15 minutes for urgent audit queries. Full package for complex multi-period audits within 2 hours.',
      cannotDo: 'AUD cannot provide legal advice or sign off on audit responses. The final response document must be reviewed and authorised by a TKM taxation officer before submission to the government authority.',
    },
  },
  {
    code: 'HSN-X',
    name: 'HSN Anomaly Explainer',
    domain: 'GST Compliance',
    type: 'Sub-function Gen AI',
    description: 'When the validation engine detects the same HSN code with two different tax rates, this sub-function explains why the anomaly exists, which rate is correct under GST law, and the exact SAP configuration path to fix it.',
    triggers: ['HSN rate mismatch detected on invoice', 'Same HSN with multiple rates found in master', 'Pre-filing HSN review triggered'],
    skill: {
      overview: `HSN-X is a sub-function of TKM's Validation Engine, activated specifically when the engine detects a tax rate discrepancy — either the same HSN code appearing with two different rates across invoices, or an invoice rate that does not match the HSN master. HSN-X reads the current GST council notifications, identifies the correct rate and its effective date, checks whether any transitional circular permits the old rate for a specific period, and produces a plain-language explanation with the exact SAP configuration path required to fix the discrepancy. This removes the need for the taxation team to manually research each anomaly against notification archives.`,
      reads: ['HSN master: current TKM rate configuration', 'GST council notifications: rate change history for the affected HSN', 'Invoice records: both instances of the differing rate with invoice dates', 'SAP pricing condition tables: KONV, A685 (tax condition records)', 'REG alerts: recent regulation changes that may explain the discrepancy'],
      produces: {
        label: 'Anomaly explanation with correct rate, legal basis, and SAP fix path',
        example: `HSN-X Explanation — HSNX-2026-0089

  HSN Code:   87032300 (Petrol vehicles above 1500cc)
  Anomaly:    Two rates detected — 28%+3% cess and 28%+5% cess

  Explanation:
  The 3% cess rate was valid until 31-May-2026 under the
  pre-existing schedule. The 5% cess rate applies from
  01-Jun-2026 per Notification 15/2026-CT(Rate) dated
  12-May-2026.

  Both rates are CORRECT for their respective invoice dates.
  No error exists — this is a rate transition period.

  SAP Fix Path (if post-Jun invoices still show 3%):
  1. T-code VK12 → Condition ZWST → Change rate for HSN 87032300
  2. Valid-from date: 01.06.2026
  3. Confirm with TKM IT team before activation`,
      },
      sla: 'Explanation generated within 15 seconds of trigger. Sub-function activates automatically — no human initiation required.',
      cannotDo: 'HSN-X cannot update the HSN master or SAP configuration tables directly. The correction path it identifies must be applied by the TKM IT team or taxation team after human review.',
    },
  },
  {
    code: 'FCMA-R',
    name: 'Credit Recommendation Engine',
    domain: 'Finance',
    type: 'Sub-function Gen AI',
    description: 'When a dealer approaches or exceeds their credit limit, this sub-function weighs payment history, overdue aging, pending dispatch value, and reliability score to recommend block, partial release, or override with justified reasoning.',
    triggers: ['Dealer credit utilisation reaches 80%', 'Credit limit exceeded on invoice', 'Fund error detected in pipeline'],
    skill: {
      overview: `FCMA-R is a sub-function of TKM's Fund and Credit Monitor, activated when a dealer's credit exposure reaches a threshold requiring a decision. FCMA-R weighs four inputs: the dealer's payment history over the last 12 months, the current overdue aging bucket, the pending dispatch value waiting to be released, and the dealer's reliability score computed by the platform. It then generates a structured credit recommendation — block, partial release, or override — with written justification, allowing the Finance Manager to approve or modify the recommendation rather than starting from scratch on each case.`,
      reads: ['Dealer credit ledger: current outstanding and approved limit', 'Payment history: 12-month payment record with timing and amounts', 'Overdue aging report: 0–30, 31–60, 60+ day buckets', 'Pending dispatch value: vehicles in pipeline awaiting credit clearance', 'Dealer reliability score: platform-computed score based on payment behaviour', 'FR pipeline: active funding requests for this dealer', 'SAP FI: G/L balances and payment postings'],
      produces: {
        label: 'Credit recommendation card with block / partial release / override options and written justification',
        example: `FCMA-R Recommendation — FCMA-2026-0341

  Dealer:           Palace Toyota, Andhra Pradesh
  Credit Limit:     ₹ 4,00,00,000
  Outstanding:      ₹ 3,72,00,000  (93% utilised)
  Overdue (60d+):   ₹    48,00,000
  Pending Dispatch: 3 vehicles — ₹ 1,26,00,000
  Reliability Score: 62 / 100  (declining — 3 late pmts Q1)

  ──────────────────────────────────────────────────────
  FCMA-R Recommendation:  PARTIAL RELEASE

  Release vehicle 1 of 3 (Camry — ₹42L) on condition dealer
  clears ₹48L overdue balance within 5 working days.
  Block remaining 2 vehicles (Fortuner × 2 — ₹76L).

  Reason: Reliability score trending down; overdue aging
  is concerning; partial release maintains dealer relationship
  while limiting TKM's exposure to further risk.
  ──────────────────────────────────────────────────────
  Requires: Finance Manager approval before any release`,
      },
      sla: 'Recommendation generated within 30 seconds of trigger. Finance Manager alerted immediately via platform notification.',
      cannotDo: 'FCMA-R cannot approve or execute credit releases. All recommendations involving amounts above ₹10 lakh require explicit Finance Manager approval before any credit action is taken in SAP.',
    },
  },
  {
    code: 'MRA-B',
    name: 'Management Insight Briefing',
    domain: 'Sales and Management',
    type: 'Sub-function Gen AI',
    description: 'Every morning at 7am, reads the Gold tables, compares actual performance against MTDP plan, identifies what is notable today versus normal, and writes a natural-language insight message for management — not just numbers but what they mean.',
    triggers: ['Daily at 7:00am', 'Significant variance detected vs plan', 'Manual briefing request from management'],
    skill: {
      overview: `MRA-B is a sub-function of TKM's Alert Engine, running every morning at 7am to produce the management insight briefing. Unlike a standard dashboard, MRA-B does not just report numbers — it reads the Gold tables, computes the variance against the MTDP plan, identifies what is notable versus what is normal background variation, and writes the briefing in natural language. A briefing from MRA-B will say "Fortuner dispatch in Karnataka is running 12% behind plan — this has been worsening for 3 days and is driven by a concentration of IRN errors at 3 dealers" rather than presenting a table of numbers. The briefing is delivered via the platform and optionally as an SMS to the Plant Head.`,
      reads: ['Gold tables: pre-computed daily KPIs — dispatch, stock, GST liability', 'MTDP plan: monthly target by model and state', 'SPA projection: current month-end forecast and gap', 'Compliance error log: error count, age, and dispatch impact', 'FR pipeline: vehicles stuck and reason summary', 'Previous 7 days of briefings: to identify trends vs one-day noise', 'CER cards: open and resolved resolution tickets'],
      produces: {
        label: 'Natural-language insight briefing — what is notable, what the numbers mean, and what needs attention today',
        example: `MRA-B Briefing — 14-May-2026 07:00 AM
  ────────────────────────────────────────────────
  Good morning. Here is what matters today.

  DISPATCH: 1,247 units MTD vs 1,380 plan (−10%). Month-end
  projection is 1,680–1,740 vs target 1,850 — gap of 110–170
  units. This gap has widened by 40 units since Monday.

  WHAT'S DRIVING IT: 7 Fortuners stuck in West Bengal (IRN
  issues at Howrah Toyota) and 5 Innova Crystas in Karnataka
  (SAP interface fault active since yesterday 4pm). These 12
  vehicles represent ₹3.2Cr of dispatch held up. CER has
  raised tickets — Billing Team has 2h remaining on SLA.

  GST: GSTR-1 for April filed cleanly. No new compliance
  blocks on today's invoices so far (batch at 06:00 AM).

  WHAT NEEDS ATTENTION: SAP interface fault (Karnataka) is
  18h old — if unresolved by 10am, auto-escalates to IT
  Director. Consider monitoring directly.
  ────────────────────────────────────────────────
  MRA-B · Sub-function of Alert Engine · TKM Compliance Suite`,
      },
      sla: 'Briefing generated and delivered by 7:05am daily. Variance-triggered briefings within 5 minutes of threshold breach.',
      cannotDo: 'MRA-B is read-only. It cannot trigger escalations, raise tickets, or initiate any platform action. It is an observation and synthesis function — all actions referenced in the briefing must be taken by the relevant human team or triggered by other agents.',
    },
  },
];

// ── Skill markdown builder ────────────────────────────────────────────────────
function buildMarkdown(agent) {
  const s = agent.skill;
  return `# ${agent.code} — ${agent.name}

**Domain:** ${agent.domain}
**Type:** ${agent.type}

---

## 1. Overview

${s.overview}

---

## 2. Triggers

${agent.triggers.map(t => `- ${t}`).join('\n')}

---

## 3. What It Reads

${s.reads.map(r => `- ${r}`).join('\n')}

---

## 4. What It Produces

**${s.produces.label}**

\`\`\`
${s.produces.example}
\`\`\`

---

## 5. SLA

${s.sla}

---

## 6. What It Cannot Do

${s.cannotDo}

---

## 7. Customisation Note

> This skill definition is owned by TKM. The trigger conditions, routing rules, SLA thresholds, and output format can be modified by the TKM taxation or IT team to match evolving compliance requirements without rebuilding the platform.
`;
}

// ── Skill Drawer ──────────────────────────────────────────────────────────────
function SkillDrawer({ agent, onClose }) {
  if (!agent) return null;
  const s = agent.skill;
  const domainStyle = DOMAIN_STYLE[agent.domain];

  const [uploading, setUploading] = useState(false);
  const [toast, setToast] = useState(false);
  const uploadInputRef = useRef(null);

  const handleDownload = () => {
    const md = buildMarkdown(agent);
    const blob = new Blob([md], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${agent.code.toLowerCase()}-skill.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleUploadSelect = (e) => {
    if (!e.target.files?.[0]) return;
    e.target.value = '';
    setUploading(true);
    setTimeout(() => {
      setUploading(false);
      setToast(true);
      setTimeout(() => setToast(false), 4000);
    }, 1500);
  };

  return (
    <>
      <div className="fixed inset-0 bg-black/30 backdrop-blur-sm z-40" onClick={onClose} />
      <div
        className="fixed right-0 top-0 h-full z-50 bg-white shadow-2xl border-l border-slate-200 flex flex-col"
        style={{ width: 660 }}
      >
        {/* Drawer header */}
        <div className="flex items-start justify-between px-6 py-5 border-b border-slate-100 flex-shrink-0 bg-slate-50">
          <div className="flex items-center gap-4">
            <div className={`w-12 h-12 rounded-xl flex items-center justify-center text-white font-bold text-sm flex-shrink-0 ${domainStyle.icon}`}>
              {agent.code.slice(0, 3)}
            </div>
            <div>
              <div className="flex items-center gap-2 mb-1">
                <span className="font-mono text-xs font-bold text-slate-500">{agent.code}</span>
              </div>
              <h2 className="font-bold text-navy-600 text-base leading-tight">{agent.name}</h2>
              <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${domainStyle.pill} mt-1 inline-block`}>{agent.domain}</span>
            </div>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600 text-2xl leading-none w-8 h-8 flex items-center justify-center flex-shrink-0 mt-1">×</button>
        </div>

        {/* Drawer body */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">

          {/* Section 1 — Overview */}
          <section>
            <SectionLabel icon="📋" label="Overview" />
            <p className="text-sm text-slate-700 leading-relaxed">{s.overview}</p>
          </section>

          {/* Section 2 — Triggers */}
          <section>
            <SectionLabel icon="⚡" label="Triggers" />
            <ul className="space-y-1.5">
              {agent.triggers.map((t, i) => (
                <li key={i} className="flex items-start gap-2 text-sm text-slate-700">
                  <span className="w-1.5 h-1.5 bg-teal-500 rounded-full mt-1.5 flex-shrink-0" />
                  {t}
                </li>
              ))}
            </ul>
          </section>

          {/* Section 3 — What it reads */}
          <section>
            <SectionLabel icon="📂" label="What It Reads" />
            <ul className="space-y-1.5">
              {s.reads.map((r, i) => {
                const [source, ...rest] = r.split(':');
                return (
                  <li key={i} className="flex items-start gap-2 text-sm text-slate-700">
                    <span className="w-1.5 h-1.5 bg-blue-400 rounded-full mt-1.5 flex-shrink-0" />
                    <span>
                      <span className="font-semibold text-slate-800">{source}</span>
                      {rest.length > 0 && <span className="text-slate-500">:{rest.join(':')}</span>}
                    </span>
                  </li>
                );
              })}
            </ul>
          </section>

          {/* Section 4 — What it produces */}
          <section>
            <SectionLabel icon="📤" label="What It Produces" />
            <p className="text-xs font-semibold text-slate-500 mb-2">{s.produces.label}</p>
            <div className="bg-slate-900 rounded-xl overflow-hidden">
              <div className="flex items-center gap-1.5 px-4 py-2.5 border-b border-slate-700">
                {['bg-red-400', 'bg-amber-400', 'bg-green-400'].map((c, i) => (
                  <div key={i} className={`w-2.5 h-2.5 rounded-full ${c}`} />
                ))}
                <span className="text-slate-500 text-xs ml-2 font-mono">example output</span>
              </div>
              <pre className="px-4 py-4 text-xs text-slate-200 font-mono whitespace-pre overflow-x-auto leading-relaxed">
                {s.produces.example}
              </pre>
            </div>
          </section>

          {/* Section 5 — SLA */}
          <section>
            <SectionLabel icon="⏱" label="SLA" />
            <div className="flex items-start gap-3 bg-teal-50 border border-teal-100 rounded-xl p-3">
              <svg className="w-4 h-4 text-teal-600 flex-shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <p className="text-sm text-teal-800">{s.sla}</p>
            </div>
          </section>

          {/* Section 6 — What it cannot do */}
          <section>
            <SectionLabel icon="🚫" label="What It Cannot Do" />
            <div className="flex items-start gap-3 bg-amber-50 border border-amber-200 rounded-xl p-3">
              <svg className="w-4 h-4 text-amber-600 flex-shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" />
              </svg>
              <p className="text-sm text-amber-800">{s.cannotDo}</p>
            </div>
          </section>

          {/* Explanatory note before customisation */}
          <p className="text-xs text-slate-400 italic leading-relaxed -mt-2">
            To modify this skill, download the file, edit the trigger conditions, SLA thresholds, routing rules, or output format in any text editor, then re-upload using the button below. Changes take effect from the next agent trigger without any code deployment.
          </p>

          {/* Section 7 — Customisation note */}
          <section>
            <SectionLabel icon="✏️" label="Customisation Note" />
            <div className="bg-amber-50 border-l-4 border-amber-400 rounded-r-xl px-4 py-3">
              <p className="text-sm text-amber-900 leading-relaxed">
                <span className="font-bold">This skill definition is owned by TKM.</span> The trigger conditions, routing rules, SLA thresholds, and output format can be modified by the TKM taxation or IT team to match evolving compliance requirements without rebuilding the platform.
              </p>
            </div>
          </section>
        </div>

        {/* Toast */}
        {toast && (
          <div className="fixed top-5 right-5 z-[60] flex items-center gap-3 bg-green-600 text-white px-5 py-3 rounded-xl shadow-2xl text-sm font-medium max-w-sm animate-[slideInRight_0.3s_ease-out]">
            <svg className="w-5 h-5 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
            </svg>
            <span>Skill file updated successfully — <span className="font-bold">{agent.code}</span> will use the new definition from the next trigger</span>
            <button onClick={() => setToast(false)} className="ml-1 text-white/70 hover:text-white text-base leading-none">×</button>
          </div>
        )}

        {/* Drawer footer */}
        <div className="flex-shrink-0 border-t border-slate-100 px-6 py-4 flex items-center justify-between bg-slate-50">
          <button onClick={onClose} className="text-sm text-slate-500 hover:text-slate-700 font-medium border border-slate-200 px-4 py-2 rounded-lg bg-white transition-colors">
            Close
          </button>
          <div className="flex items-center gap-2">
            {/* Hidden file input */}
            <input
              ref={uploadInputRef}
              type="file"
              accept=".md"
              className="hidden"
              onChange={handleUploadSelect}
            />
            {/* Upload button */}
            <button
              onClick={() => !uploading && uploadInputRef.current?.click()}
              disabled={uploading}
              className="flex items-center gap-2 text-sm font-bold border-2 border-navy-600 text-navy-600 bg-white hover:bg-navy-50 disabled:opacity-60 disabled:cursor-not-allowed px-4 py-2 rounded-lg transition-colors"
            >
              {uploading ? (
                <>
                  <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                  </svg>
                  Validating skill file
                </>
              ) : (
                <>
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
                  </svg>
                  Upload Skill File
                </>
              )}
            </button>
            {/* Download button */}
            <button
              onClick={handleDownload}
              className="flex items-center gap-2 text-sm font-bold bg-navy-600 hover:bg-navy-700 text-white px-4 py-2 rounded-lg transition-colors"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
              Download Skill File
            </button>
          </div>
        </div>
      </div>
    </>
  );
}

function SectionLabel({ icon, label }) {
  return (
    <div className="flex items-center gap-2 mb-2.5">
      <span className="text-base">{icon}</span>
      <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wide">{label}</h3>
    </div>
  );
}

// ── Agent Card ────────────────────────────────────────────────────────────────
function AgentCard({ agent, onView }) {
  const domainStyle = DOMAIN_STYLE[agent.domain];
  return (
    <div className={`bg-white rounded-2xl border ${domainStyle.card} shadow-sm hover:shadow-md transition-shadow flex flex-col p-5 gap-3`}>
      {/* Top row */}
      <div className="flex items-start justify-between">
        <div className={`w-10 h-10 rounded-xl flex items-center justify-center text-white font-bold text-xs flex-shrink-0 ${domainStyle.icon}`}>
          {agent.code.slice(0, 3)}
        </div>
        <div className="flex flex-col items-end gap-1">
          <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${domainStyle.pill}`}>{agent.domain}</span>
        </div>
      </div>

      {/* Title */}
      <div>
        <div className="font-mono text-xs text-slate-400 font-semibold mb-0.5">{agent.code}</div>
        <h3 className="font-bold text-navy-600 text-sm leading-snug">{agent.name}</h3>
      </div>

      {/* Description */}
      <p className="text-xs text-slate-500 leading-relaxed flex-1">{agent.description}</p>

      {/* Triggers */}
      <div>
        <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wide mb-1.5">Triggers</div>
        <div className="flex flex-wrap gap-1">
          {agent.triggers.map((t, i) => (
            <span key={i} className="text-[10px] bg-slate-100 text-slate-600 px-2 py-0.5 rounded-full border border-slate-200 leading-relaxed">
              {t}
            </span>
          ))}
        </div>
      </div>

      {/* View Skill button */}
      <button
        onClick={() => onView(agent)}
        className="mt-1 w-full py-2 text-xs font-bold rounded-xl border-2 border-navy-600 text-navy-600 hover:bg-navy-600 hover:text-white transition-colors"
      >
        View Skill →
      </button>
    </div>
  );
}

// ── Main AgentSkills screen ───────────────────────────────────────────────────
export default function AgentSkills() {
  const [filter, setFilter] = useState('All');
  const [drawerAgent, setDrawerAgent] = useState(null);

  const filtered = filter === 'All' ? AGENTS : AGENTS.filter(a => a.domain === filter);

  return (
    <div className="p-6 space-y-5 relative">
      <style>{`
        @keyframes slideInFromRight { from { transform: translateX(100%); } to { transform: translateX(0); } }
      `}</style>

      {/* Skill Drawer */}
      {drawerAgent && (
        <div className="animate-[slideInFromRight_0.25s_ease-out]">
          <SkillDrawer agent={drawerAgent} onClose={() => setDrawerAgent(null)} />
        </div>
      )}

      {/* Header explanation card */}
      <div className="bg-navy-600 rounded-2xl p-5 text-white">
        <div className="flex items-start gap-4">
          <div className="w-12 h-12 bg-white/10 rounded-xl flex items-center justify-center flex-shrink-0">
            <svg className="w-6 h-6 text-teal-300" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
          </div>
          <div>
            <h1 className="text-base font-bold text-white mb-1.5">Agent Skill Definitions</h1>
            <p className="text-sm text-slate-300 leading-relaxed max-w-3xl">
              Each AI capability in this platform is defined by a <span className="text-teal-300 font-semibold">Skill file</span> — a plain-language instruction set that specifies what the agent does, when it triggers, what it reads, what it outputs, and what its SLA is. TKM owns and can modify these skill definitions to match evolving compliance requirements <span className="text-teal-300 font-semibold">without rebuilding the platform</span>.
            </p>
          </div>
        </div>
      </div>

      {/* Filter pills + count */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div className="flex items-center gap-2 flex-wrap">
          {FILTERS.map(f => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`px-4 py-1.5 rounded-full text-sm font-semibold transition-colors border ${
                filter === f
                  ? 'bg-navy-600 text-white border-navy-600'
                  : 'bg-white text-slate-600 border-slate-200 hover:border-navy-600 hover:text-navy-600'
              }`}
            >
              {f}
            </button>
          ))}
        </div>
        <span className="text-xs text-slate-400 font-medium">{filtered.length} skill{filtered.length !== 1 ? 's' : ''}</span>
      </div>

      {/* Agent grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {filtered.map(agent => (
          <AgentCard key={agent.code} agent={agent} onView={setDrawerAgent} />
        ))}
      </div>

      {/* Legend */}
      <div className="flex items-center gap-4 flex-wrap pt-1 border-t border-slate-100">
        <span className="text-xs text-slate-400 font-medium">Agent types:</span>
        {Object.entries(TYPE_STYLE).map(([type, style]) => (
          <span key={type} className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${style}`}>{type}</span>
        ))}
      </div>
    </div>
  );
}
