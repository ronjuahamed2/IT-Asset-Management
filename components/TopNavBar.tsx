"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Home,
  Package,
  Boxes,
  QrCode,
  CheckCircle2,
  Monitor,
  Network,
  FileText,
  MailCheck,
  Wifi,
  Ticket,
  LifeBuoy,
  BookOpen,
  Users,
  Smartphone,
  Building2,
  Layers,
  MapPin,
  Settings,
  BarChart3,
  CreditCard,
  FileSpreadsheet,
  ChevronDown,
  Sparkles,
  type LucideIcon,
} from "lucide-react";
import { cn, matchesSisterConcern } from "@/lib/utils";
import { useAuth } from "@/context/AuthContext";
import { useSettings } from "@/context/SettingsContext";
import { PermissionModuleId } from "@/lib/permissions";
import { collection, onSnapshot } from "@/lib/data-client";
import { db } from "@/lib/firebase";

interface TopNavChild {
  label: string;
  description: string;
  href: string;
  icon: LucideIcon;
  module: PermissionModuleId;
  alwaysVisible?: boolean;
}

interface TopNavEntry {
  id: string;
  label: string;
  icon: LucideIcon;
  href?: string;
  module?: PermissionModuleId;
  alignRight?: boolean;
  showTicketBadge?: boolean;
  children?: TopNavChild[];
}

const TOP_NAV_ITEMS: TopNavEntry[] = [
  {
    id: "home",
    label: "Home",
    icon: Home,
    href: "/",
    module: "dashboard",
  },
  {
    id: "inventory",
    label: "Inventory",
    icon: Package,
    children: [
      {
        label: "Asset List",
        description: "Hardware & IT device registry",
        href: "/assets",
        icon: Package,
        module: "assets",
      },
      {
        label: "Accessories & Stock",
        description: "Peripherals & spare inventory",
        href: "/accessories",
        icon: Boxes,
        module: "accessories",
      },
      {
        label: "Scan QR Tag",
        description: "Camera QR & barcode lookup",
        href: "/assets/scan",
        icon: QrCode,
        module: "assets",
      },
      {
        label: "Physical Audit",
        description: "Floor verification & asset audit",
        href: "/audit",
        icon: CheckCircle2,
        module: "audit",
      },
      {
        label: "Maintenance",
        description: "Repair & service schedules",
        href: "/maintenance",
        icon: Monitor,
        module: "maintenance",
      },
    ],
  },
  {
    id: "it-network",
    label: "IT & Network",
    icon: Network,
    children: [
      {
        label: "Software",
        description: "Licenses & seat compliance",
        href: "/software",
        icon: FileText,
        module: "software",
      },
      {
        label: "Email & Security",
        description: "Corporate mailboxes & security",
        href: "/emails",
        icon: MailCheck,
        module: "emails",
      },
      {
        label: "ISP Information",
        description: "Internet links & bandwidth",
        href: "/internet",
        icon: Wifi,
        module: "internet",
      },
      {
        label: "Network & IPAM",
        description: "Subnets, VLANs & core devices",
        href: "/network",
        icon: Network,
        module: "network",
      },
    ],
  },
  {
    id: "tickets",
    label: "Tickets",
    icon: Ticket,
    showTicketBadge: true,
    children: [
      {
        label: "Ticketing System",
        description: "Active incidents & IT queue",
        href: "/tickets",
        icon: Ticket,
        module: "tickets",
      },
      {
        label: "Help Desk",
        description: "Submit & manage support requests",
        href: "/support",
        icon: LifeBuoy,
        module: "help_desk",
      },
    ],
  },
  {
    id: "knowledge-base",
    label: "Knowledge Base",
    icon: BookOpen,
    href: "/knowledge-base",
    module: "knowledge_base",
  },
  {
    id: "organization",
    label: "Organization",
    icon: Users,
    alignRight: true,
    children: [
      {
        label: "Employees",
        description: "Staff directory & device custody",
        href: "/employees",
        icon: Users,
        module: "employees",
      },
      {
        label: "SIM & Telecom",
        description: "Corporate SIMs & mobile plans",
        href: "/sim-cards",
        icon: Smartphone,
        module: "sim_cards",
      },
      {
        label: "Vendors",
        description: "IT suppliers & AMC contacts",
        href: "/vendors",
        icon: Building2,
        module: "vendors",
      },
      {
        label: "Departments",
        description: "Business units & cost centers",
        href: "/departments",
        icon: Layers,
        module: "departments",
      },
      {
        label: "Locations",
        description: "Offices, factories & sites",
        href: "/locations",
        icon: MapPin,
        module: "locations",
      },
    ],
  },
  {
    id: "admin",
    label: "Reports & Admin",
    icon: Settings,
    alignRight: true,
    children: [
      {
        label: "Reporting",
        description: "Executive reports & exports",
        href: "/reporting",
        icon: BarChart3,
        module: "reporting",
      },
      {
        label: "Financials",
        description: "IT expenditure & capex ledger",
        href: "/financials",
        icon: CreditCard,
        module: "financials",
      },
      {
        label: "Google Sheets",
        description: "Live spreadsheet sync & export",
        href: "/sheets",
        icon: FileSpreadsheet,
        module: "sheets",
      },
      {
        label: "Settings",
        description: "Branding, RBAC & security",
        href: "/settings",
        icon: Settings,
        module: "settings",
        alwaysVisible: true,
      },
    ],
  },
  {
    id: "ai-insights",
    label: "AI & Forecasts",
    icon: Sparkles,
    href: "/ai-insights",
    module: "ai_insights",
    alignRight: true,
  },
];

