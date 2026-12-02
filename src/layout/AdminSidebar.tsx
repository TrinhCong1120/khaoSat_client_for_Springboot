"use client";

import React, { useEffect, useRef, useState, useCallback } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { useSidebar } from "../context/SidebarContext";
import * as FiIcons from "react-icons/fi";
import { FiChevronDown, FiMoreHorizontal } from "react-icons/fi";
import { API_MENUS } from "@/lib/api";
import { clearAuth, getPermissions, getToken, getUser, isUserAdmin } from "@/lib/auth";

// ======================
// TYPE
// ======================
type NavItem = {
  name: string;
  icon?: React.ReactNode;
  path?: string;
  children?: NavItem[];
};

type MenuResponseItem = {
  name?: string;
  icon?: string;
  path?: string;
  children?: MenuResponseItem[];
};

const translationMap: Record<string, string> = {
  Dashboard: "Bảng điều khiển",
  Users: "Người dùng",
  Roles: "Quyền hạn",
  Menus: "Quản lý Menu",
  Surveys: "Khảo sát",
  Results: "Kết quả",
  Settings: "Cài đặt",
  Profile: "Cá nhân",
  "Sign In": "Đăng nhập",
  "Sign Up": "Đăng ký",
  "Error 404": "Lỗi 404",
  "Form Elements": "Mẫu Form",
  Tables: "Bảng biểu",
  Charts: "Biểu đồ",
  Calendar: "Lịch",
  Buttons: "Nút bấm",
  Modals: "Hộp thoại",
  Videos: "Video",
  UI: "Giao diện",
  Auth: "Xác thực",
  Pages: "Trang",
};

const translateName = (name: string) => translationMap[name] || name;

const MENU_CACHE_PREFIX = "admin_sidebar_menu_v1_";

const getMenuCacheKey = () => {
  const userId = getUser()?.id;
  return userId ? `${MENU_CACHE_PREFIX}${userId}` : null;
};

const convertMenuItems = (items: MenuResponseItem[]): NavItem[] => {
  const admin = isUserAdmin();
  const canManageFailed = getPermissions().includes("survey_failed_manage");
  return items
    .filter(
      (item) =>
        (admin ||
          ![
            "/users",
            "/roles",
            "/menus",
            "/functions",
            "/apikeys",
            "/chatbot-data",
          ].includes(item.path || "")) &&
        (canManageFailed || item.path !== "/survey/failsubmit")
    )
    .map((item) => ({
      name: translateName(item.name || "Menu"),
      path: !item.path
        ? undefined
        : item.path === "/"
          ? "/admin"
          : "/admin" + item.path,
      icon: getIcon(item.icon || ""),
      children:
        Array.isArray(item.children) && item.children.length > 0
          ? convertMenuItems(item.children)
          : undefined,
    }));
};

const readCachedMenu = (): NavItem[] => {
  if (typeof window === "undefined") return [];
  const key = getMenuCacheKey();
  if (!key) return [];
  try {
    const raw = localStorage.getItem(key) || sessionStorage.getItem(key);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? convertMenuItems(parsed as MenuResponseItem[]) : [];
  } catch {
    return [];
  }
};

const writeCachedMenu = (items: MenuResponseItem[]) => {
  if (typeof window === "undefined") return;
  const key = getMenuCacheKey();
  if (!key) return;
  try {
    localStorage.setItem(key, JSON.stringify(items));
  } catch {
    // ignore storage quota errors
  }
};

