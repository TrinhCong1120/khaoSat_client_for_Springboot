import { API_REPORTS } from "@/lib/api";
import { getToken } from "@/lib/auth";
import { getApiError } from "@/lib/report";
import type { ComputedField } from "./report-engine";
import type {
  CreateExportLogPayload,
  ReportViewItem,
  SaveReportViewPayload,
  SurveyDataset,
} from "@/types/report";

function authHeaders(): HeadersInit {
  const token = getToken();
  return {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

async function parseErrorMessage(res: Response): Promise<string> {
  try {
    const body = (await res.json()) as { message?: string };
    if (body?.message) return body.message;
  } catch {
    // ignore JSON parse errors
  }
  return getApiError(res.status);
}

export async function fetchSurveyDataset(
  surveyId: string,
  includePii = false
): Promise<SurveyDataset> {
  const res = await fetch(
    `${API_REPORTS}/survey/${surveyId}/dataset?includePii=${includePii ? "true" : "false"}`,
    { headers: authHeaders() }
  );
  if (!res.ok) throw new Error(await parseErrorMessage(res));
  return (await res.json()) as SurveyDataset;
}

export async function listReportViews(surveyId: string): Promise<ReportViewItem[]> {
  const res = await fetch(`${API_REPORTS}/survey/${surveyId}/views`, {
    headers: authHeaders(),
  });
  if (!res.ok) throw new Error(await parseErrorMessage(res));
  return (await res.json()) as ReportViewItem[];
}

export async function createReportView(
  surveyId: string,
  payload: SaveReportViewPayload
): Promise<ReportViewItem> {
  const res = await fetch(`${API_REPORTS}/survey/${surveyId}/views`, {
    method: "POST",
    headers: authHeaders(),
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw new Error(await parseErrorMessage(res));
  return (await res.json()) as ReportViewItem;
}

export async function updateReportView(
  surveyId: string,
  viewId: string,
  payload: SaveReportViewPayload
): Promise<ReportViewItem> {
  const res = await fetch(`${API_REPORTS}/survey/${surveyId}/views/${viewId}`, {
    method: "PUT",
    headers: authHeaders(),
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw new Error(await parseErrorMessage(res));
  return (await res.json()) as ReportViewItem;
}

export async function deleteReportView(surveyId: string, viewId: string): Promise<void> {
  const res = await fetch(`${API_REPORTS}/survey/${surveyId}/views/${viewId}`, {
    method: "DELETE",
    headers: authHeaders(),
  });
  if (!res.ok) throw new Error(await parseErrorMessage(res));
}

export async function recordReportExportLog(
  surveyId: string,
  payload: CreateExportLogPayload
): Promise<void> {
  const res = await fetch(`${API_REPORTS}/survey/${surveyId}/export-logs`, {
    method: "POST",
    headers: authHeaders(),
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    throw new Error(await parseErrorMessage(res));
  }
}

export type ServerAggregateRequest = {
  widgetId: string;
  chartType?: string;
  groupBy: Array<{
    id: string;
    field: string;
    label?: string;
    transform?: string;
    binStep?: number;
    binCount?: number;
    coalesceFields?: string[];
    binning?: unknown;
  }>;
  measures: Array<{
    id: string;
    field: string;
    agg: string;
    label?: string;
    coalesceFields?: string[];
    targetOptionText?: string;
    targetOptionId?: string;
    highlightBest?: boolean;
    highlightWorst?: boolean;
    percentageScope?: string;
  }>;
  filterTree?: unknown;
  globalFilterTree?: unknown;
  ignoreGlobalFilter?: boolean;
  viewOptions?: {
    showEmptyGroups?: boolean;
    sortBy?: string;
    sortDir?: string;
    maxGroups?: number;
    includeGrandTotal?: boolean;
    pivot?: boolean;
    topN?: number;
    includeOther?: boolean;
  };
  computedFields?: ComputedField[];
  previewMode?: boolean;
};

export type ServerResultCell = {
  value: number | null;
  displayValue: string;
  recordIds: string[];
  isBest?: boolean;
  isWorst?: boolean;
};

export type ServerResultRow = {
  rowKey: string;
  groupValues: string[];
  groupRecordIds: string[];
  cells: Record<string, ServerResultCell>;
};

export type ServerPivotMatrix = {
  rowFieldLabel: string;
  colFieldLabel: string;
  measureId: string;
  measureLabel: string;
  rowKeys: string[];
  colKeys: string[];
  cells: Record<string, Record<string, ServerResultCell>>;
  rowTotals: Record<string, ServerResultCell>;
  colTotals: Record<string, ServerResultCell>;
  grandTotal: ServerResultCell;
};

export type ServerAggregateResponse = {
  widgetId: string;
  status: "success" | "unsupported" | "error";
  totalResponses: number;
  totalFilteredRecords?: number;
  data?: {
    categories: string[];
    series: Array<{ name: string; data: number[] }>;
  };
  rows?: ServerResultRow[];
  grandTotalRow?: ServerResultRow | null;
  pivotMatrix?: ServerPivotMatrix | null;
  meta?: {
    executionTimeMs: number;
    engine: string;
    groupCount: number;
    cacheHit?: boolean;
    isApproximate?: boolean;
  };
  errorCode?: string | null;
  errorMessage?: string | null;
};

export async function fetchReportEngineFlags(
  surveyId: string,
  signal?: AbortSignal
): Promise<Record<string, boolean>> {
  const res = await fetch(`${API_REPORTS}/survey/${surveyId}/engine-flags`, {
    headers: authHeaders(),
    signal,
  });
  if (!res.ok) return {};
  return (await res.json()) as Record<string, boolean>;
}

export async function fetchWidgetAggregate(
  surveyId: string,
  payload: ServerAggregateRequest,
  signal?: AbortSignal
): Promise<ServerAggregateResponse> {
  const res = await fetch(`${API_REPORTS}/survey/${surveyId}/aggregate`, {
    method: "POST",
    headers: authHeaders(),
    body: JSON.stringify(payload),
    signal,
  });
  if (!res.ok) throw new Error(await parseErrorMessage(res));
  return (await res.json()) as ServerAggregateResponse;
}

export type RowsQueryRequest = {
  fields?: string[];
  filters?: unknown;
  sort?: { field: string; direction: "asc" | "desc" };
  page?: { limit?: number; cursor?: string | null };
  includePii?: boolean;
  computedFields?: ComputedField[];
  previewMode?: boolean;
};

export type DrillDownRequest = {
  widgetId?: string;
  groupBy: Array<{
    id: string;
    field: string;
    label?: string;
    transform?: string;
    binStep?: number;
    binCount?: number;
    coalesceFields?: string[];
    binning?: unknown;
  }>;
  selectedGroupValues: string[];
  filterTree?: unknown;
  globalFilterTree?: unknown;
  ignoreGlobalFilter?: boolean;
  fields?: string[];
  page?: { limit?: number; cursor?: string | null };
  includePii?: boolean;
  computedFields?: ComputedField[];
  previewMode?: boolean;
};

export type RowsQueryResponse = {
  items: Array<{
    id: string;
    requestId: string;
    submittedAt: string;
    answers: Record<string, import("@/types/report").DatasetAnswerValue>;
  }>;
  nextCursor: string | null;
  hasMore: boolean;
  totalCount: number;
  executionTimeMs: number;
};

export async function queryReportRows(
  surveyId: string,
  payload: RowsQueryRequest,
  signal?: AbortSignal
): Promise<RowsQueryResponse> {
  const res = await fetch(`${API_REPORTS}/survey/${surveyId}/rows/query`, {
    method: "POST",
    headers: authHeaders(),
    body: JSON.stringify(payload),
    signal,
  });
  if (!res.ok) throw new Error(await parseErrorMessage(res));
  return (await res.json()) as RowsQueryResponse;
}

export async function queryDrillDownRows(
  surveyId: string,
  payload: DrillDownRequest,
  signal?: AbortSignal
): Promise<RowsQueryResponse> {
  const res = await fetch(`${API_REPORTS}/survey/${surveyId}/drill-down`, {
    method: "POST",
    headers: authHeaders(),
    body: JSON.stringify(payload),
    signal,
  });
  if (!res.ok) throw new Error(await parseErrorMessage(res));
  return (await res.json()) as RowsQueryResponse;
}

export type ServerExportPayload = {
  surveyTitle: string;
  reportName: string;
  globalFilterTree?: unknown;
  computedFields?: ComputedField[];
  widgets: Array<{
    title: string;
    displayMode?: string;
    query: ServerAggregateRequest;
  }>;
  includeSheets: {
    overview: boolean;
    summary: boolean;
    details: boolean;
  };
  includePii: boolean;
  detailFieldRefs?: string[];
  maskedFieldRefs?: string[];
};

export async function exportReportExcelStream(
  surveyId: string,
  payload: ServerExportPayload,
  signal?: AbortSignal
): Promise<Blob> {
  const res = await fetch(`${API_REPORTS}/survey/${surveyId}/export`, {
    method: "POST",
    headers: authHeaders(),
    body: JSON.stringify(payload),
    signal,
  });
  if (!res.ok) throw new Error(await parseErrorMessage(res));
  return await res.blob();
}

