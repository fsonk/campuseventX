import React, { useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, X } from 'lucide-react';
import { CampusEvent, EventCategory, SsoUser, Venue } from '../types/campus';
import {
  findVenueConflicts,
  formatPKR,
  formatTime12h,
  suggestAlternativeVenues,
  timeToMinutes,
} from '../utils/formatting';

interface BookingModalProps {
  venues: Venue[];
  events: CampusEvent[];
  activeUser: SsoUser;
  initialVenueId?: string;
  initialDate?: string;
  onClose: () => void;
  onCreateEvent: (event: CampusEvent) => void;
}

const CATEGORIES: EventCategory[] = [
  'Computing & Tech',
  'Career & Industry',
  'Media & Arts',
  'Debate & Policy',
  'Business & Startups',
  'Science & Robotics',
  'Sports & Wellness',
  'Academic Seminar',
  'Campus Life',
];

const SOCIETIES = [
  'SZABIST Computing Society',
  'ACM SZABIST Chapter',
  'ZAB Business Society',
  'SZABIST Media Sciences Society',
  'SZABIST Debating Society',
  'SZABIST Sports Society',
  'SZABIST Student Council',
  'Career & Placement Office',
  'BioSciences Department',
  'Social Sciences Department',
];

export default function BookingModal({
  venues,
  events,
  activeUser,
  initialVenueId,
  initialDate,
  onClose,
  onCreateEvent,
}: BookingModalProps) {
  const [title, setTitle] = useState('');
  const [summary, setSummary] = useState('');
  const [category, setCategory] = useState<EventCategory>('Computing & Tech');
  const [society, setSociety] = useState(
    SOCIETIES.includes(activeUser.department) ? activeUser.department : SOCIETIES[0]
  );
  const [department, setDepartment] = useState('Computer Science');
  const [venueId, setVenueId] = useState(initialVenueId || venues[0].id);
  const [date, setDate] = useState(initialDate || '2027-03-18');
  const [startTime, setStartTime] = useState('10:00');
  const [endTime, setEndTime] = useState('13:00');
  const [capacity, setCapacity] = useState(120);
  const [budgetAllocated, setBudgetAllocated] = useState(75000);
  const [entryPolicy, setEntryPolicy] = useState<CampusEvent['entryPolicy']>('Open to SZABIST Students');
  const [errorMsg, setErrorMsg] = useState('');

  const selectedVenue = venues.find((v) => v.id === venueId) || venues[0];

  const conflicts = useMemo(
    () => findVenueConflicts(events, venueId, date, startTime, endTime),
    [events, venueId, date, startTime, endTime]
  );

  const alternatives = useMemo(
    () =>
      conflicts.length > 0
        ? suggestAlternativeVenues(venues, events, date, startTime, endTime, capacity, venueId)
        : [],
    [conflicts.length, venues, events, date, startTime, endTime, capacity, venueId]
  );

  const invalidTimeRange = timeToMinutes(endTime) <= timeToMinutes(startTime);
  const exceedsCapacity = capacity > selectedVenue.capacity;

  const handleSubmit = (e: React.FormEvent, saveAsDraft = false) => {
    e.preventDefault();
    setErrorMsg('');

    if (!title.trim()) {
      setErrorMsg('Please enter an event title.');
      return;
    }
    if (invalidTimeRange) {
      setErrorMsg('End time must be later than start time.');
      return;
    }
    if (!saveAsDraft && conflicts.length > 0) {
      setErrorMsg('Resolve the venue scheduling conflict before submitting for approval.');
      return;
    }

    const nextNum = 109 + events.length;
    const code = `SZ-${nextNum}`;
    const now = new Date().toISOString();
    const safeCapacity = Math.min(Math.max(10, Number(capacity) || 30), selectedVenue.capacity);
    const safeBudget = Math.max(0, Number(budgetAllocated) || 0);

    const newEvent: CampusEvent = {
      id: `evt-${Date.now()}`,
      code,
      title: title.trim(),
      summary: summary.trim() || `${society} campus session hosted at ${selectedVenue.campus} ${selectedVenue.name}.`,
      description:
        summary.trim() ||
        `Scheduled by ${activeUser.name} on behalf of ${society}. Entry is verified at campus gates using CampusEventX QR permits.`,
      category,
      society,
      department,
      organizerName: activeUser.name,
      organizerEmail: activeUser.email,
      venueId,
      date,
      startTime,
      endTime,
      capacity: safeCapacity,
      registeredCount: 0,
      checkedInCount: 0,
      status: saveAsDraft ? 'Draft' : 'Pending Dept',
      entryPolicy,
      budgetAllocated: safeBudget,
      budgetActual: 0,
      budgetItems:
        safeBudget > 0
          ? [
              {
                id: `b-${Date.now()}-1`,
                category: 'Printing & Signage',
                description: 'Event posters, signage & registration desk prints',
                allocated: Math.round(safeBudget * 0.4),
                actual: 0,
                status: 'Planned',
              },
              {
                id: `b-${Date.now()}-2`,
                category: 'Certificates & Kits',
                description: 'Attendee certificates & organizer materials',
                allocated: safeBudget - Math.round(safeBudget * 0.4),
                actual: 0,
                status: 'Planned',
              },
            ]
          : [],
      agenda: [
        { time: startTime, title: 'QR Check-in & Seating' },
        { time: startTime, title: 'Main Program & Session' },
      ],
      approvalHistory: [
        {
          id: `ah-${Date.now()}`,
          stage: 'Submitted',
          actor: activeUser.name,
          actorRole: activeUser.roleLabel,
          timestamp: now,
          note: saveAsDraft
            ? 'Saved as draft for later review.'
            : `Submitted venue booking (${selectedVenue.code}, ${date}, ${startTime}–${endTime}). Double-booking check passed.`,
        },
      ],
      createdAt: now,
    };

    onCreateEvent(newEvent);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-navy-950/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Request Event & Venue Booking"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl max-h-[90vh] flex flex-col bg-white border border-line rounded-md overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-line">
          <div>
            <h2 className="text-base font-semibold text-ink">New Event &amp; Venue Request</h2>
            <p className="text-xs text-ink-muted mt-0.5">
              Automatic double-booking check runs across all SZABIST Clifton rooms (Requirement R03).
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-ink-muted hover:text-ink rounded cursor-pointer"
            aria-label="Close booking modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={(e) => handleSubmit(e, false)} className="overflow-y-auto scroll-thin p-6 space-y-5">
          {errorMsg && (
            <div className="px-3.5 py-2.5 text-xs text-red-800 bg-red-50 border border-red-200 rounded">
              {errorMsg}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-ink mb-1.5" htmlFor="evt-title">
                Event title
              </label>
              <input
                id="evt-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Spring Cloud Architecture Workshop"
                className="w-full px-3 py-2 text-sm border border-line-strong rounded bg-white text-ink focus:outline-none focus:border-navy-700"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-ink mb-1.5" htmlFor="evt-summary">
                Short summary
              </label>
              <textarea
                id="evt-summary"
                rows={2}
                value={summary}
                onChange={(e) => setSummary(e.target.value)}
                placeholder="Brief description shown to students during discovery and registration"
                className="w-full px-3 py-2 text-sm border border-line-strong rounded bg-white text-ink focus:outline-none focus:border-navy-700 resize-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-ink mb-1.5" htmlFor="evt-society">
                Hosting society or office
              </label>
              <select
                id="evt-society"
                value={society}
                onChange={(e) => setSociety(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-line-strong rounded bg-white text-ink focus:outline-none focus:border-navy-700"
              >
                {SOCIETIES.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-ink mb-1.5" htmlFor="evt-category">
                Category
              </label>
              <select
                id="evt-category"
                value={category}
                onChange={(e) => setCategory(e.target.value as EventCategory)}
                className="w-full px-3 py-2 text-sm border border-line-strong rounded bg-white text-ink focus:outline-none focus:border-navy-700"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-ink mb-1.5" htmlFor="evt-venue">
                Venue (SZABIST Clifton)
              </label>
              <select
                id="evt-venue"
                value={venueId}
                onChange={(e) => setVenueId(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-line-strong rounded bg-white text-ink focus:outline-none focus:border-navy-700"
              >
                {venues.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.campus} — {v.name} (Cap. {v.capacity})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-ink mb-1.5" htmlFor="evt-date">
                Date
              </label>
              <input
                id="evt-date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-line-strong rounded bg-white text-ink tabular-nums focus:outline-none focus:border-navy-700"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-ink mb-1.5" htmlFor="evt-start">
                Start time
              </label>
              <input
                id="evt-start"
                type="time"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-line-strong rounded bg-white text-ink tabular-nums focus:outline-none focus:border-navy-700"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-ink mb-1.5" htmlFor="evt-end">
                End time
              </label>
              <input
                id="evt-end"
                type="time"
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-line-strong rounded bg-white text-ink tabular-nums focus:outline-none focus:border-navy-700"
              />
            </div>
          </div>

          {/* Live Double-Booking Conflict Readout */}
          {invalidTimeRange ? (
            <div className="flex items-start gap-2.5 p-3.5 text-xs bg-amber-50 border border-amber-200 rounded text-amber-900">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>End time must be after start time to check venue availability.</span>
            </div>
          ) : conflicts.length > 0 ? (
            <div className="p-3.5 text-xs bg-red-50 border border-red-200 rounded space-y-2.5">
              <div className="flex items-start gap-2.5 text-red-900">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold">
                    Scheduling conflict detected in {selectedVenue.campus} — {selectedVenue.name}
                  </p>
                  {conflicts.map((c) => (
                    <p key={c.id} className="mt-1 text-red-800">
                      Overlaps with <span className="font-medium">{c.title}</span> ({formatTime12h(c.startTime)}–{formatTime12h(c.endTime)}, {c.status}).
                    </p>
                  ))}
                </div>
              </div>
              {alternatives.length > 0 && (
                <div className="pt-2 border-t border-red-200">
                  <p className="text-red-900 font-medium mb-1.5">Available alternative venues for this slot:</p>
                  <div className="flex flex-wrap gap-2">
                    {alternatives.map((alt) => (
                      <button
                        key={alt.id}
                        type="button"
                        onClick={() => setVenueId(alt.id)}
                        className="px-2.5 py-1.5 text-xs font-medium bg-white border border-red-300 text-ink rounded hover:bg-canvas transition-colors cursor-pointer"
                      >
                        Switch to {alt.campus} {alt.name} (Cap. {alt.capacity})
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="flex items-center gap-2 p-3 text-xs bg-emerald-50 border border-emerald-200 rounded text-emerald-900">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>
                No conflict found for {selectedVenue.campus} — {selectedVenue.name} on {date} ({formatTime12h(startTime)}–{formatTime12h(endTime)}).
              </span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-1">
            <div>
              <label className="block text-xs font-medium text-ink mb-1.5" htmlFor="evt-dept">
                Department
              </label>
              <input
                id="evt-dept"
                type="text"
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-line-strong rounded bg-white text-ink focus:outline-none focus:border-navy-700"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-ink mb-1.5" htmlFor="evt-cap">
                Seat cap (max {selectedVenue.capacity})
              </label>
              <input
                id="evt-cap"
                type="number"
                min={10}
                max={selectedVenue.capacity}
                value={capacity}
                onChange={(e) => setCapacity(Number(e.target.value))}
                className="w-full px-3 py-2 text-sm border border-line-strong rounded bg-white text-ink tabular-nums focus:outline-none focus:border-navy-700"
              />
              {exceedsCapacity && (
                <p className="text-[11px] text-amber-800 mt-1">
                  Will cap at venue limit ({selectedVenue.capacity}).
                </p>
              )}
            </div>

            <div>
              <label className="block text-xs font-medium text-ink mb-1.5" htmlFor="evt-budget">
                Est. budget ({formatPKR(budgetAllocated)})
              </label>
              <input
                id="evt-budget"
                type="number"
                min={0}
                step={5000}
                value={budgetAllocated}
                onChange={(e) => setBudgetAllocated(Number(e.target.value))}
                className="w-full px-3 py-2 text-sm border border-line-strong rounded bg-white text-ink tabular-nums focus:outline-none focus:border-navy-700"
              />
            </div>

            <div className="sm:col-span-3">
              <label className="block text-xs font-medium text-ink mb-1.5" htmlFor="evt-policy">
                Campus entry policy
              </label>
              <select
                id="evt-policy"
                value={entryPolicy}
                onChange={(e) => setEntryPolicy(e.target.value as CampusEvent['entryPolicy'])}
                className="w-full px-3 py-2 text-sm border border-line-strong rounded bg-white text-ink focus:outline-none focus:border-navy-700"
              >
                <option value="Open to SZABIST Students">Open to SZABIST Students</option>
                <option value="Registered Students & Alumni">Registered Students &amp; Alumni</option>
                <option value="Inter-University (ID Required)">Inter-University (ID Required)</option>
                <option value="Department Invite Only">Department Invite Only</option>
              </select>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2 pt-4 border-t border-line">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium text-ink-muted hover:text-ink rounded transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={(e) => handleSubmit(e, true)}
              className="px-4 py-2 text-xs font-medium border border-line-strong text-ink rounded hover:bg-canvas transition-colors cursor-pointer"
            >
              Save draft
            </button>
            <button
              type="submit"
              disabled={conflicts.length > 0 || invalidTimeRange}
              className="px-4 py-2 text-xs font-medium bg-navy-900 text-white rounded hover:bg-navy-800 disabled:opacity-45 disabled:cursor-not-allowed transition-colors cursor-pointer"
            >
              Submit for approval
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
