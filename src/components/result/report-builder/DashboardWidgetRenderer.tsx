"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Filter, FilterX, Pencil } from "lucide-react";
import type {
  ComputedField,
  DashboardWidgetSpec,
  FilterGroup,
  ReportDefinition,
  ReportOutput,
} from "@/lib/report-engine";
import { type DrillDownRequest, fetchWidgetAggregate } from "@/lib/report-views-api";
import type { DatasetRecord } from "@/types/report";
import ResultChartView from "./ResultChartView";
import ResultTable from "./ResultTable";
import KpiWidgetCard from "./KpiWidgetCard";

type Props = {
  surveyId?: string;
  widget: DashboardWidgetSpec;
  output?: ReportOutput;
  recordMap: Map<string, DatasetRecord>;
  onDrillDown: (
    records: DatasetRecord[],
    title: string,
    subtitle?: string,
    targetQuestionId?: string
  ) => void;
  onServerDrillDown?: (
    surveyId: string,
    request: DrillDownRequest,
    title: string,
    subtitle?: string,
    targetQuestionId?: string
  ) => void;
  isSetupMode?: boolean;
  onEditWidget?: () => void;
  serverAggregateEnabled?: boolean;
  serverRowsEnabled?: boolean;
  serverFormulaEnabled?: boolean;
  computedFields?: ComputedField[];
  globalFilterTree?: FilterGroup;
  onServerMeta?: (totalResponses: number, totalFilteredRecords: number) => void;
};

function isFieldServerSupported(field: string, serverFormulaEnabled = false): boolean {
  if (!field || field === "responses") return true;
  if (field.startsWith("computed:")) return serverFormulaEnabled;
  if (field === "system:durationMs" || field === "system:totalScore") return false;
  return true;
}

function filterTreeUsesOnlyServerFields(
  node?: FilterGroup | { kind?: string; field?: string; children?: unknown[] },
  serverFormulaEnabled = false
): boolean {
  if (!node) return true;
  if (node.kind === "rule") {
    return isFieldServerSupported(node.field ?? "", serverFormulaEnabled);
  }
  if (Array.isArray(node.children)) {
    return node.children.every((c) =>
      filterTreeUsesOnlyServerFields(c as FilterGroup, serverFormulaEnabled)
    );
  }
  return true;
}

export function isServerAggregateEligible(
  widget: DashboardWidgetSpec,
  globalFilterTree?: FilterGroup,
  serverFormulaEnabled = false
): boolean {
  if (!widget.groupBy || widget.groupBy.length > 3) return false;
  if (!widget.measures || widget.measures.length === 0) return false;
  for (const gb of widget.groupBy) {
    if (!isFieldServerSupported(gb.field, serverFormulaEnabled)) return false;
    if (gb.coalesceFields && gb.coalesceFields.length > 0 && !serverFormulaEnabled) return false;
  }
  for (const m of widget.measures) {
    if (!isFieldServerSupported(m.field, serverFormulaEnabled)) return false;
    if (m.coalesceFields && m.coalesceFields.length > 0 && !serverFormulaEnabled) return false;
  }
  if (!filterTreeUsesOnlyServerFields(widget.filterTree, serverFormulaEnabled)) return false;
  if (!widget.ignoreGlobalFilter && !filterTreeUsesOnlyServerFields(globalFilterTree, serverFormulaEnabled)) return false;
  return true;
}

export const isPhase1ServerAggregateEligible = isServerAggregateEligible;

