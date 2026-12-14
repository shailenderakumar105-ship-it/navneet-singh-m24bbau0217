import React from 'react';
import {
  DepartmentAttritionChart,
  ExitTypeDonutChart,
  GroupRateBarChart,
  JobLevelAttritionChart,
  MonthlyExitTrendChart,
} from '../components/Charts';
import type { AnalyticsResult } from '../types/hr';

interface AttritionAnalysisPageProps {
  analytics: AnalyticsResult;
  reportingPeriod: string;
}

export const AttritionAnalysisPage: React.FC<AttritionAnalysisPageProps> = ({
  analytics,
  reportingPeriod,
}) => {
  const {
    kpis,
    byDepartment,
    monthlyTrend,
    byJobLevel,
    byLocation,
    byOvertime,
    byWorkMode,
    byJobSatisfaction,
    byWorkLifeBalance,
    byManagerRating,
    byPerformanceRating,
    byTenureGroup,
    byPromotionGap,
  } = analytics;

  return (
    <div className="space-y-6">
      <header className="bg-white rounded-xl border border-slate-200/80 shadow-xs p-5">
        <h1 className="text-lg font-display font-bold text-slate-900">
          Comprehensive Attrition Analysis
        </h1>
        <p className="mt-1 text-xs text-slate-500">
          Multi-dimensional breakdown of attrition rates across organizational, workload, engagement, and tenure segments ({kpis.totalHeadcount.toLocaleString()} employees · {kpis.totalExits.toLocaleString()} exits · {kpis.overallAttritionRate.toFixed(2)}% overall rate).
        </p>
      </header>

      {/* Primary 4 Charts */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <DepartmentAttritionChart data={byDepartment} />
        <MonthlyExitTrendChart data={monthlyTrend} reportingPeriod={reportingPeriod} />
        <ExitTypeDonutChart voluntary={kpis.voluntaryExits} involuntary={kpis.involuntaryExits} />
        <JobLevelAttritionChart data={byJobLevel} />
      </section>

      {/* Additional Required Charts */}
      <section className="space-y-3">
        <div className="px-1">
          <h2 className="text-sm font-display font-semibold text-slate-900">
            Workforce Segment & Rating Breakdowns
          </h2>
          <p className="text-xs text-slate-500">
            All rates use total matching employees in each category as the denominator. Hover any bar for exit and headcount totals.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <GroupRateBarChart
            title="Attrition by Location"
            subtitle="Comparison across office cities"
            data={byLocation}
            color="#2563EB"
            highlightHighest
          />
          <GroupRateBarChart
            title="Attrition by Overtime"
            subtitle="Employees working overtime (Yes) vs. standard hours (No)"
            data={byOvertime}
            color="#14B8A6"
            highlightHighest
          />
          <GroupRateBarChart
            title="Attrition by Job Satisfaction (1–5)"
            subtitle="Self-reported job satisfaction rating (1 = lowest, 5 = highest)"
            data={byJobSatisfaction}
            color="#2563EB"
            highlightHighest
          />
          <GroupRateBarChart
            title="Attrition by Work-Life Balance (1–5)"
            subtitle="Work-life balance survey rating (1 = lowest, 5 = highest)"
            data={byWorkLifeBalance}
            color="#14B8A6"
            highlightHighest
          />
          <GroupRateBarChart
            title="Attrition by Manager Rating (1–5)"
            subtitle="Direct manager feedback rating (1 = lowest, 5 = highest)"
            data={byManagerRating}
            color="#2563EB"
            highlightHighest
          />
          <GroupRateBarChart
            title="Attrition by Performance Rating (1–5)"
            subtitle="Annual performance rating (4–5 = Strong Performers)"
            data={byPerformanceRating}
            color="#14B8A6"
          />
          <GroupRateBarChart
            title="Attrition by Tenure Group"
            subtitle="Attrition rate across tenure cohorts"
            data={byTenureGroup}
            color="#2563EB"
            highlightHighest
          />
          <GroupRateBarChart
            title="Attrition by Years Since Promotion"
            subtitle="Attrition rate by promotion interval"
            data={byPromotionGap}
            color="#14B8A6"
            highlightHighest
          />
          <GroupRateBarChart
            title="Attrition by Work Mode"
            subtitle="Office, Hybrid, and Remote working arrangements"
            data={byWorkMode}
            color="#2563EB"
          />
        </div>
      </section>
    </div>
  );
};
