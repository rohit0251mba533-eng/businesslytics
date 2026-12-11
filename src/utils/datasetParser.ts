import Papa from 'papaparse';
import * as XLSX from 'xlsx';
import type { FileFormat, ParsedDataset } from '../types/analytics';

export interface ParseOptions {
  maxFileSizeMb: number;
  maxRowsToProcess: number;
  sheetName?: string;
  onProgress?: (pct: number, stage: string) => void;
}

function deduplicateHeaders(rawHeaders: string[]): { headers: string[]; duplicateHeaders: string[] } {
  const seen = new Map<string, number>();
  const duplicates: string[] = [];
  const cleanHeaders = rawHeaders.map((raw, idx) => {
    const base = String(raw ?? '').trim() || `Column_${idx + 1}`;
    const count = seen.get(base) ?? 0;
    seen.set(base, count + 1);
    if (count > 0) {
      if (!duplicates.includes(base)) duplicates.push(base);
      return `${base}_${count + 1}`;
    }
    return base;
  });
  return { headers: cleanHeaders, duplicateHeaders: duplicates };
}

function isRowEmpty(values: unknown[]): boolean {
  return values.every((v) => v === null || v === undefined || String(v).trim() === '');
}

function normalizeRowsFromMatrix(
  matrix: unknown[][],
  maxRowsToProcess: number
): {
  headers: string[];
  duplicateHeaders: string[];
  rows: Record<string, unknown>[];
  emptyRowsRemoved: number;
  totalRowsInFile: number;
  rowLimitReached: boolean;
} {
  if (!matrix || matrix.length === 0) {
    throw new Error('The uploaded file contains no rows or headers.');
  }

  // Find first non-empty row as header
  let headerIdx = -1;
  for (let i = 0; i < matrix.length; i++) {
    if (Array.isArray(matrix[i]) && !isRowEmpty(matrix[i])) {
      headerIdx = i;
      break;
    }
  }

  if (headerIdx === -1) {
    throw new Error('The uploaded file appears to be completely empty.');
  }

  const rawHeaderRow = matrix[headerIdx].map((cell) => String(cell ?? '').trim());
  const { headers, duplicateHeaders } = deduplicateHeaders(rawHeaderRow);

  if (headers.length === 0) {
    throw new Error('No column headers could be extracted from this file.');
  }

  const dataRows = matrix.slice(headerIdx + 1);
  let emptyRowsRemoved = 0;
  const nonEmptyRows: unknown[][] = [];

  for (const row of dataRows) {
    if (!Array.isArray(row) || isRowEmpty(row)) {
      emptyRowsRemoved++;
    } else {
      nonEmptyRows.push(row);
    }
  }

  if (nonEmptyRows.length === 0) {
    throw new Error('The file contains headers but zero non-empty data records.');
  }

  const totalRowsInFile = nonEmptyRows.length;
  const rowLimitReached = totalRowsInFile > maxRowsToProcess;
  const sliced = rowLimitReached ? nonEmptyRows.slice(0, maxRowsToProcess) : nonEmptyRows;

  const rows: Record<string, unknown>[] = sliced.map((arr) => {
    const obj: Record<string, unknown> = {};
    for (let c = 0; c < headers.length; c++) {
      const val = c < arr.length ? arr[c] : null;
      obj[headers[c]] = val === undefined ? null : val;
    }
    return obj;
  });

  return {
    headers,
    duplicateHeaders,
    rows,
    emptyRowsRemoved,
    totalRowsInFile,
    rowLimitReached,
  };
}

