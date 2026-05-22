import { useState } from 'react';
import * as XLSX from 'xlsx';

// ── SheetJS helpers ───────────────────────────────────────────────────────────
function makeWs(headers, rows, colWidths) {
  const ws = XLSX.utils.aoa_to_sheet([headers, ...rows]);
  if (colWidths) ws['!cols'] = colWidths.map(w => ({ wch: w }));
  return ws;
}

function dl(wb, filename) {
  XLSX.writeFile(wb, filename);
}

// ── 1. HSN Drill-Down ─────────────────────────────────────────────────────────
function generateHSNExcel(hsnCode) {
  const DEALERS = [
    { name: 'Virat Toyota',     state: 'Karnataka',      plant: 'Bidadi, Karnataka' },
    { name: 'Nandi Toyota',     state: 'Tamil Nadu',     plant: 'Bidadi, Karnataka' },
    { name: 'Palace Toyota',    state: 'Andhra Pradesh', plant: 'Bidadi, Karnataka' },
    { name: 'Howrah Toyota',    state: 'West Bengal',    plant: 'Bidadi, Karnataka' },
    { name: 'Chowgule Toyota',  state: 'Maharashtra',    plant: 'Bidadi, Karnataka' },
  ];
  const MODELS = [
    { name: 'Innova Crysta', variant: 'GX MT Diesel',  prefix: 'MA3EXFB1S00', taxable: 1864000 },
    { name: 'Fortuner',      variant: '2.8 4WD AT',    prefix: 'MA3FJEB1S00', taxable: 3220000 },
  ];
  const headers = [
    'Chassis No','Invoice No','Invoice Date','Dealer Name','State','Plant',
    'Model','Variant','HSN Code',
    'Taxable Value (Rs)','CGST (Rs)','SGST (Rs)','IGST (Rs)','Cess (Rs)','Total Tax (Rs)',
    'IRN Status','EWB Status',
  ];
  const rows = [];
  for (let i = 1; i <= 25; i++) {
    const d    = DEALERS[(i - 1) % DEALERS.length];
    const m    = MODELS[i % 2];
    const tv   = m.taxable;
    const intra = d.state === 'Karnataka';
    const cgst  = intra ? Math.round(tv * 0.14) : null;
    const sgst  = intra ? Math.round(tv * 0.14) : null;
    const igst  = intra ? null : Math.round(tv * 0.28);
    const cess  = Math.round(tv * 0.03);
    const total = (cgst || 0) + (sgst || 0) + (igst || 0) + cess;
    const day   = String(1 + ((i * 7) % 28)).padStart(2, '0');
    rows.push([
      `${m.prefix}${String(1000 + i).padStart(6, '0')}`,
      `TKM/2526/INV/${String(700000 + i).padStart(7, '0')}`,
      `${day}-05-2026`,
      d.name, d.state, d.plant, m.name, m.variant, hsnCode,
      tv, cgst, sgst, igst, cess, total,
      'Active',
      i % 10 === 0 ? 'Missing' : 'Active',
    ]);
  }
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, makeWs(headers, rows,
    [22,24,14,20,16,22,14,18,12,18,14,14,14,12,14,10,10]
  ), 'HSN Drill-Down');
  dl(wb, `HSN_${hsnCode}_Apr2024_May2026.xlsx`);
}

