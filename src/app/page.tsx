import { redirect } from 'next/navigation';
import { AppShell } from '@/components/AppShell';
import { OpsProvider } from '@/features/ops/OpsProvider';
import { getCurrentProfile } from '@/lib/auth/session';
import { loadInitialOpsData } from '@/lib/ops/loadInitialData';

export default async function HomePage() {
  const profile = await getCurrentProfile();
  if (!profile) {
    redirect('/login');
  }

  const initialData = await loadInitialOpsData(profile.id);

  return (
    <OpsProvider initial={initialData}>
      <AppShell />
    </OpsProvider>
  );
}
