import { useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, Plus } from 'lucide-react';
import { CampusEvent, Venue } from '../types/campus';
import {
  findVenueConflicts,
  formatDateReadable,
  formatTime12h,
  getStatusLabel,
  suggestAlternativeVenues,
  timeToMinutes,
} from '../utils/formatting';

interface VenuesViewProps {
  venues: Venue[];
  events: CampusEvent[];
  onOpenBooking: (preset?: { venueId?: string; date?: string }) => void;
}

const HOUR_START = 8;
const HOUR_END = 21;
const TOTAL_MINUTES = (HOUR_END - HOUR_START) * 60;

export default function VenuesView({ venues, events, onOpenBooking }: VenuesViewProps) {
  const [campusFilter, setCampusFilter] = useState<'All' | Venue['campus']>('All');
  const [selectedDate, setSelectedDate] = useState('2027-03-18');
  const [checkVenueId, setCheckVenueId] = useState('v-90-aud');
  const [checkStart, setCheckStart] = useState('10:00');
  const [checkEnd, setCheckEnd] = useState('13:00');

  const bookedDates = useMemo(() => {
    const set = new Set<string>();
    events.forEach((ev) => {
      if (ev.status !== 'Rejected' && ev.status !== 'Draft') {
        set.add(ev.date);
      }
    });
    return Array.from(set).sort();
  }, [events]);

  const filteredVenues = useMemo(
    () => (campusFilter === 'All' ? venues : venues.filter((v) => v.campus === campusFilter)),
    [venues, campusFilter]
  );

  const checkVenue = venues.find((v) => v.id === checkVenueId) || venues[0];

  const conflicts = useMemo(
    () => findVenueConflicts(events, checkVenueId, selectedDate, checkStart, checkEnd),
    [events, checkVenueId, selectedDate, checkStart, checkEnd]
  );

  const alternatives = useMemo(
    () =>
      conflicts.length > 0
        ? suggestAlternativeVenues(venues, events, selectedDate, checkStart, checkEnd, checkVenue.capacity, checkVenueId)
        : [],
    [conflicts.length, venues, events, selectedDate, checkStart, checkEnd, checkVenue.capacity, checkVenueId]
  );

  const invalidRange = timeToMinutes(checkEnd) <= timeToMinutes(checkStart);
  const hours = Array.from({ length: HOUR_END - HOUR_START + 1 }, (_, i) => HOUR_START + i);

  const bookingsOnDate = useMemo(
    () =>
      events.filter(
        (ev) => ev.date === selectedDate && ev.status !== 'Rejected' && ev.status !== 'Draft'
      ),
    [events, selectedDate]
  );

  return (
    <div className="space-y-6">
      {/* Live Conflict Checker Bar (Requirement R03) */}
      <section className="bg-white border border-line rounded-md p-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 mb-5">
          <div>
            <h2 className="text-base font-semibold text-ink">Double-booking conflict checker</h2>
            <p className="text-xs text-ink-muted mt-0.5">
              Test any room and time slot across SZABIST Clifton buildings before submitting a booking request.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onOpenBooking({ venueId: checkVenueId, date: selectedDate })}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium bg-navy-900 text-white rounded hover:bg-navy-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer self-start md:self-auto"
          >
            <Plus className="w-3.5 h-3.5" />
            Request booking
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div>
            <label className="block text-xs font-medium text-ink-subtle mb-1" htmlFor="chk-venue">
              Venue
            </label>
            <select
              id="chk-venue"
              value={checkVenueId}
              onChange={(e) => setCheckVenueId(e.target.value)}
              className="w-full px-3 py-2 text-xs border border-line-strong rounded bg-white text-ink focus:outline-none focus:border-navy-700"
            >
              {venues.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.campus} — {v.name} (Cap. {v.capacity})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-ink-subtle mb-1" htmlFor="chk-date">
              Date
            </label>
            <input
              id="chk-date"
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="w-full px-3 py-2 text-xs border border-line-strong rounded bg-white text-ink tabular-nums focus:outline-none focus:border-navy-700"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-ink-subtle mb-1" htmlFor="chk-start">
              Start time
            </label>
            <input
              id="chk-start"
              type="time"
              value={checkStart}
              onChange={(e) => setCheckStart(e.target.value)}
              className="w-full px-3 py-2 text-xs border border-line-strong rounded bg-white text-ink tabular-nums focus:outline-none focus:border-navy-700"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-ink-subtle mb-1" htmlFor="chk-end">
              End time
            </label>
            <input
              id="chk-end"
              type="time"
              value={checkEnd}
              onChange={(e) => setCheckEnd(e.target.value)}
              className="w-full px-3 py-2 text-xs border border-line-strong rounded bg-white text-ink tabular-nums focus:outline-none focus:border-navy-700"
            />
          </div>
        </div>

        <div className="mt-4">
          {invalidRange ? (
            <div className="flex items-center gap-2 p-3 text-xs bg-amber-50 border border-amber-200 rounded text-amber-900">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              End time must be after start time.
            </div>
          ) : conflicts.length > 0 ? (
            <div className="p-3.5 text-xs bg-red-50 border border-red-200 rounded space-y-2">
              <div className="flex items-start gap-2.5 text-red-900">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold">
                    Conflict prevented — {checkVenue.campus} {checkVenue.name} is already reserved
                  </p>
                  {conflicts.map((ev) => (
                    <p key={ev.id} className="text-red-800 mt-0.5">
                      {ev.code}: {ev.title} ({formatTime12h(ev.startTime)}–{formatTime12h(ev.endTime)} · {getStatusLabel(ev.status)})
                    </p>
                  ))}
                </div>
              </div>
              {alternatives.length > 0 && (
                <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-red-200">
                  <span className="text-red-900">Open alternatives:</span>
                  {alternatives.map((alt) => (
                    <button
                      key={alt.id}
                      type="button"
                      onClick={() => setCheckVenueId(alt.id)}
                      className="px-2.5 py-1 bg-white border border-red-300 text-ink rounded hover:bg-canvas cursor-pointer"
                    >
                      {alt.campus} {alt.name} (Cap. {alt.capacity})
                    </button>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-2 p-3 text-xs bg-emerald-50 border border-emerald-200 rounded text-emerald-900">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>
                  Slot available: {checkVenue.campus} — {checkVenue.name} on {formatDateReadable(selectedDate)} ({formatTime12h(checkStart)}–{formatTime12h(checkEnd)}).
                </span>
              </div>
              <button
                type="button"
                onClick={() => onOpenBooking({ venueId: checkVenueId, date: selectedDate })}
                className="font-medium underline hover:text-emerald-950 cursor-pointer"
              >
                Book this slot
              </button>
            </div>
          )}
        </div>
      </section>

      {/* Date Quick-Picks + Campus Filter */}
      <section className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 bg-white border border-line rounded-md overflow-x-auto scroll-thin">
          {(['All', '90 Campus', '100 Campus', '99 Campus', '154 Campus'] as const).map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setCampusFilter(c)}
              className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                campusFilter === c ? 'bg-navy-900 text-white' : 'text-ink-muted hover:text-ink hover:bg-canvas'
              }`}
            >
              {c === 'All' ? 'All campuses' : c}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 overflow-x-auto scroll-thin">
          <span className="text-xs text-ink-subtle whitespace-nowrap shrink-0">Active dates:</span>
          {bookedDates.slice(-5).map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => setSelectedDate(d)}
              className={`px-2.5 py-1.5 text-xs rounded border tabular-nums whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                selectedDate === d
                  ? 'bg-navy-50 border-navy-700 text-navy-900 font-medium'
                  : 'bg-white border-line text-ink-muted hover:text-ink'
              }`}
            >
              {formatDateReadable(d)}
            </button>
          ))}
        </div>
      </section>

      {/* Schedule Matrix */}
      <section className="bg-white border border-line rounded-md overflow-hidden">
        <div className="px-5 py-3.5 border-b border-line flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-semibold text-ink">
            Room schedule for {formatDateReadable(selectedDate)}
          </h3>
          <p className="text-xs text-ink-muted tabular-nums">
            {bookingsOnDate.length} active reservation{bookingsOnDate.length === 1 ? '' : 's'}
          </p>
        </div>

        <div className="overflow-x-auto scroll-thin">
          <div className="min-w-[880px]">
            {/* Timeline header */}
            <div className="grid grid-cols-[240px_1fr] border-b border-line bg-canvas text-[11px] text-ink-subtle tabular-nums">
              <div className="px-4 py-2.5 font-medium">Venue</div>
              <div className="relative h-8 flex items-center">
                {hours.slice(0, -1).map((h, idx) => (
                  <div
                    key={h}
                    className="flex-1 px-1 border-l border-line first:border-l-0"
                    style={{ width: `${100 / (HOUR_END - HOUR_START)}%` }}
                  >
                    {idx % 2 === 0 ? `${String(h).padStart(2, '0')}:00` : ''}
                  </div>
                ))}
              </div>
            </div>

            {/* Venue rows */}
            <div className="divide-y divide-line">
              {filteredVenues.map((venue) => {
                const venueEvents = bookingsOnDate.filter((ev) => ev.venueId === venue.id);
                return (
                  <div
                    key={venue.id}
                    className="grid grid-cols-[240px_1fr] items-stretch min-h-[60px] hover:bg-canvas/40 transition-colors"
                  >
                    <div className="px-4 py-3 border-r border-line">
                      <p className="text-xs font-semibold text-ink leading-tight">{venue.name}</p>
                      <p className="text-[11px] text-ink-subtle mt-0.5 tabular-nums">
                        {venue.campus} · {venue.code} · Cap. {venue.capacity}
                      </p>
                    </div>
                    <div className="relative my-2 mx-2">
                      {/* Grid lines */}
                      <div className="absolute inset-0 flex pointer-events-none">
                        {hours.slice(0, -1).map((h) => (
                          <div key={h} className="flex-1 border-l border-line/60 first:border-l-0" />
                        ))}
                      </div>

                      {venueEvents.length === 0 ? (
                        <button
                          type="button"
                          onClick={() => onOpenBooking({ venueId: venue.id, date: selectedDate })}
                          className="absolute inset-0 w-full h-full flex items-center px-3 text-[11px] text-ink-subtle hover:text-navy-700 hover:bg-navy-50/50 rounded transition-colors cursor-pointer"
                        >
                          Available — click to request booking
                        </button>
                      ) : (
                        venueEvents.map((ev) => {
                          const startOffset = Math.max(0, timeToMinutes(ev.startTime) - HOUR_START * 60);
                          const endOffset = Math.min(TOTAL_MINUTES, timeToMinutes(ev.endTime) - HOUR_START * 60);
                          const leftPct = (startOffset / TOTAL_MINUTES) * 100;
                          const widthPct = Math.max(8, ((endOffset - startOffset) / TOTAL_MINUTES) * 100);
                          const isPending = ev.status.startsWith('Pending');
                          return (
                            <div
                              key={ev.id}
                              style={{ left: `${leftPct}%`, width: `${widthPct}%` }}
                              className={`absolute top-0 bottom-0 px-2.5 py-1.5 rounded border text-[11px] overflow-hidden flex flex-col justify-center ${
                                isPending
                                  ? 'bg-amber-50 border-amber-300 text-amber-950'
                                  : ev.status === 'Completed'
                                  ? 'bg-canvas border-line-strong text-ink-muted'
                                  : 'bg-navy-900 border-navy-900 text-white'
                              }`}
                              title={`${ev.title} (${formatTime12h(ev.startTime)}–${formatTime12h(ev.endTime)})`}
                            >
                              <p className="font-medium truncate leading-tight">{ev.title}</p>
                              <p className={`truncate tabular-nums mt-0.5 ${isPending ? 'text-amber-800' : ev.status === 'Completed' ? 'text-ink-subtle' : 'text-white/80'}`}>
                                {ev.startTime}–{ev.endTime} · {ev.status}
                              </p>
                            </div>
                          );
                        })
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Venue Directory Table */}
      <section className="bg-white border border-line rounded-md overflow-hidden">
        <div className="px-5 py-3.5 border-b border-line">
          <h3 className="text-sm font-semibold text-ink">SZABIST venue inventory</h3>
        </div>
        <div className="overflow-x-auto scroll-thin">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-line bg-canvas text-ink-subtle">
                <th className="px-4 py-2.5 font-medium">Room</th>
                <th className="px-4 py-2.5 font-medium">Campus</th>
                <th className="px-4 py-2.5 font-medium">Type</th>
                <th className="px-4 py-2.5 font-medium text-right">Capacity</th>
                <th className="px-4 py-2.5 font-medium">Facilities</th>
                <th className="px-4 py-2.5 font-medium text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {filteredVenues.map((v) => (
                <tr key={v.id} className="hover:bg-canvas/60 transition-colors">
                  <td className="px-4 py-3 font-medium text-ink whitespace-nowrap">
                    {v.name} <span className="font-mono text-ink-subtle ml-1">{v.code}</span>
                  </td>
                  <td className="px-4 py-3 text-ink-muted whitespace-nowrap">{v.campus} · {v.floor}</td>
                  <td className="px-4 py-3 text-ink-muted whitespace-nowrap">{v.type}</td>
                  <td className="px-4 py-3 text-right font-mono tabular-nums text-ink">{v.capacity}</td>
                  <td className="px-4 py-3 text-ink-muted">{v.features.join(' · ')}</td>
                  <td className="px-4 py-3 text-right whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => onOpenBooking({ venueId: v.id, date: selectedDate })}
                      className="text-xs font-medium text-navy-700 hover:text-navy-900 hover:underline cursor-pointer"
                    >
                      Book
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
