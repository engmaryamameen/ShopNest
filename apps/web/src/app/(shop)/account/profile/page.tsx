import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { api, ApiError } from '@/lib/api';
import { ProfileForm } from '@/components/shop/account/profile-form';
import { RecommendationPreferences } from '@/components/shop/account/recommendation-preferences';

export const dynamic = 'force-dynamic';

export default async function AccountProfilePage() {
  let me;
  try { me = await api.me((await cookies()).toString()); }
  catch (error) {
    if (error instanceof ApiError && error.status === 401) redirect('/login?returnTo=/account/profile');
    throw error;
  }
  return <><ProfileForm fullName={me.user.fullName} phone={me.user.phone} avatarUrl={me.user.avatarUrl} email={me.user.email} verified={Boolean(me.user.emailVerifiedAt)} /><div className="max-w-[800px]"><RecommendationPreferences /></div></>;
}
