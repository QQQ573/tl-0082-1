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
  StoreMeta,
  ProvinceStats,
  CityStats,
  RegionFilter,
  AuditSnapshot,
  ExportViolationRow,
  ExportFullRow,
} from "@/types";
import {
  loadSnapshots,
  saveSnapshot as persistSnapshot,
  deleteSnapshot as removeSnapshot,
  renameSnapshot as relabelSnapshot,
  generateSnapshotId,
  formatSnapshotTime,
} from "@/utils/snapshotStorage";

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
    /* ignore */
  }
}

function buildStoreMetaMap(reports: StoreReport[]): Record<string, StoreMeta> {
  const map: Record<string, StoreMeta> = {};
  for (const r of reports) {
    if (!map[r.storeName]) {
      map[r.storeName] = {
        storeName: r.storeName,
        storeCode: r.storeCode,
        province: r.province || "未知省份",
        city: r.city || "未知城市",
      };
    }
  }
  return map;
}

function collectSnapshotCells(matrix: AuditCell[][]): import("@/types").SnapshotCell[] {
  const list: import("@/types").SnapshotCell[] = [];
  for (const row of matrix) {
    for (const cell of row) {
      if (cell.status === "missing") continue;
      list.push({
        storeName: cell.storeName,
        brand: cell.brand,
        sku: cell.sku,
        guidePrice: cell.guidePrice,
        actualPrice: cell.actualPrice,
        deviation: cell.deviation,
        status: cell.status,
        filingNo: cell.filingNo,
      });
    }
  }
  return list;
}

interface AuditState {
  guidePrices: GuidePrice[];
  storeReports: StoreReport[];
  floatPercentage: number;
  auditReady: boolean;

  storeList: string[];
  skuList: SkuKey[];
  auditMatrix: AuditCell[][];
  storeMetaMap: Record<string, StoreMeta>;

  filings: Record<string, FilingRecord>;

  regionFilter: RegionFilter;
  selectedProvince: string;
  scrollToStore: string | null;

  snapshots: AuditSnapshot[];
  compareSnapshotA: string | null;
  compareSnapshotB: string | null;
  replaySnapshot: AuditSnapshot | null;

  setGuidePrices: (data: GuidePrice[]) => void;
  setStoreReports: (data: StoreReport[]) => void;
  setFloatPercentage: (val: number) => void;
  runAudit: () => void;
  saveFiling: (storeName: string, brand: string, sku: string, filingNo: string) => void;
  removeFiling: (storeName: string, brand: string, sku: string) => void;
  clearAll: () => void;

  setRegionFilter: (filter: Partial<RegionFilter>) => void;
  resetRegionFilter: () => void;
  setSelectedProvince: (province: string) => void;
  navigateToCity: (province: string, city: string) => void;
  clearScrollToStore: () => void;

  createSnapshot: (label?: string) => AuditSnapshot | null;
  removeSnapshotById: (id: string) => void;
  renameSnapshotById: (id: string, label: string) => void;
  setCompareSnapshots: (a: string | null, b: string | null) => void;
  loadSnapshotReplay: (id: string) => void;
  clearSnapshotReplay: () => void;

  getFilteredStoreIndices: () => number[];
  getStoreStats: () => StoreStats[];
  getSkuStats: () => SkuStats[];
  getOverallStats: () => OverallStats;
  getProvinceStats: () => ProvinceStats[];
  getCityStats: (province?: string) => CityStats[];
  getProvinceList: () => string[];
  getCityList: (province: string) => string[];
  getBrandList: () => string[];
  getRegionLabel: () => string;
  getExportViolationData: (includeFiled: boolean, applyFilter: boolean) => ExportViolationRow[];
  getExportFullData: (includeCompliant: boolean, includeMissing: boolean, applyFilter: boolean) => ExportFullRow[];
}

const defaultRegionFilter: RegionFilter = {
  province: "全部",
  city: "全部",
  brand: "全部",
};