export async function parseDatasetFile(file: File, options: ParseOptions): Promise<ParsedDataset> {
  const { maxFileSizeMb, maxRowsToProcess, sheetName, onProgress } = options;

  if (!file) {
    throw new Error('No file was provided.');
  }

  if (file.size === 0) {
    throw new Error('The selected file is 0 bytes (empty file).');
  }

  const maxBytes = maxFileSizeMb * 1024 * 1024;
  if (file.size > maxBytes) {
    throw new Error(
      `File size (${(file.size / (1024 * 1024)).toFixed(2)} MB) exceeds the configured limit of ${maxFileSizeMb} MB. Adjust the limit in Settings if needed.`
    );
  }

  const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
  if (ext !== 'csv' && ext !== 'xlsx' && ext !== 'xls') {
    throw new Error(`Unsupported file format ".${ext || 'unknown'}". Please upload a .csv, .xlsx, or .xls file.`);
  }

  const fileFormat = ext as FileFormat;
  onProgress?.(15, 'Reading file contents');

  if (fileFormat === 'csv') {
    const text = await file.text();
    if (!text.trim()) {
      throw new Error('The CSV file contains only whitespace.');
    }

    onProgress?.(45, 'Parsing CSV structure');
    const parsed = await new Promise<Papa.ParseResult<unknown[]>>((resolve, reject) => {
      Papa.parse<unknown[]>(text, {
        header: false,
        skipEmptyLines: false,
        dynamicTyping: false,
        complete: (results) => resolve(results),
        error: (err: Error) => reject(err),
      });
    });

    if (parsed.errors && parsed.errors.length > 0 && (!parsed.data || parsed.data.length === 0)) {
      throw new Error(`CSV parsing failed: ${parsed.errors[0].message}`);
    }

    onProgress?.(75, 'Normalizing rows and headers');
    const normalized = normalizeRowsFromMatrix(parsed.data, maxRowsToProcess);
    onProgress?.(100, 'CSV ready for profiling');

    return {
      fileName: file.name,
      fileFormat,
      fileSizeBytes: file.size,
      sheetNames: ['Sheet1'],
      selectedSheet: 'Sheet1',
      rowLimitApplied: maxRowsToProcess,
      ...normalized,
    };
  }

  // Excel (.xlsx or .xls)
  onProgress?.(35, 'Reading Excel workbook');
  const buffer = await file.arrayBuffer();
  let workbook: XLSX.WorkBook;
  try {
    workbook = XLSX.read(buffer, { type: 'array', cellDates: true, raw: false });
  } catch (err) {
    throw new Error(
      `Failed to parse Excel workbook: ${err instanceof Error ? err.message : 'The file may be corrupt or password-protected.'}`
    );
  }

  if (!workbook.SheetNames || workbook.SheetNames.length === 0) {
    throw new Error('The Excel workbook contains no worksheets.');
  }

  const targetSheet = sheetName && workbook.SheetNames.includes(sheetName) ? sheetName : workbook.SheetNames[0];
  const worksheet = workbook.Sheets[targetSheet];
  if (!worksheet) {
    throw new Error(`Worksheet "${targetSheet}" could not be read.`);
  }

  onProgress?.(70, `Extracting rows from "${targetSheet}"`);
  const matrix = XLSX.utils.sheet_to_json<unknown[]>(worksheet, {
    header: 1,
    defval: null,
    blankrows: true,
  });

  const normalized = normalizeRowsFromMatrix(matrix, maxRowsToProcess);
  onProgress?.(100, 'Workbook ready for profiling');

  return {
    fileName: file.name,
    fileFormat,
    fileSizeBytes: file.size,
    sheetNames: workbook.SheetNames,
    selectedSheet: targetSheet,
    rowLimitApplied: maxRowsToProcess,
    ...normalized,
  };
}

export async function reparseExcelSheet(
  file: File,
  sheetName: string,
  options: Omit<ParseOptions, 'sheetName'>
): Promise<ParsedDataset> {
  return parseDatasetFile(file, { ...options, sheetName });
}

