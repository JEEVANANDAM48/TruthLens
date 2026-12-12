import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { AlertCircle, ArrowLeft, CheckCircle2, Info } from 'lucide-react';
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
          setStatusMessage('Account created. Check your email to verify before signing in.');
        } else {
          navigate('/app/dashboard');
        }
      } else {
        const res = await resetPassword(values.email);
        if (res.error) {
          setServerError(res.error);
        } else {
          setStatusMessage('If an account matches that email, a reset link has been sent.');
        }
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col justify-center px-4 py-12">
      <div className="mx-auto w-full max-w-sm">
        <div className="mb-6 flex items-center justify-between">
          <Link to="/">
            <BrandLogo />
          </Link>
          <Link
            to="/"
            className="inline-flex items-center gap-1 text-xs text-[#64748B] hover:text-[#172033]"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Home
          </Link>
        </div>

        <Card className="p-6">
          <h1 className="text-lg font-semibold text-[#172033]">
            {mode === 'login'
              ? 'Sign in'
              : mode === 'signup'
                ? 'Create account'
                : 'Reset password'}
          </h1>
          <p className="mt-1 text-sm text-[#64748B]">
            {mode === 'login'
              ? 'Access your TruthLens workspace.'
              : mode === 'signup'
                ? 'Save and review your investigations.'
                : 'We will email you a recovery link.'}
          </p>

          {!supabaseConfigured ? (
            <div className="mt-4 flex items-start gap-2 rounded-lg border border-[#D97706]/30 bg-[#D97706]/5 p-3 text-xs text-[#92400E]">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#D97706]" aria-hidden="true" />
              <div>
                <p className="font-medium">Supabase not configured in frontend/.env</p>
                <p className="mt-0.5 text-[#78350F]">
                  Add <code>VITE_SUPABASE_URL</code> and{' '}
                  <code>VITE_SUPABASE_PUBLISHABLE_KEY</code> to sign in, or open the{' '}
                  <Link to="/app/dashboard" className="underline text-[#2563EB]">
                    dashboard preview
                  </Link>
                  .
                </p>
              </div>
            </div>
          ) : null}

          {serverError ? (
            <div
              role="alert"
              className="mt-4 flex items-start gap-2 rounded-lg border border-[#DC2626]/30 bg-[#DC2626]/5 p-3 text-xs text-[#B91C1C]"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{serverError}</span>
            </div>
          ) : null}

          {statusMessage ? (
            <div
              role="status"
              className="mt-4 flex items-start gap-2 rounded-lg border border-[#16A34A]/30 bg-[#16A34A]/5 p-3 text-xs text-[#15803D]"
            >
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{statusMessage}</span>
            </div>
          ) : null}

          <form onSubmit={handleSubmit(onSubmit)} className="mt-5 space-y-3.5" noValidate>
            {mode === 'signup' ? (
              <div>
                <label htmlFor="fullName" className="block text-xs font-medium text-[#172033]">
                  Full name
                </label>
                <input
                  id="fullName"
                  type="text"
                  autoComplete="name"
                  placeholder="Alex Mercer"
                  className="mt-1 w-full rounded-lg border border-[#E5EAF1] bg-white px-3 py-2 text-sm text-[#172033] placeholder:text-[#94A3B8] focus:border-[#2563EB] focus:outline-none"
                  {...register('fullName')}
                />
              </div>
            ) : null}

            <div>
              <label htmlFor="email" className="block text-xs font-medium text-[#172033]">
                Email
              </label>
              <input
                id="email"
                type="email"
                autoComplete="email"
                placeholder="you@example.com"
                className="mt-1 w-full rounded-lg border border-[#E5EAF1] bg-white px-3 py-2 text-sm text-[#172033] placeholder:text-[#94A3B8] focus:border-[#2563EB] focus:outline-none"
                {...register('email')}
              />
              {errors.email ? (
                <p className="mt-1 text-xs text-[#DC2626]">{errors.email.message}</p>
              ) : null}
            </div>

            {mode !== 'reset' ? (
              <div>
                <label htmlFor="password" className="block text-xs font-medium text-[#172033]">
                  Password
                </label>
                <input
                  id="password"
                  type="password"
                  autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                  placeholder="At least 8 characters"
                  className="mt-1 w-full rounded-lg border border-[#E5EAF1] bg-white px-3 py-2 text-sm text-[#172033] placeholder:text-[#94A3B8] focus:border-[#2563EB] focus:outline-none"
                  {...register('password')}
                />
              </div>
            ) : null}

            <Button type="submit" className="w-full" disabled={submitting}>
              {submitting
                ? 'Please wait...'
                : mode === 'login'
                  ? 'Sign in'
                  : mode === 'signup'
                    ? 'Create account'
                    : 'Send reset link'}
            </Button>
          </form>

          <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-[#E5EAF1] pt-4 text-xs text-[#64748B]">
            {mode !== 'login' ? (
              <button
                type="button"
                onClick={() => switchMode('login')}
                className="text-[#2563EB] hover:underline"
              >
                Sign in instead
              </button>
            ) : (
              <button
                type="button"
                onClick={() => switchMode('signup')}
                className="text-[#2563EB] hover:underline"
              >
                Create an account
              </button>
            )}

            {mode !== 'reset' ? (
              <button
                type="button"
                onClick={() => switchMode('reset')}
                className="hover:text-[#172033]"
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
