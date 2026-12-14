'use client';

import React, { useState, useMemo, useDeferredValue } from 'react';
import LiveSyncPill from './LiveSyncPill';
import {
  DrySeasonSheetData,
  CategoryData,
  ProvinceTotalRow,
  ProvinceInterventionData,
  SubInterventionItem,
} from '@/utils/fetchDrySeasonSheet';
import {
  Wheat,
  BarChart3,
  TrendingUp,
  RefreshCw,
  Search,
  ChevronDown,
  ChevronRight,
  MapPin,
  Package,
  Layers,
  CheckCircle2,
  AlertCircle,
  ExternalLink,
  X,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  LabelList,
} from 'recharts';

interface Props {
  initialData: DrySeasonSheetData;
}

type CommodityTabKey = 'hybrid-seeds' | 'fert-hybrid' | 'fert-inbred' | 'biofert-asa';

const CAR_PROVINCES = ['ABRA', 'APAYAO', 'BENGUET', 'IFUGAO', 'KALINGA', 'MT. PROVINCE'];

function ProvinceTitleCell({
  province,
  rate,
  onClick,
}: {
  province: string;
  rate: number;
  onClick: () => void;
}) {
  return (
    <div
      onClick={onClick}
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'flex-start',
        gap: 5,
        cursor: 'pointer',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
        <span style={{ fontSize: 13.5, fontWeight: 700, color: '#0f172a' }}>{province}</span>
        <ChevronRight size={13} style={{ color: '#cbd5e1', strokeWidth: 2.5 }} />
      </div>

      {rate >= 50 ? (
        <span
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 5,
            fontSize: 10.5,
            fontWeight: 700,
            color: '#17392b',
            background: '#e9f0e8',
            border: '1px solid #c5d6c3',
            padding: '2px 8px',
            borderRadius: 999,
          }}
        >
          <span style={{ width: 5, height: 5, borderRadius: '50%', background: '#205039' }} />
          On Track
        </span>
      ) : rate > 0 ? (
        <span
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 5,
            fontSize: 10.5,
            fontWeight: 700,
            color: '#7a5c12',
            background: '#f8f0d9',
            border: '1px solid #e6cf8b',
            padding: '2px 8px',
            borderRadius: 999,
          }}
        >
          <span style={{ width: 5, height: 5, borderRadius: '50%', background: '#c29424' }} />
          Active
        </span>
      ) : (
        <span
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 5,
            fontSize: 10.5,
            fontWeight: 500,
            color: '#94a3b8',
            background: '#f8fafc',
            border: '1px solid #e2e8f0',
            padding: '2px 7px',
            borderRadius: 999,
          }}
        >
          <span style={{ width: 5, height: 5, borderRadius: '50%', background: '#cbd5e1' }} />
          No Activity yet
        </span>
      )}
    </div>
  );
}

function CommodityCell({
  accomp,
  target,
  isSelected = false,
  itemsCount = 0,
  onClick,
}: {
  accomp: number;
  target: number;
  isSelected?: boolean;
  itemsCount?: number;
  onClick?: () => void;
}) {
  const balance = target - accomp;
  const rate = target > 0 ? (accomp / target) * 100 : 0;
  const isSurplus = balance < 0;
  const hasAccomp = accomp > 0;

  return (
    <div
      onClick={onClick}
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: 3,
        padding: isSelected ? '8px 10px' : '4px 6px',
        borderRadius: 8,
        cursor: onClick ? 'pointer' : 'default',
        background: isSelected ? '#e9f0e8' : 'transparent',
        border: isSelected ? '1.5px solid #17392b' : '1.5px solid transparent',
        boxShadow: isSelected ? '0 2px 8px rgba(23, 57, 43, 0.14)' : 'none',
        transition: 'all 0.15s ease',
      }}
      className={!isSelected ? 'hover:bg-slate-100/70' : ''}
      title={onClick ? `Click to view breakdown (${itemsCount} items recorded)` : undefined}
    >
      {/* Top: Accomp + Rate Badge */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
        <span
          style={{
            fontSize: hasAccomp ? 14 : 13,
            fontWeight: hasAccomp ? 700 : 500,
            color: hasAccomp ? '#102b21' : '#cbd5e1',
          }}
        >
          {accomp.toLocaleString()} ha
        </span>
        <span
          style={{
            fontSize: 11,
            fontWeight: hasAccomp ? 700 : 500,
            color: rate >= 50 ? '#17392b' : rate > 0 ? '#7a5c12' : '#cbd5e1',
            background: rate >= 50 ? '#e9f0e8' : rate > 0 ? '#f8f0d9' : 'transparent',
            border: rate >= 50 ? '1px solid #c5d6c3' : rate > 0 ? '1px solid #e6cf8b' : 'none',
            padding: rate > 0 ? '1px 7px' : '0',
            borderRadius: 4,
          }}
        >
          {rate.toFixed(1)}%
        </span>
      </div>

      {/* Middle: Progress Bar */}
      <div style={{ width: '100%', height: 5, background: '#f1f5f9', borderRadius: 3, overflow: 'hidden', margin: '4px 0' }}>
        <div
          style={{
            width: `${Math.min(100, rate)}%`,
            height: '100%',
            background: rate >= 50 ? '#17392b' : rate > 0 ? '#c29424' : 'transparent',
            borderRadius: 3,
          }}
        />
      </div>

      {/* Bottom: Subtext or Surplus Badge & items count pill */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 4 }}>
        {isSurplus ? (
          <span
            style={{
              background: '#e9f0e8',
              border: '1px solid #c5d6c3',
              color: '#17392b',
              fontSize: 10.5,
              fontWeight: 700,
              padding: '1px 6px',
              borderRadius: 4,
              display: 'inline-block',
            }}
          >
            Surplus +{Math.abs(balance).toLocaleString()} ha
          </span>
        ) : (
          <span
            style={{
              fontSize: 11,
              color: hasAccomp ? '#4b6356' : '#cbd5e1',
            }}
          >
            of {target.toLocaleString()} • {balance.toLocaleString()} left
          </span>
        )}

        {itemsCount > 0 && (
          <span
            style={{
              fontSize: 10,
              fontWeight: 600,
              color: isSelected ? '#17392b' : '#4b6356',
              background: isSelected ? '#c5d6c3' : '#f4f7f4',
              padding: '1px 6px',
              borderRadius: 4,
              display: 'inline-flex',
              alignItems: 'center',
              gap: 2,
            }}
          >
            {itemsCount} {itemsCount === 1 ? 'item' : 'items'} {isSelected ? '▲' : '▼'}
          </span>
        )}
      </div>
    </div>
  );
}

