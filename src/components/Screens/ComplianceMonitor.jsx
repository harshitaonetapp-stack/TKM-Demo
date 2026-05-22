import { useState, useMemo, useEffect, useRef } from 'react';
import {
  complianceMetrics, irnErrors, ewbMissing, hsnWarnings, taxTypeErrors, dispatchClearance,
} from '../../data/mockData';

// ─── Checklists ───────────────────────────────────────────────────────────────
const CHECKLISTS = {
  GSTIN: [
    { title: 'Verify dealer GSTIN status on GST portal',      desc: "Check if dealer's GSTIN is active at gstin.gov.in" },
    { title: 'Notify dealer to reactivate GSTIN',             desc: 'Dealer to file pending returns with their GST department' },
    { title: 'Update customer master in SAP',                 desc: 'Update customer record with correct active GSTIN (XD02)' },
    { title: 'Re-verify GSTIN on IRP portal',                 desc: 'Confirm GSTIN shows active on IRP portal' },
    { title: 'Retrigger E-invoice generation',                desc: 'Submit invoice again to IRP portal for IRN' },
  ],
  DUPLICATE: [
    { title: 'Identify original invoice on IRP portal',       desc: 'Search for existing IRN with same invoice number' },
    { title: 'Cancel the duplicate invoice in SAP',           desc: 'Use transaction VF11 to cancel the duplicate billing doc' },
    { title: 'Regenerate invoice with new sequential number', desc: 'Create new invoice with next available number' },
    { title: 'Submit new invoice to IRP portal for IRN',      desc: 'Submit corrected invoice for IRN generation' },
    { title: 'Confirm new IRN received and QR code generated',desc: 'Verify IRN received and QR code generated' },
  ],
  HSN: [
    { title: 'Identify correct HSN code from HSN master',     desc: 'Find correct 8-digit HSN code for this product category' },
    { title: 'Update HSN master table if missing',            desc: 'Add correct HSN code to master if not present' },
    { title: 'Correct invoice line item with right HSN code', desc: 'Update billing document in SAP with correct HSN (VF02)' },
    { title: 'Verify applicable tax rate matches corrected HSN', desc: 'Confirm GST rate is correct for updated HSN code' },
    { title: 'Resubmit corrected invoice for IRN generation', desc: 'Submit corrected invoice to IRP portal' },
  ],
  API: [
    { title: 'Check IRP portal status for outages',           desc: 'Visit einvoice1.gst.gov.in for portal outage info', isRetry: true },
    { title: 'System will auto-retry in 15 minutes',          desc: 'Auto-retry in progress — retry attempt 2 of 3', isRetry: true },
    { title: 'If all 3 retries fail, submit manually',        desc: 'Use IRP portal directly to submit invoice' },
    { title: 'Enter received IRN number manually',            desc: 'Enter IRN number received from IRP into the platform' },
    { title: 'Confirm QR code and digital signature are valid',desc: 'Verify QR and digital signature are valid on invoice' },
  ],
  IRN: [
    { title: 'Review invoice for missing mandatory fields',   desc: 'Check all required fields present in billing document' },
    { title: 'Validate buyer GSTIN, value, and HSN codes',   desc: 'Ensure GSTIN format, invoice value and HSN codes valid' },
    { title: 'Correct field errors in SAP billing document', desc: 'Fix identified errors in SAP (transaction VF02)' },
    { title: 'Retrigger IRN generation via IRP connector',   desc: 'Submit corrected invoice through IRP portal connector' },
    { title: 'Confirm IRN, QR code and digital signature',   desc: 'Verify IRN received, QR generated, digital signature valid' },
  ],
  TAX: [
    { title: 'Compare invoice tax against HSN master rate',  desc: 'Check expected GST rate for this HSN code in master table' },
    { title: 'Identify line items with incorrect rates',     desc: 'Review each invoice line item for tax rate discrepancies' },
    { title: 'Correct tax rates in SAP for affected items',  desc: 'Update tax determination in affected billing document' },
    { title: 'Reissue corrected invoice to dealer',          desc: 'Generate and send revised invoice with correct tax amounts' },
    { title: 'Verify invoice is ready for GSTR filing',      desc: 'Confirm corrected invoice will not cause GSTR-1 mismatch' },
  ],
  EWB: [
    { title: 'Verify invoice and GSTIN details',             desc: 'Confirm consignor/consignee GSTIN and invoice data are correct' },
    { title: 'Generate E-Way Bill on EWB portal',            desc: 'Create EWB at ewaybillgst.gov.in with correct invoice details' },
    { title: 'Enter transport and vehicle details',          desc: 'Fill vehicle number, transporter ID and Part-B details' },
    { title: 'Update Part-B at time of dispatch',            desc: 'Update EWB with actual vehicle number at vehicle dispatch' },
    { title: 'Confirm EWB number and validity period',       desc: 'Record EWB number and ensure validity covers transit period' },
  ],
};

const TEAM_CONFIG = {
  'Taxation Team':  { email: 'taxation.team@tkm.co.in',  slaHours: 4   },
  'SAP IT Team':    { email: 'sap.support@tkm.co.in',    slaHours: 2   },
  'Billing Team':   { email: 'billing.team@tkm.co.in',   slaHours: 1.5 },
  'Logistics Team': { email: 'logistics.team@tkm.co.in', slaHours: 2   },
};

function getResConfig(error) {
  if (error === 'GSTIN Inactive' || error === 'GSTIN Mismatch')
    return { team: 'Taxation Team', checklist: CHECKLISTS.GSTIN };
  if (error === 'Duplicate Invoice Number')
    return { team: 'SAP IT Team', checklist: CHECKLISTS.DUPLICATE };
  if (error === 'Invalid HSN Code' || error.startsWith('HSN') || (error.includes('HSN') && !error.includes('Tax')))
    return { team: 'Taxation Team', checklist: CHECKLISTS.HSN };
  if (error === 'E-Invoice API Error' || error === 'NIC Portal Timeout')
    return { team: 'Billing Team', checklist: CHECKLISTS.API };
  if (error === 'IRN Generation Failed')
    return { team: 'Billing Team', checklist: CHECKLISTS.IRN };
  if (error === 'Tax Amount Mismatch' || error.includes('IGST') || error.includes('CGST') || error.includes('Cess') || error.includes('Tax Rate') || error.includes('Wrong Tax'))
    return { team: 'Taxation Team', checklist: CHECKLISTS.TAX };
  if (error.includes('EWB') || error.includes('Part-B') || error.includes('Distance'))
    return { team: 'Logistics Team', checklist: CHECKLISTS.EWB };
  return { team: 'Billing Team', checklist: CHECKLISTS.IRN };
}