// ── 2. Price Validation ───────────────────────────────────────────────────────
function generatePriceValidationExcel() {
  const DEALERS = [
    { code: 'VT-KA-001', name: 'Virat Toyota',    state: 'Karnataka',      region: 'R01' },
    { code: 'NT-TN-002', name: 'Nandi Toyota',    state: 'Tamil Nadu',     region: 'R01' },
    { code: 'PT-AP-003', name: 'Palace Toyota',   state: 'Andhra Pradesh', region: 'R03' },
    { code: 'HT-WB-004', name: 'Howrah Toyota',   state: 'West Bengal',    region: 'R02' },
    { code: 'CT-MH-005', name: 'Chowgule Toyota', state: 'Maharashtra',    region: 'R02' },
  ];
  const MODELS = [
    { name: 'Fortuner',      variant: '2.8 4WD AT',    price: 3780000 },
    { name: 'Innova Crysta', variant: 'GX MT Diesel',  price: 2195000 },
    { name: 'Camry',         variant: 'Hybrid E-CVT',  price: 4195000 },
  ];
  const MISMATCH_ROWS = new Set([3, 7, 11, 15, 18]);
  const DIFFS = [3200, 5800, 4100, 7400, 6200];
  let diffIdx = 0;

  const headers = [
    'FR Number','FR Date','Dealer Code','Dealer Name','State','Region',
    'Model','Variant','FR Price (Rs)','Price Master Price (Rs)','Difference (Rs)',
    'Validation Status','Action Required',
  ];
  const rows = [];
  for (let i = 1; i <= 20; i++) {
    const d    = DEALERS[(i - 1) % DEALERS.length];
    const m    = MODELS[(i - 1) % MODELS.length];
    const day  = String(1 + ((i * 3) % 28)).padStart(2, '0');
    const mis  = MISMATCH_ROWS.has(i);
    const diff = mis ? DIFFS[diffIdx++] : 0;
    rows.push([
      `FR2026050${String(i).padStart(3, '0')}`,
      `${day}-05-2026`,
      d.code, d.name, d.state, d.region,
      m.name, m.variant,
      m.price + diff,
      m.price,
      diff,
      mis ? 'Mismatch' : 'Matched',
      mis ? 'Billing Blocked — Review Required' : 'None',
    ]);
  }
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, makeWs(headers, rows,
    [16,12,14,22,16,8,14,18,18,18,14,14,32]
  ), 'Price Validation');
  dl(wb, 'Price_Validation_Report_May2026.xlsx');
}

// ── 3. Tax Payable Summary ────────────────────────────────────────────────────
function generateTaxPayableExcel() {
  const STATE_DATA = [
    ['Karnataka',       45.20, 45.20, 12.80,  8.40],
    ['Maharashtra',     38.60, 38.60,  9.20,  7.10],
    ['Tamil Nadu',      32.40, 32.40,  8.60,  5.90],
    ['Delhi',           24.80, 24.80, 18.40,  4.50],
    ['West Bengal',     18.60, 18.60,  6.40,  3.40],
    ['Andhra Pradesh',  14.20, 14.20,  5.60,  2.60],
    ['Telangana',       12.80, 12.80,  4.80,  2.30],
    ['Gujarat',         10.40, 10.40,  6.20,  1.90],
    ['Rajasthan',        9.60,  9.60,  5.40,  1.70],
    ['Uttar Pradesh',   11.20, 11.20,  7.60,  2.00],
    ['Haryana',          8.40,  8.40,  4.20,  1.50],
    ['Assam',            4.20,  4.20,  2.80,  0.70],
    ['Punjab',           6.80,  6.80,  3.60,  1.20],
  ];
  const sh1Headers = ['State','CGST (Cr)','SGST (Cr)','IGST (Cr)','Cess (Cr)','Total Tax (Cr)'];
  const sh1Rows = STATE_DATA.map(([state, cgst, sgst, igst, cess]) =>
    [state, cgst, sgst, igst, cess, +(cgst + sgst + igst + cess).toFixed(2)]
  );
  const totals = sh1Headers.slice(1).map((_, ci) =>
    +sh1Rows.reduce((s, r) => s + r[ci + 1], 0).toFixed(2)
  );
  sh1Rows.push(['TOTAL', ...totals]);

  const sh2Headers = ['Category','Vehicles','Taxable Value (Cr)','GST (Cr)','Cess (Cr)'];
  const sh2Rows = [
    ['CBU Dealer Sale',    1847, 415.20, 116.26, 38.40],
    ['CBU Government',      84,  16.80,   4.70,  0.00],
    ['Service Parts',       '-',  28.60,   8.01,  0.00],
    ['Scrap',               '-',   1.20,   0.22,  0.00],
    ['POI',                 '-',   6.80,   1.90,  0.00],
    ['Asset Sale',          '-',   3.40,   0.61,  0.00],
  ];

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, makeWs(sh1Headers, sh1Rows, [22,12,12,12,12,14]), 'State-wise Summary');
  XLSX.utils.book_append_sheet(wb, makeWs(sh2Headers, sh2Rows, [22,12,18,12,12]), 'Category-wise');
  dl(wb, 'Tax_Payable_Summary_May2026.xlsx');
}

