import { CampusEvent, Venue } from '../types/campus';

export function formatPKR(amount: number): string {
  return `PKR ${Math.round(amount).toLocaleString('en-PK')}`;
}

export function formatShortPKR(amount: number): string {
  if (Math.abs(amount) >= 1_000_000) {
    return `PKR ${(amount / 1_000_000).toFixed(1)}M`;
  }
  if (Math.abs(amount) >= 1_000) {
    return `PKR ${Math.round(amount / 1_000)}k`;
  }
  return `PKR ${amount}`;
}

export function formatDateReadable(dateStr: string): string {
  const [year, month, day] = dateStr.split('-').map(Number);
  if (!year || !month || !day) return dateStr;
  const date = new Date(year, month - 1, day);
  return date.toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function formatWeekdayShort(dateStr: string): string {
  const [year, month, day] = dateStr.split('-').map(Number);
  if (!year || !month || !day) return '';
  const date = new Date(year, month - 1, day);
  return date.toLocaleDateString('en-GB', { weekday: 'short' });
}

export function formatTime12h(time24: string): string {
  const [hStr, mStr] = time24.split(':');
  const h = Number(hStr);
  const m = Number(mStr);
  if (Number.isNaN(h) || Number.isNaN(m)) return time24;
  const suffix = h >= 12 ? 'PM' : 'AM';
  const hour12 = h % 12 === 0 ? 12 : h % 12;
  return `${hour12}:${String(m).padStart(2, '0')} ${suffix}`;
}

export function formatTimestampReadable(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString('en-GB', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function timeToMinutes(t: string): number {
  const [h, m] = t.split(':').map(Number);
  return (h || 0) * 60 + (m || 0);
}

/**
 * Checks whether a candidate venue/date/time slot conflicts with any active event booking.
 * Draft, Rejected, and Completed events do not hold live venue locks.
 */
export function findVenueConflicts(
  events: CampusEvent[],
  venueId: string,
  date: string,
  startTime: string,
  endTime: string,
  excludeEventId?: string
): CampusEvent[] {
  const startA = timeToMinutes(startTime);
  const endA = timeToMinutes(endTime);
  if (endA <= startA) return [];

  return events.filter((ev) => {
    if (ev.id === excludeEventId) return false;
    if (ev.venueId !== venueId || ev.date !== date) return false;
    if (ev.status === 'Rejected' || ev.status === 'Draft') return false;
    const startB = timeToMinutes(ev.startTime);
    const endB = timeToMinutes(ev.endTime);
    return startA < endB && startB < endA;
  });
}

export function suggestAlternativeVenues(
  venues: Venue[],
  events: CampusEvent[],
  date: string,
  startTime: string,
  endTime: string,
  minCapacity: number,
  excludeVenueId: string
): Venue[] {
  return venues
    .filter((v) => v.id !== excludeVenueId && v.capacity >= Math.min(minCapacity, 35))
    .filter((v) => findVenueConflicts(events, v.id, date, startTime, endTime).length === 0)
    .sort((a, b) => Math.abs(a.capacity - minCapacity) - Math.abs(b.capacity - minCapacity))
    .slice(0, 3);
}

export function generatePermitToken(eventCode: string, holderId: string): string {
  const cleanId = holderId.replace(/[^A-Z0-9]/gi, '').toUpperCase().slice(-5);
  const rand = Math.random().toString(36).substring(2, 6).toUpperCase();
  return `CEX-${eventCode.replace('SZ-', '')}-${cleanId}-${rand}`;
}

export function downloadCsv(filename: string, headers: string[], rows: (string | number)[][]): void {
  const escape = (val: string | number) => {
    const str = String(val ?? '');
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };
  const csv = [headers.map(escape).join(','), ...rows.map((r) => r.map(escape).join(','))].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function getStatusLabel(status: CampusEvent['status']): string {
  switch (status) {
    case 'Pending Dept':
      return 'Pending department review';
    case 'Pending Venue':
      return 'Pending venue check';
    case 'Pending Admin':
      return 'Pending final approval';
    case 'Revision Requested':
      return 'Revision requested';
    default:
      return status;
  }
}

export function getStatusToneClass(status: CampusEvent['status']): string {
  switch (status) {
    case 'Approved':
      return 'text-emerald-800';
    case 'Completed':
      return 'text-navy-700';
    case 'Pending Dept':
    case 'Pending Venue':
    case 'Pending Admin':
    case 'Revision Requested':
      return 'text-amber-800';
    case 'Rejected':
      return 'text-red-800';
    default:
      return 'text-ink-muted';
  }
}
