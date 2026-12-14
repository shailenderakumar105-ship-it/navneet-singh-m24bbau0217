import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import Papa from 'papaparse';
import * as XLSX from 'xlsx';
import type {
  AnalyticsResult,
  DataDictionaryEntry,
  DatasetMetadata,
  EmployeeRecord,
  FilterState,
  StoryOutput,
  StudentProjectInfo,
} from '../types/hr';
import { describeActiveFilters } from './storyEngine';

function sanitizeFilename(base: string): string {
  return base.replace(/[^a-zA-Z0-9_-]+/g, '_');
}

function triggerDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function formatRecordsForExport(records: EmployeeRecord[]) {
  return records.map((r) => ({
    Employee_ID: r.Employee_ID,
    Department: r.Department,
    Job_Level: r.Job_Level,
    Location: r.Location,
    Gender: r.Gender,
    Age: r.Age ?? '',
    Tenure_Years: r.Tenure_Years ?? '',
    Annual_CTC_Lakh: r.Annual_CTC_Lakh ?? '',
    Work_Mode: r.Work_Mode,
    Commute_Minutes: r.Commute_Minutes ?? '',
    Overtime: r.Overtime,
    Job_Satisfaction: r.Job_Satisfaction ?? '',
    Work_Life_Balance: r.Work_Life_Balance ?? '',
    Manager_Rating: r.Manager_Rating ?? '',
    Performance_Rating: r.Performance_Rating ?? '',
    Years_Since_Promotion: r.Years_Since_Promotion ?? '',
    Training_Hours: r.Training_Hours ?? '',
    Attrition: r.Attrition,
    Exit_Date: r.Exit_Date,
    Exit_Type: r.Exit_Type,
    Exit_Reason: r.Exit_Reason,
  }));
}

export function exportFilteredCsv(records: EmployeeRecord[], prefix = 'AttritionLens_Filtered_Data'): void {
  const rows = formatRecordsForExport(records);
  const csv = Papa.unparse(rows);
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  triggerDownload(blob, `${sanitizeFilename(prefix)}_${records.length}_rows.csv`);
}

export function exportFilteredExcel(
  records: EmployeeRecord[],
  dataDictionary: DataDictionaryEntry[],
  notes: string[],
  prefix = 'AttritionLens_Filtered_Workbook'
): void {
  const wb = XLSX.utils.book_new();
  const rows = formatRecordsForExport(records);
  const empSheet = XLSX.utils.json_to_sheet(rows);
  XLSX.utils.book_append_sheet(wb, empSheet, 'Employee_Data');

  const dictSheet = XLSX.utils.json_to_sheet(
    dataDictionary.map((d) => ({
      Column: d.column,
      Description: d.description,
      Data_Type: d.type,
      Allowed_Values: d.allowedValues,
    }))
  );
  XLSX.utils.book_append_sheet(wb, dictSheet, 'Data_Dictionary');

  const notesSheet = XLSX.utils.aoa_to_sheet([['Workbook Notes'], ...notes.map((n) => [n])]);
  XLSX.utils.book_append_sheet(wb, notesSheet, 'Notes');

  XLSX.writeFile(wb, `${sanitizeFilename(prefix)}_${records.length}_rows.xlsx`);
}

async function svgElementToPngDataUrl(svg: SVGSVGElement): Promise<{ dataUrl: string; width: number; height: number } | null> {
  try {
    const rect = svg.getBoundingClientRect();
    const width = Math.max(rect.width, 400);
    const height = Math.max(rect.height, 220);

    const cloned = svg.cloneNode(true) as SVGSVGElement;
    cloned.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
    cloned.setAttribute('width', String(width));
    cloned.setAttribute('height', String(height));

    const serializer = new XMLSerializer();
    const svgStr = serializer.serializeToString(cloned);
    const svgBlob = new Blob([svgStr], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(svgBlob);

    const img = new Image();
    img.crossOrigin = 'anonymous';
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () => reject(new Error('SVG rasterization error'));
      img.src = url;
    });

    const scale = 2;
    const canvas = document.createElement('canvas');
    canvas.width = width * scale;
    canvas.height = height * scale;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      URL.revokeObjectURL(url);
      return null;
    }
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.scale(scale, scale);
    ctx.drawImage(img, 0, 0, width, height);
    URL.revokeObjectURL(url);

    return {
      dataUrl: canvas.toDataURL('image/png'),
      width,
      height,
    };
  } catch {
    return null;
  }
}

