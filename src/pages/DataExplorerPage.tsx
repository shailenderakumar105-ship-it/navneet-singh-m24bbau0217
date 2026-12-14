import React, { useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  Download,
  FileSpreadsheet,
  Search,
  ShieldCheck,
} from 'lucide-react';
import type { EmployeeRecord, FilterState } from '../types/hr';

interface DataExplorerPageProps {
  population: EmployeeRecord[];
  filters: FilterState;
  departments: string[];
  onExportCsv: (rows: EmployeeRecord[]) => void;
  onExportExcel: (rows: EmployeeRecord[]) => void;
}

type SortKey =
  | 'Employee_ID'
  | 'Department'
  | 'Job_Level'
  | 'Location'
  | 'Work_Mode'
  | 'Tenure_Years'
  | 'Annual_CTC_Lakh'
  | 'Overtime'
  | 'Job_Satisfaction'
  | 'Manager_Rating'
  | 'Performance_Rating'
  | 'Attrition'
  | 'Exit_Type'
  | 'Exit_Reason';

export const DataExplorerPage: React.FC<DataExplorerPageProps> = ({
  population,
  filters,
  departments,
  onExportCsv,
  onExportExcel,
}) => {
  const [searchId, setSearchId] = useState('');
  const [localDept, setLocalDept] = useState('ALL');
  const [sortKey, setSortKey] = useState<SortKey>('Employee_ID');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);

  const explorerRecords = useMemo(() => {
    return population.filter((r) => {
      if (filters.exitTypes.length > 0) {
        if (r.Attrition !== 'Yes' || !filters.exitTypes.includes(r.Exit_Type)) return false;
      }
      if (localDept !== 'ALL' && r.Department !== localDept) return false;
      if (searchId.trim() && !r.Employee_ID.toLowerCase().includes(searchId.trim().toLowerCase())) {
        return false;
      }
      return true;
    });
  }, [population, filters.exitTypes, localDept, searchId]);

  const sortedRecords = useMemo(() => {
    const copy = [...explorerRecords];
    copy.sort((a, b) => {
      const va = a[sortKey];
      const vb = b[sortKey];
      if (va === null || va === undefined || va === '') return 1;
      if (vb === null || vb === undefined || vb === '') return -1;
      let cmp = 0;
      if (typeof va === 'number' && typeof vb === 'number') {
        cmp = va - vb;
      } else {
        cmp = String(va).localeCompare(String(vb));
      }
      return sortDir === 'asc' ? cmp : -cmp;
    });
    return copy;
  }, [explorerRecords, sortKey, sortDir]);

  const totalPages = Math.max(1, Math.ceil(sortedRecords.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pageRows = sortedRecords.slice((safePage - 1) * pageSize, safePage * pageSize);

  const handleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDir((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(key);
      setSortDir('asc');
    }
    setPage(1);
  };

  const renderSortIcon = (key: SortKey) => {
    if (sortKey !== key) return <ArrowUpDown className="w-3 h-3 text-slate-400" />;
    return sortDir === 'asc' ? (
      <ArrowUp className="w-3 h-3 text-[#2563EB]" />
    ) : (
      <ArrowDown className="w-3 h-3 text-[#2563EB]" />
    );
  };

  const columns: Array<{ key: SortKey; label: string; align?: 'right' }> = [
    { key: 'Employee_ID', label: 'Employee ID' },
    { key: 'Department', label: 'Department' },
    { key: 'Job_Level', label: 'Job Level' },
    { key: 'Location', label: 'Location' },
    { key: 'Work_Mode', label: 'Work Mode' },
    { key: 'Tenure_Years', label: 'Tenure (Yrs)', align: 'right' },
    { key: 'Annual_CTC_Lakh', label: 'CTC (₹ Lakh)', align: 'right' },
    { key: 'Overtime', label: 'Overtime' },
    { key: 'Job_Satisfaction', label: 'Job Sat', align: 'right' },
    { key: 'Manager_Rating', label: 'Mgr Rating', align: 'right' },
    { key: 'Performance_Rating', label: 'Perf Rating', align: 'right' },
    { key: 'Attrition', label: 'Attrition' },
    { key: 'Exit_Type', label: 'Exit Type' },
    { key: 'Exit_Reason', label: 'Exit Reason' },
  ];

  return (
    <div className="space-y-5">
      <header className="bg-white rounded-xl border border-slate-200/80 shadow-xs p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-lg font-display font-bold text-slate-900">Data Explorer</h1>
            <p className="mt-1 text-xs text-slate-500">
              Search, sort, inspect, and export synthetic workforce records ({sortedRecords.length.toLocaleString()} matching rows).
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              disabled={sortedRecords.length === 0}
              onClick={() => onExportCsv(sortedRecords)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50 transition-colors"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export CSV</span>
            </button>
            <button
              type="button"
              disabled={sortedRecords.length === 0}
              onClick={() => onExportExcel(sortedRecords)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#2563EB] text-white text-xs font-medium hover:bg-blue-700 disabled:opacity-50 transition-colors"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              <span>Export Excel</span>
            </button>
          </div>
        </div>

        <div className="flex items-center gap-2 text-xs text-slate-600 bg-slate-50 border border-slate-200/70 rounded-lg px-3 py-2">
          <ShieldCheck className="w-4 h-4 text-[#14B8A6] shrink-0" />
          <span>
            Privacy & Governance: Displays only synthetic organizational attributes. No personal identifiers, individual risk scores, or predictive flags are generated.
          </span>
        </div>
      </header>

      {/* Search & Local Dept Controls */}
      <section className="bg-white rounded-xl border border-slate-200/80 shadow-xs p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3 flex-1">
          <div className="relative w-full sm:w-64">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchId}
              onChange={(e) => {
                setSearchId(e.target.value);
                setPage(1);
              }}
              placeholder="Search by Employee_ID (e.g., EMP0042)"
              className="w-full pl-8 pr-3 py-2 rounded-lg border border-slate-200 text-xs focus:outline-none focus:border-[#2563EB]"
            />
          </div>

          <select
            value={localDept}
            onChange={(e) => {
              setLocalDept(e.target.value);
              setPage(1);
            }}
            aria-label="Filter table by department"
            className="px-3 py-2 rounded-lg border border-slate-200 text-xs bg-white text-slate-700 focus:outline-none focus:border-[#2563EB]"
          >
            <option value="ALL">All Departments in View</option>
            {departments.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-2 text-xs text-slate-600">
          <span>Rows per page:</span>
          <select
            value={pageSize}
            onChange={(e) => {
              setPageSize(Number(e.target.value));
              setPage(1);
            }}
            aria-label="Rows per page"
            className="px-2 py-1.5 rounded-md border border-slate-200 bg-white text-xs tabular-nums"
          >
            <option value={25}>25</option>
            <option value={50}>50</option>
            <option value={100}>100</option>
          </select>
        </div>
      </section>

      {/* Data Table */}
      <section className="bg-white rounded-xl border border-slate-200/80 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left border-collapse whitespace-nowrap">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-medium">
                {columns.map((col) => (
                  <th
                    key={col.key}
                    className={`py-2.5 px-3 ${col.align === 'right' ? 'text-right' : ''}`}
                  >
                    <button
                      type="button"
                      onClick={() => handleSort(col.key)}
                      className={`inline-flex items-center gap-1 hover:text-slate-900 ${
                        col.align === 'right' ? 'flex-row-reverse' : ''
                      }`}
                    >
                      <span>{col.label}</span>
                      {renderSortIcon(col.key)}
                    </button>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {pageRows.length === 0 ? (
                <tr>
                  <td colSpan={columns.length} className="py-10 text-center text-slate-500">
                    No matching employee records found.
                  </td>
                </tr>
              ) : (
                pageRows.map((row) => (
                  <tr key={row.Employee_ID} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-2.5 px-3 font-mono font-medium text-slate-900">
                      {row.Employee_ID}
                    </td>
                    <td className="py-2.5 px-3 text-slate-700">{row.Department}</td>
                    <td className="py-2.5 px-3 text-slate-700">{row.Job_Level}</td>
                    <td className="py-2.5 px-3 text-slate-700">{row.Location}</td>
                    <td className="py-2.5 px-3 text-slate-700">{row.Work_Mode}</td>
                    <td className="py-2.5 px-3 text-right tabular-nums text-slate-700">
                      {row.Tenure_Years !== null ? row.Tenure_Years.toFixed(1) : '—'}
                    </td>
                    <td className="py-2.5 px-3 text-right tabular-nums text-slate-700">
                      {row.Annual_CTC_Lakh !== null ? row.Annual_CTC_Lakh.toFixed(2) : '—'}
                    </td>
                    <td className="py-2.5 px-3 text-slate-700">{row.Overtime}</td>
                    <td className="py-2.5 px-3 text-right tabular-nums text-slate-700">
                      {row.Job_Satisfaction ?? '—'}
                    </td>
                    <td className="py-2.5 px-3 text-right tabular-nums text-slate-700">
                      {row.Manager_Rating ?? '—'}
                    </td>
                    <td className="py-2.5 px-3 text-right tabular-nums text-slate-700">
                      {row.Performance_Rating ?? '—'}
                    </td>
                    <td
                      className={`py-2.5 px-3 font-semibold ${
                        row.Attrition === 'Yes' ? 'text-red-600' : 'text-emerald-700'
                      }`}
                    >
                      {row.Attrition}
                    </td>
                    <td className="py-2.5 px-3 text-slate-600">{row.Exit_Type || '—'}</td>
                    <td className="py-2.5 px-3 text-slate-600">{row.Exit_Reason || '—'}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Footer */}
        <div className="px-4 py-3 border-t border-slate-200 bg-slate-50/70 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600">
          <div className="tabular-nums">
            Showing{' '}
            <strong>
              {sortedRecords.length === 0 ? 0 : (safePage - 1) * pageSize + 1}
            </strong>{' '}
            to <strong>{Math.min(safePage * pageSize, sortedRecords.length)}</strong> of{' '}
            <strong>{sortedRecords.length.toLocaleString()}</strong> records
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 disabled:opacity-40"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
              <span>Prev</span>
            </button>
            <span className="tabular-nums px-2">
              Page {safePage} of {totalPages}
            </span>
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 disabled:opacity-40"
            >
              <span>Next</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </section>
    </div>
  );
};