function getAIDiagnosis(error, row) {
  if (error === 'GSTIN Inactive')
    return `GSTIN 29AAACT2727Q1ZW for ${row.dealer} ${row.state} was last active on 12 March 2026. The GSTIN became inactive due to non-filing of GSTR-3B for 2 consecutive months. Dealer must file pending returns and pay any outstanding liability to reactivate. Average resolution time for this error type is 3.2 hours.`;
  if (error === 'Duplicate Invoice Number')
    return `Invoice ${row.invoice} conflicts with an existing IRN registered on 18 May 2026 for the same invoice number. This occurs when SAP number range overlaps after a system reset. SAP BASIS team should check number range object VN for billing type ZF2 and reset the counter. Average resolution time: 1.4 hours.`;
  if (error === 'IRN Generation Failed')
    return `IRN generation failed due to invalid field in the invoice payload sent to IRP portal. Most likely cause is buyer GSTIN format mismatch or invoice value exceeding threshold without e-invoice exemption. Check fields GSTIN, invoice total, and supply type code in the billing document (SAP transaction VF03). Invoice ${row.invoice} for ${row.dealer} ${row.state}.`;
  if (error === 'E-Invoice API Error' || error === 'NIC Portal Timeout')
    return `IRP portal returned error code 2150 indicating temporary service unavailability. Portal has had 3 outages in the last 24 hours averaging 22 minutes each. Auto-retry scheduled in 15 minutes. Success rate on retry is 94% for this error code. No data correction required — awaiting portal recovery.`;
  if (error === 'Tax Amount Mismatch')
    return `Invoice line item for HSN 87032319 shows GST rate of 14% applied but HSN master expects 28% + 17% cess. Difference of ₹2,84,000 on this invoice. This will cause a mismatch in GSTR-1 filing. Must be corrected before 31 May 2026 filing deadline. Tax determination procedure ZTAX_IN needs review for ${row.dealer}.`;
  if (error === 'GSTIN Mismatch')
    return `GSTIN on invoice does not match the registered GSTIN for ${row.dealer} in the SAP customer master. Billing GSTIN suffix does not match IRP portal records. Taxation team must verify the correct GSTIN with the dealer and update SAP customer master (transaction XD02). Average resolution time: 2.8 hours.`;
  if (error.includes('HSN'))
    return `HSN code mismatch detected for invoice ${row.invoice} at ${row.dealer} ${row.state}. The HSN code in the billing document does not align with the approved product classification. Taxation team should verify correct HSN from master table and update billing document in SAP (transaction VF02). Average resolution time: 2.4 hours.`;
  if (error.includes('EWB') || error.includes('Part-B') || error.includes('Distance'))
    return `E-Way Bill issue detected for invoice ${row.invoice} at ${row.dealer} ${row.state}. Vehicle cannot be dispatched without a valid EWB. Logistics team should verify transport details and generate/update the EWB at ewaybillgst.gov.in. Vehicle is currently held at dispatch yard. Average resolution time: 1.6 hours.`;
  if (error.includes('IGST') || error.includes('CGST') || error.includes('Cess') || error.includes('Rate'))
    return `Tax type determination error for invoice ${row.invoice} at ${row.dealer} ${row.state}. Supply type classification is incorrect — SAP tax procedure ZTAX_IN requires correction. This error will cause a GSTR-1 and GSTR-3B mismatch if not corrected before filing. Average resolution time: 3.1 hours.`;
  return `Error detected for invoice ${row.invoice} at ${row.dealer} ${row.state}. Investigate the specific error details and contact the assigned team. Check SAP billing document for data quality issues.`;
}

const RESOLVED_TODAY = {
  irn: [
    { invoice: 'TKM/2526/INV/078401', dealer: 'Virat Toyota',    state: 'Karnataka',   error: 'IRN Generation Failed', resolvedAt: '09:42 AM', team: 'Billing Team' },
    { invoice: 'TKM/2526/INV/078387', dealer: 'Nandi Toyota',    state: 'Tamil Nadu',  error: 'GSTIN Mismatch',        resolvedAt: '08:15 AM', team: 'Taxation Team' },
    { invoice: 'TKM/2526/INV/078344', dealer: 'Palace Toyota',   state: 'Delhi',       error: 'NIC Portal Timeout',    resolvedAt: '07:30 AM', team: 'Billing Team' },
  ],
  ewb: [
    { invoice: 'TKM/2526/INV/078356', dealer: 'Howrah Toyota',   state: 'West Bengal', error: 'EWB Not Generated',  resolvedAt: '10:15 AM', team: 'Logistics Team' },
    { invoice: 'TKM/2526/INV/078321', dealer: 'Chowgule Toyota', state: 'Gujarat',     error: 'EWB Expired',        resolvedAt: '08:45 AM', team: 'Logistics Team' },
    { invoice: 'TKM/2526/INV/078298', dealer: 'Nandi Toyota',    state: 'Haryana',     error: 'Part-B Not Filled',  resolvedAt: '07:10 AM', team: 'Logistics Team' },
  ],
  hsn: [
    { invoice: 'TKM/2526/INV/077845', dealer: 'Virat Toyota',    state: 'Rajasthan',   error: 'HSN 87032319 vs 87032390', resolvedAt: '11:20 AM', team: 'Taxation Team' },
    { invoice: 'TKM/2526/INV/077812', dealer: 'Palace Toyota',   state: 'Delhi',       error: 'Invalid HSN Code',         resolvedAt: '09:05 AM', team: 'Taxation Team' },
    { invoice: 'TKM/2526/INV/077789', dealer: 'Chowgule Toyota', state: 'Maharashtra', error: 'HSN Rate Mismatch',        resolvedAt: '07:55 AM', team: 'Taxation Team' },
  ],
  tax: [
    { invoice: 'TKM/2526/INV/077965', dealer: 'Nandi Toyota',    state: 'Tamil Nadu',  error: 'IGST Applied — Should be CGST+SGST', resolvedAt: '10:40 AM', team: 'Taxation Team' },
    { invoice: 'TKM/2526/INV/077943', dealer: 'Virat Toyota',    state: 'Karnataka',   error: 'Cess Not Calculated',                resolvedAt: '09:18 AM', team: 'Taxation Team' },
    { invoice: 'TKM/2526/INV/077921', dealer: 'Howrah Toyota',   state: 'West Bengal', error: 'Wrong Tax Rate — 18% vs 28%',        resolvedAt: '08:00 AM', team: 'Taxation Team' },
  ],
};

