'use client';

import { useTransition } from 'react';
import { api } from '@/lib/api';
import { useToast } from '@/components/ui/toast';

export function PasswordResetRequest({ email }: { email: string }) {
  const [pending, startTransition] = useTransition();
  const notify = useToast();

  function sendResetLink() {
    startTransition(async () => {
      try {
        await api.forgotPassword({ email });
        notify({ title: 'Check your email', message: 'If eligible, you’ll receive a reset link shortly.', tone: 'success' });
      } catch {
        notify({ title: 'Could not request a reset link', message: 'Please try again in a moment.', tone: 'error' });
      }
    });
  }

  return <div>
    <button type="button" onClick={sendResetLink} disabled={pending}
      className="inline-flex min-h-11 items-center rounded-lg border border-slate-300 px-4 text-sm font-semibold text-slate-700 transition hover:border-sky-300 hover:text-sky-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:ring-offset-2 disabled:cursor-wait disabled:opacity-60">
      {pending ? 'Sending…' : 'Send reset link'}
    </button>
  </div>;
}