function addPdfHeader(
  doc: jsPDF,
  title: string,
  subtitle: string,
  reportingPeriod: string,
  filterSummary: string
): number {
  const pageW = doc.internal.pageSize.getWidth();
  doc.setFillColor(17, 24, 39); // #111827
  doc.rect(0, 0, pageW, 30, 'F');

  doc.setFillColor(37, 99, 235); // #2563EB
  doc.rect(0, 30, pageW, 1.5, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(15);
  doc.text('AttritionLens – HR Attrition Story Desk', 14, 13);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(203, 213, 225);
  doc.text(`${title}  |  Reporting Period: ${reportingPeriod}`, 14, 20.5);
  doc.setFontSize(8);
  doc.text(subtitle, 14, 26);

  doc.setTextColor(51, 65, 85);
  doc.setFontSize(8.5);
  doc.setFont('helvetica', 'bold');
  doc.text('Active Scope:', 14, 38);
  doc.setFont('helvetica', 'normal');
  const wrappedFilter = doc.splitTextToSize(filterSummary, pageW - 44);
  doc.text(wrappedFilter, 36, 38);

  return 38 + wrappedFilter.length * 4.5 + 4;
}

function addPageFooters(doc: jsPDF, studentInfo: StudentProjectInfo) {
  const totalPages = doc.getNumberOfPages();
  const pageW = doc.internal.pageSize.getWidth();
  const pageH = doc.internal.pageSize.getHeight();
  const attribution = studentInfo.studentName
    ? `${studentInfo.studentName} (${studentInfo.rollNumber || 'Roll N/A'}) · Bennett University School of Management`
    : 'Bennett University · School of Management · Business Storytelling (MBBA 3070L)';

  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i);
    doc.setDrawColor(226, 232, 240);
    doc.line(14, pageH - 12, pageW - 14, pageH - 12);
    doc.setFontSize(7.5);
    doc.setTextColor(100, 116, 139);
    doc.text(attribution, 14, pageH - 7);
    doc.text(`Page ${i} of ${totalPages}`, pageW - 14, pageH - 7, { align: 'right' });
  }
}

