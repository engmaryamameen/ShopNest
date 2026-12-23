'use client';

import { AccountPageHeader } from './account-page-header';

import Image from 'next/image';
import { useRef, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { api, ApiError } from '@/lib/api';
import { useToast } from '@/components/ui/toast';
import { FOCUS_RING } from '@/components/shop/nav/styles';
import { VerifiedBadgeIcon } from '@/components/ui/icons/product-icons';

const profileField = 'min-h-11 w-full rounded-lg border border-slate-300 bg-white px-3.5 text-sm text-slate-900 outline-none transition-[border-color,box-shadow] placeholder:text-slate-400 hover:border-slate-400 focus:border-[#667085] focus:ring-2 focus:ring-[#667085]/20';

export function ProfileForm({ fullName, phone, avatarUrl, email, verified }: { fullName: string | null; phone: string | null; avatarUrl: string | null; email: string; verified: boolean }) {
  const [name, setName] = useState(fullName ?? '');
  const [phoneNumber, setPhoneNumber] = useState(phone ?? '');
  const [photo, setPhoto] = useState(avatarUrl);
  const [pending, startTransition] = useTransition();
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const router = useRouter();
  const notify = useToast();
  const initials = (name.trim() || email).split(/[\s@._-]+/).filter(Boolean).slice(0, 2).map((part) => part[0]?.toUpperCase()).join('');

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    startTransition(async () => {
      try {
        await api.updateProfile({ fullName: name.trim(), phone: phoneNumber.trim() || null });
        notify({ title: 'Profile updated', message: 'Your name and contact details have been saved.', tone: 'success', outsideDialog: true });
        router.refresh();
      } catch (error) {
        notify({ title: 'Could not save profile', message: error instanceof ApiError ? error.message : 'Please try again in a moment.', tone: 'error', outsideDialog: true });
      }
    });
  }

  async function uploadPhoto(file?: File) {
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp', 'image/gif'].includes(file.type)) {
      notify({ title: 'Unsupported photo format', message: 'Choose a JPG, PNG, WebP or GIF image.', tone: 'error', outsideDialog: true });
      if (fileRef.current) fileRef.current.value = '';
      return;
    }
    if (file.size > 5 * 1024 * 1024) { notify({ title: 'Photo is too large', message: 'Choose an image no larger than 5 MB.', tone: 'error', outsideDialog: true }); if (fileRef.current) fileRef.current.value = ''; return; }
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      const result = await api.uploadProfilePhoto(formData);
      setPhoto(result.avatarUrl);
      notify({ title: 'Profile photo updated', message: 'Your new photo is now shown across ShopNest.', tone: 'success', outsideDialog: true });
      router.refresh();
    } catch (error) {
      notify({ title: 'Could not upload photo', message: error instanceof ApiError ? error.message : 'Please try again in a moment.', tone: 'error', outsideDialog: true });
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  }

  return <div className="max-w-[800px]">
    <AccountPageHeader title="Personal details" description="Update your name and contact information." />

    <div className="bg-white">
    <section aria-labelledby="profile-photo-heading" className="flex flex-wrap items-center gap-4 border-b border-slate-100 pb-6">
      <div className="relative flex size-16 shrink-0 items-center justify-center overflow-hidden rounded-full bg-sky-50 text-xl font-semibold text-sky-800 ring-1 ring-sky-100">
        {photo ? <Image src={photo} alt="Your profile photo" fill sizes="64px" unoptimized className="object-cover" /> : initials}
      </div>
      <div className="min-w-0 flex-1">
        <div className="mt-2.5 flex flex-wrap items-center gap-3">
          <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp,image/gif" className="sr-only" aria-label="Choose profile photo" onChange={(event) => void uploadPhoto(event.target.files?.[0])} />
          <button type="button" disabled={uploading} onClick={() => fileRef.current?.click()} className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-600 transition-colors duration-150 hover:border-sky-300 hover:bg-sky-50 hover:text-sky-700 ${FOCUS_RING} disabled:opacity-60`}><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" className="size-5 shrink-0"><path d="M8 18H6a4 4 0 0 1-.4-7.98A6.5 6.5 0 0 1 18.2 9.6 4.2 4.2 0 0 1 18 18h-2" /><path d="M12 21v-9m-3 3 3-3 3 3" /></svg>{uploading ? 'Uploading…' : photo ? 'Change profile image' : 'Upload profile image'}</button>
        </div>
      </div>
    </section>

    <form onSubmit={submit} className="pt-6">
      <div className="mb-5">
        <h2 className="text-base font-semibold leading-6 text-slate-950">Contact information</h2>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 sm:gap-5">
        <div>
          <label htmlFor="profile-full-name" className="mb-1.5 block text-sm font-medium text-slate-800">Full name</label>
          <input id="profile-full-name" name="fullName" autoComplete="name" value={name} onChange={(event) => setName(event.target.value)} placeholder="Add your full name" minLength={2} maxLength={100} required className={profileField} />
        </div>
        <div>
          <label htmlFor="profile-phone" className="mb-1.5 block text-sm font-medium text-slate-800">Phone number <span className="font-normal text-slate-500">(optional)</span></label>
          <input id="profile-phone" name="phone" type="tel" autoComplete="tel" inputMode="tel" value={phoneNumber} onChange={(event) => setPhoneNumber(event.target.value)} placeholder="e.g. +92 300 1234567" maxLength={24} className={profileField} />
          <p className="mt-1.5 text-xs leading-5 text-slate-500">Used for delivery updates and order-related contact.</p>
        </div>
        <div className="sm:col-span-2">
          <div className="mb-1.5 flex flex-wrap items-center gap-2">
            <span className="text-sm font-medium text-slate-800">Email address</span>
            <span className={`group relative inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${verified ? 'bg-emerald-50 text-emerald-800' : 'bg-amber-50 text-amber-800'} ${FOCUS_RING}`} tabIndex={0} aria-describedby="email-verification-tooltip">
              {verified ? <VerifiedBadgeIcon className="size-4" /> : <svg aria-hidden="true" viewBox="0 0 20 20" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M10 2.5 16 5v4.3c0 3.5-2.3 6.2-6 8.2-3.7-2-6-4.7-6-8.2V5l6-2.5Z"/><path d="m7.2 9.8 1.8 1.8 3.8-4"/></svg>}
              {verified ? 'Verified' : 'Not verified'}
              <span id="email-verification-tooltip" role="tooltip" className="pointer-events-none absolute bottom-full left-1/2 z-20 mb-2 w-64 -translate-x-1/2 translate-y-1 rounded-xl bg-slate-950 px-3 py-2.5 text-left text-xs font-medium leading-5 text-white opacity-0 shadow-xl transition duration-150 group-hover:translate-y-0 group-hover:opacity-100 group-focus:translate-y-0 group-focus:opacity-100">{verified ? 'This email address has been verified and is ready for secure account updates.' : 'Verify your email to keep your account protected and receive important order updates.'}<span aria-hidden="true" className="absolute left-1/2 top-full -translate-x-1/2 border-[6px] border-transparent border-t-slate-950" /></span>
            </span>
          </div>
          <div className="flex min-h-11 items-center justify-between gap-3 rounded-lg border border-slate-200 bg-slate-50 px-4">
            <span id="profile-email" className="min-w-0 break-all text-sm text-slate-700">{email}</span>
            <span className="shrink-0 text-xs font-medium text-slate-500">Read-only</span>
          </div>
          <p className="mt-1.5 text-xs leading-5 text-slate-500">Email changes are handled through account verification for your security.</p>
        </div>
      </div>
      <div className="mt-6 flex items-end justify-end border-t border-slate-100 pt-5">
        <button type="submit" disabled={pending || (name.trim() === (fullName ?? '') && phoneNumber.trim() === (phone ?? ''))} className={`inline-flex min-h-11 items-center justify-center rounded-lg bg-sky-700 px-5 text-sm font-semibold text-white transition hover:bg-sky-800 ${FOCUS_RING} disabled:cursor-not-allowed disabled:opacity-50`}>{pending ? 'Saving…' : 'Save changes'}</button>
      </div>
    </form>
    </div>
  </div>;
}
