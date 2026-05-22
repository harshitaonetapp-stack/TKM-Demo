// ─────────────────────────────────────────────────────────────────────────────
// TKM Unified Sales, Dispatch & GST Compliance Platform — Mock Data
// All data is hardcoded and representative of TKM's real operations context
// ─────────────────────────────────────────────────────────────────────────────

// ── KPI Cards ────────────────────────────────────────────────────────────────
export const kpiData = {
  totalProduction: 2847,
  totalSales: 2634,
  totalExport: 142,
  closingStock: 1205,
};

// ── MTDP vs Actual (5 months, May is current month — KA 15% behind plan) ────
export const mtdpData = [
  { month: 'Jan 26', plan: 520, actual: 534, karPlan: 98, karActual: 102 },
  { month: 'Feb 26', plan: 480, actual: 462, karPlan: 95, karActual: 88 },
  { month: 'Mar 26', plan: 550, actual: 571, karPlan: 112, karActual: 118 },
  { month: 'Apr 26', plan: 510, actual: 498, karPlan: 104, karActual: 99 },
  { month: 'May 26', plan: 560, actual: 474, karPlan: 108, karActual: 92 },
];

// ── State-wise Stock ─────────────────────────────────────────────────────────
export const stateStockData = [
  { state: 'Karnataka',   code: 'KA', stock: 245, turnover: 42.3, tax: 6.8,  invoices: 312 },
  { state: 'Maharashtra', code: 'MH', stock: 198, turnover: 34.1, tax: 5.5,  invoices: 256 },
  { state: 'West Bengal', code: 'WB', stock: 156, turnover: 26.8, tax: 4.3,  invoices: 198 },
  { state: 'Tamil Nadu',  code: 'TN', stock: 187, turnover: 32.2, tax: 5.2,  invoices: 241 },
  { state: 'Delhi',       code: 'DL', stock: 134, turnover: 23.7, tax: 3.8,  invoices: 175 },
  { state: 'Haryana',     code: 'HR', stock: 89,  turnover: 15.4, tax: 2.5,  invoices: 112 },
  { state: 'Assam',       code: 'AS', stock: 67,  turnover: 11.5, tax: 1.9,  invoices: 87  },
  { state: 'Rajasthan',   code: 'RJ', stock: 78,  turnover: 13.4, tax: 2.2,  invoices: 98  },
  { state: 'Gujarat',     code: 'GJ', stock: 92,  turnover: 15.9, tax: 2.6,  invoices: 118 },
  { state: 'UP',          code: 'UP', stock: 112, turnover: 19.3, tax: 3.1,  invoices: 143 },
  { state: 'AP',          code: 'AP', stock: 95,  turnover: 16.4, tax: 2.6,  invoices: 122 },
  { state: 'Telangana',   code: 'TG', stock: 108, turnover: 18.6, tax: 3.0,  invoices: 138 },
  { state: 'Punjab',      code: 'PB', stock: 74,  turnover: 12.8, tax: 2.0,  invoices: 94  },
];

