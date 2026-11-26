/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useMemo, useRef, useState } from "react";
import type {
  ComputedPartner,
  DiagnosticErrorInfo,
  GeminiOrderJson,
  Language,
  ScreenStep,
  StructuredOrder,
  WellbeingReport,
} from "./types";
import {
  PRESET_TRANSCRIPTS,
  UI_COPY,
  buildStructuredOrderFromJson,
  fallbackParseTranscript,
} from "./data/presets";
import {
  buildMockPartnerMemoJa,
  formatCurrentTimeHHMM,
  matchNearestPartners,
} from "./utils/geo";
import { PhoneFrame } from "./components/PhoneFrame";
import { AppHeader } from "./components/AppHeader";
import { Screen1OrderIntake } from "./components/Screen1OrderIntake";
import { Screen2PartnerMatch } from "./components/Screen2PartnerMatch";
import { Screen3LineReport } from "./components/Screen3LineReport";

export default function App() {
  const [language, setLanguage] = useState<Language>("ko");
  const [activeStep, setActiveStep] = useState<ScreenStep>(1);
  const [hideCanvasControls, setHideCanvasControls] = useState<boolean>(false);

  const [transcript, setTranscript] = useState<string>(PRESET_TRANSCRIPTS[0].transcript);
  const [order, setOrder] = useState<StructuredOrder>(PRESET_TRANSCRIPTS[0].order);
  const [isParsing, setIsParsing] = useState<boolean>(false);
  const [parseError, setParseError] = useState<string | null>(null);
  const [parseDebug, setParseDebug] = useState<DiagnosticErrorInfo | null>(null);
  const [parseSource, setParseSource] = useState<"preset" | "gemini" | "fallback">("preset");
  const [useMockResponse, setUseMockResponse] = useState<boolean>(false);

  const isParsingRef = useRef<boolean>(false);

  // Haversine distance & 1.5km radius filtering + speed-based ETA
  const computedPartners = useMemo<ComputedPartner[]>(() => matchNearestPartners(), []);
  const [selectedPartnerId, setSelectedPartnerId] = useState<string>(
    computedPartners[0]?.id ?? "tanaka"
  );

  const activePartner = useMemo<ComputedPartner>(() => {
    return (
      computedPartners.find((p) => p.id === selectedPartnerId) || computedPartners[0]
    );
  }, [computedPartners, selectedPartnerId]);

  const [report, setReport] = useState<WellbeingReport>(() => ({
    message_ja: PRESET_TRANSCRIPTS[0].order.wellbeingNoteJa,
    message_ko: PRESET_TRANSCRIPTS[0].order.wellbeingNoteKo,
    completed_at: formatCurrentTimeHHMM(),
    total_yen: PRESET_TRANSCRIPTS[0].order.totalYen,
    partner_memo_ja: buildMockPartnerMemoJa(PRESET_TRANSCRIPTS[0].order.rawJson),
    source: "preset",
  }));
  const [isGeneratingReport, setIsGeneratingReport] = useState<boolean>(false);
  const [reportError, setReportError] = useState<string | null>(null);
  const lastReportKeyRef = useRef<string>("");

  const handleToggleMockResponse = (enabled: boolean) => {
    setUseMockResponse(enabled);
    if (enabled && parseError) {
      const fallbackOrder = fallbackParseTranscript(transcript);
      setOrder(fallbackOrder);
      setParseSource("fallback");
      setParseError(null);
      setParseDebug(null);
      lastReportKeyRef.current = "";
    }
  };

  const handleParseWithGemini = async (overrideText?: string) => {
    // Prevent duplicate concurrent calls
    if (isParsingRef.current) return;

    const targetTranscript = (overrideText ?? transcript).trim();
    if (!targetTranscript) {
      setParseError(UI_COPY[language].screen1.micEmptyError);
      setParseDebug(null);
      return;
    }

    if (useMockResponse) {
      const mockOrder = fallbackParseTranscript(targetTranscript);
      setOrder(mockOrder);
      setParseSource("fallback");
      setParseError(null);
      setParseDebug(null);
      lastReportKeyRef.current = "";
      return;
    }

    isParsingRef.current = true;
    setIsParsing(true);
    setParseError(null);
    setParseDebug(null);

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 48_000);

    let responseStatus = 0;
    let rawResponseText = "";

    try {
      const response = await fetch("/api/parse-order", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ transcript: targetTranscript }),
        signal: controller.signal,
      });

      responseStatus = response.status;
      rawResponseText = await response.text();

      let data: {
        orderJson?: GeminiOrderJson;
        error?: string;
        debug?: DiagnosticErrorInfo;
      } | null = null;

      try {
        data = JSON.parse(rawResponseText);
      } catch {
        data = null;
      }

      if (!response.ok || !data?.orderJson) {
        const diag: DiagnosticErrorInfo = data?.debug ?? {
          model: "gemini-3.1-flash-lite",
          requestTextPreview: targetTranscript.slice(0, 100),
          statusCode: responseStatus,
          errorMessage: data?.error || `HTTP ${responseStatus}`,
          rawResponse: rawResponseText,
        };
        console.error("[Client Gemini /api/parse-order Failed]", diag);
        setParseDebug(diag);
        setParseError(diag.errorMessage);
        return;
      }

      const structured = buildStructuredOrderFromJson(data.orderJson);
      setOrder(structured);
      setParseSource("gemini");
      lastReportKeyRef.current = "";
    } catch (err: unknown) {
      const errorMessage =
        err instanceof Error
          ? err.name === "AbortError"
            ? "요청 시간이 초과되었습니다 (Timeout)"
            : err.message
          : "Network error";

      const diag: DiagnosticErrorInfo = {
        model: "gemini-3.1-flash-lite",
        requestTextPreview: targetTranscript.slice(0, 100),
        statusCode: responseStatus,
        errorMessage,
        rawResponse: rawResponseText,
      };
      console.error("[Client Gemini /api/parse-order Exception]", diag);
      setParseDebug(diag);
      setParseError(errorMessage);
    } finally {
      clearTimeout(timeoutId);
      isParsingRef.current = false;
      setIsParsing(false);
    }
  };

  const handleApplyFallback = () => {
    const fallbackOrder = fallbackParseTranscript(transcript);
    setOrder(fallbackOrder);
    setParseSource("fallback");
    setParseError(null);
    setParseDebug(null);
    lastReportKeyRef.current = "";
  };

  const triggerWellbeingReport = async (
    targetOrder: StructuredOrder = order,
    targetPartner: ComputedPartner = activePartner,
    force = false
  ) => {
    const itemsKey = targetOrder.rawJson.items
      .map((i) => `${i.name_ja}:${i.quantity}${i.unit}`)
      .join("|");
    const reportKey = `${itemsKey}__${targetPartner.id}`;

    if (!force && lastReportKeyRef.current === reportKey) {
      return;
    }

    const completedAt = formatCurrentTimeHHMM();
    const partnerMemoJa = buildMockPartnerMemoJa(targetOrder.rawJson);

    if (useMockResponse) {
      setReport({
        message_ja: targetOrder.wellbeingNoteJa,
        message_ko: targetOrder.wellbeingNoteKo,
        completed_at: completedAt,
        total_yen: targetOrder.totalYen,
        partner_memo_ja: partnerMemoJa,
        source: "fallback",
      });
      setReportError(null);
      lastReportKeyRef.current = reportKey;
      return;
    }

    const itemsSummaryJa = targetOrder.rawJson.items
      .map((i) => `${i.name_ja} ${i.quantity}${i.unit}`)
      .join("、");
    const hasPharmacyItem = targetOrder.rawJson.stores.some((s) => s.type === "약국");

    setIsGeneratingReport(true);
    setReportError(null);

    try {
      const response = await fetch("/api/generate-wellbeing-report", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          itemsSummaryJa,
          totalYen: targetOrder.totalYen,
          completedAt,
          partnerNameJa: targetPartner.nameJa,
          partnerOrg: "静岡市シルバー人材センター",
          partnerMemoJa,
          hasPharmacyItem,
        }),
      });

      const rawText = await response.text();
      let data: {
        message_ja?: string;
        message_ko?: string;
        error?: string;
        debug?: DiagnosticErrorInfo;
      } | null = null;
      try {
        data = JSON.parse(rawText);
      } catch {
        data = null;
      }

      if (!response.ok || !data?.message_ja || !data?.message_ko) {
        console.error("[Client Gemini /api/generate-wellbeing-report Failed]", {
          model: data?.debug?.model ?? "gemini-3.1-flash-lite",
          requestTextPreview: itemsSummaryJa.slice(0, 100),
          statusCode: response.status,
          errorMessage: data?.error || `HTTP ${response.status}`,
          rawResponse: rawText,
        });
        throw new Error(data?.error || `HTTP ${response.status}`);
      }

      setReport({
        message_ja: data.message_ja,
        message_ko: data.message_ko,
        completed_at: completedAt,
        total_yen: targetOrder.totalYen,
        partner_memo_ja: partnerMemoJa,
        source: "gemini",
      });
      lastReportKeyRef.current = reportKey;
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Failed to generate report";
      setReportError(message);
      setReport({
        message_ja: targetOrder.wellbeingNoteJa,
        message_ko: targetOrder.wellbeingNoteKo,
        completed_at: completedAt,
        total_yen: targetOrder.totalYen,
        partner_memo_ja: partnerMemoJa,
        source: "fallback",
      });
    } finally {
      setIsGeneratingReport(false);
    }
  };

  const handleStepChange = (step: ScreenStep) => {
    setActiveStep(step);
    if (step === 3) {
      void triggerWellbeingReport(order, activePartner, false);
    }
  };

  return (
    <PhoneFrame
      hideCanvasControls={hideCanvasControls}
      onToggleCanvasControls={() => setHideCanvasControls((prev) => !prev)}
      statusBarTone={activeStep === 3 ? "line" : "light"}
    >
      {activeStep !== 3 && (
        <AppHeader
          language={language}
          onLanguageChange={setLanguage}
          activeStep={activeStep}
          onStepChange={handleStepChange}
        />
      )}

      {activeStep === 1 && (
        <Screen1OrderIntake
          language={language}
          transcript={transcript}
          onTranscriptChange={setTranscript}
          order={order}
          isParsing={isParsing}
          parseError={parseError}
          parseDebug={parseDebug}
          parseSource={parseSource}
          useMockResponse={useMockResponse}
          onToggleMockResponse={handleToggleMockResponse}
          onParseWithGemini={handleParseWithGemini}
          onApplyFallback={handleApplyFallback}
          onNextStep={() => handleStepChange(2)}
        />
      )}

      {activeStep === 2 && (
        <Screen2PartnerMatch
          language={language}
          partners={computedPartners}
          selectedPartnerId={selectedPartnerId}
          onSelectPartner={setSelectedPartnerId}
          order={order}
          onNextStep={() => handleStepChange(3)}
        />
      )}

      {activeStep === 3 && (
        <Screen3LineReport
          language={language}
          onLanguageChange={setLanguage}
          onStepChange={handleStepChange}
          order={order}
          partner={activePartner}
          report={report}
          isGeneratingReport={isGeneratingReport}
          reportError={reportError}
          onRegenerateReport={() => void triggerWellbeingReport(order, activePartner, true)}
        />
      )}
    </PhoneFrame>
  );
}
