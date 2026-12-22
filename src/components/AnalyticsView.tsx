import { useMemo } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { CampusEvent } from '../types/campus';
import { formatPKR, formatShortPKR } from '../utils/formatting';

interface AnalyticsViewProps {
  events: CampusEvent[];
}

export default function AnalyticsView({ events }: AnalyticsViewProps) {
  const completedEvents = useMemo(
    () => events.filter((e) => e.status === 'Completed'),
    [events]
  );

  const turnoutTotals = useMemo(() => {
    const reg = completedEvents.reduce((s, e) => s + e.registeredCount, 0);
    const checked = completedEvents.reduce((s, e) => s + e.checkedInCount, 0);
    const rate = reg > 0 ? Math.round((checked / reg) * 100) : 0;
    const allocated = completedEvents.reduce((s, e) => s + e.budgetAllocated, 0);
    const actual = completedEvents.reduce((s, e) => s + e.budgetActual, 0);
    const savingsPct = allocated > 0 ? (((allocated - actual) / allocated) * 100).toFixed(1) : '0.0';
    return { reg, checked, rate, allocated, actual, savingsPct };
  }, [completedEvents]);

  const turnoutChartData = useMemo(
    () =>
      completedEvents.map((ev) => ({
        name: ev.code,
        title: ev.title,
        registered: ev.registeredCount,
        checkedIn: ev.checkedInCount,
        rate: ev.registeredCount > 0 ? Math.round((ev.checkedInCount / ev.registeredCount) * 100) : 0,
      })),
    [completedEvents]
  );

  const societyBreakdown = useMemo(() => {
    const map = new Map<string, { society: string; events: number; registrations: number; budget: number }>();
    for (const ev of events) {
      if (ev.status === 'Rejected') continue;
      const prev = map.get(ev.society) || { society: ev.society, events: 0, registrations: 0, budget: 0 };
      prev.events += 1;
      prev.registrations += ev.registeredCount;
      prev.budget += ev.budgetAllocated;
      map.set(ev.society, prev);
    }
    return Array.from(map.values()).sort((a, b) => b.registrations - a.registrations);
  }, [events]);

  const budgetCompareData = useMemo(
    () =>
      completedEvents.map((ev) => ({
        name: ev.code,
        allocated: ev.budgetAllocated,
        actual: ev.budgetActual,
      })),
    [completedEvents]
  );

  const avgRating = useMemo(() => {
    const rated = completedEvents.filter((e) => typeof e.ratingAvg === 'number');
    if (rated.length === 0) return null;
    const sum = rated.reduce((s, e) => s + (e.ratingAvg || 0), 0);
    return (sum / rated.length).toFixed(1);
  }, [completedEvents]);

  return (
    <div className="space-y-6">
      {/* KPI Summary Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 bg-white border border-line rounded-md divide-y lg:divide-y-0 lg:divide-x divide-line">
        <div className="p-5">
          <p className="text-xs text-ink-subtle">Avg. check-in rate</p>
          <p className="text-2xl font-semibold text-ink tabular-nums mt-1">{turnoutTotals.rate}%</p>
          <p className="text-xs text-ink-muted mt-1 tabular-nums">
            {turnoutTotals.checked} of {turnoutTotals.reg} checked in
          </p>
        </div>
        <div className="p-5">
          <p className="text-xs text-ink-subtle">Budget savings</p>
          <p className="text-2xl font-semibold text-emerald-800 tabular-nums mt-1">{turnoutTotals.savingsPct}%</p>
          <p className="text-xs text-ink-muted mt-1">Below completed ceilings</p>
        </div>
        <div className="p-5">
          <p className="text-xs text-ink-subtle">Post-event feedback</p>
          <p className="text-2xl font-semibold text-ink tabular-nums mt-1">
            {avgRating ? `${avgRating} / 5` : 'N/A'}
          </p>
          <p className="text-xs text-ink-muted mt-1 tabular-nums">
            Across {completedEvents.length} completed events
          </p>
        </div>
        <div className="p-5">
          <p className="text-xs text-ink-subtle">Adoption target (KPI O4)</p>
          <p className="text-2xl font-semibold text-ink tabular-nums mt-1">70%</p>
          <p className="text-xs text-ink-muted mt-1">Goal by 15 September 2027</p>
        </div>
      </section>

      {/* Two side-by-side charts */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="bg-white border border-line rounded-md p-6">
          <div className="mb-4">
            <h2 className="text-sm font-semibold text-ink">Registration vs. QR check-in attendance</h2>
            <p className="text-xs text-ink-muted mt-0.5">Completed Fall/Winter 2026 SZABIST pilot events</p>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={turnoutChartData} margin={{ top: 8, right: 12, left: -12, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e6ec" vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#525d6d' }} axisLine={{ stroke: '#e2e6ec' }} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#525d6d' }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#ffffff',
                    borderColor: '#e2e6ec',
                    borderRadius: 6,
                    fontSize: 12,
                  }}
                />
                <Bar dataKey="registered" name="Registered" fill="#cbd5e1" radius={[2, 2, 0, 0]} />
                <Bar dataKey="checkedIn" name="QR checked in" fill="#0f294a" radius={[2, 2, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white border border-line rounded-md p-6">
          <div className="mb-4">
            <h2 className="text-sm font-semibold text-ink">Completed event budget vs. actual (PKR)</h2>
            <p className="text-xs text-ink-muted mt-0.5">All three completed events finished under approved ceiling</p>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={budgetCompareData} margin={{ top: 8, right: 12, left: 0, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e6ec" vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#525d6d' }} axisLine={{ stroke: '#e2e6ec' }} tickLine={false} />
                <YAxis tickFormatter={(v) => `${Math.round(v / 1000)}k`} tick={{ fontSize: 11, fill: '#525d6d' }} axisLine={false} tickLine={false} />
                <Tooltip
                  formatter={(v) => formatPKR(Number(v))}
                  contentStyle={{
                    backgroundColor: '#ffffff',
                    borderColor: '#e2e6ec',
                    borderRadius: 6,
                    fontSize: 12,
                  }}
                />
                <Bar dataKey="allocated" name="Allocated" fill="#cbd5e1" radius={[2, 2, 0, 0]} />
                <Bar dataKey="actual" name="Actual spend" fill="#1f5288" radius={[2, 2, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </section>

      {/* Society Participation Table */}
      <section className="bg-white border border-line rounded-md overflow-hidden">
        <div className="px-5 py-3.5 border-b border-line">
          <h3 className="text-sm font-semibold text-ink">Participation by society &amp; department</h3>
        </div>
        <div className="overflow-x-auto scroll-thin">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-line bg-canvas text-ink-subtle">
                <th className="px-4 py-2.5 font-medium">Society / Office</th>
                <th className="px-4 py-2.5 font-medium text-right">Events</th>
                <th className="px-4 py-2.5 font-medium text-right">Total registrations</th>
                <th className="px-4 py-2.5 font-medium text-right">Budget allocated</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {societyBreakdown.map((row) => (
                <tr key={row.society} className="hover:bg-canvas/60">
                  <td className="px-4 py-3 font-medium text-ink">{row.society}</td>
                  <td className="px-4 py-3 text-right font-mono tabular-nums text-ink-muted">{row.events}</td>
                  <td className="px-4 py-3 text-right font-mono tabular-nums text-ink">{row.registrations}</td>
                  <td className="px-4 py-3 text-right font-mono tabular-nums text-ink">{formatShortPKR(row.budget)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
