"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  Package,
  Users,
  FileText,
  CreditCard,
  BarChart3,
  Settings,
  Building2,
  LifeBuoy,
  LogOut,
  ChevronLeft,
  ChevronRight,
  Monitor,
  Ticket,
  X,
  MapPin,
  Layers,
  FileSpreadsheet,
  Database,
  QrCode,
  CheckCircle2,
  MailCheck,
  Boxes,
  Pencil,
  Wifi,
  Smartphone,
  Network,
  BookOpen,
} from "lucide-react";
import { cn, formatPortalSubtitle } from "@/lib/utils";
import { useSettings } from "@/context/SettingsContext";
import { useAuth } from "@/context/AuthContext";
import { getActiveDbMode, DbMode } from "@/lib/data-client";
import { PermissionModuleId } from "@/lib/permissions";
import BrandLogo from "@/components/BrandLogo";

interface NavItem {
  icon: any;
  label: string;
  href: string;
  module: PermissionModuleId;
  alwaysVisible?: boolean;
}

const navGroups: { title: string; items: NavItem[] }[] = [
  {
    title: "Overview & Inventory",
    items: [
      { icon: LayoutDashboard, label: "Dashboard", href: "/", module: "dashboard" },
      { icon: Package, label: "Asset List", href: "/assets", module: "assets" },
      { icon: Boxes, label: "Accessories & Stock", href: "/accessories", module: "accessories" },
      { icon: QrCode, label: "Scan QR Tag", href: "/assets/scan", module: "assets" },
      { icon: CheckCircle2, label: "Physical Audit", href: "/audit", module: "audit" },
    ],
  },
  {
    title: "Security & Software",
    items: [
      { icon: FileText, label: "Software", href: "/software", module: "software" },
      { icon: MailCheck, label: "Email & Security", href: "/emails", module: "emails" },
    ],
  },
  {
    title: "Operations & People",
    items: [
      { icon: Users, label: "Employees", href: "/employees", module: "employees" },
      { icon: Smartphone, label: "SIM & Telecom", href: "/sim-cards", module: "sim_cards" },
      { icon: Ticket, label: "Ticketing System", href: "/tickets", module: "tickets" },
      { icon: LifeBuoy, label: "Help Desk", href: "/support", module: "help_desk" },
      { icon: Monitor, label: "Maintenance", href: "/maintenance", module: "maintenance" },
      { icon: Building2, label: "Vendors", href: "/vendors", module: "vendors" },
      { icon: Layers, label: "Departments", href: "/departments", module: "departments" },
      { icon: MapPin, label: "Locations", href: "/locations", module: "locations" },
      { icon: Wifi, label: "ISP Information", href: "/internet", module: "internet" },
      { icon: Network, label: "Network & IPAM", href: "/network", module: "network" },
      { icon: BookOpen, label: "Knowledge Base", href: "/knowledge-base", module: "knowledge_base" },
    ],
  },
  {
    title: "Finance & System",
    items: [
      { icon: CreditCard, label: "Financials", href: "/financials", module: "financials" },
      { icon: BarChart3, label: "Reporting", href: "/reporting", module: "reporting" },
      { icon: FileSpreadsheet, label: "Google Sheets", href: "/sheets", module: "sheets" },
      { icon: Settings, label: "Settings", href: "/settings", module: "settings", alwaysVisible: true },
    ],
  },
];

interface SidebarProps {
  isCollapsed: boolean;
  onToggleCollapse: () => void;
  isMobileOpen: boolean;
  onCloseMobile: () => void;
}

