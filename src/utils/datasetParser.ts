import Papa from 'papaparse';
import * as XLSX from 'xlsx';
import type {
  DataDictionaryEntry,
  DatasetMetadata,
  EmployeeRecord,
  InvalidRowInfo,
} from '../types/hr';

export const DEFAULT_DATASET_URL =
  '/assets/aistudio/HR_Attrition_Dataset_fc57c637.xlsx__Converted_-_2026-12-15_00_44_';

export const DEFAULT_REPORTING_PERIOD = '1 April 2025 – 31 March 2026';

export const REQUIRED_COLUMNS = [
  'Employee_ID',
  'Department',
  'Job_Level',
  'Location',
  'Gender',
  'Age',
  'Tenure_Years',
  'Annual_CTC_Lakh',
  'Work_Mode',
  'Commute_Minutes',
  'Overtime',
  'Job_Satisfaction',
  'Work_Life_Balance',
  'Manager_Rating',
  'Performance_Rating',
  'Years_Since_Promotion',
  'Training_Hours',
  'Attrition',
  'Exit_Date',
  'Exit_Type',
  'Exit_Reason',
] as const;

export const DEFAULT_DATA_DICTIONARY: DataDictionaryEntry[] = [
  { column: 'Employee_ID', description: 'Unique synthetic identifier for each employee', type: 'String', allowedValues: 'EMP0001–EMP1200' },
  { column: 'Department', description: 'Business unit or functional department', type: 'Categorical', allowedValues: 'Operations, Sales, Technology, Customer Support, Finance, Marketing, HR' },
  { column: 'Job_Level', description: 'Organizational seniority band', type: 'Ordinal', allowedValues: 'L1 Entry, L2 Executive, L3 Manager, L4 Senior Manager' },
  { column: 'Location', description: 'Primary office city location', type: 'Categorical', allowedValues: 'Bengaluru, Gurugram, Hyderabad, Noida, Pune' },
  { column: 'Gender', description: 'Recorded gender (excluded from evaluative judgements)', type: 'Categorical', allowedValues: 'Female, Male, Other' },
  { column: 'Age', description: 'Employee age in years (excluded from evaluative judgements)', type: 'Numeric', allowedValues: '18–65' },
  { column: 'Tenure_Years', description: 'Total completed tenure with the organization in years', type: 'Numeric', allowedValues: '0.0+' },
  { column: 'Annual_CTC_Lakh', description: 'Annual Cost-to-Company compensation in INR Lakhs', type: 'Numeric', allowedValues: '> 0' },
  { column: 'Work_Mode', description: 'Primary working arrangement', type: 'Categorical', allowedValues: 'Office, Hybrid, Remote' },
  { column: 'Commute_Minutes', description: 'Estimated one-way commute duration in minutes', type: 'Numeric', allowedValues: '0+' },
  { column: 'Overtime', description: 'Indicator of regular overtime work', type: 'Binary', allowedValues: 'Yes, No' },
  { column: 'Job_Satisfaction', description: 'Self-reported job satisfaction score (1 = lowest, 5 = highest)', type: 'Ordinal (1–5)', allowedValues: '1, 2, 3, 4, 5' },
  { column: 'Work_Life_Balance', description: 'Work-life balance survey score (1 = lowest, 5 = highest)', type: 'Ordinal (1–5)', allowedValues: '1, 2, 3, 4, 5' },
  { column: 'Manager_Rating', description: 'Employee feedback rating of direct manager (1–5)', type: 'Ordinal (1–5)', allowedValues: '1, 2, 3, 4, 5' },
  { column: 'Performance_Rating', description: 'Annual performance appraisal rating (4–5 = Strong Performer)', type: 'Ordinal (1–5)', allowedValues: '1, 2, 3, 4, 5' },
  { column: 'Years_Since_Promotion', description: 'Years elapsed since last role or band promotion', type: 'Numeric', allowedValues: '0.0+' },
  { column: 'Training_Hours', description: 'Completed learning and development hours in observation period', type: 'Numeric', allowedValues: '0+' },
  { column: 'Attrition', description: 'Whether the employee exited during the observation period', type: 'Binary', allowedValues: 'Yes, No' },
  { column: 'Exit_Date', description: 'Recorded separation date for exited employees', type: 'Date', allowedValues: 'DD-MMM-YYYY (Blank if Attrition = No)' },
  { column: 'Exit_Type', description: 'Classification of separation', type: 'Categorical', allowedValues: 'Voluntary, Involuntary (Blank if Attrition = No)' },
  { column: 'Exit_Reason', description: 'Primary recorded exit interview reason', type: 'Categorical', allowedValues: 'Better pay, Career growth, Work-life balance, Manager relationship, Higher studies, Relocation, Performance / restructuring' },
];

