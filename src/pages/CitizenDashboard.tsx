import React, { useMemo, useState } from 'react';
import {
  Bell,
  FilePlus2,
  FileText,
  LayoutDashboard,
  LogOut,
  Map as MapIcon,
  Settings,
  User,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCivic } from '../context/CivicContext';
import { NEIGHBORHOODS, formatRelativeDate } from '../utils/civicLogic';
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

export function CitizenDashboard() {
  const { user, demoLogin, updateProfile, logout } = useAuth();
  const { issues, notifications, navigate, markNotificationRead } = useCivic();

  const [tab, setTab] = useState<CitizenTab>('overview');
  const [profileName, setProfileName] = useState(user?.name || '');
  const [profileNeighborhood, setProfileNeighborhood] = useState(user?.neighborhood || 'Northbridge');
  const [profilePhone, setProfilePhone] = useState(user?.phone || '');
  const [notifEnabled, setNotifEnabled] = useState(user?.notificationsEnabled ?? true);
  const [emailEnabled, setEmailEnabled] = useState(user?.emailAlertsEnabled ?? true);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);

  const myIssues = useMemo(() => {
    if (!user) return [];
    return issues.filter((i) => i.reporterId === user.id);
  }, [issues, user]);

  const stats = useMemo(() => {
    const total = myIssues.length;
    const inProgress = myIssues.filter(
      (i) => i.status === 'Assigned' || i.status === 'In Progress' || i.status === 'Under Review'
    ).length;
    const resolved = myIssues.filter((i) => i.status === 'Resolved').length;
    return { total, inProgress, resolved };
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
      .slice(0, 6);
  }, [myIssues]);

  if (!user) {
    return (
      <main className="min-h-[calc(100vh-4rem)] bg-[#101310] flex items-center justify-center px-4">
        <div className="max-w-md w-full bg-[#191E19] border border-white/[0.09] rounded-lg p-8 space-y-5 text-center">
          <h1 className="font-display text-2xl font-bold text-[#F1F3ED]">
            Citizen Dashboard Access
          </h1>
          <p className="text-sm text-[#929B91]">
            Sign in with your citizen account or launch the seeded resident workspace to manage your
            reports and notifications.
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

  const navItems: Array<{ id: CitizenTab | 'report'; label: string; Icon: typeof LayoutDashboard }> = [
    { id: 'overview', label: 'Overview', Icon: LayoutDashboard },
    { id: 'report', label: 'Report an Issue', Icon: FilePlus2 },
    { id: 'my-reports', label: 'My Reports', Icon: FileText },
    { id: 'explore-map', label: 'Explore Map', Icon: MapIcon },
    { id: 'notifications', label: 'Notifications', Icon: Bell },
    { id: 'profile', label: 'Profile', Icon: User },
    { id: 'settings', label: 'Settings', Icon: Settings },
  ];

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-[#101310] text-[#F1F3ED] flex flex-col lg:flex-row">
      {/* Sidebar */}
      <aside className="lg:w-[256px] shrink-0 border-b lg:border-b-0 lg:border-r border-white/[0.09] bg-[#191E19] flex flex-col justify-between p-4">
        <div className="space-y-4">
          <div className="px-2 pt-1 pb-3 border-b border-white/[0.08] flex items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="font-mono text-[11px] text-[#A8F36B]">Citizen Portal</p>
              <p className="font-display font-semibold text-sm text-[#F1F3ED] truncate mt-0.5">
                {user.name}
              </p>
              <p className="font-mono text-[11px] text-[#929B91] truncate">{user.neighborhood}</p>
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

          <nav aria-label="Citizen dashboard navigation" className="flex lg:flex-col gap-1 overflow-x-auto pb-1 lg:pb-0">
            {navItems.map(({ id, label, Icon }) => {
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
                      ? 'bg-[#202820] text-[#A8F36B] border border-[#A8F36B]/30'
                      : 'text-[#929B91] hover:text-[#F1F3ED] hover:bg-white/[0.04]'
                  }`}
                >
                  <span className="inline-flex items-center gap-2.5">
                    <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>{label}</span>
                  </span>
                  {id === 'notifications' && unreadCount > 0 && (
                    <span className="font-mono text-[11px] text-[#A8F36B]">{unreadCount}</span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        <button
          type="button"
          onClick={() => {
            logout();
            navigate('/');
          }}
          className="hidden lg:inline-flex items-center gap-2 px-3 py-2.5 rounded-md text-xs text-[#929B91] hover:text-rose-400 transition-colors"
        >
          <LogOut className="w-4 h-4" aria-hidden="true" />
          <span>Sign Out</span>
        </button>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-5 sm:p-8 max-w-[1200px] space-y-8">
        {tab === 'overview' && (
          <>
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-white/[0.09] pb-6">
              <div>
                <p className="font-mono text-xs text-[#A8F36B] mb-1">Citizen Overview</p>
                <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#F1F3ED]">
                  Welcome back, {user.name.split(' ')[0]}
                </h1>
              </div>
              <MagneticButton variant="primary" onClick={() => navigate('/report')}>
                <FilePlus2 className="w-4 h-4" aria-hidden="true" />
                <span>Report an Issue</span>
              </MagneticButton>
            </div>

            {/* KPI Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="bg-[#191E19] border border-white/[0.09] rounded-lg p-5">
                <p className="font-mono text-xs text-[#929B91]">Total Reports Submitted</p>
                <p className="mt-2 font-display text-3xl font-bold text-[#F1F3ED]">
                  <AnimatedCounter value={stats.total} />
                </p>
              </div>
              <div className="bg-[#191E19] border border-white/[0.09] rounded-lg p-5">
                <p className="font-mono text-xs text-[#929B91]">Reports In Progress</p>
                <p className="mt-2 font-display text-3xl font-bold text-[#A8F36B]">
                  <AnimatedCounter value={stats.inProgress} />
                </p>
              </div>
              <div className="bg-[#191E19] border border-white/[0.09] rounded-lg p-5">
                <p className="font-mono text-xs text-[#929B91]">Resolved Reports</p>
                <p className="mt-2 font-display text-3xl font-bold text-emerald-400">
                  <AnimatedCounter value={stats.resolved} />
                </p>
              </div>
            </div>

            {/* Table + Timeline Grid */}
            <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
              <div className="xl:col-span-7 bg-[#191E19] border border-white/[0.09] rounded-lg overflow-hidden">
                <div className="px-5 py-4 border-b border-white/[0.08] flex items-center justify-between">
                  <h2 className="font-display text-base font-semibold text-[#F1F3ED]">
                    My Reported Issues
                  </h2>
                  <button
                    type="button"
                    onClick={() => setTab('my-reports')}
                    className="text-xs font-mono text-[#A8F36B] hover:underline"
                  >
                    View All
                  </button>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-white/[0.08] text-[#929B91] font-mono">
                      <tr>
                        <th className="py-3 px-4">ID</th>
                        <th className="py-3 px-4">Issue</th>
                        <th className="py-3 px-4">Status</th>
                        <th className="py-3 px-4 text-right">Updated</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/[0.06]">
                      {myIssues.map((issue) => (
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
                          <td className="py-3 px-4 text-[#F1F3ED] max-w-[220px] truncate">
                            {issue.title}
                          </td>
                          <td className="py-3 px-4">
                            <StatusLabel status={issue.status} />
                          </td>
                          <td className="py-3 px-4 text-right font-mono text-[#929B91] whitespace-nowrap">
                            {formatRelativeDate(issue.updatedAt)}
                          </td>
                        </tr>
                      ))}
                      {myIssues.length === 0 && (
                        <tr>
                          <td colSpan={4} className="py-8 text-center text-[#929B91]">
                            No reports filed under this account yet.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="xl:col-span-5 bg-[#191E19] border border-white/[0.09] rounded-lg p-5 space-y-4">
                <h2 className="font-display text-base font-semibold text-[#F1F3ED]">
                  Recent Activity Timeline
                </h2>
                <div className="space-y-3">
                  {recentActivity.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => navigate(`/issues/${item.issueId}`)}
                      className="w-full text-left p-3 rounded-md bg-[#101310] border border-white/[0.07] hover:border-[#A8F36B]/40 transition-colors"
                    >
                      <div className="flex items-center justify-between text-[11px] font-mono text-[#929B91]">
                        <span className="text-[#A8F36B]">
                          {item.issueId} · {item.status}
                        </span>
                        <span>{formatRelativeDate(item.timestamp)}</span>
                      </div>
                      <p className="text-xs text-[#F1F3ED] mt-1 line-clamp-2">{item.note}</p>
                    </button>
                  ))}
                  {recentActivity.length === 0 && (
                    <p className="text-xs text-[#929B91]">Activity updates will appear here.</p>
                  )}
                </div>
              </div>
            </div>

            {/* Interactive Map Preview + Notifications */}
            <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
              <div className="xl:col-span-7 space-y-2">
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-base font-semibold text-[#F1F3ED]">
                    Neighborhood Map Preview
                  </h2>
                  <button
                    type="button"
                    onClick={() => setTab('explore-map')}
                    className="text-xs font-mono text-[#A8F36B] hover:underline"
                  >
                    Expand Map
                  </button>
                </div>
                <LeafletMap
                  issues={myIssues.length > 0 ? myIssues : issues}
                  onSelectIssue={(i) => navigate(`/issues/${i.id}`)}
                  heightClass="h-[280px]"
                />
              </div>

              <div className="xl:col-span-5 bg-[#191E19] border border-white/[0.09] rounded-lg p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-base font-semibold text-[#F1F3ED]">
                    Notifications
                  </h2>
                  <span className="font-mono text-xs text-[#929B91]">{unreadCount} unread</span>
                </div>
                <div className="space-y-2.5">
                  {notifications.slice(0, 4).map((n) => (
                    <div
                      key={n.id}
                      className={`p-3 rounded-md border ${
                        n.isRead
                          ? 'bg-[#101310] border-white/[0.06] opacity-75'
                          : 'bg-[#202820] border-[#A8F36B]/30'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-[#F1F3ED]">{n.title}</span>
                        {!n.isRead && (
                          <button
                            type="button"
                            onClick={() => markNotificationRead(n.id)}
                            className="font-mono text-[11px] text-[#A8F36B] hover:underline"
                          >
                            Mark read
                          </button>
                        )}
                      </div>
                      <p className="text-xs text-[#929B91] mt-1">{n.message}</p>
                    </div>
                  ))}
                  {notifications.length === 0 && (
                    <p className="text-xs text-[#929B91]">No notifications yet.</p>
                  )}
                </div>
              </div>
            </div>
          </>
        )}

        {tab === 'my-reports' && (
          <div className="space-y-6">
            <div className="flex items-center justify-between border-b border-white/[0.09] pb-4">
              <h1 className="font-display text-2xl font-bold">My Reports ({myIssues.length})</h1>
              <MagneticButton variant="primary" onClick={() => navigate('/report')}>
                <span>New Report</span>
              </MagneticButton>
            </div>
            <div className="bg-[#191E19] border border-white/[0.09] rounded-lg overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-white/[0.08] font-mono text-[#929B91]">
                  <tr>
                    <th className="py-3.5 px-4">ID</th>
                    <th className="py-3.5 px-4">Title</th>
                    <th className="py-3.5 px-4">Category</th>
                    <th className="py-3.5 px-4">Priority</th>
                    <th className="py-3.5 px-4">Status</th>
                    <th className="py-3.5 px-4 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.06]">
                  {myIssues.map((issue) => (
                    <tr key={issue.id} className="hover:bg-white/[0.03]">
                      <td className="py-3.5 px-4 font-mono text-[#A8F36B]">{issue.id}</td>
                      <td className="py-3.5 px-4 text-[#F1F3ED] font-medium">{issue.title}</td>
                      <td className="py-3.5 px-4 text-[#929B91]">{issue.category}</td>
                      <td className="py-3.5 px-4">
                        <PriorityLabel priority={issue.priority} />
                      </td>
                      <td className="py-3.5 px-4">
                        <StatusLabel status={issue.status} />
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <button
                          type="button"
                          onClick={() => navigate(`/issues/${issue.id}`)}
                          className="text-[#A8F36B] hover:underline font-mono"
                        >
                          Inspect
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {tab === 'explore-map' && (
          <div className="space-y-4">
            <h1 className="font-display text-2xl font-bold">Explore City Map</h1>
            <LeafletMap
              issues={issues}
              onSelectIssue={(i) => navigate(`/issues/${i.id}`)}
              heightClass="h-[560px]"
            />
          </div>
        )}

        {tab === 'notifications' && (
          <div className="space-y-4 max-w-2xl">
            <h1 className="font-display text-2xl font-bold">Notifications</h1>
            <div className="space-y-3">
              {notifications.map((n) => (
                <div
                  key={n.id}
                  className={`p-4 rounded-lg border ${
                    n.isRead
                      ? 'bg-[#191E19] border-white/[0.07]'
                      : 'bg-[#202820] border-[#A8F36B]/35'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="font-display text-sm font-semibold text-[#F1F3ED]">{n.title}</h2>
                    <span className="font-mono text-xs text-[#929B91]">
                      {formatRelativeDate(n.createdAt)}
                    </span>
                  </div>
                  <p className="text-sm text-[#929B91] mt-1">{n.message}</p>
                  <div className="mt-3 flex items-center gap-4 text-xs font-mono">
                    {n.issueId && (
                      <button
                        type="button"
                        onClick={() => navigate(`/issues/${n.issueId}`)}
                        className="text-[#A8F36B] hover:underline"
                      >
                        Inspect {n.issueId}
                      </button>
                    )}
                    {!n.isRead && (
                      <button
                        type="button"
                        onClick={() => markNotificationRead(n.id)}
                        className="text-[#F1F3ED] hover:underline"
                      >
                        Mark as read
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {(tab === 'profile' || tab === 'settings') && (
          <form
            onSubmit={handleSaveProfile}
            className="max-w-xl bg-[#191E19] border border-white/[0.09] rounded-lg p-6 space-y-5"
          >
            <h1 className="font-display text-2xl font-bold">
              {tab === 'profile' ? 'Citizen Profile' : 'Notification & Account Settings'}
            </h1>
            <div>
              <label htmlFor="prof-name" className="block font-mono text-xs text-[#929B91] mb-1.5">
                Full Name
              </label>
              <input
                id="prof-name"
                type="text"
                value={profileName}
                onChange={(e) => setProfileName(e.target.value)}
                className="w-full bg-[#101310] border border-white/[0.12] rounded-md px-3.5 py-2.5 text-sm text-[#F1F3ED]"
              />
            </div>
            <div>
              <label htmlFor="prof-hood" className="block font-mono text-xs text-[#929B91] mb-1.5">
                Primary Neighborhood
              </label>
              <select
                id="prof-hood"
                value={profileNeighborhood}
                onChange={(e) => setProfileNeighborhood(e.target.value)}
                className="w-full bg-[#101310] border border-white/[0.12] rounded-md px-3.5 py-2.5 text-sm text-[#F1F3ED]"
              >
                {NEIGHBORHOODS.map((n) => (
                  <option key={n} value={n}>
                    {n}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="prof-phone" className="block font-mono text-xs text-[#929B91] mb-1.5">
                Contact Phone
              </label>
              <input
                id="prof-phone"
                type="tel"
                value={profilePhone}
                onChange={(e) => setProfilePhone(e.target.value)}
                className="w-full bg-[#101310] border border-white/[0.12] rounded-md px-3.5 py-2.5 text-sm text-[#F1F3ED]"
              />
            </div>

            <div className="space-y-2.5 pt-2 border-t border-white/[0.08]">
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
