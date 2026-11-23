"use client";

import { useState, useEffect, useMemo } from "react";
import {
  Package,
  Users,
  FileText,
  AlertCircle,
  ShieldCheck,
  LifeBuoy,
  CheckCircle2,
  FileSpreadsheet,
  AlertTriangle,
  Wrench,
  ClipboardCheck,
  ArrowRight,
  Clock,
  FileSignature,
  MailCheck,
  Boxes,
  Pencil,
  Loader2,
  Plus,
  QrCode,
  Wifi,
  WifiOff,
  Banknote,
  TrendingUp,
} from "lucide-react";
import Card from "@/components/Card";
import Modal from "@/components/Modal";
import AssetForm from "@/components/AssetForm";
import LicenseForm from "@/components/LicenseForm";
import BrandLogo from "@/components/BrandLogo";
import { formatPortalSubtitle, matchesSisterConcern } from "@/lib/utils";
import { useRouter } from "next/navigation";
import { useSettings } from "@/context/SettingsContext";
import { useAuth } from "@/context/AuthContext";
import { useTheme } from "@/context/ThemeContext";
import { useToast } from "@/context/ToastContext";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import {
  collection,
  onSnapshot,
  query,
  orderBy,
  limit,
} from "@/lib/data-client";
import { db } from "@/lib/firebase";
import { handleFirestoreError, OperationType } from "@/lib/firestore-errors";

const CATEGORY_COLORS = [
  "#851435",
  "#0f172a",
  "#059669",
  "#0284c7",
  "#d97706",
  "#64748b",
];

function parseAnyDate(val: any): Date | null {
  if (!val) return null;
  if (val instanceof Date) return isNaN(val.getTime()) ? null : val;
  if (typeof val === "object" && typeof val.toDate === "function") {
    const d = val.toDate();
    return isNaN(d.getTime()) ? null : d;
  }
  if (typeof val === "object" && typeof val.seconds === "number") {
    const d = new Date(val.seconds * 1000);
    return isNaN(d.getTime()) ? null : d;
  }
  const parsed = new Date(val);
  return isNaN(parsed.getTime()) ? null : parsed;
}

