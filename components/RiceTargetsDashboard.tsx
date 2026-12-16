'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import LiveSyncPill from './LiveSyncPill';
import {
  ResponsiveContainer,
  ComposedChart,
  Line,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
  Legend,
  LabelList,
} from 'recharts';
import {
  TrendingUp,
  Wallet,
  Users,
  Layers,
  Search,
  CheckCircle2,
  MapPin,
} from 'lucide-react';
import type { CaptureSheetRow, MFOType } from '@/utils/fetchRiceCaptureSheet';

export type MetricKey = 'quantity' | 'total';

interface DashboardProps {
  initialData?: CaptureSheetRow[];
  initialFetchedAt?: string;
}

const POLL_INTERVAL_MS = 15000;

const MONTHS = [
  '1.January',
  '2.February',
  '3.March',
  '4.April',
  '5.May',
  '6.June',
  '7.July',
  '8.August',
  '9.September',
  '10.October',
  '11.November',
  '12.December',
];

const MONTH_LABELS: Record<string, string> = {
  '1.January': 'Jan',
  '2.February': 'Feb',
  '3.March': 'Mar',
  '4.April': 'Apr',
  '5.May': 'May',
  '6.June': 'Jun',
  '7.July': 'Jul',
  '8.August': 'Aug',
  '9.September': 'Sep',
  '10.October': 'Oct',
  '11.November': 'Nov',
  '12.December': 'Dec',
};

const NORMALIZED_MONTH_MAP = new Map<string, string>(
  MONTHS.flatMap((m) => {
    const label = MONTH_LABELS[m].toLowerCase();
    const nameOnly = m.split('.')[1]?.toLowerCase() ?? '';
    return [
      [m.toLowerCase(), m],
      [nameOnly, m],
      [label, m],
    ];
  })
);

function normalizeMonthKey(raw: string): string {
  const cleaned = raw.trim().toLowerCase();
  if (!cleaned) return '';
  return NORMALIZED_MONTH_MAP.get(cleaned) ?? raw.trim();
}

const PROVINCE_LABELS: Record<string, string> = {
  ABRA: 'Abra',
  APAYAO: 'Apayao',
  BENGUET: 'Benguet',
  IFUGAO: 'Ifugao',
  KALINGA: 'Kalinga',
  MOUNTAIN_PROVINCE: 'Mountain Province',
  REGION_WIDE: 'Region Wide',
};

const MFO_OPTIONS: MFOType[] = ['PSS', 'ESETS', 'RND', 'AMEFSS', 'INS', 'FPMA'];

const formatNumber = (val: number) =>
  new Intl.NumberFormat('en-PH', { maximumFractionDigits: 0 }).format(val);

const formatCurrency = (val: number) =>
  `₱${new Intl.NumberFormat('en-PH', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(val)}`;

const formatCompactAxis = (val: number, isCurrency: boolean) => {
  const prefix = isCurrency ? '₱' : '';
  const abs = Math.abs(val);
  if (abs >= 1_000_000) return `${prefix}${(val / 1_000_000).toFixed(1)}M`;
  if (abs >= 1_000) return `${prefix}${(val / 1_000).toFixed(0)}K`;
  return `${prefix}${val}`;
};

const pct = (acc: number, tgt: number) =>
  tgt > 0 ? Math.min(999, (acc / tgt) * 100) : 0;

const cardStyle: React.CSSProperties = {
  background: '#ffffff',
  border: '1px solid #e2e8f0',
  borderRadius: 12,
  padding: 20,
  boxShadow: '0 1px 3px rgba(15, 23, 42, 0.05)',
};

