import React from 'react';
import { CalendarClock, CheckCircle2, ClipboardCheck, FileText, RefreshCw, Target, Users } from 'lucide-react';
import type { AnalyticsResult, StoryOutput } from '../types/hr';

interface RecommendationsPageProps {
  analytics: AnalyticsResult;
  story: StoryOutput;
  onRegenerateStory: () => void;
  onDownloadStoryPdf: () => void;
}

const PRIORITY_STYLES: Record<'High' | 'Medium' | 'Low', string> = {
  High: 'bg-red-50 text-red-700 border-red-200',
  Medium: 'bg-amber-50 text-amber-700 border-amber-200',
  Low: 'bg-emerald-50 text-emerald-700 border-emerald-200',
};

export const RecommendationsPage: React.FC<RecommendationsPageProps> = ({
  analytics,
  story,
  onRegenerateStory,
  onDownloadStoryPdf,
}) => {
  const { kpis, strongPerformers, byDepartment } = analytics;
  const volRate = kpis.totalHeadcount > 0 ? (kpis.voluntaryExits / kpis.totalHeadcount) * 100 : 0;
  const topDept = byDepartment[0];

  return (
    <div className="space-y-6">
      <header className="bg-white rounded-xl border border-slate-200/80 shadow-xs p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-lg font-display font-bold text-slate-900">
            HR Recommendations & Retention Action Plan
          </h1>
          <p className="mt-1 text-xs text-slate-500">
            Three prioritized organizational interventions derived strictly from calculated dataset baselines ({story.filterSummary}).
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={onRegenerateStory}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors"
          >
            <RefreshCw className="w-3.5 h-3.5 text-[#2563EB]" />
            <span>Refresh Recommendations</span>
          </button>
          <button
            type="button"
            onClick={onDownloadStoryPdf}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#2563EB] text-white text-xs font-medium hover:bg-blue-700 transition-colors"
          >
            <FileText className="w-3.5 h-3.5" />
            <span>Download Action Brief (PDF)</span>
          </button>
        </div>
      </header>

      {/* Dataset-Derived Baselines Strip */}
      <section className="bg-white rounded-xl border border-slate-200/80 shadow-xs p-5">
        <h2 className="text-xs font-semibold text-slate-500 mb-3">
          Calculated Dataset Baselines for KPI Monitoring (Derived from Active Population)
        </h2>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
          <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200/70">
            <span className="text-slate-500 block">Overall Attrition Baseline</span>
            <span className="mt-1 block text-xl font-display font-bold text-slate-900 tabular-nums">
              {kpis.overallAttritionRate.toFixed(2)}%
            </span>
          </div>
          <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200/70">
            <span className="text-slate-500 block">Voluntary Attrition Baseline</span>
            <span className="mt-1 block text-xl font-display font-bold text-[#2563EB] tabular-nums">
              {volRate.toFixed(2)}%
            </span>
          </div>
          <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200/70">
            <span className="text-slate-500 block">
              Top Dept ({topDept?.label ?? 'N/A'})
            </span>
            <span className="mt-1 block text-xl font-display font-bold text-red-600 tabular-nums">
              {topDept ? `${topDept.attritionRate.toFixed(2)}%` : 'N/A'}
            </span>
          </div>
          <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200/70">
            <span className="text-slate-500 block">Strong Performer Attrition</span>
            <span className="mt-1 block text-xl font-display font-bold text-[#14B8A6] tabular-nums">
              {strongPerformers.strongPerformerAttritionRate.toFixed(2)}%
            </span>
          </div>
        </div>
      </section>

      {/* Three Priority Cards */}
      {story.recommendations.length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-200/80 p-8 text-center text-sm text-slate-500">
          No records match the current filter selection. Clear filters to generate recommendations.
        </div>
      ) : (
        <section className="space-y-4">
          {story.recommendations.map((rec, idx) => (
            <article
              key={rec.id}
              className="bg-white rounded-xl border border-slate-200/80 shadow-xs p-6 space-y-5"
            >
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200/80 pb-4">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-lg bg-slate-900 text-white font-display font-bold text-sm flex items-center justify-center shrink-0 tabular-nums">
                    0{idx + 1}
                  </div>
                  <div>
                    <h2 className="text-base font-display font-semibold text-slate-900">
                      {rec.category}
                    </h2>
                    <p className="text-xs text-slate-500">{rec.businessIssue}</p>
                  </div>
                </div>

                <span
                  className={`px-2.5 py-1 rounded-md border text-xs font-semibold ${PRIORITY_STYLES[rec.priority]}`}
                >
                  {rec.priority} Priority
                </span>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 text-xs leading-relaxed">
                <div className="space-y-3">
                  <div>
                    <h3 className="font-semibold text-slate-900 mb-1 flex items-center gap-1.5">
                      <ClipboardCheck className="w-3.5 h-3.5 text-[#2563EB]" />
                      <span>Evidence from Dataset</span>
                    </h3>
                    <p className="text-slate-600">{rec.supportingEvidence}</p>
                  </div>

                  <div>
                    <h3 className="font-semibold text-slate-900 mb-1 flex items-center gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#14B8A6]" />
                      <span>Proposed Organizational Intervention</span>
                    </h3>
                    <p className="text-slate-700">{rec.recommendedAction}</p>
                  </div>
                </div>

                <div className="space-y-3 lg:border-l lg:border-slate-200/80 lg:pl-6">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="p-3 rounded-lg bg-slate-50 border border-slate-200/70">
                      <span className="text-slate-500 flex items-center gap-1.5 font-medium">
                        <Users className="w-3.5 h-3.5 text-slate-600" />
                        Responsible HR Function
                      </span>
                      <span className="mt-1 block font-semibold text-slate-900">
                        {rec.responsibleFunction}
                      </span>
                    </div>

                    <div className="p-3 rounded-lg bg-slate-50 border border-slate-200/70">
                      <span className="text-slate-500 flex items-center gap-1.5 font-medium">
                        <CalendarClock className="w-3.5 h-3.5 text-slate-600" />
                        Suggested Monitoring Period
                      </span>
                      <span className="mt-1 block font-semibold text-slate-900">
                        {rec.monitoringPeriod}
                      </span>
                    </div>
                  </div>

                  <div className="p-3.5 rounded-lg bg-blue-50/50 border border-blue-200/70 space-y-1.5">
                    <div className="flex items-center gap-1.5 font-semibold text-slate-900">
                      <Target className="w-3.5 h-3.5 text-[#2563EB]" />
                      <span>KPI to Monitor: {rec.successKpi}</span>
                    </div>
                    <p className="text-slate-700 tabular-nums">
                      <strong>Dataset Baseline:</strong> {rec.baselineValue}
                    </p>
                    <p className="text-slate-600">
                      <strong>Suggested Target-Setting Proposal:</strong> {rec.suggestedTargetMethod}
                    </p>
                  </div>
                </div>
              </div>
            </article>
          ))}
        </section>
      )}
    </div>
  );
};
