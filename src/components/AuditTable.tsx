import { useMemo, useState } from "react";
import { AlertTriangle, FileCheck, Ban, Info, Building2, Tag } from "lucide-react";
import { useAuditStore } from "@/store/useAuditStore";
import type { AuditCell, CellStatus } from "@/types";
import { cn } from "@/lib/utils";
import { FilingModal } from "./FilingModal";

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
  const { auditReady, auditMatrix, skuList, storeList, floatPercentage } = useAuditStore();
  const [selectedCell, setSelectedCell] = useState<AuditCell | null>(null);
  const [filter, setFilter] = useState<"all" | "violation" | "filed">("all");

  const displaySkuRows = useMemo(() => {
    if (filter === "all") return skuList.map((_, idx) => idx);
    return skuList
      .map((_, skuIdx) => skuIdx)
      .filter((skuIdx) => {
        for (let j = 0; j < storeList.length; j++) {
          const cell = auditMatrix[skuIdx]?.[j];
          if (filter === "violation" && cell?.status === "violation") return true;
          if (filter === "filed" && cell?.status === "filed") return true;
        }
        return false;
      });
  }, [skuList, storeList, auditMatrix, filter]);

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
                × {storeList.length} 门店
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
          </div>
        </div>

        <div className="overflow-auto max-h-[calc(100vh-480px)]">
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
                {storeList.map((store, j) => (
                  <th
                    key={store + j}
                    className="bg-slate-100 border-b border-r border-slate-200 align-top min-w-[120px] w-[120px] last:border-r-0"
                  >
                    <StoreColumnHeader storeName={store} storeIdx={j} />
                  </th>
                ))}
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
                    {storeList.map((_store, storeIdx) => {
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
