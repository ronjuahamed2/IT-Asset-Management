"use client";

import { Search, Bell, Menu, User, Settings, LogOut, LogIn, X, CheckCircle2, AlertTriangle, ShieldCheck, Building2, Ticket, Wrench, Laptop, Users, FileText, MailCheck, Boxes, Palette, Wifi, Sun, Moon, Terminal, Smartphone } from "lucide-react";
import { useState, useEffect, useMemo, useRef } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { useSettings } from "@/context/SettingsContext";
import { useTheme } from "@/context/ThemeContext";
import { useToast } from "@/context/ToastContext";
import { cn } from "@/lib/utils";
import { collection, onSnapshot } from "@/lib/data-client";
import { db } from "@/lib/firebase";
import BrandLogo from "@/components/BrandLogo";
import CommandPalette from "@/components/CommandPalette";

interface HeaderProps {
  onToggleSidebar: () => void;
}

interface AlertItem {
  id: string;
  type: "warranty" | "license" | "maintenance" | "ticket" | "email" | "accessory" | "isp" | "sim";
  title: string;
  description: string;
  link: string;
  urgency: "high" | "medium";
}

interface SearchHit {
  id: string;
  kind: "Asset" | "Employee" | "License" | "Ticket" | "Email" | "Accessory" | "ISP" | "SIM";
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
  const [searchIsps, setSearchIsps] = useState<any[]>([]);
  const [searchSims, setSearchSims] = useState<any[]>([]);

  const [isCommandOpen, setIsCommandOpen] = useState(false);

  const { user, signIn, logout, isAdmin, authError, clearAuthError } = useAuth();
  const { settings, activeSisterConcern, setActiveSisterConcern, updateSettings } = useSettings();
  const { theme, toggleTheme } = useTheme();
  const { toast } = useToast();
  const router = useRouter();
  const searchInputRef = useRef<HTMLInputElement>(null);

