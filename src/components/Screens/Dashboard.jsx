import {
  BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid,
  Tooltip, Legend, ResponsiveContainer, Cell,
} from 'recharts';
import {
  kpiData, mtdpData, stateStockData, stockTrendData,
  modelStockData, plantProductionData, segmentData,
} from '../../data/mockData';
import IndiaMap from '../Map/IndiaMap';

// ── KPI Card ────────────────────────────────────────────────────────────────
function KPICard({ title, value, subtitle, color, icon }) {
  return (
    <div className="kpi-card">
      <div className="flex items-start justify-between">
        <div className={`w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0 ${color}`}>
          {icon}
        </div>
        <span className="text-xs text-slate-400 font-medium">MTD</span>
      </div>
      <div className="mt-2">
        <div className="text-2xl font-bold text-navy-600">
          {typeof value === 'number' ? value.toLocaleString('en-IN') : value}
        </div>
        <div className="text-xs font-semibold text-slate-600 mt-0.5">{title}</div>
        {subtitle && <div className="text-xs text-slate-400 mt-0.5">{subtitle}</div>}
      </div>
    </div>
  );
}

// ── Custom Tooltip ───────────────────────────────────────────────────────────
const ChartTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-white border border-slate-200 rounded-lg shadow-lg p-3 text-xs">
      <p className="font-semibold text-slate-700 mb-1">{label}</p>
      {payload.map((p, i) => (
        <p key={i} style={{ color: p.color }} className="flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full inline-block" style={{ background: p.color }} />
          {p.name}: <span className="font-bold">{p.value?.toLocaleString?.() ?? p.value}</span>
        </p>
      ))}
    </div>
  );
};

// ── Segment Tile ─────────────────────────────────────────────────────────────
function SegmentTile({ segment, count, taxPct, cess, models }) {
  const colors = {
    'SUV':        { bg: 'bg-navy-600', text: 'text-white',     sub: 'text-blue-200' },
    'MUV':        { bg: 'bg-teal-500', text: 'text-white',     sub: 'text-teal-100' },
    'Sedan':      { bg: 'bg-slate-700', text: 'text-white',    sub: 'text-slate-300' },
    'EV / Luxury':{ bg: 'bg-violet-700', text: 'text-white',   sub: 'text-violet-200' },
  };
  const c = colors[segment] || colors['SUV'];
  return (
    <div className={`rounded-xl p-4 ${c.bg} flex flex-col gap-2`}>
      <div className="flex items-start justify-between">
        <span className={`text-sm font-bold ${c.text}`}>{segment}</span>
        <span className={`text-xs ${c.sub} bg-white/10 px-2 py-0.5 rounded-full`}>
          GST {taxPct}%
        </span>
      </div>
      <div className={`text-3xl font-bold ${c.text}`}>{count.toLocaleString('en-IN')}</div>
      <div className={`text-xs ${c.sub}`}>
        {models} · Cess {cess}
      </div>
    </div>
  );
}

// ── Section Header ───────────────────────────────────────────────────────────
function SectionHeader({ title, subtitle }) {
  return (
    <div className="mb-3">
      <h2 className="text-sm font-bold text-navy-600">{title}</h2>
      {subtitle && <p className="text-xs text-slate-400 mt-0.5">{subtitle}</p>}
    </div>
  );
}

const MODEL_COLORS = ['#1e3a5f', '#0f7b6c', '#f59e0b', '#7c3aed'];
const PLANT_COLORS = { innova: '#1e3a5f', fortuner: '#0f7b6c', camry: '#f59e0b', lexus: '#7c3aed' };