function DashboardWidgetRenderer({
  surveyId,
  widget,
  output,
  recordMap,
  onDrillDown,
  onServerDrillDown,
  isSetupMode = false,
  onEditWidget,
  serverAggregateEnabled = false,
  serverRowsEnabled = false,
  serverFormulaEnabled = false,
  computedFields,
  globalFilterTree,
  onServerMeta,
}: Props) {
  const triggerServerDrillDown = useMemo(() => {
    if (!serverRowsEnabled || !surveyId || !onServerDrillDown) return undefined;
    return (
      selectedGroupValues: string[],
      title: string,
      subtitle?: string,
      targetQuestionId?: string
    ) => {
      onServerDrillDown(
        surveyId,
        {
          widgetId: widget.id,
          groupBy: widget.groupBy.map((g) => ({
            id: g.id,
            field: g.field,
            label: g.label,
            transform: g.transform,
            binStep: g.binStep,
            binCount: g.binCount,
            coalesceFields: g.coalesceFields,
            binning: g.binning,
          })),
          selectedGroupValues,
          filterTree: widget.filterTree,
          globalFilterTree,
          ignoreGlobalFilter: widget.ignoreGlobalFilter,
          computedFields,
          page: { limit: 50, cursor: null },
        },
        title,
        subtitle,
        targetQuestionId
      );
    };
  }, [
    computedFields,
    globalFilterTree,
    onServerDrillDown,
    serverRowsEnabled,
    surveyId,
    widget.filterTree,
    widget.groupBy,
    widget.id,
    widget.ignoreGlobalFilter,
  ]);
  const cardRef = useRef<HTMLDivElement>(null);
  const [hasEnteredViewport, setHasEnteredViewport] = useState<boolean>(
    () => isSetupMode || typeof window === "undefined" || !("IntersectionObserver" in window)
  );

  useEffect(() => {
    if (hasEnteredViewport) return;
    const node = cardRef.current;
    if (!node) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setHasEnteredViewport(true);
          observer.disconnect();
        }
      },
      { rootMargin: "300px" }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [hasEnteredViewport]);

  const serverEligible = Boolean(
    serverAggregateEnabled && surveyId && isServerAggregateEligible(widget, globalFilterTree, serverFormulaEnabled)
  );

  const rawRequestPayload = useMemo(
    () => ({
      widgetId: widget.id,
      chartType: widget.chart.type,
      groupBy: widget.groupBy.map((g) => ({
        id: g.id,
        field: g.field,
        label: g.label,
        transform: g.transform,
        binStep: g.binStep,
        binCount: g.binCount,
        coalesceFields: g.coalesceFields,
        binning: g.binning,
      })),
      measures: widget.measures.map((m) => ({
        id: m.id,
        field: m.field,
        agg: m.agg,
        label: m.label,
        coalesceFields: m.coalesceFields,
        targetOptionText: m.targetOptionText,
        targetOptionId: m.targetOptionId,
        highlightBest: m.highlightBest,
        highlightWorst: m.highlightWorst,
      })),
      filterTree: widget.filterTree,
      globalFilterTree,
      ignoreGlobalFilter: widget.ignoreGlobalFilter,
      viewOptions:
        widget.displayMode === "chart" || widget.displayMode === "kpi"
          ? { ...widget.viewOptions, includeGrandTotal: false }
          : widget.viewOptions,
      computedFields,
      previewMode: isSetupMode,
    }),
    [
      computedFields,
      globalFilterTree,
      isSetupMode,
      widget.chart.type,
      widget.displayMode,
      widget.filterTree,
      widget.groupBy,
      widget.id,
      widget.ignoreGlobalFilter,
      widget.measures,
      widget.viewOptions,
    ]
  );

  const [debouncedPayload, setDebouncedPayload] = useState(rawRequestPayload);
  useEffect(() => {
    if (!isSetupMode) return;
    const timer = setTimeout(() => {
      setDebouncedPayload(rawRequestPayload);
    }, 350);
    return () => clearTimeout(timer);
  }, [isSetupMode, rawRequestPayload]);

  const activePayload = isSetupMode ? debouncedPayload : rawRequestPayload;
  const payloadKey = useMemo(() => JSON.stringify(activePayload), [activePayload]);

  const { data: serverRes, isFetching: serverFetching, isError: serverIsError, error: serverQueryError } = useQuery({
    queryKey: ["report-aggregate", surveyId, widget.id, payloadKey],
    queryFn: ({ signal }) => fetchWidgetAggregate(surveyId!, activePayload, signal),
    enabled: Boolean(serverEligible && hasEnteredViewport && surveyId),
    staleTime: 60_000,
    gcTime: 5 * 60_000,
    retry: 1,
  });

  useEffect(() => {
    if (serverRes && serverRes.status === "success") {
      onServerMeta?.(serverRes.totalResponses, serverRes.totalFilteredRecords ?? serverRes.totalResponses);
    }
  }, [onServerMeta, serverRes]);

  const serverError = useMemo(() => {
    if (serverIsError) {
      return {
        code: "NETWORK_ERROR",
        message: serverQueryError instanceof Error ? serverQueryError.message : "Lỗi kết nối máy chủ khi tải khối báo cáo.",
      };
    }
    if (!serverRes || serverRes.status === "success") return null;
    return {
      code: serverRes.errorCode,
      message: serverRes.errorMessage || "Biểu thức không được hỗ trợ trên Server.",
    };
  }, [serverIsError, serverQueryError, serverRes]);

  const serverOutput = useMemo<ReportOutput | null>(() => {
    if (!serverRes || serverRes.status !== "success") return null;
    const measure = widget.measures[0];
    const mappedRows =
      serverRes.rows && serverRes.rows.length > 0
        ? serverRes.rows
        : (serverRes.data?.categories ?? []).map((cat, idx) => {
          const val = Number(serverRes.data?.series[0]?.data[idx] ?? 0);
          return {
            rowKey: cat,
            groupValues: [cat],
            groupRecordIds: [],
            cells: {
              [measure.id]: {
                value: val,
                displayValue: val.toLocaleString("vi-VN"),
                recordIds: [],
              },
            },
          };
        });

    return {
      totalRecords: serverRes.totalFilteredRecords ?? serverRes.totalResponses,
      filteredRecords: [],
      computedValues: new Map(),
      computedStatuses: [],
      rows: mappedRows,
      grandTotalRow: serverRes.grandTotalRow ?? null,
      pivotMatrix: serverRes.pivotMatrix ?? null,
      overviewQuestions: [],
      computedOverviewQuestions: [],
      durationMs: serverRes.meta?.executionTimeMs ?? 0,
    };
  }, [serverRes, widget.measures]);

  const isApproximatePreview = Boolean(serverEligible && serverRes?.meta?.isApproximate);

  const effectiveOutput = serverEligible ? (serverOutput ?? undefined) : output;

  const definition = useMemo<ReportDefinition>(() => {
    return {
      version: 1,
      mode: "custom",
      name: widget.title,
      filterTree: widget.filterTree,
      computedFields: [],
      groupBy: widget.groupBy || [],
      measures: widget.measures || [],
      chart: widget.chart || { enabled: true, type: "groupedBar" },
      viewOptions: widget.viewOptions || {
        showEmptyGroups: false,
        sortBy: "group",
        sortDir: "asc",
        maxGroups: 15,
        includeGrandTotal: true,
        pivot: false,
      },
    };
  }, [
    widget.title,
    widget.filterTree,
    widget.groupBy,
    widget.measures,
    widget.chart,
    widget.viewOptions,
  ]);

  const hasFilterTree = Boolean(
    widget.filterTree &&
    widget.filterTree.children &&
    widget.filterTree.children.length > 0
  );

  return (
    <div
      ref={cardRef}
      className="flex flex-col justify-between overflow-hidden rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs transition dark:border-slate-800 dark:bg-slate-900"
      data-testid={`widget-${widget.id}`}
    >
      {/* Header */}
      <div className="mb-3 flex flex-wrap items-start justify-between gap-2 border-b border-slate-100 pb-3 dark:border-slate-800/80">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="truncate text-sm font-bold text-slate-900 dark:text-white">
              {widget.title || "Khối báo cáo"}
            </h3>

            {hasFilterTree && (
              <span
                className="inline-flex items-center gap-1 rounded-md bg-blue-50 px-2 py-0.5 text-[11px] font-semibold text-blue-700 dark:bg-blue-950/50 dark:text-blue-300"
                title="Khối này đang có điều kiện lọc riêng"
              >
                <Filter size={10} /> Lọc riêng
              </span>
            )}

            {widget.ignoreGlobalFilter && (
              <span
                className="inline-flex items-center gap-1 rounded-md bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-700 dark:bg-amber-950/50 dark:text-amber-300"
                title="Khối này bỏ qua bộ lọc chung của báo cáo"
              >
                <FilterX size={10} /> Không lọc chung
              </span>
            )}

            {isApproximatePreview && (
              <span
                className="inline-flex items-center gap-1 rounded-md bg-purple-50 px-2 py-0.5 text-[11px] font-semibold text-purple-700 dark:bg-purple-950/50 dark:text-purple-300"
                title="Đang xem trước bằng ~10% mẫu dữ liệu để tăng tốc thiết lập; chế độ Chỉ xem luôn tính 100% chính xác"
              >
                Xem trước (~10% mẫu)
              </span>
            )}
          </div>

          {widget.subtitle && (
            <p className="mt-0.5 line-clamp-2 text-xs text-slate-500 dark:text-slate-400">
              {widget.subtitle}
            </p>
          )}
        </div>

        {isSetupMode && onEditWidget && (
          <button
            type="button"
            onClick={onEditWidget}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100 hover:text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700 dark:hover:text-white"
          >
            <Pencil size={12} /> Sửa
          </button>
        )}
      </div>

      {/* Body */}
      <div className="w-full flex-1">
        {!hasEnteredViewport ? (
          <div className="flex h-64 items-center justify-center rounded-xl border border-dashed border-slate-200/70 bg-slate-50/40 text-xs text-slate-400 dark:border-slate-800 dark:bg-slate-900/40">
            Cuộn tới để hiển thị khối báo cáo...
          </div>
        ) : !effectiveOutput ? (
          serverError ? (
            <div className="flex h-36 flex-col items-center justify-center gap-1 rounded-xl border border-amber-200 bg-amber-50/70 p-4 text-center text-xs text-amber-800 dark:border-amber-800/50 dark:bg-amber-950/30 dark:text-amber-200">
              <span className="font-semibold">
                {serverError.code ? `[${serverError.code}] ` : ""}Không thể tính khối trên Server
              </span>
              <span className="text-[11px] opacity-90">{serverError.message}</span>
            </div>
          ) : (
            <div className="flex h-36 items-center justify-center rounded-xl border border-dashed border-slate-200 p-6 text-xs text-slate-400 dark:border-slate-800">
              {serverFetching ? "Đang tính toán số liệu khối trên Server..." : "Đang tính toán số liệu khối..."}
            </div>
          )
        ) : effectiveOutput.rows.length === 0 ? (
          <div className="flex h-36 items-center justify-center rounded-xl border border-dashed border-slate-200 p-6 text-xs text-slate-400 dark:border-slate-800">
            Không có dữ liệu phù hợp với điều kiện lọc hiện tại.
          </div>
        ) : widget.displayMode === "kpi" ? (
          <KpiWidgetCard
            widget={widget}
            output={effectiveOutput}
            recordMap={recordMap}
            onDrillDown={(recs, t, st) => onDrillDown(recs, t, st)}
          />
        ) : widget.displayMode === "chart" ? (
          <ResultChartView
            definition={definition}
            output={effectiveOutput}
            recordMap={recordMap}
            embedded
            hideToolbar={!isSetupMode}
            chartHeight={260}
            onDrillDown={(recs, t, st) => onDrillDown(recs, t, st)}
            onServerDrillDown={triggerServerDrillDown}
          />
        ) : widget.displayMode === "table" ? (
          <ResultTable
            definition={definition}
            output={effectiveOutput}
            recordMap={recordMap}
            embedded
            onDrillDown={onDrillDown}
            onServerDrillDown={triggerServerDrillDown}
          />
        ) : (
          /* chartAndTable */
          <div className="flex flex-col gap-4">
            <ResultChartView
              definition={definition}
              output={effectiveOutput}
              recordMap={recordMap}
              embedded
              hideToolbar={!isSetupMode}
              chartHeight={260}
              onDrillDown={(recs, t, st) => onDrillDown(recs, t, st)}
              onServerDrillDown={triggerServerDrillDown}
            />
            <ResultTable
              definition={definition}
              output={effectiveOutput}
              recordMap={recordMap}
              embedded
              onDrillDown={onDrillDown}
              onServerDrillDown={triggerServerDrillDown}
            />
          </div>
        )}
      </div>
    </div>
  );
}

export default React.memo(DashboardWidgetRenderer);

