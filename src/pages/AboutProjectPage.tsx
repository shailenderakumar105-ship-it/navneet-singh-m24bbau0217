import React from 'react';
import { BookOpen, Calculator, GraduationCap, ShieldCheck } from 'lucide-react';
import type { DatasetMetadata, StudentProjectInfo } from '../types/hr';

interface AboutProjectPageProps {
  metadata: DatasetMetadata | null;
  studentInfo: StudentProjectInfo;
  onUpdateStudentInfo: (next: StudentProjectInfo) => void;
}

export const AboutProjectPage: React.FC<AboutProjectPageProps> = ({
  metadata,
  studentInfo,
  onUpdateStudentInfo,
}) => {
  return (
    <div className="space-y-6">
      <header className="bg-white rounded-xl border border-slate-200/80 shadow-xs p-5">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-[#111827] text-white flex items-center justify-center shrink-0">
            <GraduationCap className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-lg font-display font-bold text-slate-900">
              About Project — AttritionLens – HR Attrition Story Desk
            </h1>
            <p className="text-xs text-slate-500">
              Bennett University · School of Management · Business Storytelling (MBBA 3070L)
            </p>
          </div>
        </div>
      </header>

      {/* Academic Attribution + Editable Student Fields */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-6 bg-white rounded-xl border border-slate-200/80 shadow-xs p-5 space-y-4">
          <h2 className="text-sm font-display font-semibold text-slate-900">
            Course & Project Specifications
          </h2>

          <dl className="divide-y divide-slate-100 text-xs">
            {[
              ['Project', 'AttritionLens – HR Attrition Story Desk'],
              ['University', 'Bennett University'],
              ['School', 'School of Management'],
              ['Course', 'Business Storytelling'],
              ['Course Code', 'MBBA 3070L'],
              ['Project Type', 'Individual End-Term Project'],
              ['Dataset', metadata?.fileName ?? 'HR_Attrition_Dataset.xlsx'],
              ['Reporting Period', metadata?.reportingPeriod ?? '1 April 2025 – 31 March 2026'],
            ].map(([term, desc]) => (
              <div key={term} className="py-2.5 flex items-center justify-between gap-4">
                <dt className="text-slate-500 font-medium">{term}</dt>
                <dd className="text-slate-900 font-semibold text-right">{desc}</dd>
              </div>
            ))}
          </dl>
        </div>

        <div className="lg:col-span-6 bg-white rounded-xl border border-slate-200/80 shadow-xs p-5 space-y-4">
          <div>
            <h2 className="text-sm font-display font-semibold text-slate-900">
              Student Submission Details (Editable)
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Saved locally in your browser and automatically included in downloaded PDF reports.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <label className="block space-y-1.5">
              <span className="font-medium text-slate-700">Student Name</span>
              <input
                type="text"
                value={studentInfo.studentName}
                onChange={(e) =>
                  onUpdateStudentInfo({ ...studentInfo, studentName: e.target.value })
                }
                placeholder="Enter full name"
                className="w-full px-3 py-2 rounded-lg border border-slate-200 focus:outline-none focus:border-[#2563EB]"
              />
            </label>

            <label className="block space-y-1.5">
              <span className="font-medium text-slate-700">Roll Number</span>
              <input
                type="text"
                value={studentInfo.rollNumber}
                onChange={(e) =>
                  onUpdateStudentInfo({ ...studentInfo, rollNumber: e.target.value })
                }
                placeholder="e.g., E23MBBA001"
                className="w-full px-3 py-2 rounded-lg border border-slate-200 focus:outline-none focus:border-[#2563EB]"
              />
            </label>

            <label className="block space-y-1.5">
              <span className="font-medium text-slate-700">Programme</span>
              <input
                type="text"
                value={studentInfo.programme}
                onChange={(e) =>
                  onUpdateStudentInfo({ ...studentInfo, programme: e.target.value })
                }
                placeholder="e.g., MBA / BBA"
                className="w-full px-3 py-2 rounded-lg border border-slate-200 focus:outline-none focus:border-[#2563EB]"
              />
            </label>

            <label className="block space-y-1.5">
              <span className="font-medium text-slate-700">Semester</span>
              <input
                type="text"
                value={studentInfo.semester}
                onChange={(e) =>
                  onUpdateStudentInfo({ ...studentInfo, semester: e.target.value })
                }
                placeholder="e.g., Semester VI"
                className="w-full px-3 py-2 rounded-lg border border-slate-200 focus:outline-none focus:border-[#2563EB]"
              />
            </label>
          </div>

          {metadata?.notes && metadata.notes.length > 0 && (
            <div className="pt-3 border-t border-slate-200/80 space-y-2">
              <h3 className="text-xs font-semibold text-slate-900">Workbook Notes</h3>
              <ul className="space-y-1 text-xs text-slate-600 list-disc pl-4">
                {metadata.notes.map((n, idx) => (
                  <li key={idx}>{n}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </section>

      {/* Calculation Methodology & Governance */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="bg-white rounded-xl border border-slate-200/80 shadow-xs p-5 space-y-3">
          <div className="flex items-center gap-2">
            <Calculator className="w-4 h-4 text-[#2563EB]" />
            <h2 className="text-sm font-display font-semibold text-slate-900">
              Calculation Methodology
            </h2>
          </div>
          <ul className="space-y-2 text-xs text-slate-600 leading-relaxed list-disc pl-4">
            <li>
              <strong>Total Headcount:</strong> Count of all employees matching the active organizational filters (Department, Job Level, Location, Work Mode, Overtime).
            </li>
            <li>
              <strong>Total Exits:</strong> Count of employees with <code className="font-mono text-slate-800">Attrition = Yes</code> within the active exit-type scope.
            </li>
            <li>
              <strong>Overall Attrition Rate:</strong> <code className="font-mono text-slate-800">(Total Exits / Total Headcount) × 100</code>, reported to two decimal places. Always uses the entire filtered segment as denominator, never only leavers.
            </li>
            <li>
              <strong>Voluntary Share of Exits:</strong> <code className="font-mono text-slate-800">(Voluntary Exits / Total Exits) × 100</code>.
            </li>
            <li>
              <strong>Average Tenure of Leavers:</strong> Arithmetic mean of <code className="font-mono text-slate-800">Tenure_Years</code> among exited employees.
            </li>
            <li>
              <strong>Strong Performers:</strong> Employees with <code className="font-mono text-slate-800">Performance_Rating</code> 4 or 5. Strong Performer Attrition Rate = <code className="font-mono text-slate-800">(Strong Performers Who Left / Total Strong Performers) × 100</code>.
            </li>
          </ul>
        </div>

        <div className="bg-white rounded-xl border border-slate-200/80 shadow-xs p-5 space-y-3">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-[#14B8A6]" />
            <h2 className="text-sm font-display font-semibold text-slate-900">
              Data Governance & Ethical Guardrails
            </h2>
          </div>
          <ul className="space-y-2 text-xs text-slate-600 leading-relaxed list-disc pl-4">
            <li>Uses only the provided synthetic classroom dataset or user-uploaded workbook; zero fabricated figures.</li>
            <li>All insights are explicitly framed as statistical associations, never proven causal claims.</li>
            <li>Gender and Age are never used to judge employees or recommend discriminatory interventions.</li>
            <li>No individual risk scoring, predictive profiling, or punitive recommendations against individual employees.</li>
            <li>Blank exit reasons are isolated as &ldquo;Not Recorded (Blank)&rdquo; and never inferred as a specific reason.</li>
          </ul>
        </div>
      </section>

      {/* Data Dictionary Table */}
      {metadata && (
        <section className="bg-white rounded-xl border border-slate-200/80 shadow-xs overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200/80 flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-[#2563EB]" />
            <h2 className="text-sm font-display font-semibold text-slate-900">
              Dataset Schema & Data Dictionary ({metadata.dataDictionary.length} fields)
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 font-medium">
                  <th className="py-2.5 px-4">Column</th>
                  <th className="py-2.5 px-4">Type</th>
                  <th className="py-2.5 px-4">Description</th>
                  <th className="py-2.5 px-4">Allowed Values</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {metadata.dataDictionary.map((entry) => (
                  <tr key={entry.column} className="hover:bg-slate-50/70">
                    <td className="py-2 px-4 font-mono font-medium text-slate-900">{entry.column}</td>
                    <td className="py-2 px-4 text-slate-600 whitespace-nowrap">{entry.type}</td>
                    <td className="py-2 px-4 text-slate-700">{entry.description}</td>
                    <td className="py-2 px-4 text-slate-500">{entry.allowedValues}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
};