export function exportStoryPdf(
  story: StoryOutput,
  analytics: AnalyticsResult,
  filters: FilterState,
  metadata: DatasetMetadata,
  studentInfo: StudentProjectInfo
): void {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageW = doc.internal.pageSize.getWidth();
  const filterSummary = describeActiveFilters(filters);

  let y = addPdfHeader(
    doc,
    'Executive Business Story (Context -> Insight -> Action)',
    `Source: ${metadata.fileName} (${metadata.validRecordCount.toLocaleString()} valid records)`,
    metadata.reportingPeriod,
    filterSummary
  );

  // KPI strip
  const { kpis } = analytics;
  autoTable(doc, {
    startY: y,
    head: [['Headcount', 'Total Exits', 'Attrition Rate', 'Voluntary', 'Involuntary', 'Avg Leaver Tenure']],
    body: [[
      kpis.totalHeadcount.toLocaleString(),
      kpis.totalExits.toLocaleString(),
      `${kpis.overallAttritionRate.toFixed(2)}%`,
      `${kpis.voluntaryExits.toLocaleString()} (${kpis.voluntaryShareOfExits.toFixed(2)}%)`,
      kpis.involuntaryExits.toLocaleString(),
      kpis.avgTenureLeavers !== null ? `${kpis.avgTenureLeavers.toFixed(2)} yrs` : 'N/A',
    ]],
    theme: 'grid',
    headStyles: { fillColor: [37, 99, 235], fontSize: 8.5 },
    bodyStyles: { fontSize: 8.5, fontStyle: 'bold' },
    margin: { left: 14, right: 14 },
  });

  y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 8;

  // Context
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(15, 23, 42);
  doc.text('1. CONTEXT — What Is Happening', 14, y);
  y += 5;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(51, 65, 85);
  for (const para of story.contextParagraphs) {
    const lines = doc.splitTextToSize(para, pageW - 28);
    doc.text(lines, 14, y);
    y += lines.length * 4.6 + 2;
  }

  y += 3;
  // Insight
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(15, 23, 42);
  doc.text('2. INSIGHT — Observed Associations in the Workforce Data', 14, y);
  y += 5.5;

  for (const item of story.insightPoints) {
    if (y > 260) {
      doc.addPage();
      y = 18;
    }
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(37, 99, 235);
    doc.text(`• ${item.label}`, 14, y);
    y += 4.5;
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(51, 65, 85);
    const lines = doc.splitTextToSize(item.detail, pageW - 32);
    doc.text(lines, 18, y);
    y += lines.length * 4.4 + 2.5;
  }

  y += 2;
  if (y > 220) {
    doc.addPage();
    y = 18;
  }

  // Action
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(15, 23, 42);
  doc.text('3. ACTION — Prioritized HR Recommendations', 14, y);
  y += 4;

  autoTable(doc, {
    startY: y,
    head: [['Priority', 'Pattern & Evidence', 'Recommended Action', 'KPI & Monitoring']],
    body: story.recommendations.map((rec) => [
      `${rec.priority}\n(${rec.category})`,
      `${rec.identifiedPattern}\n\nEvidence: ${rec.supportingEvidence}`,
      `${rec.recommendedAction}\n\nOwner: ${rec.responsibleFunction}`,
      `${rec.successKpi}\nBaseline: ${rec.baselineValue}\n\n${rec.suggestedTargetMethod}\nPeriod: ${rec.monitoringPeriod}`,
    ]),
    theme: 'striped',
    headStyles: { fillColor: [17, 24, 39], fontSize: 8.5 },
    bodyStyles: { fontSize: 8, valign: 'top' },
    columnStyles: {
      0: { cellWidth: 26, fontStyle: 'bold' },
      1: { cellWidth: 52 },
      2: { cellWidth: 56 },
      3: { cellWidth: 48 },
    },
    margin: { left: 14, right: 14 },
  });

  y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 6;
  if (y > 265) {
    doc.addPage();
    y = 18;
  }
  doc.setFont('helvetica', 'italic');
  doc.setFontSize(8);
  doc.setTextColor(100, 116, 139);
  const govLines = doc.splitTextToSize(story.governanceNote, pageW - 28);
  doc.text(govLines, 14, y);

  addPageFooters(doc, studentInfo);
  doc.save(`AttritionLens_Business_Story_${analytics.kpis.totalHeadcount}.pdf`);
}

