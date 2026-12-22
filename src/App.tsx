/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useMemo, useState } from 'react';
import {
  BarChart3,
  Bell,
  Building2,
  Calendar,
  ClipboardCheck,
  FileText,
  Menu,
  Plus,
  RotateCcw,
  ScanLine,
  Wallet,
  X,
} from 'lucide-react';
import {
  BudgetLineItem,
  CampusEvent,
  CampusEventXState,
  NavSection,
  QrPermit,
  ScanLogEntry,
} from './types/campus';
import { INITIAL_STATE, SSO_USERS, SZABIST_VENUES } from './data/seedData';
import { generatePermitToken } from './utils/formatting';
import EventsView from './components/EventsView';
import VenuesView from './components/VenuesView';
import ApprovalsView from './components/ApprovalsView';
import GateScanView from './components/GateScanView';
import BudgetsView from './components/BudgetsView';
import AnalyticsView from './components/AnalyticsView';
import ProjectPlanView from './components/ProjectPlanView';
import PermitModal from './components/PermitModal';
import BookingModal from './components/BookingModal';
import NotificationsDrawer from './components/NotificationsDrawer';

const STORAGE_KEY = 'szabist-campuseventx-state-v1';

function loadState(): CampusEventXState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return INITIAL_STATE;
    const parsed = JSON.parse(raw) as CampusEventXState;
    if (!parsed || !Array.isArray(parsed.events) || !Array.isArray(parsed.permits)) {
      return INITIAL_STATE;
    }
    return parsed;
  } catch {
    return INITIAL_STATE;
  }
}

const NAV_ITEMS: { id: NavSection; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'events', label: 'Events', icon: Calendar },
  { id: 'venues', label: 'Venues', icon: Building2 },
  { id: 'approvals', label: 'Approvals', icon: ClipboardCheck },
  { id: 'scanner', label: 'Gate Scan', icon: ScanLine },
  { id: 'budgets', label: 'Budgets', icon: Wallet },
  { id: 'analytics', label: 'Analytics', icon: BarChart3 },
  { id: 'plan', label: 'Project Plan', icon: FileText },
];

