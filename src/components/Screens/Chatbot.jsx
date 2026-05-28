import { useState, useRef, useEffect } from 'react';
import {
  tkmOperationalContext,
  irnErrors, ewbMissing, hsnWarnings, taxTypeErrors,
  modelStockData,
  mockInvoiceList, mockReconciliation, gstrFilingHistory,
  monthlySalesByModel, mtdpByModel, frByModelRegion,
  gstNotifications, hsnByModel,
  dealerCredit, todaysSalesByModel, stateAchievement, complianceErrorsByType,
} from '../../data/mockData';
import { AGENTS, DOMAIN_STYLE, TYPE_STYLE } from '../../data/agentSkills';
import { AGREEMENTS } from '../../data/agreementLibrary';

// ── A5 PDF Validation — master tables ────────────────────────────────────────
const HSN_MASTER = [
  { hsn: '87032100', description: 'Petrol vehicles up to 1000cc',    rate: 28, cess: 1 },
  { hsn: '87032200', description: 'Petrol vehicles 1000-1500cc',     rate: 28, cess: 1 },
  { hsn: '87032300', description: 'Petrol vehicles above 1500cc',    rate: 28, cess: 3 },
  { hsn: '87033100', description: 'Diesel vehicles up to 1500cc',    rate: 28, cess: 1 },
  { hsn: '87033200', description: 'Diesel vehicles above 1500cc',    rate: 28, cess: 3 },
  { hsn: '87060010', description: 'Vehicle chassis with engine',     rate: 28, cess: 0 },
  { hsn: '87089900', description: 'Vehicle parts and accessories',   rate: 28, cess: 0 },
  { hsn: '87141000', description: 'Motorcycle parts',                rate: 28, cess: 0 },
  { hsn: '39235000', description: 'Plastic caps and lids',           rate: 18, cess: 0 },
  { hsn: '73181500', description: 'Threaded bolts and screws',       rate: 18, cess: 0 },
  { hsn: '40169300', description: 'Rubber gaskets and seals',        rate: 28, cess: 0 },
  { hsn: '85122000', description: 'Lighting equipment for vehicles', rate: 18, cess: 0 },
  { hsn: '84099900', description: 'Engine parts',                    rate: 18, cess: 0 },
  { hsn: '87082900', description: 'Body parts for vehicles',         rate: 28, cess: 0 },
  { hsn: '72142000', description: 'Steel bars and rods',             rate: 18, cess: 0 },
];

const GSTIN_MASTER = [
  { gstin: '29AABCT1234F1Z5', name: 'TKM Karnataka',               state: 'Karnataka',      active: true  },
  { gstin: '27AABCT1234F1Z3', name: 'TKM Maharashtra',             state: 'Maharashtra',    active: true  },
  { gstin: '19AABCT1234F1Z1', name: 'TKM West Bengal',             state: 'West Bengal',    active: true  },
  { gstin: '33AABCT1234F1Z7', name: 'TKM Tamil Nadu',              state: 'Tamil Nadu',     active: true  },
  { gstin: '07AABCT1234F1Z9', name: 'TKM Delhi',                   state: 'Delhi',          active: true  },
  { gstin: '29AAACT2727Q1ZW', name: 'Palace Toyota AP',            state: 'Andhra Pradesh', active: false },
  { gstin: '29AADCV5678G1Z2', name: 'Virat Toyota Karnataka',      state: 'Karnataka',      active: true  },
  { gstin: '27AAEFW9012H1Z4', name: 'Chowgule Toyota Maharashtra', state: 'Maharashtra',    active: true  },
  { gstin: '19AAFGH3456I1Z6', name: 'Howrah Toyota West Bengal',   state: 'West Bengal',    active: true  },
  { gstin: '33AAGIJ7890J1Z8', name: 'Nandi Toyota Tamil Nadu',     state: 'Tamil Nadu',     active: true  },
];

const STATE_CODE_MAP = {
  '29': 'Karnataka', '27': 'Maharashtra',    '19': 'West Bengal',
  '33': 'Tamil Nadu', '07': 'Delhi',         '06': 'Haryana',
  '18': 'Assam',      '08': 'Rajasthan',     '24': 'Gujarat',
  '09': 'Uttar Pradesh', '28': 'Andhra Pradesh', '36': 'Telangana', '03': 'Punjab',
};

const A5_SYSTEM_PROMPT = `You are an expert GST compliance validation agent for Toyota Kirloskar Motor (TKM), a vehicle manufacturer operating across 13 states in India. Your job is to extract structured data from uploaded vendor invoice PDFs and validate every field against TKM's internal master tables. You have deep knowledge of Indian GST law, HSN classification for automotive components, E-invoice (IRN) rules, E-Way Bill requirements, and CGST/SGST/IGST tax type rules. Extract data accurately regardless of invoice format or layout — different vendors use different templates. Always be specific about what passed, what failed, and exactly why.`;

const delay = ms => new Promise(r => setTimeout(r, ms));

function parseAgreementDate(str) {
  if (!str) return null;
  const months = { jan:0,feb:1,mar:2,apr:3,may:4,jun:5,jul:6,aug:7,sep:8,oct:9,nov:10,dec:11 };
  const m1 = str.match(/(\d{1,2})\s+([A-Za-z]+)\s+(\d{4})/);
  if (m1) { const mon = months[m1[2].toLowerCase().slice(0,3)]; if (mon !== undefined) return new Date(+m1[3], mon, +m1[1]).getTime(); }
  const m2 = str.match(/([A-Za-z]+)\s+(\d{4})/);
  if (m2) { const mon = months[m2[1].toLowerCase().slice(0,3)]; if (mon !== undefined) return new Date(+m2[2], mon, 1).getTime(); }
  const m3 = str.match(/(\d{2})\/(\d{2})\/(\d{4})/);
  if (m3) return new Date(+m3[3], +m3[2]-1, +m3[1]).getTime();
  const d = new Date(str);
  return isNaN(d.getTime()) ? null : d.getTime();
}

function matchAgreement(vendorName) {
  if (!vendorName) return null;
  const name = vendorName.toLowerCase().trim();
  return AGREEMENTS.find(a =>
    a.vendor_name.toLowerCase() === name ||
    a.vendor_aliases.some(alias => alias.toLowerCase() === name) ||
    name.includes(a.vendor_name.toLowerCase()) ||
    a.vendor_aliases.some(alias => name.includes(alias.toLowerCase()))
  ) || null;
}

function runContractChecks(invoiceData, agreement) {
  const checks = [];

  if (agreement.monthly_amount === null) {
    checks.push({ check: 'Amount Compliance', status: 'WARNING', detail: '—', note: 'Variable amount agreement — no fixed monthly limit to verify' });
  } else {
    const inv = Number(invoiceData.taxableAmount) || 0;
    const diff = Math.abs(inv - agreement.monthly_amount);
    const pct = agreement.monthly_amount > 0 ? diff / agreement.monthly_amount : 1;
    if (pct <= 0.1) {
      checks.push({ check: 'Amount Compliance', status: 'PASS', detail: `₹${inv.toLocaleString('en-IN')}`, note: `Matches agreed ₹${agreement.monthly_amount.toLocaleString('en-IN')}/month` });
    } else {
      checks.push({ check: 'Amount Compliance', status: 'FAIL', detail: `₹${inv.toLocaleString('en-IN')}`, note: `Agreed ₹${agreement.monthly_amount.toLocaleString('en-IN')}/month — variance ${(pct*100).toFixed(1)}%` });
    }
  }

  const invMs = parseAgreementDate(invoiceData.invoiceDate);
  const fromMs = parseAgreementDate(agreement.valid_from);
  const toMs = parseAgreementDate(agreement.valid_to);
  if (invMs && fromMs && toMs) {
    if (invMs >= fromMs && invMs <= toMs) {
      checks.push({ check: 'Validity Period', status: 'PASS', detail: invoiceData.invoiceDate, note: `Within agreement: ${agreement.valid_from} – ${agreement.valid_to}` });
    } else {
      const expired = invMs > toMs;
      checks.push({ check: 'Validity Period', status: 'FAIL', detail: invoiceData.invoiceDate, note: expired ? `Agreement expired ${agreement.valid_to}` : `Before agreement start ${agreement.valid_from}` });
    }
  } else {
    checks.push({ check: 'Validity Period', status: 'WARNING', detail: invoiceData.invoiceDate || '—', note: 'Date could not be parsed — manual verification required' });
  }

  const descWords = (invoiceData.serviceDescription || '').toLowerCase().split(/\W+/).filter(w => w.length > 3);
  const agreeWords = agreement.service_description.toLowerCase().split(/\W+/).filter(w => w.length > 3);
  const overlap = descWords.filter(w => agreeWords.some(a => a.includes(w) || w.includes(a)));
  if (overlap.length >= 2) {
    checks.push({ check: 'Service Scope', status: 'PASS', detail: overlap.slice(0,3).join(', '), note: `Matches agreed scope: "${agreement.service_description}"` });
  } else if (overlap.length === 1) {
    checks.push({ check: 'Service Scope', status: 'WARNING', detail: overlap[0], note: `Partial match — verify against: "${agreement.service_description}"` });
  } else {
    checks.push({ check: 'Service Scope', status: 'FAIL', detail: invoiceData.serviceDescription || '—', note: `No match with agreed scope: "${agreement.service_description}"` });
  }

  const isRCM = agreement.gst_treatment.toLowerCase().includes('rcm');
  if (isRCM) {
    checks.push({ check: 'GST / RCM Treatment', status: 'WARNING', detail: 'RCM applicable', note: `${agreement.gst_treatment} — Ensure TKM self-accounts for GST under RCM` });
  } else {
    const gstCharged = Number(invoiceData.gstAmount) > 0;
    if (gstCharged) {
      checks.push({ check: 'GST / RCM Treatment', status: 'PASS', detail: `₹${Number(invoiceData.gstAmount).toLocaleString('en-IN')}`, note: `Forward charge — ${agreement.gst_treatment}` });
    } else {
      checks.push({ check: 'GST / RCM Treatment', status: 'WARNING', detail: '₹0 GST', note: `Forward charge expected — verify if exempt: ${agreement.gst_treatment}` });
    }
  }

  const loc = (invoiceData.officeOrLocation || '').toLowerCase();
  if (!loc) {
    checks.push({ check: 'Office / Location', status: 'WARNING', detail: '—', note: 'No location extracted — verify invoice covers an agreed office' });
  } else {
    const matched = agreement.offices.find(o => loc.includes(o.toLowerCase()) || o.toLowerCase().includes(loc));
    if (matched) {
      checks.push({ check: 'Office / Location', status: 'PASS', detail: invoiceData.officeOrLocation, note: `Matches agreed office: "${matched}"` });
    } else {
      checks.push({ check: 'Office / Location', status: 'FAIL', detail: invoiceData.officeOrLocation, note: `Not in agreed offices: ${agreement.offices.join(' | ')}` });
    }
  }

  return checks;
}

