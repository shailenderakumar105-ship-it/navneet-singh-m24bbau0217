import React, { useEffect, useRef, useState } from 'react';
import { Check, ChevronDown, Filter, RotateCcw, Search } from 'lucide-react';
import type { FilterOptions, FilterState } from '../types/hr';
import { countActiveFilters } from '../utils/analyticsEngine';

interface MultiSelectDropdownProps {
  label: string;
  options: string[];
  selected: string[];
  onChange: (next: string[]) => void;
}

const MultiSelectDropdown: React.FC<MultiSelectDropdownProps> = ({
  label,
  options,
  selected,
  onChange,
}) => {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const filteredOptions = options.filter((opt) =>
    opt.toLowerCase().includes(search.toLowerCase())
  );

  const toggleOption = (opt: string) => {
    if (selected.includes(opt)) {
      onChange(selected.filter((item) => item !== opt));
    } else {
      onChange([...selected, opt]);
    }
  };

  const buttonSummary =
    selected.length === 0
      ? 'All'
      : selected.length === 1
        ? selected[0]
        : `${selected.length} selected`;

  return (
    <div className="relative" ref={containerRef}>
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg border text-xs transition-colors text-left ${
          selected.length > 0
            ? 'border-[#2563EB]/60 bg-blue-50/50 text-slate-900 font-medium'
            : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
        }`}
      >
        <div className="min-w-0 flex-1">
          <span className="block text-[10px] font-medium text-slate-400 leading-none mb-0.5">
            {label}
          </span>
          <span className="block truncate">{buttonSummary}</span>
        </div>
        <ChevronDown className="w-3.5 h-3.5 text-slate-400 shrink-0" />
      </button>

      {open && (
        <div className="absolute left-0 mt-1.5 w-60 rounded-xl bg-white border border-slate-200 shadow-lg z-40 overflow-hidden">
          {options.length > 4 && (
            <div className="p-2 border-b border-slate-100">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder={`Search ${label.toLowerCase()}...`}
                  className="w-full pl-8 pr-2.5 py-1.5 text-xs border border-slate-200 rounded-md focus:outline-none focus:border-[#2563EB]"
                />
              </div>
            </div>
          )}

          <div className="max-h-52 overflow-y-auto p-1.5 space-y-0.5">
            {filteredOptions.length === 0 ? (
              <div className="px-2.5 py-3 text-xs text-slate-400 text-center">No matching options</div>
            ) : (
              filteredOptions.map((opt) => {
                const isSelected = selected.includes(opt);
                return (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => toggleOption(opt)}
                    className={`w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-md text-xs transition-colors text-left ${
                      isSelected
                        ? 'bg-blue-50 text-[#2563EB] font-medium'
                        : 'text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <span className="truncate">{opt}</span>
                    {isSelected && <Check className="w-3.5 h-3.5 shrink-0 text-[#2563EB]" />}
                  </button>
                );
              })
            )}
          </div>

          {selected.length > 0 && (
            <div className="px-2.5 py-1.5 border-t border-slate-100 bg-slate-50/70 flex justify-between items-center">
              <span className="text-[11px] text-slate-500 tabular-nums">{selected.length} active</span>
              <button
                type="button"
                onClick={() => onChange([])}
                className="text-[11px] font-medium text-[#2563EB] hover:underline"
              >
                Clear
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

interface FilterBarProps {
  filters: FilterState;
  options: FilterOptions;
  onChange: (next: FilterState) => void;
  onClearAll: () => void;
  totalHeadcount: number;
  totalExits: number;
}

export const FilterBar: React.FC<FilterBarProps> = ({
  filters,
  options,
  onChange,
  onClearAll,
  totalHeadcount,
  totalExits,
}) => {
  const activeCount = countActiveFilters(filters);

  return (
    <section
      aria-label="Workforce Filters"
      className="bg-white rounded-xl border border-slate-200/80 shadow-xs p-4 mb-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
        <div className="flex items-center gap-2 text-xs text-slate-600">
          <Filter className="w-3.5 h-3.5 text-[#2563EB]" />
          <span className="font-semibold text-slate-900">Workforce Filters</span>
          <span aria-hidden="true" className="text-slate-300">
            ·
          </span>
          <span className="tabular-nums">
            {activeCount === 0
              ? 'Showing full population'
              : `${activeCount} filter selection${activeCount === 1 ? '' : 's'} active`}
          </span>
          <span aria-hidden="true" className="text-slate-300 hidden sm:inline">
            ·
          </span>
          <span className="hidden sm:inline tabular-nums text-slate-500">
            Population: {totalHeadcount.toLocaleString()} · Exits in scope: {totalExits.toLocaleString()}
          </span>
        </div>

        {activeCount > 0 && (
          <button
            type="button"
            onClick={onClearAll}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Clear All Filters</span>
          </button>
        )}
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
        <MultiSelectDropdown
          label="Department"
          options={options.departments}
          selected={filters.departments}
          onChange={(departments) => onChange({ ...filters, departments })}
        />
        <MultiSelectDropdown
          label="Job Level"
          options={options.jobLevels}
          selected={filters.jobLevels}
          onChange={(jobLevels) => onChange({ ...filters, jobLevels })}
        />
        <MultiSelectDropdown
          label="Location"
          options={options.locations}
          selected={filters.locations}
          onChange={(locations) => onChange({ ...filters, locations })}
        />
        <MultiSelectDropdown
          label="Work Mode"
          options={options.workModes}
          selected={filters.workModes}
          onChange={(workModes) => onChange({ ...filters, workModes })}
        />
        <MultiSelectDropdown
          label="Overtime"
          options={options.overtime}
          selected={filters.overtime}
          onChange={(overtime) => onChange({ ...filters, overtime })}
        />
        <MultiSelectDropdown
          label="Exit Type"
          options={options.exitTypes}
          selected={filters.exitTypes}
          onChange={(exitTypes) => onChange({ ...filters, exitTypes })}
        />
      </div>

      {filters.exitTypes.length > 0 && (
        <p className="mt-2.5 text-[11px] text-slate-500">
          Exit Type filter scopes exit counts and exit breakdowns to{' '}
          <span className="font-medium text-slate-700">{filters.exitTypes.join(', ')}</span> while retaining all segment employees as the denominator for accurate attrition rate calculations.
        </p>
      )}
    </section>
  );
};