export async function exportFullReportPdf(
  story: StoryOutput,
  analytics: AnalyticsResult,
  filters: FilterState,
  metadata: DatasetMetadata,
  studentInfo: StudentProjectInfo
): Promise<void> {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageW = doc.internal.pageSize.getWidth();
  const filterSummary = describeActiveFilters(filters);

  let y = addPdfHeader(
    doc,
    'Complete HR Attrition Analytics Report',
    `Source: ${metadata.fileName} (${metadata.validRecordCount.toLocaleString()} records, ${metadata.invalidRowCount} invalid skipped)`,
    metadata.reportingPeriod,
    filterSummary
  );

  // Project metadata strip
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(71, 85, 105);
  const studentLine = `Bennett University · School of Management · Course: Business Storytelling (MBBA 3070L)${
    studentInfo.studentName ? ` · Prepared by: ${studentInfo.studentName}` : ''
  }${studentInfo.rollNumber ? ` (${studentInfo.rollNumber})` : ''}`;
  doc.text(doc.splitTextToSize(studentLine, pageW - 28), 14, y);
  y += 8;

  // Section 1: KPI Summary
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(15, 23, 42);
  doc.text('1. Executive KPI Summary', 14, y);
  y += 3;

  const { kpis, strongPerformers, payAndPromotion } = analytics;
  autoTable(doc, {
    startY: y,
    head: [['Metric', 'Calculated Value', 'Formula / Definition']],
    body: [
      ['Total Headcount', kpis.totalHeadcount.toLocaleString(), 'Total employees in selected population'],
      ['Total Employee Exits', kpis.totalExits.toLocaleString(), 'Employees with Attrition = Yes in scope'],
      ['Overall Attrition Rate', `${kpis.overallAttritionRate.toFixed(2)}%`, '(Total Exits / Total Headcount) × 100'],
      ['Voluntary Exits', kpis.voluntaryExits.toLocaleString(), 'Attrition = Yes and Exit_Type = Voluntary'],
      ['Involuntary Exits', kpis.involuntaryExits.toLocaleString(), 'Attrition = Yes and Exit_Type = Involuntary'],
      ['Voluntary Share of Exits', `${kpis.voluntaryShareOfExits.toFixed(2)}%`, '(Voluntary Exits / Total Exits) × 100'],
      ['Average Tenure of Leavers', kpis.avgTenureLeavers !== null ? `${kpis.avgTenureLeavers.toFixed(2)} years` : 'N/A', 'Mean Tenure_Years among Attrition = Yes'],
      ['Strong Performer Attrition (4–5)', `${strongPerformers.strongPerformerAttritionRate.toFixed(2)}% (${strongPerformers.strongPerformersLeft}/${strongPerformers.totalStrongPerformers})`, 'Exits among Performance_Rating 4 or 5'],
      ['Mean CTC (Leavers vs Active)', `₹${payAndPromotion.leaverAvgCTC?.toFixed(2) ?? 'N/A'}L vs ₹${payAndPromotion.nonLeaverAvgCTC?.toFixed(2) ?? 'N/A'}L`, 'Mean Annual_CTC_Lakh comparison'],
    ],
    theme: 'grid',
    headStyles: { fillColor: [37, 99, 235], fontSize: 8.5 },
    bodyStyles: { fontSize: 8 },
    margin: { left: 14, right: 14 },
  });

  y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 8;

  // Capture any visible charts marked with [data-report-chart]
  const chartEls = Array.from(document.querySelectorAll('[data-report-chart]'));
  if (chartEls.length > 0) {
    if (y > 210) {
      doc.addPage();
      y = 18;
    }
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(15, 23, 42);
    doc.text('2. Visual Analytics Snapshot', 14, y);
    y += 5;

    let col = 0;
    const boxW = (pageW - 34) / 2;
    const boxH = 54;
    for (const el of chartEls.slice(0, 4)) {
      const title = el.getAttribute('data-report-chart') || 'Chart';
      const svg = el.querySelector('svg.recharts-surface') as SVGSVGElement | null;
      if (!svg) continue;
      const rendered = await svgElementToPngDataUrl(svg);
      if (!rendered) continue;

      if (y + boxH + 10 > 276) {
        doc.addPage();
        y = 18;
        col = 0;
      }

      const x = col === 0 ? 14 : 14 + boxW + 6;
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8.5);
      doc.setTextColor(51, 65, 85);
      doc.text(title, x, y);

      const aspect = rendered.height / rendered.width;
      const drawH = Math.min(boxH, boxW * aspect);
      doc.addImage(rendered.dataUrl, 'PNG', x, y + 2, boxW, drawH);

      if (col === 1) {
        col = 0;
        y += boxH + 10;
      } else {
        col = 1;
      }
    }
    if (col === 1) y += boxH + 10;
  }

  // Breakdown Tables
  if (y > 210) {
    doc.addPage();
    y = 18;
  }
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(15, 23, 42);
  doc.text('3. Department, Level & Overtime Breakdown', 14, y);
  y += 3;

  autoTable(doc, {
    startY: y,
    head: [['Department', 'Headcount', 'Exits', 'Voluntary', 'Involuntary', 'Attrition Rate']],
    body: analytics.byDepartment.map((d) => [
      d.label,
      d.headcount.toLocaleString(),
      d.exits.toLocaleString(),
      d.voluntaryExits.toLocaleString(),
      d.involuntaryExits.toLocaleString(),
      `${d.attritionRate.toFixed(2)}%`,
    ]),
    theme: 'striped',
    headStyles: { fillColor: [17, 24, 39], fontSize: 8.5 },
    bodyStyles: { fontSize: 8 },
    margin: { left: 14, right: 14 },
  });

  y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 6;

  autoTable(doc, {
    startY: y,
    head: [['Exit Reason', 'Exits', 'Share of Exits']],
    body: analytics.exitReasons.map((r) => [
      r.reason,
      r.count.toLocaleString(),
      `${r.shareOfExits.toFixed(2)}%`,
    ]),
    theme: 'striped',
    headStyles: { fillColor: [20, 184, 166], fontSize: 8.5 },
    bodyStyles: { fontSize: 8 },
    margin: { left: 14, right: 14 },
  });

  y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 8;
  if (y > 215) {
    doc.addPage();
    y = 18;
  }

  // Main Findings & Story
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(15, 23, 42);
  doc.text('4. Main Findings (Context & Observed Associations)', 14, y);
  y += 5;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(51, 65, 85);
  for (const para of story.contextParagraphs) {
    const lines = doc.splitTextToSize(para, pageW - 28);
    doc.text(lines, 14, y);
    y += lines.length * 4.4 + 2;
  }
  for (const item of story.insightPoints) {
    if (y > 260) {
      doc.addPage();
      y = 18;
    }
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.8);
    doc.setTextColor(37, 99, 235);
    doc.text(`• ${item.label}`, 14, y);
    y += 4;
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(51, 65, 85);
    const lines = doc.splitTextToSize(item.detail, pageW - 32);
    doc.text(lines, 18, y);
    y += lines.length * 4.2 + 2;
  }

  y += 4;
  if (y > 210) {
    doc.addPage();
    y = 18;
  }
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(15, 23, 42);
  doc.text('5. Three Prioritized HR Recommendations', 14, y);
  y += 3;

  autoTable(doc, {
    startY: y,
    head: [['Priority & Area', 'Issue & Dataset Evidence', 'Proposed Intervention', 'KPI, Baseline & Target Method']],
    body: story.recommendations.map((rec) => [
      `${rec.priority}\n${rec.category}`,
      `${rec.businessIssue}\n\nEvidence: ${rec.supportingEvidence}`,
      `${rec.recommendedAction}\n\nResponsible: ${rec.responsibleFunction}`,
      `${rec.successKpi}\nBaseline: ${rec.baselineValue}\n\n${rec.suggestedTargetMethod}\nMonitoring: ${rec.monitoringPeriod}`,
    ]),
    theme: 'grid',
    headStyles: { fillColor: [17, 24, 39], fontSize: 8 },
    bodyStyles: { fontSize: 7.8, valign: 'top' },
    margin: { left: 14, right: 14 },
  });

  y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 8;
  if (y > 240) {
    doc.addPage();
    y = 18;
  }

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(15, 23, 42);
  doc.text('6. Data Source & Calculation Methodology', 14, y);
  y += 5;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(71, 85, 105);
  const methodologyLines = [
    `• Source Dataset: ${metadata.fileName} (${metadata.validRecordCount.toLocaleString()} valid records loaded; ${metadata.invalidRowCount} invalid rows excluded).`,
    '• Attrition Rate Formula: (Employees with Attrition = Yes in active exit scope / Total employees matching population filters) × 100.',
    '• Voluntary Share of Exits: (Voluntary Exits / Total Exits) × 100. Strong Performers defined as Performance_Rating 4 or 5.',
    '• Governance: Statistical associations do not establish causation. Gender and Age are excluded from evaluative recommendations; no individual risk scoring or punitive targeting is performed.',
  ];
  for (const m of methodologyLines) {
    const lines = doc.splitTextToSize(m, pageW - 28);
    doc.text(lines, 14, y);
    y += lines.length * 4.2 + 1.5;
  }

  addPageFooters(doc, studentInfo);
  doc.save(`AttritionLens_Complete_HR_Report_${analytics.kpis.totalHeadcount}.pdf`);
}
