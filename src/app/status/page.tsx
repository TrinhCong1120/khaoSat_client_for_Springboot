"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Database,
  Globe,
  RefreshCw,
  Server,
  ShieldCheck,
  XCircle,
} from "lucide-react";
import { getResolvedApiBase } from "@/lib/api";

type ComponentStatusValue = "OPERATIONAL" | "DEGRADED" | "DOWN";
type OverallStatusValue = "OPERATIONAL" | "PARTIAL_OUTAGE" | "MAJOR_OUTAGE";

type ComponentStatus = {
  id: string;
  name: string;
  group: "edge" | "services" | "infrastructure";
  status: ComponentStatusValue;
  latencyMs: number;
  detail: string;
};

type SystemStatusResponse = {
  overallStatus: OverallStatusValue;
  checkedAt: string;
  cacheTtlSeconds: number;
  components: ComponentStatus[];
};

const REFRESH_INTERVAL_SEC = 30;

const GROUP_META: Record<
  ComponentStatus["group"],
  { title: string; subtitle: string; icon: React.ComponentType<{ className?: string }> }
> = {
  edge: {
    title: "Ứng dụng Web & Cổng kết nối",
    subtitle: "Giao diện người dùng và điểm tiếp nhận lưu lượng",
    icon: Globe,
  },
  services: {
    title: "Dịch vụ Nghiệp vụ (Microservices)",
    subtitle: "Các dịch vụ xử lý biểu mẫu, xác thực, báo cáo và thông báo",
    icon: Server,
  },
  infrastructure: {
    title: "Hạ tầng Dữ liệu & Kiến trúc V3",
    subtitle: "Cụm chịu lỗi cao, bộ nhớ đệm phân tán và động cơ phân tích",
    icon: Database,
  },
};

function statusBadge(status: ComponentStatusValue) {
  if (status === "OPERATIONAL") {
    return {
      label: "Hoạt động",
      pill: "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800/60",
      dot: "bg-emerald-500",
      Icon: CheckCircle2,
      iconColor: "text-emerald-500",
    };
  }
  if (status === "DEGRADED") {
    return {
      label: "Dự phòng / Chậm",
      pill: "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800/60",
      dot: "bg-amber-500",
      Icon: AlertTriangle,
      iconColor: "text-amber-500",
    };
  }
  return {
    label: "Gián đoạn",
    pill: "bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/50 dark:text-rose-300 dark:border-rose-800/60",
    dot: "bg-rose-500",
    Icon: XCircle,
    iconColor: "text-rose-500",
  };
}

function overallBanner(overall: OverallStatusValue | null, fetchError: boolean) {
  if (fetchError) {
    return {
      title: "Không thể kết nối tới cổng kiểm tra trạng thái",
      desc: "Hệ thống đang tạm thời không phản hồi hoặc đường truyền mạng bị gián đoạn.",
      wrapper: "bg-rose-50 border-rose-200 text-rose-900 dark:bg-rose-950/40 dark:border-rose-800 dark:text-rose-100",
      Icon: XCircle,
      iconColor: "text-rose-600 dark:text-rose-400",
    };
  }
  if (overall === "OPERATIONAL") {
    return {
      title: "Tất cả hệ thống đang hoạt động bình thường",
      desc: "Mọi dịch vụ khảo sát, phân tích báo cáo và hạ tầng HA đều sẵn sàng.",
      wrapper: "bg-emerald-50 border-emerald-200 text-emerald-950 dark:bg-emerald-950/40 dark:border-emerald-800 dark:text-emerald-100",
      Icon: ShieldCheck,
      iconColor: "text-emerald-600 dark:text-emerald-400",
    };
  }
  if (overall === "MAJOR_OUTAGE") {
    return {
      title: "Hệ thống đang gặp gián đoạn",
      desc: "Một hoặc nhiều thành phần cốt lõi đang không khả dụng.",
      wrapper: "bg-rose-50 border-rose-200 text-rose-950 dark:bg-rose-950/40 dark:border-rose-800 dark:text-rose-100",
      Icon: XCircle,
      iconColor: "text-rose-600 dark:text-rose-400",
    };
  }
  return {
    title: "Một số thành phần đang hoạt động ở chế độ dự phòng",
    desc: "Hệ thống vẫn phục vụ bình thường nhưng có thành phần phụ đang chậm hoặc giảm tải.",
    wrapper: "bg-amber-50 border-amber-200 text-amber-950 dark:bg-amber-950/40 dark:border-amber-800 dark:text-amber-100",
    Icon: AlertTriangle,
    iconColor: "text-amber-600 dark:text-amber-400",
  };
}

