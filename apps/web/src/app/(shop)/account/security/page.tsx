import { AccountPageHeader } from '@/components/shop/account/account-page-header';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { api, ApiError } from '@/lib/api';
import { ResendVerificationButton } from '@/components/shop/resend-verification-button';
import { PasswordResetRequest } from '@/components/shop/account/password-reset-request';
import { ActiveSessions } from '@/components/shop/account/active-sessions';

export const dynamic = 'force-dynamic';

export default async function AccountSecurityPage() {
  const cookieStore = await cookies();
  const cookieHeader = cookieStore.toString();

  let me;
  try {
    me = await api.me(cookieHeader);
  } catch (err) {
    if (err instanceof ApiError && err.status === 401) {
      redirect('/login?returnTo=/account/security');
    }
    throw err;
  }

  return (
    <div className="max-w-[800px]">
      <AccountPageHeader title="Login & security" description="Manage your password and account security." />

      {!me.user.emailVerifiedAt && (
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4 rounded-xl bg-amber-50 px-5 py-4">
          <div>
            <p className="text-sm font-medium text-amber-900">Your email address isn&apos;t verified yet</p>
            <p className="text-sm text-amber-700 mt-0.5">
              Check {me.user.email} for a verification link, or request a new one.
            </p>
          </div>
          <ResendVerificationButton email={me.user.email} />
        </div>
      )}

      <section aria-labelledby="password-heading" className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-6">
        <div className="min-w-0"><h2 id="password-heading" className="text-base font-semibold leading-6 text-slate-900">Password</h2><p className="mt-1 break-words text-sm leading-[22px] text-slate-600">Send a reset link to <span className="font-medium text-slate-800">{me.user.email}</span>.</p></div>
        <PasswordResetRequest email={me.user.email} />
      </section>
      <section className="flex flex-wrap items-center justify-between gap-4 pt-6">
        <div className="min-w-0"><h2 className="text-base font-semibold leading-6 text-slate-900">Active sessions</h2><p className="mt-1 text-sm leading-[22px] text-slate-600">Manage devices signed in to your account.</p></div>
        <ActiveSessions />
      </section>
    </div>
  );
}
