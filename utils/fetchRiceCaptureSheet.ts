export type ReportType = 'TARGET' | 'ACCOMPLISHMENT';
export type MFOType = 'PSS' | 'ESETS' | 'RND' | 'AMEFSS' | 'INS' | 'FPMA';

export interface CaptureSheetRow {
  banner: string;
  mfoSubprogram: string;
  province: string;
  municipality: string;
  activity: string;
  reportType: ReportType;
  unit: string;
  quantity: number;
  male: number;
  female: number;
  total: number;
  group: number;
  amount: number;
  month: string;
  quarter: string;
  semester: string;
  provinceHelp: string;
  mfo: MFOType;
}

export interface RiceCaptureSheetResult {
  rows: CaptureSheetRow[];
  fetchedAt: string;
  totalRows: number;
  isLive: boolean;
  sourceUrl: string;
}

export const RICE_CAPTURE_SHEET_URL =
  'https://docs.google.com/spreadsheets/d/1jsCdsDQ2pv_boCdBbt7ORPyQIPL2rK3T8YMmnZT6gDs/export?format=csv&gid=714829341';

const VALID_MFOS = new Set<MFOType>(['PSS', 'ESETS', 'RND', 'AMEFSS', 'INS', 'FPMA']);

function parseNum(val: string | undefined): number {
  if (!val) return 0;
  const cleaned = val.replace(/,/g, '').replace(/[^\d.-]/g, '').trim();
  if (!cleaned) return 0;
  const num = Number(cleaned);
  return Number.isFinite(num) ? num : 0;
}

function parseCSV(csvText: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < csvText.length; i++) {
    const ch = csvText[i];
    const next = csvText[i + 1];

    if (ch === '"') {
      if (inQuotes && next === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      row.push(current.trim());
      current = '';
    } else if ((ch === '\n' || ch === '\r') && !inQuotes) {
      if (ch === '\r' && next === '\n') i++;
      row.push(current.trim());
      if (row.some((cell) => cell !== '')) {
        rows.push(row);
      }
      row = [];
      current = '';
    } else {
      current += ch;
    }
  }

  if (current !== '' || row.length > 0) {
    row.push(current.trim());
    if (row.some((cell) => cell !== '')) {
      rows.push(row);
    }
  }

  return rows;
}

function normalizeMfo(rawMfo: string, mfoSubprogram: string): MFOType {
  const upper = rawMfo.trim().toUpperCase() as MFOType;
  if (VALID_MFOS.has(upper)) return upper;

  const sub = mfoSubprogram.trim().toUpperCase();
  for (const candidate of VALID_MFOS) {
    if (sub.startsWith(candidate)) return candidate;
  }
  return 'PSS';
}

export async function fetchRiceCaptureSheet(): Promise<RiceCaptureSheetResult> {
  const cacheBusterUrl = `${RICE_CAPTURE_SHEET_URL}&_cb=${Date.now()}`;
  const response = await fetch(cacheBusterUrl, {
    cache: 'no-store',
    headers: {
      'Cache-Control': 'no-cache, no-store, must-revalidate',
      Pragma: 'no-cache',
    },
  });

  if (!response.ok) {
    throw new Error(`Google Sheet fetch failed with status ${response.status}`);
  }

  const csvText = await response.text();
  const parsed = parseCSV(csvText);
  if (parsed.length < 2) {
    return {
      rows: [],
      fetchedAt: new Date().toISOString(),
      totalRows: 0,
      isLive: true,
      sourceUrl: RICE_CAPTURE_SHEET_URL,
    };
  }

  // Locate header row dynamically or default to row 0
  const headerIdx = parsed.findIndex(
    (r) => r[0]?.toUpperCase() === 'BANNER' && r[5]?.toUpperCase() === 'REPORT TYPE'
  );
  const dataStart = headerIdx >= 0 ? headerIdx + 1 : 1;

  const rows: CaptureSheetRow[] = [];

  for (let i = dataStart; i < parsed.length; i++) {
    const cols = parsed[i];
    const reportTypeRaw = (cols[5] || '').trim().toUpperCase();
    if (reportTypeRaw !== 'TARGET' && reportTypeRaw !== 'ACCOMPLISHMENT') {
      continue;
    }

    const provinceHelpRaw = (cols[16] || '').trim().toUpperCase();
    const provinceHelp =
      provinceHelpRaw && provinceHelpRaw !== '#N/A' ? provinceHelpRaw : 'REGION_WIDE';

    const mfoSubprogram = cols[1] || '';
    const mfo = normalizeMfo(cols[17] || '', mfoSubprogram);

    rows.push({
      banner: cols[0] || 'RICE_PROGRAM',
      mfoSubprogram,
      province: cols[2] || 'Region Wide',
      municipality: cols[3] || 'REGION_WIDE',
      activity: cols[4] || '',
      reportType: reportTypeRaw as ReportType,
      unit: cols[6] || '',
      quantity: parseNum(cols[7]),
      male: parseNum(cols[8]),
      female: parseNum(cols[9]),
      total: parseNum(cols[10]),
      group: parseNum(cols[11]),
      amount: parseNum(cols[12]),
      month: cols[13] || '',
      quarter: cols[14] || '',
      semester: cols[15] || '',
      provinceHelp,
      mfo,
    });
  }

  return {
    rows,
    fetchedAt: new Date().toISOString(),
    totalRows: rows.length,
    isLive: true,
    sourceUrl: RICE_CAPTURE_SHEET_URL,
  };
}