export default function App() {
  const [state, setState] = useState<CampusEventXState>(loadState);
  const [activeSection, setActiveSection] = useState<NavSection>('events');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [activePermitModal, setActivePermitModal] = useState<QrPermit | null>(null);
  const [bookingPreset, setBookingPreset] = useState<{ open: boolean; venueId?: string; date?: string }>({
    open: false,
  });
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore quota errors
    }
  }, [state]);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 3200);
  };

  const activeUser = useMemo(
    () => SSO_USERS.find((u) => u.id === state.activeUserId) || SSO_USERS[0],
    [state.activeUserId]
  );

  const unreadCount = useMemo(
    () => state.notifications.filter((n) => !n.read).length,
    [state.notifications]
  );

  const pendingApprovalsCount = useMemo(
    () =>
      state.events.filter((e) =>
        ['Pending Dept', 'Pending Venue', 'Pending Admin', 'Revision Requested'].includes(e.status)
      ).length,
    [state.events]
  );

  const venueMap = useMemo(
    () => new Map(SZABIST_VENUES.map((v) => [v.id, v])),
    []
  );

  // R01 + R02: Register & issue QR permit
  const handleRegister = (eventId: string) => {
    const event = state.events.find((e) => e.id === eventId);
    if (!event) return;

    const existing = state.permits.find(
      (p) =>
        p.eventId === eventId &&
        p.holderId === activeUser.studentOrStaffId &&
        p.status !== 'Revoked'
    );
    if (existing) {
      setActivePermitModal(existing);
      return;
    }

    if (event.registeredCount >= event.capacity) {
      showToast('This event has reached maximum room capacity.');
      return;
    }

    const token = generatePermitToken(event.code, activeUser.studentOrStaffId);
    const now = new Date().toISOString();
    const newPermit: QrPermit = {
      id: `prm-${Date.now()}`,
      token,
      eventId: event.id,
      holderName: activeUser.name,
      holderId: activeUser.studentOrStaffId,
      holderEmail: activeUser.email,
      holderDepartment: activeUser.department,
      issuedAt: now,
      status: 'Valid',
    };

    setState((prev) => ({
      ...prev,
      events: prev.events.map((ev) =>
        ev.id === eventId ? { ...ev, registeredCount: ev.registeredCount + 1 } : ev
      ),
      permits: [newPermit, ...prev.permits],
      notifications: [
        {
          id: `ntf-${Date.now()}`,
          title: `QR permit issued for ${event.code}`,
          message: `Token ${token} is ready for gate validation at SZABIST.`,
          timestamp: now,
          read: false,
          type: 'permit',
          targetSection: 'events',
        },
        ...prev.notifications,
      ],
    }));

    setActivePermitModal(newPermit);
    showToast(`Registered for ${event.code}. QR permit issued.`);
  };

  const handleRevokePermit = (permitId: string) => {
    const permit = state.permits.find((p) => p.id === permitId);
    if (!permit) return;
    setState((prev) => ({
      ...prev,
      permits: prev.permits.map((p) =>
        p.id === permitId ? { ...p, status: 'Revoked' } : p
      ),
      events: prev.events.map((ev) =>
        ev.id === permit.eventId
          ? { ...ev, registeredCount: Math.max(0, ev.registeredCount - 1) }
          : ev
      ),
    }));
    setActivePermitModal(null);
    showToast(`Permit ${permit.token} cancelled.`);
  };

  // R03 + R04: Create event & submit into approval queue
  const handleCreateEvent = (newEvent: CampusEvent) => {
    const now = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      events: [newEvent, ...prev.events],
      notifications: [
        {
          id: `ntf-${Date.now()}`,
          title: `${newEvent.code} ${newEvent.status === 'Draft' ? 'saved as draft' : 'submitted for approval'}`,
          message:
            newEvent.status === 'Draft'
              ? `"${newEvent.title}" is saved in drafts.`
              : `"${newEvent.title}" passed double-booking checks and entered Department Review.`,
          timestamp: now,
          read: false,
          type: newEvent.status === 'Draft' ? 'reminder' : 'approval',
          targetSection: newEvent.status === 'Draft' ? 'events' : 'approvals',
        },
        ...prev.notifications,
      ],
    }));
    setBookingPreset({ open: false });
    if (newEvent.status === 'Draft') {
      setActiveSection('events');
      showToast(`Saved draft ${newEvent.code}.`);
    } else {
      setActiveSection('approvals');
      showToast(`${newEvent.code} submitted to Department Review.`);
    }
  };

  const handleSubmitDraft = (eventId: string) => {
    const ev = state.events.find((e) => e.id === eventId);
    if (!ev) return;
    const now = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      events: prev.events.map((item) =>
        item.id === eventId
          ? {
              ...item,
              status: 'Pending Dept',
              approvalHistory: [
                ...item.approvalHistory,
                {
                  id: `ah-${Date.now()}`,
                  stage: 'Submitted',
                  actor: activeUser.name,
                  actorRole: activeUser.roleLabel,
                  timestamp: now,
                  note: 'Draft submitted for online department review.',
                },
              ],
            }
          : item
      ),
    }));
    showToast(`${ev.code} sent for approval.`);
  };

  // R04: Advance / revise / reject approval stage
  const handleApprovalDecision = (
    eventId: string,
    decision: 'advance' | 'revise' | 'reject',
    note: string
  ) => {
    const target = state.events.find((e) => e.id === eventId);
    if (!target) return;
    const now = new Date().toISOString();

    let nextStatus = target.status;
    let stageName: CampusEvent['approvalHistory'][number]['stage'] = 'Department Review';

    if (decision === 'reject') {
      nextStatus = 'Rejected';
      stageName = 'Rejected';
    } else if (decision === 'revise') {
      nextStatus = 'Revision Requested';
      stageName = 'Revision Requested';
    } else {
      if (target.status === 'Pending Dept' || target.status === 'Revision Requested') {
        nextStatus = 'Pending Venue';
        stageName = 'Department Review';
      } else if (target.status === 'Pending Venue') {
        nextStatus = 'Pending Admin';
        stageName = 'Venue & Ops Check';
      } else if (target.status === 'Pending Admin') {
        nextStatus = 'Approved';
        stageName = 'Admin Final Sign-off';
      }
    }

    setState((prev) => ({
      ...prev,
      events: prev.events.map((ev) =>
        ev.id === eventId
          ? {
              ...ev,
              status: nextStatus,
              approvalHistory: [
                ...ev.approvalHistory,
                {
                  id: `ah-${Date.now()}`,
                  stage: stageName,
                  actor: activeUser.name,
                  actorRole: activeUser.roleLabel,
                  timestamp: now,
                  note,
                },
              ],
            }
          : ev
      ),
      notifications: [
        {
          id: `ntf-${Date.now()}`,
          title: `${target.code} moved to ${nextStatus}`,
          message: note,
          timestamp: now,
          read: false,
          type: 'approval',
          targetSection: nextStatus === 'Approved' ? 'events' : 'approvals',
        },
        ...prev.notifications,
      ],
    }));

    showToast(`${target.code} updated to ${nextStatus}.`);
  };

  // R02: Gate QR Verification
  const handleVerifyToken = (token: string, eventId: string, gate: string): ScanLogEntry => {
    const now = new Date().toISOString();
    const targetEvent = state.events.find((e) => e.id === eventId);
    const permit = state.permits.find((p) => p.token.toUpperCase() === token.toUpperCase());

    let entry: ScanLogEntry;

    if (!permit) {
      entry = {
        id: `log-${Date.now()}`,
        token,
        eventId,
        eventTitle: targetEvent?.title || 'Unknown event',
        holderName: 'Unregistered token',
        holderId: 'N/A',
        gate,
        timestamp: now,
        result: 'Not Found',
        reason: 'Permit code was not found in the active CampusEventX registry.',
        officer: activeUser.name,
      };
    } else if (permit.status === 'Revoked') {
      entry = {
        id: `log-${Date.now()}`,
        token: permit.token,
        eventId,
        eventTitle: targetEvent?.title || 'Unknown event',
        holderName: permit.holderName,
        holderId: permit.holderId,
        gate,
        timestamp: now,
        result: 'Revoked',
        reason: 'This permit was cancelled prior to entry.',
        officer: activeUser.name,
      };
    } else if (permit.eventId !== eventId) {
      const otherEv = state.events.find((e) => e.id === permit.eventId);
      entry = {
        id: `log-${Date.now()}`,
        token: permit.token,
        eventId,
        eventTitle: targetEvent?.title || 'Selected event',
        holderName: permit.holderName,
        holderId: permit.holderId,
        gate,
        timestamp: now,
        result: 'Wrong Event',
        reason: `Permit belongs to ${otherEv ? `${otherEv.code} (${otherEv.title})` : 'a different event'}.`,
        officer: activeUser.name,
      };
    } else if (permit.status === 'Checked In') {
      entry = {
        id: `log-${Date.now()}`,
        token: permit.token,
        eventId,
        eventTitle: targetEvent?.title || 'Selected event',
        holderName: permit.holderName,
        holderId: permit.holderId,
        gate,
        timestamp: now,
        result: 'Duplicate',
        reason: `Already checked in at ${permit.checkedInGate || 'campus gate'}. Duplicate entry blocked.`,
        officer: activeUser.name,
      };
    } else {
      entry = {
        id: `log-${Date.now()}`,
        token: permit.token,
        eventId,
        eventTitle: targetEvent?.title || 'Selected event',
        holderName: permit.holderName,
        holderId: permit.holderId,
        gate,
        timestamp: now,
        result: 'Granted',
        reason: 'Valid QR permit verified against SZABIST SIS directory.',
        officer: activeUser.name,
      };
    }

    setState((prev) => ({
      ...prev,
      permits:
        entry.result === 'Granted' && permit
          ? prev.permits.map((p) =>
              p.id === permit.id
                ? { ...p, status: 'Checked In', checkedInAt: now, checkedInGate: gate }
                : p
            )
          : prev.permits,
      events:
        entry.result === 'Granted'
          ? prev.events.map((ev) =>
              ev.id === eventId ? { ...ev, checkedInCount: ev.checkedInCount + 1 } : ev
            )
          : prev.events,
      scanLogs: [entry, ...prev.scanLogs],
    }));

    return entry;
  };

  // R05: Budget item add / remove
  const handleAddBudgetItem = (eventId: string, item: Omit<BudgetLineItem, 'id'>) => {
    const newItem: BudgetLineItem = { ...item, id: `b-${Date.now()}` };
    setState((prev) => ({
      ...prev,
      events: prev.events.map((ev) => {
        if (ev.id !== eventId) return ev;
        const items = [...ev.budgetItems, newItem];
        return {
          ...ev,
          budgetItems: items,
          budgetAllocated: items.reduce((s, i) => s + i.allocated, 0),
          budgetActual: items.reduce((s, i) => s + i.actual, 0),
        };
      }),
    }));
    showToast('Budget line item added.');
  };

  const handleRemoveBudgetItem = (eventId: string, itemId: string) => {
    setState((prev) => ({
      ...prev,
      events: prev.events.map((ev) => {
        if (ev.id !== eventId) return ev;
        const items = ev.budgetItems.filter((i) => i.id !== itemId);
        return {
          ...ev,
          budgetItems: items,
          budgetAllocated: items.reduce((s, i) => s + i.allocated, 0),
          budgetActual: items.reduce((s, i) => s + i.actual, 0),
        };
      }),
    }));
    showToast('Budget line item removed.');
  };

  const handleResetDemo = () => {
    setState(INITIAL_STATE);
    localStorage.removeItem(STORAGE_KEY);
    setActiveSection('events');
    showToast('Sample SZABIST data restored.');
  };

  const activeNavMeta = NAV_ITEMS.find((i) => i.id === activeSection) || NAV_ITEMS[0];

  const sidebarContent = (
    <div className="flex flex-col h-full bg-white border-r border-line">
      {/* Wordmark */}
      <div className="h-16 px-5 flex items-center justify-between border-b border-line shrink-0">
        <button
          type="button"
          onClick={() => {
            setActiveSection('events');
            setMobileNavOpen(false);
          }}
          className="text-left cursor-pointer"
        >
          <span className="font-display text-lg font-bold tracking-tight text-navy-900 whitespace-nowrap block leading-none">
            CampusEventX
          </span>
          <span className="text-[11px] text-ink-subtle block mt-1">SZABIST Karachi</span>
        </button>
        <button
          type="button"
          onClick={() => setMobileNavOpen(false)}
          className="lg:hidden p-1.5 text-ink-muted hover:text-ink cursor-pointer"
          aria-label="Close navigation menu"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Primary Nav */}
      <nav className="flex-1 p-3 space-y-0.5 overflow-y-auto scroll-thin" aria-label="Primary navigation">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeSection === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setActiveSection(item.id);
                setMobileNavOpen(false);
              }}
              className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 text-xs font-medium rounded transition-colors cursor-pointer ${
                active
                  ? 'bg-navy-900 text-white'
                  : 'text-ink-muted hover:text-ink hover:bg-canvas'
              }`}
            >
              <span className="flex items-center gap-2.5 whitespace-nowrap">
                <Icon className="w-4 h-4 shrink-0" />
                {item.label}
              </span>
              {item.id === 'approvals' && pendingApprovalsCount > 0 && (
                <span className={`font-mono text-[11px] tabular-nums ${active ? 'text-white/85' : 'text-amber-800'}`}>
                  {pendingApprovalsCount}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* SSO / SIS Role Switcher (Requirement R07) */}
      <div className="p-4 border-t border-line bg-canvas/70 space-y-2.5 shrink-0">
        <div>
          <label htmlFor="sso-switcher" className="block text-[11px] font-medium text-ink-subtle mb-1">
            SZABIST SSO session
          </label>
          <select
            id="sso-switcher"
            value={activeUser.id}
            onChange={(e) => {
              setState((prev) => ({ ...prev, activeUserId: e.target.value }));
              const next = SSO_USERS.find((u) => u.id === e.target.value);
              if (next) showToast(`Switched session to ${next.name} (${next.roleLabel}).`);
            }}
            className="w-full px-2.5 py-2 text-xs bg-white border border-line-strong rounded text-ink focus:outline-none focus:border-navy-700"
          >
            {SSO_USERS.map((u) => (
              <option key={u.id} value={u.id}>
                {u.roleLabel} — {u.name}
              </option>
            ))}
          </select>
        </div>
        <div className="text-[11px] text-ink-muted leading-snug">
          <p className="font-mono text-ink">{activeUser.studentOrStaffId}</p>
          <p className="truncate">{activeUser.department}</p>
        </div>
        <button
          type="button"
          onClick={handleResetDemo}
          className="inline-flex items-center gap-1.5 text-[11px] text-ink-subtle hover:text-ink transition-colors cursor-pointer"
        >
          <RotateCcw className="w-3 h-3" />
          Reset sample data
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-canvas text-ink">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-60 shrink-0 sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer Sidebar */}
      {mobileNavOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden flex bg-navy-950/45"
          onClick={() => setMobileNavOpen(false)}
        >
          <div className="w-64 h-full" onClick={(e) => e.stopPropagation()}>
            {sidebarContent}
          </div>
        </div>
      )}

      {/* Main Column */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 h-16 bg-white border-b border-line px-4 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              className="lg:hidden p-2 -ml-2 text-ink-muted hover:text-ink cursor-pointer"
              aria-label="Open navigation menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0 truncate">
              <span className="text-ink-subtle hidden sm:inline whitespace-nowrap">SZABIST</span>
              <span className="text-ink-subtle hidden sm:inline" aria-hidden="true">/</span>
              <h1 className="font-display font-semibold text-ink truncate whitespace-nowrap">
                {activeNavMeta.label}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setNotificationsOpen(true)}
              className="relative inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-ink-muted hover:text-ink border border-line rounded hover:bg-canvas transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              aria-label="Open notifications"
            >
              <Bell className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Alerts</span>
              {unreadCount > 0 && (
                <span className="font-mono text-[11px] font-semibold text-navy-900 tabular-nums">
                  {unreadCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setBookingPreset({ open: true })}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium bg-navy-900 text-white rounded hover:bg-navy-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Book Event
            </button>
          </div>
        </header>

        {/* Main Workspace */}
        <main className="flex-1 px-4 lg:px-8 py-6 max-w-[1320px] w-full mx-auto">
          {activeSection === 'events' && (
            <EventsView
              events={state.events}
              venues={SZABIST_VENUES}
              permits={state.permits}
              activeUser={activeUser}
              onRegister={handleRegister}
              onOpenPermit={(p) => setActivePermitModal(p)}
              onOpenBooking={() => setBookingPreset({ open: true })}
              onSubmitDraft={handleSubmitDraft}
            />
          )}

          {activeSection === 'venues' && (
            <VenuesView
              venues={SZABIST_VENUES}
              events={state.events}
              onOpenBooking={(preset) =>
                setBookingPreset({ open: true, venueId: preset?.venueId, date: preset?.date })
              }
            />
          )}

          {activeSection === 'approvals' && (
            <ApprovalsView
              events={state.events}
              venues={SZABIST_VENUES}
              activeUser={activeUser}
              onDecision={handleApprovalDecision}
            />
          )}

          {activeSection === 'scanner' && (
            <GateScanView
              events={state.events}
              permits={state.permits}
              scanLogs={state.scanLogs}
              onVerifyToken={handleVerifyToken}
            />
          )}

          {activeSection === 'budgets' && (
            <BudgetsView
              events={state.events}
              onAddBudgetItem={handleAddBudgetItem}
              onRemoveBudgetItem={handleRemoveBudgetItem}
            />
          )}

          {activeSection === 'analytics' && <AnalyticsView events={state.events} />}

          {activeSection === 'plan' && <ProjectPlanView onNavigate={setActiveSection} />}
        </main>

        {/* Quiet Footer */}
        <footer className="px-4 lg:px-8 py-5 border-t border-line bg-white mt-auto">
          <div className="max-w-[1320px] mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-ink-subtle">
            <span>CampusEventX · Shaheed Zulfikar Ali Bhutto Institute of Science and Technology (SZABIST)</span>
            <span>Interactive prototype based on PMP Draft v0.1 · Sample data</span>
          </div>
        </footer>
      </div>

      {/* Modals & Drawers */}
      {activePermitModal && (() => {
        const permitEvent = state.events.find((e) => e.id === activePermitModal.eventId);
        if (!permitEvent) return null;
        return (
          <PermitModal
            permit={activePermitModal}
            event={permitEvent}
            venue={venueMap.get(permitEvent.venueId)}
            onClose={() => setActivePermitModal(null)}
            onRevoke={handleRevokePermit}
          />
        );
      })()}

      {bookingPreset.open && (
        <BookingModal
          venues={SZABIST_VENUES}
          events={state.events}
          activeUser={activeUser}
          initialVenueId={bookingPreset.venueId}
          initialDate={bookingPreset.date}
          onClose={() => setBookingPreset({ open: false })}
          onCreateEvent={handleCreateEvent}
        />
      )}

      <NotificationsDrawer
        open={notificationsOpen}
        notifications={state.notifications}
        onClose={() => setNotificationsOpen(false)}
        onMarkRead={(id) =>
          setState((prev) => ({
            ...prev,
            notifications: prev.notifications.map((n) =>
              n.id === id ? { ...n, read: true } : n
            ),
          }))
        }
        onMarkAllRead={() =>
          setState((prev) => ({
            ...prev,
            notifications: prev.notifications.map((n) => ({ ...n, read: true })),
          }))
        }
        onNavigate={setActiveSection}
      />

      {/* Non-blocking Toast */}
      {toast && (
        <div
          role="status"
          className="fixed bottom-5 right-5 z-50 px-4 py-2.5 bg-navy-900 text-white text-xs font-medium rounded shadow-lg max-w-sm"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
