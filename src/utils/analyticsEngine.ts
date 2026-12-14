import type {
  AnalyticsResult,
  DepartmentReasonMatrixRow,
  EmployeeRecord,
  FilterOptions,
  FilterState,
  GroupMetric,
  MonthlyTrendPoint,
  PayPromotionComparison,
  ReasonMetric,
  StrongPerformerAnalysis,
} from '../types/hr';

const JOB_LEVEL_ORDER = ['L1 Entry', 'L2 Executive', 'L3 Manager', 'L4 Senior Manager'];
const TENURE_GROUPS = [
  'Less than 1 year',
  '1–3 years',
  '3–5 years',
  '5–10 years',
  'More than 10 years',
];
const PROMO_GAP_GROUPS = ['< 1 year', '1–2 years', '2–4 years', '4+ years'];

export const INITIAL_FILTERS: FilterState = {
  departments: [],
  jobLevels: [],
  locations: [],
  workModes: [],
  overtime: [],
  exitTypes: [],
};

export function extractFilterOptions(records: EmployeeRecord[]): FilterOptions {
  const uniq = (arr: string[]) => Array.from(new Set(arr.filter(Boolean))).sort();
  const rawLevels = Array.from(new Set(records.map((r) => r.Job_Level).filter(Boolean)));
  const jobLevels = rawLevels.sort((a, b) => {
    const ia = JOB_LEVEL_ORDER.indexOf(a);
    const ib = JOB_LEVEL_ORDER.indexOf(b);
    if (ia !== -1 && ib !== -1) return ia - ib;
    if (ia !== -1) return -1;
    if (ib !== -1) return 1;
    return a.localeCompare(b);
  });

  return {
    departments: uniq(records.map((r) => r.Department)),
    jobLevels,
    locations: uniq(records.map((r) => r.Location)),
    workModes: uniq(records.map((r) => r.Work_Mode)),
    overtime: ['Yes', 'No'].filter((v) => records.some((r) => r.Overtime === v)),
    exitTypes: uniq(records.filter((r) => r.Attrition === 'Yes').map((r) => r.Exit_Type)),
  };
}

export function countActiveFilters(filters: FilterState): number {
  return (
    filters.departments.length +
    filters.jobLevels.length +
    filters.locations.length +
    filters.workModes.length +
    filters.overtime.length +
    filters.exitTypes.length
  );
}

/**
 * Filter population matching demographic/organizational filters.
 * Note: To keep attrition rate calculations mathematically valid when an Exit Type
 * filter is applied (denominator = all employees in the filtered population, never only leavers),
 * `population` keeps all active employees + matching exit types, while `scopedExits`
 * isolates exits matching the Exit Type selection.
 */
export function filterPopulation(records: EmployeeRecord[], filters: FilterState): EmployeeRecord[] {
  return records.filter((r) => {
    if (filters.departments.length > 0 && !filters.departments.includes(r.Department)) return false;
    if (filters.jobLevels.length > 0 && !filters.jobLevels.includes(r.Job_Level)) return false;
    if (filters.locations.length > 0 && !filters.locations.includes(r.Location)) return false;
    if (filters.workModes.length > 0 && !filters.workModes.includes(r.Work_Mode)) return false;
    if (filters.overtime.length > 0 && !filters.overtime.includes(r.Overtime)) return false;
    return true;
  });
}

export function isScopedExit(record: EmployeeRecord, filters: FilterState): boolean {
  if (record.Attrition !== 'Yes') return false;
  if (filters.exitTypes.length === 0) return true;
  return filters.exitTypes.includes(record.Exit_Type);
}

function mean(values: Array<number | null>): number | null {
  const valid = values.filter((v): v is number => v !== null && Number.isFinite(v));
  if (valid.length === 0) return null;
  return valid.reduce((acc, v) => acc + v, 0) / valid.length;
}

function median(values: Array<number | null>): number | null {
  const valid = values.filter((v): v is number => v !== null && Number.isFinite(v)).sort((a, b) => a - b);
  if (valid.length === 0) return null;
  const mid = Math.floor(valid.length / 2);
  return valid.length % 2 === 0 ? (valid[mid - 1] + valid[mid]) / 2 : valid[mid];
}

export function getTenureBucket(tenure: number | null): string {
  if (tenure === null) return 'Unknown';
  if (tenure < 1) return 'Less than 1 year';
  if (tenure < 3) return '1–3 years';
  if (tenure < 5) return '3–5 years';
  if (tenure < 10) return '5–10 years';
  return 'More than 10 years';
}

