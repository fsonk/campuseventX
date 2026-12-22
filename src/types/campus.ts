export type NavSection =
  | 'events'
  | 'venues'
  | 'approvals'
  | 'scanner'
  | 'budgets'
  | 'analytics'
  | 'plan';

export type UserRole = 'student' | 'organizer' | 'official' | 'security';

export interface SsoUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  roleLabel: string;
  department: string;
  studentOrStaffId: string;
  program?: string;
}

export type EventCategory =
  | 'Computing & Tech'
  | 'Career & Industry'
  | 'Media & Arts'
  | 'Debate & Policy'
  | 'Business & Startups'
  | 'Science & Robotics'
  | 'Sports & Wellness'
  | 'Academic Seminar'
  | 'Campus Life';

export type EventStatus =
  | 'Draft'
  | 'Pending Dept'
  | 'Pending Venue'
  | 'Pending Admin'
  | 'Approved'
  | 'Rejected'
  | 'Revision Requested'
  | 'Completed';

export interface Venue {
  id: string;
  campus: '90 Campus' | '100 Campus' | '99 Campus' | '154 Campus';
  name: string;
  code: string;
  capacity: number;
  type: 'Auditorium' | 'Hall' | 'Lab' | 'Studio' | 'Outdoor' | 'Boardroom' | 'Sports';
  features: string[];
  floor: string;
}

export interface AgendaItem {
  time: string;
  title: string;
  speaker?: string;
}

export interface ApprovalRecord {
  id: string;
  stage: 'Submitted' | 'Department Review' | 'Venue & Ops Check' | 'Admin Final Sign-off' | 'Revision Requested' | 'Rejected';
  actor: string;
  actorRole: string;
  timestamp: string;
  note: string;
}

export interface BudgetLineItem {
  id: string;
  category: 'Printing & Signage' | 'Stage & Seating' | 'Guest Honorarium' | 'Certificates & Kits' | 'Logistics & Hospitality' | 'Equipment Consumables';
  description: string;
  allocated: number;
  actual: number;
  status: 'Planned' | 'Committed' | 'Paid';
}

export interface CampusEvent {
  id: string;
  code: string;
  title: string;
  summary: string;
  description: string;
  category: EventCategory;
  society: string;
  department: string;
  organizerName: string;
  organizerEmail: string;
  venueId: string;
  date: string; // YYYY-MM-DD
  startTime: string; // HH:MM (24h)
  endTime: string; // HH:MM (24h)
  capacity: number;
  registeredCount: number;
  checkedInCount: number;
  status: EventStatus;
  featured?: boolean;
  entryPolicy: 'Open to SZABIST Students' | 'Registered Students & Alumni' | 'Department Invite Only' | 'Inter-University (ID Required)';
  budgetAllocated: number;
  budgetActual: number;
  budgetItems: BudgetLineItem[];
  agenda: AgendaItem[];
  approvalHistory: ApprovalRecord[];
  createdAt: string;
  ratingAvg?: number;
  feedbackCount?: number;
}

export interface QrPermit {
  id: string;
  token: string;
  eventId: string;
  holderName: string;
  holderId: string;
  holderEmail: string;
  holderDepartment: string;
  issuedAt: string;
  status: 'Valid' | 'Checked In' | 'Revoked';
  checkedInAt?: string;
  checkedInGate?: string;
}

export interface ScanLogEntry {
  id: string;
  token: string;
  eventId: string;
  eventTitle: string;
  holderName: string;
  holderId: string;
  gate: string;
  timestamp: string;
  result: 'Granted' | 'Duplicate' | 'Wrong Event' | 'Revoked' | 'Not Found';
  reason: string;
  officer: string;
}

export interface AppNotification {
  id: string;
  title: string;
  message: string;
  timestamp: string;
  read: boolean;
  type: 'permit' | 'approval' | 'venue' | 'budget' | 'reminder';
  targetSection?: NavSection;
}

export interface CampusEventXState {
  activeUserId: string;
  events: CampusEvent[];
  permits: QrPermit[];
  scanLogs: ScanLogEntry[];
  notifications: AppNotification[];
}