export const SAMPLE_REAL_ESTATE_CSV = `property_id,listing_date,neighborhood,property_type,sqft_living,lot_size_sqft,bedrooms,bathrooms,year_built,condition_rating,hoa_monthly_usd,property_tax_annual,walk_score,days_on_market,listing_price_usd,price_per_sqft,sold_within_30_days
PROP-1001,2025-01-14,Harborview,Condo,1420,0,2,2,2018,4,480,6200,88,18,685000,482.39,Yes
PROP-1002,2025-01-19,Oakridge,Single Family,2480,6800,4,3,2006,4,0,9400,62,27,945000,381.05,Yes
PROP-1003,2025-01-23,Downtown Core,Condo,980,0,1,1.5,2021,5,620,5100,96,12,560000,571.43,Yes
PROP-1004,2025-02-02,Westfield,Townhouse,1890,2200,3,2.5,2014,3,210,7100,74,41,720000,380.95,No
PROP-1005,2025-02-08,Oakridge,Single Family,3150,8900,5,3.5,1998,3,0,11800,55,54,1125000,357.14,No
PROP-1006,2025-02-11,Harborview,Penthouse,2850,0,3,3.5,2022,5,1150,15900,91,63,1890000,663.16,No
PROP-1007,2025-02-17,Eastside Heights,Single Family,1640,5100,3,2,1979,2,0,4900,68,22,535000,326.22,Yes
PROP-1008,2025-02-25,Westfield,Townhouse,1750,1950,3,2.5,2016,4,195,6850,76,19,698000,398.86,Yes
PROP-1009,2025-03-04,Downtown Core,Condo,1120,0,2,2,2019,4,540,5800,95,24,642000,573.21,Yes
PROP-1010,2025-03-09,Meadowbrook,Single Family,2180,7400,4,2.5,2001,3,75,7800,48,38,795000,364.68,No
PROP-1011,2025-03-15,Eastside Heights,Duplex,2620,5800,4,3,1988,3,0,7300,70,29,815000,311.07,Yes
PROP-1012,2025-03-21,Harborview,Condo,1340,0,2,2,2017,4,465,6050,87,,660000,492.54,Yes
PROP-1013,2025-03-27,Oakridge,Single Family,2790,7950,4,3,2011,4,0,10450,59,33,1040000,372.76,No
PROP-1014,2025-04-03,Meadowbrook,Townhouse,1590,2100,3,2,2015,4,160,5900,52,16,612000,384.91,Yes
PROP-1015,2025-04-10,Downtown Core,Condo,890,0,1,1,2020,5,510,4850,97,14,528000,593.26,Yes
PROP-1016,2025-04-16,Westfield,Single Family,2340,6200,4,2.5,1994,3,0,8100,66,47,845000,361.11,No
PROP-1017,2025-04-22,Eastside Heights,Single Family,1920,5400,3,2,1985,3,0,5950,71,21,648000,337.50,Yes
PROP-1018,2025-04-29,Harborview,Condo,1510,0,2,2,2021,5,530,6950,89,15,745000,493.38,Yes
PROP-1019,2025-05-05,Oakridge,Single Family,3420,9600,5,4,2016,5,0,14200,58,68,1495000,437.13,No
PROP-1020,2025-05-11,Meadowbrook,Single Family,2050,6900,3,2.5,2004,3,70,7200,49,31,738000,360.00,No
PROP-1021,2025-05-18,Downtown Core,condo,1050,0,2,1.5,2018,4,525,5400,94,20,610000,580.95,Yes
PROP-1022,2025-05-24,Westfield,Townhouse,1820,2050,3,2.5,2013,4,205,6980,75,26,712000,391.21,Yes
PROP-1023,2025-06-01,Eastside Heights,Duplex,2450,5500,4,3,1991,3,0,6900,69,35,775000,316.33,No
PROP-1024,2025-06-08,Harborview,Condo,1390,0,2,2,2019,4,,6350,88,17,692000,497.84,Yes
PROP-1025,2025-06-15,Oakridge,Single Family,2610,7200,4,3,2008,4,0,9850,60,28,988000,378.54,Yes
PROP-1026,2025-06-21,Meadowbrook,Single Family,1980,6600,3,2,1999,3,65,6700,47,44,695000,351.01,No
PROP-1027,2025-06-27,Downtown Core,Penthouse,2410,0,3,3,2023,5,980,13600,98,52,1640000,680.50,No
PROP-1028,2025-07-03,Westfield,Single Family,2290,6100,4,2.5,2003,3,0,7950,65,25,830000,362.45,Yes
PROP-1029,2025-07-10,Eastside Heights,Single Family,1760,5200,3,2,1982,2,0,5300,72,39,585000,332.39,No
PROP-1030,2025-07-17,Harborview,Condo,1460,0,2,2,2020,4,495,6600,89,14,715000,489.73,Yes`;
