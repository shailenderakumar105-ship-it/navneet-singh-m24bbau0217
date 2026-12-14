import React from 'react';
import { ArrowRight, BookOpen, CheckCircle2, FileText, RefreshCw, ShieldCheck } from 'lucide-react';
import type { StoryOutput } from '../types/hr';

interface StoryDeskProps {
  story: StoryOutput;
  onRegenerate: () => void;
  onDownloadStoryPdf: () => void;
  onOpenRecommendations?: () => void;
}

const PRIORITY_TONE: Record<'High' | 'Medium' | 'Low', string> = {
  High: 'text-red-700 bg-red-50 border-red-200',
  Medium: 'text-amber-700 bg-amber-50 border-amber-200',
  Low: 'text-emerald-700 bg-emerald-50 border-emerald-200',
};

export const StoryDesk: React.FC<StoryDeskProps> = ({
  story,
  onRegenerate,
  onDownloadStoryPdf,
  onOpenRecommendations,
}) => {
  return (
    <section className="bg-white rounded-xl border border-slate-200/80 shadow-xs overflow-hidden">
      {/* Header Strip */}
      <div className="px-6 py-4 border-b border-slate-200/80 flex flex-wrap items-center justify-between gap-4 bg-slate-50/60">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-9 h-9 rounded-lg bg-[#2563EB]/10 text-[#2563EB] flex items-center justify-center shrink-0">
            <BookOpen className="w-4.5 h-4.5" />
          </div>
          <div className="min-w-0">
            <h2 className="text-base font-display font-semibold text-slate-900">
              Executive Story Desk: Context → Insight → Action
            </h2>
            <p className="text-xs text-slate-500 truncate">
              Scope: {story.filterSummary} · Updated {story.generatedAt}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onRegenerate}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50 hover:text-slate-900 transition-colors"
          >
            <RefreshCw className="w-3.5 h-3.5 text-[#2563EB]" />
            <span>Generate Updated Story</span>
          </button>

          <button
            type="button"
            onClick={onDownloadStoryPdf}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-slate-900 text-white text-xs font-medium hover:bg-slate-800 transition-colors"
          >
            <FileText className="w-3.5 h-3.5" />
            <span>Download Story PDF</span>
          </button>
        </div>
      </div>

      {/* Narrative Columns */}
      <div className="p-6 space-y-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* CONTEXT */}
          <div className="lg:col-span-5 space-y-3">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#2563EB]">
              <span>01. Context</span>
              <span aria-hidden="true" className="text-slate-300">·</span>
              <span className="font-normal text-slate-500">What is happening</span>
            </div>
            <div className="space-y-3 text-sm leading-relaxed text-slate-700">
              {story.contextParagraphs.map((para, i) => (
                <p key={i}>{para}</p>
              ))}
            </div>
          </div>

          {/* INSIGHT */}
          <div className="lg:col-span-7 lg:border-l lg:border-slate-200/80 lg:pl-6 space-y-3">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#14B8A6]">
              <span>02. Insight</span>
              <span aria-hidden="true" className="text-slate-300">·</span>
              <span className="font-normal text-slate-500">Observed associations (not causal proof)</span>
            </div>

            {story.insightPoints.length === 0 ? (
              <p className="text-sm text-slate-500">
                No workforce records match the active filter criteria.
              </p>
            ) : (
              <ul className="space-y-2.5 text-sm leading-relaxed text-slate-700">
                {story.insightPoints.map((pt, idx) => (
                  <li key={idx} className="pb-2.5 border-b border-slate-100 last:border-b-0 last:pb-0">
                    <span className="font-semibold text-slate-900">{pt.label}: </span>
                    <span>{pt.detail}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        {/* ACTION */}
        <div className="pt-5 border-t border-slate-200/80 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-900">
              <span>03. Action</span>
              <span aria-hidden="true" className="text-slate-300">·</span>
              <span className="font-normal text-slate-500">
                Prioritized HR interventions grounded in dataset evidence
              </span>
            </div>

            {onOpenRecommendations && story.recommendations.length > 0 && (
              <button
                type="button"
                onClick={onOpenRecommendations}
                className="inline-flex items-center gap-1 text-xs font-medium text-[#2563EB] hover:underline"
              >
                <span>Open Full Action Plan</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {story.recommendations.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {story.recommendations.map((rec, index) => (
                <div
                  key={rec.id}
                  className="p-4 rounded-xl bg-slate-50/70 border border-slate-200/80 flex flex-col justify-between space-y-3"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-medium text-slate-500 tabular-nums">
                        Action 0{index + 1}
                      </span>
                      <span
                        className={`text-[11px] font-semibold px-2 py-0.5 rounded-md border ${PRIORITY_TONE[rec.priority]}`}
                      >
                        {rec.priority} Priority
                      </span>
                    </div>

                    <h3 className="text-sm font-display font-semibold text-slate-900 leading-snug">
                      {rec.category}
                    </h3>

                    <p className="text-xs text-slate-600 leading-relaxed">
                      <span className="font-medium text-slate-800">Pattern: </span>
                      {rec.identifiedPattern}
                    </p>

                    <p className="text-xs text-slate-600 leading-relaxed">
                      <span className="font-medium text-slate-800">Evidence: </span>
                      {rec.supportingEvidence}
                    </p>

                    <p className="text-xs text-slate-700 leading-relaxed pt-1 border-t border-slate-200/70">
                      <span className="font-semibold text-slate-900">Action: </span>
                      {rec.recommendedAction}
                    </p>
                  </div>

                  <div className="pt-2.5 border-t border-slate-200/70 text-[11px] text-slate-500 space-y-1">
                    <div className="flex items-start gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#14B8A6] shrink-0 mt-0.5" />
                      <span>
                        <strong className="text-slate-700">KPI:</strong> {rec.successKpi}
                      </span>
                    </div>
                    <div>
                      <strong className="text-slate-700">Monitoring:</strong> {rec.monitoringPeriod}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Governance Notice */}
        <div className="flex items-start gap-2 pt-3 border-t border-slate-100 text-xs text-slate-500">
          <ShieldCheck className="w-4 h-4 text-[#14B8A6] shrink-0 mt-0.5" />
          <p>{story.governanceNote}</p>
        </div>
      </div>
    </section>
  );
};
