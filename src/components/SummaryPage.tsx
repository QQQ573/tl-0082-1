import { useMemo } from "react";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  ArcElement,
  Title,
  Tooltip,
  Legend,
  Filler,
} from "chart.js";
import { Bar, Pie } from "react-chartjs-2";
import {
  Trophy,
  AlertTriangle,
  FileCheck,
  CheckCircle2,
  Clock,
  Store,
  TrendingUp,
  Tag,
  Award,
  Medal,
  Info,
} from "lucide-react";
import { useAuditStore } from "@/store/useAuditStore";
import type { StoreStats } from "@/types";
import { cn } from "@/lib/utils";

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  ArcElement,
  Title,
  Tooltip,
  Legend,
  Filler
);

interface StatCardProps {
  icon: React.ReactNode;
  label: string;
  value: React.ReactNode;
  sublabel?: string;
  gradient: string;
  delay?: number;
}

function StatCard({ icon, label, value, sublabel, gradient, delay = 0 }: StatCardProps) {
  return (
    <div
      className="relative overflow-hidden rounded-2xl p-5 text-white shadow-card animate-fade-in"
      style={{
        background: gradient,
        animationDelay: `${delay}ms`,
      }}
    >
      <div className="absolute -right-6 -top-6 w-28 h-28 rounded-full bg-white/10" />
      <div className="absolute -right-2 -bottom-10 w-24 h-24 rounded-full bg-white/5" />
      <div className="relative z-10 flex items-start justify-between gap-3">
        <div className="flex-1">
          <p className="text-xs font-medium text-white/80">{label}</p>
          <div className="mt-1.5 animate-count-up" style={{ animationDelay: `${delay + 100}ms` }}>
            {value}
          </div>
          {sublabel && (
            <p className="mt-1 text-[11px] text-white/70 flex items-center gap-1">
              <Info className="w-3 h-3" />
              {sublabel}
            </p>
          )}
        </div>
        <div className="w-10 h-10 rounded-xl bg-white/15 backdrop-blur flex items-center justify-center">
          {icon}
        </div>
      </div>
    </div>
  );
}

function getRankBadge(rank: number) {
  if (rank === 1) return <Award className="w-5 h-5 text-yellow-500 drop-shadow-sm" />;
  if (rank === 2) return <Medal className="w-5 h-5 text-slate-400 drop-shadow-sm" />;
  if (rank === 3) return <Medal className="w-5 h-5 text-amber-600 drop-shadow-sm" />;
  return <span className="w-5 text-center text-sm font-bold text-slate-400 tabular-nums">{rank}</span>;
}

function RankingRow({ stat, rank }: { stat: StoreStats; rank: number }) {
  const validCount = stat.totalSkus - stat.missingCount;
  const barTotal = validCount > 0 ? validCount : 1;

  const compliantW = (stat.compliantCount / barTotal) * 100;
  const filedW = (stat.filedCount / barTotal) * 100;
  const violationW = (stat.violationCount / barTotal) * 100;

  return (
    <div
      className={cn(
        "flex items-center gap-4 px-5 py-3.5 border-b border-slate-100 last:border-b-0 transition-all hover:bg-slate-50/70",
        rank <= 3 && "bg-gradient-to-r from-primary-50/60 to-transparent"
      )}
    >
      <div className="w-10 flex justify-center">{getRankBadge(rank)}</div>

      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 mb-1.5">
          <Store className="w-3.5 h-3.5 text-primary-500" />
          <p className="text-sm font-semibold text-slate-800 truncate">{stat.storeName}</p>
          {stat.missingCount > 0 && (
            <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[10px] font-medium bg-slate-100 text-slate-500 tabular-nums">
              <Clock className="w-2.5 h-2.5" />
              {stat.missingCount}未报
            </span>
          )}
        </div>
        <div className="h-2 rounded-full bg-slate-100 overflow-hidden flex">
          <div
            className="h-full bg-gradient-to-r from-compliant-400 to-compliant-500 progress-fill"
            style={{ width: `${compliantW}%` }}
            title={`合规 ${stat.compliantCount}`}
          />
          <div
            className="h-full bg-gradient-to-r from-filed-400 to-filed-500 progress-fill"
            style={{ width: `${filedW}%` }}
            title={`已备案 ${stat.filedCount}`}
          />
          <div
            className="h-full bg-gradient-to-r from-violation-400 to-violation-500 progress-fill"
            style={{ width: `${violationW}%` }}
            title={`违规 ${stat.violationCount}`}
          />
        </div>
        <div className="mt-1.5 flex items-center gap-3 text-[11px] text-slate-500">
          <span className="inline-flex items-center gap-0.5">
            <span className="w-2 h-2 rounded-sm bg-compliant-500" />
            合规 {stat.compliantCount}
          </span>
          {stat.filedCount > 0 && (
            <span className="inline-flex items-center gap-0.5">
              <span className="w-2 h-2 rounded-sm bg-filed-500" />
              备案 {stat.filedCount}
            </span>
          )}
          {stat.violationCount > 0 && (
            <span className="inline-flex items-center gap-0.5 text-violation-600 font-medium">
              <span className="w-2 h-2 rounded-sm bg-violation-500" />
              违规 {stat.violationCount}
            </span>
          )}
        </div>
      </div>

      <div className="flex flex-col items-end gap-0.5 min-w-[90px]">
        <p
          className={cn(
            "text-xl font-bold tabular-nums",
            stat.complianceRate >= 95
              ? "text-compliant-600"
              : stat.complianceRate >= 80
              ? "text-primary-600"
              : stat.violationCount > 0
              ? "text-violation-600"
              : "text-slate-700"
          )}
        >
          {stat.complianceRate.toFixed(1)}%
        </p>
        <p className="text-[10px] text-slate-400 flex items-center gap-0.5">
          <TrendingUp className="w-2.5 h-2.5" />
          合规率（含备案）
        </p>
      </div>
    </div>
  );
}

