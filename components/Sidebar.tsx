"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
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
  Pencil
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useSettings } from "@/context/SettingsContext";
import { auth } from "@/lib/firebase";
import { signOut } from "firebase/auth";
import { useRouter } from "next/navigation";

const items = [
  { icon: LayoutDashboard, label: "Dashboard", href: "/" },
  { icon: Package, label: "Asset List", href: "/assets" },
  { icon: Boxes, label: "Accessories & Stock", href: "/accessories" },
  { icon: QrCode, label: "Scan QR Tag", href: "/assets/scan" },
  { icon: CheckCircle2, label: "Physical Audit", href: "/audit" },
  { icon: Ticket, label: "Ticketing System", href: "/tickets" },
  { icon: LifeBuoy, label: "Support Desk", href: "/support" },
  { icon: FileText, label: "Software", href: "/software" },
  { icon: MailCheck, label: "Email & Security", href: "/emails" },
  { icon: Users, label: "Employees", href: "/employees" },
  { icon: Layers, label: "Departments", href: "/departments" },
  { icon: MapPin, label: "Locations", href: "/locations" },
  { icon: Monitor, label: "Maintenance", href: "/maintenance" },
  { icon: Building2, label: "Vendors", href: "/vendors" },
  { icon: CreditCard, label: "Financials", href: "/financials" },
  { icon: BarChart3, label: "Reporting", href: "/reporting" },
  { icon: FileSpreadsheet, label: "Google Sheets", href: "/sheets" },
  { icon: Settings, label: "Settings", href: "/settings" },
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
  onCloseMobile 
}: SidebarProps) {
  const pathname = usePathname();
  const { settings } = useSettings();
  const router = useRouter();

  const handleLogout = async () => {
    try {
      await signOut(auth);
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
          "bg-white border-r border-gray-100 flex flex-col p-4 h-screen z-40 transition-all duration-300 ease-in-out shrink-0",
          // Mobile Off-canvas Drawer styles:
          "fixed top-0 bottom-0 left-0 w-72 shadow-2xl lg:shadow-none",
          isMobileOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0",
          // Desktop positioning:
          "lg:static lg:h-screen lg:z-30",
          isCollapsed ? "lg:w-20" : "lg:w-64"
        )}
      >
        {/* Brand / Logo Header */}
        <div className="flex items-center justify-between px-2 py-3 mb-4 relative min-h-[52px]">
          <div className="flex items-center gap-2 min-w-0 flex-1">
            <Link 
              href="/" 
              onClick={onCloseMobile}
              className="flex items-center gap-3 overflow-hidden group outline-none min-w-0"
            >
              <div className="w-10 h-10 bg-white border border-gray-200 rounded-xl flex items-center justify-center shadow-sm overflow-hidden shrink-0 group-hover:scale-105 transition-transform p-0.5">
                <Image 
                  src="/assets/aistudio/download_98cde22c.jpg" 
                  alt={`${settings.companyName || "Mainetti IT"} Logo`} 
                  width={36} 
                  height={36} 
                  className="object-contain w-full h-full rounded-lg"
                  referrerPolicy="no-referrer"
                />
              </div>
              {!isCollapsed && (
                <div className="flex flex-col min-w-0">
                  <span className="text-base font-black text-gray-900 tracking-tight truncate leading-tight">
                    {settings.companyName || "Mainetti IT"}
                  </span>
                  <span className="text-[10px] font-black uppercase tracking-widest text-[#8b152d] truncate">
                    {settings.portalSubtitle || "IT Portal"}
                  </span>
                </div>
              )}
            </Link>
            {!isCollapsed && (
              <Link
                href="/settings?tab=general"
                onClick={onCloseMobile}
                title="Customize Company Name"
                className="p-1.5 text-gray-300 hover:text-mainetti-800 hover:bg-mainetti-50 rounded-lg transition-colors shrink-0"
              >
                <Pencil size={13} />
              </Link>
            )}
          </div>

          {/* Desktop Collapse / Expand Toggle Button */}
          <button 
            onClick={onToggleCollapse}
            aria-label={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
            className="hidden lg:flex w-7 h-7 bg-gray-50 border border-gray-200 hover:border-mainetti-300 rounded-full items-center justify-center text-gray-500 hover:text-mainetti-800 hover:bg-mainetti-50 transition-all shadow-sm cursor-pointer active:scale-95"
            title={isCollapsed ? "Expand menu" : "Collapse menu"}
          >
            {isCollapsed ? <ChevronRight size={15} /> : <ChevronLeft size={15} />}
          </button>

          {/* Mobile Drawer Close Button */}
          <button
            onClick={onCloseMobile}
            aria-label="Close menu"
            className="flex lg:hidden p-2 text-gray-400 hover:text-gray-700 hover:bg-gray-100 rounded-xl transition-all active:scale-95 cursor-pointer"
          >
            <X size={20} />
          </button>
        </div>

        {/* Navigation Items List */}
        <nav 
          aria-label="Sidebar Navigation"
          className="flex-1 space-y-1.5 overflow-y-auto overflow-x-hidden pr-1 scrollbar-thin scrollbar-thumb-gray-200 scrollbar-track-transparent"
        >
          {items.map((item) => {
            const isActive = pathname === item.href;
            return (
              <div key={item.href} className="relative group">
                <Link
                  href={item.href}
                  onClick={onCloseMobile}
                  className={cn(
                    "flex items-center gap-3.5 px-3.5 py-3 rounded-2xl transition-all duration-150 active:scale-[0.98] outline-none focus-visible:ring-2 focus-visible:ring-mainetti-700",
                    isActive 
                      ? "bg-mainetti-800 text-white shadow-md shadow-mainetti-900/25 font-bold" 
                      : "text-gray-600 hover:bg-mainetti-50/60 hover:text-mainetti-950 font-semibold",
                    isCollapsed && "lg:justify-center lg:px-2"
                  )}
                >
                  <item.icon 
                    size={20} 
                    className={cn(
                      "transition-colors shrink-0",
                      isActive ? "text-white" : "text-gray-400 group-hover:text-mainetti-800"
                    )} 
                  />
                  
                  {/* Label: hidden on desktop only when collapsed */}
                  <span className={cn(
                    "text-sm tracking-tight whitespace-nowrap",
                    isCollapsed ? "lg:hidden" : "block"
                  )}>
                    {item.label}
                  </span>

                  {/* Active Indicator dot */}
                  {isActive && !isCollapsed && (
                    <div className="ml-auto w-1.5 h-4 bg-white/90 rounded-full lg:block hidden" />
                  )}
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
        </nav>

        {/* Footer Area: Storage & Logout */}
        <div className="mt-auto pt-4 border-t border-gray-100 space-y-2">
          {!isCollapsed && (
            <div className="bg-gray-50/80 rounded-2xl p-3 mb-2 border border-gray-100">
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest flex items-center gap-1.5">
                  <Database size={12} className="text-mainetti-800" />
                  Cloud Storage
                </span>
                <span className="text-[10px] font-black text-emerald-600 flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  Online
                </span>
              </div>
              <div className="flex items-center justify-between text-[10px] text-gray-500 font-medium">
                <span>Firestore DB</span>
                <span className="font-semibold text-gray-700">Healthy</span>
              </div>
            </div>
          )}
          
          <button 
            onClick={() => {
              onCloseMobile();
              handleLogout();
            }}
            className={cn(
              "flex items-center gap-3 w-full px-3.5 py-2.5 text-gray-500 hover:text-red-600 hover:bg-red-50 rounded-2xl transition-all duration-150 active:scale-[0.98] cursor-pointer group",
              isCollapsed && "lg:justify-center lg:px-2"
            )}
            title={isCollapsed ? "Sign Out" : undefined}
          >
            <LogOut size={20} className="shrink-0 group-hover:rotate-6 transition-transform" />
            <span className={cn("text-sm font-bold tracking-tight", isCollapsed ? "lg:hidden" : "block")}>
              Sign Out
            </span>
          </button>
        </div>
      </aside>
    </>
  );
}