// ── State Dealer Details (for India Map side panel) ──────────────────────────
export const stateDealerData = {
  'Karnataka': {
    gstin: '29AAACT2727Q1ZV',
    dealers: [
      { name: 'Virat Toyota',  invoices: 142, turnover: '₹24.6 Cr', taxAmount: '₹3.1 Cr',  stock: 98  },
      { name: 'Nandi Toyota',  invoices: 98,  turnover: '₹11.8 Cr', taxAmount: '₹2.1 Cr',  stock: 87  },
      { name: 'Palace Toyota', invoices: 72,  turnover: '₹5.9 Cr',  taxAmount: '₹1.6 Cr',  stock: 60  },
    ],
  },
  'Maharashtra': {
    gstin: '27AABCU9603R1ZP',
    dealers: [
      { name: 'Chowgule Toyota', invoices: 148, turnover: '₹21.4 Cr', taxAmount: '₹3.4 Cr', stock: 119 },
      { name: 'Palace Toyota',   invoices: 108, turnover: '₹12.7 Cr', taxAmount: '₹2.1 Cr', stock: 79  },
    ],
  },
  'West Bengal': {
    gstin: '19AAACD3356R1ZZ',
    dealers: [
      { name: 'Howrah Toyota', invoices: 198, turnover: '₹26.8 Cr', taxAmount: '₹4.3 Cr', stock: 156 },
    ],
  },
  'Tamil Nadu': {
    gstin: '33AAACT2727Q1ZW',
    dealers: [
      { name: 'Nandi Toyota', invoices: 132, turnover: '₹18.9 Cr', taxAmount: '₹3.0 Cr', stock: 104 },
      { name: 'Virat Toyota', invoices: 109, turnover: '₹13.3 Cr', taxAmount: '₹2.2 Cr', stock: 83  },
    ],
  },
  'Delhi': {
    gstin: '07AAACT2727Q1ZY',
    dealers: [
      { name: 'Palace Toyota', invoices: 98,  turnover: '₹13.8 Cr', taxAmount: '₹2.2 Cr', stock: 79  },
      { name: 'Virat Toyota',  invoices: 77,  turnover: '₹9.9 Cr',  taxAmount: '₹1.6 Cr', stock: 55  },
    ],
  },
  'Haryana': {
    gstin: '06AAACT2727Q1ZQ',
    dealers: [
      { name: 'Nandi Toyota', invoices: 112, turnover: '₹15.4 Cr', taxAmount: '₹2.5 Cr', stock: 89 },
    ],
  },
  'Assam': {
    gstin: '18AAACT2727Q1ZR',
    dealers: [
      { name: 'Howrah Toyota', invoices: 87, turnover: '₹11.5 Cr', taxAmount: '₹1.9 Cr', stock: 67 },
    ],
  },
  'Rajasthan': {
    gstin: '08AAACT2727Q1ZS',
    dealers: [
      { name: 'Virat Toyota', invoices: 98, turnover: '₹13.4 Cr', taxAmount: '₹2.2 Cr', stock: 78 },
    ],
  },
  'Gujarat': {
    gstin: '24AAACT2727Q1ZT',
    dealers: [
      { name: 'Chowgule Toyota', invoices: 118, turnover: '₹15.9 Cr', taxAmount: '₹2.6 Cr', stock: 92 },
    ],
  },
  'UP': {
    gstin: '09AAACT2727Q1ZU',
    dealers: [
      { name: 'Howrah Toyota', invoices: 85,  turnover: '₹11.2 Cr', taxAmount: '₹1.8 Cr', stock: 68 },
      { name: 'Nandi Toyota',  invoices: 58,  turnover: '₹8.1 Cr',  taxAmount: '₹1.3 Cr', stock: 44 },
    ],
  },
  'AP': {
    gstin: '37AAACT2727Q1ZV',
    dealers: [
      { name: 'Virat Toyota',  invoices: 72, turnover: '₹9.8 Cr',  taxAmount: '₹1.6 Cr', stock: 58 },
      { name: 'Palace Toyota', invoices: 50, turnover: '₹6.6 Cr',  taxAmount: '₹1.0 Cr', stock: 37 },
    ],
  },
  'Telangana': {
    gstin: '36AAACT2727Q1ZX',
    dealers: [
      { name: 'Nandi Toyota', invoices: 138, turnover: '₹18.6 Cr', taxAmount: '₹3.0 Cr', stock: 108 },
    ],
  },
  'Punjab': {
    gstin: '03AAACT2727Q1ZA',
    dealers: [
      { name: 'Virat Toyota', invoices: 94, turnover: '₹12.8 Cr', taxAmount: '₹2.0 Cr', stock: 74 },
    ],
  },
};

// ── 30-Day Stock Trend (dip around day 12–18, recovery after) ────────────────
export const stockTrendData = [
  { date: '19 Apr', stock: 1352 }, { date: '20 Apr', stock: 1341 },
  { date: '21 Apr', stock: 1335 }, { date: '22 Apr', stock: 1320 },
  { date: '23 Apr', stock: 1308 }, { date: '24 Apr', stock: 1295 },
  { date: '25 Apr', stock: 1280 }, { date: '26 Apr', stock: 1268 },
  { date: '27 Apr', stock: 1255 }, { date: '28 Apr', stock: 1240 },
  { date: '29 Apr', stock: 1218 }, { date: '30 Apr', stock: 1189 },
  { date: '01 May', stock: 1162 }, { date: '02 May', stock: 1138 },
  { date: '03 May', stock: 1112 }, { date: '04 May', stock: 1085 },
  { date: '05 May', stock: 1062 }, { date: '06 May', stock: 1048 },
  { date: '07 May', stock: 1072 }, { date: '08 May', stock: 1095 },
  { date: '09 May', stock: 1118 }, { date: '10 May', stock: 1142 },
  { date: '11 May', stock: 1160 }, { date: '12 May', stock: 1175 },
  { date: '13 May', stock: 1188 }, { date: '14 May', stock: 1196 },
  { date: '15 May', stock: 1200 }, { date: '16 May', stock: 1202 },
  { date: '17 May', stock: 1204 }, { date: '18 May', stock: 1205 },
];

