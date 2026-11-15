"use client";

import { Search, Bell, Menu, User, Settings, LogOut, LogIn, X, CheckCircle2, AlertTriangle, ShieldCheck, Building2, Ticket, Wrench, Laptop, Users, FileText, MailCheck, Boxes, Palette } from "lucide-react";
import { useState, useEffect, useMemo, useRef } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { useSettings } from "@/context/SettingsContext";
import { cn } from "@/lib/utils";
import { collection, onSnapshot } from "firebase/firestore";
import { db } from "@/lib/firebase";
import BrandLogo from "@/components/BrandLogo";

interface HeaderProps {
  onToggleSidebar: () => void;
}

interface AlertItem {
  id: string;
  type: "warranty" | "license" | "maintenance" | "ticket" | "email" | "accessory";
  title: string;
  description: string;
  link: string;
  urgency: "high" | "medium";
}

interface SearchHit {
  id: string;
  kind: "Asset" | "Employee" | "License" | "Ticket" | "Email" | "Accessory";
  title: string;
  subtitle: string;
  href: string;
}

export default function Header({ onToggleSidebar }: HeaderProps) {
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [alerts, setAlerts] = useState<AlertItem[]>([]);

  // Live Quick Search state
  const [searchTerm, setSearchTerm] = useState("");
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [searchAssets, setSearchAssets] = useState<any[]>([]);
  const [searchEmployees, setSearchEmployees] = useState<any[]>([]);
  const [searchLicenses, setSearchLicenses] = useState<any[]>([]);
  const [searchTickets, setSearchTickets] = useState<any[]>([]);
  const [searchEmails, setSearchEmails] = useState<any[]>([]);
  const [searchAccessories, setSearchAccessories] = useState<any[]>([]);

  const { user, signIn, logout, isAdmin, authError, clearAuthError } = useAuth();
  const { settings, activeSisterConcern, setActiveSisterConcern, updateSettings } = useSettings();
  const router = useRouter();
  const searchInputRef = useRef<HTMLInputElement>(null);

  const cycleSidebarTheme = async () => {
    const order: Array<"slate" | "light" | "burgundy"> = ["slate", "light", "burgundy"];
    const current = (settings.sidebarTheme || "slate") as "slate" | "light" | "burgundy";
    const next = order[(order.indexOf(current) + 1) % order.length];
    try {
      await updateSettings({ sidebarTheme: next });
    } catch {}
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        searchInputRef.current?.focus();
        setIsSearchOpen(true);
      } else if (e.key === "Escape") {
        setIsSearchOpen(false);
        setIsNotificationsOpen(false);
        setIsProfileOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  // Real-time alert listener for warranties, licenses, maintenance, and tickets
  useEffect(() => {
    if (!user) {
      setAlerts([]);
      setSearchAssets([]);
      setSearchEmployees([]);
      setSearchLicenses([]);
      setSearchTickets([]);
      setSearchEmails([]);
      setSearchAccessories([]);
      return;
    }

    const defaultCompany = settings.sisterConcerns?.[0]?.name || settings.companyName || "Mainetti Bangladesh Ltd.";
    const now = new Date();

    // 1. Assets warranty alerts + search cache
    const unsubAssets = onSnapshot(collection(db, "assets"), (snapshot) => {
      const assetDocs = snapshot.docs.map(d => ({ id: d.id, ...d.data() } as any));
      setSearchAssets(assetDocs);

      const assetAlerts: AlertItem[] = [];
      assetDocs.forEach((data) => {
        const comp = data.sisterConcern || defaultCompany;
        if (activeSisterConcern !== "All" && comp !== activeSisterConcern) return;

        if (data.warrantyExpiry && data.status !== "Archived" && data.status !== "Damaged / Store") {
          const expDate = new Date(data.warrantyExpiry);
          if (!isNaN(expDate.getTime())) {
            const diffDays = Math.ceil((expDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
            if (diffDays < 0) {
              assetAlerts.push({
                id: `warr-exp-${data.id}`,
                type: "warranty",
                title: "Warranty Expired",
                description: `${data.name} (${data.serialNumber}) warranty expired ${Math.abs(diffDays)} days ago.`,
                link: "/assets",
                urgency: "high"
              });
            } else if (diffDays <= 30) {
              assetAlerts.push({
                id: `warr-soon-${data.id}`,
                type: "warranty",
                title: "Warranty Expiring Soon",
                description: `${data.name} (${data.serialNumber}) warranty expires in ${diffDays} days.`,
                link: "/assets",
                urgency: "medium"
              });
            }
          }
        }
      });

      setAlerts(prev => [
        ...prev.filter(a => a.type !== "warranty"),
        ...assetAlerts.slice(0, 5)
      ]);
    });

    // 2. Software Licenses expiry & capacity alerts + search cache
    const unsubLicenses = onSnapshot(collection(db, "licenses"), (snapshot) => {
      const licDocs = snapshot.docs.map(d => ({ id: d.id, ...d.data() } as any));
      setSearchLicenses(licDocs);

      const licenseAlerts: AlertItem[] = [];
      licDocs.forEach((data) => {
        const comp = data.sisterConcern || defaultCompany;
        if (activeSisterConcern !== "All" && comp !== activeSisterConcern) return;

        const maxSeats = Number(data.maxInstallations ?? data.totalSeats) || 0;
        const usedSeats = Array.isArray(data.assignedUsers)
          ? data.assignedUsers.length
          : (Number(data.installations ?? data.usedSeats) || 0);

        if (maxSeats > 0 && usedSeats / maxSeats >= 0.9) {
          licenseAlerts.push({
            id: `lic-seat-${data.id}`,
            type: "license",
            title: "License Capacity Alert",
            description: `${data.name} is at ${Math.round((usedSeats / maxSeats) * 100)}% seat capacity (${usedSeats}/${maxSeats}).`,
            link: "/software",
            urgency: usedSeats >= maxSeats ? "high" : "medium"
          });
        }

        if (data.expiryDate) {
          const expDate = new Date(data.expiryDate);
          if (!isNaN(expDate.getTime())) {
            const diffDays = Math.ceil((expDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
            if (diffDays < 0) {
              licenseAlerts.push({
                id: `lic-exp-${data.id}`,
                type: "license",
                title: "License Expired",
                description: `${data.name} subscription expired ${Math.abs(diffDays)} days ago.`,
                link: "/software",
                urgency: "high"
              });
            } else if (diffDays <= 30) {
              licenseAlerts.push({
                id: `lic-soon-${data.id}`,
                type: "license",
                title: "License Expiring Soon",
                description: `${data.name} expires in ${diffDays} days (${data.expiryDate}).`,
                link: "/software",
                urgency: "medium"
              });
            }
          }
        }
      });

      setAlerts(prev => [
        ...prev.filter(a => a.type !== "license"),
        ...licenseAlerts.slice(0, 5)
      ]);
    });

    // 3. Overdue Maintenance alerts
    const unsubMaintenance = onSnapshot(collection(db, "maintenance"), (snapshot) => {
      const maintAlerts: AlertItem[] = [];
      snapshot.docs.forEach((docSnap) => {
        const data = docSnap.data();
        const comp = data.sisterConcern || data.asset?.sisterConcern || defaultCompany;
        if (activeSisterConcern !== "All" && comp !== activeSisterConcern) return;

        if (data.status !== "Completed" && data.status !== "Cancelled" && data.scheduledDate) {
          const sched = new Date(data.scheduledDate);
          if (!isNaN(sched.getTime())) {
            const diffDays = Math.ceil((sched.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
            if (diffDays < 0) {
              maintAlerts.push({
                id: `maint-overdue-${docSnap.id}`,
                type: "maintenance",
                title: "Overdue Maintenance",
                description: `${data.asset?.name || "Hardware"} (${data.maintenanceType || "Service"}) overdue by ${Math.abs(diffDays)} days.`,
                link: "/maintenance",
                urgency: "high"
              });
            }
          }
        }
      });

      setAlerts(prev => [
        ...prev.filter(a => a.type !== "maintenance"),
        ...maintAlerts.slice(0, 4)
      ]);
    });

    // 4. Urgent / High Priority Open Tickets + search cache
    const unsubTickets = onSnapshot(collection(db, "tickets"), (snapshot) => {
      const ticketDocs = snapshot.docs.map(d => ({ id: d.id, ...d.data() } as any));
      setSearchTickets(ticketDocs);

      const ticketAlerts: AlertItem[] = [];
      ticketDocs.forEach((data) => {
        const comp = data.sisterConcern || defaultCompany;
        if (activeSisterConcern !== "All" && comp !== activeSisterConcern) return;

        const isOpen = data.status !== "Resolved" && data.status !== "Closed";
        if (isOpen && (data.priority === "Urgent" || data.priority === "High")) {
          ticketAlerts.push({
            id: `tkt-${data.id}`,
            type: "ticket",
            title: `${data.priority} Priority Ticket`,
            description: `${data.ticketNumber || "Ticket"}: ${data.title}`,
            link: "/tickets",
            urgency: data.priority === "Urgent" ? "high" : "medium"
          });
        }
      });

      setAlerts(prev => [
        ...prev.filter(a => a.type !== "ticket"),
        ...ticketAlerts.slice(0, 4)
      ]);
    });

    // 5. Employees search cache
    const unsubEmployees = onSnapshot(collection(db, "employees"), (snapshot) => {
      setSearchEmployees(snapshot.docs.map(d => ({ id: d.id, ...d.data() } as any)));
    });

    // 6. Email & Security Accounts alerts + search cache
    const unsubEmails = onSnapshot(collection(db, "email_accounts"), (snapshot) => {
      const emailDocs = snapshot.docs.map(d => ({ id: d.id, ...d.data() } as any));
      setSearchEmails(emailDocs);

      const emailAlerts: AlertItem[] = [];
      emailDocs.forEach((data) => {
        const comp = data.sisterConcern || defaultCompany;
        if (activeSisterConcern !== "All" && comp !== activeSisterConcern) return;
        if (data.accountStatus !== "Active") return;

        if (data.accountType === "User Mailbox" && data.duoStatus !== "Enrolled") {
          emailAlerts.push({
            id: `email-duo-${data.id}`,
            type: "email",
            title: "Missing Duo MFA",
            description: `${data.email} has Duo status "${data.duoStatus || "Not Enrolled"}".`,
            link: "/emails",
            urgency: "high"
          });
        } else if (data.accountType === "User Mailbox" && data.signetStatus !== "Protected") {
          emailAlerts.push({
            id: `email-signet-${data.id}`,
            type: "email",
            title: "Signet Security Gap",
            description: `${data.email} has Signet status "${data.signetStatus || "Unprotected"}".`,
            link: "/emails",
            urgency: "medium"
          });
        } else if (
          data.vpnStatus === "Enrolled" &&
          (data.employeeStatus === "Inactive" || data.employeeStatus === "Terminated")
        ) {
          emailAlerts.push({
            id: `email-vpn-${data.id}`,
            type: "email",
            title: "Revoke FortiClient VPN",
            description: `${data.email} still has active VPN access for offboarded staff.`,
            link: "/emails",
            urgency: "high"
          });
        }
      });

      setAlerts(prev => [
        ...prev.filter(a => a.type !== "email"),
        ...emailAlerts.slice(0, 4)
      ]);
    });

    // 7. Accessories & Stock low-stock alerts + search cache
    const unsubAccessories = onSnapshot(collection(db, "accessories"), (snapshot) => {
      const accDocs = snapshot.docs.map(d => ({ id: d.id, ...d.data() } as any));
      setSearchAccessories(accDocs);

      const accAlerts: AlertItem[] = [];
      accDocs.forEach((data) => {
        const comp = data.sisterConcern || defaultCompany;
        if (activeSisterConcern !== "All" && comp !== activeSisterConcern) return;

        const totalQty = Number(data.totalQty) || 0;
        const issuedQty = Number(data.issuedQty) || 0;
        const minStock = Number(data.minStockLevel) || 0;
        const available = Math.max(0, totalQty - issuedQty);

        if (available <= minStock) {
          accAlerts.push({
            id: `acc-low-${data.id}`,
            type: "accessory",
            title: available === 0 ? "Out of Stock" : "Low Stock Alert",
            description: `${data.name} (${data.sku || data.category}) has ${available} available (min ${minStock}).`,
            link: "/accessories",
            urgency: available === 0 ? "high" : "medium"
          });
        }
      });

      setAlerts(prev => [
        ...prev.filter(a => a.type !== "accessory"),
        ...accAlerts.slice(0, 4)
      ]);
    });

    return () => {
      unsubAssets();
      unsubLicenses();
      unsubMaintenance();
      unsubTickets();
      unsubEmployees();
      unsubEmails();
      unsubAccessories();
    };
  }, [user, activeSisterConcern, settings]);

  // Global search results
  const searchResults: SearchHit[] = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return [];

    const hits: SearchHit[] = [];

    searchAssets
      .filter(a =>
        a.name?.toLowerCase().includes(q) ||
        a.serialNumber?.toLowerCase().includes(q) ||
        a.category?.toLowerCase().includes(q) ||
        a.ipAddress?.toLowerCase().includes(q) ||
        a.macAddress?.toLowerCase().includes(q) ||
        a.rackPort?.toLowerCase().includes(q) ||
        a.location?.toLowerCase().includes(q)
      )
      .slice(0, 5)
      .forEach(a => {
        const netParts = [
          a.ipAddress ? `IP: ${a.ipAddress}` : "",
          a.macAddress ? `MAC: ${a.macAddress}` : "",
          a.rackPort ? a.rackPort : "",
        ].filter(Boolean);
        hits.push({
          id: `asset-${a.id}`,
          kind: "Asset",
          title: a.name,
          subtitle: `SN: ${a.serialNumber} · ${a.status}${netParts.length ? ` · ${netParts.join(" · ")}` : ""}`,
          href: `/assets?search=${encodeURIComponent(a.serialNumber || a.name)}`
        });
      });

    searchEmployees
      .filter(e =>
        e.name?.toLowerCase().includes(q) ||
        e.email?.toLowerCase().includes(q) ||
        e.employeeId?.toLowerCase().includes(q)
      )
      .slice(0, 3)
      .forEach(e => hits.push({
        id: `emp-${e.id}`,
        kind: "Employee",
        title: e.name,
        subtitle: `${e.department || "Staff"} • ${e.email}`,
        href: "/employees"
      }));

    searchLicenses
      .filter(l =>
        l.name?.toLowerCase().includes(q) ||
        l.licenseKey?.toLowerCase().includes(q)
      )
      .slice(0, 3)
      .forEach(l => hits.push({
        id: `lic-${l.id}`,
        kind: "License",
        title: l.name,
        subtitle: `Expires: ${l.expiryDate || "N/A"}`,
        href: "/software"
      }));

    searchTickets
      .filter(t =>
        t.title?.toLowerCase().includes(q) ||
        t.ticketNumber?.toLowerCase().includes(q) ||
        t.requesterName?.toLowerCase().includes(q)
      )
      .slice(0, 3)
      .forEach(t => hits.push({
        id: `tkt-${t.id}`,
        kind: "Ticket",
        title: t.title,
        subtitle: `${t.ticketNumber || "Ticket"} • ${t.status}`,
        href: "/tickets"
      }));

    searchEmails
      .filter(em =>
        em.email?.toLowerCase().includes(q) ||
        em.displayName?.toLowerCase().includes(q) ||
        em.duoDevice?.toLowerCase().includes(q) ||
        em.hardwareTokenSerial?.toLowerCase().includes(q) ||
        em.vpnProfile?.toLowerCase().includes(q)
      )
      .slice(0, 3)
      .forEach(em => hits.push({
        id: `eml-${em.id}`,
        kind: "Email",
        title: em.email,
        subtitle: `Duo: ${em.duoStatus} • Signet: ${em.signetStatus} • VPN: ${em.vpnStatus || "Not Enrolled"}`,
        href: "/emails"
      }));

    searchAccessories
      .filter(acc =>
        acc.name?.toLowerCase().includes(q) ||
        acc.sku?.toLowerCase().includes(q) ||
        acc.category?.toLowerCase().includes(q)
      )
      .slice(0, 3)
      .forEach(acc => {
        const available = Math.max(0, (Number(acc.totalQty) || 0) - (Number(acc.issuedQty) || 0));
        hits.push({
          id: `acc-${acc.id}`,
          kind: "Accessory",
          title: acc.name,
          subtitle: `${acc.category} • ${available} available`,
          href: "/accessories"
        });
      });

    return hits;
  }, [searchTerm, searchAssets, searchEmployees, searchLicenses, searchTickets, searchEmails, searchAccessories]);

  const handleSignIn = async () => {
    setIsSigningIn(true);
    try {
      await signIn();
    } catch {
      // Error message is set in authError
    } finally {
      setIsSigningIn(false);
    }
  };

  const handleSignOut = async () => {
    try {
      await logout();
      setIsProfileOpen(false);
      router.push("/");
    } catch (error) {
      console.error("Error signing out:", error);
    }
  };

  const navigateTo = (path: string) => {
    setIsProfileOpen(false);
    setIsNotificationsOpen(false);
    setIsSearchOpen(false);
    router.push(path);
  };

  const userDisplayName = user?.displayName || "Ronju Ahamed";
  const userEmail = user?.email || "ronjuahamed24@gmail.com";
  const userInitials = userDisplayName.split(" ").map((n: string) => n[0]).join("").toUpperCase().slice(0, 2);

  return (
    <header className="h-20 bg-white border-b border-gray-100 flex items-center justify-between px-4 sm:px-6 lg:px-8 sticky top-0 z-30">
      {/* Left Area: Mobile Hamburger Button & Quick Search */}
      <div className="flex items-center gap-3">
        <button 
          onClick={onToggleSidebar}
          aria-label="Open Navigation Menu"
          className="p-2.5 text-gray-600 hover:text-mainetti-800 hover:bg-mainetti-50 active:bg-mainetti-100 rounded-2xl transition-all lg:hidden active:scale-95 cursor-pointer"
        >
          <Menu size={22} />
        </button>

        <div className="flex items-center gap-2 lg:hidden">
          <div className="w-8 h-8 rounded-lg border border-gray-100 bg-white p-0.5 shadow-xs flex items-center justify-center overflow-hidden">
            <BrandLogo size={26} />
          </div>
          <span className="text-sm font-black text-gray-900 tracking-tight truncate max-w-[140px]">
            {settings.companyName || "Mainetti IT"}
          </span>
        </div>

        <div className="relative hidden md:block w-72 lg:w-96">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={17} />
          <input 
            ref={searchInputRef}
            type="text"
            value={searchTerm}
            onFocus={() => setIsSearchOpen(true)}
            onChange={(e) => {
              setSearchTerm(e.target.value);
              setIsSearchOpen(true);
            }}
            placeholder="Search assets, IP, MAC, staff, tickets..."
            className="w-full pl-11 pr-14 py-2.5 bg-gray-50 border border-gray-200/70 rounded-2xl text-xs sm:text-sm font-medium focus:bg-white focus:border-mainetti-300 focus:ring-4 focus:ring-mainetti-50 outline-none transition-all"
          />
          {searchTerm ? (
            <button
              type="button"
              onClick={() => {
                setSearchTerm("");
                setIsSearchOpen(false);
              }}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-700 cursor-pointer"
            >
              <X size={14} />
            </button>
          ) : (
            <kbd className="hidden lg:inline-flex items-center gap-0.5 px-1.5 py-0.5 text-[10px] font-mono font-semibold text-gray-400 bg-white border border-gray-200 rounded-md absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none">
              Ctrl K
            </kbd>
          )}

          {isSearchOpen && searchTerm.trim().length > 0 && (
            <>
              <div className="fixed inset-0 z-40" onClick={() => setIsSearchOpen(false)} />
              <div className="absolute top-full left-0 mt-2 w-96 bg-white border border-gray-100 rounded-3xl shadow-2xl p-3 z-50 space-y-1.5 max-h-[360px] overflow-y-auto">
                {searchResults.length === 0 ? (
                  <p className="text-xs text-gray-400 font-medium text-center py-6">
                    No results found for &quot;{searchTerm}&quot;
                  </p>
                ) : (
                  searchResults.map(hit => (
                    <button
                      key={hit.id}
                      type="button"
                      onClick={() => {
                        setSearchTerm("");
                        navigateTo(hit.href);
                      }}
                      className="w-full flex items-center gap-3 p-2.5 rounded-2xl hover:bg-mainetti-50/70 transition-colors text-left cursor-pointer"
                    >
                      <div className="w-8 h-8 rounded-xl bg-gray-100 text-mainetti-800 flex items-center justify-center shrink-0">
                        {hit.kind === "Asset" && <Laptop size={15} />}
                        {hit.kind === "Employee" && <Users size={15} />}
                        {hit.kind === "License" && <FileText size={15} />}
                        {hit.kind === "Ticket" && <Ticket size={15} />}
                        {hit.kind === "Email" && <MailCheck size={15} />}
                        {hit.kind === "Accessory" && <Boxes size={15} />}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-bold text-gray-900 truncate">{hit.title}</p>
                        <p className="text-[11px] text-gray-500 truncate">{hit.subtitle}</p>
                      </div>
                      <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 bg-gray-100 text-gray-600 rounded-lg shrink-0">
                        {hit.kind}
                      </span>
                    </button>
                  ))
                )}
              </div>
            </>
          )}
        </div>
      </div>

      {/* Center/Right Area: Sister Concern Switcher, Notifications & User Profile */}
      <div className="flex items-center gap-2.5 sm:gap-4">
        {/* Sister Concern Switcher Dropdown */}
        <div className="flex items-center gap-1.5 px-3 py-1.5 bg-gray-50 hover:bg-gray-100 border border-gray-200 rounded-2xl transition-all shadow-2xs">
          <Building2 size={16} className="text-mainetti-800 shrink-0" />
          <div className="flex flex-col text-left">
            <span className="text-[9px] font-black uppercase text-gray-400 tracking-wider hidden sm:block">Sister Concern</span>
            <select
              value={activeSisterConcern}
              onChange={(e) => setActiveSisterConcern(e.target.value)}
              className="bg-transparent text-xs font-bold text-gray-800 outline-none cursor-pointer pr-1 truncate max-w-[140px] sm:max-w-[200px]"
              title="Filter by Company / Sister Concern"
            >
              <option value="All">All Sister Concerns</option>
              {(settings.sisterConcerns || []).map((sc) => (
                <option key={sc.id} value={sc.name}>
                  {sc.name} ({sc.code})
                </option>
              ))}
            </select>
          </div>
        </div>
        {/* 1-Click Sidebar Theme Switcher */}
        <button
          type="button"
          onClick={cycleSidebarTheme}
          title={`Switch Sidebar Theme (Current: ${settings.sidebarTheme || "slate"})`}
          className="hidden sm:flex items-center gap-1.5 px-3 py-2 rounded-2xl border border-gray-200 bg-gray-50 hover:bg-mainetti-50 hover:border-mainetti-200 text-xs font-bold text-gray-700 hover:text-mainetti-800 transition-all cursor-pointer"
        >
          <Palette size={15} className="text-mainetti-800 shrink-0" />
          <span className="capitalize hidden xl:inline">{settings.sidebarTheme || "slate"}</span>
        </button>

        {/* Notifications Dropdown */}
        <div className="relative">
          <button 
            onClick={() => {
              setIsNotificationsOpen(prev => !prev);
              setIsProfileOpen(false);
            }}
            aria-label="View notifications"
            className={cn(
              "relative p-2.5 rounded-2xl transition-all cursor-pointer active:scale-95",
              isNotificationsOpen 
                ? "bg-mainetti-50 text-mainetti-800" 
                : "text-gray-500 hover:bg-gray-50 hover:text-gray-800"
            )}
          >
            <Bell size={21} />
            {alerts.length > 0 && (
              <span className="absolute top-1.5 right-1.5 min-w-[18px] h-[18px] bg-red-600 text-white font-black text-[10px] rounded-full flex items-center justify-center px-1 border-2 border-white shadow-xs animate-pulse">
                {alerts.length}
              </span>
            )}
          </button>

          {isNotificationsOpen && (
            <>
              {/* Backdrop */}
              <div 
                className="fixed inset-0 z-40" 
                onClick={() => setIsNotificationsOpen(false)}
              />
              
              {/* Dropdown Menu */}
              <div className="absolute top-full right-0 mt-3 w-80 sm:w-96 bg-white border border-gray-100 rounded-3xl shadow-2xl p-4 z-50 animate-in fade-in zoom-in-95 duration-150">
                <div className="flex items-center justify-between pb-3 border-b border-gray-100 mb-3">
                  <h4 className="font-bold text-gray-900 text-sm flex items-center gap-2">
                    <Bell size={16} className="text-mainetti-800" /> Action & Expiry Alerts
                  </h4>
                  <span className={cn(
                    "text-[10px] font-black uppercase px-2 py-0.5 rounded-full",
                    alerts.length > 0 ? "text-red-700 bg-red-50 border border-red-200" : "text-gray-500 bg-gray-100"
                  )}>
                    {alerts.length} Active
                  </span>
                </div>

                <div className="space-y-2.5 max-h-[320px] overflow-y-auto">
                  {alerts.length === 0 ? (
                    <div className="py-8 text-center text-gray-400 space-y-1">
                      <CheckCircle2 size={24} className="mx-auto text-emerald-500 mb-1" />
                      <p className="text-xs font-bold text-gray-700">All Systems & Warranties Up to Date</p>
                      <p className="text-[11px] text-gray-400">No overdue warranties, maintenance, or license alerts.</p>
                    </div>
                  ) : (
                    alerts.map((alert) => (
                      <div 
                        key={alert.id}
                        onClick={() => navigateTo(alert.link)}
                        className={cn(
                          "p-3 rounded-2xl transition-all cursor-pointer border space-y-1",
                          alert.urgency === "high"
                            ? "bg-red-50/60 hover:bg-red-50 border-red-200/80"
                            : "bg-amber-50/60 hover:bg-amber-50 border-amber-200/80"
                        )}
                      >
                        <p className={cn(
                          "text-[11px] font-black uppercase tracking-wider flex items-center gap-1.5",
                          alert.urgency === "high" ? "text-red-700" : "text-amber-700"
                        )}>
                          {alert.type === "maintenance" ? <Wrench size={13} /> :
                           alert.type === "ticket" ? <Ticket size={13} /> :
                           alert.type === "license" ? <ShieldCheck size={13} /> :
                           alert.type === "email" ? <MailCheck size={13} /> :
                           alert.type === "accessory" ? <Boxes size={13} /> :
                           <AlertTriangle size={13} />}
                          {alert.title}
                        </p>
                        <p className="text-xs text-gray-700 font-medium">
                          {alert.description}
                        </p>
                      </div>
                    ))
                  )}
                </div>

                <div className="pt-3 border-t border-gray-100 mt-3 flex items-center justify-between text-xs font-bold px-1">
                  <button 
                    onClick={() => navigateTo("/audit")}
                    className="text-mainetti-800 hover:text-mainetti-950 transition-colors"
                  >
                    Floor Audit →
                  </button>
                  <button 
                    onClick={() => navigateTo("/tickets")}
                    className="text-gray-500 hover:text-gray-800 transition-colors"
                  >
                    View All Logs
                  </button>
                </div>
              </div>
            </>
          )}
        </div>

        <div className="h-6 w-px bg-gray-200"></div>

        {/* User Account / Profile Menu */}
        <div className="relative">
          {user ? (
            <>
              <button 
                onClick={() => {
                  setIsProfileOpen(prev => !prev);
                  setIsNotificationsOpen(false);
                }}
                aria-label="Open profile menu"
                className={cn(
                  "flex items-center gap-3 p-1.5 rounded-2xl transition-all cursor-pointer active:scale-95",
                  isProfileOpen ? "bg-gray-100" : "hover:bg-gray-50"
                )}
              >
                <div className="w-10 h-10 rounded-2xl bg-mainetti-800 text-white flex items-center justify-center font-black text-sm shadow-md shadow-mainetti-950/25">
                  {userInitials}
                </div>
                <div className="hidden lg:block text-left pr-1">
                  <p className="text-sm font-bold text-gray-900 leading-tight">{userDisplayName}</p>
                  <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest">{isAdmin ? "Administrator" : "Staff"}</p>
                </div>
              </button>

              {isProfileOpen && (
                <>
                  <div 
                    className="fixed inset-0 z-40" 
                    onClick={() => setIsProfileOpen(false)}
                  />
                  <div className="absolute top-full right-0 mt-3 w-64 bg-white border border-gray-100 rounded-3xl shadow-2xl p-2 z-50 animate-in fade-in zoom-in-95 duration-150">
                    <div className="p-3.5 border-b border-gray-100 mb-1">
                      <p className="text-sm font-bold text-gray-900 truncate">{userDisplayName}</p>
                      <p className="text-xs text-gray-400 truncate">{userEmail}</p>
                      <span className="inline-block mt-1 text-[10px] font-black text-mainetti-800 bg-mainetti-50 px-2 py-0.5 rounded-md uppercase tracking-wider">
                        {isAdmin ? "Admin Role" : "User Access"}
                      </span>
                    </div>

                    <button 
                      onClick={() => navigateTo("/settings?tab=security")}
                      className="flex items-center gap-3 w-full px-3.5 py-2.5 text-xs font-bold text-gray-700 hover:bg-mainetti-50/70 hover:text-mainetti-950 rounded-xl transition-all cursor-pointer active:scale-98"
                    >
                      <User size={16} className="text-gray-400" />
                      My Profile
                    </button>

                    <button 
                      onClick={() => navigateTo("/settings")}
                      className="flex items-center gap-3 w-full px-3.5 py-2.5 text-xs font-bold text-gray-700 hover:bg-mainetti-50/70 hover:text-mainetti-950 rounded-xl transition-all cursor-pointer active:scale-98"
                    >
                      <Settings size={16} className="text-gray-400" />
                      Account Settings
                    </button>

                    <div className="h-px bg-gray-100 my-1 mx-2"></div>

                    <button 
                      onClick={handleSignOut}
                      className="flex items-center gap-3 w-full px-3.5 py-2.5 text-xs font-bold text-red-600 hover:bg-red-50 rounded-xl transition-all cursor-pointer active:scale-98"
                    >
                      <LogOut size={16} />
                      Sign Out
                    </button>
                  </div>
                </>
              )}
            </>
          ) : (
            <button 
              onClick={handleSignIn}
              disabled={isSigningIn}
              className="flex items-center gap-2 px-5 py-2.5 bg-mainetti-800 hover:bg-mainetti-900 text-white rounded-2xl font-bold text-xs uppercase tracking-wider transition-all shadow-md shadow-mainetti-950/25 active:scale-95 cursor-pointer disabled:opacity-60"
            >
              <LogIn size={16} className={isSigningIn ? "animate-pulse" : ""} />
              <span>{isSigningIn ? "Signing In..." : "Sign In"}</span>
            </button>
          )}
        </div>
      </div>

      {/* Auth Error Guidance Dialog */}
      {authError && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 sm:p-7 shadow-2xl border border-gray-100 space-y-4">
            <div className="flex items-center justify-between">
              <div className="w-10 h-10 rounded-2xl bg-red-50 text-red-600 flex items-center justify-center font-bold">
                <AlertTriangle size={20} />
              </div>
              <button 
                onClick={clearAuthError}
                className="p-2 text-gray-400 hover:text-gray-700 rounded-xl hover:bg-gray-100 transition-colors cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <div>
              <h3 className="text-base font-black text-gray-900">Sign-In Notice</h3>
              <p className="text-xs text-gray-600 font-medium mt-1.5 leading-relaxed">
                {authError}
              </p>
            </div>

            <div className="pt-2 flex flex-col gap-2">
              <a 
                href="https://console.firebase.google.com/project/ai-studio-applet-webapp-d8fad/authentication/settings" 
                target="_blank" 
                rel="noopener noreferrer"
                className="w-full py-3 px-4 bg-mainetti-800 hover:bg-mainetti-900 text-white rounded-xl font-bold text-xs uppercase tracking-wider text-center transition-all shadow-sm"
              >
                Open Firebase Console Settings
              </a>
              <button 
                onClick={clearAuthError}
                className="w-full py-2.5 px-4 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl font-bold text-xs transition-colors cursor-pointer"
              >
                Got It
              </button>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
