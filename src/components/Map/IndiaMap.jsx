import { useState } from 'react';
import { stateStockData, stateDealerData } from '../../data/mockData';

// ─── Colour scale ─────────────────────────────────────────────────────────────
function getColor(stock) {
  if (stock >= 200) return { fill: '#0f2340', text: '#7dd3c8' };
  if (stock >= 150) return { fill: '#1e3a5f', text: '#a0c4ff' };
  if (stock >= 100) return { fill: '#2d5f8a', text: '#bde0fe' };
  if (stock >= 70)  return { fill: '#0f7b6c', text: '#d1fae5' };
  return                   { fill: '#34b39e', text: '#ecfdf5' };
}

const stockMap = Object.fromEntries(stateStockData.map(s => [s.state, s.stock]));
const GREY = '#c5d4df';

// ─── State definitions ────────────────────────────────────────────────────────
// id: matches mockData key exactly (null = inactive/grey)
// cx/cy: label anchor
// path: simplified polygon — geographically approximate
// Coordinate space: 525 × 520; NE cluster pushed far right for correct silhouette
const STATES = [
  // ── Northern belt ──────────────────────────────────────────────────────────
  {
    id: null, code: 'JK', name: 'Jammu & Kashmir', cx: 148, cy: 52,
    path: 'M 62,35 L 102,20 L 162,14 L 215,22 L 238,45 L 242,78 L 215,94 L 168,100 L 112,92 L 66,72 Z',
  },
  {
    id: null, code: 'HP', name: 'Himachal Pradesh', cx: 210, cy: 108,
    path: 'M 168,100 L 215,94 L 242,78 L 262,90 L 255,118 L 222,126 L 178,120 Z',
  },
  {
    id: 'Punjab', code: 'PB', name: 'Punjab', cx: 98, cy: 112,
    path: 'M 66,72 L 112,92 L 120,115 L 132,130 L 102,142 L 72,132 L 58,104 Z',
  },
  {
    id: 'Haryana', code: 'HR', name: 'Haryana', cx: 172, cy: 140,
    path: 'M 132,130 L 120,115 L 178,120 L 222,126 L 225,145 L 202,162 L 162,165 L 135,156 Z',
  },
  {
    id: 'Delhi', code: 'DL', name: 'Delhi', cx: 212, cy: 140,
    path: 'M 200,128 L 222,125 L 224,152 L 202,155 Z',
  },
  {
    id: null, code: 'UK', name: 'Uttarakhand', cx: 278, cy: 110,
    path: 'M 262,90 L 295,84 L 312,105 L 298,135 L 262,142 L 255,118 Z',
  },
  // ── Large northern states ───────────────────────────────────────────────────
  {
    id: 'UP', code: 'UP', name: 'Uttar Pradesh', cx: 282, cy: 162,
    path: 'M 225,145 L 222,126 L 255,118 L 298,135 L 312,105 L 352,110 L 372,132 L 365,168 L 335,188 L 278,198 L 215,195 Z',
  },
  {
    id: 'Rajasthan', code: 'RJ', name: 'Rajasthan', cx: 98, cy: 205,
    path: 'M 58,104 L 102,142 L 135,156 L 162,165 L 172,205 L 158,252 L 122,278 L 74,275 L 22,252 L 22,205 L 30,155 Z',
  },
  // ── Gujarat ─────────────────────────────────────────────────────────────────
  {
    id: 'Gujarat', code: 'GJ', name: 'Gujarat', cx: 68, cy: 308,
    path: 'M 22,252 L 74,275 L 122,278 L 138,298 L 128,335 L 88,360 L 46,345 L 18,312 L 14,278 Z',
  },
  // ── Central & eastern ───────────────────────────────────────────────────────
  {
    id: null, code: 'MP', name: 'Madhya Pradesh', cx: 242, cy: 232,
    path: 'M 172,205 L 215,195 L 278,198 L 335,188 L 352,210 L 342,252 L 302,278 L 255,282 L 205,278 L 168,258 Z',
  },
  {
    id: null, code: 'BR', name: 'Bihar', cx: 378, cy: 152,
    path: 'M 372,132 L 408,126 L 422,148 L 405,178 L 370,185 L 352,175 L 365,168 Z',
  },
  {
    id: null, code: 'SK', name: 'Sikkim', cx: 388, cy: 118,
    path: 'M 376,108 L 390,104 L 396,118 L 378,122 Z',
  },
  {
    // WB has a narrow northern arm (Siliguri corridor) connecting to Assam
    id: 'West Bengal', code: 'WB', name: 'West Bengal', cx: 392, cy: 190,
    path: 'M 405,148 L 422,148 L 408,126 L 412,110 L 425,120 L 435,142 L 430,172 L 418,200 L 392,222 L 368,230 L 352,215 L 358,185 L 370,185 Z',
  },
  {
    id: null, code: 'JH', name: 'Jharkhand', cx: 325, cy: 210,
    path: 'M 352,175 L 370,185 L 358,215 L 342,232 L 315,240 L 298,222 L 302,196 Z',
  },
  {
    id: null, code: 'OR', name: 'Odisha', cx: 330, cy: 262,
    path: 'M 298,222 L 315,240 L 342,232 L 358,215 L 368,230 L 375,258 L 358,292 L 325,302 L 290,298 L 278,278 Z',
  },
  {
    id: null, code: 'CG', name: 'Chhattisgarh', cx: 282, cy: 248,
    path: 'M 302,278 L 342,252 L 352,210 L 302,196 L 298,222 L 278,278 L 268,295 Z',
  },
  // ── Peninsular states ───────────────────────────────────────────────────────
  {
    id: 'Maharashtra', code: 'MH', name: 'Maharashtra', cx: 185, cy: 328,
    path: 'M 88,360 L 128,335 L 138,298 L 205,278 L 255,282 L 268,295 L 272,325 L 262,360 L 230,375 L 188,382 L 145,368 L 98,352 Z',
  },
  {
    id: null, code: 'GA', name: 'Goa', cx: 98, cy: 374,
    path: 'M 96,368 L 110,362 L 114,378 L 98,385 Z',
  },
  {
    id: 'Telangana', code: 'TG', name: 'Telangana', cx: 268, cy: 320,
    path: 'M 255,282 L 302,278 L 278,278 L 300,298 L 302,330 L 285,355 L 258,362 L 232,348 L 232,318 Z',
  },
  {
    id: 'AP', code: 'AP', name: 'Andhra Pradesh', cx: 268, cy: 368,
    path: 'M 232,348 L 258,362 L 285,355 L 302,330 L 325,352 L 328,385 L 305,408 L 278,418 L 250,405 L 232,380 Z',
  },
  {
    id: 'Karnataka', code: 'KA', name: 'Karnataka', cx: 172, cy: 392,
    path: 'M 98,352 L 145,368 L 188,382 L 230,375 L 232,380 L 250,405 L 244,432 L 220,448 L 188,442 L 152,420 L 118,392 L 96,375 Z',
  },
  {
    id: 'Tamil Nadu', code: 'TN', name: 'Tamil Nadu', cx: 224, cy: 468,
    path: 'M 188,442 L 220,448 L 244,432 L 278,418 L 292,450 L 280,482 L 255,500 L 228,505 L 200,490 L 182,464 Z',
  },
  // ── Northeastern cluster — pushed far right, connected via WB corridor ──────
  {
    id: null, code: 'AR', name: 'Arunachal Pradesh', cx: 450, cy: 88,
    path: 'M 395,70 L 488,62 L 498,95 L 455,110 L 405,112 Z',
  },
  {
    id: 'Assam', code: 'AS', name: 'Assam', cx: 440, cy: 124,
    path: 'M 375,120 L 395,120 L 405,112 L 455,110 L 498,95 L 505,122 L 470,138 L 422,142 L 380,138 Z',
  },
  {
    id: null, code: 'NL', name: 'Nagaland', cx: 482, cy: 148,
    path: 'M 470,138 L 505,122 L 508,150 L 485,162 L 460,154 Z',
  },
  {
    id: null, code: 'ME', name: 'Meghalaya', cx: 400, cy: 154,
    path: 'M 380,138 L 422,142 L 425,158 L 402,168 L 378,162 Z',
  },
  {
    id: null, code: 'MN', name: 'Manipur', cx: 468, cy: 176,
    path: 'M 460,154 L 485,162 L 490,186 L 468,198 L 448,188 L 448,165 Z',
  },
  {
    id: null, code: 'TR', name: 'Tripura', cx: 412, cy: 178,
    path: 'M 402,165 L 425,158 L 430,178 L 418,192 L 402,188 Z',
  },
  {
    id: null, code: 'MZ', name: 'Mizoram', cx: 432, cy: 206,
    path: 'M 418,188 L 448,188 L 455,208 L 438,222 L 415,218 Z',
  },
];