// ======================
// ICON HELPER
// ======================
const getIcon = (iconName: string) => {
  // Map common names to Fi icons
  const map: Record<string, keyof typeof FiIcons> = {
    GridIcon: "FiGrid",
    UserIcon: "FiUser",
    GroupIcon: "FiUsers",
    FolderIcon: "FiFolder",
    TableIcon: "FiTable",
    PieChartIcon: "FiPieChart",
    CalenderIcon: "FiCalendar",
    CalendarIcon: "FiCalendar",
    DocsIcon: "FiFileText",
    FileIcon: "FiFile",
    PageIcon: "FiFileText",
    MailIcon: "FiMail",
    BellIcon: "FiBell",
    PlusIcon: "FiPlus",
    TrashBinIcon: "FiTrash2",
    PencilIcon: "FiEdit3",
    Settings: "FiSettings",
    LayoutDashboard: "FiGrid",
    ClipboardList: "FiList",
    ListIcon: "FiList",
    TaskIcon: "FiCheckSquare",
    CheckCircleIcon: "FiCheckCircle",
    AlertIcon: "FiAlertTriangle",
    InfoIcon: "FiInfo",
    ErrorIcon: "FiAlertOctagon",
    BoltIcon: "FiZap",
    ArrowRightIcon: "FiArrowRight",
    ChevronDownIcon: "FiChevronDown",
    ChevronUpIcon: "FiChevronUp",
    ChevronLeftIcon: "FiChevronLeft",
    ChevronRightIcon: "FiChevronRight",
    PlugInIcon: "FiLayers",
    BoxCubeIcon: "FiBox",
    BoxIcon: "FiBox",
    UserCircleIcon: "FiUser",
    LockIcon: "FiLock",
  };

  if (!iconName) return <FiIcons.FiGrid size={20} />;

  const fiName = map[iconName] || (iconName.startsWith("Fi") ? iconName : `Fi${iconName}`);
  const icons = FiIcons as unknown as Record<
    string,
    React.ComponentType<{ size?: number }>
  >;
  const IconComponent = icons[fiName] || FiIcons.FiGrid;

  return <IconComponent size={20} />;
};

