import { useState, useMemo, useEffect, useRef } from 'react';
import { frPipeline, frExceptions } from '../../data/mockData';

// ── Config ────────────────────────────────────────────────────────────────────
const TEAM_ROUTING = {
  'Fund Error':            { team: 'Finance Team',  email: 'finance.team@tkm.co.in',  badge: 'bg-orange-100 text-orange-700 border border-orange-200' },
  'SAP Interface Failure': { team: 'SAP IT Team',   email: 'sap.support@tkm.co.in',   badge: 'bg-red-100 text-red-700 border border-red-200' },
  'IRN Pending':           { team: 'Billing Team',  email: 'billing.team@tkm.co.in',  badge: 'bg-amber-100 text-amber-700 border border-amber-200' },
  'Price Mismatch':        { team: 'SBU Team',      email: 'sbu.team@tkm.co.in',      badge: 'bg-purple-100 text-purple-700 border border-purple-200' },
};

const SLA_CONFIG = {
  'Fund Error':            { hours: 2,   manager: 'Finance Manager' },
  'SAP Interface Failure': { hours: 1,   manager: 'IT Director' },
  'IRN Pending':           { hours: 1.5, manager: 'Billing Manager' },
  'Price Mismatch':        { hours: 3,   manager: 'SBU Head' },
};

const AI_DIAGNOSIS = {
  'SAP Interface Failure': (row) =>
    `Agent A1 Diagnosis: SAP interface failure detected on cost centre KA-02 linked to ${row.dealer} (Region ${row.region}). A similar failure occurred on 14 March 2026 and was resolved by the SAP BASIS team in 47 minutes by restarting the RFC connector (T-code SM59, Connector: RFC_TKM_FI_PROD). The current failure has persisted for ${row.duration}. Recommended action: Contact SAP BASIS team immediately and raise a P1 incident in the SAP support portal. If unresolved within 30 minutes, escalate to IT Director.`,
  'Fund Error': (row) =>
    `Agent A1 Diagnosis: Insufficient funds detected in cost centre KA-02 for billing period May 2026. FR ${row.frNo} for ${row.dealer} (${row.model}) cannot proceed to invoicing until funds are allocated. Budget transfer required from cost centre KA-HO-01. Finance team must post a budget supplement or release blocked posting in SAP FI module (T-code FB50). Average resolution time for this error type at TKM is 1.8 hours.`,
  'IRN Pending': (row) =>
    `Agent A1 Diagnosis: E-Invoice IRN generation is pending for ${row.dealer} (${row.model}). The NIC portal returned a timeout error (Error Code: 2150). This pattern occurs during high traffic on the GSTN portal between 10 AM–12 PM. Billing team should retry IRN generation via the IRP portal immediately. If the issue persists beyond 30 minutes, raise a ticket with NIC helpdesk (1800-103-4786). Vehicle stuck for ${row.duration}.`,
  'Price Mismatch': (row) =>
    `Agent A1 Diagnosis: Invoice price for ${row.model} at ${row.dealer} does not match the approved price in the SBU pricing master. Detected variance of ₹12,400 above the approved ex-showroom price for May 2026. SBU team must validate whether a price revision circular was issued for this variant and update the pricing master (SAP table MBEW). FR ${row.frNo} will remain blocked until price is corrected.`,
};

// ── A2 Agent config ───────────────────────────────────────────────────────────
const A2_SLA_HOURS = {
  'IRN Pending': 2, 'Fund Error': 3, 'SAP Interface Failure': 2, 'Price Mismatch': 4,
};
const INVOICE_VALUE = {
  Lexus: '₹75L', Camry: '₹42L', Fortuner: '₹38L', 'Innova Crysta': '₹22L',
};

const A2_SYSTEM_PROMPT = `You are A2, the Escalation Agent for Toyota Kirloskar Motor's (TKM) Unified Compliance Platform. TKM manufactures vehicles across 13 states in India. Your job is to write intelligent, contextual escalation communications when franchise requests (FRs) are stuck in the sales pipeline beyond acceptable time thresholds. You understand GST compliance, vehicle dispatch operations, SAP SD/FICO systems, and the financial consequences of pipeline delays. You write with urgency proportional to financial exposure and time elapsed. You never write generic templates — every escalation is specific to the dealer, error type, vehicle model, and business impact.`;

