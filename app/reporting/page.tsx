"use client";

import { useState, useEffect } from "react";
import { 
  BarChart3, 
  PieChart, 
  TrendingUp, 
  Download,
  Calendar,
  Filter,
  Building2,
  Users,
  Package,
  Banknote,
  CheckCircle,
  AlertTriangle,
  RotateCcw,
  Printer,
  FileSpreadsheet,
  Search,
  Laptop,
  Monitor,
  Smartphone,
  Server,
  MousePointer2,
  Tag,
  FileText,
  CreditCard,
  Key,
  X
} from "lucide-react";
import Card from "@/components/Card";
import TablePagination, { usePagination } from "@/components/TablePagination";
import { useAuth } from "@/context/AuthContext";
import { useSettings } from "@/context/SettingsContext";
import { collection, onSnapshot } from "@/lib/data-client";
import { db } from "@/lib/firebase";
import { handleFirestoreError, OperationType } from "@/lib/firestore-errors";
import { cn, matchesSisterConcern } from "@/lib/utils";

interface Asset {
  id: string;
  name: string;
  serialNumber: string;
  category: string;
  sisterConcern?: string;
  status: string;
  location: string;
  employeeId: string | null;
  employee?: { name: string; email?: string; department?: string };
  purchaseDate?: string;
  warrantyExpiry?: string;
  purchaseCost?: number;
  vendor?: string;
  hostName?: string;
  ipAddress?: string;
  macAddress?: string;
  rackPort?: string;
  notes?: string;
}

interface Employee {
  id: string;
  name: string;
  email: string;
  department: string;
  employeeId?: string;
  sisterConcern?: string;
  designation?: string;
  assets?: string[];
}

interface License {
  id: string;
  name: string;
  licenseKey: string;
  sisterConcern?: string;
  expiryDate: string;
  complianceStatus: string;
  cost: number;
  installations: number;
  maxInstallations: number;
  assignedUsers?: any[];
}

