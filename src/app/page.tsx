import { redirect } from 'next/navigation';
import { AppShell } from '@/components/AppShell';
import { getCurrentProfile } from '@/lib/auth/session';

export default async function HomePage() {
  const profile = await getCurrentProfile();
  if (!profile) {
    redirect('/login');
  }
  return <AppShell profile={profile} />;
}
