export interface GuidePrice {
  brand: string;
  sku: string;
  guidePrice: number;
}

export interface StoreReport {
  storeName: string;
  storeCode: string;
  province: string;
  city: string;
  brand: string;
  sku: string;
  actualPrice: number;
}

export type CellStatus = "compliant" | "violation" | "filed" | "missing";

export interface AuditCell {
  storeName: string;
  brand: string;
  sku: string;
  guidePrice: number;
  actualPrice: number | null;
  deviation: number | null;
  isOutOfRange: boolean;
  status: CellStatus;
  filingNo: string | null;
}

export interface SkuKey {
  brand: string;
  sku: string;
  guidePrice: number;
}

export interface StoreMeta {
  storeName: string;
  storeCode: string;
  province: string;
  city: string;
}

export interface StoreStats {
  storeName: string;
  totalSkus: number;
  compliantCount: number;
  violationCount: number;
  filedCount: number;
  missingCount: number;
  complianceRate: number;
  pureComplianceRate: number;
  province?: string;
  city?: string;
}

export interface SkuStats {
  brand: string;
  sku: string;
  violationCount: number;
  filedCount: number;
  totalCount: number;
}

export interface FilingRecord {
  key: string;
  filingNo: string;
  timestamp: number;
}

export interface OverallStats {
  totalStores: number;
  totalSkus: number;
  totalCells: number;
  compliantCount: number;
  violationCount: number;
  filedCount: number;
  missingCount: number;
  overallComplianceRate: number;
  pendingViolations: number;
}

export interface ProvinceStats {
  province: string;
  storeCount: number;
  cityCount: number;
  compliantCount: number;
  violationCount: number;
  filedCount: number;
  missingCount: number;
  complianceRate: number;
  pendingViolations: number;
}

export interface CityStats {
  province: string;
  city: string;
  storeCount: number;
  storeNames?: string[];
  totalSkus?: number;
  compliantCount: number;
  violationCount: number;
  filedCount: number;
  missingCount: number;
  complianceRate: number;
  pendingViolations: number;
}

export interface RegionFilters {
  province: string | null;
  city: string | null;
  brand: string | null;
}

export interface RegionFilter {
  province: string;
  city: string;
  brand: string;
}

export interface SnapshotCell {
  storeName: string;
  brand: string;
  sku: string;
  guidePrice: number;
  actualPrice: number | null;
  deviation: number | null;
  status: CellStatus;
  filingNo: string | null;
}

export interface AuditSnapshot {
  id: string;
  label: string;
  timestamp: number;
  floatPercentage: number;
  overallStats: OverallStats;
  storeStats: StoreStats[];
  cells: SnapshotCell[];
}

export type DiffType = "resolved" | "new_violation" | "new_filed" | "persistent";

export interface SnapshotDiffItem {
  storeName: string;
  brand: string;
  sku: string;
  guidePrice: number;
  statusA: CellStatus;
  statusB: CellStatus;
  priceA: number | null;
  priceB: number | null;
  deviationA: number | null;
  deviationB: number | null;
  diffType: DiffType;
}

export interface ExportViolationRow {
  province: string;
  city: string;
  storeName: string;
  storeCode: string;
  brand: string;
  sku: string;
  guidePrice: number;
  actualPrice: number | null;
  deviation: number | null;
  status: CellStatus;
  isFiled: boolean;
  filingNo: string | null;
}

export interface ExportFullRow extends ExportViolationRow {
}

export interface ExportOptions {
  type: "violations" | "full";
  includeFiled: boolean;
  includeCompliant: boolean;
  includeMissing: boolean;
  applyRegionFilter: boolean;
}
