import { useMemo, useState, useEffect, useRef } from "react";
import { AlertTriangle, FileCheck, Ban, Info, Building2, Tag, Filter, Download, FileSpreadsheet, ChevronDown, X } from "lucide-react";
import { useAuditStore } from "@/store/useAuditStore";
import type { AuditCell, CellStatus } from "@/types";
import { cn } from "@/lib/utils";
import { FilingModal } from "./FilingModal";
import {
  generateViolationCSV,
  generateFullCSV,
  downloadCSV,
  generateViolationFilename,
  generateFullFilename,
} from "@/utils/exportUtils";

interface CellBgProps {
  status: CellStatus;
}

function getCellBg(status: CellStatus) {
  switch (status) {
    case "violation":
      return "bg-violation-100 border-violation-300 text-violation-700 hover:bg-violation-200/80";
    case "filed":
      return "bg-filed-100 border-filed-300 text-filed-700 hover:bg-filed-200/80";
    case "missing":
      return "bg-slate-50 border-slate-200 text-slate-400";
    default:
      return "bg-white border-slate-100 text-slate-700 hover:bg-compliant-50";
  }
}

function CellBadge({ status }: CellBgProps) {
  switch (status) {
    case "violation":
      return (
        <span className="absolute top-1 right-1 opacity-0 group-hover:opacity-100 transition-opacity">
          <AlertTriangle className="w-3 h-3 text-violation-600" />
        </span>
      );
    case "filed":
      return (
        <span className="absolute top-1 right-1 opacity-0 group-hover:opacity-100 transition-opacity">
          <FileCheck className="w-3 h-3 text-filed-600" />
        </span>
      );
    default:
      return null;
  }
}

interface StatsLegendProps {
  storeName: string;
  storeIdx: number;
}

function StoreColumnHeader({ storeName, storeIdx }: StatsLegendProps) {
  const { auditMatrix, skuList } = useAuditStore();

  const stats = useMemo(() => {
    let compliant = 0;
    let violation = 0;
    let filed = 0;
    let missing = 0;
    for (let i = 0; i < skuList.length; i++) {
      const cell = auditMatrix[i]?.[storeIdx];
      if (!cell) continue;
      if (cell.status === "compliant") compliant++;
      else if (cell.status === "violation") violation++;
      else if (cell.status === "filed") filed++;
      else missing++;
    }
    const valid = (skuList.length - missing) || 1;
    const rate = ((compliant + filed) / valid) * 100;
    return { compliant, violation, filed, missing, rate };
  }, [auditMatrix, skuList, storeIdx]);

  return (
    <div className="flex flex-col items-center gap-1.5 min-w-[110px] px-2 py-2">
      <div className="w-full">
        <div className="h-1.5 rounded-full bg-slate-100 overflow-hidden">
          <div
            className={cn(
              "h-full rounded-full progress-fill",
              stats.violation > 0
                ? "bg-gradient-to-r from-violation-400 to-filed-400"
                : "bg-gradient-to-r from-compliant-400 to-compliant-500"
            )}
            style={{ width: `${stats.rate}%` }}
          />
        </div>
      </div>
      <p className="text-[11px] font-semibold text-primary-700 tabular-nums">
        {stats.rate.toFixed(0)}%
      </p>
      <p className="text-xs font-semibold text-slate-700 truncate w-full text-center" title={storeName}>
        {storeName.length > 8 ? storeName.slice(0, 7) + "…" : storeName}
      </p>
      <div className="flex items-center gap-1 text-[10px]">
        {stats.violation > 0 && (
          <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-violation-100 text-violation-700 font-semibold tabular-nums">
            <AlertTriangle className="w-2.5 h-2.5" />
            {stats.violation}
          </span>
        )}
        {stats.filed > 0 && (
          <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-filed-100 text-filed-700 font-semibold tabular-nums">
            <FileCheck className="w-2.5 h-2.5" />
            {stats.filed}
          </span>
        )}
      </div>
    </div>
  );
}