export function getPromotionGapBucket(years: number | null): string {
  if (years === null) return 'Unknown';
  if (years < 1) return '< 1 year';
  if (years < 2) return '1–2 years';
  if (years < 4) return '2–4 years';
  return '4+ years';
}

function buildGroupMetrics(
  population: EmployeeRecord[],
  filters: FilterState,
  getKey: (r: EmployeeRecord) => string,
  orderedKeys?: string[],
  sortByRateDesc = false
): GroupMetric[] {
  const totalHeadcount = population.length;
  const totalExits = population.filter((r) => isScopedExit(r, filters)).length;

  const map = new Map<string, EmployeeRecord[]>();
  for (const r of population) {
    const key = getKey(r);
    if (!key) continue;
    const list = map.get(key);
    if (list) list.push(r);
    else map.set(key, [r]);
  }

  let keys = Array.from(map.keys());
  if (orderedKeys) {
    const orderSet = new Set(orderedKeys);
    const inOrder = orderedKeys.filter((k) => map.has(k));
    const extras = keys.filter((k) => !orderSet.has(k)).sort();
    keys = [...inOrder, ...extras];
  } else if (!sortByRateDesc) {
    keys.sort();
  }

  const metrics: GroupMetric[] = keys.map((label) => {
    const group = map.get(label) ?? [];
    const headcount = group.length;
    const exitsList = group.filter((r) => isScopedExit(r, filters));
    const nonLeavers = group.filter((r) => r.Attrition === 'No');
    const exits = exitsList.length;
    const voluntaryExits = exitsList.filter((r) => r.Exit_Type === 'Voluntary').length;
    const involuntaryExits = exitsList.filter((r) => r.Exit_Type === 'Involuntary').length;

    return {
      label,
      headcount,
      exits,
      voluntaryExits,
      involuntaryExits,
      attritionRate: headcount > 0 ? (exits / headcount) * 100 : 0,
      shareOfHeadcount: totalHeadcount > 0 ? (headcount / totalHeadcount) * 100 : 0,
      shareOfExits: totalExits > 0 ? (exits / totalExits) * 100 : 0,
      avgCTCLeavers: mean(exitsList.map((r) => r.Annual_CTC_Lakh)),
      avgCTCNonLeavers: mean(nonLeavers.map((r) => r.Annual_CTC_Lakh)),
      avgSatisfaction: mean(group.map((r) => r.Job_Satisfaction)),
    };
  });

  if (sortByRateDesc) {
    metrics.sort((a, b) => b.attritionRate - a.attritionRate || b.exits - a.exits);
  }

  return metrics;
}

function buildReasonMetrics(exits: EmployeeRecord[]): ReasonMetric[] {
  const totalExits = exits.length;
  const counts = new Map<string, number>();
  let blankCount = 0;

  for (const r of exits) {
    const reason = r.Exit_Reason.trim();
    if (!reason) {
      blankCount += 1;
    } else {
      counts.set(reason, (counts.get(reason) ?? 0) + 1);
    }
  }

  const recordedTotal = totalExits - blankCount;
  const list: ReasonMetric[] = Array.from(counts.entries())
    .map(([reason, count]) => ({
      reason,
      count,
      shareOfExits: totalExits > 0 ? (count / totalExits) * 100 : 0,
      shareOfRecordedReasons: recordedTotal > 0 ? (count / recordedTotal) * 100 : 0,
      isBlank: false,
    }))
    .sort((a, b) => b.count - a.count || a.reason.localeCompare(b.reason));

  if (blankCount > 0) {
    list.push({
      reason: 'Not Recorded (Blank)',
      count: blankCount,
      shareOfExits: totalExits > 0 ? (blankCount / totalExits) * 100 : 0,
      shareOfRecordedReasons: 0,
      isBlank: true,
    });
  }

  return list;
}

