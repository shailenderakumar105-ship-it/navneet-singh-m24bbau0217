export type NavSection =
  | 'overview'
  | 'attrition'
  | 'department'
  | 'employee'
  | 'exit'
  | 'recommendations'
  | 'explorer'
  | 'about';

export interface EmployeeRecord {
  Employee_ID: string;
  Department: string;
  Job_Level: string;
  Location: string;
  Gender: string;
  Age: number | null;
  Tenure_Years: number | null;
  Annual_CTC_Lakh: number | null;
  Work_Mode: string;
  Commute_Minutes: number | null;
  Overtime: 'Yes' | 'No' | string;
  Job_Satisfaction: number | null;
  Work_Life_Balance: number | null;
  Manager_Rating: number | null;
  Performance_Rating: number | null;
  Years_Since_Promotion: number | null;
  Training_Hours: number | null;
  Attrition: 'Yes' | 'No';
  Exit_Date: string;
  Exit_Month_Key: string; // YYYY-MM
  Exit_Month_Label: string; // e.g., Apr 2025
  Exit_Type: string; // Voluntary | Involuntary | ''
  Exit_Reason: string;
}

export interface DataDictionaryEntry {
  column: string;
  description: string;
  type: string;
  allowedValues: string;
}

export interface InvalidRowInfo {
  rowNumber: number;
  employeeId: string;
  reason: string;
}

export interface DatasetMetadata {
  fileName: string;
  isDefault: boolean;
  loadedAt: string;
  totalRowsInFile: number;
  validRecordCount: number;
  invalidRowCount: number;
  invalidRows: InvalidRowInfo[];
  reportingPeriod: string;
  sheetsDetected: string[];
  dataDictionary: DataDictionaryEntry[];
  notes: string[];
}

export interface FilterState {
  departments: string[];
  jobLevels: string[];
  locations: string[];
  workModes: string[];
  overtime: string[];
  exitTypes: string[];
}

export interface FilterOptions {
  departments: string[];
  jobLevels: string[];
  locations: string[];
  workModes: string[];
  overtime: string[];
  exitTypes: string[];
}

export interface KpiSummary {
  totalHeadcount: number;
  totalExits: number;
  overallAttritionRate: number;
  voluntaryExits: number;
  involuntaryExits: number;
  voluntaryShareOfExits: number;
  avgTenureLeavers: number | null;
  avgTenureNonLeavers: number | null;
  activeEmployees: number;
}

export interface GroupMetric {
  label: string;
  headcount: number;
  exits: number;
  voluntaryExits: number;
  involuntaryExits: number;
  attritionRate: number;
  shareOfHeadcount: number;
  shareOfExits: number;
  avgCTCLeavers: number | null;
  avgCTCNonLeavers: number | null;
  avgSatisfaction: number | null;
}

export interface MonthlyTrendPoint {
  monthKey: string;
  monthLabel: string;
  totalExits: number;
  voluntaryExits: number;
  involuntaryExits: number;
  cumulativeExits: number;
}

export interface ReasonMetric {
  reason: string;
  count: number;
  shareOfExits: number;
  shareOfRecordedReasons: number;
  isBlank: boolean;
}

export interface PayPromotionComparison {
  leaverAvgCTC: number | null;
  nonLeaverAvgCTC: number | null;
  leaverMedianCTC: number | null;
  nonLeaverMedianCTC: number | null;
  ctcByLevel: Array<{
    level: string;
    leaverAvgCTC: number | null;
    nonLeaverAvgCTC: number | null;
    leaverCount: number;
    nonLeaverCount: number;
  }>;
  leaverAvgPromoGap: number | null;
  nonLeaverAvgPromoGap: number | null;
  leaverMedianPromoGap: number | null;
  nonLeaverMedianPromoGap: number | null;
}

export interface StrongPerformerAnalysis {
  totalStrongPerformers: number;
  shareOfWorkforce: number;
  strongPerformersLeft: number;
  strongPerformerAttritionRate: number;
  otherPerformersTotal: number;
  otherPerformersLeft: number;
  otherPerformersAttritionRate: number;
  voluntaryAmongStrongLeavers: number;
  involuntaryAmongStrongLeavers: number;
  exitReasons: ReasonMetric[];
}

export interface DepartmentReasonMatrixRow {
  department: string;
  totalExits: number;
  topReason: string;
  reasons: Record<string, number>;
}

export interface AnalyticsResult {
  population: EmployeeRecord[];
  scopedExits: EmployeeRecord[];
  kpis: KpiSummary;
  byDepartment: GroupMetric[];
  byJobLevel: GroupMetric[];
  byLocation: GroupMetric[];
  byWorkMode: GroupMetric[];
  byOvertime: GroupMetric[];
  byJobSatisfaction: GroupMetric[];
  byWorkLifeBalance: GroupMetric[];
  byManagerRating: GroupMetric[];
  byPerformanceRating: GroupMetric[];
  byTenureGroup: GroupMetric[];
  byPromotionGap: GroupMetric[];
  monthlyTrend: MonthlyTrendPoint[];
  exitReasons: ReasonMetric[];
  departmentReasonMatrix: DepartmentReasonMatrixRow[];
  payAndPromotion: PayPromotionComparison;
  strongPerformers: StrongPerformerAnalysis;
}

export type RecommendationPriority = 'High' | 'Medium' | 'Low';

export interface RecommendationItem {
  id: string;
  priority: RecommendationPriority;
  category: string;
  businessIssue: string;
  identifiedPattern: string;
  supportingEvidence: string;
  recommendedAction: string;
  responsibleFunction: string;
  successKpi: string;
  baselineValue: string;
  suggestedTargetMethod: string;
  monitoringPeriod: string;
}

export interface StoryOutput {
  generatedAt: string;
  filterSummary: string;
  contextParagraphs: string[];
  insightPoints: Array<{
    label: string;
    detail: string;
  }>;
  recommendations: RecommendationItem[];
  governanceNote: string;
}

export interface StudentProjectInfo {
  studentName: string;
  rollNumber: string;
  programme: string;
  semester: string;
}