// ======================
// COMPONENT
// ======================
const AdminSidebar: React.FC = () => {
  const { isExpanded, isMobileOpen, isHovered, setIsHovered } = useSidebar();
  const pathname = usePathname();
  const hoverOpenTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const hoverCloseTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const expanded = isExpanded || isHovered || isMobileOpen;

  const clearHoverTimers = useCallback(() => {
    if (hoverOpenTimerRef.current) clearTimeout(hoverOpenTimerRef.current);
    if (hoverCloseTimerRef.current) clearTimeout(hoverCloseTimerRef.current);
  }, []);

  const handleMouseEnter = useCallback(() => {
    if (isExpanded || window.innerWidth < 1024) return;
    if (hoverCloseTimerRef.current) clearTimeout(hoverCloseTimerRef.current);
    hoverOpenTimerRef.current = setTimeout(() => setIsHovered(true), 220);
  }, [isExpanded, setIsHovered]);

  const handleMouseLeave = useCallback(() => {
    if (hoverOpenTimerRef.current) clearTimeout(hoverOpenTimerRef.current);
    hoverCloseTimerRef.current = setTimeout(() => setIsHovered(false), 280);
  }, [setIsHovered]);

  useEffect(() => clearHoverTimers, [clearHoverTimers]);

  const [menuData, setMenuData] = useState<NavItem[]>(() => readCachedMenu());
  const [isLoading, setIsLoading] = useState<boolean>(() => readCachedMenu().length === 0);
  const [openSubmenu, setOpenSubmenu] = useState<{ index: number } | null>(null);
  const [subMenuHeight, setSubMenuHeight] = useState<Record<string, number>>({});
  const subMenuRefs = useRef<Record<string, HTMLDivElement | null>>({});

  // ======================
  // FETCH MENU (Stale-While-Revalidate, non-blocking)
  // ======================
  useEffect(() => {
    const controller = new AbortController();

    const fetchMenu = async () => {
      try {
        const token = getToken();
        if (!token) {
          setIsLoading(false);
          return;
        }

        const res = await fetch(`${API_MENUS}/my-menu`, {
          headers: { Authorization: `Bearer ${token}` },
          signal: controller.signal,
        });

        if (res.status === 401) {
          clearAuth();
          window.location.href = "/signin";
          return;
        }

        const data: unknown = await res.json().catch(() => null);
        if (!res.ok) {
          const message =
            data && typeof data === "object" && "message" in data
              ? String(data.message)
              : `Không thể tải menu (${res.status})`;
          throw new Error(message);
        }
        if (!Array.isArray(data)) {
          throw new Error("Dữ liệu menu không đúng định dạng");
        }

        const rawItems = data as MenuResponseItem[];
        setMenuData(convertMenuItems(rawItems));
        setIsLoading(false);
        writeCachedMenu(rawItems);
      } catch (err) {
        if (controller.signal.aborted) return;
        console.warn("Không thể tải menu:", err);
        setIsLoading(false);
      }
    };

    fetchMenu();
    return () => controller.abort();
  }, []);

  // ======================
  // ACTIVE CHECK
  // ======================
  const isActive = useCallback(
    (path?: string) => path === pathname,
    [pathname]
  );

  // ======================
  // AUTO OPEN SUBMENU
  // ======================
  useEffect(() => {
    let found = false;

    menuData.forEach((nav, index) => {
      nav.children?.forEach((sub) => {
        if (isActive(sub.path)) {
          setOpenSubmenu({ index });
          found = true;
        }
      });
    });

    if (!found) setOpenSubmenu(null);
  }, [pathname, menuData, isActive]);

  // ======================
  // MEASURE HEIGHT
  // ======================
  useEffect(() => {
    if (openSubmenu !== null) {
      const key = `${openSubmenu.index}`;
      const el = subMenuRefs.current[key];
      if (el) {
        setSubMenuHeight((prev) => ({
          ...prev,
          [key]: el.scrollHeight,
        }));
      }
    }
  }, [openSubmenu]);

  const toggleSubmenu = (index: number) => {
    setOpenSubmenu((prev) =>
      prev?.index === index ? null : { index }
    );
  };

  // ======================
  // RENDER MENU
  // ======================
  const renderMenu = () => {
    if (isLoading && menuData.length === 0) {
      return (
        <ul className="flex flex-col gap-2" aria-busy="true" aria-label="Đang tải menu">
          {Array.from({ length: 6 }).map((_, idx) => (
            <li key={idx}>
              <div
                className={`h-10 rounded-xl bg-gray-100 dark:bg-gray-800/70 animate-pulse ${!expanded ? "mx-auto w-10" : "w-full"
                  }`}
              />
            </li>
          ))}
        </ul>
      );
    }

    return (
      <ul className="flex flex-col gap-2">
        {menuData.map((nav, index) => (
          <li key={nav.name}>
            {nav.children ? (
              <button
                onClick={() => toggleSubmenu(index)}
                className={`menu-item group w-full ${openSubmenu?.index === index
                  ? "menu-item-active"
                  : "menu-item-inactive"
                  } ${!expanded ? "lg:justify-center" : "lg:justify-start"}`}
              >
                <span
                  className={
                    openSubmenu?.index === index
                      ? "menu-item-icon-active"
                      : "menu-item-icon-inactive"
                  }
                >
                  {nav.icon}
                </span>

                {expanded && (
                  <span className="menu-item-text font-bold text-sm">{nav.name}</span>
                )}

                {expanded && (
                  <FiChevronDown
                    className={`ml-auto w-4 h-4 transition-transform duration-300 ${openSubmenu?.index === index
                      ? "rotate-180 text-brand-500"
                      : "text-gray-400 group-hover:text-gray-600"
                      }`}
                  />
                )}
              </button>
            ) : (
              nav.path && (
                <Link
                  href={nav.path}
                  className={`menu-item group ${isActive(nav.path)
                    ? "menu-item-active"
                    : "menu-item-inactive"
                    } ${!expanded ? "lg:justify-center" : ""}`}
                >
                  <span
                    className={
                      isActive(nav.path)
                        ? "menu-item-icon-active"
                        : "menu-item-icon-inactive"
                    }
                  >
                    {nav.icon}
                  </span>

                  {expanded && (
                    <span className="menu-item-text font-bold text-sm tracking-tight">{nav.name}</span>
                  )}
                </Link>
              )
            )}

            {/* SUBMENU */}
            {nav.children && expanded && (
              <div
                ref={(el) => {
                  subMenuRefs.current[`${index}`] = el;
                }}
                className="overflow-hidden transition-all duration-300 ease-in-out"
                style={{
                  height:
                    openSubmenu?.index === index
                      ? subMenuHeight[index]
                      : 0,
                }}
              >
                <ul className="mt-1 space-y-1 ml-11 border-l-2 border-gray-100 dark:border-gray-800">
                  {nav.children.map((sub) => (
                    <li key={sub.name}>
                      <Link
                        href={sub.path || "#"}
                        className={`block py-2.5 px-4 text-xs font-bold uppercase tracking-wider transition-all
                        ${isActive(sub.path)
                            ? "text-brand-500 dark:text-brand-400"
                            : "text-gray-400 dark:text-gray-500 hover:text-gray-800 dark:hover:text-gray-300"
                          }`}
                      >
                        {sub.name}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </li>
        ))}
      </ul>
    );
  };

  // ======================
  // UI
  // ======================
  return (
    <aside
      className={`fixed left-0 top-0 z-50 flex h-screen flex-col px-3
        bg-white dark:bg-gray-900 dark:border-gray-800
        transition-[width,transform] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] border-r border-gray-100/50
        scrollbar-none
        ${expanded ? "w-[264px]" : "w-[68px]"}
        ${isMobileOpen ? "translate-x-0" : "-translate-x-full"}
        lg:translate-x-0`}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
    >
      {/* LOGO SECTION */}
      <div
        className={`py-10 flex ${!expanded ? "lg:justify-center" : "justify-start px-2"
          }`}
      >
        <Link href="/admin">
          {expanded ? (
            <div className="flex items-center gap-2">
              <Image
                className="dark:hidden"
                src="/images/logo/logo.svg"
                alt="Logo"
                width={150}
                height={40}
                style={{ width: "auto", height: "auto" }}
              />
              <Image
                className="hidden dark:block"
                src="/images/logo/logo-dark.svg"
                alt="Logo"
                width={150}
                height={40}
                style={{ width: "auto", height: "auto" }}
              />
            </div>
          ) : (
            <div className="flex size-10 items-center justify-center">
              <Image
                src="/images/logo/logo-icon.svg"
                alt="Logo"
                width={36}
                height={36}
              />
            </div>
          )}
        </Link>
      </div>

      {/* NAVIGATION MENU */}
      <div className="flex flex-col flex-1 overflow-y-auto no-scrollbar pb-6">
        <nav className="space-y-1">
          <div className={`mb-4 px-3 flex ${!expanded ? "justify-center" : "justify-between items-center"}`}>
            {expanded ? (
              <span className="text-[10px] font-black uppercase tracking-[0.2em] text-gray-400 dark:text-gray-600">
                Menu chính
              </span>
            ) : (
              <FiMoreHorizontal className="text-gray-300 dark:text-gray-700" />
            )}
          </div>

          {renderMenu()}
        </nav>
      </div>
      {/* FOOTER / USER ACCOUNT SECTION */}
      <div className="border-t border-gray-100 p-2 dark:border-gray-800">
        <Link
          href="/admin/profile"
          className={`menu-item group ${isActive("/admin/profile") ? "menu-item-active" : "menu-item-inactive"
            } ${!expanded ? "lg:justify-center" : ""}`}
          title="Tài khoản của tôi"
        >
          <span
            className={
              isActive("/admin/profile")
                ? "menu-item-icon-active"
                : "menu-item-icon-inactive"
            }
          >
            <FiIcons.FiUser size={18} />
          </span>

          {expanded && (
            <span className="menu-item-text font-bold text-sm tracking-tight">
              Tài khoản của tôi
            </span>
          )}
        </Link>
      </div>
    </aside>
  );
};

export default AdminSidebar;
