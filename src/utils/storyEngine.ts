import type {
  AnalyticsResult,
  FilterState,
  RecommendationItem,
  RecommendationPriority,
  StoryOutput,
} from '../types/hr';

function fmtPct(v: number): string {
  return `${v.toFixed(2)}%`;
}

function fmtNum(v: number | null, suffix = ''): string {
  if (v === null || !Number.isFinite(v)) return 'N/A';
  return `${v.toFixed(2)}${suffix}`;
}

export function describeActiveFilters(filters: FilterState): string {
  const parts: string[] = [];
  if (filters.departments.length) parts.push(`Departments: ${filters.departments.join(', ')}`);
  if (filters.jobLevels.length) parts.push(`Levels: ${filters.jobLevels.join(', ')}`);
  if (filters.locations.length) parts.push(`Locations: ${filters.locations.join(', ')}`);
  if (filters.workModes.length) parts.push(`Work Mode: ${filters.workModes.join(', ')}`);
  if (filters.overtime.length) parts.push(`Overtime: ${filters.overtime.join(', ')}`);
  if (filters.exitTypes.length) parts.push(`Exit Type Scope: ${filters.exitTypes.join(', ')}`);
  return parts.length > 0 ? parts.join(' | ') : 'All Workforce Segments (Unfiltered)';
}