export default function PublicStatusPage() {
  const [data, setData] = useState<SystemStatusResponse | null>(null);
  const [feLatencyMs, setFeLatencyMs] = useState<number>(1);
  const [loading, setLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [fetchError, setFetchError] = useState<boolean>(false);
  const [countdown, setCountdown] = useState<number>(REFRESH_INTERVAL_SEC);

  const loadStatus = useCallback(async (manual = false) => {
    if (manual) setRefreshing(true);
    const t0 = performance.now();
    try {
      const base = getResolvedApiBase();
      const res = await fetch(`${base}/api/public/status`, { cache: "no-store" });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json: SystemStatusResponse = await res.json();
      setFeLatencyMs(Math.max(1, Math.round(performance.now() - t0)));
      setData(json);
      setFetchError(false);
    } catch {
      setFetchError(true);
    } finally {
      setLoading(false);
      setRefreshing(false);
      setCountdown(REFRESH_INTERVAL_SEC);
    }
  }, []);

  useEffect(() => {
    loadStatus(false);
  }, [loadStatus]);

  useEffect(() => {
    const timer = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          void loadStatus(false);
          return REFRESH_INTERVAL_SEC;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [loadStatus]);

  const allComponents = useMemo<ComponentStatus[]>(() => {
    const feNode: ComponentStatus = {
      id: "frontend",
      name: "Web Application (Next.js Client)",
      group: "edge",
      status: "OPERATIONAL",
      latencyMs: feLatencyMs,
      detail: "Giao diện làm bài & báo cáo đang hoạt động",
    };
    if (!data) return [feNode];
    return [feNode, ...data.components];
  }, [data, feLatencyMs]);

  const v3Highlights = useMemo(() => {
    const ids = new Set(["postgres-ha", "redis-ha", "report-engine-v3"]);
    return allComponents.filter((c) => ids.has(c.id));
  }, [allComponents]);

  const grouped = useMemo(() => {
    const groups: Record<ComponentStatus["group"], ComponentStatus[]> = {
      edge: [],
      services: [],
      infrastructure: [],
    };
    for (const item of allComponents) {
      groups[item.group]?.push(item);
    }
    return groups;
  }, [allComponents]);

  const formattedTime = useMemo(() => {
    if (!data?.checkedAt) return "--";
    try {
      return new Intl.DateTimeFormat("vi-VN", {
        timeZone: "Asia/Ho_Chi_Minh",
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
      }).format(new Date(data.checkedAt));
    } catch {
      return data.checkedAt;
    }
  }, [data?.checkedAt]);

  const banner = overallBanner(data?.overallStatus ?? null, fetchError);
  const BannerIcon = banner.Icon;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
        {/* Top Bar */}
        <header className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-sm">
              <Activity className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-tight sm:text-2xl">
                Trạng thái Hệ thống Khảo sát
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Enterprise Survey Platform · V3.0 High Availability
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <span className="text-xs text-slate-500 dark:text-slate-400">
              Tự cập nhật sau <strong className="tabular-nums">{countdown}s</strong>
            </span>
            <button
              type="button"
              onClick={() => void loadStatus(true)}
              disabled={refreshing}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 shadow-xs transition hover:bg-slate-50 disabled:opacity-60 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`} />
              Làm mới
            </button>
            <Link
              href="/login"
              className="rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-medium text-white transition hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-slate-200"
            >
              Đăng nhập
            </Link>
          </div>
        </header>

        {/* Overall Banner */}
        <section
          className={`mb-8 flex flex-col gap-2 rounded-2xl border p-5 sm:flex-row sm:items-center sm:justify-between ${banner.wrapper}`}
        >
          <div className="flex items-start gap-3.5">
            <BannerIcon className={`mt-0.5 h-6 w-6 shrink-0 ${banner.iconColor}`} />
            <div>
              <h2 className="text-base font-semibold sm:text-lg">
                {loading ? "Đang kiểm tra trạng thái hệ thống..." : banner.title}
              </h2>
              <p className="text-xs opacity-80 sm:text-sm">
                {loading ? "Vui lòng đợi trong giây lát." : banner.desc}
              </p>
            </div>
          </div>
          <div className="text-left text-xs opacity-75 sm:text-right">
            <div>Kiểm tra lúc</div>
            <div className="font-medium tabular-nums">{formattedTime}</div>
          </div>
        </section>

        {/* V3 Architecture Highlights */}
        {v3Highlights.length > 0 && (
          <section className="mb-8">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Nền tảng V3.0 Sẵn sàng
              </h3>
            </div>
            <div className="grid gap-3 sm:grid-cols-3">
              {v3Highlights.map((item) => {
                const badge = statusBadge(item.status);
                return (
                  <div
                    key={item.id}
                    className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs dark:border-slate-800 dark:bg-slate-900"
                  >
                    <div className="mb-2 flex items-center justify-between gap-2">
                      <span className={`inline-block h-2.5 w-2.5 rounded-full ${badge.dot}`} />
                      <span className={`rounded-full border px-2 py-0.5 text-[11px] font-medium ${badge.pill}`}>
                        {badge.label}
                      </span>
                    </div>
                    <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                      {item.name}
                    </div>
                    <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                      {item.detail}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* Grouped Components */}
        <div className="space-y-6">
          {(["edge", "services", "infrastructure"] as const).map((groupKey) => {
            const items = grouped[groupKey];
            const meta = GROUP_META[groupKey];
            const GroupIcon = meta.icon;
            return (
              <section
                key={groupKey}
                className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xs dark:border-slate-800 dark:bg-slate-900"
              >
                <div className="flex items-center gap-3 border-b border-slate-100 px-5 py-4 dark:border-slate-800">
                  <GroupIcon className="h-4 w-4 text-slate-500 dark:text-slate-400" />
                  <div>
                    <h3 className="text-sm font-semibold">{meta.title}</h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400">{meta.subtitle}</p>
                  </div>
                </div>

                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                  {items.map((comp) => {
                    const badge = statusBadge(comp.status);
                    const StatusIcon = badge.Icon;
                    return (
                      <div
                        key={comp.id}
                        className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 transition hover:bg-slate-50/70 dark:hover:bg-slate-800/40"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <StatusIcon className={`h-4 w-4 shrink-0 ${badge.iconColor}`} />
                            <span className="truncate text-sm font-medium">{comp.name}</span>
                          </div>
                          <p className="mt-0.5 pl-6 text-xs text-slate-500 dark:text-slate-400">
                            {comp.detail}
                          </p>
                        </div>

                        <div className="flex items-center gap-3">
                          <span className="text-xs tabular-nums text-slate-400 dark:text-slate-500">
                            {comp.latencyMs} ms
                          </span>
                          <span
                            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium ${badge.pill}`}
                          >
                            <span className={`h-1.5 w-1.5 rounded-full ${badge.dot}`} />
                            {badge.label}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>

        <footer className="mt-8 text-center text-xs text-slate-400 dark:text-slate-500">
          Dữ liệu trạng thái được cập nhật định kỳ từ API Gateway (cache 10 giây). Không hiển thị thông tin hạ tầng nội bộ.
        </footer>
      </div>
    </div>
  );
}

