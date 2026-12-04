import { useEffect, useState } from 'react';
import { Bell, Menu, Search, Shield, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCivic } from '../context/CivicContext';
import { CommandPaletteModal } from './CommandPaletteModal';
import { MagneticButton } from './MagneticButton';

export function CivicLogoMark() {
  return (
    <svg
      width="22"
      height="22"
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className="shrink-0"
    >
      <rect x="2" y="2" width="20" height="20" rx="4" stroke="#A8F36B" strokeWidth="1.75" />
      <path d="M7 12H12V7" stroke="#F2F5EF" strokeWidth="1.75" strokeLinecap="square" />
      <rect x="13" y="13" width="4" height="4" rx="0.5" fill="#A8F36B" />
    </svg>
  );
}

export function Navbar() {
  const { user } = useAuth();
  const { currentPath, navigate, notifications, issues } = useCivic();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const go = (path: string) => {
    setMobileOpen(false);
    navigate(path);
  };

  const navLinkClass = (active: boolean) =>
    `text-sm font-medium transition-all whitespace-nowrap shrink-0 px-3 py-1.5 rounded-md ${
      active
        ? 'text-[#A8F36B] bg-[#A8F36B]/10 border border-[#A8F36B]/25'
        : 'text-[#9BA69A] border border-transparent hover:text-[#F2F5EF] hover:bg-white/[0.04]'
    }`;

  const isHome = currentPath === '/' || currentPath.startsWith('/#');
  const isExplore = currentPath.startsWith('/explore') || currentPath.startsWith('/issues/');
  const isHowItWorks = currentPath === '/#how-it-works';
  const isAbout = currentPath === '/#about';
  const isAuthOrDash =
    currentPath.startsWith('/login') ||
    currentPath.startsWith('/citizen') ||
    currentPath.startsWith('/admin');

  const unreadCount = notifications.filter((n) => !n.isRead).length;
  const pendingTriageCount = issues.filter(
    (i) => i.status === 'Submitted' || i.status === 'Under Review'
  ).length;

  const initials = user
    ? user.name
        .split(' ')
        .map((part) => part[0])
        .join('')
        .slice(0, 2)
        .toUpperCase()
    : '';

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-white/[0.08] bg-[#0B0E0C]/85 backdrop-blur-xl">
        <div className="max-w-[1360px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          {/* Zone 1: Brand Wordmark */}
          <a
            href="/"
            onClick={(e) => {
              e.preventDefault();
              go('/');
            }}
            className="inline-flex items-center gap-2.5 text-[#F2F5EF] font-display font-bold text-lg tracking-tight whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A8F36B] rounded"
          >
            <CivicLogoMark />
            <span>CIVICCONNECT</span>
          </a>

          {/* Zone 2: Primary Navigation Links */}
          <nav
            aria-label="Primary navigation"
            className="hidden lg:flex items-center gap-1.5"
          >
            <a
              href="/"
              onClick={(e) => {
                e.preventDefault();
                go('/');
              }}
              className={navLinkClass(isHome && !isHowItWorks && !isAbout)}
            >
              Home
            </a>
            <a
              href="/explore"
              onClick={(e) => {
                e.preventDefault();
                go('/explore');
              }}
              className={navLinkClass(isExplore)}
            >
              Explore Issues
            </a>
            <a
              href="/#how-it-works"
              onClick={(e) => {
                e.preventDefault();
                go('/#how-it-works');
              }}
              className={navLinkClass(isHowItWorks)}
            >
              How It Works
            </a>
            <a
              href="/#about"
              onClick={(e) => {
                e.preventDefault();
                go('/#about');
              }}
              className={navLinkClass(isAbout)}
            >
              About
            </a>
            {!user && (
              <a
                href="/login"
                onClick={(e) => {
                  e.preventDefault();
                  go('/login');
                }}
                className={navLinkClass(isAuthOrDash)}
              >
                Login
              </a>
            )}
          </nav>

          {/* Zone 3: Quick Search + User Portal Pill + Primary Action + Mobile Trigger */}
          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setPaletteOpen(true)}
              aria-label="Open quick ticket search (Ctrl+K)"
              className="inline-flex items-center gap-2 px-3 py-1.5 rounded-md bg-[#121714] border border-white/[0.1] hover:border-[#A8F36B]/45 text-xs text-[#9BA69A] hover:text-[#F2F5EF] transition-colors"
            >
              <Search className="w-3.5 h-3.5 text-[#A8F36B]" aria-hidden="true" />
              <span className="hidden xl:inline">Search tickets...</span>
              <kbd className="hidden sm:inline-block px-1.5 py-0.5 rounded bg-white/[0.05] border border-white/[0.08] font-mono text-[10px] text-[#9BA69A]">
                ⌘K
              </kbd>
            </button>

            {user && (
              <button
                type="button"
                onClick={() => go(user.role === 'admin' ? '/admin' : '/citizen')}
                className={`hidden sm:inline-flex items-center gap-2 pl-1.5 pr-3 py-1 rounded-md border text-xs transition-colors ${
                  isAuthOrDash
                    ? 'bg-[#1F2821] border-[#A8F36B]/45 text-[#F2F5EF]'
                    : 'bg-[#121714] border-white/[0.1] text-[#F2F5EF] hover:border-[#A8F36B]/40'
                }`}
              >
                <span className="w-6 h-6 rounded bg-[#A8F36B] text-[#0B0E0C] font-mono font-bold text-[11px] flex items-center justify-center shrink-0">
                  {initials}
                </span>
                <span className="font-medium max-w-[110px] truncate">
                  {user.role === 'admin' ? 'Admin Ops' : user.name.split(' ')[0]}
                </span>
                {user.role === 'admin' ? (
                  <span className="inline-flex items-center gap-1 font-mono text-[10px] text-amber-300 bg-amber-400/10 border border-amber-400/25 px-1.5 py-0.5 rounded-full">
                    <Shield className="w-2.5 h-2.5" aria-hidden="true" />
                    {pendingTriageCount}
                  </span>
                ) : (
                  unreadCount > 0 && (
                    <span className="inline-flex items-center gap-1 font-mono text-[10px] text-[#A8F36B] bg-[#A8F36B]/12 border border-[#A8F36B]/25 px-1.5 py-0.5 rounded-full">
                      <Bell className="w-2.5 h-2.5" aria-hidden="true" />
                      {unreadCount}
                    </span>
                  )
                )}
              </button>
            )}

            <MagneticButton
              variant="primary"
              onClick={() => go('/report')}
              className="hidden sm:inline-flex"
            >
              Report an Issue
            </MagneticButton>

            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileOpen}
              className="lg:hidden inline-flex items-center justify-center w-10 h-10 rounded-md border border-white/[0.1] bg-[#121714] text-[#F2F5EF] hover:border-[#A8F36B]/50"
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {mobileOpen && (
          <div className="lg:hidden border-t border-white/[0.08] bg-[#121714] px-4 py-4 space-y-1.5">
            {user && (
              <button
                type="button"
                onClick={() => go(user.role === 'admin' ? '/admin' : '/citizen')}
                className="w-full flex items-center justify-between px-3 py-2.5 mb-2 rounded-md bg-[#181F1A] border border-white/[0.08]"
              >
                <div className="flex items-center gap-2.5">
                  <span className="w-7 h-7 rounded bg-[#A8F36B] text-[#0B0E0C] font-mono font-bold text-xs flex items-center justify-center">
                    {initials}
                  </span>
                  <div className="text-left">
                    <p className="text-xs font-semibold text-[#F2F5EF]">{user.name}</p>
                    <p className="font-mono text-[10px] text-[#A8F36B]">
                      {user.role === 'admin' ? 'Admin Command Center' : 'Citizen Portal'}
                    </p>
                  </div>
                </div>
                <span className="font-mono text-[11px] text-[#9BA69A]">Open →</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => go('/')}
              className={`block w-full text-left px-3 py-2.5 rounded-md text-sm font-medium ${
                isHome && !isHowItWorks && !isAbout
                  ? 'bg-[#A8F36B]/10 text-[#A8F36B]'
                  : 'text-[#F2F5EF] hover:text-[#A8F36B]'
              }`}
            >
              Home
            </button>
            <button
              type="button"
              onClick={() => go('/explore')}
              className={`block w-full text-left px-3 py-2.5 rounded-md text-sm font-medium ${
                isExplore ? 'bg-[#A8F36B]/10 text-[#A8F36B]' : 'text-[#F2F5EF] hover:text-[#A8F36B]'
              }`}
            >
              Explore Issues
            </button>
            <button
              type="button"
              onClick={() => go('/#how-it-works')}
              className={`block w-full text-left px-3 py-2.5 rounded-md text-sm font-medium ${
                isHowItWorks ? 'bg-[#A8F36B]/10 text-[#A8F36B]' : 'text-[#F2F5EF] hover:text-[#A8F36B]'
              }`}
            >
              How It Works
            </button>
            <button
              type="button"
              onClick={() => go('/#about')}
              className={`block w-full text-left px-3 py-2.5 rounded-md text-sm font-medium ${
                isAbout ? 'bg-[#A8F36B]/10 text-[#A8F36B]' : 'text-[#F2F5EF] hover:text-[#A8F36B]'
              }`}
            >
              About
            </button>
            {!user && (
              <button
                type="button"
                onClick={() => go('/login')}
                className={`block w-full text-left px-3 py-2.5 rounded-md text-sm font-medium ${
                  isAuthOrDash
                    ? 'bg-[#A8F36B]/10 text-[#A8F36B]'
                    : 'text-[#F2F5EF] hover:text-[#A8F36B]'
                }`}
              >
                Login
              </button>
            )}
            <div className="pt-2">
              <button
                type="button"
                onClick={() => go('/report')}
                className="w-full py-3 px-4 rounded-md bg-[#A8F36B] text-[#0B0E0C] font-semibold text-sm"
              >
                Report an Issue
              </button>
            </div>
          </div>
        )}
      </header>

      <CommandPaletteModal open={paletteOpen} onClose={() => setPaletteOpen(false)} />
    </>
  );
}