const buildVendorExtractionPrompt = () =>
  `This is a vendor invoice submitted to TKM. Extract the following fields and respond ONLY with valid JSON — no markdown, no explanation.

{
  "vendorName": "",
  "invoiceNo": "",
  "invoiceDate": "",
  "amount": 0,
  "taxableAmount": 0,
  "gstAmount": 0,
  "serviceDescription": "",
  "officeOrLocation": "",
  "vendorGstin": ""
}`;

const buildPipelinePrompt = () =>
  `Analyze this vendor invoice for TKM's two-agent compliance pipeline. Respond ONLY with valid JSON — no markdown, no explanation, just the JSON object.

HSN_MASTER: ${JSON.stringify(HSN_MASTER)}
GSTIN_MASTER: ${JSON.stringify(GSTIN_MASTER)}
STATE_CODE_MAP: ${JSON.stringify(STATE_CODE_MAP)}

HTVA CHECKS (HSN & Tax Validation Agent — run all 4):
1. HSN Code Validation — is each HSN code in HSN_MASTER? Valid and active?
2. Tax Rate Verification — does applied rate match HSN_MASTER? Same state = CGST+SGST, cross-state = IGST.
3. Transaction Classification — B2B | B2C Large | B2C Small | Export (LUT) | Stock Transfer
4. HSN Conflict Detection — same HSN with different rates across lines?

PDCA CHECKS (Pre-Dispatch Compliance Agent — run all 4):
1. IRN Validation — is an IRN number present on the invoice? Valid 64-char hash format?
2. E-Way Bill Validation — is an EWB number present? Expired or mismatched?
3. QR Code Verification — is a QR code visible? Data consistent with invoice fields?
4. Digital Signature Verification — is a digital signature block present and intact?

For checks where a field is not visible or not applicable, set status to "WARNING" with a note.
Set decision to "BLOCK" if any check is "FAIL", otherwise "PASS".

Respond with ONLY this JSON (fill every field based on the invoice, do not leave placeholders):
{
  "invoiceNo": "",
  "vendorName": "",
  "vendorGstin": "",
  "buyerGstin": "",
  "invoiceDate": "",
  "originState": "",
  "destinationState": "",
  "transactionType": "",
  "htva": {
    "checks": [
      { "check": "HSN Code Validation", "hsn": "", "status": "PASS", "note": "" },
      { "check": "Tax Rate Verification", "applied": "", "expected": "", "status": "PASS", "note": "" },
      { "check": "Transaction Classification", "classified": "", "status": "PASS", "note": "" },
      { "check": "HSN Conflict Detection", "status": "PASS", "note": "" }
    ],
    "decision": "PASS",
    "issues": []
  },
  "pdca": {
    "irnNumber": "",
    "ewbNumber": "",
    "checks": [
      { "check": "IRN Validation", "value": "", "status": "PASS", "note": "" },
      { "check": "E-Way Bill Validation", "value": "", "status": "PASS", "note": "" },
      { "check": "QR Code Verification", "value": "", "status": "PASS", "note": "" },
      { "check": "Digital Signature Verification", "value": "", "status": "PASS", "note": "" }
    ],
    "decision": "PASS",
    "failureStep": null,
    "failureReason": null
  }
}`;

const DEFAULT_SKILL = AGENTS.find(a => a.code === 'AQA');

// ── Per-agent data context builders ──────────────────────────────────────────

function buildCERContext() {
  let s = `=== CURRENT COMPLIANCE ERRORS (as of 19 May 2026) ===\n\n`;
  s += `IRN ERRORS (${irnErrors.length} active):\n`;
  irnErrors.forEach(e => {
    s += `• ${e.invoice} | Chassis: ${e.chassis} | ${e.dealer} | ${e.state} | Error: ${e.error} | ${e.hoursPending}h pending | ${e.severity.toUpperCase()}\n`;
  });
  s += `\nEWB MISSING (${ewbMissing.length} active):\n`;
  ewbMissing.forEach(e => {
    s += `• ${e.invoice} | Chassis: ${e.chassis} | ${e.dealer} | ${e.state} | Error: ${e.error} | ${e.hoursPending}h pending | ${e.severity.toUpperCase()}\n`;
  });
  s += `\nHSN WARNINGS (${hsnWarnings.length} active):\n`;
  hsnWarnings.forEach(e => {
    s += `• ${e.invoice} | Chassis: ${e.chassis} | ${e.dealer} | ${e.state} | Error: ${e.error} | ${e.hoursPending}h pending | ${e.severity.toUpperCase()}\n`;
  });
  s += `\nTAX TYPE ERRORS (${taxTypeErrors.length} active):\n`;
  taxTypeErrors.forEach(e => {
    s += `• ${e.invoice} | Chassis: ${e.chassis} | ${e.dealer} | ${e.state} | Error: ${e.error} | ${e.hoursPending}h pending | ${e.severity.toUpperCase()}\n`;
  });
  const hardBlocks = [...irnErrors, ...ewbMissing, ...taxTypeErrors].filter(e => e.severity === 'hard').length;
  s += `\nSUMMARY: ${irnErrors.length + ewbMissing.length + hsnWarnings.length + taxTypeErrors.length} total open errors | ${hardBlocks} hard blocks (dispatch prevented)`;
  return s;
}

function buildIRAContext() {
  let s = `=== INVOICE RECORDS FOR RECONCILIATION ===\n\n`;
  mockInvoiceList.forEach(inv => {
    s += `• ${inv.invoice} | ${inv.dealer} | ${inv.state} | IRN: ${inv.irnStatus} | EWB: ${inv.ewbStatus} | Dispatch: ${inv.dispatchStatus} | Date: ${inv.billingDate}\n`;
  });
  s += `\n=== RECONCILIATION SUMMARY (${mockReconciliation.period}) ===\n`;
  s += `Total Invoices: ${mockReconciliation.totalInvoices.toLocaleString()} | Matched: ${mockReconciliation.matched.toLocaleString()} | Mismatches: ${mockReconciliation.mismatches} | Missing from Portal: ${mockReconciliation.missingFromPortal}\n`;
  s += `ITC at Risk: ₹${(mockReconciliation.itcAtRisk / 100000).toFixed(2)} Lakh\n\nDISCREPANCY DETAILS:\n`;
  mockReconciliation.discrepancies.forEach(d => {
    s += `• ${d.invoice} | ${d.type} | ITC at risk: ₹${(d.itcAmount / 100000).toFixed(2)} Lakh\n`;
  });
  return s;
}

function buildAUDContext() {
  let s = `=== INVOICE RECORDS FOR AUDIT EVIDENCE ===\n\n`;
  mockInvoiceList.forEach(inv => {
    s += `• ${inv.invoice} | Chassis: ${inv.chassis} | Dealer: ${inv.dealer} | State: ${inv.state} | HSN: ${inv.hsn} | IRN: ${inv.irn || 'NOT GENERATED'} | IRN Status: ${inv.irnStatus} | EWB: ${inv.ewb || 'NOT GENERATED'} | EWB Status: ${inv.ewbStatus} | Dispatch: ${inv.dispatchStatus} | Date: ${inv.billingDate} | GST: ${inv.gstClass} | Taxable: ₹${(inv.taxableValue / 100000).toFixed(2)}L | Tax: ₹${(inv.taxAmount / 100000).toFixed(2)}L\n`;
  });
  s += `\n=== GSTR FILING HISTORY ===\n`;
  gstrFilingHistory.forEach(f => {
    s += `• ${f.period} | ${f.form} | ${f.status} | Filed: ${f.filedDate} | Invoices: ${f.invoices} | Taxable: ${f.taxableValue} | Tax: ${f.taxAmount}${f.arn ? ` | ARN: ${f.arn}` : ''}\n`;
  });
  return s;
}

function buildSPAContext() {
  let s = `=== MONTHLY SALES HISTORY BY MODEL ===\n\n`;
  monthlySalesByModel.forEach(m => {
    s += `• ${m.month}: Innova Crysta ${m.innova} | Fortuner ${m.fortuner} | Camry ${m.camry} | Lexus ${m.lexus} | Total ${m.total}\n`;
  });
  s += `\n=== MTDP PLAN BY MONTH AND MODEL ===\n`;
  mtdpByModel.forEach(m => {
    s += `• ${m.month}: Innova ${m.innova} | Fortuner ${m.fortuner} | Camry ${m.camry} | Lexus ${m.lexus} | Total ${m.total}\n`;
  });
  s += `\n=== FR PIPELINE BY MODEL AND REGION ===\n`;
  frByModelRegion.forEach(r => {
    s += `• ${r.model} | ${r.region}: FR Received ${r.frReceived} → Lot Confirmed ${r.lotConfirmed} → SAP Interfaced ${r.sapInterfaced} → Invoiced ${r.invoiced}\n`;
  });
  s += `\n=== CURRENT STOCK BY MODEL ===\n`;
  modelStockData.forEach(m => { s += `• ${m.model}: ${m.stock} units\n`; });
  return s;
}