  const cycleSidebarTheme = async () => {
    const order: Array<"slate" | "light" | "burgundy"> = ["slate", "light", "burgundy"];
    const current = (settings.sidebarTheme || "slate") as "slate" | "light" | "burgundy";
    const next = order[(order.indexOf(current) + 1) % order.length];
    try {
      await updateSettings({ sidebarTheme: next });
      toast.info(`Sidebar theme: ${next}`);
    } catch {}
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setIsCommandOpen((prev) => !prev);
      } else if (e.key === "Escape") {
        setIsCommandOpen(false);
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
      setSearchIsps([]);
      setSearchSims([]);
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
        } else if (data.accountType === "User Mailbox" && (data.cynetStatus ?? data.signetStatus) !== "Protected") {
          const cynetVal = data.cynetStatus ?? data.signetStatus ?? "Unprotected";
          emailAlerts.push({
            id: `email-cynet-${data.id}`,
            type: "email",
            title: "Cynet Security Gap",
            description: `${data.email} has Cynet status "${cynetVal}".`,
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

    // 8. ISP Connections outage & renewal alerts + search cache
    const unsubIsps = onSnapshot(collection(db, "isp_connections"), (snapshot) => {
      const ispDocs = snapshot.docs.map(d => ({ id: d.id, ...d.data() } as any));
      setSearchIsps(ispDocs);

      const ispAlerts: AlertItem[] = [];
      ispDocs.forEach((data) => {
        const comp = data.sisterConcern || defaultCompany;
        if (activeSisterConcern !== "All" && comp !== activeSisterConcern) return;

        if (data.status === "Down") {
          ispAlerts.push({
            id: `isp-down-${data.id}`,
            type: "isp",
            title: "ISP Link Down",
            description: `${data.providerName} at ${data.location} (${data.role || "Primary"}) is currently Down.`,
            link: "/internet",
            urgency: "high",
          });
        } else if (data.contractExpiry && data.status !== "Disconnected") {
          const expDate = new Date(data.contractExpiry);
          if (!isNaN(expDate.getTime())) {
            const diffDays = Math.ceil((expDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
            if (diffDays <= 30) {
              ispAlerts.push({
                id: `isp-exp-${data.id}`,
                type: "isp",
                title: diffDays < 0 ? "ISP Contract Expired" : "ISP Renewal Due Soon",
                description: `${data.providerName} (${data.location}) ${diffDays < 0 ? `expired ${Math.abs(diffDays)}d ago` : `expires in ${diffDays}d`}.`,
                link: "/internet",
                urgency: diffDays < 0 ? "high" : "medium",
              });
            }
          }
        }
      });

      setAlerts(prev => [
        ...prev.filter(a => a.type !== "isp"),
        ...ispAlerts.slice(0, 4)
      ]);
    });

    // 9. Corporate SIM cards search cache
    const unsubSims = onSnapshot(collection(db, "sim_cards"), (snapshot) => {
      setSearchSims(snapshot.docs.map(d => ({ id: d.id, ...d.data() } as any)));
    });

    // 10. SIM Over-Limit Billing Review Alerts
    const unsubSimBills = onSnapshot(collection(db, "sim_bills"), (snapshot) => {
      const simAlerts: AlertItem[] = [];
      snapshot.docs.forEach((docSnap) => {
        const data = docSnap.data();
        const comp = data.sisterConcern || defaultCompany;
        if (activeSisterConcern !== "All" && comp !== activeSisterConcern) return;

        const excess = Number(data.excessAmount) || 0;
        if (excess > 0 && data.excessStatus === "Pending Review") {
          simAlerts.push({
            id: `sim-over-${docSnap.id}`,
            type: "sim",
            title: "SIM Credit Limit Exceeded",
            description: `${data.employeeName || data.mobileNumber} (${data.billingMonth}) over limit by ${settings.currency || "BDT"} ${excess.toLocaleString()}.`,
            link: "/sim-cards",
            urgency: "high",
          });
        }
      });

      setAlerts(prev => [
        ...prev.filter(a => a.type !== "sim"),
        ...simAlerts.slice(0, 4)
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
      unsubIsps();
      unsubSims();
      unsubSimBills();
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
        a.hostName?.toLowerCase().includes(q) ||
        a.category?.toLowerCase().includes(q) ||
        a.ipAddress?.toLowerCase().includes(q) ||
        a.macAddress?.toLowerCase().includes(q) ||
        a.rackPort?.toLowerCase().includes(q) ||
        a.location?.toLowerCase().includes(q)
      )
      .slice(0, 5)
      .forEach(a => {
        const netParts = [
          a.hostName ? `Host: ${a.hostName}` : "",
          a.ipAddress ? `IP: ${a.ipAddress}` : "",
          a.macAddress ? `MAC: ${a.macAddress}` : "",
          a.rackPort ? a.rackPort : "",
        ].filter(Boolean);
        hits.push({
          id: `asset-${a.id}`,
          kind: "Asset",
          title: a.name,
          subtitle: `SN: ${a.serialNumber} · ${a.status}${netParts.length ? ` · ${netParts.join(" · ")}` : ""}`,
          href: `/assets?search=${encodeURIComponent(a.hostName || a.serialNumber || a.name)}`
        });
      });

    searchEmployees
      .filter(e =>
        e.name?.toLowerCase().includes(q) ||
        e.email?.toLowerCase().includes(q) ||
        e.phone?.toLowerCase().includes(q) ||
        e.employeeId?.toLowerCase().includes(q)
      )
      .slice(0, 3)
      .forEach(e => hits.push({
        id: `emp-${e.id}`,
        kind: "Employee",
        title: e.name,
        subtitle: `${e.department || "Staff"}${e.phone ? ` · ${e.phone}` : ""} · ${e.email}`,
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
        subtitle: `Duo: ${em.duoStatus} • Cynet: ${em.cynetStatus ?? em.signetStatus ?? "Unprotected"} • VPN: ${em.vpnStatus || "Not Enrolled"}`,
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

    searchIsps
      .filter(isp =>
        isp.providerName?.toLowerCase().includes(q) ||
        isp.connectionLabel?.toLowerCase().includes(q) ||
        isp.location?.toLowerCase().includes(q) ||
        isp.publicIp?.toLowerCase().includes(q) ||
        isp.circuitId?.toLowerCase().includes(q) ||
        isp.routerMac?.toLowerCase().includes(q)
      )
      .slice(0, 3)
      .forEach(isp => {
        hits.push({
          id: `isp-${isp.id}`,
          kind: "ISP",
          title: `${isp.providerName}${isp.connectionLabel ? ` (${isp.connectionLabel})` : ""}`,
          subtitle: `${isp.location} · ${isp.bandwidth || isp.connectionType}${isp.publicIp ? ` · ${isp.publicIp}` : ""} · ${isp.status}`,
          href: "/internet"
        });
      });

      searchSims
        .filter(sim =>
          sim.mobileNumber?.toLowerCase().includes(q) ||
          sim.employeeName?.toLowerCase().includes(q) ||
          sim.operator?.toLowerCase().includes(q) ||
          sim.department?.toLowerCase().includes(q) ||
          sim.sisterConcern?.toLowerCase().includes(q)
        )
        .slice(0, 3)
        .forEach(sim => {
          hits.push({
            id: `sim-${sim.id}`,
            kind: "SIM",
            title: `${sim.mobileNumber}${sim.employeeName ? ` — ${sim.employeeName}` : ""}`,
            subtitle: `${sim.operator || "SIM"} · Limit: ${settings.currency || "BDT"} ${(Number(sim.creditLimit) || 0).toLocaleString()} · ${sim.status}`,
            href: "/sim-cards",
          });
        });

    return hits;
  }, [searchTerm, searchAssets, searchEmployees, searchLicenses, searchTickets, searchEmails, searchAccessories, searchIsps, searchSims, settings.currency]);

  const allPaletteRecords: SearchHit[] = useMemo(() => {
    const hits: SearchHit[] = [];
    searchIsps.forEach((isp) =>
      hits.push({
        id: `isp-${isp.id}`,
        kind: "ISP",
        title: `${isp.providerName}${isp.connectionLabel ? ` (${isp.connectionLabel})` : ""}`,
        subtitle: `${isp.location} · ${isp.bandwidth || isp.connectionType}${isp.publicIp ? ` · ${isp.publicIp}` : ""} · ${isp.status}`,
        href: "/internet",
      })
    );
    searchSims.forEach((sim) =>
      hits.push({
        id: `sim-${sim.id}`,
        kind: "SIM",
        title: `${sim.mobileNumber}${sim.employeeName ? ` — ${sim.employeeName}` : ""}`,
        subtitle: `${sim.operator || "SIM"} · Limit: ${(Number(sim.creditLimit) || 0).toLocaleString()} · ${sim.status}`,
        href: "/sim-cards",
      })
    );
    searchAssets.forEach((a) =>
      hits.push({
        id: `asset-${a.id}`,
        kind: "Asset",
        title: a.name,
        subtitle: `SN: ${a.serialNumber || "N/A"}${a.hostName ? ` · Host: ${a.hostName}` : ""} · ${a.status}${a.ipAddress ? ` · ${a.ipAddress}` : ""}`,
        href: `/assets?search=${encodeURIComponent(a.serialNumber || a.name)}`,
      })
    );
    searchEmployees.forEach((e) =>
      hits.push({
        id: `emp-${e.id}`,
        kind: "Employee",
        title: e.name,
        subtitle: `${e.department || "Staff"} · ${e.email}`,
        href: "/employees",
      })
    );
    searchTickets.forEach((t) =>
      hits.push({
        id: `tkt-${t.id}`,
        kind: "Ticket",
        title: t.title,
        subtitle: `${t.ticketNumber || "Ticket"} · ${t.status}`,
        href: "/tickets",
      })
    );
    return hits;
  }, [searchAssets, searchEmployees, searchTickets, searchIsps, searchSims]);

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
    <>
    <header className="h-16 sm:h-20 bg-white dark:bg-slate-900 border-b border-gray-100 dark:border-slate-800 flex items-center justify-between px-4 sm:px-6 lg:px-8 sticky top-0 z-30 transition-colors">
      {/* Left Area: Mobile Hamburger Button & Quick Search */}
      <div className="flex items-center gap-3">
        <button 
          onClick={onToggleSidebar}
          aria-label="Open Navigation Menu"
          className="p-2.5 text-gray-600 dark:text-slate-300 hover:text-mainetti-800 hover:bg-mainetti-50 dark:hover:bg-slate-800 active:bg-mainetti-100 rounded-xl transition-all lg:hidden active:scale-95 cursor-pointer"
        >
          <Menu size={22} />
        </button>

        <div className="flex items-center gap-2.5 lg:hidden min-w-0">
          <div className="w-8 h-8 flex items-center justify-center overflow-hidden shrink-0 bg-transparent">
            <BrandLogo size={30} tone="auto" />
          </div>
          <span className="text-sm font-bold text-gray-900 dark:text-white tracking-tight truncate max-w-[150px] sm:max-w-[220px]">
            {settings.companyName || "Mainetti IT"}
          </span>
        </div>

        <div className="relative hidden md:block w-72 lg:w-96">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
          <input 
            ref={searchInputRef}
            type="text"
            value={searchTerm}
            onFocus={() => setIsSearchOpen(true)}
            onChange={(e) => {
              setSearchTerm(e.target.value);
              setIsSearchOpen(true);
            }}
            placeholder="Search assets, IP, MAC, ISP, staff..."
            className="w-full pl-10 pr-20 py-2 bg-gray-50 dark:bg-slate-950 border border-gray-200/80 dark:border-slate-800 rounded-xl text-xs sm:text-sm font-medium text-gray-900 dark:text-slate-100 focus:bg-white dark:focus:bg-slate-900 focus:border-mainetti-300 focus:ring-2 focus:ring-mainetti-50 dark:focus:ring-mainetti-900/30 outline-none transition-all"
          />
          {searchTerm ? (
            <button
              type="button"
              onClick={() => {
                setSearchTerm("");
                setIsSearchOpen(false);
              }}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-700 dark:hover:text-slate-200 cursor-pointer"
            >
              <X size={14} />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setIsCommandOpen(true)}
              title="Open Command Palette (Ctrl + K)"
              className="hidden lg:inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-mono font-semibold text-gray-500 dark:text-slate-300 bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-md absolute right-2.5 top-1/2 -translate-y-1/2 hover:border-mainetti-300 cursor-pointer"
            >
              <Terminal size={10} />
              <span>Ctrl K</span>
            </button>
          )}

          {isSearchOpen && searchTerm.trim().length > 0 && (
            <>
              <div className="fixed inset-0 z-40" onClick={() => setIsSearchOpen(false)} />
              <div className="absolute top-full left-0 mt-2 w-96 bg-white dark:bg-slate-900 border border-gray-100 dark:border-slate-800 rounded-2xl shadow-2xl p-3 z-50 space-y-1.5 max-h-[360px] overflow-y-auto">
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
                      className="w-full flex items-center gap-3 p-2.5 rounded-xl hover:bg-mainetti-50/70 dark:hover:bg-slate-800 transition-colors text-left cursor-pointer"
                    >
                      <div className="w-8 h-8 rounded-xl bg-gray-100 dark:bg-slate-800 text-mainetti-800 dark:text-rose-400 flex items-center justify-center shrink-0">
                        {hit.kind === "Asset" && <Laptop size={15} />}
                        {hit.kind === "Employee" && <Users size={15} />}
                        {hit.kind === "License" && <FileText size={15} />}
                        {hit.kind === "Ticket" && <Ticket size={15} />}
                        {hit.kind === "Email" && <MailCheck size={15} />}
                        {hit.kind === "Accessory" && <Boxes size={15} />}
                        {hit.kind === "ISP" && <Wifi size={15} />}
                        {hit.kind === "SIM" && <Smartphone size={15} />}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-bold text-gray-900 dark:text-slate-100 truncate">{hit.title}</p>
                        <p className="text-[11px] text-gray-500 dark:text-slate-400 truncate">{hit.subtitle}</p>
                      </div>
                      <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 bg-gray-100 dark:bg-slate-800 text-gray-600 dark:text-slate-300 rounded-md shrink-0">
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
        <div className="flex items-center gap-1.5 px-3 py-1.5 bg-gray-50 dark:bg-slate-950 hover:bg-gray-100 dark:hover:bg-slate-800 border border-gray-200 dark:border-slate-800 rounded-xl transition-all shadow-2xs">
          <Building2 size={15} className="text-mainetti-800 dark:text-rose-400 shrink-0" />
          <div className="flex flex-col text-left">
            <span className="text-[9px] font-bold uppercase text-gray-400 tracking-wider hidden sm:block">Sister Concern</span>
            <select
              value={activeSisterConcern}
              onChange={(e) => setActiveSisterConcern(e.target.value)}
              className="bg-transparent text-xs font-bold text-gray-800 dark:text-slate-100 outline-none cursor-pointer pr-1 truncate max-w-[140px] sm:max-w-[200px]"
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

        {/* Dark / Light Workspace Theme Toggle */}
        <button
          type="button"
          onClick={() => {
            toggleTheme();
            toast.info(theme === "dark" ? "Light Mode Enabled" : "Dark Mode Enabled");
          }}
          title={theme === "dark" ? "Switch to Light Mode" : "Switch to Dark Mode"}
          aria-label="Toggle Dark Mode"
          className="p-2 rounded-xl border border-gray-200 dark:border-slate-800 bg-gray-50 dark:bg-slate-950 hover:bg-mainetti-50 dark:hover:bg-slate-800 text-gray-700 dark:text-amber-300 transition-all cursor-pointer"
        >
          {theme === "dark" ? <Sun size={16} /> : <Moon size={16} />}
        </button>

        {/* TUI Command Palette Trigger (Mobile / Quick Click) */}
        <button
          type="button"
          onClick={() => setIsCommandOpen(true)}
          title="Command Palette (Ctrl + K)"
          aria-label="Open Command Palette"
          className="p-2 rounded-xl border border-gray-200 dark:border-slate-800 bg-gray-50 dark:bg-slate-950 hover:bg-mainetti-50 dark:hover:bg-slate-800 text-gray-700 dark:text-slate-300 transition-all cursor-pointer md:hidden"
        >
          <Terminal size={16} />
        </button>

        {/* 1-Click Sidebar Theme Switcher */}
        <button
          type="button"
          onClick={cycleSidebarTheme}
          title={`Switch Sidebar Theme (Current: ${settings.sidebarTheme || "slate"})`}
          className="hidden sm:flex items-center gap-1.5 px-3 py-2 rounded-xl border border-gray-200 dark:border-slate-800 bg-gray-50 dark:bg-slate-950 hover:bg-mainetti-50 dark:hover:bg-slate-800 hover:border-mainetti-200 text-xs font-semibold text-gray-700 dark:text-slate-200 hover:text-mainetti-800 transition-all cursor-pointer"
        >
          <Palette size={15} className="text-mainetti-800 dark:text-rose-400 shrink-0" />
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
              "relative p-2.5 rounded-xl transition-all cursor-pointer active:scale-95",
              isNotificationsOpen 
                ? "bg-mainetti-50 dark:bg-slate-800 text-mainetti-800 dark:text-rose-400" 
                : "text-gray-500 dark:text-slate-400 hover:bg-gray-50 dark:hover:bg-slate-800 hover:text-gray-800 dark:hover:text-slate-100"
            )}
          >
            <Bell size={20} />
            {alerts.length > 0 && (
              <span className="absolute top-1.5 right-1.5 min-w-[18px] h-[18px] bg-red-600 text-white font-bold text-[10px] rounded-full flex items-center justify-center px-1 border-2 border-white dark:border-slate-900 shadow-xs tabular-nums">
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
              <div className="absolute top-full right-0 mt-3 w-80 sm:w-96 bg-white dark:bg-slate-900 border border-gray-100 dark:border-slate-800 rounded-2xl shadow-2xl p-4 z-50 animate-in fade-in zoom-in-95 duration-150">
                <div className="flex items-center justify-between pb-3 border-b border-gray-100 dark:border-slate-800 mb-3">
                  <h4 className="font-bold text-gray-900 dark:text-slate-100 text-sm flex items-center gap-2">
                    <Bell size={16} className="text-mainetti-800 dark:text-rose-400" /> Action & Expiry Alerts
                  </h4>
                  <span className={cn(
                    "text-[10px] font-bold uppercase px-2 py-0.5 rounded-md tabular-nums",
                    alerts.length > 0 ? "text-red-700 dark:text-rose-300 bg-red-50 dark:bg-rose-950/50 border border-red-200 dark:border-rose-900" : "text-gray-500 dark:text-slate-400 bg-gray-100 dark:bg-slate-800"
                  )}>
                    {alerts.length} Active
                  </span>
                </div>

                <div className="space-y-2.5 max-h-[320px] overflow-y-auto">
                  {alerts.length === 0 ? (
                    <div className="py-8 text-center text-gray-400 space-y-1">
                      <CheckCircle2 size={24} className="mx-auto text-emerald-500 mb-1" />
                      <p className="text-xs font-bold text-gray-700 dark:text-slate-200">All Systems & Warranties Up to Date</p>
                      <p className="text-[11px] text-gray-400">No overdue warranties, maintenance, or license alerts.</p>
                    </div>
                  ) : (
                    alerts.map((alert) => (
                      <div 
                        key={alert.id}
                        onClick={() => navigateTo(alert.link)}
                        className={cn(
                          "p-3 rounded-xl transition-all cursor-pointer border space-y-1",
                          alert.urgency === "high"
                            ? "bg-red-50/60 dark:bg-rose-950/30 hover:bg-red-50 dark:hover:bg-rose-950/50 border-red-200/80 dark:border-rose-900/60"
                            : "bg-amber-50/60 dark:bg-amber-950/30 hover:bg-amber-50 dark:hover:bg-amber-950/50 border-amber-200/80 dark:border-amber-900/60"
                        )}
                      >
                        <p className={cn(
                          "text-[11px] font-bold uppercase tracking-wider flex items-center gap-1.5",
                          alert.urgency === "high" ? "text-red-700 dark:text-rose-300" : "text-amber-700 dark:text-amber-300"
                        )}>
                          {alert.type === "maintenance" ? <Wrench size={13} /> :
                           alert.type === "ticket" ? <Ticket size={13} /> :
                           alert.type === "license" ? <ShieldCheck size={13} /> :
                           alert.type === "email" ? <MailCheck size={13} /> :
                           alert.type === "accessory" ? <Boxes size={13} /> :
                           alert.type === "isp" ? <Wifi size={13} /> :
                           alert.type === "sim" ? <Smartphone size={13} /> :
                           <AlertTriangle size={13} />}
                          {alert.title}
                        </p>
                        <p className="text-xs text-gray-700 dark:text-slate-300 font-medium">
                          {alert.description}
                        </p>
                      </div>
                    ))
                  )}
                </div>

                <div className="pt-3 border-t border-gray-100 dark:border-slate-800 mt-3 flex items-center justify-between text-xs font-bold px-1">
                  <button 
                    onClick={() => navigateTo("/audit")}
                    className="text-mainetti-800 dark:text-rose-400 hover:text-mainetti-950 dark:hover:text-rose-300 transition-colors cursor-pointer"
                  >
                    Floor Audit →
                  </button>
                  <button 
                    onClick={() => navigateTo("/tickets")}
                    className="text-gray-500 dark:text-slate-400 hover:text-gray-800 dark:hover:text-slate-200 transition-colors cursor-pointer"
                  >
                    View All Logs
                  </button>
                </div>
              </div>
            </>
          )}
        </div>

        <div className="h-6 w-px bg-gray-200 dark:bg-slate-800"></div>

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
                  "flex items-center gap-3 p-1.5 rounded-xl transition-all cursor-pointer active:scale-95",
                  isProfileOpen ? "bg-gray-100 dark:bg-slate-800" : "hover:bg-gray-50 dark:hover:bg-slate-800"
                )}
              >
                <div className="w-9 h-9 rounded-xl bg-mainetti-800 text-white flex items-center justify-center font-bold text-sm shadow-md shadow-mainetti-950/25">
                  {userInitials}
                </div>
                <div className="hidden lg:block text-left pr-1">
                  <p className="text-sm font-bold text-gray-900 dark:text-slate-100 leading-tight">{userDisplayName}</p>
                  <p className="text-[10px] font-semibold text-gray-400 uppercase tracking-widest">{isAdmin ? "Administrator" : "Staff"}</p>
                </div>
              </button>

              {isProfileOpen && (
                <>
                  <div 
                    className="fixed inset-0 z-40" 
                    onClick={() => setIsProfileOpen(false)}
                  />
                  <div className="absolute top-full right-0 mt-3 w-64 bg-white dark:bg-slate-900 border border-gray-100 dark:border-slate-800 rounded-2xl shadow-2xl p-2 z-50 animate-in fade-in zoom-in-95 duration-150">
                    <div className="p-3.5 border-b border-gray-100 dark:border-slate-800 mb-1">
                      <p className="text-sm font-bold text-gray-900 dark:text-slate-100 truncate">{userDisplayName}</p>
                      <p className="text-xs text-gray-400 truncate">{userEmail}</p>
                      <div className="flex items-center gap-1.5 mt-1.5 flex-wrap">
                        <span className="inline-block text-[10px] font-bold text-mainetti-800 dark:text-rose-300 bg-mainetti-50 dark:bg-rose-950/50 px-2 py-0.5 rounded-md uppercase tracking-wider">
                          {isAdmin ? "Admin Role" : "User Access"}
                        </span>
                        {(user as any)?.twoFactorEnabled && (
                          <span className="inline-block text-[10px] font-bold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-900 px-2 py-0.5 rounded-md uppercase tracking-wider">
                            2FA Active
                          </span>
                        )}
                      </div>
                    </div>

                    <button 
                      onClick={() => navigateTo("/settings?tab=security")}
                      className="flex items-center gap-3 w-full px-3.5 py-2.5 text-xs font-bold text-gray-700 dark:text-slate-200 hover:bg-mainetti-50/70 dark:hover:bg-slate-800 hover:text-mainetti-950 dark:hover:text-white rounded-xl transition-all cursor-pointer active:scale-98"
                    >
                      <ShieldCheck size={16} className="text-emerald-600 dark:text-emerald-400" />
                      Password &amp; 2FA Security
                    </button>

                    <button 
                      onClick={() => navigateTo("/settings")}
                      className="flex items-center gap-3 w-full px-3.5 py-2.5 text-xs font-bold text-gray-700 dark:text-slate-200 hover:bg-mainetti-50/70 dark:hover:bg-slate-800 hover:text-mainetti-950 dark:hover:text-white rounded-xl transition-all cursor-pointer active:scale-98"
                    >
                      <Settings size={16} className="text-gray-400" />
                      Account Settings
                    </button>

                    <div className="h-px bg-gray-100 dark:bg-slate-800 my-1 mx-2"></div>

                    <button 
                      onClick={handleSignOut}
                      className="flex items-center gap-3 w-full px-3.5 py-2.5 text-xs font-bold text-red-600 dark:text-rose-400 hover:bg-red-50 dark:hover:bg-rose-950/40 rounded-xl transition-all cursor-pointer active:scale-98"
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
              className="flex items-center gap-2 px-5 py-2.5 bg-mainetti-800 hover:bg-mainetti-900 text-white rounded-xl font-bold text-xs uppercase tracking-wider transition-all shadow-md shadow-mainetti-950/25 active:scale-95 cursor-pointer disabled:opacity-60"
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
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-md w-full p-6 sm:p-7 shadow-2xl border border-gray-100 dark:border-slate-800 space-y-4">
            <div className="flex items-center justify-between">
              <div className="w-10 h-10 rounded-xl bg-red-50 dark:bg-rose-950/50 text-red-600 dark:text-rose-400 flex items-center justify-center font-bold">
                <AlertTriangle size={20} />
              </div>
              <button 
                onClick={clearAuthError}
                className="p-2 text-gray-400 hover:text-gray-700 dark:hover:text-slate-200 rounded-xl hover:bg-gray-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <div>
              <h3 className="text-base font-bold text-gray-900 dark:text-slate-100">Sign-In Notice</h3>
              <p className="text-xs text-gray-600 dark:text-slate-300 font-medium mt-1.5 leading-relaxed">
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
    <CommandPalette
      isOpen={isCommandOpen}
      onClose={() => setIsCommandOpen(false)}
      records={allPaletteRecords}
    />
    </>
  );
}
