import React, { useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  Database,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  Scan,
  ShieldCheck,
  User,
} from 'lucide-react';
import { motion, useReducedMotion } from 'framer-motion';
import { loginUserApi, registerUserApi, UserProfile } from '../services/api';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

interface AuthPageProps {
  onAuthSuccess: (user: UserProfile) => void;
  onBackToLanding?: () => void;
}

export default function AuthPage({ onAuthSuccess, onBackToLanding }: AuthPageProps) {
  const reduceMotion = useReducedMotion();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [role, setRole] = useState('Patient / Client');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      if (mode === 'login') {
        const res = await loginUserApi(email, password);
        onAuthSuccess(res.user);
      } else {
        const res = await registerUserApi(fullName, email, password, role);
        onAuthSuccess(res.user);
      }
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : 'Authentication error occurred';
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="grid min-h-[calc(100dvh-4rem)] grid-cols-1 bg-background lg:grid-cols-12">
      {/* Left Clinical Editorial Panel */}
      <div className="relative hidden flex-col justify-between overflow-hidden border-e border-border bg-[#070B12] p-10 text-slate-100 lg:col-span-5 lg:flex xl:col-span-6 xl:p-14">
        {/* Subtle animated SVG contour paths */}
        <svg
          aria-hidden="true"
          viewBox="0 0 600 600"
          fill="none"
          className="pointer-events-none absolute -bottom-24 -end-24 h-[520px] w-[520px] text-teal-400/20"
        >
          {[0, 1, 2, 3].map((idx) => {
            const r = 110 + idx * 54;
            return (
              <motion.circle
                key={idx}
                cx="300"
                cy="300"
                r={r}
                stroke="currentColor"
                strokeWidth="1"
                strokeDasharray="6 8"
                initial={false}
                animate={
                  reduceMotion
                    ? undefined
                    : {
                        rotate: idx % 2 === 0 ? 360 : -360,
                      }
                }
                transition={
                  reduceMotion
                    ? undefined
                    : {
                        repeat: Infinity,
                        ease: 'linear',
                        duration: 50 + idx * 14,
                      }
                }
                style={{ originX: '300px', originY: '300px' }}
              />
            );
          })}
          <motion.path
            d="M70 300 C150 220, 240 370, 320 285 C390 210, 470 340, 540 265"
            stroke="#14B8A6"
            strokeOpacity="0.28"
            strokeWidth="1.5"
            initial={reduceMotion ? false : { pathLength: 0.25, opacity: 0.3 }}
            animate={reduceMotion ? undefined : { pathLength: 1, opacity: 0.65 }}
            transition={
              reduceMotion ? undefined : { duration: 1.8, ease: 'easeOut' }
            }
          />
        </svg>

        <div className="relative z-10 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/15 bg-[#0D131F] text-teal-400">
              <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className="h-5 w-5">
                <path
                  d="M12 4.5v15M4.5 12h15"
                  stroke="currentColor"
                  strokeWidth="2.1"
                  strokeLinecap="round"
                />
              </svg>
            </span>
            <span className="text-lg font-extrabold tracking-tight text-white">
              Skin<span className="text-teal-400">AI</span>
            </span>
          </div>

          {onBackToLanding && (
            <button
              type="button"
              onClick={onBackToLanding}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-medium text-slate-300 transition-colors hover:bg-white/10 hover:text-white cursor-pointer"
            >
              <ArrowLeft className="h-3.5 w-3.5 rtl:rotate-180" />
              <span>Overview</span>
            </button>
          )}
        </div>

        <div className="relative z-10 max-w-md space-y-5">
          <p className="font-mono text-xs font-semibold uppercase tracking-wider text-teal-400">
            Clinical Dermatology Workspace
          </p>
          <h2 className="text-balance text-3xl font-extrabold leading-tight tracking-tight text-white">
            Isolated patient archives for oncology triage and skincare regimens.
          </h2>
          <p className="text-sm leading-relaxed text-slate-300">
            Sign in to access calibrated Grad-CAM lesion inspections, CIELAB biomarker progress, and printable clinical PDF prescriptions scoped strictly to your account.
          </p>
        </div>

        <div className="relative z-10 grid grid-cols-3 gap-3">
          <div className="rounded-xl border border-white/10 bg-[#0D131F]/90 p-3.5">
            <div className="font-mono text-base font-bold tabular-nums text-white">
              20,120+
            </div>
            <p className="mt-0.5 text-[11px] text-slate-400">Labeled Derm Images</p>
          </div>
          <div className="rounded-xl border border-white/10 bg-[#0D131F]/90 p-3.5">
            <div className="flex items-center gap-1.5 text-sm font-bold text-teal-400">
              <Scan className="h-4 w-4 shrink-0" />
              <span>OpenCV</span>
            </div>
            <p className="mt-0.5 text-[11px] text-slate-400">Optical Quality Gate</p>
          </div>
          <div className="rounded-xl border border-white/10 bg-[#0D131F]/90 p-3.5">
            <div className="flex items-center gap-1.5 text-sm font-bold text-white">
              <Database className="h-4 w-4 shrink-0 text-teal-400" />
              <span>SQLite</span>
            </div>
            <p className="mt-0.5 text-[11px] text-slate-400">User-Isolated Archive</p>
          </div>
        </div>
      </div>

      {/* Right Auth Form Panel */}
      <div className="flex items-center justify-center px-4 py-10 sm:px-8 lg:col-span-7 xl:col-span-6">
        <div className="clinical-card w-full max-w-md space-y-6 rounded-2xl p-6 sm:p-8">
          <div className="space-y-2">
            {onBackToLanding && (
              <button
                type="button"
                onClick={onBackToLanding}
                className="inline-flex min-h-[36px] items-center gap-1.5 text-xs font-semibold text-muted-foreground transition-colors hover:text-foreground lg:hidden cursor-pointer"
              >
                <ArrowLeft className="h-3.5 w-3.5 rtl:rotate-180" />
                <span>Back to overview</span>
              </button>
            )}
            <h1 className="text-2xl font-extrabold tracking-tight text-foreground">
              {mode === 'login' ? 'Sign in to SkinAI' : 'Create clinical account'}
            </h1>
            <p className="text-xs leading-relaxed text-muted-foreground">
              {mode === 'login'
                ? 'Access your saved lesion scans, Grad-CAM maps, and skincare history.'
                : 'Generate your unique account code to isolate scans and PDF routines.'}
            </p>
          </div>

          <Tabs
            value={mode}
            onValueChange={(val) => {
              setMode(val as 'login' | 'register');
              setError(null);
            }}
          >
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="login" className="min-h-[38px]">
                Login
              </TabsTrigger>
              <TabsTrigger value="register" className="min-h-[38px]">
                Create Account
              </TabsTrigger>
            </TabsList>

            <TabsContent value={mode} className="mt-5">
              {error && (
                <div
                  role="alert"
                  aria-live="polite"
                  className="mb-4 flex items-start gap-2.5 rounded-xl border border-rose-300 bg-rose-50 p-3.5 text-xs text-[#BE123C] dark:border-rose-500/35 dark:bg-rose-500/10 dark:text-rose-300"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-4">
                {mode === 'register' && (
                  <>
                    <div className="space-y-1.5">
                      <label
                        htmlFor="auth-fullname"
                        className="flex items-center gap-1.5 text-xs font-semibold text-foreground"
                      >
                        <User className="h-3.5 w-3.5 text-[#0B7A70] dark:text-teal-400" />
                        <span>Full Name</span>
                      </label>
                      <input
                        id="auth-fullname"
                        type="text"
                        required
                        autoComplete="name"
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder="Dr. Nadia Hassan"
                        className="min-h-[44px] w-full rounded-xl border border-input bg-background px-3.5 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label
                        htmlFor="auth-role"
                        className="flex items-center gap-1.5 text-xs font-semibold text-foreground"
                      >
                        <BadgeCheck className="h-3.5 w-3.5 text-[#0B7A70] dark:text-teal-400" />
                        <span>Account Role</span>
                      </label>
                      <select
                        id="auth-role"
                        value={role}
                        onChange={(e) => setRole(e.target.value)}
                        className="min-h-[44px] w-full rounded-xl border border-input bg-background px-3.5 py-2.5 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        <option value="Patient / Client">Patient / Personal Account</option>
                        <option value="Dermatologist / Clinician">
                          Dermatologist / Clinician
                        </option>
                        <option value="Medical Researcher">Medical Researcher</option>
                      </select>
                    </div>
                  </>
                )}

                <div className="space-y-1.5">
                  <label
                    htmlFor="auth-email"
                    className="flex items-center gap-1.5 text-xs font-semibold text-foreground"
                  >
                    <Mail className="h-3.5 w-3.5 text-[#0B7A70] dark:text-teal-400" />
                    <span>Email Address</span>
                  </label>
                  <input
                    id="auth-email"
                    type="email"
                    dir="ltr"
                    required
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="clinician@example.com"
                    className="min-h-[44px] w-full rounded-xl border border-input bg-background px-3.5 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  />
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="auth-password"
                    className="flex items-center gap-1.5 text-xs font-semibold text-foreground"
                  >
                    <Lock className="h-3.5 w-3.5 text-[#0B7A70] dark:text-teal-400" />
                    <span>Password</span>
                  </label>
                  <div className="relative">
                    <input
                      id="auth-password"
                      type={showPassword ? 'text' : 'password'}
                      dir="ltr"
                      required
                      minLength={4}
                      autoComplete={
                        mode === 'login' ? 'current-password' : 'new-password'
                      }
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••"
                      className="min-h-[44px] w-full rounded-xl border border-input bg-background py-2.5 pe-11 ps-3.5 text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute end-1.5 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground cursor-pointer"
                    >
                      {showPassword ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                </div>

                <Button
                  type="submit"
                  size="lg"
                  disabled={loading}
                  className="mt-2 min-h-[44px] w-full"
                >
                  {loading ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>Authenticating...</span>
                    </>
                  ) : (
                    <>
                      <span>
                        {mode === 'login' ? 'Sign In to Workspace' : 'Create Account'}
                      </span>
                      <ArrowRight className="h-4 w-4 rtl:rotate-180" />
                    </>
                  )}
                </Button>
              </form>
            </TabsContent>
          </Tabs>

          <div className="flex items-center justify-center gap-2 border-t border-border pt-4 text-[11px] text-muted-foreground">
            <ShieldCheck className="h-4 w-4 shrink-0 text-[#0B7A70] dark:text-teal-400" />
            <span>JWT + bcrypt Secured Authentication • User-Isolated SQLite</span>
          </div>
        </div>
      </div>
    </div>
  );
}