function buildA2Prompt(row) {
  const chassis = getChassisNo(row);
  const routing = TEAM_ROUTING[row.error];
  const slaHours = A2_SLA_HOURS[row.error] || 2;
  const durationHours = getHours(row.duration);
  const slaBreached = durationHours >= slaHours;
  const invoiceValue = INVOICE_VALUE[row.model] || '₹30L';
  const slaThresholdStr = `${slaHours} hour${slaHours !== 1 ? 's' : ''}`;
  return `Generate an escalation communication for the following stuck FR in TKM's sales pipeline:

FR Details:
- FR Number: ${row.frNo}
- Chassis: ${chassis}
- Dealer: ${row.dealer}
- Model: ${row.model} (Estimated invoice value: ${invoiceValue})
- Region: ${row.region}
- Stage Stuck At: ${row.stage}
- Error Reason: ${row.error}
- Duration Stuck: ${row.duration}
- SLA Threshold: ${slaThresholdStr}
- SLA Breached: ${slaBreached}
- Assigned Team: ${routing.team} (${routing.email})
- Previous Escalations: 0

Generate two sections separated exactly by this delimiter: ---RATIONALE---

SECTION 1 — ESCALATION EMAIL BODY:
Write a professional escalation email body (not subject line, not salutation header — just the body paragraphs) to ${routing.team} at TKM. Include:
- Specific mention of FR number, dealer, model, and chassis
- Financial exposure in rupees (${invoiceValue} invoice value at risk)
- Exact duration stuck (${row.duration}) and whether SLA is breached
- One sentence on business consequence if not resolved (dispatch delay, GSTR filing risk, or penalty exposure depending on error type)
- Specific resolution action required from this team
- Escalation consequence if unacknowledged within 1 hour
Keep to 5-7 sentences. Professional, direct, urgent but not alarmist.

---RATIONALE---

SECTION 2 — ESCALATION RATIONALE (for internal ticket drawer):
Write one paragraph (3-4 sentences) explaining why A2 decided to escalate this specific FR at this moment — covering time elapsed vs SLA, financial exposure, which team was chosen and why, and what happens next if unresolved. This is shown to the TKM operations team inside the ticket detail view.`;
}

const STATUS_CYCLE = ['Escalated', 'Acknowledged', 'In Progress', 'Resolved'];
const STATUS_RANK  = { 'Escalated': 0, 'Acknowledged': 1, 'In Progress': 2, 'Resolved': 3 };

const STATUS_STYLE = {
  'Escalated':    { bg: 'bg-amber-100',  text: 'text-amber-700',  dot: 'bg-amber-500',  pulse: true  },
  'Acknowledged': { bg: 'bg-blue-100',   text: 'text-blue-700',   dot: 'bg-blue-500',   pulse: false },
  'In Progress':  { bg: 'bg-purple-100', text: 'text-purple-700', dot: 'bg-purple-500', pulse: false },
  'Resolved':     { bg: 'bg-green-100',  text: 'text-green-700',  dot: 'bg-green-500',  pulse: false },
};

const ERROR_COLORS = {
  'SAP Interface Failure': 'bg-red-100 text-red-700',
  'Fund Error':            'bg-orange-100 text-orange-700',
  'IRN Pending':           'bg-amber-100 text-amber-700',
  'Price Mismatch':        'bg-purple-100 text-purple-700',
};

const REGIONS = ['All', 'R01', 'R02', 'R03'];

// ── Helpers ───────────────────────────────────────────────────────────────────
const nowTime = () =>
  new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
const nowFull = () =>
  new Date().toLocaleString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });

const getChassisNo = (row) => {
  const prefixes = { 'Fortuner': 'MA3FJEB1S00', 'Innova Crysta': 'MA3EXFB1S00', 'Camry': 'MA3GXAB1S00', 'Lexus': 'MA3LXAB1S00' };
  const prefix = prefixes[row.model] || 'MA3FJEB1S00';
  const digits = row.frNo.replace(/\D/g, '').slice(-6).padStart(6, '0');
  return prefix + digits;
};

const getHours = (duration) => { const m = duration.match(/(\d+)h/); return m ? parseInt(m[1]) : 0; };

// ── SortIcon ──────────────────────────────────────────────────────────────────
function SortIcon({ active, direction }) {
  if (!active) return <span className="text-slate-300 ml-1">↕</span>;
  return <span className="text-teal-600 ml-1">{direction === 'asc' ? '↑' : '↓'}</span>;
}

// ── Pipeline Stage ────────────────────────────────────────────────────────────
function PipelineStage({ stage, count, color, nextCount, isLast }) {
  const lost = nextCount !== undefined ? count - nextCount : 0;
  return (
    <div className="flex items-center gap-2 flex-1 min-w-0">
      <div className="flex-1 min-w-0">
        <div className="rounded-xl p-4 text-white flex flex-col gap-1 shadow-sm" style={{ background: color }}>
          <div className="text-3xl font-bold">{count}</div>
          <div className="text-sm font-semibold opacity-90">{stage}</div>
          <div className="text-xs opacity-70">vehicles</div>
        </div>
        {!isLast && lost > 0 && (
          <div className="text-center mt-1">
            <span className="text-xs text-red-500 font-medium">−{lost} not progressed</span>
          </div>
        )}
      </div>
      {!isLast && <div className="text-slate-300 text-2xl flex-shrink-0 hidden sm:block">→</div>}
    </div>
  );
}

