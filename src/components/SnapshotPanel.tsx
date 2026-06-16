import { useState } from "react";
import {
  Camera,
  Trash2,
  Pencil,
  Check,
  X,
  History,
  GitCompareArrows,
  Play,
  StopCircle,
  Clock,
  Store,
  FileWarning,
} from "lucide-react";
import { useAuditStore } from "@/store/useAuditStore";
import { cn } from "@/lib/utils";
import type { AuditSnapshot } from "@/types";

export function SnapshotPanel() {
  const {
    snapshots,
    auditReady,
    compareSnapshotA,
    compareSnapshotB,
    replaySnapshot,
    createSnapshot,
    removeSnapshotById,
    renameSnapshotById,
    setCompareSnapshots,
    loadSnapshotReplay,
    clearSnapshotReplay,
  } = useAuditStore();

  const [newLabel, setNewLabel] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editValue, setEditValue] = useState("");

  const handleCreate = () => {
    if (!auditReady) return;
    const snap = createSnapshot(newLabel.trim() || undefined);
    if (snap) setNewLabel("");
  };

  const startEdit = (snap: AuditSnapshot) => {
    setEditingId(snap.id);
    setEditValue(snap.label);
  };

  const saveEdit = () => {
    if (editingId && editValue.trim()) {
      renameSnapshotById(editingId, editValue.trim());
    }
    setEditingId(null);
    setEditValue("");
  };

  const cancelEdit = () => {
    setEditingId(null);
    setEditValue("");
  };

  const toggleCompareA = (id: string) => {
    if (compareSnapshotA === id) setCompareSnapshots(null, compareSnapshotB);
    else if (compareSnapshotB === id) setCompareSnapshots(id, null);
    else setCompareSnapshots(id, compareSnapshotB);
  };

  const toggleCompareB = (id: string) => {
    if (compareSnapshotB === id) setCompareSnapshots(compareSnapshotA, null);
    else if (compareSnapshotA === id) setCompareSnapshots(null, id);
    else setCompareSnapshots(compareSnapshotA, id);
  };

  const clearCompare = () => setCompareSnapshots(null, null);

  const toggleReplay = (snap: AuditSnapshot) => {
    if (replaySnapshot?.id === snap.id) clearSnapshotReplay();
    else loadSnapshotReplay(snap.id);
  };

  return (
    <div className="bg-white rounded-2xl shadow-card border border-slate-100 overflow-hidden">
      <div className="px-6 py-4 border-b border-slate-100 bg-gradient-to-r from-amber-50/50 to-orange-50/50">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-amber-500 to-orange-600 flex items-center justify-center shadow-lg shadow-amber-500/20">
              <History className="w-4.5 h-4.5 text-white" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-800">稽核快照</h3>
              <p className="text-xs text-slate-500 mt-0.5">保存稽核进度 · 对比差异 · 回放历史</p>
            </div>
          </div>
          {(compareSnapshotA || compareSnapshotB) && (
            <button
              onClick={clearCompare}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-slate-100 text-slate-600 hover:bg-slate-200 transition-colors"
            >
              <X className="w-3.5 h-3.5" />
              清除对比
            </button>
          )}
        </div>
      </div>

      <div className="p-6 space-y-4">
        {auditReady && (
          <div className="flex gap-2">
            <input
              type="text"
              value={newLabel}
              onChange={(e) => setNewLabel(e.target.value)}
              placeholder="快照备注（可选，如「周三下午已处理32条」）"
              className="flex-1 px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50/50 text-sm placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-primary-500/30 focus:border-primary-500 focus:bg-white transition-all"
            />
            <button
              onClick={handleCreate}
              className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-sm font-semibold text-white bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-600 hover:to-orange-700 shadow-md shadow-amber-500/25 hover:shadow-lg transition-all"
            >
              <Camera className="w-4 h-4" />
              保存快照
            </button>
          </div>
        )}

        <div className="space-y-2">
          {snapshots.length === 0 ? (
            <div className="text-center py-8 rounded-xl border-2 border-dashed border-slate-200">
              <Clock className="w-10 h-10 text-slate-300 mx-auto mb-2.5" />
              <p className="text-sm text-slate-500 font-medium">暂无快照记录</p>
              <p className="text-xs text-slate-400 mt-1">完成 CSV 导入和稽核后，可保存当前进度</p>
            </div>
          ) : (
            <div className="space-y-2 max-h-[340px] overflow-y-auto pr-1">
              {snapshots.map((snap) => {
                const isCompareA = compareSnapshotA === snap.id;
                const isCompareB = compareSnapshotB === snap.id;
                const isReplaying = replaySnapshot?.id === snap.id;

                return (
                  <div
                    key={snap.id}
                    className={cn(
                      "group relative rounded-xl border transition-all overflow-hidden",
                      isReplaying
                        ? "border-primary-400 bg-primary-50/60 ring-2 ring-primary-500/20"
                        : isCompareA || isCompareB
                        ? "border-primary-300 bg-primary-50/30"
                        : "border-slate-200 hover:border-slate-300 hover:shadow-sm"
                    )}
                  >
                    {(isCompareA || isCompareB) && (
                      <div
                        className={cn(
                          "absolute left-0 top-0 bottom-0 w-1",
                          isCompareA ? "bg-primary-500" : "bg-primary-400"
                        )}
                      />
                    )}

                    <div className="p-4 pl-5">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex-1 min-w-0">
                          {editingId === snap.id ? (
                            <div className="flex items-center gap-1.5">
                              <input
                                type="text"
                                value={editValue}
                                onChange={(e) => setEditValue(e.target.value)}
                                className="flex-1 px-2.5 py-1 rounded-lg border border-slate-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-primary-500/30 focus:border-primary-500"
                                autoFocus
                              />
                              <button
                                onClick={saveEdit}
                                className="p-1.5 rounded-lg bg-compliant-500 text-white hover:bg-compliant-600 transition-colors"
                              >
                                <Check className="w-3.5 h-3.5" />
                              </button>
                              <button
                                onClick={cancelEdit}
                                className="p-1.5 rounded-lg bg-slate-200 text-slate-600 hover:bg-slate-300 transition-colors"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          ) : (
                            <div className="flex items-center gap-2">
                              <h4 className="text-sm font-semibold text-slate-800 truncate">
                                {snap.label}
                              </h4>
                              {isReplaying && (
                                <span className="flex-shrink-0 inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-primary-500 text-white">
                                  <Play className="w-2.5 h-2.5 fill-current" />
                                  回放中
                                </span>
                              )}
                              {isCompareA && (
                                <span className="flex-shrink-0 px-2 py-0.5 rounded-full text-[10px] font-bold bg-primary-500 text-white">
                                  对比 A
                                </span>
                              )}
                              {isCompareB && (
                                <span className="flex-shrink-0 px-2 py-0.5 rounded-full text-[10px] font-bold bg-primary-400 text-white">
                                  对比 B
                                </span>
                              )}
                            </div>
                          )}

                          <p className="text-[11px] text-slate-400 mt-1 font-mono">
                            {new Date(snap.timestamp).toLocaleString("zh-CN")}
                          </p>

                          <div className="flex items-center gap-4 mt-2.5">
                            <span className="inline-flex items-center gap-1 text-[11px] text-slate-500">
                              <Store className="w-3 h-3" />
                              {snap.overallStats.totalStores} 门店
                            </span>
                            <span className="inline-flex items-center gap-1 text-[11px] text-slate-500">
                              <FileWarning className="w-3 h-3" />
                              {snap.overallStats.pendingViolations} 违规
                            </span>
                            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-compliant-600">
                              合规率 {snap.overallStats.overallComplianceRate.toFixed(1)}%
                            </span>
                          </div>
                        </div>

                        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                          {auditReady && (
                            <>
                              <button
                                onClick={() => toggleReplay(snap)}
                                className={cn(
                                  "p-2 rounded-lg transition-colors",
                                  isReplaying
                                    ? "bg-primary-100 text-primary-600"
                                    : "text-slate-400 hover:bg-primary-50 hover:text-primary-600"
                                )}
                                title={isReplaying ? "退出回放" : "回放此快照"}
                              >
                                {isReplaying ? (
                                  <StopCircle className="w-4 h-4" />
                                ) : (
                                  <Play className="w-4 h-4" />
                                )}
                              </button>

                              <button
                                onClick={() => toggleCompareA(snap.id)}
                                className={cn(
                                  "p-2 rounded-lg transition-colors",
                                  isCompareA
                                    ? "bg-primary-100 text-primary-600"
                                    : "text-slate-400 hover:bg-slate-100 hover:text-slate-600"
                                )}
                                title="设为对比 A"
                              >
                                <GitCompareArrows className="w-4 h-4" />
                              </button>

                              <button
                                onClick={() => toggleCompareB(snap.id)}
                                className={cn(
                                  "p-2 rounded-lg transition-colors",
                                  isCompareB
                                    ? "bg-primary-100 text-primary-600"
                                    : "text-slate-400 hover:bg-slate-100 hover:text-slate-600"
                                )}
                                title="设为对比 B"
                              >
                                <GitCompareArrows className="w-4 h-4" />
                              </button>

                              <button
                                onClick={() => startEdit(snap)}
                                className="p-2 rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-colors"
                                title="重命名"
                              >
                                <Pencil className="w-4 h-4" />
                              </button>

                              <button
                                onClick={() => removeSnapshotById(snap.id)}
                                className="p-2 rounded-lg text-slate-400 hover:bg-violation-50 hover:text-violation-600 transition-colors"
                                title="删除"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {compareSnapshotA && compareSnapshotB && (
          <div className="p-3 rounded-xl bg-gradient-to-r from-primary-50 to-primary-100/50 border border-primary-200">
            <p className="text-xs font-semibold text-primary-700 text-center">
              ✨ 已选择 A、B 两个快照进行对比，对比面板将在页面底部显示
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
