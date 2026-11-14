"use client";

import { useState, useEffect, useMemo } from "react";
import Image from "next/image";
import {
  Package,
  Users,
  FileText,
  AlertCircle,
  RefreshCw,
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
} from "lucide-react";
import Card from "@/components/Card";
import Modal from "@/components/Modal";
import AssetForm from "@/components/AssetForm";
import LicenseForm from "@/components/LicenseForm";
import { useRouter } from "next/navigation";
import { useSettings } from "@/context/SettingsContext";
import { useAuth } from "@/context/AuthContext";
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
} from "firebase/firestore";
import { db } from "@/lib/firebase";
import { handleFirestoreError, OperationType } from "@/lib/firestore-errors";

const CATEGORY_COLORS = [
  "#851435",
  "#7c3aed",
  "#db2777",
  "#ea580c",
  "#059669",
  "#0284c7",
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
  const { settings, formatDate, activeSisterConcern, updateSettings } = useSettings();
  const { user, signIn } = useAuth();

  const [assetsList, setAssetsList] = useState<any[]>([]);
  const [licensesList, setLicensesList] = useState<any[]>([]);
  const [maintenanceList, setMaintenanceList] = useState<any[]>([]);
  const [ticketsList, setTicketsList] = useState<any[]>([]);
  const [supportLogsList, setSupportLogsList] = useState<any[]>([]);
  const [auditsList, setAuditsList] = useState<any[]>([]);
  const [slipsList, setSlipsList] = useState<any[]>([]);
  const [emailsList, setEmailsList] = useState<any[]>([]);
  const [accessoriesList, setAccessoriesList] = useState<any[]>([]);
  const [activities, setActivities] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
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
    };
  }, []);

  const matchesConcern = (itemSisterConcern?: string) => {
    if (activeSisterConcern === "All") return true;
    return (itemSisterConcern || defaultCompany) === activeSisterConcern;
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
      (e) => e.duoStatus === "Enrolled" && e.signetStatus === "Protected"
    ).length;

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
      duoSignetCompliantCount: duoSecuredCount,
      activeMailboxCount: activeMailboxes.length,
    };
  }, [filteredAssets, filteredLicenses, filteredEmails, supportLogsList, slipsList.length, auditsList.length]);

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
      category: "warranty" | "license" | "maintenance" | "ticket" | "email" | "accessory";
      severity: "critical" | "warning";
      title: string;
      subtitle: string;
      href: string;
    }[] = [];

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
        } else if (em.signetStatus !== "Protected") {
          list.push({
            id: `eml-sig-${em.id}`,
            category: "email",
            severity: "warning",
            title: em.email,
            subtitle: `Signet Security: ${em.signetStatus || "Unprotected"}`,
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
  }, [filteredAssets, filteredLicenses, filteredMaintenance, filteredTickets, filteredEmails, filteredAccessories, formatDate]);

  const handleManualSync = () => {
    setRefreshing(true);
    setTimeout(() => setRefreshing(false), 600);
  };

  const openBrandModal = () => {
    setBrandNameInput(settings.companyName || "Mainetti IT");
    setBrandSubtitleInput(settings.portalSubtitle || "IT Portal");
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
        portalSubtitle: brandSubtitleInput.trim() || "IT Portal",
        divisionName: brandTaglineInput.trim() || "Enterprise Technology & Infrastructure",
      });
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
      color: "text-mainetti-800",
      bg: "bg-mainetti-50",
    },
    {
      label: "Assigned",
      value: stats.assignedCount,
      badge: `${utilizationPct}% Deployed`,
      icon: Users,
      color: "text-green-600",
      bg: "bg-green-50",
    },
    {
      label: "In Repair",
      value: stats.repairCount,
      badge: stats.repairCount === 0 ? "All Clear" : "Active Servicing",
      icon: AlertCircle,
      color: "text-yellow-600",
      bg: "bg-yellow-50",
    },
    {
      label: "Software Licenses",
      value: stats.licenseCount,
      badge: `${stats.totalSeatsUsed} Seats Used`,
      icon: FileText,
      color: "text-purple-600",
      bg: "bg-purple-50",
    },
    {
      label: "Supports (Month)",
      value: stats.supportCount,
      badge: `${filteredTickets.filter((t) => t.status !== "Closed" && t.status !== "Resolved").length} Open Tickets`,
      icon: LifeBuoy,
      color: "text-orange-600",
      bg: "bg-orange-50",
    },
  ];

  return (
    <div className="space-y-8 pb-12">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 bg-white border border-gray-100 rounded-2xl flex items-center justify-center p-1.5 shadow-sm shrink-0">
            <Image
              src="/assets/aistudio/download_98cde22c.jpg"
              alt="Mainetti IT Logo"
              width={48}
              height={48}
              className="object-contain"
              referrerPolicy="no-referrer"
            />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-2xl sm:text-4xl font-black text-gray-900 tracking-tighter">
                {activeSisterConcern !== "All"
                  ? activeSisterConcern
                  : settings.companyName || "Mainetti IT"}
              </h2>
              {activeSisterConcern === "All" && (
                <button
                  type="button"
                  onClick={openBrandModal}
                  title="Customize Company Name"
                  className="p-2 text-gray-400 hover:text-mainetti-800 hover:bg-mainetti-50 rounded-xl transition-all cursor-pointer"
                >
                  <Pencil size={16} />
                </button>
              )}
              <span className="text-[10px] font-black uppercase tracking-wider bg-mainetti-50 text-mainetti-800 border border-mainetti-200 px-2.5 py-0.5 rounded-full shrink-0">
                {activeSisterConcern !== "All" ? "Sister Concern" : "Enterprise Portal"}
              </span>
            </div>
            <p className="text-gray-500 font-bold tracking-tight text-xs sm:text-sm">
              {settings.divisionName ||
                "Real-time IT asset performance, inventory & distribution."}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={handleManualSync}
            title="Refresh live data"
            className="flex items-center gap-2 px-4 py-2.5 bg-white border border-gray-100 rounded-2xl text-gray-600 hover:text-mainetti-800 hover:bg-mainetti-50 transition-all shadow-sm text-xs font-black uppercase tracking-wider cursor-pointer"
          >
            <RefreshCw size={16} className={refreshing ? "animate-spin text-mainetti-800" : ""} />
            <span>{refreshing ? "Syncing..." : "Live Sync"}</span>
          </button>
        </div>
      </div>

      {!user && (
        <Card className="p-6 bg-gradient-to-r from-[#450719] via-[#70132E] to-[#851435] text-white rounded-3xl shadow-xl flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="space-y-1 text-center md:text-left">
            <h3 className="text-lg font-black tracking-tight">
              Sign In to Synchronize Company Assets
            </h3>
            <p className="text-xs text-rose-100/80 font-medium">
              Sign in with Google to audit equipment, record digital handover signatures, and manage licenses with full attribution.
            </p>
          </div>
          <button
            onClick={signIn}
            className="px-6 py-3 bg-white hover:bg-rose-50 text-mainetti-900 rounded-2xl font-bold text-xs uppercase tracking-wider transition-all shadow-lg shadow-mainetti-950/20 shrink-0 cursor-pointer"
          >
            Sign In with Google
          </button>
        </Card>
      )}

      <Modal
        isOpen={modalType === "asset"}
        onClose={() => setModalType(null)}
        title="Add New Asset"
      >
        <AssetForm
          onSuccess={() => setModalType(null)}
          onCancel={() => setModalType(null)}
        />
      </Modal>

      <Modal
        isOpen={modalType === "license"}
        onClose={() => setModalType(null)}
        title="Add New License"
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

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6">
        {statCards.map((stat) => (
          <Card
            key={stat.label}
            className="p-7 hover:shadow-2xl hover:shadow-mainetti-100/50 transition-all duration-500 border-none shadow-sm bg-white rounded-[32px] group overflow-hidden relative"
          >
            <div className="absolute -right-4 -top-4 w-24 h-24 bg-gray-50 rounded-full group-hover:scale-150 transition-transform duration-700 opacity-50" />
            <div className="relative z-10">
              <div className="flex items-center justify-between mb-6 gap-2">
                <div className={`p-3.5 rounded-2xl ${stat.bg} ${stat.color} shadow-sm`}>
                  <stat.icon size={24} />
                </div>
                <span className="text-[10px] font-black bg-gray-50 text-gray-600 px-2.5 py-1 rounded-lg uppercase tracking-wider truncate">
                  {stat.badge}
                </span>
              </div>
              <p className="text-xs text-gray-400 font-black uppercase tracking-[0.18em]">
                {stat.label}
              </p>
              <h3 className="text-4xl sm:text-5xl font-black text-gray-900 mt-2 tracking-tighter">
                {loading ? "..." : stat.value?.toLocaleString("en-US") || "0"}
              </h3>
            </div>
          </Card>
        ))}
      </div>

      {/* Rapid Operational Action Hub */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div
          onClick={() => router.push("/audit")}
          className="p-6 bg-gradient-to-r from-emerald-900 to-emerald-950 text-white rounded-3xl cursor-pointer hover:shadow-xl transition-all group border border-emerald-800 space-y-2"
        >
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-black uppercase tracking-widest text-emerald-300">
              Floor Verification ({auditCoveragePct}% Verified)
            </span>
            <span className="p-1.5 rounded-xl bg-white/10 group-hover:scale-110 transition-transform">
              <CheckCircle2 size={16} />
            </span>
          </div>
          <h4 className="text-base font-black">Rapid Physical Audit Mode</h4>
          <p className="text-xs text-emerald-100/75 font-medium">
            Scan physical asset tags, verify location, & print variance reports.
          </p>
        </div>

        <div
          onClick={() => router.push("/assets")}
          className="p-6 bg-gradient-to-r from-purple-900 to-purple-950 text-white rounded-3xl cursor-pointer hover:shadow-xl transition-all group border border-purple-800 space-y-2"
        >
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-black uppercase tracking-widest text-purple-300">
              Spreadsheet Batching
            </span>
            <span className="p-1.5 rounded-xl bg-white/10 group-hover:scale-110 transition-transform">
              <FileSpreadsheet size={16} />
            </span>
          </div>
          <h4 className="text-base font-black">Bulk Excel/CSV Importer</h4>
          <p className="text-xs text-purple-100/75 font-medium">
            Upload CSVs or paste tabular records to batch-create inventory & staff.
          </p>
        </div>

        <div
          onClick={() => router.push("/employees")}
          className="p-6 bg-gradient-to-r from-[#450719] to-[#70132E] text-white rounded-3xl cursor-pointer hover:shadow-xl transition-all group border border-rose-900/60 space-y-2"
        >
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-black uppercase tracking-widest text-rose-300">
              {stats.signedSlipsCount} Signed Handover Slips
            </span>
            <span className="p-1.5 rounded-xl bg-white/10 group-hover:scale-110 transition-transform">
              <FileSignature size={16} />
            </span>
          </div>
          <h4 className="text-base font-black">Digital Sign-off & License Seats</h4>
          <p className="text-xs text-rose-100/75 font-medium">
            Capture employee signatures on handover slips & manage software seats.
          </p>
        </div>
      </div>

      {/* Live Action Required & Expiry Alerts Widget */}
      <Card className="p-7 border-none shadow-sm bg-white rounded-[36px]">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
          <div className="flex items-center gap-3">
            <div
              className={`w-11 h-11 rounded-2xl flex items-center justify-center ${
                actionAlerts.length > 0
                  ? "bg-amber-50 text-amber-600"
                  : "bg-emerald-50 text-emerald-600"
              }`}
            >
              {actionAlerts.length > 0 ? <AlertTriangle size={22} /> : <ShieldCheck size={22} />}
            </div>
            <div>
              <h3 className="text-xl font-black text-gray-900 tracking-tight">
                Action Required & Expiry Alerts
              </h3>
              <p className="text-xs text-gray-400 font-bold">
                Live monitoring for warranties, software quotas, overdue maintenance & urgent tickets.
              </p>
            </div>
          </div>
          <span
            className={`px-3 py-1.5 rounded-xl text-xs font-black uppercase tracking-wider self-start sm:self-center ${
              actionAlerts.length > 0
                ? "bg-rose-50 text-mainetti-800 border border-rose-200"
                : "bg-emerald-50 text-emerald-700 border border-emerald-200"
            }`}
          >
            {actionAlerts.length > 0 ? `${actionAlerts.length} Active Alerts` : "All Systems Compliant"}
          </span>
        </div>

        {actionAlerts.length === 0 ? (
          <div className="p-5 bg-emerald-50/60 border border-emerald-100 rounded-2xl flex items-center gap-3 text-sm font-bold text-emerald-800">
            <CheckCircle2 size={20} className="shrink-0 text-emerald-600" />
            <span>
              No expiring warranties, license overages, overdue maintenance, or urgent open tickets found for this scope.
            </span>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {actionAlerts.slice(0, 6).map((item) => (
              <button
                key={item.id}
                onClick={() => router.push(item.href)}
                className={`p-4 rounded-2xl border text-left transition-all hover:shadow-md flex items-start gap-3 cursor-pointer ${
                  item.severity === "critical"
                    ? "bg-rose-50/60 border-rose-200 hover:bg-rose-50"
                    : "bg-amber-50/50 border-amber-200 hover:bg-amber-50"
                }`}
              >
                <div
                  className={`p-2 rounded-xl shrink-0 ${
                    item.severity === "critical"
                      ? "bg-rose-100 text-rose-700"
                      : "bg-amber-100 text-amber-700"
                  }`}
                >
                  {item.category === "warranty" && <Clock size={16} />}
                  {item.category === "license" && <FileText size={16} />}
                  {item.category === "maintenance" && <Wrench size={16} />}
                  {item.category === "ticket" && <LifeBuoy size={16} />}
                  {item.category === "email" && <MailCheck size={16} />}
                  {item.category === "accessory" && <Boxes size={16} />}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-black text-gray-900 truncate">{item.title}</p>
                  <p className="text-[11px] font-bold text-gray-600 mt-0.5 truncate">{item.subtitle}</p>
                </div>
                <ArrowRight size={14} className="text-gray-400 shrink-0 mt-1" />
              </button>
            ))}
          </div>
        )}
      </Card>

      {/* Real-Time Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <Card className="lg:col-span-2 p-8 border-none shadow-sm bg-white rounded-[40px] overflow-hidden">
          <div className="flex items-center justify-between mb-8">
            <div>
              <h3 className="text-2xl font-black text-gray-900 tracking-tight">
                Growth Analytics
              </h3>
              <p className="text-sm text-gray-400 font-bold">
                Live cumulative Asset & License acquisition (last 6 months).
              </p>
            </div>
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 bg-mainetti-800 rounded-full" />
                <span className="text-xs font-bold text-gray-600">Assets</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 bg-purple-600 rounded-full" />
                <span className="text-xs font-bold text-gray-600">Licenses</span>
              </div>
            </div>
          </div>
          <div className="h-[340px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData}>
                <defs>
                  <linearGradient id="colorAssets" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#851435" stopOpacity={0.2} />
                    <stop offset="95%" stopColor="#851435" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="colorLicenses" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#7c3aed" stopOpacity={0.1} />
                    <stop offset="95%" stopColor="#7c3aed" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis
                  dataKey="name"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: "#94a3b8", fontSize: 12, fontWeight: 700 }}
                  dy={10}
                />
                <YAxis
                  allowDecimals={false}
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: "#94a3b8", fontSize: 12, fontWeight: 700 }}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#fff",
                    borderRadius: "20px",
                    border: "none",
                    boxShadow: "0 20px 25px -5px rgb(0 0 0 / 0.1)",
                  }}
                  itemStyle={{ fontWeight: 700 }}
                />
                <Area
                  type="monotone"
                  dataKey="assets"
                  stroke="#851435"
                  strokeWidth={4}
                  fillOpacity={1}
                  fill="url(#colorAssets)"
                />
                <Area
                  type="monotone"
                  dataKey="licenses"
                  stroke="#7c3aed"
                  strokeWidth={4}
                  fillOpacity={1}
                  fill="url(#colorLicenses)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="p-8 border-none shadow-sm bg-white rounded-[40px]">
          <h3 className="text-2xl font-black text-gray-900 tracking-tight mb-2">
            Distribution
          </h3>
          <p className="text-sm text-gray-400 font-bold mb-6">
            Live asset categories breakdown.
          </p>
          <div className="h-[230px] w-full relative">
            {distributionData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={distributionData}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={95}
                    paddingAngle={6}
                    dataKey="value"
                  >
                    {distributionData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-xs font-bold text-gray-400">
                No assets in this scope
              </div>
            )}
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-center pointer-events-none">
              <p className="text-3xl font-black text-gray-900">
                {stats.assetCount.toLocaleString("en-US")}
              </p>
              <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest">
                Total
              </p>
            </div>
          </div>
          <div className="mt-6 space-y-2.5">
            {distributionData.map((item) => (
              <div
                key={item.name}
                className="flex items-center justify-between p-3 bg-gray-50 rounded-2xl"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className="w-3 h-3 rounded-full shrink-0"
                    style={{ backgroundColor: item.color }}
                  />
                  <span className="text-sm font-bold text-gray-700 truncate">
                    {item.name}
                  </span>
                </div>
                <span className="text-sm font-black text-gray-900">
                  {item.value}
                </span>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* Recent Activity & Audit Coverage */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <Card className="lg:col-span-2 p-8 border-none shadow-sm bg-white rounded-[40px]">
          <div className="flex items-center justify-between mb-8">
            <div>
              <h3 className="text-2xl font-black text-gray-900 tracking-tight">
                Recent Activity
              </h3>
              <p className="text-sm text-gray-400 font-bold">
                Latest check-ins and check-outs.
              </p>
            </div>
            <button
              onClick={() => router.push("/reporting")}
              className="px-6 py-2.5 bg-gray-50 text-gray-900 rounded-2xl text-sm font-black hover:bg-gray-100 transition-all cursor-pointer"
            >
              View All Logs
            </button>
          </div>
          <div className="space-y-4">
            {loading ? (
              [1, 2, 3, 4].map((i) => (
                <div key={i} className="h-20 bg-gray-50 rounded-[24px] animate-pulse" />
              ))
            ) : activities.length > 0 ? (
              activities.map((activity) => {
                const activityDate = parseAnyDate(activity.timestamp);
                return (
                  <div
                    key={activity.id}
                    className="flex items-center gap-5 p-5 rounded-[24px] hover:bg-gray-50 transition-all border border-transparent hover:border-gray-100 group"
                  >
                    <div
                      className={`w-14 h-14 rounded-2xl flex items-center justify-center transition-all shadow-sm ${
                        activity.action === "Check-out"
                          ? "bg-mainetti-50 text-mainetti-800"
                          : "bg-green-50 text-green-600"
                      }`}
                    >
                      <Package size={28} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-base font-black text-gray-900 truncate tracking-tight">
                        {activity.asset?.name || "Unknown Asset"}
                      </p>
                      <p className="text-xs text-gray-500 font-bold mt-1">
                        {activity.action} by{" "}
                        <span className="text-mainetti-800 font-black">
                          {activity.employee?.name || "Unknown Employee"}
                        </span>{" "}
                        •{" "}
                        <span className="text-gray-400">
                          {activity.asset?.serialNumber || "N/A"}
                        </span>
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-xs font-black text-gray-900 tracking-tight">
                        {activityDate ? formatDate(activityDate) : "N/A"}
                      </p>
                      <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mt-1">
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
              <div className="py-20 text-center border-4 border-dashed border-gray-50 rounded-[40px]">
                <Package size={48} className="mx-auto text-gray-200 mb-4" />
                <p className="text-gray-400 font-black uppercase tracking-widest">
                  No activity recorded yet
                </p>
              </div>
            )}
          </div>
        </Card>

        <div className="space-y-8">
          <Card className="p-8 border-none shadow-sm bg-white rounded-[40px]">
            <h3 className="text-2xl font-black text-gray-900 tracking-tight mb-6">
              Compliance Snapshot
            </h3>
            <div className="space-y-5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-emerald-50 text-emerald-600 rounded-2xl flex items-center justify-center">
                    <ClipboardCheck size={24} />
                  </div>
                  <div>
                    <p className="text-sm font-black text-gray-900">30-Day Audit Coverage</p>
                    <p className="text-xs text-gray-400 font-bold">
                      {stats.auditedLast30} of {stats.assetCount} verified
                    </p>
                  </div>
                </div>
                <span className="text-sm font-black text-emerald-600">{auditCoveragePct}%</span>
              </div>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-mainetti-50 text-mainetti-800 rounded-2xl flex items-center justify-center">
                    <FileSignature size={24} />
                  </div>
                  <div>
                    <p className="text-sm font-black text-gray-900">Signed Handovers</p>
                    <p className="text-xs text-gray-400 font-bold">Digital custody receipts</p>
                  </div>
                </div>
                <span className="text-sm font-black text-mainetti-800">
                  {stats.signedSlipsCount}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-purple-50 text-purple-600 rounded-2xl flex items-center justify-center">
                    <ShieldCheck size={24} />
                  </div>
                  <div>
                    <p className="text-sm font-black text-gray-900">Audit Records Logged</p>
                    <p className="text-xs text-gray-400 font-bold">Floor verification scans</p>
                  </div>
                </div>
                <span className="text-sm font-black text-purple-600">
                  {stats.auditEventsCount}
                </span>
              </div>
              <div
                onClick={() => router.push("/emails")}
                className="flex items-center justify-between pt-2 border-t border-gray-100 cursor-pointer hover:opacity-80"
              >
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-amber-50 text-amber-600 rounded-2xl flex items-center justify-center">
                    <MailCheck size={24} />
                  </div>
                  <div>
                    <p className="text-sm font-black text-gray-900">Duo + Signet Protected</p>
                    <p className="text-xs text-gray-400 font-bold">
                      {stats.duoSignetCompliantCount} of {stats.activeMailboxCount} user mailboxes
                    </p>
                  </div>
                </div>
                <span className="text-sm font-black text-amber-600">
                  {stats.activeMailboxCount > 0
                    ? Math.round((stats.duoSignetCompliantCount / stats.activeMailboxCount) * 100)
                    : 0}%
                </span>
              </div>
            </div>
          </Card>

          <Card className="p-8 border-none shadow-sm bg-gradient-to-br from-[#851435] via-[#70132E] to-[#450719] rounded-[40px] text-white relative overflow-hidden group">
            <div className="absolute -right-10 -bottom-10 w-40 h-40 bg-white/10 rounded-full group-hover:scale-150 transition-transform duration-700" />
            <div className="relative z-10">
              <h3 className="text-2xl font-black tracking-tight mb-2">Need Help?</h3>
              <p className="text-rose-100/90 text-sm font-bold mb-6">
                Check our knowledge base or contact the IT Help Desk.
              </p>
              <button
                onClick={() => router.push("/tickets")}
                className="w-full py-4 bg-white text-mainetti-900 rounded-2xl font-black text-sm hover:bg-mainetti-50 transition-all shadow-xl shadow-mainetti-950/20 cursor-pointer"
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
