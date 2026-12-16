import { type NextRequest, NextResponse } from 'next/server';
import { getSessionFromRequest } from '@/utils/auth/session';

export async function proxy(request: NextRequest) {
  const pathname = request.nextUrl.pathname;
  const session = getSessionFromRequest(request);

  // Programs page requires authentication
  if (pathname.startsWith('/rice/programs') && !session) {
    const loginUrl = new URL('/login', request.url);
    loginUrl.searchParams.set('next', pathname);
    return NextResponse.redirect(loginUrl);
  }

  // Strict protection for Super Admin Suite (/admin and /api/admin, except POST /api/admin/logs)
  const isAdminLogPost = pathname === '/api/admin/logs' && request.method === 'POST';
  const isAdminPath = (pathname.startsWith('/admin') || pathname.startsWith('/api/admin')) && !isAdminLogPost;

  if (isAdminPath) {
    if (!session) {
      if (pathname.startsWith('/api/')) {
        return NextResponse.json(
          { error: 'Access Denied: Authentication required.' },
          { status: 401 }
        );
      }
      const loginUrl = new URL('/login', request.url);
      loginUrl.searchParams.set('next', pathname);
      return NextResponse.redirect(loginUrl);
    }

    const role = session.role.toLowerCase();
    if (role !== 'super_admin' && role !== 'admin') {
      if (pathname.startsWith('/api/')) {
        return NextResponse.json(
          { error: 'Access Denied: Administrator privileges required.' },
          { status: 403 }
        );
      }
      return NextResponse.redirect(new URL('/', request.url));
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
};
