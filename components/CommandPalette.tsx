"use client";

import { useState, useEffect, useMemo, useRef } from "react";
import { useRouter } from "next/navigation";
import {
  Terminal,
  Search,
  LayoutDashboard,
  Package,
  Wifi,
  CreditCard,
  Users,
  Ticket,
  FileText,
  MailCheck,
  Boxes,
  CheckCircle2,
  BarChart3,
  FileSpreadsheet,
  Settings,
  QrCode,
  Sun,
  Moon,
  Rows3,
  Download,
  CornerDownLeft,
  X,
  Laptop,
  Smartphone,
  type LucideIcon,
} from "lucide-react";
import { useTheme } from "@/context/ThemeContext";
import { useToast } from "@/context/ToastContext";
import { cn } from "@/lib/utils";

interface SearchHit {
  id: string;
  kind: "Asset" | "Employee" | "License" | "Ticket" | "Email" | "Accessory" | "ISP" | "SIM";
  title: string;
  subtitle: string;
  href: string;
}

interface CommandItem {
  id: string;
  section: "Navigation" | "Actions" | "Records";
  title: string;
  subtitle: string;
  badge: string;
  shortcut?: string;
  icon: LucideIcon;
  onSelect: () => void;
}

interface CommandPaletteProps {
  isOpen: boolean;
  onClose: () => void;
  records: SearchHit[];
}