// ── Model-wise Stock ─────────────────────────────────────────────────────────
export const modelStockData = [
  { model: 'Innova Crysta', stock: 487 },
  { model: 'Fortuner',      stock: 398 },
  { model: 'Camry',         stock: 210 },
  { model: 'Lexus',         stock: 110 },
];

// ── Plant-wise Production ────────────────────────────────────────────────────
export const plantProductionData = [
  { plant: 'Bidadi P1',     innova: 420, fortuner: 380, camry: 0,   lexus: 0  },
  { plant: 'Bidadi P2',     innova: 310, fortuner: 280, camry: 0,   lexus: 0  },
  { plant: 'Luxury Plant',  innova: 0,   fortuner: 0,   camry: 115, lexus: 95 },
];

// ── Segment-wise Sales Matrix ────────────────────────────────────────────────
export const segmentData = [
  { segment: 'SUV', count: 398, taxPct: 28, cess: '22%', models: 'Fortuner' },
  { segment: 'MUV', count: 487, taxPct: 28, cess: '15%', models: 'Innova Crysta' },
  { segment: 'Sedan', count: 210, taxPct: 28, cess: '0%', models: 'Camry' },
  { segment: 'EV / Luxury', count: 110, taxPct: 5, cess: '0%', models: 'Lexus' },
];

// ── Compliance Summary ───────────────────────────────────────────────────────
export const complianceMetrics = {
  totalInvoices: 100000,
  eInvoiceConfirmed: 98400,
  ewbPresent: 97800,
  errors: 1200,
};

// ── IRN Error Table ──────────────────────────────────────────────────────────
export const irnErrors = [
  { id: 1, chassis: 'MA3FJEB1S00123456', invoice: 'TKM/2526/INV/078431', dealer: 'Virat Toyota',    state: 'Karnataka',   error: 'IRN Generation Failed',      hoursPending: 8,  severity: 'hard' },
  { id: 2, chassis: 'MA3EXFB1S00098712', invoice: 'TKM/2526/INV/078489', dealer: 'Howrah Toyota',   state: 'West Bengal', error: 'Duplicate Invoice Number',    hoursPending: 14, severity: 'hard' },
  { id: 3, chassis: 'MA3GXAB1S00201834', invoice: 'TKM/2526/INV/078502', dealer: 'Nandi Toyota',    state: 'Tamil Nadu',  error: 'GSTIN Mismatch',             hoursPending: 6,  severity: 'hard' },
  { id: 4, chassis: 'MA3FJEB1S00189023', invoice: 'TKM/2526/INV/078515', dealer: 'Palace Toyota',   state: 'Delhi',       error: 'NIC Portal Timeout',         hoursPending: 3,  severity: 'warn' },
  { id: 5, chassis: 'MA3EXFB1S00145678', invoice: 'TKM/2526/INV/078523', dealer: 'Chowgule Toyota', state: 'Maharashtra', error: 'Invalid HSN Code',           hoursPending: 11, severity: 'hard' },
  { id: 6, chassis: 'MA3LXAB1S00034521', invoice: 'TKM/2526/INV/078538', dealer: 'Nandi Toyota',    state: 'Haryana',     error: 'IRN Generation Failed',      hoursPending: 5,  severity: 'hard' },
  { id: 7, chassis: 'MA3FJEB1S00167890', invoice: 'TKM/2526/INV/078547', dealer: 'Virat Toyota',    state: 'Rajasthan',   error: 'Tax Amount Mismatch',        hoursPending: 2,  severity: 'warn' },
  { id: 8, chassis: 'MA3EXFB1S00234567', invoice: 'TKM/2526/INV/078561', dealer: 'Howrah Toyota',   state: 'Assam',       error: 'E-Invoice API Error',        hoursPending: 9,  severity: 'hard' },
  { id: 9, chassis: 'MA3GXAB1S00312098', invoice: 'TKM/2526/INV/078574', dealer: 'Palace Toyota',   state: 'AP',          error: 'GSTIN Inactive',             hoursPending: 18, severity: 'hard' },
];

