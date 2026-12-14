import React from 'react';
import { Award, ShieldAlert } from 'lucide-react';
import { ExitReasonsChart, GroupRateBarChart, PayByLevelChart } from '../components/Charts';
import type { AnalyticsResult } from '../types/hr';

interface EmployeeInsightsPageProps {
  analytics: AnalyticsResult;
}

export const EmployeeInsightsPage: React.FC<EmployeeInsightsPageProps> = ({ analytics }) => {
  const {
    byOvertime,
    byJobSatisfaction,
    byWorkLifeBalance,
    byManagerRating,
    byTenureGroup,
    byPromotionGap,
    payAndPromotion,
    strongPerformers,
  } = analytics;

  const otYes = byOvertime.find((x) => x.label === 'Yes');
  const otNo = byOvertime.find((x) => x.label === 'No');

  return (
    <div className="space-y-6">
      <header className="bg-white rounded-xl border border-slate-200/80 shadow-xs p-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="text-lg font-display font-bold text-slate-900">
              Employee Insights & Workforce Associations (Questions A–H)
            </h1>
            <p className="mt-1 text-xs text-slate-500">
              Evidence-based examination of overtime, satisfaction, work-life balance, manager ratings, pay, tenure, promotion intervals, and strong performer attrition.
            </p>
          </div>
        </div>
        <div className="mt-3 flex items-start gap-2 text-xs text-slate-600 bg-slate-50 border border-slate-200/70 rounded-lg p-3">
          <ShieldAlert className="w-4 h-4 text-[#2563EB] shrink-0 mt-0.5" />
          <p>
            <strong>Analytical Governance:</strong> Patterns shown below represent observed statistical associations within the active dataset—not proof of causation. Demographic attributes (Gender and Age) are excluded from evaluative comparisons or recommendations.
          </p>
        </div>
      </header>

      {/* A & B: Overtime + Job Satisfaction */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="space-y-4">
          <div className="bg-white rounded-xl border border-slate-200/80 shadow-xs p-5 space-y-3">
            <h2 className="text-sm font-display font-semibold text-slate-900">
              A. How are overtime and attrition associated?
            </h2>
            <p className="text-xs text-slate-600 leading-relaxed">
              {otYes && otNo ? (
                <>
                  Employees working overtime (<strong>{otYes.headcount.toLocaleString()}</strong> staff) recorded{' '}
                  <strong>{otYes.exits.toLocaleString()}</strong> exits (
                  <strong className="text-red-600">{otYes.attritionRate.toFixed(2)}%</strong>), compared with{' '}
                  <strong>{otNo.exits.toLocaleString()}</strong> exits among{' '}
                  <strong>{otNo.headcount.toLocaleString()}</strong> non-overtime staff (
                  <strong className="text-emerald-700">{otNo.attritionRate.toFixed(2)}%</strong>)—an observed difference of{' '}
                  <strong>{(otYes.attritionRate - otNo.attritionRate).toFixed(2)} percentage points</strong>.
                </>
              ) : (
                'Select both Overtime = Yes and No segments to compare their attrition rates.'
              )}
            </p>
          </div>
          <GroupRateBarChart
            title="Overtime vs. Attrition Rate"
            subtitle="Comparison of Overtime = Yes and Overtime = No"
            data={byOvertime}
            color="#2563EB"
            highlightHighest
            heightClass="h-56"
          />
        </div>

        <div className="space-y-4">
          <div className="bg-white rounded-xl border border-slate-200/80 shadow-xs p-5 space-y-3">
            <h2 className="text-sm font-display font-semibold text-slate-900">
              B. How is job satisfaction related to attrition?
            </h2>
            <p className="text-xs text-slate-600 leading-relaxed">
              Attrition rates across ratings 1–5:{' '}
              {byJobSatisfaction.map((g, idx) => (
                <span key={g.label}>
                  {idx > 0 ? ' · ' : ''}
                  <strong>Rating {g.label}:</strong> {g.attritionRate.toFixed(2)}% ({g.exits}/{g.headcount})
                </span>
              ))}
              . Lower satisfaction scores (1–2) show elevated attrition association compared with mid-to-high ratings.
            </p>
          </div>
          <GroupRateBarChart
            title="Job Satisfaction (1–5) vs. Attrition Rate"
            subtitle="1 = Lowest satisfaction, 5 = Highest satisfaction"
            data={byJobSatisfaction}
            color="#14B8A6"
            highlightHighest
            heightClass="h-56"
          />
        </div>
      </section>

      {/* C & D: Work-Life Balance + Manager Ratings */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="space-y-4">
          <div className="bg-white rounded-xl border border-slate-200/80 shadow-xs p-5 space-y-2">
            <h2 className="text-sm font-display font-semibold text-slate-900">
              C. How is work-life balance related to attrition?
            </h2>
            <p className="text-xs text-slate-600 leading-relaxed">
              {byWorkLifeBalance.map((g, idx) => (
                <span key={g.label}>
                  {idx > 0 ? ' · ' : ''}
                  <strong>WLB {g.label}:</strong> {g.attritionRate.toFixed(2)}% ({g.exits}/{g.headcount})
                </span>
              ))}
            </p>
          </div>
          <GroupRateBarChart
            title="Work-Life Balance (1–5) vs. Attrition Rate"
            subtitle="1 = Lowest balance, 5 = Highest balance"
            data={byWorkLifeBalance}
            color="#2563EB"
            highlightHighest
            heightClass="h-56"
          />
        </div>

        <div className="space-y-4">
          <div className="bg-white rounded-xl border border-slate-200/80 shadow-xs p-5 space-y-2">
            <h2 className="text-sm font-display font-semibold text-slate-900">
              D. How are manager ratings related to attrition?
            </h2>
            <p className="text-xs text-slate-600 leading-relaxed">
              {byManagerRating.map((g, idx) => (
                <span key={g.label}>
                  {idx > 0 ? ' · ' : ''}
                  <strong>Mgr {g.label}:</strong> {g.attritionRate.toFixed(2)}% ({g.exits}/{g.headcount})
                </span>
              ))}
            </p>
          </div>
          <GroupRateBarChart
            title="Manager Rating (1–5) vs. Attrition Rate"
            subtitle="1 = Lowest manager feedback, 5 = Highest manager feedback"
            data={byManagerRating}
            color="#14B8A6"
            highlightHighest
            heightClass="h-56"
          />
        </div>
      </section>

      {/* E: Pay (CTC) + G: Promotion Gap */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 space-y-4">
          <div className="bg-white rounded-xl border border-slate-200/80 shadow-xs p-5 space-y-3">
            <h2 className="text-sm font-display font-semibold text-slate-900">
              E. How is pay (Annual CTC) associated with attrition?
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              <div className="p-3 rounded-lg bg-slate-50 border border-slate-200/70">
                <span className="text-slate-500 block">Leaver Mean CTC</span>
                <span className="mt-0.5 block font-bold text-slate-900 tabular-nums">
                  {payAndPromotion.leaverAvgCTC !== null ? `₹${payAndPromotion.leaverAvgCTC.toFixed(2)}L` : 'N/A'}
                </span>
              </div>
              <div className="p-3 rounded-lg bg-slate-50 border border-slate-200/70">
                <span className="text-slate-500 block">Retained Mean CTC</span>
                <span className="mt-0.5 block font-bold text-slate-900 tabular-nums">
                  {payAndPromotion.nonLeaverAvgCTC !== null ? `₹${payAndPromotion.nonLeaverAvgCTC.toFixed(2)}L` : 'N/A'}
                </span>
              </div>
              <div className="p-3 rounded-lg bg-slate-50 border border-slate-200/70">
                <span className="text-slate-500 block">Leaver Median CTC</span>
                <span className="mt-0.5 block font-bold text-slate-900 tabular-nums">
                  {payAndPromotion.leaverMedianCTC !== null ? `₹${payAndPromotion.leaverMedianCTC.toFixed(2)}L` : 'N/A'}
                </span>
              </div>
              <div className="p-3 rounded-lg bg-slate-50 border border-slate-200/70">
                <span className="text-slate-500 block">Retained Median CTC</span>
                <span className="mt-0.5 block font-bold text-slate-900 tabular-nums">
                  {payAndPromotion.nonLeaverMedianCTC !== null ? `₹${payAndPromotion.nonLeaverMedianCTC.toFixed(2)}L` : 'N/A'}
                </span>
              </div>
            </div>
            <p className="text-xs text-slate-500">
              Comparing within each Job Level below controls for seniority mix when assessing CTC differences between leavers and retained staff.
            </p>
          </div>
          <PayByLevelChart payAndPromotion={payAndPromotion} heightClass="h-64" />
        </div>

        <div className="lg:col-span-5 space-y-4">
          <div className="bg-white rounded-xl border border-slate-200/80 shadow-xs p-5 space-y-3">
            <h2 className="text-sm font-display font-semibold text-slate-900">
              G. Promotion Gap (Years Since Promotion)
            </h2>
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="p-3 rounded-lg bg-slate-50 border border-slate-200/70">
                <span className="text-slate-500 block">Leaver Mean Gap</span>
                <span className="mt-0.5 block font-bold text-slate-900 tabular-nums">
                  {payAndPromotion.leaverAvgPromoGap !== null ? `${payAndPromotion.leaverAvgPromoGap.toFixed(2)} yrs` : 'N/A'}
                </span>
                <span className="text-[11px] text-slate-500 tabular-nums">
                  Median: {payAndPromotion.leaverMedianPromoGap !== null ? `${payAndPromotion.leaverMedianPromoGap.toFixed(2)} yrs` : 'N/A'}
                </span>
              </div>
              <div className="p-3 rounded-lg bg-slate-50 border border-slate-200/70">
                <span className="text-slate-500 block">Retained Mean Gap</span>
                <span className="mt-0.5 block font-bold text-slate-900 tabular-nums">
                  {payAndPromotion.nonLeaverAvgPromoGap !== null ? `${payAndPromotion.nonLeaverAvgPromoGap.toFixed(2)} yrs` : 'N/A'}
                </span>
                <span className="text-[11px] text-slate-500 tabular-nums">
                  Median: {payAndPromotion.nonLeaverMedianPromoGap !== null ? `${payAndPromotion.nonLeaverMedianPromoGap.toFixed(2)} yrs` : 'N/A'}
                </span>
              </div>
            </div>
          </div>
          <GroupRateBarChart
            title="Attrition by Years Since Promotion"
            subtitle="Grouped promotion interval breakdown"
            data={byPromotionGap}
            color="#14B8A6"
            highlightHighest
            heightClass="h-64"
          />
        </div>
      </section>

      {/* F: Tenure Analysis */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-5 bg-white rounded-xl border border-slate-200/80 shadow-xs p-5 space-y-3">
          <h2 className="text-sm font-display font-semibold text-slate-900">
            F. How is tenure associated with attrition?
          </h2>
          <p className="text-xs text-slate-600 leading-relaxed">
            Employees are grouped into five standard tenure cohorts to reveal early-stage vs. tenured turnover patterns.
          </p>
          <div className="overflow-x-auto border border-slate-200/80 rounded-lg">
            <table className="w-full text-xs text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 text-slate-500 border-b border-slate-200">
                  <th className="py-2 px-3">Tenure Group</th>
                  <th className="py-2 px-3 text-right">Headcount</th>
                  <th className="py-2 px-3 text-right">Exits</th>
                  <th className="py-2 px-3 text-right">Attrition Rate</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {byTenureGroup.map((row) => (
                  <tr key={row.label}>
                    <td className="py-2 px-3 font-medium text-slate-800">{row.label}</td>
                    <td className="py-2 px-3 text-right tabular-nums">{row.headcount}</td>
                    <td className="py-2 px-3 text-right tabular-nums">{row.exits}</td>
                    <td className="py-2 px-3 text-right tabular-nums font-semibold text-[#2563EB]">
                      {row.attritionRate.toFixed(2)}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="lg:col-span-7">
          <GroupRateBarChart
            title="Attrition Rate by Tenure Group"
            subtitle="Comparing <1 yr, 1–3 yrs, 3–5 yrs, 5–10 yrs, and >10 yrs"
            data={byTenureGroup}
            color="#2563EB"
            highlightHighest
            heightClass="h-72"
          />
        </div>
      </section>

      {/* H: Strong Performer Attrition */}
      <section className="bg-white rounded-xl border border-slate-200/80 shadow-xs p-5 space-y-5">
        <div className="flex items-start justify-between gap-4 border-b border-slate-200/80 pb-4">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-blue-50 text-[#2563EB] flex items-center justify-center shrink-0">
              <Award className="w-4.5 h-4.5" />
            </div>
            <div>
              <h2 className="text-base font-display font-semibold text-slate-900">
                H. Strong Performer Attrition (Performance Rating 4 or 5)
              </h2>
              <p className="text-xs text-slate-500">
                Tracking retention of high-rated contributors and their primary recorded exit reasons
              </p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-xs">
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/70">
            <span className="text-slate-500 block">Strong Performers (4–5)</span>
            <span className="mt-1 block text-2xl font-display font-bold text-slate-900 tabular-nums">
              {strongPerformers.totalStrongPerformers.toLocaleString()}
            </span>
            <span className="text-[11px] text-slate-500 tabular-nums">
              {strongPerformers.shareOfWorkforce.toFixed(2)}% of population
            </span>
          </div>
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/70">
            <span className="text-slate-500 block">Strong Performers Who Left</span>
            <span className="mt-1 block text-2xl font-display font-bold text-red-600 tabular-nums">
              {strongPerformers.strongPerformersLeft.toLocaleString()}
            </span>
            <span className="text-[11px] text-slate-500 tabular-nums">
              {strongPerformers.voluntaryAmongStrongLeavers} Voluntary · {strongPerformers.involuntaryAmongStrongLeavers} Involuntary
            </span>
          </div>
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/70">
            <span className="text-slate-500 block">Strong Performer Attrition Rate</span>
            <span className="mt-1 block text-2xl font-display font-bold text-[#2563EB] tabular-nums">
              {strongPerformers.strongPerformerAttritionRate.toFixed(2)}%
            </span>
            <span className="text-[11px] text-slate-500">
              Exits / Total Strong Performers
            </span>
          </div>
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/70">
            <span className="text-slate-500 block">Ratings 1–3 Attrition Rate</span>
            <span className="mt-1 block text-2xl font-display font-bold text-slate-900 tabular-nums">
              {strongPerformers.otherPerformersAttritionRate.toFixed(2)}%
            </span>
            <span className="text-[11px] text-slate-500 tabular-nums">
              {strongPerformers.otherPerformersLeft} / {strongPerformers.otherPerformersTotal} employees
            </span>
          </div>
        </div>

        <ExitReasonsChart
          title="Exit Reasons Among Strong Performers Who Left (Ratings 4–5)"
          subtitle="Recorded separation drivers for high-rated leavers"
          data={strongPerformers.exitReasons}
          heightClass="h-64"
        />
      </section>
    </div>
  );
};