export function AuditTable() {
  const {
    auditReady,
    auditMatrix,
    skuList,
    storeList,
    floatPercentage,
    regionFilter,
    setRegionFilter,
    resetRegionFilter,
    getFilteredStoreIndices,
    getProvinceList,
    getCityList,
    getBrandList,
    scrollToStore,
    clearScrollToStore,
    replaySnapshot,
    getRegionLabel,
    getExportViolationData,
    getExportFullData,
  } = useAuditStore();
  const [selectedCell, setSelectedCell] = useState<AuditCell | null>(null);
  const [filter, setFilter] = useState<"all" | "violation" | "filed">("all");
  const [highlightedStore, setHighlightedStore] = useState<string | null>(null);
  const [showExportMenu, setShowExportMenu] = useState(false);
  const [showExportModal, setShowExportModal] = useState(false);
  const [exportType, setExportType] = useState<"violations" | "full">("violations");
  const [exportIncludeFiled, setExportIncludeFiled] = useState(true);
  const [exportIncludeCompliant, setExportIncludeCompliant] = useState(false);
  const [exportIncludeMissing, setExportIncludeMissing] = useState(false);
  const [exportApplyFilter, setExportApplyFilter] = useState(false);
  const tableRef = useRef<HTMLDivElement>(null);
  const exportMenuRef = useRef<HTMLDivElement>(null);

  const filteredStoreIndices = useMemo(
    () => getFilteredStoreIndices(),
    [storeList, regionFilter, getFilteredStoreIndices]
  );

  const displayStoreIndices = filteredStoreIndices;

  const provinces = useMemo(() => getProvinceList(), [auditReady, getProvinceList]);
  const cities = useMemo(
    () =>
      regionFilter.province !== "全部"
        ? getCityList(regionFilter.province)
        : [],
    [regionFilter.province, getCityList]
  );
  const brands = useMemo(() => getBrandList(), [auditReady, getBrandList]);

  useEffect(() => {
    if (!scrollToStore || !tableRef.current) return;
    const col = tableRef.current.querySelector(`[data-store="${scrollToStore}"]`);
    if (col) {
      col.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
      setHighlightedStore(scrollToStore);
      clearScrollToStore();
      setTimeout(() => setHighlightedStore(null), 2500);
    }
  }, [scrollToStore, displayStoreIndices, clearScrollToStore]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        exportMenuRef.current &&
        !exportMenuRef.current.contains(e.target as Node)
      ) {
        setShowExportMenu(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleQuickExportViolations = () => {
    const rows = getExportViolationData(true, false);
    const csv = generateViolationCSV(rows);
    const filename = generateViolationFilename("");
    downloadCSV(csv, filename);
    setShowExportMenu(false);
  };

  const handleQuickExportFull = () => {
    const rows = getExportFullData(true, true, false);
    const csv = generateFullCSV(rows);
    const filename = generateFullFilename("");
    downloadCSV(csv, filename);
    setShowExportMenu(false);
  };

  const openExportModal = (type: "violations" | "full") => {
    setExportType(type);
    if (type === "violations") {
      setExportIncludeFiled(true);
    } else {
      setExportIncludeCompliant(true);
      setExportIncludeMissing(true);
    }
    setExportApplyFilter(false);
    setShowExportModal(true);
    setShowExportMenu(false);
  };

  const handleExport = () => {
    const regionLabel = exportApplyFilter ? getRegionLabel() : "";
    if (exportType === "violations") {
      const rows = getExportViolationData(exportIncludeFiled, exportApplyFilter);
      const csv = generateViolationCSV(rows);
      const filename = generateViolationFilename(regionLabel);
      downloadCSV(csv, filename);
    } else {
      const rows = getExportFullData(
        exportIncludeCompliant,
        exportIncludeMissing,
        exportApplyFilter
      );
      const csv = generateFullCSV(rows);
      const filename = generateFullFilename(regionLabel);
      downloadCSV(csv, filename);
    }
    setShowExportModal(false);
  };

  const previewCount = useMemo(() => {
    if (exportType === "violations") {
      return getExportViolationData(exportIncludeFiled, exportApplyFilter).length;
    }
    return getExportFullData(
      exportIncludeCompliant,
      exportIncludeMissing,
      exportApplyFilter
    ).length;
  }, [
    exportType,
    exportIncludeFiled,
    exportIncludeCompliant,
    exportIncludeMissing,
    exportApplyFilter,
    getExportViolationData,
    getExportFullData,
  ]);

  const displaySkuRows = useMemo(() => {
    let skuIndices = skuList.map((_, idx) => idx);

    if (regionFilter.brand !== "全部") {
      skuIndices = skuIndices.filter((idx) => skuList[idx].brand === regionFilter.brand);
    }

    if (filter === "all") return skuIndices;

    return skuIndices.filter((skuIdx) => {
      for (const storeIdx of displayStoreIndices) {
        const cell = auditMatrix[skuIdx]?.[storeIdx];
        if (filter === "violation" && cell?.status === "violation") return true;
        if (filter === "filed" && cell?.status === "filed") return true;
      }
      return false;
    });
  }, [skuList, auditMatrix, filter, regionFilter.brand, displayStoreIndices]);

  if (!auditReady) {
    return (
      <div className="bg-white rounded-2xl shadow-card border border-slate-100 p-12 flex flex-col items-center justify-center text-center min-h-[400px] animate-fade-in">
        <div className="w-16 h-16 rounded-2xl bg-primary-50 flex items-center justify-center mb-4">
          <Tag className="w-8 h-8 text-primary-500" />
        </div>
        <h3 className="text-lg font-bold text-slate-800 mb-2">尚未执行稽核</h3>
        <p className="text-sm text-slate-500 max-w-md">
          请在上方导入指导价 CSV 与门店上报 CSV，然后点击"开始稽核"。稽核结果将以矩阵形式展示，价格违规自动标红，可点击单元格登记促销备案。
        </p>
      </div>
    );
  }

  return (
    <>
      <div className="bg-white rounded-2xl shadow-card border border-slate-100 overflow-hidden animate-fade-in">
        <div className="flex flex-wrap items-center justify-between gap-4 px-6 py-4 border-b border-slate-100 bg-slate-50/50">
          <div className="flex items-center gap-4">
            <h3 className="text-base font-bold text-slate-800 flex items-center gap-2">
              <Building2 className="w-4 h-4 text-primary-600" />
              稽核明细矩阵
            </h3>
            <div className="flex items-center gap-1.5 text-xs text-slate-500">
              <span className="px-2 py-0.5 rounded bg-slate-100 font-mono">
                {skuList.length} SKUs
              </span>
              <span className="px-2 py-0.5 rounded bg-slate-100 font-mono">
                × {displayStoreIndices.length}/{storeList.length} 门店
              </span>
              <span className="px-2 py-0.5 rounded bg-primary-100 text-primary-700 font-semibold font-mono">
                ±{floatPercentage}%
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-100">
              {(
                [
                  { k: "all", label: "全部" },
                  { k: "violation", label: "仅违规" },
                  { k: "filed", label: "已备案" },
                ] as const
              ).map((f) => (
                <button
                  key={f.k}
                  onClick={() => setFilter(f.k)}
                  className={cn(
                    "px-3 py-1.5 text-xs font-medium rounded-md transition-all",
                    filter === f.k
                      ? "bg-white text-primary-700 shadow-sm"
                      : "text-slate-500 hover:text-slate-700"
                  )}
                >
                  {f.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-3 text-xs">
              <LegendDot colorClass="bg-white border-slate-200" label="合规" />
              <LegendDot colorClass="bg-violation-100 border-violation-300" label="违规" />
              <LegendDot colorClass="bg-filed-100 border-filed-300" label="已备案" />
              <LegendDot colorClass="bg-slate-50 border-slate-200" label="未上报" />
            </div>

            <div className="relative" ref={exportMenuRef}>
              <button
                onClick={() => setShowExportMenu(!showExportMenu)}
                className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md bg-gradient-to-r from-primary-500 to-primary-600 text-white hover:from-primary-600 hover:to-primary-700 shadow-sm transition-all"
              >
                <Download className="w-3.5 h-3.5" />
                导出结果
                <ChevronDown className={cn("w-3.5 h-3.5 transition-transform", showExportMenu && "rotate-180")} />
              </button>

              {showExportMenu && (
                <div className="absolute right-0 top-full mt-1 w-64 bg-white rounded-xl shadow-xl border border-slate-200 py-1.5 z-50 overflow-hidden">
                  <button
                    onClick={handleQuickExportViolations}
                    className="w-full flex items-center gap-3 px-4 py-2.5 text-left hover:bg-slate-50 transition-colors"
                  >
                    <div className="w-8 h-8 rounded-lg bg-violation-50 flex items-center justify-center">
                      <AlertTriangle className="w-4 h-4 text-violation-600" />
                    </div>
                    <div className="flex-1">
                      <div className="text-sm font-medium text-slate-800">快速导出 · 违规清单</div>
                      <div className="text-[11px] text-slate-500 mt-0.5">含违规+已备案，全量数据</div>
                    </div>
                  </button>

                  <button
                    onClick={handleQuickExportFull}
                    className="w-full flex items-center gap-3 px-4 py-2.5 text-left hover:bg-slate-50 transition-colors"
                  >
                    <div className="w-8 h-8 rounded-lg bg-primary-50 flex items-center justify-center">
                      <FileSpreadsheet className="w-4 h-4 text-primary-600" />
                    </div>
                    <div className="flex-1">
                      <div className="text-sm font-medium text-slate-800">快速导出 · 全量明细</div>
                      <div className="text-[11px] text-slate-500 mt-0.5">含全部状态，全量数据</div>
                    </div>
                  </button>

                  <div className="my-1 border-t border-slate-100" />

                  <button
                    onClick={() => openExportModal("violations")}
                    className="w-full flex items-center gap-3 px-4 py-2.5 text-left hover:bg-slate-50 transition-colors"
                  >
                    <div className="w-8 h-8 rounded-lg bg-slate-100 flex items-center justify-center">
                      <Info className="w-4 h-4 text-slate-600" />
                    </div>
                    <div className="flex-1">
                      <div className="text-sm font-medium text-slate-800">自定义导出 · 违规清单</div>
                      <div className="text-[11px] text-slate-500 mt-0.5">可筛选状态、按区域导出</div>
                    </div>
                  </button>

                  <button
                    onClick={() => openExportModal("full")}
                    className="w-full flex items-center gap-3 px-4 py-2.5 text-left hover:bg-slate-50 transition-colors"
                  >
                    <div className="w-8 h-8 rounded-lg bg-slate-100 flex items-center justify-center">
                      <Info className="w-4 h-4 text-slate-600" />
                    </div>
                    <div className="flex-1">
                      <div className="text-sm font-medium text-slate-800">自定义导出 · 全量明细</div>
                      <div className="text-[11px] text-slate-500 mt-0.5">可筛选状态、按区域导出</div>
                    </div>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="px-6 py-3 border-b border-slate-100 bg-white flex flex-wrap items-center gap-3">
          <span className="text-xs font-semibold text-slate-600 flex items-center gap-1">
            <Filter className="w-3.5 h-3.5" />
            区域筛选
          </span>
          <select
            value={regionFilter.province}
            onChange={(e) =>
              setRegionFilter({ province: e.target.value, city: "全部" })
            }
            className="text-xs px-2.5 py-1.5 rounded-lg border border-slate-200 bg-slate-50"
          >
            <option value="全部">全部省份</option>
            {provinces.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>
          <select
            value={regionFilter.city}
            onChange={(e) => setRegionFilter({ city: e.target.value })}
            disabled={regionFilter.province === "全部"}
            className="text-xs px-2.5 py-1.5 rounded-lg border border-slate-200 bg-slate-50 disabled:opacity-40"
          >
            <option value="全部">全部城市</option>
            {cities.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          <select
            value={regionFilter.brand}
            onChange={(e) => setRegionFilter({ brand: e.target.value })}
            className="text-xs px-2.5 py-1.5 rounded-lg border border-slate-200 bg-slate-50"
          >
            <option value="全部">全部品牌</option>
            {brands.map((b) => (
              <option key={b} value={b}>
                {b}
              </option>
            ))}
          </select>
          {(regionFilter.province !== "全部" ||
            regionFilter.city !== "全部" ||
            regionFilter.brand !== "全部") && (
            <button
              onClick={resetRegionFilter}
              className="text-[11px] text-primary-600 hover:text-primary-800"
            >
              重置筛选
            </button>
          )}
          {replaySnapshot && (
            <span className="text-[11px] px-2 py-0.5 rounded-full bg-amber-100 text-amber-700 font-medium">
              快照回放：{replaySnapshot.label}
            </span>
          )}
        </div>

        <div ref={tableRef} className="overflow-auto max-h-[calc(100vh-520px)]">
          <table className="w-full border-collapse" style={{ tableLayout: "fixed" }}>
            <thead className="sticky top-0 z-30">
              <tr>
                <th
                  className="sticky left-0 z-40 sticky-col bg-slate-100 border-b border-r border-slate-200 px-4 py-3 text-left min-w-[200px] w-[200px]"
                  style={{ zIndex: 40 }}
                >
                  <div className="flex flex-col gap-0.5">
                    <span className="text-xs font-semibold text-slate-500 flex items-center gap-1">
                      <Tag className="w-3 h-3" />
                      品牌 / SKU / 指导价
                    </span>
                  </div>
                </th>
                {displayStoreIndices.map((j) => {
                  const store = storeList[j];
                  const isHighlighted = highlightedStore === store;
                  return (
                    <th
                      key={store + j}
                      data-store={store}
                      className={cn(
                        "bg-slate-100 border-b border-r border-slate-200 align-top min-w-[120px] w-[120px] last:border-r-0 transition-all duration-300",
                        isHighlighted && "ring-2 ring-inset ring-primary-500 bg-primary-50 animate-pulse"
                      )}
                    >
                      <StoreColumnHeader storeName={store} storeIdx={j} />
                    </th>
                  );
                })}
              </tr>
            </thead>

            <tbody>
              {displaySkuRows.map((skuIdx, visualIdx) => {
                const sku = skuList[skuIdx];
                const isLast = visualIdx === displaySkuRows.length - 1;
                const zebraBg = visualIdx % 2 === 0 ? "bg-white" : "bg-slate-50/30";
                return (
                  <tr key={skuIdx} className="group">
                    <td
                      className={cn(
                        "sticky left-0 z-20 sticky-col",
                        zebraBg,
                        "border-b border-r border-slate-100 px-4 py-3 last:border-b-0"
                      )}
                      style={{ zIndex: 20 }}
                    >
                      <div className="flex flex-col gap-1">
                        <p className="text-xs text-primary-600 font-semibold">{sku.brand}</p>
                        <p className="text-sm font-bold text-slate-800">{sku.sku}</p>
                        <p className="text-xs font-mono tabular-nums text-slate-500">
                          ¥{sku.guidePrice.toFixed(2)}
                        </p>
                      </div>
                    </td>
                    {displayStoreIndices.map((storeIdx) => {
                      const cell = auditMatrix[skuIdx]?.[storeIdx];
                      if (!cell) return <td key={storeIdx} />;

                      const clickable =
                        cell.status === "violation" || cell.status === "filed";

                      return (
                        <td
                          key={storeIdx}
                          className={cn(
                            "border-b border-r border-slate-100 p-1.5 last:border-r-0",
                            isLast && "border-b-0",
                            zebraBg
                          )}
                        >
                          <div
                            onClick={() => clickable && setSelectedCell(cell)}
                            className={cn(
                              "audit-cell group relative rounded-lg border-2 px-2 py-2 text-center",
                              "min-h-[56px] flex flex-col items-center justify-center gap-0.5",
                              getCellBg(cell.status),
                              clickable && "cursor-pointer"
                            )}
                            title={
                              cell.status === "missing"
                                ? "该门店未上报此 SKU 价格"
                                : cell.status === "compliant"
                                ? `合规（偏差 ${cell.deviation?.toFixed(1)}%）`
                                : cell.status === "filed"
                                ? `已备案促销：${cell.filingNo}（点击修改）`
                                : `价格违规（偏差 ${cell.deviation?.toFixed(1)}%）— 点击登记备案`
                            }
                          >
                            <CellBadge status={cell.status} />
                            {cell.status === "missing" ? (
                              <div className="flex flex-col items-center gap-0.5 text-slate-400">
                                <Ban className="w-3 h-3" />
                                <span className="text-[10px]">未上报</span>
                              </div>
                            ) : (
                              <>
                                <span className="text-sm font-bold tabular-nums">
                                  ¥{cell.actualPrice?.toFixed(2)}
                                </span>
                                {cell.deviation !== null && cell.deviation !== 0 && (
                                  <span
                                    className={cn(
                                      "text-[10px] font-semibold tabular-nums",
                                      cell.deviation > 0 ? "text-violation-500" : "text-primary-500"
                                    )}
                                  >
                                    {cell.deviation > 0 ? "+" : ""}
                                    {cell.deviation.toFixed(1)}%
                                  </span>
                                )}
                                {cell.status === "filed" && (
                                  <div className="mt-0.5 inline-flex items-center gap-0.5 text-[9px] font-mono bg-white/60 px-1 py-0.5 rounded">
                                    <FileCheck className="w-2 h-2" />
                                    {cell.filingNo?.length && cell.filingNo.length > 8
                                      ? cell.filingNo.slice(-6)
                                      : cell.filingNo}
                                  </div>
                                )}
                              </>
                            )}
                          </div>
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="px-6 py-3 border-t border-slate-100 bg-slate-50/50 flex items-center gap-2 text-xs text-slate-500">
          <Info className="w-3.5 h-3.5 text-primary-500" />
          <span>
            点击 <span className="font-semibold text-violation-600">红色违规单元格</span> 可登记促销备案降级为
            <span className="font-semibold text-filed-600"> 黄色已备案</span>；
            已备案单元格可点击修改或取消备案。
          </span>
        </div>
      </div>

      {showExportModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md mx-4 overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 bg-gradient-to-r from-primary-50 to-primary-100/50 flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-slate-800 flex items-center gap-2">
                  <Download className="w-4.5 h-4.5 text-primary-600" />
                  导出稽核结果
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  {exportType === "violations" ? "导出违规清单，用于线下整改闭环" : "导出全量明细，用于存档留痕"}
                </p>
              </div>
              <button
                onClick={() => setShowExportModal(false)}
                className="p-1.5 rounded-lg hover:bg-white/60 transition-colors"
              >
                <X className="w-4.5 h-4.5 text-slate-500" />
              </button>
            </div>

            <div className="p-6 space-y-5">
              <div className="flex gap-2">
                <button
                  onClick={() => setExportType("violations")}
                  className={cn(
                    "flex-1 p-3 rounded-xl border-2 text-left transition-all",
                    exportType === "violations"
                      ? "border-primary-500 bg-primary-50"
                      : "border-slate-200 hover:border-slate-300"
                  )}
                >
                  <div className="flex items-center gap-2 mb-1">
                    <AlertTriangle
                      className={cn(
                        "w-4 h-4",
                        exportType === "violations" ? "text-violation-600" : "text-slate-400"
                      )}
                    />
                    <span
                      className={cn(
                        "text-sm font-semibold",
                        exportType === "violations" ? "text-slate-800" : "text-slate-500"
                      )}
                    >
                      违规清单
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500">仅违规 + 已备案数据</p>
                </button>

                <button
                  onClick={() => setExportType("full")}
                  className={cn(
                    "flex-1 p-3 rounded-xl border-2 text-left transition-all",
                    exportType === "full"
                      ? "border-primary-500 bg-primary-50"
                      : "border-slate-200 hover:border-slate-300"
                  )}
                >
                  <div className="flex items-center gap-2 mb-1">
                    <FileSpreadsheet
                      className={cn(
                        "w-4 h-4",
                        exportType === "full" ? "text-primary-600" : "text-slate-400"
                      )}
                    />
                    <span
                      className={cn(
                        "text-sm font-semibold",
                        exportType === "full" ? "text-slate-800" : "text-slate-500"
                      )}
                    >
                      全量明细
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500">含全部状态数据</p>
                </button>
              </div>

              <div className="space-y-3">
                <p className="text-xs font-semibold text-slate-700">包含内容</p>

                {exportType === "violations" ? (
                  <label className="flex items-center gap-3 p-3 rounded-xl bg-slate-50 border border-slate-200 cursor-pointer hover:bg-slate-100 transition-colors">
                    <input
                      type="checkbox"
                      checked={exportIncludeFiled}
                      onChange={(e) => setExportIncludeFiled(e.target.checked)}
                      className="w-4 h-4 rounded text-primary-600 focus:ring-primary-500"
                    />
                    <div className="flex-1">
                      <div className="text-sm font-medium text-slate-800">包含已备案</div>
                      <div className="text-[11px] text-slate-500 mt-0.5">同时导出已登记促销备案的记录</div>
                    </div>
                    <div className="w-4 h-4 rounded bg-filed-100 border-2 border-filed-300" />
                  </label>
                ) : (
                  <>
                    <label className="flex items-center gap-3 p-3 rounded-xl bg-slate-50 border border-slate-200 cursor-pointer hover:bg-slate-100 transition-colors">
                      <input
                        type="checkbox"
                        checked={exportIncludeCompliant}
                        onChange={(e) => setExportIncludeCompliant(e.target.checked)}
                        className="w-4 h-4 rounded text-primary-600 focus:ring-primary-500"
                      />
                      <div className="flex-1">
                        <div className="text-sm font-medium text-slate-800">包含合规</div>
                        <div className="text-[11px] text-slate-500 mt-0.5">导出价格在浮动范围内的合规记录</div>
                      </div>
                      <div className="w-4 h-4 rounded bg-white border-2 border-slate-200" />
                    </label>
                    <label className="flex items-center gap-3 p-3 rounded-xl bg-slate-50 border border-slate-200 cursor-pointer hover:bg-slate-100 transition-colors">
                      <input
                        type="checkbox"
                        checked={exportIncludeMissing}
                        onChange={(e) => setExportIncludeMissing(e.target.checked)}
                        className="w-4 h-4 rounded text-primary-600 focus:ring-primary-500"
                      />
                      <div className="flex-1">
                        <div className="text-sm font-medium text-slate-800">包含未上报</div>
                        <div className="text-[11px] text-slate-500 mt-0.5">导出门店未上报价格的记录</div>
                      </div>
                      <div className="w-4 h-4 rounded bg-slate-50 border-2 border-slate-200" />
                    </label>
                  </>
                )}
              </div>

              <div className="space-y-3">
                <p className="text-xs font-semibold text-slate-700">数据范围</p>
                <label className="flex items-center gap-3 p-3 rounded-xl bg-slate-50 border border-slate-200 cursor-pointer hover:bg-slate-100 transition-colors">
                  <input
                    type="checkbox"
                    checked={exportApplyFilter}
                    onChange={(e) => setExportApplyFilter(e.target.checked)}
                    className="w-4 h-4 rounded text-primary-600 focus:ring-primary-500"
                  />
                  <div className="flex-1">
                    <div className="text-sm font-medium text-slate-800">应用当前区域筛选</div>
                    <div className="text-[11px] text-slate-500 mt-0.5">
                      {regionFilter.province === "全部" &&
                      regionFilter.city === "全部" &&
                      regionFilter.brand === "全部"
                        ? "当前未设置筛选条件，将导出全部数据"
                        : `仅导出：${[
                            regionFilter.province !== "全部" ? regionFilter.province : "",
                            regionFilter.city !== "全部" ? regionFilter.city : "",
                            regionFilter.brand !== "全部" ? regionFilter.brand : "",
                          ]
                            .filter(Boolean)
                            .join(" / ")}`}
                    </div>
                  </div>
                  <Filter className="w-4 h-4 text-primary-500" />
                </label>
              </div>

              <div className="p-4 rounded-xl bg-gradient-to-r from-primary-50 to-primary-100/50 border border-primary-200">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-slate-700">预计导出</span>
                  <span className="text-xl font-bold text-primary-700 tabular-nums">
                    {previewCount} <span className="text-sm font-normal text-slate-600">条记录</span>
                  </span>
                </div>
              </div>
            </div>

            <div className="px-6 py-4 border-t border-slate-100 bg-slate-50/50 flex gap-3">
              <button
                onClick={() => setShowExportModal(false)}
                className="flex-1 px-4 py-2.5 rounded-xl text-sm font-medium text-slate-600 bg-white border border-slate-200 hover:bg-slate-50 transition-colors"
              >
                取消
              </button>
              <button
                onClick={handleExport}
                disabled={previewCount === 0}
                className={cn(
                  "flex-1 px-4 py-2.5 rounded-xl text-sm font-semibold text-white transition-all",
                  previewCount === 0
                    ? "bg-slate-300 cursor-not-allowed"
                    : "bg-gradient-to-r from-primary-500 to-primary-600 hover:from-primary-600 hover:to-primary-700 shadow-md shadow-primary-500/25 hover:shadow-lg"
                )}
              >
                确认导出
              </button>
            </div>
          </div>
        </div>
      )}

      <FilingModal cell={selectedCell} onClose={() => setSelectedCell(null)} />
    </>
  );
}

function LegendDot({ colorClass, label }: { colorClass: string; label: string }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-slate-600">
      <span className={cn("w-3 h-3 rounded border-2", colorClass)} />
      <span>{label}</span>
    </span>
  );
}
