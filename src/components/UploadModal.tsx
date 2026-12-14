import React, { useRef, useState } from 'react';
import { AlertTriangle, CheckCircle2, FileSpreadsheet, RotateCcw, Upload, X } from 'lucide-react';
import type { DatasetMetadata } from '../types/hr';

interface UploadModalProps {
  open: boolean;
  onClose: () => void;
  onUploadFile: (file: File) => Promise<void>;
  onResetDefault: () => Promise<void>;
  metadata: DatasetMetadata | null;
  error: string | null;
}

export const UploadModal: React.FC<UploadModalProps> = ({
  open,
  onClose,
  onUploadFile,
  onResetDefault,
  metadata,
  error,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [busy, setBusy] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  if (!open) return null;

  const processFile = async (file: File) => {
    const lower = file.name.toLowerCase();
    if (!lower.endsWith('.xlsx') && !lower.endsWith('.xls') && !lower.endsWith('.csv')) {
      setLocalError('Unsupported format. Please upload a .xlsx, .xls, or .csv file.');
      return;
    }
    setLocalError(null);
    setBusy(true);
    try {
      await onUploadFile(file);
    } catch (err) {
      setLocalError(err instanceof Error ? err.message : 'Unable to parse uploaded file.');
    } finally {
      setBusy(false);
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      await processFile(file);
      e.target.value = '';
    }
  };

  const handleDrop = async (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      await processFile(file);
    }
  };

  const displayError = localError || error;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/50 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="upload-modal-title"
    >
      <div className="bg-white rounded-xl border border-slate-200 shadow-xl w-full max-w-xl overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
          <div className="flex items-center gap-2.5">
            <FileSpreadsheet className="w-5 h-5 text-[#2563EB]" />
            <h2 id="upload-modal-title" className="text-base font-display font-semibold text-slate-900">
              Dataset Upload & Validation
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
            aria-label="Close modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-5 max-h-[80vh] overflow-y-auto">
          {/* Dropzone */}
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={handleDrop}
            className={`border-2 border-dashed rounded-xl p-6 text-center transition-colors ${
              dragging
                ? 'border-[#2563EB] bg-blue-50/60'
                : 'border-slate-300 bg-slate-50/50 hover:border-slate-400'
            }`}
          >
            <Upload className="w-8 h-8 text-[#2563EB] mx-auto mb-2.5" />
            <p className="text-sm font-medium text-slate-900">
              Drop an Excel (.xlsx, .xls) or CSV (.csv) dataset here
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Automatically reads Employee_Data, Data_Dictionary, and Notes worksheets when present.
            </p>
            <input
              ref={fileInputRef}
              type="file"
              accept=".xlsx,.xls,.csv"
              onChange={handleFileChange}
              className="hidden"
            />
            <button
              type="button"
              disabled={busy}
              onClick={() => fileInputRef.current?.click()}
              className="mt-4 inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#2563EB] text-white text-xs font-medium hover:bg-blue-700 disabled:opacity-60 transition-colors"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>{busy ? 'Validating Records...' : 'Choose File from Computer'}</span>
            </button>
          </div>

          {displayError && (
            <div className="flex items-start gap-2.5 p-3.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800">
              <AlertTriangle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold">Validation Error</p>
                <p className="mt-0.5">{displayError}</p>
              </div>
            </div>
          )}

          {/* Current Loaded Dataset Status */}
          {metadata && (
            <div className="space-y-3 border-t border-slate-200 pt-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-900">Active Dataset Summary</span>
                <span className="text-xs text-slate-500">
                  {metadata.isDefault ? 'Default Classroom Workbook' : 'Custom Uploaded File'}
                </span>
              </div>

              <div className="grid grid-cols-3 gap-3 text-xs">
                <div className="p-3 rounded-lg bg-slate-50 border border-slate-200/70">
                  <span className="block text-slate-500">Source File</span>
                  <span className="mt-0.5 block font-medium text-slate-900 truncate" title={metadata.fileName}>
                    {metadata.fileName}
                  </span>
                </div>
                <div className="p-3 rounded-lg bg-emerald-50/60 border border-emerald-200/70">
                  <span className="block text-emerald-700">Valid Records</span>
                  <span className="mt-0.5 block font-semibold text-emerald-900 tabular-nums">
                    {metadata.validRecordCount.toLocaleString()}
                  </span>
                </div>
                <div className="p-3 rounded-lg bg-amber-50/60 border border-amber-200/70">
                  <span className="block text-amber-700">Invalid Rows</span>
                  <span className="mt-0.5 block font-semibold text-amber-900 tabular-nums">
                    {metadata.invalidRowCount.toLocaleString()}
                  </span>
                </div>
              </div>

              {metadata.invalidRowCount === 0 ? (
                <div className="flex items-center gap-2 text-xs text-emerald-700">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>All {metadata.totalRowsInFile.toLocaleString()} rows passed schema validation cleanly.</span>
                </div>
              ) : (
                <div className="max-h-32 overflow-y-auto rounded-lg border border-amber-200 bg-amber-50/40 p-2.5 text-xs text-amber-900 space-y-1">
                  <p className="font-semibold">Skipped Invalid Rows:</p>
                  {metadata.invalidRows.slice(0, 20).map((inv, idx) => (
                    <div key={idx} className="tabular-nums">
                      Row {inv.rowNumber} ({inv.employeeId}): {inv.reason}
                    </div>
                  ))}
                  {metadata.invalidRows.length > 20 && (
                    <div className="text-amber-700">
                      + {metadata.invalidRows.length - 20} additional invalid rows
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        <div className="flex items-center justify-between px-6 py-3.5 border-t border-slate-200 bg-slate-50">
          <button
            type="button"
            disabled={busy || (metadata?.isDefault ?? true)}
            onClick={async () => {
              setBusy(true);
              setLocalError(null);
              try {
                await onResetDefault();
              } finally {
                setBusy(false);
              }
            }}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-50 transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset to Default Dataset</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg bg-slate-900 text-white text-xs font-medium hover:bg-slate-800 transition-colors"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
