import React, { useEffect, useMemo, useState } from 'react';
import { DepartmentAttritionChart, ExitReasonsChart } from '../components/Charts';
import type { AnalyticsResult } from '../types/hr';
import { isScopedExit } from '../utils/analyticsEngine';
import type { FilterState } from '../types/hr';

interface DepartmentAnalysisPageProps {
  analytics: AnalyticsResult;
  filters: FilterState;
}

export const DepartmentAnalysisPage: React.FC<DepartmentAnalysisPageProps> = ({
  analytics,
  filters,
}) => {
  const { byDepartment, population, departmentReasonMatrix, kpis } = analytics;
  const [selectedDept, setSelectedDept] = useState<string>('');

  useEffect(() => {
    if (byDepartment.length > 0 && !byDepartment.some((d) => d.label === selectedDept)) {
      setSelectedDept(byDepartment[0].label);
    } else if (byDepartment.length === 0) {
      setSelectedDept('');
    }
  }, [byDepartment, selectedDept]);

  const deptSpotlight = useMemo(() => {
    if (!selectedDept) return null;
    const deptRows = population.filter((r) => r.Department === selectedDept);
    const deptExits = deptRows.filter((r) => isScopedExit(r, filters));
    const metric = byDepartment.find((d) => d.label === selectedDept);

    const levelCounts = ['L1 Entry', 'L2 Executive', 'L3 Manager', 'L4 Senior Manager'].map((lvl) => {
      const sub = deptRows.filter((r) => r.Job_Level === lvl);
      const ex = sub.filter((r) => isScopedExit(r, filters)).length;
      return {
        level: lvl,
        headcount: sub.length,
        exits: ex,
        rate: sub.length > 0 ? (ex / sub.length) * 100 : 0,
      };
    });

    const reasonCounts = new Map<string, number>();
    let blankCount = 0;
    for (const r of deptExits) {
      const reason = r.Exit_Reason.trim();
      if (!reason) blankCount += 1;
      else reasonCounts.set(reason, (reasonCounts.get(reason) ?? 0) + 1);
    }
    const recordedTotal = deptExits.length - blankCount;
    const reasons = Array.from(reasonCounts.entries())
      .map(([reason, count]) => ({
        reason,
        count,
        shareOfExits: deptExits.length > 0 ? (count / deptExits.length) * 100 : 0,
        shareOfRecordedReasons: recordedTotal > 0 ? (count / recordedTotal) * 100 : 0,
        isBlank: false,
      }))
      .sort((a, b) => b.count - a.count);

    if (blankCount > 0) {
      reasons.push({
        reason: 'Not Recorded (Blank)',
        count: blankCount,
        shareOfExits: deptExits.length > 0 ? (blankCount / deptExits.length) * 100 : 0,
        shareOfRecordedReasons: 0,
        isBlank: true,
      });
    }

    const otYes = deptRows.filter((r) => r.Overtime === 'Yes');
    const otYesEx = otYes.filter((r) => isScopedExit(r, filters)).length;
    const otNo = deptRows.filter((r) => r.Overtime === 'No');
    const otNoEx = otNo.filter((r) => isScopedExit(r, filters)).length;

    return {
      metric,
      levelCounts,
      reasons,
      otYesRate: otYes.length > 0 ? (otYesEx / otYes.length) * 100 : 0,
      otYesCount: otYes.length,
      otYesEx,
      otNoRate: otNo.length > 0 ? (otNoEx / otNo.length) * 100 : 0,
      otNoCount: otNo.length,
      otNoEx,
    };
  }, [selectedDept, population, byDepartment, filters]);

  return (
    <div className="space-y-6">
      <header className="bg-white rounded-xl border border-slate-200/80 shadow-xs p-5">
        <h1 className="text-lg font-display font-bold text-slate-900">Department Analysis</h1>
        <p className="mt-1 text-xs text-slate-500">
          Compare department headcount, exit volumes, attrition rates, compensation averages, and top separation drivers.
        </p>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-5">
          <DepartmentAttritionChart data={byDepartment} heightClass="h-80" />
        </div>

        {/* Department Summary Table */}
        <div className="lg:col-span-7 bg-white rounded-xl border border-slate-200/80 shadow-xs overflow-hidden flex flex-col">
          <div className="px-5 py-4 border-b border-slate-200/80 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-display font-semibold text-slate-900">
                Department Performance & Attrition Scorecard
              </h2>
              <p className="text-xs text-slate-500">
                Click any department row to inspect its level & reason breakdown below
              </p>
            </div>
            <span className="text-xs text-slate-500 tabular-nums">
              Org Avg: {kpis.overallAttritionRate.toFixed(2)}%
            </span>
          </div>

          <div className="overflow-x-auto flex-1">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-slate-500 font-medium">
                  <th className="py-2.5 px-4">Department</th>
                  <th className="py-2.5 px-3 text-right">Headcount</th>
                  <th className="py-2.5 px-3 text-right">Exits</th>
                  <th className="py-2.5 px-3 text-right">Vol / Invol</th>
                  <th className="py-2.5 px-3 text-right">Attrition Rate</th>
                  <th className="py-2.5 px-4 text-right">Avg Sat (1–5)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {byDepartment.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-slate-500">
                      No departments match the active filter selection.
                    </td>
                  </tr>
                ) : (
                  byDepartment.map((dept) => {
                    const isSelected = dept.label === selectedDept;
                    const aboveAvg = dept.attritionRate > kpis.overallAttritionRate;
                    return (
                      <tr
                        key={dept.label}
                        onClick={() => setSelectedDept(dept.label)}
                        className={`cursor-pointer transition-colors ${
                          isSelected ? 'bg-blue-50/70' : 'hover:bg-slate-50'
                        }`}
                      >
                        <td className="py-2.5 px-4 font-medium text-slate-900">{dept.label}</td>
                        <td className="py-2.5 px-3 text-right tabular-nums text-slate-700">
                          {dept.headcount.toLocaleString()}
                        </td>
                        <td className="py-2.5 px-3 text-right tabular-nums text-slate-700">
                          {dept.exits.toLocaleString()}
                        </td>
                        <td className="py-2.5 px-3 text-right tabular-nums text-slate-500">
                          {dept.voluntaryExits} / {dept.involuntaryExits}
                        </td>
                        <td
                          className={`py-2.5 px-3 text-right tabular-nums font-semibold ${
                            aboveAvg ? 'text-red-600' : 'text-emerald-700'
                          }`}
                        >
                          {dept.attritionRate.toFixed(2)}%
                        </td>
                        <td className="py-2.5 px-4 text-right tabular-nums text-slate-600">
                          {dept.avgSatisfaction !== null ? dept.avgSatisfaction.toFixed(2) : 'N/A'}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Interactive Department Deep-Dive */}
      {deptSpotlight && deptSpotlight.metric && (
        <section className="bg-white rounded-xl border border-slate-200/80 shadow-xs p-5 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200/80 pb-4">
            <div>
              <h2 className="text-base font-display font-semibold text-slate-900">
                Department Deep-Dive: {selectedDept}
              </h2>
              <p className="text-xs text-slate-500">
                {deptSpotlight.metric.headcount.toLocaleString()} employees · {deptSpotlight.metric.exits.toLocaleString()} exits · {deptSpotlight.metric.attritionRate.toFixed(2)}% attrition rate
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {byDepartment.map((d) => (
                <button
                  key={d.label}
                  type="button"
                  onClick={() => setSelectedDept(d.label)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                    selectedDept === d.label
                      ? 'bg-[#2563EB] text-white'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  {d.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-6 space-y-4">
              <div>
                <h3 className="text-xs font-semibold text-slate-900 mb-2">
                  Attrition by Job Level within {selectedDept}
                </h3>
                <div className="overflow-x-auto border border-slate-200/80 rounded-lg">
                  <table className="w-full text-xs text-left border-collapse">
                    <thead>
                      <tr className="bg-slate-50 text-slate-500 border-b border-slate-200">
                        <th className="py-2 px-3">Job Level</th>
                        <th className="py-2 px-3 text-right">Headcount</th>
                        <th className="py-2 px-3 text-right">Exits</th>
                        <th className="py-2 px-3 text-right">Attrition Rate</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {deptSpotlight.levelCounts.map((row) => (
                        <tr key={row.level}>
                          <td className="py-2 px-3 font-medium text-slate-800">{row.level}</td>
                          <td className="py-2 px-3 text-right tabular-nums">{row.headcount}</td>
                          <td className="py-2 px-3 text-right tabular-nums">{row.exits}</td>
                          <td className="py-2 px-3 text-right tabular-nums font-semibold text-[#2563EB]">
                            {row.rate.toFixed(2)}%
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200/70">
                  <span className="text-slate-500 block">Overtime = Yes Attrition</span>
                  <span className="mt-1 block text-lg font-display font-bold text-slate-900 tabular-nums">
                    {deptSpotlight.otYesRate.toFixed(2)}%
                  </span>
                  <span className="text-[11px] text-slate-500 tabular-nums">
                    {deptSpotlight.otYesEx} / {deptSpotlight.otYesCount} employees
                  </span>
                </div>
                <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200/70">
                  <span className="text-slate-500 block">Overtime = No Attrition</span>
                  <span className="mt-1 block text-lg font-display font-bold text-slate-900 tabular-nums">
                    {deptSpotlight.otNoRate.toFixed(2)}%
                  </span>
                  <span className="text-[11px] text-slate-500 tabular-nums">
                    {deptSpotlight.otNoEx} / {deptSpotlight.otNoCount} employees
                  </span>
                </div>
              </div>
            </div>

            <div className="lg:col-span-6">
              <ExitReasonsChart
                title={`Exit Reasons in ${selectedDept}`}
                subtitle="Count and percentage of department exits"
                data={deptSpotlight.reasons}
                heightClass="h-64"
              />
            </div>
          </div>
        </section>
      )}

      {/* Top Reason Matrix Across Departments */}
      <section className="bg-white rounded-xl border border-slate-200/80 shadow-xs overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200/80">
          <h2 className="text-sm font-display font-semibold text-slate-900">
            Leading Recorded Exit Reason by Department
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/70 border-b border-slate-200 text-slate-500 font-medium">
                <th className="py-2.5 px-4">Department</th>
                <th className="py-2.5 px-4 text-right">Total Exits</th>
                <th className="py-2.5 px-4">Top Recorded Exit Reason</th>
                <th className="py-2.5 px-4">Reason Breakdown</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {departmentReasonMatrix.map((row) => {
                const breakdown = Object.entries(row.reasons)
                  .sort((a, b) => b[1] - a[1])
                  .map(([r, c]) => `${r}: ${c}`)
                  .join(' · ');
                return (
                  <tr key={row.department} className="hover:bg-slate-50/70">
                    <td className="py-2.5 px-4 font-medium text-slate-900">{row.department}</td>
                    <td className="py-2.5 px-4 text-right tabular-nums text-slate-700">{row.totalExits}</td>
                    <td className="py-2.5 px-4 font-medium text-[#2563EB]">{row.topReason}</td>
                    <td className="py-2.5 px-4 text-slate-600">{breakdown || 'No exits'}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