// ── 4. Compliance Master ──────────────────────────────────────────────────────
function generateComplianceMasterExcel() {
  const DEALERS = [
    { name: 'Virat Toyota',    state: 'Karnataka' },
    { name: 'Nandi Toyota',    state: 'Tamil Nadu' },
    { name: 'Palace Toyota',   state: 'Andhra Pradesh' },
    { name: 'Howrah Toyota',   state: 'West Bengal' },
    { name: 'Chowgule Toyota', state: 'Maharashtra' },
  ];
  const MODELS = [
    { name: 'Innova Crysta', prefix: 'MA3EXFB1S00' },
    { name: 'Fortuner',      prefix: 'MA3FJEB1S00' },
    { name: 'Camry',         prefix: 'MA3GXAB1S00' },
  ];
  const ERROR_ROWS = { 4: 'IRN_ERROR', 9: 'EWB_MISSING', 14: 'IRN_ERROR', 20: 'HSN_WARNING', 25: 'EWB_MISSING' };
  const headers = [
    'Invoice No','Invoice Date','Dealer Name','State','Model','Chassis No',
    'IRN Status','IRN Number','EWB Status','EWB Number','EWB Valid Until',
    'QR Code','Digital Signature','HSN Check','Tax Type Check','Dispatch Status',
  ];
  const rows = [];
  for (let i = 1; i <= 30; i++) {
    const d   = DEALERS[(i - 1) % DEALERS.length];
    const m   = MODELS[(i - 1) % MODELS.length];
    const err = ERROR_ROWS[i];
    const day = String(1 + ((i * 5) % 28)).padStart(2, '0');
    const irnNum = err === 'IRN_ERROR' ? 'Failed' :
      `3124${String(20000000 + i * 7).padStart(8, '0')}${String(i).padStart(4, '0')}`;
    const ewbNum = err === 'EWB_MISSING' ? '' :
      `EWB${String(2200000000 + i * 13).padStart(12, '0')}`;
    const ewbValid = err === 'EWB_MISSING' ? '' :
      `${String(15 + (i % 5)).padStart(2, '0')}-06-2026`;
    rows.push([
      `TKM/2526/INV/${String(700100 + i).padStart(7, '0')}`,
      `${day}-05-2026`,
      d.name, d.state, m.name,
      `${m.prefix}${String(2000 + i).padStart(6, '0')}`,
      err === 'IRN_ERROR' ? 'Error' : 'Active',
      irnNum,
      err === 'EWB_MISSING' ? 'Missing' : 'Active',
      ewbNum, ewbValid,
      err === 'IRN_ERROR' ? 'Absent' : 'Present',
      err === 'IRN_ERROR' ? 'Absent' : 'Valid',
      err === 'HSN_WARNING' ? 'Warning — Rate Mismatch' : 'Valid',
      'Valid',
      err ? 'Blocked' : 'Cleared',
    ]);
  }
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, makeWs(headers, rows,
    [24,13,22,16,14,22,10,36,10,26,14,10,16,22,14,10]
  ), 'Compliance Master');
  dl(wb, 'Compliance_Master_Report_May2026.xlsx');
}

