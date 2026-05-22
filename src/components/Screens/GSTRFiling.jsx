import { useState, useMemo } from 'react';
import {
  preFilingChecklist, stateTaxPayable, stateTaxTotal, categoryBreakdown,
} from '../../data/mockData';

const TAX_COLUMNS = [
  { key: 'state', label: 'State' },
  { key: 'cgst',  label: 'CGST (₹ Cr)' },
  { key: 'sgst',  label: 'SGST (₹ Cr)' },
  { key: 'igst',  label: 'IGST (₹ Cr)' },
  { key: 'cess',  label: 'Cess (₹ Cr)' },
  { key: 'total', label: 'Total (₹ Cr)' },
];

function SortIcon({ active, direction }) {
  if (!active) return <span className="text-slate-300 ml-1">↕</span>;
  return <span className="text-teal-600 ml-1">{direction === 'asc' ? '↑' : '↓'}</span>;
}

function ChecklistItem({ check, status, note }) {
  const configs = {
    pass: {
      icon: (
        <svg className="w-4 h-4 text-green-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
        </svg>
      ),
      bg: 'bg-green-50 border-green-200',
      noteColor: 'text-green-600',
      dot: 'bg-green-500',
    },
    warn: {
      icon: (
        <svg className="w-4 h-4 text-amber-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5}
            d="M12 9v2m0 4h.01M12 3l9 15.75H3L12 3z" />
        </svg>
      ),
      bg: 'bg-amber-50 border-amber-200',
      noteColor: 'text-amber-600',
      dot: 'bg-amber-500',
    },
  };
  const c = configs[status];
  return (
    <div className={`flex items-start gap-3 p-3 rounded-xl border ${c.bg}`}>
      <div className={`w-6 h-6 rounded-full flex items-center justify-center flex-shrink-0 ${status === 'pass' ? 'bg-green-100' : 'bg-amber-100'}`}>
        {c.icon}
      </div>
      <div className="min-w-0 flex-1">
        <div className="text-sm font-medium text-slate-800">{check}</div>
        <div className={`text-xs font-medium mt-0.5 ${c.noteColor}`}>{note}</div>
      </div>
      {status === 'warn' && (
        <button className="text-xs text-amber-700 font-semibold border border-amber-300 px-2 py-0.5 rounded-lg hover:bg-amber-100 flex-shrink-0">
          Review
        </button>
      )}
    </div>
  );
}

