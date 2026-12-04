import { useMemo, useState } from 'react';
import {
  ArrowUpDown,
  ArrowUpRight,
  List,
  Map as MapIcon,
  RotateCcw,
  Search,
  ThumbsUp,
  X,
} from 'lucide-react';
import { useCivic } from '../context/CivicContext';
import {
  CATEGORY_COLOR_MAP,
  ISSUE_CATEGORIES,
  ISSUE_PRIORITIES,
  ISSUE_STATUSES,
  filterIssues,
  formatRelativeDate,
  sortIssues,
  type IssueSortOption,
} from '../utils/civicLogic';
import type { IssueCategory, IssuePriority, IssueReport, IssueStatus } from '../types/civic';
import { IssueCard, IssueVisualFallback } from '../components/IssueCard';
import { LeafletMap } from '../components/LeafletMap';
import { PriorityLabel, StatusLabel } from '../components/StatusBadge';
import { Footer } from '../components/Footer';

export function ExplorePage() {
  const { issues, isLoading, navigate, upvoteIssue } = useCivic();
  const [viewMode, setViewMode] = useState<'map' | 'list'>('map');
  const [category, setCategory] = useState<IssueCategory | 'All'>('All');
  const [status, setStatus] = useState<IssueStatus | 'All'>('All');
  const [priority, setPriority] = useState<IssuePriority | 'All'>('All');
  const [sortBy, setSortBy] = useState<IssueSortOption>('newest');
  const [search, setSearch] = useState('');
  const [selectedIssue, setSelectedIssue] = useState<IssueReport | null>(null);

  const filteredIssues = useMemo(() => {
    const filtered = filterIssues(issues, {
      category,
      status,
      priority,
      search,
    });
    return sortIssues(filtered, sortBy);
  }, [issues, category, status, priority, search, sortBy]);

  const activePanelIssue = useMemo(() => {
    if (!selectedIssue) return null;
    return filteredIssues.find((i) => i.id === selectedIssue.id) ?? null;
  }, [selectedIssue, filteredIssues]);

  const hasActiveFilters =
    category !== 'All' || status !== 'All' || priority !== 'All' || search.trim().length > 0;

  const resetFilters = () => {
    setCategory('All');
    setStatus('All');
    setPriority('All');
    setSearch('');
  };

  return (
    <div className="min-h-screen bg-[#0B0E0C] text-[#F2F5EF] flex flex-col">
      <main className="flex-1 max-w-[1360px] w-full mx-auto px-4 sm:px-6 py-10 space-y-6">
        {/* Header Row */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-white/[0.08] pb-6">
          <div>
            <p className="civic-eyebrow mb-2">Interactive City Atlas</p>
            <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#F2F5EF]">
              Explore Civic Issues
            </h1>
          </div>

          <div className="flex items-center gap-2 bg-[#121714] p-1 rounded-lg border border-white/[0.09] self-start md:self-auto">
            <button
              type="button"
              onClick={() => setViewMode('map')}
              className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                viewMode === 'map'
                  ? 'bg-[#A8F36B] text-[#0B0E0C] font-semibold'
                  : 'text-[#9BA69A] hover:text-[#F2F5EF]'
              }`}
            >
              <MapIcon className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Map View</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('list')}
              className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                viewMode === 'list'
                  ? 'bg-[#A8F36B] text-[#0B0E0C] font-semibold'
                  : 'text-[#9BA69A] hover:text-[#F2F5EF]'
              }`}
            >
              <List className="w-3.5 h-3.5" aria-hidden="true" />
              <span>List View</span>
            </button>
          </div>
        </div>

        {/* Search & Filters Bar */}
        <div className="civic-surface border border-white/[0.08] rounded-xl p-4 sm:p-5 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3.5 items-end">
            <div className="md:col-span-4">
              <label
                htmlFor="explore-search"
                className="block font-mono text-[11px] text-[#9BA69A] mb-1.5"
              >
                Search ID, street, or neighborhood
              </label>
              <div className="relative">
                <Search
                  className="w-4 h-4 text-[#9BA69A] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  id="explore-search"
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="e.g. CC-2026-1048, Harrow Ave..."
                  className="w-full bg-[#0B0E0C] border border-white/[0.12] rounded-md pl-9 pr-3 py-2.5 text-sm text-[#F2F5EF] placeholder:text-[#6C776C] focus:outline-none focus:border-[#A8F36B]"
                />
              </div>
            </div>

            <div className="md:col-span-3">
              <label
                htmlFor="explore-category"
                className="block font-mono text-[11px] text-[#9BA69A] mb-1.5"
              >
                Category
              </label>
              <select
                id="explore-category"
                value={category}
                onChange={(e) => setCategory(e.target.value as IssueCategory | 'All')}
                className="w-full bg-[#0B0E0C] border border-white/[0.12] rounded-md px-3 py-2.5 text-sm text-[#F2F5EF] focus:outline-none focus:border-[#A8F36B]"
              >
                <option value="All">All Categories</option>
                {ISSUE_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-2">
              <label
                htmlFor="explore-priority"
                className="block font-mono text-[11px] text-[#9BA69A] mb-1.5"
              >
                Priority
              </label>
              <select
                id="explore-priority"
                value={priority}
                onChange={(e) => setPriority(e.target.value as IssuePriority | 'All')}
                className="w-full bg-[#0B0E0C] border border-white/[0.12] rounded-md px-3 py-2.5 text-sm text-[#F2F5EF] focus:outline-none focus:border-[#A8F36B]"
              >
                <option value="All">All Priorities</option>
                {ISSUE_PRIORITIES.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-3">
              <label
                htmlFor="explore-sort"
                className="block font-mono text-[11px] text-[#9BA69A] mb-1.5"
              >
                Sort Order
              </label>
              <div className="relative">
                <ArrowUpDown
                  className="w-3.5 h-3.5 text-[#A8F36B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <select
                  id="explore-sort"
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as IssueSortOption)}
                  className="w-full bg-[#0B0E0C] border border-white/[0.12] rounded-md pl-8 pr-3 py-2.5 text-sm text-[#F2F5EF] focus:outline-none focus:border-[#A8F36B]"
                >
                  <option value="newest">Newest Reported</option>
                  <option value="upvotes">Most Confirmed</option>
                  <option value="priority">Highest Priority</option>
                </select>
              </div>
            </div>
          </div>

          {/* Quick Status Chips */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-white/[0.07]">
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setStatus('All')}
                className={`px-3 py-1 rounded-full text-xs font-mono border transition-colors ${
                  status === 'All'
                    ? 'bg-[#A8F36B] text-[#0B0E0C] border-[#A8F36B] font-semibold'
                    : 'bg-[#0B0E0C] text-[#9BA69A] border-white/[0.1] hover:text-[#F2F5EF]'
                }`}
              >
                All ({issues.length})
              </button>
              {ISSUE_STATUSES.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setStatus(status === s ? 'All' : s)}
                  className={`px-3 py-1 rounded-full text-xs font-mono border transition-colors ${
                    status === s
                      ? 'bg-[#A8F36B] text-[#0B0E0C] border-[#A8F36B] font-semibold'
                      : 'bg-[#0B0E0C] text-[#9BA69A] border-white/[0.1] hover:text-[#F2F5EF]'
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex items-center gap-1.5 text-xs font-mono text-[#A8F36B] hover:underline"
              >
                <RotateCcw className="w-3 h-3" aria-hidden="true" />
                <span>Reset filters</span>
              </button>
            )}
          </div>
        </div>

        {/* Category Legend & Count */}
        <div className="flex flex-wrap items-center justify-between gap-4 text-xs font-mono text-[#9BA69A]">
          <span>
            Showing <strong className="text-[#F2F5EF]">{filteredIssues.length}</strong> of{' '}
            {issues.length} civic reports
          </span>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
            {ISSUE_CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(category === cat ? 'All' : cat)}
                className={`inline-flex items-center gap-1.5 transition-opacity ${
                  category !== 'All' && category !== cat ? 'opacity-40' : 'opacity-100'
                }`}
              >
                <span
                  className="w-2.5 h-2.5 rounded-full inline-block"
                  style={{ backgroundColor: CATEGORY_COLOR_MAP[cat] }}
                />
                <span>{cat}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Main View */}
        {isLoading ? (
          <div className="h-[520px] rounded-xl civic-skeleton border border-white/[0.08]" />
        ) : filteredIssues.length === 0 ? (
          <div className="civic-surface border border-white/[0.09] rounded-xl p-12 text-center space-y-4">
            <h2 className="font-display text-xl font-semibold text-[#F2F5EF]">
              No matching civic issues found
            </h2>
            <p className="text-sm text-[#9BA69A] max-w-md mx-auto">
              Adjust your search terms or clear category, status, and priority filters to view all
              active reports.
            </p>
            <button
              type="button"
              onClick={resetFilters}
              className="px-4 py-2 rounded-md bg-[#181F1A] border border-white/15 text-sm text-[#F2F5EF] hover:border-[#A8F36B]"
            >
              Reset Filters
            </button>
          </div>
        ) : viewMode === 'map' ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            <div className={activePanelIssue ? 'lg:col-span-8' : 'lg:col-span-12'}>
              <LeafletMap
                issues={filteredIssues}
                selectedIssueId={activePanelIssue?.id}
                onSelectIssue={(issue) => setSelectedIssue(issue)}
                heightClass="h-[540px]"
              />
            </div>

            {activePanelIssue && (
              <aside
                aria-label="Selected Issue Details"
                className="lg:col-span-4 civic-surface border border-white/[0.09] rounded-xl overflow-hidden flex flex-col justify-between"
              >
                <div>
                  <div className="p-4 border-b border-white/[0.08] flex items-center justify-between">
                    <span className="font-mono text-xs text-[#A8F36B] font-semibold">
                      {activePanelIssue.id}
                    </span>
                    <button
                      type="button"
                      onClick={() => setSelectedIssue(null)}
                      aria-label="Close detail panel"
                      className="p-1 text-[#9BA69A] hover:text-[#F2F5EF]"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="aspect-[16/9] bg-[#181F1A]">
                    {activePanelIssue.images[0] ? (
                      <img
                        src={activePanelIssue.images[0]}
                        alt={activePanelIssue.title}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <IssueVisualFallback
                        category={activePanelIssue.category}
                        neighborhood={activePanelIssue.neighborhood}
                      />
                    )}
                  </div>

                  <div className="p-5 space-y-3">
                    <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-[#9BA69A]">
                      <span>{activePanelIssue.category}</span>
                      <span aria-hidden="true">·</span>
                      <span>{formatRelativeDate(activePanelIssue.createdAt)}</span>
                    </div>
                    <h2 className="font-display text-lg font-semibold text-[#F2F5EF]">
                      {activePanelIssue.title}
                    </h2>
                    <p className="text-sm text-[#9BA69A] leading-relaxed line-clamp-3">
                      {activePanelIssue.description}
                    </p>
                    <div className="pt-2 space-y-2 text-xs">
                      <div className="flex items-center justify-between">
                        <span className="text-[#9BA69A]">Status</span>
                        <StatusLabel status={activePanelIssue.status} />
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-[#9BA69A]">Priority</span>
                        <PriorityLabel priority={activePanelIssue.priority} />
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-[#9BA69A]">Location</span>
                        <span className="text-[#F2F5EF] text-right truncate max-w-[200px]">
                          {activePanelIssue.locationAddress}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="p-4 border-t border-white/[0.08] flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => upvoteIssue(activePanelIssue.id)}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md bg-[#181F1A] border border-white/10 text-xs font-mono text-[#F2F5EF] hover:border-[#A8F36B]"
                  >
                    <ThumbsUp className="w-3.5 h-3.5 text-[#A8F36B]" aria-hidden="true" />
                    <span>{activePanelIssue.upvotes}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate(`/issues/${activePanelIssue.id}`)}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-md bg-[#A8F36B] text-[#0B0E0C] text-xs font-semibold hover:bg-[#BBF786]"
                  >
                    <span>Open Full Timeline</span>
                    <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>
              </aside>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredIssues.map((issue) => (
              <IssueCard key={issue.id} issue={issue} />
            ))}
          </div>
        )}
      </main>
      <Footer />
    </div>
  );
}
