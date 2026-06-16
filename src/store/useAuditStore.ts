import { create } from "zustand";
import type {
  GuidePrice,
  StoreReport,
  AuditCell,
  SkuKey,
  StoreStats,
  SkuStats,
  OverallStats,
  FilingRecord,
  CellStatus,
} from "@/types";

const FILING_KEY = "price_audit_filings_v1";

function getFilingKey(storeName: string, brand: string, sku: string) {
  return `${storeName}__${brand}__${sku}`;
}

function loadFilingsFromStorage(): Record<string, FilingRecord> {
  try {
    const raw = localStorage.getItem(FILING_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function saveFilingsToStorage(filings: Record<string, FilingRecord>) {
  try {
    localStorage.setItem(FILING_KEY, JSON.stringify(filings));
  } catch {
    // ignore
  }
}

interface AuditState {
  guidePrices: GuidePrice[];
  storeReports: StoreReport[];
  floatPercentage: number;
  auditReady: boolean;

  storeList: string[];
  skuList: SkuKey[];
  auditMatrix: AuditCell[][];

  filings: Record<string, FilingRecord>;

  setGuidePrices: (data: GuidePrice[]) => void;
  setStoreReports: (data: StoreReport[]) => void;
  setFloatPercentage: (val: number) => void;
  runAudit: () => void;
  saveFiling: (storeName: string, brand: string, sku: string, filingNo: string) => void;
  removeFiling: (storeName: string, brand: string, sku: string) => void;
  clearAll: () => void;
  getStoreStats: () => StoreStats[];
  getSkuStats: () => SkuStats[];
  getOverallStats: () => OverallStats;
}

export const useAuditStore = create<AuditState>((set, get) => ({
  guidePrices: [],
  storeReports: [],
  floatPercentage: 10,
  auditReady: false,

  storeList: [],
  skuList: [],
  auditMatrix: [],

  filings: loadFilingsFromStorage(),

  setGuidePrices: (data) => set({ guidePrices: data, auditReady: false }),
  setStoreReports: (data) => set({ storeReports: data, auditReady: false }),
  setFloatPercentage: (val) => set({ floatPercentage: val, auditReady: false }),

  runAudit: () => {
    const { guidePrices, storeReports, floatPercentage, filings } = get();

    const skuList: SkuKey[] = guidePrices.map((g) => ({
      brand: g.brand,
      sku: g.sku,
      guidePrice: g.guidePrice,
    }));

    const storeSet = new Set<string>();
    storeReports.forEach((r) => storeSet.add(r.storeName));
    const storeList = Array.from(storeSet).sort();

    const reportMap = new Map<string, number>();
    storeReports.forEach((r) => {
      const key = `${r.storeName}__${r.brand}__${r.sku}`;
      reportMap.set(key, r.actualPrice);
    });

    const auditMatrix: AuditCell[][] = skuList.map((skuKey) => {
      return storeList.map((storeName) => {
        const key = `${storeName}__${skuKey.brand}__${skuKey.sku}`;
        const actualPrice = reportMap.has(key) ? reportMap.get(key)! : null;
        const filing = filings[key];

        if (actualPrice === null || actualPrice === undefined) {
          return {
            storeName,
            brand: skuKey.brand,
            sku: skuKey.sku,
            guidePrice: skuKey.guidePrice,
            actualPrice: null,
            deviation: null,
            isOutOfRange: false,
            status: "missing" as CellStatus,
            filingNo: null,
          };
        }

        const deviation = ((actualPrice - skuKey.guidePrice) / skuKey.guidePrice) * 100;
        const floatLimit = skuKey.guidePrice * (floatPercentage / 100);
        const upperBound = skuKey.guidePrice + floatLimit;
        const lowerBound = skuKey.guidePrice - floatLimit;
        const isOutOfRange = actualPrice > upperBound || actualPrice < lowerBound;

        let status: CellStatus = "compliant";
        if (isOutOfRange) {
          status = filing ? "filed" : "violation";
        }

        return {
          storeName,
          brand: skuKey.brand,
          sku: skuKey.sku,
          guidePrice: skuKey.guidePrice,
          actualPrice,
          deviation,
          isOutOfRange,
          status,
          filingNo: filing ? filing.filingNo : null,
        };
      });
    });

    set({
      skuList,
      storeList,
      auditMatrix,
      auditReady: true,
    });
  },

  saveFiling: (storeName, brand, sku, filingNo) => {
    const key = getFilingKey(storeName, brand, sku);
    const newFilings = {
      ...get().filings,
      [key]: { key, filingNo, timestamp: Date.now() },
    };
    saveFilingsToStorage(newFilings);
    set({ filings: newFilings });
    get().runAudit();
  },

  removeFiling: (storeName, brand, sku) => {
    const key = getFilingKey(storeName, brand, sku);
    const newFilings = { ...get().filings };
    delete newFilings[key];
    saveFilingsToStorage(newFilings);
    set({ filings: newFilings });
    get().runAudit();
  },

  clearAll: () => {
    set({
      guidePrices: [],
      storeReports: [],
      auditReady: false,
      storeList: [],
      skuList: [],
      auditMatrix: [],
    });
  },

  getStoreStats: () => {
    const { storeList, skuList, auditMatrix } = get();
    if (!auditMatrix.length) return [];

    return storeList
      .map((storeName, storeIdx) => {
        let compliantCount = 0;
        let violationCount = 0;
        let filedCount = 0;
        let missingCount = 0;

        for (let i = 0; i < skuList.length; i++) {
          const cell = auditMatrix[i][storeIdx];
          if (cell.status === "compliant") compliantCount++;
          else if (cell.status === "violation") violationCount++;
          else if (cell.status === "filed") filedCount++;
          else if (cell.status === "missing") missingCount++;
        }

        const totalSkus = skuList.length;
        const validSkus = totalSkus - missingCount;
        const complianceRate = validSkus > 0
          ? ((compliantCount + filedCount) / validSkus) * 100
          : 0;
        const pureComplianceRate = validSkus > 0
          ? (compliantCount / validSkus) * 100
          : 0;

        return {
          storeName,
          totalSkus,
          compliantCount,
          violationCount,
          filedCount,
          missingCount,
          complianceRate,
          pureComplianceRate,
        };
      })
      .sort((a, b) => b.complianceRate - a.complianceRate);
  },

  getSkuStats: () => {
    const { skuList, storeList, auditMatrix } = get();
    if (!auditMatrix.length) return [];

    return skuList.map((skuKey, skuIdx) => {
      let violationCount = 0;
      let filedCount = 0;

      for (let j = 0; j < storeList.length; j++) {
        const cell = auditMatrix[skuIdx][j];
        if (cell.status === "violation") violationCount++;
        else if (cell.status === "filed") filedCount++;
      }

      return {
        brand: skuKey.brand,
        sku: skuKey.sku,
        violationCount,
        filedCount,
        totalCount: storeList.length,
      };
    });
  },

  getOverallStats: () => {
    const { storeList, skuList, auditMatrix } = get();
    const totalStores = storeList.length;
    const totalSkus = skuList.length;
    const totalCells = totalStores * totalSkus;

    let compliantCount = 0;
    let violationCount = 0;
    let filedCount = 0;
    let missingCount = 0;

    for (let i = 0; i < skuList.length; i++) {
      for (let j = 0; j < storeList.length; j++) {
        const cell = auditMatrix[i][j];
        if (cell.status === "compliant") compliantCount++;
        else if (cell.status === "violation") violationCount++;
        else if (cell.status === "filed") filedCount++;
        else if (cell.status === "missing") missingCount++;
      }
    }

    const validCells = totalCells - missingCount;
    const overallComplianceRate = validCells > 0
      ? ((compliantCount + filedCount) / validCells) * 100
      : 0;

    return {
      totalStores,
      totalSkus,
      totalCells,
      compliantCount,
      violationCount,
      filedCount,
      missingCount,
      overallComplianceRate,
      pendingViolations: violationCount,
    };
  },
}));
