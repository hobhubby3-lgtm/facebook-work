import React, { useState } from 'react';
import { AlertCircle, ArrowLeft, CheckCircle2, Eye, EyeOff, Info, Lock, Mail } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { isSafeHttpUrl } from '../../utils/validation';
import { Button } from '../../components/ui/Button';

export function AuthViews() {
  const {
    route,
    navigate,
    login,
    registerMember,
    resendSignupConfirmation,
    requestPasswordReset,
    completePasswordUpdate,
    supabaseConfigured,
    isRecoveryMode,
    dataError,
    data,
  } = useApp();

  const orgName = data.settings.organizationName || 'INSPIRE FACEBOOK';
  const tagline = data.settings.tagline || 'CREATE • TRACK • GROW';
  const logoUrl = data.settings.logoUrl && isSafeHttpUrl(data.settings.logoUrl) ? data.settings.logoUrl : '';
  const orgInitials = orgName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? '')
    .join('');

  const [email, setEmail] = useState('');
  const [fullName, setFullName] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [signupComplete, setSignupComplete] = useState(false);
  const [needsEmailConfirmation, setNeedsEmailConfirmation] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setBusy(true);
    const res = await login(email, password);
    setBusy(false);
    if (!res.ok) {
      setError(res.error);
    }
  };

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault(); setError(null); setNotice(null); setBusy(true);
    const res = await registerMember(fullName, email, password);
    setBusy(false);
    if (!res.ok) { setError(res.error); return; }
    setSignupComplete(true); setPassword(''); setNeedsEmailConfirmation(res.needsEmailConfirmation);
    setNotice(res.needsEmailConfirmation ? 'Account saved, but email confirmation is still required before sign-in. Check your inbox and spam folder, or resend the confirmation email below.' : 'Account created successfully. You can now sign in.');
  };

  const handleResendConfirmation = async () => {
    setError(null); setNotice(null); setBusy(true);
    const res = await resendSignupConfirmation(email);
    setBusy(false);
    if (!res.ok) { setError(res.error); return; }
    setNotice('Confirmation email requested. Check your inbox and spam folder. If it does not arrive, the Supabase project email provider may need SMTP setup.');
  };

  const handleRequestReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    setBusy(true);
    const res = await requestPasswordReset(email);
    setBusy(false);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    setNotice('If an invited account exists for that email, a password reset link has been sent.');
  };

  const handleCompleteReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    setBusy(true);
    const res = await completePasswordUpdate(newPassword);
    setBusy(false);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    setPassword('');
    setNewPassword('');
    setConfirmPassword('');
  };

  const visibleError = error || dataError;

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col lg:flex-row">
      {/* Left Brand Anchor Panel */}
      <div className="lg:w-[44%] bg-[#172554] text-white p-8 lg:p-14 flex flex-col justify-between">
        <div>
          <div className="flex items-center gap-3">
            {logoUrl ? (
              <img
                src={logoUrl}
                alt={orgName}
                className="w-10 h-10 rounded-lg object-cover bg-white shrink-0"
              />
            ) : (
              <div className="w-10 h-10 rounded-lg bg-[#2563EB] flex items-center justify-center font-display font-extrabold text-sm tracking-tight shrink-0">
                {orgInitials || 'IF'}
              </div>
            )}
            <span className="font-display text-lg font-extrabold tracking-tight">
              {orgName}
            </span>
          </div>
          <p className="text-[11px] font-medium tracking-[0.2em] text-blue-200 mt-4">
            {tagline}
          </p>

          <h1 className="font-display text-3xl lg:text-4xl font-extrabold tracking-tight leading-[1.15] mt-10 max-w-md text-balance">
            Daily work reporting built for focused Facebook content teams.
          </h1>
          <p className="mt-4 text-sm leading-relaxed text-blue-100/90 max-w-md">
            Log daily video, post, sharing, engagement, and design outputs. Generate clean
            1600px PNG report cards, run admin reviews with revision history, and track
            real team targets from saved records.
          </p>
        </div>

        <div className="mt-10 pt-8 border-t border-white/10 grid grid-cols-3 gap-6 max-w-md">
          <div>
            <p className="font-display text-xl font-bold tabular-nums">12</p>
            <p className="text-xs text-blue-200 mt-0.5">Tracked Metrics</p>
          </div>
          <div>
            <p className="font-display text-xl font-bold tabular-nums">1600px</p>
            <p className="text-xs text-blue-200 mt-0.5">PNG Report Card</p>
          </div>
          <div>
            <p className="font-display text-xl font-bold tabular-nums">2 Roles</p>
            <p className="text-xs text-blue-200 mt-0.5">Admin & Member</p>
          </div>
        </div>
      </div>

      {/* Right Auth Card Area */}
      <div className="flex-1 flex items-center justify-center p-6 lg:p-12">
        <div className="w-full max-w-md bg-white rounded-2xl border border-[#E2E8F0] p-7 lg:p-9 shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
          {!supabaseConfigured ? (
            <div
              className="mb-6 rounded-lg border border-amber-200 bg-[#FFFBEB] px-3.5 py-3 flex items-start gap-2.5 text-xs text-[#78350F]"
              role="status"
            >
              <Info className="w-4 h-4 shrink-0 mt-0.5 text-[#D97706]" />
              <div className="leading-relaxed">
                <p className="font-semibold text-[#92400E]">Supabase connection required</p>
                <p className="mt-1">
                  Configure <span className="font-mono">VITE_SUPABASE_URL</span>,{' '}
                  <span className="font-mono">VITE_SUPABASE_ANON_KEY</span>, and server-side{' '}
                  <span className="font-mono">SUPABASE_SERVICE_ROLE_KEY</span> to enable sign-in,
                  data persistence, private file storage, and member invites.
                </p>
              </div>
            </div>
          ) : null}

          {route === 'login' ? (
            <>
              <div>
                <h2 className="font-display text-2xl font-bold text-[#172554]">Sign in</h2>
                <p className="text-sm text-[#64748B] mt-1">
                  {typeof window !== 'undefined' && window.location.pathname.replace(/\/+$/, '') === '/admin'
                    ? 'Administrator portal · authorised admin account only.'
                    : 'Team member portal · sign in with the account provided by your administrator.'}
                </p>
              </div>

              {visibleError ? (
                <div
                  className="mt-5 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 flex items-start gap-2 text-xs text-[#7F1D1D]"
                  role="alert"
                >
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-[#DC2626]" />
                  <span>{visibleError}</span>
                </div>
              ) : null}
              {visibleError?.toLowerCase().includes('not confirmed') || visibleError?.toLowerCase().includes('email_not_confirmed') ? (
                <button type="button" onClick={handleResendConfirmation} disabled={busy || !email.trim()} className="mt-3 text-xs font-semibold text-[#2563EB] hover:underline disabled:opacity-50">
                  {busy ? 'Sending confirmation...' : 'Resend confirmation email'}
                </button>
              ) : null}

              <form onSubmit={handleLogin} className="mt-6 flex flex-col gap-4">
                <div>
                  <label htmlFor="login-email" className="block text-xs font-semibold text-[#1E293B] mb-1.5">
                    Work Email
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      id="login-email"
                      type="email"
                      required
                      autoComplete="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="name@company.com"
                      className="w-full h-11 pl-10 pr-3 rounded-lg border border-[#E2E8F0] text-sm text-[#1E293B] focus:border-[#2563EB] outline-none"
                    />
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label htmlFor="login-password" className="block text-xs font-semibold text-[#1E293B]">
                      Password
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        setError(null);
                        setNotice(null);
                        navigate('forgot-password');
                      }}
                      className="text-xs font-semibold text-[#2563EB] hover:underline cursor-pointer"
                    >
                      Forgot password?
                    </button>
                  </div>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      id="login-password"
                      type={showPassword ? 'text' : 'password'}
                      required
                      autoComplete="current-password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter your password"
                      className="w-full h-11 pl-10 pr-11 rounded-lg border border-[#E2E8F0] text-sm text-[#1E293B] focus:border-[#2563EB] outline-none"
                    />
                    <button type="button" onClick={() => setShowPassword((visible) => !visible)} aria-label={showPassword ? "Hide password" : "Show password"} aria-pressed={showPassword} className="absolute right-3 top-1/2 -translate-y-1/2 text-[#64748B] hover:text-[#2563EB] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] rounded">
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <Button type="submit" size="lg" className="w-full mt-1" disabled={busy || !supabaseConfigured}>
                  {busy ? 'Signing in...' : 'Sign In to Workspace'}
                </Button>
              </form>

              {typeof window === 'undefined' || window.location.pathname.replace(/\/+$/, '') !== '/admin' ? (
                <div className="mt-5 text-center text-xs text-[#64748B]">New team member? <button type="button" onClick={() => { setError(null); setNotice(null); setSignupComplete(false); navigate('signup'); }} className="font-semibold text-[#2563EB] hover:underline">Create an account</button></div>
              ) : null}
              <p className="text-[11px] text-[#64748B] mt-5 pt-5 border-t border-[#E2E8F0] leading-relaxed">Admin access is separate at /admin. Team accounts are securely saved in Supabase.</p>
            </>
          ) : null}

          {route === 'signup' ? (
            <>
              <button type="button" onClick={() => { setError(null); setNotice(null); setSignupComplete(false); navigate('login'); }} className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#64748B] hover:text-[#172554] mb-4 cursor-pointer"><ArrowLeft className="w-3.5 h-3.5" /> Back to sign in</button>
              <h2 className="font-display text-2xl font-bold text-[#172554]">Create team account</h2>
              <p className="text-sm text-[#64748B] mt-1">Register once. Your account profile is automatically saved to Supabase.</p>
              {notice ? <div className="mt-4 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs text-[#14532D]" role="status">{notice}</div> : null}
              {visibleError ? <div className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-[#7F1D1D]" role="alert">{visibleError}</div> : null}
              {!signupComplete ? (
                <form onSubmit={handleSignup} className="mt-6 flex flex-col gap-4">
                  <div><label htmlFor="signup-name" className="block text-xs font-semibold text-[#1E293B] mb-1.5">Full Name</label><input id="signup-name" type="text" required minLength={2} autoComplete="name" value={fullName} onChange={e => setFullName(e.target.value)} placeholder="Your full name" className="w-full h-11 px-3 rounded-lg border border-[#E2E8F0] text-sm focus:border-[#2563EB] outline-none" /></div>
                  <div><label htmlFor="signup-email" className="block text-xs font-semibold text-[#1E293B] mb-1.5">Email Address</label><input id="signup-email" type="email" required autoComplete="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="name@example.com" className="w-full h-11 px-3 rounded-lg border border-[#E2E8F0] text-sm focus:border-[#2563EB] outline-none" /></div>
                  <div><label htmlFor="signup-password" className="block text-xs font-semibold text-[#1E293B] mb-1.5">Create Password</label><input id="signup-password" type="password" required minLength={8} autoComplete="new-password" value={password} onChange={e => setPassword(e.target.value)} placeholder="At least 8 characters" className="w-full h-11 px-3 rounded-lg border border-[#E2E8F0] text-sm focus:border-[#2563EB] outline-none" /></div>
                  <Button type="submit" size="lg" className="w-full" disabled={busy || !supabaseConfigured}>{busy ? 'Creating account...' : 'Create Team Account'}</Button>
                </form>
              ) : (
                <div className="mt-5 flex flex-col gap-3">
                  {needsEmailConfirmation ? <Button type="button" size="lg" variant="outline" className="w-full" disabled={busy || !email.trim()} onClick={handleResendConfirmation}>{busy ? 'Sending...' : 'Resend Confirmation Email'}</Button> : null}
                  <Button type="button" size="lg" className="w-full" onClick={() => { setSignupComplete(false); setNotice(null); navigate('login'); }}>Go to Sign In</Button>
                </div>
              )}
              <p className="text-[11px] text-[#64748B] mt-6 pt-5 border-t border-[#E2E8F0] leading-relaxed">This form only creates Member accounts. Admin permissions cannot be selected during sign-up.</p>
            </>
          ) : null}

          {route === 'forgot-password' ? (
            <>
              <button
                type="button"
                onClick={() => {
                  setError(null);
                  setNotice(null);
                  navigate('login');
                }}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#64748B] hover:text-[#172554] mb-4 cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Back to sign in
              </button>
              <h2 className="font-display text-2xl font-bold text-[#172554]">Forgot password</h2>
              <p className="text-sm text-[#64748B] mt-1">
                Enter your invited email address and we will send a secure password reset link.
              </p>

              {notice ? (
                <div className="mt-4 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 flex items-start gap-2 text-xs text-[#14532D]">
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-[#16A34A]" />
                  <span>{notice}</span>
                </div>
              ) : null}

              {visibleError ? (
                <div className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-[#7F1D1D]" role="alert">
                  {visibleError}
                </div>
              ) : null}

              <form onSubmit={handleRequestReset} className="mt-6 flex flex-col gap-4">
                <div>
                  <label htmlFor="reset-email" className="block text-xs font-semibold text-[#1E293B] mb-1.5">
                    Invited Email
                  </label>
                  <input
                    id="reset-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@company.com"
                    className="w-full h-11 px-3 rounded-lg border border-[#E2E8F0] text-sm focus:border-[#2563EB] outline-none"
                  />
                </div>
                <Button type="submit" size="lg" className="w-full" disabled={busy || !supabaseConfigured}>
                  {busy ? 'Sending link...' : 'Send Reset Link'}
                </Button>
              </form>
            </>
          ) : null}

          {route === 'set-password' ? (
            <>
              <button
                type="button"
                onClick={() => navigate('login')}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#64748B] hover:text-[#172554] mb-4 cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Back to sign in
              </button>
              <h2 className="font-display text-2xl font-bold text-[#172554]">Set your password</h2>
              <p className="text-sm text-[#64748B] mt-1">
                {isRecoveryMode
                  ? 'Choose a strong password (8+ characters) to finish accessing your account.'
                  : 'Open the latest invite or password reset link from your email to set a new password.'}
              </p>

              {visibleError ? (
                <div className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-[#7F1D1D]" role="alert">
                  {visibleError}
                </div>
              ) : null}

              <form onSubmit={handleCompleteReset} className="mt-6 flex flex-col gap-4">
                <div>
                  <label htmlFor="sp-new" className="block text-xs font-semibold text-[#1E293B] mb-1.5">
                    New Password
                  </label>
                  <input
                    id="sp-new"
                    type="password"
                    required
                    minLength={8}
                    autoComplete="new-password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className="w-full h-11 px-3 rounded-lg border border-[#E2E8F0] text-sm focus:border-[#2563EB] outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="sp-confirm" className="block text-xs font-semibold text-[#1E293B] mb-1.5">
                    Confirm New Password
                  </label>
                  <input
                    id="sp-confirm"
                    type="password"
                    required
                    minLength={8}
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className="w-full h-11 px-3 rounded-lg border border-[#E2E8F0] text-sm focus:border-[#2563EB] outline-none"
                  />
                </div>
                <Button type="submit" size="lg" className="w-full" disabled={busy || !supabaseConfigured}>
                  {busy ? 'Saving password...' : 'Save Password & Continue'}
                </Button>
              </form>
            </>
          ) : null}
        </div>
      </div>
    </div>
  );
}
