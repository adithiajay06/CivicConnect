import { useCivic } from '../context/CivicContext';
import { CivicLogoMark } from './Navbar';

export function Footer() {
  const { navigate } = useCivic();

  return (
    <footer className="border-t border-white/[0.09] bg-[#101310] text-[#929B91]">
      <div className="max-w-[1360px] mx-auto px-4 sm:px-6 py-16">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10 pb-12 border-b border-white/[0.09]">
          <div className="md:col-span-5 space-y-4">
            <div className="inline-flex items-center gap-2.5 text-[#F1F3ED] font-display font-bold text-lg tracking-tight">
              <CivicLogoMark />
              <span>CIVICCONNECT</span>
            </div>
            <p className="text-sm leading-relaxed max-w-sm">
              Your City. Your Voice. Transparent civic infrastructure reporting connecting
              residents directly with municipal maintenance departments.
            </p>
            <p className="font-mono text-xs text-[#929B91]">
              Public Infrastructure Ledger · 24/7 Dispatch Transparency
            </p>
          </div>

          <div className="md:col-span-2 space-y-3">
            <h3 className="font-display text-sm font-semibold text-[#F1F3ED]">Platform</h3>
            <ul className="space-y-2 text-sm">
              <li>
                <a
                  href="/explore"
                  onClick={(e) => {
                    e.preventDefault();
                    navigate('/explore');
                  }}
                  className="hover:text-[#A8F36B] transition-colors"
                >
                  Explore Issues
                </a>
              </li>
              <li>
                <a
                  href="/report"
                  onClick={(e) => {
                    e.preventDefault();
                    navigate('/report');
                  }}
                  className="hover:text-[#A8F36B] transition-colors"
                >
                  Report an Issue
                </a>
              </li>
              <li>
                <a
                  href="/#how-it-works"
                  onClick={(e) => {
                    e.preventDefault();
                    navigate('/#how-it-works');
                  }}
                  className="hover:text-[#A8F36B] transition-colors"
                >
                  How It Works
                </a>
              </li>
            </ul>
          </div>

          <div className="md:col-span-2 space-y-3">
            <h3 className="font-display text-sm font-semibold text-[#F1F3ED]">Portals</h3>
            <ul className="space-y-2 text-sm">
              <li>
                <a
                  href="/login"
                  onClick={(e) => {
                    e.preventDefault();
                    navigate('/login');
                  }}
                  className="hover:text-[#A8F36B] transition-colors"
                >
                  Citizen Sign In
                </a>
              </li>
              <li>
                <a
                  href="/citizen"
                  onClick={(e) => {
                    e.preventDefault();
                    navigate('/citizen');
                  }}
                  className="hover:text-[#A8F36B] transition-colors"
                >
                  Citizen Dashboard
                </a>
              </li>
              <li>
                <a
                  href="/admin"
                  onClick={(e) => {
                    e.preventDefault();
                    navigate('/admin');
                  }}
                  className="hover:text-[#A8F36B] transition-colors"
                >
                  Admin Command Center
                </a>
              </li>
            </ul>
          </div>

          <div className="md:col-span-3 space-y-3">
            <h3 className="font-display text-sm font-semibold text-[#F1F3ED]">Municipal Divisions</h3>
            <ul className="space-y-1.5 text-xs font-mono">
              <li>Public Works & Streets</li>
              <li>Sanitation & Solid Waste</li>
              <li>Grid & Streetlighting</li>
              <li>Water & Utilities</li>
              <li>Stormwater & Drainage</li>
            </ul>
          </div>
        </div>

        <div className="pt-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs">
          <p>© 2026 CIVICCONNECT Municipal Technologies. Open Civic Infrastructure Standard.</p>
          <p className="font-mono">Your City. Your Voice.</p>
        </div>
      </div>
    </footer>
  );
}
