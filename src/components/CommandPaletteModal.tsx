import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Compass,
  FilePlus2,
  LayoutDashboard,
  Map as MapIcon,
  Search,
  Shield,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCivic } from '../context/CivicContext';
import { formatRelativeDate } from '../utils/civicLogic';
import { StatusLabel } from './StatusBadge';

interface CommandPaletteModalProps {
  open: boolean;
  onClose: () => void;
}

interface QuickAction {
  id: string;
  label: string;
  subtitle: string;
  path: string;
  Icon: typeof Compass;
}

export function CommandPaletteModal({ open, onClose }: CommandPaletteModalProps) {
  const { user } = useAuth();
  const { issues, navigate } = useCivic();
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (open) {
      setQuery('');
      setActiveIndex(0);
      const timer = setTimeout(() => inputRef.current?.focus(), 20);
      return () => clearTimeout(timer);
    }
  }, [open]);

  const quickActions: QuickAction[] = useMemo(() => {
    const base: QuickAction[] = [
      {
        id: 'action-report',
        label: 'Report an Infrastructure Issue',
        subtitle: 'File a new civic ticket with GPS pin & photo evidence',
        path: '/report',
        Icon: FilePlus2,
      },
      {
        id: 'action-explore',
        label: 'Explore City Atlas',
        subtitle: 'Browse interactive map and public issue ledger',
        path: '/explore',
        Icon: MapIcon,
      },
      {
        id: 'action-citizen',
        label: user?.role === 'citizen' ? 'Citizen Dashboard' : 'Citizen Portal / Sign In',
        subtitle: 'Track submitted reports, neighborhood watch & alerts',
        path: user?.role === 'citizen' ? '/citizen' : '/login',
        Icon: LayoutDashboard,
      },
      {
        id: 'action-admin',
        label: 'Municipal Admin Command Center',
        subtitle: 'Triage priority queue, dispatch crews & analytics',
        path: '/admin',
        Icon: Shield,
      },
    ];
    const q = query.trim().toLowerCase();
    if (!q) return base;
    return base.filter(
      (a) =>
        a.label.toLowerCase().includes(q) || a.subtitle.toLowerCase().includes(q)
    );
  }, [query, user]);

  const matchedIssues = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return issues.slice(0, 5);
    return issues
      .filter((issue) =>
        [
          issue.id,
          issue.title,
          issue.category,
          issue.neighborhood,
          issue.locationAddress,
          issue.status,
          issue.assignedDepartment ?? '',
        ]
          .join(' ')
          .toLowerCase()
          .includes(q)
      )
      .slice(0, 7);
  }, [issues, query]);

  const totalItems = matchedIssues.length + quickActions.length;

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  const handleSelectPath = (path: string) => {
    onClose();
    navigate(path);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      onClose();
      return;
    }
    if (totalItems === 0) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((prev) => (prev + 1) % totalItems);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((prev) => (prev - 1 + totalItems) % totalItems);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (activeIndex < matchedIssues.length) {
        handleSelectPath(`/issues/${matchedIssues[activeIndex].id}`);
      } else {
        const action = quickActions[activeIndex - matchedIssues.length];
        if (action) handleSelectPath(action.path);
      }
    }
  };

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Quick command and ticket search"
      className="fixed inset-0 z-50 flex items-start justify-center pt-[10vh] px-4 bg-black/75 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl bg-[#121714] border border-white/[0.14] rounded-xl shadow-[0_24px_80px_-16px_rgba(0,0,0,0.85)] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
        onKeyDown={handleKeyDown}
      >
        {/* Search Input Header */}
        <div className="flex items-center gap-3 px-4 py-3.5 border-b border-white/[0.09] bg-[#181F1A]/70">
          <Search className="w-4 h-4 text-[#A8F36B] shrink-0" aria-hidden="true" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search ticket ID (CC-2026-1048), street, neighborhood, or jump to page..."
            aria-label="Search civic issues and navigation commands"
            className="flex-1 bg-transparent text-sm text-[#F2F5EF] placeholder:text-[#6C776C] focus:outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              className="text-xs font-mono text-[#9BA69A] hover:text-[#F2F5EF] px-1.5 py-0.5 rounded bg-white/[0.05]"
            >
              Clear
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label="Close quick search"
            className="p-1 rounded-md text-[#9BA69A] hover:text-[#F2F5EF] hover:bg-white/[0.06]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Results Body */}
        <div className="max-h-[60vh] overflow-y-auto p-3 space-y-4">
          {/* Matching Tickets */}
          <div>
            <p className="px-2 pb-1.5 font-mono text-[11px] uppercase tracking-wider text-[#6C776C]">
              {query.trim() ? `Matching Tickets (${matchedIssues.length})` : 'Recent Civic Tickets'}
            </p>
            {matchedIssues.length === 0 ? (
              <p className="px-3 py-4 text-xs text-[#9BA69A]">
                No civic tickets match &ldquo;{query}&rdquo;.
              </p>
            ) : (
              <div className="space-y-1">
                {matchedIssues.map((issue, idx) => {
                  const selected = activeIndex === idx;
                  return (
                    <button
                      key={issue.id}
                      type="button"
                      onMouseEnter={() => setActiveIndex(idx)}
                      onClick={() => handleSelectPath(`/issues/${issue.id}`)}
                      className={`w-full text-left px-3 py-2.5 rounded-lg flex items-center justify-between gap-3 transition-colors ${
                        selected
                          ? 'bg-[#1F2821] border border-[#A8F36B]/35'
                          : 'border border-transparent hover:bg-white/[0.03]'
                      }`}
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 text-[11px] font-mono text-[#9BA69A]">
                          <span className="text-[#A8F36B] font-semibold">{issue.id}</span>
                          <span aria-hidden="true">·</span>
                          <span>{issue.neighborhood}</span>
                          <span aria-hidden="true">·</span>
                          <span>{formatRelativeDate(issue.updatedAt)}</span>
                        </div>
                        <p className="text-sm font-medium text-[#F2F5EF] truncate mt-0.5">
                          {issue.title}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <StatusLabel status={issue.status} />
                        <ArrowRight
                          className={`w-3.5 h-3.5 transition-opacity ${
                            selected ? 'text-[#A8F36B] opacity-100' : 'opacity-0'
                          }`}
                          aria-hidden="true"
                        />
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Quick Navigation */}
          {quickActions.length > 0 && (
            <div className="pt-2 border-t border-white/[0.07]">
              <p className="px-2 pb-1.5 font-mono text-[11px] uppercase tracking-wider text-[#6C776C]">
                Quick Navigation
              </p>
              <div className="space-y-1">
                {quickActions.map((action, idx) => {
                  const itemIndex = matchedIssues.length + idx;
                  const selected = activeIndex === itemIndex;
                  const Icon = action.Icon;
                  return (
                    <button
                      key={action.id}
                      type="button"
                      onMouseEnter={() => setActiveIndex(itemIndex)}
                      onClick={() => handleSelectPath(action.path)}
                      className={`w-full text-left px-3 py-2.5 rounded-lg flex items-center justify-between gap-3 transition-colors ${
                        selected
                          ? 'bg-[#1F2821] border border-[#A8F36B]/35'
                          : 'border border-transparent hover:bg-white/[0.03]'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-8 h-8 rounded-md bg-[#181F1A] border border-white/[0.09] flex items-center justify-center shrink-0">
                          <Icon className="w-4 h-4 text-[#A8F36B]" aria-hidden="true" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-[#F2F5EF] truncate">
                            {action.label}
                          </p>
                          <p className="text-xs text-[#9BA69A] truncate">{action.subtitle}</p>
                        </div>
                      </div>
                      <ArrowRight
                        className={`w-3.5 h-3.5 shrink-0 transition-opacity ${
                          selected ? 'text-[#A8F36B] opacity-100' : 'opacity-0'
                        }`}
                        aria-hidden="true"
                      />
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Footer Hints */}
        <div className="px-4 py-2.5 border-t border-white/[0.08] bg-[#0B0E0C]/80 flex items-center justify-between text-[11px] font-mono text-[#6C776C]">
          <div className="flex items-center gap-3">
            <span>↑↓ Navigate</span>
            <span>↵ Open</span>
            <span>ESC Close</span>
          </div>
          <span>CIVICCONNECT Quick Index</span>
        </div>
      </div>
    </div>
  );
}
