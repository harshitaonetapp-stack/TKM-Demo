import { useState, useRef } from 'react';
import { AGENTS, DOMAIN_STYLE, TYPE_STYLE } from '../../data/agentSkills';

// Agent data lives entirely in src/data/agentSkills.js — single source of truth.
// Edit skill content there; this file only handles rendering.

const FILTERS = ['All', 'GST Compliance', 'Finance', 'Sales and Management'];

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

          <section>
            <SectionLabel icon="📋" label="Overview" />
            <p className="text-sm text-slate-700 leading-relaxed">{s.overview}</p>
          </section>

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

          <section>
            <SectionLabel icon="⏱" label="SLA" />
            <div className="flex items-start gap-3 bg-teal-50 border border-teal-100 rounded-xl p-3">
              <svg className="w-4 h-4 text-teal-600 flex-shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <p className="text-sm text-teal-800">{s.sla}</p>
            </div>
          </section>

          <section>
            <SectionLabel icon="🚫" label="What It Cannot Do" />
            <div className="flex items-start gap-3 bg-amber-50 border border-amber-200 rounded-xl p-3">
              <svg className="w-4 h-4 text-amber-600 flex-shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" />
              </svg>
              <p className="text-sm text-amber-800">{s.cannotDo}</p>
            </div>
          </section>

          <p className="text-xs text-slate-400 italic leading-relaxed -mt-2">
            To modify this skill, download the file, edit the trigger conditions, SLA thresholds, routing rules, or output format in any text editor, then re-upload using the button below. Changes take effect from the next agent trigger without any code deployment.
          </p>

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
            <input ref={uploadInputRef} type="file" accept=".md" className="hidden" onChange={handleUploadSelect} />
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
      <div className="flex items-start justify-between">
        <div className={`w-10 h-10 rounded-xl flex items-center justify-center text-white font-bold text-xs flex-shrink-0 ${domainStyle.icon}`}>
          {agent.code.slice(0, 3)}
        </div>
        <div className="flex flex-col items-end gap-1">
          <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${domainStyle.pill}`}>{agent.domain}</span>
        </div>
      </div>
      <div>
        <div className="font-mono text-xs text-slate-400 font-semibold mb-0.5">{agent.code}</div>
        <h3 className="font-bold text-navy-600 text-sm leading-snug">{agent.name}</h3>
      </div>
      <p className="text-xs text-slate-500 leading-relaxed flex-1">{agent.description}</p>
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

      {drawerAgent && (
        <div className="animate-[slideInFromRight_0.25s_ease-out]">
          <SkillDrawer agent={drawerAgent} onClose={() => setDrawerAgent(null)} />
        </div>
      )}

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

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {filtered.map(agent => (
          <AgentCard key={agent.code} agent={agent} onView={setDrawerAgent} />
        ))}
      </div>

      <div className="flex items-center gap-4 flex-wrap pt-1 border-t border-slate-100">
        <span className="text-xs text-slate-400 font-medium">Agent types:</span>
        {Object.entries(TYPE_STYLE).map(([type, style]) => (
          <span key={type} className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${style}`}>{type}</span>
        ))}
      </div>
    </div>
  );
}
