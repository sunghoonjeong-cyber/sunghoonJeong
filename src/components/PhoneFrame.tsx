import React from "react";
import { Wifi, BatteryFull, EyeOff, Eye } from "lucide-react";

interface PhoneFrameProps {
  children: React.ReactNode;
  hideCanvasControls: boolean;
  onToggleCanvasControls: () => void;
  statusBarTone?: "light" | "line";
}

export const PhoneFrame: React.FC<PhoneFrameProps> = ({
  children,
  hideCanvasControls,
  onToggleCanvasControls,
  statusBarTone = "light",
}) => {
  const isLine = statusBarTone === "line";

  return (
    <div className="min-h-screen w-full bg-[#EEF2F6] flex flex-col items-center justify-center p-3 sm:p-6 relative select-none">
      {/* Unobtrusive Top-Left Canvas Control Toggle */}
      <div className="fixed top-3 left-3 z-50">
        <button
          type="button"
          onClick={onToggleCanvasControls}
          className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-medium transition-all cursor-pointer border ${
            hideCanvasControls
              ? "bg-white/60 hover:bg-white text-slate-500 border-slate-300/60 opacity-45 hover:opacity-100"
              : "bg-white/95 hover:bg-white text-slate-600 border-slate-200 shadow-xs"
          }`}
          title="Toggle screenshot canvas controls"
        >
          {hideCanvasControls ? (
            <Eye className="w-3.5 h-3.5 text-slate-500" />
          ) : (
            <EyeOff className="w-3.5 h-3.5 text-slate-500" />
          )}
          <span>{hideCanvasControls ? "Show Canvas Controls" : "Hide Canvas Controls"}</span>
        </button>
      </div>

      {/* Subtle Canvas Caption (hidden when Hide Canvas Controls is active) */}
      {!hideCanvasControls && (
        <div className="mb-3 flex items-center gap-2 text-xs text-slate-500 font-medium tracking-tight">
          <span className="text-slate-700 font-semibold font-jp">もしもしおたすけ</span>
          <span aria-hidden="true">·</span>
          <span>Shimizu Ward, Shizuoka City Mobile Prototype</span>
        </div>
      )}

      {/* Realistic Smartphone Device Frame (400px x 840px, 44px rounded bezel) */}
      <div className="relative w-full max-w-[400px] h-[840px] rounded-[44px] bg-[#1A202C] p-[9px] shadow-[0_28px_70px_-15px_rgba(15,23,42,0.28),0_10px_25px_-5px_rgba(15,23,42,0.12)] ring-1 ring-slate-900/15 shrink-0">
        {/* Realistic Side Hardware Buttons */}
        <div
          aria-hidden="true"
          className="hidden sm:block absolute -left-[3px] top-[128px] w-[3px] h-[28px] bg-slate-700 rounded-l-sm"
        />
        <div
          aria-hidden="true"
          className="hidden sm:block absolute -left-[3px] top-[174px] w-[3px] h-[48px] bg-slate-700 rounded-l-sm"
        />
        <div
          aria-hidden="true"
          className="hidden sm:block absolute -left-[3px] top-[232px] w-[3px] h-[48px] bg-slate-700 rounded-l-sm"
        />
        <div
          aria-hidden="true"
          className="hidden sm:block absolute -right-[3px] top-[192px] w-[3px] h-[68px] bg-slate-700 rounded-r-sm"
        />

        {/* Inner Phone Screen */}
        <div
          className={`relative w-full h-full rounded-[36px] overflow-hidden flex flex-col ${
            isLine ? "bg-[#8CABD9]" : "bg-[#FAFAF8]"
          }`}
        >
          {/* Top Mobile Status Bar (14:35, Dynamic Island, 5G, Battery) */}
          <div
            className={`relative z-30 shrink-0 h-[40px] px-6 pt-1.5 flex items-center justify-between text-[12px] font-semibold tracking-tight ${
              isLine
                ? "bg-[#F8FAFC] text-slate-900"
                : "bg-[#FAFAF8] text-slate-900"
            }`}
          >
            <span className="tabular-nums font-semibold w-14">14:35</span>

            {/* Dynamic Island Sensor Pill */}
            <div
              aria-hidden="true"
              className="w-[96px] h-[24px] bg-[#0F172A] rounded-full flex items-center justify-end pr-2.5 shadow-inner"
            >
              <div className="w-2.5 h-2.5 rounded-full bg-slate-800 ring-1 ring-slate-700/80 flex items-center justify-center">
                <div className="w-1 h-1 rounded-full bg-indigo-950" />
              </div>
            </div>

            {/* Right Status Icons: 5G + Signal + Battery */}
            <div className="flex items-center justify-end gap-1.5 w-14 text-slate-900">
              <span className="text-[10.5px] font-bold tracking-tighter">5G</span>
              <Wifi className="w-3.5 h-3.5 stroke-[2.2]" />
              <BatteryFull className="w-4 h-4 stroke-[2.1] fill-slate-900" />
            </div>
          </div>

          {/* App Viewport Content */}
          <div className="flex-1 min-h-0 flex flex-col overflow-hidden relative select-text">
            {children}
          </div>

          {/* Bottom iOS Home Indicator */}
          <div
            className={`shrink-0 h-[22px] flex items-center justify-center ${
              isLine ? "bg-[#FFFFFF]" : "bg-[#FAFAF8]"
            }`}
          >
            <div className="w-[130px] h-[4.5px] rounded-full bg-slate-900/80" />
          </div>
        </div>
      </div>
    </div>
  );
};