export const DEFAULT_NOTES: string[] = [
  'Observation period covers FY 2025–26: 1 April 2025 to 31 March 2026.',
  'Dataset consists of 1,200 synthetic classroom records created for Bennett University School of Management Business Storytelling analysis.',
  'Blank Exit_Date, Exit_Type, and Exit_Reason values are expected for active employees (Attrition = No).',
  'All observed relationships in this dataset represent statistical associations and must not be interpreted as proof of causation.',
];

export interface ParsedDatasetResult {
  records: EmployeeRecord[];
  metadata: DatasetMetadata;
}

const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MONTH_LOOKUP: Record<string, number> = {
  jan: 0, january: 0,
  feb: 1, february: 1,
  mar: 2, march: 2,
  apr: 3, april: 3,
  may: 4,
  jun: 5, june: 5,
  jul: 6, july: 6,
  aug: 7, august: 7,
  sep: 8, sept: 8, september: 8,
  oct: 9, october: 9,
  nov: 10, november: 10,
  dec: 11, december: 11,
};

function formatParsedDate(year: number, monthIndex: number, day: number): {
  formatted: string;
  monthKey: string;
  monthLabel: string;
} {
  const m = String(monthIndex + 1).padStart(2, '0');
  const d = String(day).padStart(2, '0');
  const mName = MONTH_NAMES[monthIndex] ?? 'Jan';
  return {
    formatted: `${d}-${mName}-${year}`,
    monthKey: `${year}-${m}`,
    monthLabel: `${mName} ${year}`,
  };
}

export function parseExitDate(raw: unknown): {
  formatted: string;
  monthKey: string;
  monthLabel: string;
} | null {
  if (raw === null || raw === undefined) return null;

  if (raw instanceof Date && !Number.isNaN(raw.getTime())) {
    return formatParsedDate(raw.getFullYear(), raw.getMonth(), raw.getDate());
  }

  if (typeof raw === 'number' && Number.isFinite(raw) && raw > 20000) {
    const parsed = XLSX.SSF.parse_date_code(raw);
    if (parsed && parsed.y && parsed.m && parsed.d) {
      return formatParsedDate(parsed.y, parsed.m - 1, parsed.d);
    }
  }

  const str = String(raw).trim();
  if (!str) return null;

  // Check DD-MMM-YYYY or DD MMM YYYY (e.g., 05-Aug-2025)
  const dmyText = str.match(/^(\d{1,2})[-/\s]([A-Za-z]{3,9})[-/\s](\d{2,4})$/);
  if (dmyText) {
    const day = Number(dmyText[1]);
    const monthIdx = MONTH_LOOKUP[dmyText[2].toLowerCase()];
    let year = Number(dmyText[3]);
    if (year < 100) year += 2000;
    if (monthIdx !== undefined && day >= 1 && day <= 31) {
      return formatParsedDate(year, monthIdx, day);
    }
  }

  // Check YYYY-MM-DD
  const isoMatch = str.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})/);
  if (isoMatch) {
    const year = Number(isoMatch[1]);
    const monthIdx = Number(isoMatch[2]) - 1;
    const day = Number(isoMatch[3]);
    if (monthIdx >= 0 && monthIdx <= 11 && day >= 1 && day <= 31) {
      return formatParsedDate(year, monthIdx, day);
    }
  }

  // Check DD/MM/YYYY or DD-MM-YYYY
  const dmyNum = str.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})$/);
  if (dmyNum) {
    const first = Number(dmyNum[1]);
    const second = Number(dmyNum[2]);
    const year = Number(dmyNum[3]);
    // Prefer DD/MM/YYYY when first > 12 or standard IN date format
    const day = second > 12 ? second : first;
    const monthIdx = (second > 12 ? first : second) - 1;
    if (monthIdx >= 0 && monthIdx <= 11 && day >= 1 && day <= 31) {
      return formatParsedDate(year, monthIdx, day);
    }
  }

  const fallback = new Date(str);
  if (!Number.isNaN(fallback.getTime())) {
    return formatParsedDate(fallback.getFullYear(), fallback.getMonth(), fallback.getDate());
  }

  return null;
}

function toNumberOrNull(val: unknown, min?: number, max?: number): number | null {
  if (val === null || val === undefined) return null;
  const s = String(val).trim();
  if (!s) return null;
  const num = Number(s);
  if (!Number.isFinite(num)) return null;
  if (min !== undefined && num < min) return null;
  if (max !== undefined && num > max) return null;
  return num;
}

function cleanStr(val: unknown): string {
  if (val === null || val === undefined) return '';
  return String(val).trim();
}

function normalizeHeaderKey(key: string): string {
  return key.trim().toLowerCase().replace(/[\s_-]+/g, '');
}

