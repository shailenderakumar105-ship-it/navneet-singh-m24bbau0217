import React from 'react';

interface KpiCardProps {
  title: string;
  value: string;
  subtitle: string;
  icon: React.ComponentType<{ className?: string }>;
  tone?: 'default' | 'primary' | 'teal' | 'warning' | 'danger' | 'success';
}

const TONE_MAP: Record<NonNullable<KpiCardProps['tone']>, { iconWrap: string; iconColor: string }> = {
  default: { iconWrap: 'bg-slate-100', iconColor: 'text-slate-700' },
  primary: { iconWrap: 'bg-blue-50', iconColor: 'text-[#2563EB]' },
  teal: { iconWrap: 'bg-teal-50', iconColor: 'text-[#14B8A6]' },
  warning: { iconWrap: 'bg-amber-50', iconColor: 'text-amber-600' },
  danger: { iconWrap: 'bg-red-50', iconColor: 'text-red-600' },
  success: { iconWrap: 'bg-emerald-50', iconColor: 'text-emerald-600' },
};

export const KpiCard: React.FC<KpiCardProps> = ({
  title,
  value,
  subtitle,
  icon: Icon,
  tone = 'default',
}) => {
  const style = TONE_MAP[tone];

  return (
    <div className="bg-white rounded-xl border border-slate-200/80 shadow-xs p-5 flex flex-col justify-between transition-shadow hover:shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <span className="text-xs font-medium text-slate-500 leading-snug">{title}</span>
        <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${style.iconWrap}`}>
          <Icon className={`w-4 h-4 ${style.iconColor}`} />
        </div>
      </div>

      <div className="mt-3">
        <div className="text-2xl font-display font-bold text-slate-900 tabular-nums tracking-tight">
          {value}
        </div>
        <p className="mt-1.5 text-xs text-slate-500 leading-relaxed">{subtitle}</p>
      </div>
    </div>
  );
};
