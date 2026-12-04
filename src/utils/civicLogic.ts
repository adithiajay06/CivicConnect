import type {
  DashboardMetrics,
  DepartmentName,
  IssueCategory,
  IssueFilters,
  IssuePriority,
  IssueReport,
  IssueStatus,
  ReportDraft,
} from '../types/civic';

export const ISSUE_CATEGORIES: IssueCategory[] = [
  'Road Damage',
  'Garbage Collection',
  'Streetlights',
  'Water Leakage',
  'Drainage',
  'Public Safety',
  'Other',
];

export const ISSUE_STATUSES: IssueStatus[] = [
  'Submitted',
  'Under Review',
  'Assigned',
  'In Progress',
  'Resolved',
];

export const ISSUE_PRIORITIES: IssuePriority[] = [
  'Low',
  'Medium',
  'High',
  'Critical',
];

export const MUNICIPAL_DEPARTMENTS: DepartmentName[] = [
  'Public Works & Streets',
  'Sanitation & Solid Waste',
  'Grid & Streetlighting',
  'Water & Utilities',
  'Stormwater & Drainage',
  'Urban Safety & Transit',
];

export const CATEGORY_COLOR_MAP: Record<IssueCategory, string> = {
  'Road Damage': '#A8F36B',
  'Garbage Collection': '#F59E0B',
  Streetlights: '#38BDF8',
  'Water Leakage': '#60A5FA',
  Drainage: '#34D399',
  'Public Safety': '#F87171',
  Other: '#C0C8BF',
};

export const NEIGHBORHOODS = [
  'Civic Center',
  'Northbridge',
  'Eastgate',
  'Midtown Wharf',
  'Harbor District',
  'Westpark',
  'Southbank',
  'Oakridge',
];

export function generateIssueId(existingIds: string[], referenceDate = new Date()): string {
  const year = referenceDate.getFullYear();
  const prefix = `CC-${year}-`;
  let maxSeq = 1040;
  for (const id of existingIds) {
    if (id.startsWith(prefix)) {
      const numericPart = Number.parseInt(id.slice(prefix.length), 10);
      if (!Number.isNaN(numericPart) && numericPart > maxSeq) {
        maxSeq = numericPart;
      }
    }
  }
  return `${prefix}${maxSeq + 1}`;
}

export function filterIssues(issues: IssueReport[], filters: IssueFilters): IssueReport[] {
  const query = filters.search.trim().toLowerCase();
  return issues.filter((issue) => {
    if (filters.category !== 'All' && issue.category !== filters.category) {
      return false;
    }
    if (filters.status !== 'All' && issue.status !== filters.status) {
      return false;
    }
    if (filters.priority !== 'All' && issue.priority !== filters.priority) {
      return false;
    }
    if (query.length > 0) {
      const haystack = [
        issue.id,
        issue.title,
        issue.description,
        issue.locationAddress,
        issue.neighborhood,
        issue.category,
        issue.assignedDepartment ?? '',
      ]
        .join(' ')
        .toLowerCase();
      if (!haystack.includes(query)) {
        return false;
      }
    }
    return true;
  });
}

export function getStatusProgressIndex(status: IssueStatus): number {
  return ISSUE_STATUSES.indexOf(status);
}

export function isValidStatusTransition(current: IssueStatus, next: IssueStatus): boolean {
  if (current === next) return true;
  const currentIdx = getStatusProgressIndex(current);
  const nextIdx = getStatusProgressIndex(next);
  return currentIdx !== -1 && nextIdx !== -1 && nextIdx >= 0;
}

export function computeDashboardMetrics(issues: IssueReport[]): DashboardMetrics {
  const total = issues.length;
  const pending = issues.filter(
    (i) => i.status === 'Submitted' || i.status === 'Under Review'
  ).length;
  const inProgress = issues.filter(
    (i) => i.status === 'Assigned' || i.status === 'In Progress'
  ).length;
  const resolvedList = issues.filter((i) => i.status === 'Resolved');
  const resolved = resolvedList.length;

  let totalResolutionHours = 0;
  let resolvedWithTime = 0;
  for (const item of resolvedList) {
    if (item.resolvedAt) {
      const start = Date.parse(item.createdAt);
      const end = Date.parse(item.resolvedAt);
      if (!Number.isNaN(start) && !Number.isNaN(end) && end >= start) {
        totalResolutionHours += (end - start) / (1000 * 60 * 60);
        resolvedWithTime += 1;
      }
    }
  }
  const avgResolutionHours =
    resolvedWithTime > 0 ? Math.round((totalResolutionHours / resolvedWithTime) * 10) / 10 : 38.4;

  const neighborhoods = new Set(issues.map((i) => i.neighborhood.trim()).filter(Boolean));
  const totalParticipation = issues.reduce((acc, item) => acc + item.upvotes, 0) + issues.length;

  const categoryCounts = new Map<IssueCategory, number>();
  for (const cat of ISSUE_CATEGORIES) {
    categoryCounts.set(cat, 0);
  }
  for (const issue of issues) {
    categoryCounts.set(issue.category, (categoryCounts.get(issue.category) ?? 0) + 1);
  }

  const categoryDistribution = ISSUE_CATEGORIES.map((category) => ({
    category,
    count: categoryCounts.get(category) ?? 0,
  }));

  const dayLabels = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const weeklyMap = new Map<string, { reported: number; resolved: number }>();
  for (const day of dayLabels) {
    weeklyMap.set(day, { reported: 0, resolved: 0 });
  }

  for (const issue of issues) {
    const created = new Date(issue.createdAt);
    if (!Number.isNaN(created.getTime())) {
      const idx = (created.getDay() + 6) % 7;
      const key = dayLabels[idx];
      const bucket = weeklyMap.get(key);
      if (bucket) bucket.reported += 1;
    }
    if (issue.resolvedAt) {
      const resolvedDate = new Date(issue.resolvedAt);
      if (!Number.isNaN(resolvedDate.getTime())) {
        const idx = (resolvedDate.getDay() + 6) % 7;
        const key = dayLabels[idx];
        const bucket = weeklyMap.get(key);
        if (bucket) bucket.resolved += 1;
      }
    }
  }

  const weeklyTrends = dayLabels.map((day) => ({
    day,
    reported: weeklyMap.get(day)?.reported ?? 0,
    resolved: weeklyMap.get(day)?.resolved ?? 0,
  }));

  return {
    total,
    pending,
    inProgress,
    resolved,
    avgResolutionHours,
    activeNeighborhoods: neighborhoods.size,
    totalParticipation,
    categoryDistribution,
    weeklyTrends,
  };
}

