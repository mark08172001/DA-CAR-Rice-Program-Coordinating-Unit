'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  FileText,
  CreditCard,
  Coins,
  BarChart3,
  Menu,
  LayoutGrid,
  Sun,
  Package,
  Sliders,
  FileBarChart,
  Loader2,
  LogIn,
  X,
  ChevronRight,
} from 'lucide-react';

interface MobileAppChromeProps {
  onOpenDrawer: () => void;
  currentUser: any;
  currentAccount: any;
}

function getMobilePageTitle(pathname: string): string {
  if (pathname === '/' || pathname.startsWith('/rice/reports')) return 'Financial Reports';
  if (pathname.startsWith('/rice/disbursement')) return 'Disbursement';
  if (pathname.startsWith('/rice/balances/dashboard')) return 'Obligation Dashboard';
  if (pathname.startsWith('/rice/balances/registry')) return 'Earmarked Registry';
  if (pathname.startsWith('/rice/balances')) return 'Allotment vs Obligation';
  if (pathname.startsWith('/rice/physical/ds-2026-2027-distribution-status')) return 'DS 2026-2027 Status';
  if (pathname.startsWith('/rice/physical/summary-of-supplies')) return 'Summary of Supplies';
  if (pathname.startsWith('/rice/physical/deliveries')) return 'Delivery Sites';
  if (pathname.startsWith('/rice/physical')) return 'Physical Dashboard';
  if (pathname.startsWith('/rice/programs')) return 'Rice Programs';
  if (pathname.startsWith('/rice/farmers')) return 'Beneficiary Directory';
  if (pathname.startsWith('/commodity-claims')) return 'Commodity Claims';
  if (pathname.startsWith('/admin/users')) return 'Staff Access Control';
  if (pathname.startsWith('/admin/profiles')) return 'Profile Database';
  return 'DA-RFO-CAR Portal';
}

