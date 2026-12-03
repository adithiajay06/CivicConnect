import { useMemo, useState } from 'react';
import { ArrowUpRight, List, Map as MapIcon, Search, ThumbsUp, X } from 'lucide-react';
import { useCivic } from '../context/CivicContext';
import {
  CATEGORY_COLOR_MAP,
  ISSUE_CATEGORIES,
  ISSUE_STATUSES,
  filterIssues,
  formatRelativeDate,
} from '../utils/civicLogic';
import type { IssueCategory, IssueReport, IssueStatus } from '../types/civic';
import { IssueCard, IssueVisualFallback } from '../components/IssueCard';
import { LeafletMap } from '../components/LeafletMap';
import { PriorityLabel, StatusLabel } from '../components/StatusBadge';
import { Footer } from '../components/Footer';

export function ExplorePage() {
  const { issues, isLoading, navigate, upvoteIssue } = useCivic();
  const [viewMode, setViewMode] = useState<'map' | 'list'>('map');
  const [category, setCategory] = useState<IssueCategory | 'All'>('All');
  const [status, setStatus] = useState<IssueStatus | 'All'>('All');
  const [search, setSearch] = useState('');
  const [selectedIssue, setSelectedIssue] = useState<IssueReport | null>(null);

  const filteredIssues = useMemo(
    () =>
      filterIssues(issues, {
        category,
        status,
        priority: 'All',
        search,
      }),
    [issues, category, status, search]
  );

  const activePanelIssue = useMemo(() => {
    if (!selectedIssue) return null;
    return filteredIssues.find((i) => i.id === selectedIssue.id) ?? null;
  }, [selectedIssue, filteredIssues]);

  return (
    <div className="min-h-screen bg-[#101310] text-[#F1F3ED] flex flex-col">
      <main className="flex-1 max-w-[1360px] w-full mx-auto px-4 sm:px-6 py-10 space-y-8">
        {/* Header Row */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-white/[0.09] pb-6">
          <div>
            <p className="font-mono text-xs text-[#A8F36B] mb-2">Interactive City Atlas</p>
            <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#F1F3ED]">
              Explore Civic Issues
            </h1>
          </div>

          <div className="flex items-center gap-2 bg-[#191E19] p-1 rounded-md border border-white/[0.09] self-start md:self-auto">
            <button
              type="button"
              onClick={() => setViewMode('map')}
              className={`inline-flex items-center gap-2 px-3.5 py-2 rounded text-xs font-medium transition-colors whitespace-nowrap ${
                viewMode === 'map'
                  ? 'bg-[#A8F36B] text-[#101310] font-semibold'
                  : 'text-[#929B91] hover:text-[#F1F3ED]'
              }`}
            >
              <MapIcon className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Map View</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('list')}
              className={`inline-flex items-center gap-2 px-3.5 py-2 rounded text-xs font-medium transition-colors whitespace-nowrap ${
                viewMode === 'list'
                  ? 'bg-[#A8F36B] text-[#101310] font-semibold'
                  : 'text-[#929B91] hover:text-[#F1F3ED]'
              }`}
            >
              <List className="w-3.5 h-3.5" aria-hidden="true" />
              <span>List View</span>
            </button>
          </div>
        </div>

        {/* Search & Filters Bar */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
          <div className="md:col-span-5">
            <label
              htmlFor="explore-search"
              className="block font-mono text-xs text-[#929B91] mb-1.5"
            >
              Search by location, neighborhood, or Issue ID
            </label>
            <div className="relative">
              <Search
                className="w-4 h-4 text-[#929B91] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                id="explore-search"
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="e.g. CC-2026-1048, Harrow Ave, Northbridge..."
                className="w-full bg-[#191E19] border border-white/[0.12] rounded-md pl-9 pr-3 py-2.5 text-sm text-[#F1F3ED] placeholder:text-[#929B91] focus:outline-none focus:border-[#A8F36B]"
              />
            </div>
          </div>

          <div className="md:col-span-4">
            <label
              htmlFor="explore-category"
              className="block font-mono text-xs text-[#929B91] mb-1.5"
            >
              Category
            </label>
            <select
              id="explore-category"
              value={category}
              onChange={(e) => setCategory(e.target.value as IssueCategory | 'All')}
              className="w-full bg-[#191E19] border border-white/[0.12] rounded-md px-3 py-2.5 text-sm text-[#F1F3ED] focus:outline-none focus:border-[#A8F36B]"
            >
              <option value="All">All Categories</option>
              {ISSUE_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-3">
            <label
              htmlFor="explore-status"
              className="block font-mono text-xs text-[#929B91] mb-1.5"
            >
              Status
            </label>
            <select
              id="explore-status"
              value={status}
              onChange={(e) => setStatus(e.target.value as IssueStatus | 'All')}
              className="w-full bg-[#191E19] border border-white/[0.12] rounded-md px-3 py-2.5 text-sm text-[#F1F3ED] focus:outline-none focus:border-[#A8F36B]"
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

        {/* Category Legend & Count */}
        <div className="flex flex-wrap items-center justify-between gap-4 text-xs font-mono text-[#929B91]">
          <span>
            Showing <strong className="text-[#F1F3ED]">{filteredIssues.length}</strong> of{' '}
            {issues.length} civic reports
          </span>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
            {ISSUE_CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(category === cat ? 'All' : cat)}
                className={`inline-flex items-center gap-1.5 transition-opacity ${
                  category !== 'All' && category !== cat ? 'opacity-45' : 'opacity-100'
                }`}
              >
                <span
                  className="w-2.5 h-2.5 rounded-xs inline-block"
                  style={{ backgroundColor: CATEGORY_COLOR_MAP[cat] }}
                />
                <span>{cat}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Main View */}
        {isLoading ? (
          <div className="h-[520px] rounded-lg civic-skeleton border border-white/[0.08]" />
        ) : filteredIssues.length === 0 ? (
          <div className="bg-[#191E19] border border-white/[0.09] rounded-lg p-12 text-center space-y-4">
            <h2 className="font-display text-xl font-semibold text-[#F1F3ED]">
              No matching civic issues found
            </h2>
            <p className="text-sm text-[#929B91] max-w-md mx-auto">
              Adjust your search terms or clear category and status filters to view all active reports.
            </p>
            <button
              type="button"
              onClick={() => {
                setCategory('All');
                setStatus('All');
                setSearch('');
              }}
              className="px-4 py-2 rounded-md bg-[#202820] border border-white/15 text-sm text-[#F1F3ED] hover:border-[#A8F36B]"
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
                className="lg:col-span-4 bg-[#191E19] border border-white/[0.09] rounded-lg overflow-hidden flex flex-col justify-between"
              >
                <div>
                  <div className="p-4 border-b border-white/[0.08] flex items-center justify-between">
                    <span className="font-mono text-xs text-[#A8F36B]">{activePanelIssue.id}</span>
                    <button
                      type="button"
                      onClick={() => setSelectedIssue(null)}
                      aria-label="Close detail panel"
                      className="p-1 text-[#929B91] hover:text-[#F1F3ED]"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="aspect-[16/9] bg-[#202820]">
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
                    <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-[#929B91]">
                      <span>{activePanelIssue.category}</span>
                      <span aria-hidden="true">·</span>
                      <span>{formatRelativeDate(activePanelIssue.createdAt)}</span>
                    </div>
                    <h2 className="font-display text-lg font-semibold text-[#F1F3ED]">
                      {activePanelIssue.title}
                    </h2>
                    <p className="text-sm text-[#929B91] leading-relaxed line-clamp-3">
                      {activePanelIssue.description}
                    </p>
                    <div className="pt-2 space-y-1.5 text-xs">
                      <div className="flex items-center justify-between">
                        <span className="text-[#929B91]">Status</span>
                        <StatusLabel status={activePanelIssue.status} />
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-[#929B91]">Priority</span>
                        <PriorityLabel priority={activePanelIssue.priority} />
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-[#929B91]">Location</span>
                        <span className="text-[#F1F3ED] text-right truncate max-w-[200px]">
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
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md bg-[#202820] border border-white/10 text-xs font-mono text-[#F1F3ED] hover:border-[#A8F36B]"
                  >
                    <ThumbsUp className="w-3.5 h-3.5 text-[#A8F36B]" aria-hidden="true" />
                    <span>{activePanelIssue.upvotes}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate(`/issues/${activePanelIssue.id}`)}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-md bg-[#A8F36B] text-[#101310] text-xs font-semibold hover:bg-[#b8f785]"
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
