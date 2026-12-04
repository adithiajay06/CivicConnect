import { useState } from 'react';
import { ArrowUpRight, MapPin, ThumbsUp, Wrench } from 'lucide-react';
import { useCivic } from '../context/CivicContext';
import { CATEGORY_COLOR_MAP, formatRelativeDate } from '../utils/civicLogic';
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
    <div className="w-full h-full bg-[#121714] civic-grid-bg flex flex-col items-center justify-center p-5 text-center border-b border-white/[0.06]">
      <div className="w-10 h-10 rounded-lg border border-[#A8F36B]/30 bg-[#181F1A] flex items-center justify-center mb-3">
        <Wrench className="w-4 h-4 text-[#A8F36B]" aria-hidden="true" />
      </div>
      <span className="font-mono text-xs text-[#F2F5EF]">{category}</span>
      <span className="font-mono text-[11px] text-[#9BA69A] mt-1">{neighborhood}</span>
    </div>
  );
}

export function IssueCard({ issue }: { issue: IssueReport }) {
  const { navigate } = useCivic();
  const [imgFailed, setImgFailed] = useState(false);
  const primaryImage = issue.images[0];
  const categoryColor = CATEGORY_COLOR_MAP[issue.category] || '#A8F36B';

  return (
    <article
      data-cursor="expand"
      className="group civic-surface border border-white/[0.08] hover:border-[#A8F36B]/45 rounded-xl overflow-hidden transition-all duration-200 hover:-translate-y-0.5 flex flex-col"
    >
      <div className="aspect-[4/3] w-full overflow-hidden bg-[#181F1A] relative">
        {primaryImage && !imgFailed ? (
          <>
            <img
              src={primaryImage}
              alt={`${issue.category} reported at ${issue.locationAddress}`}
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#0B0E0C]/85 via-transparent to-transparent pointer-events-none" />
          </>
        ) : (
          <IssueVisualFallback category={issue.category} neighborhood={issue.neighborhood} />
        )}
        <div className="absolute top-3 left-3 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#0B0E0C]/85 backdrop-blur-md border border-white/[0.12] font-mono text-[11px] text-[#F2F5EF]">
          <span
            className="w-2 h-2 rounded-full shrink-0"
            style={{ backgroundColor: categoryColor }}
            aria-hidden="true"
          />
          <span>{issue.category}</span>
        </div>
      </div>

      <div className="p-5 flex-1 flex flex-col justify-between gap-4">
        <div className="space-y-2.5">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-mono text-[#9BA69A]">
            <span className="text-[#A8F36B] font-medium">{issue.id}</span>
            <span aria-hidden="true">·</span>
            <span>{issue.neighborhood}</span>
            <span aria-hidden="true">·</span>
            <span>{formatRelativeDate(issue.createdAt)}</span>
          </div>

          <h3 className="font-display text-lg font-semibold text-[#F2F5EF] leading-snug group-hover:text-[#A8F36B] transition-colors">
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

          <p className="text-sm text-[#9BA69A] line-clamp-2 leading-relaxed">
            {issue.description}
          </p>
        </div>

        <div className="pt-3 border-t border-white/[0.07] space-y-3">
          <div className="flex items-center justify-between gap-2 text-xs text-[#9BA69A]">
            <span className="inline-flex items-center gap-1.5 truncate">
              <MapPin className="w-3.5 h-3.5 text-[#A8F36B] shrink-0" aria-hidden="true" />
              <span className="truncate">{issue.locationAddress}</span>
            </span>
            <span className="font-mono shrink-0 inline-flex items-center gap-1 text-[#F2F5EF]">
              <ThumbsUp className="w-3 h-3 text-[#A8F36B]" aria-hidden="true" />
              {issue.upvotes}
            </span>
          </div>

          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 flex-wrap">
              <StatusLabel status={issue.status} />
              <PriorityLabel priority={issue.priority} />
            </div>
            <button
              type="button"
              onClick={() => navigate(`/issues/${issue.id}`)}
              aria-label={`Inspect details for ${issue.id}`}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#F2F5EF] group-hover:text-[#A8F36B] transition-colors whitespace-nowrap shrink-0"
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
