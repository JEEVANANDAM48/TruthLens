import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { AlertCircle, ArrowLeft, CheckCircle2, Info, Lock } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { BrandLogo } from '../components/forensics/BrandLogo';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';

type AuthMode = 'login' | 'signup' | 'reset';

const authSchema = z.object({
  email: z.string().email('Enter a valid email address.'),
  password: z.string().optional(),
  fullName: z.string().optional(),
});

type AuthFormValues = z.infer<typeof authSchema>;

export function AuthPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialMode = (searchParams.get('mode') as AuthMode) || 'login';
  const [mode, setMode] = useState<AuthMode>(
    ['login', 'signup', 'reset'].includes(initialMode) ? initialMode : 'login',
  );
  const [serverError, setServerError] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const { signIn, signUp, resetPassword, supabaseConfigured } = useAuth();
  const navigate = useNavigate();

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<AuthFormValues>({
    resolver: zodResolver(authSchema),
  });

  const switchMode = (nextMode: AuthMode) => {
    setMode(nextMode);
    setServerError(null);
    setStatusMessage(null);
    setSearchParams({ mode: nextMode });
  };

  const onSubmit = async (values: AuthFormValues) => {
    setServerError(null);
    setStatusMessage(null);

    if (mode !== 'reset' && (!values.password || values.password.length < 8)) {
      setServerError('Password must be at least 8 characters.');
      return;
    }

    setSubmitting(true);
    try {
      if (mode === 'login') {
        const res = await signIn(values.email, values.password ?? '');
        if (res.error) {
          setServerError(res.error);
        } else {
          navigate('/app/dashboard');
        }
      } else if (mode === 'signup') {
        const res = await signUp(
          values.email,
          values.password ?? '',
          values.fullName?.trim() || '',
        );
        if (res.error) {
          setServerError(res.error);
        } else if (res.requiresEmailConfirmation) {
          setStatusMessage(
            'Account created. Check your inbox to verify your email before signing in.',
          );
        } else {
          navigate('/app/dashboard');
        }
      } else {
        const res = await resetPassword(values.email);
        if (res.error) {
          setServerError(res.error);
        } else {
          setStatusMessage('If an account matches that email, a password reset link was sent.');
        }
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#080F1D] forensic-grid flex flex-col justify-center px-4 py-12">
      <div className="mx-auto w-full max-w-md">
        <div className="mb-6 flex items-center justify-between">
          <Link to="/">
            <BrandLogo />
          </Link>
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-slate-200"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Back to home
          </Link>
        </div>

        <Card className="p-6 sm:p-8 shadow-forensic">
          <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-[#21C5E8]">
            <Lock className="h-3.5 w-3.5" aria-hidden="true" />
            Supabase Authentication
          </div>
          <h1 className="mt-2 text-2xl font-bold text-[#F5F7FB]">
            {mode === 'login'
              ? 'Sign in to TruthLens'
              : mode === 'signup'
                ? 'Create your analyst account'
                : 'Reset your password'}
          </h1>
          <p className="mt-1.5 text-sm text-slate-400">
            {mode === 'login'
              ? 'Access your investigations, history, and verification workspace.'
              : mode === 'signup'
                ? 'Protected with Row Level Security and private storage isolation.'
                : 'Receive a secure recovery link from Supabase Auth.'}
          </p>

          {!supabaseConfigured ? (
            <div className="mt-4 flex items-start gap-2.5 rounded-lg border border-[#E8A33C]/35 bg-[#E8A33C]/10 p-3 text-xs text-amber-200">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#E8A33C]" aria-hidden="true" />
              <div>
                <p className="font-semibold">Supabase environment keys not configured yet</p>
                <p className="mt-0.5 text-amber-100/80">
                  Set <code>VITE_SUPABASE_URL</code> and <code>VITE_SUPABASE_ANON_KEY</code> in{' '}
                  <code>frontend/.env</code> to enable live authentication. You can still inspect the
                  workspace shell in{' '}
                  <Link to="/app/dashboard" className="underline text-[#21C5E8]">
                    Dashboard preview
                  </Link>
                  .
                </p>
              </div>
            </div>
          ) : null}

          {serverError ? (
            <div
              role="alert"
              className="mt-4 flex items-start gap-2 rounded-lg border border-[#E45865]/40 bg-[#E45865]/15 p-3 text-xs text-[#FF8A95]"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{serverError}</span>
            </div>
          ) : null}

          {statusMessage ? (
            <div
              role="status"
              className="mt-4 flex items-start gap-2 rounded-lg border border-[#20B889]/40 bg-[#20B889]/15 p-3 text-xs text-[#7ce6c4]"
            >
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{statusMessage}</span>
            </div>
          ) : null}

          <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4" noValidate>
            {mode === 'signup' ? (
              <div>
                <label htmlFor="fullName" className="block text-xs font-medium text-slate-300">
                  Full name
                </label>
                <input
                  id="fullName"
                  type="text"
                  autoComplete="name"
                  placeholder="Alex Mercer"
                  className="mt-1.5 w-full rounded-lg border border-slate-500/30 bg-[#080F1D] px-3.5 py-2.5 text-sm text-[#F5F7FB] placeholder:text-slate-500 focus:border-[#21C5E8] focus:outline-none"
                  {...register('fullName')}
                />
              </div>
            ) : null}

            <div>
              <label htmlFor="email" className="block text-xs font-medium text-slate-300">
                Email address
              </label>
              <input
                id="email"
                type="email"
                autoComplete="email"
                placeholder="analyst@organization.org"
                className="mt-1.5 w-full rounded-lg border border-slate-500/30 bg-[#080F1D] px-3.5 py-2.5 text-sm text-[#F5F7FB] placeholder:text-slate-500 focus:border-[#21C5E8] focus:outline-none"
                {...register('email')}
              />
              {errors.email ? (
                <p className="mt-1 text-xs text-[#FF8A95]">{errors.email.message}</p>
              ) : null}
            </div>

            {mode !== 'reset' ? (
              <div>
                <label htmlFor="password" className="block text-xs font-medium text-slate-300">
                  Password
                </label>
                <input
                  id="password"
                  type="password"
                  autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                  placeholder="Minimum 8 characters"
                  className="mt-1.5 w-full rounded-lg border border-slate-500/30 bg-[#080F1D] px-3.5 py-2.5 text-sm text-[#F5F7FB] placeholder:text-slate-500 focus:border-[#21C5E8] focus:outline-none"
                  {...register('password')}
                />
              </div>
            ) : null}

            <Button type="submit" className="w-full" size="lg" disabled={submitting}>
              {submitting
                ? 'Processing...'
                : mode === 'login'
                  ? 'Sign in'
                  : mode === 'signup'
                    ? 'Create account'
                    : 'Send reset link'}
            </Button>
          </form>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-2 border-t border-slate-500/20 pt-4 text-xs text-slate-400">
            {mode !== 'login' ? (
              <button
                type="button"
                onClick={() => switchMode('login')}
                className="text-[#21C5E8] hover:underline"
              >
                Already have an account? Sign in
              </button>
            ) : (
              <button
                type="button"
                onClick={() => switchMode('signup')}
                className="text-[#21C5E8] hover:underline"
              >
                Create an account
              </button>
            )}

            {mode !== 'reset' ? (
              <button
                type="button"
                onClick={() => switchMode('reset')}
                className="hover:text-slate-200"
              >
                Forgot password?
              </button>
            ) : null}
          </div>
        </Card>
      </div>
    </div>
  );
}