// ── EWB Missing Table ────────────────────────────────────────────────────────
export const ewbMissing = [
  { id: 1, chassis: 'MA3FJEB1S00123789', invoice: 'TKM/2526/INV/078390', dealer: 'Howrah Toyota',   state: 'West Bengal', error: 'EWB Not Generated',    hoursPending: 12, severity: 'hard' },
  { id: 2, chassis: 'MA3EXFB1S00156234', invoice: 'TKM/2526/INV/078404', dealer: 'Chowgule Toyota', state: 'Gujarat',     error: 'EWB Expired',          hoursPending: 26, severity: 'hard' },
  { id: 3, chassis: 'MA3FJEB1S00178901', invoice: 'TKM/2526/INV/078418', dealer: 'Virat Toyota',    state: 'Karnataka',   error: 'EWB Not Generated',    hoursPending: 4,  severity: 'hard' },
  { id: 4, chassis: 'MA3GXAB1S00209876', invoice: 'TKM/2526/INV/078426', dealer: 'Nandi Toyota',    state: 'Tamil Nadu',  error: 'Part-B Not Filled',    hoursPending: 7,  severity: 'warn' },
  { id: 5, chassis: 'MA3EXFB1S00267345', invoice: 'TKM/2526/INV/078445', dealer: 'Palace Toyota',   state: 'UP',          error: 'EWB Generation Error', hoursPending: 3,  severity: 'hard' },
  { id: 6, chassis: 'MA3LXAB1S00041298', invoice: 'TKM/2526/INV/078453', dealer: 'Virat Toyota',    state: 'Punjab',      error: 'EWB Not Generated',    hoursPending: 16, severity: 'hard' },
  { id: 7, chassis: 'MA3FJEB1S00198234', invoice: 'TKM/2526/INV/078467', dealer: 'Howrah Toyota',   state: 'Assam',       error: 'Distance Mismatch',    hoursPending: 8,  severity: 'warn' },
  { id: 8, chassis: 'MA3EXFB1S00312456', invoice: 'TKM/2526/INV/078479', dealer: 'Nandi Toyota',    state: 'Haryana',     error: 'EWB Cancelled',        hoursPending: 21, severity: 'hard' },
];

// ── HSN Warnings ─────────────────────────────────────────────────────────────
export const hsnWarnings = [
  { id: 1, chassis: 'MA3FJEB1S00145001', invoice: 'TKM/2526/INV/077891', dealer: 'Virat Toyota',    state: 'Karnataka',   error: 'HSN 87032319 vs 87032390',  hoursPending: 6,  severity: 'warn' },
  { id: 2, chassis: 'MA3EXFB1S00198002', invoice: 'TKM/2526/INV/077905', dealer: 'Palace Toyota',   state: 'Delhi',       error: 'HSN 87032319 vs 87039000',  hoursPending: 4,  severity: 'warn' },
  { id: 3, chassis: 'MA3GXAB1S00267003', invoice: 'TKM/2526/INV/077918', dealer: 'Nandi Toyota',    state: 'Tamil Nadu',  error: 'Invalid HSN Length (7)',     hoursPending: 9,  severity: 'hard' },
  { id: 4, chassis: 'MA3FJEB1S00312004', invoice: 'TKM/2526/INV/077931', dealer: 'Chowgule Toyota', state: 'Maharashtra', error: 'HSN 87032319 vs 87032210',  hoursPending: 2,  severity: 'warn' },
  { id: 5, chassis: 'MA3LXAB1S00034005', invoice: 'TKM/2526/INV/077944', dealer: 'Howrah Toyota',   state: 'West Bengal', error: 'HSN Description Mismatch',  hoursPending: 13, severity: 'warn' },
  { id: 6, chassis: 'MA3EXFB1S00156006', invoice: 'TKM/2526/INV/077958', dealer: 'Virat Toyota',    state: 'Rajasthan',   error: 'HSN 87032319 vs 87032390',  hoursPending: 5,  severity: 'warn' },
  { id: 7, chassis: 'MA3FJEB1S00189007', invoice: 'TKM/2526/INV/077972', dealer: 'Nandi Toyota',    state: 'Haryana',     error: 'Invalid HSN Code',          hoursPending: 11, severity: 'hard' },
  { id: 8, chassis: 'MA3GXAB1S00234008', invoice: 'TKM/2526/INV/077985', dealer: 'Palace Toyota',   state: 'Telangana',   error: 'HSN 87032319 vs 87032390',  hoursPending: 7,  severity: 'warn' },
  { id: 9, chassis: 'MA3EXFB1S00301009', invoice: 'TKM/2526/INV/077998', dealer: 'Howrah Toyota',   state: 'UP',          error: 'HSN Rate Mismatch',         hoursPending: 3,  severity: 'warn' },
];

