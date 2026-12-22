import React, { useMemo, useState } from 'react';
import { CheckCircle2, ScanLine, ShieldAlert, XCircle } from 'lucide-react';
import { CampusEvent, QrPermit, ScanLogEntry } from '../types/campus';
import { SZABIST_GATES } from '../data/seedData';
import { formatTimestampReadable } from '../utils/formatting';

interface GateScanViewProps {
  events: CampusEvent[];
  permits: QrPermit[];
  scanLogs: ScanLogEntry[];
  onVerifyToken: (token: string, eventId: string, gate: string) => ScanLogEntry;
}

export default function GateScanView({
  events,
  permits,
  scanLogs,
  onVerifyToken,
}: GateScanViewProps) {
  const activeEvents = useMemo(
    () => events.filter((e) => e.status === 'Approved' || e.status === 'Completed'),
    [events]
  );

  const [selectedEventId, setSelectedEventId] = useState(
    activeEvents.find((e) => e.code === 'SZ-101')?.id || activeEvents[0]?.id || ''
  );
  const [selectedGate, setSelectedGate] = useState(SZABIST_GATES[0]);
  const [tokenInput, setTokenInput] = useState('');
  const [lastResult, setLastResult] = useState<ScanLogEntry | null>(scanLogs[0] || null);

  const selectedEvent = events.find((e) => e.id === selectedEventId);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = tokenInput.trim().toUpperCase();
    if (!cleaned || !selectedEventId) return;
    const result = onVerifyToken(cleaned, selectedEventId, selectedGate);
    setLastResult(result);
    setTokenInput('');
  };

  const runQuickScan = (token: string) => {
    if (!selectedEventId) return;
    const result = onVerifyToken(token, selectedEventId, selectedGate);
    setLastResult(result);
  };

  const validSample = permits.find((p) => p.eventId === selectedEventId && p.status === 'Valid');
  const duplicateSample = permits.find((p) => p.eventId === selectedEventId && p.status === 'Checked In');
  const wrongEventSample = permits.find((p) => p.eventId !== selectedEventId && p.status === 'Valid');
  const revokedSample = permits.find((p) => p.status === 'Revoked');

  const grantedCount = scanLogs.filter((l) => l.result === 'Granted').length;
  const blockedCount = scanLogs.length - grantedCount;

  return (
    <div className="space-y-6">
      {/* Top Gate Stats */}
      <section className="grid grid-cols-1 sm:grid-cols-3 bg-white border border-line rounded-md divide-y sm:divide-y-0 sm:divide-x divide-line">
        <div className="p-5">
          <p className="text-xs text-ink-subtle">Selected event check-ins</p>
          <p className="text-2xl font-semibold text-ink tabular-nums mt-1">
            {selectedEvent ? `${selectedEvent.checkedInCount} / ${selectedEvent.registeredCount}` : '0 / 0'}
          </p>
          <p className="text-xs text-ink-muted mt-1 truncate">
            {selectedEvent ? selectedEvent.code : 'No active event'}
          </p>
        </div>
        <div className="p-5">
          <p className="text-xs text-ink-subtle">Entries granted</p>
          <p className="text-2xl font-semibold text-emerald-800 tabular-nums mt-1">{grantedCount}</p>
          <p className="text-xs text-ink-muted mt-1">Verified QR permits logged</p>
        </div>
        <div className="p-5">
          <p className="text-xs text-ink-subtle">Entries blocked</p>
          <p className="text-2xl font-semibold text-red-800 tabular-nums mt-1">{blockedCount}</p>
          <p className="text-xs text-ink-muted mt-1">Duplicates, wrong event, or revoked</p>
        </div>
      </section>

      {/* Scanner Desk */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <div className="lg:col-span-7 bg-white border border-line rounded-md p-6 flex flex-col justify-between gap-5">
          <div>
            <h2 className="text-base font-semibold text-ink">Campus gate QR validation desk</h2>
            <p className="text-xs text-ink-muted mt-0.5">
              Validate student QR permits against live registrations and block duplicate or revoked entry attempts (Requirement R02).
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-ink-subtle mb-1" htmlFor="gate-select">
                Checkpoint gate
              </label>
              <select
                id="gate-select"
                value={selectedGate}
                onChange={(e) => setSelectedGate(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-line-strong rounded bg-white text-ink focus:outline-none focus:border-navy-700"
              >
                {SZABIST_GATES.map((g) => (
                  <option key={g} value={g}>{g}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-ink-subtle mb-1" htmlFor="scan-event-select">
                Active event
              </label>
              <select
                id="scan-event-select"
                value={selectedEventId}
                onChange={(e) => setSelectedEventId(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-line-strong rounded bg-white text-ink focus:outline-none focus:border-navy-700"
              >
                {activeEvents.map((ev) => (
                  <option key={ev.id} value={ev.id}>
                    {ev.code} — {ev.title}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-2.5">
            <input
              type="text"
              value={tokenInput}
              onChange={(e) => setTokenInput(e.target.value)}
              placeholder="Scan or paste permit token (e.g., CEX-101-12041-A7K2)"
              className="flex-1 px-3.5 py-2.5 text-sm font-mono border border-line-strong rounded bg-white text-ink focus:outline-none focus:border-navy-700"
            />
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-xs font-medium bg-navy-900 text-white rounded hover:bg-navy-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ScanLine className="w-4 h-4" />
              Verify entry
            </button>
          </form>

          <div className="pt-3 border-t border-line">
            <p className="text-[11px] font-medium text-ink-subtle mb-2">Quick-test checkpoint scenarios</p>
            <div className="flex flex-wrap gap-2">
              {validSample && (
                <button
                  type="button"
                  onClick={() => runQuickScan(validSample.token)}
                  className="px-3 py-1.5 text-xs font-medium border border-line-strong bg-canvas text-ink rounded hover:bg-navy-50 transition-colors cursor-pointer"
                >
                  Scan valid ({validSample.holderId})
                </button>
              )}
              {duplicateSample && (
                <button
                  type="button"
                  onClick={() => runQuickScan(duplicateSample.token)}
                  className="px-3 py-1.5 text-xs font-medium border border-line-strong bg-canvas text-ink rounded hover:bg-amber-50 transition-colors cursor-pointer"
                >
                  Test duplicate ({duplicateSample.holderId})
                </button>
              )}
              {wrongEventSample && (
                <button
                  type="button"
                  onClick={() => runQuickScan(wrongEventSample.token)}
                  className="px-3 py-1.5 text-xs font-medium border border-line-strong bg-canvas text-ink rounded hover:bg-amber-50 transition-colors cursor-pointer"
                >
                  Test wrong event ({wrongEventSample.token.slice(0, 7)})
                </button>
              )}
              {revokedSample && (
                <button
                  type="button"
                  onClick={() => runQuickScan(revokedSample.token)}
                  className="px-3 py-1.5 text-xs font-medium border border-line-strong bg-canvas text-ink rounded hover:bg-red-50 transition-colors cursor-pointer"
                >
                  Test revoked
                </button>
              )}
              <button
                type="button"
                onClick={() => runQuickScan('CEX-999-UNKNOWN')}
                className="px-3 py-1.5 text-xs font-medium border border-line-strong bg-canvas text-ink rounded hover:bg-red-50 transition-colors cursor-pointer"
              >
                Test invalid token
              </button>
            </div>
          </div>
        </div>

        {/* Verification Result Readout */}
        <div
          className={`lg:col-span-5 border rounded-md p-6 flex flex-col justify-between ${
            !lastResult
              ? 'bg-white border-line text-ink'
              : lastResult.result === 'Granted'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-950'
              : lastResult.result === 'Duplicate' || lastResult.result === 'Wrong Event'
              ? 'bg-amber-50 border-amber-200 text-amber-950'
              : 'bg-red-50 border-red-200 text-red-950'
          }`}
        >
          {!lastResult ? (
            <div className="my-auto text-center text-xs text-ink-muted">
              Scan a QR permit token to display checkpoint clearance.
            </div>
          ) : (
            <>
              <div>
                <div className="flex items-center gap-2.5">
                  {lastResult.result === 'Granted' ? (
                    <CheckCircle2 className="w-6 h-6 text-emerald-700 shrink-0" />
                  ) : lastResult.result === 'Duplicate' || lastResult.result === 'Wrong Event' ? (
                    <ShieldAlert className="w-6 h-6 text-amber-700 shrink-0" />
                  ) : (
                    <XCircle className="w-6 h-6 text-red-700 shrink-0" />
                  )}
                  <div>
                    <p className="text-[11px] font-medium opacity-75">Last checkpoint decision</p>
                    <h3 className="text-xl font-semibold leading-tight">
                      {lastResult.result === 'Granted' ? 'Entry granted' : `Blocked — ${lastResult.result}`}
                    </h3>
                  </div>
                </div>
                <p className="text-xs mt-3 leading-relaxed opacity-90">{lastResult.reason}</p>
              </div>

              <dl className="grid grid-cols-2 gap-3 text-xs pt-5 mt-5 border-t border-current/15">
                <div>
                  <dt className="opacity-70">Attendee</dt>
                  <dd className="font-semibold mt-0.5">{lastResult.holderName}</dd>
                </div>
                <div>
                  <dt className="opacity-70">University ID</dt>
                  <dd className="font-mono font-semibold mt-0.5">{lastResult.holderId}</dd>
                </div>
                <div>
                  <dt className="opacity-70">Token</dt>
                  <dd className="font-mono text-[11px] mt-0.5 truncate">{lastResult.token}</dd>
                </div>
                <div>
                  <dt className="opacity-70">Checkpoint</dt>
                  <dd className="font-medium mt-0.5 truncate">{lastResult.gate}</dd>
                </div>
              </dl>
            </>
          )}
        </div>
      </section>

      {/* Audit Log Table */}
      <section className="bg-white border border-line rounded-md overflow-hidden">
        <div className="px-5 py-3.5 border-b border-line flex items-center justify-between">
          <h3 className="text-sm font-semibold text-ink">Gate scan log</h3>
          <span className="text-xs text-ink-subtle tabular-nums">{scanLogs.length} scans recorded</span>
        </div>
        <div className="overflow-x-auto scroll-thin">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-line bg-canvas text-ink-subtle">
                <th className="px-4 py-2.5 font-medium">Time</th>
                <th className="px-4 py-2.5 font-medium">Token</th>
                <th className="px-4 py-2.5 font-medium">Attendee</th>
                <th className="px-4 py-2.5 font-medium">Gate</th>
                <th className="px-4 py-2.5 font-medium">Result</th>
                <th className="px-4 py-2.5 font-medium">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {scanLogs.map((log) => (
                <tr key={log.id} className="hover:bg-canvas/60">
                  <td className="px-4 py-3 font-mono text-[11px] text-ink-muted whitespace-nowrap tabular-nums">
                    {formatTimestampReadable(log.timestamp)}
                  </td>
                  <td className="px-4 py-3 font-mono text-ink whitespace-nowrap">{log.token}</td>
                  <td className="px-4 py-3 text-ink whitespace-nowrap">
                    {log.holderName} <span className="font-mono text-ink-subtle ml-1">{log.holderId}</span>
                  </td>
                  <td className="px-4 py-3 text-ink-muted whitespace-nowrap">{log.gate}</td>
                  <td className={`px-4 py-3 font-medium whitespace-nowrap ${
                    log.result === 'Granted'
                      ? 'text-emerald-800'
                      : log.result === 'Duplicate' || log.result === 'Wrong Event'
                      ? 'text-amber-800'
                      : 'text-red-800'
                  }`}>
                    {log.result}
                  </td>
                  <td className="px-4 py-3 text-ink-muted">{log.reason}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