// ── 5. Line-wise Section-wise ─────────────────────────────────────────────────
function generateLinewiseExcel() {
  const headers = [
    'Plant','Production Line','Section','Model','Variant','HSN Code',
    'Vehicles Produced','Vehicles Dispatched','Vehicles In Stock',
    'Taxable Value (Cr)','GST Rate %','CGST (Cr)','SGST (Cr)','IGST (Cr)','Cess (Cr)',
    'GST Category',
  ];
  const rows = [
    ['Bidadi', 'P1', 'S1-A', 'Innova Crysta', 'GX MT Diesel',   '87033200', 312, 298, 14, 55.40,  28, 3.88, 3.88, 5.60, 1.66, 'B2B'],
    ['Bidadi', 'P1', 'S1-A', 'Innova Crysta', 'VX MT Diesel',   '87033200', 248, 241, 7,  47.82,  28, 3.35, 3.35, 4.46, 1.43, 'B2B'],
    ['Bidadi', 'P1', 'S1-B', 'Innova Crysta', 'ZX AT Diesel',   '87033200', 186, 179, 7,  40.14,  28, 2.81, 2.81, 3.75, 1.20, 'B2B'],
    ['Bidadi', 'P1', 'S1-B', 'Innova Crysta', 'GX MT Petrol',   '87032300', 124, 120, 4,  20.86,  28, 1.46, 1.46, 2.10, 0.63, 'B2B'],
    ['Bidadi', 'P1', 'S1-C', 'Innova Crysta', 'VX AT Diesel',   '87033200', 98,  94,  4,  21.76,  28, 1.52, 1.52, 2.08, 0.65, 'B2B'],
    ['Bidadi', 'P1', 'S1-C', 'Innova Crysta', 'HyCross HEV',    '87032300', 76,  72,  4,  16.72,  28, 1.17, 1.17, 1.68, 0.50, 'B2B'],
    ['Bidadi', 'P2', 'S2-A', 'Fortuner',      '2.8 4WD AT',     '87033200', 284, 271, 13, 87.40,  28, 6.12, 6.12, 8.22, 2.62, 'B2B'],
    ['Bidadi', 'P2', 'S2-A', 'Fortuner',      '2.7 4WD MT',     '87032300', 196, 188, 8,  55.44,  28, 3.88, 3.88, 5.32, 1.66, 'B2B'],
    ['Bidadi', 'P2', 'S2-B', 'Fortuner',      'Legender 2.8',   '87033200', 148, 142, 6,  64.16,  28, 4.49, 4.49, 6.00, 1.92, 'B2B'],
    ['Bidadi', 'P2', 'S2-B', 'Fortuner',      'GR Sport 2.8',   '87033200', 112, 108, 4,  56.00,  28, 3.92, 3.92, 5.38, 1.68, 'B2B'],
    ['Bidadi', 'P2', 'S2-C', 'Fortuner',      '2.8 RWD AT',     '87033200', 88,  84,  4,  27.28,  28, 1.91, 1.91, 2.62, 0.82, 'B2B'],
    ['Bidadi', 'P2', 'S2-C', 'Fortuner',      '2.8 Diesel 6AT', '87033200', 64,  61,  3,  22.40,  28, 1.57, 1.57, 2.15, 0.67, 'B2B'],
    ['Luxury', 'LP', 'LP-A', 'Camry',         'Hybrid E-CVT',   '87032300', 184, 177, 7,  73.16,  28, 5.12, 5.12, 7.02, 2.19, 'B2B'],
    ['Luxury', 'LP', 'LP-A', 'Camry',         'Hybrid Premium', '87032300', 96,  92,  4,  41.76,  28, 2.92, 2.92, 3.86, 1.25, 'B2B'],
    ['Luxury', 'LP', 'LP-B', 'Camry',         'Hybrid Touring', '87032300', 48,  46,  2,  22.08,  28, 1.55, 1.55, 2.12, 0.66, 'B2B'],
    ['Luxury', 'LP', 'LP-C', 'Lexus',         'ES 300h',        '87032300', 62,  59,  3,  46.50,  28, 3.26, 3.26, 4.46, 1.40, 'B2B'],
    ['Luxury', 'LP', 'LP-C', 'Lexus',         'NX 350h',        '87032300', 38,  36,  2,  34.20,  28, 2.39, 2.39, 3.28, 1.03, 'B2B'],
    ['Luxury', 'LP', 'LP-C', 'Lexus',         'LX 600',         '87032300', 14,  13,  1,  17.50,  28, 1.23, 1.23, 1.68, 0.53, 'B2B'],
  ];
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, makeWs(headers, rows,
    [10,14,10,14,18,12,16,18,16,18,10,12,12,12,12,12]
  ), 'Line-wise Section-wise');
  dl(wb, 'Linewise_Sectionwise_Report_May2026.xlsx');
}