function InlineInterventionBreakdown({
  province,
  categoryKey,
  interventions,
  onClose,
  onOpenDrawer,
  onSwitchCategory,
}: {
  province: string;
  categoryKey: CommodityTabKey;
  interventions: SubInterventionItem[];
  onClose: () => void;
  onOpenDrawer: () => void;
  onSwitchCategory: (key: CommodityTabKey) => void;
}) {
  const categoryMeta: Record<CommodityTabKey, { name: string; subtitle: string }> = {
    'hybrid-seeds': {
      name: 'Hybrid Seeds',
      subtitle: 'Varieties (e.g. PHB 85, Bigante Plus, M20, SL-19, HYVAR)',
    },
    'fert-hybrid': {
      name: 'Fertilizer (Hybrid)',
      subtitle: 'Inputs (Urea Granular, Complete 14-14-14, Liquid Urea / Humi N, T14 Powder)',
    },
    'fert-inbred': {
      name: 'Fertilizers (Inbred)',
      subtitle: 'Inputs (Urea Granular, Complete, Liquid Urea, T14 Powder)',
    },
    'biofert-asa': {
      name: 'Biofert ASA',
      subtitle: 'Biofertilizers (Unigrow, Consort, Yama/Bio N, EMAS, Xplorer Glory)',
    },
  };

  const meta = categoryMeta[categoryKey];

  return (
    <div
      style={{
        background: '#ffffff',
        border: '1px solid #c5d6c3',
        borderRadius: 10,
        boxShadow: '0 4px 14px rgba(15, 23, 42, 0.08)',
        overflow: 'hidden',
      }}
    >
      {/* Top Header of Inline Breakdown */}
      <div
        style={{
          padding: '12px 18px',
          background: '#f4f7f4',
          borderBottom: '1px solid #c5d6c3',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 10,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <span
            style={{
              padding: '3px 8px',
              borderRadius: 6,
              background: '#e9f0e8',
              border: '1px solid #c5d6c3',
              color: '#17392b',
              fontSize: 11,
              fontWeight: 700,
              textTransform: 'uppercase',
              letterSpacing: '0.04em',
            }}
          >
            {province}
          </span>
          <div>
            <div style={{ fontSize: 14, fontWeight: 700, color: '#102b21' }}>
              {meta.name} — Itemized Breakdown
            </div>
            <div style={{ fontSize: 11, color: '#4b6356' }}>
              {meta.subtitle}
            </div>
          </div>
        </div>

        {/* Action Controls & Category Switcher */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
          {[
            { id: 'hybrid-seeds' as CommodityTabKey, label: 'Seeds' },
            { id: 'fert-hybrid' as CommodityTabKey, label: 'Fert (Hybrid)' },
            { id: 'fert-inbred' as CommodityTabKey, label: 'Fert (Inbred)' },
            { id: 'biofert-asa' as CommodityTabKey, label: 'Biofert ASA' },
          ].map((c) => {
            const isCatActive = categoryKey === c.id;
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => onSwitchCategory(c.id)}
                style={{
                  padding: '4px 10px',
                  borderRadius: 999,
                  fontSize: 11,
                  fontWeight: isCatActive ? 700 : 500,
                  color: isCatActive ? '#ffffff' : '#4b6356',
                  background: isCatActive ? '#17392b' : '#ffffff',
                  border: isCatActive ? '1px solid #17392b' : '1px solid #c5d6c3',
                  cursor: 'pointer',
                  transition: 'all 0.15s ease',
                }}
              >
                {c.label}
              </button>
            );
          })}

          <button
            type="button"
            onClick={onOpenDrawer}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 4,
              padding: '4px 10px',
              borderRadius: 6,
              fontSize: 11,
              fontWeight: 700,
              color: '#7a5c12',
              background: '#f8f0d9',
              border: '1px solid #e6cf8b',
              cursor: 'pointer',
              marginLeft: 4,
            }}
            title="Open comprehensive inspection sidebar drawer"
          >
            <ExternalLink size={12} />
            Side Drawer
          </button>

          <button
            type="button"
            onClick={onClose}
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              width: 26,
              height: 26,
              borderRadius: '50%',
              background: '#ffffff',
              border: '1px solid #cbd5e1',
              color: '#64748b',
              cursor: 'pointer',
            }}
            aria-label="Close inline breakdown"
          >
            <X size={14} />
          </button>
        </div>
      </div>

      {/* Sub-table of Varieties or Inputs */}
      {interventions.length === 0 ? (
        <div style={{ padding: '24px 20px', textAlign: 'center', color: '#94a3b8', fontSize: 13 }}>
          No individual variety or item entries logged for {province} under {meta.name}.
        </div>
      ) : (
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12.5 }}>
            <thead>
              <tr style={{ background: '#f8faf8', borderBottom: '1px solid #c5d6c3' }}>
                <th style={{ textAlign: 'left', padding: '9px 16px', fontWeight: 700, color: '#102b21' }}>
                  VARIETY / INPUT ITEM
                </th>
                <th style={{ textAlign: 'center', padding: '9px 12px', fontWeight: 600, color: '#4b6356' }}>
                  UNIT
                </th>
                <th style={{ textAlign: 'right', padding: '9px 14px', fontWeight: 700, color: '#7a5c12' }}>
                  TARGET ALLOCATION
                </th>
                <th style={{ textAlign: 'right', padding: '9px 14px', fontWeight: 700, color: '#4b6356' }}>
                  DELIVERED TO DROP-OFF
                </th>
                <th style={{ textAlign: 'right', padding: '9px 14px', fontWeight: 700, color: '#17392b' }}>
                  DISTRIBUTED AREA (Ha) / QTY
                </th>
                <th style={{ textAlign: 'center', padding: '9px 14px', fontWeight: 700, color: '#102b21', width: 140 }}>
                  DELIVERY STATUS
                </th>
              </tr>
            </thead>
            <tbody>
              {interventions.map((item, idx) => {
                const deliveryRate =
                  item.deliveredTarget > 0 ? (item.deliveredActual / item.deliveredTarget) * 100 : 0;
                return (
                  <tr
                    key={`${item.name}-${idx}`}
                    style={{
                      borderBottom: '1px solid #f1f5f9',
                      background: idx % 2 === 0 ? '#ffffff' : '#fafafa',
                    }}
                  >
                    <td style={{ padding: '10px 16px', fontWeight: 600, color: '#102b21' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#205039' }} />
                        {item.name}
                      </div>
                    </td>
                    <td style={{ textAlign: 'center', padding: '10px 12px', color: '#64748b' }}>
                      {item.unit || 'Bags'}
                    </td>
                    <td style={{ textAlign: 'right', padding: '10px 14px', color: '#7a5c12', fontWeight: 600 }}>
                      {item.deliveredTarget ? `${item.deliveredTarget.toLocaleString()} ${item.unit || ''}` : '-'}
                    </td>
                    <td style={{ textAlign: 'right', padding: '10px 14px', color: '#334155', fontWeight: 600 }}>
                      {item.deliveredActual ? `${item.deliveredActual.toLocaleString()} ${item.unit || ''}` : '-'}
                    </td>
                    <td style={{ textAlign: 'right', padding: '10px 14px', color: '#17392b', fontWeight: 700 }}>
                      {item.distributedArea
                        ? `${item.distributedArea.toLocaleString()} ha`
                        : item.distributedQty
                        ? `${item.distributedQty.toLocaleString()} ${item.unit || ''}`
                        : '-'}
                    </td>
                    <td style={{ textAlign: 'center', padding: '10px 14px' }}>
                      {item.deliveredTarget > 0 ? (
                        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 3 }}>
                          <span
                            style={{
                              fontSize: 10.5,
                              fontWeight: 700,
                              color: deliveryRate >= 100 ? '#17392b' : deliveryRate > 0 ? '#7a5c12' : '#94a3b8',
                            }}
                          >
                            {deliveryRate.toFixed(1)}% Delivered
                          </span>
                          <div style={{ width: 80, height: 4, background: '#e2e8f0', borderRadius: 2, overflow: 'hidden' }}>
                            <div
                              style={{
                                width: `${Math.min(100, deliveryRate)}%`,
                                height: '100%',
                                background: deliveryRate >= 100 ? '#17392b' : '#c29424',
                                borderRadius: 2,
                              }}
                            />
                          </div>
                        </div>
                      ) : (
                        <span style={{ fontSize: 11, color: '#94a3b8' }}>-</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function OverallAccomplishedCell({
  rate,
  totalAccomp,
  totalTarget,
  isGrandTotal = false,
}: {
  rate: number;
  totalAccomp: number;
  totalTarget: number;
  isGrandTotal?: boolean;
}) {
  const isHigh = rate >= 50;
  const isZero = rate === 0;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 3, padding: '2px 0' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
        <span
          style={{
            fontSize: isGrandTotal ? 16 : 14.5,
            fontWeight: 800,
            color: isHigh || isGrandTotal ? '#17392b' : isZero ? '#cbd5e1' : '#7a5c12',
          }}
        >
          {rate.toFixed(2)}%
        </span>
        <span
          style={{
            fontSize: 12,
            fontWeight: isGrandTotal ? 800 : 600,
            color: isHigh || isGrandTotal ? '#205039' : isZero ? '#cbd5e1' : '#4b6356',
          }}
        >
          {totalAccomp.toLocaleString()} ha
        </span>
      </div>

      <div style={{ width: '100%', height: 5, background: '#f1f5f9', borderRadius: 3, overflow: 'hidden', margin: '4px 0' }}>
        <div
          style={{
            width: `${Math.min(100, rate)}%`,
            height: '100%',
            background: isHigh || isGrandTotal ? '#17392b' : '#c29424',
            borderRadius: 3,
          }}
        />
      </div>

      <div style={{ fontSize: 11, color: isGrandTotal ? '#17392b' : '#64748b', fontWeight: isGrandTotal ? 600 : 400 }}>
        {isGrandTotal ? 'Total Target: ' : 'Target: '}
        {totalTarget.toLocaleString()} ha
      </div>
    </div>
  );
}

export default function DrySeasonClient({ initialData }: Props) {
  const [data, setData] = useState<DrySeasonSheetData>(initialData);
  const [activeTab, setActiveTab] = useState<'total' | 'hybrid-seeds' | 'fert-hybrid' | 'fert-inbred' | 'biofert-asa'>('total');
  const [searchTerm, setSearchTerm] = useState('');
  const deferredSearchTerm = useDeferredValue(searchTerm);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [expandedProvinces, setExpandedProvinces] = useState<Record<string, boolean>>({});
  const [expandedCell, setExpandedCell] = useState<{
    province: string;
    category: CommodityTabKey;
  } | null>(null);
  const [selectedProducts, setSelectedProducts] = useState<string[]>([]);
  const [isMobile, setIsMobile] = useState(false);
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>((initialData as any)?.fetchedAt || null);
  const [isSyncing, setIsSyncing] = useState(false);

  const toggleProductFilter = (productName: string) => {
    setSelectedProducts((prev) =>
      prev.includes(productName)
        ? prev.filter((p) => p !== productName)
        : [...prev, productName]
    );
  };

  React.useEffect(() => {
    setSelectedProducts([]);
  }, [activeTab]);

  React.useEffect(() => {
    const checkMobile = () => setIsMobile(window.innerWidth <= 640);
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  const toggleCellExpand = (province: string, category: CommodityTabKey) => {
    if (expandedCell?.province === province && expandedCell?.category === category) {
      setExpandedCell(null);
    } else {
      setExpandedCell({ province, category });
    }
  };

  const getInterventionsFor = (provinceName: string, categoryId: string): SubInterventionItem[] => {
    const cat = data.categories.find((c) => c.id === categoryId);
    if (!cat) return [];
    const prov = cat.provinces.find(
      (p) => p.province.toUpperCase() === provinceName.toUpperCase()
    );
    return prov?.interventions || [];
  };
  const [isDrawerClosing, setIsDrawerClosing] = useState(false);
  const [drawerState, setDrawerState] = useState<{
    isOpen: boolean;
    province: string;
    categoryTab: CommodityTabKey;
  }>({
    isOpen: false,
    province: 'ABRA',
    categoryTab: 'hybrid-seeds',
  });

  const openDrawer = (
    province: string,
    categoryTab: CommodityTabKey = 'hybrid-seeds'
  ) => {
    setIsDrawerClosing(false);
    setDrawerState({
      isOpen: true,
      province,
      categoryTab,
    });
  };

  const closeDrawer = () => {
    if (isDrawerClosing) return;
    setIsDrawerClosing(true);
    setTimeout(() => {
      setDrawerState((prev) => ({ ...prev, isOpen: false }));
      setIsDrawerClosing(false);
    }, 220);
  };

  React.useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        closeDrawer();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const toggleExpand = (key: string) => {
    setExpandedProvinces((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  // Continuous background auto-sync (polls every 15s + syncs on tab focus)
  React.useEffect(() => {
    let isMounted = true;

    const fetchLatest = async () => {
      try {
        if (isMounted) setIsSyncing(true);
        const res = await fetch('/api/rice/ds-distribution', {
          cache: 'no-store',
          headers: { 'Cache-Control': 'no-cache' },
        });
        if (res.ok && isMounted) {
          const json = await res.json();
          if (json.data) {
            setData(json.data);
            setLastSyncedAt(new Date().toISOString());
          }
        }
      } catch (err) {
        // Silent failure in background
      } finally {
        if (isMounted) setIsSyncing(false);
      }
    };

    const intervalId = setInterval(fetchLatest, 15000);
    const handleFocus = () => {
      fetchLatest();
    };

    window.addEventListener('focus', handleFocus);

    return () => {
      isMounted = false;
      clearInterval(intervalId);
      window.removeEventListener('focus', handleFocus);
    };
  }, []);

  const refreshData = async () => {
    setIsRefreshing(true);
    try {
      const res = await fetch('/api/rice/ds-distribution', { method: 'POST' });
      if (res.ok) {
        const json = await res.json();
        if (json.data) {
          setData(json.data);
        }
      }
    } catch (e) {
      console.error('Failed to refresh Dry Season data:', e);
    } finally {
      setIsRefreshing(false);
    }
  };

  // Filtered Province Totals
  const filteredProvinceTotals = useMemo(() => {
    if (!deferredSearchTerm.trim()) return data.provinceTotals;
    const term = deferredSearchTerm.toLowerCase().trim();
    return data.provinceTotals.filter((p) => p.province.toLowerCase().includes(term));
  }, [data.provinceTotals, deferredSearchTerm]);

  // Active Category Data (when viewing a specific intervention)
  const activeCategory = useMemo<CategoryData | undefined>(() => {
    if (activeTab === 'total') return undefined;
    return data.categories.find((c) => c.id === activeTab);
  }, [data.categories, activeTab]);

  const availableProducts = useMemo<string[]>(() => {
    if (!activeCategory) return [];
    const seen = new Set<string>();
    const list: string[] = [];
    for (const prov of activeCategory.provinces) {
      for (const item of prov.interventions) {
        const name = item.name.trim();
        if (name && !seen.has(name)) {
          seen.add(name);
          list.push(name);
        }
      }
    }
    return list;
  }, [activeCategory]);

  const filteredCategoryProvinces = useMemo<ProvinceInterventionData[]>(() => {
    if (!activeCategory) return [];

    const hasProductFilter = selectedProducts.length > 0;
    const selectedSet = new Set(selectedProducts);
    const term = deferredSearchTerm.toLowerCase().trim();

    return activeCategory.provinces
      .filter((p) => {
        if (!term) return true;
        const matchProv = p.province.toLowerCase().includes(term);
        const matchInterv = p.interventions.some((i) => i.name.toLowerCase().includes(term));
        return matchProv || matchInterv;
      })
      .map((p) => {
        if (!hasProductFilter) return p;

        const matchedInterventions = p.interventions.filter((i) =>
          selectedSet.has(i.name.trim())
        );
        const filteredAccomp = matchedInterventions.reduce(
          (sum, i) => sum + (i.distributedArea || 0),
          0
        );
        const filteredBalance = matchedInterventions.reduce(
          (sum, i) => sum + (i.balance ?? 0),
          0
        );
        const filteredRate =
          p.target > 0 ? Math.round((filteredAccomp / p.target) * 10000) / 100 : 0;

        return {
          ...p,
          accomp: filteredAccomp,
          balance: filteredBalance,
          rate: filteredRate,
          interventions: matchedInterventions,
        };
      });
  }, [activeCategory, deferredSearchTerm, selectedProducts]);

  // Drawer data calculations
  const drawerCategory = useMemo(() => {
    return data.categories.find((c) => c.id === drawerState.categoryTab) || data.categories[0];
  }, [data.categories, drawerState.categoryTab]);

  const drawerProvinceData = useMemo(() => {
    if (!drawerCategory) return undefined;
    return drawerCategory.provinces.find((p) => p.province === drawerState.province);
  }, [drawerCategory, drawerState.province]);

  const drawerTarget = drawerProvinceData?.target || 0;
  const drawerAccomp = drawerProvinceData?.accomp || 0;
  const drawerBalance = drawerTarget - drawerAccomp;
  const drawerRate = drawerTarget > 0 ? (drawerAccomp / drawerTarget) * 100 : 0;
  const drawerRegTarget = drawerCategory?.target || 0;
  const drawerRegAccomp = drawerCategory?.accomp || 0;
  const drawerTargetShare = drawerRegTarget > 0 ? (drawerTarget / drawerRegTarget) * 100 : 0;
  const drawerAccompShare = drawerRegAccomp > 0 ? (drawerAccomp / drawerRegAccomp) * 100 : 0;

  const drawerKicker = useMemo(() => {
    if (drawerState.categoryTab === 'hybrid-seeds') return 'SEEDS INTERVENTION BREAKDOWN';
    if (drawerState.categoryTab.includes('fert')) return 'FERTILIZER INTERVENTION BREAKDOWN';
    return 'BIOFERT INTERVENTION BREAKDOWN';
  }, [drawerState.categoryTab]);

  const drawerCategoryDisplayName = useMemo(() => {
    if (drawerState.categoryTab === 'hybrid-seeds') return 'Hybrid Seeds';
    if (drawerState.categoryTab === 'fert-hybrid') return 'Fertilizer (Hybrid)';
    if (drawerState.categoryTab === 'fert-inbred') return 'Fertilizers (Inbred)';
    if (drawerState.categoryTab === 'biofert-asa') return 'Biofert ASA';
    return drawerCategory?.name || '';
  }, [drawerState.categoryTab, drawerCategory]);

  const formatHa = (val: number) => {
    return val.toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 2 }) + ' ha';
  };

  const getRateBadgeClass = (rate: number) => {
    if (rate >= 80) return 'rate-high';
    if (rate >= 30) return 'rate-mid';
    if (rate > 0) return 'rate-low';
    return 'rate-zero';
  };

  const chartConfig = useMemo(() => {
    if (activeTab !== 'total' && activeCategory) {
      const rows = filteredCategoryProvinces.map((p) => {
        const rate = p.target > 0 ? (p.accomp / p.target) * 100 : 0;
        return {
          label: p.province,
          target: p.target,
          accomp: p.accomp,
          rate,
          rateLabel: `${rate.toFixed(1)}%`,
        };
      });
      return {
        title: `${activeCategory.name} — Provincial Summary`,
        subtitle: `Target vs. Accomplished Area (ha) by CAR Province`,
        totalTarget: activeCategory.target,
        totalAccomp: activeCategory.accomp,
        totalRate: activeCategory.rate,
        rows,
      };
    }

    const items = [
      {
        label: 'Hybrid Seeds',
        target: data.grandTotal.targetSeeds,
        accomp: data.grandTotal.accompSeeds,
      },
      {
        label: 'Fert (Hybrid)',
        target: data.grandTotal.targetFertH,
        accomp: data.grandTotal.accompFertH,
      },
      {
        label: 'Fert (Inbred)',
        target: data.grandTotal.targetFertI,
        accomp: data.grandTotal.accompFertI,
      },
      {
        label: 'Biofert ASA',
        target: data.grandTotal.targetBiofert,
        accomp: data.grandTotal.accompBiofert,
      },
    ];
    return {
      title: 'Summary of Regional per Commodity',
      subtitle: 'Regional Target vs. Accomplished Area (ha) across 6 CAR Provinces',
      totalTarget: data.grandTotal.totalTarget,
      totalAccomp: data.grandTotal.totalAccomp,
      totalRate: data.grandTotal.rate,
      rows: items.map((item) => {
        const rate = item.target > 0 ? (item.accomp / item.target) * 100 : 0;
        return {
          ...item,
          rate,
          rateLabel: `${rate.toFixed(1)}%`,
        };
      }),
    };
  }, [activeTab, activeCategory, filteredCategoryProvinces, data.grandTotal]);

  return (
    <div className="dry-season-dashboard">
      {/* 1. REGIONAL SUMMARY PER COMMODITY CHART */}
      <section
        style={{
          background: '#ffffff',
          border: '1px solid #c5d6c3',
          borderTop: '4px solid #17392b',
          borderRadius: 12,
          padding: '18px 20px',
          marginBottom: 22,
          boxShadow: '0 2px 6px rgba(15, 23, 42, 0.04)',
        }}
      >
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12,
            marginBottom: 14,
          }}
        >
          <div>
            <h2 style={{ margin: 0, fontSize: 16, fontWeight: 800, color: '#102b21' }}>
              {chartConfig.title}
            </h2>
            <p style={{ margin: '3px 0 0', fontSize: 12, color: '#4b6356' }}>
              {chartConfig.subtitle}
            </p>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
            <LiveSyncPill lastSyncedAt={lastSyncedAt} isSyncing={isSyncing} />
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                padding: '4px 10px',
                borderRadius: 999,
                background: '#f8f0d9',
                border: '1px solid #e6cf8b',
                fontSize: 11.5,
                fontWeight: 700,
                color: '#7a5c12',
              }}
            >
              <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#d4a937' }} />
              Target: {chartConfig.totalTarget.toLocaleString()} ha
            </span>
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                padding: '4px 10px',
                borderRadius: 999,
                background: '#e9f0e8',
                border: '1px solid #c5d6c3',
                fontSize: 11.5,
                fontWeight: 700,
                color: '#17392b',
              }}
            >
              <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#17392b' }} />
              Accomplished: {chartConfig.totalAccomp.toLocaleString()} ha ({chartConfig.totalRate.toFixed(2)}%)
            </span>
          </div>
        </div>

        <div style={{ width: '100%', height: isMobile ? 285 : 260 }}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={chartConfig.rows}
              margin={{ top: 26, right: isMobile ? 8 : 16, left: isMobile ? 0 : 4, bottom: isMobile ? 8 : 4 }}
              barGap={isMobile ? 4 : 12}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
              <XAxis
                dataKey="label"
                interval={0}
                angle={isMobile ? -25 : 0}
                textAnchor={isMobile ? 'end' : 'middle'}
                height={isMobile ? 56 : 30}
                tick={{ fontSize: isMobile ? 10 : 12, fontWeight: 700, fill: '#102b21' }}
              />
              <YAxis
                tick={{ fontSize: isMobile ? 10 : 11, fill: '#64748b' }}
                tickFormatter={(v) => {
                  const n = Number(v) || 0;
                  return n >= 1000 ? `${(n / 1000).toFixed(0)}K${isMobile ? '' : ' ha'}` : `${n}${isMobile ? '' : ' ha'}`;
                }}
                width={isMobile ? 42 : 62}
              />
              <Tooltip
                labelFormatter={(label) => {
                  const row = chartConfig.rows.find((c) => c.label === label);
                  return row ? `${label} (${row.rate.toFixed(2)}% Accomplished)` : String(label);
                }}
                formatter={(val) => `${(Number(val) || 0).toLocaleString()} ha`}
              />
              <Legend wrapperStyle={{ fontSize: isMobile ? 11 : 12 }} />
              <Bar
                dataKey="target"
                name="Regional Target (ha)"
                fill="#d4a937"
                radius={[5, 5, 0, 0]}
                maxBarSize={isMobile ? 30 : 58}
              >
                <LabelList
                  dataKey="target"
                  content={(props) => {
                    const x = Number(props.x) || 0;
                    const y = Number(props.y) || 0;
                    const width = Number(props.width) || 0;
                    const val = Number(props.value) || 0;
                    const labelText = isMobile
                      ? val >= 1000
                        ? `${(val / 1000).toFixed(1)}K`
                        : `${val}`
                      : `${val.toLocaleString()} ha`;
                    return (
                      <text
                        x={x + width / 2}
                        y={y - 6}
                        textAnchor="middle"
                        fill="#7a5c12"
                        fontSize={isMobile ? 9.5 : 11}
                        fontWeight={700}
                      >
                        {labelText}
                      </text>
                    );
                  }}
                />
              </Bar>
              <Bar
                dataKey="accomp"
                name="Accomplished Area (ha)"
                fill="#17392b"
                radius={[5, 5, 0, 0]}
                maxBarSize={isMobile ? 30 : 58}
              >
                <LabelList
                  dataKey="rateLabel"
                  content={(props) => {
                    const x = Number(props.x) || 0;
                    const y = Number(props.y) || 0;
                    const width = Number(props.width) || 0;
                    return (
                      <text
                        x={x + width / 2}
                        y={y - 6}
                        textAnchor="middle"
                        fill="#17392b"
                        fontSize={isMobile ? 9.5 : 11}
                        fontWeight={700}
                      >
                        {String(props.value ?? '')}
                      </text>
                    );
                  }}
                />
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>

      {/* 2. NAVIGATION BAR & TOOLBAR */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 12,
          padding: '12px 16px',
          background: '#ffffff',
          border: '1px solid #e2e8f0',
          borderRadius: 8,
          marginBottom: 16,
        }}
      >
        {/* Module Category Tabs */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
          <button
            type="button"
            onClick={() => setActiveTab('total')}
            style={{
              border: 'none',
              background: activeTab === 'total' ? '#17392b' : 'transparent',
              color: activeTab === 'total' ? '#ffffff' : '#4b6356',
              fontWeight: activeTab === 'total' ? 700 : 500,
              fontSize: 12.5,
              padding: '7px 14px',
              borderRadius: 6,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              transition: 'all 0.15s ease',
            }}
          >
            <BarChart3 size={15} />
            <span>Total by Province</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('hybrid-seeds')}
            style={{
              border: 'none',
              background: activeTab === 'hybrid-seeds' ? '#17392b' : 'transparent',
              color: activeTab === 'hybrid-seeds' ? '#ffffff' : '#4b6356',
              fontWeight: activeTab === 'hybrid-seeds' ? 700 : 500,
              fontSize: 12.5,
              padding: '7px 14px',
              borderRadius: 6,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              transition: 'all 0.15s ease',
            }}
          >
            <Wheat size={15} />
            <span>Hybrid Seeds</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('fert-hybrid')}
            style={{
              border: 'none',
              background: activeTab === 'fert-hybrid' ? '#17392b' : 'transparent',
              color: activeTab === 'fert-hybrid' ? '#ffffff' : '#4b6356',
              fontWeight: activeTab === 'fert-hybrid' ? 700 : 500,
              fontSize: 12.5,
              padding: '7px 14px',
              borderRadius: 6,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              transition: 'all 0.15s ease',
            }}
          >
            <Package size={15} />
            <span>FERTILIZER (HYBRID)</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('fert-inbred')}
            style={{
              border: 'none',
              background: activeTab === 'fert-inbred' ? '#17392b' : 'transparent',
              color: activeTab === 'fert-inbred' ? '#ffffff' : '#4b6356',
              fontWeight: activeTab === 'fert-inbred' ? 700 : 500,
              fontSize: 12.5,
              padding: '7px 14px',
              borderRadius: 6,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              transition: 'all 0.15s ease',
            }}
          >
            <Layers size={15} />
            <span>FERTILIZERS (INBRED)</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('biofert-asa')}
            style={{
              border: 'none',
              background: activeTab === 'biofert-asa' ? '#17392b' : 'transparent',
              color: activeTab === 'biofert-asa' ? '#ffffff' : '#4b6356',
              fontWeight: activeTab === 'biofert-asa' ? 700 : 500,
              fontSize: 12.5,
              padding: '7px 14px',
              borderRadius: 6,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              transition: 'all 0.15s ease',
            }}
          >
            <Package size={15} />
            <span>BIOFERT ASA</span>
          </button>
        </div>

        {/* Right Search Input & Google Sheet Reference */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{ position: 'relative', width: 220 }}>
            <Search size={14} style={{ position: 'absolute', left: 10, top: 10, color: '#94a3b8' }} />
            <input
              type="text"
              placeholder="Search province..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              style={{
                width: '100%',
                padding: '6px 10px 6px 30px',
                fontSize: 12.5,
                border: '1px solid #cbd5e1',
                borderRadius: 6,
                outline: 'none',
              }}
            />
          </div>
        </div>
      </div>

      {/* 3. TAB CONTENT */}
      {/* ------------------------------------------------------------------ */}
      {/* TAB 1: TOTAL BY PROVINCE TABLE                                     */}
      {/* ------------------------------------------------------------------ */}
      {activeTab === 'total' && (
        <div style={{ background: '#ffffff', border: '1px solid #c5d6c3', borderTop: '4px solid #17392b', borderRadius: 12, overflow: 'hidden', boxShadow: '0 2px 6px rgba(15, 23, 42, 0.04)' }}>
          <div style={{ padding: '14px 18px', background: '#f4f7f4', borderBottom: '1px solid #c5d6c3', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <h3 style={{ fontSize: 16, fontWeight: 800, color: '#102b21', margin: 0 }}>
                Total by Province — Target vs Accomplishment
              </h3>
            </div>
            <span style={{ fontSize: 11, background: '#e9f0e8', border: '1px solid #c5d6c3', color: '#17392b', padding: '4px 10px', borderRadius: 999, fontWeight: 700 }}>
              6 Provinces
            </span>
          </div>

          <div style={{ overflowX: 'auto' }}>
            <table className="ds-table" style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
              <thead>
                <tr style={{ background: '#f8faf8', borderBottom: '1px solid #c5d6c3' }}>
                  <th style={{ textAlign: 'left', padding: '14px 18px', fontWeight: 700, color: '#4b6356', fontSize: 11.5, letterSpacing: '0.04em', width: '15%' }}>
                    PROVINCE
                  </th>
                  <th
                    onClick={() => setActiveTab('hybrid-seeds')}
                    style={{ textAlign: 'left', padding: '14px 18px', fontWeight: 700, color: '#102b21', width: '17%', cursor: 'pointer' }}
                    className="hover:bg-slate-100/80 transition-colors"
                    title="Click to switch to Hybrid Seeds view"
                  >
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                      <span>HYBRID SEEDS</span>
                      <span style={{ fontSize: 9.5, fontWeight: 700, color: '#17392b', background: '#e9f0e8', border: '1px solid #c5d6c3', padding: '1px 6px', borderRadius: 4 }}>
                        Varieties ↗
                      </span>
                    </div>
                    <span style={{ fontSize: 10, fontWeight: 500, color: '#64748b' }}>Accomp • % • Target & Balance</span>
                  </th>
                  <th
                    onClick={() => setActiveTab('fert-hybrid')}
                    style={{ textAlign: 'left', padding: '14px 18px', fontWeight: 700, color: '#102b21', width: '17%', cursor: 'pointer' }}
                    className="hover:bg-slate-100/80 transition-colors"
                    title="Click to switch to Fertilizer (Hybrid) view"
                  >
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                      <span>FERT (HYBRID)</span>
                      <span style={{ fontSize: 9.5, fontWeight: 700, color: '#17392b', background: '#e9f0e8', border: '1px solid #c5d6c3', padding: '1px 6px', borderRadius: 4 }}>
                        Inputs ↗
                      </span>
                    </div>
                    <span style={{ fontSize: 10, fontWeight: 500, color: '#64748b' }}>Accomp • % • Target & Balance</span>
                  </th>
                  <th
                    onClick={() => setActiveTab('fert-inbred')}
                    style={{ textAlign: 'left', padding: '14px 18px', fontWeight: 700, color: '#102b21', width: '17%', cursor: 'pointer' }}
                    className="hover:bg-slate-100/80 transition-colors"
                    title="Click to switch to Fertilizer (Inbred) view"
                  >
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                      <span>FERT (INBRED)</span>
                      <span style={{ fontSize: 9.5, fontWeight: 700, color: '#17392b', background: '#e9f0e8', border: '1px solid #c5d6c3', padding: '1px 6px', borderRadius: 4 }}>
                        Inputs ↗
                      </span>
                    </div>
                    <span style={{ fontSize: 10, fontWeight: 500, color: '#64748b' }}>Accomp • % • Target & Balance</span>
                  </th>
                  <th
                    onClick={() => setActiveTab('biofert-asa')}
                    style={{ textAlign: 'left', padding: '14px 18px', fontWeight: 700, color: '#102b21', width: '17%', cursor: 'pointer' }}
                    className="hover:bg-slate-100/80 transition-colors"
                    title="Click to switch to Biofert ASA view"
                  >
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                      <span>BIOFERT ASA</span>
                      <span style={{ fontSize: 9.5, fontWeight: 700, color: '#17392b', background: '#e9f0e8', border: '1px solid #c5d6c3', padding: '1px 6px', borderRadius: 4 }}>
                        Biofert ↗
                      </span>
                    </div>
                    <span style={{ fontSize: 10, fontWeight: 500, color: '#64748b' }}>Accomp • % • Target & Balance</span>
                  </th>
                  <th style={{ textAlign: 'left', padding: '14px 18px', fontWeight: 700, color: '#102b21', width: '17%' }}>
                    % ACCOMPLISHED<br />
                    <span style={{ fontSize: 10, fontWeight: 500, color: '#64748b' }}>Weighted Overall</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {filteredProvinceTotals.map((row) => {
                  const isSeedsSelected = expandedCell?.province === row.province && expandedCell?.category === 'hybrid-seeds';
                  const isFertHSelected = expandedCell?.province === row.province && expandedCell?.category === 'fert-hybrid';
                  const isFertISelected = expandedCell?.province === row.province && expandedCell?.category === 'fert-inbred';
                  const isBiofertSelected = expandedCell?.province === row.province && expandedCell?.category === 'biofert-asa';

                  const seedsCount = getInterventionsFor(row.province, 'hybrid-seeds').length;
                  const fertHCount = getInterventionsFor(row.province, 'fert-hybrid').length;
                  const fertICount = getInterventionsFor(row.province, 'fert-inbred').length;
                  const biofertCount = getInterventionsFor(row.province, 'biofert-asa').length;

                  const isRowExpanded = expandedCell?.province === row.province;

                  return (
                    <React.Fragment key={row.province}>
                      <tr
                        style={{
                          borderBottom: isRowExpanded ? 'none' : '1px solid #f1f5f9',
                          transition: 'background-color 0.15s ease',
                          background: isRowExpanded ? '#f0fdf4' : '#ffffff',
                        }}
                        className="hover:bg-slate-50"
                      >
                        <td style={{ padding: '14px 18px', verticalAlign: 'middle' }}>
                          <ProvinceTitleCell
                            province={row.province}
                            rate={row.rate}
                            onClick={() => openDrawer(row.province, 'hybrid-seeds')}
                          />
                        </td>
                        <td style={{ padding: '10px 14px', verticalAlign: 'middle' }}>
                          <CommodityCell
                            target={row.targetSeeds}
                            accomp={row.accompSeeds}
                            isSelected={isSeedsSelected}
                            itemsCount={seedsCount}
                            onClick={() => toggleCellExpand(row.province, 'hybrid-seeds')}
                          />
                        </td>
                        <td style={{ padding: '10px 14px', verticalAlign: 'middle' }}>
                          <CommodityCell
                            target={row.targetFertH}
                            accomp={row.accompFertH}
                            isSelected={isFertHSelected}
                            itemsCount={fertHCount}
                            onClick={() => toggleCellExpand(row.province, 'fert-hybrid')}
                          />
                        </td>
                        <td style={{ padding: '10px 14px', verticalAlign: 'middle' }}>
                          <CommodityCell
                            target={row.targetFertI}
                            accomp={row.accompFertI}
                            isSelected={isFertISelected}
                            itemsCount={fertICount}
                            onClick={() => toggleCellExpand(row.province, 'fert-inbred')}
                          />
                        </td>
                        <td style={{ padding: '10px 14px', verticalAlign: 'middle' }}>
                          <CommodityCell
                            target={row.targetBiofert}
                            accomp={row.accompBiofert}
                            isSelected={isBiofertSelected}
                            itemsCount={biofertCount}
                            onClick={() => toggleCellExpand(row.province, 'biofert-asa')}
                          />
                        </td>
                        <td style={{ padding: '14px 18px', verticalAlign: 'middle' }}>
                          <OverallAccomplishedCell
                            rate={row.rate}
                            totalAccomp={row.totalAccomp}
                            totalTarget={row.totalTarget}
                          />
                        </td>
                      </tr>

                      {isRowExpanded && (
                        <tr style={{ background: '#f8fafc', borderBottom: '2px solid #cbd5e1' }}>
                          <td colSpan={6} style={{ padding: '12px 18px 20px' }}>
                            <InlineInterventionBreakdown
                              province={row.province}
                              categoryKey={expandedCell.category}
                              interventions={getInterventionsFor(row.province, expandedCell.category)}
                              onClose={() => setExpandedCell(null)}
                              onOpenDrawer={() => openDrawer(row.province, expandedCell.category)}
                              onSwitchCategory={(cat) => setExpandedCell({ province: row.province, category: cat })}
                            />
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })}
              </tbody>
              <tfoot>
                <tr style={{ background: '#f4f7f4', borderTop: '2px solid #17392b' }}>
                  <td style={{ padding: '16px 18px', verticalAlign: 'middle' }}>
                    <div style={{ fontSize: 13, fontWeight: 800, color: '#102b21' }}>
                      REGIONAL GRAND TOTAL
                    </div>
                    <div style={{ fontSize: 11, color: '#4b6356', marginTop: 2 }}>
                      All 6 CAR Provinces
                    </div>
                  </td>
                  <td style={{ padding: '16px 18px', verticalAlign: 'middle' }}>
                    <CommodityCell
                      target={data.grandTotal.targetSeeds}
                      accomp={data.grandTotal.accompSeeds}
                    />
                  </td>
                  <td style={{ padding: '16px 18px', verticalAlign: 'middle' }}>
                    <CommodityCell
                      target={data.grandTotal.targetFertH}
                      accomp={data.grandTotal.accompFertH}
                    />
                  </td>
                  <td style={{ padding: '16px 18px', verticalAlign: 'middle' }}>
                    <CommodityCell
                      target={data.grandTotal.targetFertI}
                      accomp={data.grandTotal.accompFertI}
                    />
                  </td>
                  <td style={{ padding: '16px 18px', verticalAlign: 'middle' }}>
                    <CommodityCell
                      target={data.grandTotal.targetBiofert}
                      accomp={data.grandTotal.accompBiofert}
                    />
                  </td>
                  <td style={{ padding: '16px 18px', verticalAlign: 'middle', background: '#e9f0e8' }}>
                    <OverallAccomplishedCell
                      rate={data.grandTotal.rate}
                      totalAccomp={data.grandTotal.totalAccomp}
                      totalTarget={data.grandTotal.totalTarget}
                      isGrandTotal
                    />
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>
      )}

      {/* ------------------------------------------------------------------ */}
      {/* TAB 2, 3, 4: DETAILED INTERVENTION BREAKDOWN                       */}
      {/* ------------------------------------------------------------------ */}
      {activeTab !== 'total' && activeCategory && (() => {
        const displayTarget = filteredCategoryProvinces.reduce((s, p) => s + p.target, 0);
        const displayAccomp = filteredCategoryProvinces.reduce((s, p) => s + p.accomp, 0);
        const displayBalance = filteredCategoryProvinces.reduce(
          (s, p) => s + (p.balance ?? Math.max(0, p.target - p.accomp)),
          0
        );
        const displayRate = displayTarget > 0 ? (displayAccomp / displayTarget) * 100 : 0;

        return (
        <div style={{ background: '#ffffff', border: '1px solid #c5d6c3', borderTop: '4px solid #17392b', borderRadius: 12, overflow: 'hidden', boxShadow: '0 2px 6px rgba(15, 23, 42, 0.04)' }}>
          <div
            style={{
              padding: '12px 16px',
              background: '#f4f7f4',
              borderBottom: '1px solid #c5d6c3',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'nowrap',
              gap: 12,
              overflowX: 'auto',
            }}
          >
            <div style={{ flexShrink: 0 }}>
              <h3 style={{ fontSize: 15, fontWeight: 800, color: '#102b21', margin: 0, whiteSpace: 'nowrap' }}>
                {activeCategory.name} — Target vs Accomplishment
              </h3>
              <p style={{ fontSize: 11.5, color: '#4b6356', margin: '2px 0 0', whiteSpace: 'nowrap' }}>
                Detailed provincial operational targets and accomplishments
              </p>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'nowrap', flexShrink: 0 }}>
              {/* Multi-Select Product Filter (Column E products for active tab) */}
              {availableProducts.length > 0 && (
                <div
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 3,
                    padding: 3,
                    borderRadius: 8,
                    background: '#ffffff',
                    border: '1px solid #c5d6c3',
                    flexWrap: 'nowrap',
                    flexShrink: 0,
                  }}
                >
                  <button
                    type="button"
                    onClick={() => setSelectedProducts([])}
                    style={{
                      padding: '4px 8px',
                      borderRadius: 6,
                      border: 'none',
                      fontSize: 10.5,
                      fontWeight: selectedProducts.length === 0 ? 700 : 600,
                      background: selectedProducts.length === 0 ? '#17392b' : 'transparent',
                      color: selectedProducts.length === 0 ? '#ffffff' : '#4b6356',
                      cursor: 'pointer',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    All Products
                  </button>
                  {availableProducts.map((productName) => {
                    const isActive = selectedProducts.includes(productName);
                    return (
                      <button
                        key={productName}
                        type="button"
                        onClick={() => toggleProductFilter(productName)}
                        style={{
                          padding: '4px 8px',
                          borderRadius: 6,
                          border: isActive ? '1px solid #17392b' : '1px solid transparent',
                          fontSize: 10.5,
                          fontWeight: isActive ? 700 : 600,
                          background: isActive ? '#205039' : 'transparent',
                          color: isActive ? '#ffffff' : '#4b6356',
                          cursor: 'pointer',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 3,
                          whiteSpace: 'nowrap',
                        }}
                        title={`Toggle ${productName} (multi-select)`}
                      >
                        {isActive && <span>✓</span>}
                        <span>{productName}</span>
                      </button>
                    );
                  })}
                </div>
              )}

              <span style={{ fontSize: 11.5, color: '#4b6356', whiteSpace: 'nowrap', flexShrink: 0 }}>
                Target: <strong style={{ color: '#7a5c12' }}>{displayTarget.toLocaleString()} ha</strong> · Accomp: <strong style={{ color: '#17392b' }}>{displayAccomp.toLocaleString()} ha</strong> ({displayRate.toFixed(2)}%)
              </span>
            </div>
          </div>

          <div style={{ overflowX: 'auto' }}>
            <table className="ds-table" style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
              <thead>
                <tr style={{ background: '#f8faf8', borderBottom: '1px solid #c5d6c3' }}>
                  <th style={{ textAlign: 'left', padding: '10px 16px', fontWeight: 700, color: '#102b21' }}>PROVINCE / INTERVENTION</th>
                  <th style={{ textAlign: 'right', padding: '10px 16px', fontWeight: 700, color: '#7a5c12' }}>TARGET (Ha)</th>
                  <th style={{ textAlign: 'right', padding: '10px 16px', fontWeight: 700, color: '#17392b' }}>ACCOMPLISHMENT (Ha)</th>
                  <th style={{ textAlign: 'right', padding: '10px 16px', fontWeight: 700, color: '#4b6356' }}>BALANCE (Ha)</th>
                  <th style={{ textAlign: 'center', padding: '10px 16px', fontWeight: 700, color: '#102b21', width: 150 }}>% ACCOMPLISHED</th>
                </tr>
              </thead>
              <tbody>
                {filteredCategoryProvinces.map((prov) => {
                  const isExpanded = Boolean(expandedProvinces[prov.province]);
                  const hasSub = prov.interventions.length > 0;
                  const balance = prov.balance ?? Math.max(0, prov.target - prov.accomp);

                  return (
                    <React.Fragment key={prov.province}>
                      <tr
                        onClick={() => hasSub && toggleExpand(prov.province)}
                        style={{
                          borderBottom: '1px solid #f1f5f9',
                          cursor: hasSub ? 'pointer' : 'default',
                          background: isExpanded ? '#f8fafc' : '#ffffff',
                        }}
                      >
                        <td style={{ padding: '12px 16px', fontWeight: 700, color: '#0f172a' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                            {hasSub && (
                              <span style={{ color: '#64748b' }}>
                                {isExpanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                              </span>
                            )}
                            <span
                              onClick={(e) => {
                                e.stopPropagation();
                                openDrawer(prov.province, activeTab as CommodityTabKey);
                              }}
                              style={{ cursor: 'pointer' }}
                              title={`View ${prov.province} details sidebar`}
                            >
                              {prov.province}
                            </span>
                            {hasSub && (
                              <span style={{ fontSize: 10, background: '#e2e8f0', color: '#475569', padding: '1px 5px', borderRadius: 4 }}>
                                {prov.interventions.length} items
                              </span>
                            )}
                          </div>
                        </td>
                        <td style={{ padding: '12px 16px', textAlign: 'right', fontWeight: 600, color: '#7a5c12' }}>
                          {prov.target.toLocaleString()} ha
                        </td>
                        <td style={{ padding: '12px 16px', textAlign: 'right', fontWeight: 600, color: '#17392b' }}>
                          {prov.accomp.toLocaleString()} ha
                        </td>
                        <td style={{ padding: '12px 16px', textAlign: 'right', fontWeight: 600, color: balance < 0 ? '#a33f32' : balance === 0 ? '#17392b' : '#4b6356' }}>
                          {balance < 0 ? `-${Math.abs(balance).toLocaleString()}` : balance.toLocaleString()}
                        </td>
                        <td style={{ padding: '12px 16px', textAlign: 'center' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8, justifyContent: 'center' }}>
                            <div style={{ flex: 1, height: 7, background: '#e2e8f0', borderRadius: 4, overflow: 'hidden', maxWidth: 60 }}>
                              <div
                                style={{
                                  width: `${Math.min(100, prov.rate)}%`,
                                  height: '100%',
                                  background: prov.rate >= 50 ? '#17392b' : prov.rate > 0 ? '#c29424' : '#cbd5e1',
                                  borderRadius: 4,
                                }}
                              />
                            </div>
                            <span style={{ fontSize: 11.5, fontWeight: 700, color: prov.rate >= 50 ? '#17392b' : prov.rate > 0 ? '#7a5c12' : '#64748b', minWidth: 46, textAlign: 'right' }}>
                              {prov.rate.toFixed(2)}%
                            </span>
                          </div>
                        </td>
                      </tr>

                      {/* Sub-item varieties/interventions dropdown */}
                      {isExpanded &&
                        prov.interventions.map((sub, sIdx) => {
                          return (
                            <tr
                              key={`${prov.province}-${sub.name}-${sIdx}`}
                              style={{ background: '#f8fafc', borderBottom: '1px solid #eef2f6', fontSize: 12 }}
                            >
                              <td style={{ padding: '8px 16px 8px 40px', color: '#475569' }}>
                                <span style={{ color: '#94a3b8', marginRight: 6 }}>↳</span>
                                <strong>{sub.name}</strong> <span style={{ color: '#94a3b8' }}>({sub.unit || 'units'})</span>
                              </td>
                              <td style={{ padding: '8px 16px', textAlign: 'right', color: '#64748b' }}>
                                {sub.deliveredTarget ? `${sub.deliveredTarget.toLocaleString()} ${sub.unit}` : '-'}
                              </td>
                              <td style={{ padding: '8px 16px', textAlign: 'right', color: '#15803d', fontWeight: 600 }}>
                                {sub.distributedArea ? `${sub.distributedArea.toLocaleString()} ha` : sub.distributedQty ? `${sub.distributedQty.toLocaleString()} ${sub.unit}` : '-'}
                              </td>
                              <td style={{ padding: '8px 16px', textAlign: 'right', color: '#94a3b8' }}>
                                {sub.deliveredActual ? `Delivered: ${sub.deliveredActual.toLocaleString()}` : '-'}
                              </td>
                              <td style={{ padding: '8px 16px', textAlign: 'center', color: '#64748b', fontSize: 11 }}>
                                {sub.distributedQty ? `${sub.distributedQty.toLocaleString()} distributed` : '-'}
                              </td>
                            </tr>
                          );
                        })}
                    </React.Fragment>
                  );
                })}
              </tbody>
              <tfoot>
                <tr style={{ background: '#f4f7f4', borderTop: '2px solid #17392b', fontWeight: 800 }}>
                  <td style={{ padding: '14px 16px', color: '#102b21' }}>{activeCategory.name} TOTAL</td>
                  <td style={{ padding: '14px 16px', textAlign: 'right', color: '#7a5c12', fontSize: 14 }}>
                    {displayTarget.toLocaleString()} ha
                  </td>
                  <td style={{ padding: '14px 16px', textAlign: 'right', color: '#17392b', fontSize: 14 }}>
                    {displayAccomp.toLocaleString()} ha
                  </td>
                  <td style={{ padding: '14px 16px', textAlign: 'right', color: displayBalance < 0 ? '#a33f32' : displayBalance === 0 ? '#17392b' : '#4b6356', fontSize: 14 }}>
                    {displayBalance < 0 ? `-${Math.abs(displayBalance).toLocaleString()}` : displayBalance.toLocaleString()}
                  </td>
                  <td style={{ padding: '14px 16px', textAlign: 'center', color: '#17392b', fontSize: 13, background: '#e9f0e8' }}>
                    {displayRate.toFixed(2)}%
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>
        );
      })()}

      {/* 4. PROVINCE INTERVENTION SIDEBAR DRAWER (IMAGE 2 DESIGN WITH SMOOTH ANIMATION) */}
      {(drawerState.isOpen || isDrawerClosing) && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 9999,
            display: 'flex',
            justifyContent: 'flex-end',
          }}
        >
          {/* Backdrop with Fade Animation */}
          <div
            onClick={closeDrawer}
            style={{
              position: 'absolute',
              inset: 0,
              backgroundColor: 'rgba(15, 23, 42, 0.45)',
              backdropFilter: 'blur(3px)',
              animation: isDrawerClosing
                ? 'dsBackdropFadeOut 0.22s cubic-bezier(0.4, 0, 1, 1) forwards'
                : 'dsBackdropFadeIn 0.28s cubic-bezier(0.16, 1, 0.3, 1) forwards',
            }}
          />

          {/* Drawer Pane with Slide & Shadow Animation */}
          <aside
            style={{
              position: 'relative',
              width: 'min(490px, 94vw)',
              height: '100%',
              backgroundColor: '#ffffff',
              display: 'flex',
              flexDirection: 'column',
              zIndex: 10000,
              overflowY: 'auto',
              animation: isDrawerClosing
                ? 'dsDrawerSlideOut 0.22s cubic-bezier(0.4, 0, 0.2, 1) forwards'
                : 'dsDrawerSlideIn 0.32s cubic-bezier(0.16, 1, 0.3, 1) forwards',
              willChange: 'transform',
            }}
          >
            {/* Drawer Header */}
            <div
              style={{
                padding: '20px 24px 16px',
                background: '#f4f7f4',
                borderBottom: '1px solid #c5d6c3',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'flex-start',
                gap: 12,
              }}
            >
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4, flexWrap: 'wrap' }}>
                  <span
                    style={{
                      fontSize: 10.5,
                      fontWeight: 700,
                      letterSpacing: '0.6px',
                      color: '#17392b',
                      textTransform: 'uppercase',
                    }}
                  >
                    {drawerKicker}
                  </span>
                  <select
                    value={drawerState.province}
                    onChange={(e) => setDrawerState((prev) => ({ ...prev, province: e.target.value }))}
                    style={{
                      fontSize: 11,
                      fontWeight: 700,
                      color: '#102b21',
                      background: '#ffffff',
                      border: '1px solid #c5d6c3',
                      borderRadius: 4,
                      padding: '2px 6px',
                      cursor: 'pointer',
                      outline: 'none',
                    }}
                    title="Change province view"
                  >
                    {CAR_PROVINCES.map((p) => (
                      <option key={p} value={p}>{p}</option>
                    ))}
                  </select>
                </div>
                <h2
                  style={{
                    fontSize: 18,
                    fontWeight: 700,
                    color: '#102b21',
                    margin: 0,
                    lineHeight: 1.25,
                    wordBreak: 'break-word',
                  }}
                >
                  {drawerState.province} — {drawerCategoryDisplayName}
                </h2>
              </div>
              <button
                type="button"
                onClick={closeDrawer}
                className="ds-drawer-close-btn"
                style={{
                  background: '#f8fafc',
                  border: '1px solid #e2e8f0',
                  borderRadius: '50%',
                  width: 32,
                  height: 32,
                  flexShrink: 0,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer',
                  color: '#64748b',
                  transition: 'all 0.2s cubic-bezier(0.16, 1, 0.3, 1)',
                }}
                aria-label="Close details sidebar"
              >
                <X size={16} />
              </button>
            </div>

            {/* Quick Intervention Switcher Pills (Single-Line Segmented Control) */}
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(4, minmax(0, 1fr))',
                gap: 6,
                padding: '12px 18px',
                background: '#f8faf8',
                borderBottom: '1px solid #c5d6c3',
              }}
            >
              {[
                { id: 'hybrid-seeds', label: 'Hybrid Seeds' },
                { id: 'fert-hybrid', label: 'Fert (Hybrid)' },
                { id: 'fert-inbred', label: 'Fert (Inbred)' },
                { id: 'biofert-asa', label: 'Biofert ASA' },
              ].map((tab) => {
                const isActive = drawerState.categoryTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    className="ds-tab-pill-btn"
                    onClick={() => setDrawerState((prev) => ({ ...prev, categoryTab: tab.id as CommodityTabKey }))}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      width: '100%',
                      minHeight: 32,
                      padding: '6px 4px',
                      border: isActive ? '1px solid #17392b' : '1px solid #c5d6c3',
                      background: isActive ? '#17392b' : '#ffffff',
                      color: isActive ? '#ffffff' : '#4b6356',
                      fontWeight: isActive ? 700 : 600,
                      fontSize: 11,
                      lineHeight: '1',
                      borderRadius: 999,
                      cursor: 'pointer',
                      boxShadow: isActive
                        ? '0 1px 3px rgba(23, 57, 43, 0.16)'
                        : '0 1px 2px rgba(0, 0, 0, 0.03)',
                      whiteSpace: 'nowrap',
                      boxSizing: 'border-box',
                    }}
                  >
                    <span style={{ display: 'inline-block', lineHeight: 1 }}>{tab.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Drawer Body Content */}
            <div style={{ padding: '20px 24px', display: 'flex', flexDirection: 'column', gap: 14 }}>
              {/* Card 1: ACCOMPLISHMENT RATE */}
              <div
                style={{
                  background: '#ffffff',
                  border: '1px solid #e2e8f0',
                  borderRadius: 12,
                  padding: '18px 20px',
                  animation: 'dsCardFadeUp 0.32s cubic-bezier(0.16, 1, 0.3, 1) 0.05s both',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                  <span
                    style={{
                      fontSize: 11,
                      fontWeight: 700,
                      color: '#64748b',
                      letterSpacing: '0.5px',
                      textTransform: 'uppercase',
                    }}
                  >
                    ACCOMPLISHMENT RATE
                  </span>
                  <span
                    style={{
                      fontSize: 13,
                      fontWeight: 700,
                      color: drawerRate >= 50 ? '#17392b' : drawerRate > 0 ? '#7a5c12' : '#64748b',
                      background: drawerRate >= 50 ? '#e9f0e8' : drawerRate > 0 ? '#f8f0d9' : '#f1f5f9',
                      border: drawerRate >= 50 ? '1px solid #c5d6c3' : drawerRate > 0 ? '1px solid #e6cf8b' : 'none',
                      padding: '4px 10px',
                      borderRadius: 6,
                    }}
                  >
                    {drawerRate.toFixed(1)}%
                  </span>
                </div>
                <div style={{ width: '100%', height: 8, background: '#f1f5f9', borderRadius: 4, overflow: 'hidden' }}>
                  <div
                    style={{
                      width: `${Math.min(100, drawerRate)}%`,
                      height: '100%',
                      background: drawerRate >= 50 ? '#17392b' : drawerRate > 0 ? '#c29424' : '#cbd5e1',
                      borderRadius: 4,
                      transition: 'width 0.4s ease',
                    }}
                  />
                </div>
              </div>

              {/* Card 2: Operational Target Area */}
              <div
                style={{
                  background: '#ffffff',
                  border: '1px solid #e2e8f0',
                  borderRadius: 12,
                  padding: '16px 20px',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  animation: 'dsCardFadeUp 0.32s cubic-bezier(0.16, 1, 0.3, 1) 0.10s both',
                }}
              >
                <div>
                  <div style={{ fontSize: 13.5, fontWeight: 600, color: '#334155' }}>
                    Operational Target Area
                  </div>
                  <div style={{ fontSize: 11.5, color: '#94a3b8', marginTop: 3 }}>
                    {drawerTargetShare.toFixed(2)}% of regional {drawerCategoryDisplayName} target
                  </div>
                </div>
                <div style={{ fontSize: 18, fontWeight: 700, color: '#0f172a' }}>
                  {drawerTarget.toLocaleString()} ha
                </div>
              </div>

              {/* Card 3: Accomplished Area */}
              <div
                style={{
                  background: '#ffffff',
                  border: '1px solid #e2e8f0',
                  borderRadius: 12,
                  padding: '16px 20px',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  animation: 'dsCardFadeUp 0.32s cubic-bezier(0.16, 1, 0.3, 1) 0.15s both',
                }}
              >
                <div>
                  <div style={{ fontSize: 13.5, fontWeight: 600, color: '#334155' }}>
                    Accomplished Area
                  </div>
                  <div style={{ fontSize: 11.5, color: '#94a3b8', marginTop: 3 }}>
                    Cumulative equivalent area served
                  </div>
                </div>
                <div style={{ fontSize: 18, fontWeight: 700, color: '#17392b' }}>
                  {drawerAccomp.toLocaleString()} ha
                </div>
              </div>

              {/* Card 4: Remaining Unserved Balance */}
              <div
                style={{
                  background: '#ffffff',
                  border: '1px solid #e2e8f0',
                  borderRadius: 12,
                  padding: '16px 20px',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  animation: 'dsCardFadeUp 0.32s cubic-bezier(0.16, 1, 0.3, 1) 0.20s both',
                }}
              >
                <div>
                  <div style={{ fontSize: 13.5, fontWeight: 600, color: '#334155' }}>
                    {drawerBalance < 0 ? 'Surplus Accomplishment' : 'Remaining Unserved Balance'}
                  </div>
                  <div style={{ fontSize: 11.5, color: '#94a3b8', marginTop: 3 }}>
                    {drawerBalance < 0 ? 'Accomplished area exceeded target' : 'Target minus accomplished area'}
                  </div>
                </div>
                <div
                  style={{
                    fontSize: 18,
                    fontWeight: 700,
                    color: drawerBalance < 0 ? '#17392b' : '#7a5c12',
                  }}
                >
                  {drawerBalance < 0
                    ? `+${Math.abs(drawerBalance).toLocaleString()}`
                    : drawerBalance.toLocaleString()}{' '}
                  ha
                </div>
              </div>

              {/* Section: Regional Contribution */}
              <div style={{ marginTop: 6, animation: 'dsCardFadeUp 0.32s cubic-bezier(0.16, 1, 0.3, 1) 0.25s both' }}>
                <div
                  style={{
                    fontSize: 11,
                    fontWeight: 700,
                    color: '#64748b',
                    letterSpacing: '0.6px',
                    textTransform: 'uppercase',
                    marginBottom: 10,
                  }}
                >
                  REGIONAL CONTRIBUTION ({drawerCategoryDisplayName.toUpperCase()})
                </div>
                <div
                  style={{
                    background: '#ffffff',
                    border: '1px solid #e2e8f0',
                    borderRadius: 12,
                    padding: '16px 20px',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                    <span style={{ fontSize: 13, color: '#475569' }}>
                      Share of CAR Accomplishment ({drawerRegAccomp.toLocaleString()} ha)
                    </span>
                    <span style={{ fontSize: 14, fontWeight: 700, color: '#0f172a' }}>
                      {drawerAccompShare.toFixed(2)}%
                    </span>
                  </div>
                  <div style={{ width: '100%', height: 6, background: '#f1f5f9', borderRadius: 3, overflow: 'hidden' }}>
                    <div
                      style={{
                        width: `${Math.min(100, drawerAccompShare)}%`,
                        height: '100%',
                        background: '#205039',
                        borderRadius: 3,
                        transition: 'width 0.4s ease',
                      }}
                    />
                  </div>
                </div>
              </div>

              {/* Section: Varieties / Input details if present */}
              {drawerProvinceData?.interventions && drawerProvinceData.interventions.length > 0 && (
                <div style={{ marginTop: 10, animation: 'dsCardFadeUp 0.32s cubic-bezier(0.16, 1, 0.3, 1) 0.30s both' }}>
                  <div
                    style={{
                      fontSize: 11,
                      fontWeight: 700,
                      color: '#4b6356',
                      letterSpacing: '0.6px',
                      textTransform: 'uppercase',
                      marginBottom: 10,
                    }}
                  >
                    INPUT VARIETIES & DELIVERIES
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    {drawerProvinceData.interventions.map((item, idx) => (
                      <div
                        key={`${item.name}-${idx}`}
                        style={{
                          background: '#f8faf8',
                          border: '1px solid #c5d6c3',
                          borderRadius: 8,
                          padding: '10px 14px',
                          fontSize: 12,
                        }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 600, color: '#102b21', marginBottom: 4 }}>
                          <span>{item.name}</span>
                          <span style={{ color: '#17392b', fontWeight: 700 }}>
                            {item.distributedArea
                              ? `${item.distributedArea.toLocaleString()} ha`
                              : item.distributedQty
                              ? `${item.distributedQty.toLocaleString()} ${item.unit}`
                              : '-'}
                          </span>
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', color: '#64748b', fontSize: 11 }}>
                          <span>Target: {item.deliveredTarget ? `${item.deliveredTarget.toLocaleString()} ${item.unit}` : '-'}</span>
                          <span>Delivered: {item.deliveredActual ? `${item.deliveredActual.toLocaleString()} ${item.unit}` : '-'}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </aside>
        </div>
      )}

      {/* Embedded Animation Keyframes for Smooth Drawer Transitions */}
      <style>{`
        @keyframes dsBackdropFadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }
        @keyframes dsBackdropFadeOut {
          from { opacity: 1; }
          to { opacity: 0; }
        }
        @keyframes dsDrawerSlideIn {
          0% {
            transform: translateX(100%);
            box-shadow: 0 0 0 rgba(0, 0, 0, 0);
          }
          100% {
            transform: translateX(0);
            box-shadow: -12px 0 40px rgba(15, 23, 42, 0.18);
          }
        }
        @keyframes dsDrawerSlideOut {
          0% {
            transform: translateX(0);
            box-shadow: -12px 0 40px rgba(15, 23, 42, 0.18);
          }
          100% {
            transform: translateX(100%);
            box-shadow: 0 0 0 rgba(0, 0, 0, 0);
          }
        }
        @keyframes dsCardFadeUp {
          0% {
            opacity: 0;
            transform: translateY(10px);
          }
          100% {
            opacity: 1;
            transform: translateY(0);
          }
        }
        .ds-drawer-close-btn:hover {
          background-color: #f1f5f9 !important;
          transform: rotate(90deg) scale(1.06);
          color: #0f172a !important;
        }
        .ds-tab-pills-bar::-webkit-scrollbar {
          display: none;
        }
        .ds-tab-pill-btn {
          display: inline-flex !important;
          align-items: center !important;
          justify-content: center !important;
          line-height: 1 !important;
          transition: all 0.16s ease;
        }
        .ds-tab-pill-btn:hover {
          transform: translateY(-1px);
        }
      `}</style>
    </div>
  );
}