export default function GSTRFiling() {
  const [search, setSearch] = useState('');
  const [sortConfig, setSortConfig] = useState({ key: 'total', direction: 'desc' });
  const [showExportToast, setShowExportToast] = useState(false);

  const handleExport = () => {
    setShowExportToast(true);
    setTimeout(() => setShowExportToast(false), 3000);
  };

  const processed = useMemo(() => {
    const q = search.toLowerCase();
    const filtered = stateTaxPayable.filter(row =>
      row.state.toLowerCase().includes(q)
    );
    return [...filtered].sort((a, b) => {
      const av = a[sortConfig.key], bv = b[sortConfig.key];
      const cmp = av < bv ? -1 : av > bv ? 1 : 0;
      return sortConfig.direction === 'asc' ? cmp : -cmp;
    });
  }, [stateTaxPayable, search, sortConfig]);

  const handleSort = (key) => {
    setSortConfig(prev => ({
      key,
      direction: prev.key === key && prev.direction === 'asc' ? 'desc' : 'asc',
    }));
  };

  const passList = preFilingChecklist.filter(c => c.status === 'pass');
  const warnList = preFilingChecklist.filter(c => c.status === 'warn');

  return (
    <div className="p-6 space-y-5 relative">
      {/* Export Toast */}
      {showExportToast && (
        <div className="fixed top-20 right-6 z-50 bg-green-600 text-white px-5 py-3 rounded-xl shadow-lg flex items-center gap-3 text-sm font-medium animate-bounce">
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
          </svg>
          GSTR-1 Excel template generated — downloading…
        </div>
      )}

      {/* Filing Summary Header */}
      <div className="card p-4">
        <div className="flex items-start justify-between flex-wrap gap-4">
          <div>
            <h2 className="text-sm font-bold text-navy-600">GSTR-1 Filing — May 2026</h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Due date: 11 Jun 2026 · Total tax payable: ₹{stateTaxTotal.total.toFixed(2)} Cr
            </p>
          </div>
          <div className="flex items-center gap-2">
            <div className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-semibold ${
              warnList.length > 0 ? 'bg-amber-50 text-amber-700 border border-amber-200' : 'bg-green-50 text-green-700 border border-green-200'
            }`}>
              {warnList.length > 0
                ? <><span className="w-2 h-2 bg-amber-500 rounded-full" /> {warnList.length} issue(s) to resolve</>
                : <><span className="w-2 h-2 bg-green-500 rounded-full" /> Ready to file</>
              }
            </div>
            <button onClick={handleExport} className="btn-primary flex items-center gap-2">
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                  d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
              </svg>
              Export GSTR Template
            </button>
          </div>
        </div>

        {/* Tax totals row */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-4">
          {[
            { label: 'CGST',  value: stateTaxTotal.cgst,  color: 'text-blue-600',  bg: 'bg-blue-50' },
            { label: 'SGST',  value: stateTaxTotal.sgst,  color: 'text-indigo-600',bg: 'bg-indigo-50' },
            { label: 'IGST',  value: stateTaxTotal.igst,  color: 'text-teal-600',  bg: 'bg-teal-50' },
            { label: 'Cess',  value: stateTaxTotal.cess,  color: 'text-amber-600', bg: 'bg-amber-50' },
          ].map(t => (
            <div key={t.label} className={`rounded-xl p-3 ${t.bg}`}>
              <div className={`text-xl font-bold ${t.color}`}>₹{t.value.toFixed(2)} Cr</div>
              <div className="text-xs text-slate-500 font-medium mt-0.5">{t.label}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Main content grid */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-5">
        {/* Pre-filing Checklist */}
        <div className="lg:col-span-2 card p-4">
          <h2 className="text-sm font-bold text-navy-600 mb-1">Pre-filing Checklist</h2>
          <p className="text-xs text-slate-400 mb-4">
            {passList.length} of {preFilingChecklist.length} checks passed
          </p>

          {/* Progress */}
          <div className="mb-4">
            <div className="flex justify-between text-xs text-slate-500 mb-1">
              <span>Completion</span>
              <span>{Math.round((passList.length / preFilingChecklist.length) * 100)}%</span>
            </div>
            <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full ${warnList.length ? 'bg-amber-400' : 'bg-green-500'}`}
                style={{ width: `${(passList.length / preFilingChecklist.length) * 100}%` }}
              />
            </div>
          </div>

          <div className="space-y-2">
            {preFilingChecklist.map(item => (
              <ChecklistItem key={item.id} {...item} />
            ))}
          </div>
        </div>

        {/* State-wise Tax Table */}
        <div className="lg:col-span-3 card p-4">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h2 className="text-sm font-bold text-navy-600">State-wise Tax Payable</h2>
              <p className="text-xs text-slate-400 mt-0.5">All amounts in ₹ Crore</p>
            </div>
            <div className="relative">
              <svg className="w-4 h-4 absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400"
                fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                  d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
              <input
                type="text"
                placeholder="Filter state…"
                value={search}
                onChange={e => setSearch(e.target.value)}
                className="pl-8 pr-3 py-1.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500/30 w-36"
              />
            </div>
          </div>

          <div className="overflow-x-auto rounded-lg border border-slate-200">
            <table className="w-full text-sm">
              <thead className="bg-slate-50">
                <tr>
                  {TAX_COLUMNS.map(col => (
                    <th
                      key={col.key}
                      className="table-header-cell"
                      onClick={() => col.key !== 'state' && handleSort(col.key)}
                    >
                      {col.label}
                      {col.key !== 'state' && (
                        <SortIcon active={sortConfig.key === col.key} direction={sortConfig.direction} />
                      )}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {processed.map((row, i) => (
                  <tr
                    key={row.state}
                    className={`${i % 2 === 0 ? 'bg-white' : 'bg-slate-50/50'} hover:bg-blue-50/30 transition-colors`}
                  >
                    <td className="table-cell font-medium text-slate-800">{row.state}</td>
                    <td className="table-cell text-right text-blue-700">
                      {row.cgst > 0 ? row.cgst.toFixed(2) : '—'}
                    </td>
                    <td className="table-cell text-right text-indigo-700">
                      {row.sgst > 0 ? row.sgst.toFixed(2) : '—'}
                    </td>
                    <td className="table-cell text-right text-teal-700">
                      {row.igst > 0 ? row.igst.toFixed(2) : '—'}
                    </td>
                    <td className="table-cell text-right text-amber-700">
                      {row.cess.toFixed(2)}
                    </td>
                    <td className="table-cell text-right font-bold text-navy-600">
                      {row.total.toFixed(2)}
                    </td>
                  </tr>
                ))}
              </tbody>
              {/* Total row */}
              <tfoot>
                <tr className="bg-navy-900 text-white">
                  <td className="table-cell font-bold">Total — All India</td>
                  <td className="table-cell text-right font-bold">{stateTaxTotal.cgst.toFixed(2)}</td>
                  <td className="table-cell text-right font-bold">{stateTaxTotal.sgst.toFixed(2)}</td>
                  <td className="table-cell text-right font-bold">{stateTaxTotal.igst.toFixed(2)}</td>
                  <td className="table-cell text-right font-bold">{stateTaxTotal.cess.toFixed(2)}</td>
                  <td className="table-cell text-right font-bold text-teal-300 text-base">
                    ₹{stateTaxTotal.total.toFixed(2)} Cr
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>
      </div>

      {/* Category Breakdown */}
      <div className="card p-4">
        <h2 className="text-sm font-bold text-navy-600 mb-4">Category Breakdown</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {categoryBreakdown.map(cat => (
            <div key={cat.category} className="bg-slate-50 border border-slate-200 rounded-xl p-4">
              <div className="text-xs font-semibold text-navy-600 mb-3">{cat.category}</div>
              <div className="space-y-2">
                {cat.vehicles > 0 && (
                  <div className="flex justify-between text-xs">
                    <span className="text-slate-500">Vehicles</span>
                    <span className="font-semibold">{cat.vehicles.toLocaleString('en-IN')}</span>
                  </div>
                )}
                <div className="flex justify-between text-xs">
                  <span className="text-slate-500">Taxable Value</span>
                  <span className="font-semibold text-navy-600">{cat.taxableValue}</span>
                </div>
                <div className="flex justify-between text-xs">
                  <span className="text-slate-500">GST</span>
                  <span className="font-semibold text-teal-600">{cat.gst}</span>
                </div>
                <div className="flex justify-between text-xs">
                  <span className="text-slate-500">Cess</span>
                  <span className="font-semibold text-amber-600">{cat.cess}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
