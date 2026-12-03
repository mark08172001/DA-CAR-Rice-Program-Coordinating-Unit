import { NextResponse } from 'next/server';
import { fetchRiceCaptureSheet } from '@/utils/fetchRiceCaptureSheet';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function GET() {
  try {
    const result = await fetchRiceCaptureSheet();
    return NextResponse.json(
      { success: true, ...result },
      {
        headers: {
          'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate',
        },
      }
    );
  } catch (err: unknown) {
    const message =
      err instanceof Error ? err.message : 'Failed to fetch Rice Capture Sheet';
    return NextResponse.json(
      { success: false, error: message },
      { status: 500 }
    );
  }
}
