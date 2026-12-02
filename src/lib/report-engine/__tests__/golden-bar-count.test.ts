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
const expectedBar = JSON.parse(
  fs.readFileSync(path.join(fixtureDir, "expected-bar-count.json"), "utf8")
) as {
  widgetId: string;
  totalResponses: number;
  showEmptyGroupsFalse: { categories: string[]; countsByCategory: Record<string, number> };
  showEmptyGroupsTrue: { categories: string[]; countsByCategory: Record<string, number> };
};

describe("Golden Dataset Phase 1: Bar + Group By 1 Field + Count", () => {
  it("matches expected-bar-count.json with showEmptyGroups=false", () => {
    const def: CustomDashboardDefinition = {
      version: 2,
      reportKind: "custom_dashboard",
      globalFilterTree: { id: "root", kind: "group", logic: "AND", children: [] },
      computedFields: [],
      widgets: [
        {
          id: expectedBar.widgetId,
          title: "Phân tích theo Khối",
          displayMode: "chart",
          width: "half",
          filterTree: { id: "w_root", kind: "group", logic: "AND", children: [] },
          groupBy: [
            { id: "g1", field: "question:q-khoi", label: "Khối", transform: "exact" },
          ],
          measures: [{ id: "m1", field: "responses", agg: "count", label: "Số phiếu (N)" }],
          chart: { enabled: true, type: "groupedBar", measureId: "m1" },
          viewOptions: {
            showEmptyGroups: false,
            sortBy: "m1",
            sortDir: "desc",
            maxGroups: 50,
            includeGrandTotal: false,
            pivot: false,
          },
        },
      ],
    };

    const output = runCustomDashboardPipeline(goldenRaw.records, goldenRaw.questions, def);
    const widgetOut = output.widgetOutputs[expectedBar.widgetId];
    expect(output.totalRecords).toBe(expectedBar.totalResponses);
    const actualMap: Record<string, number> = {};
    for (const row of widgetOut.rows) {
      actualMap[row.groupValues[0]] = row.cells["m1"].value ?? 0;
    }
    expect(actualMap).toEqual(expectedBar.showEmptyGroupsFalse.countsByCategory);
  });

  it("matches expected-bar-count.json with showEmptyGroups=true", () => {
    const def: CustomDashboardDefinition = {
      version: 2,
      reportKind: "custom_dashboard",
      globalFilterTree: { id: "root", kind: "group", logic: "AND", children: [] },
      computedFields: [],
      widgets: [
        {
          id: expectedBar.widgetId,
          title: "Phân tích theo Khối",
          displayMode: "chart",
          width: "half",
          filterTree: { id: "w_root", kind: "group", logic: "AND", children: [] },
          groupBy: [
            { id: "g1", field: "question:q-khoi", label: "Khối", transform: "exact" },
          ],
          measures: [{ id: "m1", field: "responses", agg: "count", label: "Số phiếu (N)" }],
          chart: { enabled: true, type: "groupedBar", measureId: "m1" },
          viewOptions: {
            showEmptyGroups: true,
            sortBy: "m1",
            sortDir: "desc",
            maxGroups: 50,
            includeGrandTotal: false,
            pivot: false,
          },
        },
      ],
    };

    const output = runCustomDashboardPipeline(goldenRaw.records, goldenRaw.questions, def);
    const widgetOut = output.widgetOutputs[expectedBar.widgetId];
    const actualMap: Record<string, number> = {};
    for (const row of widgetOut.rows) {
      actualMap[row.groupValues[0]] = row.cells["m1"].value ?? 0;
    }
    expect(actualMap).toEqual(expectedBar.showEmptyGroupsTrue.countsByCategory);
  });
});