function buildMonthlyTrend(exits: EmployeeRecord[]): MonthlyTrendPoint[] {
  const monthMap = new Map<string, { label: string; total: number; vol: number; invol: number }>();

  // Seed canonical FY 2025-26 months if exits fall in that window
  const fyMonths: Array<[string, string]> = [
    ['2025-04', 'Apr 2025'],
    ['2025-05', 'May 2025'],
    ['2025-06', 'Jun 2025'],
    ['2025-07', 'Jul 2025'],
    ['2025-08', 'Aug 2025'],
    ['2025-09', 'Sep 2025'],
    ['2025-10', 'Oct 2025'],
    ['2025-11', 'Nov 2025'],
    ['2025-12', 'Dec 2025'],
    ['2026-01', 'Jan 2026'],
    ['2026-02', 'Feb 2026'],
    ['2026-03', 'Mar 2026'],
  ];

  const hasFyDates = exits.some((e) => e.Exit_Month_Key >= '2025-04' && e.Exit_Month_Key <= '2026-03');
  if (hasFyDates || exits.length === 0) {
    for (const [k, label] of fyMonths) {
      monthMap.set(k, { label, total: 0, vol: 0, invol: 0 });
    }
  }

  for (const r of exits) {
    if (!r.Exit_Month_Key) continue;
    const existing = monthMap.get(r.Exit_Month_Key) ?? {
      label: r.Exit_Month_Label || r.Exit_Month_Key,
      total: 0,
      vol: 0,
      invol: 0,
    };
    existing.total += 1;
    if (r.Exit_Type === 'Voluntary') existing.vol += 1;
    if (r.Exit_Type === 'Involuntary') existing.invol += 1;
    monthMap.set(r.Exit_Month_Key, existing);
  }

  const sortedKeys = Array.from(monthMap.keys()).sort();
  let cumulative = 0;
  return sortedKeys.map((monthKey) => {
    const item = monthMap.get(monthKey)!;
    cumulative += item.total;
    return {
      monthKey,
      monthLabel: item.label,
      totalExits: item.total,
      voluntaryExits: item.vol,
      involuntaryExits: item.invol,
      cumulativeExits: cumulative,
    };
  });
}

function buildDepartmentReasonMatrix(
  exits: EmployeeRecord[],
  departments: string[]
): DepartmentReasonMatrixRow[] {
  return departments.map((department) => {
    const deptExits = exits.filter((e) => e.Department === department);
    const reasons: Record<string, number> = {};
    for (const e of deptExits) {
      const reason = e.Exit_Reason.trim() || 'Not Recorded (Blank)';
      reasons[reason] = (reasons[reason] ?? 0) + 1;
    }
    const sorted = Object.entries(reasons).sort((a, b) => b[1] - a[1]);
    return {
      department,
      totalExits: deptExits.length,
      topReason: sorted[0]?.[0] ?? 'None',
      reasons,
    };
  });
}

