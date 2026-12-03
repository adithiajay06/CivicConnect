import React, { useState } from 'react';
import { ArrowRight, Lock, Shield, UserPlus } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCivic } from '../context/CivicContext';
import { NEIGHBORHOODS } from '../utils/civicLogic';
import { MagneticButton } from '../components/MagneticButton';
import { Footer } from '../components/Footer';

type AuthMode = 'citizen-login' | 'citizen-register' | 'admin-login';

export function AuthPage() {
  const { login, register, demoLogin, isLoading } = useAuth();
  const { navigate } = useCivic();

  const [mode, setMode] = useState<AuthMode>('citizen-login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [neighborhood, setNeighborhood] = useState('Northbridge');
  const [phone, setPhone] = useState('');
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      if (mode === 'citizen-register') {
        await register({ name, email, password, neighborhood, phone });
        navigate('/citizen');
      } else if (mode === 'citizen-login') {
        await login({ email, password, expectedRole: 'citizen' });
        navigate('/citizen');
      } else {
        await login({ email, password, expectedRole: 'admin' });
        navigate('/admin');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed.');
    }
  };

  const handleDemo = async (role: 'citizen' | 'admin') => {
    setError(null);
    try {
      await demoLogin(role);
      navigate(role === 'admin' ? '/admin' : '/citizen');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Demo login unavailable.');
    }
  };

  return (
    <div className="min-h-screen bg-[#101310] text-[#F1F3ED] flex flex-col">
      <main className="flex-1 max-w-[1160px] w-full mx-auto px-4 sm:px-6 py-12 lg:py-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          {/* Left Context & Quick Demo Access */}
          <div className="lg:col-span-5 space-y-6">
            <p className="font-mono text-xs text-[#A8F36B]">Access & Role Verification</p>
            <h1
              className="font-display text-3xl sm:text-4xl font-bold text-[#F1F3ED]"
              style={{ textWrap: 'balance' }}
            >
              Sign in to track reports or manage city operations.
            </h1>
            <p className="text-sm text-[#929B91] leading-relaxed">
              Citizens can log neighborhood hazards, upload site photos, and receive status
              notifications. Municipal administrators oversee department routing, analytics, and
              dispatch updates.
            </p>

            <div className="bg-[#191E19] border border-white/[0.09] rounded-lg p-5 space-y-4">
              <div>
                <h2 className="font-display text-sm font-semibold text-[#F1F3ED]">
                  Instant Preview Access
                </h2>
                <p className="text-xs text-[#929B91] mt-1">
                  Explore either role-protected portal with pre-seeded civic records.
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => handleDemo('citizen')}
                  disabled={isLoading}
                  className="px-4 py-3 rounded-md bg-[#202820] border border-white/10 hover:border-[#A8F36B] text-left transition-colors"
                >
                  <span className="block text-xs font-semibold text-[#F1F3ED]">
                    Demo Citizen
                  </span>
                  <span className="block font-mono text-[11px] text-[#929B91] mt-0.5">
                    Maya Lin · Northbridge
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => handleDemo('admin')}
                  disabled={isLoading}
                  className="px-4 py-3 rounded-md bg-[#202820] border border-[#A8F36B]/30 hover:border-[#A8F36B] text-left transition-colors"
                >
                  <span className="block text-xs font-semibold text-[#A8F36B]">
                    Demo Municipal Admin
                  </span>
                  <span className="block font-mono text-[11px] text-[#929B91] mt-0.5">
                    Marcus Thorne · Ops
                  </span>
                </button>
              </div>
            </div>
          </div>

          {/* Right Form */}
          <div className="lg:col-span-7 bg-[#191E19] border border-white/[0.09] rounded-lg p-6 sm:p-8 space-y-6">
            <div className="grid grid-cols-3 gap-1 p-1 bg-[#101310] rounded-md border border-white/[0.08]">
              <button
                type="button"
                onClick={() => {
                  setMode('citizen-login');
                  setError(null);
                }}
                className={`py-2 px-3 rounded text-xs font-medium transition-colors whitespace-nowrap ${
                  mode === 'citizen-login'
                    ? 'bg-[#A8F36B] text-[#101310] font-semibold'
                    : 'text-[#929B91] hover:text-[#F1F3ED]'
                }`}
              >
                Citizen Login
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('citizen-register');
                  setError(null);
                }}
                className={`py-2 px-3 rounded text-xs font-medium transition-colors whitespace-nowrap ${
                  mode === 'citizen-register'
                    ? 'bg-[#A8F36B] text-[#101310] font-semibold'
                    : 'text-[#929B91] hover:text-[#F1F3ED]'
                }`}
              >
                Register
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('admin-login');
                  setError(null);
                }}
                className={`py-2 px-3 rounded text-xs font-medium transition-colors whitespace-nowrap ${
                  mode === 'admin-login'
                    ? 'bg-[#A8F36B] text-[#101310] font-semibold'
                    : 'text-[#929B91] hover:text-[#F1F3ED]'
                }`}
              >
                Admin Login
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              {mode === 'citizen-register' && (
                <>
                  <div>
                    <label htmlFor="auth-name" className="block text-xs font-mono text-[#929B91] mb-1.5">
                      Full Name
                    </label>
                    <input
                      id="auth-name"
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Jordan Reyes"
                      className="w-full bg-[#101310] border border-white/[0.12] rounded-md px-3.5 py-2.5 text-sm text-[#F1F3ED] focus:outline-none focus:border-[#A8F36B]"
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label htmlFor="auth-neighborhood" className="block text-xs font-mono text-[#929B91] mb-1.5">
                        Neighborhood
                      </label>
                      <select
                        id="auth-neighborhood"
                        value={neighborhood}
                        onChange={(e) => setNeighborhood(e.target.value)}
                        className="w-full bg-[#101310] border border-white/[0.12] rounded-md px-3.5 py-2.5 text-sm text-[#F1F3ED] focus:outline-none focus:border-[#A8F36B]"
                      >
                        {NEIGHBORHOODS.map((n) => (
                          <option key={n} value={n}>
                            {n}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label htmlFor="auth-phone" className="block text-xs font-mono text-[#929B91] mb-1.5">
                        Phone (Optional)
                      </label>
                      <input
                        id="auth-phone"
                        type="tel"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="(206) 555-0199"
                        className="w-full bg-[#101310] border border-white/[0.12] rounded-md px-3.5 py-2.5 text-sm text-[#F1F3ED] focus:outline-none focus:border-[#A8F36B]"
                      />
                    </div>
                  </div>
                </>
              )}

              <div>
                <label htmlFor="auth-email" className="block text-xs font-mono text-[#929B91] mb-1.5">
                  {mode === 'admin-login' ? 'Municipal Email' : 'Email Address'}
                </label>
                <input
                  id="auth-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={
                    mode === 'admin-login' ? 'admin@civicconnect.gov' : 'resident@civic.org'
                  }
                  className="w-full bg-[#101310] border border-white/[0.12] rounded-md px-3.5 py-2.5 text-sm text-[#F1F3ED] focus:outline-none focus:border-[#A8F36B]"
                />
              </div>

              <div>
                <label htmlFor="auth-password" className="block text-xs font-mono text-[#929B91] mb-1.5">
                  Password
                </label>
                <input
                  id="auth-password"
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 6 characters"
                  className="w-full bg-[#101310] border border-white/[0.12] rounded-md px-3.5 py-2.5 text-sm text-[#F1F3ED] focus:outline-none focus:border-[#A8F36B]"
                />
              </div>

              {error && (
                <div className="p-3 rounded-md bg-rose-950/50 border border-rose-500/30 text-xs text-rose-200">
                  {error}
                </div>
              )}

              <MagneticButton
                type="submit"
                variant="primary"
                disabled={isLoading}
                className="w-full py-3"
              >
                {mode === 'citizen-register' ? (
                  <>
                    <UserPlus className="w-4 h-4" aria-hidden="true" />
                    <span>Create Citizen Account</span>
                  </>
                ) : mode === 'admin-login' ? (
                  <>
                    <Shield className="w-4 h-4" aria-hidden="true" />
                    <span>Access Admin Command Center</span>
                  </>
                ) : (
                  <>
                    <Lock className="w-4 h-4" aria-hidden="true" />
                    <span>Sign In as Citizen</span>
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </>
                )}
              </MagneticButton>
            </form>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
