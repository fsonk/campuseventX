import React, { useMemo, useState } from 'react';
import { Download, Plus, Trash2 } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { BudgetLineItem, CampusEvent } from '../types/campus';
import { downloadCsv, formatPKR, formatShortPKR } from '../utils/formatting';

interface BudgetsViewProps {
  events: CampusEvent[];
  onAddBudgetItem: (eventId: string, item: Omit<BudgetLineItem, 'id'>) => void;
  onRemoveBudgetItem: (eventId: string, itemId: string) => void;
}

const EXPENSE_CATEGORIES: BudgetLineItem['category'][] = [
  'Printing & Signage',
  'Stage & Seating',
  'Guest Honorarium',
  'Certificates & Kits',
  'Logistics & Hospitality',
  'Equipment Consumables',
];

export default function BudgetsView({
  events,
  onAddBudgetItem,
  onRemoveBudgetItem,
}: BudgetsViewProps) {
  const [selectedEventId, setSelectedEventId] = useState(events[0]?.id || '');
  const [category, setCategory] = useState<BudgetLineItem['category']>('Printing & Signage');
  const [description, setDescription] = useState('');
  const [allocated, setAllocated] = useState(25000);
  const [actual, setActual] = useState(0);
  const [status, setStatus] = useState<BudgetLineItem['status']>('Planned');

  const activeEvents = events.filter((e) => e.status !== 'Rejected');
  const totals = useMemo(() => {
    const totalAllocated = activeEvents.reduce((s, e) => s + e.budgetAllocated, 0);
    const totalActual = activeEvents.reduce((s, e) => s + e.budgetActual, 0);
    const remaining = totalAllocated - totalActual;
    const utilPct = totalAllocated > 0 ? Math.round((totalActual / totalAllocated) * 100) : 0;
    return { totalAllocated, totalActual, remaining, utilPct };
  }, [activeEvents]);

  const categoryBreakdown = useMemo(() => {
    const map = new Map<string, { name: string; allocated: number; actual: number }>();
    for (const ev of activeEvents) {
      for (const item of ev.budgetItems) {
        const prev = map.get(item.category) || { name: item.category, allocated: 0, actual: 0 };
        prev.allocated += item.allocated;
        prev.actual += item.actual;
        map.set(item.category, prev);
      }
    }
    return Array.from(map.values()).sort((a, b) => b.allocated - a.allocated);
  }, [activeEvents]);

  const selectedEvent = events.find((e) => e.id === selectedEventId) || events[0];

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedEvent || !description.trim()) return;
    onAddBudgetItem(selectedEvent.id, {
      category,
      description: description.trim(),
      allocated: Math.max(0, Number(allocated) || 0),
      actual: Math.max(0, Number(actual) || 0),
      status,
    });
    setDescription('');
    setActual(0);
  };

  const handleExport = () => {
    const rows: (string | number)[][] = [];
    for (const ev of activeEvents) {
      for (const item of ev.budgetItems) {
        rows.push([
          ev.code,
          ev.title,
          ev.society,
          item.category,
          item.description,
          item.allocated,
          item.actual,
          item.allocated - item.actual,
          item.status,
        ]);
      }
    }
    downloadCsv(
      'szabist-campuseventx-budgets.csv',
      ['Event Code', 'Event Title', 'Society', 'Category', 'Description', 'Allocated PKR', 'Actual PKR', 'Variance PKR', 'Status'],
      rows
    );
  };

  return (
    <div className="space-y-6">
      {/* Summary Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 bg-white border border-line rounded-md divide-y lg:divide-y-0 lg:divide-x divide-line">
        <div className="p-5">
          <p className="text-xs text-ink-subtle">Total allocated</p>
          <p className="text-xl lg:text-2xl font-semibold text-ink font-mono tabular-nums mt-1">
            {formatShortPKR(totals.totalAllocated)}
          </p>
          <p className="text-xs text-ink-muted mt-1">{activeEvents.length} active &amp; completed events</p>
        </div>
        <div className="p-5">
          <p className="text-xs text-ink-subtle">Actual spend logged</p>
          <p className="text-xl lg:text-2xl font-semibold text-ink font-mono tabular-nums mt-1">
            {formatShortPKR(totals.totalActual)}
          </p>
          <p className="text-xs text-ink-muted mt-1 tabular-nums">{totals.utilPct}% of total ceiling</p>
        </div>
        <div className="p-5">
          <p className="text-xs text-ink-subtle">Remaining balance</p>
          <p className={`text-xl lg:text-2xl font-semibold font-mono tabular-nums mt-1 ${totals.remaining >= 0 ? 'text-emerald-800' : 'text-red-800'}`}>
            {formatShortPKR(totals.remaining)}
          </p>
          <p className="text-xs text-ink-muted mt-1">Available across departments</p>
        </div>
        <div className="p-5 flex flex-col justify-between">
          <div>
            <p className="text-xs text-ink-subtle">Reporting</p>
            <p className="text-sm font-medium text-ink mt-1">Event ledger export</p>
          </div>
          <button
            type="button"
            onClick={handleExport}
            className="mt-2 inline-flex items-center gap-1.5 text-xs font-medium text-navy-700 hover:text-navy-900 cursor-pointer self-start"
          >
            <Download className="w-3.5 h-3.5" />
            Download CSV
          </button>
        </div>
      </section>

      {/* Spend by Category Chart */}
      <section className="bg-white border border-line rounded-md p-6">
        <div className="mb-4">
          <h2 className="text-base font-semibold text-ink">Departmental spend by expense category (PKR)</h2>
          <p className="text-xs text-ink-muted mt-0.5">
            Tracks operational event expenses. Excludes campus Wi-Fi, AV hardware upgrades, and catering per Project Scope §7.3.1.
          </p>
        </div>
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={categoryBreakdown} margin={{ top: 8, right: 16, left: 8, bottom: 8 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e6ec" vertical={false} />
              <XAxis
                dataKey="name"
                tick={{ fontSize: 11, fill: '#525d6d' }}
                axisLine={{ stroke: '#e2e6ec' }}
                tickLine={false}
              />
              <YAxis
                tickFormatter={(v) => `${Math.round(v / 1000)}k`}
                tick={{ fontSize: 11, fill: '#525d6d' }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip
                formatter={(value) => formatPKR(Number(value))}
                contentStyle={{
                  backgroundColor: '#ffffff',
                  borderColor: '#e2e6ec',
                  borderRadius: 6,
                  fontSize: 12,
                }}
              />
              <Bar dataKey="allocated" name="Allocated" fill="#cbd5e1" radius={[2, 2, 0, 0]} />
              <Bar dataKey="actual" name="Actual spend" fill="#0f294a" radius={[2, 2, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>

      {/* Per-Event Line Items Ledger */}
      <section className="bg-white border border-line rounded-md overflow-hidden">
        <div className="px-5 py-4 border-b border-line flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-semibold text-ink">Event budget ledger</h3>
            {selectedEvent && (
              <p className="text-xs text-ink-muted mt-0.5 tabular-nums">
                Allocated {formatPKR(selectedEvent.budgetAllocated)} · Actual {formatPKR(selectedEvent.budgetActual)} · Variance {formatPKR(selectedEvent.budgetAllocated - selectedEvent.budgetActual)}
              </p>
            )}
          </div>
          <select
            value={selectedEventId}
            onChange={(e) => setSelectedEventId(e.target.value)}
            aria-label="Select event budget"
            className="px-3 py-2 text-xs border border-line-strong rounded bg-white text-ink sm:w-80 focus:outline-none focus:border-navy-700"
          >
            {events.map((ev) => (
              <option key={ev.id} value={ev.id}>
                {ev.code} — {ev.title}
              </option>
            ))}
          </select>
        </div>

        <div className="overflow-x-auto scroll-thin">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-line bg-canvas text-ink-subtle">
                <th className="px-4 py-2.5 font-medium">Category</th>
                <th className="px-4 py-2.5 font-medium">Description</th>
                <th className="px-4 py-2.5 font-medium">Status</th>
                <th className="px-4 py-2.5 font-medium text-right">Allocated</th>
                <th className="px-4 py-2.5 font-medium text-right">Actual</th>
                <th className="px-4 py-2.5 font-medium text-right">Variance</th>
                <th className="px-4 py-2.5 font-medium text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {selectedEvent && selectedEvent.budgetItems.length > 0 ? (
                selectedEvent.budgetItems.map((item) => {
                  const variance = item.allocated - item.actual;
                  return (
                    <tr key={item.id} className="hover:bg-canvas/60">
                      <td className="px-4 py-3 font-medium text-ink whitespace-nowrap">{item.category}</td>
                      <td className="px-4 py-3 text-ink-muted">{item.description}</td>
                      <td className="px-4 py-3 text-ink-muted whitespace-nowrap">{item.status}</td>
                      <td className="px-4 py-3 text-right font-mono tabular-nums text-ink whitespace-nowrap">
                        {formatPKR(item.allocated)}
                      </td>
                      <td className="px-4 py-3 text-right font-mono tabular-nums text-ink whitespace-nowrap">
                        {formatPKR(item.actual)}
                      </td>
                      <td className={`px-4 py-3 text-right font-mono tabular-nums whitespace-nowrap ${variance >= 0 ? 'text-emerald-800' : 'text-red-800'}`}>
                        {formatPKR(variance)}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => onRemoveBudgetItem(selectedEvent.id, item.id)}
                          className="p-1 text-ink-subtle hover:text-red-700 cursor-pointer"
                          aria-label={`Remove ${item.description}`}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-ink-muted">
                    No expense line items recorded for this event yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Add Line Item Form */}
        {selectedEvent && (
          <form onSubmit={handleAdd} className="p-4 bg-canvas border-t border-line grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end">
            <div className="sm:col-span-2">
              <label className="block text-[11px] font-medium text-ink-subtle mb-1">Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as BudgetLineItem['category'])}
                className="w-full px-2.5 py-2 text-xs bg-white border border-line-strong rounded"
              >
                {EXPENSE_CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
            <div className="sm:col-span-3">
              <label className="block text-[11px] font-medium text-ink-subtle mb-1">Description</label>
              <input
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="e.g., Stage banners & passes"
                className="w-full px-2.5 py-2 text-xs bg-white border border-line-strong rounded"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-[11px] font-medium text-ink-subtle mb-1">Allocated (PKR)</label>
              <input
                type="number"
                min={0}
                value={allocated}
                onChange={(e) => setAllocated(Number(e.target.value))}
                className="w-full px-2.5 py-2 text-xs bg-white border border-line-strong rounded tabular-nums"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-[11px] font-medium text-ink-subtle mb-1">Actual (PKR)</label>
              <input
                type="number"
                min={0}
                value={actual}
                onChange={(e) => setActual(Number(e.target.value))}
                className="w-full px-2.5 py-2 text-xs bg-white border border-line-strong rounded tabular-nums"
              />
            </div>
            <div className="sm:col-span-1">
              <label className="block text-[11px] font-medium text-ink-subtle mb-1">Status</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as BudgetLineItem['status'])}
                className="w-full px-2 py-2 text-xs bg-white border border-line-strong rounded"
              >
                <option value="Planned">Planned</option>
                <option value="Committed">Committed</option>
                <option value="Paid">Paid</option>
              </select>
            </div>
            <div className="sm:col-span-2">
              <button
                type="submit"
                className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium bg-navy-900 text-white rounded hover:bg-navy-800 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Add item
              </button>
            </div>
          </form>
        )}
      </section>
    </div>
  );
}
