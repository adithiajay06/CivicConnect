import { CheckCircle2, Clock, Compass, Eye, Wrench } from 'lucide-react';
import type { IssuePriority, IssueStatus } from '../types/civic';

export function StatusLabel({ status }: { status: IssueStatus }) {
  const config: Record<
    IssueStatus,
    { colorClass: string; pillClass: string; dotClass: string; Icon: typeof Clock }
  > = {
    Submitted: {
      colorClass: 'text-[#B5BFB4]',
      pillClass: 'bg-white/[0.04] border-white/[0.1]',
      dotClass: 'bg-[#9BA69A]',
      Icon: Clock,
    },
    'Under Review': {
      colorClass: 'text-amber-300',
      pillClass: 'bg-amber-400/10 border-amber-400/25',
      dotClass: 'bg-amber-400',
      Icon: Eye,
    },
    Assigned: {
      colorClass: 'text-sky-300',
      pillClass: 'bg-sky-400/10 border-sky-400/25',
      dotClass: 'bg-sky-400',
      Icon: Compass,
    },
    'In Progress': {
      colorClass: 'text-[#A8F36B]',
      pillClass: 'bg-[#A8F36B]/10 border-[#A8F36B]/30',
      dotClass: 'bg-[#A8F36B]',
      Icon: Wrench,
    },
    Resolved: {
      colorClass: 'text-emerald-300',
      pillClass: 'bg-emerald-400/10 border-emerald-400/25',
      dotClass: 'bg-emerald-400',
      Icon: CheckCircle2,
    },
  };

  const { colorClass, pillClass, Icon } = config[status];

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full border text-[11px] font-mono font-medium whitespace-nowrap ${colorClass} ${pillClass}`}
    >
      <Icon className="w-3 h-3 shrink-0" aria-hidden="true" />
      <span>{status}</span>
    </span>
  );
}

export function PriorityLabel({ priority }: { priority: IssuePriority }) {
  const colorMap: Record<IssuePriority, string> = {
    Low: 'text-[#9BA69A] bg-white/[0.03] border-white/[0.08]',
    Medium: 'text-[#E5EAE2] bg-white/[0.05] border-white/[0.12]',
    High: 'text-amber-300 bg-amber-400/10 border-amber-400/25',
    Critical: 'text-rose-300 bg-rose-500/12 border-rose-500/30',
  };

  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded-full border font-mono text-[11px] font-medium whitespace-nowrap ${colorMap[priority]}`}
    >
      {priority}
    </span>
  );
}
