export type IssueCategory =
  | 'Road Damage'
  | 'Garbage Collection'
  | 'Streetlights'
  | 'Water Leakage'
  | 'Drainage'
  | 'Public Safety'
  | 'Other';

export type IssueStatus =
  | 'Submitted'
  | 'Under Review'
  | 'Assigned'
  | 'In Progress'
  | 'Resolved';

export type IssuePriority = 'Low' | 'Medium' | 'High' | 'Critical';

export type UserRole = 'citizen' | 'admin';

export type DepartmentName =
  | 'Public Works & Streets'
  | 'Sanitation & Solid Waste'
  | 'Grid & Streetlighting'
  | 'Water & Utilities'
  | 'Stormwater & Drainage'
  | 'Urban Safety & Transit';

export interface StatusHistoryEntry {
  id: string;
  status: IssueStatus;
  note: string;
  actorName: string;
  actorRole: 'citizen' | 'admin' | 'system';
  timestamp: string;
}

export interface CitizenUpdate {
  id: string;
  authorName: string;
  message: string;
  timestamp: string;
}

export interface IssueReport {
  id: string;
  title: string;
  description: string;
  category: IssueCategory;
  status: IssueStatus;
  priority: IssuePriority;
  locationAddress: string;
  neighborhood: string;
  latitude: number;
  longitude: number;
  images: string[];
  reporterId: string;
  reporterName: string;
  reporterEmail?: string;
  assignedDepartment?: DepartmentName;
  adminNotes: string[];
  adminSummary?: string;
  citizenUpdates: CitizenUpdate[];
  statusHistory: StatusHistoryEntry[];
  upvotes: number;
  createdAt: string;
  updatedAt: string;
  resolvedAt?: string;
}

export interface UserProfile {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  neighborhood: string;
  phone?: string;
  department?: DepartmentName;
  joinedAt: string;
  notificationsEnabled: boolean;
  emailAlertsEnabled: boolean;
}

export interface CitizenNotification {
  id: string;
  userId: string;
  issueId?: string;
  title: string;
  message: string;
  isRead: boolean;
  createdAt: string;
}

export interface ReportDraft {
  title: string;
  description: string;
  category: IssueCategory | '';
  locationAddress: string;
  neighborhood: string;
  latitude: number | null;
  longitude: number | null;
  priority: IssuePriority;
  images: string[];
}

export interface IssueFilters {
  category: IssueCategory | 'All';
  status: IssueStatus | 'All';
  priority: IssuePriority | 'All';
  search: string;
}

export interface DashboardMetrics {
  total: number;
  pending: number;
  inProgress: number;
  resolved: number;
  avgResolutionHours: number;
  activeNeighborhoods: number;
  totalParticipation: number;
  categoryDistribution: Array<{ category: IssueCategory; count: number }>;
  weeklyTrends: Array<{ day: string; reported: number; resolved: number }>;
}
