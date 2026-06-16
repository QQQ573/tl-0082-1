import type { ExportViolationRow, ExportFullRow, CellStatus } from "@/types";

const STATUS_LABELS: Record<CellStatus, string> = {
  compliant: "合规",
  violation: "违规",
  filed: "已备案",
  missing: "未上报",
};

function escapeCSV(value: string | number | null): string {
  if (value === null || value === undefined) return "";
  const str = String(value);
  if (str.includes(",") || str.includes("\"") || str.includes("\n") || str.includes("\r")) {
    return `"${str.replace(/"/g, "\"\"")}"`;
  }
  return str;
}

export function formatDateForFilename(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  const hh = String(date.getHours()).padStart(2, "0");
  const mm = String(date.getMinutes()).padStart(2, "0");
  return `${y}${m}${d}_${hh}${mm}`;
}

export function generateViolationCSV(rows: ExportViolationRow[]): string {
  const header = [
    "省份",
    "城市",
    "门店名称",
    "门店编号",
    "品牌",
    "SKU",
    "指导价(元)",
    "实际价(元)",
    "偏差(%)",
    "状态",
    "是否已备案",
    "备案号",
  ].join(",");

  const body = rows
    .map((row) =>
      [
        row.province,
        row.city,
        row.storeName,
        row.storeCode,
        row.brand,
        row.sku,
        row.guidePrice,
        row.actualPrice,
        row.deviation !== null ? row.deviation.toFixed(2) : "",
        STATUS_LABELS[row.status],
        row.isFiled ? "是" : "否",
        row.filingNo,
      ]
        .map(escapeCSV)
        .join(",")
    )
    .join("\n");

  return `${header}\n${body}\n`;
}

export function generateFullCSV(rows: ExportFullRow[]): string {
  const header = [
    "省份",
    "城市",
    "门店名称",
    "门店编号",
    "品牌",
    "SKU",
    "指导价(元)",
    "实际价(元)",
    "偏差(%)",
    "状态",
    "是否已备案",
    "备案号",
  ].join(",");

  const body = rows
    .map((row) =>
      [
        row.province,
        row.city,
        row.storeName,
        row.storeCode,
        row.brand,
        row.sku,
        row.guidePrice,
        row.actualPrice,
        row.deviation !== null ? row.deviation.toFixed(2) : "",
        STATUS_LABELS[row.status],
        row.isFiled ? "是" : "否",
        row.filingNo,
      ]
        .map(escapeCSV)
        .join(",")
    )
    .join("\n");

  return `${header}\n${body}\n`;
}

export function downloadCSV(csvContent: string, filename: string): void {
  const BOM = "\uFEFF";
  const blob = new Blob([BOM + csvContent], {
    type: "text/csv;charset=utf-8",
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function generateViolationFilename(regionLabel: string): string {
  const timestamp = formatDateForFilename(new Date());
  const regionPart = regionLabel ? `_${regionLabel}` : "";
  return `违规清单${regionPart}_${timestamp}.csv`;
}

export function generateFullFilename(regionLabel: string): string {
  const timestamp = formatDateForFilename(new Date());
  const regionPart = regionLabel ? `_${regionLabel}` : "";
  return `全量稽核明细${regionPart}_${timestamp}.csv`;
}
