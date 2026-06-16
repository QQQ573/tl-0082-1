import { useState } from "react";
import {
  ShieldCheck,
  Table2,
  Trophy,
  Sparkles,
  Github,
  MapPin,
} from "lucide-react";
import { FileUploadPanel } from "@/components/FileUploadPanel";
import { AuditTable } from "@/components/AuditTable";
import { SummaryPage } from "@/components/SummaryPage";
import { RegionalInsight } from "@/components/RegionalInsight";
import { cn } from "@/lib/utils";
import { useAuditStore } from "@/store/useAuditStore";

type TabKey = "audit" | "region" | "summary";

export default function Home() {
  const [activeTab, setActiveTab] = useState<TabKey>("audit");
  const { auditReady, getOverallStats } = useAuditStore();
  const overall = auditReady ? getOverallStats() : null;

  const handleDrillDown = () => {
    setActiveTab("audit");
  };

  const tabs = [
    {
      key: "audit" as const,
      label: "稽核明细",
      icon: <Table2 className="w-4 h-4" />,
      badge: overall?.pendingViolations
        ? { count: overall.pendingViolations, tone: "violation" as const }
        : undefined,
    },
    {
      key: "region" as const,
      label: "区域洞察",
      icon: <MapPin className="w-4 h-4" />,
    },
    {
      key: "summary" as const,
      label: "排名摘要",
      icon: <Trophy className="w-4 h-4" />,
    },
  ];

  return (
    <div className="min-h-screen flex flex-col">
      <header className="sticky top-0 z-40 bg-white/80 backdrop-blur-lg border-b border-slate-200/60">
        <div className="container max-w-7xl mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary-500 to-primary-700 flex items-center justify-center shadow-lg shadow-primary-500/25">
                <ShieldCheck className="w-5.5 h-5.5 text-white" />
              </div>
              <div>
                <h1 className="text-lg font-bold text-slate-800 flex items-center gap-2">
                  价格稽核中心
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-primary-50 text-primary-600 border border-primary-100">
                    <Sparkles className="w-3 h-3" />
                    浏览器端
                  </span>
                </h1>
                <p className="text-xs text-slate-500 mt-0.5">
                  总部指导价 × 门店上报价 · 区域下钻 · 快照对比
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <a
                href="#"
                className="p-2 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
                title="GitHub"
              >
                <Github className="w-4.5 h-4.5" />
              </a>
            </div>
          </div>
        </div>
      </header>

      <main className="flex-1 container max-w-7xl mx-auto px-6 py-6 space-y-6">
        <FileUploadPanel />

        {auditReady && (
          <div className="bg-white rounded-2xl shadow-card border border-slate-100 overflow-hidden">
            <div className="flex items-center gap-1 px-3 py-2 border-b border-slate-100 bg-slate-50/50">
              {tabs.map((tab) => {
                const isActive = activeTab === tab.key;
                return (
                  <button
                    key={tab.key}
                    onClick={() => setActiveTab(tab.key)}
                    className={cn(
                      "relative flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all",
                      isActive
                        ? "bg-white text-primary-700 shadow-sm"
                        : "text-slate-500 hover:text-slate-700 hover:bg-white/50"
                    )}
                  >
                    {tab.icon}
                    {tab.label}
                    {tab.badge && (
                      <span
                        className={cn(
                          "inline-flex items-center justify-center min-w-[18px] h-[18px] px-1.5 rounded-full text-[10px] font-bold tabular-nums",
                          tab.badge.tone === "violation"
                            ? "bg-violation-100 text-violation-600"
                            : "bg-slate-100 text-slate-600"
                        )}
                      >
                        {tab.badge.count}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        <div className="pb-8">
          {activeTab === "audit" && <AuditTable />}
          {activeTab === "region" && <RegionalInsight onDrillDown={handleDrillDown} />}
          {activeTab === "summary" && <SummaryPage />}
        </div>
      </main>

      <footer className="border-t border-slate-200/60 bg-white/50 backdrop-blur-sm">
        <div className="container max-w-7xl mx-auto px-6 py-4">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <p>© 2025 价格稽核工具 · 所有数据处理均在浏览器本地完成，不上传服务器</p>
            <p className="flex items-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5 text-compliant-500" />
              本地安全处理
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
