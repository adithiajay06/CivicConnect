import { useState } from 'react';
import { ArrowUpRight, MapPin, ThumbsUp, Wrench } from 'lucide-react';
import { useCivic } from '../context/CivicContext';
import { formatRelativeDate } from '../utils/civicLogic';
import type { IssueReport } from '../types/civic';
import { PriorityLabel, StatusLabel } from './StatusBadge';

export function IssueVisualFallback({
  category,
  neighborhood,
}: {
  category: string;
  neighborhood: string;
}) {
  return (
    <div className="w-full h-full bg-[#191E19] civic-grid-bg flex flex-col items-center justify-center p-5 text-center border-b border-white/[0.06]">
      <div className="w-10 h-10 rounded-md border border-[#A8F36B]/30 bg-[#202820] flex items-center justify-center mb-3">
        <Wrench className="w-4 h-4 text-[#A8F36B]" aria-hidden="true" />
      </div>
      <span className="font-mono text-xs text-[#F1F3ED]">{category}</span>
      <span className="font-mono text-[11px] text-[#929B91] mt-1">{neighborhood}</span>
    </div>
  );
}

export function IssueCard({ issue }: { issue: IssueReport }) {
  const { navigate } = useCivic();
  const [imgFailed, setImgFailed] = useState(false);
  const primaryImage = issue.images[0];

  return (
    <article
      data-cursor="expand"
      className="group bg-[#191E19] border border-white/[0.09] hover:border-[#A8F36B]/45 rounded-lg overflow-hidden transition-colors duration-200 flex flex-col"
    >
      <div className="aspect-[4/3] w-full overflow-hidden bg-[#202820] relative">
        {primaryImage && !imgFailed ? (
          <>
            <img
              src={primaryImage}
              alt={`${issue.category} reported at ${issue.locationAddress}`}
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#101310]/80 via-transparent to-transparent pointer-events-none" />
          </>
        ) : (
          <IssueVisualFallback category={issue.category} neighborhood={issue.neighborhood} />
        )}
      </div>

      <div className="p-5 flex-1 flex flex-col justify-between gap-4">
        <div className="space-y-2.5">
          {/* Clean unboxed metadata */}
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-mono text-[#929B91]">
            <span className="text-[#A8F36B]">{issue.id}</span>
            <span aria-hidden="true">·</span>
            <span>{issue.category}</span>
            <span aria-hidden="true">·</span>
            <span>{formatRelativeDate(issue.createdAt)}</span>
          </div>

          <h3 className="font-display text-lg font-semibold text-[#F1F3ED] leading-snug group-hover:text-[#A8F36B] transition-colors">
            <a
              href={`/issues/${issue.id}`}
              onClick={(e) => {
                e.preventDefault();
                navigate(`/issues/${issue.id}`);
              }}
              className="focus-visible:outline-none focus-visible:underline"
            >
              {issue.title}
            </a>
          </h3>

          <p className="text-sm text-[#929B91] line-clamp-2 leading-relaxed">
            {issue.description}
          </p>
        </div>

        <div className="pt-3 border-t border-white/[0.07] space-y-3">
          <div className="flex items-center justify-between gap-2 text-xs text-[#929B91]">
            <span className="inline-flex items-center gap-1.5 truncate">
              <MapPin className="w-3.5 h-3.5 text-[#A8F36B] shrink-0" aria-hidden="true" />
              <span className="truncate">{issue.locationAddress}</span>
            </span>
            <span className="font-mono shrink-0 inline-flex items-center gap-1">
              <ThumbsUp className="w-3 h-3" aria-hidden="true" />
              {issue.upvotes}
            </span>
          </div>

          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-3">
              <StatusLabel status={issue.status} />
              <span className="text-white/20" aria-hidden="true">/</span>
              <PriorityLabel priority={issue.priority} />
            </div>
            <button
              type="button"
              onClick={() => navigate(`/issues/${issue.id}`)}
              aria-label={`Inspect details for ${issue.id}`}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#F1F3ED] group-hover:text-[#A8F36B] transition-colors whitespace-nowrap shrink-0"
            >
              <span>Inspect</span>
              <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}