export default function Dashboard() {
  const router = useRouter();
  const { settings, formatDate, formatCurrency, activeSisterConcern, updateSettings } = useSettings();
  const { user, signIn, canEdit } = useAuth();
  const { theme } = useTheme();
  const { toast } = useToast();

  const [assetsList, setAssetsList] = useState<any[]>([]);
  const [licensesList, setLicensesList] = useState<any[]>([]);
  const [maintenanceList, setMaintenanceList] = useState<any[]>([]);
  const [ticketsList, setTicketsList] = useState<any[]>([]);
  const [supportLogsList, setSupportLogsList] = useState<any[]>([]);
  const [auditsList, setAuditsList] = useState<any[]>([]);
  const [slipsList, setSlipsList] = useState<any[]>([]);
  const [emailsList, setEmailsList] = useState<any[]>([]);
  const [accessoriesList, setAccessoriesList] = useState<any[]>([]);
  const [ispList, setIspList] = useState<any[]>([]);
  const [ispDowntimeList, setIspDowntimeList] = useState<any[]>([]);
  const [activities, setActivities] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalType, setModalType] = useState<"asset" | "license" | null>(null);

  // Quick Brand Rename Modal
  const [isBrandModalOpen, setIsBrandModalOpen] = useState(false);
  const [brandNameInput, setBrandNameInput] = useState("");
  const [brandSubtitleInput, setBrandSubtitleInput] = useState("");
  const [brandTaglineInput, setBrandTaglineInput] = useState("");
  const [savingBrand, setSavingBrand] = useState(false);

  const defaultCompany =
    settings.sisterConcerns?.[0]?.name ||
    settings.companyName ||
    "Mainetti Bangladesh Ltd.";

  useEffect(() => {
    setLoading(true);

    const activityQuery = query(
      collection(db, "asset_history"),
      orderBy("timestamp", "desc"),
      limit(10)
    );

    const unsubscribeActivities = onSnapshot(
      activityQuery,
      (snapshot) => {
        setActivities(snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() })));
      },
      (error) => handleFirestoreError(error, OperationType.GET, "asset_history")
    );

    const unsubscribeAssets = onSnapshot(
      collection(db, "assets"),
      (snapshot) => {
        setAssetsList(snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() })));
        setLoading(false);
      },
      (error) => handleFirestoreError(error, OperationType.GET, "assets")
    );

    const unsubscribeLicenses = onSnapshot(
      collection(db, "licenses"),
      (snapshot) => {
        setLicensesList(snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() })));
      },
      (error) => handleFirestoreError(error, OperationType.GET, "licenses")
    );

    const unsubscribeMaintenance = onSnapshot(
      collection(db, "maintenance"),
      (snapshot) => {
        setMaintenanceList(snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() })));
      },
      (error) => handleFirestoreError(error, OperationType.GET, "maintenance")
    );

    const unsubscribeTickets = onSnapshot(
      collection(db, "tickets"),
      (snapshot) => {
        setTicketsList(snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() })));
      },
      (error) => handleFirestoreError(error, OperationType.GET, "tickets")
    );

    const unsubscribeSupport = onSnapshot(
      collection(db, "support_logs"),
      (snapshot) => {
        setSupportLogsList(snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() })));
      },
      (error) => handleFirestoreError(error, OperationType.GET, "support_logs")
    );

    const unsubscribeAudits = onSnapshot(
      collection(db, "asset_audits"),
      (snapshot) => {
        setAuditsList(snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() })));
      },
      (error) => console.warn("asset_audits listener:", error)
    );

    const unsubscribeSlips = onSnapshot(
      collection(db, "handover_slips"),
      (snapshot) => {
        setSlipsList(snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() })));
      },
      (error) => console.warn("handover_slips listener:", error)
    );

    const unsubscribeEmails = onSnapshot(
      collection(db, "email_accounts"),
      (snapshot) => {
        setEmailsList(snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() })));
      },
      (error) => console.warn("email_accounts listener:", error)
    );

    const unsubscribeAccessories = onSnapshot(
      collection(db, "accessories"),
      (snapshot) => {
        setAccessoriesList(snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() })));
      },
      (error) => console.warn("accessories listener:", error)
    );

    const unsubscribeIsp = onSnapshot(
      collection(db, "isp_connections"),
      (snapshot) => {
        setIspList(snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() })));
      },
      (error) => console.warn("isp_connections listener:", error)
    );

    const unsubscribeIspDowntime = onSnapshot(
      collection(db, "isp_downtime_logs"),
      (snapshot) => {
        setIspDowntimeList(snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() })));
      },
      (error) => console.warn("isp_downtime_logs listener:", error)
    );

    return () => {
      unsubscribeActivities();
      unsubscribeAssets();
      unsubscribeLicenses();
      unsubscribeMaintenance();
      unsubscribeTickets();
      unsubscribeSupport();
      unsubscribeAudits();
      unsubscribeSlips();
      unsubscribeEmails();
      unsubscribeAccessories();
      unsubscribeIsp();
      unsubscribeIspDowntime();
    };
  }, []);

  const matchesConcern = (itemSisterConcern?: string) => {
    return matchesSisterConcern(itemSisterConcern, activeSisterConcern, defaultCompany);
  };

  const filteredAssets = useMemo(
    () => assetsList.filter((a) => matchesConcern(a.sisterConcern)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [assetsList, activeSisterConcern, defaultCompany]
  );

  const filteredLicenses = useMemo(
    () => licensesList.filter((l) => matchesConcern(l.sisterConcern)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [licensesList, activeSisterConcern, defaultCompany]
  );

  const filteredTickets = useMemo(
    () => ticketsList.filter((t) => matchesConcern(t.sisterConcern)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [ticketsList, activeSisterConcern, defaultCompany]
  );

  const filteredEmails = useMemo(
    () => emailsList.filter((e) => matchesConcern(e.sisterConcern)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [emailsList, activeSisterConcern, defaultCompany]
  );

  const filteredAccessories = useMemo(
    () => accessoriesList.filter((acc) => matchesConcern(acc.sisterConcern)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [accessoriesList, activeSisterConcern, defaultCompany]
  );

  const filteredIsps = useMemo(
    () => ispList.filter((isp) => matchesConcern(isp.sisterConcern)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [ispList, activeSisterConcern, defaultCompany]
  );

  const filteredIspLogs = useMemo(
    () => ispDowntimeList.filter((log) => matchesConcern(log.sisterConcern)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [ispDowntimeList, activeSisterConcern, defaultCompany]
  );

  const filteredMaintenance = useMemo(() => {
    const assetIds = new Set(filteredAssets.map((a) => a.id));
    return maintenanceList.filter(
      (m) =>
        activeSisterConcern === "All" ||
        matchesConcern(m.sisterConcern || m.asset?.sisterConcern) ||
        (m.assetId && assetIds.has(m.assetId))
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [maintenanceList, filteredAssets, activeSisterConcern, defaultCompany]);

  const stats = useMemo(() => {
    const now = new Date();
    const firstDayOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const assignedCount = filteredAssets.filter((a) => a.status === "Deployed").length;
    const repairCount = filteredAssets.filter((a) => a.status === "In Repair").length;
    const totalSeatsUsed = filteredLicenses.reduce(
      (sum, l) => sum + (Array.isArray(l.assignedUsers) ? l.assignedUsers.length : Number(l.installations || 0)),
      0
    );
    const supportThisMonth = supportLogsList.filter((s) => {
      const created = parseAnyDate(s.createdAt);
      return created && created >= firstDayOfMonth;
    }).length;

    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const auditedLast30 = filteredAssets.filter((a) => {
      const audited = parseAnyDate(a.lastAuditedAt);
      return audited && audited >= thirtyDaysAgo;
    }).length;

    const activeMailboxes = filteredEmails.filter(
      (e) => e.accountStatus === "Active" && e.accountType === "User Mailbox"
    );
    const duoSecuredCount = activeMailboxes.filter(
      (e) => e.duoStatus === "Enrolled" && (e.cynetStatus ?? e.signetStatus) === "Protected"
    ).length;

    const ispActiveCount = filteredIsps.filter((i) => i.status === "Active").length;
    const ispDownCount = filteredIsps.filter((i) => i.status === "Down").length;
    const ispMonthlySpend = filteredIsps
      .filter((i) => i.status !== "Disconnected")
      .reduce((acc, i) => acc + (Number(i.monthlyCost) || 0), 0);

    const thirtyDaysAgoMs = Date.now() - 30 * 24 * 60 * 60 * 1000;
    const total30dMins = 30 * 24 * 60;
    let ispAvgUptime = 100;
    if (filteredIsps.length > 0) {
      const perLine = filteredIsps.map((conn) => {
        const downMins = filteredIspLogs
          .filter((l) => l.connectionId === conn.id)
          .reduce((sum, l) => {
            const st = new Date(l.startedAt || 0).getTime();
            if (isNaN(st) || st < thirtyDaysAgoMs) return sum;
            const mins = l.status === "Resolved" && l.durationMinutes > 0
              ? Number(l.durationMinutes)
              : Math.max(0, Math.round(((l.restoredAt ? new Date(l.restoredAt).getTime() : Date.now()) - st) / 60000));
            return sum + mins;
          }, 0);
        return ((total30dMins - Math.min(total30dMins, downMins)) / total30dMins) * 100;
      });
      ispAvgUptime = Number((perLine.reduce((a, b) => a + b, 0) / perLine.length).toFixed(2));
    }

    const hardwarePortfolioValue = filteredAssets
      .filter((a) => a.status !== "Archived")
      .reduce((acc, a) => acc + (Number(a.purchaseCost) || 0), 0);

    const annualLicenseSpend = filteredLicenses.reduce((acc, l) => acc + (Number(l.cost) || 0), 0);
    const monthlyEmailSpend = filteredEmails
      .filter((e) => e.accountStatus === "Active")
      .reduce((acc, e) => acc + (Number(e.monthlyCost) || 0), 0);
    const monthlySoftwareAndMailOpEx = monthlyEmailSpend + annualLicenseSpend / 12;
    const totalMonthlyOpEx = ispMonthlySpend + monthlySoftwareAndMailOpEx;

    return {
      assetCount: filteredAssets.length,
      assignedCount,
      repairCount,
      licenseCount: filteredLicenses.length,
      totalSeatsUsed,
      supportCount: supportThisMonth,
      auditedLast30,
      signedSlipsCount: slipsList.length,
      auditEventsCount: auditsList.length,
      emailTotalCount: filteredEmails.length,
      duoCynetCompliantCount: duoSecuredCount,
      activeMailboxCount: activeMailboxes.length,
      ispTotalCount: filteredIsps.length,
      ispActiveCount,
      ispDownCount,
      ispMonthlySpend,
      ispAvgUptime,
      hardwarePortfolioValue,
      annualLicenseSpend,
      monthlySoftwareAndMailOpEx,
      totalMonthlyOpEx,
    };
  }, [filteredAssets, filteredLicenses, filteredEmails, filteredIsps, filteredIspLogs, supportLogsList, slipsList.length, auditsList.length]);

  // Real cumulative 6-month growth analytics
  const chartData = useMemo(() => {
    const months: { label: string; endOfMonth: Date }[] = [];
    const now = new Date();
    for (let i = 5; i >= 0; i--) {
      const monthDate = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const endOfMonth = new Date(monthDate.getFullYear(), monthDate.getMonth() + 1, 0, 23, 59, 59, 999);
      months.push({
        label: monthDate.toLocaleDateString("en-US", { month: "short" }),
        endOfMonth,
      });
    }

    return months.map(({ label, endOfMonth }) => {
      const assetsUpToMonth = filteredAssets.filter((a) => {
        const d = parseAnyDate(a.purchaseDate) || parseAnyDate(a.createdAt);
        return d ? d <= endOfMonth : true;
      }).length;

      const licensesUpToMonth = filteredLicenses.filter((l) => {
        const d = parseAnyDate(l.purchaseDate) || parseAnyDate(l.createdAt);
        return d ? d <= endOfMonth : true;
      }).length;

      return {
        name: label,
        assets: assetsUpToMonth,
        licenses: licensesUpToMonth,
      };
    });
  }, [filteredAssets, filteredLicenses]);

  // Real category distribution
  const distributionData = useMemo(() => {
    const counts: Record<string, number> = {};
    filteredAssets.forEach((asset) => {
      const cat = (asset.category || "Uncategorized").trim();
      counts[cat] = (counts[cat] || 0) + 1;
    });

    const sorted = Object.entries(counts)
      .sort((a, b) => b[1] - a[1])
      .map(([name, value], idx) => ({
        name,
        value,
        color: CATEGORY_COLORS[idx % CATEGORY_COLORS.length],
      }));

    if (sorted.length <= 5) return sorted;

    const topFour = sorted.slice(0, 4);
    const otherTotal = sorted.slice(4).reduce((sum, item) => sum + item.value, 0);
    return [...topFour, { name: "Other", value: otherTotal, color: CATEGORY_COLORS[4] }];
  }, [filteredAssets]);

  // Live Action & Expiry Alert Buckets
  const actionAlerts = useMemo(() => {
    const now = new Date();
    const in30Days = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
    const list: {
      id: string;
      category: "warranty" | "license" | "maintenance" | "ticket" | "email" | "accessory" | "isp";
      severity: "critical" | "warning";
      title: string;
      subtitle: string;
      href: string;
    }[] = [];

    filteredIsps.forEach((isp) => {
      if (isp.status === "Down") {
        list.push({
          id: `isp-down-${isp.id}`,
          category: "isp",
          severity: "critical",
          title: `ISP Link Down: ${isp.providerName} (${isp.location})`,
          subtitle: `${isp.role || "Primary"} · ${isp.publicIp || isp.bandwidth || "Check outage log"}`,
          href: "/internet",
        });
      } else if (isp.contractExpiry) {
        const exp = parseAnyDate(isp.contractExpiry);
        if (exp && exp <= in30Days) {
          const daysLeft = Math.ceil((exp.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
          list.push({
            id: `isp-exp-${isp.id}`,
            category: "isp",
            severity: daysLeft <= 0 ? "critical" : "warning",
            title: `ISP Contract: ${isp.providerName} (${isp.location})`,
            subtitle: daysLeft <= 0 ? "Contract expired" : `Renews in ${daysLeft}d`,
            href: "/internet",
          });
        }
      }
    });

    filteredAssets.forEach((a) => {
      const wDate = parseAnyDate(a.warrantyExpiry);
      if (wDate && wDate <= in30Days && a.status !== "Archived" && a.status !== "Damaged / Store") {
        const daysLeft = Math.ceil((wDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
        list.push({
          id: `war-${a.id}`,
          category: "warranty",
          severity: daysLeft <= 0 ? "critical" : "warning",
          title: `${a.name} (${a.serialNumber || "No S/N"})`,
          subtitle: daysLeft <= 0 ? `Warranty expired ${Math.abs(daysLeft)}d ago` : `Warranty expires in ${daysLeft}d`,
          href: "/assets",
        });
      }
    });

    filteredLicenses.forEach((l) => {
      const exp = parseAnyDate(l.expiryDate);
      const maxSeats = Number(l.maxInstallations || 0);
      const usedSeats = Array.isArray(l.assignedUsers) ? l.assignedUsers.length : Number(l.installations || 0);

      if (exp && exp <= in30Days) {
        const daysLeft = Math.ceil((exp.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
        list.push({
          id: `lic-exp-${l.id}`,
          category: "license",
          severity: daysLeft <= 0 ? "critical" : "warning",
          title: l.name,
          subtitle: daysLeft <= 0 ? "Software license expired" : `License expires in ${daysLeft}d`,
          href: "/software",
        });
      } else if (maxSeats > 0 && usedSeats / maxSeats >= 0.9) {
        list.push({
          id: `lic-cap-${l.id}`,
          category: "license",
          severity: usedSeats >= maxSeats ? "critical" : "warning",
          title: l.name,
          subtitle: `Seat quota: ${usedSeats}/${maxSeats} assigned`,
          href: "/software",
        });
      }
    });

    filteredMaintenance.forEach((m) => {
      if (m.status === "Scheduled" || m.status === "In Progress") {
        const sDate = parseAnyDate(m.scheduledDate);
        if (sDate && sDate < now) {
          list.push({
            id: `mnt-${m.id}`,
            category: "maintenance",
            severity: "critical",
            title: `${m.asset?.name || "Asset"} — ${m.maintenanceType || "Service"}`,
            subtitle: `Scheduled ${formatDate(sDate)} is overdue`,
            href: "/maintenance",
          });
        }
      }
    });

    filteredTickets.forEach((t) => {
      if ((t.priority === "Urgent" || t.priority === "High") && t.status !== "Resolved" && t.status !== "Closed") {
        list.push({
          id: `tkt-${t.id}`,
          category: "ticket",
          severity: t.priority === "Urgent" ? "critical" : "warning",
          title: `${t.ticketNumber || "Ticket"}: ${t.title}`,
          subtitle: `${t.priority} priority • ${t.status}`,
          href: "/tickets",
        });
      }
    });

    filteredEmails.forEach((em) => {
      if (em.accountStatus === "Active" && em.accountType === "User Mailbox") {
        if (em.duoStatus !== "Enrolled") {
          list.push({
            id: `eml-duo-${em.id}`,
            category: "email",
            severity: "critical",
            title: em.email,
            subtitle: `Duo MFA: ${em.duoStatus || "Not Enrolled"}`,
            href: "/emails",
          });
        } else if ((em.cynetStatus ?? em.signetStatus) !== "Protected") {
          const cynetVal = em.cynetStatus ?? em.signetStatus ?? "Unprotected";
          list.push({
            id: `eml-cynet-${em.id}`,
            category: "email",
            severity: "warning",
            title: em.email,
            subtitle: `Cynet Security: ${cynetVal}`,
            href: "/emails",
          });
        }
      }
    });

    filteredAccessories.forEach((acc) => {
      const totalQty = Number(acc.totalQty) || 0;
      const issuedQty = Number(acc.issuedQty) || 0;
      const minStock = Number(acc.minStockLevel) || 0;
      const available = Math.max(0, totalQty - issuedQty);

      if (available <= minStock) {
        list.push({
          id: `acc-low-${acc.id}`,
          category: "accessory",
          severity: available === 0 ? "critical" : "warning",
          title: `${acc.name} (${acc.sku || acc.category})`,
          subtitle: available === 0 ? "Out of stock — restock needed" : `Low stock: ${available} left (min ${minStock})`,
          href: "/accessories",
        });
      }
    });

    return list.sort((a, b) => (a.severity === "critical" && b.severity !== "critical" ? -1 : 1));
  }, [filteredAssets, filteredLicenses, filteredMaintenance, filteredTickets, filteredEmails, filteredAccessories, filteredIsps, formatDate]);

  const openBrandModal = () => {
    setBrandNameInput(settings.companyName || "Mainetti IT");
    setBrandSubtitleInput(formatPortalSubtitle(settings.portalSubtitle));
    setBrandTaglineInput(settings.divisionName || "Enterprise Technology & Infrastructure");
    setIsBrandModalOpen(true);
  };

  const handleSaveBrand = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!brandNameInput.trim()) return;
    setSavingBrand(true);
    try {
      await updateSettings({
        companyName: brandNameInput.trim(),
        portalSubtitle: formatPortalSubtitle(brandSubtitleInput),
        divisionName: brandTaglineInput.trim() || "Enterprise Technology & Infrastructure",
      });
      toast.success("Portal brand name updated");
      setIsBrandModalOpen(false);
    } finally {
      setSavingBrand(false);
    }
  };

  const utilizationPct =
    stats.assetCount > 0 ? Math.round((stats.assignedCount / stats.assetCount) * 100) : 0;
  const auditCoveragePct =
    stats.assetCount > 0 ? Math.round((stats.auditedLast30 / stats.assetCount) * 100) : 0;

  const statCards = [
    {
      label: "Total Assets",
      value: stats.assetCount,
      badge: `${distributionData.length} Categories`,
      icon: Package,
      color: "text-mainetti-800 dark:text-rose-400",
      bg: "bg-mainetti-50 dark:bg-rose-950/40",
    },
    {
      label: "Assigned",
      value: stats.assignedCount,
      badge: `${utilizationPct}% Deployed`,
      icon: Users,
      color: "text-emerald-600 dark:text-emerald-400",
      bg: "bg-emerald-50 dark:bg-emerald-950/40",
    },
    {
      label: "In Repair",
      value: stats.repairCount,
      badge: stats.repairCount === 0 ? "All Clear" : "Active Servicing",
      icon: AlertCircle,
      color: "text-amber-600 dark:text-amber-400",
      bg: "bg-amber-50 dark:bg-amber-950/40",
    },
    {
      label: "Software Licenses",
      value: stats.licenseCount,
      badge: `${stats.totalSeatsUsed} Seats Used`,
      icon: FileText,
      color: "text-sky-600 dark:text-sky-400",
      bg: "bg-sky-50 dark:bg-sky-950/40",
    },
    {
      label: "Help Desk (Month)",
      value: stats.supportCount,
      badge: `${filteredTickets.filter((t) => t.status !== "Closed" && t.status !== "Resolved").length} Open Tickets`,
      icon: LifeBuoy,
      color: "text-orange-600 dark:text-orange-400",
      bg: "bg-orange-50 dark:bg-orange-950/40",
    },
  ];

  return (
    <div className="space-y-6 sm:space-y-8 pb-12">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-5 border-b border-slate-200/75 dark:border-slate-800/80">
        <div className="flex items-start sm:items-center gap-3 sm:gap-4 min-w-0">
          <div className="w-11 h-11 sm:w-14 sm:h-14 flex items-center justify-center shrink-0 overflow-hidden bg-transparent">
            <BrandLogo size={48} tone="auto" className="w-10 h-10 sm:w-12 sm:h-12" />
          </div>
          <div className="min-w-0 flex-1 space-y-0.5">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[10px] sm:text-[11px] font-semibold uppercase tracking-[0.12em] text-mainetti-700 dark:text-rose-400">
              <span>
                {activeSisterConcern !== "All" ? "Sister Concern Scope" : "Enterprise Portal"}
              </span>
              <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">·</span>
              <span className="text-slate-500 dark:text-slate-400 font-medium tracking-wider">
                IT Operations
              </span>
            </div>
            <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
              <h2 className="text-xl sm:text-2xl lg:text-3xl font-bold text-gray-900 dark:text-white tracking-tight break-words sm:truncate">
                {activeSisterConcern !== "All"
                  ? activeSisterConcern
                  : settings.companyName || "Mainetti IT"}
              </h2>
              {activeSisterConcern === "All" && canEdit("settings") && (
                <button
                  type="button"
                  onClick={openBrandModal}
                  title="Customize Company Name & Subtitle"
                  aria-label="Customize Company Name and Subtitle"
                  className="p-1.5 text-slate-400 hover:text-mainetti-800 dark:hover:text-rose-400 hover:bg-mainetti-50/80 dark:hover:bg-slate-800 rounded-lg transition-colors cursor-pointer shrink-0"
                >
                  <Pencil size={14} />
                </button>
              )}
            </div>
            <p className="text-slate-500 dark:text-slate-400 font-medium text-xs sm:text-[13px] tracking-[0.01em] truncate">
              {settings.divisionName ||
                "Real-time IT asset performance, inventory & distribution."}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 sm:gap-2.5 w-full md:w-auto shrink-0">
          <button
            type="button"
            onClick={() => router.push("/assets/scan")}
            className="flex-1 md:flex-none flex items-center justify-center gap-2 px-3.5 sm:px-4 py-2.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-700 dark:text-slate-200 hover:text-mainetti-800 hover:border-mainetti-200 hover:bg-mainetti-50/40 dark:hover:bg-slate-800 transition-all shadow-2xs text-xs font-bold whitespace-nowrap cursor-pointer shrink-0"
          >
            <QrCode size={15} className="text-mainetti-800 dark:text-rose-400" />
            <span>Scan QR Tag</span>
          </button>
          {canEdit("assets") && (
            <button
              type="button"
              onClick={() => setModalType("asset")}
              className="flex-1 md:flex-none flex items-center justify-center gap-2 px-3.5 sm:px-4 py-2.5 bg-mainetti-800 hover:bg-mainetti-900 text-white rounded-xl transition-all shadow-sm shadow-mainetti-950/20 text-xs font-bold whitespace-nowrap cursor-pointer shrink-0"
            >
              <Plus size={15} />
              <span>Add Asset</span>
            </button>
          )}
        </div>
      </div>

      {!user && (
        <Card className="p-6 bg-gradient-to-r from-[#450719] via-[#70132E] to-[#851435] text-white rounded-2xl shadow-xl flex flex-col md:flex-row items-center justify-between gap-4 border-none">
          <div className="space-y-1 text-center md:text-left">
            <h3 className="text-lg font-bold tracking-tight">
              Sign In to Synchronize Company Assets
            </h3>
            <p className="text-xs text-rose-100/80 font-medium">
              Sign in with Google to audit equipment, record digital handover signatures, and manage licenses with full attribution.
            </p>
          </div>
          <button
            onClick={signIn}
            className="px-6 py-3 bg-white hover:bg-rose-50 text-mainetti-900 rounded-xl font-bold text-xs uppercase tracking-wider transition-all shadow-lg shadow-mainetti-950/20 shrink-0 cursor-pointer"
          >
            Sign In with Google
          </button>
        </Card>
      )}

      <Modal
        isOpen={modalType === "asset"}
        onClose={() => setModalType(null)}
        maxWidth="2xl"
        title="Add New Hardware Asset"
        subtitle="Register hardware identity, procurement cost, warranty & optional network specs"
      >
        <AssetForm
          onSuccess={() => {
            setModalType(null);
            toast.success("Asset saved to inventory");
          }}
          onCancel={() => setModalType(null)}
        />
      </Modal>

      <Modal
        isOpen={modalType === "license"}
        onClose={() => setModalType(null)}
        maxWidth="2xl"
        title="Add Software or Device License"
        subtitle="Configure user seats or hardware nodes, renewal schedule, and compliance limits"
      >
        <LicenseForm
          onSuccess={() => setModalType(null)}
          onCancel={() => setModalType(null)}
        />
      </Modal>

      <Modal
        isOpen={isBrandModalOpen}
        onClose={() => !savingBrand && setIsBrandModalOpen(false)}
        title="Customize Company Name & Brand"
      >
        <form onSubmit={handleSaveBrand} className="space-y-4">
          <div>
            <label className="block text-[11px] font-black text-gray-500 uppercase tracking-wider mb-1">
              Company / Portal Name *
            </label>
            <input
              required
              type="text"
              value={brandNameInput}
              onChange={(e) => setBrandNameInput(e.target.value)}
              placeholder="e.g. Mainetti IT or Your Company Name"
              className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm font-bold text-gray-900 outline-none focus:bg-white focus:ring-2 focus:ring-mainetti-800"
            />
          </div>

          <div>
            <label className="block text-[11px] font-black text-gray-500 uppercase tracking-wider mb-1">
              Sidebar Subtitle Badge
            </label>
            <input
              type="text"
              value={brandSubtitleInput}
              onChange={(e) => setBrandSubtitleInput(e.target.value)}
              placeholder="e.g. IT Portal"
              className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm font-semibold text-gray-900 outline-none focus:bg-white focus:ring-2 focus:ring-mainetti-800"
            />
          </div>

          <div>
            <label className="block text-[11px] font-black text-gray-500 uppercase tracking-wider mb-1">
              Dashboard Tagline
            </label>
            <input
              type="text"
              value={brandTaglineInput}
              onChange={(e) => setBrandTaglineInput(e.target.value)}
              placeholder="e.g. Enterprise Technology & Infrastructure"
              className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm font-medium text-gray-900 outline-none focus:bg-white focus:ring-2 focus:ring-mainetti-800"
            />
          </div>

          <div className="flex items-center justify-between pt-3 border-t border-gray-100 gap-3">
            <button
              type="button"
              onClick={() => {
                setIsBrandModalOpen(false);
                router.push("/settings?tab=general");
              }}
              className="text-xs font-bold text-mainetti-800 hover:underline cursor-pointer"
            >
              Open Full Settings →
            </button>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setIsBrandModalOpen(false)}
                disabled={savingBrand}
                className="px-4 py-2.5 rounded-xl border border-gray-200 text-xs font-bold text-gray-700 hover:bg-gray-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingBrand}
                className="px-5 py-2.5 rounded-xl bg-mainetti-800 hover:bg-mainetti-900 text-white text-xs font-bold flex items-center gap-2 cursor-pointer disabled:opacity-50"
              >
                {savingBrand && <Loader2 size={14} className="animate-spin" />}
                <span>Save Name</span>
              </button>
            </div>
          </div>
        </form>
      </Modal>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
        {statCards.map((stat) => (
          <Card
            key={stat.label}
            className="p-5 hover:shadow-md transition-all duration-200 group overflow-hidden relative"
          >
            <div className="relative z-10">
              <div className="flex items-center justify-between mb-3.5 gap-2">
                <div className={`p-2.5 rounded-xl ${stat.bg} ${stat.color}`}>
                  <stat.icon size={20} />
                </div>
                <span className="text-[11px] font-semibold text-gray-500 dark:text-slate-400 truncate tabular-nums">
                  {stat.badge}
                </span>
              </div>
              <p className="text-xs text-gray-500 dark:text-slate-400 font-semibold">
                {stat.label}
              </p>
              {loading ? (
                <div className="h-9 w-20 bg-gray-100 dark:bg-slate-800 rounded-lg animate-pulse mt-1.5" />
              ) : (
                <h3 className="text-3xl font-bold text-gray-900 dark:text-white mt-1.5 tracking-tight tabular-nums">
                  {stat.value?.toLocaleString("en-US") || "0"}
                </h3>
              )}
            </div>
          </Card>
        ))}
      </div>

      {/* IT Portfolio Valuation & Monthly Recurring OpEx Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        <Card className="p-4 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[11px] font-bold uppercase tracking-wider text-gray-400">
              Hardware Portfolio Value
            </p>
            <p className="text-lg sm:text-xl font-bold text-gray-900 dark:text-white mt-0.5 tabular-nums truncate">
              {loading ? "—" : formatCurrency(stats.hardwarePortfolioValue)}
            </p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-mainetti-50 dark:bg-rose-950/40 text-mainetti-800 dark:text-rose-400 flex items-center justify-center shrink-0">
            <Banknote size={19} />
          </div>
        </Card>

        <Card className="p-4 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[11px] font-bold uppercase tracking-wider text-gray-400">
              Software &amp; M365 / Mo
            </p>
            <p className="text-lg sm:text-xl font-bold text-gray-900 dark:text-white mt-0.5 tabular-nums truncate">
              {loading ? "—" : formatCurrency(Math.round(stats.monthlySoftwareAndMailOpEx))}
            </p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-sky-50 dark:bg-sky-950/40 text-sky-600 dark:text-sky-400 flex items-center justify-center shrink-0">
            <FileText size={19} />
          </div>
        </Card>

        <Card className="p-4 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[11px] font-bold uppercase tracking-wider text-gray-400">
              Branch ISP Links / Mo
            </p>
            <p className="text-lg sm:text-xl font-bold text-gray-900 dark:text-white mt-0.5 tabular-nums truncate">
              {loading ? "—" : formatCurrency(stats.ispMonthlySpend)}
            </p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
            <Wifi size={19} />
          </div>
        </Card>

        <Card className="p-4 flex items-center justify-between gap-3 bg-slate-900 dark:bg-slate-900 border-slate-800 text-white">
          <div className="min-w-0">
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Total IT OpEx Run-Rate / Mo
            </p>
            <p className="text-lg sm:text-xl font-bold text-white mt-0.5 tabular-nums truncate">
              {loading ? "—" : formatCurrency(Math.round(stats.totalMonthlyOpEx))}
            </p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-white/10 text-emerald-300 flex items-center justify-center shrink-0">
            <TrendingUp size={19} />
          </div>
        </Card>
      </div>

      {/* Rapid Operational Action Hub (Harmonized Executive Palette) */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div
          onClick={() => router.push("/audit")}
          className="p-5 bg-gradient-to-br from-[#851435] to-[#560b21] text-white rounded-2xl cursor-pointer hover:shadow-lg transition-all group border border-rose-900/50 space-y-2"
        >
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-widest text-rose-200 tabular-nums">
              Floor Verification ({auditCoveragePct}% Verified)
            </span>
            <span className="p-1.5 rounded-xl bg-white/10 group-hover:scale-110 transition-transform">
              <CheckCircle2 size={16} />
            </span>
          </div>
          <h4 className="text-base font-bold">Rapid Physical Audit Mode</h4>
          <p className="text-xs text-rose-100/80 font-medium">
            Scan physical asset tags, verify location, &amp; print variance reports.
          </p>
        </div>

        <div
          onClick={() => router.push("/assets")}
          className="p-5 bg-gradient-to-br from-slate-800 to-slate-950 text-white rounded-2xl cursor-pointer hover:shadow-lg transition-all group border border-slate-700/70 space-y-2"
        >
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-widest text-slate-300">
              Spreadsheet Batching
            </span>
            <span className="p-1.5 rounded-xl bg-white/10 group-hover:scale-110 transition-transform">
              <FileSpreadsheet size={16} />
            </span>
          </div>
          <h4 className="text-base font-bold">Bulk Excel/CSV Importer</h4>
          <p className="text-xs text-slate-300/80 font-medium">
            Upload CSVs or paste tabular records to batch-create inventory &amp; staff.
          </p>
        </div>

        <div
          onClick={() => router.push("/employees")}
          className="p-5 bg-gradient-to-br from-emerald-900 to-emerald-950 text-white rounded-2xl cursor-pointer hover:shadow-lg transition-all group border border-emerald-800/70 space-y-2"
        >
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-widest text-emerald-300 tabular-nums">
              {stats.signedSlipsCount} Signed Handover Slips
            </span>
            <span className="p-1.5 rounded-xl bg-white/10 group-hover:scale-110 transition-transform">
              <FileSignature size={16} />
            </span>
          </div>
          <h4 className="text-base font-bold">Digital Sign-off &amp; Clearance</h4>
          <p className="text-xs text-emerald-100/80 font-medium">
            Capture handover signatures, manage seats &amp; print IT clearance certificates.
          </p>
        </div>
      </div>

      {/* Live Action Required & Expiry Alerts Widget */}
      <Card className="p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
          <div className="flex items-center gap-3">
            <div
              className={`w-11 h-11 rounded-xl flex items-center justify-center ${
                actionAlerts.length > 0
                  ? "bg-amber-50 dark:bg-amber-950/50 text-amber-600 dark:text-amber-400"
                  : "bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400"
              }`}
            >
              {actionAlerts.length > 0 ? <AlertTriangle size={21} /> : <ShieldCheck size={21} />}
            </div>
            <div>
              <h3 className="text-lg font-bold text-gray-900 dark:text-white tracking-tight">
                Action Required &amp; Expiry Alerts
              </h3>
              <p className="text-xs text-gray-400 font-medium">
                Live monitoring for ISP outages, warranties, software quotas, overdue maintenance &amp; urgent tickets.
              </p>
            </div>
          </div>
          <span
            className={`px-3 py-1.5 rounded-lg text-xs font-bold uppercase tracking-wider self-start sm:self-center tabular-nums ${
              actionAlerts.length > 0
                ? "bg-rose-50 dark:bg-rose-950/50 text-mainetti-800 dark:text-rose-300 border border-rose-200 dark:border-rose-900"
                : "bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-900"
            }`}
          >
            {actionAlerts.length > 0 ? `${actionAlerts.length} Active Alerts` : "All Systems Compliant"}
          </span>
        </div>

        {actionAlerts.length === 0 ? (
          <div className="p-4 bg-emerald-50/60 dark:bg-emerald-950/20 border border-emerald-100 dark:border-emerald-900/50 rounded-xl flex items-center gap-3 text-sm font-semibold text-emerald-800 dark:text-emerald-300">
            <CheckCircle2 size={19} className="shrink-0 text-emerald-600 dark:text-emerald-400" />
            <span>
              No ISP outages, expiring warranties, license overages, overdue maintenance, or urgent open tickets found for this scope.
            </span>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {actionAlerts.slice(0, 6).map((item) => (
              <button
                key={item.id}
                onClick={() => router.push(item.href)}
                className={`p-3.5 rounded-xl border text-left transition-all hover:shadow-sm flex items-start gap-3 cursor-pointer ${
                  item.severity === "critical"
                    ? "bg-rose-50/60 dark:bg-rose-950/30 border-rose-200 dark:border-rose-900/60 hover:bg-rose-50 dark:hover:bg-rose-950/50"
                    : "bg-amber-50/50 dark:bg-amber-950/25 border-amber-200 dark:border-amber-900/50 hover:bg-amber-50 dark:hover:bg-amber-950/40"
                }`}
              >
                <div
                  className={`p-2 rounded-lg shrink-0 ${
                    item.severity === "critical"
                      ? "bg-rose-100 dark:bg-rose-900/60 text-rose-700 dark:text-rose-300"
                      : "bg-amber-100 dark:bg-amber-900/60 text-amber-700 dark:text-amber-300"
                  }`}
                >
                  {item.category === "warranty" && <Clock size={15} />}
                  {item.category === "license" && <FileText size={15} />}
                  {item.category === "maintenance" && <Wrench size={15} />}
                  {item.category === "ticket" && <LifeBuoy size={15} />}
                  {item.category === "email" && <MailCheck size={15} />}
                  {item.category === "accessory" && <Boxes size={15} />}
                  {item.category === "isp" && (item.severity === "critical" ? <WifiOff size={15} /> : <Wifi size={15} />)}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-bold text-gray-900 dark:text-white truncate">{item.title}</p>
                  <p className="text-[11px] font-medium text-gray-600 dark:text-slate-300 mt-0.5 truncate">{item.subtitle}</p>
                </div>
                <ArrowRight size={14} className="text-gray-400 shrink-0 mt-1" />
              </button>
            ))}
          </div>
        )}
      </Card>

      {/* Real-Time Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2 p-6 overflow-hidden">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h3 className="text-xl font-bold text-gray-900 dark:text-white tracking-tight">
                Growth Analytics
              </h3>
              <p className="text-xs text-gray-400 font-medium">
                Live cumulative Asset &amp; License acquisition (last 6 months).
              </p>
            </div>
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 bg-mainetti-800 rounded-full" />
                <span className="text-xs font-bold text-gray-600 dark:text-slate-300">Assets</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 bg-sky-600 rounded-full" />
                <span className="text-xs font-bold text-gray-600 dark:text-slate-300">Licenses</span>
              </div>
            </div>
          </div>
          <div className="h-[320px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData}>
                <defs>
                  <linearGradient id="colorAssets" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#851435" stopOpacity={0.22} />
                    <stop offset="95%" stopColor="#851435" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="colorLicenses" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#0284c7" stopOpacity={0.14} />
                    <stop offset="95%" stopColor="#0284c7" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid
                  strokeDasharray="3 3"
                  vertical={false}
                  stroke={theme === "dark" ? "#1e293b" : "#f1f5f9"}
                />
                <XAxis
                  dataKey="name"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: "#94a3b8", fontSize: 12, fontWeight: 600 }}
                  dy={10}
                />
                <YAxis
                  allowDecimals={false}
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: "#94a3b8", fontSize: 12, fontWeight: 600 }}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: theme === "dark" ? "#0f172a" : "#ffffff",
                    color: theme === "dark" ? "#f8fafc" : "#0f172a",
                    borderRadius: "14px",
                    border: theme === "dark" ? "1px solid #1e293b" : "1px solid #e2e8f0",
                    boxShadow: "0 20px 25px -5px rgb(0 0 0 / 0.12)",
                  }}
                  itemStyle={{ fontWeight: 700 }}
                />
                <Area
                  type="monotone"
                  dataKey="assets"
                  stroke="#851435"
                  strokeWidth={3.5}
                  fillOpacity={1}
                  fill="url(#colorAssets)"
                />
                <Area
                  type="monotone"
                  dataKey="licenses"
                  stroke="#0284c7"
                  strokeWidth={3.5}
                  fillOpacity={1}
                  fill="url(#colorLicenses)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="p-6">
          <h3 className="text-xl font-bold text-gray-900 dark:text-white tracking-tight mb-1">
            Distribution
          </h3>
          <p className="text-xs text-gray-400 font-medium mb-5">
            Live asset categories breakdown.
          </p>
          <div className="h-[220px] w-full relative">
            {distributionData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={distributionData}
                    cx="50%"
                    cy="50%"
                    innerRadius={58}
                    outerRadius={90}
                    paddingAngle={5}
                    dataKey="value"
                  >
                    {distributionData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      backgroundColor: theme === "dark" ? "#0f172a" : "#ffffff",
                      color: theme === "dark" ? "#f8fafc" : "#0f172a",
                      borderRadius: "12px",
                      border: theme === "dark" ? "1px solid #1e293b" : "1px solid #e2e8f0",
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-xs font-bold text-gray-400">
                No assets in this scope
              </div>
            )}
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-center pointer-events-none">
              <p className="text-2xl font-bold text-gray-900 dark:text-white tabular-nums">
                {stats.assetCount.toLocaleString("en-US")}
              </p>
              <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">
                Total
              </p>
            </div>
          </div>
          <div className="mt-5 space-y-2">
            {distributionData.map((item) => (
              <div
                key={item.name}
                className="flex items-center justify-between p-2.5 bg-gray-50 dark:bg-slate-800/70 rounded-xl"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: item.color }}
                  />
                  <span className="text-xs font-semibold text-gray-700 dark:text-slate-200 truncate">
                    {item.name}
                  </span>
                </div>
                <span className="text-xs font-bold text-gray-900 dark:text-white tabular-nums">
                  {item.value}
                </span>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* Recent Activity, ISP Health & Compliance Snapshot */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2 p-6">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h3 className="text-xl font-bold text-gray-900 dark:text-white tracking-tight">
                Recent Activity
              </h3>
              <p className="text-xs text-gray-400 font-medium">
                Latest check-ins and check-outs.
              </p>
            </div>
            <button
              onClick={() => router.push("/reporting")}
              className="px-4 py-2 bg-gray-50 dark:bg-slate-800 text-gray-900 dark:text-slate-100 rounded-xl text-xs font-bold hover:bg-gray-100 dark:hover:bg-slate-700 transition-all cursor-pointer"
            >
              View All Logs
            </button>
          </div>
          <div className="space-y-3">
            {loading ? (
              [1, 2, 3, 4].map((i) => (
                <div key={i} className="h-18 bg-gray-50 dark:bg-slate-800 rounded-xl animate-pulse" />
              ))
            ) : activities.length > 0 ? (
              activities.map((activity) => {
                const activityDate = parseAnyDate(activity.timestamp);
                return (
                  <div
                    key={activity.id}
                    className="flex items-center gap-4 p-4 rounded-xl hover:bg-gray-50 dark:hover:bg-slate-800/50 transition-all border border-transparent hover:border-gray-100 dark:hover:border-slate-800 group"
                  >
                    <div
                      className={`w-12 h-12 rounded-xl flex items-center justify-center transition-all shadow-xs ${
                        activity.action === "Check-out"
                          ? "bg-mainetti-50 dark:bg-rose-950/50 text-mainetti-800 dark:text-rose-400"
                          : "bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400"
                      }`}
                    >
                      <Package size={22} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-bold text-gray-900 dark:text-white truncate tracking-tight">
                        {activity.asset?.name || "Unknown Asset"}
                      </p>
                      <p className="text-xs text-gray-500 dark:text-slate-400 font-medium mt-0.5">
                        {activity.action} by{" "}
                        <span className="text-mainetti-800 dark:text-rose-400 font-bold">
                          {activity.employee?.name || "Unknown Employee"}
                        </span>{" "}
                        •{" "}
                        <span className="text-gray-400 font-mono">
                          {activity.asset?.serialNumber || "N/A"}
                        </span>
                      </p>
                    </div>
                    <div className="text-right shrink-0 tabular-nums">
                      <p className="text-xs font-bold text-gray-900 dark:text-white tracking-tight">
                        {activityDate ? formatDate(activityDate) : "N/A"}
                      </p>
                      <p className="text-[10px] font-semibold text-gray-400 uppercase tracking-widest mt-0.5">
                        {activityDate
                          ? activityDate.toLocaleTimeString("en-US", {
                              hour: "2-digit",
                              minute: "2-digit",
                            })
                          : ""}
                      </p>
                    </div>
                  </div>
                );
              })
            ) : (
              <div className="py-16 text-center border-2 border-dashed border-gray-100 dark:border-slate-800 rounded-2xl">
                <Package size={40} className="mx-auto text-gray-200 dark:text-slate-700 mb-3" />
                <p className="text-gray-400 font-bold text-xs uppercase tracking-widest">
                  No activity recorded yet
                </p>
              </div>
            )}
          </div>
        </Card>

        <div className="space-y-6">
          {/* Internet & ISP Connectivity Health Widget */}
          <Card
            onClick={() => router.push("/internet")}
            className="p-5 cursor-pointer hover:border-mainetti-200 dark:hover:border-rose-900 transition-all group"
          >
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2.5">
                <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${
                  stats.ispDownCount > 0
                    ? "bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400"
                    : "bg-sky-50 dark:bg-sky-950/60 text-sky-600 dark:text-sky-400"
                }`}>
                  {stats.ispDownCount > 0 ? <WifiOff size={18} /> : <Wifi size={18} />}
                </div>
                <div>
                  <h3 className="text-sm font-bold text-gray-900 dark:text-white">ISP Information</h3>
                  <p className="text-[11px] text-gray-400">Live branch WAN monitor</p>
                </div>
              </div>
              <ArrowRight size={15} className="text-gray-400 group-hover:translate-x-0.5 transition-transform" />
            </div>

            <div className="grid grid-cols-2 gap-2.5 text-xs tabular-nums">
              <div className="p-2.5 rounded-xl bg-gray-50 dark:bg-slate-800/70">
                <p className="text-[10px] font-semibold uppercase text-gray-400">Active Links</p>
                <p className="text-base font-bold text-gray-900 dark:text-white mt-0.5">
                  {stats.ispActiveCount}/{stats.ispTotalCount}
                </p>
              </div>
              <div className="p-2.5 rounded-xl bg-gray-50 dark:bg-slate-800/70">
                <p className="text-[10px] font-semibold uppercase text-gray-400">30d Uptime</p>
                <p className={`text-base font-bold mt-0.5 ${
                  stats.ispAvgUptime >= 99.5 ? "text-emerald-600 dark:text-emerald-400" : "text-amber-600 dark:text-amber-400"
                }`}>
                  {stats.ispAvgUptime}%
                </p>
              </div>
              <div className="p-2.5 rounded-xl bg-gray-50 dark:bg-slate-800/70 col-span-2 flex items-center justify-between">
                <span className="text-[11px] font-medium text-gray-500 dark:text-slate-400">Monthly ISP OpEx</span>
                <span className="font-mono font-bold text-gray-900 dark:text-white">{formatCurrency(stats.ispMonthlySpend)}</span>
              </div>
            </div>
          </Card>

          <Card className="p-6">
            <h3 className="text-lg font-bold text-gray-900 dark:text-white tracking-tight mb-5">
              Compliance Snapshot
            </h3>
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3.5">
                  <div className="w-10 h-10 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 rounded-xl flex items-center justify-center">
                    <ClipboardCheck size={20} />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-gray-900 dark:text-white">30-Day Audit Coverage</p>
                    <p className="text-[11px] text-gray-400 font-medium tabular-nums">
                      {stats.auditedLast30} of {stats.assetCount} verified
                    </p>
                  </div>
                </div>
                <span className="text-sm font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">{auditCoveragePct}%</span>
              </div>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3.5">
                  <div className="w-10 h-10 bg-mainetti-50 dark:bg-rose-950/50 text-mainetti-800 dark:text-rose-400 rounded-xl flex items-center justify-center">
                    <FileSignature size={20} />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-gray-900 dark:text-white">Signed Handovers</p>
                    <p className="text-[11px] text-gray-400 font-medium">Digital custody receipts</p>
                  </div>
                </div>
                <span className="text-sm font-bold text-mainetti-800 dark:text-rose-400 tabular-nums">
                  {stats.signedSlipsCount}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3.5">
                  <div className="w-10 h-10 bg-purple-50 dark:bg-purple-950/50 text-purple-600 dark:text-purple-400 rounded-xl flex items-center justify-center">
                    <ShieldCheck size={20} />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-gray-900 dark:text-white">Audit Records Logged</p>
                    <p className="text-[11px] text-gray-400 font-medium">Floor verification scans</p>
                  </div>
                </div>
                <span className="text-sm font-bold text-purple-600 dark:text-purple-400 tabular-nums">
                  {stats.auditEventsCount}
                </span>
              </div>
              <div
                onClick={() => router.push("/emails")}
                className="flex items-center justify-between pt-3 border-t border-gray-100 dark:border-slate-800 cursor-pointer hover:opacity-80"
              >
                <div className="flex items-center gap-3.5">
                  <div className="w-10 h-10 bg-amber-50 dark:bg-amber-950/50 text-amber-600 dark:text-amber-400 rounded-xl flex items-center justify-center">
                    <MailCheck size={20} />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-gray-900 dark:text-white">Duo + Cynet Protected</p>
                    <p className="text-[11px] text-gray-400 font-medium tabular-nums">
                      {stats.duoCynetCompliantCount} of {stats.activeMailboxCount} user mailboxes
                    </p>
                  </div>
                </div>
                <span className="text-sm font-bold text-amber-600 dark:text-amber-400 tabular-nums">
                  {stats.activeMailboxCount > 0
                    ? Math.round((stats.duoCynetCompliantCount / stats.activeMailboxCount) * 100)
                    : 0}%
                </span>
              </div>
            </div>
          </Card>

          <Card className="p-6 border-none shadow-sm bg-gradient-to-br from-[#851435] via-[#70132E] to-[#450719] rounded-2xl text-white relative overflow-hidden group">
            <div className="absolute -right-10 -bottom-10 w-40 h-40 bg-white/10 rounded-full group-hover:scale-150 transition-transform duration-700" />
            <div className="relative z-10">
              <h3 className="text-xl font-bold tracking-tight mb-1.5">Need Help?</h3>
              <p className="text-rose-100/90 text-xs font-medium mb-5">
                Check our knowledge base or contact the IT Help Desk.
              </p>
              <button
                onClick={() => router.push("/tickets")}
                className="w-full py-3 bg-white text-mainetti-900 rounded-xl font-bold text-xs hover:bg-mainetti-50 transition-all shadow-xl shadow-mainetti-950/20 cursor-pointer"
              >
                Open Support Center
              </button>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