// ─── Component ────────────────────────────────────────────────────────────────
export default function IndiaMap() {
  const [selected, setSelected] = useState(null);
  const [tip, setTip]           = useState(null);

  const handleMove = (e, s) => {
    const rect = e.currentTarget.closest('svg').getBoundingClientRect();
    setTip({ x: e.clientX - rect.left + 14, y: e.clientY - rect.top - 12, s });
  };

  const selectedData  = selected ? stateDealerData[selected]                    : null;
  const selectedStock = selected ? stateStockData.find(s => s.state === selected) : null;

  // Clamp tooltip inside the SVG
  const tx = tip ? Math.min(tip.x, 385) : 0;
  const ty = tip ? Math.max(tip.y, 4)   : 0;

  return (
    <div className="flex gap-4 h-full">
      {/* ── Map ─────────────────────────────────────────────────────────────── */}
      <div className="relative flex-1 min-w-0">
        <svg viewBox="0 0 525 520" className="w-full h-full" style={{ maxHeight: 440 }}>
          {/* Background */}
          <rect width="525" height="520" fill="#f0f9ff" rx="8" />

          {STATES.map(s => {
            const active  = !!s.id;
            const stock   = active ? (stockMap[s.id] || 0) : 0;
            const colors  = active ? getColor(stock) : { fill: GREY, text: '#7a92a3' };
            const isSel   = selected === s.id && active;
            const small   = s.code === 'DL' || s.code === 'SK' || s.code === 'GA';

            return (
              <g key={s.code}
                onClick={active ? () => setSelected(isSel ? null : s.id) : undefined}
                onMouseEnter={() => setTip(null)}
                onMouseLeave={() => setTip(null)}
                onMouseMove={e => handleMove(e, s)}
                style={{ cursor: active ? 'pointer' : 'default' }}
              >
                <path
                  d={s.path}
                  fill={isSel ? '#f59e0b' : colors.fill}
                  stroke="#ffffff"
                  strokeWidth={1}
                  style={{ transition: 'fill 0.15s ease', opacity: isSel ? 1 : 1 }}
                />
                {/* Label — skip for tiny states */}
                {!small && (
                  <>
                    <text x={s.cx} y={s.cy - (active ? 3 : 1)}
                      textAnchor="middle" dominantBaseline="middle"
                      fill={isSel ? '#fff' : colors.text}
                      fontSize={8} fontWeight="700"
                      style={{ pointerEvents: 'none', userSelect: 'none' }}>
                      {s.code}
                    </text>
                    {active && (
                      <text x={s.cx} y={s.cy + 7}
                        textAnchor="middle" dominantBaseline="middle"
                        fill={isSel ? '#fef3c7' : colors.text}
                        fontSize={6.5}
                        style={{ pointerEvents: 'none', userSelect: 'none', opacity: 0.92 }}>
                        {stock}
                      </text>
                    )}
                  </>
                )}
              </g>
            );
          })}

          {/* ── Tooltip ─────────────────────────────────────────────────────── */}
          {tip && (() => {
            const { s } = tip;
            const active = !!s.id;
            const stock  = active ? (stockMap[s.id] || 0) : 0;
            const lines  = active
              ? [s.name, `Stock: ${stock} units`, 'Click to view dealers']
              : [s.name, 'Not in TKM dealer network'];
            const w = 130, lh = 13, pad = 8;
            const h = pad * 2 + lines.length * lh;
            return (
              <g style={{ pointerEvents: 'none' }}>
                <rect x={tx} y={ty} width={w} height={h} rx={4} fill="#1e3a5f" opacity={0.95} />
                {lines.map((l, i) => (
                  <text key={i} x={tx + pad} y={ty + pad + i * lh + 9}
                    fill={i === 0 ? '#ffffff' : i === 1 && active ? '#7dd3c8' : '#94a3b8'}
                    fontSize={i === 0 ? 8.5 : 7.5}
                    fontWeight={i === 0 ? '700' : '400'}>
                    {l}
                  </text>
                ))}
              </g>
            );
          })()}
        </svg>

        {/* ── Legend ───────────────────────────────────────────────────────── */}
        <div className="flex items-center gap-3 mt-2 flex-wrap">
          <span className="text-xs text-slate-500 font-medium">Stock:</span>
          {[
            { label: '200+',    color: '#0f2340' },
            { label: '150–199', color: '#1e3a5f' },
            { label: '100–149', color: '#2d5f8a' },
            { label: '70–99',   color: '#0f7b6c' },
            { label: '<70',     color: '#34b39e' },
            { label: 'Not in network', color: GREY },
          ].map(l => (
            <div key={l.label} className="flex items-center gap-1">
              <div className="w-3 h-3 rounded-sm flex-shrink-0" style={{ background: l.color }} />
              <span className="text-xs text-slate-500">{l.label}</span>
            </div>
          ))}
        </div>
      </div>

      {/* ── Side Panel ───────────────────────────────────────────────────────── */}
      <div className={`flex-shrink-0 overflow-y-auto transition-all duration-300 ${
        selected ? 'w-72 opacity-100' : 'w-0 opacity-0 overflow-hidden'
      }`}>
        {selected && selectedData && selectedStock && (
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 h-full">
            <div className="flex items-start justify-between mb-4">
              <div>
                <h3 className="font-bold text-navy-600 text-sm">{selected}</h3>
                <p className="text-xs text-slate-500 mt-0.5">GSTIN: {selectedData.gstin}</p>
              </div>
              <button onClick={() => setSelected(null)}
                className="text-slate-400 hover:text-slate-600 text-lg leading-none">×</button>
            </div>

            <div className="grid grid-cols-3 gap-2 mb-4">
              {[
                { label: 'Total Stock', value: selectedStock.stock,     cls: 'text-navy-600' },
                { label: 'Invoices',    value: selectedStock.invoices,  cls: 'text-teal-600' },
                { label: 'Tax Amt',     value: `₹${selectedStock.tax}Cr`, cls: 'text-navy-600' },
              ].map(m => (
                <div key={m.label} className="bg-white rounded-lg p-2 text-center border border-slate-200">
                  <div className={`text-base font-bold ${m.cls}`}>{m.value}</div>
                  <div className="text-[10px] text-slate-500">{m.label}</div>
                </div>
              ))}
            </div>

            <h4 className="text-xs font-semibold text-slate-600 uppercase tracking-wide mb-2">Dealers</h4>
            <div className="space-y-2">
              {selectedData.dealers.map((dealer, i) => (
                <div key={i} className="bg-white rounded-lg p-3 border border-slate-200">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs font-semibold text-navy-600">{dealer.name}</span>
                    <span className="text-xs bg-navy-600 text-white px-1.5 py-0.5 rounded-full">{dealer.stock} units</span>
                  </div>
                  <div className="grid grid-cols-2 gap-1 mt-1">
                    <div>
                      <div className="text-[10px] text-slate-400">Invoices</div>
                      <div className="text-xs font-medium text-slate-700">{dealer.invoices}</div>
                    </div>
                    <div>
                      <div className="text-[10px] text-slate-400">Turnover</div>
                      <div className="text-xs font-medium text-slate-700">{dealer.turnover}</div>
                    </div>
                    <div className="col-span-2">
                      <div className="text-[10px] text-slate-400">Tax Amount</div>
                      <div className="text-xs font-medium text-teal-600">{dealer.taxAmount}</div>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-3 pt-3 border-t border-slate-200 flex items-center justify-between text-xs">
              <span className="text-slate-500">Total Turnover</span>
              <span className="font-bold text-navy-600">₹{selectedStock.turnover} Cr</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
