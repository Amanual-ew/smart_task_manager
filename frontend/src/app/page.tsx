'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowRight, CheckSquare, Clock, FolderKanban, MailCheck } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';

export default function HomePage() {
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading && user) {
      router.replace('/dashboard');
    }
  }, [loading, user, router]);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="mx-auto flex max-w-6xl items-center justify-between gap-8 border-b border-slate-200 px-6 py-4">
        <Link
          href="/"
          className="text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
        >
          TradeEthiopia Tasks
        </Link>

        <nav className="hidden items-center gap-6 text-sm font-medium text-slate-600 md:flex">
          <Link href="/login" className="hover:text-slate-900 whitespace-nowrap shrink-0">
            Sign in
          </Link>
          <Link href="/register" className="hover:text-slate-900 whitespace-nowrap shrink-0">
            Create account
          </Link>
          <Link
            href="/forgot-password"
            className="hover:text-slate-900 whitespace-nowrap shrink-0"
          >
            Reset password
          </Link>
        </nav>

        <div className="flex items-center gap-3 shrink-0">
          <Link
            href="/login"
            className="inline-flex items-center gap-2 rounded-lg bg-emerald-700 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-emerald-800 whitespace-nowrap shrink-0"
          >
            Open workspace
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-6 py-16 md:py-24">
        <div className="max-w-2xl">
          <p className="text-xs font-medium text-emerald-700">
            Personal Productivity Platform · Africa/Addis_Ababa
          </p>
          <h1 className="mt-3 text-4xl font-bold tracking-tight text-slate-900 md:text-5xl [text-wrap:balance]">
            Plan deadlines, track subtasks, and stay ahead of every delivery.
          </h1>
          <p className="mt-5 text-base leading-relaxed text-slate-600">
            Organize your tasks by priority and category, inspect weekly, yearly, and daily
            schedules, and receive automated 24-hour email reminders protected by OTP sign-in.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-4">
            <Link
              href="/register"
              className="inline-flex items-center gap-2 rounded-lg bg-emerald-700 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-emerald-800 whitespace-nowrap shrink-0"
            >
              Get started
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/login"
              className="inline-flex items-center rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-sm font-medium text-slate-800 transition-colors hover:bg-slate-100 whitespace-nowrap shrink-0"
            >
              Sign in with email OTP
            </Link>
          </div>
        </div>

        <section className="mt-16 grid gap-6 border-t border-slate-200 pt-12 md:grid-cols-4">
          <div className="rounded-xl border border-slate-200 bg-white p-6">
            <CheckSquare className="h-5 w-5 text-emerald-700" />
            <h2 className="mt-4 text-base font-semibold text-slate-900">Task & Subtask Tracking</h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              Manage priorities, statuses, and itemized checklists with live completion progress.
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-6">
            <FolderKanban className="h-5 w-5 text-emerald-700" />
            <h2 className="mt-4 text-base font-semibold text-slate-900">Personal Categories</h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              Group work safely under custom categories—deleting a category never erases its tasks.
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-6">
            <Clock className="h-5 w-5 text-emerald-700" />
            <h2 className="mt-4 text-base font-semibold text-slate-900">Date-Based Planning</h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              Switch between Monday–Sunday weeks, yearly calendars, and single-day views.
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-6">
            <MailCheck className="h-5 w-5 text-emerald-700" />
            <h2 className="mt-4 text-base font-semibold text-slate-900">24-Hour Email Alerts</h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              Background scheduler sends a single reminder per deadline even when logged out.
            </p>
          </div>
        </section>
      </main>
    </div>
  );
}