const TABS = [
  { id: 'irn', label: 'IRN Errors',      data: irnErrors    },
  { id: 'ewb', label: 'EWB Missing',     data: ewbMissing   },
  { id: 'hsn', label: 'HSN Warnings',    data: hsnWarnings  },
  { id: 'tax', label: 'Tax Type Errors', data: taxTypeErrors },
];

// ─── Helpers ──────────────────────────────────────────────────────────────────
const nowTime = () => new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
const nowFull = () => new Date().toLocaleString('en-IN', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });
const genTicket = () => `TKM-RES-${Math.floor(1000 + Math.random() * 9000)}`;

// ─── MetricTile ───────────────────────────────────────────────────────────────
function MetricTile({ label, value, sub, color }) {
  return (
    <div className={`rounded-xl p-4 border ${color} flex flex-col gap-1`}>
      <div className="text-2xl font-bold">{typeof value === 'number' ? value.toLocaleString('en-IN') : value}</div>
      <div className="text-sm font-semibold">{label}</div>
      {sub && <div className="text-xs opacity-70">{sub}</div>}
    </div>
  );
}

// ─── SeverityBadge ────────────────────────────────────────────────────────────
function SeverityBadge({ severity }) {
  return severity === 'hard' ? (
    <span className="badge-error"><span className="w-1.5 h-1.5 bg-red-500 rounded-full" />Hard Block</span>
  ) : (
    <span className="badge-warn"><span className="w-1.5 h-1.5 bg-amber-500 rounded-full" />Warning</span>
  );
}

// ─── SortIcon ─────────────────────────────────────────────────────────────────
function SortIcon({ active, direction }) {
  if (!active) return <span className="text-slate-300 ml-1">↕</span>;
  return <span className="text-navy-600 ml-1">{direction === 'asc' ? '↑' : '↓'}</span>;
}

// ─── Toast ────────────────────────────────────────────────────────────────────
function Toast({ message, type = 'success', onDone }) {
  const isInfo = type === 'info';
  return (
    <div className={`fixed top-20 right-5 z-[70] flex items-center gap-3 px-5 py-3 rounded-xl shadow-2xl text-sm font-medium max-w-sm animate-[slideInRight_0.3s_ease-out] ${isInfo ? 'bg-blue-600' : 'bg-green-600'} text-white`}>
      {isInfo
        ? <svg className="w-5 h-5 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
        : <svg className="w-5 h-5 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" /></svg>
      }
      <span className="flex-1">{message}</span>
      <button onClick={onDone} className="ml-1 text-white/70 hover:text-white text-lg leading-none">×</button>
    </div>
  );
}

