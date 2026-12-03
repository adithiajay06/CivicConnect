import { CheckCircle2, Clock, Compass, Eye, Wrench } from 'lucide-react';
import type { IssuePriority, IssueStatus } from '../types/civic';

export function StatusLabel({ status }: { status: IssueStatus }) {
  const config: Record<
    IssueStatus,
    { colorClass: string; Icon: typeof Clock }
  > = {
    Submitted: { colorClass: 'text-[#929B91]', Icon: Clock },
    'Under Review': { colorClass: 'text-amber-400', Icon: Eye },
    Assigned: { colorClass: 'text-sky-400', Icon: Compass },
    'In Progress': { colorClass: 'text-[#A8F36B]', Icon: Wrench },
    Resolved: { colorClass: 'text-emerald-400', Icon: CheckCircle2 },
  };

  const { colorClass, Icon } = config[status];

  return (
    <span className={`inline-flex items-center gap-1.5 text-xs font-mono font-medium whitespace-nowrap ${colorClass}`}>
      <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      <span>{status}</span>
    </span>
  );
}

export function PriorityLabel({ priority }: { priority: IssuePriority }) {
  const colorMap: Record<IssuePriority, string> = {
    Low: 'text-[#929B91]',
    Medium: 'text-[#F1F3ED]',
    High: 'text-amber-400',
    Critical: 'text-rose-400',
  };

  return (
    <span className={`font-mono text-xs font-medium whitespace-nowrap ${colorMap[priority]}`}>
      {priority} Priority
    </span>
  );
}
