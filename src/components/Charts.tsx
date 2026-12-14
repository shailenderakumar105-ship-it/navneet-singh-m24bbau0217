import React from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { GroupMetric, MonthlyTrendPoint, PayPromotionComparison, ReasonMetric } from '../types/hr';

interface ChartCardProps {
  title: string;
  subtitle?: string;
  reportChartName?: string;
  hasData: boolean;
  emptyMessage?: string;
  heightClass?: string;
  children: React.ReactNode;
}

export const ChartCard: React.FC<ChartCardProps> = ({
  title,
  subtitle,
  reportChartName,
  hasData,
  emptyMessage = 'No matching employee records for this chart.',
  heightClass = 'h-72',
  children,
}) => {
  return (
    <div
      data-report-chart={reportChartName}
      className="bg-white rounded-xl border border-slate-200/80 shadow-xs p-5 flex flex-col"
    >
      <div className="mb-4">
        <h3 className="text-sm font-display font-semibold text-slate-900">{title}</h3>
        {subtitle && <p className="mt-0.5 text-xs text-slate-500">{subtitle}</p>}
      </div>

      {hasData ? (
        <div className={`w-full ${heightClass}`}>{children}</div>
      ) : (
        <div className={`w-full ${heightClass} flex items-center justify-center border border-dashed border-slate-200 rounded-lg bg-slate-50/60 px-4 text-center`}>
          <p className="text-xs text-slate-500">{emptyMessage}</p>
        </div>
      )}
    </div>
  );
};

interface TooltipEntry {
  name?: string;
  value?: number;
  color?: string;
  payload?: Record<string, unknown>;
}

const CustomGroupTooltip: React.FC<{ active?: boolean; payload?: TooltipEntry[]; label?: string }> = ({
  active,
  payload,
  label,
}) => {
  if (!active || !payload || payload.length === 0) return null;
  const row = payload[0]?.payload as unknown as GroupMetric | undefined;
  if (!row) return null;

  return (
    <div className="bg-white border border-slate-200 rounded-lg shadow-md px-3.5 py-2.5 text-xs text-slate-700">
      <div className="font-semibold text-slate-900 mb-1">{label || row.label}</div>
      <div className="space-y-0.5 tabular-nums">
        <div className="flex justify-between gap-4">
          <span className="text-slate-500">Attrition Rate:</span>
          <span className="font-semibold text-[#2563EB]">{row.attritionRate.toFixed(2)}%</span>
        </div>
        <div className="flex justify-between gap-4">
          <span className="text-slate-500">Exits / Headcount:</span>
          <span className="font-medium text-slate-900">
            {row.exits.toLocaleString()} / {row.headcount.toLocaleString()}
          </span>
        </div>
        <div className="flex justify-between gap-4">
          <span className="text-slate-500">Voluntary / Involuntary:</span>
          <span>
            {row.voluntaryExits} / {row.involuntaryExits}
          </span>
        </div>
      </div>
    </div>
  );
};