// ── Tax Type Errors ──────────────────────────────────────────────────────────
export const taxTypeErrors = [
  { id: 1, chassis: 'MA3FJEB1S00167101', invoice: 'TKM/2526/INV/078001', dealer: 'Chowgule Toyota', state: 'Maharashtra', error: 'IGST Applied — Should be CGST+SGST', hoursPending: 6,  severity: 'hard' },
  { id: 2, chassis: 'MA3EXFB1S00234102', invoice: 'TKM/2526/INV/078014', dealer: 'Nandi Toyota',    state: 'Tamil Nadu',  error: 'CGST+SGST Applied — Should be IGST', hoursPending: 9,  severity: 'hard' },
  { id: 3, chassis: 'MA3GXAB1S00301103', invoice: 'TKM/2526/INV/078028', dealer: 'Virat Toyota',    state: 'Karnataka',   error: 'Cess Not Calculated',               hoursPending: 4,  severity: 'warn' },
  { id: 4, chassis: 'MA3FJEB1S00145104', invoice: 'TKM/2526/INV/078041', dealer: 'Howrah Toyota',   state: 'West Bengal', error: 'Wrong Tax Rate — 18% vs 28%',       hoursPending: 14, severity: 'hard' },
  { id: 5, chassis: 'MA3LXAB1S00041105', invoice: 'TKM/2526/INV/078055', dealer: 'Palace Toyota',   state: 'Delhi',       error: 'IGST Applied — Should be CGST+SGST', hoursPending: 3,  severity: 'hard' },
  { id: 6, chassis: 'MA3EXFB1S00198106', invoice: 'TKM/2526/INV/078068', dealer: 'Virat Toyota',    state: 'Gujarat',     error: 'Cess Rate Mismatch',                hoursPending: 7,  severity: 'warn' },
  { id: 7, chassis: 'MA3FJEB1S00267107', invoice: 'TKM/2526/INV/078081', dealer: 'Nandi Toyota',    state: 'Haryana',     error: 'Wrong Tax Rate — 5% vs 28%',        hoursPending: 19, severity: 'hard' },
  { id: 8, chassis: 'MA3GXAB1S00312108', invoice: 'TKM/2526/INV/078095', dealer: 'Chowgule Toyota', state: 'Rajasthan',   error: 'CGST+SGST Applied — Should be IGST', hoursPending: 5,  severity: 'hard' },
];

// ── Dispatch Clearance ───────────────────────────────────────────────────────
export const dispatchClearance = { cleared: 1387, blocked: 12, pendingReview: 23 };

// ── FR Tracker Pipeline ──────────────────────────────────────────────────────
export const frPipeline = [
  { stage: 'FR Received',     count: 100, color: '#1e3a5f' },
  { stage: 'Lot Confirmed',   count: 97,  color: '#2d5f8a' },
  { stage: 'SAP Interfaced',  count: 92,  color: '#0f7b6c' },
  { stage: 'Invoiced',        count: 88,  color: '#16a34a' },
];