export function computeAnalytics(records: EmployeeRecord[], filters: FilterState): AnalyticsResult {
  const population = filterPopulation(records, filters);
  const scopedExits = population.filter((r) => isScopedExit(r, filters));
  const activeOnly = population.filter((r) => r.Attrition === 'No');

  const totalHeadcount = population.length;
  const totalExits = scopedExits.length;
  const voluntaryExits = scopedExits.filter((r) => r.Exit_Type === 'Voluntary').length;
  const involuntaryExits = scopedExits.filter((r) => r.Exit_Type === 'Involuntary').length;

  const kpis = {
    totalHeadcount,
    totalExits,
    overallAttritionRate: totalHeadcount > 0 ? (totalExits / totalHeadcount) * 100 : 0,
    voluntaryExits,
    involuntaryExits,
    voluntaryShareOfExits: totalExits > 0 ? (voluntaryExits / totalExits) * 100 : 0,
    avgTenureLeavers: mean(scopedExits.map((r) => r.Tenure_Years)),
    avgTenureNonLeavers: mean(activeOnly.map((r) => r.Tenure_Years)),
    activeEmployees: activeOnly.length,
  };

  const byDepartment = buildGroupMetrics(population, filters, (r) => r.Department, undefined, true);
  const byJobLevel = buildGroupMetrics(population, filters, (r) => r.Job_Level, JOB_LEVEL_ORDER);
  const byLocation = buildGroupMetrics(population, filters, (r) => r.Location, undefined, true);
  const byWorkMode = buildGroupMetrics(population, filters, (r) => r.Work_Mode, ['Office', 'Hybrid', 'Remote']);
  const byOvertime = buildGroupMetrics(population, filters, (r) => r.Overtime, ['Yes', 'No']);
  const byJobSatisfaction = buildGroupMetrics(
    population,
    filters,
    (r) => (r.Job_Satisfaction !== null ? String(r.Job_Satisfaction) : 'Unknown'),
    ['1', '2', '3', '4', '5']
  );
  const byWorkLifeBalance = buildGroupMetrics(
    population,
    filters,
    (r) => (r.Work_Life_Balance !== null ? String(r.Work_Life_Balance) : 'Unknown'),
    ['1', '2', '3', '4', '5']
  );
  const byManagerRating = buildGroupMetrics(
    population,
    filters,
    (r) => (r.Manager_Rating !== null ? String(r.Manager_Rating) : 'Unknown'),
    ['1', '2', '3', '4', '5']
  );
  const byPerformanceRating = buildGroupMetrics(
    population,
    filters,
    (r) => (r.Performance_Rating !== null ? String(r.Performance_Rating) : 'Unknown'),
    ['1', '2', '3', '4', '5']
  );
  const byTenureGroup = buildGroupMetrics(
    population,
    filters,
    (r) => getTenureBucket(r.Tenure_Years),
    TENURE_GROUPS
  );
  const byPromotionGap = buildGroupMetrics(
    population,
    filters,
    (r) => getPromotionGapBucket(r.Years_Since_Promotion),
    PROMO_GAP_GROUPS
  );

  const monthlyTrend = buildMonthlyTrend(scopedExits);
  const exitReasons = buildReasonMetrics(scopedExits);
  const departmentReasonMatrix = buildDepartmentReasonMatrix(
    scopedExits,
    byDepartment.map((d) => d.label)
  );

  const ctcByLevel = byJobLevel.map((lvl) => {
    const lvlRows = population.filter((r) => r.Job_Level === lvl.label);
    const lvlLeavers = lvlRows.filter((r) => isScopedExit(r, filters));
    const lvlNonLeavers = lvlRows.filter((r) => r.Attrition === 'No');
    return {
      level: lvl.label,
      leaverAvgCTC: mean(lvlLeavers.map((r) => r.Annual_CTC_Lakh)),
      nonLeaverAvgCTC: mean(lvlNonLeavers.map((r) => r.Annual_CTC_Lakh)),
      leaverCount: lvlLeavers.length,
      nonLeaverCount: lvlNonLeavers.length,
    };
  });

  const payAndPromotion: PayPromotionComparison = {
    leaverAvgCTC: mean(scopedExits.map((r) => r.Annual_CTC_Lakh)),
    nonLeaverAvgCTC: mean(activeOnly.map((r) => r.Annual_CTC_Lakh)),
    leaverMedianCTC: median(scopedExits.map((r) => r.Annual_CTC_Lakh)),
    nonLeaverMedianCTC: median(activeOnly.map((r) => r.Annual_CTC_Lakh)),
    ctcByLevel,
    leaverAvgPromoGap: mean(scopedExits.map((r) => r.Years_Since_Promotion)),
    nonLeaverAvgPromoGap: mean(activeOnly.map((r) => r.Years_Since_Promotion)),
    leaverMedianPromoGap: median(scopedExits.map((r) => r.Years_Since_Promotion)),
    nonLeaverMedianPromoGap: median(activeOnly.map((r) => r.Years_Since_Promotion)),
  };

  const strongPop = population.filter((r) => r.Performance_Rating !== null && r.Performance_Rating >= 4);
  const strongLeavers = strongPop.filter((r) => isScopedExit(r, filters));
  const otherPop = population.filter((r) => r.Performance_Rating !== null && r.Performance_Rating < 4);
  const otherLeavers = otherPop.filter((r) => isScopedExit(r, filters));

  const strongPerformers: StrongPerformerAnalysis = {
    totalStrongPerformers: strongPop.length,
    shareOfWorkforce: totalHeadcount > 0 ? (strongPop.length / totalHeadcount) * 100 : 0,
    strongPerformersLeft: strongLeavers.length,
    strongPerformerAttritionRate: strongPop.length > 0 ? (strongLeavers.length / strongPop.length) * 100 : 0,
    otherPerformersTotal: otherPop.length,
    otherPerformersLeft: otherLeavers.length,
    otherPerformersAttritionRate: otherPop.length > 0 ? (otherLeavers.length / otherPop.length) * 100 : 0,
    voluntaryAmongStrongLeavers: strongLeavers.filter((r) => r.Exit_Type === 'Voluntary').length,
    involuntaryAmongStrongLeavers: strongLeavers.filter((r) => r.Exit_Type === 'Involuntary').length,
    exitReasons: buildReasonMetrics(strongLeavers),
  };

  return {
    population,
    scopedExits,
    kpis,
    byDepartment,
    byJobLevel,
    byLocation,
    byWorkMode,
    byOvertime,
    byJobSatisfaction,
    byWorkLifeBalance,
    byManagerRating,
    byPerformanceRating,
    byTenureGroup,
    byPromotionGap,
    monthlyTrend,
    exitReasons,
    departmentReasonMatrix,
    payAndPromotion,
    strongPerformers,
  };
}
