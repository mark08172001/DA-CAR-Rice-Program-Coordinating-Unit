import { cookies } from 'next/headers';
import { createClient } from '@/utils/supabase/server';
import { getAuthoritativeUserAccess } from '@/utils/adminStore';
import ModuleAccessGuard from '@/components/ModuleAccessGuard';
import RiceTargetsDashboard from '@/components/RiceTargetsDashboard';
import { fetchRiceCaptureSheet, type CaptureSheetRow } from '@/utils/fetchRiceCaptureSheet';

export const metadata = {
  title: 'Physical Dashboard | DA-CAR | Rice Program Coordinating Unit',
  description:
    'Physical monitoring and program operations for DA-CAR Regional Rice Program Coordinating Unit.',
};

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export default async function RicePhysicalPage() {
  const cookieStore = await cookies();
  const supabase = createClient(cookieStore);
  const { data: { user } } = await supabase.auth.getUser();

  let activeEmail = user?.email;
  if (!activeEmail) {
    const adminSessionCookie = cookieStore.get('da_admin_session')?.value;
    if (adminSessionCookie) {
      try {
        const parsed = JSON.parse(decodeURIComponent(adminSessionCookie));
        if (parsed?.email) {
          activeEmail = parsed.email;
        }
      } catch {}
    }
  }

  const access = await getAuthoritativeUserAccess(activeEmail, supabase);
  const userRole = access.role;
  const userName = access.fullName;

  if (access.status === 'suspended') {
    return (
      <ModuleAccessGuard
        type="suspended"
        userEmail={activeEmail || ''}
        userName={userName}
        userRole={userRole}
        moduleInfo={{
          id: 'mod-rice',
          number: 'Module 01',
          title: 'Physical & Programs',
          desc: 'Official physical targets, program operations, and monitoring.',
        }}
      />
    );
  }

  let initialRows: CaptureSheetRow[] = [];
  let initialFetchedAt = '';
  try {
    const sheetResult = await fetchRiceCaptureSheet();
    initialRows = sheetResult.rows;
    initialFetchedAt = sheetResult.fetchedAt;
  } catch {
    // Client-side 15s polling will retry automatically
  }

  return (
    <section className="content-section" style={{ padding: '24px 0 60px', minHeight: '60vh' }}>
      <div className="page-container" style={{ width: 'min(1560px, calc(100% - 36px))' }}>
        <RiceTargetsDashboard
          initialData={initialRows}
          initialFetchedAt={initialFetchedAt}
        />
      </div>
    </section>
  );
}
