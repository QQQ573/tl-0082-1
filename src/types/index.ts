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

export interface StoreStats {
  storeName: string;
  totalSkus: number;
  compliantCount: number;
  violationCount: number;
  filedCount: number;
  missingCount: number;
  complianceRate: number;
  pureComplianceRate: number;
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
