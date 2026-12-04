import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  Bell,
  CheckCheck,
  CheckCircle2,
  Clock,
  FilePlus2,
  FileText,
  LayoutDashboard,
  LogOut,
  Map as MapIcon,
  MapPin,
  Search,
  Settings,
  ThumbsUp,
  User,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCivic } from '../context/CivicContext';
import {
  NEIGHBORHOODS,
  formatRelativeDate,
  getStatusProgressIndex,
} from '../utils/civicLogic';
import { AnimatedCounter } from '../components/AnimatedCounter';
import { LeafletMap } from '../components/LeafletMap';
import { PriorityLabel, StatusLabel } from '../components/StatusBadge';
import { MagneticButton } from '../components/MagneticButton';

type CitizenTab =
  | 'overview'
  | 'my-reports'
  | 'explore-map'
  | 'notifications'
  | 'profile'
  | 'settings';

type ReportFilterMode = 'all' | 'active' | 'resolved';

export function CitizenDashboard() {
  const { user, demoLogin, updateProfile, logout } = useAuth();
  const { issues, notifications, navigate, markNotificationRead, upvoteIssue } = useCivic();

  const [tab, setTab] = useState<CitizenTab>('overview');
  const [reportFilter, setReportFilter] = useState<ReportFilterMode>('all');
  const [reportSearch, setReportSearch] = useState('');
  const [unreadOnly, setUnreadOnly] = useState(false);

  const [profileName, setProfileName] = useState(user?.name || '');
  const [profileNeighborhood, setProfileNeighborhood] = useState(user?.neighborhood || 'Northbridge');
  const [profilePhone, setProfilePhone] = useState(user?.phone || '');
  const [notifEnabled, setNotifEnabled] = useState(user?.notificationsEnabled ?? true);
  const [emailEnabled, setEmailEnabled] = useState(user?.emailAlertsEnabled ?? true);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);

  useEffect(() => {
    if (user) {
      setProfileName(user.name);
      setProfileNeighborhood(user.neighborhood || 'Northbridge');
      setProfilePhone(user.phone || '');
      setNotifEnabled(user.notificationsEnabled ?? true);
      setEmailEnabled(user.emailAlertsEnabled ?? true);
    }
  }, [user]);

  const myIssues = useMemo(() => {
    if (!user) return [];
    return issues.filter((i) => i.reporterId === user.id);
  }, [issues, user]);

  const neighborhoodIssues = useMemo(() => {
    if (!user) return [];
    return issues
      .filter((i) => i.neighborhood === user.neighborhood && i.status !== 'Resolved')
      .slice(0, 4);
  }, [issues, user]);

  const filteredMyIssues = useMemo(() => {
    const q = reportSearch.trim().toLowerCase();
    return myIssues.filter((issue) => {
      if (reportFilter === 'active' && issue.status === 'Resolved') return false;
      if (reportFilter === 'resolved' && issue.status !== 'Resolved') return false;
      if (q) {
        return [issue.id, issue.title, issue.category, issue.locationAddress]
          .join(' ')
          .toLowerCase()
          .includes(q);
      }
      return true;
    });
  }, [myIssues, reportFilter, reportSearch]);

  const stats = useMemo(() => {
    const total = myIssues.length;
    const inProgress = myIssues.filter(
      (i) => i.status === 'Assigned' || i.status === 'In Progress' || i.status === 'Under Review'
    ).length;
    const resolved = myIssues.filter((i) => i.status === 'Resolved').length;
    const resolutionRate = total > 0 ? Math.round((resolved / total) * 100) : 0;
    return { total, inProgress, resolved, resolutionRate };
  }, [myIssues]);

  const recentActivity = useMemo(() => {
    const entries = myIssues.flatMap((issue) =>
      issue.statusHistory.map((h) => ({
        ...h,
        issueId: issue.id,
        issueTitle: issue.title,
      }))
    );
    return entries
      .sort((a, b) => Date.parse(b.timestamp) - Date.parse(a.timestamp))
      .slice(0, 5);
  }, [myIssues]);

  if (!user) {
    return (
      <main className="min-h-[calc(100vh-4rem)] bg-[#0B0E0C] flex items-center justify-center px-4">
        <div className="max-w-md w-full civic-surface border border-white/[0.1] rounded-xl p-8 space-y-5 text-center">
          <p className="civic-eyebrow">Resident Workspace</p>
          <h1 className="font-display text-2xl font-bold text-[#F2F5EF]">
            Citizen Dashboard Access
          </h1>
          <p className="text-sm text-[#9BA69A]">
            Sign in with your citizen account or launch the seeded resident workspace to manage your
            reports, neighborhood watch, and alerts.
          </p>
          <div className="flex flex-col gap-3">
            <MagneticButton variant="primary" onClick={() => demoLogin('citizen')}>
              <span>Continue as Demo Citizen</span>
            </MagneticButton>
            <MagneticButton variant="secondary" onClick={() => navigate('/login')}>
              <span>Sign In or Register</span>
            </MagneticButton>
          </div>
        </div>
      </main>
    );
  }

  const unreadCount = notifications.filter((n) => !n.isRead).length;
  const visibleNotifications = unreadOnly
    ? notifications.filter((n) => !n.isRead)
    : notifications;

  const initials = user.name
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaveMessage(null);
    await updateProfile({
      name: profileName || user.name,
      neighborhood: profileNeighborhood,
      phone: profilePhone,
      notificationsEnabled: notifEnabled,
      emailAlertsEnabled: emailEnabled,
    });
    setSaveMessage('Preferences saved.');
  };

  const handleMarkAllRead = async () => {
    const unread = notifications.filter((n) => !n.isRead);
    await Promise.all(unread.map((n) => markNotificationRead(n.id)));
  };

  const workspaceNav: Array<{
    id: CitizenTab | 'report';
    label: string;
    Icon: typeof LayoutDashboard;
    badge?: number;
  }> = [
    { id: 'overview', label: 'Overview', Icon: LayoutDashboard },
    { id: 'report', label: 'Report an Issue', Icon: FilePlus2 },
    { id: 'my-reports', label: 'My Reports', Icon: FileText, badge: myIssues.length },
    { id: 'explore-map', label: 'Explore Map', Icon: MapIcon },
    { id: 'notifications', label: 'Notifications', Icon: Bell, badge: unreadCount || undefined },
  ];

  const accountNav: Array<{ id: CitizenTab; label: string; Icon: typeof User }> = [
    { id: 'profile', label: 'Profile', Icon: User },
    { id: 'settings', label: 'Settings', Icon: Settings },
  ];

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-[#0B0E0C] text-[#F2F5EF] flex flex-col lg:flex-row">
      {/* Sidebar */}
      <aside className="lg:w-[264px] shrink-0 border-b lg:border-b-0 lg:border-r border-white/[0.08] bg-[#121714] flex flex-col justify-between p-4">
        <div className="space-y-5">
          <div className="p-3 rounded-lg bg-[#181F1A] border border-white/[0.08] flex items-center justify-between gap-2.5">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="w-9 h-9 rounded-md bg-[#A8F36B] text-[#0B0E0C] font-mono font-bold text-xs flex items-center justify-center shrink-0">
                {initials}
              </span>
              <div className="min-w-0">
                <p className="font-display font-semibold text-sm text-[#F2F5EF] truncate">
                  {user.name}
                </p>
                <p className="font-mono text-[11px] text-[#A8F36B] truncate">
                  {user.neighborhood}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                logout();
                navigate('/');
              }}
              aria-label="Sign Out"
              className="lg:hidden p-2 rounded-md border border-white/10 text-[#9BA69A] hover:text-rose-400 shrink-0"
            >
              <LogOut className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          <div className="space-y-4">
            <div>
              <p className="hidden lg:block px-3 pb-1.5 font-mono text-[10px] uppercase tracking-wider text-[#6C776C]">
                Workspace
              </p>
              <nav
                aria-label="Citizen dashboard navigation"
                className="flex lg:flex-col gap-1 overflow-x-auto pb-1 lg:pb-0"
              >
                {workspaceNav.map(({ id, label, Icon, badge }) => {
                  const active = tab === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => {
                        if (id === 'report') {
                          navigate('/report');
                        } else {
                          setTab(id);
                        }
                      }}
                      className={`flex items-center justify-between gap-2.5 px-3 py-2.5 rounded-md text-xs font-medium whitespace-nowrap transition-colors ${
                        active
                          ? 'bg-[#1F2821] text-[#A8F36B] border border-[#A8F36B]/30 shadow-[inset_2px_0_0_#A8F36B]'
                          : 'text-[#9BA69A] border border-transparent hover:text-[#F2F5EF] hover:bg-white/[0.04]'
                      }`}
                    >
                      <span className="inline-flex items-center gap-2.5">
                        <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                        <span>{label}</span>
                      </span>
                      {badge !== undefined && badge > 0 && (
                        <span
                          className={`font-mono text-[10px] px-1.5 py-0.5 rounded-full ${
                            id === 'notifications'
                              ? 'bg-[#A8F36B]/15 text-[#A8F36B] border border-[#A8F36B]/30'
                              : 'bg-white/[0.06] text-[#9BA69A]'
                          }`}
                        >
                          {badge}
                        </span>
                      )}
                    </button>
                  );
                })}
              </nav>
            </div>

            <div>
              <p className="hidden lg:block px-3 pb-1.5 font-mono text-[10px] uppercase tracking-wider text-[#6C776C]">
                Account
              </p>
              <div className="flex lg:flex-col gap-1 overflow-x-auto">
                {accountNav.map(({ id, label, Icon }) => {
                  const active = tab === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setTab(id)}
                      className={`flex items-center gap-2.5 px-3 py-2.5 rounded-md text-xs font-medium whitespace-nowrap transition-colors ${
                        active
                          ? 'bg-[#1F2821] text-[#A8F36B] border border-[#A8F36B]/30 shadow-[inset_2px_0_0_#A8F36B]'
                          : 'text-[#9BA69A] border border-transparent hover:text-[#F2F5EF] hover:bg-white/[0.04]'
                      }`}
                    >
                      <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>{label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            logout();
            navigate('/');
          }}
          className="hidden lg:inline-flex items-center gap-2 px-3 py-2.5 rounded-md text-xs text-[#9BA69A] hover:text-rose-400 hover:bg-rose-500/5 transition-colors"
        >
          <LogOut className="w-4 h-4" aria-hidden="true" />
          <span>Sign Out</span>
        </button>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-5 sm:p-8 max-w-[1240px] space-y-8 overflow-x-hidden">
        {tab === 'overview' && (
          <>
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-white/[0.08] pb-6">
              <div>
                <p className="civic-eyebrow mb-1.5">Citizen Overview · {user.neighborhood}</p>
                <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#F2F5EF]">
                  Welcome back, {user.name.split(' ')[0]}
                </h1>
                <p className="text-xs text-[#9BA69A] mt-1">
                  Track your filed tickets, monitor nearby {user.neighborhood} repairs, and stay
                  updated on crew dispatches.
                </p>
              </div>
              <MagneticButton variant="primary" onClick={() => navigate('/report')}>
                <FilePlus2 className="w-4 h-4" aria-hidden="true" />
                <span>Report an Issue</span>
              </MagneticButton>
            </div>

            {/* KPI Cards */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <button
                type="button"
                onClick={() => {
                  setReportFilter('all');
                  setTab('my-reports');
                }}
                className="text-left civic-surface border border-white/[0.08] hover:border-[#A8F36B]/40 rounded-xl p-5 transition-colors"
              >
                <div className="flex items-center justify-between text-[#9BA69A]">
                  <span className="font-mono text-[11px]">Total Submitted</span>
                  <FileText className="w-4 h-4 text-[#9BA69A]" aria-hidden="true" />
                </div>
                <p className="mt-2.5 font-display text-3xl font-bold text-[#F2F5EF]">
                  <AnimatedCounter value={stats.total} />
                </p>
                <p className="mt-1 text-[11px] text-[#6C776C]">View all filed tickets →</p>
              </button>

              <button
                type="button"
                onClick={() => {
                  setReportFilter('active');
                  setTab('my-reports');
                }}
                className="text-left civic-surface border border-white/[0.08] hover:border-[#A8F36B]/40 rounded-xl p-5 transition-colors"
              >
                <div className="flex items-center justify-between text-[#9BA69A]">
                  <span className="font-mono text-[11px]">Active &amp; In Progress</span>
                  <Clock className="w-4 h-4 text-[#A8F36B]" aria-hidden="true" />
                </div>
                <p className="mt-2.5 font-display text-3xl font-bold text-[#A8F36B]">
                  <AnimatedCounter value={stats.inProgress} />
                </p>
                <p className="mt-1 text-[11px] text-[#6C776C]">Currently in municipal triage</p>
              </button>

              <button
                type="button"
                onClick={() => {
                  setReportFilter('resolved');
                  setTab('my-reports');
                }}
                className="text-left civic-surface border border-white/[0.08] hover:border-emerald-400/40 rounded-xl p-5 transition-colors"
              >
                <div className="flex items-center justify-between text-[#9BA69A]">
                  <span className="font-mono text-[11px]">Resolved Reports</span>
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" aria-hidden="true" />
                </div>
                <p className="mt-2.5 font-display text-3xl font-bold text-emerald-400">
                  <AnimatedCounter value={stats.resolved} />
                </p>
                <p className="mt-1 text-[11px] text-[#6C776C]">
                  {stats.resolutionRate}% closure rate
                </p>
              </button>

              <div className="civic-surface border border-white/[0.08] rounded-xl p-5">
                <div className="flex items-center justify-between text-[#9BA69A]">
                  <span className="font-mono text-[11px]">Neighborhood Open</span>
                  <Activity className="w-4 h-4 text-sky-400" aria-hidden="true" />
                </div>
                <p className="mt-2.5 font-display text-3xl font-bold text-[#F2F5EF]">
                  <AnimatedCounter value={neighborhoodIssues.length} />
                </p>
                <p className="mt-1 text-[11px] text-[#6C776C]">Active in {user.neighborhood}</p>
              </div>
            </div>

            {/* Table + Timeline Grid */}
            <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
              <div className="xl:col-span-7 civic-surface border border-white/[0.08] rounded-xl overflow-hidden">
                <div className="px-5 py-4 border-b border-white/[0.08] flex items-center justify-between">
                  <h2 className="font-display text-base font-semibold text-[#F2F5EF]">
                    My Reported Issues
                  </h2>
                  <button
                    type="button"
                    onClick={() => setTab('my-reports')}
                    className="text-xs font-mono text-[#A8F36B] hover:underline"
                  >
                    Manage All ({myIssues.length})
                  </button>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-white/[0.08] text-[#9BA69A] font-mono bg-[#0B0E0C]/40">
                      <tr>
                        <th className="py-3 px-4">ID</th>
                        <th className="py-3 px-4">Issue</th>
                        <th className="py-3 px-4">Status</th>
                        <th className="py-3 px-4 text-right">Updated</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/[0.06]">
                      {myIssues.slice(0, 5).map((issue) => (
                        <tr
                          key={issue.id}
                          className="hover:bg-white/[0.03] transition-colors"
                        >
                          <td className="py-3 px-4 font-mono text-[#A8F36B] whitespace-nowrap">
                            <button
                              type="button"
                              onClick={() => navigate(`/issues/${issue.id}`)}
                              className="hover:underline"
                            >
                              {issue.id}
                            </button>
                          </td>
                          <td className="py-3 px-4 text-[#F2F5EF] max-w-[230px] truncate">
                            {issue.title}
                          </td>
                          <td className="py-3 px-4">
                            <StatusLabel status={issue.status} />
                          </td>
                          <td className="py-3 px-4 text-right font-mono text-[#9BA69A] whitespace-nowrap">
                            {formatRelativeDate(issue.updatedAt)}
                          </td>
                        </tr>
                      ))}
                      {myIssues.length === 0 && (
                        <tr>
                          <td colSpan={4} className="py-10 text-center text-[#9BA69A]">
                            No reports filed under this account yet.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="xl:col-span-5 civic-surface border border-white/[0.08] rounded-xl p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-base font-semibold text-[#F2F5EF]">
                    Recent Activity Timeline
                  </h2>
                  <span className="font-mono text-[11px] text-[#6C776C]">Live log</span>
                </div>
                <div className="space-y-2.5">
                  {recentActivity.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => navigate(`/issues/${item.issueId}`)}
                      className="w-full text-left p-3 rounded-lg bg-[#0B0E0C]/70 border border-white/[0.07] hover:border-[#A8F36B]/40 transition-colors"
                    >
                      <div className="flex items-center justify-between text-[11px] font-mono text-[#9BA69A]">
                        <span className="text-[#A8F36B]">
                          {item.issueId} · {item.status}
                        </span>
                        <span>{formatRelativeDate(item.timestamp)}</span>
                      </div>
                      <p className="text-xs text-[#F2F5EF] mt-1 line-clamp-2">{item.note}</p>
                    </button>
                  ))}
                  {recentActivity.length === 0 && (
                    <p className="text-xs text-[#9BA69A]">Activity updates will appear here.</p>
                  )}
                </div>
              </div>
            </div>

            {/* Neighborhood Watch + Map Preview + Notifications */}
            <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
              <div className="xl:col-span-7 space-y-6">
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <h2 className="font-display text-base font-semibold text-[#F2F5EF]">
                      Neighborhood Map Preview
                    </h2>
                    <button
                      type="button"
                      onClick={() => setTab('explore-map')}
                      className="text-xs font-mono text-[#A8F36B] hover:underline"
                    >
                      Expand Map →
                    </button>
                  </div>
                  <LeafletMap
                    issues={myIssues.length > 0 ? myIssues : issues}
                    onSelectIssue={(i) => navigate(`/issues/${i.id}`)}
                    heightClass="h-[260px]"
                  />
                </div>

                {/* Neighborhood Watch */}
                <div className="civic-surface border border-white/[0.08] rounded-xl p-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <h2 className="font-display text-base font-semibold text-[#F2F5EF]">
                        Neighborhood Watch · {user.neighborhood}
                      </h2>
                      <p className="text-xs text-[#9BA69A]">
                        Confirm active reports nearby to prioritize crew dispatch
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => navigate('/explore')}
                      className="font-mono text-xs text-[#A8F36B] hover:underline"
                    >
                      Full Atlas
                    </button>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {neighborhoodIssues.map((item) => (
                      <div
                        key={item.id}
                        className="p-3.5 rounded-lg bg-[#0B0E0C]/75 border border-white/[0.07] flex flex-col justify-between gap-2.5"
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2 text-[11px] font-mono">
                            <button
                              type="button"
                              onClick={() => navigate(`/issues/${item.id}`)}
                              className="text-[#A8F36B] hover:underline"
                            >
                              {item.id}
                            </button>
                            <StatusLabel status={item.status} />
                          </div>
                          <p className="text-xs font-medium text-[#F2F5EF] mt-1.5 line-clamp-1">
                            {item.title}
                          </p>
                          <p className="text-[11px] text-[#9BA69A] mt-0.5 inline-flex items-center gap-1 truncate">
                            <MapPin className="w-3 h-3 text-[#A8F36B] shrink-0" aria-hidden="true" />
                            <span className="truncate">{item.locationAddress}</span>
                          </p>
                        </div>
                        <div className="flex items-center justify-between pt-2 border-t border-white/[0.06]">
                          <button
                            type="button"
                            onClick={() => upvoteIssue(item.id)}
                            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-[#181F1A] border border-white/[0.1] hover:border-[#A8F36B] text-[11px] font-mono text-[#F2F5EF]"
                          >
                            <ThumbsUp className="w-3 h-3 text-[#A8F36B]" aria-hidden="true" />
                            <span>Confirm ({item.upvotes})</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => navigate(`/issues/${item.id}`)}
                            className="text-[11px] font-mono text-[#9BA69A] hover:text-[#A8F36B]"
                          >
                            Inspect →
                          </button>
                        </div>
                      </div>
                    ))}
                    {neighborhoodIssues.length === 0 && (
                      <p className="text-xs text-[#9BA69A] sm:col-span-2 py-2">
                        No active open issues logged in {user.neighborhood} right now.
                      </p>
                    )}
                  </div>
                </div>
              </div>

              <div className="xl:col-span-5 civic-surface border border-white/[0.08] rounded-xl p-5 space-y-3 h-fit">
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-base font-semibold text-[#F2F5EF]">
                    Notifications
                  </h2>
                  <div className="flex items-center gap-3">
                    {unreadCount > 0 && (
                      <button
                        type="button"
                        onClick={handleMarkAllRead}
                        className="font-mono text-[11px] text-[#A8F36B] hover:underline inline-flex items-center gap-1"
                      >
                        <CheckCheck className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Mark all read</span>
                      </button>
                    )}
                    <span className="font-mono text-xs text-[#9BA69A]">{unreadCount} unread</span>
                  </div>
                </div>
                <div className="space-y-2.5">
                  {notifications.slice(0, 5).map((n) => (
                    <div
                      key={n.id}
                      className={`p-3.5 rounded-lg border ${
                        n.isRead
                          ? 'bg-[#0B0E0C]/60 border-white/[0.06] opacity-75'
                          : 'bg-[#1F2821] border-[#A8F36B]/30'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-[#F2F5EF]">{n.title}</span>
                        {!n.isRead && (
                          <button
                            type="button"
                            onClick={() => markNotificationRead(n.id)}
                            className="font-mono text-[11px] text-[#A8F36B] hover:underline shrink-0"
                          >
                            Mark read
                          </button>
                        )}
                      </div>
                      <p className="text-xs text-[#9BA69A] mt-1 leading-relaxed">{n.message}</p>
                    </div>
                  ))}
                  {notifications.length === 0 && (
                    <p className="text-xs text-[#9BA69A] py-4 text-center">No notifications yet.</p>
                  )}
                </div>
              </div>
            </div>
          </>
        )}

        {tab === 'my-reports' && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/[0.08] pb-5">
              <div>
                <p className="civic-eyebrow mb-1">Personal Ticket Ledger</p>
                <h1 className="font-display text-2xl font-bold">
                  My Reports ({filteredMyIssues.length})
                </h1>
              </div>
              <MagneticButton variant="primary" onClick={() => navigate('/report')}>
                <FilePlus2 className="w-4 h-4" aria-hidden="true" />
                <span>New Report</span>
              </MagneticButton>
            </div>

            {/* Filter & Search Bar */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-1.5 bg-[#121714] p-1 rounded-lg border border-white/[0.08] self-start">
                {(
                  [
                    { id: 'all', label: `All (${myIssues.length})` },
                    {
                      id: 'active',
                      label: `Active (${myIssues.filter((i) => i.status !== 'Resolved').length})`,
                    },
                    {
                      id: 'resolved',
                      label: `Resolved (${stats.resolved})`,
                    },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setReportFilter(item.id)}
                    className={`px-3 py-1.5 rounded-md text-xs font-mono transition-colors ${
                      reportFilter === item.id
                        ? 'bg-[#A8F36B] text-[#0B0E0C] font-semibold'
                        : 'text-[#9BA69A] hover:text-[#F2F5EF]'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>

              <div className="relative w-full sm:w-72">
                <Search
                  className="w-3.5 h-3.5 text-[#9BA69A] absolute left-3 top-1/2 -translate-y-1/2"
                  aria-hidden="true"
                />
                <input
                  type="text"
                  value={reportSearch}
                  onChange={(e) => setReportSearch(e.target.value)}
                  placeholder="Filter my reports..."
                  aria-label="Filter my reports"
                  className="w-full bg-[#121714] border border-white/[0.12] rounded-md pl-8 pr-3 py-2 text-xs text-[#F2F5EF] placeholder:text-[#6C776C] focus:outline-none focus:border-[#A8F36B]"
                />
              </div>
            </div>

            <div className="civic-surface border border-white/[0.08] rounded-xl overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-white/[0.08] font-mono text-[#9BA69A] bg-[#0B0E0C]/40">
                  <tr>
                    <th className="py-3.5 px-4">ID</th>
                    <th className="py-3.5 px-4">Title</th>
                    <th className="py-3.5 px-4">Category</th>
                    <th className="py-3.5 px-4">Priority</th>
                    <th className="py-3.5 px-4">Pipeline Progress</th>
                    <th className="py-3.5 px-4">Status</th>
                    <th className="py-3.5 px-4 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.06]">
                  {filteredMyIssues.map((issue) => {
                    const stageIdx = getStatusProgressIndex(issue.status);
                    const pct = Math.round(((stageIdx + 1) / 5) * 100);
                    return (
                      <tr key={issue.id} className="hover:bg-white/[0.03]">
                        <td className="py-3.5 px-4 font-mono text-[#A8F36B] whitespace-nowrap">
                          {issue.id}
                        </td>
                        <td className="py-3.5 px-4 text-[#F2F5EF] font-medium max-w-[240px] truncate">
                          {issue.title}
                        </td>
                        <td className="py-3.5 px-4 text-[#9BA69A] whitespace-nowrap">
                          {issue.category}
                        </td>
                        <td className="py-3.5 px-4">
                          <PriorityLabel priority={issue.priority} />
                        </td>
                        <td className="py-3.5 px-4 min-w-[130px]">
                          <div className="flex items-center gap-2">
                            <div className="flex-1 h-1.5 rounded-full bg-white/[0.08] overflow-hidden">
                              <div
                                className="h-full rounded-full bg-[#A8F36B] transition-all"
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                            <span className="font-mono text-[10px] text-[#9BA69A]">
                              {stageIdx + 1}/5
                            </span>
                          </div>
                        </td>
                        <td className="py-3.5 px-4">
                          <StatusLabel status={issue.status} />
                        </td>
                        <td className="py-3.5 px-4 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => navigate(`/issues/${issue.id}`)}
                            className="text-[#A8F36B] hover:underline font-mono"
                          >
                            Inspect →
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                  {filteredMyIssues.length === 0 && (
                    <tr>
                      <td colSpan={7} className="py-10 text-center text-[#9BA69A]">
                        No reports match the current filter.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {tab === 'explore-map' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between border-b border-white/[0.08] pb-4">
              <div>
                <p className="civic-eyebrow mb-1">Geospatial View</p>
                <h1 className="font-display text-2xl font-bold">Explore City Map</h1>
              </div>
              <button
                type="button"
                onClick={() => navigate('/explore')}
                className="font-mono text-xs text-[#A8F36B] hover:underline"
              >
                Open Full Explorer →
              </button>
            </div>
            <LeafletMap
              issues={issues}
              onSelectIssue={(i) => navigate(`/issues/${i.id}`)}
              heightClass="h-[560px]"
            />
          </div>
        )}

        {tab === 'notifications' && (
          <div className="space-y-5 max-w-2xl">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.08] pb-4">
              <div>
                <p className="civic-eyebrow mb-1">Dispatch Alerts</p>
                <h1 className="font-display text-2xl font-bold">Notifications</h1>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setUnreadOnly((prev) => !prev)}
                  className={`px-3 py-1.5 rounded-md border text-xs font-mono transition-colors ${
                    unreadOnly
                      ? 'bg-[#A8F36B]/15 border-[#A8F36B]/40 text-[#A8F36B]'
                      : 'bg-[#121714] border-white/[0.1] text-[#9BA69A]'
                  }`}
                >
                  {unreadOnly ? 'Showing Unread' : 'Unread Only'}
                </button>
                {unreadCount > 0 && (
                  <button
                    type="button"
                    onClick={handleMarkAllRead}
                    className="px-3 py-1.5 rounded-md bg-[#181F1A] border border-white/[0.1] hover:border-[#A8F36B] text-xs font-mono text-[#F2F5EF]"
                  >
                    Mark All Read
                  </button>
                )}
              </div>
            </div>

            <div className="space-y-3">
              {visibleNotifications.map((n) => (
                <div
                  key={n.id}
                  className={`p-4 rounded-xl border ${
                    n.isRead
                      ? 'bg-[#121714] border-white/[0.07]'
                      : 'bg-[#1F2821] border-[#A8F36B]/35'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="font-display text-sm font-semibold text-[#F2F5EF]">{n.title}</h2>
                    <span className="font-mono text-xs text-[#9BA69A]">
                      {formatRelativeDate(n.createdAt)}
                    </span>
                  </div>
                  <p className="text-sm text-[#9BA69A] mt-1">{n.message}</p>
                  <div className="mt-3 flex items-center gap-4 text-xs font-mono">
                    {n.issueId && (
                      <button
                        type="button"
                        onClick={() => navigate(`/issues/${n.issueId}`)}
                        className="text-[#A8F36B] hover:underline"
                      >
                        Inspect {n.issueId} →
                      </button>
                    )}
                    {!n.isRead && (
                      <button
                        type="button"
                        onClick={() => markNotificationRead(n.id)}
                        className="text-[#F2F5EF] hover:underline"
                      >
                        Mark as read
                      </button>
                    )}
                  </div>
                </div>
              ))}
              {visibleNotifications.length === 0 && (
                <div className="p-8 rounded-xl bg-[#121714] border border-white/[0.08] text-center text-sm text-[#9BA69A]">
                  {unreadOnly ? 'All notifications are caught up.' : 'No notifications yet.'}
                </div>
              )}
            </div>
          </div>
        )}

        {(tab === 'profile' || tab === 'settings') && (
          <form
            onSubmit={handleSaveProfile}
            className="max-w-xl civic-surface border border-white/[0.08] rounded-xl p-6 sm:p-7 space-y-5"
          >
            <div className="border-b border-white/[0.08] pb-4">
              <p className="civic-eyebrow mb-1">Resident Preferences</p>
              <h1 className="font-display text-2xl font-bold">
                {tab === 'profile' ? 'Citizen Profile' : 'Notification & Account Settings'}
              </h1>
            </div>
            <div>
              <label htmlFor="prof-name" className="block font-mono text-xs text-[#9BA69A] mb-1.5">
                Full Name
              </label>
              <input
                id="prof-name"
                type="text"
                value={profileName}
                onChange={(e) => setProfileName(e.target.value)}
                className="w-full bg-[#0B0E0C] border border-white/[0.12] rounded-md px-3.5 py-2.5 text-sm text-[#F2F5EF] focus:outline-none focus:border-[#A8F36B]"
              />
            </div>
            <div>
              <label htmlFor="prof-hood" className="block font-mono text-xs text-[#9BA69A] mb-1.5">
                Primary Neighborhood
              </label>
              <select
                id="prof-hood"
                value={profileNeighborhood}
                onChange={(e) => setProfileNeighborhood(e.target.value)}
                className="w-full bg-[#0B0E0C] border border-white/[0.12] rounded-md px-3.5 py-2.5 text-sm text-[#F2F5EF] focus:outline-none focus:border-[#A8F36B]"
              >
                {NEIGHBORHOODS.map((n) => (
                  <option key={n} value={n}>
                    {n}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="prof-phone" className="block font-mono text-xs text-[#9BA69A] mb-1.5">
                Contact Phone
              </label>
              <input
                id="prof-phone"
                type="tel"
                value={profilePhone}
                onChange={(e) => setProfilePhone(e.target.value)}
                className="w-full bg-[#0B0E0C] border border-white/[0.12] rounded-md px-3.5 py-2.5 text-sm text-[#F2F5EF] focus:outline-none focus:border-[#A8F36B]"
              />
            </div>

            <div className="space-y-2.5 pt-3 border-t border-white/[0.08]">
              <label className="flex items-center justify-between text-sm">
                <span>In-app dispatch status alerts</span>
                <input
                  type="checkbox"
                  checked={notifEnabled}
                  onChange={(e) => setNotifEnabled(e.target.checked)}
                  className="accent-[#A8F36B] w-4 h-4"
                />
              </label>
              <label className="flex items-center justify-between text-sm">
                <span>Email resolution digests</span>
                <input
                  type="checkbox"
                  checked={emailEnabled}
                  onChange={(e) => setEmailEnabled(e.target.checked)}
                  className="accent-[#A8F36B] w-4 h-4"
                />
              </label>
            </div>

            {saveMessage && <p className="text-xs font-mono text-[#A8F36B]">{saveMessage}</p>}

            <MagneticButton type="submit" variant="primary">
              <span>Save Changes</span>
            </MagneticButton>
          </form>
        )}
      </main>
    </div>
  );
}
