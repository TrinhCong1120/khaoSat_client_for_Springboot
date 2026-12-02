import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { runCustomDashboardPipeline } from "../pipeline";
import type { CustomDashboardDefinition } from "../types";
import type { DatasetRecord, SurveyResultQuestion } from "@/types/report";

const fixtureDir = path.resolve("D:/code/java/springboot/BE_KhaoSat/test-fixtures");
const goldenRaw = JSON.parse(
  fs.readFileSync(path.join(fixtureDir, "report-golden-dataset.json"), "utf8")
) as {
  questions: SurveyResultQuestion[];
  records: DatasetRecord[];
};
const expectedFilter = JSON.parse(
  fs.readFileSync(path.join(fixtureDir, "expected-filter-results.json"), "utf8")
) as { cases: Array<{ name: string; matchedRecordIds: string[]; count: number }> };
const expectedPivot = JSON.parse(
  fs.readFileSync(path.join(fixtureDir, "expected-pivot-results.json"), "utf8")
) as { totalFilteredResponses: number; cells: Record<string, number> };
const expectedQuartile = JSON.parse(
  fs.readFileSync(path.join(fixtureDir, "expected-quartile-results.json"), "utf8")
) as {
  sum: number;
  avg: number;
  min: number;
  max: number;
  median: number;
  p90: number;
  stddev: number;
};

describe("Golden Dataset Phase 2: Filter, Pivot & Quartiles", () => {
  it("matches expected-filter-results.json for AND/OR filter trees", () => {
    const def: CustomDashboardDefinition = {
      version: 2,
      reportKind: "custom_dashboard",
      globalFilterTree: {
        id: "root",
        kind: "group",
        logic: "AND",
        children: [
          { id: "f1", kind: "rule", field: "question:q-toan", operator: "gte", value: 7 },
          { id: "f2", kind: "rule", field: "question:q-khoi", operator: "equals", value: "10" },
        ],
      },
      computedFields: [],
      widgets: [],
    };
    const out = runCustomDashboardPipeline(goldenRaw.records, goldenRaw.questions, def);
    expect(out.globalFilteredRecords.map((r) => r.id)).toEqual(
      expectedFilter.cases[0].matchedRecordIds
    );
  });

  it("matches expected-pivot-results.json for 2D multiple-select COUNT DISTINCT", () => {
    const def: CustomDashboardDefinition = {
      version: 2,
      reportKind: "custom_dashboard",
      globalFilterTree: { id: "root", kind: "group", logic: "AND", children: [] },
      computedFields: [],
      widgets: [
        {
          id: "w_pivot",
          title: "Pivot",
          displayMode: "table",
          width: "full",
          filterTree: { id: "wr", kind: "group", logic: "AND", children: [] },
          groupBy: [
            { id: "g1", field: "question:q-khoi", label: "Khối", transform: "exact" },
            { id: "g2", field: "question:q-sothich", label: "Môn", transform: "multiChoiceSplit" },
          ],
          measures: [{ id: "m1", field: "responses", agg: "count", label: "N" }],
          chart: { enabled: false, type: "groupedBar" },
          viewOptions: {
            showEmptyGroups: false,
            sortBy: "m1",
            sortDir: "desc",
            maxGroups: 50,
            includeGrandTotal: true,
            pivot: true,
          },
        },
      ],
    };
    const out = runCustomDashboardPipeline(goldenRaw.records, goldenRaw.questions, def);
    const pivot = out.widgetOutputs["w_pivot"].pivotMatrix!;
    expect(pivot).toBeTruthy();
    for (const [key, expectedCount] of Object.entries(expectedPivot.cells)) {
      const [rk, ck] = key.split("|");
      expect(pivot.cells[rk][ck].value).toBe(expectedCount);
    }
  });

  it("matches expected-quartile-results.json for sum, avg, min, max, median, p90, stddev", () => {
    const def: CustomDashboardDefinition = {
      version: 2,
      reportKind: "custom_dashboard",
      globalFilterTree: { id: "root", kind: "group", logic: "AND", children: [] },
      computedFields: [],
      widgets: [
        {
          id: "w_kpi",
          title: "KPI Toán",
          displayMode: "kpi",
          width: "full",
          filterTree: { id: "wr", kind: "group", logic: "AND", children: [] },
          groupBy: [],
          measures: [
            { id: "m_sum", field: "question:q-toan", agg: "sum", label: "Sum" },
            { id: "m_avg", field: "question:q-toan", agg: "avg", label: "Avg" },
            { id: "m_min", field: "question:q-toan", agg: "min", label: "Min" },
            { id: "m_max", field: "question:q-toan", agg: "max", label: "Max" },
            { id: "m_med", field: "question:q-toan", agg: "median", label: "Med" },
            { id: "m_p90", field: "question:q-toan", agg: "p90", label: "P90" },
            { id: "m_std", field: "question:q-toan", agg: "stddev", label: "Std" },
          ],
          chart: { enabled: false, type: "groupedBar" },
          viewOptions: {
            showEmptyGroups: false,
            sortBy: "m_sum",
            sortDir: "desc",
            maxGroups: 50,
            includeGrandTotal: false,
            pivot: false,
          },
        },
      ],
    };
    const out = runCustomDashboardPipeline(goldenRaw.records, goldenRaw.questions, def);
    const cells = out.widgetOutputs["w_kpi"].rows[0].cells;
    expect(cells["m_sum"].value).toBe(expectedQuartile.sum);
    expect(cells["m_avg"].value).toBe(expectedQuartile.avg);
    expect(cells["m_min"].value).toBe(expectedQuartile.min);
    expect(cells["m_max"].value).toBe(expectedQuartile.max);
    expect(cells["m_med"].value).toBe(expectedQuartile.median);
    expect(cells["m_p90"].value).toBe(expectedQuartile.p90);
    expect(cells["m_std"].value).toBeCloseTo(expectedQuartile.stddev, 3);
  });
});