export const DepartmentAttritionChart: React.FC<{ data: GroupMetric[]; heightClass?: string }> = ({
  data,
  heightClass = 'h-72',
}) => {
  return (
    <ChartCard
      title="Department-wise Attrition"
      subtitle="Attrition rate (%) and exit counts across departments"
      reportChartName="Department-wise Attrition"
      hasData={data.length > 0}
      heightClass={heightClass}
    >
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} layout="vertical" margin={{ top: 4, right: 24, left: 16, bottom: 4 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" horizontal={false} />
          <XAxis
            type="number"
            domain={[0, (max: number) => Math.max(10, Math.ceil(max * 1.15))]}
            tickFormatter={(v) => `${v}%`}
            tick={{ fontSize: 11, fill: '#64748B' }}
            axisLine={{ stroke: '#CBD5E1' }}
            tickLine={false}
          />
          <YAxis
            type="category"
            dataKey="label"
            width={118}
            tick={{ fontSize: 11, fill: '#334155' }}
            axisLine={false}
            tickLine={false}
          />
          <Tooltip content={<CustomGroupTooltip />} />
          <Bar dataKey="attritionRate" name="Attrition Rate (%)" radius={[0, 5, 5, 0]} maxBarSize={24}>
            {data.map((entry, idx) => (
              <Cell
                key={entry.label}
                fill={idx === 0 ? '#DC2626' : idx === 1 ? '#2563EB' : '#14B8A6'}
              />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </ChartCard>
  );
};

export const MonthlyExitTrendChart: React.FC<{
  data: MonthlyTrendPoint[];
  reportingPeriod: string;
  heightClass?: string;
}> = ({ data, reportingPeriod, heightClass = 'h-72' }) => {
  const hasAny = data.some((d) => d.totalExits > 0);
  return (
    <ChartCard
      title="Monthly Exit Trend"
      subtitle={`Separations by Exit_Date (${reportingPeriod})`}
      reportChartName="Monthly Exit Trend"
      hasData={data.length > 0 && hasAny}
      emptyMessage="No exits with valid Exit_Date values in the selected filter scope."
      heightClass={heightClass}
    >
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 8, right: 16, left: -8, bottom: 4 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
          <XAxis
            dataKey="monthLabel"
            tick={{ fontSize: 11, fill: '#64748B' }}
            axisLine={{ stroke: '#CBD5E1' }}
            tickLine={false}
          />
          <YAxis
            allowDecimals={false}
            tick={{ fontSize: 11, fill: '#64748B' }}
            axisLine={false}
            tickLine={false}
          />
          <Tooltip
            contentStyle={{
              backgroundColor: '#FFFFFF',
              borderColor: '#E2E8F0',
              borderRadius: '8px',
              fontSize: '12px',
            }}
          />
          <Legend wrapperStyle={{ fontSize: '11px' }} />
          <Line
            type="monotone"
            dataKey="totalExits"
            name="Total Exits"
            stroke="#2563EB"
            strokeWidth={2.5}
            dot={{ r: 3.5, fill: '#2563EB' }}
            activeDot={{ r: 5 }}
          />
          <Line
            type="monotone"
            dataKey="voluntaryExits"
            name="Voluntary"
            stroke="#14B8A6"
            strokeWidth={2}
            dot={{ r: 3, fill: '#14B8A6' }}
          />
          <Line
            type="monotone"
            dataKey="involuntaryExits"
            name="Involuntary"
            stroke="#D97706"
            strokeWidth={1.75}
            strokeDasharray="4 4"
            dot={{ r: 2.5, fill: '#D97706' }}
          />
        </LineChart>
      </ResponsiveContainer>
    </ChartCard>
  );
};

export const ExitTypeDonutChart: React.FC<{
  voluntary: number;
  involuntary: number;
  heightClass?: string;
}> = ({ voluntary, involuntary, heightClass = 'h-72' }) => {
  const total = voluntary + involuntary;
  const chartData = [
    { name: 'Voluntary', value: voluntary, color: '#2563EB' },
    { name: 'Involuntary', value: involuntary, color: '#F59E0B' },
  ].filter((d) => d.value > 0);

  return (
    <ChartCard
      title="Exit Type Distribution"
      subtitle="Voluntary vs. Involuntary separation share"
      reportChartName="Exit Type Distribution"
      hasData={total > 0}
      emptyMessage="No exits recorded in the selected filter scope."
      heightClass={heightClass}
    >
      <div className="flex flex-col sm:flex-row items-center h-full gap-4">
        <div className="w-full sm:w-3/5 h-full">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={chartData}
                dataKey="value"
                nameKey="name"
                innerRadius="56%"
                outerRadius="84%"
                paddingAngle={3}
              >
                {chartData.map((entry) => (
                  <Cell key={entry.name} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip
                formatter={(val) => {
                  const num = Number(val ?? 0);
                  const pct = total > 0 ? ((num / total) * 100).toFixed(2) : '0.00';
                  return [`${num.toLocaleString()} (${pct}%)`, 'Exits'];
                }}
                contentStyle={{
                  backgroundColor: '#FFFFFF',
                  borderColor: '#E2E8F0',
                  borderRadius: '8px',
                  fontSize: '12px',
                }}
              />
            </PieChart>
          </ResponsiveContainer>
        </div>

        <div className="w-full sm:w-2/5 space-y-3 text-xs">
          <div className="p-3 rounded-lg bg-slate-50 border border-slate-200/70">
            <div className="flex items-center justify-between">
              <span className="font-medium text-slate-700">Voluntary</span>
              <span className="font-semibold text-[#2563EB] tabular-nums">
                {total > 0 ? ((voluntary / total) * 100).toFixed(2) : '0.00'}%
              </span>
            </div>
            <div className="mt-1 text-slate-500 tabular-nums">{voluntary.toLocaleString()} exits</div>
          </div>

          <div className="p-3 rounded-lg bg-slate-50 border border-slate-200/70">
            <div className="flex items-center justify-between">
              <span className="font-medium text-slate-700">Involuntary</span>
              <span className="font-semibold text-amber-600 tabular-nums">
                {total > 0 ? ((involuntary / total) * 100).toFixed(2) : '0.00'}%
              </span>
            </div>
            <div className="mt-1 text-slate-500 tabular-nums">{involuntary.toLocaleString()} exits</div>
          </div>
        </div>
      </div>
    </ChartCard>
  );
};

export const JobLevelAttritionChart: React.FC<{ data: GroupMetric[]; heightClass?: string }> = ({
  data,
  heightClass = 'h-72',
}) => {
  return (
    <ChartCard
      title="Job Level Attrition"
      subtitle="Attrition rate (%) across organizational seniority bands"
      reportChartName="Job Level Attrition"
      hasData={data.length > 0}
      heightClass={heightClass}
    >
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 16, left: -8, bottom: 4 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
          <XAxis
            dataKey="label"
            tick={{ fontSize: 11, fill: '#334155' }}
            axisLine={{ stroke: '#CBD5E1' }}
            tickLine={false}
          />
          <YAxis
            tickFormatter={(v) => `${v}%`}
            tick={{ fontSize: 11, fill: '#64748B' }}
            axisLine={false}
            tickLine={false}
          />
          <Tooltip content={<CustomGroupTooltip />} />
          <Bar dataKey="attritionRate" name="Attrition Rate (%)" radius={[5, 5, 0, 0]} maxBarSize={48}>
            {data.map((entry, idx) => (
              <Cell key={entry.label} fill={idx === 0 ? '#2563EB' : idx === 1 ? '#3B82F6' : '#14B8A6'} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </ChartCard>
  );
};

export const GroupRateBarChart: React.FC<{
  title: string;
  subtitle: string;
  data: GroupMetric[];
  color?: string;
  highlightHighest?: boolean;
  heightClass?: string;
}> = ({
  title,
  subtitle,
  data,
  color = '#2563EB',
  highlightHighest = false,
  heightClass = 'h-64',
}) => {
  const maxRate = data.length > 0 ? Math.max(...data.map((d) => d.attritionRate)) : 0;

  return (
    <ChartCard
      title={title}
      subtitle={subtitle}
      hasData={data.length > 0}
      heightClass={heightClass}
    >
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 16, left: -8, bottom: 4 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
          <XAxis
            dataKey="label"
            tick={{ fontSize: 11, fill: '#334155' }}
            axisLine={{ stroke: '#CBD5E1' }}
            tickLine={false}
          />
          <YAxis
            tickFormatter={(v) => `${v}%`}
            tick={{ fontSize: 11, fill: '#64748B' }}
            axisLine={false}
            tickLine={false}
          />
          <Tooltip content={<CustomGroupTooltip />} />
          <Bar dataKey="attritionRate" name="Attrition Rate (%)" radius={[5, 5, 0, 0]} maxBarSize={44}>
            {data.map((entry) => (
              <Cell
                key={entry.label}
                fill={highlightHighest && entry.attritionRate === maxRate && maxRate > 0 ? '#DC2626' : color}
              />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </ChartCard>
  );
};

export const ExitReasonsChart: React.FC<{
  title?: string;
  subtitle?: string;
  data: ReasonMetric[];
  heightClass?: string;
}> = ({
  title = 'Exit Reasons Distribution',
  subtitle = 'Recorded separation reasons (count and share of exits)',
  data,
  heightClass = 'h-72',
}) => {
  return (
    <ChartCard
      title={title}
      subtitle={subtitle}
      reportChartName={title}
      hasData={data.length > 0}
      emptyMessage="No exits recorded in the current selection."
      heightClass={heightClass}
    >
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} layout="vertical" margin={{ top: 4, right: 24, left: 20, bottom: 4 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" horizontal={false} />
          <XAxis
            type="number"
            allowDecimals={false}
            tick={{ fontSize: 11, fill: '#64748B' }}
            axisLine={{ stroke: '#CBD5E1' }}
            tickLine={false}
          />
          <YAxis
            type="category"
            dataKey="reason"
            width={165}
            tick={{ fontSize: 11, fill: '#334155' }}
            axisLine={false}
            tickLine={false}
          />
          <Tooltip
            formatter={(val, _name, item) => {
              const payload = item?.payload as ReasonMetric | undefined;
              return [
                `${Number(val ?? 0).toLocaleString()} exits (${payload ? payload.shareOfExits.toFixed(2) : '0.00'}%)`,
                'Count',
              ];
            }}
            contentStyle={{
              backgroundColor: '#FFFFFF',
              borderColor: '#E2E8F0',
              borderRadius: '8px',
              fontSize: '12px',
            }}
          />
          <Bar dataKey="count" name="Exits" radius={[0, 5, 5, 0]} maxBarSize={22}>
            {data.map((entry, idx) => (
              <Cell
                key={entry.reason}
                fill={entry.isBlank ? '#94A3B8' : idx < 2 ? '#2563EB' : '#14B8A6'}
              />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </ChartCard>
  );
};

export const PayByLevelChart: React.FC<{
  payAndPromotion: PayPromotionComparison;
  heightClass?: string;
}> = ({ payAndPromotion, heightClass = 'h-72' }) => {
  const chartData = payAndPromotion.ctcByLevel.map((row) => ({
    level: row.level,
    leaverAvgCTC: row.leaverAvgCTC !== null ? Number(row.leaverAvgCTC.toFixed(2)) : 0,
    nonLeaverAvgCTC: row.nonLeaverAvgCTC !== null ? Number(row.nonLeaverAvgCTC.toFixed(2)) : 0,
  }));

  return (
    <ChartCard
      title="Annual CTC (Lakh) by Job Level: Leavers vs. Retained"
      subtitle="Comparing mean compensation within the same seniority band"
      hasData={chartData.length > 0}
      heightClass={heightClass}
    >
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={chartData} margin={{ top: 8, right: 16, left: -8, bottom: 4 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
          <XAxis
            dataKey="level"
            tick={{ fontSize: 11, fill: '#334155' }}
            axisLine={{ stroke: '#CBD5E1' }}
            tickLine={false}
          />
          <YAxis
            tickFormatter={(v) => `₹${v}L`}
            tick={{ fontSize: 11, fill: '#64748B' }}
            axisLine={false}
            tickLine={false}
          />
          <Tooltip
            formatter={(val) => [`₹${Number(val ?? 0).toFixed(2)} Lakh`, 'Mean CTC']}
            contentStyle={{
              backgroundColor: '#FFFFFF',
              borderColor: '#E2E8F0',
              borderRadius: '8px',
              fontSize: '12px',
            }}
          />
          <Legend wrapperStyle={{ fontSize: '11px' }} />
          <Bar dataKey="leaverAvgCTC" name="Leavers Mean CTC" fill="#F59E0B" radius={[4, 4, 0, 0]} maxBarSize={32} />
          <Bar dataKey="nonLeaverAvgCTC" name="Retained Mean CTC" fill="#2563EB" radius={[4, 4, 0, 0]} maxBarSize={32} />
        </BarChart>
      </ResponsiveContainer>
    </ChartCard>
  );
};
