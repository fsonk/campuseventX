import { useMemo, useState } from 'react';
import { QrCode, Search, X, ArrowRight } from 'lucide-react';
import { CampusEvent, EventCategory, QrPermit, SsoUser, Venue } from '../types/campus';
import {
  formatDateReadable,
  formatPKR,
  formatTime12h,
  getStatusLabel,
  getStatusToneClass,
} from '../utils/formatting';
import EventArtwork from './EventArtwork';

interface EventsViewProps {
  events: CampusEvent[];
  venues: Venue[];
  permits: QrPermit[];
  activeUser: SsoUser;
  onRegister: (eventId: string) => void;
  onOpenPermit: (permit: QrPermit) => void;
  onOpenBooking: () => void;
  onSubmitDraft: (eventId: string) => void;
}

type FilterTab = 'all' | 'open' | 'my-permits' | 'pending' | 'completed';

export default function EventsView({
  events,
  venues,
  permits,
  activeUser,
  onRegister,
  onOpenPermit,
  onOpenBooking,
  onSubmitDraft,
}: EventsViewProps) {
  const [tab, setTab] = useState<FilterTab>('all');
  const [query, setQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'All' | EventCategory>('All');
  const [selectedEventId, setSelectedEventId] = useState<string | null>(null);

  const venueMap = useMemo(() => new Map(venues.map((v) => [v.id, v])), [venues]);

  const myPermitsByEvent = useMemo(() => {
    const map = new Map<string, QrPermit>();
    for (const p of permits) {
      if (p.holderId === activeUser.studentOrStaffId && p.status !== 'Revoked') {
        map.set(p.eventId, p);
      }
    }
    return map;
  }, [permits, activeUser.studentOrStaffId]);

  const categories = useMemo(
    () => Array.from(new Set(events.map((e) => e.category))).sort(),
    [events]
  );

  const featuredEvent = useMemo(
    () => events.find((e) => e.featured && e.status === 'Approved') || events.find((e) => e.status === 'Approved'),
    [events]
  );

  const filteredEvents = useMemo(() => {
    const q = query.trim().toLowerCase();
    return events
      .filter((ev) => {
        if (tab === 'open' && ev.status !== 'Approved') return false;
        if (tab === 'my-permits' && !myPermitsByEvent.has(ev.id)) return false;
        if (tab === 'pending' && !['Pending Dept', 'Pending Venue', 'Pending Admin', 'Revision Requested', 'Draft'].includes(ev.status)) return false;
        if (tab === 'completed' && ev.status !== 'Completed') return false;
        if (categoryFilter !== 'All' && ev.category !== categoryFilter) return false;
        if (!q) return true;
        const venue = venueMap.get(ev.venueId);
        return (
          ev.title.toLowerCase().includes(q) ||
          ev.society.toLowerCase().includes(q) ||
          ev.department.toLowerCase().includes(q) ||
          ev.code.toLowerCase().includes(q) ||
          (venue ? `${venue.campus} ${venue.name}`.toLowerCase().includes(q) : false)
        );
      })
      .sort((a, b) => a.date.localeCompare(b.date));
  }, [events, tab, categoryFilter, query, myPermitsByEvent, venueMap]);

  const openEventsCount = events.filter((e) => e.status === 'Approved').length;
  const totalSeatsOpen = events
    .filter((e) => e.status === 'Approved')
    .reduce((acc, e) => acc + Math.max(0, e.capacity - e.registeredCount), 0);
  const myActivePermitCount = myPermitsByEvent.size;
  const pendingCount = events.filter((e) =>
    ['Pending Dept', 'Pending Venue', 'Pending Admin', 'Revision Requested'].includes(e.status)
  ).length;

  const selectedEvent = selectedEventId ? events.find((e) => e.id === selectedEventId) : null;
  const selectedVenue = selectedEvent ? venueMap.get(selectedEvent.venueId) : undefined;
  const selectedPermit = selectedEvent ? myPermitsByEvent.get(selectedEvent.id) : undefined;

  const featuredVenue = featuredEvent ? venueMap.get(featuredEvent.venueId) : undefined;
  const featuredPermit = featuredEvent ? myPermitsByEvent.get(featuredEvent.id) : undefined;

  return (
    <div className="space-y-6">
      {/* Featured Event Split Banner */}
      {featuredEvent && (
        <section className="bg-white border border-line rounded-md overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch">
          <div className="lg:col-span-7 p-6 lg:p-8 flex flex-col justify-between gap-6">
            <div>
              <p className="text-xs font-medium text-ink-subtle">
                Featured event · {featuredEvent.society} · {featuredEvent.code}
              </p>
              <h2 className="text-2xl lg:text-[28px] font-semibold text-ink tracking-tight leading-tight mt-2">
                {featuredEvent.title}
              </h2>
              <p className="text-sm text-ink-muted leading-relaxed mt-3 max-w-2xl">
                {featuredEvent.summary}
              </p>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink-muted mt-4 tabular-nums">
                <span>{formatDateReadable(featuredEvent.date)}</span>
                <span aria-hidden="true">·</span>
                <span>{formatTime12h(featuredEvent.startTime)}–{formatTime12h(featuredEvent.endTime)}</span>
                <span aria-hidden="true">·</span>
                <span>{featuredVenue ? `${featuredVenue.campus} — ${featuredVenue.name}` : 'Campus Venue'}</span>
                <span aria-hidden="true">·</span>
                <span>{featuredEvent.capacity - featuredEvent.registeredCount} seats remaining</span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              {featuredPermit ? (
                <button
                  type="button"
                  onClick={() => onOpenPermit(featuredPermit)}
                  className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium bg-navy-900 text-white rounded hover:bg-navy-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <QrCode className="w-3.5 h-3.5" />
                  View QR permit
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => onRegister(featuredEvent.id)}
                  disabled={featuredEvent.registeredCount >= featuredEvent.capacity}
                  className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium bg-navy-900 text-white rounded hover:bg-navy-800 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Register for event
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              )}
              <button
                type="button"
                onClick={() => setSelectedEventId(featuredEvent.id)}
                className="px-4 py-2 text-xs font-medium border border-line-strong text-ink rounded hover:bg-canvas transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                View agenda &amp; details
              </button>
            </div>
          </div>

          <div className="lg:col-span-5 min-h-[200px] lg:min-h-0">
            <EventArtwork category={featuredEvent.category} className="w-full h-full min-h-[200px]" />
          </div>
        </section>
      )}

      {/* Full-width 4-column Summary Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 bg-white border border-line rounded-md divide-y lg:divide-y-0 lg:divide-x divide-line">
        <div className="p-5">
          <p className="text-xs text-ink-subtle">Open for registration</p>
          <p className="text-2xl font-semibold text-ink tabular-nums mt-1">{openEventsCount}</p>
          <p className="text-xs text-ink-muted mt-1">Approved Spring 2027 events</p>
        </div>
        <div className="p-5">
          <p className="text-xs text-ink-subtle">Available seats</p>
          <p className="text-2xl font-semibold text-ink tabular-nums mt-1">{totalSeatsOpen}</p>
          <p className="text-xs text-ink-muted mt-1">Across Clifton campus venues</p>
        </div>
        <div className="p-5">
          <p className="text-xs text-ink-subtle">Your active permits</p>
          <p className="text-2xl font-semibold text-ink tabular-nums mt-1">{myActivePermitCount}</p>
          <p className="text-xs text-ink-muted mt-1 truncate">ID {activeUser.studentOrStaffId}</p>
        </div>
        <div className="p-5">
          <p className="text-xs text-ink-subtle">Pending approval</p>
          <p className="text-2xl font-semibold text-ink tabular-nums mt-1">{pendingCount}</p>
          <p className="text-xs text-ink-muted mt-1">In online review queue</p>
        </div>
      </section>

      {/* Toolbar: Segmented Filters + Search + Category */}
      <section className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 bg-white border border-line rounded-md overflow-x-auto scroll-thin">
          {(
            [
              ['all', 'All events'],
              ['open', 'Open'],
              ['my-permits', `My permits (${myActivePermitCount})`],
              ['pending', 'Pending'],
              ['completed', 'Completed'],
            ] as [FilterTab, string][]
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                tab === id
                  ? 'bg-navy-900 text-white'
                  : 'text-ink-muted hover:text-ink hover:bg-canvas'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
          <div className="relative flex-1 sm:w-64">
            <Search className="w-3.5 h-3.5 text-ink-subtle absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search title, society, or room..."
              className="w-full pl-8 pr-3 py-2 text-xs bg-white border border-line-strong rounded-md text-ink focus:outline-none focus:border-navy-700"
            />
          </div>
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value as 'All' | EventCategory)}
            aria-label="Filter by category"
            className="px-3 py-2 text-xs bg-white border border-line-strong rounded-md text-ink focus:outline-none focus:border-navy-700"
          >
            <option value="All">All categories</option>
            {categories.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </div>
      </section>

      {/* Event Grid */}
      {filteredEvents.length === 0 ? (
        <div className="bg-white border border-line rounded-md p-12 text-center">
          <p className="text-sm font-medium text-ink">No matching events found</p>
          <p className="text-xs text-ink-muted mt-1">
            {tab === 'my-permits'
              ? 'You have not registered for an event yet under this university ID.'
              : 'Try clearing your search query or switching filter tabs.'}
          </p>
          <div className="mt-4 flex items-center justify-center gap-2">
            <button
              type="button"
              onClick={() => {
                setTab('all');
                setQuery('');
                setCategoryFilter('All');
              }}
              className="px-4 py-2 text-xs font-medium border border-line-strong text-ink rounded hover:bg-canvas cursor-pointer"
            >
              Reset filters
            </button>
            <button
              type="button"
              onClick={onOpenBooking}
              className="px-4 py-2 text-xs font-medium bg-navy-900 text-white rounded hover:bg-navy-800 cursor-pointer"
            >
              Request event
            </button>
          </div>
        </div>
      ) : (
        <section className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {filteredEvents.map((ev) => {
            const venue = venueMap.get(ev.venueId);
            const permit = myPermitsByEvent.get(ev.id);
            const pct = ev.capacity > 0 ? Math.min(100, Math.round((ev.registeredCount / ev.capacity) * 100)) : 0;
            const isFull = ev.registeredCount >= ev.capacity;

            return (
              <article
                key={ev.id}
                className="bg-white border border-line rounded-md overflow-hidden flex flex-col hover:border-line-strong transition-colors"
              >
                <button
                  type="button"
                  onClick={() => setSelectedEventId(ev.id)}
                  className="text-left block w-full cursor-pointer"
                >
                  <EventArtwork category={ev.category} className="w-full h-32" />
                </button>

                <div className="p-5 flex-1 flex flex-col">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="text-ink-subtle truncate">{ev.category} · {ev.code}</span>
                    <span className={`font-medium whitespace-nowrap shrink-0 ${getStatusToneClass(ev.status)}`}>
                      {getStatusLabel(ev.status)}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => setSelectedEventId(ev.id)}
                    className="text-left mt-2 cursor-pointer group"
                  >
                    <h3 className="text-base font-semibold text-ink leading-snug group-hover:text-navy-700 transition-colors">
                      {ev.title}
                    </h3>
                  </button>

                  <p className="text-xs text-ink-muted mt-2 leading-relaxed line-clamp-2">
                    {ev.summary}
                  </p>

                  <div className="mt-4 pt-3 border-t border-line space-y-1.5 text-xs text-ink-muted tabular-nums">
                    <p>
                      {formatDateReadable(ev.date)} · {formatTime12h(ev.startTime)}–{formatTime12h(ev.endTime)}
                    </p>
                    <p className="truncate">
                      {venue ? `${venue.campus} — ${venue.name}` : 'Campus Venue'} · {ev.society}
                    </p>
                  </div>

                  <div className="mt-3">
                    <div className="flex items-center justify-between text-[11px] text-ink-subtle tabular-nums mb-1">
                      <span>
                        {ev.status === 'Completed'
                          ? `${ev.checkedInCount} attended of ${ev.registeredCount}`
                          : `${ev.registeredCount} / ${ev.capacity} registered`}
                      </span>
                      <span>{pct}%</span>
                    </div>
                    <div className="h-1 bg-canvas rounded-full overflow-hidden">
                      <div
                        className={`h-full transition-all ${ev.status === 'Completed' ? 'bg-navy-700' : 'bg-navy-900'}`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>

                  <div className="mt-4 pt-3 border-t border-line flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => setSelectedEventId(ev.id)}
                      className="text-xs font-medium text-ink-muted hover:text-ink transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      Details
                    </button>

                    {ev.status === 'Approved' && (
                      permit ? (
                        <button
                          type="button"
                          onClick={() => onOpenPermit(permit)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-navy-900 text-white rounded hover:bg-navy-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          <QrCode className="w-3.5 h-3.5" />
                          QR permit
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => onRegister(ev.id)}
                          disabled={isFull}
                          className="px-3.5 py-1.5 text-xs font-medium bg-navy-900 text-white rounded hover:bg-navy-800 disabled:opacity-45 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          {isFull ? 'Waitlist full' : 'Register'}
                        </button>
                      )
                    )}

                    {ev.status === 'Draft' && (
                      <button
                        type="button"
                        onClick={() => onSubmitDraft(ev.id)}
                        className="px-3 py-1.5 text-xs font-medium border border-line-strong text-ink rounded hover:bg-canvas transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        Submit for review
                      </button>
                    )}

                    {ev.status === 'Completed' && ev.ratingAvg && (
                      <span className="text-xs text-ink-muted tabular-nums">
                        Avg. rating {ev.ratingAvg.toFixed(1)} / 5
                      </span>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </section>
      )}

      {/* Event Detail Slide-over Drawer */}
      {selectedEvent && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-navy-950/40"
          role="dialog"
          aria-modal="true"
          aria-label="Event details"
          onClick={() => setSelectedEventId(null)}
        >
          <div
            className="w-full max-w-lg bg-white h-full border-l border-line flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="relative">
              <EventArtwork category={selectedEvent.category} className="w-full h-36" />
              <button
                type="button"
                onClick={() => setSelectedEventId(null)}
                className="absolute top-3 right-3 p-1.5 bg-navy-950/65 text-white rounded hover:bg-navy-950/85 cursor-pointer"
                aria-label="Close event details"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto scroll-thin p-6 space-y-6">
              <div>
                <p className="text-xs text-ink-subtle">
                  {selectedEvent.code} · {selectedEvent.category} ·{' '}
                  <span className={`font-medium ${getStatusToneClass(selectedEvent.status)}`}>
                    {getStatusLabel(selectedEvent.status)}
                  </span>
                </p>
                <h2 className="text-xl font-semibold text-ink leading-snug mt-1.5">
                  {selectedEvent.title}
                </h2>
                <p className="text-sm text-ink-muted leading-relaxed mt-3">
                  {selectedEvent.description}
                </p>
              </div>

              <dl className="grid grid-cols-2 gap-4 py-4 border-y border-line text-xs">
                <div>
                  <dt className="text-ink-subtle">Date &amp; time</dt>
                  <dd className="font-medium text-ink mt-0.5 tabular-nums">
                    {formatDateReadable(selectedEvent.date)}
                    <br />
                    {formatTime12h(selectedEvent.startTime)}–{formatTime12h(selectedEvent.endTime)}
                  </dd>
                </div>
                <div>
                  <dt className="text-ink-subtle">Venue</dt>
                  <dd className="font-medium text-ink mt-0.5">
                    {selectedVenue ? `${selectedVenue.campus} — ${selectedVenue.name}` : 'Campus Venue'}
                    <br />
                    <span className="text-ink-muted font-normal">{selectedVenue?.floor}</span>
                  </dd>
                </div>
                <div>
                  <dt className="text-ink-subtle">Hosting body</dt>
                  <dd className="font-medium text-ink mt-0.5">{selectedEvent.society}</dd>
                </div>
                <div>
                  <dt className="text-ink-subtle">Organizer</dt>
                  <dd className="font-medium text-ink mt-0.5">{selectedEvent.organizerName}</dd>
                </div>
                <div>
                  <dt className="text-ink-subtle">Entry policy</dt>
                  <dd className="font-medium text-ink mt-0.5">{selectedEvent.entryPolicy}</dd>
                </div>
                <div>
                  <dt className="text-ink-subtle">Approved budget</dt>
                  <dd className="font-mono font-medium text-ink mt-0.5 tabular-nums">
                    {formatPKR(selectedEvent.budgetAllocated)}
                  </dd>
                </div>
              </dl>

              {selectedEvent.agenda.length > 0 && (
                <div>
                  <h3 className="text-sm font-semibold text-ink mb-3">Schedule &amp; agenda</h3>
                  <div className="space-y-3">
                    {selectedEvent.agenda.map((item, idx) => (
                      <div key={idx} className="flex gap-4 text-xs">
                        <span className="font-mono text-ink-subtle tabular-nums w-12 shrink-0">
                          {item.time}
                        </span>
                        <div>
                          <p className="font-medium text-ink">{item.title}</p>
                          {item.speaker && <p className="text-ink-muted mt-0.5">{item.speaker}</p>}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {selectedVenue && selectedVenue.features.length > 0 && (
                <div>
                  <h3 className="text-sm font-semibold text-ink mb-2">Venue facilities</h3>
                  <p className="text-xs text-ink-muted">
                    {selectedVenue.features.join(' · ')}
                  </p>
                </div>
              )}
            </div>

            <div className="p-5 border-t border-line bg-canvas flex items-center justify-between gap-3">
              <div className="text-xs text-ink-muted tabular-nums">
                {selectedEvent.registeredCount} / {selectedEvent.capacity} seats filled
              </div>
              <div className="flex items-center gap-2">
                {selectedEvent.status === 'Approved' && (
                  selectedPermit ? (
                    <button
                      type="button"
                      onClick={() => onOpenPermit(selectedPermit)}
                      className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium bg-navy-900 text-white rounded hover:bg-navy-800 cursor-pointer"
                    >
                      <QrCode className="w-3.5 h-3.5" />
                      Open QR permit
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onRegister(selectedEvent.id)}
                      disabled={selectedEvent.registeredCount >= selectedEvent.capacity}
                      className="px-4 py-2 text-xs font-medium bg-navy-900 text-white rounded hover:bg-navy-800 disabled:opacity-45 cursor-pointer"
                    >
                      Register &amp; issue QR
                    </button>
                  )
                )}
                {selectedEvent.status === 'Draft' && (
                  <button
                    type="button"
                    onClick={() => {
                      onSubmitDraft(selectedEvent.id);
                      setSelectedEventId(null);
                    }}
                    className="px-4 py-2 text-xs font-medium bg-navy-900 text-white rounded hover:bg-navy-800 cursor-pointer"
                  >
                    Submit for approval
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
