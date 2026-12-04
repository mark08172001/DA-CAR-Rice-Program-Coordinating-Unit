import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { createClient } from '@/utils/supabase/server';
import { getAuthoritativeUserAccess } from '@/utils/adminStore';
import {
  fetchContinuingDisbursements,
  fetchCurrentDisbursements,
  fetchUnpaidPriorYearsDisbursements,
} from '@/utils/fetchContinuingDisbursements';
import { fetchRiceObligationsFromGoogleSheet } from '@/utils/fetchRiceObligationsSheet';
import { protectDisbursementRecords } from '@/utils/disbursementPrivacy';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function GET() {
  try {
    const cookieStore = await cookies();
    const allCookies = cookieStore.getAll();
    const hasAuthCookie = allCookies.some(
      (c) => c.name.startsWith('sb-') || c.name === 'da_admin_session'
    );

    let activeEmail: string | undefined;
    let supabase: ReturnType<typeof createClient> | null = null;

    if (hasAuthCookie) {
      supabase = createClient(cookieStore);
      const { data: { user } } = await supabase.auth.getUser();
      activeEmail = user?.email;

      if (!activeEmail) {
        const adminSessionCookie = cookieStore.get('da_admin_session')?.value;
        if (adminSessionCookie) {
          try {
            const parsed = JSON.parse(decodeURIComponent(adminSessionCookie));
            if (parsed?.email) activeEmail = parsed.email;
          } catch {}
        }
      }
    }

    const access = await getAuthoritativeUserAccess(activeEmail, supabase);
    if (access.status === 'suspended') {
      return NextResponse.json({ success: false, error: 'Forbidden' }, { status: 403 });
    }

    const isAuthenticated = Boolean(activeEmail && access && access.status !== 'suspended');

    const [continuingData, currentData, unpaidData, obligationsData] = await Promise.all([
      fetchContinuingDisbursements(false),
      fetchCurrentDisbursements(false),
      fetchUnpaidPriorYearsDisbursements(false),
      fetchRiceObligationsFromGoogleSheet(false),
    ]);

    return NextResponse.json(
      {
        success: true,
        continuing: {
          ...continuingData,
          records: protectDisbursementRecords(continuingData.records, isAuthenticated),
        },
        current: {
          ...currentData,
          records: protectDisbursementRecords(currentData.records, isAuthenticated),
        },
        unpaid: {
          ...unpaidData,
          records: protectDisbursementRecords(unpaidData.records, isAuthenticated),
        },
        allotmentData: {
          categories: obligationsData.categories,
          totalBannerRice: obligationsData.totalBannerRice,
        },
      },
      {
        headers: {
          'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate',
        },
      }
    );
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to fetch disbursements';
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
