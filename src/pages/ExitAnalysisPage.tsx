import React from 'react';
import {
  ExitReasonsChart,
  ExitTypeDonutChart,
  GroupRateBarChart,
  MonthlyExitTrendChart,
} from '../components/Charts';
import type { AnalyticsResult } from '../types/hr';

interface ExitAnalysisPageProps {
  analytics: AnalyticsResult;
  reportingPeriod: string;
}

export const ExitAnalysisPage: React.FC<ExitAnalysisPageProps> = ({
  analytics,
  reportingPeriod,
}) => {
  const {
    kpis,
    exitReasons,
    departmentReasonMatrix,
    byLocation,
    monthlyTrend,
    strongPerformers,
  } = analytics;

  return (
    <div className="space-y-6">
      <header className="bg-white rounded-xl border border-slate-200/80 shadow-xs p-5">
        <h1 className="text-lg font-display font-bold text-slate-900">Exit Analysis</h1>
        <p className="mt-1 text-xs text-slate-500">
          Detailed inspection of separation types, recorded exit reasons, geographic exit patterns, monthly trends, and strong performer exit drivers ({kpis.totalExits.toLocaleString()} total exits).
        </p>
      </header>

      {/* Voluntary vs Involuntary & Exit Reasons */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-5">
          <ExitTypeDonutChart
            voluntary={kpis.voluntaryExits}
            involuntary={kpis.involuntaryExits}
            heightClass="h-72"
          />
        </div>
        <div className="lg:col-span-7">
          <ExitReasonsChart data={exitReasons} heightClass="h-72" />
        </div>
      </section>

      {/* Exit Reasons Exact Table */}
      <section className="bg-white rounded-xl border border-slate-200/80 shadow-xs overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200/80 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-display font-semibold text-slate-900">
              Exit Reasons Breakdown (Exact Counts & Percentages)
            </h2>
            <p className="text-xs text-slate-500">
              Blank exit reasons, if any, are separated as &ldquo;Not Recorded (Blank)&rdquo; and never attributed to a specific cause.
            </p>
          </div>
          <span className="text-xs text-slate-500 tabular-nums">
            Total Exits: {kpis.totalExits.toLocaleString()}
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/70 border-b border-slate-200 text-slate-500 font-medium">
                <th className="py-2.5 px-4">Recorded Exit Reason</th>
                <th className="py-2.5 px-4 text-right">Exit Count</th>
                <th className="py-2.5 px-4 text-right">Share of Total Exits</th>
                <th className="py-2.5 px-4 text-right">Share of Recorded Reasons</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {exitReasons.length === 0 ? (
                <tr>
                  <td colSpan={4} className="py-8 text-center text-slate-500">
                    No exits recorded in the active selection.
                  </td>
                </tr>
              ) : (
                exitReasons.map((item) => (
                  <tr key={item.reason} className="hover:bg-slate-50/70">
                    <td className="py-2.5 px-4 font-medium text-slate-900">{item.reason}</td>
                    <td className="py-2.5 px-4 text-right tabular-nums text-slate-700">
                      {item.count.toLocaleString()}
                    </td>
                    <td className="py-2.5 px-4 text-right tabular-nums font-semibold text-[#2563EB]">
                      {item.shareOfExits.toFixed(2)}%
                    </td>
                    <td className="py-2.5 px-4 text-right tabular-nums text-slate-600">
                      {item.isBlank ? 'Excluded (Blank)' : `${item.shareOfRecordedReasons.toFixed(2)}%`}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Location-wise Exits & Monthly Exit Trends */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <GroupRateBarChart
          title="Location-wise Attrition & Exits"
          subtitle="Attrition rate (%) across office locations"
          data={byLocation}
          color="#2563EB"
          highlightHighest
          heightClass="h-72"
        />
        <MonthlyExitTrendChart
          data={monthlyTrend}
          reportingPeriod={reportingPeriod}
          heightClass="h-72"
        />
      </section>

      {/* Department-wise Exit Reasons + Strong Performer Exit Reasons */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-6 bg-white rounded-xl border border-slate-200/80 shadow-xs overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200/80">
            <h2 className="text-sm font-display font-semibold text-slate-900">
              Department-wise Exit Reasons Summary
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left border-collapse">
              <thead>
                <tr className="bg-slate-50/70 border-b border-slate-200 text-slate-500 font-medium">
                  <th className="py-2.5 px-4">Department</th>
                  <th className="py-2.5 px-3 text-right">Exits</th>
                  <th className="py-2.5 px-4">Leading Reason</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {departmentReasonMatrix.map((row) => (
                  <tr key={row.department} className="hover:bg-slate-50/70">
                    <td className="py-2.5 px-4 font-medium text-slate-900">{row.department}</td>
                    <td className="py-2.5 px-3 text-right tabular-nums">{row.totalExits}</td>
                    <td className="py-2.5 px-4 text-slate-700">
                      <span className="font-medium text-[#2563EB]">{row.topReason}</span>
                      {row.totalExits > 0 && row.reasons[row.topReason] ? (
                        <span className="text-slate-500 tabular-nums">
                          {' '}
                          ({row.reasons[row.topReason]} / {((row.reasons[row.topReason] / row.totalExits) * 100).toFixed(2)}%)
                        </span>
                      ) : null}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="lg:col-span-6">
          <ExitReasonsChart
            title="Strong Performer Exit Reasons (Performance Rating 4–5)"
            subtitle={`${strongPerformers.strongPerformersLeft} strong performers left (${strongPerformers.strongPerformerAttritionRate.toFixed(2)}% rate)`}
            data={strongPerformers.exitReasons}
            heightClass="h-72"
          />
        </div>
      </section>
    </div>
  );
};
