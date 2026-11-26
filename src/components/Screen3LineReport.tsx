import React from "react";
import {
  ChevronLeft,
  Search,
  Menu,
  ShieldCheck,
  Smile,
  Plus,
  Camera,
  Image as ImageIcon,
  Mic,
  Heart,
  Loader2,
  RefreshCw,
  AlertTriangle,
} from "lucide-react";
import type {
  ComputedPartner,
  Language,
  ScreenStep,
  StructuredOrder,
  WellbeingReport,
} from "../types";
import { UI_COPY } from "../data/presets";
import { LanguageSwitcher } from "./AppHeader";

interface Screen3LineReportProps {
  language: Language;
  onLanguageChange: (lang: Language) => void;
  onStepChange: (step: ScreenStep) => void;
  order: StructuredOrder;
  partner: ComputedPartner;
  report: WellbeingReport;
  isGeneratingReport: boolean;
  reportError: string | null;
  onRegenerateReport: () => void;
}

export const Screen3LineReport: React.FC<Screen3LineReportProps> = ({
  language,
  onLanguageChange,
  onStepChange,
  order,
  partner,
  report,
  isGeneratingReport,
  reportError,
  onRegenerateReport,
}) => {
  const copy = UI_COPY[language].screen3;
  const tabs = UI_COPY[language].tabs;
  const isKo = language === "ko";

  const partnerDisplay = isKo
    ? `${partner.nameKo} (${copy.partnerOrg})`
    : `${partner.nameJa}（${copy.partnerOrg}）`;

  const itemsShort = isKo
    ? order.rawJson.items.map((i) => `${i.name_ko} ${i.quantity}${i.unit}`).join(", ")
    : order.rawJson.items.map((i) => `${i.name_ja} ${i.quantity}${i.unit}`).join("、");

  return (
    <div className="flex-1 min-h-0 flex flex-col overflow-hidden bg-[#8CABD9]">
      {/* Slim Top Utility Bar keeping Language Switcher & Step Navigation accessible */}
      <div className="shrink-0 bg-[#F8FAFC] border-b border-slate-200 px-3 py-1.5 flex items-center justify-between gap-2">
        <div className="flex items-center gap-1 min-w-0">
          {tabs.map((tab) => {
            const active = tab.id === 3;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onStepChange(tab.id)}
                className={`px-2 py-1 rounded-md text-[10px] font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                  active
                    ? "bg-[#242B3A] text-white"
                    : "text-slate-600 hover:bg-slate-200/70"
                }`}
              >
                {tab.id}.{" "}
                {tab.id === 1
                  ? isKo
                    ? "AI요약"
                    : "AI要約"
                  : tab.id === 2
                  ? isKo
                    ? "매칭"
                    : "配車"
                  : isKo
                  ? "안심알림"
                  : "安心通知"}
              </button>
            );
          })}
        </div>
        <LanguageSwitcher language={language} onChange={onLanguageChange} />
      </div>

      {/* Authentic LINE App Header (#242B3A) */}
      <header className="shrink-0 h-[48px] bg-[#242B3A] text-white px-2.5 flex items-center justify-between">
        <div className="flex items-center gap-1 min-w-0">
          <button
            type="button"
            onClick={() => onStepChange(2)}
            aria-label={copy.backToStep2}
            className="w-8 h-8 rounded-full hover:bg-white/10 flex items-center justify-center transition-colors cursor-pointer shrink-0"
          >
            <ChevronLeft className="w-5 h-5 text-white stroke-[2.2]" />
          </button>
          <div className="flex items-center gap-1.5 min-w-0">
            <span className="inline-flex items-center justify-center w-4 h-4 rounded-full bg-[#06C755] shrink-0">
              <ShieldCheck className="w-2.5 h-2.5 text-white stroke-[2.6]" />
            </span>
            <h2 className="text-[14.5px] font-bold tracking-tight truncate font-jp">
              {copy.lineAccountName}
            </h2>
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0 text-white/90">
          <span className="w-8 h-8 flex items-center justify-center rounded-full">
            <Search className="w-4 h-4" />
          </span>
          <span className="w-8 h-8 flex items-center justify-center rounded-full">
            <Menu className="w-4 h-4" />
          </span>
        </div>
      </header>

      {/* LINE Chat Area (#8CABD9) */}
      <div className="flex-1 min-h-0 overflow-y-auto mobile-scroll px-3 py-3 space-y-3">
        {/* Top System Pill */}
        <div className="flex justify-center">
          <span className="px-3 py-1 rounded-full bg-[#1E293B]/25 text-white text-[10.5px] font-medium backdrop-blur-[2px]">
            {copy.receiverPill}
          </span>
        </div>

        {/* Incoming Official Message Row */}
        <div className="flex items-start gap-2">
          {/* Official Avatar */}
          <div className="w-8 h-8 rounded-full bg-white border border-slate-200/80 shadow-xs flex items-center justify-center shrink-0 mt-0.5">
            <Heart className="w-4 h-4 text-[#059669] fill-[#059669]" />
          </div>

          <div className="flex-1 min-w-0">
            <div className="text-[10.5px] font-semibold text-[#1E293B]/80 mb-1 pl-0.5 font-jp">
              {copy.lineAccountName}
            </div>

            <div className="flex items-end gap-1.5">
              {/* Rich LINE Flex Message Card Bubble */}
              <div className="flex-1 min-w-0 bg-white rounded-2xl rounded-tl-xs overflow-hidden shadow-[0_3px_12px_rgba(15,23,42,0.12)] border border-white/80">
                {/* Emerald Header Banner */}
                <div className="bg-[#059669] px-3 py-2.5 text-white flex items-center justify-between gap-2">
                  <p className="text-[12.5px] font-bold leading-tight">
                    {copy.cardHeader}
                  </p>
                </div>

                {/* Card Body */}
                <div className="p-3 space-y-2.5">
                  {/* Clean Key-Value Summary */}
                  <div className="space-y-1.5 text-[11.5px]">
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-slate-500 font-medium shrink-0">
                        {copy.rows.completedAt}
                      </span>
                      <span className="text-slate-900 font-bold tabular-nums text-right">
                        {report.completed_at}
                      </span>
                    </div>

                    <div className="flex items-start justify-between gap-2">
                      <span className="text-slate-500 font-medium shrink-0">
                        {copy.rows.items}
                      </span>
                      <span className="text-slate-900 font-semibold text-right leading-snug">
                        {itemsShort}
                      </span>
                    </div>

                    <div className="flex items-start justify-between gap-2 pt-1 border-t border-slate-100">
                      <span className="text-slate-500 font-medium shrink-0">
                        {copy.rows.amount}
                      </span>
                      <div className="text-right">
                        <span className="text-[13px] font-bold text-[#059669] tabular-nums">
                          {report.total_yen.toLocaleString()}
                          {copy.amountUnit}
                        </span>
                        <p className="text-[10px] text-slate-500 leading-tight mt-0.5">
                          {copy.paymentSubtext}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-start justify-between gap-2 pt-1 border-t border-slate-100">
                      <span className="text-slate-500 font-medium shrink-0">
                        {copy.rows.partner}
                      </span>
                      <span className="text-slate-800 font-semibold text-right leading-snug">
                        {partnerDisplay}
                      </span>
                    </div>
                  </div>

                  {/* Face-to-Face Well-being Report Box (Warm cream/amber highlight card) */}
                  <div className="rounded-xl bg-[#FFFBEB] border border-amber-200/90 p-2.5">
                    <div className="flex items-center justify-between gap-1.5 mb-1.5">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <Smile className="w-3.5 h-3.5 text-[#D97706] shrink-0" />
                        <span className="text-[10.5px] font-bold text-[#B45309] truncate">
                          {copy.wellbeingTitle}
                        </span>
                      </div>
                      <button
                        type="button"
                        disabled={isGeneratingReport}
                        onClick={onRegenerateReport}
                        title={copy.wellbeingRegenerate}
                        className="inline-flex items-center gap-1 text-[10px] font-semibold text-[#B45309] hover:text-[#92400E] disabled:opacity-50 cursor-pointer shrink-0"
                      >
                        <RefreshCw
                          className={`w-3 h-3 ${isGeneratingReport ? "animate-spin" : ""}`}
                        />
                        <span>{copy.wellbeingRegenerate}</span>
                      </button>
                    </div>

                    {isGeneratingReport ? (
                      <div className="py-3 flex items-center justify-center gap-2 text-[11px] font-medium text-[#B45309]">
                        <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                        <span>{copy.wellbeingLoading}</span>
                      </div>
                    ) : (
                      <>
                        {reportError && (
                          <div className="mb-2 px-2 py-1.5 rounded-lg bg-rose-50 border border-rose-200 text-[10px] text-rose-700 flex items-center justify-between gap-2">
                            <span className="inline-flex items-center gap-1">
                              <AlertTriangle className="w-3 h-3 shrink-0" />
                              {copy.wellbeingError}
                            </span>
                            <button
                              type="button"
                              onClick={onRegenerateReport}
                              className="font-bold underline cursor-pointer shrink-0"
                            >
                              {copy.wellbeingRetry}
                            </button>
                          </div>
                        )}

                        {/* Original Japanese Message (Always Visible) */}
                        <p className="text-[11.8px] font-semibold text-slate-900 leading-[1.55] font-jp">
                          {report.message_ja}
                        </p>

                        {/* Korean Translation (Visible when Korean active, hidden in Japanese mode) */}
                        {isKo && (
                          <p className="mt-2 pt-2 border-t border-amber-200/70 text-[11.3px] text-slate-700 leading-[1.55] font-kr">
                            {report.message_ko}
                          </p>
                        )}
                      </>
                    )}
                  </div>

                  {/* Bottom Card Caption */}
                  <p className="text-[10px] text-slate-400 text-center pt-0.5 font-medium">
                    {copy.caption}
                  </p>
                </div>
              </div>

              {/* Read Receipt & Timestamp next to bubble */}
              <div className="flex flex-col items-start text-[9.5px] text-[#1E293B]/80 font-medium leading-tight shrink-0 pb-0.5">
                <span className="font-jp">{copy.readReceipt}</span>
                <span className="tabular-nums">{report.completed_at}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Authentic Bottom LINE Chat Input Bar (Read-only visual mockup) */}
      <div className="shrink-0 bg-white border-t border-slate-200 px-2.5 py-2 flex items-center gap-2 text-slate-500">
        <Plus className="w-5 h-5 shrink-0 stroke-[1.9]" />
        <Camera className="w-5 h-5 shrink-0 stroke-[1.9]" />
        <ImageIcon className="w-5 h-5 shrink-0 stroke-[1.9]" />
        <div className="flex-1 h-8 rounded-full bg-slate-100 border border-slate-200/80 px-3 flex items-center text-[11.5px] text-slate-400">
          {copy.inputPlaceholder}
        </div>
        <Mic className="w-5 h-5 shrink-0 stroke-[1.9]" />
      </div>
    </div>
  );
};
