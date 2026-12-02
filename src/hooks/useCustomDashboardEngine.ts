"use client";

import { useEffect, useMemo, useState } from "react";
import type { DatasetRecord, SurveyResultQuestion } from "@/types/report";
import { runCustomDashboardPipeline } from "@/lib/report-engine/pipeline";
import type {
  ComputedField,
  CustomDashboardDefinition,
  CustomDashboardOutput,
} from "@/lib/report-engine/types";

const DEBOUNCE_MS = 150;

const EMPTY_DASHBOARD_OUTPUT: CustomDashboardOutput = {
  totalRecords: 0,
  globalFilteredRecords: [],
  computedValues: new Map(),
  computedStatuses: [],
  widgetOutputs: {},
  durationMs: 0,
};

export function useCustomDashboardEngine(
  records: DatasetRecord[],
  questions: SurveyResultQuestion[],
  dashboardDef: CustomDashboardDefinition,
  sharedComputedFields?: ComputedField[],
  enabled = true
): {
  output: CustomDashboardOutput;
  isComputing: boolean;
} {
  const [debouncedDef, setDebouncedDef] = useState<CustomDashboardDefinition>(dashboardDef);

  useEffect(() => {
    if (!enabled) return;
    const timer = window.setTimeout(() => {
      setDebouncedDef(dashboardDef);
    }, DEBOUNCE_MS);
    return () => window.clearTimeout(timer);
  }, [dashboardDef, enabled]);

  const output = useMemo(() => {
    if (!enabled) return EMPTY_DASHBOARD_OUTPUT;
    return runCustomDashboardPipeline(
      records,
      questions,
      debouncedDef,
      sharedComputedFields
    );
  }, [enabled, records, questions, debouncedDef, sharedComputedFields]);

  return {
    output,
    isComputing: enabled && debouncedDef !== dashboardDef,
  };
}