export default function TopNavBar() {
  const pathname = usePathname();
  const { user, canRead } = useAuth();
  const { settings, activeSisterConcern } = useSettings();
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const [openTicketCount, setOpenTicketCount] = useState<number>(0);
  const navRef = useRef<HTMLElement>(null);
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const defaultCompany =
    settings.sisterConcerns?.find((sc) => sc.isDefault)?.name ||
    settings.sisterConcerns?.[0]?.name ||
    settings.companyName ||
    "Mainetti Bangladesh Ltd.";

  // Close dropdown whenever route changes
  useEffect(() => {
    setOpenMenuId(null);
  }, [pathname]);

  // Close dropdown on outside click or Escape key
  useEffect(() => {
    const handlePointerDown = (event: MouseEvent) => {
      if (navRef.current && !navRef.current.contains(event.target as Node)) {
        setOpenMenuId(null);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpenMenuId(null);
      }
    };
    document.addEventListener("mousedown", handlePointerDown);
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  // Cleanup hover timeout on unmount
  useEffect(() => {
    return () => {
      if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
    };
  }, []);

  // Subscribe to open ticket count for live badge on Tickets tab
  useEffect(() => {
    if (!user || !canRead("tickets")) {
      setOpenTicketCount(0);
      return;
    }

    const unsubscribe = onSnapshot(
      collection(db, "tickets"),
      (snapshot) => {
        let count = 0;
        snapshot.docs.forEach((docSnap) => {
          const t = docSnap.data() as any;
          if (!matchesSisterConcern(t.company, activeSisterConcern, defaultCompany, settings.sisterConcerns)) {
            return;
          }
          const status = String(t.status || "").toLowerCase();
          if (status !== "resolved" && status !== "closed") {
            count += 1;
          }
        });
        setOpenTicketCount(count);
      },
      () => {
        setOpenTicketCount(0);
      }
    );

    return () => unsubscribe();
  }, [user, canRead, activeSisterConcern, defaultCompany, settings.sisterConcerns]);

  const visibleEntries = useMemo(() => {
    return TOP_NAV_ITEMS.map((entry) => {
      if (entry.children) {
        const allowedChildren = entry.children.filter(
          (child) => child.alwaysVisible || canRead(child.module)
        );
        if (allowedChildren.length === 0) return null;
        return { ...entry, children: allowedChildren };
      }
      if (entry.module && !canRead(entry.module)) return null;
      return entry;
    }).filter(Boolean) as TopNavEntry[];
  }, [canRead]);

  const isRouteActive = (href: string) => {
    if (href === "/") return pathname === "/";
    if (href === "/assets") return pathname === "/assets";
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  const isEntryActive = (entry: TopNavEntry) => {
    if (entry.href) return isRouteActive(entry.href);
    return Boolean(entry.children?.some((child) => isRouteActive(child.href)));
  };

  const handleMouseEnter = (id: string) => {
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
    setOpenMenuId(id);
  };

  const handleMouseLeave = () => {
    if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
    closeTimerRef.current = setTimeout(() => {
      setOpenMenuId(null);
    }, 140);
  };

  return (
    <nav
      ref={navRef}
      aria-label="Primary Top Navigation"
      className="hidden lg:block bg-[#73102B] dark:bg-[#5B0C22] border-b border-[#5a0b20] dark:border-rose-950/80 text-white relative z-30 shrink-0 shadow-xs transition-colors"
    >
      <div className="px-4 sm:px-6 lg:px-8 h-12 flex items-center gap-1 xl:gap-2">
        {visibleEntries.map((entry) => {
          const Icon = entry.icon;
          const active = isEntryActive(entry);
          const isOpen = openMenuId === entry.id;

          if (entry.href) {
            return (
              <Link
                key={entry.id}
                href={entry.href}
                prefetch={false}
                className={cn(
                  "inline-flex items-center gap-2 px-3.5 xl:px-4 h-9 rounded-lg text-[13px] font-semibold tracking-tight whitespace-nowrap shrink-0 transition-all outline-none focus-visible:ring-2 focus-visible:ring-white/70",
                  active
                    ? "bg-[#A3163D] text-white shadow-sm"
                    : "text-white/90 hover:text-white hover:bg-white/10"
                )}
              >
                <Icon size={16} className="shrink-0 opacity-95" />
                <span>{entry.label}</span>
              </Link>
            );
          }

          return (
            <div
              key={entry.id}
              className="relative"
              onMouseEnter={() => handleMouseEnter(entry.id)}
              onMouseLeave={handleMouseLeave}
            >
              <button
                type="button"
                aria-expanded={isOpen}
                aria-haspopup="menu"
                onClick={() => setOpenMenuId((prev) => (prev === entry.id ? null : entry.id))}
                className={cn(
                  "inline-flex items-center gap-2 px-3.5 xl:px-4 h-9 rounded-lg text-[13px] font-semibold tracking-tight whitespace-nowrap shrink-0 transition-all cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-white/70",
                  active
                    ? "bg-[#A3163D] text-white shadow-sm"
                    : isOpen
                    ? "bg-white/15 text-white"
                    : "text-white/90 hover:text-white hover:bg-white/10"
                )}
              >
                <Icon size={16} className="shrink-0 opacity-95" />
                <span>{entry.label}</span>
                {entry.showTicketBadge && openTicketCount > 0 && (
                  <span className="min-w-[19px] h-[19px] px-1.5 rounded-full bg-red-500 text-white text-[10px] font-extrabold inline-flex items-center justify-center shadow-xs tabular-nums leading-none">
                    {openTicketCount > 99 ? "99+" : openTicketCount}
                  </span>
                )}
                <ChevronDown
                  size={14}
                  className={cn(
                    "shrink-0 opacity-80 transition-transform duration-150",
                    isOpen && "rotate-180"
                  )}
                />
              </button>

              {isOpen && entry.children && (
                <div
                  role="menu"
                  className={cn(
                    "absolute top-full mt-1.5 w-72 bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-2xl shadow-2xl p-2 z-40 animate-in fade-in zoom-in-95 duration-150",
                    entry.alignRight ? "right-0" : "left-0"
                  )}
                >
                  <div className="space-y-0.5">
                    {entry.children.map((child) => {
                      const ChildIcon = child.icon;
                      const childActive = isRouteActive(child.href);
                      return (
                        <Link
                          key={child.href}
                          href={child.href}
                          prefetch={false}
                          role="menuitem"
                          onClick={() => setOpenMenuId(null)}
                          className={cn(
                            "flex items-start gap-3 px-3 py-2.5 rounded-xl transition-all group",
                            childActive
                              ? "bg-rose-50 dark:bg-rose-950/50 text-[#73102B] dark:text-rose-300"
                              : "text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/80"
                          )}
                        >
                          <div
                            className={cn(
                              "w-8 h-8 rounded-lg flex items-center justify-center shrink-0 mt-0.5 transition-colors",
                              childActive
                                ? "bg-[#73102B] text-white"
                                : "bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 group-hover:bg-rose-50 dark:group-hover:bg-rose-950/50 group-hover:text-[#73102B] dark:group-hover:text-rose-300"
                            )}
                          >
                            <ChildIcon size={16} />
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-2">
                              <p
                                className={cn(
                                  "text-[13px] font-bold leading-snug truncate",
                                  childActive
                                    ? "text-[#73102B] dark:text-rose-300"
                                    : "text-slate-900 dark:text-slate-100"
                                )}
                              >
                                {child.label}
                              </p>
                              {child.href === "/tickets" && openTicketCount > 0 && (
                                <span className="px-1.5 py-0.5 rounded-full bg-rose-100 dark:bg-rose-950 text-[#73102B] dark:text-rose-300 text-[10px] font-bold tabular-nums shrink-0">
                                  {openTicketCount} open
                                </span>
                              )}
                            </div>
                            <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-snug truncate mt-0.5">
                              {child.description}
                            </p>
                          </div>
                        </Link>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </nav>
  );
}
