'use client';

import React, { Suspense, useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import Script from 'next/script';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { ApiClientError, apiFetch } from '@/lib/api';

declare global {
  interface Window {
    google?: {
      accounts: {
        id: {
          initialize: (options: {
            client_id: string;
            callback: (response: { credential: string }) => void;
            auto_select?: boolean;
          }) => void;
          renderButton: (element: HTMLElement, options: Record<string, string>) => void;
        };
      };
    };
  }
}

function LoginForm() {
  const router = useRouter();
  const { user, loading, setAuthenticatedUser } = useAuth();
  const { showToast } = useToast();
  const buttonRef = useRef<HTMLDivElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const clientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;

  const handleGoogleCredential = useCallback(async (credential: string) => {
    setError(null);
    setSubmitting(true);
    try {
      const response = await apiFetch<{ user: import('@/types').User }>('/auth/google', {
        method: 'POST',
        body: JSON.stringify({ credential }),
      });
      setAuthenticatedUser(response.data.user);
      showToast('Signed in successfully with Google.');
      router.replace('/dashboard');
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Google sign-in failed. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }, [router, setAuthenticatedUser, showToast]);

  const initializeGoogle = useCallback(() => {
    if (!window.google || !buttonRef.current || !clientId) return;
    window.google.accounts.id.initialize({
      client_id: clientId,
      callback: (response) => void handleGoogleCredential(response.credential),
    });
    buttonRef.current.innerHTML = '';
    window.google.accounts.id.renderButton(buttonRef.current, {
      type: 'standard',
      theme: 'outline',
      size: 'large',
      text: 'continue_with',
      shape: 'rectangular',
      width: '340',
      logo_alignment: 'left',
    });
  }, [clientId, handleGoogleCredential]);

  useEffect(() => {
    if (!loading && user) router.replace('/dashboard');
  }, [loading, user, router]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-12">
      <Script
        src="https://accounts.google.com/gsi/client"
        strategy="afterInteractive"
        onLoad={initializeGoogle}
      />
      <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-8 shadow-sm">
        <Link href="/" className="text-sm font-semibold text-emerald-700">
          TradeEthiopia Tasks
        </Link>
        <h1 className="mt-3 text-2xl font-bold text-slate-900">Sign in to your account</h1>
        <p className="mt-1.5 text-sm text-slate-600">
          Securely access your tasks using your Google account.
        </p>

        {error && (
          <div role="alert" className="mt-6 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-800">
            {error}
          </div>
        )}

        <div className="mt-8 flex min-h-12 justify-center">
          {submitting ? (
            <div className="flex items-center gap-2 text-sm text-slate-600">
              <span className="h-4 w-4 animate-spin rounded-full border-2 border-emerald-700 border-t-transparent" />
              Signing you in...
            </div>
          ) : (
            <div ref={buttonRef} />
          )}
        </div>

        {!clientId && (
          <p className="mt-3 text-center text-xs text-red-600">
            Google Sign-In is not configured. Add NEXT_PUBLIC_GOOGLE_CLIENT_ID to the frontend environment.
          </p>
        )}
        <p className="mt-6 text-center text-xs text-slate-500">
          Sign-in is managed securely by Google. Your password is never shared with this application.
        </p>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-slate-50" />}>
      <LoginForm />
    </Suspense>
  );
}