export const useAuditStore = create<AuditState>((set, get) => ({
  guidePrices: [],
  storeReports: [],
  floatPercentage: 10,
  auditReady: false,

  storeList: [],
  skuList: [],
  auditMatrix: [],
  storeMetaMap: {},

  filings: loadFilingsFromStorage(),

  regionFilter: { ...defaultRegionFilter },
  selectedProvince: "",
  scrollToStore: null,

  snapshots: loadSnapshots(),
  compareSnapshotA: null,
  compareSnapshotB: null,
  replaySnapshot: null,

  setGuidePrices: (data) => set({ guidePrices: data, auditReady: false, replaySnapshot: null }),
  setStoreReports: (data) => set({ storeReports: data, auditReady: false, replaySnapshot: null }),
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
    const storeMetaMap = buildStoreMetaMap(storeReports);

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

    const provinces = [...new Set(Object.values(storeMetaMap).map((m) => m.province))];
    const firstProvince = provinces[0] || "";

    set({
      skuList,
      storeList,
      auditMatrix,
      storeMetaMap,
      auditReady: true,
      replaySnapshot: null,
      selectedProvince: firstProvince,
    });
  },

  saveFiling: (storeName, brand, sku, filingNo) => {
    const key = getFilingKey(storeName, brand, sku);
    const newFilings = {
      ...get().filings,
      [key]: { key, filingNo, timestamp: Date.now() },
    };
    saveFilingsToStorage(newFilings);
    set({ filings: newFilings, replaySnapshot: null });
    get().runAudit();
  },

  removeFiling: (storeName, brand, sku) => {
    const key = getFilingKey(storeName, brand, sku);
    const newFilings = { ...get().filings };
    delete newFilings[key];
    saveFilingsToStorage(newFilings);
    set({ filings: newFilings, replaySnapshot: null });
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
      storeMetaMap: {},
      regionFilter: { ...defaultRegionFilter },
      selectedProvince: "",
      scrollToStore: null,
      replaySnapshot: null,
      compareSnapshotA: null,
      compareSnapshotB: null,
    });
  },

  setRegionFilter: (filter) =>
    set((s) => ({ regionFilter: { ...s.regionFilter, ...filter } })),

  resetRegionFilter: () => set({ regionFilter: { ...defaultRegionFilter } }),

  setSelectedProvince: (province) => set({ selectedProvince: province }),

  navigateToCity: (province, city) => {
    const storeStats = get()
      .getStoreStats()
      .filter(
        (s) =>
          (s.province || "未知省份") === province &&
          (s.city || "未知城市") === city &&
          s.violationCount > 0
      );
    set({
      regionFilter: { province, city, brand: "全部" },
      selectedProvince: province,
      scrollToStore: storeStats[0]?.storeName ?? null,
    });
  },

  clearScrollToStore: () => set({ scrollToStore: null }),

  createSnapshot: (label) => {
    const { auditReady, auditMatrix, floatPercentage } = get();
    if (!auditReady) return null;

    const storeStats = get().getStoreStats();
    const overallStats = get().getOverallStats();
    const cells = collectSnapshotCells(auditMatrix);

    const snapshot: AuditSnapshot = {
      id: generateSnapshotId(),
      label: label || formatSnapshotTime(Date.now()),
      timestamp: Date.now(),
      floatPercentage,
      overallStats,
      storeStats,
      cells,
    };

    const snapshots = persistSnapshot(snapshot);
    set({ snapshots });
    return snapshot;
  },

  removeSnapshotById: (id) => {
    const snapshots = removeSnapshot(id);
    const { compareSnapshotA, compareSnapshotB } = get();
    set({
      snapshots,
      compareSnapshotA: compareSnapshotA === id ? null : compareSnapshotA,
      compareSnapshotB: compareSnapshotB === id ? null : compareSnapshotB,
      replaySnapshot: get().replaySnapshot?.id === id ? null : get().replaySnapshot,
    });
  },

  renameSnapshotById: (id, label) => {
    const snapshots = relabelSnapshot(id, label);
    set({ snapshots });
  },

  setCompareSnapshots: (a, b) => set({ compareSnapshotA: a, compareSnapshotB: b }),

  loadSnapshotReplay: (id) => {
    const snap = get().snapshots.find((s) => s.id === id);
    if (snap) set({ replaySnapshot: snap });
  },

  clearSnapshotReplay: () => set({ replaySnapshot: null }),

  getFilteredStoreIndices: () => {
    const { storeList, storeMetaMap, regionFilter } = get();
    return storeList
      .map((name, idx) => ({ name, idx }))
      .filter(({ name }) => {
        const meta = storeMetaMap[name];
        if (!meta) return true;
        if (regionFilter.province !== "全部" && meta.province !== regionFilter.province) return false;
        if (regionFilter.city !== "全部" && meta.city !== regionFilter.city) return false;
        return true;
      })
      .map(({ idx }) => idx);
  },

  getStoreStats: () => {
    const { storeList, skuList, auditMatrix, storeMetaMap } = get();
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

        const meta = storeMetaMap[storeName];

        return {
          storeName,
          totalSkus,
          compliantCount,
          violationCount,
          filedCount,
          missingCount,
          complianceRate,
          pureComplianceRate,
          province: meta?.province,
          city: meta?.city,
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

  getProvinceStats: () => {
    const storeStats = get().getStoreStats();
    const provinceMap = new Map<string, ProvinceStats & { cities: Set<string> }>();

    for (const s of storeStats) {
      const prov = s.province || "未知省份";
      if (!provinceMap.has(prov)) {
        provinceMap.set(prov, {
          province: prov,
          storeCount: 0,
          cityCount: 0,
          compliantCount: 0,
          violationCount: 0,
          filedCount: 0,
          missingCount: 0,
          complianceRate: 0,
          pendingViolations: 0,
          cities: new Set(),
        });
      }
      const p = provinceMap.get(prov)!;
      p.storeCount++;
      if (s.city) p.cities.add(s.city);
      p.compliantCount += s.compliantCount;
      p.violationCount += s.violationCount;
      p.filedCount += s.filedCount;
      p.missingCount += s.missingCount;
      p.pendingViolations += s.violationCount;
    }

    return Array.from(provinceMap.values())
      .map((p) => {
        const valid = p.compliantCount + p.violationCount + p.filedCount;
        const complianceRate = valid > 0
          ? ((p.compliantCount + p.filedCount) / valid) * 100
          : 0;
        return {
          province: p.province,
          storeCount: p.storeCount,
          cityCount: p.cities.size,
          compliantCount: p.compliantCount,
          violationCount: p.violationCount,
          filedCount: p.filedCount,
          missingCount: p.missingCount,
          complianceRate,
          pendingViolations: p.pendingViolations,
        };
      })
      .sort((a, b) => b.complianceRate - a.complianceRate);
  },

  getCityStats: (province) => {
    const target = province || get().selectedProvince;
    const storeStats = get().getStoreStats().filter((s) => (s.province || "未知省份") === target);
    const cityMap = new Map<string, CityStats>();

    for (const s of storeStats) {
      const city = s.city || "未知城市";
      if (!cityMap.has(city)) {
        cityMap.set(city, {
          province: target,
          city,
          storeCount: 0,
          compliantCount: 0,
          violationCount: 0,
          filedCount: 0,
          missingCount: 0,
          complianceRate: 0,
          pendingViolations: 0,
        });
      }
      const c = cityMap.get(city)!;
      c.storeCount++;
      c.compliantCount += s.compliantCount;
      c.violationCount += s.violationCount;
      c.filedCount += s.filedCount;
      c.missingCount += s.missingCount;
      c.pendingViolations += s.violationCount;
    }

    return Array.from(cityMap.values())
      .map((c) => {
        const valid = c.compliantCount + c.violationCount + c.filedCount;
        const complianceRate = valid > 0
          ? ((c.compliantCount + c.filedCount) / valid) * 100
          : 0;
        return { ...c, complianceRate };
      })
      .sort((a, b) => b.complianceRate - a.complianceRate);
  },

  getProvinceList: () => {
    const { storeMetaMap } = get();
    return [...new Set(Object.values(storeMetaMap).map((m) => m.province))].sort();
  },

  getCityList: (province) => {
    const { storeMetaMap } = get();
    return [
      ...new Set(
        Object.values(storeMetaMap)
          .filter((m) => m.province === province)
          .map((m) => m.city)
      ),
    ].sort();
  },

  getBrandList: () => {
    const { skuList } = get();
    return [...new Set(skuList.map((s) => s.brand))].sort();
  },

  getRegionLabel: () => {
    const { regionFilter } = get();
    const parts: string[] = [];
    if (regionFilter.province !== "全部") parts.push(regionFilter.province);
    if (regionFilter.city !== "全部") parts.push(regionFilter.city);
    if (regionFilter.brand !== "全部") parts.push(regionFilter.brand);
    return parts.join("-");
  },

  getExportViolationData: (includeFiled, applyFilter) => {
    const { auditMatrix, storeMetaMap, storeList, regionFilter } = get();
    if (!auditMatrix.length) return [];

    const rows: ExportViolationRow[] = [];
    const filteredIndices = applyFilter ? get().getFilteredStoreIndices() : storeList.map((_, i) => i);

    for (const storeIdx of filteredIndices) {
      const storeName = storeList[storeIdx];
      const meta = storeMetaMap[storeName];
      if (!meta) continue;

      for (let skuIdx = 0; skuIdx < auditMatrix.length; skuIdx++) {
        const cell = auditMatrix[skuIdx][storeIdx];
        if (!cell) continue;

        const isViolation = cell.status === "violation";
        const isFiled = cell.status === "filed";

        if (!isViolation && !(includeFiled && isFiled)) continue;

        if (applyFilter && regionFilter.brand !== "全部" && cell.brand !== regionFilter.brand) continue;

        rows.push({
          province: meta.province,
          city: meta.city,
          storeName: cell.storeName,
          storeCode: meta.storeCode,
          brand: cell.brand,
          sku: cell.sku,
          guidePrice: cell.guidePrice,
          actualPrice: cell.actualPrice,
          deviation: cell.deviation,
          status: cell.status,
          isFiled: cell.status === "filed",
          filingNo: cell.filingNo,
        });
      }
    }

    return rows;
  },

  getExportFullData: (includeCompliant, includeMissing, applyFilter) => {
    const { auditMatrix, storeMetaMap, storeList, regionFilter } = get();
    if (!auditMatrix.length) return [];

    const rows: ExportFullRow[] = [];
    const filteredIndices = applyFilter ? get().getFilteredStoreIndices() : storeList.map((_, i) => i);

    for (const storeIdx of filteredIndices) {
      const storeName = storeList[storeIdx];
      const meta = storeMetaMap[storeName];
      if (!meta) continue;

      for (let skuIdx = 0; skuIdx < auditMatrix.length; skuIdx++) {
        const cell = auditMatrix[skuIdx][storeIdx];
        if (!cell) continue;

        if (applyFilter && regionFilter.brand !== "全部" && cell.brand !== regionFilter.brand) continue;

        const isViolation = cell.status === "violation";
        const isFiled = cell.status === "filed";
        const isCompliant = cell.status === "compliant";
        const isMissing = cell.status === "missing";

        if (!isViolation && !isFiled && !(includeCompliant && isCompliant) && !(includeMissing && isMissing)) continue;

        rows.push({
          province: meta.province,
          city: meta.city,
          storeName: cell.storeName,
          storeCode: meta.storeCode,
          brand: cell.brand,
          sku: cell.sku,
          guidePrice: cell.guidePrice,
          actualPrice: cell.actualPrice,
          deviation: cell.deviation,
          status: cell.status,
          isFiled: cell.status === "filed",
          filingNo: cell.filingNo,
        });
      }
    }

    return rows;
  },
}));