function buildREGContext() {
  let s = `=== HSN MASTER TABLE (current rates) ===\n\n`;
  HSN_MASTER.forEach(h => {
    s += `• HSN ${h.hsn} | ${h.description} | GST ${h.rate}%${h.cess > 0 ? ` + ${h.cess}% cess` : ''}\n`;
  });
  s += `\n=== TKM VEHICLE MODEL HSN MAPPING ===\n`;
  hsnByModel.forEach(h => {
    s += `• ${h.model} | HSN ${h.hsn} | ${h.description} | ${h.rate}%${h.cess > 0 ? `+${h.cess}%cess` : ''} | ${h.notes}\n`;
  });
  s += `\n=== RECENT GST COUNCIL NOTIFICATIONS ===\n`;
  gstNotifications.forEach(n => {
    s += `\nNotification ${n.notificationNo} (${n.date}):\n`;
    s += `  Summary: ${n.summary}\n`;
    if (n.oldRate) s += `  Rate Change: ${n.oldRate} → ${n.newRate}\n`;
    if (n.hsnAffected.length) s += `  HSN Affected: ${n.hsnAffected.join(', ')}\n`;
    s += `  Effective: ${n.effectiveDate}\n`;
    s += `  TKM Impact: ${n.tkmImpact}\n`;
    s += `  Action Required: ${n.actionRequired}\n`;
  });
  return s;
}

function buildFCMARContext() {
  let s = `=== DEALER CREDIT STATUS (as of 19 May 2026) ===\n\n`;
  dealerCredit.forEach(d => {
    s += `DEALER: ${d.dealer} (${d.states})\n`;
    s += `  Credit Limit: ₹${(d.creditLimit / 10000000).toFixed(2)} Cr | Outstanding: ₹${(d.outstanding / 10000000).toFixed(2)} Cr | Utilisation: ${d.utilisation}%\n`;
    s += `  Last Payment: ${d.lastPaymentDate} — ₹${(d.lastPaymentAmount / 100000).toFixed(0)} Lakh\n`;
    s += `  Overdue Invoices: ${d.overdueCount} | Overdue Aging: ${d.overdueAgingDays} days | Reliability Score: ${d.reliabilityScore}/100\n`;
    s += `  Assessment: ${d.recommendation}\n\n`;
  });
  return s;
}

function buildHSNXContext() {
  let s = `=== HSN MASTER TABLE (current rates) ===\n\n`;
  HSN_MASTER.forEach(h => {
    s += `• HSN ${h.hsn} | ${h.description} | GST ${h.rate}%${h.cess > 0 ? ` + ${h.cess}% cess` : ''}\n`;
  });
  s += `\n=== TKM VEHICLE MODEL HSN MAPPING ===\n`;
  hsnByModel.forEach(h => {
    s += `• ${h.model} | HSN ${h.hsn} | ${h.rate}%${h.cess > 0 ? `+${h.cess}%cess` : ''} | ${h.notes}\n`;
  });
  s += `\n=== ACTIVE HSN MISMATCH DETAILS (from Compliance Monitor) ===\n\n`;
  hsnWarnings.forEach(w => {
    s += `• Invoice: ${w.invoice} | Chassis: ${w.chassis}\n`;
    s += `  Dealer: ${w.dealer} | State: ${w.state}\n`;
    s += `  Mismatch: ${w.error} | ${w.hoursPending}h pending | ${w.severity.toUpperCase()}\n`;
    s += `  Action: ${w.severity === 'hard' ? 'Immediate correction required — invoice blocked' : 'Review before GSTR-1 filing'}\n\n`;
  });
  return s;
}

function buildMRABContext() {
  let s = `=== TODAY\'S SALES PERFORMANCE (19 May 2026) ===\n\n`;
  const totalToday = todaysSalesByModel.reduce((a, m) => a + m.todaySales, 0);
  const totalTarget = todaysSalesByModel.reduce((a, m) => a + m.todayTarget, 0);
  todaysSalesByModel.forEach(m => {
    const gap = m.todaySales - m.todayTarget;
    s += `• ${m.model}: Today ${m.todaySales} vs Target ${m.todayTarget} (${gap >= 0 ? '+' : ''}${gap}) | MTD ${m.mtdActual}/${m.mtdTarget} = ${m.mtdPct.toFixed(1)}%\n`;
  });
  s += `• TOTAL TODAY: ${totalToday} vs Target ${totalTarget} (${totalToday - totalTarget >= 0 ? '+' : ''}${totalToday - totalTarget})\n`;
  s += `\n=== MTD ACHIEVEMENT BY STATE ===\n`;
  stateAchievement.forEach(st => {
    s += `• ${st.state}: ${st.mtdPct}% | ${st.status}${st.note ? ` — ${st.note}` : ''}\n`;
  });
  s += `\n=== CURRENT STOCK LEVELS ===\n`;
  modelStockData.forEach(m => { s += `• ${m.model}: ${m.stock} units\n`; });
  s += `\n=== OPEN COMPLIANCE ERRORS BY TYPE ===\n`;
  s += `• IRN Errors: ${complianceErrorsByType.irnErrors}\n`;
  s += `• EWB Missing: ${complianceErrorsByType.ewbMissing}\n`;
  s += `• HSN Warnings: ${complianceErrorsByType.hsnWarnings}\n`;
  s += `• Tax Type Errors: ${complianceErrorsByType.taxTypeErrors}\n`;
  s += `• Total Open: ${complianceErrorsByType.total} | Dispatch Blocked: ${complianceErrorsByType.dispatchBlocked}\n`;
  return s;
}

function getAgentContextData(skill) {
  switch (skill.code) {
    case 'CER':    return buildCERContext();
    case 'IRA':    return buildIRAContext();
    case 'AUD':    return buildAUDContext();
    case 'SPA':    return buildSPAContext();
    case 'REG':    return buildREGContext();
    case 'FCMA-R': return buildFCMARContext();
    case 'HSN-X':  return buildHSNXContext();
    case 'MRA-B':  return buildMRABContext();
    case 'AQA': {
      const allContext = [
        buildCERContext(), buildIRAContext(), buildAUDContext(),
        buildSPAContext(), buildREGContext(), buildFCMARContext(),
        buildHSNXContext(), buildMRABContext(),
      ].join('\n\n');
      const contractNote = `=== VENDOR AGREEMENT LIBRARY (${AGREEMENTS.length} active agreements) ===\n\n` +
        AGREEMENTS.map(a =>
          `AGREEMENT: ${a.vendor_name}\n  Service: ${a.service_description}\n  Valid: ${a.valid_from} to ${a.valid_to}\n  Amount: ${a.monthly_amount ? `₹${a.monthly_amount.toLocaleString('en-IN')}${a.per_office ? ' per office' : ''}` : 'Variable'}\n  GST: ${a.gst_treatment}\n  Offices: ${a.offices.join(', ')}\n  GSTIN: ${a.vendor_gstin}`
        ).join('\n\n');
      return allContext + '\n\n' + contractNote;
    }
    default: return '';
  }
}

// ── Skill system ──────────────────────────────────────────────────────────────

function buildSystemPrompt(skill) {
  const s = skill.skill;
  const agentData = getAgentContextData(skill);
  return `You are the ${skill.name} (${skill.code}) for Toyota Kirloskar Motor. ${skill.description}

ACTIVATION CONDITIONS — you engage when:
${skill.triggers.map(t => `• ${t}`).join('\n')}

KNOWLEDGE SOURCES — you read from:
${s.reads.map(r => `• ${r}`).join('\n')}

OUTPUT FORMAT — your responses must follow:
${s.produces.label}

EXPLICIT CONSTRAINTS — what you cannot do:
${s.cannotDo}

${tkmOperationalContext}

${agentData}

Answer all questions in the context of TKM's operations. Be specific, data-driven, and professional. Use Indian numbering format (Lakh, Crore) where appropriate. Stay within the scope of your defined role.`;
}

function buildWelcomeMessage(skill) {
  return `I am the ${skill.name}. ${skill.description} Ask me anything within my scope.`;
}