// ── 6. GST Authority Format ───────────────────────────────────────────────────
function generateGSTAuthExcel() {
  const B2B_HEADERS = [
    'GSTIN of Recipient','Receiver Name','Invoice Number','Invoice Date','Invoice Value (Rs)',
    'Place of Supply','Reverse Charge','Invoice Type','Rate (%)','Taxable Value (Rs)',
    'IGST (Rs)','CGST (Rs)','SGST (Rs)','Cess (Rs)',
  ];
  const RECIPIENTS = [
    { gstin: '29AADCV5678G1Z2', name: 'Virat Toyota',    pos: '29-Karnataka' },
    { gstin: '33AAGIJ7890J1Z8', name: 'Nandi Toyota',    pos: '33-Tamil Nadu' },
    { gstin: '29AAACT2727Q1ZW', name: 'Palace Toyota',   pos: '28-Andhra Pradesh' },
    { gstin: '19AAFGH3456I1Z6', name: 'Howrah Toyota',   pos: '19-West Bengal' },
    { gstin: '27AAEFW9012H1Z4', name: 'Chowgule Toyota', pos: '27-Maharashtra' },
  ];
  const b2bRows = [];
  for (let i = 1; i <= 15; i++) {
    const r   = RECIPIENTS[(i - 1) % RECIPIENTS.length];
    const tv  = 1864000 + (i % 3) * 1356000;
    const intra = r.pos.startsWith('29');
    const igst = intra ? null : Math.round(tv * 0.28);
    const cgst = intra ? Math.round(tv * 0.14) : null;
    const sgst = intra ? Math.round(tv * 0.14) : null;
    const cess = Math.round(tv * 0.03);
    const iv   = tv + (igst || 0) + (cgst || 0) + (sgst || 0) + cess;
    const day  = String(1 + ((i * 6) % 28)).padStart(2, '0');
    b2bRows.push([
      r.gstin, r.name,
      `TKM/2526/INV/${String(700200 + i).padStart(7, '0')}`,
      `${day}-05-2026`,
      iv, r.pos, 'N', 'Regular', 28, tv,
      igst, cgst, sgst, cess,
    ]);
  }

  const EXP_HEADERS = [
    'Export Type','Invoice Number','Invoice Date','Invoice Value (Rs)',
    'Port Code','Shipping Bill No','Shipping Bill Date','Taxable Value (Rs)','IGST (Rs)',
  ];
  const expRows = [
    ['WPAY', 'TKM/2526/EXP/001', '03-05-2026', 4820000, 'INBLR4', 'SB1234567', '04-05-2026', 4200000, 1176000],
    ['WPAY', 'TKM/2526/EXP/002', '08-05-2026', 6240000, 'INMAA1', 'SB1234572', '09-05-2026', 5400000, 1512000],
    ['WPAY', 'TKM/2526/EXP/003', '15-05-2026', 5640000, 'INBLR4', 'SB1234601', '16-05-2026', 4900000, 1372000],
    ['WOPAY','TKM/2526/EXP/004', '19-05-2026', 7820000, 'INMUN1', 'SB1234622', '20-05-2026', 6800000, 0       ],
    ['WPAY', 'TKM/2526/EXP/005', '24-05-2026', 4120000, 'INBLR4', 'SB1234648', '25-05-2026', 3580000, 1002400 ],
  ];

  const HSN_HEADERS = [
    'HSN Code','Description','UQC','Total Quantity','Total Value (Rs)',
    'Taxable Value (Rs)','IGST (Rs)','CGST (Rs)','SGST (Rs)','Cess (Rs)',
  ];
  const hsnRows = [
    ['87033200','Diesel vehicles above 1500cc',  'NOS', 847, 2814200000, 2250000000, 315000000, 157500000, 157500000, 67500000],
    ['87032300','Petrol vehicles above 1500cc',  'NOS', 362, 1126820000,  898200000,  125748000,  62874000,  62874000, 26946000],
    ['87032200','Petrol vehicles 1000-1500cc',   'NOS',  84,  168000000,  134200000,   18788000,   9394000,   9394000,  4026000],
    ['87089900','Vehicle parts and accessories', 'NOS',   0,   28600000,   24200000,    3388000,   1694000,   1694000,       0],
    ['87060010','Vehicle chassis with engine',   'NOS',  12,   86400000,   68900000,    9646000,   4823000,   4823000,       0],
    ['84099900','Engine parts',                  'NOS',   0,    4800000,    4100000,      574000,    287000,    287000,       0],
  ];

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, makeWs(B2B_HEADERS, b2bRows,
    [22,22,24,13,16,18,10,12,8,16,14,14,14,12]), 'B2B Invoices');
  XLSX.utils.book_append_sheet(wb, makeWs(EXP_HEADERS, expRows,
    [8,24,13,16,10,14,14,16,14]), 'Exports');
  XLSX.utils.book_append_sheet(wb, makeWs(HSN_HEADERS, hsnRows,
    [12,30,6,14,18,16,14,14,14,12]), 'HSN Summary');
  dl(wb, 'GSTR1_Authority_Format_May2026.xlsx');
}