interface CandidateAction {
  score: number;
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

export function generateStoryAndRecommendations(
  analytics: AnalyticsResult,
  filters: FilterState,
  reportingPeriod = '1 April 2025 – 31 March 2026'
): StoryOutput {
  const { kpis, byDepartment, byJobLevel, byLocation, byOvertime, byJobSatisfaction, byWorkLifeBalance, byManagerRating, byTenureGroup, byPromotionGap, payAndPromotion, strongPerformers, exitReasons } = analytics;
  const filterSummary = describeActiveFilters(filters);

  if (kpis.totalHeadcount === 0) {
    return {
      generatedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      filterSummary,
      contextParagraphs: [
        'No employee records match the current filter combination. Clear one or more filters to restore population metrics and narrative insights.',
      ],
      insightPoints: [],
      recommendations: [],
      governanceNote:
        'All analytical statements reflect statistical associations within the active dataset and never imply causal proof or individual-level predictions.',
    };
  }

  // --- 1. CONTEXT ---
  const volText =
    kpis.totalExits > 0
      ? `Of these ${kpis.totalExits.toLocaleString()} exits, ${kpis.voluntaryExits.toLocaleString()} (${fmtPct(kpis.voluntaryShareOfExits)}) were Voluntary separations and ${kpis.involuntaryExits.toLocaleString()} (${fmtPct(100 - kpis.voluntaryShareOfExits)}) were Involuntary separations.`
      : 'There are 0 recorded exits in the currently selected segment.';

  const tenureText =
    kpis.avgTenureLeavers !== null
      ? `Leavers averaged ${kpis.avgTenureLeavers.toFixed(2)} years of tenure${
          kpis.avgTenureNonLeavers !== null
            ? ` compared with ${kpis.avgTenureNonLeavers.toFixed(2)} years among retained employees`
            : ''
        }.`
      : 'Tenure data is unavailable for leavers in this slice.';

  const contextParagraphs = [
    `During the ${reportingPeriod} observation window, the selected population covers ${kpis.totalHeadcount.toLocaleString()} employees (${filterSummary}). Within this group, ${kpis.totalExits.toLocaleString()} employees exited the organization, yielding an overall attrition rate of ${fmtPct(kpis.overallAttritionRate)}.`,
    `${volText} ${tenureText}`,
  ];

  // --- 2. INSIGHTS (Explicitly labeled as associations) ---
  const insightPoints: Array<{ label: string; detail: string }> = [];

  if (byDepartment.length > 1) {
    const topDept = byDepartment[0];
    const lowDept = byDepartment[byDepartment.length - 1];
    insightPoints.push({
      label: 'Department Concentration (Association)',
      detail: `${topDept.label} exhibits the highest attrition rate at ${fmtPct(topDept.attritionRate)} (${topDept.exits} exits out of ${topDept.headcount} employees), compared with ${lowDept.label} at ${fmtPct(lowDept.attritionRate)} (${lowDept.exits}/${lowDept.headcount}).`,
    });
  } else if (byDepartment.length === 1) {
    const onlyDept = byDepartment[0];
    insightPoints.push({
      label: 'Department Scope',
      detail: `${onlyDept.label} records ${onlyDept.exits} exits out of ${onlyDept.headcount} employees (${fmtPct(onlyDept.attritionRate)} attrition rate).`,
    });
  }

  if (byJobLevel.length > 0 || byLocation.length > 0) {
    const sortedLevels = [...byJobLevel].sort((a, b) => b.attritionRate - a.attritionRate);
    const topLvl = sortedLevels[0];
    const topLoc = byLocation[0];
    const pieces: string[] = [];
    if (topLvl) {
      pieces.push(
        `${topLvl.label} shows the highest level-wise attrition at ${fmtPct(topLvl.attritionRate)} (${topLvl.exits}/${topLvl.headcount})`
      );
    }
    if (topLoc && byLocation.length > 1) {
      pieces.push(
        `${topLoc.label} leads among locations at ${fmtPct(topLoc.attritionRate)} (${topLoc.exits}/${topLoc.headcount})`
      );
    }
    if (pieces.length > 0) {
      insightPoints.push({
        label: 'Role Level & Location Pattern (Association)',
        detail: `${pieces.join('; ')}.`,
      });
    }
  }

  // Overtime comparison
  const otYes = byOvertime.find((g) => g.label === 'Yes');
  const otNo = byOvertime.find((g) => g.label === 'No');
  if (otYes && otNo && otYes.headcount > 0 && otNo.headcount > 0) {
    const diff = otYes.attritionRate - otNo.attritionRate;
    insightPoints.push({
      label: 'Overtime Association',
      detail: `Employees working overtime show an attrition rate of ${fmtPct(otYes.attritionRate)} (${otYes.exits}/${otYes.headcount}) versus ${fmtPct(otNo.attritionRate)} (${otNo.exits}/${otNo.headcount}) for non-overtime staff—an observed difference of ${diff >= 0 ? '+' : ''}${diff.toFixed(2)} percentage points (association, not proven causation).`,
    });
  }

  // Satisfaction, WLB, Manager Rating low (1-2) vs high (4-5)
  const calcLowHigh = (groups: typeof byJobSatisfaction) => {
    const low = groups.filter((g) => g.label === '1' || g.label === '2');
    const high = groups.filter((g) => g.label === '4' || g.label === '5');
    const lowHc = low.reduce((s, x) => s + x.headcount, 0);
    const lowEx = low.reduce((s, x) => s + x.exits, 0);
    const highHc = high.reduce((s, x) => s + x.headcount, 0);
    const highEx = high.reduce((s, x) => s + x.exits, 0);
    return {
      lowHc,
      lowEx,
      lowRate: lowHc > 0 ? (lowEx / lowHc) * 100 : 0,
      highHc,
      highEx,
      highRate: highHc > 0 ? (highEx / highHc) * 100 : 0,
    };
  };

  const satStats = calcLowHigh(byJobSatisfaction);
  const wlbStats = calcLowHigh(byWorkLifeBalance);
  const mgrStats = calcLowHigh(byManagerRating);

  const surveyDetails: string[] = [];
  if (satStats.lowHc > 0 && satStats.highHc > 0) {
    surveyDetails.push(
      `Low Job Satisfaction (1–2) is associated with ${fmtPct(satStats.lowRate)} attrition (${satStats.lowEx}/${satStats.lowHc}) vs ${fmtPct(satStats.highRate)} at ratings 4–5`
    );
  }
  if (mgrStats.lowHc > 0 && mgrStats.highHc > 0) {
    surveyDetails.push(
      `Low Manager Ratings (1–2) correspond to ${fmtPct(mgrStats.lowRate)} attrition (${mgrStats.lowEx}/${mgrStats.lowHc}) vs ${fmtPct(mgrStats.highRate)} at ratings 4–5`
    );
  }
  if (wlbStats.lowHc > 0 && wlbStats.highHc > 0) {
    surveyDetails.push(
      `Low Work-Life Balance (1–2) shows ${fmtPct(wlbStats.lowRate)} attrition (${wlbStats.lowEx}/${wlbStats.lowHc}) vs ${fmtPct(wlbStats.highRate)} at ratings 4–5`
    );
  }
  if (surveyDetails.length > 0) {
    insightPoints.push({
      label: 'Engagement & Manager Feedback Associations',
      detail: `${surveyDetails.join('. ')}.`,
    });
  }

  // Pay, Tenure & Promotion Gap
  const sortedTenure = [...byTenureGroup].filter((t) => t.headcount > 0).sort((a, b) => b.attritionRate - a.attritionRate);
  const topTenure = sortedTenure[0];
  const sortedPromo = [...byPromotionGap].filter((p) => p.headcount > 0).sort((a, b) => b.attritionRate - a.attritionRate);
  const topPromo = sortedPromo[0];

  const ctcDelta =
    payAndPromotion.leaverAvgCTC !== null && payAndPromotion.nonLeaverAvgCTC !== null
      ? payAndPromotion.leaverAvgCTC - payAndPromotion.nonLeaverAvgCTC
      : null;

  const structuralParts: string[] = [];
  if (ctcDelta !== null) {
    structuralParts.push(
      `Average Annual CTC among leavers is ₹${fmtNum(payAndPromotion.leaverAvgCTC, 'L')} vs ₹${fmtNum(payAndPromotion.nonLeaverAvgCTC, 'L')} for retained staff (note: level mix affects aggregate averages)`
    );
  }
  if (topTenure) {
    structuralParts.push(
      `Tenure cohort "${topTenure.label}" records the highest attrition rate at ${fmtPct(topTenure.attritionRate)} (${topTenure.exits}/${topTenure.headcount})`
    );
  }
  if (topPromo) {
    structuralParts.push(
      `Promotion gap cohort "${topPromo.label}" shows ${fmtPct(topPromo.attritionRate)} attrition (${topPromo.exits}/${topPromo.headcount})`
    );
  }
  if (structuralParts.length > 0) {
    insightPoints.push({
      label: 'Compensation, Tenure & Progression Patterns (Association)',
      detail: `${structuralParts.join('; ')}.`,
    });
  }

  // Strong Performers
  if (strongPerformers.totalStrongPerformers > 0) {
    const gapVsOthers =
      strongPerformers.strongPerformerAttritionRate - strongPerformers.otherPerformersAttritionRate;
    insightPoints.push({
      label: 'Strong Performer Retention (Ratings 4–5)',
      detail: `Strong performers comprise ${strongPerformers.totalStrongPerformers.toLocaleString()} employees (${fmtPct(strongPerformers.shareOfWorkforce)} of population), with ${strongPerformers.strongPerformersLeft.toLocaleString()} exits—a ${fmtPct(strongPerformers.strongPerformerAttritionRate)} attrition rate compared with ${fmtPct(strongPerformers.otherPerformersAttritionRate)} among ratings 1–3 (${gapVsOthers >= 0 ? '+' : ''}${gapVsOthers.toFixed(2)} pp).`,
    });
  }

  // Recorded Exit Reasons
  const recordedReasons = exitReasons.filter((r) => !r.isBlank);
  if (recordedReasons.length > 0) {
    const top3Reasons = recordedReasons
      .slice(0, 3)
      .map((r) => `${r.reason} (${r.count}, ${fmtPct(r.shareOfExits)})`)
      .join(', ');
    insightPoints.push({
      label: 'Primary Recorded Exit Reasons',
      detail: `Among ${kpis.totalExits} exits, the leading recorded separation reasons are: ${top3Reasons}.`,
    });
  }

  // --- 3. ACTION (Evidence-based candidate generation & ranking) ---
  const candidates: CandidateAction[] = [];

  // Candidate 1: Workload & Overtime Review
  const wlbReason = recordedReasons.find((r) => r.reason.toLowerCase().includes('work-life'));
  if (otYes && otNo && otYes.headcount > 0 && kpis.totalExits > 0) {
    const otLift = otYes.attritionRate - otNo.attritionRate;
    const wlbShare = wlbReason ? wlbReason.shareOfExits : 0;
    const score = Math.max(0, otLift) * 1.6 + wlbShare * 0.9 + (wlbStats.lowRate - wlbStats.highRate) * 0.7;
    if (otLift > 2 || wlbShare > 10) {
      candidates.push({
        score,
        category: 'Workload and Overtime Review',
        businessIssue: 'Elevated attrition associated with sustained overtime and work-life strain',
        identifiedPattern: `Overtime employees exhibit a ${fmtPct(otYes.attritionRate)} attrition rate versus ${fmtPct(otNo.attritionRate)} for non-overtime staff${wlbReason ? `, alongside ${wlbReason.count} exits citing Work-life balance` : ''}.`,
        supportingEvidence: `Overtime = Yes: ${otYes.exits}/${otYes.headcount} exits (${fmtPct(otYes.attritionRate)}) vs Overtime = No: ${otNo.exits}/${otNo.headcount} (${fmtPct(otNo.attritionRate)}). Low WLB (1–2) attrition is ${fmtPct(wlbStats.lowRate)} (${wlbStats.lowEx}/${wlbStats.lowHc}).`,
        recommendedAction:
          'Conduct workload capacity audits across high-overtime teams, institute shift/rostering guardrails and comp-off recovery norms, and pilot flexible scheduling in units with peak overtime concentration.',
        responsibleFunction: 'HR Business Partners & Department Operations Leads',
        successKpi: 'Overtime Cohort Attrition Rate & Work-Life Balance Score',
        baselineValue: `Overtime attrition ${fmtPct(otYes.attritionRate)} · WLB 1–2 share ${fmtPct(wlbStats.lowHc > 0 ? (wlbStats.lowHc / kpis.totalHeadcount) * 100 : 0)}`,
        suggestedTargetMethod:
          'Proposed target: narrow the attrition gap between Overtime=Yes and Overtime=No cohorts by 30%–40% over two quarters using rolling monthly exit tracking.',
        monitoringPeriod: 'Monthly pulse & 6-month cohort review',
      });
    }
  }

  // Candidate 2: Manager Development & Feedback
  const mgrReason = recordedReasons.find((r) => r.reason.toLowerCase().includes('manager'));
  if (mgrStats.lowHc > 0 && kpis.totalExits > 0) {
    const mgrLift = mgrStats.lowRate - mgrStats.highRate;
    const mgrReasonShare = mgrReason ? mgrReason.shareOfExits : 0;
    const score = Math.max(0, mgrLift) * 1.4 + mgrReasonShare * 1.2;
    if (mgrLift > 2 || mgrReasonShare > 10) {
      candidates.push({
        score,
        category: 'Manager Development and Feedback',
        businessIssue: 'Higher turnover associated with low manager effectiveness ratings and supervisory friction',
        identifiedPattern: `Employees reporting Manager Ratings 1–2 left at ${fmtPct(mgrStats.lowRate)} compared with ${fmtPct(mgrStats.highRate)} for ratings 4–5${mgrReason ? `, and ${mgrReason.count} exits cited Manager relationship (${fmtPct(mgrReason.shareOfExits)} of exits)` : ''}.`,
        supportingEvidence: `Manager Rating 1–2: ${mgrStats.lowEx}/${mgrStats.lowHc} exits (${fmtPct(mgrStats.lowRate)}) vs Rating 4–5: ${mgrStats.highEx}/${mgrStats.highHc} (${fmtPct(mgrStats.highRate)}).${mgrReason ? ` Recorded "Manager relationship" exits: ${mgrReason.count}.` : ''}`,
        recommendedAction:
          'Roll out structured people-management coaching, quarterly upward feedback loops, and skip-level listening sessions across departments with elevated Manager relationship exits.',
        responsibleFunction: 'Learning & Development (L&D) & HR Leadership',
        successKpi: 'Voluntary Attrition Rate & Manager Rating (1–2) Cohort Retention',
        baselineValue: `Low Manager Rating attrition ${fmtPct(mgrStats.lowRate)} · ${mgrReason ? `${mgrReason.count} relationship exits` : 'Rating 1–2 tracked'}`,
        suggestedTargetMethod:
          'Proposed target: benchmark improvement in upward manager feedback scores and reduce low-rating cohort attrition toward the overall workforce average over 2 quarters.',
        monitoringPeriod: 'Quarterly 360-degree feedback & 6-month retention review',
      });
    }
  }

  // Candidate 3: Compensation Benchmarking
  const payReason = recordedReasons.find((r) => r.reason.toLowerCase().includes('pay'));
  if (payReason || (ctcDelta !== null && ctcDelta < -0.5)) {
    const payShare = payReason ? payReason.shareOfExits : 0;
    const ctcGapMagnitude = ctcDelta !== null && ctcDelta < 0 ? Math.abs(ctcDelta) : 0;
    const score = payShare * 1.25 + ctcGapMagnitude * 2.5;
    candidates.push({
      score,
      category: 'Compensation Benchmarking',
      businessIssue: 'External pay competitiveness pressure concentrated in early and mid-level bands',
      identifiedPattern: `${payReason ? `"Better pay" accounts for ${payReason.count} exits (${fmtPct(payReason.shareOfExits)} of all exits)` : 'Leavers show lower average CTC than retained peers'}, particularly in high-volume entry/executive roles.`,
      supportingEvidence: `${payReason ? `"Better pay" exits: ${payReason.count} (${fmtPct(payReason.shareOfExits)}). ` : ''}Leaver mean CTC: ₹${fmtNum(payAndPromotion.leaverAvgCTC, 'L')} vs Non-leaver mean CTC: ₹${fmtNum(payAndPromotion.nonLeaverAvgCTC, 'L')}.`,
      recommendedAction:
        'Execute market compensation benchmarking by job level and city (especially high-attrition hubs and L1/L2 bands), review variable pay structures, and align merit-cycle adjustments to market medians.',
      responsibleFunction: 'Compensation & Benefits (Total Rewards)',
      successKpi: 'Overall & Strong Performer Voluntary Attrition Rate',
      baselineValue: `Overall voluntary attrition ${fmtPct(kpis.totalHeadcount > 0 ? (kpis.voluntaryExits / kpis.totalHeadcount) * 100 : 0)}${payReason ? ` · Better pay share ${fmtPct(payReason.shareOfExits)}` : ''}`,
      suggestedTargetMethod:
        'Proposed target: bring market-ratio parity to within industry bands in priority levels and track reduction in "Better pay" exit share during the next appraisal cycle.',
      monitoringPeriod: 'Semi-annual compensation cycle & 6-month exit audit',
    });
  }

  // Candidate 4: Career Progression & Internal Mobility
  const careerReason = recordedReasons.find((r) => r.reason.toLowerCase().includes('career'));
  if (careerReason || strongPerformers.strongPerformerAttritionRate > kpis.overallAttritionRate) {
    const careerShare = careerReason ? careerReason.shareOfExits : 0;
    const strongGap = Math.max(0, strongPerformers.strongPerformerAttritionRate - strongPerformers.otherPerformersAttritionRate);
    const score = careerShare * 1.15 + strongGap * 2.0 + (topPromo ? Math.max(0, topPromo.attritionRate - kpis.overallAttritionRate) * 0.8 : 0);
    candidates.push({
      score,
      category: 'Career Progression and Internal Mobility',
      businessIssue: 'Strong performer turnover and perceived limits on upward career pathways',
      identifiedPattern: `Strong performers (Ratings 4–5) exited at ${fmtPct(strongPerformers.strongPerformerAttritionRate)} (${strongPerformers.strongPerformersLeft}/${strongPerformers.totalStrongPerformers})${careerReason ? `, while ${careerReason.count} exits cited Career growth` : ''}.`,
      supportingEvidence: `Strong performer attrition: ${fmtPct(strongPerformers.strongPerformerAttritionRate)} vs Ratings 1–3: ${fmtPct(strongPerformers.otherPerformersAttritionRate)}.${careerReason ? ` Career growth exits: ${careerReason.count} (${fmtPct(careerReason.shareOfExits)}).` : ''}`,
      recommendedAction:
        'Establish transparent career ladders, internal job-posting priority windows, and structured skill-to-promotion milestones for L1–L2 employees and high-performing contributors.',
      responsibleFunction: 'Talent Management & Capability Building',
      successKpi: 'Strong Performer Attrition Rate & Internal Mobility Rate',
      baselineValue: `Strong performer attrition ${fmtPct(strongPerformers.strongPerformerAttritionRate)} (${strongPerformers.strongPerformersLeft} exits)`,
      suggestedTargetMethod:
        'Proposed target: reduce strong-performer attrition below the overall workforce baseline within 2 quarters via structured talent reviews and career pathing.',
      monitoringPeriod: 'Quarterly talent calibration & 6-month review',
    });
  }

  // Candidate 5: Employee Engagement & Retention Interviews
  if (satStats.lowHc > 0 && satStats.lowRate > kpis.overallAttritionRate) {
    const satLift = satStats.lowRate - satStats.highRate;
    const score = Math.max(0, satLift) * 1.2 + (byDepartment[0] ? Math.max(0, byDepartment[0].attritionRate - kpis.overallAttritionRate) * 0.9 : 0);
    candidates.push({
      score,
      category: 'Employee Engagement and Retention Interviews',
      businessIssue: 'Acute dissatisfaction pockets driving avoidable voluntary exits in frontline units',
      identifiedPattern: `Employees with Job Satisfaction ratings 1–2 show ${fmtPct(satStats.lowRate)} attrition versus ${fmtPct(satStats.highRate)} among ratings 4–5${byDepartment[0] ? `, led by ${byDepartment[0].label} (${fmtPct(byDepartment[0].attritionRate)})` : ''}.`,
      supportingEvidence: `Job Satisfaction 1–2: ${satStats.lowEx}/${satStats.lowHc} exits (${fmtPct(satStats.lowRate)}). Top department ${byDepartment[0]?.label ?? 'N/A'}: ${byDepartment[0]?.exits ?? 0}/${byDepartment[0]?.headcount ?? 0} exits (${fmtPct(byDepartment[0]?.attritionRate ?? 0)}).`,
      recommendedAction:
        'Deploy confidential stay interviews in high-attrition departments, establish rapid action-planning from quarterly engagement pulses, and pair L1 Entry hires with structured 90-day onboarding mentors.',
      responsibleFunction: 'Employee Engagement & HR Operations',
      successKpi: 'Department Attrition Rate & Job Satisfaction Rating (4–5 Share)',
      baselineValue: `Low satisfaction attrition ${fmtPct(satStats.lowRate)} · ${byDepartment[0]?.label ?? 'Top Dept'} ${fmtPct(byDepartment[0]?.attritionRate ?? 0)}`,
      suggestedTargetMethod:
        'Proposed target: lift proportion of employees scoring 4–5 on Job Satisfaction and benchmark quarterly attrition reduction in top-2 highest-attrition departments.',
      monitoringPeriod: '90-day pulse cycle & quarterly exit audit',
    });
  }

  // Sort candidates by score descending and pick top 3
  candidates.sort((a, b) => b.score - a.score);
  const topThree = candidates.slice(0, 3);

  const recommendations: RecommendationItem[] = topThree.map((c, idx) => {
    const priority: RecommendationPriority =
      c.score >= 22 || idx === 0
        ? c.score >= 12
          ? 'High'
          : 'Medium'
        : c.score >= 12
          ? 'Medium'
          : 'Low';
    return {
      id: `rec-${idx + 1}`,
      priority,
      category: c.category,
      businessIssue: c.businessIssue,
      identifiedPattern: c.identifiedPattern,
      supportingEvidence: c.supportingEvidence,
      recommendedAction: c.recommendedAction,
      responsibleFunction: c.responsibleFunction,
      successKpi: c.successKpi,
      baselineValue: c.baselineValue,
      suggestedTargetMethod: c.suggestedTargetMethod,
      monitoringPeriod: c.monitoringPeriod,
    };
  });

  // Fallback if filtered slice has 0 exits or very tiny subset (< 3 recommendations)
  if (recommendations.length === 0 && kpis.totalExits === 0) {
    recommendations.push({
      id: 'rec-1',
      priority: 'Low',
      category: 'Retention Interviews and Preventive Monitoring',
      businessIssue: 'No exits recorded in the selected filter slice; focus shifts to preventive engagement',
      identifiedPattern: `All ${kpis.totalHeadcount} employees in this filtered cohort remained active during ${reportingPeriod}.`,
      supportingEvidence: `0 exits out of ${kpis.totalHeadcount} employees (0.00% attrition rate).`,
      recommendedAction:
        'Maintain quarterly stay-interview check-ins and monitor overtime and satisfaction survey trends to sustain high retention.',
      responsibleFunction: 'HR Business Partners',
      successKpi: 'Voluntary Attrition Rate & Average Job Satisfaction',
      baselineValue: '0.00% attrition rate',
      suggestedTargetMethod: 'Proposed target: sustain retention below organizational threshold through proactive engagement.',
      monitoringPeriod: 'Quarterly review',
    });
  }

  return {
    generatedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    filterSummary,
    contextParagraphs,
    insightPoints,
    recommendations,
    governanceNote:
      'Governance Notice: All insights describe observed statistical associations in the synthetic dataset and must not be interpreted as proof of causation. Demographic attributes (Gender, Age) are excluded from evaluative recommendations, and no actions target individual employees.',
  };
}
