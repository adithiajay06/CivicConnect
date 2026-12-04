import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeDashboardMetrics,
  computeNeighborhoodBreakdown,
  filterIssues,
  generateIssueId,
  issuesToCsv,
  sortIssues,
  suggestDepartmentForCategory,
  validateReportDraft,
} from './civicLogic';
import type { IssueReport } from '../types/civic';

const sampleIssues: IssueReport[] = [
  {
    id: 'CC-2026-1041',
    title: 'Deep arterial pothole near crosswalk',
    description: 'Two-foot wide asphalt collapse damaging commuter wheels.',
    category: 'Road Damage',
    status: 'In Progress',
    priority: 'High',
    locationAddress: '412 Harrow Ave & 4th St',
    neighborhood: 'Northbridge',
    latitude: 47.612,
    longitude: -122.338,
    images: [],
    reporterId: 'u-1',
    reporterName: 'Maya Lin',
    assignedDepartment: 'Public Works & Streets',
    adminNotes: [],
    citizenUpdates: [],
    statusHistory: [],
    upvotes: 18,
    createdAt: '2026-11-28T09:00:00.000Z',
    updatedAt: '2026-11-29T10:00:00.000Z',
  },
  {
    id: 'CC-2026-1042',
    title: 'Streetlight outage on pedestrian corridor',
    description: 'Lamp column 19 dark for four consecutive nights.',
    category: 'Streetlights',
    status: 'Resolved',
    priority: 'Medium',
    locationAddress: '88 Pine Terrace',
    neighborhood: 'Eastgate',
    latitude: 47.605,
    longitude: -122.322,
    images: [],
    reporterId: 'u-2',
    reporterName: 'Devon Brooks',
    assignedDepartment: 'Grid & Streetlighting',
    adminNotes: [],
    citizenUpdates: [],
    statusHistory: [],
    upvotes: 9,
    createdAt: '2026-11-24T12:00:00.000Z',
    updatedAt: '2026-11-26T12:00:00.000Z',
    resolvedAt: '2026-11-26T12:00:00.000Z',
  },
];

test('generateIssueId increments sequentially for the current year', () => {
  const nextId = generateIssueId(['CC-2026-1041', 'CC-2026-1049'], new Date('2026-12-03T10:00:00Z'));
  assert.equal(nextId, 'CC-2026-1050');
});

test('filterIssues narrows by category, status, and search text', () => {
  const byCategory = filterIssues(sampleIssues, {
    category: 'Road Damage',
    status: 'All',
    priority: 'All',
    search: '',
  });
  assert.equal(byCategory.length, 1);
  assert.equal(byCategory[0].id, 'CC-2026-1041');

  const byIdSearch = filterIssues(sampleIssues, {
    category: 'All',
    status: 'All',
    priority: 'All',
    search: '1042',
  });
  assert.equal(byIdSearch.length, 1);
  assert.equal(byIdSearch[0].neighborhood, 'Eastgate');
});

test('computeDashboardMetrics calculates counts, average resolution time, and neighborhoods', () => {
  const metrics = computeDashboardMetrics(sampleIssues);
  assert.equal(metrics.total, 2);
  assert.equal(metrics.inProgress, 1);
  assert.equal(metrics.resolved, 1);
  assert.equal(metrics.pending, 0);
  assert.equal(metrics.avgResolutionHours, 48);
  assert.equal(metrics.activeNeighborhoods, 2);
});

test('validateReportDraft catches missing required fields per step', () => {
  const step1Bad = validateReportDraft(
    {
      title: 'Bad',
      description: 'Too short',
      category: '',
      locationAddress: '',
      neighborhood: '',
      latitude: null,
      longitude: null,
      priority: 'Medium',
      images: [],
    },
    1
  );
  assert.equal(step1Bad.valid, false);
  assert.ok(step1Bad.errors.title);
  assert.ok(step1Bad.errors.category);
  assert.ok(step1Bad.errors.description);

  const step1Good = validateReportDraft(
    {
      title: 'Burst main valve at Oak & 5th',
      description: 'Pressurized water pooling across two lanes near the bus shelter.',
      category: 'Water Leakage',
      locationAddress: '',
      neighborhood: '',
      latitude: null,
      longitude: null,
      priority: 'High',
      images: [],
    },
    1
  );
  assert.equal(step1Good.valid, true);
});

test('suggestDepartmentForCategory maps infrastructure domains accurately', () => {
  assert.equal(suggestDepartmentForCategory('Water Leakage'), 'Water & Utilities');
  assert.equal(suggestDepartmentForCategory('Drainage'), 'Stormwater & Drainage');
});

test('sortIssues orders by upvotes, priority, and newest', () => {
  const byUpvotes = sortIssues(sampleIssues, 'upvotes');
  assert.equal(byUpvotes[0].id, 'CC-2026-1041');

  const byPriority = sortIssues(sampleIssues, 'priority');
  assert.equal(byPriority[0].priority, 'High');

  const byNewest = sortIssues(sampleIssues, 'newest');
  assert.equal(byNewest[0].id, 'CC-2026-1041');
});

test('computeNeighborhoodBreakdown and issuesToCsv format ledger cleanly', () => {
  const breakdown = computeNeighborhoodBreakdown(sampleIssues);
  assert.equal(breakdown.length, 2);

  const csv = issuesToCsv(sampleIssues);
  assert.ok(csv.startsWith('ID,Title,Category,Status,Priority'));
  assert.ok(csv.includes('CC-2026-1041'));
  assert.ok(csv.includes('CC-2026-1042'));
});