export default function Dashboard() {
  return (
    <div className="p-6 space-y-6">
      {/* Row 1 — KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <KPICard
          title="Total Production"
          value={kpiData.totalProduction}
          subtitle="Bidadi P1 + P2 + Luxury"
          color="bg-navy-50"
          icon={
            <svg className="w-5 h-5 text-navy-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
            </svg>
          }
        />
        <KPICard
          title="Total Sales"
          value={kpiData.totalSales}
          subtitle="Across 13 states"
          color="bg-teal-500/10"
          icon={
            <svg className="w-5 h-5 text-teal-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
            </svg>
          }
        />
        <KPICard
          title="Total Export"
          value={kpiData.totalExport}
          subtitle="International dispatch"
          color="bg-amber-50"
          icon={
            <svg className="w-5 h-5 text-amber-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                d="M3.055 11H5a2 2 0 012 2v1a2 2 0 002 2 2 2 0 012 2v2.945M8 3.935V5.5A2.5 2.5 0 0010.5 8h.5a2 2 0 012 2 2 2 0 104 0 2 2 0 012-2h1.064M15 20.488V18a2 2 0 012-2h3.064" />
            </svg>
          }
        />
        <KPICard
          title="Closing Stock"
          value={kpiData.closingStock}
          subtitle="All models, all states"
          color="bg-violet-50"
          icon={
            <svg className="w-5 h-5 text-violet-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
            </svg>
          }
        />
      </div>

      {/* Row 2 — MTDP vs Actual + Stock Volume by State */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* MTDP vs Actual */}
        <div className="card p-4">
          <SectionHeader
            title="MTDP vs Actual — All India"
            subtitle="Monthly Target Dispatch Plan performance (Jan–May 2026)"
          />
          <div className="mb-2">
            <span className="inline-flex items-center gap-1 text-xs bg-red-50 text-red-600 px-2 py-0.5 rounded-full font-medium">
              <span className="w-1.5 h-1.5 bg-red-500 rounded-full" />
              Karnataka 15% behind plan in May
            </span>
          </div>
          <ResponsiveContainer width="100%" height={230}>
            <BarChart data={mtdpData} barCategoryGap="20%" barGap={3}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
              <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#64748b' }} />
              <YAxis tick={{ fontSize: 11, fill: '#64748b' }} />
              <Tooltip content={<ChartTooltip />} />
              <Legend wrapperStyle={{ fontSize: 11 }} />
              <Bar dataKey="plan"   name="Plan"   fill="#1e3a5f" radius={[3, 3, 0, 0]} />
              <Bar dataKey="actual" name="Actual" fill="#0f7b6c" radius={[3, 3, 0, 0]}
                label={{ position: 'top', fontSize: 9, fill: '#64748b',
                  formatter: (v, _name, props) => {
                    const entry = mtdpData[props?.index];
                    if (entry?.month === 'May 26') return '⚠';
                    return '';
                  }
                }}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Stock Volume by State */}
        <div className="card p-4">
          <SectionHeader
            title="Stock Volume by State"
            subtitle="Top 5 states by closing stock (units)"
          />
          <ResponsiveContainer width="100%" height={260}>
            <BarChart
              layout="vertical"
              data={stateStockData.slice(0, 5)}
              margin={{ left: 8 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" horizontal={false} />
              <XAxis type="number" tick={{ fontSize: 11, fill: '#64748b' }} />
              <YAxis dataKey="state" type="category" tick={{ fontSize: 11, fill: '#64748b' }} width={82} />
              <Tooltip content={<ChartTooltip />} />
              <Bar dataKey="stock" name="Stock (units)" radius={[0, 4, 4, 0]}>
                {stateStockData.slice(0, 5).map((entry, i) => (
                  <Cell key={i} fill={i === 0 ? '#0f7b6c' : '#1e3a5f'} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Row 3 — Stock Trend + Model-wise Stock */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Stock Trend */}
        <div className="card p-4">
          <SectionHeader
            title="Stock Trend — Last 30 Days"
            subtitle="Daily closing stock (Apr 19 – May 18, 2026)"
          />
          <div className="mb-2 flex items-center gap-3">
            <span className="inline-flex items-center gap-1 text-xs bg-red-50 text-red-600 px-2 py-0.5 rounded-full">
              Dip: May 6 → 1,048 units
            </span>
            <span className="inline-flex items-center gap-1 text-xs bg-green-50 text-green-600 px-2 py-0.5 rounded-full">
              Recovery: May 7 onwards
            </span>
          </div>
          <ResponsiveContainer width="100%" height={220}>
            <LineChart data={stockTrendData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
              <XAxis
                dataKey="date"
                tick={{ fontSize: 9, fill: '#94a3b8' }}
                interval={4}
              />
              <YAxis
                domain={[900, 1450]}
                tick={{ fontSize: 10, fill: '#64748b' }}
              />
              <Tooltip content={<ChartTooltip />} />
              <Line
                type="monotone"
                dataKey="stock"
                name="Stock (units)"
                stroke="#0f7b6c"
                strokeWidth={2}
                dot={false}
                activeDot={{ r: 4, fill: '#0f7b6c' }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>

        {/* Model-wise Stock */}
        <div className="card p-4">
          <SectionHeader
            title="Model-wise Stock"
            subtitle="Closing stock by vehicle model"
          />
          <ResponsiveContainer width="100%" height={240}>
            <BarChart
              layout="vertical"
              data={modelStockData}
              margin={{ left: 8 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" horizontal={false} />
              <XAxis type="number" tick={{ fontSize: 11, fill: '#64748b' }} />
              <YAxis dataKey="model" type="category" tick={{ fontSize: 11, fill: '#64748b' }} width={90} />
              <Tooltip content={<ChartTooltip />} />
              <Bar dataKey="stock" name="Stock (units)" radius={[0, 4, 4, 0]}>
                {modelStockData.map((_, i) => (
                  <Cell key={i} fill={MODEL_COLORS[i % MODEL_COLORS.length]} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
          {/* Legend */}
          <div className="flex flex-wrap gap-2 mt-2">
            {modelStockData.map((m, i) => (
              <span key={i} className="flex items-center gap-1 text-xs text-slate-500">
                <span className="w-2.5 h-2.5 rounded-sm" style={{ background: MODEL_COLORS[i] }} />
                {m.model}
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Row 4 — Plant-wise Production + Segment Matrix */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Plant-wise Production */}
        <div className="card p-4">
          <SectionHeader
            title="Plant-wise Production"
            subtitle="Model breakdown by plant — May 2026"
          />
          <ResponsiveContainer width="100%" height={230}>
            <BarChart data={plantProductionData} barCategoryGap="25%" barGap={3}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
              <XAxis dataKey="plant" tick={{ fontSize: 11, fill: '#64748b' }} />
              <YAxis tick={{ fontSize: 11, fill: '#64748b' }} />
              <Tooltip content={<ChartTooltip />} />
              <Legend wrapperStyle={{ fontSize: 11 }} />
              <Bar dataKey="innova"   name="Innova Crysta" fill={PLANT_COLORS.innova}   radius={[3, 3, 0, 0]} />
              <Bar dataKey="fortuner" name="Fortuner"      fill={PLANT_COLORS.fortuner} radius={[3, 3, 0, 0]} />
              <Bar dataKey="camry"    name="Camry"         fill={PLANT_COLORS.camry}    radius={[3, 3, 0, 0]} />
              <Bar dataKey="lexus"    name="Lexus"         fill={PLANT_COLORS.lexus}    radius={[3, 3, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Segment-wise Sales Matrix */}
        <div className="card p-4">
          <SectionHeader
            title="Segment-wise Sales"
            subtitle="Unit count and applicable tax structure"
          />
          <div className="grid grid-cols-2 gap-3 h-[200px]">
            {segmentData.map(seg => (
              <SegmentTile key={seg.segment} {...seg} />
            ))}
          </div>
        </div>
      </div>

      {/* Row 5 — India Map */}
      <div className="card p-4">
        <SectionHeader
          title="State-wise Stock Distribution"
          subtitle="Click any state to view dealer details, invoices, turnover and tax amount"
        />
        <div style={{ minHeight: '420px' }}>
          <IndiaMap />
        </div>
      </div>
    </div>
  );
}
