import { useState, useEffect } from 'react';

// ── Pipeline node definitions (content unchanged) ─────────────────────────────
const NODES = [
  { id: 'trigger',   short: 'Trigger',     icon: '⚡', borderColor: '#94a3b8', textColor: '#64748b',
    tip: { title: 'User / System Trigger', body: 'TKM compliance officers, the daily 7 AM cron job, or a dispatch-gate exception initiates the agent. Input always includes the TKM entity context — dealer GSTIN, invoice ID, or chassis number.' } },
  { id: 'inguard',   short: 'Input Guard', icon: '🛡️', borderColor: '#f59e0b', textColor: '#d97706',
    tip: { title: 'LangSmith Input Guardrail', body: 'Scans every message for prompt-injection patterns before it reaches any agent. Validates all tool arguments against strict Pydantic schemas. Auto-redacts SAP PII (dealer codes, invoice amounts, GSTIN) before it touches the LLM.' } },
  { id: 'langgraph', short: 'LangGraph',   icon: '🔀', borderColor: '#0f7b6c', textColor: '#0d6b5e',
    tip: { title: 'LangGraph Orchestrator', body: 'Routes to the correct TKM agent (CER, IRA, AQA…). Manages the agentic loop state — tool calls, retries, HITL pauses. Every step durably checkpointed so a cloud restart resumes from last known state.' } },
  { id: 'context',   short: 'Context Mgr', icon: '🧠', borderColor: '#3b82f6', textColor: '#2563eb',
    tip: { title: 'Token Budget Controller', body: 'Checks context fill before every LLM call. At 85% capacity: old SAP tool results are evicted and a summarisation call fires. Prompt caching cuts repeated HSN master lookup cost by ~90%.' } },
  { id: 'llm',       short: 'LLM Call',    icon: '🤖', borderColor: '#8b5cf6', textColor: '#7c3aed',
    tip: { title: 'Claude Sonnet / Qwen 3.5', body: 'Complex synthesis (AUD evidence packages, IRA reconciliation) → Claude Sonnet. Classification tasks (CER intent detection, REG circular parsing) → Qwen 3.5 at a fraction of the cost. Router decides at runtime.' } },
  { id: 'tools',     short: 'Tools',       icon: '⚙️', borderColor: '#f97316', textColor: '#ea580c',
    tip: { title: 'SAP RFC / IRP / Oracle Tools', body: 'Deterministic SQL handles 100% of compliance validation — IRN status, EWB check, HSN rate lookup. AI never decides compliance outcomes. Every tool call validated against Pydantic schema before execution.' } },
  { id: 'critique',  short: 'Critique',    icon: '🔁', borderColor: '#ef4444', textColor: '#dc2626',
    tip: { title: 'Self-Correcting Critic Agent', body: 'LLM output scored for correctness ≥ 0.85 and hallucination < 5%. Score fails → regenerate, up to 3×. After 3 failures → escalate to human. Every retry logged in LangSmith and added to the eval dataset flywheel.' } },
  { id: 'hitl',      short: 'HITL Gate',   icon: '👤', borderColor: '#d97706', textColor: '#b45309',
    tip: { title: 'Human-in-the-Loop Interrupt', body: 'interrupt() fires on ALL write operations — invoice release, GSTR filing, fund block. Agent pauses indefinitely. TKM officer must approve before execution resumes. State fully checkpointed — reviewer can take hours without losing context.' } },
  { id: 'outguard',  short: 'Out Guard',   icon: '✅', borderColor: '#16a34a', textColor: '#15803d',
    tip: { title: 'LangSmith Output Guardrail', body: 'Final correctness check before delivery. CER resolution cards reviewed by TKM compliance team. IRA ITC-at-risk classifications require human sign-off. Every delivery creates an immutable audit record in SmithDB.' } },
  { id: 'response',  short: 'Response',    icon: '📤', borderColor: '#0d6b5e', textColor: '#0f7b6c',
    tip: { title: 'Structured TKM Response', body: 'Resolution card (CER), reconciliation report (IRA), evidence package (AUD), or natural-language briefing (AQA / MRA-B) delivered to the TKM officer via the ONETAPP platform or SMS.' } },
];

// ── Shared primitives ─────────────────────────────────────────────────────────
function SectionHeader({ num, title, sub }) {
  return (
    <div className="mb-6">
      <div className="flex items-center gap-3 mb-2">
        <span className="text-xs font-bold text-teal-600 tracking-widest uppercase">{num}</span>
        <div className="flex-1 h-px bg-slate-200" />
      </div>
      <h2 className="text-lg font-bold text-navy-600">{title}</h2>
      <p className="text-sm text-slate-500 mt-0.5">{sub}</p>
    </div>
  );
}