// ── FR Exception List (12 stuck vehicles) ───────────────────────────────────
export const frExceptions = [
  { id: 1,  frNo: 'FR/2526/R01/004521', dealer: 'Virat Toyota',    model: 'Fortuner',      region: 'R01', stage: 'SAP Interfaced',  error: 'SAP Interface Failure',  duration: '4h 12m' },
  { id: 2,  frNo: 'FR/2526/R02/004589', dealer: 'Howrah Toyota',   model: 'Innova Crysta', region: 'R02', stage: 'Lot Confirmed',   error: 'Fund Error',             duration: '6h 45m' },
  { id: 3,  frNo: 'FR/2526/R01/004612', dealer: 'Nandi Toyota',    model: 'Fortuner',      region: 'R01', stage: 'SAP Interfaced',  error: 'Price Mismatch',         duration: '2h 30m' },
  { id: 4,  frNo: 'FR/2526/R03/004634', dealer: 'Palace Toyota',   model: 'Camry',         region: 'R03', stage: 'Invoiced',        error: 'IRN Pending',            duration: '8h 20m' },
  { id: 5,  frNo: 'FR/2526/R02/004658', dealer: 'Chowgule Toyota', model: 'Innova Crysta', region: 'R02', stage: 'Lot Confirmed',   error: 'Fund Error',             duration: '3h 55m' },
  { id: 6,  frNo: 'FR/2526/R01/004679', dealer: 'Virat Toyota',    model: 'Fortuner',      region: 'R01', stage: 'SAP Interfaced',  error: 'SAP Interface Failure',  duration: '5h 10m' },
  { id: 7,  frNo: 'FR/2526/R03/004701', dealer: 'Nandi Toyota',    model: 'Lexus',         region: 'R03', stage: 'Invoiced',        error: 'IRN Pending',            duration: '11h 5m' },
  { id: 8,  frNo: 'FR/2526/R02/004724', dealer: 'Howrah Toyota',   model: 'Innova Crysta', region: 'R02', stage: 'Lot Confirmed',   error: 'Price Mismatch',         duration: '1h 40m' },
  { id: 9,  frNo: 'FR/2526/R01/004748', dealer: 'Palace Toyota',   model: 'Fortuner',      region: 'R01', stage: 'SAP Interfaced',  error: 'SAP Interface Failure',  duration: '7h 22m' },
  { id: 10, frNo: 'FR/2526/R03/004771', dealer: 'Chowgule Toyota', model: 'Camry',         region: 'R03', stage: 'Invoiced',        error: 'IRN Pending',            duration: '9h 48m' },
  { id: 11, frNo: 'FR/2526/R02/004795', dealer: 'Virat Toyota',    model: 'Innova Crysta', region: 'R02', stage: 'Lot Confirmed',   error: 'Fund Error',             duration: '2h 15m' },
  { id: 12, frNo: 'FR/2526/R01/004812', dealer: 'Nandi Toyota',    model: 'Fortuner',      region: 'R01', stage: 'SAP Interfaced',  error: 'Price Mismatch',         duration: '14h 33m' },
];

// ── GSTR Pre-filing Checklist ────────────────────────────────────────────────
export const preFilingChecklist = [
  { id: 1, check: 'All invoices uploaded and reconciled',    status: 'pass', note: '1,00,000 invoices matched' },
  { id: 2, check: 'E-Invoice IRN matched with GSTR-1',       status: 'pass', note: '98,400 IRNs verified' },
  { id: 3, check: 'E-Way Bills linked to all invoices',      status: 'pass', note: '97,800 EWBs linked' },
  { id: 4, check: 'HSN codes validated against master list', status: 'warn', note: '3 HSN mismatches — review before filing' },
  { id: 5, check: 'Tax amounts reconciled with accounts',    status: 'pass', note: 'Total ₹32.4 Cr verified' },
  { id: 6, check: 'State-wise GSTIN verified and active',    status: 'pass', note: 'All 13 state GSTINs active' },
];

// ── State-wise Tax Payable ───────────────────────────────────────────────────
export const stateTaxPayable = [
  { state: 'Karnataka',   cgst: 1.84, sgst: 1.84, igst: 0.00, cess: 0.52, total: 4.20 },
  { state: 'Maharashtra', cgst: 0.00, sgst: 0.00, igst: 3.12, cess: 0.89, total: 4.01 },
  { state: 'West Bengal', cgst: 0.00, sgst: 0.00, igst: 2.47, cess: 0.71, total: 3.18 },
  { state: 'Tamil Nadu',  cgst: 1.52, sgst: 1.52, igst: 0.00, cess: 0.43, total: 3.47 },
  { state: 'Delhi',       cgst: 0.00, sgst: 0.00, igst: 2.18, cess: 0.62, total: 2.80 },
  { state: 'Haryana',     cgst: 0.00, sgst: 0.00, igst: 1.41, cess: 0.40, total: 1.81 },
  { state: 'Assam',       cgst: 0.00, sgst: 0.00, igst: 1.06, cess: 0.30, total: 1.36 },
  { state: 'Rajasthan',   cgst: 0.00, sgst: 0.00, igst: 1.23, cess: 0.35, total: 1.58 },
  { state: 'Gujarat',     cgst: 0.00, sgst: 0.00, igst: 1.46, cess: 0.42, total: 1.88 },
  { state: 'UP',          cgst: 0.00, sgst: 0.00, igst: 1.77, cess: 0.51, total: 2.28 },
  { state: 'AP',          cgst: 0.00, sgst: 0.00, igst: 1.51, cess: 0.43, total: 1.94 },
  { state: 'Telangana',   cgst: 0.00, sgst: 0.00, igst: 1.71, cess: 0.49, total: 2.20 },
  { state: 'Punjab',      cgst: 0.00, sgst: 0.00, igst: 1.17, cess: 0.33, total: 1.50 },
];