// ── Report config ─────────────────────────────────────────────────────────────
const REPORT_GENERATORS = {
  price:      generatePriceValidationExcel,
  tax:        generateTaxPayableExcel,
  compliance: generateComplianceMasterExcel,
  linewise:   generateLinewiseExcel,
  gstauth:    generateGSTAuthExcel,
};

const REPORTS = [
  {
    id: 'hsn',
    title: 'HSN Drill-Down Export',
    description: 'Line-wise HSN analysis with vehicle count, taxable value, and tax amount. Filter by HSN code and date range.',
    icon: (
      <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M7 20l4-16m2 16l4-16M6 9h14M4 15h14" />
      </svg>
    ),
    color: 'bg-navy-600',
    featured: true,
  },
  {
    id: 'price',
    title: 'Price Validation Report',
    description: 'Invoice price vs SAP master price comparison. Flags mismatches across all dealers and states.',
    icon: (
      <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M9 14l6-6m-5.5.5h.01m4.99 5h.01M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16l3.5-2 3.5 2 3.5-2 3.5 2z" />
      </svg>
    ),
    color: 'bg-teal-600',
    featured: false,
  },
  {
    id: 'tax',
    title: 'Tax Payable Summary',
    description: 'Consolidated CGST, SGST, IGST and Cess payable — all states, all categories, May 2026.',
    icon: (
      <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M9 7h6m0 10v-3m-3 3h.01M9 17h.01M9 14h.01M12 14h.01M15 11h.01M12 11h.01M9 11h.01M7 21h10a2 2 0 002-2V5a2 2 0 00-2-2H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
      </svg>
    ),
    color: 'bg-violet-600',
    featured: false,
  },
  {
    id: 'compliance',
    title: 'Compliance Master Report',
    description: 'Full E-Invoice, EWB, IRN status for all invoices. Downloadable for GST authority review.',
    icon: (
      <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
      </svg>
    ),
    color: 'bg-slate-700',
    featured: false,
  },
  {
    id: 'linewise',
    title: 'Line-wise Section-wise Report',
    description: 'Detailed plant and production line breakdown — B2B volumes, taxable value, and GST by line and section.',
    icon: (
      <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M4 6h16M4 10h16M4 14h8M4 18h8" />
      </svg>
    ),
    color: 'bg-blue-700',
    featured: false,
  },
  {
    id: 'gstauth',
    title: 'GST Authority Format Report',
    description: 'GSTN-prescribed Excel format for GSTR-1 filing. Ready to upload to the GST portal directly.',
    icon: (
      <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
      </svg>
    ),
    color: 'bg-emerald-700',
    featured: false,
  },
];

// ── Toast ─────────────────────────────────────────────────────────────────────
function Toast({ message, onClose }) {
  return (
    <div className="fixed bottom-6 right-6 z-50 bg-green-600 text-white px-5 py-3 rounded-xl shadow-xl flex items-center gap-3 text-sm font-medium max-w-sm">
      <svg className="w-5 h-5 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
      </svg>
      <span>{message}</span>
      <button onClick={onClose} className="ml-2 text-white/70 hover:text-white text-lg leading-none">×</button>
    </div>
  );
}

// ── DownloadButton ────────────────────────────────────────────────────────────
function DownloadButton({ label, onGenerate, className = 'btn-primary' }) {
  const [loading, setLoading] = useState(false);
  const handle = () => {
    if (loading) return;
    setLoading(true);
    setTimeout(() => {
      try { onGenerate(); } catch (e) { console.error(e); }
      setLoading(false);
    }, 800);
  };
  return (
    <button onClick={handle} disabled={loading} className={`${className} flex items-center justify-center gap-2 disabled:opacity-70`}>
      {loading ? (
        <>
          <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
          </svg>
          Generating…
        </>
      ) : (
        <>
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
          </svg>
          {label}
        </>
      )}
    </button>
  );
}