function Card({ children, className = '', accentColor, style = {} }) {
  return (
    <div
      className={`bg-white rounded-xl border border-slate-200 shadow-sm p-5 ${className}`}
      style={accentColor ? { borderLeft: `4px solid ${accentColor}`, ...style } : style}
    >
      {children}
    </div>
  );
}

function Badge({ label, variant = 'teal' }) {
  const cls = {
    teal:   'bg-teal-50 text-teal-700 border border-teal-200',
    amber:  'bg-amber-50 text-amber-700 border border-amber-200',
    blue:   'bg-blue-50 text-blue-700 border border-blue-200',
    green:  'bg-green-50 text-green-700 border border-green-200',
    violet: 'bg-violet-50 text-violet-700 border border-violet-200',
    red:    'bg-red-50 text-red-700 border border-red-200',
    slate:  'bg-slate-100 text-slate-600 border border-slate-200',
    orange: 'bg-orange-50 text-orange-700 border border-orange-200',
  }[variant] || 'bg-slate-100 text-slate-600 border border-slate-200';
  return (
    <span className={`inline-flex items-center text-[10px] font-bold px-2 py-0.5 rounded-full tracking-wide ${cls}`}>
      {label}
    </span>
  );
}

// ── Section 1: Pipeline ───────────────────────────────────────────────────────
function PipelineSection() {
  const [active, setActive] = useState(null);

  return (
    <section className="px-6 py-6 border-b border-slate-200">
      <SectionHeader
        num="01"
        title="Agent Request Pipeline"
        sub="Every TKM agent request flows through this 10-stage production pipeline — no shortcuts, no unsafe execution paths"
      />

      <div className="overflow-x-auto pb-2">
        <div style={{ display: 'flex', alignItems: 'center', minWidth: 900, padding: '8px 0 24px' }}>
          {NODES.map((node, i) => (
            <div key={node.id} style={{ display: 'flex', alignItems: 'center' }}>
              {/* Node */}
              <div
                onClick={() => setActive(active?.id === node.id ? null : node)}
                className="flex flex-col items-center gap-1.5 cursor-pointer"
              >
                <div style={{
                  width: 54, height: 54, borderRadius: '50%',
                  backgroundColor: active?.id === node.id ? node.borderColor + '18' : '#ffffff',
                  border: `2px solid ${active?.id === node.id ? node.borderColor : node.borderColor + 'aa'}`,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: 20,
                  boxShadow: active?.id === node.id ? `0 0 0 4px ${node.borderColor}22` : '0 1px 3px rgba(0,0,0,0.08)',
                  transition: 'all 0.2s ease',
                  animation: 'bpNodePulse 2.8s ease-in-out infinite',
                  animationDelay: `${i * 0.24}s`,
                }}>
                  {node.icon}
                </div>
                <span style={{
                  fontSize: 9, fontWeight: 600, textAlign: 'center', width: 60,
                  lineHeight: 1.3,
                  color: active?.id === node.id ? node.textColor : '#94a3b8',
                }}>
                  {node.short}
                </span>
              </div>

              {/* Connector */}
              {i < NODES.length - 1 && (
                <div style={{ position: 'relative', width: 34, height: 2, backgroundColor: '#e2e8f0', margin: '0 3px', marginBottom: 20, flexShrink: 0 }}>
                  <div style={{
                    position: 'absolute', top: '50%', left: 0,
                    transform: 'translateY(-50%)',
                    width: 7, height: 7, borderRadius: '50%',
                    backgroundColor: '#0f7b6c',
                    animation: 'bpFlowDot 3.2s linear infinite',
                    animationDelay: `${i * 0.36}s`,
                  }} />
                  <div style={{
                    position: 'absolute', right: -5, top: '50%', transform: 'translateY(-50%)',
                    borderTop: '4px solid transparent', borderBottom: '4px solid transparent',
                    borderLeft: '5px solid #e2e8f0',
                  }} />
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {!active && (
        <p className="text-xs text-slate-400 text-center -mt-2 mb-1">↑ Click any node to see what happens at that stage</p>
      )}

      {active && (
        <div
          className="rounded-xl border px-5 py-4"
          style={{
            backgroundColor: active.borderColor + '08',
            borderColor: active.borderColor + '44',
            animation: 'bpSlideIn 0.2s ease',
          }}
        >
          <div className="flex items-center gap-2 mb-2">
            <span className="text-lg">{active.icon}</span>
            <span className="text-sm font-bold" style={{ color: active.textColor }}>{active.tip.title}</span>
            <button
              onClick={() => setActive(null)}
              className="ml-auto text-slate-400 hover:text-slate-600 text-lg leading-none bg-transparent border-0 cursor-pointer"
            >×</button>
          </div>
          <p className="text-sm text-slate-600 leading-relaxed m-0">{active.tip.body}</p>
        </div>
      )}
    </section>
  );
}

// ── Section 2: Hallucination ──────────────────────────────────────────────────
const RISKS = [
  'Wrong HSN tax rate stated (28+3% vs 28+5% cess)',
  'Fabricated EWB number that passes format check',
  'Incorrect IRN status — dispatching a blocked invoice',
  'Wrong GSTIN active/inactive classification',
];
const PREVENTS = [
  'Deterministic SQL handles 100% of compliance validation — AI never decides outcomes',
  'Self-correcting critique loop retries up to 3× before escalating to a TKM officer',
  'Correctness ≥ 0.85 and Hallucination < 5% enforced via LangSmith Evaluations before PROD',
  '200+ labeled SAP/IRP test cases per agent; every PROD failure auto-added to eval dataset',
];

function HallucinationSection() {
  return (
    <section className="px-6 py-6 border-b border-slate-200">
      <SectionHeader
        num="02"
        title="Hallucination Control"
        sub="AI is used only where it adds value — compliance decisions are always deterministic, never LLM-generated"
      />

      <div className="grid grid-cols-2 gap-4 mb-6">
        <div className="bg-red-50 border border-red-200 rounded-xl p-5">
          <div className="flex items-center gap-2 mb-4">
            <span className="text-base">⚠️</span>
            <span className="text-sm font-bold text-red-700">What Could Go Wrong</span>
          </div>
          <div className="flex flex-col gap-2.5">
            {RISKS.map((r, i) => (
              <div key={i} className="flex items-start gap-2 bg-white border border-red-100 rounded-lg px-3 py-2.5">
                <span className="text-red-500 text-xs mt-0.5 flex-shrink-0">✕</span>
                <span className="text-xs text-slate-700 leading-relaxed">{r}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-green-50 border border-green-200 rounded-xl p-5">
          <div className="flex items-center gap-2 mb-4">
            <span className="text-base">🛡️</span>
            <span className="text-sm font-bold text-green-700">How ONETAPP Prevents It</span>
          </div>
          <div className="flex flex-col gap-2.5">
            {PREVENTS.map((r, i) => (
              <div key={i} className="flex items-start gap-2 bg-white border border-green-100 rounded-lg px-3 py-2.5">
                <span className="text-green-500 text-xs mt-0.5 flex-shrink-0">✓</span>
                <span className="text-xs text-slate-700 leading-relaxed">{r}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Critique loop */}
      <Card>
        <div className="text-sm font-bold text-navy-600 mb-5">Self-Correcting Critique Loop</div>
        <div className="flex items-center gap-1 flex-wrap gap-y-3">
          {[
            { label: 'LLM Output', icon: '🤖', border: '#8b5cf6', bg: '#f5f3ff', text: '#7c3aed' },
            null,
            { label: 'Critic Agent\nScores Output', icon: '🔍', border: '#f59e0b', bg: '#fffbeb', text: '#d97706' },
            null,
            { label: 'Score ≥ 0.85?', icon: '❓', border: '#64748b', bg: '#f8fafc', text: '#475569' },
          ].map((item, i) => item === null ? (
            <div key={i} className="flex items-center px-1 pb-5">
              <div style={{ width: 24, height: 2, backgroundColor: '#cbd5e1' }} />
              <div style={{ borderTop: '4px solid transparent', borderBottom: '4px solid transparent', borderLeft: '5px solid #cbd5e1' }} />
            </div>
          ) : (
            <div key={i} className="flex flex-col items-center gap-1.5">
              <div style={{
                width: 68, height: 50,
                backgroundColor: item.bg,
                border: `1.5px solid ${item.border}66`,
                borderRadius: 8,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                flexDirection: 'column', gap: 2,
              }}>
                <span style={{ fontSize: 18 }}>{item.icon}</span>
              </div>
              <span style={{ fontSize: 9, fontWeight: 600, color: item.text, textAlign: 'center', width: 68, whiteSpace: 'pre-line', lineHeight: 1.35 }}>
                {item.label}
              </span>
            </div>
          ))}

          <div className="flex flex-col gap-2 ml-2">
            <div className="flex items-center gap-2">
              <div style={{ width: 20, height: 2, backgroundColor: '#16a34a' }} />
              <div style={{ borderTop: '3px solid transparent', borderBottom: '3px solid transparent', borderLeft: '4px solid #16a34a' }} />
              <div className="bg-green-50 border border-green-200 rounded-lg px-3 py-1.5">
                <span className="text-xs font-bold text-green-700">YES → Output Guardrail ✅</span>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <div style={{ width: 20, height: 2, backgroundColor: '#f59e0b' }} />
              <div style={{ borderTop: '3px solid transparent', borderBottom: '3px solid transparent', borderLeft: '4px solid #f59e0b' }} />
              <div className="bg-amber-50 border border-amber-200 rounded-lg px-3 py-1.5">
                <span className="text-xs font-bold text-amber-700">NO → Retry LLM (max 3×) 🔁</span>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <div style={{ width: 20, height: 2, backgroundColor: '#ef4444' }} />
              <div style={{ borderTop: '3px solid transparent', borderBottom: '3px solid transparent', borderLeft: '4px solid #ef4444' }} />
              <div className="bg-red-50 border border-red-200 rounded-lg px-3 py-1.5">
                <span className="text-xs font-bold text-red-700">3 Failures → Escalate to TKM Officer 👤</span>
              </div>
            </div>
          </div>
        </div>
      </Card>
    </section>
  );
}

// ── Section 3: Context & Token Management ────────────────────────────────────
const AGENT_CTX = [
  { agent: 'CER', strategy: 'SAP error log + resolution history',     evict: 'Oldest error traces',             window: '~8K tokens' },
  { agent: 'IRA', strategy: 'Full GSTR-2A/2B doc for current period', evict: 'Summarise after pass 3',         window: '~24K tokens' },
  { agent: 'AQA', strategy: 'Knowledge graph query results',           evict: 'Semantic cache — 67% zero-LLM', window: '~12K tokens' },
  { agent: 'SPA', strategy: 'Historical monthly sales data',           evict: 'Rolling 12-month window',        window: '~6K tokens' },
  { agent: 'AUD', strategy: 'Full invoice + EWB + GSTR evidence',      evict: 'Summarise older exhibits',       window: '~32K tokens' },
  { agent: 'REG', strategy: 'Raw CBIC notification PDFs',              evict: 'Notifications > 90 days',        window: '~10K tokens' },
];

function ContextSection() {
  const [pct, setPct] = useState(0);
  const [phase, setPhase] = useState('idle');

  useEffect(() => {
    const t0 = setTimeout(() => { setPct(12); setPhase('filling'); }, 400);
    const t1 = setTimeout(() => setPct(85), 2000);
    const t2 = setTimeout(() => setPhase('summarising'), 3000);
    const t3 = setTimeout(() => setPct(22), 3600);
    const t4 = setTimeout(() => setPhase('done'), 4800);
    return () => [t0, t1, t2, t3, t4].forEach(clearTimeout);
  }, []);

  const barColor = pct > 80 ? '#f59e0b' : '#0f7b6c';
  const barLabel = phase === 'summarising' ? '⚡ Summarising…'
    : phase === 'done' ? '✅ Budget restored'
    : `${pct}% used`;
  const barVariant = phase === 'summarising' ? 'amber' : phase === 'done' ? 'green' : 'teal';

  return (
    <section className="px-6 py-6 border-b border-slate-200">
      <SectionHeader
        num="03"
        title="Context & Token Management"
        sub="Durable memory, tiered eviction, and prompt caching keep agents smart and costs predictable at TKM's invoice volume"
      />

      <div className="grid grid-cols-3 gap-4 mb-6">
        <Card accentColor="#2563eb">
          <div className="text-xl mb-2.5">⚡</div>
          <div className="text-sm font-bold text-navy-600 mb-2">Short-Term Memory</div>
          <p className="text-xs text-slate-600 leading-relaxed m-0">
            LangGraph checkpoints every agent step to durable storage. Server crash = resume from last checkpoint.<br/><br/>
            <strong className="text-slate-700">TKM example:</strong> CER agent tracing an SAP error across 3 tool calls doesn't restart from scratch if Azure restarts mid-execution.
          </p>
        </Card>
        <Card accentColor="#0d6b5e">
          <div className="text-xl mb-2.5">📚</div>
          <div className="text-sm font-bold text-navy-600 mb-2">Long-Term Memory</div>
          <p className="text-xs text-slate-600 leading-relaxed m-0">
            AGENTS.md + HSN Wiki (8,000+ codes) + Skills files stored in LangSmith Context Hub. Versioned DEV → STAGING → PROD.<br/><br/>
            <strong className="text-slate-700">TKM IS team</strong> edits agent behaviour in plain text without a rebuild.
          </p>
        </Card>
        <Card accentColor="#d97706">
          <div className="text-xl mb-2.5">📊</div>
          <div className="text-sm font-bold text-navy-600 mb-2">Token Budget Control</div>
          <p className="text-xs text-slate-600 leading-relaxed m-0">
            Summarisation fires at 85% context fill. Old SAP tool results evicted first. Prompt caching cuts LLM cost by ~90% for repeated HSN master lookups.
          </p>
        </Card>
      </div>

      {/* Token fill animation */}
      <Card className="mb-4">
        <div className="flex items-center justify-between mb-3">
          <span className="text-sm font-bold text-navy-600">Live Token Budget — CER Agent Trace</span>
          <Badge label={barLabel} variant={barVariant} />
        </div>
        <div className="h-5 bg-slate-100 rounded-full overflow-hidden relative border border-slate-200">
          <div style={{
            height: '100%', borderRadius: '9999px',
            backgroundColor: barColor,
            width: `${pct}%`,
            transition: 'width 1.4s ease, background-color 0.3s ease',
          }} />
          {/* 85% marker */}
          <div style={{ position: 'absolute', top: 0, left: '85%', width: 2, height: '100%', backgroundColor: '#ef444488' }} />
          <span style={{ position: 'absolute', top: 2, left: '86%', fontSize: 8, color: '#ef4444', fontWeight: 700 }}>85%</span>
        </div>
        <div className="flex justify-between mt-2">
          <span className="text-xs text-slate-400">0 tokens</span>
          {phase === 'done'        && <span className="text-xs text-green-600 font-medium">Summarisation fired → dropped from 85% → 22%</span>}
          {phase === 'summarising' && <span className="text-xs text-amber-600 font-medium">Summarisation in progress…</span>}
          {(phase === 'filling' || phase === 'idle') && <span className="text-xs text-slate-400">SAP tool results accumulating…</span>}
          <span className="text-xs text-slate-400">128K limit</span>
        </div>
      </Card>

      {/* Per-agent table */}
      <Card>
        <div className="text-sm font-bold text-navy-600 mb-4">Per-Agent Context Strategy</div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs border-collapse">
            <thead>
              <tr>
                {['Agent', 'Context Source', 'Eviction Policy', 'Typical Window'].map(h => (
                  <th key={h} className="table-header-cell">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {AGENT_CTX.map((row, i) => (
                <tr key={row.agent} className={i % 2 === 0 ? 'bg-slate-50' : 'bg-white'}>
                  <td className="px-4 py-2.5 font-bold text-teal-600 border-b border-slate-100">{row.agent}</td>
                  <td className="px-4 py-2.5 text-slate-600 border-b border-slate-100">{row.strategy}</td>
                  <td className="px-4 py-2.5 text-slate-500 border-b border-slate-100">{row.evict}</td>
                  <td className="px-4 py-2.5 border-b border-slate-100"><Badge label={row.window} variant="blue" /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </section>
  );
}

// ── Section 4: Guardrails ─────────────────────────────────────────────────────
const GUARDRAILS = [
  {
    icon: '🚦', title: 'Input Guardrails', variant: 'amber', accentColor: '#f59e0b', label: 'Pre-Execution',
    points: [
      'LangSmith Gateway scans every message for prompt-injection patterns before any agent sees it',
      'All tool arguments validated against strict Pydantic schemas — malformed calls rejected',
      'SAP PII (dealer codes, invoice amounts, GSTIN) auto-redacted before reaching the LLM',
      'Rogue arguments architecturally blocked — validation happens before execution, not after',
    ],
  },
  {
    icon: '✅', title: 'Output Guardrails', variant: 'green', accentColor: '#16a34a', label: 'Post-Generation',
    points: [
      'Every agent output scored: Correctness ≥ 0.85 and Hallucination < 5% before delivery',
      'CER resolution cards reviewed by TKM compliance team before any action is taken',
      'IRA ITC-at-risk classifications require human sign-off — no auto-posting of reconciliation',
      'Failed outputs auto-added to LangSmith eval dataset (continuous quality flywheel)',
    ],
  },
  {
    icon: '💰', title: 'Spend Guardrails', variant: 'blue', accentColor: '#2563eb', label: 'Cost Control',
    points: [
      'Hard daily LLM spend caps per agent enforced at gateway level',
      'CER: ₹400/day · IRA: ₹800/day · AQA: ₹200/day · SPA: ₹150/day',
      'Once cap is hit, agent returns a graceful fallback — no surprise bills',
      'Overrun is architecturally impossible — cap enforced before the API call',
    ],
  },
  {
    icon: '👤', title: 'Human-in-the-Loop', variant: 'violet', accentColor: '#7c3aed', label: 'Write Controls',
    points: [
      'interrupt() fires on ALL write operations: invoice release, GSTR filing, fund block/release',
      'Agent pauses indefinitely — TKM officer must approve before execution resumes',
      'State fully checkpointed: reviewer can take hours without losing any agent context',
      'Every approval creates an immutable audit record in SmithDB — tamper-proof trail',
    ],
  },
];

function GuardrailsSection() {
  return (
    <section className="px-6 py-6 border-b border-slate-200">
      <SectionHeader
        num="04"
        title="Four-Layer Guardrail Stack"
        sub="Input, output, cost, and human-override guardrails run in sequence — every TKM agent traverses all four layers"
      />
      <div className="grid grid-cols-2 gap-4">
        {GUARDRAILS.map(g => (
          <Card key={g.title} accentColor={g.accentColor}>
            <div className="flex items-center gap-3 mb-4">
              <div
                className="w-9 h-9 rounded-lg flex items-center justify-center text-lg flex-shrink-0"
                style={{ backgroundColor: g.accentColor + '15', border: `1px solid ${g.accentColor}33` }}
              >
                {g.icon}
              </div>
              <div className="flex items-center gap-2">
                <span className="text-sm font-bold text-navy-600">{g.title}</span>
                <Badge label={g.label} variant={g.variant} />
              </div>
            </div>
            <div className="flex flex-col gap-2">
              {g.points.map((pt, i) => (
                <div key={i} className="flex items-start gap-2">
                  <span className="text-slate-300 text-xs mt-0.5 flex-shrink-0">▸</span>
                  <span className="text-xs text-slate-600 leading-relaxed">{pt}</span>
                </div>
              ))}
            </div>
          </Card>
        ))}
      </div>
    </section>
  );
}

// ── Section 5: Cost Optimization ─────────────────────────────────────────────
const COST_STRATEGIES = [
  { icon: '⚡', title: 'Semantic Caching',     accentColor: '#0d6b5e',
    desc: 'Repeated AQA queries (stock levels, pipeline status, dealer balances) are served from semantic cache — zero LLM call. 67% hit rate at TKM\'s query volume saves the majority of AQA inference spend.' },
  { icon: '🔀', title: 'Open Model Routing',   accentColor: '#2563eb',
    desc: 'Classification tasks (CER intent detection, REG circular parsing) → Qwen 3.5 at a fraction of Claude\'s cost. Complex synthesis (AUD evidence packages, IRA reports) → Claude Sonnet only.' },
  { icon: '💾', title: 'Prompt Caching',        accentColor: '#7c3aed',
    desc: 'Static AGENTS.md and HSN master (8,000+ codes) are cached at provider level. Cache hits billed at ~10% of normal input token cost — every HSN master read saves ~90%.' },
  { icon: '✂️', title: 'Token Trimming',        accentColor: '#d97706',
    desc: 'LangGraph evicts old SAP tool results at 85% context fill. Summarisation preserves compliance context while halving token count per turn, reducing average per-run cost by ~40%.' },
];

const BAR_DATA = [
  { label: 'Naïve GPT-4\n(no optimisation)',  pct: 100, display: '₹0.21', color: '#ef4444' },
  { label: 'Claude Sonnet\n(unoptimised)',      pct: 67,  display: '₹0.14', color: '#f59e0b' },
  { label: 'ONETAPP\nOptimised',                pct: 29,  display: '₹0.06', color: '#0d6b5e' },
];

function CostSection() {
  return (
    <section className="px-6 py-6 border-b border-slate-200">
      <SectionHeader
        num="05"
        title="Cost Optimisation"
        sub="71% cost reduction vs a naïve GPT-4 baseline — achieved through caching, routing, and eviction, not by cutting agent quality"
      />

      {/* KPI tiles — match Dashboard KPI card style */}
      <div className="grid grid-cols-3 gap-4 mb-6">
        {[
          { val: '₹0.06', label: 'Per agent run (target ceiling)', sub: 'Cost ceiling',       color: 'text-teal-600',   icon: '🎯', iconBg: 'bg-teal-50'   },
          { val: '67%',   label: 'Semantic cache hit rate (AQA)',  sub: 'Zero-LLM queries',   color: 'text-amber-600',  icon: '⚡', iconBg: 'bg-amber-50'  },
          { val: '71%',   label: 'Cost reduction vs naïve GPT-4', sub: 'vs unoptimised',      color: 'text-green-600',  icon: '📉', iconBg: 'bg-green-50'  },
        ].map(m => (
          <div key={m.label} className="kpi-card">
            <div className="flex items-start justify-between">
              <div className={`w-10 h-10 rounded-lg flex items-center justify-center text-lg flex-shrink-0 ${m.iconBg}`}>
                {m.icon}
              </div>
              <span className="text-xs text-slate-400 font-medium">{m.sub}</span>
            </div>
            <div className="mt-2">
              <div className={`text-2xl font-bold ${m.color}`}>{m.val}</div>
              <div className="text-xs font-semibold text-slate-600 mt-0.5">{m.label}</div>
            </div>
          </div>
        ))}
      </div>

      {/* Strategy cards */}
      <div className="grid grid-cols-2 gap-4 mb-6">
        {COST_STRATEGIES.map(s => (
          <Card key={s.title} accentColor={s.accentColor}>
            <div className="flex items-center gap-2 mb-2.5">
              <span className="text-lg">{s.icon}</span>
              <span className="text-sm font-bold text-navy-600">{s.title}</span>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed m-0">{s.desc}</p>
          </Card>
        ))}
      </div>

      {/* CSS bar chart */}
      <Card>
        <div className="text-sm font-bold text-navy-600 mb-5">Cost per Agent Run — Baseline vs ONETAPP</div>
        <div className="flex flex-col gap-4">
          {BAR_DATA.map(b => (
            <div key={b.label} className="flex items-center gap-3">
              <span className="text-xs text-slate-500 w-24 flex-shrink-0 whitespace-pre-line leading-snug">{b.label}</span>
              <div className="flex-1 h-7 bg-slate-100 rounded-lg overflow-hidden border border-slate-200 relative">
                <div style={{
                  height: '100%', width: `${b.pct}%`,
                  backgroundColor: b.color,
                  borderRadius: '6px',
                  display: 'flex', alignItems: 'center', justifyContent: 'flex-end', paddingRight: 10,
                  transition: 'width 1s ease',
                }}>
                  <span className="text-xs font-bold text-white">{b.display}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
        <p className="text-xs text-slate-400 mt-4 mb-0">
          ONETAPP optimised = semantic caching + open model routing + prompt caching + token trimming
        </p>
      </Card>
    </section>
  );
}

// ── Section 6: Security & Observability ──────────────────────────────────────
const SEC_POINTS = [
  { icon: '🔒', title: 'Private Network Isolation',
    desc: 'Azure Private Endpoints + VNet isolation — Oracle/MySQL never exposed to the public internet. SAP RFC calls stay within the TKM private network boundary.' },
  { icon: '🗝️', title: 'Zero-Secret Prompts',
    desc: 'API keys never appear in prompts. Off Proxy injects credentials at runtime from Azure Key Vault. No credential ever touches the LLM context window.' },
  { icon: '👁️', title: 'Full RBAC',
    desc: 'Taxation team traces are invisible to Finance team and vice versa. LangSmith project-level isolation ensures cross-team data leakage is architecturally impossible.' },
  { icon: '📦', title: 'Sandboxed MicroVMs',
    desc: 'GSTR template generation runs in isolated LangSmith MicroVMs, not shared containers. Sessions are snapshottable for instant recovery after security incidents.' },
];

const SLA_ROWS = [
  { agent: 'CER', name: 'Compliance Exception Resolver', sla: '< 15 min',  status: 'MET',     variant: 'green' },
  { agent: 'IRA', name: 'Invoice Reconciliation Agent',  sla: '< 30 min',  status: 'MET',     variant: 'green' },
  { agent: 'AQA', name: 'Analytics Q&A Agent',           sla: '< 5 sec',   status: 'MET',     variant: 'green' },
  { agent: 'SPA', name: 'Sales Projection Agent',        sla: '< 2 min',   status: 'AT RISK', variant: 'amber' },
  { agent: 'REG', name: 'Regulation Monitor Agent',      sla: '< 1 hour',  status: 'MET',     variant: 'green' },
  { agent: 'AUD', name: 'Audit Support Agent',           sla: '< 1 hour',  status: 'MET',     variant: 'green' },
];

function SecuritySection() {
  return (
    <section className="px-6 py-6 pb-10">
      <SectionHeader
        num="06"
        title="Security & Observability"
        sub="Every IRN check, EWB validation, and reconciliation step is a traceable, auditable event captured in SmithDB"
      />

      <div className="grid grid-cols-2 gap-5 mb-6">
        {/* Security */}
        <div>
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-3">Security Infrastructure</p>
          <div className="flex flex-col gap-3">
            {SEC_POINTS.map(s => (
              <Card key={s.title} accentColor="#0d6b5e">
                <div className="flex gap-3">
                  <span className="text-xl flex-shrink-0">{s.icon}</span>
                  <div>
                    <div className="text-xs font-bold text-navy-600 mb-1">{s.title}</div>
                    <p className="text-xs text-slate-600 leading-relaxed m-0">{s.desc}</p>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        </div>

        {/* SmithDB Observability */}
        <div>
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-3">SmithDB Observability</p>
          <Card accentColor="#7c3aed">
            <div className="flex flex-col divide-y divide-slate-100">
              {[
                { icon: '🔍', stat: '150M+ traces/week',    desc: 'Every IRN check, EWB validation, and reconciliation step captured as a nested LangSmith trace' },
                { icon: '⚡', stat: '6–15× faster queries', desc: 'Semantic search across all production traces — faster than generic log infrastructure' },
                { icon: '🤖', stat: '80% triage time saved', desc: 'LangSmith Auto-Triage scans production traces, detects stuck loops, opens GitHub PRs for fixes automatically' },
                { icon: '📈', stat: 'Continuous eval flywheel', desc: 'Every PROD failure auto-added to eval dataset — agents improve with every real-world failure' },
              ].map(o => (
                <div key={o.stat} className="flex gap-3 py-3 first:pt-0 last:pb-0">
                  <span className="text-lg flex-shrink-0">{o.icon}</span>
                  <div>
                    <div className="text-xs font-bold text-violet-700 mb-1">{o.stat}</div>
                    <p className="text-xs text-slate-600 leading-relaxed m-0">{o.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </Card>
        </div>
      </div>

      {/* SLA table */}
      <Card>
        <div className="text-sm font-bold text-navy-600 mb-4">Agent SLA Status — Production Targets</div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs border-collapse">
            <thead>
              <tr>
                {['Agent', 'Name', 'SLA Target', 'Status'].map(h => (
                  <th key={h} className="table-header-cell">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {SLA_ROWS.map((row, i) => (
                <tr key={row.agent} className={i % 2 === 0 ? 'bg-slate-50' : 'bg-white'}>
                  <td className="px-4 py-2.5 font-bold text-teal-600 border-b border-slate-100">{row.agent}</td>
                  <td className="px-4 py-2.5 text-slate-700 border-b border-slate-100">{row.name}</td>
                  <td className="px-4 py-2.5 border-b border-slate-100">
                    <code className="text-xs bg-slate-100 text-slate-700 px-2 py-0.5 rounded font-mono">{row.sla}</code>
                  </td>
                  <td className="px-4 py-2.5 border-b border-slate-100">
                    <Badge label={row.status} variant={row.variant} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </section>
  );
}

// ── Root export ───────────────────────────────────────────────────────────────
export default function AgentBlueprint() {
  return (
    <div className="bg-slate-50 min-h-full font-sans">
      <style>{`
        @keyframes bpNodePulse {
          0%, 100% { box-shadow: 0 1px 3px rgba(0,0,0,0.08); }
          50%       { box-shadow: 0 0 0 5px rgba(15,123,108,0.12), 0 1px 3px rgba(0,0,0,0.08); }
        }
        @keyframes bpFlowDot {
          0%   { left: -7px; opacity: 0; }
          10%  { opacity: 1; }
          90%  { opacity: 1; }
          100% { left: 100%; opacity: 0; }
        }
        @keyframes bpSlideIn {
          from { opacity: 0; transform: translateY(6px); }
          to   { opacity: 1; transform: translateY(0); }
        }
      `}</style>

      {/* ── Page header ───────────────────────────────────────────────────────── */}
      <div className="bg-white border-b border-slate-200 px-6 py-5">
        <div className="flex items-start justify-between flex-wrap gap-4">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 bg-teal-50 border border-teal-200 rounded-xl flex items-center justify-center text-xl">
              🛡️
            </div>
            <div>
              <h1 className="text-lg font-bold text-navy-600 leading-tight">Agent Production Blueprint</h1>
              <p className="text-sm text-slate-500 mt-0.5">How every TKM agent runs safely, cheaply, and observably in production on ONETAPP</p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2 items-center">
            {['LangGraph', 'LangSmith', 'SmithDB', 'Claude Sonnet', 'Qwen 3.5', 'Azure Private'].map(tag => (
              <Badge key={tag} label={tag} variant="teal" />
            ))}
          </div>
        </div>

        {/* Quick-stat chips */}
        <div className="flex gap-4 flex-wrap mt-4">
          {[
            { val: '6',      label: 'Agents in scope',          color: 'text-teal-600'  },
            { val: '10',     label: 'Pipeline stages',          color: 'text-amber-600' },
            { val: '4',      label: 'Guardrail layers',         color: 'text-violet-600'},
            { val: '₹0.06',  label: 'Target cost/run',          color: 'text-green-600' },
            { val: '150M+',  label: 'Traces/week (SmithDB)',     color: 'text-blue-600'  },
          ].map(s => (
            <div key={s.label} className="bg-white border border-slate-200 rounded-lg px-3 py-2 flex items-center gap-2 shadow-sm">
              <span className={`text-base font-bold ${s.color}`}>{s.val}</span>
              <span className="text-xs text-slate-500">{s.label}</span>
            </div>
          ))}
        </div>
      </div>

      {/* ── Sections ─────────────────────────────────────────────────────────── */}
      <PipelineSection />
      <HallucinationSection />
      <ContextSection />
      <GuardrailsSection />
      <CostSection />
      <SecuritySection />
    </div>
  );
}
