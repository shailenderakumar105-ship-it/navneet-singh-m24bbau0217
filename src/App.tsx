import { useCallback, useEffect, useMemo, useState } from 'react';
import { AlertCircle, RotateCcw, Upload } from 'lucide-react';
import { FilterBar } from './components/FilterBar';
import { Sidebar } from './components/Sidebar';
import { TopBar } from './components/TopBar';
import { UploadModal } from './components/UploadModal';
import { AboutProjectPage } from './pages/AboutProjectPage';
import { AttritionAnalysisPage } from './pages/AttritionAnalysisPage';
import { DataExplorerPage } from './pages/DataExplorerPage';
import { DepartmentAnalysisPage } from './pages/DepartmentAnalysisPage';
import { EmployeeInsightsPage } from './pages/EmployeeInsightsPage';
import { ExitAnalysisPage } from './pages/ExitAnalysisPage';
import { OverviewPage } from './pages/OverviewPage';
import { RecommendationsPage } from './pages/RecommendationsPage';
import type {
  DatasetMetadata,
  EmployeeRecord,
  FilterState,
  NavSection,
  StudentProjectInfo,
} from './types/hr';
import {
  computeAnalytics,
  extractFilterOptions,
  INITIAL_FILTERS,
} from './utils/analyticsEngine';
import {
  loadDefaultDataset,
  parseCsvText,
  parseExcelBuffer,
} from './utils/datasetParser';
import {
  exportFilteredCsv,
  exportFilteredExcel,
  exportFullReportPdf,
  exportStoryPdf,
} from './utils/exportUtils';
import { generateStoryAndRecommendations } from './utils/storyEngine';

const STUDENT_STORAGE_KEY = 'attritionlens_student_info_v1';

const DEFAULT_STUDENT_INFO: StudentProjectInfo = {
  studentName: '',
  rollNumber: '',
  programme: 'MBA / BBA',
  semester: '',
};

