import React from "react";
import { PhoneCall } from "lucide-react";
import type { Language, ScreenStep } from "../types";
import { UI_COPY } from "../data/presets";

interface LanguageSwitcherProps {
  language: Language;
  onChange: (lang: Language) => void;
}

export const LanguageSwitcher: React.FC<LanguageSwitcherProps> = ({
  language,
  onChange,
}) => {
  return (
    <div
      role="group"
      aria-label="Language switcher"
      className="inline-flex items-center p-0.5 rounded-full bg-slate-200/80 border border-slate-300/60 shrink-0"
    >
      <button
        type="button"
        onClick={() => onChange("ko")}
        className={`px-2.5 py-1 rounded-full text-[11px] font-semibold transition-all whitespace-nowrap cursor-pointer ${
          language === "ko"
            ? "bg-[#059669] text-white shadow-xs"
            : "text-slate-600 hover:text-slate-900"
        }`}
      >
        한국어
      </button>
      <button
        type="button"
        onClick={() => onChange("ja")}
        className={`px-2.5 py-1 rounded-full text-[11px] font-semibold transition-all whitespace-nowrap cursor-pointer font-jp ${
          language === "ja"
            ? "bg-[#059669] text-white shadow-xs"
            : "text-slate-600 hover:text-slate-900"
        }`}
      >
        日本語
      </button>
    </div>
  );
};

interface AppHeaderProps {
  language: Language;
  onLanguageChange: (lang: Language) => void;
  activeStep: ScreenStep;
  onStepChange: (step: ScreenStep) => void;
}

export const AppHeader: React.FC<AppHeaderProps> = ({
  language,
  onLanguageChange,
  activeStep,
  onStepChange,
}) => {
  const copy = UI_COPY[language];

  return (
    <header className="shrink-0 bg-[#FAFAF8] border-b border-slate-200/80 px-3.5 pt-1.5 pb-2.5 z-20">
      {/* Top App Bar: App Icon + Title on Left, 2-Language Pill Switcher on Right */}
      <div className="flex items-center justify-between gap-2 mb-2.5">
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-7 h-7 rounded-lg bg-[#059669] flex items-center justify-center shadow-xs shrink-0">
            <PhoneCall className="w-4 h-4 text-white stroke-[2.2]" />
          </div>
          <h1 className="text-[15px] font-bold tracking-tight text-slate-900 truncate font-jp">
            {copy.appTitle}
          </h1>
        </div>

        <LanguageSwitcher language={language} onChange={onLanguageChange} />
      </div>

      {/* 3-Step Segmented Tab Bar */}
      <nav
        aria-label="Workflow steps"
        className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-slate-100 border border-slate-200/70"
      >
        {copy.tabs.map((tab) => {
          const isActive = activeStep === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onStepChange(tab.id)}
              className={`py-1.5 px-1 rounded-lg text-[11px] font-semibold transition-all whitespace-nowrap truncate cursor-pointer ${
                isActive
                  ? "bg-white text-[#059669] shadow-xs ring-1 ring-slate-200/80"
                  : "text-slate-500 hover:text-slate-800"
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </nav>
    </header>
  );
};
