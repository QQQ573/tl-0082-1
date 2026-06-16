import { useState, useEffect } from "react";
import { X, ShieldAlert, FileCheck, AlertTriangle } from "lucide-react";
import { useAuditStore } from "@/store/useAuditStore";
import type { AuditCell } from "@/types";
import { cn } from "@/lib/utils";

interface FilingModalProps {
  cell: AuditCell | null;
  onClose: () => void;
}

export function FilingModal({ cell, onClose }: FilingModalProps) {
  const { saveFiling, removeFiling } = useAuditStore();
  const [input, setInput] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (cell) {
      setInput(cell.filingNo || "");
      setError("");
    }
  }, [cell]);

  if (!cell) return null;

  const isFiled = cell.status === "filed";
  const isViolation = cell.status === "violation";

  const handleSave = () => {
    const trimmed = input.trim();
    if (!trimmed) {
      setError("请输入促销备案号");
      return;
    }
    if (trimmed.length < 2) {
      setError("备案号至少 2 位字符");
      return;
    }
    saveFiling(cell.storeName, cell.brand, cell.sku, trimmed);
    onClose();
  };

  const handleRemove = () => {
    removeFiling(cell.storeName, cell.brand, cell.sku);
    onClose();
  };

  const handleKey = (e: React.KeyboardEvent) => {
    if (e.key === "Escape") onClose();
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSave();
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 animate-fade-in"
      onClick={onClose}
    >
      <div className="absolute inset-0 bg-slate-900/50 backdrop-blur-sm" />

      <div
        onClick={(e) => e.stopPropagation()}
        className="relative bg-white rounded-2xl shadow-2xl w-full max-w-md animate-scale-in overflow-hidden"
        onKeyDown={handleKey}
      >
        <div
          className={cn(
            "px-6 py-4 flex items-center justify-between",
            isFiled
              ? "bg-gradient-to-r from-filed-500 to-filed-600"
              : "bg-gradient-to-r from-violation-500 to-violation-600"
          )}
        >
          <div className="flex items-center gap-3 text-white">
            {isFiled ? (
              <FileCheck className="w-5 h-5" />
            ) : (
              <ShieldAlert className="w-5 h-5" />
            )}
            <div>
              <h3 className="font-bold">
                {isFiled ? "修改促销备案" : "促销备案登记"}
              </h3>
              <p className="text-xs opacity-90">
                {isFiled
                  ? "更新备案信息，继续保持已备案状态"
                  : "登记备案后由违规（红）降级为已备案（黄）"}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-white/80 hover:text-white hover:bg-white/15 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          <div className="grid grid-cols-2 gap-3 text-sm">
            <InfoItem label="门店" value={cell.storeName} />
            <InfoItem label="品牌" value={cell.brand} />
            <InfoItem label="SKU" value={cell.sku} />
            <InfoItem
              label="价格偏差"
              value={
                <span
                  className={cn(
                    "tabular-nums font-semibold",
                    (cell.deviation ?? 0) > 0 ? "text-violation-600" : "text-primary-600"
                  )}
                >
                  {cell.deviation !== null
                    ? `${cell.deviation > 0 ? "+" : ""}${cell.deviation.toFixed(1)}%`
                    : "-"}
                </span>
              }
            />
            <InfoItem
              label="指导价"
              value={<span className="tabular-nums">¥{cell.guidePrice.toFixed(2)}</span>}
            />
            <InfoItem
              label="实际售价"
              value={<span className="tabular-nums font-semibold text-slate-800">¥{cell.actualPrice?.toFixed(2)}</span>}
            />
          </div>

          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-100">
            {isViolation ? (
              <div className="flex items-start gap-2.5 text-violation-600">
                <AlertTriangle className="w-4 h-4 mt-0.5 flex-shrink-0" />
                <p className="text-xs leading-relaxed">
                  当前价格超出 ±{useAuditStore.getState().floatPercentage}%
                  浮动范围。如属经审批的促销活动，请填写备案号后降级处理。
                </p>
              </div>
            ) : (
              <div className="flex items-start gap-2.5 text-filed-600">
                <FileCheck className="w-4 h-4 mt-0.5 flex-shrink-0" />
                <p className="text-xs leading-relaxed">
                  当前状态为 <span className="font-semibold">已备案促销</span>
                  ，备案号：<span className="font-mono font-semibold">{cell.filingNo}</span>
                </p>
              </div>
            )}
          </div>

          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1.5">
              促销备案号
            </label>
            <input
              type="text"
              autoFocus
              value={input}
              onChange={(e) => {
                setInput(e.target.value);
                if (error) setError("");
              }}
              placeholder="如：PROMO-2025-0615-001"
              className={cn(
                "w-full px-4 py-3 rounded-xl border-2 text-sm font-mono transition-colors",
                "focus:outline-none bg-slate-50",
                error
                  ? "border-violation-400 focus:ring-2 focus:ring-violation-300"
                  : "border-slate-200 focus:border-primary-400 focus:ring-2 focus:ring-primary-200"
              )}
            />
            {error && (
              <p className="mt-1.5 text-xs text-violation-600 flex items-center gap-1">
                <AlertTriangle className="w-3 h-3" />
                {error}
              </p>
            )}
          </div>
        </div>

        <div className="px-6 py-4 bg-slate-50 border-t border-slate-100 flex items-center gap-3 justify-end">
          {isFiled && (
            <button
              onClick={handleRemove}
              className="px-4 py-2 rounded-lg text-sm font-medium text-violation-600 bg-violation-50 hover:bg-violation-100 transition-colors"
            >
              取消备案
            </button>
          )}
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-lg text-sm font-medium text-slate-600 bg-white border border-slate-200 hover:bg-slate-50 transition-colors"
          >
            取消
          </button>
          <button
            onClick={handleSave}
            className="px-5 py-2 rounded-lg text-sm font-semibold text-white bg-gradient-to-r from-primary-600 to-primary-700 hover:from-primary-500 hover:to-primary-600 shadow-md hover:shadow-lg transition-all"
          >
            {isFiled ? "更新备案" : "确认备案"}
          </button>
        </div>
      </div>
    </div>
  );
}

function InfoItem({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div>
      <p className="text-xs text-slate-500 mb-0.5">{label}</p>
      <div className="text-sm font-medium text-slate-800 truncate">{value}</div>
    </div>
  );
}
