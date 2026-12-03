import React, { useEffect, useMemo, useState } from 'react';
import {
  BarChart3,
  CheckSquare,
  LayoutDashboard,
  Layers,
  LogOut,
  Map as MapIcon,
  Search,
  Settings,
  Sparkles,
  Trash2,
  Users,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useAuth } from '../context/AuthContext';
import { useCivic } from '../context/CivicContext';
import {
  ISSUE_CATEGORIES,
  ISSUE_PRIORITIES,
  ISSUE_STATUSES,
  MUNICIPAL_DEPARTMENTS,
  computeDashboardMetrics,
  filterIssues,
  formatRelativeDate,
} from '../utils/civicLogic';
import type {
  DepartmentName,
  IssueCategory,
  IssuePriority,
  IssueReport,
  IssueStatus,
  UserProfile,
} from '../types/civic';
import { AnimatedCounter } from '../components/AnimatedCounter';
import { LeafletMap } from '../components/LeafletMap';
import { MagneticButton } from '../components/MagneticButton';
import { PriorityLabel, StatusLabel } from '../components/StatusBadge';

type AdminTab =
  | 'dashboard'
  | 'all-issues'
  | 'map-overview'
  | 'manage-reports'
  | 'analytics'
  | 'users'
  | 'settings';

export function AdminDashboard() {
  const { user, token, demoLogin, logout } = useAuth();
  const { issues, navigate, updateIssueAdmin, deleteIssue } = useCivic();

  const [tab, setTab] = useState<AdminTab>('dashboard');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<IssueStatus | 'All'>('All');
  const [categoryFilter, setCategoryFilter] = useState<IssueCategory | 'All'>('All');

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [editStatus, setEditStatus] = useState<IssueStatus>('Under Review');
  const [editDept, setEditDept] = useState<DepartmentName>('Public Works & Streets');
  const [editPriority, setEditPriority] = useState<IssuePriority>('Medium');
  const [adminNote, setAdminNote] = useState('');
  const [saving, setSaving] = useState(false);
  const [aiSummarizing, setAiSummarizing] = useState(false);
  const [actionMessage, setActionMessage] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [directoryUsers, setDirectoryUsers] = useState<Array<UserProfile & { reportCount: number }>>([]);
  const [slaHoursTarget, setSlaHoursTarget] = useState(48);

  const metrics = useMemo(() => computeDashboardMetrics(issues), [issues]);

  const filteredIssues = useMemo(
    () =>
      filterIssues(issues, {
        category: categoryFilter,
        status: statusFilter,
        priority: 'All',
        search,
      }),
    [issues, categoryFilter, statusFilter, search]
  );

  const selectedIssue: IssueReport | null = useMemo(() => {
    const id = selectedId || issues[0]?.id;
    return issues.find((i) => i.id === id) ?? null;
  }, [issues, selectedId]);

  useEffect(() => {
    if (selectedIssue) {
      setEditStatus(selectedIssue.status);
      setEditDept(selectedIssue.assignedDepartment || 'Public Works & Streets');
      setEditPriority(selectedIssue.priority);
    }
  }, [selectedIssue?.id]);

  useEffect(() => {
    if (tab === 'users' && token && user?.role === 'admin') {
      fetch('/api/users', { headers: { Authorization: `Bearer ${token}` } })
        .then((r) => r.json())
        .then((data: { users?: Array<UserProfile & { reportCount: number }> }) => {
          if (data.users) setDirectoryUsers(data.users);
        })
        .catch(() => {});
    }
  }, [tab, token, user]);

  if (!user || user.role !== 'admin') {
    return (
      <main className="min-h-[calc(100vh-4rem)] bg-[#101310] flex items-center justify-center px-4">
        <div className="max-w-md w-full bg-[#191E19] border border-white/[0.09] rounded-lg p-8 space-y-5 text-center">
          <p className="font-mono text-xs text-[#A8F36B]">Restricted Operations Interface</p>
          <h1 className="font-display text-2xl font-bold text-[#F1F3ED]">
            Administrator Access Required
          </h1>
          <p className="text-sm text-[#929B91]">
            Municipal dispatchers and administrators can manage ticket statuses, department
            routing, and city-wide analytics.
          </p>
          <div className="flex flex-col gap-3">
            <MagneticButton variant="primary" onClick={() => demoLogin('admin')}>
              <span>Launch Demo Admin Command Center</span>
            </MagneticButton>
            <MagneticButton variant="secondary" onClick={() => navigate('/login')}>
              <span>Sign In with Admin Credentials</span>
            </MagneticButton>
          </div>
        </div>
      </main>
    );
  }

  const handleSaveManage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedIssue) return;
    setSaving(true);
    setActionMessage(null);
    try {
      await updateIssueAdmin(selectedIssue.id, {
        status: editStatus,
        assignedDepartment: editDept,
        priority: editPriority,
        adminNote: adminNote.trim() || undefined,
      });
      setAdminNote('');
      setActionMessage(`Updated ${selectedIssue.id} to ${editStatus}.`);
    } catch (err) {
      setActionMessage(err instanceof Error ? err.message : 'Update failed.');
    } finally {
      setSaving(false);
    }
  };

  const handleGenerateAiSummary = async () => {
    if (!selectedIssue || !token) return;
    setAiSummarizing(true);
    setActionMessage(null);
    try {
      const res = await fetch('/api/ai/admin-summary', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ issueId: selectedIssue.id }),
      });
      const data = (await res.json()) as { summary?: string; issue?: IssueReport; error?: string };
      if (!res.ok || !data.summary) {
        throw new Error(data.error || 'Summary unavailable.');
      }
      await updateIssueAdmin(selectedIssue.id, { adminSummary: data.summary });
      setActionMessage('AI operational summary saved.');
    } catch (err) {
      setActionMessage(err instanceof Error ? err.message : 'Could not generate AI summary.');
    } finally {
      setAiSummarizing(false);
    }
  };

  const handleDeleteConfirm = async () => {
    if (!confirmDeleteId) return;
    try {
      await deleteIssue(confirmDeleteId);
      setConfirmDeleteId(null);
      setSelectedId(null);
      setActionMessage('Report removed from ledger.');
    } catch (err) {
      setActionMessage(err instanceof Error ? err.message : 'Delete failed.');
    }
  };

  const sidebarItems: Array<{ id: AdminTab; label: string; Icon: typeof LayoutDashboard }> = [
    { id: 'dashboard', label: 'Dashboard', Icon: LayoutDashboard },
    { id: 'all-issues', label: 'All Issues', Icon: Layers },
    { id: 'map-overview', label: 'Map Overview', Icon: MapIcon },
    { id: 'manage-reports', label: 'Manage Reports', Icon: CheckSquare },
    { id: 'analytics', label: 'Analytics', Icon: BarChart3 },
    { id: 'users', label: 'Users', Icon: Users },
    { id: 'settings', label: 'Settings', Icon: Settings },
  ];

  const priorityIssues = issues
    .filter((i) => i.status !== 'Resolved' && (i.priority === 'Critical' || i.priority === 'High'))
    .slice(0, 5);

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-[#101310] text-[#F1F3ED] flex flex-col lg:flex-row">
      {/* Admin Command Center Sidebar */}
      <aside className="lg:w-[260px] shrink-0 border-b lg:border-b-0 lg:border-r border-white/[0.09] bg-[#191E19] flex flex-col justify-between p-4">
        <div className="space-y-4">
          <div className="px-2 pt-1 pb-3 border-b border-white/[0.08] flex items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="font-mono text-[11px] text-[#A8F36B]">Operations Command</p>
              <p className="font-display font-semibold text-sm text-[#F1F3ED] truncate mt-0.5">
                {user.name}
              </p>
              <p className="font-mono text-[11px] text-[#929B91] truncate">
                {user.department || 'Municipal Operations'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                logout();
                navigate('/');
              }}
              aria-label="Sign Out"
              className="lg:hidden p-2 rounded-md border border-white/10 text-[#929B91] hover:text-rose-400 shrink-0"
            >
              <LogOut className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          <nav aria-label="Admin command navigation" className="flex lg:flex-col gap-1 overflow-x-auto pb-1 lg:pb-0">
            {sidebarItems.map(({ id, label, Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => setTab(id)}
                className={`flex items-center gap-2.5 px-3 py-2.5 rounded-md text-xs font-medium whitespace-nowrap transition-colors ${
                  tab === id
                    ? 'bg-[#202820] text-[#A8F36B] border border-[#A8F36B]/30'
                    : 'text-[#929B91] hover:text-[#F1F3ED] hover:bg-white/[0.04]'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{label}</span>
              </button>
            ))}
          </nav>
        </div>

        <button
          type="button"
          onClick={() => {
            logout();
            navigate('/');
          }}
          className="hidden lg:inline-flex items-center gap-2 px-3 py-2.5 rounded-md text-xs text-[#929B91] hover:text-rose-400"
        >
          <LogOut className="w-4 h-4" aria-hidden="true" />
          <span>Sign Out</span>
        </button>
      </aside>

      {/* Main Viewport */}
      <main className="flex-1 p-5 sm:p-8 max-w-[1320px] space-y-8 overflow-x-hidden">
        {tab === 'dashboard' && (
          <>
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-white/[0.09] pb-5">
              <div>
                <p className="font-mono text-xs text-[#A8F36B] mb-1">Municipal Command Center</p>
                <h1 className="font-display text-2xl sm:text-3xl font-bold">
                  City Infrastructure Operations
                </h1>
              </div>
              <MagneticButton variant="primary" onClick={() => setTab('manage-reports')}>
                <span>Triage & Manage Queue</span>
              </MagneticButton>
            </div>

            {/* 5 KPI Cards */}
            <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
              <div className="bg-[#191E19] border border-white/[0.09] rounded-lg p-4">
                <p className="font-mono text-[11px] text-[#929B91]">Total Reported</p>
                <p className="mt-1.5 font-display text-2xl font-bold">
                  <AnimatedCounter value={metrics.total} />
                </p>
              </div>
              <div className="bg-[#191E19] border border-white/[0.09] rounded-lg p-4">
                <p className="font-mono text-[11px] text-[#929B91]">Pending Review</p>
                <p className="mt-1.5 font-display text-2xl font-bold text-amber-400">
                  <AnimatedCounter value={metrics.pending} />
                </p>
              </div>
              <div className="bg-[#191E19] border border-white/[0.09] rounded-lg p-4">
                <p className="font-mono text-[11px] text-[#929B91]">In Progress</p>
                <p className="mt-1.5 font-display text-2xl font-bold text-[#A8F36B]">
                  <AnimatedCounter value={metrics.inProgress} />
                </p>
              </div>
              <div className="bg-[#191E19] border border-white/[0.09] rounded-lg p-4">
                <p className="font-mono text-[11px] text-[#929B91]">Resolved</p>
                <p className="mt-1.5 font-display text-2xl font-bold text-emerald-400">
                  <AnimatedCounter value={metrics.resolved} />
                </p>
              </div>
              <div className="col-span-2 lg:col-span-1 bg-[#191E19] border border-white/[0.09] rounded-lg p-4">
                <p className="font-mono text-[11px] text-[#929B91]">Avg Resolution Time</p>
                <p className="mt-1.5 font-display text-2xl font-bold">
                  <AnimatedCounter value={metrics.avgResolutionHours} decimals={1} suffix="h" />
                </p>
              </div>
            </div>

            {/* Recharts Analytics Row */}
            <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
              <div className="xl:col-span-6 bg-[#191E19] border border-white/[0.09] rounded-lg p-5">
                <h2 className="font-display text-base font-semibold mb-4">
                  Issue Category Distribution
                </h2>
                <div className="h-[260px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={metrics.categoryDistribution} margin={{ left: -16, right: 10 }}>
                      <CartesianGrid stroke="rgba(255,255,255,0.06)" vertical={false} />
                      <XAxis
                        dataKey="category"
                        interval={0}
                        tickFormatter={(val: string) =>
                          val
                            .replace(' Collection', '')
                            .replace(' Leakage', '')
                            .replace(' Damage', '')
                        }
                        tick={{ fill: '#929B91', fontSize: 10 }}
                        axisLine={{ stroke: 'rgba(255,255,255,0.1)' }}
                        tickLine={false}
                      />
                      <YAxis
                        allowDecimals={false}
                        tick={{ fill: '#929B91', fontSize: 11 }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: '#101310',
                          borderColor: 'rgba(255,255,255,0.15)',
                          color: '#F1F3ED',
                          fontSize: '12px',
                        }}
                      />
                      <Bar dataKey="count" fill="#A8F36B" radius={[3, 3, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="xl:col-span-6 bg-[#191E19] border border-white/[0.09] rounded-lg p-5">
                <h2 className="font-display text-base font-semibold mb-4">
                  Weekly Report & Resolution Trends
                </h2>
                <div className="h-[260px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={metrics.weeklyTrends} margin={{ left: -16, right: 10 }}>
                      <CartesianGrid stroke="rgba(255,255,255,0.06)" vertical={false} />
                      <XAxis
                        dataKey="day"
                        tick={{ fill: '#929B91', fontSize: 11 }}
                        axisLine={{ stroke: 'rgba(255,255,255,0.1)' }}
                        tickLine={false}
                      />
                      <YAxis
                        allowDecimals={false}
                        tick={{ fill: '#929B91', fontSize: 11 }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: '#101310',
                          borderColor: 'rgba(255,255,255,0.15)',
                          color: '#F1F3ED',
                          fontSize: '12px',
                        }}
                      />
                      <Area
                        type="monotone"
                        dataKey="reported"
                        stroke="#F1F3ED"
                        fill="rgba(241,243,237,0.12)"
                        strokeWidth={2}
                      />
                      <Area
                        type="monotone"
                        dataKey="resolved"
                        stroke="#A8F36B"
                        fill="rgba(168,243,107,0.2)"
                        strokeWidth={2}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>

            {/* Recent Submissions & Priority Queue */}
            <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
              <div className="xl:col-span-7 bg-[#191E19] border border-white/[0.09] rounded-lg overflow-hidden">
                <div className="px-5 py-4 border-b border-white/[0.08] flex items-center justify-between">
                  <h2 className="font-display text-base font-semibold">Recent Submissions</h2>
                  <button
                    type="button"
                    onClick={() => setTab('all-issues')}
                    className="font-mono text-xs text-[#A8F36B] hover:underline"
                  >
                    All Issues
                  </button>
                </div>
                <div className="divide-y divide-white/[0.06]">
                  {issues.slice(0, 5).map((issue) => (
                    <div
                      key={issue.id}
                      className="px-5 py-3.5 flex items-center justify-between gap-4 hover:bg-white/[0.02]"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-mono text-[#A8F36B]">
                          {issue.id} · {issue.category}
                        </p>
                        <p className="text-sm font-medium text-[#F1F3ED] truncate">{issue.title}</p>
                        <p className="text-xs text-[#929B91] truncate">
                          {issue.locationAddress} · Reporter: {issue.reporterName}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedId(issue.id);
                          setTab('manage-reports');
                        }}
                        className="px-3 py-1.5 rounded bg-[#202820] border border-white/10 text-xs hover:border-[#A8F36B] shrink-0"
                      >
                        Manage
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              <div className="xl:col-span-5 bg-[#191E19] border border-white/[0.09] rounded-lg p-5 space-y-3">
                <h2 className="font-display text-base font-semibold">Priority Issue Queue</h2>
                <div className="space-y-2.5">
                  {priorityIssues.map((issue) => (
                    <button
                      key={issue.id}
                      type="button"
                      onClick={() => {
                        setSelectedId(issue.id);
                        setTab('manage-reports');
                      }}
                      className="w-full text-left p-3.5 rounded-md bg-[#101310] border border-white/[0.08] hover:border-[#A8F36B]/50 transition-colors"
                    >
                      <div className="flex items-center justify-between text-xs font-mono">
                        <span className="text-[#A8F36B]">{issue.id}</span>
                        <PriorityLabel priority={issue.priority} />
                      </div>
                      <p className="text-sm font-medium text-[#F1F3ED] mt-1 truncate">
                        {issue.title}
                      </p>
                      <div className="flex items-center justify-between mt-2 text-xs text-[#929B91]">
                        <span>{issue.neighborhood}</span>
                        <StatusLabel status={issue.status} />
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </>
        )}

        {(tab === 'all-issues' || tab === 'manage-reports') && (
          <div className="space-y-6">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-white/[0.09] pb-4">
              <div>
                <p className="font-mono text-xs text-[#A8F36B]">Dispatch & Triage Ledger</p>
                <h1 className="font-display text-2xl font-bold">
                  {tab === 'manage-reports' ? 'Manage & Assign Reports' : 'All Civic Issues'}
                </h1>
              </div>

              <div className="flex flex-wrap gap-2">
                <div className="relative">
                  <Search
                    className="w-3.5 h-3.5 text-[#929B91] absolute left-3 top-1/2 -translate-y-1/2"
                    aria-hidden="true"
                  />
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search ID, location..."
                    aria-label="Search reports"
                    className="bg-[#191E19] border border-white/[0.12] rounded-md pl-8 pr-3 py-2 text-xs text-[#F1F3ED]"
                  />
                </div>
                <select
                  aria-label="Filter by category"
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value as IssueCategory | 'All')}
                  className="bg-[#191E19] border border-white/[0.12] rounded-md px-3 py-2 text-xs text-[#F1F3ED]"
                >
                  <option value="All">All Categories</option>
                  {ISSUE_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
                <select
                  aria-label="Filter by status"
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value as IssueStatus | 'All')}
                  className="bg-[#191E19] border border-white/[0.12] rounded-md px-3 py-2 text-xs text-[#F1F3ED]"
                >
                  <option value="All">All Statuses</option>
                  {ISSUE_STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
              {/* Left Table */}
              <div
                className={`${
                  tab === 'manage-reports' ? 'xl:col-span-7' : 'xl:col-span-12'
                } bg-[#191E19] border border-white/[0.09] rounded-lg overflow-x-auto`}
              >
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-white/[0.08] font-mono text-[#929B91]">
                    <tr>
                      <th className="py-3 px-4">ID</th>
                      <th className="py-3 px-4">Issue</th>
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 px-4">Department</th>
                      <th className="py-3 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.06]">
                    {filteredIssues.map((issue) => {
                      const active = selectedIssue?.id === issue.id;
                      return (
                        <tr
                          key={issue.id}
                          className={`transition-colors ${
                            active ? 'bg-[#202820]' : 'hover:bg-white/[0.03]'
                          }`}
                        >
                          <td className="py-3 px-4 font-mono text-[#A8F36B] whitespace-nowrap">
                            {issue.id}
                          </td>
                          <td className="py-3 px-4 max-w-[240px]">
                            <p className="text-[#F1F3ED] font-medium truncate">{issue.title}</p>
                            <p className="text-[11px] text-[#929B91] truncate">
                              {issue.locationAddress} · {issue.reporterName}
                            </p>
                          </td>
                          <td className="py-3 px-4">
                            <StatusLabel status={issue.status} />
                          </td>
                          <td className="py-3 px-4 text-[#929B91] truncate max-w-[160px]">
                            {issue.assignedDepartment || 'Unassigned'}
                          </td>
                          <td className="py-3 px-4 text-right whitespace-nowrap space-x-3">
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedId(issue.id);
                                setTab('manage-reports');
                              }}
                              className="font-mono text-[#A8F36B] hover:underline"
                            >
                              Manage
                            </button>
                            <button
                              type="button"
                              onClick={() => navigate(`/issues/${issue.id}`)}
                              className="font-mono text-[#929B91] hover:text-[#F1F3ED]"
                            >
                              View
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Right Management Inspector */}
              {tab === 'manage-reports' && selectedIssue && (
                <div className="xl:col-span-5 bg-[#191E19] border border-white/[0.09] rounded-lg p-5 space-y-5">
                  <div className="flex items-start justify-between gap-3 border-b border-white/[0.08] pb-4">
                    <div>
                      <p className="font-mono text-xs text-[#A8F36B]">{selectedIssue.id}</p>
                      <h2 className="font-display text-lg font-semibold text-[#F1F3ED] mt-0.5">
                        {selectedIssue.title}
                      </h2>
                      <p className="text-xs text-[#929B91] mt-1">
                        Citizen: {selectedIssue.reporterName} ({selectedIssue.reporterEmail || 'Verified'})
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(selectedIssue.id)}
                      aria-label={`Delete report ${selectedIssue.id}`}
                      className="p-2 rounded bg-[#101310] border border-white/10 text-[#929B91] hover:text-rose-400 hover:border-rose-400/50"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  {selectedIssue.images[0] && (
                    <div className="aspect-[16/9] rounded-md overflow-hidden border border-white/[0.08]">
                      <img
                        src={selectedIssue.images[0]}
                        alt={selectedIssue.title}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    </div>
                  )}

                  {/* AI Executive Summary Box */}
                  <div className="p-3.5 rounded-md bg-[#101310] border border-white/[0.08] space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[11px] text-[#A8F36B]">
                        AI Dispatch Brief
                      </span>
                      <button
                        type="button"
                        onClick={handleGenerateAiSummary}
                        disabled={aiSummarizing}
                        className="inline-flex items-center gap-1 text-xs text-[#F1F3ED] hover:text-[#A8F36B]"
                      >
                        <Sparkles className="w-3.5 h-3.5 text-[#A8F36B]" aria-hidden="true" />
                        <span>{aiSummarizing ? 'Summarizing...' : 'Generate AI Summary'}</span>
                      </button>
                    </div>
                    <p className="text-xs text-[#D7DCD3] leading-relaxed">
                      {selectedIssue.adminSummary ||
                        'Generate an AI summary of the citizen report and field notes for fast dispatch review.'}
                    </p>
                  </div>

                  <form onSubmit={handleSaveManage} className="space-y-4">
                    <div>
                      <label htmlFor="admin-status" className="block font-mono text-xs text-[#929B91] mb-1">
                        Update Status
                      </label>
                      <select
                        id="admin-status"
                        value={editStatus}
                        onChange={(e) => setEditStatus(e.target.value as IssueStatus)}
                        className="w-full bg-[#101310] border border-white/[0.12] rounded-md px-3 py-2 text-sm text-[#F1F3ED]"
                      >
                        {ISSUE_STATUSES.map((s) => (
                          <option key={s} value={s}>
                            {s}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label htmlFor="admin-dept" className="block font-mono text-xs text-[#929B91] mb-1">
                          Assign Department
                        </label>
                        <select
                          id="admin-dept"
                          value={editDept}
                          onChange={(e) => setEditDept(e.target.value as DepartmentName)}
                          className="w-full bg-[#101310] border border-white/[0.12] rounded-md px-3 py-2 text-xs text-[#F1F3ED]"
                        >
                          {MUNICIPAL_DEPARTMENTS.map((d) => (
                            <option key={d} value={d}>
                              {d}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label htmlFor="admin-priority" className="block font-mono text-xs text-[#929B91] mb-1">
                          Priority
                        </label>
                        <select
                          id="admin-priority"
                          value={editPriority}
                          onChange={(e) => setEditPriority(e.target.value as IssuePriority)}
                          className="w-full bg-[#101310] border border-white/[0.12] rounded-md px-3 py-2 text-xs text-[#F1F3ED]"
                        >
                          {ISSUE_PRIORITIES.map((p) => (
                            <option key={p} value={p}>
                              {p}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div>
                      <label htmlFor="admin-note" className="block font-mono text-xs text-[#929B91] mb-1">
                        Administrative / Crew Note
                      </label>
                      <textarea
                        id="admin-note"
                        rows={2}
                        value={adminNote}
                        onChange={(e) => setAdminNote(e.target.value)}
                        placeholder="Log inspection crew ID, work order, or resolution notes..."
                        className="w-full bg-[#101310] border border-white/[0.12] rounded-md px-3 py-2 text-xs text-[#F1F3ED]"
                      />
                    </div>

                    {actionMessage && (
                      <p className="text-xs font-mono text-[#A8F36B]">{actionMessage}</p>
                    )}

                    <MagneticButton type="submit" variant="primary" disabled={saving} className="w-full">
                      <span>{saving ? 'Saving Dispatch Update...' : 'Save Dispatch Changes'}</span>
                    </MagneticButton>
                  </form>
                </div>
              )}
            </div>
          </div>
        )}

        {tab === 'map-overview' && (
          <div className="space-y-4">
            <h1 className="font-display text-2xl font-bold">City-Wide Operations Map</h1>
            <LeafletMap
              issues={issues}
              selectedIssueId={selectedIssue?.id}
              onSelectIssue={(i) => {
                setSelectedId(i.id);
                setTab('manage-reports');
              }}
              heightClass="h-[580px]"
            />
          </div>
        )}

        {tab === 'analytics' && (
          <div className="space-y-6">
            <h1 className="font-display text-2xl font-bold">Municipal Performance Analytics</h1>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="bg-[#191E19] border border-white/[0.09] rounded-lg p-6">
                <h2 className="font-display text-base font-semibold mb-4">
                  Volume by Infrastructure Category
                </h2>
                <div className="h-[300px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={metrics.categoryDistribution}>
                      <CartesianGrid stroke="rgba(255,255,255,0.06)" vertical={false} />
                      <XAxis
                        dataKey="category"
                        interval={0}
                        tickFormatter={(val: string) =>
                          val
                            .replace(' Collection', '')
                            .replace(' Leakage', '')
                            .replace(' Damage', '')
                        }
                        tick={{ fill: '#929B91', fontSize: 10 }}
                      />
                      <YAxis allowDecimals={false} tick={{ fill: '#929B91', fontSize: 11 }} />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: '#101310',
                          borderColor: 'rgba(255,255,255,0.15)',
                        }}
                      />
                      <Bar dataKey="count" fill="#A8F36B" radius={[3, 3, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
              <div className="bg-[#191E19] border border-white/[0.09] rounded-lg p-6">
                <h2 className="font-display text-base font-semibold mb-4">
                  Intake vs Resolved Throughput
                </h2>
                <div className="h-[300px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={metrics.weeklyTrends}>
                      <CartesianGrid stroke="rgba(255,255,255,0.06)" vertical={false} />
                      <XAxis dataKey="day" tick={{ fill: '#929B91', fontSize: 11 }} />
                      <YAxis allowDecimals={false} tick={{ fill: '#929B91', fontSize: 11 }} />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: '#101310',
                          borderColor: 'rgba(255,255,255,0.15)',
                        }}
                      />
                      <Area
                        type="monotone"
                        dataKey="reported"
                        stroke="#F1F3ED"
                        fill="rgba(241,243,237,0.15)"
                      />
                      <Area
                        type="monotone"
                        dataKey="resolved"
                        stroke="#A8F36B"
                        fill="rgba(168,243,107,0.25)"
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
          </div>
        )}

        {tab === 'users' && (
          <div className="space-y-4">
            <h1 className="font-display text-2xl font-bold">Registered Citizens & Staff</h1>
            <div className="bg-[#191E19] border border-white/[0.09] rounded-lg overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-white/[0.08] font-mono text-[#929B91]">
                  <tr>
                    <th className="py-3 px-4">Name</th>
                    <th className="py-3 px-4">Email</th>
                    <th className="py-3 px-4">Role</th>
                    <th className="py-3 px-4">Neighborhood</th>
                    <th className="py-3 px-4 text-right">Reports</th>
                    <th className="py-3 px-4 text-right">Joined</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.06]">
                  {directoryUsers.map((u) => (
                    <tr key={u.id} className="hover:bg-white/[0.03]">
                      <td className="py-3 px-4 font-medium text-[#F1F3ED]">{u.name}</td>
                      <td className="py-3 px-4 font-mono text-[#929B91]">{u.email}</td>
                      <td className="py-3 px-4 font-mono text-[#A8F36B]">{u.role}</td>
                      <td className="py-3 px-4 text-[#F1F3ED]">{u.neighborhood}</td>
                      <td className="py-3 px-4 text-right font-mono">{u.reportCount}</td>
                      <td className="py-3 px-4 text-right font-mono text-[#929B91]">
                        {formatRelativeDate(u.joinedAt)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {tab === 'settings' && (
          <div className="max-w-xl bg-[#191E19] border border-white/[0.09] rounded-lg p-6 space-y-5">
            <h1 className="font-display text-2xl font-bold">Operations SLA Settings</h1>
            <div>
              <label htmlFor="sla-target" className="block font-mono text-xs text-[#929B91] mb-2">
                Critical Issue Target Resolution Window (Hours)
              </label>
              <input
                id="sla-target"
                type="number"
                min={4}
                max={168}
                value={slaHoursTarget}
                onChange={(e) => setSlaHoursTarget(Number(e.target.value))}
                className="w-full bg-[#101310] border border-white/[0.12] rounded-md px-3.5 py-2.5 text-sm font-mono text-[#F1F3ED]"
              />
            </div>
            <p className="text-xs text-[#929B91]">
              Current city-wide average resolution is{' '}
              <span className="font-mono text-[#A8F36B]">{metrics.avgResolutionHours}h</span> against
              your {slaHoursTarget}h operational target.
            </p>
          </div>
        )}
      </main>

      {/* Delete Confirmation Dialog */}
      {confirmDeleteId && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-dialog-title"
          className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4"
        >
          <div className="max-w-sm w-full bg-[#191E19] border border-white/15 rounded-lg p-6 space-y-4">
            <h2 id="delete-dialog-title" className="font-display text-lg font-bold text-[#F1F3ED]">
              Remove Report {confirmDeleteId}?
            </h2>
            <p className="text-xs text-[#929B91] leading-relaxed">
              This removes the entry permanently from the municipal ledger. Use only for spam or
              invalid test submissions.
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setConfirmDeleteId(null)}
                className="px-3.5 py-2 rounded-md bg-[#202820] text-xs text-[#F1F3ED]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDeleteConfirm}
                className="px-3.5 py-2 rounded-md bg-rose-500 text-white text-xs font-semibold hover:bg-rose-600"
              >
                Delete Report
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
