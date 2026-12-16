'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  Wheat,
  FileText,
  Users,
  Package,
  Coins,
  LogIn,
  LogOut,
  UserPlus,
  ShieldCheck,
  Building,
  ChevronRight,
  ChevronDown,
  Folder,
  FolderOpen,
  Layers,
  X,
  ExternalLink,
  Sparkles,
  Lock,
  PanelLeftClose,
  PanelLeftOpen,
  Sliders,
  UserCheck,
  BarChart3,
  Truck,
  Sun,
  CreditCard,
  FileBarChart,
  Loader2,
} from 'lucide-react';
import { createClient } from '@/utils/supabase/client';

interface PortalSidebarProps {
  isOpen: boolean;
  onClose: () => void;
  isCollapsed?: boolean;
  onToggleCollapse?: () => void;
}

interface NavItem {
  label: string;
  href: string;
  icon: any;
  badge?: string;
  badgeType?: 'gold' | 'green' | 'muted';
  isSubItem?: boolean;
  subItems?: NavItem[];
  requireAuth?: boolean;
  requireBeneficiary?: boolean;
  requireAdmin?: boolean;
}

export default function PortalSidebar({
  isOpen,
  onClose,
  isCollapsed = false,
  onToggleCollapse,
}: PortalSidebarProps) {
  const pathname = usePathname();
  const router = useRouter();

  // On mobile drawer (when isOpen is true), sidebar should always be expanded/full-featured
  const effectiveCollapsed = isCollapsed && !isOpen;

  // Auth state
  const [user, setUser] = useState<any>(null);
  const [profile, setProfile] = useState<any>(null);

  // Comprehensive Presentation Export State
  const [isGeneratingReport, setIsGeneratingReport] = useState(false);
  const [reportToast, setReportToast] = useState<string | null>(null);

  // Year Folder Accordion State (2026 expanded by default, 2027 collapsed by default)
  const [openFolders, setOpenFolders] = useState<Record<'2026' | '2027', boolean>>({
    '2026': true,
    '2027': false,
  });

  const toggleFolder = (year: '2026' | '2027') => {
    setOpenFolders((prev) => ({ ...prev, [year]: !prev[year] }));
  };

  const handleGenerateReport = async () => {
    if (isGeneratingReport) return;
    try {
      setIsGeneratingReport(true);
      const { exportComprehensiveRiceReport } = await import('@/utils/reportPresentationExport');
      const filename = await exportComprehensiveRiceReport();
      setReportToast(`Report generated: ${filename}`);
      setTimeout(() => setReportToast(null), 5000);
    } catch (err: any) {
      console.error('Error generating report from sidebar:', err);
      alert('Failed to generate report: ' + (err?.message || 'Unknown error'));
    } finally {
      setIsGeneratingReport(false);
    }
  };

  const supabase = createClient();

  useEffect(() => {
    const fetchUserData = async () => {
      try {
        // 1. Fetch authoritative profile and permissions from /api/auth/me
        const res = await fetch('/api/auth/me');
        if (res.ok) {
          const authData = await res.json();
          if (authData.authenticated && authData.user) {
            setUser(authData.user);
            setProfile(authData.account);
            return;
          }
        }

        // 2. Fallback: Check Supabase directly if session exists
        const { data: { user: sbUser } } = await supabase.auth.getUser();
        if (sbUser) {
          setUser(sbUser);
          const { data: prof } = await supabase
            .from('profiles')
            .select('*')
            .eq('id', sbUser.id)
            .single();
          const role = prof?.role || sbUser.user_metadata?.role || (sbUser.email === 'super.admin@car.da.gov.ph' ? 'super_admin' : 'staff');
          const isSuper = role === 'super_admin' || role === 'admin' || sbUser.email === 'super.admin@car.da.gov.ph';
          if (prof) {
            setProfile({
              full_name: prof.full_name,
              role: prof.role,
              department: prof.department,
              status: prof.is_approved ? 'active' : 'pending_approval',
              allowed_modules: isSuper
                ? ['mod-general', 'mod-rice', 'mod-beneficiary', 'mod-finance', 'mod-admin']
                : ['mod-general'],
            });
          } else {
            setProfile({
              full_name: sbUser.user_metadata?.full_name || sbUser.email?.split('@')[0],
              role: role,
              department: sbUser.user_metadata?.department || 'Rice Program Coordinating Unit',
              status: 'active',
              allowed_modules: isSuper
                ? ['mod-general', 'mod-rice', 'mod-beneficiary', 'mod-finance', 'mod-admin']
                : ['mod-general'],
            });
          }
          return;
        }

        // 3. Fallback: Check for da_admin_session cookie (only if no Supabase session)
        const match = document.cookie.match(/(?:^|;\s*)da_admin_session=([^;]+)/);
        if (match) {
          try {
            const admin = JSON.parse(decodeURIComponent(match[1]));
            if (admin?.email && (admin.email === 'super.admin@car.da.gov.ph' || admin.email === 'admin@car.da.gov.ph')) {
              setUser({
                id: admin.id || 'usr-001',
                email: admin.email,
                user_metadata: {
                  full_name: admin.full_name,
                  role: admin.role,
                  department: admin.department,
                },
              } as any);
              setProfile({
                full_name: admin.full_name,
                role: admin.role,
                department: admin.department,
                status: 'active',
                allowed_modules: ['mod-general', 'mod-rice', 'mod-beneficiary', 'mod-finance', 'mod-admin'],
              });
            }
          } catch { }
        } else {
          setUser(null);
          setProfile(null);
        }
      } catch (e) {
        console.error('Error fetching user in sidebar:', e);
      }
    };

    fetchUserData();

    // Listen for live updates triggered by Super Admin actions
    const handlePermissionsUpdated = () => {
      fetchUserData();
    };
    window.addEventListener('da_permissions_updated', handlePermissionsUpdated);
    window.addEventListener('focus', handlePermissionsUpdated);

    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (_event, session) => {
      const u = session?.user ?? null;
      if (!u) {
        setUser(null);
        setProfile(null);
      } else {
        fetchUserData();
      }
    });

    return () => {
      window.removeEventListener('da_permissions_updated', handlePermissionsUpdated);
      window.removeEventListener('focus', handlePermissionsUpdated);
      subscription.unsubscribe();
    };
  }, []);

  const handleSignOut = async () => {
    try {
      await supabase.auth.signOut();
    } catch { }
    document.cookie = 'da_admin_session=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT; max-age=0';
    setUser(null);
    setProfile(null);
    router.refresh();
    window.location.href = '/';
  };

  // Navigation Links (Clean Flat Structure)
  const navItems: NavItem[] = [
    { label: 'Financial Reports', href: '/rice/reports', icon: FileText },
    { label: 'Disbursement', href: '/rice/disbursement', icon: CreditCard },
    {
      label: 'Obligation',
      href: '/rice/balances',
      icon: Coins,
      subItems: [
        {
          label: 'Allotment vs Obligation',
          href: '/rice/balances',
          icon: Coins,
          isSubItem: true,
        },
        {
          label: 'Obligation Dashboard',
          href: '/rice/balances/dashboard',
          icon: BarChart3,
          isSubItem: true,
        },
      ],
    },
    {
      label: 'Physical Dashboard',
      href: '/rice/physical',
      icon: BarChart3,
      subItems: [
        {
          label: 'DS 2026-2027 Distribution Status',
          href: '/rice/physical/ds-2026-2027-distribution-status',
          icon: Sun,
          isSubItem: true,
        },
        // Hidden for now
        // {
        //   label: 'Delivery Sites',
        //   href: '/rice/physical/deliveries',
        //   icon: Truck,
        //   isSubItem: true,
        // },
        {
          label: 'Summary of Supplies',
          href: '/rice/physical/summary-of-supplies',
          icon: Package,
          isSubItem: true,
        },
      ],
    },
    { label: 'Staff Access Control', href: '/admin/users', icon: UserCheck, requireAdmin: true },
  ];

  const userRole = (profile?.role || user?.user_metadata?.role || (user?.email === 'super.admin@car.da.gov.ph' ? 'super_admin' : 'staff')).toLowerCase();
  const isSuperAdmin = Boolean(user && (userRole === 'super_admin' || user?.email === 'super.admin@car.da.gov.ph'));
  const isSuperAdminOrAdmin = Boolean(user && (['super_admin', 'admin'].includes(userRole) || user?.email?.includes('admin')));
  const allowed = Array.isArray(profile?.allowed_modules) ? profile.allowed_modules : [];
  const hasBeneficiaryAccess = isSuperAdmin || allowed.includes('mod-beneficiary');
  const isSuspended = profile?.status === 'suspended';

  const visibleNavItems = navItems.filter((item) => {
    if (isSuspended) return false;
    if (item.requireAdmin) return isSuperAdminOrAdmin;
    if (item.requireBeneficiary) return hasBeneficiaryAccess;
    if (item.requireAuth) return Boolean(user);
    return true;
  });

  const isItemActive = (href: string) => {
    if (href === '/' || href === '/rice/reports') {
      return pathname === '/' || pathname === '/rice/reports';
    }
    if (href === '/rice') {
      return pathname === '/rice';
    }
    if (href === '/rice/balances') {
      return pathname.startsWith('/rice/balances');
    }
    if (href === '/rice/physical') {
      return pathname === '/rice/physical';
    }
    if (href.includes('#')) {
      const base = href.split('#')[0];
      return pathname === (base || '/');
    }
    return pathname === href || pathname.startsWith(href + '/');
  };

  const displayName = profile?.full_name || user?.user_metadata?.full_name || user?.email?.split('@')[0] || 'Personnel';
  const roleName = userRole.toUpperCase().replace('_', ' ');

  const year2026Items = visibleNavItems.filter((item) => !item.requireAdmin);
  const adminItems = visibleNavItems.filter((item) => item.requireAdmin);

  const renderNavItem = (item: NavItem) => {
    const IconComponent = item.icon;
    const isActive = isItemActive(item.href);
    const hasSubItems = Boolean(item.subItems && item.subItems.length > 0);

    return (
      <div key={item.label} className="module-item-group">
        <div style={{ position: 'relative', display: 'flex', alignItems: 'center', width: '100%' }}>
          <Link
            href={item.href}
            onClick={onClose}
            className={`module-link ${isActive ? 'active' : ''}`}
            title={item.label}
            style={{ flex: 1 }}
          >
            <span className="module-link-left">
              <IconComponent size={effectiveCollapsed ? 18 : 16} className="module-link-icon" />
              <span className="module-link-title">{item.label}</span>
            </span>

            {!effectiveCollapsed && item.badge && (
              <span className={`module-badge badge-${item.badgeType || 'muted'}`}>
                {item.badge}
              </span>
            )}

            {effectiveCollapsed && item.badge && (
              <span className="minimized-badge-dot" title={item.badge} />
            )}
          </Link>
        </div>

        {/* Branched Menu Sub-Items (Automatically Displayed Sub-Category) */}
        {hasSubItems && !effectiveCollapsed && (
          <div
            className="sidebar-branched-body"
            style={{
              position: 'relative',
            }}
          >
            <div
              className="sidebar-branched-tree"
              style={{
                position: 'relative',
                height: 8 + item.subItems!.length * 38,
                padding: '4px 0',
                boxSizing: 'border-box',
              }}
            >
              <svg
                className="sidebar-branched-lines"
                width={60}
                height={8 + item.subItems!.length * 38}
                aria-hidden="true"
                style={{
                  position: 'absolute',
                  top: 0,
                  left: 0,
                  overflow: 'visible',
                  pointerEvents: 'none',
                  opacity: 1,
                }}
              >
                {/* Trunk rail line aligned directly under the Physical module icon (X = 32px) */}
                <path
                  d={`M 32 0 V ${4 + (item.subItems!.length - 1) * 38 + 19 - 8}`}
                  fill="none"
                  stroke="rgba(255, 255, 255, 0.22)"
                  strokeWidth={1.75}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                {/* Branch rail curves for each child */}
                {item.subItems!.map((_, k) => {
                  const y = 4 + k * 38 + 19;
                  return (
                    <path
                      key={`branch-${k}`}
                      d={`M 32 ${y - 8} A 8 8 0 0 0 40 ${y} H 48`}
                      fill="none"
                      stroke="rgba(255, 255, 255, 0.22)"
                      strokeWidth={1.75}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  );
                })}
                {/* Animated reach accent line in DA-CAR Gold */}
                {item.subItems!.map((sub, k) => {
                  const isSubActive = pathname === sub.href;
                  const y = 4 + k * 38 + 19;
                  const pathLen = (y - 8) + (Math.PI * 8) / 2 + (48 - 32 - 8);
                  return (
                    <path
                      key={`reach-${sub.label}`}
                      d={`M 32 0 V ${y - 8} A 8 8 0 0 0 40 ${y} H 48`}
                      fill="none"
                      stroke="#fbbf24"
                      strokeWidth={1.75}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      style={{
                        strokeDasharray: pathLen,
                        strokeDashoffset: isSubActive ? 0 : pathLen,
                        transition: 'stroke-dashoffset 400ms cubic-bezier(0.23, 1, 0.32, 1)',
                      }}
                    />
                  );
                })}
              </svg>

              {/* Child sub-item links */}
              {item.subItems!.map((sub) => {
                const isSubActive = pathname === sub.href;
                const SubIcon = sub.icon;
                return (
                  <Link
                    key={sub.label}
                    href={sub.href}
                    onClick={onClose}
                    tabIndex={0}
                    className={`module-link ${isSubActive ? 'active' : ''} module-sublink`}
                    title={sub.label}
                    style={{
                      height: 38,
                      paddingLeft: '52px',
                      display: 'flex',
                      alignItems: 'center',
                      position: 'relative',
                      background: 'transparent',
                      border: 'none',
                      boxShadow: 'none',
                    }}
                  >
                    <span className="module-link-left" style={{ alignItems: 'center', gap: 7 }}>
                      {SubIcon && (
                        <SubIcon
                          size={14}
                          style={{
                            color: isSubActive ? '#fbbf24' : 'rgba(255, 255, 255, 0.7)',
                            flexShrink: 0,
                            transition: 'color 0.2s ease',
                          }}
                        />
                      )}
                      <span
                        className="module-link-title"
                        style={{
                          whiteSpace: 'normal',
                          lineHeight: '1.25',
                          fontSize: '12px',
                          fontWeight: isSubActive ? 600 : 500,
                          color: isSubActive ? '#ffffff' : 'rgba(255, 255, 255, 0.8)',
                        }}
                      >
                        {sub.label === 'DS 2026-2027 Distribution Status' ? (
                          <>
                            <span style={{ display: 'block', fontWeight: 600 }}>DS 2026-2027</span>
                            <span style={{ display: 'block', fontSize: '11px', opacity: 0.88 }}>Distribution status</span>
                          </>
                        ) : (
                          sub.label
                        )}
                      </span>
                    </span>

                    {sub.badge && (
                      <span className={`module-badge badge-${sub.badgeType || 'muted'}`}>
                        {sub.badge}
                      </span>
                    )}
                  </Link>
                );
              })}
            </div>
          </div>
        )}

        {/* Generate Report Action Button right after the 4 Core Reporting Modules */}
        {item.href === '/rice/physical' && (
          <div
            key="sidebar-generate-report-item"
            style={{
              marginTop: effectiveCollapsed ? 6 : 8,
              marginBottom: effectiveCollapsed ? 8 : 6,
              padding: effectiveCollapsed ? 0 : '0 2px',
            }}
          >
            <button
              type="button"
              onClick={handleGenerateReport}
              disabled={isGeneratingReport}
              className="sidebar-generate-report-btn"
              title="Generate report (.pptx)"
              aria-label="Generate report"
            >
              <span className="sidebar-generate-report-left">
                {isGeneratingReport ? (
                  <Loader2 size={effectiveCollapsed ? 18 : 16} className="spin" style={{ color: '#eab308', flexShrink: 0 }} />
                ) : (
                  <FileBarChart size={effectiveCollapsed ? 18 : 16} style={{ color: '#eab308', flexShrink: 0 }} />
                )}
                <span className="sidebar-generate-report-title">
                  {isGeneratingReport ? 'Generating report...' : 'Generate report'}
                </span>
              </span>
            </button>
            {reportToast && !effectiveCollapsed && (
              <div
                style={{
                  margin: '6px 2px 0',
                  padding: '6px 8px',
                  borderRadius: 6,
                  background: 'rgba(16, 185, 129, 0.15)',
                  border: '1px solid rgba(52, 211, 153, 0.35)',
                  color: '#a7f3d0',
                  fontSize: '11px',
                  lineHeight: '1.25',
                  wordBreak: 'break-all',
                }}
              >
                ✓ {reportToast}
              </div>
            )}
          </div>
        )}
      </div>
    );
  };

  return (
    <aside
      className={`portal-sidebar ${isOpen ? 'open' : ''} ${effectiveCollapsed ? 'minimized' : ''}`}
      aria-label="Portal Navigation"
    >
      {/* Sidebar Header Brand */}
      <div className="sidebar-brand-box" style={{ position: 'relative', zIndex: 2 }}>
        <Link href="/" className="sidebar-brand" onClick={onClose} title="DA-CAR | Rice Program Coordinating Unit">
          <span className="sidebar-seal-wrapper">
            <div className="sidebar-wheat-badge">
              <img
                src="/da-logo.png"
                alt="Department of Agriculture Seal"
                width={40}
                height={40}
                style={{ width: '100%', height: '100%', objectFit: 'contain', borderRadius: '50%' }}
              />
            </div>
          </span>
          <div className="sidebar-brand-text">
            <strong>DA-RFO-CAR</strong>
            <span className="sidebar-portal-tag">Rice Program Coordinating Unit</span>
          </div>
        </Link>

        {/* Desktop Minimize Toggle Button */}
        {onToggleCollapse && (
          <button
            type="button"
            onClick={onToggleCollapse}
            className={`sidebar-minimize-btn ${effectiveCollapsed ? 'is-collapsed' : ''}`}
            aria-label={effectiveCollapsed ? 'Expand sidebar' : 'Minimize sidebar'}
            title={effectiveCollapsed ? 'Expand sidebar' : 'Minimize sidebar'}
          >
            <PanelLeftClose
              size={16}
              style={{
                transform: effectiveCollapsed ? 'rotate(180deg)' : 'rotate(0deg)',
                transition: 'transform 0.35s cubic-bezier(0.4, 0, 0.2, 1)',
              }}
            />
          </button>
        )}

        {/* Mobile close button */}
        <button
          type="button"
          onClick={onClose}
          className="sidebar-close-btn"
          aria-label="Close navigation sidebar"
        >
          <X size={20} />
        </button>
      </div>



      {/* Navigation Links (Grouped by Year Folders) */}
      <div className="sidebar-modules-scroll" style={{ position: 'relative', zIndex: 2 }}>
        <nav className="module-nav-list" aria-label="Portal Navigation" style={{ padding: '6px 6px 14px' }}>
          {effectiveCollapsed ? (
            <>
              {year2026Items.map(renderNavItem)}
            </>
          ) : (
            <>
              {/* 2026 Folder (Expanded by default) */}
              {year2026Items.length > 0 && (
                <div className="sidebar-year-folder" style={{ marginBottom: 6 }}>
                  <button
                    type="button"
                    onClick={() => toggleFolder('2026')}
                    aria-expanded={openFolders['2026']}
                    className="module-link"
                    style={{
                      width: '100%',
                      justifyContent: 'space-between',
                      background: openFolders['2026'] ? 'rgba(255, 255, 255, 0.06)' : 'transparent',
                      border: 'none',
                      borderRadius: 8,
                      cursor: 'pointer',
                    }}
                  >
                    <span className="module-link-left">
                      {openFolders['2026'] ? (
                        <FolderOpen size={16} className="module-link-icon" style={{ color: '#fbbf24' }} />
                      ) : (
                        <Folder size={16} className="module-link-icon" style={{ color: '#fbbf24' }} />
                      )}
                      <span className="module-link-title" style={{ fontWeight: 700, letterSpacing: '0.02em' }}>
                        2026
                      </span>
                    </span>
                    <ChevronDown
                      size={15}
                      style={{
                        color: 'rgba(255, 255, 255, 0.65)',
                        transform: openFolders['2026'] ? 'rotate(0deg)' : 'rotate(-90deg)',
                        transition: 'transform 0.2s ease',
                        flexShrink: 0,
                      }}
                    />
                  </button>

                  <div
                    aria-hidden={!openFolders['2026']}
                    style={{
                      display: 'grid',
                      gridTemplateRows: openFolders['2026'] ? '1fr' : '0fr',
                      opacity: openFolders['2026'] ? 1 : 0,
                      visibility: openFolders['2026'] ? 'visible' : 'hidden',
                      transition: 'grid-template-rows 280ms cubic-bezier(0.22, 1, 0.36, 1), opacity 220ms ease, visibility 280ms',
                    }}
                  >
                    <div style={{ overflow: 'hidden', minHeight: 0 }}>
                      <div
                        style={{
                          marginTop: 4,
                          marginLeft: 10,
                          paddingLeft: 8,
                          borderLeft: '1px solid rgba(255, 255, 255, 0.12)',
                        }}
                      >
                        {year2026Items.map(renderNavItem)}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* 2027 Folder (Collapsed by default) */}
              {!isSuspended && (
                <div className="sidebar-year-folder" style={{ marginBottom: 6 }}>
                  <button
                    type="button"
                    onClick={() => toggleFolder('2027')}
                    aria-expanded={openFolders['2027']}
                    className="module-link"
                    style={{
                      width: '100%',
                      justifyContent: 'space-between',
                      background: openFolders['2027'] ? 'rgba(255, 255, 255, 0.06)' : 'transparent',
                      border: 'none',
                      borderRadius: 8,
                      cursor: 'pointer',
                    }}
                  >
                    <span className="module-link-left">
                      {openFolders['2027'] ? (
                        <FolderOpen size={16} className="module-link-icon" style={{ color: '#fbbf24' }} />
                      ) : (
                        <Folder size={16} className="module-link-icon" style={{ color: '#fbbf24' }} />
                      )}
                      <span className="module-link-title" style={{ fontWeight: 700, letterSpacing: '0.02em' }}>
                        2027
                      </span>
                    </span>
                    <ChevronDown
                      size={15}
                      style={{
                        color: 'rgba(255, 255, 255, 0.65)',
                        transform: openFolders['2027'] ? 'rotate(0deg)' : 'rotate(-90deg)',
                        transition: 'transform 0.2s ease',
                        flexShrink: 0,
                      }}
                    />
                  </button>

                  <div
                    aria-hidden={!openFolders['2027']}
                    style={{
                      display: 'grid',
                      gridTemplateRows: openFolders['2027'] ? '1fr' : '0fr',
                      opacity: openFolders['2027'] ? 1 : 0,
                      visibility: openFolders['2027'] ? 'visible' : 'hidden',
                      transition: 'grid-template-rows 280ms cubic-bezier(0.22, 1, 0.36, 1), opacity 220ms ease, visibility 280ms',
                    }}
                  >
                    <div style={{ overflow: 'hidden', minHeight: 0 }}>
                      <div
                        style={{
                          marginTop: 4,
                          marginLeft: 10,
                          paddingLeft: 10,
                          borderLeft: '1px solid rgba(255, 255, 255, 0.12)',
                        }}
                      >
                        <div
                          style={{
                            padding: '10px 12px',
                            borderRadius: 8,
                            border: '1px dashed rgba(255, 255, 255, 0.18)',
                            background: 'rgba(255, 255, 255, 0.03)',
                            color: 'rgba(255, 255, 255, 0.65)',
                            fontSize: '11.5px',
                            lineHeight: '1.4',
                          }}
                        >
                          2027 dashboards
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </>
          )}

          {/* Administration Section */}
          {adminItems.length > 0 && (
            <>
              {!effectiveCollapsed ? (
                <div
                  style={{
                    padding: '14px 10px 6px',
                    fontSize: '10.5px',
                    fontWeight: 700,
                    letterSpacing: '0.08em',
                    textTransform: 'uppercase',
                    color: 'rgba(255, 255, 255, 0.45)',
                    borderTop: '1px solid rgba(255, 255, 255, 0.08)',
                    marginTop: 8,
                  }}
                >
                  Administration
                </div>
              ) : (
                <div
                  style={{
                    height: 1,
                    background: 'rgba(255, 255, 255, 0.1)',
                    margin: '10px 4px',
                  }}
                />
              )}
              {adminItems.map(renderNavItem)}
            </>
          )}
        </nav>
      </div>

      {/* Sidebar Footer User / Auth Module */}
      <div className="sidebar-user-footer" style={{ position: 'relative', zIndex: 1 }}>
        {user ? (
          <div className="sidebar-user-card" title={effectiveCollapsed ? `${displayName} (${roleName})` : undefined}>
            <div className="sidebar-user-info">
              <span className="sidebar-user-avatar">
                {displayName.charAt(0).toUpperCase()}
              </span>
              <div className="sidebar-user-details">
                <strong className="sidebar-user-name">{displayName}</strong>
                <span className="sidebar-user-dept">{profile?.department || 'Rice Coordinating Unit'}</span>
                <div style={{ display: 'flex', gap: 4, alignItems: 'center', marginTop: 2, flexWrap: 'wrap' }}>
                  <span className={`sidebar-role-tag role-${roleName.toLowerCase()}`}>{roleName}</span>
                  {profile?.status === 'restricted' && (
                    <span
                      className="sidebar-role-tag"
                      style={{ background: '#fef3c7', color: '#92400e', border: '1px solid #fde68a', fontSize: 10 }}
                      title="Accessibility limited to specific modules by Super Admin"
                    >
                      RESTRICTED
                    </span>
                  )}
                  {profile?.status === 'suspended' && (
                    <span
                      className="sidebar-role-tag"
                      style={{ background: '#fee2e2', color: '#991b1b', border: '1px solid #fecaca', fontSize: 10 }}
                      title="Account suspended by Super Admin"
                    >
                      SUSPENDED
                    </span>
                  )}
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={handleSignOut}
              className="sidebar-signout-btn"
              title="Sign out of administrative portal"
            >
              <LogOut size={15} />
              <span>Sign Out</span>
            </button>
          </div>
        ) : (
          <div className="sidebar-auth-actions">
            <div className="sidebar-auth-note">
              <ShieldCheck size={14} className="sidebar-shield-icon" />
              <span>Staff & Officer Portal Access</span>
            </div>
            <div className="sidebar-auth-btns">
              <Link
                href="/login"
                className="button button-primary sidebar-btn"
                onClick={onClose}
                title="Sign In"
              >
                <LogIn size={15} />
                <span>Sign In</span>
              </Link>
            </div>
          </div>
        )}
      </div>

      {/* Cordillera Rice Terraces & Golden Palay Background */}
      {!effectiveCollapsed && (
        <div
          aria-hidden="true"
          style={{
            pointerEvents: 'none',
            userSelect: 'none',
            position: 'absolute',
            left: 0,
            right: 0,
            bottom: 0,
            height: 430,
            overflow: 'hidden',
            zIndex: 0,
            maskImage: 'linear-gradient(to top, rgba(0,0,0,1) 62%, rgba(0,0,0,0) 100%)',
            WebkitMaskImage: 'linear-gradient(to top, rgba(0,0,0,1) 62%, rgba(0,0,0,0) 100%)',
          }}
        >
          <img
            src="/sidebar-rice-terraces.jpg"
            alt=""
            style={{
              width: '100%',
              height: '100%',
              objectFit: 'cover',
              objectPosition: 'center bottom',
              display: 'block',
              opacity: 0.85,
              filter: 'brightness(1.22) contrast(1.08)',
            }}
          />
        </div>
      )}
    </aside>
  );
}