export const stateTaxTotal = {
  cgst: 3.36, sgst: 3.36, igst: 19.09, cess: 5.40, total: 31.21
};

// ── Category Breakdown ───────────────────────────────────────────────────────
export const categoryBreakdown = [
  { category: 'CBU (Completely Built Unit)', vehicles: 2634, taxableValue: '₹285.6 Cr', gst: '₹28.4 Cr', cess: '₹7.9 Cr' },
  { category: 'Service Parts',               vehicles: 0,    taxableValue: '₹12.3 Cr',  gst: '₹2.2 Cr',  cess: '₹0.0 Cr' },
  { category: 'Scrap',                       vehicles: 0,    taxableValue: '₹1.8 Cr',   gst: '₹0.3 Cr',  cess: '₹0.0 Cr' },
  { category: 'POI (Part of Invoice)',       vehicles: 142,  taxableValue: '₹18.4 Cr',  gst: '₹1.5 Cr',  cess: '₹0.0 Cr' },
];

// ── Notifications ────────────────────────────────────────────────────────────
export const notifications = [
  {
    id: 1,
    type: 'error',
    title: 'EWB Missing — 2 vehicles blocked',
    detail: 'Chassis MA3FJEB1S00123789 and MA3EXFB1S00156234 are dispatch-blocked. EWB not generated for >12 hours.',
    time: '35 min ago',
  },
  {
    id: 2,
    type: 'warn',
    title: 'SAP Interface Failure — 1 FR stuck',
    detail: 'FR/2526/R01/004521 (Virat Toyota, Fortuner) has been stuck at SAP Interfaced stage for 4h 12m.',
    time: '1 hr ago',
  },
  {
    id: 3,
    type: 'warn',
    title: '3 HSN Mismatches flagged for GSTR',
    detail: 'HSN code 87032319 vs 87032390 mismatch found in May filings. Review before GSTR-1 submission.',
    time: '2 hrs ago',
  },
];

