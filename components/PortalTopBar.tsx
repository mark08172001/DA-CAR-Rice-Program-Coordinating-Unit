'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Menu,
  ShieldCheck,
  Calendar,
  LogIn,
  LayoutDashboard,
  ExternalLink,
  Wheat,
  Clock
} from 'lucide-react';
import { createClient } from '@/utils/supabase/client';

interface PortalTopBarProps {
  onToggleSidebar: () => void;
  isCollapsed?: boolean;
  onToggleCollapse?: () => void;
}

export default function PortalTopBar({
  onToggleSidebar,
  isCollapsed = false,
  onToggleCollapse,
}: PortalTopBarProps) {
  const pathname = usePathname();
  const [user, setUser] = useState<any>(null);
  const [currentTime, setCurrentTime] = useState<string>('');

  const supabase = createClient();

  useEffect(() => {
    const checkUser = async () => {
      try {
        const { data: { user: sbUser } } = await supabase.auth.getUser();
        if (sbUser) {
          setUser(sbUser);
          return;
        }

        // Check for da_admin_session cookie
        const match = document.cookie.match(/(?:^|;\s*)da_admin_session=([^;]+)/);
        if (match) {
          try {
            const admin = JSON.parse(decodeURIComponent(match[1]));
            if (admin?.email) {
              setUser(admin);
            }
          } catch { }
        }
      } catch (e) {
        console.error('Error checking user in topbar:', e);
      }
    };
    checkUser();

    // Format current date in Philippine Standard Time
    const now = new Date();
    const formatted = now.toLocaleDateString('en-PH', {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
    setCurrentTime(formatted);
  }, []);

  // Determine current active page & optional parent category for breadcrumbs
  let parentTitle: string | null = null;
  let currentPageTitle = 'Financial Reports';

  if (pathname === '/' || pathname.startsWith('/rice/reports')) {
    currentPageTitle = 'Financial Reports';
  } else if (pathname.startsWith('/rice/balances')) {
    currentPageTitle = 'Obligation';
  } else if (pathname.startsWith('/rice/disbursement')) {
    currentPageTitle = 'Disbursement';
  } else if (pathname.startsWith('/commodity-claims')) {
    currentPageTitle = 'Commodity Claims';
  } else if (pathname.startsWith('/rice/farmers')) {
    currentPageTitle = 'Beneficiary Directory';
  } else if (pathname.startsWith('/rice/programs')) {
    currentPageTitle = 'Programs';
  } else if (pathname.startsWith('/rice/physical/ds-2026-2027-distribution-status')) {
    parentTitle = 'Physical Dashboard';
    currentPageTitle = 'DS 2026-2027 Distribution Status';
  } else if (pathname.startsWith('/rice/physical')) {
    currentPageTitle = 'Physical Dashboard';
  } else if (pathname.startsWith('/rice')) {
    currentPageTitle = 'Operations Dashboard';
  } else if (pathname === '/login') {
    currentPageTitle = 'Staff Sign In';
  } else if (pathname === '/signup') {
    currentPageTitle = 'Account Registration';
  } else if (pathname === '/admin/users') {
    currentPageTitle = 'Staff Access Control';
  } else if (pathname === '/admin/profiles') {
    currentPageTitle = 'Profile Database';
  } else if (pathname.startsWith('/admin')) {
    currentPageTitle = 'Super Administrator';
  }

  return (
    <header className="portal-topbar">
        <div className="portal-topbar-inner">
          {/* Left side: Hamburger (on mobile) + Breadcrumb */}
          <div className="topbar-left">
            <button
              type="button"
              onClick={onToggleSidebar}
              className="topbar-hamburger-btn mobile-only"
              aria-label="Toggle Navigation Sidebar Drawer"
            >
              <Menu size={20} />
            </button>

            <nav className="topbar-breadcrumb" aria-label="Breadcrumb">
              {parentTitle ? (
                <>
                  <span className="breadcrumb-parent">{parentTitle}</span>
                  <span className="breadcrumb-divider">/</span>
                  <span className="breadcrumb-page">{currentPageTitle}</span>
                </>
              ) : (
                <span className="breadcrumb-page">{currentPageTitle}</span>
              )}
            </nav>
          </div>

          {/* Right side */}
          <div className="topbar-right">
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                padding: '5px 12px',
                borderRadius: 999,
                fontSize: 12,
                fontWeight: 600,
                background: '#f8fafc',
                border: '1px solid #e2e8f0',
                color: '#1e293b',
              }}
            >
              <span
                style={{
                  width: 7,
                  height: 7,
                  borderRadius: '50%',
                  background: '#15803d',
                  display: 'inline-block',
                }}
              />
              <span>FY 2026 · DA-RFO-CAR</span>
            </span>

            {user && (
              (user.role === 'super_admin' || user.email?.includes('super.admin') || user.user_metadata?.role === 'super_admin') ? (
                <Link
                  href="/admin"
                  className="topbar-staff-btn"
                  title="Super Administrator Suite"
                >
                  <ShieldCheck size={14} style={{ color: '#4ade80' }} />
                  <span>Super Admin</span>
                  <span className="topbar-arrow">➔</span>
                </Link>
              ) : (
                <Link href="/rice" className="topbar-staff-btn" title="Operations Portal">
                  <LayoutDashboard size={14} style={{ color: '#4ade80' }} />
                  <span>Operations</span>
                  <span className="topbar-arrow">➔</span>
                </Link>
              )
            )}
          </div>
        </div>
      </header>
  );
}
