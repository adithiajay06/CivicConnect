import { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  Compass,
  MapPin,
  ShieldCheck,
  Wrench,
} from 'lucide-react';
import { useCivic } from '../context/CivicContext';
import { computeDashboardMetrics, formatRelativeDate } from '../utils/civicLogic';
import { AnimatedCounter } from '../components/AnimatedCounter';
import { IssueCard } from '../components/IssueCard';
import { MagneticButton } from '../components/MagneticButton';
import { StatusLabel } from '../components/StatusBadge';
import { Footer } from '../components/Footer';

const MAP_NODES = [
  { id: 'CC-2026-1048', x: '28%', y: '34%' },
  { id: 'CC-2026-1047', x: '66%', y: '28%' },
  { id: 'CC-2026-1046', x: '42%', y: '64%' },
  { id: 'CC-2026-1045', x: '21%', y: '52%' },
  { id: 'CC-2026-1044', x: '74%', y: '58%' },
  { id: 'CC-2026-1043', x: '52%', y: '44%' },
];

export function LandingPage() {
  const { issues, isLoading, navigate } = useCivic();
  const metrics = useMemo(() => computeDashboardMetrics(issues), [issues]);
  const [activeNodeId, setActiveNodeId] = useState<string>('CC-2026-1048');

  const activeHeroIssue = useMemo(() => {
    return issues.find((i) => i.id === activeNodeId) ?? issues[0];
  }, [issues, activeNodeId]);

  const featuredIssues = useMemo(() => {
    return issues.filter((i) => i.images.length > 0).slice(0, 5);
  }, [issues]);

  return (
    <div className="min-h-screen bg-[#0B0E0C] text-[#F2F5EF]">
      {/* HERO SECTION */}
      <section className="relative border-b border-white/[0.08] civic-grid-bg overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-40 right-0 w-[560px] h-[560px] rounded-full opacity-25 blur-3xl"
          style={{
            background: 'radial-gradient(circle, rgba(168,243,107,0.32) 0%, transparent 70%)',
          }}
        />

        <div className="max-w-[1360px] mx-auto px-4 sm:px-6 pt-12 pb-16 lg:pt-16 lg:pb-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
            {/* Hero Left Copy */}
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
              className="lg:col-span-5 flex flex-col justify-between gap-8"
            >
              <div className="space-y-6">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#121714] border border-white/[0.1]">
                  <span className="w-2 h-2 rounded-full bg-[#A8F36B] animate-pulse" aria-hidden="true" />
                  <span className="civic-eyebrow">CIVICCONNECT · Your City. Your Voice.</span>
                </div>

                <h1
                  className="font-display font-bold tracking-tight leading-[0.96] text-[#F2F5EF]"
                  style={{ fontSize: 'clamp(2.5rem, 4.7vw, 4.5rem)', textWrap: 'balance' }}
                >
                  THE CITY
                  <br />
                  IS OUR
                  <br />
                  <span className="text-[#A8F36B]">RESPONSIBILITY.</span>
                </h1>

                <p className="text-base sm:text-lg text-[#9BA69A] max-w-md leading-relaxed">
                  Small actions. Stronger communities. A better city starts when someone speaks up.
                </p>

                <div className="flex flex-wrap items-center gap-3 pt-2">
                  <MagneticButton variant="primary" onClick={() => navigate('/report')}>
                    <span>Report an Issue</span>
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </MagneticButton>
                  <MagneticButton variant="secondary" onClick={() => navigate('/explore')}>
                    <span>Explore City Reports</span>
                  </MagneticButton>
                </div>
              </div>

              {/* Recent Community Activity Digest */}
              <div className="pt-6 border-t border-white/[0.08] space-y-3">
                <div className="flex items-center justify-between text-xs font-mono text-[#9BA69A]">
                  <span>Recent Neighborhood Activity</span>
                  <button
                    type="button"
                    onClick={() => navigate('/explore')}
                    className="text-[#A8F36B] hover:underline"
                  >
                    View Ledger →
                  </button>
                </div>
                <div className="space-y-2">
                  {issues.slice(0, 2).map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => navigate(`/issues/${item.id}`)}
                      className="w-full text-left flex items-center justify-between gap-3 py-2.5 px-3.5 rounded-lg bg-[#121714] border border-white/[0.08] hover:border-[#A8F36B]/45 transition-colors"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-medium text-[#F2F5EF] truncate">{item.title}</p>
                        <p className="font-mono text-[11px] text-[#9BA69A] truncate mt-0.5">
                          {item.id} · {item.neighborhood} · {formatRelativeDate(item.updatedAt)}
                        </p>
                      </div>
                      <StatusLabel status={item.status} />
                    </button>
                  ))}
                </div>
              </div>
            </motion.div>

            {/* Hero Right Interactive City Map Visual */}
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
              className="lg:col-span-7 flex flex-col"
            >
              <div className="relative flex-1 min-h-[420px] lg:min-h-[500px] rounded-xl border border-white/[0.09] civic-surface overflow-hidden flex flex-col justify-between p-5 sm:p-6">
                {/* Architectural Vector City Grid */}
                <svg
                  aria-hidden="true"
                  viewBox="0 0 800 500"
                  className="absolute inset-0 w-full h-full object-cover opacity-55 pointer-events-none"
                  preserveAspectRatio="xMidYMid slice"
                >
                  <defs>
                    <pattern id="minorGrid" width="40" height="40" patternUnits="userSpaceOnUse">
                      <path
                        d="M 40 0 L 0 0 0 40"
                        fill="none"
                        stroke="rgba(255,255,255,0.04)"
                        strokeWidth="1"
                      />
                    </pattern>
                  </defs>
                  <rect width="800" height="500" fill="url(#minorGrid)" />
                  <path
                    d="M 0 380 Q 190 340, 340 400 T 720 350 L 800 370 L 800 500 L 0 500 Z"
                    fill="rgba(168, 243, 107, 0.035)"
                    stroke="rgba(168, 243, 107, 0.16)"
                    strokeWidth="1.2"
                  />
                  <path
                    d="M 40 120 L 760 160 M 140 20 L 210 470 M 430 15 L 400 480 M 610 30 L 650 470 M 30 270 L 770 245"
                    stroke="rgba(242, 245, 239, 0.11)"
                    strokeWidth="2"
                    fill="none"
                  />
                  <polygon
                    points="220,130 415,140 405,255 210,260"
                    fill="rgba(168,243,107,0.03)"
                    stroke="rgba(255,255,255,0.08)"
                    strokeDasharray="4 4"
                  />
                  <polygon
                    points="425,142 620,152 635,250 415,255"
                    fill="rgba(255,255,255,0.015)"
                    stroke="rgba(255,255,255,0.08)"
                    strokeDasharray="4 4"
                  />
                </svg>

                {/* Top Map Header */}
                <div className="relative z-10 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="font-mono text-xs text-[#F2F5EF] flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-[#A8F36B]" aria-hidden="true" />
                      <span>Metro Infrastructure Grid</span>
                    </p>
                    <p className="font-mono text-[11px] text-[#9BA69A] mt-0.5">
                      Select any marker to inspect active dispatch status
                    </p>
                  </div>
                  <div className="bg-[#0B0E0C]/90 border border-white/[0.1] rounded-full px-3.5 py-1.5 font-mono text-xs text-[#A8F36B]">
                    {metrics.total - metrics.resolved} Open · {metrics.resolved} Resolved
                  </div>
                </div>

                {/* Interactive Floating Issue Markers */}
                <div className="relative flex-1 my-4 min-h-[220px]">
                  {MAP_NODES.map((node) => {
                    const issue = issues.find((i) => i.id === node.id);
                    if (!issue) return null;
                    const isSelected = activeHeroIssue?.id === issue.id;
                    return (
                      <button
                        key={node.id}
                        type="button"
                        onClick={() => setActiveNodeId(issue.id)}
                        style={{ left: node.x, top: node.y }}
                        aria-label={`Preview ${issue.id} ${issue.category}`}
                        className={`absolute -translate-x-1/2 -translate-y-1/2 transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A8F36B] rounded-md px-2.5 py-1.5 border text-left ${
                          isSelected
                            ? 'z-20 scale-105 bg-[#A8F36B] text-[#0B0E0C] border-[#A8F36B] shadow-[0_0_24px_rgba(168,243,107,0.45)]'
                            : 'z-10 bg-[#0B0E0C]/95 text-[#F2F5EF] border-white/20 hover:border-[#A8F36B]'
                        }`}
                      >
                        <div className="flex items-center gap-1.5 font-mono text-[11px] font-medium whitespace-nowrap">
                          <MapPin className="w-3 h-3 shrink-0" aria-hidden="true" />
                          <span>{issue.neighborhood}</span>
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* Bottom Animated Statistics & Selected Marker Preview */}
                <div className="relative z-10 grid grid-cols-1 sm:grid-cols-12 gap-4 bg-[#0B0E0C]/95 backdrop-blur-md border border-white/[0.1] rounded-lg p-4">
                  {activeHeroIssue ? (
                    <div className="sm:col-span-8 space-y-1.5 min-w-0">
                      <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-[#9BA69A]">
                        <span className="text-[#A8F36B] font-semibold">{activeHeroIssue.id}</span>
                        <span aria-hidden="true">·</span>
                        <span>{activeHeroIssue.category}</span>
                        <span aria-hidden="true">·</span>
                        <StatusLabel status={activeHeroIssue.status} />
                      </div>
                      <p className="font-display font-semibold text-sm text-[#F2F5EF] truncate">
                        {activeHeroIssue.title}
                      </p>
                      <p className="text-xs text-[#9BA69A] truncate">
                        {activeHeroIssue.locationAddress} —{' '}
                        {activeHeroIssue.assignedDepartment || 'Pending Routing'}
                      </p>
                    </div>
                  ) : (
                    <div className="sm:col-span-8 h-14 rounded civic-skeleton" />
                  )}

                  <div className="sm:col-span-4 flex sm:flex-col items-center sm:items-end justify-between gap-2 border-t sm:border-t-0 sm:border-l border-white/[0.08] pt-3 sm:pt-0 sm:pl-4">
                    <div className="text-left sm:text-right">
                      <span className="block font-mono text-[11px] text-[#9BA69A]">
                        Avg Resolution
                      </span>
                      <span className="font-mono text-base font-semibold text-[#F2F5EF]">
                        <AnimatedCounter value={metrics.avgResolutionHours} decimals={1} suffix="h" />
                      </span>
                    </div>
                    {activeHeroIssue && (
                      <button
                        type="button"
                        onClick={() => navigate(`/issues/${activeHeroIssue.id}`)}
                        className="inline-flex items-center gap-1 text-xs font-medium text-[#A8F36B] hover:underline whitespace-nowrap"
                      >
                        <span>Inspect Report</span>
                        <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </motion.div>
          </div>

          {/* 4-COLUMN LIVE COUNTERS STRIP */}
          <div className="mt-10 grid grid-cols-2 lg:grid-cols-4 gap-px bg-white/[0.08] border border-white/[0.08] rounded-xl overflow-hidden shadow-lg">
            <div className="bg-[#121714] p-5 sm:p-6">
              <p className="font-mono text-xs text-[#9BA69A]">Live Reported Issues</p>
              <p className="mt-2 font-display text-3xl sm:text-4xl font-bold text-[#F2F5EF]">
                <AnimatedCounter value={metrics.total} />
              </p>
              <p className="mt-1 text-xs text-[#6C776C]">Logged in active municipal ledger</p>
            </div>
            <div className="bg-[#121714] p-5 sm:p-6">
              <p className="font-mono text-xs text-[#9BA69A]">Resolved Issues</p>
              <p className="mt-2 font-display text-3xl sm:text-4xl font-bold text-[#A8F36B]">
                <AnimatedCounter value={metrics.resolved} />
              </p>
              <p className="mt-1 text-xs text-[#6C776C]">Verified field completions</p>
            </div>
            <div className="bg-[#121714] p-5 sm:p-6">
              <p className="font-mono text-xs text-[#9BA69A]">Active Neighborhoods</p>
              <p className="mt-2 font-display text-3xl sm:text-4xl font-bold text-[#F2F5EF]">
                <AnimatedCounter value={metrics.activeNeighborhoods} />
              </p>
              <p className="mt-1 text-xs text-[#6C776C]">Districts covered by city crews</p>
            </div>
            <div className="bg-[#121714] p-5 sm:p-6">
              <p className="font-mono text-xs text-[#9BA69A]">Community Participation</p>
              <p className="mt-2 font-display text-3xl sm:text-4xl font-bold text-[#F2F5EF]">
                <AnimatedCounter value={metrics.totalParticipation} />
              </p>
              <p className="mt-1 text-xs text-[#6C776C]">Reports and resident confirmations</p>
            </div>
          </div>
        </div>
      </section>

      {/* EDITORIAL 3-STEP WORKFLOW */}
      <section id="how-it-works" className="border-b border-white/[0.08] bg-[#0B0E0C]">
        <div className="max-w-[1360px] mx-auto px-4 sm:px-6 py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-end mb-12">
            <div className="lg:col-span-7">
              <p className="civic-eyebrow mb-3">Workflow Architecture</p>
              <h2
                className="font-display text-3xl sm:text-4xl font-bold text-[#F2F5EF]"
                style={{ textWrap: 'balance' }}
              >
                From street-level observation to verified municipal repair.
              </h2>
            </div>
            <p className="lg:col-span-5 text-sm sm:text-base text-[#9BA69A] leading-relaxed">
              Every submission generates an immutable ticket identifier routed directly to the
              responsible city engineering or utilities division.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="civic-surface border border-white/[0.08] rounded-xl p-7 flex flex-col justify-between gap-6">
              <div>
                <span className="font-mono text-sm text-[#A8F36B]">01</span>
                <h3 className="font-display text-2xl font-bold text-[#F2F5EF] mt-3">Report.</h3>
                <p className="mt-3 text-sm text-[#9BA69A] leading-relaxed">
                  Pin exact street coordinates on the map, attach field photographs, and let
                  automated triage suggest the right municipal category and check for nearby duplicates.
                </p>
              </div>
              <div className="pt-4 border-t border-white/[0.07] flex items-center justify-between text-xs font-mono text-[#9BA69A]">
                <span>GPS Pin + Photo Evidence</span>
                <Compass className="w-4 h-4 text-[#A8F36B]" aria-hidden="true" />
              </div>
            </div>

            <div className="civic-surface border border-white/[0.08] rounded-xl p-7 flex flex-col justify-between gap-6">
              <div>
                <span className="font-mono text-sm text-[#A8F36B]">02</span>
                <h3 className="font-display text-2xl font-bold text-[#F2F5EF] mt-3">Track.</h3>
                <p className="mt-3 text-sm text-[#9BA69A] leading-relaxed">
                  Follow your unique CC-2026 ticket ID across every stage—Submitted, Under Review,
                  Assigned, and In Progress—with full timestamped department logs.
                </p>
              </div>
              <div className="pt-4 border-t border-white/[0.07] flex items-center justify-between text-xs font-mono text-[#9BA69A]">
                <span>Real-Time Status Timeline</span>
                <Wrench className="w-4 h-4 text-[#A8F36B]" aria-hidden="true" />
              </div>
            </div>

            <div className="civic-surface border border-white/[0.08] rounded-xl p-7 flex flex-col justify-between gap-6">
              <div>
                <span className="font-mono text-sm text-[#A8F36B]">03</span>
                <h3 className="font-display text-2xl font-bold text-[#F2F5EF] mt-3">Resolve.</h3>
                <p className="mt-3 text-sm text-[#9BA69A] leading-relaxed">
                  Field crews log completion notes, residents confirm repairs on-site, and city-wide
                  resolution metrics update publicly for neighborhood accountability.
                </p>
              </div>
              <div className="pt-4 border-t border-white/[0.07] flex items-center justify-between text-xs font-mono text-[#9BA69A]">
                <span>Closed-Loop Verification</span>
                <CheckCircle2 className="w-4 h-4 text-[#A8F36B]" aria-hidden="true" />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* FEATURED COMMUNITY ISSUES */}
      <section className="border-b border-white/[0.08] bg-[#0B0E0C]">
        <div className="max-w-[1360px] mx-auto px-4 sm:px-6 py-20">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <p className="civic-eyebrow mb-2">Active Public Ledger</p>
              <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#F2F5EF]">
                Featured Community Issues
              </h2>
            </div>
            <button
              type="button"
              onClick={() => navigate('/explore')}
              className="inline-flex items-center gap-2 text-sm font-medium text-[#A8F36B] hover:underline self-start sm:self-auto"
            >
              <span>Explore All {issues.length} Reports on Map</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          {isLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {[1, 2, 3].map((k) => (
                <div key={k} className="h-[360px] rounded-xl civic-skeleton border border-white/[0.07]" />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {featuredIssues.slice(0, 3).map((issue) => (
                <IssueCard key={issue.id} issue={issue} />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* ABOUT / CIVIC ACCOUNTABILITY SECTION */}
      <section id="about" className="bg-[#121714]">
        <div className="max-w-[1360px] mx-auto px-4 sm:px-6 py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-6 space-y-5">
              <p className="civic-eyebrow">About CIVICCONNECT</p>
              <h2
                className="font-display text-3xl sm:text-4xl font-bold text-[#F2F5EF]"
                style={{ textWrap: 'balance' }}
              >
                Built for cities that treat maintenance as shared infrastructure.
              </h2>
              <p className="text-sm sm:text-base text-[#9BA69A] leading-relaxed">
                Traditional 311 hotlines swallow complaints in opaque backlogs. CIVICCONNECT gives
                residents a transparent street-level record while equipping public works teams with
                structured triage, geospatial clustering, and direct department routing.
              </p>
              <div className="flex flex-wrap gap-3 pt-2">
                <MagneticButton variant="primary" onClick={() => navigate('/report')}>
                  <span>File a Report Now</span>
                </MagneticButton>
                <MagneticButton variant="secondary" onClick={() => navigate('/login')}>
                  <span>Citizen &amp; Admin Portals</span>
                </MagneticButton>
              </div>
            </div>

            <div className="lg:col-span-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="bg-[#0B0E0C] border border-white/[0.09] rounded-xl p-6 space-y-2.5">
                <ShieldCheck className="w-5 h-5 text-[#A8F36B]" aria-hidden="true" />
                <h3 className="font-display font-semibold text-base text-[#F2F5EF]">
                  Role-Verified Access
                </h3>
                <p className="text-xs text-[#9BA69A] leading-relaxed">
                  Citizens control their own submissions and follow-up updates; municipal admins
                  manage cross-department dispatch and resolution logs.
                </p>
              </div>
              <div className="bg-[#0B0E0C] border border-white/[0.09] rounded-xl p-6 space-y-2.5">
                <MapPin className="w-5 h-5 text-[#A8F36B]" aria-hidden="true" />
                <h3 className="font-display font-semibold text-base text-[#F2F5EF]">
                  Coordinate Precision
                </h3>
                <p className="text-xs text-[#9BA69A] leading-relaxed">
                  OpenStreetMap pin placement eliminates vague intersection descriptions so field
                  trucks arrive at the exact curb, pole, or drain.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}
