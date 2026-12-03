import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Building2,
  Calendar,
  CheckCircle2,
  MapPin,
  Send,
  ThumbsUp,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCivic } from '../context/CivicContext';
import { ISSUE_STATUSES, formatRelativeDate, getStatusProgressIndex } from '../utils/civicLogic';
import { IssueVisualFallback } from '../components/IssueCard';
import { LeafletMap } from '../components/LeafletMap';
import { PriorityLabel, StatusLabel } from '../components/StatusBadge';
import { Footer } from '../components/Footer';

export function IssueDetailsPage({ issueId }: { issueId: string }) {
  const { user, demoLogin } = useAuth();
  const { issues, isLoading, navigate, upvoteIssue, addCitizenUpdate } = useCivic();
  const [updateText, setUpdateText] = useState('');
  const [posting, setPosting] = useState(false);
  const [postError, setPostError] = useState<string | null>(null);
  const [imgFailed, setImgFailed] = useState(false);

  const issue = useMemo(() => issues.find((i) => i.id === issueId), [issues, issueId]);

  const handlePostUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!issue || !updateText.trim()) return;
    setPostError(null);
    setPosting(true);
    try {
      await addCitizenUpdate(issue.id, updateText.trim());
      setUpdateText('');
    } catch (err) {
      setPostError(err instanceof Error ? err.message : 'Unable to post update.');
    } finally {
      setPosting(false);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#101310] max-w-[1200px] mx-auto px-4 sm:px-6 py-12 space-y-6">
        <div className="h-10 w-64 rounded civic-skeleton" />
        <div className="h-[420px] rounded-lg civic-skeleton" />
      </div>
    );
  }

  if (!issue) {
    return (
      <div className="min-h-screen bg-[#101310] text-[#F1F3ED] flex flex-col">
        <main className="flex-1 max-w-[780px] mx-auto px-4 py-20 text-center space-y-4">
          <h1 className="font-display text-3xl font-bold">Issue Not Found</h1>
          <p className="text-sm text-[#929B91]">
            Ticket {issueId} could not be located in the active civic ledger.
          </p>
          <button
            type="button"
            onClick={() => navigate('/explore')}
            className="px-5 py-2.5 rounded-md bg-[#A8F36B] text-[#101310] text-sm font-semibold"
          >
            Return to Issue Explorer
          </button>
        </main>
        <Footer />
      </div>
    );
  }

  const currentStageIdx = getStatusProgressIndex(issue.status);
  const canPostUpdate =
    user && (user.role === 'admin' || user.id === issue.reporterId);

  return (
    <div className="min-h-screen bg-[#101310] text-[#F1F3ED] flex flex-col">
      <main className="flex-1 max-w-[1280px] w-full mx-auto px-4 sm:px-6 py-10 space-y-8">
        <div>
          <button
            type="button"
            onClick={() => navigate('/explore')}
            className="inline-flex items-center gap-1.5 text-xs font-mono text-[#929B91] hover:text-[#A8F36B] mb-4"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Back to Explore Issues</span>
          </button>

          <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-6 border-b border-white/[0.09] pb-6">
            <div className="space-y-3 max-w-3xl">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-mono text-[#929B91]">
                <span className="text-[#A8F36B] font-semibold">{issue.id}</span>
                <span aria-hidden="true">·</span>
                <span>{issue.category}</span>
                <span aria-hidden="true">·</span>
                <span>{issue.neighborhood}</span>
                <span aria-hidden="true">·</span>
                <StatusLabel status={issue.status} />
                <span aria-hidden="true">·</span>
                <PriorityLabel priority={issue.priority} />
              </div>

              <h1
                className="font-display text-2xl sm:text-4xl font-bold text-[#F1F3ED]"
                style={{ textWrap: 'balance' }}
              >
                {issue.title}
              </h1>
            </div>

            <div className="flex items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={() => upvoteIssue(issue.id)}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-md bg-[#191E19] border border-white/[0.12] hover:border-[#A8F36B] text-sm font-mono text-[#F1F3ED]"
              >
                <ThumbsUp className="w-4 h-4 text-[#A8F36B]" aria-hidden="true" />
                <span>Confirm Issue ({issue.upvotes})</span>
              </button>
            </div>
          </div>
        </div>

        {/* Status Progression Bar */}
        <section
          aria-label="Resolution progress stages"
          className="bg-[#191E19] border border-white/[0.09] rounded-lg p-5 sm:p-6"
        >
          <p className="font-mono text-xs text-[#929B91] mb-4">Resolution Pipeline</p>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            {ISSUE_STATUSES.map((stage, idx) => {
              const reached = idx <= currentStageIdx;
              const current = idx === currentStageIdx;
              return (
                <div
                  key={stage}
                  className={`p-3 rounded-md border ${
                    current
                      ? 'bg-[#202820] border-[#A8F36B] text-[#F1F3ED]'
                      : reached
                        ? 'bg-[#101310] border-[#A8F36B]/35 text-[#A8F36B]'
                        : 'bg-[#101310] border-white/[0.06] text-[#929B91]'
                  }`}
                >
                  <div className="flex items-center justify-between font-mono text-[11px] mb-1">
                    <span>0{idx + 1}</span>
                    {reached && <CheckCircle2 className="w-3.5 h-3.5 text-[#A8F36B]" aria-hidden="true" />}
                  </div>
                  <p className="text-xs font-medium">{stage}</p>
                </div>
              );
            })}
          </div>
        </section>

        {/* Main 2-Column Content */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-7 space-y-8">
            {/* Evidence Photo */}
            <div className="rounded-lg overflow-hidden border border-white/[0.09] bg-[#191E19] aspect-[16/10]">
              {issue.images[0] && !imgFailed ? (
                <img
                  src={issue.images[0]}
                  alt={`${issue.category} evidence at ${issue.locationAddress}`}
                  referrerPolicy="no-referrer"
                  onError={() => setImgFailed(true)}
                  className="w-full h-full object-cover"
                />
              ) : (
                <IssueVisualFallback category={issue.category} neighborhood={issue.neighborhood} />
              )}
            </div>

            {/* Narrative & Metadata */}
            <div className="bg-[#191E19] border border-white/[0.09] rounded-lg p-6 space-y-5">
              <div>
                <h2 className="font-display text-lg font-semibold text-[#F1F3ED] mb-2">
                  Citizen Field Description
                </h2>
                <p className="text-sm text-[#D7DCD3] leading-relaxed">{issue.description}</p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4 border-t border-white/[0.08] text-xs">
                <div className="space-y-1">
                  <span className="font-mono text-[#929B91] flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-[#A8F36B]" aria-hidden="true" />
                    <span>Location</span>
                  </span>
                  <p className="text-[#F1F3ED]">{issue.locationAddress}</p>
                </div>
                <div className="space-y-1">
                  <span className="font-mono text-[#929B91] flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 text-[#A8F36B]" aria-hidden="true" />
                    <span>Reported</span>
                  </span>
                  <p className="text-[#F1F3ED] font-mono">
                    {new Date(issue.createdAt).toLocaleDateString('en-US', {
                      month: 'short',
                      day: 'numeric',
                      year: 'numeric',
                    })}
                  </p>
                </div>
                <div className="space-y-1">
                  <span className="font-mono text-[#929B91] flex items-center gap-1.5">
                    <Building2 className="w-3.5 h-3.5 text-[#A8F36B]" aria-hidden="true" />
                    <span>Assigned Division</span>
                  </span>
                  <p className="text-[#F1F3ED]">
                    {issue.assignedDepartment || 'Pending Triage'}
                  </p>
                </div>
              </div>
            </div>

            {/* Citizen Updates Section */}
            <div className="bg-[#191E19] border border-white/[0.09] rounded-lg p-6 space-y-4">
              <h2 className="font-display text-lg font-semibold text-[#F1F3ED]">
                Citizen Follow-Up Updates
              </h2>

              {issue.citizenUpdates.length === 0 ? (
                <p className="text-sm text-[#929B91]">No follow-up citizen updates posted yet.</p>
              ) : (
                <div className="space-y-3">
                  {issue.citizenUpdates.map((upd) => (
                    <div
                      key={upd.id}
                      className="p-3.5 rounded-md bg-[#101310] border border-white/[0.07]"
                    >
                      <div className="flex items-center justify-between text-xs font-mono text-[#929B91] mb-1">
                        <span className="text-[#F1F3ED]">{upd.authorName}</span>
                        <span>{formatRelativeDate(upd.timestamp)}</span>
                      </div>
                      <p className="text-sm text-[#D7DCD3]">{upd.message}</p>
                    </div>
                  ))}
                </div>
              )}

              {canPostUpdate ? (
                <form onSubmit={handlePostUpdate} className="pt-2 space-y-2">
                  <label htmlFor="citizen-update-msg" className="sr-only">
                    Add follow-up update
                  </label>
                  <div className="flex gap-2">
                    <input
                      id="citizen-update-msg"
                      type="text"
                      value={updateText}
                      onChange={(e) => setUpdateText(e.target.value)}
                      placeholder="Add an on-site update or observation..."
                      className="flex-1 bg-[#101310] border border-white/[0.12] rounded-md px-3.5 py-2.5 text-sm text-[#F1F3ED] placeholder:text-[#929B91] focus:outline-none focus:border-[#A8F36B]"
                    />
                    <button
                      type="submit"
                      disabled={posting || !updateText.trim()}
                      className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-md bg-[#A8F36B] text-[#101310] text-xs font-semibold hover:bg-[#b8f785] disabled:opacity-40"
                    >
                      <Send className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Post</span>
                    </button>
                  </div>
                  {postError && <p className="text-xs text-rose-400">{postError}</p>}
                </form>
              ) : (
                <div className="pt-2 text-xs text-[#929B91]">
                  {user
                    ? 'Only the reporting citizen or municipal administrators can post updates on this ticket.'
                    : (
                      <button
                        type="button"
                        onClick={() => demoLogin('citizen')}
                        className="text-[#A8F36B] hover:underline"
                      >
                        Sign in as Demo Citizen to add updates on your reports
                      </button>
                    )}
                </div>
              )}
            </div>
          </div>

          {/* Right Column: Progress Timeline + Location Map */}
          <div className="lg:col-span-5 space-y-6">
            <div className="bg-[#191E19] border border-white/[0.09] rounded-lg p-6 space-y-5">
              <h2 className="font-display text-lg font-semibold text-[#F1F3ED]">
                Progress Timeline
              </h2>
              <ol className="space-y-5">
                {issue.statusHistory.map((entry, idx) => (
                  <li key={entry.id} className="relative pl-6">
                    {idx < issue.statusHistory.length - 1 && (
                      <span
                        aria-hidden="true"
                        className="absolute left-[7px] top-5 bottom-[-20px] w-px bg-white/[0.12]"
                      />
                    )}
                    <span
                      aria-hidden="true"
                      className={`absolute left-0 top-1 w-3.5 h-3.5 rounded-full border-2 ${
                        idx === issue.statusHistory.length - 1
                          ? 'bg-[#A8F36B] border-[#A8F36B]'
                          : 'bg-[#101310] border-[#A8F36B]/70'
                      }`}
                    />
                    <div className="space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-display text-sm font-semibold text-[#F1F3ED]">
                          {entry.status}
                        </span>
                        <span className="font-mono text-[11px] text-[#929B91]">
                          {new Date(entry.timestamp).toLocaleString('en-US', {
                            month: 'short',
                            day: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </span>
                      </div>
                      <p className="text-xs text-[#D7DCD3] leading-relaxed">{entry.note}</p>
                      <p className="font-mono text-[11px] text-[#929B91]">
                        Recorded by {entry.actorName}
                      </p>
                    </div>
                  </li>
                ))}
              </ol>
            </div>

            {issue.adminNotes.length > 0 && (
              <div className="bg-[#191E19] border border-white/[0.09] rounded-lg p-6 space-y-3">
                <h2 className="font-display text-base font-semibold text-[#F1F3ED]">
                  Department Dispatch Notes
                </h2>
                <ul className="space-y-2 text-xs text-[#D7DCD3]">
                  {issue.adminNotes.map((note, idx) => (
                    <li
                      key={idx}
                      className="p-3 rounded bg-[#101310] border border-white/[0.07]"
                    >
                      {note}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="space-y-2">
              <span className="font-mono text-xs text-[#929B91] block">
                Exact Coordinates: {issue.latitude.toFixed(5)}, {issue.longitude.toFixed(5)}
              </span>
              <LeafletMap
                issues={[issue]}
                selectedIssueId={issue.id}
                center={[issue.latitude, issue.longitude]}
                zoom={15}
                heightClass="h-[260px]"
              />
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