export default function App() {
  const [activeSection, setActiveSection] = useState<NavSection>('overview');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [records, setRecords] = useState<EmployeeRecord[]>([]);
  const [metadata, setMetadata] = useState<DatasetMetadata | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [filters, setFilters] = useState<FilterState>(INITIAL_FILTERS);
  const [storyRefreshNonce, setStoryRefreshNonce] = useState(0);
  const [uploadModalOpen, setUploadModalOpen] = useState(false);
  const [exportingPdf, setExportingPdf] = useState(false);

  const [studentInfo, setStudentInfo] = useState<StudentProjectInfo>(() => {
    try {
      const saved = localStorage.getItem(STUDENT_STORAGE_KEY);
      if (saved) return { ...DEFAULT_STUDENT_INFO, ...JSON.parse(saved) };
    } catch {
      // Ignore storage read errors
    }
    return DEFAULT_STUDENT_INFO;
  });

  const handleUpdateStudentInfo = (next: StudentProjectInfo) => {
    setStudentInfo(next);
    try {
      localStorage.setItem(STUDENT_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage write errors
    }
  };

  const fetchDefault = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const result = await loadDefaultDataset();
      setRecords(result.records);
      setMetadata(result.metadata);
      setFilters(INITIAL_FILTERS);
    } catch (err) {
      setLoadError(
        err instanceof Error
          ? err.message
          : 'Could not load the default HR_Attrition_Dataset workbook. Please upload the dataset manually.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchDefault();
  }, [fetchDefault]);

  const handleUploadFile = async (file: File) => {
    const lower = file.name.toLowerCase();
    const result = lower.endsWith('.csv')
      ? parseCsvText(await file.text(), file.name, false)
      : parseExcelBuffer(await file.arrayBuffer(), file.name);

    setRecords(result.records);
    setMetadata(result.metadata);
    setFilters(INITIAL_FILTERS);
    setLoadError(null);
  };

  const filterOptions = useMemo(() => extractFilterOptions(records), [records]);
  const analytics = useMemo(() => computeAnalytics(records, filters), [records, filters]);

  const story = useMemo(() => {
    void storyRefreshNonce;
    return generateStoryAndRecommendations(
      analytics,
      filters,
      metadata?.reportingPeriod ?? '1 April 2025 – 31 March 2026'
    );
  }, [analytics, filters, metadata?.reportingPeriod, storyRefreshNonce]);

  const filteredRecordsForExport = useMemo(() => {
    if (filters.exitTypes.length === 0) return analytics.population;
    return analytics.population.filter(
      (r) => r.Attrition === 'Yes' && filters.exitTypes.includes(r.Exit_Type)
    );
  }, [analytics.population, filters.exitTypes]);

  const handleExportCsv = (customRows?: EmployeeRecord[]) => {
    const target = customRows ?? filteredRecordsForExport;
    exportFilteredCsv(target);
  };

  const handleExportExcel = (customRows?: EmployeeRecord[]) => {
    const target = customRows ?? filteredRecordsForExport;
    exportFilteredExcel(
      target,
      metadata?.dataDictionary ?? [],
      metadata?.notes ?? []
    );
  };

  const handleExportStoryPdf = () => {
    if (!metadata) return;
    exportStoryPdf(story, analytics, filters, metadata, studentInfo);
  };

  const handleExportFullPdf = async () => {
    if (!metadata) return;
    setExportingPdf(true);
    try {
      await exportFullReportPdf(story, analytics, filters, metadata, studentInfo);
    } finally {
      setExportingPdf(false);
    }
  };

  const reportingPeriod = metadata?.reportingPeriod ?? '1 April 2025 – 31 March 2026';

  return (
    <div className="min-h-screen flex bg-[#F5F7FA] text-slate-900">
      <Sidebar
        activeSection={activeSection}
        onSelectSection={setActiveSection}
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed((c) => !c)}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex-1 flex flex-col min-w-0">
        <TopBar
          metadata={metadata}
          filteredCount={analytics.kpis.totalHeadcount}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          onOpenUploadModal={() => setUploadModalOpen(true)}
          onResetDataset={fetchDefault}
          onExportCsv={() => handleExportCsv()}
          onExportExcel={() => handleExportExcel()}
          onExportStoryPdf={handleExportStoryPdf}
          onExportFullPdf={handleExportFullPdf}
          exportingPdf={exportingPdf}
        />

        <main className="flex-1 px-4 sm:px-6 py-6 max-w-[1480px] w-full mx-auto">
          {loading ? (
            <div className="space-y-6 animate-pulse">
              <div className="h-24 bg-white rounded-xl border border-slate-200/80" />
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-6 gap-4">
                {Array.from({ length: 6 }).map((_, i) => (
                  <div key={i} className="h-32 bg-white rounded-xl border border-slate-200/80" />
                ))}
              </div>
              <div className="h-72 bg-white rounded-xl border border-slate-200/80" />
            </div>
          ) : loadError && records.length === 0 ? (
            <div className="bg-white rounded-xl border border-red-200 shadow-xs p-8 max-w-xl mx-auto mt-10 text-center space-y-4">
              <AlertCircle className="w-10 h-10 text-red-600 mx-auto" />
              <h1 className="text-lg font-display font-bold text-slate-900">
                Dataset Unavailable
              </h1>
              <p className="text-xs text-slate-600 leading-relaxed">{loadError}</p>
              <div className="flex items-center justify-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setUploadModalOpen(true)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#2563EB] text-white text-xs font-medium hover:bg-blue-700"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>Upload HR_Attrition_Dataset (.xlsx / .csv)</span>
                </button>
                <button
                  type="button"
                  onClick={fetchDefault}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Retry Default</span>
                </button>
              </div>
            </div>
          ) : (
            <>
              {activeSection !== 'about' && (
                <FilterBar
                  filters={filters}
                  options={filterOptions}
                  onChange={setFilters}
                  onClearAll={() => setFilters(INITIAL_FILTERS)}
                  totalHeadcount={analytics.kpis.totalHeadcount}
                  totalExits={analytics.kpis.totalExits}
                />
              )}

              {activeSection === 'overview' && (
                <OverviewPage
                  analytics={analytics}
                  reportingPeriod={reportingPeriod}
                  story={story}
                  onRegenerateStory={() => setStoryRefreshNonce((n) => n + 1)}
                  onDownloadStoryPdf={handleExportStoryPdf}
                  onOpenRecommendations={() => setActiveSection('recommendations')}
                />
              )}

              {activeSection === 'attrition' && (
                <AttritionAnalysisPage
                  analytics={analytics}
                  reportingPeriod={reportingPeriod}
                />
              )}

              {activeSection === 'department' && (
                <DepartmentAnalysisPage analytics={analytics} filters={filters} />
              )}

              {activeSection === 'employee' && <EmployeeInsightsPage analytics={analytics} />}

              {activeSection === 'exit' && (
                <ExitAnalysisPage
                  analytics={analytics}
                  reportingPeriod={reportingPeriod}
                />
              )}

              {activeSection === 'recommendations' && (
                <RecommendationsPage
                  analytics={analytics}
                  story={story}
                  onRegenerateStory={() => setStoryRefreshNonce((n) => n + 1)}
                  onDownloadStoryPdf={handleExportStoryPdf}
                />
              )}

              {activeSection === 'explorer' && (
                <DataExplorerPage
                  population={analytics.population}
                  filters={filters}
                  departments={filterOptions.departments}
                  onExportCsv={handleExportCsv}
                  onExportExcel={handleExportExcel}
                />
              )}

              {activeSection === 'about' && (
                <AboutProjectPage
                  metadata={metadata}
                  studentInfo={studentInfo}
                  onUpdateStudentInfo={handleUpdateStudentInfo}
                />
              )}
            </>
          )}
        </main>
      </div>

      <UploadModal
        open={uploadModalOpen}
        onClose={() => setUploadModalOpen(false)}
        onUploadFile={handleUploadFile}
        onResetDefault={fetchDefault}
        metadata={metadata}
        error={loadError}
      />
    </div>
  );
}
