import { NextResponse } from 'next/server';
import { getObligations } from '@/utils/obligationsStore';
import {
  fetchCurrentDisbursements,
  fetchContinuingDisbursements,
  fetchUnpaidPriorYearsDisbursements,
} from '@/utils/fetchContinuingDisbursements';
import { fetchPhysicalAccomplishmentData } from '@/utils/fetchPhysicalAccomplishmentSheet';
import { fetchRiceObligationsFromGoogleSheet } from '@/utils/fetchRiceObligationsSheet';
import { fetchObligationListSheet } from '@/utils/fetchObligationListSheet';
import { fetchRiceCaptureSheet } from '@/utils/fetchRiceCaptureSheet';
import { fetchDrySeasonData } from '@/utils/fetchDrySeasonSheet';
import { fetchDSDistributionData } from '@/utils/fetchDSDistributionSheet';
import { fetchSummaryOfSuppliesSheet } from '@/utils/fetchSummaryOfSuppliesSheet';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function GET() {
  try {
    // 1. Fetch Financial & Obligations Registry Rows
    let rows: any[] = [];
    try {
      rows = await getObligations('Main Registry');
      if (!rows || rows.length === 0) {
        rows = await getObligations('Google Sheet (Live)');
      }
    } catch (e) {
      console.warn('Could not load obligations store:', e);
    }

    // 2. Fetch Live Rice Obligations Sheet (Obligation Balances & Benchmarks)
    let obligationsSheet: any = null;
    try {
      obligationsSheet = await fetchRiceObligationsFromGoogleSheet();
    } catch (e) {
      console.warn('Could not fetch rice obligations sheet:', e);
    }

    // 2B. Fetch Live Obligation Dashboard Sheet (Current vs Continuing line items)
    let obligationDashboard: any = null;
    try {
      const obList = await fetchObligationListSheet();
      obligationDashboard = {
        totalAllocation: obList.totalAllocation,
        currentFunds: obList.currentFunds,
        continuingFunds: obList.continuingFunds,
        activeLineItems: obList.activeLineItems,
        currentPercent: obList.currentPercent,
        continuingPercent: obList.continuingPercent,
        papList: obList.papList || [],
        topItems: (obList.items || [])
          .slice()
          .sort((a, b) => (b.rowTotal || 0) - (a.rowTotal || 0))
          .slice(0, 8),
      };
    } catch (e) {
      console.warn('Could not fetch Obligation Dashboard sheet:', e);
    }

    // 3. Fetch Disbursements (Current, Continuing, Unpaid Prior Years)
    let currentDisb: any = null;
    let continuingDisb: any = null;
    let unpaidPriorYearsDisb: any = null;
    try {
      const [cur, cont, prior] = await Promise.all([
        fetchCurrentDisbursements(),
        fetchContinuingDisbursements(),
        fetchUnpaidPriorYearsDisbursements(),
      ]);
      currentDisb = cur;
      continuingDisb = cont;
      unpaidPriorYearsDisb = prior;
    } catch (e) {
      console.warn('Could not fetch disbursements data:', e);
    }

    // 4. Fetch Physical Accomplishments & Provincial Matrices
    let physicalData: any = null;
    try {
      physicalData = await fetchPhysicalAccomplishmentData();
    } catch (e) {
      console.warn('Could not fetch physical accomplishments:', e);
    }

    // 4B. Fetch Live Rice Capture Sheet (Physical Dashboard /rice/physical)
    let capturePhysical: any = null;
    try {
      const capRes = await fetchRiceCaptureSheet();
      const capRows = capRes.rows || [];
      let targetQty = 0;
      let accompQty = 0;
      let targetBene = 0;
      let accompBene = 0;
      const mfoMap = new Map<string, { mfo: string; targetQty: number; accompQty: number; targetBene: number; accompBene: number }>();
      const provMap = new Map<string, { province: string; targetQty: number; accompQty: number; targetBene: number; accompBene: number }>();

      for (const r of capRows) {
        const isTarget = r.reportType === 'TARGET';
        if (isTarget) {
          targetQty += r.quantity || 0;
          targetBene += r.total || 0;
        } else {
          accompQty += r.quantity || 0;
          accompBene += r.total || 0;
        }
        const mfoKey = r.mfo || 'OTHER';
        if (!mfoMap.has(mfoKey)) {
          mfoMap.set(mfoKey, { mfo: mfoKey, targetQty: 0, accompQty: 0, targetBene: 0, accompBene: 0 });
        }
        const mEntry = mfoMap.get(mfoKey)!;
        if (isTarget) {
          mEntry.targetQty += r.quantity || 0;
          mEntry.targetBene += r.total || 0;
        } else {
          mEntry.accompQty += r.quantity || 0;
          mEntry.accompBene += r.total || 0;
        }

        const pKey = r.provinceHelp || r.province || 'CAR';
        if (!provMap.has(pKey)) {
          provMap.set(pKey, { province: pKey, targetQty: 0, accompQty: 0, targetBene: 0, accompBene: 0 });
        }
        const pEntry = provMap.get(pKey)!;
        if (isTarget) {
          pEntry.targetQty += r.quantity || 0;
          pEntry.targetBene += r.total || 0;
        } else {
          pEntry.accompQty += r.quantity || 0;
          pEntry.accompBene += r.total || 0;
        }
      }

      capturePhysical = {
        totalRows: capRows.length,
        targetQty,
        accompQty,
        qtyRate: targetQty > 0 ? (accompQty / targetQty) * 100 : 0,
        targetBene,
        accompBene,
        beneRate: targetBene > 0 ? (accompBene / targetBene) * 100 : 0,
        mfoBreakdown: Array.from(mfoMap.values()),
        provinceBreakdown: Array.from(provMap.values()).filter((p) =>
          ['ABRA', 'APAYAO', 'BENGUET', 'IFUGAO', 'KALINGA', 'MT. PROVINCE', 'MOUNTAIN PROVINCE'].some((k) =>
            p.province.toUpperCase().includes(k)
          )
        ),
      };
    } catch (e) {
      console.warn('Could not fetch Rice Capture Sheet:', e);
    }

    // 5. Fetch DS 2026-2027 Distribution Status & Variety Consignments
    let dsData: any = null;
    let drySeasonLive: any = null;
    try {
      const [dsRes, dryRes] = await Promise.allSettled([
        fetchDSDistributionData(),
        fetchDrySeasonData(),
      ]);
      if (dsRes.status === 'fulfilled') dsData = dsRes.value;
      if (dryRes.status === 'fulfilled') drySeasonLive = dryRes.value;
    } catch (e) {
      console.warn('Could not fetch DS distribution data:', e);
    }

    // 6. Fetch Summary of Supplies & CAR Delivery Sites
    let suppliesSummary: any = null;
    try {
      const sos = await fetchSummaryOfSuppliesSheet(false);
      const contracts = sos.contracts || [];
      const deliveries = sos.deliveries || [];

      const exactPriceMap = new Map<string, number>();
      const blockPriceMap = new Map<string, number>();
      for (const c of contracts) {
        if (c.unitPrice > 0) {
          exactPriceMap.set(`${c.fundSource}||${c.ibNo}||${c.supplier}||${c.product}`, c.unitPrice);
          const bKey = `${c.fundSource}||${c.ibNo}||${c.supplier}`;
          if (!blockPriceMap.has(bKey)) blockPriceMap.set(bKey, c.unitPrice);
        }
      }
      const getUnitPrice = (d: any) =>
        d.unitPrice ||
        exactPriceMap.get(`${d.fundSource}||${d.ibNo}||${d.supplier}||${d.product}`) ||
        blockPriceMap.get(`${d.fundSource}||${d.ibNo}||${d.supplier}`) ||
        0;

      const provinceNames = ['Abra', 'Apayao', 'Benguet', 'Ifugao', 'Kalinga', 'Mountain Province'];
      const provinceBreakdown = provinceNames.map((prov) => {
        const pRows = deliveries.filter((d) => d.province === prov);
        const units = pRows.reduce((s, d) => s + (d.quantity || 0), 0);
        const amount = pRows.reduce((s, d) => s + (d.amount || (d.quantity || 0) * getUnitPrice(d)), 0);
        return { province: prov, units, amount, drops: pRows.length };
      });

      let regWS = 0, regDS = 0, mfWS = 0, mfDS = 0;
      let regWSAmount = 0, regDSAmount = 0, mfWSAmount = 0, mfDSAmount = 0;
      const siteMap = new Map<string, { municipality: string; province: string; dropCount: number; totalUnits: number; totalAmount: number }>();
      const fundMap = new Map<string, { fundSource: string; units: number; amount: number }>();

      for (const d of deliveries) {
        const up = getUnitPrice(d);
        const amt = d.amount || (d.quantity || 0) * up;
        regWS += d.regWS2026 || 0;
        regDS += d.regDS2026_2027 || 0;
        mfWS += d.mfWS2026 || 0;
        mfDS += d.mfDS2026_2027 || 0;
        regWSAmount += (d.regWS2026 || 0) * up;
        regDSAmount += (d.regDS2026_2027 || 0) * up;
        mfWSAmount += (d.mfWS2026 || 0) * up;
        mfDSAmount += (d.mfDS2026_2027 || 0) * up;

        const sKey = `${d.province}|${d.municipality}`;
        if (!siteMap.has(sKey)) {
          siteMap.set(sKey, { municipality: d.municipality, province: d.province, dropCount: 0, totalUnits: 0, totalAmount: 0 });
        }
        const sEntry = siteMap.get(sKey)!;
        sEntry.dropCount += 1;
        sEntry.totalUnits += d.quantity || 0;
        sEntry.totalAmount += amt;

        if (!fundMap.has(d.fundSource)) {
          fundMap.set(d.fundSource, { fundSource: d.fundSource, units: 0, amount: 0 });
        }
        const fEntry = fundMap.get(d.fundSource)!;
        fEntry.units += d.quantity || 0;
        fEntry.amount += amt;
      }

      const topSites = Array.from(siteMap.values()).sort((a, b) => b.totalUnits - a.totalUnits);
      const fundSourceBreakdown = Array.from(fundMap.values()).sort((a, b) => b.units - a.units);

      suppliesSummary = {
        contractsCount: contracts.length,
        totalContractAmount: contracts.reduce((s, c) => s + (c.amount || 0), 0),
        totalNtpQty: contracts.reduce((s, c) => s + (c.ntpQty || 0), 0),
        deliveriesCount: deliveries.length,
        totalDeliveredUnits: deliveries.reduce((s, d) => s + (d.quantity || 0), 0),
        totalDeliveredAmount: deliveries.reduce((s, d) => s + (d.amount || (d.quantity || 0) * getUnitPrice(d)), 0),
        uniqueSitesCount: siteMap.size,
        provinceBreakdown,
        papBreakdown: [
          { label: 'Regular WS 2026', units: regWS, amount: regWSAmount },
          { label: 'Regular DS 2026-2027', units: regDS, amount: regDSAmount },
          { label: 'Model Farm WS 2026', units: mfWS, amount: mfWSAmount },
          { label: 'Model Farm DS 2026-2027', units: mfDS, amount: mfDSAmount },
        ],
        topSites: topSites.slice(0, 10),
        fundSourceBreakdown: fundSourceBreakdown.slice(0, 8),
      };
    } catch (e) {
      console.warn('Could not fetch Summary of Supplies data:', e);
    }

    // Calculate Financial Aggregates across core Rice categories (PSS, ESETS, RD, INS)
    const validRows = rows.filter((r) => {
      const p = (r.pap || '').toLowerCase();
      const f = (r.fund || '').toLowerCase();
      const desc = (r.description || '').toLowerCase();
      const obj = (r.obj_code || '').toLowerCase();
      const isTotal =
        f.includes('total') ||
        p.includes('total') ||
        desc.includes('total');
      const isFpma = p.includes('fpma') || p.includes('sto');
      return p.includes('rice') && !isFpma && !isTotal && (desc || obj);
    });

    const categories = [
      { id: 'pss', title: 'PSS RICE', pCheck: (p: string) => p.includes('pss') },
      { id: 'esets', title: 'ESETS RICE', pCheck: (p: string) => p.includes('esets') },
      { id: 'rd', title: 'RD RICE', pCheck: (p: string) => p.includes('rd') || p.includes('research') },
      { id: 'ins', title: 'INS RICE', pCheck: (p: string) => p.includes('ins') },
    ];

    const categoryBreakdown = categories.map((c) => {
      const items = validRows.filter((r) => c.pCheck((r.pap || '').toLowerCase()));
      const allocation = items.reduce((s, r) => s + (Number(r.adjusted_allotment) || 0), 0);
      const obligation = items.reduce((s, r) => s + (Number(r.total_obligation) || 0), 0);
      const unobligated = items.reduce(
        (s, r) =>
          s +
          (r.unobligated_allotment !== undefined && r.unobligated_allotment !== null
            ? Number(r.unobligated_allotment)
            : (Number(r.adjusted_allotment) || 0) - (Number(r.total_obligation) || 0)),
        0
      );
      const disbursement = items.reduce((s, r) => s + (Number(r.disbursement) || 0), 0);
      const unpaid = items.reduce(
        (s, r) =>
          s +
          (r.unpaid !== undefined && r.unpaid !== null
            ? Number(r.unpaid)
            : Math.max(0, (Number(r.total_obligation) || 0) - (Number(r.disbursement) || 0))),
        0
      );

      return {
        id: c.id,
        title: c.title,
        count: items.length,
        allocation,
        obligation,
        unobligated,
        disbursement,
        unpaid,
      };
    });

    const totalAlloc = validRows.reduce((s, r) => s + (Number(r.adjusted_allotment) || 0), 0);
    const totalOblig = validRows.reduce((s, r) => s + (Number(r.total_obligation) || 0), 0);
    const totalUnoblig = validRows.reduce((s, r) => {
      if (r.unobligated_allotment !== undefined && r.unobligated_allotment !== null) {
        return s + Number(r.unobligated_allotment);
      }
      return s + ((Number(r.adjusted_allotment) || 0) - (Number(r.total_obligation) || 0));
    }, 0);
    const totalEarmark = validRows.reduce((s, r) => s + (Number(r.earmark) || 0), 0);
    const totalUnallocated = validRows.reduce((s, r) => {
      if (r.unallocated_allotment !== undefined && r.unallocated_allotment !== null) {
        return s + Number(r.unallocated_allotment);
      }
      const unob = (Number(r.adjusted_allotment) || 0) - (Number(r.total_obligation) || 0);
      return s + (unob - (Number(r.earmark) || 0));
    }, 0);
    const totalDisb = validRows.reduce((s, r) => s + (Number(r.disbursement) || 0), 0);
    const totalUnpaid = validRows.reduce((s, r) => {
      if (r.unpaid !== undefined && r.unpaid !== null) {
        return s + Number(r.unpaid);
      }
      return s + Math.max(0, (Number(r.total_obligation) || 0) - (Number(r.disbursement) || 0));
    }, 0);

    return NextResponse.json({
      success: true,
      timestamp: new Date().toISOString(),
      financial: {
        totalAllocation: totalAlloc,
        totalObligation: totalOblig,
        totalUnobligated: totalUnoblig,
        totalEarmark,
        totalUnallocated,
        totalDisbursement: totalDisb,
        totalUnpaid,
        obligationRate: totalAlloc > 0 ? (totalOblig / totalAlloc) * 100 : 0,
        unobligatedRate: totalAlloc > 0 ? (totalUnoblig / totalAlloc) * 100 : 0,
        disbursementRate: totalOblig > 0 ? (totalDisb / totalOblig) * 100 : 0,
        categoryBreakdown,
        sampleLineItems: validRows.slice(0, 15),
      },
      obligation: {
        totalBannerRice: obligationsSheet?.totalBannerRice || null,
        categories: obligationsSheet?.categories || null,
      },
      obligationDashboard,
      disbursement: {
        current: currentDisb?.totals || null,
        continuing: continuingDisb?.totals || null,
        unpaidPriorYears: unpaidPriorYearsDisb?.totals || null,
        recentCurrentRecords: currentDisb?.records?.slice(0, 10) || [],
      },
      physical: {
        totals: physicalData?.totals || null,
        provinces: physicalData?.provinces || [],
        monthlySchedule: physicalData?.monthlySchedule?.slice(0, 12) || [],
        capturePhysical,
      },
      dsDistribution: {
        season: dsData?.season || 'Dry Season (DS) 2026-2027',
        fiscalYear: dsData?.fiscalYear || '2026-2027',
        totals: dsData?.totals || null,
        provinces: dsData?.provinces || [],
        varieties: dsData?.varieties?.slice(0, 8) || [],
        asOfDate: dsData?.asOfDate || null,
        drySeasonLive,
      },
      summaryOfSupplies: suppliesSummary,
    });
  } catch (error: any) {
    console.error('Error compiling comprehensive report data:', error);
    return NextResponse.json(
      {
        success: false,
        error: error?.message || 'Failed to compile comprehensive report data',
      },
      { status: 500 }
    );
  }
}