export default function MobileAppChrome({
  onOpenDrawer,
  currentUser,
  currentAccount,
}: MobileAppChromeProps) {
  const pathname = usePathname();
  const [moreOpen, setMoreOpen] = useState(false);
  const [isGeneratingReport, setIsGeneratingReport] = useState(false);

  const pageTitle = getMobilePageTitle(pathname);
  const isLoggedIn = Boolean(currentUser || currentAccount);

  const handleGenerateReport = async () => {
    if (isGeneratingReport) return;
    try {
      setIsGeneratingReport(true);
      const { exportComprehensiveRiceReport } = await import('@/utils/reportPresentationExport');
      await exportComprehensiveRiceReport();
      setMoreOpen(false);
    } catch (err: any) {
      alert('Failed to generate report: ' + (err?.message || 'Unknown error'));
    } finally {
      setIsGeneratingReport(false);
    }
  };

  const navItems = [
    {
      label: 'Reports',
      href: '/',
      icon: FileText,
      active: pathname === '/' || pathname.startsWith('/rice/reports'),
    },
    {
      label: 'Disb.',
      href: '/rice/disbursement',
      icon: CreditCard,
      active: pathname.startsWith('/rice/disbursement'),
    },
    {
      label: 'Oblig.',
      href: '/rice/balances',
      icon: Coins,
      active: pathname.startsWith('/rice/balances'),
    },
    {
      label: 'Physical',
      href: '/rice/physical',
      icon: BarChart3,
      active: pathname === '/rice/physical',
    },
  ];

  const isMoreActive =
    moreOpen ||
    pathname.startsWith('/rice/physical/ds-2026-2027-distribution-status') ||
    pathname.startsWith('/rice/physical/summary-of-supplies') ||
    pathname.startsWith('/rice/programs') ||
    pathname.startsWith('/rice/farmers') ||
    pathname.startsWith('/commodity-claims') ||
    pathname.startsWith('/admin');

  return (
    <>
      {/* Dedicated Mobile Top App Bar */}
      <header className="mobile-app-topbar" aria-label="Mobile navigation header">
        <div className="mobile-app-brand">
          <img
            src="/da-logo.png"
            alt="DA-RFO-CAR"
            className="mobile-app-logo"
          />
          <div className="mobile-app-title-wrap">
            <span className="mobile-app-kicker">DA-RFO-CAR · RICE UNIT</span>
            <strong className="mobile-app-title">{pageTitle}</strong>
          </div>
        </div>

        <div className="mobile-app-actions">
          {!isLoggedIn && (
            <Link
              href="/login"
              className="mobile-app-signin-pill"
              aria-label="Staff Sign In"
            >
              <LogIn size={13} />
              <span>Sign In</span>
            </Link>
          )}
          <button
            type="button"
            onClick={onOpenDrawer}
            className="mobile-app-menu-btn"
            aria-label="Open full navigation menu"
          >
            <Menu size={19} />
          </button>
        </div>
      </header>

      {/* Expandable Mobile Quick-Switch Sheet (Physical Subpages, Obligation Dashboard, Report) */}
      {moreOpen && (
        <div
          className="mobile-sheet-backdrop"
          onClick={() => setMoreOpen(false)}
          aria-hidden="true"
        >
          <div
            className="mobile-quick-sheet"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-label="More Rice Program Modules"
          >
            <div className="mobile-sheet-header">
              <div>
                <span className="mobile-sheet-kicker">Quick Modules</span>
                <strong className="mobile-sheet-title">Rice Program Views &amp; Tools</strong>
              </div>
              <button
                type="button"
                onClick={() => setMoreOpen(false)}
                className="mobile-sheet-close"
                aria-label="Close quick menu"
              >
                <X size={16} />
              </button>
            </div>

            <div className="mobile-sheet-links">
              <Link
                href="/rice/balances/dashboard"
                onClick={() => setMoreOpen(false)}
                className={`mobile-sheet-link ${pathname === '/rice/balances/dashboard' ? 'active' : ''}`}
              >
                <BarChart3 size={17} />
                <span>Obligation Dashboard</span>
                <ChevronRight size={15} className="mobile-sheet-arrow" />
              </Link>

              <Link
                href="/rice/physical/ds-2026-2027-distribution-status"
                onClick={() => setMoreOpen(false)}
                className={`mobile-sheet-link ${pathname.startsWith('/rice/physical/ds-2026-2027-distribution-status') ? 'active' : ''}`}
              >
                <Sun size={17} />
                <span>DS 2026-2027 Distribution Status</span>
                <ChevronRight size={15} className="mobile-sheet-arrow" />
              </Link>

              <Link
                href="/rice/physical/summary-of-supplies"
                onClick={() => setMoreOpen(false)}
                className={`mobile-sheet-link ${pathname.startsWith('/rice/physical/summary-of-supplies') ? 'active' : ''}`}
              >
                <Package size={17} />
                <span>Summary of Supplies</span>
                <ChevronRight size={15} className="mobile-sheet-arrow" />
              </Link>

              <button
                type="button"
                onClick={handleGenerateReport}
                disabled={isGeneratingReport}
                className="mobile-sheet-link mobile-sheet-report-btn"
              >
                {isGeneratingReport ? <Loader2 size={17} className="spin" /> : <FileBarChart size={17} />}
                <span>{isGeneratingReport ? 'Generating Report...' : 'Generate Report (.pptx)'}</span>
                <ChevronRight size={15} className="mobile-sheet-arrow" />
              </button>

              <button
                type="button"
                onClick={() => {
                  setMoreOpen(false);
                  onOpenDrawer();
                }}
                className="mobile-sheet-link"
              >
                <Sliders size={17} />
                <span>Full Sidebar &amp; Account Menu</span>
                <ChevronRight size={15} className="mobile-sheet-arrow" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Fixed Mobile Bottom Navigation Bar */}
      <nav className="mobile-bottom-nav" aria-label="Mobile primary navigation">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setMoreOpen(false)}
              className={`mobile-bottom-nav-item ${item.active ? 'active' : ''}`}
            >
              <Icon size={19} strokeWidth={item.active ? 2.4 : 1.9} />
              <span>{item.label}</span>
            </Link>
          );
        })}

        <button
          type="button"
          onClick={() => setMoreOpen((prev) => !prev)}
          className={`mobile-bottom-nav-item ${isMoreActive ? 'active' : ''}`}
          aria-expanded={moreOpen}
        >
          <LayoutGrid size={19} strokeWidth={isMoreActive ? 2.4 : 1.9} />
          <span>More</span>
        </button>
      </nav>
    </>
  );
}
