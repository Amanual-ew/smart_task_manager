'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useToast } from '@/context/ToastContext';
import { ApiClientError, apiFetch } from '@/lib/api';

export default function ForgotPasswordPage() {
  const router = useRouter();
  const { showToast } = useToast();

  const [email, setEmail] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const normalized = email.trim().toLowerCase();
      await apiFetch('/auth/forgot-password', {
        method: 'POST',
        body: JSON.stringify({ email: normalized }),
      });
      showToast('If an account exists for this email, a reset code has been sent.');
      router.push(`/reset-password?email=${encodeURIComponent(normalized)}`);
    } catch (err) {
      if (err instanceof ApiClientError) {
        setError(err.errors?.[0]?.message || err.message);
      } else {
        setError('Unable to process password reset request.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-12">
      <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-8 shadow-sm">
        <Link href="/login" className="text-sm font-semibold text-emerald-700">
          Back to Sign In
        </Link>
        <h1 className="mt-3 text-2xl font-bold text-slate-900">Forgot your password?</h1>
        <p className="mt-1.5 text-sm text-slate-600">
          Enter your account email and we will send a time-limited 6-digit reset verification
          code.
        </p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          {error && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-800">
              {error}
            </div>
          )}

          <div>
            <label htmlFor="email" className="block text-sm font-medium text-slate-800">
              Email Address
            </label>
            <input
              id="email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-lg bg-emerald-700 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-emerald-800 disabled:opacity-50"
          >
            {submitting ? 'Sending reset code...' : 'Send Reset Code'}
          </button>
        </form>
      </div>
    </div>
  );
}