function extractField(row: Record<string, unknown>, targetCol: string): unknown {
  if (targetCol in row) return row[targetCol];
  const targetNorm = normalizeHeaderKey(targetCol);
  for (const k of Object.keys(row)) {
    if (normalizeHeaderKey(k) === targetNorm) {
      return row[k];
    }
  }
  return undefined;
}

function normalizeAttrition(val: string): 'Yes' | 'No' | null {
  const lower = val.toLowerCase();
  if (lower === 'yes' || lower === 'y' || lower === '1' || lower === 'true' || lower === 'left') {
    return 'Yes';
  }
  if (lower === 'no' || lower === 'n' || lower === '0' || lower === 'false' || lower === 'active') {
    return 'No';
  }
  return null;
}

function normalizeOvertime(val: string): 'Yes' | 'No' | string {
  const lower = val.toLowerCase();
  if (lower === 'yes' || lower === 'y' || lower === '1' || lower === 'true') return 'Yes';
  if (lower === 'no' || lower === 'n' || lower === '0' || lower === 'false') return 'No';
  return val || 'Unknown';
}

export function processRawRows(
  rawRows: Record<string, unknown>[],
  options: {
    fileName: string;
    isDefault: boolean;
    sheetsDetected: string[];
    dataDictionary?: DataDictionaryEntry[];
    notes?: string[];
  }
): ParsedDatasetResult {
  const records: EmployeeRecord[] = [];
  const invalidRows: InvalidRowInfo[] = [];
  const seenIds = new Set<string>();

  rawRows.forEach((row, index) => {
    const rowNumber = index + 2; // 1-indexed + header row
    const empId = cleanStr(extractField(row, 'Employee_ID'));
    const department = cleanStr(extractField(row, 'Department'));
    const jobLevel = cleanStr(extractField(row, 'Job_Level'));
    const location = cleanStr(extractField(row, 'Location'));
    const attritionRaw = cleanStr(extractField(row, 'Attrition'));
    const attrition = normalizeAttrition(attritionRaw);

    if (!empId) {
      invalidRows.push({ rowNumber, employeeId: 'Missing', reason: 'Missing Employee_ID' });
      return;
    }
    if (seenIds.has(empId)) {
      invalidRows.push({ rowNumber, employeeId: empId, reason: 'Duplicate Employee_ID' });
      return;
    }
    if (!department) {
      invalidRows.push({ rowNumber, employeeId: empId, reason: 'Missing Department' });
      return;
    }
    if (!attrition) {
      invalidRows.push({
        rowNumber,
        employeeId: empId,
        reason: `Invalid Attrition value ("${attritionRaw || 'blank'}")`,
      });
      return;
    }

    seenIds.add(empId);

    const parsedDate = attrition === 'Yes' ? parseExitDate(extractField(row, 'Exit_Date')) : null;
    const rawExitType = attrition === 'Yes' ? cleanStr(extractField(row, 'Exit_Type')) : '';
    const exitType =
      rawExitType.toLowerCase() === 'voluntary'
        ? 'Voluntary'
        : rawExitType.toLowerCase() === 'involuntary'
          ? 'Involuntary'
          : rawExitType;

    const record: EmployeeRecord = {
      Employee_ID: empId,
      Department: department,
      Job_Level: jobLevel || 'Unspecified',
      Location: location || 'Unspecified',
      Gender: cleanStr(extractField(row, 'Gender')) || 'Unspecified',
      Age: toNumberOrNull(extractField(row, 'Age'), 16, 85),
      Tenure_Years: toNumberOrNull(extractField(row, 'Tenure_Years'), 0, 60),
      Annual_CTC_Lakh: toNumberOrNull(extractField(row, 'Annual_CTC_Lakh'), 0, 500),
      Work_Mode: cleanStr(extractField(row, 'Work_Mode')) || 'Unspecified',
      Commute_Minutes: toNumberOrNull(extractField(row, 'Commute_Minutes'), 0, 300),
      Overtime: normalizeOvertime(cleanStr(extractField(row, 'Overtime'))),
      Job_Satisfaction: toNumberOrNull(extractField(row, 'Job_Satisfaction'), 1, 5),
      Work_Life_Balance: toNumberOrNull(extractField(row, 'Work_Life_Balance'), 1, 5),
      Manager_Rating: toNumberOrNull(extractField(row, 'Manager_Rating'), 1, 5),
      Performance_Rating: toNumberOrNull(extractField(row, 'Performance_Rating'), 1, 5),
      Years_Since_Promotion: toNumberOrNull(extractField(row, 'Years_Since_Promotion'), 0, 60),
      Training_Hours: toNumberOrNull(extractField(row, 'Training_Hours'), 0, 2000),
      Attrition: attrition,
      Exit_Date: parsedDate ? parsedDate.formatted : cleanStr(extractField(row, 'Exit_Date')),
      Exit_Month_Key: parsedDate ? parsedDate.monthKey : '',
      Exit_Month_Label: parsedDate ? parsedDate.monthLabel : '',
      Exit_Type: exitType,
      Exit_Reason: attrition === 'Yes' ? cleanStr(extractField(row, 'Exit_Reason')) : '',
    };

    records.push(record);
  });

  if (records.length === 0) {
    throw new Error(
      'No valid employee records were found. Verify that the file contains Employee_ID, Department, and Attrition (Yes/No) columns.'
    );
  }

  return {
    records,
    metadata: {
      fileName: options.fileName,
      isDefault: options.isDefault,
      loadedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      totalRowsInFile: rawRows.length,
      validRecordCount: records.length,
      invalidRowCount: invalidRows.length,
      invalidRows,
      reportingPeriod: DEFAULT_REPORTING_PERIOD,
      sheetsDetected: options.sheetsDetected,
      dataDictionary: options.dataDictionary?.length ? options.dataDictionary : DEFAULT_DATA_DICTIONARY,
      notes: options.notes?.length ? options.notes : DEFAULT_NOTES,
    },
  };
}