// ── HSN Card ──────────────────────────────────────────────────────────────────
function HSNCard() {
  const [hsnCode, setHsnCode] = useState('87032319');
  const [fromDate, setFromDate] = useState('2024-04-01');
  const [toDate, setToDate]     = useState('2026-05-19');
  return (
    <div className="card overflow-hidden col-span-1 lg:col-span-2 row-span-1">
      <div className="bg-navy-600 p-5 text-white">
        <div className="flex items-center gap-3 mb-3">
          <div className="w-11 h-11 bg-white/15 rounded-xl flex items-center justify-center">
            <svg className="w-6 h-6 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M7 20l4-16m2 16l4-16M6 9h14M4 15h14" />
            </svg>
          </div>
          <div>
            <div className="text-xs text-white/60 font-medium uppercase tracking-wide">Featured</div>
            <h3 className="font-bold text-base">HSN Drill-Down Export</h3>
          </div>
        </div>
        <p className="text-sm text-white/75">Generate line-wise HSN analysis with vehicle count, taxable value, and tax amount for any HSN code and date range.</p>
      </div>
      <div className="p-5 space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1.5">HSN Code</label>
            <input type="text" value={hsnCode} onChange={e => setHsnCode(e.target.value)}
              placeholder="e.g. 87032319"
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-navy-600/30 focus:border-navy-600 font-mono" />
          </div>
          <div className="col-span-2 grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">From Date</label>
              <input type="date" value={fromDate} onChange={e => setFromDate(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-navy-600/30 focus:border-navy-600" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">To Date</label>
              <input type="date" value={toDate} onChange={e => setToDate(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-navy-600/30 focus:border-navy-600" />
            </div>
          </div>
        </div>
        <div className="bg-slate-50 border border-slate-200 rounded-lg p-3 text-xs text-slate-600">
          <div className="font-semibold text-slate-700 mb-1">Preview for HSN {hsnCode}:</div>
          <div className="grid grid-cols-3 gap-2">
            <div>Vehicles: <span className="font-bold text-navy-600">847</span></div>
            <div>Taxable: <span className="font-bold text-teal-600">₹91.4 Cr</span></div>
            <div>Tax: <span className="font-bold text-amber-600">₹25.6 Cr</span></div>
          </div>
        </div>
        <DownloadButton label="Download HSN Excel" onGenerate={() => generateHSNExcel(hsnCode)} className="w-full btn-secondary py-2.5" />
      </div>
    </div>
  );
}

// ── Report Card ───────────────────────────────────────────────────────────────
function ReportCard({ report }) {
  const gen = REPORT_GENERATORS[report.id];
  return (
    <div className="card p-5 flex flex-col gap-4 hover:shadow-md transition-shadow">
      <div className="flex items-start gap-3">
        <div className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 text-white ${report.color}`}>
          {report.icon}
        </div>
        <div className="min-w-0">
          <h3 className="font-semibold text-navy-600 text-sm leading-tight">{report.title}</h3>
          <p className="text-xs text-slate-500 mt-1.5 leading-relaxed">{report.description}</p>
        </div>
      </div>
      <div className="flex gap-3 text-xs">
        <span className="bg-slate-100 text-slate-600 px-2 py-1 rounded-lg font-medium">May 2026</span>
        <span className="bg-slate-100 text-slate-600 px-2 py-1 rounded-lg font-medium">All States</span>
        <span className="bg-slate-100 text-slate-600 px-2 py-1 rounded-lg font-medium">Excel</span>
      </div>
      <DownloadButton label="Download Excel" onGenerate={gen} className="btn-primary mt-auto" />
    </div>
  );
}

// ── Main ──────────────────────────────────────────────────────────────────────
export default function Reports() {
  const [toast, setToast] = useState(null);
  const nonFeatured = REPORTS.filter(r => !r.featured);
  return (
    <div className="p-6 space-y-5">
      {toast && <Toast message={toast} onClose={() => setToast(null)} />}
      <div>
        <h2 className="text-sm font-bold text-navy-600">Reports & Exports</h2>
        <p className="text-xs text-slate-400 mt-0.5">Download compliance, tax, and operational reports in Excel format</p>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <HSNCard />
        {nonFeatured.map(report => (
          <ReportCard key={report.id} report={report} />
        ))}
      </div>
    </div>
  );
}