export default function RiceTargetsDashboard({
  initialData = [],
  initialFetchedAt,
}: DashboardProps) {
  const [data, setData] = useState<CaptureSheetRow[]>(initialData);

  const [period, setPeriod] = useState<string>('ANNUAL');
  const [selectedMonths, setSelectedMonths] = useState<string[]>([]);
  const [lastClickedMonth, setLastClickedMonth] = useState<string | null>(null);
  const [mfoFilter, setMfoFilter] = useState<string>('ALL');
  const [provinceFilter, setProvinceFilter] = useState<string>('ALL');
  const [reportTypeFilter, setReportTypeFilter] = useState<string>('ALL');
  const [metric, setMetric] = useState<MetricKey>('quantity');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(initialFetchedAt || null);
  const [isSyncing, setIsSyncing] = useState<boolean>(false);

  const fetchLiveSheet = useCallback(async () => {
    try {
      setIsSyncing(true);
      const res = await fetch(`/api/rice/capture-sheet?_t=${Date.now()}`, {
        cache: 'no-store',
      });
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
      const json = await res.json();
      if (json?.success && Array.isArray(json.rows)) {
        setData(json.rows);
        setLastSyncedAt(new Date().toISOString());
      }
    } catch {
      // Keep previous data and retry on next 15s interval
    } finally {
      setIsSyncing(false);
    }
  }, []);

  useEffect(() => {
    if (initialData.length === 0) {
      fetchLiveSheet();
    }
    const interval = setInterval(() => {
      fetchLiveSheet();
    }, POLL_INTERVAL_MS);

    return () => clearInterval(interval);
  }, [fetchLiveSheet, initialData.length]);

  const selectedMonthSet = useMemo(() => new Set(selectedMonths), [selectedMonths]);

  const handleMonthToggle = useCallback(
    (month: string, shiftKey: boolean) => {
      setPeriod('ANNUAL');

      if (shiftKey && lastClickedMonth) {
        const startIdx = MONTHS.indexOf(lastClickedMonth);
        const endIdx = MONTHS.indexOf(month);
        if (startIdx >= 0 && endIdx >= 0) {
          const [from, to] = startIdx <= endIdx ? [startIdx, endIdx] : [endIdx, startIdx];
          const range = MONTHS.slice(from, to + 1);
          setSelectedMonths((prev) => {
            const next = new Set(prev);
            range.forEach((m) => next.add(m));
            return MONTHS.filter((m) => next.has(m));
          });
          setLastClickedMonth(month);
          return;
        }
      }

      setSelectedMonths((prev) => {
        const next = new Set(prev);
        if (next.has(month)) {
          next.delete(month);
        } else {
          next.add(month);
        }
        return MONTHS.filter((m) => next.has(m));
      });
      setLastClickedMonth(month);
    },
    [lastClickedMonth]
  );

  const filteredRows = useMemo(() => {
    return data.filter((row) => {
      if (mfoFilter !== 'ALL' && row.mfo !== mfoFilter) return false;
      if (provinceFilter !== 'ALL' && row.provinceHelp !== provinceFilter)
        return false;
      if (reportTypeFilter !== 'ALL' && row.reportType !== reportTypeFilter)
        return false;

      if (selectedMonthSet.size > 0) {
        const rowMonth = normalizeMonthKey(row.month);
        if (!selectedMonthSet.has(rowMonth)) return false;
      } else {
        if (period === '1ST_SEM' && row.semester.toUpperCase() !== '1ST SEMESTER')
          return false;
        if (period === '2ND_SEM' && row.semester.toUpperCase() !== '2ND SEMESTER')
          return false;
        if (period === 'Q1' && row.quarter.toUpperCase() !== '1ST QUARTER')
          return false;
        if (period === 'Q2' && row.quarter.toUpperCase() !== '2ND QUARTER')
          return false;
        if (period === 'Q3' && row.quarter.toUpperCase() !== '3RD QUARTER')
          return false;
        if (period === 'Q4' && row.quarter.toUpperCase() !== '4TH QUARTER')
          return false;
      }

      return true;
    });
  }, [data, period, selectedMonthSet, mfoFilter, provinceFilter, reportTypeFilter]);

  const kpis = useMemo(() => {
    const acc = { qty: 0, amount: 0, total: 0, male: 0, female: 0, group: 0 };
    const tgt = { qty: 0, amount: 0, total: 0, male: 0, female: 0, group: 0 };
    const activities = new Set<string>();

    filteredRows.forEach((r) => {
      if (r.activity) activities.add(r.activity);
      const bucket = r.reportType === 'ACCOMPLISHMENT' ? acc : tgt;
      bucket.qty += r.quantity;
      bucket.amount += r.amount;
      bucket.total += r.total;
      bucket.male += r.male;
      bucket.female += r.female;
      bucket.group += r.group;
    });

    return {
      acc,
      tgt,
      physicalRate: pct(acc.qty, tgt.qty),
      financialRate: pct(acc.amount, tgt.amount),
      beneficiaryRate: pct(acc.total, tgt.total),
      remainingBudget: Math.max(0, tgt.amount - acc.amount),
      activityCount: activities.size,
      maleShare: acc.total > 0 ? (acc.male / acc.total) * 100 : 0,
      femaleShare: acc.total > 0 ? (acc.female / acc.total) * 100 : 0,
    };
  }, [filteredRows]);

  const monthlyData = useMemo(() => {
    let cumTarget = 0;
    let cumAccomp = 0;

    const annualTargetTotal = data
      .filter(
        (r) =>
          r.reportType === 'TARGET' &&
          (mfoFilter === 'ALL' || r.mfo === mfoFilter) &&
          (provinceFilter === 'ALL' || r.provinceHelp === provinceFilter)
      )
      .reduce((sum, r) => sum + r[metric], 0);

    const activeMonths =
      selectedMonthSet.size > 0 ? MONTHS.filter((m) => selectedMonthSet.has(m)) : MONTHS;

    const series = activeMonths.map((m) => {
      const monthRows = filteredRows.filter((r) => normalizeMonthKey(r.month) === m);
      const tVal = monthRows
        .filter((r) => r.reportType === 'TARGET')
        .reduce((s, r) => s + r[metric], 0);
      const aVal = monthRows
        .filter((r) => r.reportType === 'ACCOMPLISHMENT')
        .reduce((s, r) => s + r[metric], 0);

      cumTarget += tVal;
      cumAccomp += aVal;

      return {
        month: MONTH_LABELS[m],
        target: Number(cumTarget.toFixed(2)),
        accomplishment: Number(cumAccomp.toFixed(2)),
      };
    });

    return { series, annualTargetTotal };
  }, [filteredRows, data, mfoFilter, provinceFilter, metric, selectedMonthSet]);

  const mfoData = useMemo(() => {
    return MFO_OPTIONS.map((mfo) => {
      const rows = filteredRows.filter((r) => r.mfo === mfo);
      const target = rows
        .filter((r) => r.reportType === 'TARGET')
        .reduce((s, r) => s + r[metric], 0);
      const accomplishment = rows
        .filter((r) => r.reportType === 'ACCOMPLISHMENT')
        .reduce((s, r) => s + r[metric], 0);
      return {
        mfo,
        target: Number(target.toFixed(2)),
        accomplishment: Number(accomplishment.toFixed(2)),
        rate: pct(accomplishment, target),
      };
    }).filter((d) => d.target > 0 || d.accomplishment > 0);
  }, [filteredRows, metric]);

  const quarterlyData = useMemo(() => {
    const quarters = [
      { key: '1ST QUARTER', label: 'Q1' },
      { key: '2ND QUARTER', label: 'Q2' },
      { key: '3RD QUARTER', label: 'Q3' },
      { key: '4TH QUARTER', label: 'Q4' },
    ];

    return quarters.map(({ key, label }) => {
      const rows = filteredRows.filter((r) => r.quarter.toUpperCase() === key);
      const target = rows
        .filter((r) => r.reportType === 'TARGET')
        .reduce((s, r) => s + r[metric], 0);
      const accomplishment = rows
        .filter((r) => r.reportType === 'ACCOMPLISHMENT')
        .reduce((s, r) => s + r[metric], 0);
      return {
        quarter: label,
        target: Number(target.toFixed(2)),
        accomplishment: Number(accomplishment.toFixed(2)),
      };
    });
  }, [filteredRows, metric]);

  const provincialCards = useMemo(() => {
    return Object.keys(PROVINCE_LABELS).map((code) => {
      const rows = filteredRows.filter((r) => r.provinceHelp === code);
      const target = rows
        .filter((r) => r.reportType === 'TARGET')
        .reduce((s, r) => s + r[metric], 0);
      const accomplishment = rows
        .filter((r) => r.reportType === 'ACCOMPLISHMENT')
        .reduce((s, r) => s + r[metric], 0);
      return {
        code,
        name: PROVINCE_LABELS[code],
        target,
        accomplishment,
        rate: pct(accomplishment, target),
      };
    });
  }, [filteredRows, metric]);

  const activityRows = useMemo(() => {
    const map = new Map<
      string,
      {
        activity: string;
        mfo: MFOType;
        unit: string;
        targetQty: number;
        accQty: number;
        targetAmt: number;
        accAmt: number;
      }
    >();

    filteredRows.forEach((r) => {
      const key = `${r.mfo}__${r.activity}`;
      if (!map.has(key)) {
        map.set(key, {
          activity: r.activity,
          mfo: r.mfo,
          unit: r.unit || 'UNIT',
          targetQty: 0,
          accQty: 0,
          targetAmt: 0,
          accAmt: 0,
        });
      }
      const entry = map.get(key)!;
      if (r.reportType === 'TARGET') {
        entry.targetQty += r.quantity;
        entry.targetAmt += r.amount;
      } else {
        entry.accQty += r.quantity;
        entry.accAmt += r.amount;
      }
    });

    return Array.from(map.values()).filter((item) =>
      item.activity.toLowerCase().includes(searchQuery.toLowerCase())
    );
  }, [filteredRows, searchQuery]);

  const formatMetricValue = (val: number) => formatNumber(val);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20, color: '#0f172a' }}>
      {/* Top Header */}
      <header
        style={{
          background: '#ffffff',
          border: '1px solid #c5d6c3',
          borderRadius: 12,
          padding: '18px 22px',
          boxShadow: '0 1px 3px rgba(15, 23, 42, 0.05)',
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 14,
        }}
      >
        <div>
          <h1
            style={{
              margin: 0,
              fontSize: 21,
              fontWeight: 800,
              color: '#102b21',
              letterSpacing: '-0.01em',
            }}
          >
            Overall vs. Annual Targets &amp; Accomplishments
          </h1>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 10 }}>
          <LiveSyncPill lastSyncedAt={lastSyncedAt} isSyncing={isSyncing} />

          {/* Metric Switcher */}
          <div
            style={{
              display: 'inline-flex',
              padding: 4,
              borderRadius: 9,
              border: '1px solid #c5d6c3',
              background: '#f4f7f4',
              gap: 4,
            }}
          >
            {(
              [
                { key: 'quantity', label: 'Physical Qty' },
                { key: 'total', label: 'Beneficiaries' },
              ] as { key: MetricKey; label: string }[]
            ).map((tab) => {
              const active = metric === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setMetric(tab.key)}
                  style={{
                    padding: '6px 12px',
                    borderRadius: 6,
                    border: 'none',
                    fontSize: 12,
                    fontWeight: active ? 700 : 600,
                    cursor: 'pointer',
                    background: active ? '#17392b' : 'transparent',
                    color: active ? '#ffffff' : '#4b6356',
                    boxShadow: active ? '0 1px 2px rgba(0,0,0,0.1)' : 'none',
                  }}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>
      </header>

      {/* Filter Bar */}
      <section
        style={{
          ...cardStyle,
          padding: '14px 20px',
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'flex-end',
          gap: 16,
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
          <label
            htmlFor="period-select"
            style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', color: '#64748b' }}
          >
            Period
          </label>
          <select
            id="period-select"
            value={period}
            onChange={(e) => {
              setPeriod(e.target.value);
              setSelectedMonths([]);
              setLastClickedMonth(null);
            }}
            style={{
              padding: '8px 12px',
              borderRadius: 8,
              border: '1px solid #cbd5e1',
              background: '#ffffff',
              fontSize: 13,
              fontWeight: 600,
              color: '#1e293b',
              minWidth: 170,
            }}
          >
            <option value="ANNUAL">Annual (Full Year)</option>
            <option value="1ST_SEM">1st Semester</option>
            <option value="2ND_SEM">2nd Semester</option>
            <option value="Q1">Q1 (1st Quarter)</option>
            <option value="Q2">Q2 (2nd Quarter)</option>
            <option value="Q3">Q3 (3rd Quarter)</option>
            <option value="Q4">Q4 (4th Quarter)</option>
          </select>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
          <label
            htmlFor="mfo-select"
            style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', color: '#64748b' }}
          >
            MFO / Subprogram
          </label>
          <select
            id="mfo-select"
            value={mfoFilter}
            onChange={(e) => setMfoFilter(e.target.value)}
            style={{
              padding: '8px 12px',
              borderRadius: 8,
              border: '1px solid #cbd5e1',
              background: '#ffffff',
              fontSize: 13,
              fontWeight: 600,
              color: '#1e293b',
              minWidth: 150,
            }}
          >
            <option value="ALL">All MFOs</option>
            {MFO_OPTIONS.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
          <label
            htmlFor="province-select"
            style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', color: '#64748b' }}
          >
            Province
          </label>
          <select
            id="province-select"
            value={provinceFilter}
            onChange={(e) => setProvinceFilter(e.target.value)}
            style={{
              padding: '8px 12px',
              borderRadius: 8,
              border: '1px solid #cbd5e1',
              background: '#ffffff',
              fontSize: 13,
              fontWeight: 600,
              color: '#1e293b',
              minWidth: 180,
            }}
          >
            <option value="ALL">All CAR Provinces</option>
            {Object.entries(PROVINCE_LABELS).map(([code, label]) => (
              <option key={code} value={code}>
                {label}
              </option>
            ))}
          </select>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
          <label
            htmlFor="report-type-select"
            style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', color: '#64748b' }}
          >
            Report Type
          </label>
          <select
            id="report-type-select"
            value={reportTypeFilter}
            onChange={(e) => setReportTypeFilter(e.target.value)}
            style={{
              padding: '8px 12px',
              borderRadius: 8,
              border: '1px solid #cbd5e1',
              background: '#ffffff',
              fontSize: 13,
              fontWeight: 600,
              color: '#1e293b',
              minWidth: 165,
            }}
          >
            <option value="ALL">All Report Types</option>
            <option value="TARGET">TARGET</option>
            <option value="ACCOMPLISHMENT">ACCOMPLISHMENT</option>
          </select>
        </div>

        <div
          style={{
            marginLeft: 'auto',
            display: 'flex',
            alignItems: 'center',
            gap: 12,
            fontSize: 12.5,
            color: '#64748b',
            paddingBottom: 6,
          }}
        >
          <span>
            Showing <strong style={{ color: '#17392b' }}>{formatNumber(filteredRows.length)}</strong>{' '}
            of {formatNumber(data.length)} records
          </span>
          {(period !== 'ANNUAL' ||
            selectedMonths.length > 0 ||
            mfoFilter !== 'ALL' ||
            provinceFilter !== 'ALL' ||
            reportTypeFilter !== 'ALL') && (
            <button
              type="button"
              onClick={() => {
                setPeriod('ANNUAL');
                setSelectedMonths([]);
                setLastClickedMonth(null);
                setMfoFilter('ALL');
                setProvinceFilter('ALL');
                setReportTypeFilter('ALL');
              }}
              style={{
                border: '1px solid #c5d6c3',
                background: '#e9f0e8',
                color: '#17392b',
                fontSize: 12,
                fontWeight: 700,
                padding: '5px 10px',
                borderRadius: 6,
                cursor: 'pointer',
              }}
            >
              Reset Filters
            </button>
          )}
        </div>

        {/* Multi-Month Filter Row */}
        <div
          style={{
            flexBasis: '100%',
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            gap: 8,
            paddingTop: 10,
            borderTop: '1px solid #f1f5f9',
          }}
        >
          <span
            style={{
              fontSize: 11,
              fontWeight: 700,
              textTransform: 'uppercase',
              color: '#64748b',
              marginRight: 4,
            }}
          >
            Months
          </span>
          {MONTHS.map((m) => {
            const active = selectedMonthSet.has(m);
            return (
              <button
                key={m}
                type="button"
                aria-pressed={active}
                title="Click to toggle month, or Shift+Click to select a range"
                onClick={(e) => handleMonthToggle(m, e.shiftKey)}
                style={{
                  padding: '5px 10px',
                  borderRadius: 7,
                  border: active ? '1px solid #17392b' : '1px solid #cbd5e1',
                  background: active ? '#17392b' : '#ffffff',
                  color: active ? '#ffffff' : '#334155',
                  fontSize: 12,
                  fontWeight: active ? 700 : 600,
                  cursor: 'pointer',
                  transition: 'all 0.12s ease',
                }}
              >
                {MONTH_LABELS[m]}
              </button>
            );
          })}
          {selectedMonths.length > 0 && (
            <button
              type="button"
              onClick={() => {
                setSelectedMonths([]);
                setLastClickedMonth(null);
              }}
              style={{
                marginLeft: 4,
                padding: '5px 10px',
                borderRadius: 7,
                border: '1px solid #e2e8f0',
                background: '#f8fafc',
                color: '#475569',
                fontSize: 12,
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              All Months
            </button>
          )}
          <span style={{ fontSize: 11.5, color: '#94a3b8', marginLeft: 'auto' }}>
            {selectedMonths.length > 0
              ? `Selected: ${selectedMonths.map((m) => MONTH_LABELS[m]).join(', ')}`
              : 'Tip: Click multiple months or Shift+Click a range (e.g. Oct → Dec)'}
          </span>
        </div>
      </section>

      {/* Executive KPI Cards */}
      <section
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
          gap: 16,
        }}
      >
        {/* Physical Accomplishment */}
        <div style={{ ...cardStyle, borderTop: '4px solid #17392b' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span style={{ fontSize: 11.5, fontWeight: 700, textTransform: 'uppercase', color: '#64748b' }}>
              Physical Accomplishment
            </span>
            <TrendingUp size={17} color="#17392b" />
          </div>
          <div style={{ marginTop: 10, display: 'flex', alignItems: 'baseline', gap: 8, flexWrap: 'wrap' }}>
            <span style={{ fontSize: 26, fontWeight: 800, color: '#102b21' }}>
              {kpis.physicalRate.toFixed(1)}%
            </span>
            <span style={{ fontSize: 12, color: '#64748b' }}>
              {formatNumber(kpis.acc.qty)} / {formatNumber(kpis.tgt.qty)}
            </span>
          </div>
          <div
            style={{
              marginTop: 12,
              height: 8,
              width: '100%',
              borderRadius: 999,
              background: '#e9f0e8',
              overflow: 'hidden',
            }}
          >
            <div
              style={{
                height: '100%',
                borderRadius: 999,
                background: '#17392b',
                width: `${Math.min(100, kpis.physicalRate)}%`,
                transition: 'width 0.3s ease',
              }}
            />
          </div>
        </div>

        {/* Financial Utilization */}
        <div style={{ ...cardStyle, borderTop: '4px solid #205039' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span style={{ fontSize: 11.5, fontWeight: 700, textTransform: 'uppercase', color: '#64748b' }}>
              Financial Utilization
            </span>
            <Wallet size={17} color="#205039" />
          </div>
          <div style={{ marginTop: 10, display: 'flex', alignItems: 'baseline', gap: 8, flexWrap: 'wrap' }}>
            <span style={{ fontSize: 26, fontWeight: 800, color: '#17392b' }}>
              {kpis.financialRate.toFixed(1)}%
            </span>
            <span style={{ fontSize: 12, color: '#64748b' }}>
              {formatCurrency(kpis.acc.amount)}
            </span>
          </div>
          <p style={{ margin: '10px 0 0', fontSize: 12, color: '#64748b' }}>
            Remaining:{' '}
            <strong style={{ color: '#102b21' }}>{formatCurrency(kpis.remainingBudget)}</strong>
          </p>
        </div>

        {/* Beneficiaries Reached */}
        <div style={{ ...cardStyle, borderTop: '4px solid #c29424' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span style={{ fontSize: 11.5, fontWeight: 700, textTransform: 'uppercase', color: '#64748b' }}>
              Beneficiaries Reached
            </span>
            <Users size={17} color="#c29424" />
          </div>
          <div style={{ marginTop: 10, display: 'flex', alignItems: 'baseline', gap: 8, flexWrap: 'wrap' }}>
            <span style={{ fontSize: 26, fontWeight: 800, color: '#102b21' }}>
              {formatNumber(kpis.acc.total)}
            </span>
            <span style={{ fontSize: 12, color: '#64748b' }}>
              / {formatNumber(kpis.tgt.total)} ({kpis.beneficiaryRate.toFixed(1)}%)
            </span>
          </div>
          <div
            style={{
              marginTop: 12,
              display: 'flex',
              height: 8,
              width: '100%',
              borderRadius: 999,
              background: '#f1f5f9',
              overflow: 'hidden',
            }}
          >
            <div
              style={{ background: '#205039', width: `${kpis.maleShare}%` }}
              title={`Male: ${formatNumber(kpis.acc.male)}`}
            />
            <div
              style={{ background: '#d4a937', width: `${kpis.femaleShare}%` }}
              title={`Female: ${formatNumber(kpis.acc.female)}`}
            />
          </div>
          <div
            style={{
              marginTop: 6,
              display: 'flex',
              justifyContent: 'space-between',
              fontSize: 11,
              color: '#64748b',
            }}
          >
            <span>Male: {kpis.maleShare.toFixed(0)}%</span>
            <span>Female: {kpis.femaleShare.toFixed(0)}%</span>
          </div>
        </div>

        {/* Farmer Groups & Interventions */}
        <div style={{ ...cardStyle, borderTop: '4px solid #4b6356' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span style={{ fontSize: 11.5, fontWeight: 700, textTransform: 'uppercase', color: '#64748b' }}>
              Groups &amp; Interventions
            </span>
            <Layers size={17} color="#4b6356" />
          </div>
          <div style={{ marginTop: 10, display: 'flex', alignItems: 'baseline', gap: 8, flexWrap: 'wrap' }}>
            <span style={{ fontSize: 26, fontWeight: 800, color: '#102b21' }}>
              {formatNumber(kpis.acc.group)}
            </span>
            <span style={{ fontSize: 12, color: '#64748b' }}>
              / {formatNumber(kpis.tgt.group)} Farmer Groups
            </span>
          </div>
          <p
            style={{
              margin: '10px 0 0',
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              fontSize: 12,
              color: '#64748b',
            }}
          >
            <CheckCircle2 size={14} color="#205039" />
            {kpis.activityCount} tracked activities
          </p>
        </div>
      </section>

      {/* Charts Row 1: Cumulative Trajectory + MFO Performance */}
      <section
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))',
          gap: 20,
        }}
      >
        <div style={{ ...cardStyle, gridColumn: 'span 2' }}>
          <div
            style={{
              marginBottom: 14,
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 10,
            }}
          >
            <div>
              <h2 style={{ margin: 0, fontSize: 14.5, fontWeight: 700, color: '#102b21' }}>
                Cumulative Monthly Trajectory
              </h2>
              <p style={{ margin: '3px 0 0', fontSize: 12, color: '#64748b' }}>
                Cumulative Target vs. Accomplishment against Annual Target ceiling
              </p>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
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
                <span
                  style={{
                    width: 8,
                    height: 8,
                    borderRadius: '50%',
                    background: '#17392b',
                    display: 'inline-block',
                  }}
                />
                Accomplished
              </span>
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
                <span
                  style={{
                    width: 8,
                    height: 8,
                    borderRadius: '50%',
                    background: '#c29424',
                    display: 'inline-block',
                  }}
                />
                Target
              </span>
            </div>
          </div>
          <div style={{ width: '100%', height: 290 }}>
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart
                data={monthlyData.series}
                margin={{ top: 10, right: 16, left: 8, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="month" tick={{ fontSize: 12, fill: '#64748b' }} />
                <YAxis
                  tick={{ fontSize: 11, fill: '#64748b' }}
                  tickFormatter={(v) => formatCompactAxis(Number(v) || 0, false)}
                  width={64}
                />
                <Tooltip formatter={(val) => formatMetricValue(Number(val) || 0)} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <ReferenceLine
                  y={monthlyData.annualTargetTotal}
                  stroke="#7a5c12"
                  strokeDasharray="4 4"
                  label={{
                    value: 'Annual Target',
                    position: 'insideTopRight',
                    fill: '#7a5c12',
                    fontSize: 11,
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="accomplishment"
                  name="Accomplished"
                  fill="#2c6848"
                  fillOpacity={0.18}
                  stroke="#17392b"
                  strokeWidth={2.5}
                />
                <Line
                  type="monotone"
                  dataKey="target"
                  name="Target"
                  stroke="#c29424"
                  strokeWidth={2.5}
                  strokeDasharray="5 5"
                  dot={{ r: 3, fill: '#d4a937', stroke: '#c29424' }}
                />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div style={cardStyle}>
          <h2 style={{ margin: 0, fontSize: 14.5, fontWeight: 700, color: '#102b21' }}>
            MFO Performance
          </h2>
          <p style={{ margin: '3px 0 14px', fontSize: 12, color: '#64748b' }}>
            Target vs. Accomplishment by Subprogram
          </p>
          <div style={{ width: '100%', height: 290 }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={mfoData}
                layout="vertical"
                margin={{ top: 0, right: 48, left: 8, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" horizontal={false} />
                <XAxis
                  type="number"
                  tick={{ fontSize: 11, fill: '#64748b' }}
                  tickFormatter={(v) => formatCompactAxis(Number(v) || 0, false)}
                />
                <YAxis
                  type="category"
                  dataKey="mfo"
                  tick={{ fontSize: 12, fill: '#102b21', fontWeight: 600 }}
                  width={64}
                />
                <Tooltip
                  labelFormatter={(label) => {
                    const match = mfoData.find((d) => d.mfo === label);
                    return match ? `${label} (${match.rate.toFixed(1)}%)` : String(label);
                  }}
                  formatter={(val) => formatMetricValue(Number(val) || 0)}
                />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="target" name="Target" fill="#d4a937" radius={[0, 4, 4, 0]} />
                <Bar
                  dataKey="accomplishment"
                  name="Accomplishment"
                  fill="#17392b"
                  radius={[0, 4, 4, 0]}
                >
                  <LabelList
                    dataKey="rate"
                    position="right"
                    formatter={(v) => `${Number(v || 0).toFixed(1)}%`}
                    style={{ fontSize: 11, fontWeight: 700, fill: '#17392b' }}
                  />
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </section>

      {/* Row 2: CAR Provincial Performance Cards + Quarterly Pacing */}
      <section
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))',
          gap: 20,
        }}
      >
        <div style={{ ...cardStyle, gridColumn: 'span 2' }}>
          <div style={{ marginBottom: 14 }}>
            <h2 style={{ margin: 0, fontSize: 14.5, fontWeight: 700, color: '#102b21' }}>
              CAR Provincial Performance
            </h2>
            <p style={{ margin: '3px 0 0', fontSize: 12, color: '#64748b' }}>
              Click a province card to filter the dashboard
            </p>
          </div>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(195px, 1fr))',
              gap: 12,
            }}
          >
            {provincialCards.map((prov) => {
              const isSelected = provinceFilter === prov.code;
              return (
                <button
                  key={prov.code}
                  type="button"
                  onClick={() => setProvinceFilter(isSelected ? 'ALL' : prov.code)}
                  style={{
                    borderRadius: 10,
                    border: isSelected ? '2px solid #17392b' : '1px solid #e2e8f0',
                    background: isSelected ? '#e9f0e8' : '#ffffff',
                    padding: 14,
                    textAlign: 'left',
                    cursor: 'pointer',
                    transition: 'all 0.15s ease',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <span
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 6,
                        fontSize: 12.5,
                        fontWeight: 700,
                        color: '#102b21',
                      }}
                    >
                      <MapPin size={14} color="#17392b" />
                      {prov.name}
                    </span>
                    <span style={{ fontSize: 12, fontWeight: 800, color: '#17392b' }}>
                      {prov.rate.toFixed(1)}%
                    </span>
                  </div>
                  <div
                    style={{
                      marginTop: 8,
                      height: 6,
                      width: '100%',
                      borderRadius: 999,
                      background: '#f1f5f9',
                      overflow: 'hidden',
                    }}
                  >
                    <div
                      style={{
                        height: '100%',
                        borderRadius: 999,
                        background: '#17392b',
                        width: `${Math.min(100, prov.rate)}%`,
                      }}
                    />
                  </div>
                  <p style={{ margin: '8px 0 0', fontSize: 11, color: '#64748b' }}>
                    {formatMetricValue(prov.accomplishment)} /{' '}
                    {formatMetricValue(prov.target)}
                  </p>
                </button>
              );
            })}
          </div>
        </div>

        <div style={cardStyle}>
          <h2 style={{ margin: 0, fontSize: 14.5, fontWeight: 700, color: '#102b21' }}>
            Quarterly Pacing
          </h2>
          <p style={{ margin: '3px 0 14px', fontSize: 12, color: '#64748b' }}>
            Q1–Q4 Target vs. Accomplishment
          </p>
          <div style={{ width: '100%', height: 260 }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={quarterlyData}
                margin={{ top: 8, right: 8, left: 4, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="quarter" tick={{ fontSize: 12, fill: '#64748b' }} />
                <YAxis
                  tick={{ fontSize: 11, fill: '#64748b' }}
                  tickFormatter={(v) => formatCompactAxis(Number(v) || 0, false)}
                  width={56}
                />
                <Tooltip formatter={(val) => formatMetricValue(Number(val) || 0)} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="target" name="Target" fill="#d4a937" radius={[4, 4, 0, 0]} />
                <Bar
                  dataKey="accomplishment"
                  name="Accomplishment"
                  fill="#17392b"
                  radius={[4, 4, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </section>

      {/* Activity Breakdown Table */}
      <section style={{ ...cardStyle, padding: 0, overflow: 'hidden' }}>
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12,
            borderBottom: '1px solid #e2e8f0',
            padding: '16px 20px',
          }}
        >
          <div>
            <h2 style={{ margin: 0, fontSize: 14.5, fontWeight: 700, color: '#102b21' }}>
              Activity Breakdown
            </h2>
            <p style={{ margin: '3px 0 0', fontSize: 12, color: '#64748b' }}>
              {reportTypeFilter === 'TARGET'
                ? 'Target physical quantities and financial allocations per tracked intervention'
                : reportTypeFilter === 'ACCOMPLISHMENT'
                  ? 'Accomplished physical quantities and financial utilization per tracked intervention'
                  : 'Physical and financial accomplishment per tracked intervention'}
            </p>
          </div>
          <div style={{ position: 'relative' }}>
            <Search
              size={15}
              color="#94a3b8"
              style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }}
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search activity..."
              style={{
                padding: '7px 12px 7px 32px',
                borderRadius: 8,
                border: '1px solid #cbd5e1',
                fontSize: 13,
                width: 260,
                maxWidth: '100%',
                outline: 'none',
              }}
            />
          </div>
        </div>

        <div style={{ overflowX: 'auto', maxHeight: 520, overflowY: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: 13 }}>
            <thead style={{ position: 'sticky', top: 0, zIndex: 5, background: '#f4f7f4' }}>
              <tr style={{ borderBottom: '1px solid #e2e8f0', color: '#4b6356', fontSize: 11.5, textTransform: 'uppercase' }}>
                <th style={{ padding: '11px 18px', fontWeight: 700 }}>MFO</th>
                <th style={{ padding: '11px 18px', fontWeight: 700 }}>Activity</th>
                <th style={{ padding: '11px 18px', textAlign: 'right', fontWeight: 700 }}>
                  {reportTypeFilter === 'TARGET'
                    ? 'Physical Target'
                    : reportTypeFilter === 'ACCOMPLISHMENT'
                      ? 'Physical Accomplished'
                      : 'Physical (Acc / Tgt)'}
                </th>
                <th style={{ padding: '11px 18px', textAlign: 'right', fontWeight: 700 }}>
                  {reportTypeFilter === 'TARGET'
                    ? 'Financial Target'
                    : reportTypeFilter === 'ACCOMPLISHMENT'
                      ? 'Financial Accomplished'
                      : 'Financial (Acc / Tgt)'}
                </th>
                <th style={{ padding: '11px 18px', textAlign: 'right', fontWeight: 700 }}>
                  {reportTypeFilter === 'ALL' ? 'Rate' : 'Report Type'}
                </th>
              </tr>
            </thead>
            <tbody>
              {activityRows.map((row, idx) => {
                const rate = pct(row.accQty, row.targetQty);
                return (
                  <tr
                    key={idx}
                    style={{
                      borderBottom: '1px solid #f1f5f9',
                      background: idx % 2 === 0 ? '#ffffff' : '#fafafa',
                    }}
                  >
                    <td style={{ padding: '11px 18px' }}>
                      <span
                        style={{
                          display: 'inline-flex',
                          borderRadius: 6,
                          border: '1px solid #c5d6c3',
                          background: '#e9f0e8',
                          padding: '2px 8px',
                          fontSize: 11.5,
                          fontWeight: 700,
                          color: '#17392b',
                        }}
                      >
                        {row.mfo}
                      </span>
                    </td>
                    <td style={{ padding: '11px 18px', fontWeight: 500, color: '#1e293b', maxWidth: 460 }}>
                      {row.activity}
                    </td>
                    <td style={{ padding: '11px 18px', textAlign: 'right', color: '#334155', whiteSpace: 'nowrap' }}>
                      {reportTypeFilter === 'TARGET' ? (
                        <>
                          {formatNumber(row.targetQty)}{' '}
                          <span style={{ fontSize: 11, color: '#94a3b8' }}>{row.unit}</span>
                        </>
                      ) : reportTypeFilter === 'ACCOMPLISHMENT' ? (
                        <>
                          {formatNumber(row.accQty)}{' '}
                          <span style={{ fontSize: 11, color: '#94a3b8' }}>{row.unit}</span>
                        </>
                      ) : (
                        <>
                          {formatNumber(row.accQty)} / {formatNumber(row.targetQty)}{' '}
                          <span style={{ fontSize: 11, color: '#94a3b8' }}>{row.unit}</span>
                        </>
                      )}
                    </td>
                    <td style={{ padding: '11px 18px', textAlign: 'right', color: '#334155', whiteSpace: 'nowrap' }}>
                      {reportTypeFilter === 'TARGET'
                        ? formatCurrency(row.targetAmt)
                        : reportTypeFilter === 'ACCOMPLISHMENT'
                          ? formatCurrency(row.accAmt)
                          : `${formatCurrency(row.accAmt)} / ${formatCurrency(row.targetAmt)}`}
                    </td>
                    <td style={{ padding: '11px 18px', textAlign: 'right', fontWeight: 700, color: '#17392b', whiteSpace: 'nowrap' }}>
                      {reportTypeFilter === 'ALL' ? (
                        `${rate.toFixed(1)}%`
                      ) : (
                        <span
                          style={{
                            display: 'inline-flex',
                            borderRadius: 999,
                            padding: '2px 9px',
                            fontSize: 11,
                            fontWeight: 700,
                            background: reportTypeFilter === 'TARGET' ? '#f8f0d9' : '#e9f0e8',
                            border: reportTypeFilter === 'TARGET' ? '1px solid #e6cf8b' : '1px solid #c5d6c3',
                            color: reportTypeFilter === 'TARGET' ? '#7a5c12' : '#17392b',
                          }}
                        >
                          {reportTypeFilter}
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
              {activityRows.length === 0 && (
                <tr>
                  <td colSpan={5} style={{ padding: '32px 18px', textAlign: 'center', fontSize: 13, color: '#94a3b8' }}>
                    No matching activities found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