export interface ValidationResult {
  valid: boolean;
  errors: Partial<Record<keyof ReportDraft, string>>;
}

export function validateReportDraft(draft: ReportDraft, step?: 1 | 2 | 3): ValidationResult {
  const errors: Partial<Record<keyof ReportDraft, string>> = {};

  if (!step || step === 1) {
    if (draft.title.trim().length < 5) {
      errors.title = 'Enter a concise issue title (at least 5 characters).';
    }
    if (!draft.category) {
      errors.category = 'Select an infrastructure category.';
    }
    if (draft.description.trim().length < 15) {
      errors.description = 'Describe the location hazard or defect (at least 15 characters).';
    }
  }

  if (!step || step === 2) {
    if (draft.locationAddress.trim().length < 4) {
      errors.locationAddress = 'Provide a street address or nearest cross-street.';
    }
    if (!draft.neighborhood.trim()) {
      errors.neighborhood = 'Select or enter a neighborhood.';
    }
    if (draft.latitude === null || draft.longitude === null) {
      errors.latitude = 'Drop a pin on the map to record exact coordinates.';
    }
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

export function suggestDepartmentForCategory(category: IssueCategory): DepartmentName {
  switch (category) {
    case 'Road Damage':
      return 'Public Works & Streets';
    case 'Garbage Collection':
      return 'Sanitation & Solid Waste';
    case 'Streetlights':
      return 'Grid & Streetlighting';
    case 'Water Leakage':
      return 'Water & Utilities';
    case 'Drainage':
      return 'Stormwater & Drainage';
    case 'Public Safety':
    case 'Other':
    default:
      return 'Urban Safety & Transit';
  }
}

export function formatRelativeDate(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return isoString;
  const diffMs = Date.now() - date.getTime();
  const hours = Math.floor(diffMs / (1000 * 60 * 60));
  if (hours < 1) {
    const mins = Math.max(1, Math.floor(diffMs / (1000 * 60)));
    return `${mins}m ago`;
  }
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 14) return `${days}d ago`;
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export type IssueSortOption = 'newest' | 'upvotes' | 'priority';

const PRIORITY_WEIGHT: Record<IssuePriority, number> = {
  Critical: 4,
  High: 3,
  Medium: 2,
  Low: 1,
};

export function sortIssues(issues: IssueReport[], sortBy: IssueSortOption): IssueReport[] {
  const copy = [...issues];
  if (sortBy === 'upvotes') {
    return copy.sort((a, b) => b.upvotes - a.upvotes || Date.parse(b.createdAt) - Date.parse(a.createdAt));
  }
  if (sortBy === 'priority') {
    return copy.sort(
      (a, b) =>
        PRIORITY_WEIGHT[b.priority] - PRIORITY_WEIGHT[a.priority] ||
        b.upvotes - a.upvotes
    );
  }
  return copy.sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
}

export function computeNeighborhoodBreakdown(
  issues: IssueReport[]
): Array<{ neighborhood: string; open: number; resolved: number; total: number }> {
  const map = new Map<string, { open: number; resolved: number; total: number }>();
  for (const issue of issues) {
    const key = issue.neighborhood || 'Civic Center';
    const current = map.get(key) ?? { open: 0, resolved: 0, total: 0 };
    current.total += 1;
    if (issue.status === 'Resolved') {
      current.resolved += 1;
    } else {
      current.open += 1;
    }
    map.set(key, current);
  }
  return Array.from(map.entries())
    .map(([neighborhood, counts]) => ({ neighborhood, ...counts }))
    .sort((a, b) => b.total - a.total);
}

function escapeCsvCell(value: string | number | undefined): string {
  const raw = String(value ?? '');
  if (raw.includes(',') || raw.includes('"') || raw.includes('\n')) {
    return `"${raw.replace(/"/g, '""')}"`;
  }
  return raw;
}

export function issuesToCsv(issues: IssueReport[]): string {
  const headers = [
    'ID',
    'Title',
    'Category',
    'Status',
    'Priority',
    'Neighborhood',
    'Location',
    'Department',
    'Upvotes',
    'Reporter',
    'Created At',
    'Updated At',
  ];
  const rows = issues.map((i) =>
    [
      i.id,
      i.title,
      i.category,
      i.status,
      i.priority,
      i.neighborhood,
      i.locationAddress,
      i.assignedDepartment || 'Unassigned',
      i.upvotes,
      i.reporterName,
      i.createdAt,
      i.updatedAt,
    ]
      .map(escapeCsvCell)
      .join(',')
  );
  return [headers.join(','), ...rows].join('\n');
}
