import { useMemo } from "react";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
  Filler,
} from "chart.js";
import { Bar } from "react-chartjs-2";
import {
  MapPin,
  Building2,
  AlertTriangle,
  FileCheck,
  TrendingUp,
  Trophy,
  ChevronRight,
  Sparkles,
  Store,
  Award,
  BarChart3,
  Info,
} from "lucide-react";
import { useAuditStore } from "@/store/useAuditStore";
import type { ProvinceStats, CityStats } from "@/types";
import { cn } from "@/lib/utils";

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
  Filler
);

interface RegionalInsightProps {
  onDrillDown: () => void;
}

function ProvinceCard({
  stat,
  isSelected,
  onClick,
  delay = 0,
}: {
  stat: ProvinceStats;
  isSelected: boolean;
  onClick: () => void;
  delay?: number;
}) {
  return (
    <div
      onClick={onClick}
      className={cn(
        "relative overflow-hidden rounded-2xl p-5 cursor-pointer transition-all duration-300 animate-fade-in",
        isSelected
          ? "ring-2 ring-primary-500 ring-offset-2 shadow-lg -translate-y-1"
          : "shadow-card hover:shadow-card-hover hover:-translate-y-0.5",
        "bg-gradient-to-br from-white to-slate-50 border border-slate-100"
      )}
      style={{ animationDelay: `${delay}ms` }}
    >
      <div className="absolute top-0 right-0 w-24 h-24 rounded-full bg-gradient-to-br from-primary-50 to-transparent -translate-y-8 translate-x-8" />

      <div className="relative z-10">
        <div className="flex items-start justify-between mb-3">
          <div className="flex items-center gap-2">
            <div
              className={cn(
                "w-9 h-9 rounded-xl flex items-center justify-center",
                isSelected
                  ? "bg-gradient-to-br from-primary-500 to-primary-700 text-white"
                  : "bg-primary-50 text-primary-600"
              )}
            >
              <MapPin className="w-4.5 h-4.5" />
            </div>
            <div>
              <h4 className="text-sm font-bold text-slate-800">{stat.province}</h4>
              <p className="text-[10px] text-slate-400">
                {stat.cityCount} 市 · {stat.storeCount} 店
              </p>
            </div>
          </div>
          <ChevronRight
            className={cn(
              "w-4 h-4 transition-colors",
              isSelected ? "text-primary-500" : "text-slate-300"
            )}
          />
        </div>

        <div className="space-y-2.5">
          <div className="flex items-end gap-1.5">
            <span
              className={cn(
                "text-3xl font-bold tabular-nums",
                stat.complianceRate >= 90
                  ? "text-compliant-600"
                  : stat.complianceRate >= 75
                  ? "text-primary-600"
                  : "text-violation-600"
              )}
            >
              {stat.complianceRate.toFixed(1)}
            </span>
            <span
              className={cn(
                "text-sm font-semibold mb-1",
                stat.complianceRate >= 90
                  ? "text-compliant-500"
                  : stat.complianceRate >= 75
                  ? "text-primary-500"
                  : "text-violation-500"
              )}
            >
              %
            </span>
            <span className="ml-1 inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md text-[10px] bg-primary-50 text-primary-600 font-medium mb-1">
              <TrendingUp className="w-2.5 h-2.5" />
              合规率
            </span>
          </div>

          <div className="h-1.5 rounded-full bg-slate-100 overflow-hidden">
            <div
              className={cn(
                "h-full rounded-full progress-fill",
                stat.complianceRate >= 90
                  ? "bg-gradient-to-r from-compliant-400 to-compliant-500"
                  : stat.complianceRate >= 75
                  ? "bg-gradient-to-r from-primary-400 to-primary-500"
                  : "bg-gradient-to-r from-violation-400 to-violation-500"
              )}
              style={{ width: `${stat.complianceRate}%` }}
            />
          </div>

          <div className="grid grid-cols-2 gap-2 pt-1">
            <div className="flex items-center gap-1.5 text-[11px]">
              <div className="w-2 h-2 rounded-sm bg-compliant-500" />
              <span className="text-slate-500">门店</span>
              <span className="font-semibold text-slate-700 tabular-nums ml-auto">
                {stat.storeCount}
              </span>
            </div>
            <div className="flex items-center gap-1.5 text-[11px]">
              {stat.pendingViolations > 0 ? (
                <AlertTriangle className="w-3 h-3 text-violation-500" />
              ) : (
                <Sparkles className="w-3 h-3 text-compliant-500" />
              )}
              <span className="text-slate-500">
                {stat.pendingViolations > 0 ? "待处理" : "零违规"}
              </span>
              <span
                className={cn(
                  "font-semibold tabular-nums ml-auto",
                  stat.pendingViolations > 0
                    ? "text-violation-600"
                    : "text-compliant-600"
                )}
              >
                {stat.pendingViolations}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function CityRankingRow({
  stat,
  rank,
  onClick,
}: {
  stat: CityStats;
  rank: number;
  onClick: () => void;
}) {
  const validCount = stat.compliantCount + stat.violationCount + stat.filedCount;
  const barTotal = validCount > 0 ? validCount : 1;
  const compliantW = (stat.compliantCount / barTotal) * 100;
  const filedW = (stat.filedCount / barTotal) * 100;
  const violationW = (stat.violationCount / barTotal) * 100;

  const getRankBadge = (r: number) => {
    if (r === 1) return <Award className="w-5 h-5 text-yellow-500 drop-shadow-sm" />;
    if (r === 2) return <Award className="w-5 h-5 text-slate-400 drop-shadow-sm" />;
    if (r === 3) return <Award className="w-5 h-5 text-amber-600 drop-shadow-sm" />;
    return (
      <span className="w-5 text-center text-sm font-bold text-slate-400 tabular-nums">
        {r}
      </span>
    );
  };

  return (
    <div
      onClick={onClick}
      className={cn(
        "flex items-center gap-4 px-5 py-4 border-b border-slate-100 last:border-b-0 cursor-pointer transition-all",
        "hover:bg-gradient-to-r from-primary-50/60 to-transparent group",
        rank <= 3 && "bg-gradient-to-r from-primary-50/40 to-transparent"
      )}
    >
      <div className="w-10 flex justify-center">{getRankBadge(rank)}</div>

      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 mb-2">
          <Building2 className="w-3.5 h-3.5 text-primary-500" />
          <p className="text-sm font-semibold text-slate-800 truncate">
            {stat.city}
          </p>
          <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md text-[10px] font-medium bg-slate-100 text-slate-500 tabular-nums">
            <Store className="w-2.5 h-2.5" />
            {stat.storeCount}店
          </span>
          {stat.pendingViolations > 0 && (
            <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md text-[10px] font-medium bg-violation-50 text-violation-600 tabular-nums">
              <AlertTriangle className="w-2.5 h-2.5" />
              {stat.pendingViolations}违规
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
              <FileCheck className="w-2.5 h-2.5" />
              {stat.filedCount}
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
        <p className="text-[10px] text-slate-400 flex items-center gap-0.5 group-hover:text-primary-500 transition-colors">
          点击下钻
          <ChevronRight className="w-2.5 h-2.5" />
        </p>
      </div>
    </div>
  );
}

export function RegionalInsight({ onDrillDown }: RegionalInsightProps) {
  const {
    auditReady,
    selectedProvince,
    setSelectedProvince,
    navigateToCity,
    getProvinceStats,
    getCityStats,
  } = useAuditStore();

  const provinceStats = useMemo(
    () => (auditReady ? getProvinceStats() : []),
    [auditReady, getProvinceStats]
  );

  const cityStats = useMemo(
    () => (auditReady && selectedProvince ? getCityStats(selectedProvince) : []),
    [auditReady, selectedProvince, getCityStats]
  );

  const topCitiesForChart = useMemo(
    () =>
      auditReady
        ? provinceStats.flatMap((p) => getCityStats(p.province)).sort((a, b) => b.complianceRate - a.complianceRate).slice(0, 12)
        : [],
    [auditReady, provinceStats, getCityStats]
  );

  const handleCityClick = (province: string, city: string) => {
    navigateToCity(province, city);
    onDrillDown();
  };

  if (!auditReady || provinceStats.length === 0) {
    return (
      <div className="bg-white rounded-2xl shadow-card border border-slate-100 p-12 flex flex-col items-center justify-center text-center min-h-[400px] animate-fade-in">
        <div className="w-16 h-16 rounded-2xl bg-primary-50 flex items-center justify-center mb-4">
          <MapPin className="w-8 h-8 text-primary-500" />
        </div>
        <h3 className="text-lg font-bold text-slate-800 mb-2">暂无区域洞察数据</h3>
        <p className="text-sm text-slate-500 max-w-md">
          请先导入数据并开始稽核，系统将自动按省份/城市聚合统计，生成区域洞察分析。
        </p>
      </div>
    );
  }

  const chartFont = {
    family: "'Noto Sans SC', sans-serif",
    size: 11,
  };

  const horizontalBarData = {
    labels: topCitiesForChart.map(
      (c) => `${c.city}（${c.province.slice(0, 1)}）`
    ),
    datasets: [
      {
        label: "合规率 %",
        data: topCitiesForChart.map((c) => c.complianceRate),
        backgroundColor: topCitiesForChart.map((c) =>
          c.complianceRate >= 90
            ? "rgba(16, 185, 129, 0.85)"
            : c.complianceRate >= 75
            ? "rgba(58, 104, 163, 0.85)"
            : "rgba(239, 68, 68, 0.85)"
        ),
        borderRadius: 6,
        borderSkipped: false,
        barThickness: 18,
      },
    ],
  };

  const horizontalBarOptions = {
    indexAxis: "y" as const,
    responsive: true,
    maintainAspectRatio: false,
    layout: {
      padding: { right: 40 },
    },
    plugins: {
      legend: { display: false },
      tooltip: {
        backgroundColor: "rgba(30, 58, 95, 0.95)",
        padding: 10,
        titleFont: { ...chartFont, weight: "bold" as const, size: 12 },
        bodyFont: chartFont,
        cornerRadius: 8,
        callbacks: {
          label: (ctx: any) => {
            const idx = ctx.dataIndex;
            const c = topCitiesForChart[idx];
            return [
              `  合规率: ${c.complianceRate.toFixed(1)}%`,
              `  门店数: ${c.storeCount} 家`,
              `  待处理违规: ${c.pendingViolations} 项`,
            ];
          },
        },
      },
    },
    scales: {
      x: {
        beginAtZero: true,
        max: 100,
        grid: { color: "rgba(148, 163, 184, 0.15)", drawBorder: false },
        ticks: {
          ...chartFont,
          callback: (value: any) => `${value}%`,
        },
        border: { display: false },
      },
      y: {
        grid: { display: false },
        ticks: {
          ...chartFont,
          font: { ...chartFont, weight: 500 },
        },
        border: { display: false },
      },
    },
    onClick: (_event: any, elements: any[]) => {
      if (elements.length > 0) {
        const idx = elements[0].index;
        const c = topCitiesForChart[idx];
        if (c) handleCityClick(c.province, c.city);
      }
    },
  };

  return (
    <div className="space-y-5 animate-fade-in">
      <div>
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-base font-bold text-slate-800 flex items-center gap-2">
              <MapPin className="w-4 h-4 text-primary-600" />
              省份概览
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              按省份聚结合规率、门店数、待处理违规，点击选中查看下属城市排行
            </p>
          </div>
          <div className="flex items-center gap-1.5 text-[11px] text-slate-500">
            <Info className="w-3 h-3 text-primary-500" />
            当前选中：
            <span className="font-semibold text-primary-600">{selectedProvince || "-"}</span>
          </div>
        </div>
        <div
          className={cn(
            "grid gap-4",
            provinceStats.length === 1
              ? "grid-cols-1"
              : provinceStats.length === 2
              ? "grid-cols-1 md:grid-cols-2"
              : "grid-cols-1 md:grid-cols-2 lg:grid-cols-3"
          )}
        >
          {provinceStats.map((p, i) => (
            <ProvinceCard
              key={p.province}
              stat={p}
              isSelected={p.province === selectedProvince}
              onClick={() => setSelectedProvince(p.province)}
              delay={i * 80}
            />
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-5">
        <div className="lg:col-span-3 bg-white rounded-2xl shadow-card border border-slate-100 overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
            <div>
              <h3 className="text-base font-bold text-slate-800 flex items-center gap-2">
                <Trophy className="w-4 h-4 text-yellow-500" />
                {selectedProvince} · 城市合规率排行
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                共 {cityStats.length} 个城市，按合规率降序排列，点击行可下钻到门店明细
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
            {cityStats.map((c, i) => (
              <CityRankingRow
                key={c.city}
                stat={c}
                rank={i + 1}
                onClick={() => handleCityClick(c.province, c.city)}
              />
            ))}
          </div>
        </div>

        <div className="lg:col-span-2 bg-white rounded-2xl shadow-card border border-slate-100 overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100">
            <h3 className="text-base font-bold text-slate-800 flex items-center gap-2">
              <BarChart3 className="w-4 h-4 text-primary-600" />
              全省城市合规率 TOP12
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              横向条形图展示，点击条形可下钻对应城市
            </p>
          </div>
          <div className="p-5 h-[520px]">
            {topCitiesForChart.length > 0 ? (
              <Bar data={horizontalBarData} options={horizontalBarOptions} />
            ) : (
              <div className="h-full flex flex-col items-center justify-center text-center text-slate-400">
                <Sparkles className="w-10 h-10 mb-2 text-compliant-400" />
                <p className="text-sm">全部城市合规！</p>
                <p className="text-xs mt-0.5">无任何违规或备案记录</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