export default function Reporting() {
  const { user } = useAuth();
  const { settings, formatCurrency, formatDate, activeSisterConcern, setActiveSisterConcern } = useSettings();
  const [loading, setLoading] = useState(true);
  const [assets, setAssets] = useState<Asset[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [licenses, setLicenses] = useState<License[]>([]);
  const [selectedCompany, setSelectedCompany] = useState<string>("All");
  const [activeReportTab, setActiveReportTab] = useState<"hardware" | "software">("hardware");
  const [tableSearch, setTableSearch] = useState("");
  const [exportMessage, setExportMessage] = useState<string | null>(null);

  const brandName = settings.companyName || "Mainetti IT";
  const defaultCompany = settings.sisterConcerns?.[0]?.name || settings.companyName || "Mainetti Bangladesh Ltd.";

  // Sync selectedCompany with activeSisterConcern when context changes
  useEffect(() => {
    setSelectedCompany(activeSisterConcern);
  }, [activeSisterConcern]);

  useEffect(() => {
    if (!user) {
      setLoading(false);
      return;
    }

    const unsubAssets = onSnapshot(collection(db, "assets"), (snapshot) => {
      const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Asset));
      setAssets(data);
      setLoading(false);
    }, (err) => {
      try {
        handleFirestoreError(err, OperationType.GET, "assets");
      } catch {}
      setLoading(false);
    });

    const unsubEmployees = onSnapshot(collection(db, "employees"), (snapshot) => {
      const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Employee));
      setEmployees(data);
    }, (err) => {
      try {
        handleFirestoreError(err, OperationType.GET, "employees");
      } catch {}
    });

    const unsubLicenses = onSnapshot(collection(db, "licenses"), (snapshot) => {
      const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as License));
      setLicenses(data);
    }, (err) => {
      try {
        handleFirestoreError(err, OperationType.GET, "licenses");
      } catch {}
    });

    return () => {
      unsubAssets();
      unsubEmployees();
      unsubLicenses();
    };
  }, [user]);

  // Handle company tab switch
  const handleSelectCompany = (comp: string) => {
    setSelectedCompany(comp);
    setActiveSisterConcern(comp);
  };

  // Filter assets by selected company
  const companyAssets = assets.filter(a =>
    matchesSisterConcern(a.sisterConcern, selectedCompany, defaultCompany)
  );

  // Filter employees by selected company
  const companyEmployees = employees.filter(e =>
    matchesSisterConcern(e.sisterConcern, selectedCompany, defaultCompany)
  );

  // Filter software licenses by selected company
  const companyLicenses = licenses.filter(l => {
    const comp = l.sisterConcern || defaultCompany;
    return matchesSisterConcern(comp, selectedCompany, defaultCompany) || comp === "Enterprise Shared";
  });

  // Key performance indicators for the selected company
  const totalAssetsCount = companyAssets.length;
  const deployedCount = companyAssets.filter(a => a.status === "Deployed").length;
  const inStockCount = companyAssets.filter(a => a.status === "Purchased").length;
  const inRepairCount = companyAssets.filter(a => a.status === "In Repair").length;
  const damagedStoreCount = companyAssets.filter(a => a.status === "Damaged / Store").length;
  const archivedCount = companyAssets.filter(a => a.status === "Archived").length;

  const totalHardwareValuation = companyAssets.reduce((sum, a) => sum + (Number(a.purchaseCost) || 0), 0);
  const totalSoftwareCost = companyLicenses.reduce((sum, l) => sum + (Number(l.cost) || 0), 0);
  const deploymentRate = totalAssetsCount > 0 ? Math.round((deployedCount / totalAssetsCount) * 100) : 0;

  // Category distribution
  const categoryMap = companyAssets.reduce((acc: Record<string, number>, a) => {
    const cat = a.category || "Other";
    acc[cat] = (acc[cat] || 0) + 1;
    return acc;
  }, {});

  const categoryDistribution = Object.entries(categoryMap).map(([label, count]) => ({
    label,
    count
  })).sort((a, b) => b.count - a.count);

  const categoryColors: Record<string, string> = {
    Laptop: "bg-mainetti-800",
    Desktop: "bg-blue-600",
    Monitor: "bg-purple-600",
    Mobile: "bg-emerald-600",
    Peripheral: "bg-amber-500",
    Server: "bg-rose-600",
    Printer: "bg-teal-600",
    "Network Equipment": "bg-indigo-600",
    Other: "bg-gray-500",
  };

  // CSV Export for the selected company
  const exportCompanyCSV = () => {
    setExportMessage(null);
    const brandSlug = brandName.replace(/[^a-zA-Z0-9]/g, "_");
    if (activeReportTab === "hardware") {
      if (companyAssets.length === 0) {
        setExportMessage("No hardware asset data to export for the selected Sister Concern.");
        return;
      }

      const headers = [
        "Asset Name",
        "Serial Number",
        "Category",
        "Company / Sister Concern",
        "Status",
        "Location",
        "Assigned Employee",
        "Host Name",
        "IP Address",
        "MAC Address",
        "Rack / Uplink Port",
        "Purchase Cost",
        "Purchase Date",
        "Warranty Expiry",
        "Notes"
      ];

      const rows = companyAssets.map(a => [
        `"${a.name?.replace(/"/g, '""') || ""}"`,
        `"${a.serialNumber?.replace(/"/g, '""') || ""}"`,
        `"${a.category || ""}"`,
        `"${(a.sisterConcern || defaultCompany).replace(/"/g, '""')}"`,
        `"${a.status || ""}"`,
        `"${(a.location || "").replace(/"/g, '""')}"`,
        `"${(a.employee?.name || "Unassigned").replace(/"/g, '""')}"`,
        `"${(a.hostName || "").replace(/"/g, '""')}"`,
        `"${(a.ipAddress || "").replace(/"/g, '""')}"`,
        `"${(a.macAddress || "").replace(/"/g, '""')}"`,
        `"${(a.rackPort || "").replace(/"/g, '""')}"`,
        a.purchaseCost || 0,
        `"${a.purchaseDate || ""}"`,
        `"${a.warrantyExpiry || ""}"`,
        `"${(a.notes || "").replace(/"/g, '""')}"`
      ]);

      const csvContent = "data:text/csv;charset=utf-8," + [headers.join(","), ...rows.map(e => e.join(","))].join("\n");
      const encodedUri = encodeURI(csvContent);
      const link = document.createElement("a");
      const compSlug = selectedCompany === "All" ? "All_Companies" : selectedCompany.replace(/[^a-zA-Z0-9]/g, "_");
      link.setAttribute("href", encodedUri);
      link.setAttribute("download", `${brandSlug}_${compSlug}_Hardware_Report_${new Date().toISOString().split("T")[0]}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } else {
      // Export Software CSV
      if (companyLicenses.length === 0) {
        setExportMessage("No software license data to export for the selected Sister Concern.");
        return;
      }

      const headers = [
        "Software Name",
        "License Key",
        "Company / Sister Concern",
        "Compliance Status",
        "Max Seats",
        "Assigned Seats",
        "Annual Cost",
        "Expiry Date",
        "Assigned Users"
      ];

      const rows = companyLicenses.map(l => [
        `"${l.name?.replace(/"/g, '""') || ""}"`,
        `"${l.licenseKey?.replace(/"/g, '""') || ""}"`,
        `"${(l.sisterConcern || defaultCompany).replace(/"/g, '""')}"`,
        `"${l.complianceStatus || ""}"`,
        l.maxInstallations || 0,
        l.assignedUsers?.length || l.installations || 0,
        l.cost || 0,
        `"${l.expiryDate || ""}"`,
        `"${(l.assignedUsers?.map(u => u.name).join("; ") || "None").replace(/"/g, '""')}"`
      ]);

      const csvContent = "data:text/csv;charset=utf-8," + [headers.join(","), ...rows.map(e => e.join(","))].join("\n");
      const encodedUri = encodeURI(csvContent);
      const link = document.createElement("a");
      const compSlug = selectedCompany === "All" ? "All_Companies" : selectedCompany.replace(/[^a-zA-Z0-9]/g, "_");
      link.setAttribute("href", encodedUri);
      link.setAttribute("download", `${brandSlug}_${compSlug}_Software_Licenses_Report_${new Date().toISOString().split("T")[0]}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }
  };

  const handlePrint = () => {
    if (typeof window !== "undefined") {
      window.print();
    }
  };

  // Filter table by search query
  const filteredTableAssets = companyAssets.filter(a => {
    const q = tableSearch.toLowerCase();
    if (!q) return true;
    return (
      a.name?.toLowerCase().includes(q) ||
      a.serialNumber?.toLowerCase().includes(q) ||
      a.category?.toLowerCase().includes(q) ||
      a.employee?.name?.toLowerCase().includes(q) ||
      a.location?.toLowerCase().includes(q)
    );
  });

  const filteredTableLicenses = companyLicenses.filter(l => {
    const q = tableSearch.toLowerCase();
    if (!q) return true;
    return (
      l.name?.toLowerCase().includes(q) ||
      l.licenseKey?.toLowerCase().includes(q) ||
      (l.sisterConcern || defaultCompany).toLowerCase().includes(q) ||
      l.assignedUsers?.some(u => u.name?.toLowerCase().includes(q))
    );
  });

  const activeSCDetails = settings.sisterConcerns?.find(sc => sc.name === selectedCompany);

  const hardwareReportPagination = usePagination(filteredTableAssets, 25);
  const softwareReportPagination = usePagination(filteredTableLicenses, 25);

  return (
    <div className="space-y-8 print:space-y-4">
      {/* Top Header */}
      <div className="sticky-page-header flex flex-col sm:flex-row sm:items-center justify-between gap-4 print:hidden">
        <div>
          <h2 className="text-2xl sm:text-3xl font-black text-gray-900 dark:text-white tracking-tight flex items-center gap-2.5">
            <BarChart3 className="text-mainetti-800 dark:text-rose-400" size={28} />
            <span>Company Inventory & Audit Reports</span>
          </h2>
          <p className="text-gray-500 dark:text-slate-400 font-medium text-xs sm:text-sm mt-1">
            Generate separate audit reports, asset distributions, and software licenses by Sister Concern.
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <button 
            onClick={handlePrint}
            className="flex items-center gap-2 px-4 py-2.5 bg-white text-gray-700 rounded-xl font-bold border border-gray-200 shadow-2xs hover:bg-gray-50 transition-all text-xs sm:text-sm cursor-pointer"
          >
            <Printer size={16} />
            <span>Print Report</span>
          </button>
          <button 
            onClick={exportCompanyCSV}
            className="flex items-center gap-2 px-5 py-2.5 bg-mainetti-800 text-white rounded-xl font-bold hover:bg-mainetti-900 transition-all shadow-md shadow-mainetti-950/20 active:scale-95 text-xs sm:text-sm cursor-pointer"
          >
            <Download size={16} />
            <span>Export {activeReportTab === "hardware" ? "Hardware" : "Software"} CSV</span>
          </button>
        </div>
      </div>

      {exportMessage && (
        <div className="p-3.5 bg-amber-50 border border-amber-200 rounded-2xl flex items-center justify-between gap-3 text-xs font-bold text-amber-800 print:hidden">
          <div className="flex items-center gap-2">
            <AlertTriangle size={16} className="text-amber-600 shrink-0" />
            <span>{exportMessage}</span>
          </div>
          <button
            type="button"
            onClick={() => setExportMessage(null)}
            className="p-1 text-amber-700 hover:bg-amber-100 rounded-lg cursor-pointer"
          >
            <X size={14} />
          </button>
        </div>
      )}

      {/* Sister Concern Selector Tabs */}
      <div className="bg-white p-4 rounded-3xl border border-gray-100 shadow-xs space-y-3 print:hidden">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-black uppercase text-gray-400 tracking-wider flex items-center gap-1.5">
            <Building2 size={13} className="text-mainetti-800" />
            Select Sister Concern For Separate Report
          </span>
          <span className="text-xs font-bold text-mainetti-800 bg-mainetti-50 px-2.5 py-0.5 rounded-full">
            Active: {selectedCompany}
          </span>
        </div>

        <div className="flex items-center gap-2 overflow-x-auto pb-1 pt-0.5 no-scrollbar">
          <button
            onClick={() => handleSelectCompany("All")}
            className={cn(
              "px-4 py-2 rounded-xl text-xs font-bold transition-all shrink-0 flex items-center gap-2 cursor-pointer",
              selectedCompany === "All"
                ? "bg-mainetti-800 text-white shadow-sm shadow-mainetti-950/20"
                : "bg-gray-100 text-gray-700 hover:bg-gray-200"
            )}
          >
            <span>All Sister Concerns (Consolidated)</span>
            <span className={cn(
              "px-1.5 py-0.5 rounded-md text-[10px] font-black",
              selectedCompany === "All" ? "bg-white/20 text-white" : "bg-white text-gray-700"
            )}>
              {assets.length}
            </span>
          </button>

          {(settings.sisterConcerns || []).map((sc) => {
            const count = assets.filter(a => matchesSisterConcern(a.sisterConcern, sc.name, defaultCompany)).length;
            const isSelected = selectedCompany === sc.name;
            return (
              <button
                key={sc.id}
                onClick={() => handleSelectCompany(sc.name)}
                className={cn(
                  "px-4 py-2 rounded-xl text-xs font-bold transition-all shrink-0 flex items-center gap-2 cursor-pointer",
                  isSelected
                    ? "bg-mainetti-800 text-white shadow-sm shadow-mainetti-950/20"
                    : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                )}
              >
                <span>{sc.name}</span>
                <span className={cn(
                  "px-1.5 py-0.5 rounded-md text-[10px] font-black",
                  isSelected ? "bg-white/20 text-white" : "bg-white text-gray-700"
                )}>
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Printable Report Header */}
      <div className="p-6 bg-gradient-to-r from-mainetti-900 to-mainetti-800 text-white rounded-3xl shadow-sm space-y-2">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-1">
            <span className="text-[10px] font-black uppercase tracking-widest text-mainetti-200">
              Official Asset & Software Audit Report
            </span>
            <h3 className="text-xl sm:text-2xl font-black">
              {selectedCompany === "All" ? `${brandName} (Consolidated Report)` : selectedCompany}
            </h3>
            {activeSCDetails && (
              <p className="text-xs text-mainetti-100 font-medium">
                Code: <span className="font-bold text-white">{activeSCDetails.code}</span> • Location: <span className="font-bold text-white">{activeSCDetails.location}</span> • Industry: <span className="font-bold text-white">{activeSCDetails.industry || "General"}</span>
              </p>
            )}
          </div>
          <div className="text-left sm:text-right text-xs text-mainetti-200">
            <p>Generated on: <span className="text-white font-bold">{new Date().toLocaleDateString("en-US", { year: 'numeric', month: 'long', day: 'numeric' })}</span></p>
            <p className="text-[11px] mt-0.5">Authorized by: <span className="text-white font-semibold">IT Asset Management System</span></p>
          </div>
        </div>
      </div>

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <Card className="p-4 border-l-4 border-l-mainetti-800">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-black uppercase text-gray-400 tracking-wider">Hardware Assets</span>
            <Package size={16} className="text-mainetti-800" />
          </div>
          <p className="text-xl sm:text-2xl font-black text-gray-900 mt-2">{totalAssetsCount}</p>
          <p className="text-[11px] text-gray-500 mt-0.5">{deployedCount} deployed in use</p>
        </Card>

        <Card className="p-4 border-l-4 border-l-emerald-600">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-black uppercase text-gray-400 tracking-wider">Hardware Value</span>
            <Banknote size={16} className="text-emerald-600" />
          </div>
          <p className="text-lg sm:text-xl font-black text-gray-900 mt-2 truncate">
            {formatCurrency(totalHardwareValuation)}
          </p>
          <p className="text-[11px] text-emerald-600 font-semibold mt-0.5">Asset purchase cost</p>
        </Card>

        <Card className="p-4 border-l-4 border-l-purple-600">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-black uppercase text-gray-400 tracking-wider">Software Licenses</span>
            <FileText size={16} className="text-purple-600" />
          </div>
          <p className="text-xl sm:text-2xl font-black text-gray-900 mt-2">{companyLicenses.length}</p>
          <p className="text-[11px] text-purple-600 font-semibold mt-0.5">SaaS & Enterprise</p>
        </Card>

        <Card className="p-4 border-l-4 border-l-amber-600">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-black uppercase text-gray-400 tracking-wider">Software Spend</span>
            <CreditCard size={16} className="text-amber-600" />
          </div>
          <p className="text-lg sm:text-xl font-black text-gray-900 mt-2 truncate">
            {formatCurrency(totalSoftwareCost)}
          </p>
          <p className="text-[11px] text-gray-500 mt-0.5">Annual subscriptions</p>
        </Card>

        <Card className="p-4 border-l-4 border-l-blue-600 col-span-2 lg:col-span-1">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-black uppercase text-gray-400 tracking-wider">Registered Staff</span>
            <Users size={16} className="text-blue-600" />
          </div>
          <p className="text-xl sm:text-2xl font-black text-gray-900 mt-2">{companyEmployees.length}</p>
          <p className="text-[11px] text-gray-500 mt-0.5">{inStockCount} units in stock</p>
        </Card>
      </div>

      {/* Visual Charts: Category Distribution & Deployment Status */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="p-6 lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h4 className="font-black text-gray-900 text-base">Asset Category Distribution</h4>
              <p className="text-xs text-gray-400">Breakdown of equipment types owned by {selectedCompany}</p>
            </div>
            <span className="text-xs font-bold text-mainetti-800 bg-mainetti-50 px-2.5 py-1 rounded-lg">
              {categoryDistribution.length} Categories
            </span>
          </div>

          <div className="flex items-end justify-between h-56 gap-3 px-2 pt-6">
            {loading ? (
              Array(5).fill(0).map((_, i) => (
                <div key={i} className="flex-1 bg-gray-100 rounded-t-xl animate-pulse" style={{ height: '40%' }} />
              ))
            ) : categoryDistribution.length > 0 ? (
              categoryDistribution.slice(0, 8).map((bar) => {
                const maxCount = Math.max(...categoryDistribution.map(c => c.count)) || 1;
                const height = Math.max((bar.count / maxCount) * 100, 15);
                const colorClass = categoryColors[bar.label] || "bg-mainetti-800";
                return (
                  <div key={bar.label} className="flex-1 flex flex-col items-center gap-2 group h-full justify-end">
                    <div className="text-[10px] font-black text-gray-600 group-hover:text-mainetti-800">
                      {bar.count}
                    </div>
                    <div 
                      className={`w-full ${colorClass} rounded-t-xl transition-all duration-500 hover:opacity-80 relative group-hover:scale-y-105 origin-bottom`}
                      style={{ height: `${height}%` }}
                    />
                    <span className="text-[10px] font-bold text-gray-500 truncate w-full text-center tracking-tight" title={bar.label}>
                      {bar.label}
                    </span>
                  </div>
                );
              })
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center text-gray-400 text-xs">
                No assets categorized under this sister concern yet.
              </div>
            )}
          </div>
        </Card>

        {/* Deployment Status & Operational Readiness */}
        <Card className="p-6 space-y-4 flex flex-col justify-between">
          <div>
            <h4 className="font-black text-gray-900 text-base">Hardware Deployment</h4>
            <p className="text-xs text-gray-400">Utilization & stock readiness</p>
          </div>

          <div className="space-y-3.5 my-auto">
            <div className="space-y-1.5">
              <div className="flex justify-between text-xs font-bold">
                <span className="text-emerald-700 flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500"></span> Deployed / In Use
                </span>
                <span className="text-gray-900">{deployedCount} ({deploymentRate}%)</span>
              </div>
              <div className="w-full bg-gray-100 h-2.5 rounded-full overflow-hidden">
                <div 
                  className="bg-emerald-500 h-full rounded-full transition-all duration-500" 
                  style={{ width: `${deploymentRate}%` }}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex justify-between text-xs font-bold">
                <span className="text-mainetti-800 flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-mainetti-800"></span> In Stock / Available
                </span>
                <span className="text-gray-900">{inStockCount}</span>
              </div>
              <div className="w-full bg-gray-100 h-2.5 rounded-full overflow-hidden">
                <div 
                  className="bg-mainetti-800 h-full rounded-full transition-all duration-500" 
                  style={{ width: totalAssetsCount > 0 ? `${(inStockCount / totalAssetsCount) * 100}%` : "0%" }}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex justify-between text-xs font-bold">
                <span className="text-amber-700 flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-amber-500"></span> In Repair / Maintenance
                </span>
                <span className="text-gray-900">{inRepairCount}</span>
              </div>
              <div className="w-full bg-gray-100 h-2.5 rounded-full overflow-hidden">
                <div 
                  className="bg-amber-500 h-full rounded-full transition-all duration-500" 
                  style={{ width: totalAssetsCount > 0 ? `${(inRepairCount / totalAssetsCount) * 100}%` : "0%" }}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex justify-between text-xs font-bold">
                <span className="text-rose-700 flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-rose-500"></span> Damaged / Kept in Store
                </span>
                <span className="text-gray-900">{damagedStoreCount}</span>
              </div>
              <div className="w-full bg-gray-100 h-2.5 rounded-full overflow-hidden">
                <div 
                  className="bg-rose-500 h-full rounded-full transition-all duration-500" 
                  style={{ width: totalAssetsCount > 0 ? `${(damagedStoreCount / totalAssetsCount) * 100}%` : "0%" }}
                />
              </div>
            </div>
          </div>

          <div className="pt-3 border-t border-gray-100 flex items-center justify-between text-xs text-gray-500 font-medium">
            <span>Audit Status</span>
            <span className="text-emerald-600 font-bold flex items-center gap-1">
              <CheckCircle size={14} /> Ready for Compliance
            </span>
          </div>
        </Card>
      </div>

      {/* Report View Toggle: Hardware vs Software */}
      <div className="flex items-center gap-2 p-1.5 bg-gray-100 rounded-2xl w-fit print:hidden">
        <button
          onClick={() => {
            setActiveReportTab("hardware");
            setTableSearch("");
          }}
          className={cn(
            "px-5 py-2 text-xs font-bold rounded-xl transition-all flex items-center gap-2 cursor-pointer",
            activeReportTab === "hardware" ? "bg-white text-mainetti-900 shadow-xs" : "text-gray-600 hover:text-gray-900"
          )}
        >
          <Package size={14} />
          <span>Hardware Inventory ({companyAssets.length})</span>
        </button>

        <button
          onClick={() => {
            setActiveReportTab("software");
            setTableSearch("");
          }}
          className={cn(
            "px-5 py-2 text-xs font-bold rounded-xl transition-all flex items-center gap-2 cursor-pointer",
            activeReportTab === "software" ? "bg-white text-mainetti-900 shadow-xs" : "text-gray-600 hover:text-gray-900"
          )}
        >
          <FileText size={14} />
          <span>Software Licenses ({companyLicenses.length})</span>
        </button>
      </div>

      {/* Tab 1: Detailed Assets Audit Table */}
      {activeReportTab === "hardware" && (
        <Card className="p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h4 className="font-black text-gray-900 text-base">Hardware Assets Ledger</h4>
              <p className="text-xs text-gray-400">Complete itemized ledger of physical assets belonging to {selectedCompany}</p>
            </div>
            <div className="relative w-full sm:w-72">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
              <input
                type="text"
                placeholder="Search in hardware report..."
                value={tableSearch}
                onChange={(e) => setTableSearch(e.target.value)}
                className="w-full pl-9 pr-3 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs font-medium focus:bg-white focus:ring-2 focus:ring-mainetti-800 outline-none"
              />
            </div>
          </div>

          <div className="overflow-x-auto rounded-2xl border border-gray-100">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-gray-50/80 border-b border-gray-100 text-[10px] font-black text-gray-400 uppercase tracking-wider">
                  <th className="px-4 py-3">Asset Name</th>
                  <th className="px-4 py-3">Serial / Tag</th>
                  <th className="px-4 py-3">Company</th>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Assigned User</th>
                  <th className="px-4 py-3">Location</th>
                  <th className="px-4 py-3 text-right">Cost</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {hardwareReportPagination.paginatedItems.map((asset) => {
                  const comp = asset.sisterConcern || defaultCompany;
                  return (
                    <tr key={asset.id} className="hover:bg-gray-50/50 transition-colors">
                      <td className="px-4 py-3 font-bold text-gray-900">{asset.name}</td>
                      <td className="px-4 py-3 font-mono font-medium text-gray-500">{asset.serialNumber}</td>
                      <td className="px-4 py-3">
                        <span className="px-2 py-0.5 bg-gray-100 text-mainetti-900 rounded font-bold text-[10px]">
                          {comp}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-gray-600 font-medium">{asset.category}</td>
                      <td className="px-4 py-3">
                        <span className={cn(
                          "px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider",
                          asset.status === "Deployed" ? "bg-emerald-50 text-emerald-700" :
                          asset.status === "Purchased" ? "bg-mainetti-50 text-mainetti-800" :
                          asset.status === "In Repair" ? "bg-amber-50 text-amber-700" :
                          asset.status === "Damaged / Store" ? "bg-rose-50 text-rose-700" : "bg-gray-100 text-gray-600"
                        )}>
                          {asset.status}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <span className={asset.employee?.name ? "text-gray-900 font-bold" : "text-gray-400 font-medium"}>
                          {asset.employee?.name || "In Stock"}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-gray-500">{asset.location || "HQ"}</td>
                      <td className="px-4 py-3 text-right font-black text-gray-900">
                        {formatCurrency(asset.purchaseCost || 0)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {filteredTableAssets.length === 0 && (
            <div className="py-12 text-center text-gray-400 text-xs">
              No hardware assets match the query for this sister concern.
            </div>
          )}

          <TablePagination
            totalItems={hardwareReportPagination.totalItems}
            pageSize={hardwareReportPagination.pageSize}
            currentPage={hardwareReportPagination.currentPage}
            onPageChange={hardwareReportPagination.setCurrentPage}
            onPageSizeChange={hardwareReportPagination.setPageSize}
            itemLabel="hardware assets"
            className="print:hidden"
          />
        </Card>
      )}

      {/* Tab 2: Detailed Software Licenses Audit Table */}
      {activeReportTab === "software" && (
        <Card className="p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h4 className="font-black text-gray-900 text-base">Software & SaaS Licenses Ledger</h4>
              <p className="text-xs text-gray-400">Software subscriptions, keys, seat compliance, and assigned employees for {selectedCompany}</p>
            </div>
            <div className="relative w-full sm:w-72">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
              <input
                type="text"
                placeholder="Search in software report..."
                value={tableSearch}
                onChange={(e) => setTableSearch(e.target.value)}
                className="w-full pl-9 pr-3 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs font-medium focus:bg-white focus:ring-2 focus:ring-mainetti-800 outline-none"
              />
            </div>
          </div>

          <div className="overflow-x-auto rounded-2xl border border-gray-100">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-gray-50/80 border-b border-gray-100 text-[10px] font-black text-gray-400 uppercase tracking-wider">
                  <th className="px-4 py-3">Software / SaaS Name</th>
                  <th className="px-4 py-3">License Key</th>
                  <th className="px-4 py-3">Company</th>
                  <th className="px-4 py-3">Compliance</th>
                  <th className="px-4 py-3">Seats Allocated</th>
                  <th className="px-4 py-3">Assigned Staff</th>
                  <th className="px-4 py-3">Renewal Date</th>
                  <th className="px-4 py-3 text-right">Cost</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {softwareReportPagination.paginatedItems.map((lic) => {
                  const comp = lic.sisterConcern || defaultCompany;
                  const assignedCount = lic.assignedUsers?.length || lic.installations || 0;
                  const isExceeded = assignedCount > (lic.maxInstallations || 1);
                  return (
                    <tr key={lic.id} className="hover:bg-gray-50/50 transition-colors">
                      <td className="px-4 py-3 font-bold text-gray-900">{lic.name}</td>
                      <td className="px-4 py-3 font-mono text-gray-500">{lic.licenseKey}</td>
                      <td className="px-4 py-3">
                        <span className="px-2 py-0.5 bg-purple-50 text-purple-900 border border-purple-200 rounded font-bold text-[10px]">
                          {comp}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <span className={cn(
                          "px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider",
                          isExceeded ? "bg-red-50 text-red-700" : "bg-emerald-50 text-emerald-700"
                        )}>
                          {isExceeded ? "Non-Compliant" : "Compliant"}
                        </span>
                      </td>
                      <td className="px-4 py-3 font-semibold text-gray-700">
                        {assignedCount} / {lic.maxInstallations || 0} seats
                      </td>
                      <td className="px-4 py-3">
                        {lic.assignedUsers && lic.assignedUsers.length > 0 ? (
                          <span className="text-gray-900 font-bold">
                            {lic.assignedUsers.map(u => u.name).slice(0, 2).join(", ")}
                            {lic.assignedUsers.length > 2 ? ` +${lic.assignedUsers.length - 2} more` : ""}
                          </span>
                        ) : (
                          <span className="text-gray-400 font-medium">Unassigned</span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-gray-500">{formatDate(lic.expiryDate)}</td>
                      <td className="px-4 py-3 text-right font-black text-gray-900">
                        {formatCurrency(lic.cost || 0)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {filteredTableLicenses.length === 0 && (
            <div className="py-12 text-center text-gray-400 text-xs">
              No software licenses match the query for this sister concern.
            </div>
          )}

          <TablePagination
            totalItems={softwareReportPagination.totalItems}
            pageSize={softwareReportPagination.pageSize}
            currentPage={softwareReportPagination.currentPage}
            onPageChange={softwareReportPagination.setCurrentPage}
            onPageSizeChange={softwareReportPagination.setPageSize}
            itemLabel="software licenses"
            className="print:hidden"
          />
        </Card>
      )}
    </div>
  );
}
