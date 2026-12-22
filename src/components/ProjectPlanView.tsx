import { ExternalLink, AlertCircle } from 'lucide-react';
import { NavSection } from '../types/campus';
import {
  PMP_DELIVERABLES,
  PMP_OBJECTIVES,
  PMP_REQUIREMENTS,
  PMP_RISKS,
  PMP_TEAM,
} from '../data/seedData';

interface ProjectPlanViewProps {
  onNavigate: (section: NavSection) => void;
}

export default function ProjectPlanView({ onNavigate }: ProjectPlanViewProps) {
  return (
    <div className="space-y-6">
      {/* Document Header Card */}
      <section className="bg-white border border-line rounded-md p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <p className="text-xs text-ink-subtle">
            SZABIST · Project Management Plan v0.1 (Draft) · 22 December 2026
          </p>
          <h2 className="text-xl font-semibold text-ink tracking-tight mt-1">
            CampusEventX: Integrated University &amp; College Events Management System
          </h2>
          <p className="text-xs text-ink-muted mt-1.5 max-w-2xl leading-relaxed">
            Six-month delivery plan led by Project Manager Farah Riaz with an eight-member cross-functional team, delivering eight formal deliverables through six approval gates ahead of the 15 August 2027 Fall semester launch.
          </p>
        </div>
        <a
          href="/assets/aistudio/CampusEventX_Project_Management_Plan_bc79d0ae.pdf"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium bg-navy-900 text-white rounded hover:bg-navy-800 transition-colors whitespace-nowrap shrink-0 self-start md:self-auto"
        >
          Open source PDF
          <ExternalLink className="w-3.5 h-3.5" />
        </a>
      </section>

      {/* Draft Budget Reconciliation Note */}
      <section className="flex items-start gap-3 p-4 bg-amber-50 border border-amber-200 rounded-md text-xs text-amber-950">
        <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-amber-800" />
        <p className="leading-relaxed">
          <span className="font-semibold">Governance note for Gate 1 review:</span> Draft v0.1 reports two different cost totals — <span className="font-mono tabular-nums">PKR 8,800,000</span> in Section 1.7 (Summary Budget) and <span className="font-mono tabular-nums">PKR 40,520,986</span> in Section 11.7 (Cost Budget). Issue I01 remains open until the Project Sponsor confirms the approved ceiling.
        </p>
      </section>

      {/* Objectives / KPIs */}
      <section className="bg-white border border-line rounded-md overflow-hidden">
        <div className="px-5 py-3.5 border-b border-line">
          <h3 className="text-sm font-semibold text-ink">Project objectives &amp; KPIs</h3>
        </div>
        <div className="overflow-x-auto scroll-thin">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-line bg-canvas text-ink-subtle">
                <th className="px-4 py-2.5 font-medium">ID</th>
                <th className="px-4 py-2.5 font-medium">Objective</th>
                <th className="px-4 py-2.5 font-medium">Success measure / target</th>
                <th className="px-4 py-2.5 font-medium">Owner</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {PMP_OBJECTIVES.map((obj) => (
                <tr key={obj.id} className="hover:bg-canvas/60">
                  <td className="px-4 py-3 font-mono text-ink-subtle whitespace-nowrap">{obj.id}</td>
                  <td className="px-4 py-3 font-medium text-ink whitespace-nowrap">{obj.name}</td>
                  <td className="px-4 py-3 text-ink-muted">{obj.target}</td>
                  <td className="px-4 py-3 text-ink whitespace-nowrap">{obj.owner}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Requirements Traceability Matrix linked to live views */}
      <section className="bg-white border border-line rounded-md overflow-hidden">
        <div className="px-5 py-3.5 border-b border-line">
          <h3 className="text-sm font-semibold text-ink">Requirements traceability matrix (R01–R08)</h3>
        </div>
        <div className="overflow-x-auto scroll-thin">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-line bg-canvas text-ink-subtle">
                <th className="px-4 py-2.5 font-medium">Req. ID</th>
                <th className="px-4 py-2.5 font-medium">Requirement</th>
                <th className="px-4 py-2.5 font-medium">Priority</th>
                <th className="px-4 py-2.5 font-medium">Deliverable</th>
                <th className="px-4 py-2.5 font-medium">Verification</th>
                <th className="px-4 py-2.5 font-medium text-right">Prototype module</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {PMP_REQUIREMENTS.map((req) => (
                <tr key={req.id} className="hover:bg-canvas/60">
                  <td className="px-4 py-3 font-mono text-ink-subtle whitespace-nowrap">{req.id}</td>
                  <td className="px-4 py-3 font-medium text-ink">{req.description}</td>
                  <td className={`px-4 py-3 whitespace-nowrap ${req.priority === 'Must' ? 'font-medium text-navy-900' : 'text-ink-muted'}`}>
                    {req.priority}
                  </td>
                  <td className="px-4 py-3 font-mono text-ink-muted whitespace-nowrap">{req.deliverable}</td>
                  <td className="px-4 py-3 text-ink-muted whitespace-nowrap">{req.verification}</td>
                  <td className="px-4 py-3 text-right whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => onNavigate(req.section)}
                      className="text-navy-700 font-medium hover:underline cursor-pointer"
                    >
                      Open module
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Deliverables & Team in 2 columns */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="bg-white border border-line rounded-md overflow-hidden">
          <div className="px-5 py-3.5 border-b border-line">
            <h3 className="text-sm font-semibold text-ink">Major deliverables &amp; gates (D1–D8)</h3>
          </div>
          <div className="divide-y divide-line">
            {PMP_DELIVERABLES.map((d) => (
              <div key={d.id} className="px-5 py-3 text-xs flex items-start justify-between gap-3">
                <div>
                  <p className="font-medium text-ink">
                    <span className="font-mono text-ink-subtle mr-1.5">{d.id}</span>
                    {d.title}
                  </p>
                  <p className="text-ink-muted mt-0.5">{d.owner}</p>
                </div>
                <div className="text-right whitespace-nowrap shrink-0 tabular-nums">
                  <p className="font-medium text-ink">{d.gate}</p>
                  <p className="text-ink-subtle mt-0.5">{d.due}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white border border-line rounded-md overflow-hidden">
          <div className="px-5 py-3.5 border-b border-line">
            <h3 className="text-sm font-semibold text-ink">Project team (8 members)</h3>
          </div>
          <div className="divide-y divide-line">
            {PMP_TEAM.map((m) => (
              <div key={m.name} className="px-5 py-3 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <p className="font-semibold text-ink">{m.name}</p>
                  <span className="text-ink-subtle whitespace-nowrap shrink-0">{m.role}</span>
                </div>
                <p className="text-ink-muted mt-0.5 leading-relaxed">{m.focus}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Risk Register */}
      <section className="bg-white border border-line rounded-md overflow-hidden">
        <div className="px-5 py-3.5 border-b border-line">
          <h3 className="text-sm font-semibold text-ink">Risk register (R1–R4)</h3>
        </div>
        <div className="overflow-x-auto scroll-thin">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-line bg-canvas text-ink-subtle">
                <th className="px-4 py-2.5 font-medium">ID</th>
                <th className="px-4 py-2.5 font-medium">Category</th>
                <th className="px-4 py-2.5 font-medium text-right">Score</th>
                <th className="px-4 py-2.5 font-medium">Risk summary</th>
                <th className="px-4 py-2.5 font-medium">Mitigation / action</th>
                <th className="px-4 py-2.5 font-medium">Owner</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {PMP_RISKS.map((r) => (
                <tr key={r.id} className="hover:bg-canvas/60">
                  <td className="px-4 py-3 font-mono text-ink-subtle whitespace-nowrap">{r.id}</td>
                  <td className="px-4 py-3 text-ink whitespace-nowrap">{r.category}</td>
                  <td className="px-4 py-3 text-right font-mono tabular-nums text-amber-800 whitespace-nowrap">
                    {r.score} ({r.rating})
                  </td>
                  <td className="px-4 py-3 text-ink-muted">{r.summary}</td>
                  <td className="px-4 py-3 text-ink-muted">{r.strategy}: {r.mitigation}</td>
                  <td className="px-4 py-3 text-ink whitespace-nowrap">{r.owner}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
