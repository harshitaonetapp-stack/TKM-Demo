export default function AlertDemo() {
  return (
    <div className="p-6 space-y-6 max-w-4xl">
      <div>
        <h2 className="text-sm font-bold text-navy-600">Alert Demo</h2>
        <p className="text-xs text-slate-400 mt-0.5">
          These automated alerts are sent by the platform when dispatch blocks or compliance issues are detected.
        </p>
      </div>

      {/* Email Alert */}
      <div className="card overflow-hidden">
        {/* Email header bar */}
        <div className="bg-slate-800 px-5 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-red-500" />
            <div className="w-3 h-3 rounded-full bg-amber-400" />
            <div className="w-3 h-3 rounded-full bg-green-400" />
          </div>
          <span className="text-slate-400 text-xs font-medium">Email Client — TKM Automated Alert</span>
          <div />
        </div>

        {/* Email content */}
        <div className="p-0">
          {/* Email meta */}
          <div className="border-b border-slate-100 px-6 py-4 space-y-2 bg-slate-50">
            <div className="flex gap-4 text-sm">
              <span className="text-slate-400 w-12 flex-shrink-0">From:</span>
              <span className="font-medium text-slate-700">
                TKM Platform Alerts &lt;alerts@tkm-compliance.in&gt;
              </span>
            </div>
            <div className="flex gap-4 text-sm">
              <span className="text-slate-400 w-12 flex-shrink-0">To:</span>
              <span className="font-medium text-slate-700">
                billing-team@toyotakirloskar.in; dispatch-head@toyotakirloskar.in
              </span>
            </div>
            <div className="flex gap-4 text-sm">
              <span className="text-slate-400 w-12 flex-shrink-0">CC:</span>
              <span className="text-slate-600">compliance-manager@toyotakirloskar.in</span>
            </div>
            <div className="flex gap-4 text-sm">
              <span className="text-slate-400 w-12 flex-shrink-0">Date:</span>
              <span className="text-slate-600">Mon, 19 May 2026, 09:34:21 +0530</span>
            </div>
            <div className="flex gap-4 text-sm">
              <span className="text-slate-400 w-12 flex-shrink-0">Subject:</span>
              <span className="font-bold text-red-700 text-base">
                🚨 ALERT: 2 Vehicles Dispatch Blocked — EWB Missing
              </span>
            </div>
          </div>

          {/* Email body */}
          <div className="px-6 py-6 text-sm text-slate-700 leading-relaxed space-y-5 font-mono bg-white">
            <div>
              <p>Dear Billing &amp; Dispatch Team,</p>
              <br />
              <p>
                This is an automated alert from the{' '}
                <strong>TKM Unified Sales, Dispatch &amp; GST Compliance Platform</strong>.
              </p>
              <br />
              <p>
                The following <strong className="text-red-700">2 vehicles are currently DISPATCH BLOCKED</strong>{' '}
                due to missing or expired E-Way Bills. Immediate action is required to prevent
                further delay in delivery to the dealer.
              </p>
            </div>

            {/* Vehicle table */}
            <div className="overflow-x-auto">
              <table className="w-full border border-slate-300 text-xs">
                <thead className="bg-red-50">
                  <tr>
                    {['Chassis Number', 'FR Number', 'Dealer', 'State', 'Error', 'Hours Pending'].map(h => (
                      <th key={h} className="border border-slate-300 px-3 py-2 text-left font-bold text-slate-700">
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  <tr className="bg-red-50/50">
                    <td className="border border-slate-300 px-3 py-2 font-bold text-red-800">MA3FJEB1S00123789</td>
                    <td className="border border-slate-300 px-3 py-2">FR/2526/R02/004589</td>
                    <td className="border border-slate-300 px-3 py-2">Howrah Toyota</td>
                    <td className="border border-slate-300 px-3 py-2">West Bengal</td>
                    <td className="border border-slate-300 px-3 py-2 text-red-700 font-semibold">EWB Not Generated</td>
                    <td className="border border-slate-300 px-3 py-2 font-bold text-red-700">12h</td>
                  </tr>
                  <tr>
                    <td className="border border-slate-300 px-3 py-2 font-bold text-red-800">MA3EXFB1S00156234</td>
                    <td className="border border-slate-300 px-3 py-2">FR/2526/R02/004795</td>
                    <td className="border border-slate-300 px-3 py-2">Chowgule Toyota</td>
                    <td className="border border-slate-300 px-3 py-2">Gujarat</td>
                    <td className="border border-slate-300 px-3 py-2 text-red-700 font-semibold">EWB Expired</td>
                    <td className="border border-slate-300 px-3 py-2 font-bold text-red-700">26h</td>
                  </tr>
                </tbody>
              </table>
            </div>

            <div>
              <p><strong>Action Required:</strong></p>
              <ul className="list-disc list-inside space-y-1 ml-2 mt-1">
                <li>Generate / renew E-Way Bill immediately on the GST portal</li>
                <li>Link EWB to the corresponding invoice in the TKM platform</li>
                <li>Confirm resolution — dispatch clearance will be auto-updated</li>
              </ul>
            </div>

            <div className="border border-slate-200 rounded-lg p-3 bg-slate-50">
              <p className="text-xs text-slate-500">
                🔗{' '}
                <a href="#" className="text-teal-600 underline">
                  View in Dashboard → Compliance Monitor → EWB Missing
                </a>
              </p>
              <p className="text-xs text-slate-400 mt-1">
                This is an automated notification. Reply to this email to reach the TKM
                Compliance Helpdesk (Ext. 4421).
              </p>
            </div>

            <div>
              <p>Regards,</p>
              <p><strong>TKM Compliance Platform</strong></p>
              <p className="text-slate-500">Toyota Kirloskar Motor Ltd., Bidadi, Karnataka</p>
            </div>
          </div>
        </div>
      </div>

      {/* SMS Alert */}
      <div className="card overflow-hidden">
        <div className="bg-slate-800 px-5 py-3 flex items-center gap-2">
          <div className="w-5 h-5 bg-green-500 rounded flex items-center justify-center">
            <svg className="w-3 h-3 text-white" fill="currentColor" viewBox="0 0 24 24">
              <path d="M20 2H4c-1.1 0-2 .9-2 2v18l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2z" />
            </svg>
          </div>
          <span className="text-slate-400 text-xs font-medium">
            SMS — Sent to Management (+91 98765 43210) · 19 May 2026, 07:00 AM
          </span>
        </div>

        <div className="p-6 bg-gradient-to-br from-slate-50 to-slate-100 flex justify-center">
          {/* Phone mockup */}
          <div className="w-72 bg-white rounded-3xl shadow-xl border-4 border-slate-800 overflow-hidden">
            {/* Phone status bar */}
            <div className="bg-slate-900 text-white text-xs px-4 py-1.5 flex justify-between items-center">
              <span>07:00</span>
              <div className="flex items-center gap-1">
                <div className="w-4 h-2 border border-white/60 rounded-sm flex">
                  <div className="w-3/4 bg-green-400 m-px rounded-sm" />
                </div>
              </div>
            </div>

            {/* Messages */}
            <div className="p-3 bg-slate-100 min-h-32">
              <div className="text-center mb-3">
                <span className="text-xs text-slate-500 bg-white px-3 py-1 rounded-full">
                  TKM-ALERTS · 07:00 AM
                </span>
              </div>
              <div className="bg-green-100 text-green-900 rounded-2xl rounded-tl-sm px-4 py-3 text-xs leading-relaxed shadow-sm">
                <p className="font-bold text-green-800 mb-1">📊 TKM Daily Flash — 19 May 2026</p>
                <div className="space-y-0.5">
                  <p>Sales today: <strong>142 units</strong></p>
                  <p>Turnover: <strong>₹26.3 Cr</strong></p>
                  <p>MTDP achievement: <strong>87%</strong></p>
                  <p className="text-red-700 font-semibold">⚠ Karnataka 15% behind plan</p>
                  <p className="text-green-700">✅ Fortuner WB ahead by 12 units</p>
                  <p>Blocked: <strong>2 EWB, 1 SAP fail</strong></p>
                </div>
                <p className="text-green-600 text-[10px] mt-2">
                  Reply DETAILS for breakdown · TKM Platform
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Alert config summary */}
      <div className="card p-5">
        <h3 className="text-sm font-bold text-navy-600 mb-4">Alert Configuration</h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {[
            {
              trigger: 'EWB missing > 4 hours',
              channel: 'Email → Billing Team',
              freq: 'Immediately',
              color: 'border-red-200 bg-red-50',
            },
            {
              trigger: 'SAP interface failure',
              channel: 'Email + SMS → Dispatch Head',
              freq: 'Every hour while active',
              color: 'border-amber-200 bg-amber-50',
            },
            {
              trigger: 'Daily 07:00 AM flash',
              channel: 'SMS → Management (5 contacts)',
              freq: 'Daily, 07:00 IST',
              color: 'border-blue-200 bg-blue-50',
            },
          ].map((alert, i) => (
            <div key={i} className={`border rounded-xl p-4 ${alert.color}`}>
              <div className="text-xs font-bold text-slate-700 mb-2">Trigger</div>
              <div className="text-sm text-slate-700 mb-3">{alert.trigger}</div>
              <div className="text-xs text-slate-500 flex items-center gap-1">
                <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                    d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                </svg>
                {alert.channel}
              </div>
              <div className="text-xs text-slate-500 flex items-center gap-1 mt-1">
                <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                    d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                {alert.freq}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