export function SummaryPage() {
  const { auditReady, getOverallStats, getStoreStats, getSkuStats, floatPercentage } =
    useAuditStore();

  const overall = useMemo(() => (auditReady ? getOverallStats() : null), [auditReady, getOverallStats]);
  const storeRanking = useMemo(() => (auditReady ? getStoreStats() : []), [auditReady, getStoreStats]);
  const skuStats = useMemo(() => (auditReady ? getSkuStats() : []), [auditReady, getSkuStats]);

  if (!auditReady || !overall) {
    return (
      <div className="bg-white rounded-2xl shadow-card border border-slate-100 p-12 flex flex-col items-center justify-center text-center min-h-[400px] animate-fade-in">
        <div className="w-16 h-16 rounded-2xl bg-primary-50 flex items-center justify-center mb-4">
          <Trophy className="w-8 h-8 text-primary-500" />
        </div>
        <h3 className="text-lg font-bold text-slate-800 mb-2">暂无排名数据</h3>
        <p className="text-sm text-slate-500 max-w-md">
          请先导入数据并开始稽核，系统将自动生成各门店合规率排名与统计分析。
        </p>
      </div>
    );
  }

  const chartFont = { family: "'Noto Sans SC', sans-serif", size: 11 };

  const barData = {
    labels: storeRanking.slice(0, 20).map((s) => s.storeName.replace(/^(.{2,6}-)?(.+)$/, "$2")),
    datasets: [
      {
        label: "合规",
        data: storeRanking.slice(0, 20).map((s) => s.compliantCount),
        backgroundColor: "#10B981",
        borderRadius: 4,
        borderSkipped: false,
        stack: "s",
      },
      {
        label: "已备案",
        data: storeRanking.slice(0, 20).map((s) => s.filedCount),
        backgroundColor: "#F59E0B",
        borderRadius: 4,
        borderSkipped: false,
        stack: "s",
      },
      {
        label: "违规",
        data: storeRanking.slice(0, 20).map((s) => s.violationCount),
        backgroundColor: "#EF4444",
        borderRadius: 4,
        borderSkipped: false,
        stack: "s",
      },
    ],
  };

  const barOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: "top" as const,
        align: "end" as const,
        labels: { ...chartFont, boxWidth: 12, padding: 12, usePointStyle: true },
      },
      tooltip: {
        backgroundColor: "rgba(30,58,95,0.95)",
        padding: 10,
        titleFont: { ...chartFont, weight: "bold" as const, size: 12 },
        bodyFont: chartFont,
        cornerRadius: 8,
      },
    },
    scales: {
      x: {
        stacked: true,
        grid: { display: false },
        ticks: { ...chartFont, maxRotation: 45, minRotation: 0, autoSkip: false },
        border: { display: false },
      },
      y: {
        stacked: true,
        beginAtZero: true,
        grid: { color: "rgba(148,163,184,0.15)", drawBorder: false },
        ticks: { ...chartFont, precision: 0 },
        border: { display: false },
      },
    },
  };

  const totalSkuViolation = skuStats.reduce((acc, s) => acc + s.violationCount + s.filedCount, 0);
  const pieData = {
    labels: skuStats.map((s) => `${s.sku}`),
    datasets: [
      {
        data: skuStats.map((s) => s.violationCount + s.filedCount),
        backgroundColor: [
          "rgba(58,104,163,0.85)",
          "rgba(239,68,68,0.85)",
          "rgba(245,158,11,0.85)",
          "rgba(16,185,129,0.85)",
          "rgba(139,92,246,0.85)",
          "rgba(236,72,153,0.85)",
        ],
        borderColor: "#fff",
        borderWidth: 2,
        hoverOffset: 6,
      },
    ],
  };

  const pieOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: "right" as const,
        labels: {
          ...chartFont,
          boxWidth: 12,
          padding: 10,
          usePointStyle: true,
          generateLabels: (chart: any) => {
            const data = chart.data;
            return data.labels.map((label: string, i: number) => {
              const val = data.datasets[0].data[i];
              const pct = totalSkuViolation > 0 ? ((val / totalSkuViolation) * 100).toFixed(0) : 0;
              return {
                text: `${label}  ${val} (${pct}%)`,
                fillStyle: data.datasets[0].backgroundColor[i],
                strokeStyle: "#fff",
                lineWidth: 2,
                index: i,
                pointStyle: "circle",
              };
            });
          },
        },
      },
      tooltip: {
        backgroundColor: "rgba(30,58,95,0.95)",
        padding: 10,
        titleFont: { ...chartFont, weight: "bold" as const, size: 12 },
        bodyFont: chartFont,
        cornerRadius: 8,
        callbacks: {
          label: (ctx: any) => {
            const val = ctx.parsed;
            const pct = totalSkuViolation > 0 ? ((val / totalSkuViolation) * 100).toFixed(1) : 0;
            return `  异常门店数: ${val} 家 (${pct}%)`;
          },
        },
      },
    },
  };

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard
          icon={<Trophy className="w-5 h-5" />}
          label="整体合规率（含备案）"
          value={
            <span className="text-3xl font-bold tabular-nums">
              {overall.overallComplianceRate.toFixed(1)}
              <span className="text-lg font-semibold ml-0.5">%</span>
            </span>
          }
          sublabel={`共 ${overall.totalStores} 家门店 · ±${floatPercentage}% 标准`}
          gradient="linear-gradient(135deg, #3A68A3 0%, #1E3A5F 100%)"
          delay={0}
        />
        <StatCard
          icon={<CheckCircle2 className="w-5 h-5" />}
          label="合规项数"
          value={
            <span className="text-3xl font-bold tabular-nums">
              {overall.compliantCount.toLocaleString()}
            </span>
          }
          sublabel={`占有效上报 ${overall.totalCells - overall.missingCount > 0 ? ((overall.compliantCount / (overall.totalCells - overall.missingCount)) * 100).toFixed(0) : 0}%`}
          gradient="linear-gradient(135deg, #10B981 0%, #059669 100%)"
          delay={60}
        />
        <StatCard
          icon={<FileCheck className="w-5 h-5" />}
          label="已备案促销"
          value={
            <span className="text-3xl font-bold tabular-nums">
              {overall.filedCount.toLocaleString()}
            </span>
          }
          sublabel="已登记备案，不纳入违规统计"
          gradient="linear-gradient(135deg, #F59E0B 0%, #D97706 100%)"
          delay={120}
        />
        <StatCard
          icon={<AlertTriangle className="w-5 h-5" />}
          label="待处理违规"
          value={
            <span className="text-3xl font-bold tabular-nums">
              {overall.pendingViolations.toLocaleString()}
            </span>
          }
          sublabel={
            overall.pendingViolations > 0
              ? "请尽快核实并登记促销备案"
              : "太棒了，暂无未处理违规！"
          }
          gradient="linear-gradient(135deg, #EF4444 0%, #B91C1C 100%)"
          delay={180}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2 bg-white rounded-2xl shadow-card border border-slate-100 overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-slate-800 flex items-center gap-2">
                <Trophy className="w-4 h-4 text-yellow-500" />
                门店合规率排名
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                按"合规率（含已备案）"从高到低排序，共 {storeRanking.length} 家门店
              </p>
            </div>
            <div className="flex items-center gap-1.5 text-[11px]">
              <span className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-compliant-50 text-compliant-700">
                <span className="w-2 h-2 rounded-full bg-compliant-500" /> 合规
              </span>
              <span className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-filed-50 text-filed-700">
                <span className="w-2 h-2 rounded-full bg-filed-500" /> 备案
              </span>
              <span className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-violation-50 text-violation-700">
                <span className="w-2 h-2 rounded-full bg-violation-500" /> 违规
              </span>
            </div>
          </div>

          <div className="max-h-[520px] overflow-y-auto">
            {storeRanking.map((stat, i) => (
              <RankingRow key={stat.storeName} stat={stat} rank={i + 1} />
            ))}
          </div>
        </div>

        <div className="bg-white rounded-2xl shadow-card border border-slate-100 overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100">
            <h3 className="text-base font-bold text-slate-800 flex items-center gap-2">
              <Tag className="w-4 h-4 text-primary-600" />
              SKU 异常分布
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              各 SKU 在所有门店中的异常占比（违规 + 已备案）
            </p>
          </div>
          <div className="p-5 h-[300px]">
            {totalSkuViolation > 0 ? (
              <Pie data={pieData} options={pieOptions} />
            ) : (
              <div className="h-full flex flex-col items-center justify-center text-center text-slate-400">
                <CheckCircle2 className="w-10 h-10 mb-2 text-compliant-400" />
                <p className="text-sm">全部 SKU 合规！</p>
                <p className="text-xs mt-0.5">无任何违规或备案记录</p>
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="bg-white rounded-2xl shadow-card border border-slate-100 overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100">
          <h3 className="text-base font-bold text-slate-800 flex items-center gap-2">
            <Store className="w-4 h-4 text-primary-600" />
            门店合规情况堆叠图
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            前 20 家门店铺的合规/备案/违规 SKU 数量对比（堆积柱）
          </p>
        </div>
        <div className="p-5 h-[340px]">
          <Bar data={barData} options={barOptions} />
        </div>
      </div>
    </div>
  );
}