// ── Escalation Summary Cards ──────────────────────────────────────────────────
function SummaryCards({ stats }) {
  const cards = [
    { label: 'Open Tickets',   value: stats.open,         color: 'text-red-600',    bg: 'bg-red-50 border-red-200' },
    { label: 'Acknowledged',   value: stats.acknowledged, color: 'text-blue-600',   bg: 'bg-blue-50 border-blue-200' },
    { label: 'In Progress',    value: stats.inProgress,   color: 'text-purple-600', bg: 'bg-purple-50 border-purple-200' },
    { label: 'Resolved Today', value: stats.resolved,     color: 'text-green-600',  bg: 'bg-green-50 border-green-200' },
  ];
  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
      {cards.map(c => (
        <div key={c.label} className={`rounded-xl border px-4 py-3 flex items-center gap-3 ${c.bg}`}>
          <div className={`text-3xl font-bold ${c.color}`}>{c.value}</div>
          <div className={`text-xs font-semibold ${c.color}`}>{c.label}</div>
        </div>
      ))}
    </div>
  );
}

// ── Status Badge ──────────────────────────────────────────────────────────────
function StatusBadge({ status, onClick }) {
  const s = STATUS_STYLE[status];
  return (
    <button
      onClick={onClick}
      title="Click to advance status"
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold ${s.bg} ${s.text} hover:opacity-80 transition-opacity`}
    >
      <span className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${s.dot} ${s.pulse ? 'animate-pulse' : ''}`} />
      {status}
    </button>
  );
}

// ── Toast ─────────────────────────────────────────────────────────────────────
function Toast({ message, onDone }) {
  return (
    <div className="fixed top-20 right-5 z-[60] flex items-center gap-3 bg-green-600 text-white px-5 py-3 rounded-xl shadow-2xl text-sm font-medium max-w-sm animate-[slideInRight_0.3s_ease-out]">
      <svg className="w-5 h-5 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
      </svg>
      <span>{message}</span>
      <button onClick={onDone} className="ml-1 text-white/70 hover:text-white text-base leading-none">×</button>
    </div>
  );
}

