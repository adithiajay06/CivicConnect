import { useState } from 'react';
import { Menu, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCivic } from '../context/CivicContext';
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
      <rect x="2" y="2" width="20" height="20" rx="3" stroke="#A8F36B" strokeWidth="1.75" />
      <path d="M7 12H12V7" stroke="#F1F3ED" strokeWidth="1.75" strokeLinecap="square" />
      <rect x="13" y="13" width="4" height="4" fill="#A8F36B" />
    </svg>
  );
}

export function Navbar() {
  const { user } = useAuth();
  const { currentPath, navigate } = useCivic();
  const [mobileOpen, setMobileOpen] = useState(false);

  const go = (path: string) => {
    setMobileOpen(false);
    navigate(path);
  };

  const navLinkClass = (active: boolean) =>
    `text-sm font-medium transition-colors whitespace-nowrap shrink-0 pb-0.5 border-b ${
      active
        ? 'text-[#A8F36B] border-[#A8F36B]'
        : 'text-[#929B91] border-transparent hover:text-[#F1F3ED] hover:border-white/30'
    }`;

  const isHome = currentPath === '/' || currentPath.startsWith('/#');
  const isExplore = currentPath.startsWith('/explore');
  const isHowItWorks = currentPath === '/#how-it-works';
  const isAbout = currentPath === '/#about';
  const isAuthOrDash =
    currentPath.startsWith('/login') ||
    currentPath.startsWith('/citizen') ||
    currentPath.startsWith('/admin');

  return (
    <header className="sticky top-0 z-40 border-b border-white/[0.09] bg-[#101310]/95 backdrop-blur-md">
      <div className="max-w-[1360px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4 lg:gap-8">
        {/* Zone 1: Brand Wordmark */}
        <a
          href="/"
          onClick={(e) => {
            e.preventDefault();
            go('/');
          }}
          className="inline-flex items-center gap-2.5 text-[#F1F3ED] font-display font-bold text-lg tracking-tight whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A8F36B] rounded"
        >
          <CivicLogoMark />
          <span>CIVICCONNECT</span>
        </a>

        {/* Zone 2: Primary Navigation Links */}
        <nav
          aria-label="Primary navigation"
          className="hidden lg:flex items-center gap-7"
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
          <a
            href={user ? (user.role === 'admin' ? '/admin' : '/citizen') : '/login'}
            onClick={(e) => {
              e.preventDefault();
              go(user ? (user.role === 'admin' ? '/admin' : '/citizen') : '/login');
            }}
            className={navLinkClass(isAuthOrDash)}
          >
            {user ? (user.role === 'admin' ? 'Admin Console' : 'Dashboard') : 'Login'}
          </a>
        </nav>

        {/* Zone 3: Single Primary Action + Mobile Menu Trigger */}
        <div className="flex items-center gap-3 shrink-0">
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
            className="lg:hidden inline-flex items-center justify-center w-11 h-11 rounded-md border border-white/10 bg-[#191E19] text-[#F1F3ED] hover:border-[#A8F36B]/50"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="lg:hidden border-t border-white/[0.09] bg-[#191E19] px-4 py-4 space-y-2">
          <button
            type="button"
            onClick={() => go('/')}
            className="block w-full text-left px-3 py-2.5 text-sm font-medium text-[#F1F3ED] hover:text-[#A8F36B]"
          >
            Home
          </button>
          <button
            type="button"
            onClick={() => go('/explore')}
            className="block w-full text-left px-3 py-2.5 text-sm font-medium text-[#F1F3ED] hover:text-[#A8F36B]"
          >
            Explore Issues
          </button>
          <button
            type="button"
            onClick={() => go('/#how-it-works')}
            className="block w-full text-left px-3 py-2.5 text-sm font-medium text-[#F1F3ED] hover:text-[#A8F36B]"
          >
            How It Works
          </button>
          <button
            type="button"
            onClick={() => go('/#about')}
            className="block w-full text-left px-3 py-2.5 text-sm font-medium text-[#F1F3ED] hover:text-[#A8F36B]"
          >
            About
          </button>
          <button
            type="button"
            onClick={() => go(user ? (user.role === 'admin' ? '/admin' : '/citizen') : '/login')}
            className="block w-full text-left px-3 py-2.5 text-sm font-medium text-[#F1F3ED] hover:text-[#A8F36B]"
          >
            {user ? (user.role === 'admin' ? 'Admin Console' : 'Citizen Dashboard') : 'Login'}
          </button>
          <div className="pt-2">
            <button
              type="button"
              onClick={() => go('/report')}
              className="w-full py-3 px-4 rounded-md bg-[#A8F36B] text-[#101310] font-semibold text-sm"
            >
              Report an Issue
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
