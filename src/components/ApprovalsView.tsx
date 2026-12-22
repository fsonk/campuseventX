import { useMemo, useState } from 'react';
import { Check, RotateCcw, XCircle } from 'lucide-react';
import { CampusEvent, EventStatus, SsoUser, Venue } from '../types/campus';
import {
  formatDateReadable,
  formatPKR,
  formatTime12h,
  formatTimestampReadable,
  getStatusLabel,
  getStatusToneClass,
} from '../utils/formatting';

interface ApprovalsViewProps {
  events: CampusEvent[];
  venues: Venue[];
  activeUser: SsoUser;
  onDecision: (
    eventId: string,
    decision: 'advance' | 'revise' | 'reject',
    note: string
  ) => void;
}

const STAGES: { status: EventStatus; label: string }[] = [
  { status: 'Pending Dept', label: 'Department review' },
  { status: 'Pending Venue', label: 'Venue & ops check' },
  { status: 'Pending Admin', label: 'Admin final sign-off' },
];

export default function ApprovalsView({
  events,
  venues,
  activeUser,
  onDecision,
}: ApprovalsViewProps) {
  const [viewFilter, setViewFilter] = useState<'queue' | 'approved' | 'all'>('queue');
  const [selectedId, setSelectedId] = useState<string | null>(() => {
    const firstPending = events.find((e) =>
      ['Pending Dept', 'Pending Venue', 'Pending Admin', 'Revision Requested'].includes(e.status)
    );
    return firstPending?.id || events[0]?.id || null;
  });
  const [note, setNote] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const venueMap = useMemo(() => new Map(venues.map((v) => [v.id, v])), [venues]);

  const queueEvents = useMemo(
    () =>
      events.filter((e) =>
        ['Pending Dept', 'Pending Venue', 'Pending Admin', 'Revision Requested'].includes(e.status)
      ),
    [events]
  );

  const displayedEvents = useMemo(() => {
    if (viewFilter === 'queue') return queueEvents;
    if (viewFilter === 'approved') return events.filter((e) => e.status === 'Approved' || e.status === 'Completed');
    return events;
  }, [events, queueEvents, viewFilter]);

  const selectedEvent =
    events.find((e) => e.id === selectedId) || displayedEvents[0] || null;
  const selectedVenue = selectedEvent ? venueMap.get(selectedEvent.venueId) : undefined;

  const isActionable =
    selectedEvent &&
    ['Pending Dept', 'Pending Venue', 'Pending Admin', 'Revision Requested'].includes(selectedEvent.status);

  const activeStageIndex = selectedEvent
    ? STAGES.findIndex((s) => s.status === selectedEvent.status)
    : -1;

  const handleAction = (decision: 'advance' | 'revise' | 'reject') => {
    if (!selectedEvent) return;
    if ((decision === 'revise' || decision === 'reject') && !note.trim()) {
      setErrorMsg('Please include a brief note explaining the revision or rejection reason.');
      return;
    }
    setErrorMsg('');
    onDecision(
      selectedEvent.id,
      decision,
      note.trim() ||
        (decision === 'advance'
          ? `Approved by ${activeUser.name} (${activeUser.roleLabel}).`
          : '')
    );
    setNote('');
  };

  const approvedCount = events.filter((e) => e.status === 'Approved' || e.status === 'Completed').length;
  const rejectedCount = events.filter((e) => e.status === 'Rejected').length;

  return (
    <div className="space-y-6">
      {/* Top KPI strip */}
      <section className="grid grid-cols-1 sm:grid-cols-3 bg-white border border-line rounded-md divide-y sm:divide-y-0 sm:divide-x divide-line">
        <div className="p-5">
          <p className="text-xs text-ink-subtle">Awaiting decision</p>
          <p className="text-2xl font-semibold text-ink tabular-nums mt-1">{queueEvents.length}</p>
          <p className="text-xs text-ink-muted mt-1">Across 3 review stages</p>
        </div>
        <div className="p-5">
          <p className="text-xs text-ink-subtle">Approved &amp; completed</p>
          <p className="text-2xl font-semibold text-ink tabular-nums mt-1">{approvedCount}</p>
          <p className="text-xs text-ink-muted mt-1">Cleared for campus calendar</p>
        </div>
        <div className="p-5">
          <p className="text-xs text-ink-subtle">Rejected</p>
          <p className="text-2xl font-semibold text-ink tabular-nums mt-1">{rejectedCount}</p>
          <p className="text-xs text-ink-muted mt-1">Venue locks released automatically</p>
        </div>
      </section>

      {/* Split queue + detail review panel */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-5 bg-white border border-line rounded-md overflow-hidden">
          <div className="px-4 py-3 border-b border-line flex items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-ink">Approval queue</h2>
            <div className="flex items-center gap-1 p-0.5 bg-canvas rounded">
              {(
                [
                  ['queue', `Pending (${queueEvents.length})`],
                  ['approved', 'Cleared'],
                  ['all', 'All'],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setViewFilter(id)}
                  className={`px-2.5 py-1 text-[11px] font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    viewFilter === id ? 'bg-white text-ink border border-line' : 'text-ink-muted hover:text-ink'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="divide-y divide-line max-h-[600px] overflow-y-auto scroll-thin">
            {displayedEvents.length === 0 ? (
              <div className="px-5 py-10 text-center text-xs text-ink-muted">
                No events in this queue view.
              </div>
            ) : (
              displayedEvents.map((ev) => {
                const isSelected = selectedEvent?.id === ev.id;
                const venue = venueMap.get(ev.venueId);
                return (
                  <button
                    key={ev.id}
                    type="button"
                    onClick={() => {
                      setSelectedId(ev.id);
                      setErrorMsg('');
                    }}
                    className={`w-full text-left px-4 py-3.5 transition-colors cursor-pointer ${
                      isSelected ? 'bg-navy-50' : 'hover:bg-canvas/70'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 text-[11px]">
                      <span className="font-mono text-ink-subtle">{ev.code}</span>
                      <span className={`font-medium ${getStatusToneClass(ev.status)}`}>
                        {getStatusLabel(ev.status)}
                      </span>
                    </div>
                    <p className="text-xs font-semibold text-ink mt-1 leading-snug">
                      {ev.title}
                    </p>
                    <p className="text-[11px] text-ink-muted mt-1 tabular-nums truncate">
                      {ev.society} · {formatDateReadable(ev.date)} · {venue ? venue.code : 'TBD'}
                    </p>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Review Workspace */}
        <div className="lg:col-span-7 bg-white border border-line rounded-md overflow-hidden">
          {!selectedEvent ? (
            <div className="p-12 text-center text-xs text-ink-muted">
              Select an event from the queue to review its approval chain.
            </div>
          ) : (
            <div className="p-6 space-y-6">
              <div>
                <p className="text-xs text-ink-subtle">
                  {selectedEvent.code} · {selectedEvent.department} ·{' '}
                  <span className={`font-medium ${getStatusToneClass(selectedEvent.status)}`}>
                    {getStatusLabel(selectedEvent.status)}
                  </span>
                </p>
                <h3 className="text-lg font-semibold text-ink leading-snug mt-1">
                  {selectedEvent.title}
                </h3>
                <p className="text-xs text-ink-muted mt-2 leading-relaxed">
                  {selectedEvent.description}
                </p>
              </div>

              {/* 3-Stage Workflow Stepper */}
              <div className="border-y border-line py-4">
                <p className="text-[11px] font-medium text-ink-subtle mb-3">
                  Approval pipeline (Requirement R04)
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {STAGES.map((stage, idx) => {
                    const completed =
                      selectedEvent.status === 'Approved' ||
                      selectedEvent.status === 'Completed' ||
                      (activeStageIndex > idx && activeStageIndex !== -1);
                    const current = activeStageIndex === idx;
                    return (
                      <div
                        key={stage.status}
                        className={`p-3 rounded border text-xs ${
                          completed
                            ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                            : current
                            ? 'bg-amber-50 border-amber-300 text-amber-950'
                            : 'bg-canvas border-line text-ink-subtle'
                        }`}
                      >
                        <p className="font-mono text-[11px]">Stage {idx + 1}</p>
                        <p className="font-semibold mt-0.5">{stage.label}</p>
                        <p className="text-[11px] mt-1">
                          {completed ? 'Completed' : current ? 'Awaiting review' : 'Upcoming'}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Core Event Metadata */}
              <dl className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
                <div>
                  <dt className="text-ink-subtle">Date</dt>
                  <dd className="font-medium text-ink mt-0.5 tabular-nums">{formatDateReadable(selectedEvent.date)}</dd>
                </div>
                <div>
                  <dt className="text-ink-subtle">Time</dt>
                  <dd className="font-medium text-ink mt-0.5 tabular-nums">
                    {formatTime12h(selectedEvent.startTime)}–{formatTime12h(selectedEvent.endTime)}
                  </dd>
                </div>
                <div>
                  <dt className="text-ink-subtle">Venue</dt>
                  <dd className="font-medium text-ink mt-0.5">
                    {selectedVenue ? `${selectedVenue.campus} ${selectedVenue.code}` : 'TBD'}
                  </dd>
                </div>
                <div>
                  <dt className="text-ink-subtle">Requested budget</dt>
                  <dd className="font-mono font-medium text-ink mt-0.5 tabular-nums">
                    {formatPKR(selectedEvent.budgetAllocated)}
                  </dd>
                </div>
              </dl>

              {/* Decision Controls */}
              {isActionable && (
                <div className="p-4 bg-canvas border border-line rounded space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-medium text-ink">
                      Reviewing as {activeUser.name} ({activeUser.roleLabel})
                    </span>
                    <span className="text-ink-subtle">
                      Next step:{' '}
                      {selectedEvent.status === 'Pending Dept' || selectedEvent.status === 'Revision Requested'
                        ? 'Move to Venue & ops check'
                        : selectedEvent.status === 'Pending Venue'
                        ? 'Move to Admin final sign-off'
                        : 'Approve & enable QR permits'}
                    </span>
                  </div>

                  <textarea
                    rows={2}
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="Add review note (required when requesting revisions or rejecting)..."
                    className="w-full px-3 py-2 text-xs bg-white border border-line-strong rounded text-ink focus:outline-none focus:border-navy-700 resize-none"
                  />

                  {errorMsg && <p className="text-xs text-red-700">{errorMsg}</p>}

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleAction('advance')}
                      className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium bg-navy-900 text-white rounded hover:bg-navy-800 transition-colors cursor-pointer"
                    >
                      <Check className="w-3.5 h-3.5" />
                      {selectedEvent.status === 'Pending Admin' ? 'Approve & publish' : 'Approve stage'}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleAction('revise')}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium border border-line-strong bg-white text-ink rounded hover:bg-canvas transition-colors cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      Request revision
                    </button>
                    <button
                      type="button"
                      onClick={() => handleAction('reject')}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-red-700 hover:bg-red-50 rounded transition-colors cursor-pointer"
                    >
                      <XCircle className="w-3.5 h-3.5" />
                      Reject
                    </button>
                  </div>
                </div>
              )}

              {/* Audit Trail */}
              <div>
                <h4 className="text-xs font-semibold text-ink mb-3">Decision history</h4>
                <div className="divide-y divide-line border-t border-line">
                  {selectedEvent.approvalHistory.map((rec) => (
                    <div key={rec.id} className="py-3 text-xs flex flex-col sm:flex-row sm:items-start justify-between gap-2">
                      <div>
                        <p className="font-medium text-ink">
                          {rec.stage} <span className="font-normal text-ink-muted">by {rec.actor} ({rec.actorRole})</span>
                        </p>
                        <p className="text-ink-muted mt-0.5 leading-relaxed">{rec.note}</p>
                      </div>
                      <span className="text-[11px] text-ink-subtle tabular-nums whitespace-nowrap shrink-0">
                        {formatTimestampReadable(rec.timestamp)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