// ── Escalation Modal ──────────────────────────────────────────────────────────
function EscalationModal({ row, onCancel, onConfirm }) {
  const chassis = getChassisNo(row);
  const routing = TEAM_ROUTING[row.error];
  const sla     = SLA_CONFIG[row.error];

  const slaHours      = A2_SLA_HOURS[row.error] || 2;
  const durationHours = getHours(row.duration);
  const slaBreached   = durationHours >= slaHours;
  const slaAtRisk     = !slaBreached && (durationHours / slaHours >= 0.7);

  const [emailContent, setEmailContent]       = useState('');
  const [rationaleContent, setRationaleContent] = useState('');
  const [a2Loading, setA2Loading]             = useState(true);
  const [a2Streaming, setA2Streaming]         = useState(false);
  const rawTextRef = useRef('');
  const abortRef   = useRef(null);

  useEffect(() => {
    rawTextRef.current = '';
    setEmailContent('');
    setRationaleContent('');
    setA2Loading(true);
    setA2Streaming(false);

    const apiKey = import.meta.env.VITE_OPENAI_API_KEY;
    if (!apiKey) {
      setEmailContent('Escalation message unavailable — check VITE_OPENAI_API_KEY');
      setA2Loading(false);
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
              { role: 'system', content: A2_SYSTEM_PROMPT },
              { role: 'user', content: buildA2Prompt(row) },
            ],
          }),
          signal: controller.signal,
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        setA2Loading(false);
        setA2Streaming(true);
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
              if (delta) {
                rawTextRef.current += delta;
                const delimIdx = rawTextRef.current.indexOf('---RATIONALE---');
                if (delimIdx >= 0) {
                  setEmailContent(rawTextRef.current.slice(0, delimIdx).trim());
                } else {
                  setEmailContent(rawTextRef.current);
                }
              }
            } catch {}
          }
        }
        const parts = rawTextRef.current.split('---RATIONALE---');
        setEmailContent((parts[0] || '').trim());
        setRationaleContent((parts[1] || '').trim());
      } catch (err) {
        if (err.name !== 'AbortError') {
          setEmailContent('Escalation message unavailable — check VITE_OPENAI_API_KEY');
          setA2Loading(false);
        }
      } finally {
        setA2Streaming(false);
      }
    })();

    return () => controller.abort();
  }, [row.frNo]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={onCancel} />

      {/* Modal */}
      <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto animate-[fadeScaleIn_0.2s_ease-out]">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
          <div>
            <h2 className="font-bold text-navy-600">Confirm Escalation</h2>
            <p className="text-xs text-slate-400 mt-0.5">Review details before notifying the team</p>
          </div>
          <button onClick={onCancel} className="text-slate-400 hover:text-slate-600 text-2xl leading-none w-8 h-8 flex items-center justify-center">×</button>
        </div>

        <div className="px-6 py-4 space-y-5">
          {/* Section 1 — Ticket Summary */}
          <div>
            <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wide mb-3">Ticket Summary</h3>
            <div className="bg-slate-50 rounded-xl p-4 grid grid-cols-2 gap-3 text-sm">
              {[
                ['FR Number',    row.frNo],
                ['Chassis No',   chassis],
                ['Dealer',       row.dealer],
                ['Model',        row.model],
                ['Region',       row.region],
                ['Error',        row.error],
                ['Stage',        row.stage],
                ['Duration',     row.duration],
              ].map(([label, val]) => (
                <div key={label}>
                  <div className="text-xs text-slate-400 font-medium">{label}</div>
                  <div className={`font-semibold text-slate-800 mt-0.5 flex items-center gap-2 flex-wrap ${label === 'Chassis No' ? 'font-mono text-xs' : ''}`}>
                    <span>{val}</span>
                    {label === 'Duration' && slaBreached && (
                      <span className="text-[10px] font-bold bg-red-100 text-red-700 border border-red-200 px-1.5 py-0.5 rounded-full">SLA BREACHED</span>
                    )}
                    {label === 'Duration' && slaAtRisk && (
                      <span className="text-[10px] font-bold bg-amber-100 text-amber-700 border border-amber-200 px-1.5 py-0.5 rounded-full">SLA At Risk</span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Section 2 — Auto-assigned team */}
          <div>
            <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wide mb-3">Auto-assigned Team</h3>
            <div className="border border-slate-200 rounded-xl p-4 space-y-3">
              <div className="flex items-center gap-3">
                <span className={`px-3 py-1 rounded-full text-sm font-bold ${routing.badge}`}>
                  {routing.team}
                </span>
                <span className="text-sm text-slate-500">{routing.email}</span>
              </div>
              <div className="bg-slate-50 rounded-lg p-3 text-xs text-slate-600 font-mono leading-relaxed min-h-[80px]">
                <div className="flex items-center gap-2 mb-1.5">
                  <span className="text-slate-400">Email preview:</span>
                  {a2Streaming && (
                    <span className="text-[10px] text-violet-600 font-semibold font-sans not-italic animate-pulse">A2 generating…</span>
                  )}
                </div>
                {a2Loading ? (
                  <div className="flex items-center gap-2 pt-1">
                    <span className="text-slate-400 font-sans not-italic text-[11px]">A2 generating escalation message</span>
                    {[0, 1, 2].map(i => (
                      <div key={i} className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce"
                        style={{ animationDelay: `${i * 0.15}s` }} />
                    ))}
                  </div>
                ) : (
                  <div className="whitespace-pre-wrap">
                    {emailContent}
                    {a2Streaming && (
                      <span className="inline-block w-0.5 h-3 bg-slate-600 ml-0.5 animate-[blink_0.8s_step-end_infinite]" />
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Section 3 — SLA */}
          <div>
            <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wide mb-3">SLA Timer</h3>
            <div className="flex items-start gap-3 bg-amber-50 border border-amber-200 rounded-xl p-4">
              <svg className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                  d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <p className="text-sm text-amber-800">
                <span className="font-bold">{routing.team}</span> must respond within{' '}
                <span className="font-bold">{sla.hours} hour{sla.hours !== 1 ? 's' : ''}</span>{' '}
                or the ticket auto-escalates to{' '}
                <span className="font-bold">{sla.manager}</span>.
              </p>
            </div>
          </div>
        </div>

        {/* Section 4 — Actions */}
        <div className="flex gap-3 px-6 py-4 border-t border-slate-100">
          <button onClick={onCancel}
            className="flex-1 py-2.5 rounded-xl border border-slate-200 text-sm font-medium text-slate-600 hover:bg-slate-50 transition-colors">
            Cancel
          </button>
          <button
            onClick={() => onConfirm(row, rationaleContent)}
            disabled={a2Streaming}
            className="flex-1 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 disabled:bg-slate-300 disabled:cursor-not-allowed text-white text-sm font-bold transition-colors flex items-center justify-center gap-2">
            {a2Streaming ? (
              <>
                <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                </svg>
                A2 Writing…
              </>
            ) : (
              <>
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                    d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
                </svg>
                Confirm Escalation
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}

// ── Ticket Drawer ─────────────────────────────────────────────────────────────
function TicketDrawer({ row, escalation, onClose, onAdvanceStatus }) {
  if (!row || !escalation) return null;

  const chassis  = getChassisNo(row);
  const routing  = TEAM_ROUTING[row.error];
  const sla      = SLA_CONFIG[row.error];
  const rank     = STATUS_RANK[escalation.status];
  const slaBreached = getHours(row.duration) > 6;

  const sameErrorCount = frExceptions.filter(e => e.error === row.error).length;

  const STEPS = [
    { label: 'Ticket Created',       minRank: -1, time: escalation.createdAt },
    { label: `Email sent to ${routing.team}`, minRank: -1, time: escalation.createdAt, sub: routing.email },
    { label: 'Acknowledged',         minRank: 1,  time: escalation.statusHistory.find(s => s.status === 'Acknowledged')?.time },
    { label: 'In Progress',          minRank: 2,  time: escalation.statusHistory.find(s => s.status === 'In Progress')?.time },
    { label: 'Resolved',             minRank: 3,  time: escalation.statusHistory.find(s => s.status === 'Resolved')?.time },
  ];

  const emailSubject = `Action Required — TKM Ticket ${escalation.ticketNo} — ${row.error} — ${sameErrorCount} vehicles stuck — ${row.duration}`;
  const emailBody = `Dear ${routing.team},

This is an automated escalation from the TKM Compliance Platform.

Ticket No: ${escalation.ticketNo}
Error Type: ${row.error}
Vehicles Affected: ${sameErrorCount} (${row.model})
FR Number: ${row.frNo}
Chassis: ${chassis}
Dealer: ${row.dealer}
Region: ${row.region}
Stage Stuck: ${row.stage}
Duration Stuck: ${row.duration}

Please resolve this issue within ${sla.hours} hour(s). Failure to respond will auto-escalate to ${sla.manager}.

🔗 View in Dashboard → FR Tracker → Exception List

— TKM Unified Compliance Platform
  Toyota Kirloskar Motor Ltd., Bidadi, Karnataka`;

  return (
    <>
      {/* Backdrop */}
      <div className="fixed inset-0 bg-black/20 z-40" onClick={onClose} />

      {/* Drawer */}
      <div className="fixed right-0 top-0 h-full z-50 bg-white shadow-2xl border-l border-slate-200 flex flex-col"
        style={{ width: 420 }}>

        {/* Drawer Header */}
        <div className="flex items-start justify-between px-5 py-4 border-b border-slate-100 flex-shrink-0">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="text-xs font-bold text-slate-500 font-mono">{escalation.ticketNo}</span>
              <StatusBadge status={escalation.status} onClick={() => onAdvanceStatus(row.id)} />
            </div>
            <h3 className="font-bold text-navy-600 text-sm">{row.frNo}</h3>
            <p className="text-xs text-slate-400 mt-0.5">{row.dealer} · {row.model} · {row.region}</p>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600 text-2xl leading-none w-8 h-8 flex items-center justify-center flex-shrink-0">×</button>
        </div>

        {/* Drawer Body */}
        <div className="flex-1 overflow-y-auto">
          {/* Timeline */}
          <div className="px-5 py-4 border-b border-slate-100">
            <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wide mb-4">Ticket Timeline</h4>
            <div className="relative">
              {/* Vertical line */}
              <div className="absolute left-2.5 top-2 bottom-2 w-px bg-slate-200" />

              <div className="space-y-4">
                {STEPS.map((step, i) => {
                  const done = step.minRank < 0 || rank >= step.minRank;
                  return (
                    <div key={i} className="flex gap-3 relative">
                      <div className={`w-5 h-5 rounded-full flex-shrink-0 flex items-center justify-center z-10 mt-0.5 ${done ? 'bg-teal-500' : 'bg-slate-200'}`}>
                        {done
                          ? <svg className="w-3 h-3 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" /></svg>
                          : <div className="w-2 h-2 rounded-full bg-slate-400" />}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className={`text-sm font-medium ${done ? 'text-slate-800' : 'text-slate-400'}`}>{step.label}</div>
                        {step.sub && <div className="text-xs text-slate-400">{step.sub}</div>}
                        <div className={`text-xs mt-0.5 ${done ? 'text-teal-600 font-medium' : 'text-slate-400'}`}>
                          {done && step.time ? step.time : done ? escalation.createdAt : 'Pending'}
                        </div>
                      </div>
                    </div>
                  );
                })}

                {/* SLA Warning */}
                {slaBreached && (
                  <div className="flex gap-3 relative">
                    <div className="w-5 h-5 rounded-full flex-shrink-0 flex items-center justify-center z-10 mt-0.5 bg-red-500">
                      <svg className="w-3 h-3 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 9v2m0 4h.01" />
                      </svg>
                    </div>
                    <div className="flex-1">
                      <div className="text-sm font-bold text-red-600">Auto-Escalation Warning</div>
                      <div className="text-xs text-red-500 mt-0.5">SLA breached — was stuck {row.duration} before escalation. Notified {sla.manager}.</div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* A2 Escalation Rationale */}
          <div className="px-5 py-4 border-b border-slate-100">
            <div className="flex items-center gap-2 mb-3">
              <div className="w-5 h-5 bg-violet-100 rounded flex items-center justify-center">
                <svg className="w-3 h-3 text-violet-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                    d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
                </svg>
              </div>
              <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wide">A2 Escalation Rationale</h4>
            </div>
            <div className="bg-violet-50 border border-violet-100 rounded-xl p-3 text-xs text-slate-700 leading-relaxed">
              {escalation.rationaleContent || AI_DIAGNOSIS[row.error]?.(row) || 'No rationale available.'}
            </div>
          </div>

          {/* Email Preview */}
          <div className="px-5 py-4">
            <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wide mb-3">Email Sent to Team</h4>
            <div className="border border-slate-200 rounded-xl overflow-hidden">
              {/* Email meta */}
              <div className="bg-slate-50 border-b border-slate-200 px-3 py-2 space-y-1 text-xs">
                <div className="flex gap-2"><span className="text-slate-400 w-10">From:</span><span className="text-slate-600">alerts@tkm-compliance.in</span></div>
                <div className="flex gap-2"><span className="text-slate-400 w-10">To:</span><span className="text-slate-600">{routing.email}</span></div>
                <div className="flex gap-2"><span className="text-slate-400 w-10">Subj:</span><span className="font-semibold text-slate-700 leading-tight">{emailSubject}</span></div>
              </div>
              {/* Email body */}
              <div className="px-3 py-3 text-xs text-slate-700 font-mono whitespace-pre-wrap leading-relaxed bg-white">
                {emailBody}
              </div>
            </div>
          </div>
        </div>

        {/* Drawer Footer */}
        <div className="flex-shrink-0 border-t border-slate-100 px-5 py-3 flex items-center justify-between bg-slate-50">
          <span className="text-xs text-slate-400">Click status badge to advance</span>
          <button onClick={onClose} className="text-xs text-slate-500 hover:text-slate-700 font-medium border border-slate-200 px-3 py-1.5 rounded-lg bg-white">
            Close Drawer
          </button>
        </div>
      </div>
    </>
  );
}

// ── Main FRTracker ────────────────────────────────────────────────────────────
export default function FRTracker() {
  const [region, setRegion]       = useState('All');
  const [search, setSearch]       = useState('');
  const [sortConfig, setSortConfig] = useState({ key: 'duration', direction: 'desc' });
  const [escalations, setEscalations] = useState({});   // { [rowId]: { ticketNo, team, email, status, createdAt, statusHistory } }
  const [modalRow, setModalRow]   = useState(null);
  const [drawerRow, setDrawerRow] = useState(null);
  const [toast, setToast]         = useState(null);

  // ── Summary stats (base + new escalations from demo) ──────────────────────
  const summaryStats = useMemo(() => {
    const vals = Object.values(escalations);
    return {
      open:         5 + vals.filter(e => e.status === 'Escalated').length,
      acknowledged: 3 + vals.filter(e => e.status === 'Acknowledged').length,
      inProgress:   2 + vals.filter(e => e.status === 'In Progress').length,
      resolved:     7 + vals.filter(e => e.status === 'Resolved').length,
    };
  }, [escalations]);

  // ── Error breakdown ────────────────────────────────────────────────────────
  const errorCounts = useMemo(() => {
    const counts = {};
    frExceptions.forEach(e => { counts[e.error] = (counts[e.error] || 0) + 1; });
    return counts;
  }, []);

  // ── Region breakdown ───────────────────────────────────────────────────────
  const regionCounts = useMemo(() => {
    const counts = {};
    frExceptions.forEach(e => { counts[e.region] = (counts[e.region] || 0) + 1; });
    return counts;
  }, []);

  // ── Filtered + sorted table data ───────────────────────────────────────────
  const processed = useMemo(() => {
    const q = search.toLowerCase();
    const filtered = frExceptions.filter(row => {
      const regionMatch = region === 'All' || row.region === region;
      const searchMatch = Object.values(row).some(v => String(v).toLowerCase().includes(q));
      return regionMatch && searchMatch;
    });
    return [...filtered].sort((a, b) => {
      const av = a[sortConfig.key], bv = b[sortConfig.key];
      const cmp = av < bv ? -1 : av > bv ? 1 : 0;
      return sortConfig.direction === 'asc' ? cmp : -cmp;
    });
  }, [region, search, sortConfig]);

  const handleSort = (key) =>
    setSortConfig(prev => ({ key, direction: prev.key === key && prev.direction === 'asc' ? 'desc' : 'asc' }));

  // ── Escalation confirm ─────────────────────────────────────────────────────
  const handleConfirmEscalation = (row, rationaleContent = '') => {
    const ticketNo = `TKM-2026-${Math.floor(1000 + Math.random() * 9000)}`;
    const routing  = TEAM_ROUTING[row.error];
    setEscalations(prev => ({
      ...prev,
      [row.id]: {
        ticketNo,
        team: routing.team,
        email: routing.email,
        status: 'Escalated',
        createdAt: nowFull(),
        statusHistory: [{ status: 'Escalated', time: nowFull() }],
        rationaleContent,
      },
    }));
    setModalRow(null);
    setToast(`Ticket ${ticketNo} raised — ${routing.team} notified`);
    setTimeout(() => setToast(null), 4000);
  };

  // ── Status advance ─────────────────────────────────────────────────────────
  const handleAdvanceStatus = (rowId) => {
    setEscalations(prev => {
      const current = prev[rowId];
      if (!current) return prev;
      const idx = STATUS_CYCLE.indexOf(current.status);
      if (idx >= STATUS_CYCLE.length - 1) return prev;
      const newStatus = STATUS_CYCLE[idx + 1];
      return {
        ...prev,
        [rowId]: {
          ...current,
          status: newStatus,
          statusHistory: [...current.statusHistory, { status: newStatus, time: nowFull() }],
        },
      };
    });
  };

  // ── Row click → open drawer (only if escalated) ────────────────────────────
  const handleRowClick = (row) => {
    if (escalations[row.id]) setDrawerRow(row);
  };

  const drawerEscalation = drawerRow ? escalations[drawerRow.id] : null;

  return (
    <div className="p-6 space-y-5 relative">
      {/* Slide-in keyframes (added via style tag) */}
      <style>{`
        @keyframes fadeScaleIn { from { opacity:0; transform:scale(0.96); } to { opacity:1; transform:scale(1); } }
        @keyframes slideInRight { from { opacity:0; transform:translateX(40px); } to { opacity:1; transform:translateX(0); } }
        @keyframes blink { 0%,100% { opacity:1; } 50% { opacity:0; } }
      `}</style>

      {/* Toast */}
      {toast && <Toast message={toast} onDone={() => setToast(null)} />}

      {/* Escalation Modal */}
      {modalRow && (
        <EscalationModal
          row={modalRow}
          onCancel={() => setModalRow(null)}
          onConfirm={handleConfirmEscalation}
        />
      )}

      {/* Ticket Drawer */}
      {drawerRow && drawerEscalation && (
        <TicketDrawer
          row={drawerRow}
          escalation={drawerEscalation}
          onClose={() => setDrawerRow(null)}
          onAdvanceStatus={(id) => { handleAdvanceStatus(id); }}
        />
      )}

      {/* Escalation Summary Cards */}
      <SummaryCards stats={summaryStats} />

      {/* Pipeline */}
      <div className="card p-4">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-sm font-bold text-navy-600">FR Pipeline — May 2026</h2>
            <p className="text-xs text-slate-400 mt-0.5">Funding Request flow from receipt to invoice</p>
          </div>
          <div className="bg-red-50 border border-red-200 text-red-700 text-xs font-bold px-3 py-1.5 rounded-lg">
            12 exceptions active
          </div>
        </div>
        <div className="flex items-start gap-2 overflow-x-auto pb-2">
          {frPipeline.map((stage, i) => (
            <PipelineStage key={stage.stage} stage={stage.stage} count={stage.count}
              color={stage.color} nextCount={frPipeline[i + 1]?.count} isLast={i === frPipeline.length - 1} />
          ))}
        </div>
      </div>

      {/* Error Breakdown */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {Object.entries(errorCounts).map(([err, cnt]) => (
          <div key={err} className={`rounded-xl p-3 border ${ERROR_COLORS[err] || 'bg-slate-50 text-slate-700'}`}>
            <div className="text-2xl font-bold">{cnt}</div>
            <div className="text-xs font-semibold mt-1">{err}</div>
          </div>
        ))}
      </div>

      {/* Exception Table */}
      <div className="card p-4">
        <div className="flex items-center justify-between mb-4 flex-wrap gap-3">
          <div>
            <h2 className="text-sm font-bold text-navy-600">Exception List</h2>
            <p className="text-xs text-slate-400 mt-0.5">{processed.length} vehicles stuck · click an escalated row to view ticket details</p>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <div className="flex items-center gap-1">
              <span className="text-xs text-slate-500 font-medium">Region:</span>
              <select value={region} onChange={e => setRegion(e.target.value)}
                className="text-sm border border-slate-200 rounded-lg px-2 py-1.5 focus:outline-none focus:ring-2 focus:ring-teal-500/30 bg-white">
                {REGIONS.map(r => (
                  <option key={r} value={r}>{r}{r !== 'All' && regionCounts[r] ? ` (${regionCounts[r]})` : ''}</option>
                ))}
              </select>
            </div>
            <div className="relative">
              <svg className="w-4 h-4 absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
              <input type="text" placeholder="Search FR, dealer, model…" value={search}
                onChange={e => setSearch(e.target.value)}
                className="pl-8 pr-3 py-1.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500/30 w-48" />
            </div>
            <button className="btn-secondary flex items-center gap-2">
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
              </svg>
              Download Exception List
            </button>
          </div>
        </div>

        <div className="overflow-x-auto rounded-lg border border-slate-200">
          <table className="w-full text-sm">
            <thead className="bg-slate-50">
              <tr>
                {[
                  { key: 'frNo',     label: 'FR Number' },
                  { key: 'dealer',   label: 'Dealer' },
                  { key: 'model',    label: 'Model' },
                  { key: 'region',   label: 'Region' },
                  { key: 'stage',    label: 'Stage Stuck At' },
                  { key: 'error',    label: 'Error Reason' },
                  { key: 'duration', label: 'Duration' },
                ].map(col => (
                  <th key={col.key} className="table-header-cell" onClick={() => handleSort(col.key)}>
                    {col.label}<SortIcon active={sortConfig.key === col.key} direction={sortConfig.direction} />
                  </th>
                ))}
                <th className="table-header-cell">Ticket Status</th>
                <th className="table-header-cell">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {processed.map((row, i) => {
                const esc = escalations[row.id];
                const isEscalated = !!esc;
                return (
                  <tr
                    key={row.id}
                    onClick={() => handleRowClick(row)}
                    className={`
                      ${i % 2 === 0 ? 'bg-white' : 'bg-slate-50/50'}
                      ${isEscalated ? 'hover:bg-blue-50/40 cursor-pointer' : 'hover:bg-slate-50/80'}
                      transition-colors
                    `}
                  >
                    <td className="table-cell font-mono text-xs text-teal-700 font-semibold">{row.frNo}</td>
                    <td className="table-cell font-medium">{row.dealer}</td>
                    <td className="table-cell">{row.model}</td>
                    <td className="table-cell">
                      <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs bg-navy-50 text-navy-600 font-semibold">{row.region}</span>
                    </td>
                    <td className="table-cell">
                      <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs bg-slate-100 text-slate-600 font-medium">{row.stage}</span>
                    </td>
                    <td className="table-cell">
                      <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold ${ERROR_COLORS[row.error] || 'bg-slate-100 text-slate-600'}`}>
                        {row.error}
                      </span>
                    </td>
                    <td className="table-cell">
                      <span className={`font-semibold ${getHours(row.duration) >= 6 ? 'text-red-600' : 'text-amber-600'}`}>{row.duration}</span>
                    </td>
                    <td className="table-cell" onClick={e => e.stopPropagation()}>
                      {isEscalated
                        ? <StatusBadge status={esc.status} onClick={() => handleAdvanceStatus(row.id)} />
                        : <span className="text-slate-300 text-sm">—</span>
                      }
                    </td>
                    <td className="table-cell" onClick={e => e.stopPropagation()}>
                      {isEscalated ? (
                        <button onClick={() => setDrawerRow(row)}
                          className="text-xs text-blue-600 hover:underline font-medium">
                          View Ticket →
                        </button>
                      ) : (
                        <button onClick={() => setModalRow(row)}
                          className="text-xs text-red-600 hover:text-red-700 font-semibold border border-red-200 px-2 py-1 rounded-lg hover:bg-red-50 transition-colors">
                          Escalate
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
