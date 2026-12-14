import React, { useEffect, useRef, useState } from 'react';
import {
  Calendar,
  ChevronDown,
  Database,
  Download,
  FileSpreadsheet,
  FileText,
  Menu,
  RotateCcw,
  Upload,
} from 'lucide-react';
import type { DatasetMetadata } from '../types/hr';

interface TopBarProps {
  metadata: DatasetMetadata | null;
  filteredCount: number;
  onOpenMobileMenu: () => void;
  onOpenUploadModal: () => void;
  onResetDataset: () => void;
  onExportCsv: () => void;
  onExportExcel: () => void;
  onExportStoryPdf: () => void;
  onExportFullPdf: () => void;
  exportingPdf: boolean;
}

export const TopBar: React.FC<TopBarProps> = ({
  metadata,
  filteredCount,
  onOpenMobileMenu,
  onOpenUploadModal,
  onResetDataset,
  onExportCsv,
  onExportExcel,
  onExportStoryPdf,
  onExportFullPdf,
  exportingPdf,
}) => {
  const [exportMenuOpen, setExportMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setExportMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <header className="sticky top-0 z-30 bg-white border-b border-slate-200/90 px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
      {/* Left: Mobile Menu + Brand + Period & Dataset Status */}
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          className="p-2 -ml-2 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-slate-100 lg:hidden"
          aria-label="Open navigation menu"
        >
          <Menu className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-2.5 min-w-0 lg:hidden">
          <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-[#2563EB] text-white font-display font-bold text-xs shrink-0">
            AL
          </div>
          <span className="font-display font-bold text-slate-900 text-sm truncate">
            AttritionLens
          </span>
        </div>

        <div className="hidden md:flex items-center gap-3 text-xs text-slate-600 min-w-0">
          <span className="inline-flex items-center gap-1.5 font-medium text-slate-800 whitespace-nowrap shrink-0">
            <Calendar className="w-3.5 h-3.5 text-[#2563EB]" />
            Reporting Period: {metadata?.reportingPeriod ?? '1 April 2025 – 31 March 2026'}
          </span>
          <span aria-hidden="true" className="text-slate-300">
            ·
          </span>
          <span className="inline-flex items-center gap-1.5 truncate">
            <Database className="w-3.5 h-3.5 text-[#14B8A6] shrink-0" />
            <span className="truncate">
              {metadata
                ? `${metadata.validRecordCount.toLocaleString()} records loaded (${filteredCount.toLocaleString()} in view)${
                    metadata.invalidRowCount > 0 ? ` · ${metadata.invalidRowCount} invalid skipped` : ''
                  }`
                : 'Loading dataset...'}
            </span>
          </span>
        </div>
      </div>

      {/* Right: Upload / Reset + Export Report Menu */}
      <div className="flex items-center gap-2.5 shrink-0">
        {metadata && !metadata.isDefault && (
          <button
            type="button"
            onClick={onResetDataset}
            className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50 hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Default</span>
          </button>
        )}

        <button
          type="button"
          onClick={onOpenUploadModal}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50 hover:border-slate-300 transition-colors whitespace-nowrap shrink-0"
        >
          <Upload className="w-3.5 h-3.5 text-[#2563EB]" />
          <span>Upload Dataset</span>
        </button>

        <div className="relative" ref={menuRef}>
          <button
            type="button"
            onClick={() => setExportMenuOpen((prev) => !prev)}
            disabled={exportingPdf}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#2563EB] text-white text-xs font-medium hover:bg-blue-700 disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 shadow-xs"
          >
            <Download className="w-3.5 h-3.5" />
            <span>{exportingPdf ? 'Building PDF...' : 'Export Report'}</span>
            <ChevronDown className="w-3.5 h-3.5 opacity-80" />
          </button>

          {exportMenuOpen && (
            <div className="absolute right-0 mt-2 w-64 rounded-xl bg-white border border-slate-200 shadow-lg py-1.5 z-50">
              <div className="px-3 py-1.5 text-[11px] font-medium text-slate-400 border-b border-slate-100">
                Matches active filter scope ({filteredCount.toLocaleString()} records)
              </div>
              <button
                type="button"
                onClick={() => {
                  setExportMenuOpen(false);
                  onExportFullPdf();
                }}
                className="w-full flex items-center gap-2.5 px-3.5 py-2 text-left text-xs text-slate-700 hover:bg-slate-50 hover:text-slate-900"
              >
                <FileText className="w-4 h-4 text-[#2563EB] shrink-0" />
                <div>
                  <div className="font-medium">Complete HR Report (PDF)</div>
                  <div className="text-[11px] text-slate-500">KPIs, charts, findings & actions</div>
                </div>
              </button>
              <button
                type="button"
                onClick={() => {
                  setExportMenuOpen(false);
                  onExportStoryPdf();
                }}
                className="w-full flex items-center gap-2.5 px-3.5 py-2 text-left text-xs text-slate-700 hover:bg-slate-50 hover:text-slate-900"
              >
                <FileText className="w-4 h-4 text-[#14B8A6] shrink-0" />
                <div>
                  <div className="font-medium">Business Story Brief (PDF)</div>
                  <div className="text-[11px] text-slate-500">Context → Insight → Action summary</div>
                </div>
              </button>
              <div className="my-1 border-t border-slate-100" />
              <button
                type="button"
                onClick={() => {
                  setExportMenuOpen(false);
                  onExportExcel();
                }}
                className="w-full flex items-center gap-2.5 px-3.5 py-2 text-left text-xs text-slate-700 hover:bg-slate-50 hover:text-slate-900"
              >
                <FileSpreadsheet className="w-4 h-4 text-emerald-600 shrink-0" />
                <div>
                  <div className="font-medium">Filtered Dataset (.xlsx)</div>
                  <div className="text-[11px] text-slate-500">Employee data, dictionary & notes</div>
                </div>
              </button>
              <button
                type="button"
                onClick={() => {
                  setExportMenuOpen(false);
                  onExportCsv();
                }}
                className="w-full flex items-center gap-2.5 px-3.5 py-2 text-left text-xs text-slate-700 hover:bg-slate-50 hover:text-slate-900"
              >
                <Download className="w-4 h-4 text-slate-500 shrink-0" />
                <div>
                  <div className="font-medium">Filtered Dataset (.csv)</div>
                  <div className="text-[11px] text-slate-500">Plain CSV table export</div>
                </div>
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
