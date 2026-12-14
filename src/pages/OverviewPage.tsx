import React from 'react';
import { Clock, Percent, TrendingDown, UserCheck, UserMinus, Users } from 'lucide-react';
import {
  DepartmentAttritionChart,
  ExitTypeDonutChart,
  JobLevelAttritionChart,
  MonthlyExitTrendChart,
} from '../components/Charts';
import { KpiCard } from '../components/KpiCard';
import { StoryDesk } from '../components/StoryDesk';
import type { AnalyticsResult, StoryOutput } from '../types/hr';

interface OverviewPageProps {
  analytics: AnalyticsResult;
  reportingPeriod: string;
  story: StoryOutput;
  onRegenerateStory: () => void;
  onDownloadStoryPdf: () => void;
  onOpenRecommendations: () => void;
}

export const OverviewPage: React.FC<OverviewPageProps> = ({
  analytics,
  reportingPeriod,
  story,
  onRegenerateStory,
  onDownloadStoryPdf,
  onOpenRecommendations,
}) => {
  const { kpis, byDepartment, monthlyTrend, byJobLevel } = analytics;

  return (
    <div className="space-y-6">
      {/* 6 Core KPI Cards */}
      <section aria-label="Key Performance Indicators" className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-6 gap-4">
        <KpiCard
          title="Total Headcount"
          value={kpis.totalHeadcount.toLocaleString()}
          subtitle={`${kpis.activeEmployees.toLocaleString()} active · ${kpis.totalExits.toLocaleString()} exited`}
          icon={Users}
          tone="primary"
        />
        <KpiCard
          title="Total Employee Exits"
          value={kpis.totalExits.toLocaleString()}
          subtitle="Employees with Attrition = Yes in active scope"
          icon={UserMinus}
          tone="danger"
        />
        <KpiCard
          title="Overall Attrition Rate"
          value={`${kpis.overallAttritionRate.toFixed(2)}%`}
          subtitle="(Exits / Selected Population) × 100"
          icon={Percent}
          tone={kpis.overallAttritionRate >= 25 ? 'danger' : kpis.overallAttritionRate >= 15 ? 'warning' : 'success'}
        />
        <KpiCard
          title="Voluntary Exits"
          value={kpis.voluntaryExits.toLocaleString()}
          subtitle={`Voluntary Share of Exits: ${kpis.voluntaryShareOfExits.toFixed(2)}%`}
          icon={TrendingDown}
          tone="teal"
        />
        <KpiCard
          title="Involuntary Exits"
          value={kpis.involuntaryExits.toLocaleString()}
          subtitle={`Involuntary Share: ${(kpis.totalExits > 0 ? 100 - kpis.voluntaryShareOfExits : 0).toFixed(2)}%`}
          icon={UserCheck}
          tone="warning"
        />
        <KpiCard
          title="Avg Tenure of Leavers"
          value={kpis.avgTenureLeavers !== null ? `${kpis.avgTenureLeavers.toFixed(2)} yrs` : 'N/A'}
          subtitle={
            kpis.avgTenureNonLeavers !== null
              ? `Retained avg: ${kpis.avgTenureNonLeavers.toFixed(2)} yrs`
              : 'Mean Tenure_Years among leavers'
          }
          icon={Clock}
          tone="default"
        />
      </section>

      {/* Core Business Storytelling Desk */}
      <StoryDesk
        story={story}
        onRegenerate={onRegenerateStory}
        onDownloadStoryPdf={onDownloadStoryPdf}
        onOpenRecommendations={onOpenRecommendations}
      />

      {/* Primary Visuals Grid */}
      <section aria-label="Core Attrition Charts" className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <DepartmentAttritionChart data={byDepartment} />
        <MonthlyExitTrendChart data={monthlyTrend} reportingPeriod={reportingPeriod} />
        <ExitTypeDonutChart voluntary={kpis.voluntaryExits} involuntary={kpis.involuntaryExits} />
        <JobLevelAttritionChart data={byJobLevel} />
      </section>
    </div>
  );
};