export default function CommandPalette({ isOpen, onClose, records }: CommandPaletteProps) {
  const router = useRouter();
  const { theme, toggleTheme, tableDensity, toggleTableDensity } = useTheme();
  const { toast } = useToast();
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setQuery("");
      setActiveIndex(0);
      setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [isOpen]);

  const staticCommands: CommandItem[] = useMemo(
    () => [
      {
        id: "act-theme",
        section: "Actions",
        title: theme === "dark" ? "Switch to Light Mode" : "Switch to Dark Mode",
        subtitle: `Current workspace theme: ${theme === "dark" ? "Dark" : "Light"}`,
        badge: "THEME",
        shortcut: "T",
        icon: theme === "dark" ? Sun : Moon,
        onSelect: () => {
          toggleTheme();
          toast.success(
            theme === "dark" ? "Light Mode Enabled" : "Dark Mode Enabled",
            "Workspace appearance updated"
          );
          onClose();
        },
      },
      {
        id: "act-density",
        section: "Actions",
        title: `Switch Table Density to ${tableDensity === "compact" ? "Comfortable" : "Compact"}`,
        subtitle: `Currently using ${tableDensity} row spacing across data tables`,
        badge: "DENSITY",
        shortcut: "D",
        icon: Rows3,
        onSelect: () => {
          const next = tableDensity === "compact" ? "comfortable" : "compact";
          toggleTableDensity();
          toast.info(`Table Density: ${next}`, "Applied to asset & ISP tables");
          onClose();
        },
      },
      {
        id: "act-backup",
        section: "Actions",
        title: "Download Database Backup (JSON)",
        subtitle: "Export complete Firestore snapshot including ISP & Assets",
        badge: "EXPORT",
        icon: Download,
        onSelect: () => {
          window.location.href = "/api/database/export";
          toast.info("Downloading JSON Backup", "Generating full database archive");
          onClose();
        },
      },
      {
        id: "nav-dash",
        section: "Navigation",
        title: "Dashboard Overview",
        subtitle: "KPI analytics, live alerts & ISP uptime summary",
        badge: "/",
        icon: LayoutDashboard,
        onSelect: () => {
          router.push("/");
          onClose();
        },
      },
      {
        id: "nav-isp",
        section: "Navigation",
        title: "ISP Information",
        subtitle: "Branch ISP links, downtime outage logs & SLA tracking",
        badge: "/internet",
        icon: Wifi,
        onSelect: () => {
          router.push("/internet");
          onClose();
        },
      },
      {
        id: "nav-assets",
        section: "Navigation",
        title: "Asset List & Inventory",
        subtitle: "Hardware inventory, IPs, MAC addresses & custody",
        badge: "/assets",
        icon: Package,
        onSelect: () => {
          router.push("/assets");
          onClose();
        },
      },
      {
        id: "nav-scan",
        section: "Navigation",
        title: "Scan QR Asset Tag",
        subtitle: "Inspect or audit physical equipment via QR scanner",
        badge: "/assets/scan",
        icon: QrCode,
        onSelect: () => {
          router.push("/assets/scan");
          onClose();
        },
      },
      {
        id: "nav-fin",
        section: "Navigation",
        title: "Financials & Depreciation",
        subtitle: "CapEx, NBV, software & monthly ISP OpEx",
        badge: "/financials",
        icon: CreditCard,
        onSelect: () => {
          router.push("/financials");
          onClose();
        },
      },
      {
        id: "nav-emp",
        section: "Navigation",
        title: "Staff & Employees",
        subtitle: "Employee roster & digital handover slips",
        badge: "/employees",
        icon: Users,
        onSelect: () => {
          router.push("/employees");
          onClose();
        },
      },
      {
        id: "nav-sim",
        section: "Navigation",
        title: "Corporate SIM & Credit Limits",
        subtitle: "SIM allocations, monthly credit limits, bills & .vcf contacts",
        badge: "/sim-cards",
        icon: Smartphone,
        onSelect: () => {
          router.push("/sim-cards");
          onClose();
        },
      },
      {
        id: "nav-tkt",
        section: "Navigation",
        title: "IT Support Tickets",
        subtitle: "Service desk queue & SLA resolution",
        badge: "/tickets",
        icon: Ticket,
        onSelect: () => {
          router.push("/tickets");
          onClose();
        },
      },
      {
        id: "nav-sw",
        section: "Navigation",
        title: "Software & Licenses",
        subtitle: "SaaS seats, license keys & expiry dates",
        badge: "/software",
        icon: FileText,
        onSelect: () => {
          router.push("/software");
          onClose();
        },
      },
      {
        id: "nav-eml",
        section: "Navigation",
        title: "Email, Duo & VPN Security",
        subtitle: "Corporate mailboxes, MFA & hardware tokens",
        badge: "/emails",
        icon: MailCheck,
        onSelect: () => {
          router.push("/emails");
          onClose();
        },
      },
      {
        id: "nav-acc",
        section: "Navigation",
        title: "Accessories & Stock",
        subtitle: "SFP modules, patch cords & peripherals",
        badge: "/accessories",
        icon: Boxes,
        onSelect: () => {
          router.push("/accessories");
          onClose();
        },
      },
      {
        id: "nav-audit",
        section: "Navigation",
        title: "Physical Floor Audit",
        subtitle: "Verify floor asset presence & variance",
        badge: "/audit",
        icon: CheckCircle2,
        onSelect: () => {
          router.push("/audit");
          onClose();
        },
      },
      {
        id: "nav-rep",
        section: "Navigation",
        title: "Reporting & Exports",
        subtitle: "Valuation & audit log exports",
        badge: "/reporting",
        icon: BarChart3,
        onSelect: () => {
          router.push("/reporting");
          onClose();
        },
      },
      {
        id: "nav-sheets",
        section: "Navigation",
        title: "Google Sheets Sync",
        subtitle: "10-tab Google Drive workbook export & Apps Script",
        badge: "/sheets",
        icon: FileSpreadsheet,
        onSelect: () => {
          router.push("/sheets");
          onClose();
        },
      },
      {
        id: "nav-settings",
        section: "Navigation",
        title: "System Settings & 2FA",
        subtitle: "Branding, sister concerns, users & security",
        badge: "/settings",
        icon: Settings,
        onSelect: () => {
          router.push("/settings");
          onClose();
        },
      },
    ],
    [theme, tableDensity, toggleTheme, toggleTableDensity, toast, router, onClose]
  );

  const items: CommandItem[] = useMemo(() => {
    const clean = query.trim().toLowerCase();
    const recordItems: CommandItem[] = records.map((r) => ({
      id: r.id,
      section: "Records",
      title: r.title,
      subtitle: r.subtitle,
      badge: r.kind.toUpperCase(),
      icon:
        r.kind === "ISP"
          ? Wifi
          : r.kind === "SIM"
          ? Smartphone
          : r.kind === "Employee"
          ? Users
          : r.kind === "License"
          ? FileText
          : r.kind === "Ticket"
          ? Ticket
          : r.kind === "Email"
          ? MailCheck
          : r.kind === "Accessory"
          ? Boxes
          : Laptop,
      onSelect: () => {
        router.push(r.href);
        onClose();
      },
    }));

    if (!clean) {
      return [...staticCommands.slice(0, 8), ...recordItems.slice(0, 5)];
    }

    const matchedStatic = staticCommands.filter(
      (cmd) =>
        cmd.title.toLowerCase().includes(clean) ||
        cmd.subtitle.toLowerCase().includes(clean) ||
        cmd.badge.toLowerCase().includes(clean)
    );
    const matchedRecords = recordItems.filter(
      (rec) =>
        rec.title.toLowerCase().includes(clean) ||
        rec.subtitle.toLowerCase().includes(clean) ||
        rec.badge.toLowerCase().includes(clean)
    );

    return [...matchedRecords.slice(0, 8), ...matchedStatic].slice(0, 14);
  }, [query, staticCommands, records, router, onClose]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowDown") {
        e.preventDefault();
        setActiveIndex((prev) => (items.length > 0 ? (prev + 1) % items.length : 0));
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        setActiveIndex((prev) => (items.length > 0 ? (prev - 1 + items.length) % items.length : 0));
      } else if (e.key === "Enter" && items[activeIndex]) {
        e.preventDefault();
        items[activeIndex].onSelect();
      } else if (e.key === "Escape") {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [isOpen, items, activeIndex, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[90] flex items-start justify-center pt-[10vh] px-4 bg-slate-950/65 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl bg-slate-950 text-slate-100 border border-slate-800 rounded-2xl shadow-2xl overflow-hidden font-mono"
      >
        {/* TUI Prompt Input Bar */}
        <div className="flex items-center gap-3 px-4 py-3.5 border-b border-slate-800 bg-slate-900/80">
          <Terminal size={17} className="text-rose-400 shrink-0" />
          <span className="text-rose-400 font-bold text-sm select-none">&gt;</span>
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActiveIndex(0);
            }}
            placeholder="Type command, route (/internet), host, IP, serial, or action..."
            className="flex-1 bg-transparent text-sm text-slate-100 placeholder:text-slate-500 outline-none border-none font-mono"
          />
          <button
            type="button"
            onClick={onClose}
            className="p-1 text-slate-500 hover:text-slate-200 rounded-md cursor-pointer"
            aria-label="Close command palette"
          >
            <X size={16} />
          </button>
        </div>

        {/* Result List */}
        <div className="max-h-[55vh] overflow-y-auto divide-y divide-slate-900">
          {items.length === 0 ? (
            <div className="py-10 text-center space-y-1">
              <Search size={20} className="mx-auto text-slate-600" />
              <p className="text-xs text-slate-400">No commands or records matching &quot;{query}&quot;</p>
            </div>
          ) : (
            items.map((item, idx) => {
              const Icon = item.icon;
              const isSelected = idx === activeIndex;
              return (
                <button
                  key={item.id}
                  type="button"
                  onMouseEnter={() => setActiveIndex(idx)}
                  onClick={item.onSelect}
                  className={cn(
                    "w-full flex items-center gap-3 px-4 py-2.5 text-left transition-colors cursor-pointer",
                    isSelected ? "bg-mainetti-900/40 text-white" : "hover:bg-slate-900 text-slate-300"
                  )}
                >
                  <div
                    className={cn(
                      "w-7 h-7 rounded-lg flex items-center justify-center shrink-0 border",
                      isSelected
                        ? "bg-mainetti-800 border-mainetti-700 text-white"
                        : "bg-slate-900 border-slate-800 text-slate-400"
                    )}
                  >
                    <Icon size={14} />
                  </div>
                  <div className="flex-1 min-w-0 font-sans">
                    <p className="text-xs font-semibold truncate">{item.title}</p>
                    <p className="text-[11px] text-slate-400 truncate">{item.subtitle}</p>
                  </div>
                  <span className="text-[10px] font-mono text-slate-400 px-2 py-0.5 bg-slate-900 border border-slate-800 rounded shrink-0">
                    {item.badge}
                  </span>
                  {isSelected && <CornerDownLeft size={13} className="text-rose-400 shrink-0" />}
                </button>
              );
            })
          )}
        </div>

        {/* TUI Keybinding Footer */}
        <div className="flex items-center justify-between px-4 py-2 bg-slate-900 border-t border-slate-800 text-[10px] text-slate-400">
          <div className="flex items-center gap-3">
            <span>↑↓ Navigate</span>
            <span>↵ Execute</span>
            <span>ESC Close</span>
          </div>
          <span>Table Density: {tableDensity} · Theme: {theme}</span>
        </div>
      </div>
    </div>
  );
}