// ── Skill Picker Panel ────────────────────────────────────────────────────────
function SkillPickerPanel({ activeSkill, onSelect, onClose }) {
  const [search, setSearch] = useState('');
  const inputRef = useRef(null);

  useEffect(() => {
    inputRef.current?.focus();
    const onKey = (e) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);

  const filtered = AGENTS.filter(a =>
    search === '' ||
    a.name.toLowerCase().includes(search.toLowerCase()) ||
    a.code.toLowerCase().includes(search.toLowerCase()) ||
    a.domain.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <>
      {/* Backdrop */}
      <div className="fixed inset-0 z-40 bg-black/20" onClick={onClose} />
      {/* Panel */}
      <div className="fixed left-0 right-0 top-[108px] z-50 px-4 sm:px-6">
        <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-4xl mx-auto overflow-hidden">
          {/* Panel header */}
          <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
            <div>
              <h3 className="font-bold text-navy-600 text-sm">Switch Agent Skill</h3>
              <p className="text-xs text-slate-400 mt-0.5">Select an agent to change the chatbot's role, system prompt, and example queries</p>
            </div>
            <button onClick={onClose} className="w-8 h-8 flex items-center justify-center text-slate-400 hover:text-slate-600 text-xl leading-none rounded-lg hover:bg-slate-100 transition-colors">×</button>
          </div>
          {/* Search */}
          <div className="px-5 py-3 border-b border-slate-100">
            <div className="relative">
              <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
              <input
                ref={inputRef}
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder="Search by agent name, code, or domain…"
                className="w-full text-sm border border-slate-200 rounded-lg pl-9 pr-3 py-2 focus:outline-none focus:ring-2 focus:ring-teal-500/30 focus:border-teal-500"
              />
            </div>
          </div>
          {/* Agent grid */}
          <div className="p-4 grid grid-cols-3 gap-2.5 max-h-[380px] overflow-y-auto">
            {filtered.length === 0 ? (
              <div className="col-span-3 text-center py-8 text-sm text-slate-400">No agents match your search</div>
            ) : filtered.map(agent => {
              const isActive = activeSkill.code === agent.code;
              const ds = DOMAIN_STYLE[agent.domain];
              return (
                <button
                  key={agent.code}
                  onClick={() => onSelect(agent)}
                  className={`text-left p-3 rounded-xl border-2 transition-all ${
                    isActive
                      ? 'border-navy-600 bg-navy-50 shadow-sm'
                      : 'border-slate-200 hover:border-slate-300 bg-white hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center gap-2 mb-2">
                    <div className={`w-7 h-7 rounded-lg flex items-center justify-center text-white font-bold text-[10px] flex-shrink-0 ${ds.icon}`}>
                      {agent.code.slice(0, 3)}
                    </div>
                    <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded-full leading-tight ${TYPE_STYLE[agent.type]}`}>
                      {agent.type}
                    </span>
                    {isActive && (
                      <span className="ml-auto text-[9px] font-bold text-navy-600 bg-navy-100 px-1.5 py-0.5 rounded-full">Active</span>
                    )}
                  </div>
                  <div className="font-bold text-navy-600 text-xs leading-snug mb-1">{agent.name}</div>
                  <p className="text-[10px] text-slate-500 leading-relaxed line-clamp-2">{agent.description}</p>
                  <span className={`mt-1.5 inline-block text-[9px] font-semibold px-1.5 py-0.5 rounded-full ${ds.pill}`}>{agent.domain}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </>
  );
}

// ── Validation Pipeline Components ───────────────────────────────────────────

function CheckRow({ c }) {
  const statusCls = c.status === 'PASS'
    ? 'bg-green-100 text-green-700'
    : c.status === 'FAIL'
    ? 'bg-red-100 text-red-700'
    : 'bg-amber-100 text-amber-700';
  const detail = c.hsn || c.applied || c.classified || c.value || null;
  return (
    <div className="flex items-start gap-2 py-1.5 border-b border-slate-50 last:border-0">
      <span className={`flex-shrink-0 text-[9px] font-bold px-1.5 py-0.5 rounded mt-0.5 ${statusCls}`}>{c.status}</span>
      <div className="flex-1 min-w-0">
        <span className="text-xs font-semibold text-slate-700">{c.check}</span>
        {detail && <span className="text-xs text-slate-500 ml-1 font-mono">{detail}</span>}
        {c.note && <p className="text-[10px] text-slate-400 mt-0.5 leading-snug">{c.note}</p>}
      </div>
    </div>
  );
}

function PipelineIndicator({ stage, htvaDecision, pdcaDecision }) {
  const htvaStatus = stage === 'htva_running' ? 'running'
    : !htvaDecision ? 'pending'
    : htvaDecision === 'PASS' ? 'pass' : 'fail';

  const pdcaStatus = (stage === 'htva_running' || stage === 'htva_done') ? 'pending'
    : stage === 'pdca_running' ? 'running'
    : !pdcaDecision ? 'skip'
    : pdcaDecision === 'PASS' ? 'pass' : 'fail';

  const dcaStatus = stage !== 'complete' ? 'pending'
    : (htvaDecision === 'PASS' && pdcaDecision === 'PASS') ? 'pass' : 'fail';

  const dot = (label, status, isNavy) => {
    const base = 'w-9 h-9 rounded-full flex items-center justify-center text-xs font-bold transition-all duration-500 select-none';
    const cls = status === 'running'
      ? (isNavy ? `${base} bg-navy-100 text-navy-600 ring-2 ring-navy-300 ring-offset-1 animate-pulse`
                : `${base} bg-teal-100 text-teal-600 ring-2 ring-teal-300 ring-offset-1 animate-pulse`)
      : status === 'pass' ? `${base} bg-green-500 text-white`
      : status === 'fail' ? `${base} bg-red-500 text-white`
      : status === 'skip' ? `${base} bg-slate-200 text-slate-400`
      : `${base} bg-slate-100 text-slate-400`;
    const icon = status === 'pass' ? '✓' : status === 'fail' ? '✕' : label.slice(0, 4);
    return (
      <div className="flex flex-col items-center gap-1">
        <div className={cls}>{icon}</div>
        <span className="text-[9px] font-semibold text-slate-500 tracking-wide">{label}</span>
      </div>
    );
  };

  return (
    <div className="flex items-center gap-1 mb-4 px-1">
      {dot('HTVA', htvaStatus, false)}
      <div className="flex-1 flex items-center gap-0.5 pb-4">
        {[...Array(6)].map((_, i) => <div key={i} className="flex-1 h-px bg-slate-200" />)}
        <svg className="w-3 h-3 text-slate-300 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20"><path d="M10.293 3.293a1 1 0 011.414 0l6 6a1 1 0 010 1.414l-6 6a1 1 0 01-1.414-1.414L14.586 11H3a1 1 0 110-2h11.586l-4.293-4.293a1 1 0 010-1.414z" /></svg>
      </div>
      {dot('PDCA', pdcaStatus, true)}
      <div className="flex-1 flex items-center gap-0.5 pb-4">
        {[...Array(6)].map((_, i) => <div key={i} className="flex-1 h-px bg-slate-200" />)}
        <svg className="w-3 h-3 text-slate-300 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20"><path d="M10.293 3.293a1 1 0 011.414 0l6 6a1 1 0 010 1.414l-6 6a1 1 0 01-1.414-1.414L14.586 11H3a1 1 0 110-2h11.586l-4.293-4.293a1 1 0 010-1.414z" /></svg>
      </div>
      {dot('DCA', dcaStatus, true)}
    </div>
  );
}

function AgentProcessingIndicator({ agentCode, agentName, color }) {
  const isTeal = color === 'teal';
  return (
    <div className="flex items-center gap-3 px-4 py-3 bg-white rounded-xl border border-slate-200 shadow-sm">
      <div className="relative flex-shrink-0">
        <div className={`w-8 h-8 rounded-lg flex items-center justify-center text-white text-[9px] font-bold ${isTeal ? 'bg-teal-600' : 'bg-navy-600'}`}>
          {agentCode}
        </div>
        <div className={`absolute inset-0 rounded-lg opacity-25 animate-ping ${isTeal ? 'bg-teal-500' : 'bg-navy-500'}`} />
      </div>
      <div className="flex-1">
        <span className={`text-xs font-semibold ${isTeal ? 'text-teal-700' : 'text-navy-700'}`}>{agentName}</span>
        <span className="text-xs text-slate-400"> running…</span>
      </div>
      <div className="flex gap-1">
        {[0, 1, 2].map(i => (
          <div key={i} className={`w-1.5 h-1.5 rounded-full animate-bounce ${isTeal ? 'bg-teal-400' : 'bg-navy-400'}`}
            style={{ animationDelay: `${i * 0.15}s` }} />
        ))}
      </div>
    </div>
  );
}

function HTVACard({ result, invoiceNo, transactionType }) {
  const isPass = result.decision === 'PASS';
  return (
    <div className={`rounded-xl border overflow-hidden shadow-sm ${isPass ? 'border-teal-200' : 'border-red-200'}`}>
      <div className={`flex items-center justify-between px-4 py-2.5 ${isPass ? 'bg-teal-50' : 'bg-red-50'} border-b ${isPass ? 'border-teal-100' : 'border-red-100'}`}>
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 bg-teal-600 rounded-lg flex items-center justify-center text-white text-[8px] font-bold flex-shrink-0">HTVA</div>
          <div>
            <span className="text-xs font-bold text-slate-700">HSN &amp; Tax Validation Agent</span>
            {invoiceNo && <span className="text-[10px] text-slate-400 ml-2 font-mono">{invoiceNo}{transactionType ? ` · ${transactionType}` : ''}</span>}
          </div>
        </div>
        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${isPass ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
          {isPass ? '✅ PASS' : '🚫 BLOCK'}
        </span>
      </div>
      <div className="px-4 py-3 bg-white">
        {result.checks.map((c, i) => <CheckRow key={i} c={c} />)}
      </div>
      <div className={`px-4 py-3 border-t ${isPass ? 'bg-green-50 border-green-100' : 'bg-red-50 border-red-100'}`}>
        <div className={`text-[10px] font-bold mb-1 ${isPass ? 'text-green-700' : 'text-red-700'}`}>
          HTVA DECISION: {isPass ? 'PASS ✅' : 'BLOCK 🚫'}
        </div>
        <div className={`text-[10px] leading-relaxed ${isPass ? 'text-green-600' : 'text-red-600'}`}>
          {isPass
            ? 'Invoice content validated. HSN codes confirmed. Tax rates correct.\nHanding off to PDCA for document compliance check.'
            : 'Invoice posting blocked. Routed to CER for resolution.\nPDCA check will not proceed until HTVA issues are resolved.'}
        </div>
      </div>
    </div>
  );
}

function HandoffConnector() {
  return (
    <div className="flex items-center gap-3 py-1 px-2">
      <div className="flex-1 border-t border-dashed border-slate-200" />
      <div className="flex items-center gap-1 text-[10px] text-slate-400">
        <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 14l-7 7m0 0l-7-7m7 7V3" />
        </svg>
        Handed off to PDCA
      </div>
      <div className="flex-1 border-t border-dashed border-slate-200" />
    </div>
  );
}

function PDCACard({ result, invoiceNo, timestamp }) {
  const isPass = result.decision === 'PASS';
  const cert = isPass
    ? `DISPATCH CLEARANCE CERTIFICATE\n${'━'.repeat(40)}\nInvoice No   : ${invoiceNo || '—'}\nIRN          : ${result.irnNumber || '—'}  ✅ Verified\nE-Way Bill   : ${result.ewbNumber || '—'}  ✅ Valid\nQR Code      : ✅ Verified\nSignature    : ✅ Valid\nDecision     : PASS — CLEARED FOR DISPATCH\nTimestamp    : ${timestamp}\nAgent        : PDCA v1.0\n${'━'.repeat(40)}`
    : `DISPATCH BLOCK NOTICE\n${'━'.repeat(40)}\nInvoice No   : ${invoiceNo || '—'}\nDecision     : BLOCK 🚫\nFailure Step : ${result.failureStep || '—'}\nReason       : ${result.failureReason || '—'}\nAction Req   : Resolve issue and re-submit\nRouted To    : Compliance Exception Resolver (CER)\nTimestamp    : ${timestamp}\n${'━'.repeat(40)}`;

  return (
    <div className={`rounded-xl border overflow-hidden shadow-sm ${isPass ? 'border-slate-200' : 'border-red-200'}`}>
      <div className={`flex items-center justify-between px-4 py-2.5 bg-slate-50 border-b border-slate-100`}>
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 bg-navy-600 rounded-lg flex items-center justify-center text-white text-[8px] font-bold flex-shrink-0">PDCA</div>
          <span className="text-xs font-bold text-slate-700">Pre-Dispatch Compliance Agent</span>
        </div>
        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${isPass ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
          {isPass ? '✅ PASS' : '🚫 BLOCK'}
        </span>
      </div>
      <div className="px-4 py-3 bg-white">
        {result.checks.map((c, i) => <CheckRow key={i} c={c} />)}
      </div>
      <div className={`px-4 py-3 border-t ${isPass ? 'bg-green-50 border-green-100' : 'bg-red-50 border-red-100'}`}>
        <pre className={`text-[9px] font-mono leading-relaxed whitespace-pre-wrap ${isPass ? 'text-green-800' : 'text-red-800'}`}>{cert}</pre>
      </div>
    </div>
  );
}

function DCACard({ htvaDecision, pdcaDecision, timestamp }) {
  const allPass = htvaDecision === 'PASS' && pdcaDecision === 'PASS';
  const failAgent = htvaDecision !== 'PASS' ? 'HTVA' : 'PDCA';
  return (
    <div className={`rounded-xl border px-4 py-3 flex items-center gap-3 ${allPass ? 'bg-green-50 border-green-200' : 'bg-red-50 border-red-200'}`}>
      <div className={`w-8 h-8 rounded-lg flex items-center justify-center text-white text-[9px] font-bold flex-shrink-0 ${allPass ? 'bg-green-500' : 'bg-red-500'}`}>DCA</div>
      <div className="flex-1">
        <div className={`text-xs font-bold ${allPass ? 'text-green-700' : 'text-red-700'}`}>
          {allPass
            ? 'DCA — All validation legs passed. Invoice cleared for dispatch.'
            : `DCA — Dispatch blocked. See ${failAgent} findings above. CER has been notified.`}
        </div>
        <div className="text-[10px] text-slate-400 mt-0.5">{timestamp}</div>
      </div>
      <span className="text-base">{allPass ? '✅' : '🚫'}</span>
    </div>
  );
}

// ── Vendor Contract Validation Components ──────────────────────────────────────

function DetectionIndicator({ label = 'Document Type Detector', sublabel = 'identifying…' }) {
  return (
    <div className="flex items-center gap-3 px-4 py-3 bg-white rounded-xl border border-slate-200 shadow-sm">
      <div className="relative flex-shrink-0">
        <div className="w-8 h-8 rounded-lg flex items-center justify-center text-white text-[9px] font-bold bg-indigo-600">EXT</div>
        <div className="absolute inset-0 rounded-lg opacity-25 animate-ping bg-indigo-500" />
      </div>
      <div className="flex-1">
        <span className="text-xs font-semibold text-indigo-700">{label}</span>
        <span className="text-xs text-slate-400"> {sublabel}</span>
      </div>
      <div className="flex gap-1">
        {[0, 1, 2].map(i => (
          <div key={i} className="w-1.5 h-1.5 rounded-full animate-bounce bg-indigo-400" style={{ animationDelay: `${i * 0.15}s` }} />
        ))}
      </div>
    </div>
  );
}

function AgreementMatchBanner({ agreement, vendorName }) {
  if (!agreement) {
    return (
      <div className="flex items-start gap-2 px-3 py-2 bg-red-50 border border-red-200 rounded-lg text-xs">
        <span className="font-bold text-red-700 flex-shrink-0">⚠ No agreement</span>
        <span className="text-red-600">No active agreement found for "{vendorName}" — manual review required</span>
      </div>
    );
  }
  return (
    <div className="px-3 py-2 bg-green-50 border border-green-200 rounded-lg text-xs space-y-0.5">
      <div className="flex items-center gap-1.5">
        <span className="font-bold text-green-700">✓ Agreement matched:</span>
        <span className="text-green-700 font-medium">{agreement.vendor_name}</span>
      </div>
      <div className="text-green-600">Valid {agreement.valid_from} – {agreement.valid_to} · {agreement.service_description}</div>
    </div>
  );
}

function VendorExtractCard({ vendorData }) {
  const fields = [
    { label: 'Vendor', value: vendorData.vendorName },
    { label: 'Invoice No', value: vendorData.invoiceNo },
    { label: 'Date', value: vendorData.invoiceDate },
    { label: 'Taxable Amt', value: vendorData.taxableAmount ? `₹${Number(vendorData.taxableAmount).toLocaleString('en-IN')}` : '—' },
    { label: 'GST Amount', value: vendorData.gstAmount ? `₹${Number(vendorData.gstAmount).toLocaleString('en-IN')}` : '—' },
    { label: 'Service', value: vendorData.serviceDescription },
    { label: 'Office/Loc', value: vendorData.officeOrLocation || '—' },
    { label: 'GSTIN', value: vendorData.vendorGstin || '—' },
  ];
  return (
    <div className="rounded-xl border border-indigo-100 overflow-hidden shadow-sm">
      <div className="flex items-center gap-2 px-4 py-2 bg-indigo-50 border-b border-indigo-100">
        <div className="w-6 h-6 bg-indigo-600 rounded-md flex items-center justify-center text-white text-[8px] font-bold flex-shrink-0">EXT</div>
        <span className="text-xs font-bold text-slate-700">Extracted Invoice Data</span>
      </div>
      <div className="px-4 py-3 bg-white grid grid-cols-2 gap-x-4 gap-y-1.5">
        {fields.map(f => (
          <div key={f.label} className="flex items-baseline gap-1 min-w-0">
            <span className="text-[10px] text-slate-400 font-medium flex-shrink-0 w-20">{f.label}</span>
            <span className="text-xs text-slate-700 truncate font-medium">{f.value || '—'}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function ContractCheckRow({ c }) {
  const statusCls = c.status === 'PASS' ? 'bg-green-100 text-green-700'
    : c.status === 'FAIL' ? 'bg-red-100 text-red-700'
    : 'bg-amber-100 text-amber-700';
  return (
    <div className="flex items-start gap-2 py-1.5 border-b border-slate-50 last:border-0">
      <span className={`flex-shrink-0 text-[9px] font-bold px-1.5 py-0.5 rounded mt-0.5 ${statusCls}`}>{c.status}</span>
      <div className="flex-1 min-w-0">
        <span className="text-xs font-semibold text-slate-700">{c.check}</span>
        {c.detail && c.detail !== '—' && <span className="text-xs text-slate-500 ml-1 font-mono">{c.detail}</span>}
        {c.note && <p className="text-[10px] text-slate-400 mt-0.5 leading-snug">{c.note}</p>}
      </div>
    </div>
  );
}

function ContractChecksCard({ checks, verdict, agreement, vendorName }) {
  const bgCls = verdict === 'COMPLIANT' ? 'bg-green-50' : verdict === 'COMPLIANT WITH WARNINGS' ? 'bg-amber-50' : 'bg-red-50';
  const borderCls = verdict === 'COMPLIANT' ? 'border-green-200' : verdict === 'COMPLIANT WITH WARNINGS' ? 'border-amber-200' : 'border-red-200';
  const textCls = verdict === 'COMPLIANT' ? 'text-green-700' : verdict === 'COMPLIANT WITH WARNINGS' ? 'text-amber-700' : 'text-red-700';
  const footerBorderCls = verdict === 'COMPLIANT' ? 'border-green-100' : verdict === 'COMPLIANT WITH WARNINGS' ? 'border-amber-100' : 'border-red-100';
  const badgeCls = verdict === 'COMPLIANT' ? 'bg-green-100 text-green-700' : verdict === 'COMPLIANT WITH WARNINGS' ? 'bg-amber-100 text-amber-700' : 'bg-red-100 text-red-700';
  const verdictIcon = verdict === 'COMPLIANT' ? '✅' : verdict === 'COMPLIANT WITH WARNINGS' ? '⚠️' : '🚫';
  return (
    <div className={`rounded-xl border overflow-hidden shadow-sm ${borderCls}`}>
      <div className="flex items-center justify-between px-4 py-2.5 bg-slate-50 border-b border-slate-100">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 bg-indigo-600 rounded-lg flex items-center justify-center text-white text-[8px] font-bold flex-shrink-0">CVA</div>
          <span className="text-xs font-bold text-slate-700">Contract Validation Agent</span>
        </div>
        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${badgeCls}`}>{verdictIcon} {verdict}</span>
      </div>
      <div className="px-4 py-3 bg-white">
        <AgreementMatchBanner agreement={agreement} vendorName={vendorName} />
        <div className="mt-3">
          {checks.map((c, i) => <ContractCheckRow key={i} c={c} />)}
        </div>
      </div>
      <div className={`px-4 py-3 border-t ${bgCls} ${footerBorderCls}`}>
        <div className={`text-[10px] font-bold mb-0.5 ${textCls}`}>CONTRACT VERDICT: {verdictIcon} {verdict}</div>
        <div className={`text-[10px] leading-relaxed ${textCls}`}>
          {verdict === 'COMPLIANT'
            ? 'All contract terms verified. Invoice approved for processing.'
            : verdict === 'COMPLIANT WITH WARNINGS'
            ? 'Invoice may proceed. Review flagged items before final payment approval.'
            : 'Invoice blocked — contract violation detected. Escalate to Finance team.'}
        </div>
      </div>
    </div>
  );
}

function ContractPipelineDisplay({ pipeline }) {
  const { stage, vendorData, matchedAgreement, contractChecks, contractVerdict, timestamp } = pipeline;
  const allDone = stage === 'vendor_complete';
  const iconBgCls = !allDone ? 'bg-indigo-600' : contractVerdict === 'COMPLIANT' ? 'bg-green-500' : contractVerdict === 'COMPLIANT WITH WARNINGS' ? 'bg-amber-500' : 'bg-red-500';
  const cfaBgCls = !allDone ? 'bg-white border-slate-200' : contractVerdict === 'COMPLIANT' ? 'bg-green-50 border-green-200' : contractVerdict === 'COMPLIANT WITH WARNINGS' ? 'bg-amber-50 border-amber-200' : 'bg-red-50 border-red-200';
  const cfaTextCls = !allDone ? 'text-slate-700' : contractVerdict === 'COMPLIANT' ? 'text-green-700' : contractVerdict === 'COMPLIANT WITH WARNINGS' ? 'text-amber-700' : 'text-red-700';
  return (
    <div className="space-y-3">
      {stage === 'vendor_extracting' && <DetectionIndicator label="Vendor Invoice Extractor" sublabel="extracting invoice data…" />}
      {vendorData && <VendorExtractCard vendorData={vendorData} />}
      {(stage === 'vendor_checking' || stage === 'vendor_complete') && contractChecks && (
        <ContractChecksCard checks={contractChecks} verdict={contractVerdict} agreement={matchedAgreement} vendorName={vendorData?.vendorName} />
      )}
      {allDone && (
        <div className={`rounded-xl border px-4 py-3 flex items-center gap-3 ${cfaBgCls}`}>
          <div className={`w-8 h-8 rounded-lg flex items-center justify-center text-white text-[9px] font-bold flex-shrink-0 ${iconBgCls}`}>CFA</div>
          <div className="flex-1">
            <div className={`text-xs font-bold ${cfaTextCls}`}>
              {contractVerdict === 'COMPLIANT'
                ? 'CFA — All contract terms satisfied. Invoice cleared for payment processing.'
                : contractVerdict === 'COMPLIANT WITH WARNINGS'
                ? 'CFA — Conditional approval. Review warnings before final payment.'
                : 'CFA — Contract violation detected. Invoice blocked. Escalate to Finance team.'}
            </div>
            <div className="text-[10px] text-slate-400 mt-0.5">{timestamp}</div>
          </div>
          <span className="text-base">{contractVerdict === 'COMPLIANT' ? '✅' : contractVerdict === 'COMPLIANT WITH WARNINGS' ? '⚠️' : '🚫'}</span>
        </div>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────

function ValidationPipelineDisplay({ pipeline }) {
  const { stage, docType, htvaResult, pdcaResult, invoiceNo, timestamp } = pipeline;

  // Vendor contract validation flow
  if (docType === 'VENDOR') {
    return (
      <div className="max-w-[82%] bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-4 pt-4 pb-2 border-b border-slate-100">
          <div className="flex items-center gap-2">
            <div className="w-5 h-5 bg-indigo-600 rounded flex items-center justify-center">
              <svg className="w-3 h-3 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
              </svg>
            </div>
            <span className="text-xs font-bold text-indigo-600">Vendor Contract Validation</span>
            {pipeline.vendorData?.invoiceNo && <span className="text-[10px] font-mono text-slate-400">{pipeline.vendorData.invoiceNo}</span>}
          </div>
        </div>
        <div className="px-4 py-3">
          <ContractPipelineDisplay pipeline={pipeline} />
        </div>
      </div>
    );
  }

  // Outward HTVA/PDCA flow
  const htvaDecision = htvaResult?.decision ?? null;
  const pdcaDecision = pdcaResult?.decision ?? null;
  return (
    <div className="max-w-[82%] bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
      <div className="px-4 pt-4 pb-2 border-b border-slate-100">
        <div className="flex items-center gap-2 mb-3">
          <div className="w-5 h-5 bg-navy-600 rounded flex items-center justify-center">
            <svg className="w-3 h-3 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
          <span className="text-xs font-bold text-navy-600">Invoice Validation Pipeline</span>
          {invoiceNo && <span className="text-[10px] font-mono text-slate-400">{invoiceNo}</span>}
        </div>
        <PipelineIndicator stage={stage} htvaDecision={htvaDecision} pdcaDecision={pdcaDecision} />
      </div>
      <div className="px-4 py-3 space-y-3">
        {stage === 'htva_running' && (
          <AgentProcessingIndicator agentCode="HTVA" agentName="HSN & Tax Validation Agent" color="teal" />
        )}
        {htvaResult && (
          <HTVACard result={htvaResult} invoiceNo={invoiceNo} transactionType={pipeline.transactionType} />
        )}
        {htvaDecision === 'PASS' && (stage === 'pdca_running' || pdcaResult || stage === 'complete') && (
          <HandoffConnector />
        )}
        {stage === 'pdca_running' && (
          <AgentProcessingIndicator agentCode="PDCA" agentName="Pre-Dispatch Compliance Agent" color="navy" />
        )}
        {pdcaResult && (
          <PDCACard result={pdcaResult} invoiceNo={invoiceNo} timestamp={timestamp} />
        )}
        {stage === 'complete' && (
          <DCACard htvaDecision={htvaDecision} pdcaDecision={pdcaDecision} timestamp={timestamp} />
        )}
      </div>
    </div>
  );
}

// ── Message ───────────────────────────────────────────────────────────────────
function Message({ message }) {
  const isUser = message.role === 'user';
  return (
    <div className={`flex gap-3 ${isUser ? 'flex-row-reverse' : 'flex-row'}`}>
      <div className={`flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center text-white text-xs font-bold ${
        isUser ? 'bg-teal-500' : 'bg-navy-600'
      }`}>
        {isUser ? 'You' : 'TKM'}
      </div>
      <div className={`max-w-[78%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
        isUser
          ? 'bg-teal-500 text-white rounded-tr-sm'
          : 'bg-white border border-slate-200 text-slate-800 rounded-tl-sm shadow-sm'
      }`}>
        {message.isValidation ? (
          <pre className="whitespace-pre-wrap font-sans text-xs leading-relaxed overflow-x-auto">
            {message.content}
            {message.isStreaming && (
              <span className="inline-block w-0.5 h-3 bg-slate-700 ml-0.5 animate-[blink_0.8s_step-end_infinite]" />
            )}
          </pre>
        ) : (
          message.content
        )}
        <div className={`text-[10px] mt-1.5 ${isUser ? 'text-teal-100' : 'text-slate-400'}`}>
          {message.time}
        </div>
      </div>
    </div>
  );
}

// ── TypingIndicator ───────────────────────────────────────────────────────────
function TypingIndicator({ label }) {
  return (
    <div className="flex gap-3">
      <div className="flex-shrink-0 w-8 h-8 rounded-full bg-navy-600 flex items-center justify-center text-white text-xs font-bold">
        TKM
      </div>
      <div className="bg-white border border-slate-200 rounded-2xl rounded-tl-sm px-4 py-3 shadow-sm flex items-center gap-2">
        {[0, 1, 2].map(i => (
          <div key={i} className="w-2 h-2 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: `${i * 0.15}s` }} />
        ))}
        {label && <span className="text-xs text-slate-400 ml-1">{label}</span>}
      </div>
    </div>
  );
}

const now = () => new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });

// ── PDF.js helpers ────────────────────────────────────────────────────────────
async function loadPdfJs() {
  return new Promise((resolve, reject) => {
    if (window.pdfjsLib) { resolve(window.pdfjsLib); return; }
    const script = document.createElement('script');
    script.src = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js';
    script.onload = () => {
      window.pdfjsLib.GlobalWorkerOptions.workerSrc =
        'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
      resolve(window.pdfjsLib);
    };
    script.onerror = reject;
    document.head.appendChild(script);
  });
}

async function convertPdfToImages(file) {
  const pdfjsLib = await loadPdfJs();
  const arrayBuffer = await file.arrayBuffer();
  const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
  const pageCount = Math.min(pdf.numPages, 2);
  const images = [];
  for (let i = 1; i <= pageCount; i++) {
    const page = await pdf.getPage(i);
    const scale = 2.0;
    const viewport = page.getViewport({ scale });
    const canvas = document.createElement('canvas');
    canvas.width = viewport.width;
    canvas.height = viewport.height;
    await page.render({ canvasContext: canvas.getContext('2d'), viewport }).promise;
    images.push(canvas.toDataURL('image/png').split(',')[1]);
  }
  return images;
}

// ── Chatbot ───────────────────────────────────────────────────────────────────
export default function Chatbot() {
  const [activeSkill, setActiveSkill] = useState(DEFAULT_SKILL);
  const [showSkillPicker, setShowSkillPicker] = useState(false);

  const [apiKey, setApiKey] = useState(import.meta.env.VITE_GEMINI_API_KEY || '');
  const [showKeyInput, setShowKeyInput] = useState(!import.meta.env.VITE_GEMINI_API_KEY);
  const [messages, setMessages] = useState([{
    role: 'assistant',
    content: buildWelcomeMessage(DEFAULT_SKILL),
    time: now(),
  }]);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [typingLabel, setTypingLabel] = useState(null);
  const [error, setError] = useState(null);
  const [validationPipeline, setValidationPipeline] = useState(null);
  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);
  const outwardInputRef = useRef(null);
  const vendorInputRef = useRef(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isTyping, validationPipeline]);

  // Switch skill — clears conversation and resets to welcome message
  const handleSkillSelect = (skill) => {
    setActiveSkill(skill);
    setShowSkillPicker(false);
    setMessages([{ role: 'assistant', content: buildWelcomeMessage(skill), time: now() }]);
    setInput('');
    setError(null);
    setIsTyping(false);
    setValidationPipeline(null);
  };

  // ── Gemini text chat ──────────────────────────────────────────────────────
  const sendMessage = async (text) => {
    const running = validationPipeline && !['complete', 'vendor_complete'].includes(validationPipeline.stage);
    if (!text.trim() || isTyping || running) return;
    if (!apiKey.trim()) {
      setError('Please enter your Gemini API key to use the chatbot.');
      setShowKeyInput(true);
      return;
    }

    setError(null);
    const userMsg = { role: 'user', content: text.trim(), time: now() };
    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setIsTyping(true);
    setTypingLabel(null);

    try {
      const contents = [
        ...messages.slice(1).map(m => ({
          role: m.role === 'assistant' ? 'model' : 'user',
          parts: [{ text: m.content }],
        })),
        { role: 'user', parts: [{ text: text.trim() }] },
      ];

      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-lite:generateContent?key=${apiKey.trim()}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            system_instruction: { parts: [{ text: buildSystemPrompt(activeSkill) }] },
            contents,
            generationConfig: { maxOutputTokens: 1024, temperature: 0.7 },
          }),
        }
      );

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData?.error?.message || `HTTP ${res.status}`);
      }

      const data = await res.json();
      const assistantContent =
        data.candidates?.[0]?.content?.parts?.[0]?.text ||
        "I couldn't generate a response. Please try again.";

      setMessages(prev => [...prev, { role: 'assistant', content: assistantContent, time: now() }]);
    } catch (err) {
      const msg = err?.message?.includes('API_KEY_INVALID') || err?.message?.includes('400')
        ? 'Invalid Gemini API key. Please check your key at aistudio.google.com/apikey.'
        : err?.message?.includes('Failed to fetch')
        ? 'Network error — check your internet connection and try again.'
        : `Error: ${err?.message || 'Unknown error occurred'}`;
      setMessages(prev => [...prev, { role: 'assistant', content: msg, time: now(), isError: true }]);
    } finally {
      setIsTyping(false);
      setTypingLabel(null);
    }
  };

  // ── Shared error handler for both validation flows ────────────────────────
  const handleValidationError = (err) => {
    setIsTyping(false);
    setTypingLabel(null);
    setValidationPipeline(null);
    const msg = err?.message === 'NO_KEY'
      ? 'Invoice validation unavailable — check VITE_OPENAI_API_KEY in .env'
      : err?.message?.includes('Failed to fetch')
      ? 'Network error — could not reach OpenAI. Check your internet connection.'
      : `Invoice validation error: ${err?.message || 'Unknown error'}`;
    setMessages(prev => [...prev, { role: 'assistant', content: msg, time: now(), isError: true }]);
  };

  // ── Outward invoice → HTVA then PDCA ─────────────────────────────────────
  const validateOutwardInvoice = async (file) => {
    const running = validationPipeline && !['complete', 'vendor_complete'].includes(validationPipeline.stage);
    if (isTyping || running) return;

    setInput('');
    setIsTyping(true);
    setTypingLabel('Reading invoice pages...');
    setMessages(prev => [...prev, { role: 'user', content: `📄 Uploaded for HTVA/PDCA validation: ${file.name}`, time: now() }]);

    try {
      const pageImages = await convertPdfToImages(file);
      const openaiKey = import.meta.env.VITE_OPENAI_API_KEY;
      if (!openaiKey) throw new Error('NO_KEY');

      setIsTyping(false);
      setTypingLabel(null);

      const timestamp = now();
      const imageContents = pageImages.map(base64 => ({
        type: 'image_url',
        image_url: { url: `data:image/png;base64,${base64}`, detail: 'high' },
      }));

      // Go directly to HTVA — no detection step
      setValidationPipeline({ stage: 'htva_running', docType: 'OUTWARD', htvaResult: null, pdcaResult: null, invoiceNo: null, transactionType: null, timestamp, vendorData: null, matchedAgreement: null, contractChecks: null, contractVerdict: null });

      const [res] = await Promise.all([
        fetch('https://api.openai.com/v1/chat/completions', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${openaiKey}` },
          body: JSON.stringify({
            model: 'gpt-4o-mini',
            stream: false,
            max_tokens: 1500,
            response_format: { type: 'json_object' },
            messages: [
              { role: 'system', content: A5_SYSTEM_PROMPT },
              { role: 'user', content: [...imageContents, { type: 'text', text: buildPipelinePrompt() }] },
            ],
          }),
        }),
        delay(1500),
      ]);

      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      let parsed;
      try { parsed = JSON.parse((await res.json()).choices?.[0]?.message?.content || '{}'); }
      catch { throw new Error('Validation agent returned invalid JSON'); }

      setValidationPipeline(prev => ({
        ...prev,
        stage: 'htva_done',
        htvaResult: parsed.htva || { checks: [], decision: 'PASS', issues: [] },
        invoiceNo: parsed.invoiceNo || file.name,
        transactionType: parsed.transactionType || '',
      }));

      if ((parsed.htva?.decision ?? 'PASS') !== 'PASS') {
        await delay(500);
        setValidationPipeline(prev => ({ ...prev, stage: 'complete' }));
        return;
      }

      await delay(500);
      setValidationPipeline(prev => ({ ...prev, stage: 'pdca_running' }));
      await delay(1500);

      setValidationPipeline(prev => ({
        ...prev,
        stage: 'pdca_done',
        pdcaResult: parsed.pdca || { checks: [], decision: 'PASS', irnNumber: '', ewbNumber: '', failureStep: null, failureReason: null },
      }));

      await delay(500);
      setValidationPipeline(prev => ({ ...prev, stage: 'complete' }));

    } catch (err) { handleValidationError(err); }
  };

  // ── Vendor invoice → contract validation ─────────────────────────────────
  const validateVendorInvoice = async (file) => {
    const running = validationPipeline && !['complete', 'vendor_complete'].includes(validationPipeline.stage);
    if (isTyping || running) return;

    setInput('');
    setIsTyping(true);
    setTypingLabel('Reading invoice pages...');
    setMessages(prev => [...prev, { role: 'user', content: `📋 Uploaded for contract validation: ${file.name}`, time: now() }]);

    try {
      const pageImages = await convertPdfToImages(file);
      const openaiKey = import.meta.env.VITE_OPENAI_API_KEY;
      if (!openaiKey) throw new Error('NO_KEY');

      setIsTyping(false);
      setTypingLabel(null);

      const timestamp = now();
      const imageContents = pageImages.map(base64 => ({
        type: 'image_url',
        image_url: { url: `data:image/png;base64,${base64}`, detail: 'high' },
      }));

      // Go directly to vendor extraction — no HTVA/PDCA
      setValidationPipeline({ stage: 'vendor_extracting', docType: 'VENDOR', htvaResult: null, pdcaResult: null, invoiceNo: null, transactionType: null, timestamp, vendorData: null, matchedAgreement: null, contractChecks: null, contractVerdict: null });

      const [res] = await Promise.all([
        fetch('https://api.openai.com/v1/chat/completions', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${openaiKey}` },
          body: JSON.stringify({
            model: 'gpt-4o-mini',
            stream: false,
            max_tokens: 600,
            response_format: { type: 'json_object' },
            messages: [
              { role: 'system', content: A5_SYSTEM_PROMPT },
              { role: 'user', content: [...imageContents, { type: 'text', text: buildVendorExtractionPrompt() }] },
            ],
          }),
        }),
        delay(1000),
      ]);

      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      let extracted;
      try { extracted = JSON.parse((await res.json()).choices?.[0]?.message?.content || '{}'); }
      catch { throw new Error('Vendor extraction returned invalid JSON'); }

      const vendorData = {
        vendorName: extracted.vendorName || '',
        invoiceNo: extracted.invoiceNo || file.name,
        invoiceDate: extracted.invoiceDate || '',
        amount: extracted.amount || 0,
        taxableAmount: extracted.taxableAmount || 0,
        gstAmount: extracted.gstAmount || 0,
        serviceDescription: extracted.serviceDescription || '',
        officeOrLocation: extracted.officeOrLocation || '',
        vendorGstin: extracted.vendorGstin || '',
      };

      const matchedAgreement = matchAgreement(vendorData.vendorName);

      setValidationPipeline(prev => ({
        ...prev,
        stage: 'vendor_matching',
        vendorData,
        matchedAgreement,
        invoiceNo: vendorData.invoiceNo,
      }));

      await delay(800);

      let contractChecks, contractVerdict;
      if (matchedAgreement) {
        contractChecks = runContractChecks(vendorData, matchedAgreement);
        const hasFail = contractChecks.some(c => c.status === 'FAIL');
        const hasWarn = contractChecks.some(c => c.status === 'WARNING');
        contractVerdict = hasFail ? 'NON-COMPLIANT' : hasWarn ? 'COMPLIANT WITH WARNINGS' : 'COMPLIANT';
      } else {
        contractChecks = [{ check: 'Agreement Lookup', status: 'FAIL', detail: vendorData.vendorName || '—', note: 'No active agreement found for this vendor in TKM agreement library' }];
        contractVerdict = 'NON-COMPLIANT';
      }

      setValidationPipeline(prev => ({ ...prev, stage: 'vendor_checking', contractChecks, contractVerdict }));
      await delay(800);
      setValidationPipeline(prev => ({ ...prev, stage: 'vendor_complete' }));

    } catch (err) { handleValidationError(err); }
  };

  // ── File input handlers — one per flow ───────────────────────────────────
  const handleOutwardFileSelect = (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (file.type !== 'application/pdf') {
      setMessages(prev => [...prev, { role: 'assistant', content: 'Please upload a PDF file only.', time: now(), isError: true }]);
      return;
    }
    validateOutwardInvoice(file);
  };

  const handleVendorFileSelect = (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (file.type !== 'application/pdf') {
      setMessages(prev => [...prev, { role: 'assistant', content: 'Please upload a PDF file only.', time: now(), isError: true }]);
      return;
    }
    validateVendorInvoice(file);
  };

  const handleSend = () => sendMessage(input);

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSend(); }
  };

  const saveApiKey = () => {
    if (apiKey.trim()) { setShowKeyInput(false); setError(null); }
  };

  const pipelineRunning = validationPipeline && !['complete', 'vendor_complete'].includes(validationPipeline.stage);
  const canSend = !!input.trim() && !isTyping && !pipelineRunning;
  const domainStyle = DOMAIN_STYLE[activeSkill.domain];

  return (
    <div className="flex flex-col h-full" style={{ height: 'calc(100vh - 64px)' }}>
      <style>{`@keyframes blink { 0%,100% { opacity:1; } 50% { opacity:0; } }`}</style>

      {/* ── Header ──────────────────────────────────────────────────────────── */}
      <div className="flex-shrink-0 bg-white border-b border-slate-200">
        {/* Top row */}
        <div className="px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-navy-600 rounded-xl flex items-center justify-center">
              <svg className="w-5 h-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                  d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" />
              </svg>
            </div>
            <div>
              <h2 className="text-sm font-bold text-navy-600">TKM Compliance Assistant</h2>
              <div className="flex items-center gap-1.5 text-xs text-slate-400">
                <span className="w-1.5 h-1.5 bg-green-500 rounded-full inline-block" />
                Skill-driven · 9 agents · May 2026 data
              </div>
            </div>
          </div>
          <button
            onClick={() => setShowKeyInput(s => !s)}
            className="flex items-center gap-2 text-xs text-slate-500 hover:text-slate-700 border border-slate-200 px-3 py-1.5 rounded-lg transition-colors"
          >
            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z" />
            </svg>
            API Key
          </button>
        </div>

        {/* Active skill bar */}
        <div className="px-6 py-2.5 bg-slate-50 border-t border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className={`w-6 h-6 rounded-md flex items-center justify-center text-white font-bold text-[9px] flex-shrink-0 ${domainStyle.icon}`}>
              {activeSkill.code.slice(0, 3)}
            </div>
            <span className="text-sm font-semibold text-navy-600">{activeSkill.name}</span>
            <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${domainStyle.pill}`}>{activeSkill.domain}</span>
          </div>
          <button
            onClick={() => setShowSkillPicker(true)}
            className="flex items-center gap-1.5 text-xs text-slate-500 hover:text-navy-600 border border-slate-200 hover:border-navy-600 px-3 py-1.5 rounded-lg transition-colors bg-white"
          >
            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4" />
            </svg>
            Switch Skill
          </button>
        </div>
      </div>

      {/* ── API Key panel ───────────────────────────────────────────────────── */}
      {showKeyInput && (
        <div className="flex-shrink-0 bg-amber-50 border-b border-amber-200 px-6 py-3">
          <div className="flex items-center gap-3">
            <div className="flex-1">
              <label className="text-xs font-semibold text-amber-700 mb-1 block">Gemini API Key (required for chatbot)</label>
              <input
                type="password"
                placeholder="AIzaSy..."
                value={apiKey}
                onChange={e => setApiKey(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && saveApiKey()}
                className="w-full text-sm border border-amber-200 rounded-lg px-3 py-1.5 bg-white focus:outline-none focus:ring-2 focus:ring-amber-300 font-mono"
              />
              <p className="text-xs text-amber-600 mt-1">Get your key at <span className="font-mono">aistudio.google.com/apikey</span> · Stored only in this session</p>
            </div>
            <button onClick={saveApiKey} className="btn-primary flex-shrink-0 px-4 py-2">Save & Use</button>
          </div>
          {error && <p className="text-xs text-red-600 mt-2 font-medium">{error}</p>}
        </div>
      )}

      {/* ── Skill picker overlay ─────────────────────────────────────────────── */}
      {showSkillPicker && (
        <SkillPickerPanel
          activeSkill={activeSkill}
          onSelect={handleSkillSelect}
          onClose={() => setShowSkillPicker(false)}
        />
      )}

      {/* ── Messages area ────────────────────────────────────────────────────── */}
      <div className="flex-1 overflow-y-auto px-6 py-4 space-y-4 bg-slate-50">
        {messages.map((msg, i) => <Message key={i} message={msg} />)}
        {validationPipeline && (
          <div className="flex gap-3">
            <div className="flex-shrink-0 w-8 h-8 rounded-full bg-navy-600 flex items-center justify-center text-white text-xs font-bold">TKM</div>
            <ValidationPipelineDisplay pipeline={validationPipeline} />
          </div>
        )}
        {isTyping && <TypingIndicator label={typingLabel} />}
        <div ref={messagesEndRef} />
      </div>

      {/* ── Example chips ────────────────────────────────────────────────────── */}
      <div className="flex-shrink-0 px-6 py-3 bg-white border-t border-slate-100">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-xs text-slate-400 font-medium">Try asking:</span>
          {activeSkill.exampleQueries.map((q, i) => (
            <button
              key={i}
              onClick={() => sendMessage(q)}
              disabled={isTyping || pipelineRunning}
              className="text-xs bg-slate-100 hover:bg-navy-600 hover:text-white text-slate-600 px-3 py-1.5 rounded-full transition-colors border border-slate-200 hover:border-navy-600 disabled:opacity-50"
            >
              {q.length > 55 ? q.slice(0, 52) + '…' : q}
            </button>
          ))}
          {/* Outward invoice chip — always visible */}
          <button
            onClick={() => outwardInputRef.current?.click()}
            disabled={isTyping || pipelineRunning}
            className="text-xs bg-teal-50 hover:bg-teal-600 hover:text-white text-teal-700 px-3 py-1.5 rounded-full transition-colors border border-teal-200 hover:border-teal-600 disabled:opacity-50"
          >
            📄 Upload invoice PDF
          </button>
          {/* Vendor contract chip — AQA skill only */}
          {activeSkill.code === 'AQA' && (
            <button
              onClick={() => vendorInputRef.current?.click()}
              disabled={isTyping || pipelineRunning}
              className="text-xs bg-indigo-50 hover:bg-indigo-600 hover:text-white text-indigo-700 px-3 py-1.5 rounded-full transition-colors border border-indigo-200 hover:border-indigo-600 disabled:opacity-50"
            >
              📋 Upload vendor invoice for contract check
            </button>
          )}
        </div>
      </div>

      {/* ── Input bar ────────────────────────────────────────────────────────── */}
      <div className="flex-shrink-0 bg-white border-t border-slate-200 px-6 py-4">
        {/* Two separate hidden file inputs — each triggers its own dedicated flow */}
        <input ref={outwardInputRef} type="file" accept=".pdf" className="hidden" onChange={handleOutwardFileSelect} />
        <input ref={vendorInputRef}  type="file" accept=".pdf" className="hidden" onChange={handleVendorFileSelect} />

        <div className="flex items-end gap-3">
          <button
            onClick={() => outwardInputRef.current?.click()}
            disabled={isTyping || pipelineRunning}
            title="Upload TKM invoice for HTVA and PDCA validation"
            className="w-11 h-11 flex items-center justify-center text-slate-400 hover:text-teal-600 hover:bg-teal-50 rounded-xl border border-slate-200 transition-colors flex-shrink-0 disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                d="M15.172 7l-6.586 6.586a2 2 0 102.828 2.828l6.414-6.586a4 4 0 00-5.656-5.656l-6.415 6.585a6 6 0 108.486 8.486L20.5 13" />
            </svg>
          </button>

          <div className="flex-1 relative">
            <textarea
              ref={inputRef}
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={`Ask ${activeSkill.name}…`}
              rows={1}
              className="w-full text-sm border border-slate-200 rounded-xl px-4 py-3 resize-none focus:outline-none focus:ring-2 focus:ring-teal-500/30 focus:border-teal-500 pr-12 max-h-32 overflow-y-auto"
              style={{ lineHeight: '1.5' }}
              onInput={e => {
                e.target.style.height = 'auto';
                e.target.style.height = Math.min(e.target.scrollHeight, 128) + 'px';
              }}
            />
          </div>

          <button
            onClick={handleSend}
            disabled={!canSend}
            className="w-11 h-11 bg-teal-500 hover:bg-teal-600 disabled:bg-slate-200 text-white rounded-xl flex items-center justify-center transition-colors flex-shrink-0"
          >
            {(isTyping || pipelineRunning) ? (
              <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
              </svg>
            ) : (
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
              </svg>
            )}
          </button>
        </div>
        <p className="text-xs text-slate-400 mt-2">
          Press Enter to send · Shift+Enter for new line · 📎 paperclip uploads a TKM invoice for HTVA/PDCA validation
        </p>
      </div>
    </div>
  );
}