// ─── ResolutionModal ──────────────────────────────────────────────────────────
function ResolutionModal({ row, onCancel, onStart }) {
  const { team, checklist } = getResConfig(row.error);
  const { email, slaHours } = TEAM_CONFIG[team];
  const isHard = row.severity === 'hard';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={onCancel} />
      <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto animate-[fadeScaleIn_0.2s_ease-out]">

        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
          <div>
            <h2 className="font-bold text-navy-600">Start Resolution</h2>
            <p className="text-xs text-slate-400 mt-0.5">{row.invoice} · {row.dealer}</p>
          </div>
          <button onClick={onCancel} className="text-slate-400 hover:text-slate-600 text-2xl leading-none w-8 h-8 flex items-center justify-center">×</button>
        </div>

        <div className="px-6 py-4 space-y-5">
          {/* Section 1 — Banner */}
          {isHard ? (
            <div className="flex items-center gap-3 bg-red-50 border border-red-200 rounded-xl px-4 py-3">
              <svg className="w-5 h-5 text-red-600 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M18.364 18.364A9 9 0 005.636 5.636m12.728 12.728A9 9 0 015.636 5.636m12.728 12.728L5.636 5.636" />
              </svg>
              <p className="text-sm font-semibold text-red-700">Vehicle dispatch is blocked until this error is resolved.</p>
            </div>
          ) : (
            <div className="flex items-center gap-3 bg-amber-50 border border-amber-200 rounded-xl px-4 py-3">
              <svg className="w-5 h-5 text-amber-600 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
              <p className="text-sm font-semibold text-amber-700">Vehicle can be dispatched but invoice must be corrected before GSTR filing.</p>
            </div>
          )}

          {/* Section 1 — Error Detail */}
          <div>
            <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wide mb-3">Error Details</h3>
            <div className="bg-slate-50 rounded-xl p-4 grid grid-cols-2 gap-3">
              {[
                ['Invoice No',    row.invoice],
                ['Dealer',        row.dealer],
                ['State',         row.state],
                ['Error Type',    row.error],
                ['Hours Pending', `${row.hoursPending}h`],
                ['Severity',      isHard ? 'Hard Block' : 'Warning'],
              ].map(([label, val]) => (
                <div key={label}>
                  <div className="text-xs text-slate-400 font-medium">{label}</div>
                  <div className={`font-semibold text-slate-800 mt-0.5 text-xs ${label === 'Invoice No' ? 'font-mono' : ''}`}>{val}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Section 2 — Resolution Checklist */}
          <div>
            <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wide mb-3">Resolution Checklist</h3>
            <div className="space-y-2">
              {checklist.map((step, i) => (
                <div key={i} className="flex gap-3 p-3 bg-slate-50 rounded-lg border border-slate-100">
                  <div className="w-5 h-5 rounded border-2 border-slate-300 flex-shrink-0 mt-0.5" />
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-navy-600">Step {i + 1}</span>
                      {step.isRetry && (
                        <span className="text-[10px] bg-amber-100 text-amber-700 px-1.5 py-0.5 rounded-full font-semibold">Retry 1 of 3</span>
                      )}
                    </div>
                    <div className="text-sm font-semibold text-slate-800 mt-0.5">{step.title}</div>
                    <div className="text-xs text-slate-500 mt-0.5">{step.desc}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Section 3 — Team & SLA */}
          <div>
            <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wide mb-3">Assigned Team & SLA</h3>
            <div className="border border-slate-200 rounded-xl p-4 space-y-3">
              <div className="flex items-center gap-3 flex-wrap">
                <span className="px-3 py-1 rounded-full text-sm font-bold bg-navy-50 text-navy-600 border border-navy-100">{team}</span>
                <span className="text-sm text-slate-500">{email}</span>
              </div>
              <div className="flex items-start gap-2 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
                <svg className="w-4 h-4 text-amber-600 flex-shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <p className="text-xs text-amber-800">
                  Must be resolved within <span className="font-bold">{slaHours} hour{slaHours !== 1 ? 's' : ''}</span> to avoid GSTR filing delay.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Section 4 — Actions */}
        <div className="flex gap-3 px-6 py-4 border-t border-slate-100">
          <button onClick={onCancel}
            className="flex-1 py-2.5 rounded-xl border border-slate-200 text-sm font-medium text-slate-600 hover:bg-slate-50 transition-colors">
            Cancel
          </button>
          <button onClick={() => onStart(row)}
            className="flex-1 py-2.5 rounded-xl bg-navy-600 hover:bg-navy-700 text-white text-sm font-bold transition-colors flex items-center justify-center gap-2">
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z" />
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            Start Resolution
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── AI Diagnosis helpers ─────────────────────────────────────────────────────
const AI_SYSTEM_PROMPT = `You are a GST compliance expert for Toyota Kirloskar Motor (TKM) India.
Given an invoice error from the TKM compliance platform, provide a concise plain-language diagnosis in 3-4 sentences.
Explain: (1) what likely caused the error, (2) the business impact if unresolved, (3) the fastest fix.
Be specific to Indian GST/e-invoice rules. No bullet points — flowing prose only.`;

function buildAIUserMessage(row) {
  return `Error type: ${row.error}
Invoice: ${row.invoice}
Dealer: ${row.dealer}
State: ${row.state}
Chassis: ${row.chassis || 'N/A'}
Hours pending: ${row.hoursPending}h
Severity: ${row.severity === 'hard' ? 'Hard block — dispatch blocked' : 'Soft warning — dispatch allowed'}

Diagnose this compliance error and recommend the fastest resolution path.`;
}

// ─── ResolutionDrawer ─────────────────────────────────────────────────────────
function ResolutionDrawer({ row, resolution, onClose, onCheckStep, onMarkResolved }) {
  const [showSuccess, setShowSuccess] = useState(false);
  const [diagnosisText, setDiagnosisText] = useState('');
  const [diagnosisLoading, setDiagnosisLoading] = useState(true);
  const [diagnosisStreaming, setDiagnosisStreaming] = useState(false);
  const abortRef = useRef(null);
  const { team, checklist } = getResConfig(row.error);
  const { email } = TEAM_CONFIG[team];
  const checkedSteps = resolution.checkedSteps || {};
  const checkedCount = Object.keys(checkedSteps).length;
  const totalSteps = checklist.length;
  const progress = Math.round((checkedCount / totalSteps) * 100);
  const allChecked = checkedCount === totalSteps;

  useEffect(() => {
    setDiagnosisText('');
    setDiagnosisLoading(true);
    setDiagnosisStreaming(false);
    const apiKey = import.meta.env.VITE_OPENAI_API_KEY;
    if (!apiKey) {
      setDiagnosisText(getAIDiagnosis(row.error, row));
      setDiagnosisLoading(false);
      return;
    }
    const controller = new AbortController();
    abortRef.current = controller;
    (async () => {
      try {
        const res = await fetch('https://api.openai.com/v1/chat/completions', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${apiKey}` },
          body: JSON.stringify({
            model: 'gpt-4o-mini',
            stream: true,
            messages: [
              { role: 'system', content: AI_SYSTEM_PROMPT },
              { role: 'user', content: buildAIUserMessage(row) },
            ],
          }),
          signal: controller.signal,
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        setDiagnosisLoading(false);
        setDiagnosisStreaming(true);
        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          const chunk = decoder.decode(value, { stream: true });
          for (const line of chunk.split('\n').filter(l => l.startsWith('data: '))) {
            const data = line.slice(6);
            if (data === '[DONE]') break;
            try {
              const delta = JSON.parse(data).choices?.[0]?.delta?.content;
              if (delta) setDiagnosisText(prev => prev + delta);
            } catch {}
          }
        }
      } catch (err) {
        if (err.name !== 'AbortError') {
          setDiagnosisText(getAIDiagnosis(row.error, row));
          setDiagnosisLoading(false);
        }
      } finally {
        setDiagnosisStreaming(false);
      }
    })();
    return () => controller.abort();
  }, [row.invoice]);

  const handleMarkResolved = () => {
    setShowSuccess(true);
    onMarkResolved();
    setTimeout(() => onClose(), 1500);
  };

  const lastCheckedTime = Object.values(checkedSteps).slice(-1)[0] || null;

  const timelineSteps = [
    { label: 'Resolution Started',  sub: `Ticket ${resolution.ticketNo} created`,     time: resolution.startedAt, done: true },
    { label: 'Team Notified',        sub: `${team} · ${email}`,                         time: resolution.startedAt, done: true },
    { label: 'Steps In Progress',    sub: `${checkedCount} of ${totalSteps} steps completed`, time: lastCheckedTime,   done: checkedCount > 0 },
    { label: 'Resolved',             sub: 'Invoice cleared for dispatch',               time: resolution.resolvedAt || null, done: !!resolution.resolvedAt },
  ];

  const emailSubject = `Action Required — ${resolution.ticketNo} — ${row.error} — Invoice ${row.invoice} — ${row.dealer} ${row.state} — ${row.hoursPending}h pending`;
  const { slaHours } = TEAM_CONFIG[team];
  const emailBody = `Dear ${team},

This is an automated escalation from the TKM Compliance Platform.

Ticket No: ${resolution.ticketNo}
Invoice: ${row.invoice}
Dealer: ${row.dealer}
State: ${row.state}
Error Type: ${row.error}
Severity: ${row.severity === 'hard' ? 'Hard Block — Dispatch Blocked' : 'Warning — Dispatch Allowed'}
Hours Pending: ${row.hoursPending}h

Resolution Steps:
${checklist.map((s, i) => `${i + 1}. ${s.title}`).join('\n')}

SLA Deadline: Must be resolved within ${slaHours} hour(s) of ticket creation.
Ticket Created: ${resolution.startedAt}

— TKM Unified Compliance Platform
  Toyota Kirloskar Motor Ltd., Bidadi, Karnataka`;

  return (
    <>
      <div className="fixed inset-0 bg-black/20 z-40" onClick={onClose} />
      <div className="fixed right-0 top-0 h-full z-50 bg-white shadow-2xl border-l border-slate-200 flex flex-col animate-[slideInFromRight_0.3s_ease-out]"
        style={{ width: 440 }}>

        {/* Success overlay */}
        {showSuccess && (
          <div className="absolute inset-0 z-10 bg-white/96 flex items-center justify-center flex-col gap-4 animate-[fadeIn_0.2s_ease-out]">
            <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center animate-[scaleIn_0.3s_ease-out]">
              <svg className="w-10 h-10 text-green-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
              </svg>
            </div>
            <div className="text-center">
              <div className="text-lg font-bold text-green-700">Resolved Successfully</div>
              <div className="text-sm text-slate-500 mt-1">Invoice cleared for dispatch</div>
            </div>
          </div>
        )}

        {/* Header */}
        <div className="flex items-start justify-between px-5 py-4 border-b border-slate-100 flex-shrink-0">
          <div>
            <div className="flex items-center gap-2 mb-1 flex-wrap">
              <span className="text-xs font-bold text-slate-500 font-mono">{resolution.ticketNo}</span>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-blue-100 text-blue-700">
                <span className="w-1.5 h-1.5 bg-blue-500 rounded-full animate-pulse" />
                Resolution In Progress
              </span>
            </div>
            <h3 className="font-bold text-navy-600 text-sm">{row.invoice}</h3>
            <p className="text-xs text-slate-400 mt-0.5">{row.dealer} · {row.state} · {row.error}</p>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600 text-2xl leading-none w-8 h-8 flex items-center justify-center flex-shrink-0">×</button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto">

          {/* Checklist with progress */}
          <div className="px-5 py-4 border-b border-slate-100">
            <div className="flex items-center justify-between mb-2">
              <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wide">Resolution Checklist</h4>
              <span className="text-xs font-semibold text-teal-600">{progress}% complete</span>
            </div>
            <div className="h-2 bg-slate-100 rounded-full overflow-hidden mb-4">
              <div className="h-full bg-teal-500 rounded-full transition-all duration-500" style={{ width: `${progress}%` }} />
            </div>

            <div className="space-y-2">
              {checklist.map((step, i) => {
                const checked = !!checkedSteps[i];
                const ts = checkedSteps[i];
                return (
                  <div key={i} className={`flex gap-3 p-3 rounded-lg border transition-colors duration-200 ${checked ? 'bg-green-50 border-green-200' : 'bg-slate-50 border-slate-100'}`}>
                    <button
                      onClick={() => !checked && onCheckStep(i)}
                      disabled={checked}
                      className={`w-5 h-5 rounded flex-shrink-0 mt-0.5 flex items-center justify-center transition-all ${checked ? 'bg-green-500' : 'border-2 border-slate-300 hover:border-teal-400'}`}
                    >
                      {checked && (
                        <svg className="w-3 h-3 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                        </svg>
                      )}
                    </button>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2 flex-wrap">
                        <div className="flex items-center gap-2">
                          <span className="text-[10px] font-bold text-slate-400">Step {i + 1}</span>
                          {step.isRetry && <span className="text-[10px] bg-amber-100 text-amber-700 px-1.5 py-0.5 rounded-full font-semibold">Retry 1 of 3</span>}
                        </div>
                        {checked && ts && <span className="text-[10px] text-green-600 font-medium">{ts}</span>}
                      </div>
                      <div className={`text-sm font-semibold mt-0.5 transition-all ${checked ? 'line-through text-slate-400' : 'text-slate-800'}`}>{step.title}</div>
                      {!checked && <div className="text-xs text-slate-500 mt-0.5">{step.desc}</div>}
                    </div>
                  </div>
                );
              })}
            </div>

            {allChecked && (
              <button onClick={handleMarkResolved}
                className="w-full mt-4 py-3 rounded-xl bg-green-600 hover:bg-green-700 text-white text-sm font-bold transition-colors flex items-center justify-center gap-2 animate-[fadeScaleIn_0.25s_ease-out]">
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
                </svg>
                Mark as Resolved
              </button>
            )}
          </div>

          {/* Timeline */}
          <div className="px-5 py-4 border-b border-slate-100">
            <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wide mb-4">Timeline</h4>
            <div className="relative">
              <div className="absolute left-2.5 top-2 bottom-2 w-px bg-slate-200" />
              <div className="space-y-4">
                {timelineSteps.map((step, i) => (
                  <div key={i} className="flex gap-3 relative">
                    <div className={`w-5 h-5 rounded-full flex-shrink-0 flex items-center justify-center z-10 mt-0.5 ${step.done ? 'bg-teal-500' : 'bg-slate-200'}`}>
                      {step.done
                        ? <svg className="w-3 h-3 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" /></svg>
                        : <div className="w-2 h-2 rounded-full bg-slate-400" />}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className={`text-sm font-medium ${step.done ? 'text-slate-800' : 'text-slate-400'}`}>{step.label}</div>
                      <div className="text-xs text-slate-400">{step.sub}</div>
                      {step.done && step.time && <div className="text-xs text-teal-600 font-medium mt-0.5">{step.time}</div>}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* AI Diagnosis */}
          <div className="px-5 py-4 border-b border-slate-100">
            <div className="flex items-center gap-2 mb-3">
              <div className="w-5 h-5 bg-blue-100 rounded flex items-center justify-center">
                <svg className="w-3 h-3 text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
                </svg>
              </div>
              <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wide">AI Diagnosis</h4>
              {diagnosisStreaming && (
                <span className="text-[10px] text-blue-500 font-medium animate-pulse">Analyzing…</span>
              )}
            </div>
            <div className="bg-blue-50 border border-blue-100 rounded-xl p-3 text-xs text-slate-700 leading-relaxed min-h-[60px]">
              {diagnosisLoading ? (
                <div className="flex items-center gap-2">
                  {[0, 1, 2].map(i => (
                    <div key={i} className="w-2 h-2 bg-blue-300 rounded-full animate-bounce"
                      style={{ animationDelay: `${i * 0.15}s` }} />
                  ))}
                </div>
              ) : (
                <>
                  {diagnosisText}
                  {diagnosisStreaming && (
                    <span className="inline-block w-0.5 h-3 bg-blue-500 ml-0.5 animate-[blink_0.8s_step-end_infinite]" />
                  )}
                </>
              )}
            </div>
          </div>

          {/* Email Preview */}
          <div className="px-5 py-4">
            <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wide mb-3">Email Sent to Team</h4>
            <div className="border border-slate-200 rounded-xl overflow-hidden">
              <div className="bg-slate-50 border-b border-slate-200 px-3 py-2 space-y-1 text-xs">
                <div className="flex gap-2"><span className="text-slate-400 w-10 flex-shrink-0">From:</span><span className="text-slate-600">alerts@tkm-compliance.in</span></div>
                <div className="flex gap-2"><span className="text-slate-400 w-10 flex-shrink-0">To:</span><span className="text-slate-600">{email}</span></div>
                <div className="flex gap-2"><span className="text-slate-400 w-10 flex-shrink-0">Subj:</span><span className="font-semibold text-slate-700 leading-tight">{emailSubject}</span></div>
              </div>
              <div className="px-3 py-3 text-xs text-slate-700 font-mono whitespace-pre-wrap leading-relaxed bg-white">
                {emailBody}
              </div>
              <div className="px-3 py-3 border-t border-slate-100 bg-slate-50">
                <button className="px-4 py-2 bg-navy-600 text-white text-xs font-bold rounded-lg">
                  View in Dashboard →
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex-shrink-0 border-t border-slate-100 px-5 py-3 flex items-center justify-between bg-slate-50">
          <span className="text-xs text-slate-400">Tick steps above as you complete them</span>
          <button onClick={onClose} className="text-xs text-slate-500 hover:text-slate-700 font-medium border border-slate-200 px-3 py-1.5 rounded-lg bg-white">
            Close
          </button>
        </div>
      </div>
    </>
  );
}

// ─── ResolvedSection ──────────────────────────────────────────────────────────
function ResolvedSection({ rows }) {
  const [open, setOpen] = useState(false);
  if (!rows.length) return null;
  return (
    <div className="mt-4 border border-green-200 rounded-xl overflow-hidden">
      <button onClick={() => setOpen(o => !o)}
        className="w-full flex items-center justify-between px-4 py-3 bg-green-50 hover:bg-green-100 transition-colors">
        <div className="flex items-center gap-2">
          <svg className="w-4 h-4 text-green-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
          </svg>
          <span className="text-sm font-semibold text-green-700">Resolved Today</span>
          <span className="text-xs bg-green-200 text-green-800 px-2 py-0.5 rounded-full font-bold">{rows.length}</span>
        </div>
        <svg className={`w-4 h-4 text-green-600 transition-transform ${open ? 'rotate-180' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </button>
      {open && (
        <div className="divide-y divide-green-100">
          {rows.map((row, i) => (
            <div key={i} className="flex items-center gap-3 px-4 py-2.5 bg-green-50/50 text-xs flex-wrap">
              <span className="font-mono text-slate-600 flex-shrink-0">{row.invoice}</span>
              <span className="font-medium text-slate-700">{row.dealer}</span>
              <span className="text-slate-500">{row.state}</span>
              <span className="text-slate-500 flex-1 min-w-0 truncate">{row.error}</span>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-green-100 text-green-700 font-semibold flex-shrink-0">
                <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" /></svg>
                Resolved
              </span>
              <span className="text-slate-400 flex-shrink-0">{row.resolvedAt}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ─── ComplianceTable ──────────────────────────────────────────────────────────
const TABLE_COLS = [
  { key: 'invoice',      label: 'Invoice No'    },
  { key: 'dealer',       label: 'Dealer'        },
  { key: 'state',        label: 'State'         },
  { key: 'error',        label: 'Error Type'    },
  { key: 'hoursPending', label: 'Hours Pending' },
  { key: 'severity',     label: 'Severity'      },
];

function ComplianceTable({ data, tabId, resolutions, fadingRows, hiddenRows, resolvedTodayRows, onResolveClick, onViewTicket }) {
  const [search, setSearch] = useState('');
  const [sortConfig, setSortConfig] = useState({ key: 'hoursPending', direction: 'desc' });

  const visibleData = useMemo(
    () => data.filter(r => !hiddenRows.has(`${tabId}-${r.id}`)),
    [data, hiddenRows, tabId]
  );

  const processed = useMemo(() => {
    const q = search.toLowerCase();
    const filtered = visibleData.filter(row =>
      Object.values(row).some(v => String(v).toLowerCase().includes(q))
    );
    return [...filtered].sort((a, b) => {
      const av = a[sortConfig.key], bv = b[sortConfig.key];
      const cmp = av < bv ? -1 : av > bv ? 1 : 0;
      return sortConfig.direction === 'asc' ? cmp : -cmp;
    });
  }, [visibleData, search, sortConfig]);

  const handleSort = (key) =>
    setSortConfig(prev => ({ key, direction: prev.key === key && prev.direction === 'asc' ? 'desc' : 'asc' }));

  return (
    <div>
      <div className="flex items-center gap-3 mb-3">
        <div className="relative flex-1 max-w-xs">
          <svg className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
          <input type="text" placeholder="Search invoice, dealer, state…" value={search}
            onChange={e => setSearch(e.target.value)}
            className="pl-9 pr-4 py-2 text-sm border border-slate-200 rounded-lg w-full focus:outline-none focus:ring-2 focus:ring-teal-500/30 focus:border-teal-500" />
        </div>
        <span className="text-xs text-slate-400">{processed.length} of {visibleData.length} records</span>
      </div>

      <div className="overflow-x-auto rounded-lg border border-slate-200">
        <table className="w-full text-sm">
          <thead className="bg-slate-50">
            <tr>
              {TABLE_COLS.map(col => (
                <th key={col.key} className="table-header-cell" onClick={() => handleSort(col.key)}>
                  {col.label}<SortIcon active={sortConfig.key === col.key} direction={sortConfig.direction} />
                </th>
              ))}
              <th className="table-header-cell">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {processed.map((row, i) => {
              const key = `${tabId}-${row.id}`;
              const res = resolutions[key];
              const isInProgress = res?.status === 'in-progress';
              const isFading = fadingRows.has(key);
              return (
                <tr
                  key={row.id}
                  onClick={() => isInProgress && onViewTicket(row)}
                  className={`transition-all duration-500 ${isFading ? 'opacity-0' : 'opacity-100'} ${i % 2 === 0 ? 'bg-white' : 'bg-slate-50/50'} ${isInProgress ? 'hover:bg-blue-50/30 cursor-pointer' : 'hover:bg-slate-50/80'}`}
                >
                  <td className="table-cell font-mono text-xs text-slate-600">{row.invoice}</td>
                  <td className="table-cell font-medium">{row.dealer}</td>
                  <td className="table-cell">
                    <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs bg-slate-100 text-slate-600 font-medium">{row.state}</span>
                  </td>
                  <td className="table-cell text-slate-700">{row.error}</td>
                  <td className="table-cell">
                    <span className={`font-semibold ${row.hoursPending >= 12 ? 'text-red-600' : row.hoursPending >= 6 ? 'text-amber-600' : 'text-slate-600'}`}>
                      {row.hoursPending}h
                    </span>
                  </td>
                  <td className="table-cell"><SeverityBadge severity={row.severity} /></td>
                  <td className="table-cell" onClick={e => e.stopPropagation()}>
                    {isInProgress ? (
                      <button onClick={() => onViewTicket(row)}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-blue-100 text-blue-700 hover:bg-blue-200 transition-colors">
                        <span className="w-1.5 h-1.5 bg-blue-500 rounded-full animate-pulse" />
                        Resolution In Progress
                      </button>
                    ) : (
                      <button onClick={() => onResolveClick(row)}
                        className="text-xs text-teal-600 hover:text-teal-700 font-medium hover:underline">
                        Resolve →
                      </button>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <ResolvedSection rows={resolvedTodayRows} />
    </div>
  );
}

// ─── ComplianceMonitor ────────────────────────────────────────────────────────
export default function ComplianceMonitor() {
  const [activeTab, setActiveTab]       = useState('irn');
  const [resolutions, setResolutions]   = useState({});
  const [fadingRows, setFadingRows]     = useState(new Set());
  const [hiddenRows, setHiddenRows]     = useState(new Set());
  const [modalRow, setModalRow]         = useState(null);
  const [drawerRow, setDrawerRow]       = useState(null);
  const [drawerTabId, setDrawerTabId]   = useState(null);
  const [toast, setToast]               = useState(null);
  const [dynamicResolved, setDynamicResolved] = useState({});

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4000);
  };

  const handleStartResolution = (row) => {
    const key = `${activeTab}-${row.id}`;
    const ticketNo = genTicket();
    const { team } = getResConfig(row.error);
    setResolutions(prev => ({
      ...prev,
      [key]: { ticketNo, status: 'in-progress', checkedSteps: {}, startedAt: nowFull() },
    }));
    setModalRow(null);
    showToast(`Resolution started — ${ticketNo} created — ${team} assigned`, 'info');
  };

  const handleCheckStep = (row, tabId, stepIdx) => {
    const key = `${tabId}-${row.id}`;
    setResolutions(prev => ({
      ...prev,
      [key]: {
        ...prev[key],
        checkedSteps: { ...prev[key].checkedSteps, [stepIdx]: nowTime() },
      },
    }));
  };

  const handleMarkResolved = (row, tabId) => {
    const key = `${tabId}-${row.id}`;
    setResolutions(prev => ({
      ...prev,
      [key]: { ...prev[key], status: 'resolved', resolvedAt: nowFull() },
    }));
    const { team } = getResConfig(row.error);
    setDynamicResolved(prev => ({
      ...prev,
      [tabId]: [...(prev[tabId] || []), {
        invoice: row.invoice, dealer: row.dealer, state: row.state,
        error: row.error, resolvedAt: nowTime(), team,
      }],
    }));
    setFadingRows(prev => new Set([...prev, key]));
    setTimeout(() => {
      setHiddenRows(prev => new Set([...prev, key]));
      setFadingRows(prev => { const s = new Set(prev); s.delete(key); return s; });
    }, 500);
    showToast(`Invoice ${row.invoice} resolved — IRN now valid — vehicle cleared for dispatch`);
  };

  const handleViewTicket = (row, tabId) => {
    setDrawerRow(row);
    setDrawerTabId(tabId);
  };

  const getTabCount = (tabId) => {
    const tab = TABS.find(t => t.id === tabId);
    return tab ? tab.data.filter(r => !hiddenRows.has(`${tabId}-${r.id}`)).length : 0;
  };

  const totalResolved = Object.values(resolutions).filter(r => r.status === 'resolved').length;
  const currentErrors = Math.max(0, complianceMetrics.errors - totalResolved);

  const currentTab = TABS.find(t => t.id === activeTab);
  const activeVisible = currentTab.data.filter(r => !hiddenRows.has(`${activeTab}-${r.id}`));
  const hardErrors = activeVisible.filter(r => r.severity === 'hard').length;
  const warnings   = activeVisible.filter(r => r.severity === 'warn').length;

  const resolvedTodayRows = [
    ...(RESOLVED_TODAY[activeTab] || []),
    ...(dynamicResolved[activeTab] || []),
  ];

  const drawerResolution = drawerRow && drawerTabId ? resolutions[`${drawerTabId}-${drawerRow.id}`] : null;

  const cleared   = dispatchClearance.cleared;
  const blocked   = dispatchClearance.blocked;
  const clearPct  = Math.round((cleared / (cleared + blocked)) * 100);

  return (
    <div className="p-6 space-y-5 relative">
      <style>{`
        @keyframes fadeScaleIn    { from { opacity:0; transform:scale(0.96); }   to { opacity:1; transform:scale(1); } }
        @keyframes slideInRight   { from { opacity:0; transform:translateX(40px); } to { opacity:1; transform:translateX(0); } }
        @keyframes slideInFromRight { from { transform:translateX(100%); } to { transform:translateX(0); } }
        @keyframes scaleIn        { from { transform:scale(0); opacity:0; } to { transform:scale(1); opacity:1; } }
        @keyframes fadeIn         { from { opacity:0; } to { opacity:1; } }
        @keyframes blink          { 0%,100% { opacity:1; } 50% { opacity:0; } }
      `}</style>

      {toast && <Toast message={toast.message} type={toast.type} onDone={() => setToast(null)} />}

      {modalRow && (
        <ResolutionModal row={modalRow} onCancel={() => setModalRow(null)} onStart={handleStartResolution} />
      )}

      {drawerRow && drawerResolution && (
        <ResolutionDrawer
          row={drawerRow}
          resolution={drawerResolution}
          onClose={() => { setDrawerRow(null); setDrawerTabId(null); }}
          onCheckStep={(stepIdx) => handleCheckStep(drawerRow, drawerTabId, stepIdx)}
          onMarkResolved={() => handleMarkResolved(drawerRow, drawerTabId)}
        />
      )}

      {/* Header Metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricTile label="Total Invoices"       value={complianceMetrics.totalInvoices}    sub="May 2026 (MTD)"              color="border-navy-100 bg-navy-50 text-navy-600" />
        <MetricTile label="E-Invoice Confirmed"  value={complianceMetrics.eInvoiceConfirmed} sub="IRN Generated — 98.4%"       color="border-green-100 bg-green-50 text-green-700" />
        <MetricTile label="EWB Present"          value={complianceMetrics.ewbPresent}        sub="E-Way Bill linked — 97.8%"   color="border-teal-100 bg-teal-50 text-teal-700" />
        <MetricTile
          label="Errors / Blocked"
          value={currentErrors}
          sub={totalResolved > 0 ? `${totalResolved} resolved today ✓` : 'Requires immediate action'}
          color="border-red-200 bg-red-50 text-red-700"
        />
      </div>

      {/* Tabs + Table */}
      <div className="card p-4">
        <div className="flex items-center gap-2 mb-4 border-b border-slate-100 pb-3 flex-wrap">
          {TABS.map(tab => {
            const count = getTabCount(tab.id);
            return (
              <button key={tab.id} onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${activeTab === tab.id ? 'bg-navy-600 text-white' : 'text-slate-600 hover:bg-slate-100'}`}>
                {tab.label}
                <span className={`text-xs px-1.5 py-0.5 rounded-full font-bold ${activeTab === tab.id ? 'bg-white/20 text-white' : 'bg-red-100 text-red-600'}`}>
                  {count}
                </span>
              </button>
            );
          })}
          <div className="ml-auto flex items-center gap-2">
            <span className="badge-error">{hardErrors} Hard Blocks</span>
            <span className="badge-warn">{warnings} Warnings</span>
          </div>
        </div>

        <ComplianceTable
          data={currentTab.data}
          tabId={activeTab}
          resolutions={resolutions}
          fadingRows={fadingRows}
          hiddenRows={hiddenRows}
          resolvedTodayRows={resolvedTodayRows}
          onResolveClick={(row) => setModalRow(row)}
          onViewTicket={(row) => handleViewTicket(row, activeTab)}
        />
      </div>

      {/* Dispatch Clearance */}
      <div className="card p-4">
        <h2 className="text-sm font-bold text-navy-600 mb-4">Dispatch Clearance Status</h2>
        <div className="flex items-center gap-6 flex-wrap">
          <div className="flex-1 min-w-48">
            <div className="flex justify-between text-xs text-slate-500 mb-1">
              <span>Cleared</span><span>{clearPct}%</span>
            </div>
            <div className="h-3 bg-slate-100 rounded-full overflow-hidden">
              <div className="h-full bg-green-500 rounded-full transition-all duration-700" style={{ width: `${clearPct}%` }} />
            </div>
            <div className="flex justify-between text-xs mt-1">
              <span className="text-green-600 font-semibold">{cleared.toLocaleString()} cleared</span>
              <span className="text-red-600 font-semibold">{blocked} blocked</span>
            </div>
          </div>
          <div className="flex gap-4">
            <div className="flex flex-col items-center bg-green-50 border border-green-100 rounded-xl px-5 py-3">
              <span className="text-2xl font-bold text-green-600">{cleared.toLocaleString()}</span>
              <span className="text-xs text-green-600 font-medium mt-0.5">Vehicles Cleared</span>
            </div>
            <div className="flex flex-col items-center bg-red-50 border border-red-200 rounded-xl px-5 py-3">
              <span className="text-2xl font-bold text-red-600">{blocked}</span>
              <span className="text-xs text-red-600 font-medium mt-0.5">Hard Blocked</span>
            </div>
            <div className="flex flex-col items-center bg-amber-50 border border-amber-100 rounded-xl px-5 py-3">
              <span className="text-2xl font-bold text-amber-600">{dispatchClearance.pendingReview}</span>
              <span className="text-xs text-amber-600 font-medium mt-0.5">Pending Review</span>
            </div>
          </div>
          <div className="flex-1 min-w-56">
            <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-2">Blocked Chassis (top 2)</h3>
            {[
              { chassis: 'MA3FJEB1S00123789', reason: 'EWB Not Generated', state: 'West Bengal' },
              { chassis: 'MA3EXFB1S00156234', reason: 'EWB Expired',       state: 'Gujarat'    },
            ].map((item, i) => (
              <div key={i} className="flex items-center gap-2 mb-1.5 text-xs">
                <span className="w-2 h-2 bg-red-500 rounded-full flex-shrink-0" />
                <span className="font-mono text-slate-700">{item.chassis}</span>
                <span className="text-red-600 font-medium ml-auto">{item.reason}</span>
              </div>
            ))}
            <button className="text-xs text-teal-600 hover:underline mt-1 font-medium">View all 12 blocked →</button>
          </div>
        </div>
      </div>
    </div>
  );
}