// ── System Prompt for Chatbot (includes all key mock data as context) ─────────
export const chatbotSystemPrompt = `You are the TKM (Toyota Kirloskar Motor) Unified Sales, Dispatch & GST Compliance Platform assistant. Answer all questions in the context of TKM's operations. Be specific, data-driven, and professional. Use Indian numbering format (Lakh, Crore) where appropriate.

=== CURRENT PLATFORM DATA (as of 19 May 2026) ===

KPI SUMMARY (MTD):
- Total Production: 2,847 units
- Total Sales: 2,634 units
- Total Export: 142 units
- Closing Stock: 1,205 units

VEHICLE MODELS: Innova Crysta (487 in stock), Fortuner (398 in stock), Camry (210 in stock), Lexus (110 in stock)
PLANTS: Bidadi P1 (Innova+Fortuner), Bidadi P2 (Innova+Fortuner), Luxury Plant (Camry+Lexus)
DEALERS: Virat Toyota, Nandi Toyota, Palace Toyota, Howrah Toyota, Chowgule Toyota

STATE-WISE STOCK (Top 5):
- Karnataka: 245 units | Dealers: Virat Toyota (98), Nandi Toyota (87), Palace Toyota (60)
- Maharashtra: 198 units | Dealer: Chowgule Toyota (119), Palace Toyota (79)
- Tamil Nadu: 187 units | Dealers: Nandi Toyota (104), Virat Toyota (83)
- West Bengal: 156 units | Dealer: Howrah Toyota (156)
- Delhi: 134 units | Dealers: Palace Toyota (79), Virat Toyota (55)
- UP: 112 units | Dealers: Howrah Toyota (68), Nandi Toyota (44)
- Telangana: 108 units | Dealer: Nandi Toyota (108)
- Gujarat: 92 units | Dealer: Chowgule Toyota (92)
- AP: 95 units | Dealers: Virat Toyota (58), Palace Toyota (37)
- Haryana: 89 units | Dealer: Nandi Toyota (89)
- Rajasthan: 78 units | Dealer: Virat Toyota (78)
- Punjab: 74 units | Dealer: Virat Toyota (74)
- Assam: 67 units | Dealer: Howrah Toyota (67)

MTDP PERFORMANCE (May 2026):
- Overall Plan: 560 units, Actual: 474 units (84.6% achievement)
- Karnataka: Plan 108, Actual 92 — 15% BEHIND PLAN (alert raised)
- Maharashtra: Plan 91, Actual 94 — ahead of plan
- West Bengal: Plan 65, Actual 73 — Fortuner 12 units ahead

COMPLIANCE STATUS:
- Total Invoices: 1,00,000
- E-Invoice Confirmed (IRN): 98,400 (98.4%)
- E-Way Bills Present: 97,800 (97.8%)
- Errors/Blocked: 1,200 invoices

IRN ERRORS (active):
- MA3FJEB1S00123456 | TKM/2526/INV/078431 | Virat Toyota | Karnataka | IRN Generation Failed | 8h pending
- MA3EXFB1S00098712 | TKM/2526/INV/078489 | Howrah Toyota | West Bengal | Duplicate Invoice Number | 14h pending
- MA3GXAB1S00201834 | TKM/2526/INV/078502 | Nandi Toyota | Tamil Nadu | GSTIN Mismatch | 6h pending
- MA3EXFB1S00145678 | TKM/2526/INV/078523 | Chowgule Toyota | Maharashtra | Invalid HSN Code | 11h pending
- MA3GXAB1S00312098 | TKM/2526/INV/078574 | Palace Toyota | AP | GSTIN Inactive | 18h pending

EWB MISSING (active):
- MA3FJEB1S00123789 | Howrah Toyota | West Bengal | EWB Not Generated | 12h pending
- MA3EXFB1S00156234 | Chowgule Toyota | Gujarat | EWB Expired | 26h pending
- MA3FJEB1S00178901 | Virat Toyota | Karnataka | EWB Not Generated | 4h pending

DISPATCH CLEARANCE: 1,387 cleared | 12 BLOCKED | 23 pending review

FR TRACKER PIPELINE:
- FR Received: 100
- Lot Confirmed: 97 (3 not confirmed)
- SAP Interfaced: 92 (5 SAP failures)
- Invoiced: 88 (4 IRN pending)
- Stuck/Exception: 12 vehicles

ACTIVE FR EXCEPTIONS:
- FR/2526/R01/004521 | Virat Toyota | Fortuner | SAP Interface Failure | 4h 12m
- FR/2526/R02/004589 | Howrah Toyota | Innova Crysta | Fund Error | 6h 45m
- FR/2526/R03/004634 | Palace Toyota | Camry | IRN Pending | 8h 20m
- FR/2526/R01/004679 | Virat Toyota | Fortuner | SAP Interface Failure | 5h 10m
- FR/2526/R03/004701 | Nandi Toyota | Lexus | IRN Pending | 11h 5m

GST / TAX PAYABLE (May 2026):
- Total Tax Payable: ₹31.21 Cr
- CGST: ₹3.36 Cr | SGST: ₹3.36 Cr | IGST: ₹19.09 Cr | Cess: ₹5.40 Cr
- Karnataka: ₹4.20 Cr (highest, intra-state CGST+SGST)
- Maharashtra: ₹4.01 Cr (IGST)
- Tamil Nadu: ₹3.47 Cr (intra-state CGST+SGST)
- West Bengal: ₹3.18 Cr (IGST)

ALERTS:
1. EWB missing for 2 vehicles (MA3FJEB1S00123789, MA3EXFB1S00156234) — dispatch blocked
2. SAP Interface Failure — FR/2526/R01/004521 stuck for 4h+
3. 3 HSN mismatches flagged — review before GSTR-1 submission

DAILY SMS SUMMARY (sent 07:00 today):
Today sales 142 units, turnover ₹26.3 Cr, MTDP achievement 87%, Karnataka 15% behind plan, Fortuner WB ahead by 12 units.

Answer questions specifically and accurately using the above data. If asked about a specific chassis, FR number, or dealer — reference the exact data above. For items not in the data, say you'll need to query the live system. Be concise and professional.`;