export function parseCsvText(csvText: string, fileName: string, isDefault = false): ParsedDatasetResult {
  const parsed = Papa.parse<Record<string, unknown>>(csvText, {
    header: true,
    skipEmptyLines: true,
    transformHeader: (h) => h.trim(),
  });

  if (parsed.errors.length > 0 && parsed.data.length === 0) {
    throw new Error(`CSV parse error: ${parsed.errors[0].message}`);
  }

  return processRawRows(parsed.data, {
    fileName,
    isDefault,
    sheetsDetected: ['CSV Data'],
  });
}

function parseDataDictionarySheet(sheet: XLSX.WorkSheet): DataDictionaryEntry[] {
  const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, { defval: '' });
  if (!rows.length) return [];

  return rows
    .map((row) => {
      const keys = Object.keys(row);
      const col = cleanStr(
        extractField(row, 'Column') ??
          extractField(row, 'Column_Name') ??
          extractField(row, 'Field') ??
          row[keys[0]]
      );
      const desc = cleanStr(
        extractField(row, 'Description') ??
          extractField(row, 'Meaning') ??
          row[keys[1]]
      );
      const type = cleanStr(
        extractField(row, 'Type') ??
          extractField(row, 'Data_Type') ??
          row[keys[2]]
      );
      const allowed = cleanStr(
        extractField(row, 'Allowed_Values') ??
          extractField(row, 'Values') ??
          row[keys[3]]
      );
      return {
        column: col,
        description: desc || 'Workbook field',
        type: type || 'Text / Numeric',
        allowedValues: allowed || 'See dataset',
      };
    })
    .filter((entry) => entry.column.length > 0);
}

function parseNotesSheet(sheet: XLSX.WorkSheet): string[] {
  const matrix = XLSX.utils.sheet_to_json<unknown[]>(sheet, { header: 1, defval: '' });
  return matrix
    .map((row) => row.map((cell) => cleanStr(cell)).filter(Boolean).join(' — '))
    .filter((line) => line.length > 0);
}

export function parseExcelBuffer(buffer: ArrayBuffer, fileName: string): ParsedDatasetResult {
  const workbook = XLSX.read(buffer, { type: 'array', cellDates: true });
  const sheetNames = workbook.SheetNames;

  if (!sheetNames.length) {
    throw new Error('The uploaded Excel workbook contains no worksheets.');
  }

  const employeeSheetName =
    sheetNames.find((s) => normalizeHeaderKey(s) === 'employeedata') ??
    sheetNames.find((s) => s.toLowerCase().includes('employee')) ??
    sheetNames[0];

  const employeeSheet = workbook.Sheets[employeeSheetName];
  const rawRows = XLSX.utils.sheet_to_json<Record<string, unknown>>(employeeSheet, { defval: '' });

  const dictSheetName = sheetNames.find(
    (s) => normalizeHeaderKey(s) === 'datadictionary' || s.toLowerCase().includes('dictionary')
  );
  const notesSheetName = sheetNames.find((s) => s.toLowerCase().includes('note'));

  const dataDictionary = dictSheetName ? parseDataDictionarySheet(workbook.Sheets[dictSheetName]) : [];
  const notes = notesSheetName ? parseNotesSheet(workbook.Sheets[notesSheetName]) : [];

  return processRawRows(rawRows, {
    fileName,
    isDefault: false,
    sheetsDetected: sheetNames,
    dataDictionary,
    notes,
  });
}

export async function loadDefaultDataset(): Promise<ParsedDatasetResult> {
  const response = await fetch(DEFAULT_DATASET_URL);
  if (!response.ok) {
    throw new Error(`Unable to fetch the default dataset (${response.status} ${response.statusText}).`);
  }
  const text = await response.text();
  return parseCsvText(text, 'HR_Attrition_Dataset.xlsx (Employee_Data)', true);
}
