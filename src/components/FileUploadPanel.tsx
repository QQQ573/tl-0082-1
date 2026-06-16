import { useState, useRef } from "react";
import { Upload, FileSpreadsheet, X, Check, AlertCircle, FileUp, RefreshCw } from "lucide-react";
import { useAuditStore } from "@/store/useAuditStore";
import {
  parseGuideCSV,
  parseStoreCSV,
  readFileAsText,
  SAMPLE_GUIDE_CSV,
  SAMPLE_STORE_CSV,
} from "@/utils/csvParser";
import { cn } from "@/lib/utils";
import { SnapshotPanel } from "@/components/SnapshotPanel";

type UploadType = "guide" | "store";

interface UploadZoneProps {
  type: UploadType;
  title: string;
  subtitle: string;
  fileName: string | null;
  rowCount: number;
  error: string | null;
  onFile: (file: File) => void;
  onClear: () => void;
  onLoadSample: () => void;
}

function UploadZone({
  type,
  title,
  subtitle,
  fileName,
  rowCount,
  error,
  onFile,
  onClear,
  onLoadSample,
}: UploadZoneProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isDrag, setIsDrag] = useState(false);

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDrag(false);
    const file = e.dataTransfer.files?.[0];
    if (file) onFile(file);
  };

  const hasData = !!fileName && rowCount > 0;

  const accentColor =
    type === "guide"
      ? "border-primary-300 bg-primary-50 text-primary-700"
      : "border-compliant-500 bg-compliant-50 text-compliant-600";
  const dragColor = isDrag ? (type === "guide" ? "border-primary-500 bg-primary-100" : "border-compliant-600 bg-compliant-100") : accentColor;

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-sm font-semibold text-slate-800">{title}</h3>
          <p className="text-xs text-slate-500">{subtitle}</p>
        </div>
        <button
          onClick={onLoadSample}
          className="text-xs text-primary-600 hover:text-primary-800 transition-colors flex items-center gap-1"
        >
          <FileUp className="w-3 h-3" />
          加载示例
        </button>
      </div>

      <div
        onDragOver={(e) => {
          e.preventDefault();
          setIsDrag(true);
        }}
        onDragLeave={() => setIsDrag(false)}
        onDrop={handleDrop}
        onClick={() => inputRef.current?.click()}
        className={cn(
          "relative border-2 border-dashed rounded-xl p-5 cursor-pointer transition-all duration-200 min-h-[120px]",
          "flex flex-col items-center justify-center gap-2",
          hasData ? "bg-white border-slate-200" : dragColor,
          !hasData && "hover:shadow-md hover:-translate-y-0.5"
        )}
      >
        <input
          ref={inputRef}
          type="file"
          accept=".csv,text/csv"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) onFile(f);
            if (inputRef.current) inputRef.current.value = "";
          }}
        />

        {hasData ? (
          <>
            <div className="absolute top-3 right-3 z-10">
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onClear();
                }}
                className="p-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-500 hover:text-slate-700 transition-colors"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="w-10 h-10 rounded-full bg-compliant-100 flex items-center justify-center animate-scale-in">
              <Check className="w-5 h-5 text-compliant-600" />
            </div>
            <div className="text-center">
              <p className="text-sm font-medium text-slate-800 truncate max-w-[200px]">
                {fileName}
              </p>
              <p className="text-xs text-compliant-600 font-medium mt-0.5">
                ✓ 已解析 {rowCount} 条记录
              </p>
            </div>
          </>
        ) : error ? (
          <>
            <div className="w-10 h-10 rounded-full bg-violation-100 flex items-center justify-center">
              <AlertCircle className="w-5 h-5 text-violation-500" />
            </div>
            <div className="text-center">
              <p className="text-sm font-medium text-violation-600">解析失败</p>
              <p className="text-xs text-violation-500 mt-0.5 max-w-[240px]">{error}</p>
            </div>
          </>
        ) : (
          <>
            <div
              className={cn(
                "w-10 h-10 rounded-full flex items-center justify-center",
                type === "guide" ? "bg-primary-100" : "bg-compliant-100"
              )}
            >
              {type === "guide" ? (
                <FileSpreadsheet className={cn("w-5 h-5", "text-primary-600")} />
              ) : (
                <Upload className={cn("w-5 h-5", "text-compliant-600")} />
              )}
            </div>
            <div className="text-center">
              <p className="text-sm font-medium text-slate-700">点击或拖拽上传 CSV</p>
              <p className="text-xs text-slate-400 mt-0.5">仅支持 .csv 格式</p>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

export function FileUploadPanel() {
  const {
    guidePrices,
    storeReports,
    floatPercentage,
    setGuidePrices,
    setStoreReports,
    setFloatPercentage,
    runAudit,
    clearAll,
  } = useAuditStore();

  const [guideFile, setGuideFile] = useState<string | null>(null);
  const [storeFile, setStoreFile] = useState<string | null>(null);
  const [guideError, setGuideError] = useState<string | null>(null);
  const [storeError, setStoreError] = useState<string | null>(null);
  const [isRunning, setIsRunning] = useState(false);

  const canAudit = guidePrices.length > 0 && storeReports.length > 0;

  const handleGuideFile = async (file: File) => {
    setGuideError(null);
    try {
      const text = await readFileAsText(file);
      const data = parseGuideCSV(text);
      setGuidePrices(data);
      setGuideFile(file.name);
    } catch (e) {
      const msg = e instanceof Error ? e.message : "解析失败";
      setGuideError(msg);
      setGuidePrices([]);
      setGuideFile(null);
    }
  };

  const handleStoreFile = async (file: File) => {
    setStoreError(null);
    try {
      const text = await readFileAsText(file);
      const data = parseStoreCSV(text);
      setStoreReports(data);
      setStoreFile(file.name);
    } catch (e) {
      const msg = e instanceof Error ? e.message : "解析失败";
      setStoreError(msg);
      setStoreReports([]);
      setStoreFile(null);
    }
  };

  const handleSampleGuide = () => {
    try {
      const data = parseGuideCSV(SAMPLE_GUIDE_CSV);
      setGuidePrices(data);
      setGuideFile("示例_指导价.csv");
      setGuideError(null);
    } catch {
      /* ignore */
    }
  };

  const handleSampleStore = () => {
    try {
      const data = parseStoreCSV(SAMPLE_STORE_CSV);
      setStoreReports(data);
      setStoreFile("示例_门店上报.csv");
      setStoreError(null);
    } catch {
      /* ignore */
    }
  };

  const handleRunAudit = () => {
    setIsRunning(true);
    setTimeout(() => {
      runAudit();
      setIsRunning(false);
    }, 400);
  };

  const handleClearAll = () => {
    clearAll();
    setGuideFile(null);
    setStoreFile(null);
    setGuideError(null);
    setStoreError(null);
  };

  return (
    <div className="bg-white rounded-2xl shadow-card border border-slate-100 p-6 animate-fade-in">
      <div className="flex items-start justify-between mb-5">
        <div>
          <h2 className="text-lg font-bold text-primary-700 flex items-center gap-2">
            <FileSpreadsheet className="w-5 h-5" />
            数据导入
          </h2>
          <p className="text-sm text-slate-500 mt-1">
            上传总部指导价与门店实际上报 CSV，设置浮动比例后开始稽核
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 mb-5">
        <UploadZone
          type="guide"
          title="总部指导价 CSV"
          subtitle="列：品牌 / SKU / 指导价(元)"
          fileName={guideFile}
          rowCount={guidePrices.length}
          error={guideError}
          onFile={handleGuideFile}
          onClear={() => {
            setGuideFile(null);
            setGuidePrices([]);
            setGuideError(null);
          }}
          onLoadSample={handleSampleGuide}
        />
        <UploadZone
          type="store"
          title="门店实际上报 CSV"
          subtitle="列：门店名称 / 品牌 / SKU / 实际售价(元)"
          fileName={storeFile}
          rowCount={storeReports.length}
          error={storeError}
          onFile={handleStoreFile}
          onClear={() => {
            setStoreFile(null);
            setStoreReports([]);
            setStoreError(null);
          }}
          onLoadSample={handleSampleStore}
        />
      </div>

      <div className="flex flex-wrap items-end gap-5 pt-4 border-t border-slate-100">
        <div className="flex flex-col gap-1.5">
          <label className="text-xs font-semibold text-slate-600">
            价格浮动上限（±%）
          </label>
          <div className="flex items-center gap-2">
            <input
              type="number"
              min="0"
              max="100"
              step="0.5"
              value={floatPercentage}
              onChange={(e) => {
                const v = parseFloat(e.target.value);
                if (!isNaN(v) && v >= 0) setFloatPercentage(Math.min(v, 100));
              }}
              className="w-24 px-3 py-2 rounded-lg border border-slate-200 text-sm font-mono tabular-nums text-slate-800 focus:outline-none focus:ring-2 focus:ring-primary-400 focus:border-transparent bg-slate-50"
            />
            <span className="text-slate-500 text-sm">%</span>
          </div>
          <p className="text-xs text-slate-400">
            默认 ±10%，可根据需要调整
          </p>
        </div>

        <div className="flex-1" />

        <div className="flex items-center gap-3">
          <button
            onClick={handleClearAll}
            disabled={!guidePrices.length && !storeReports.length}
            className="px-4 py-2.5 rounded-lg text-sm font-medium text-slate-600 bg-slate-100 hover:bg-slate-200 disabled:opacity-40 disabled:cursor-not-allowed transition-all flex items-center gap-1.5"
          >
            <X className="w-4 h-4" />
            清空
          </button>
          <button
            onClick={handleRunAudit}
            disabled={!canAudit || isRunning}
            className={cn(
              "px-6 py-2.5 rounded-lg text-sm font-semibold text-white shadow-md transition-all",
              "bg-gradient-to-r from-primary-600 to-primary-700 hover:from-primary-500 hover:to-primary-600",
              "hover:shadow-lg hover:-translate-y-0.5 active:translate-y-0",
              "disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:translate-y-0 disabled:shadow-none",
              "flex items-center gap-2"
            )}
          >
            <RefreshCw className={cn("w-4 h-4", isRunning && "animate-spin")} />
            {isRunning ? "稽核中..." : "开始稽核"}
          </button>
        </div>
      </div>

      <SnapshotPanel />
    </div>
  );
}