export default function Sidebar({
  isCollapsed,
  onToggleCollapse,
  isMobileOpen,
  onCloseMobile,
}: SidebarProps) {
  const pathname = usePathname();
  const { settings } = useSettings();
  const { logout, canRead, canEdit } = useAuth();
  const router = useRouter();
  const [dbMode, setDbMode] = useState<DbMode>("firestore");

  useEffect(() => {
    getActiveDbMode().then(setDbMode).catch(() => {});
  }, []);

  const theme = settings.sidebarTheme || "light";
  const isDarkSidebar = theme === "slate" || theme === "burgundy";

  const handleLogout = async () => {
    try {
      await logout();
      router.push("/");
    } catch (error) {
      console.error("Error logging out:", error);
    }
  };

  return (
    <>
      {/* Mobile Drawer Backdrop Overlay */}
      <div
        onClick={onCloseMobile}
        aria-hidden="true"
        className={cn(
          "fixed inset-0 bg-slate-950/50 backdrop-blur-sm z-40 lg:hidden transition-opacity duration-300",
          isMobileOpen ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"
        )}
      />

      {/* Main Sidebar / Mobile Drawer */}
      <aside
        className={cn(
          "flex flex-col p-3.5 h-screen z-40 transition-all duration-300 ease-in-out shrink-0 border-r",
          theme === "slate"
            ? "bg-slate-950 border-slate-800/80 text-slate-200"
            : theme === "burgundy"
            ? "bg-gradient-to-b from-[#450719] via-[#5c0b22] to-[#3a0514] border-rose-950/70 text-rose-50"
            : "bg-white dark:bg-slate-900 border-gray-100 dark:border-slate-800 text-gray-800 dark:text-slate-100",
          // Mobile Off-canvas Drawer styles:
          "fixed top-0 bottom-0 left-0 w-72 shadow-2xl lg:shadow-none",
          isMobileOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0",
          // Desktop positioning:
          "lg:static lg:h-screen lg:z-30",
          isCollapsed ? "lg:w-20" : "lg:w-64"
        )}
      >
        {/* Desktop Collapse / Expand Toggle Button */}
        <button
          onClick={onToggleCollapse}
          aria-label={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
          className={cn(
            "hidden lg:flex w-7 h-7 border rounded-full items-center justify-center transition-all shadow-md cursor-pointer active:scale-95 lg:absolute lg:-right-3.5 lg:top-6 lg:z-50",
            isDarkSidebar
              ? "bg-slate-900 border-slate-700 text-white/80 hover:text-white hover:bg-mainetti-800 hover:border-mainetti-600"
              : "bg-white dark:bg-slate-900 border-gray-200 dark:border-slate-700 hover:border-mainetti-300 text-gray-600 dark:text-slate-300 hover:text-mainetti-800 hover:bg-mainetti-50"
          )}
          title={isCollapsed ? "Expand menu" : "Collapse menu"}
        >
          {isCollapsed ? <ChevronRight size={15} /> : <ChevronLeft size={15} />}
        </button>

        {/* Brand / Logo Header */}
        <div
          className={cn(
            "flex items-center justify-between py-2.5 mb-3 relative min-h-[52px]",
            isCollapsed ? "lg:justify-center lg:px-0 px-1.5" : "px-1.5"
          )}
        >
          <div
            className={cn(
              "flex items-center gap-2 min-w-0 flex-1",
              isCollapsed && "lg:justify-center lg:flex-none"
            )}
          >
            <Link
              href="/"
              onClick={onCloseMobile}
              title={isCollapsed ? settings.companyName || "Mainetti IT" : undefined}
              className={cn(
                "flex items-center gap-3 overflow-hidden group outline-none min-w-0",
                isCollapsed && "lg:justify-center"
              )}
            >
              <div className="w-10 h-10 flex items-center justify-center overflow-hidden shrink-0 group-hover:scale-105 transition-transform bg-transparent">
                <BrandLogo
                  size={38}
                  tone={isDarkSidebar ? "white" : "auto"}
                  className="w-9 h-9"
                />
              </div>
              <div className={cn("flex flex-col min-w-0", isCollapsed && "lg:hidden")}>
                <span
                  className={cn(
                    "text-base font-bold tracking-tight truncate leading-tight",
                    isDarkSidebar ? "text-white" : "text-gray-900 dark:text-white"
                  )}
                >
                  {settings.companyName || "Mainetti IT"}
                </span>
                <span
                  className={cn(
                    "text-[9.5px] font-medium tracking-[0.04em] truncate leading-tight mt-0.5",
                    isDarkSidebar ? "text-rose-200/80" : "text-[#8b152d]/80 dark:text-rose-300/80"
                  )}
                >
                  {formatPortalSubtitle(settings.portalSubtitle)}
                </span>
              </div>
            </Link>
            {canEdit("settings") && (
              <Link
                href="/settings?tab=general"
                onClick={onCloseMobile}
                title="Customize Company Name & Logo"
                className={cn(
                  "p-1.5 rounded-lg transition-colors shrink-0",
                  isCollapsed && "lg:hidden",
                  isDarkSidebar
                    ? "text-white/40 hover:text-white hover:bg-white/10"
                    : "text-gray-300 hover:text-mainetti-800 hover:bg-mainetti-50"
                )}
              >
                <Pencil size={13} />
              </Link>
            )}
          </div>

          {/* Mobile Drawer Close Button */}
          <button
            onClick={onCloseMobile}
            aria-label="Close menu"
            className={cn(
              "flex lg:hidden p-2 rounded-xl transition-all active:scale-95 cursor-pointer",
              isDarkSidebar
                ? "text-white/70 hover:text-white hover:bg-white/10"
                : "text-gray-400 hover:text-gray-700 hover:bg-gray-100"
            )}
          >
            <X size={20} />
          </button>
        </div>

        {/* Grouped Navigation Items List */}
        <nav
          aria-label="Sidebar Navigation"
          className="flex-1 space-y-3 overflow-y-auto overflow-x-hidden pr-1 no-scrollbar"
        >
          {navGroups
            .map((group) => ({
              ...group,
              items: group.items.filter((item) => item.alwaysVisible || canRead(item.module)),
            }))
            .filter((group) => group.items.length > 0)
            .map((group, groupIndex) => (
            <div
              key={group.title}
              className={cn(
                "space-y-1",
                groupIndex > 0 &&
                  (isDarkSidebar
                    ? "pt-3 border-t border-white/10"
                    : "pt-3 border-t border-gray-100 dark:border-slate-800")
              )}
            >
              {!isCollapsed && (
                <p
                  className={cn(
                    "px-3 text-[10px] font-extrabold uppercase tracking-widest mb-1.5",
                    isDarkSidebar ? "text-rose-200/60" : "text-gray-400"
                  )}
                >
                  {group.title}
                </p>
              )}

              {group.items.map((item) => {
                const isActive = pathname === item.href;
                return (
                  <div key={item.href} className="relative group">
                    <Link
                      href={item.href}
                      prefetch={false}
                      onClick={onCloseMobile}
                      className={cn(
                        "flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all duration-150 active:scale-[0.98] outline-none focus-visible:ring-2 focus-visible:ring-mainetti-500",
                        isActive
                          ? isDarkSidebar
                            ? "bg-white text-mainetti-900 shadow-md font-bold"
                            : "bg-mainetti-800 text-white shadow-sm shadow-mainetti-900/20 font-bold"
                          : isDarkSidebar
                          ? "text-white/75 hover:bg-white/10 hover:text-white font-medium"
                          : "text-gray-600 dark:text-slate-300 hover:bg-mainetti-50/70 dark:hover:bg-slate-800 hover:text-mainetti-950 dark:hover:text-white font-semibold",
                        isCollapsed && "lg:justify-center lg:px-2"
                      )}
                    >
                      <item.icon
                        size={18}
                        className={cn(
                          "transition-colors shrink-0",
                          isActive
                            ? isDarkSidebar
                              ? "text-mainetti-800"
                              : "text-white"
                            : isDarkSidebar
                            ? "text-white/55 group-hover:text-white"
                            : "text-gray-400 group-hover:text-mainetti-800"
                        )}
                      />

                      <span
                        className={cn(
                          "text-[13px] tracking-tight whitespace-nowrap",
                          isCollapsed ? "lg:hidden" : "block"
                        )}
                      >
                        {item.label}
                      </span>
                    </Link>

                    {/* Floating Tooltip when collapsed on desktop */}
                    {isCollapsed && (
                      <div className="hidden lg:block absolute left-full top-1/2 -translate-y-1/2 ml-3 px-3 py-1.5 bg-gray-900 text-white text-xs font-bold rounded-xl shadow-xl whitespace-nowrap opacity-0 pointer-events-none group-hover:opacity-100 transition-opacity duration-150 z-50">
                        {item.label}
                        <div className="absolute right-full top-1/2 -translate-y-1/2 border-4 border-transparent border-r-gray-900" />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          ))}
        </nav>

        {/* Footer Area: Storage & Logout */}
        <div
          className={cn(
            "mt-auto pt-3 border-t space-y-2",
            isDarkSidebar ? "border-white/10" : "border-gray-100"
          )}
        >
          {!isCollapsed && (
            <div
              className={cn(
                "rounded-xl px-3 py-2 border flex items-center justify-between text-[11px]",
                isDarkSidebar
                  ? "bg-white/5 border-white/10 text-white/70"
                  : "bg-gray-50/80 border-gray-100 text-gray-500"
              )}
            >
              <span className="font-semibold flex items-center gap-1.5">
                <Database
                  size={12}
                  className={isDarkSidebar ? "text-rose-300" : "text-mainetti-800"}
                />
                {dbMode === "mssql" ? "Local Database" : "Cloud Sync"}
              </span>
              <span
                className={cn(
                  "font-bold",
                  isDarkSidebar ? "text-emerald-300" : "text-emerald-700"
                )}
              >
                {dbMode === "mssql" ? "MS SQL" : "Firestore"}
              </span>
            </div>
          )}

          <button
            onClick={() => {
              onCloseMobile();
              handleLogout();
            }}
            className={cn(
              "flex items-center gap-3 w-full px-3 py-2.5 rounded-xl transition-all duration-150 active:scale-[0.98] cursor-pointer group",
              isDarkSidebar
                ? "text-white/70 hover:text-rose-200 hover:bg-white/10"
                : "text-gray-500 hover:text-red-600 hover:bg-red-50",
              isCollapsed && "lg:justify-center lg:px-2"
            )}
            title={isCollapsed ? "Sign Out" : undefined}
          >
            <LogOut size={18} className="shrink-0 group-hover:rotate-6 transition-transform" />
            <span className={cn("text-[13px] font-bold tracking-tight", isCollapsed ? "lg:hidden" : "block")}>
              Sign Out
            </span>
          </button>
        </div>
      </aside>
    </>
  );
}
