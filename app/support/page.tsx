"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { 
  LifeBuoy, 
  Plus, 
  Search, 
  Clock, 
  CheckCircle2, 
  AlertCircle, 
  User, 
  Package, 
  FileText, 
  History,
  TrendingUp,
  Download,
  Printer,
  Ticket,
  Building2,
  Trash2,
  X,
  ExternalLink,
  Info
} from "lucide-react";
import Card from "@/components/Card";
import Badge from "@/components/Badge";
import Modal from "@/components/Modal";
import { useSettings } from "@/context/SettingsContext";
import { useAuth } from "@/context/AuthContext";
import { cn, matchesSisterConcern } from "@/lib/utils";
import { 
  PieChart, 
  Pie, 
  Cell, 
  ResponsiveContainer, 
  Tooltip, 
  Legend
} from "recharts";
import { 
  collection, 
  onSnapshot, 
  query, 
  orderBy, 
  addDoc, 
  deleteDoc,
  updateDoc,
  doc,
  serverTimestamp 
} from "@/lib/data-client";
import { db } from "@/lib/firebase";
import { handleFirestoreError, OperationType } from "@/lib/firestore-errors";

interface Asset {
  id: string;
  name: string;
  serialNumber: string;
  category?: string;
  sisterConcern?: string;
  employeeId?: string | null;
  employee?: { name: string; email?: string; department?: string };
  assignedEmployeeName?: string;
}

interface Employee {
  id: string;
  name: string;
  email: string;
  department?: string;
  sisterConcern?: string;
}

interface SupportLog {
  id: string;
  assetId: string;
  asset: { name: string; serialNumber: string };
  employeeName: string;
  sisterConcern?: string;
  issue: string;
  solution: string | null;
  status: string;
  createdAt: string;
}

export default function SupportDeskPage() {
  const { formatDate, settings } = useSettings();
  const { user } = useAuth();
  const [logs, setLogs] = useState<SupportLog[]>([]);
  const [assets, setAssets] = useState<Asset[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [selectedCompany, setSelectedCompany] = useState<string>("All");
  
  // Modals
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [activeLog, setActiveLog] = useState<SupportLog | null>(null);
  const [logToDelete, setLogToDelete] = useState<SupportLog | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  
  // Reports
  const [reportPeriod, setReportPeriod] = useState<"daily" | "weekly" | "monthly">("monthly");
  const [reportData, setReportData] = useState<any>(null);
  const [isReportModalOpen, setIsReportModalOpen] = useState(false);
  const [generatingReport, setGeneratingReport] = useState(false);
  
  // Form state
  const defaultCompany = settings.sisterConcerns?.[0]?.name || settings.companyName || "Mainetti Bangladesh Ltd.";
  const [formData, setFormData] = useState({
    assetId: "",
    employeeName: "",
    sisterConcern: defaultCompany,
    issue: "",
    solution: "",
    status: "Open"
  });
  const [autoFilledNotice, setAutoFilledNotice] = useState<string | null>(null);

  useEffect(() => {
    if (!user) {
      setLoading(false);
      return;
    }
    const qLogs = query(collection(db, "support_logs"), orderBy("createdAt", "desc"));
    const unsubscribeLogs = onSnapshot(qLogs, (snapshot) => {
      const data = snapshot.docs.map(docSnap => {
        const logData = docSnap.data();
        return {
          id: docSnap.id,
          ...logData,
          createdAt: logData.createdAt?.toDate?.()?.toISOString() || (logData.createdAt || new Date().toISOString()),
          asset: logData.asset || { name: "Unknown Asset", serialNumber: "N/A" }
        } as SupportLog;
      });
      setLogs(data);
      setLoading(false);
    }, (err) => {
      try {
        handleFirestoreError(err, OperationType.GET, "support_logs");
      } catch {}
      setLoading(false);
    });

    const qAssets = query(collection(db, "assets"), orderBy("name", "asc"));
    const unsubscribeAssets = onSnapshot(qAssets, (snapshot) => {
      const data = snapshot.docs.map(docSnap => ({ id: docSnap.id, ...docSnap.data() } as Asset));
      setAssets(data);
    }, (err) => {
      try {
        handleFirestoreError(err, OperationType.GET, "assets");
      } catch {}
    });

    const qEmployees = query(collection(db, "employees"), orderBy("name", "asc"));
    const unsubscribeEmployees = onSnapshot(qEmployees, (snapshot) => {
      const data = snapshot.docs.map(docSnap => ({ id: docSnap.id, ...docSnap.data() } as Employee));
      setEmployees(data);
    }, (err) => {
      try {
        handleFirestoreError(err, OperationType.GET, "employees");
      } catch {}
    });

    return () => {
      unsubscribeLogs();
      unsubscribeAssets();
      unsubscribeEmployees();
    };
  }, [user]);

  // Asset selection with smart enrolled employee detection
  const handleSelectAsset = (assetId: string) => {
    if (!assetId) {
      setFormData(prev => ({ ...prev, assetId: "" }));
      setAutoFilledNotice(null);
      return;
    }

    const selectedAsset = assets.find(a => a.id === assetId);
    if (!selectedAsset) return;

    const enrolledEmp = selectedAsset.employee || 
      (selectedAsset.employeeId ? employees.find(e => e.id === selectedAsset.employeeId) : null) ||
      (selectedAsset.assignedEmployeeName ? employees.find(e => e.name === selectedAsset.assignedEmployeeName) : null);

    const assetCompany = selectedAsset.sisterConcern || defaultCompany;

    if (enrolledEmp && enrolledEmp.name) {
      setFormData(prev => ({
        ...prev,
        assetId: selectedAsset.id,
        employeeName: enrolledEmp.name,
        sisterConcern: assetCompany,
      }));
      setAutoFilledNotice(
        `Asset is assigned to ${enrolledEmp.name}${enrolledEmp.department ? ` (${enrolledEmp.department})` : ""} under ${assetCompany}. Requester name has been auto-populated (editable).`
      );
    } else {
      setFormData(prev => ({
        ...prev,
        assetId: selectedAsset.id,
        sisterConcern: assetCompany,
      }));
      setAutoFilledNotice(`Asset is in inventory / unassigned under ${assetCompany}. Enter employee name manually.`);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const selectedAsset = assets.find(a => a.id === formData.assetId);
      await addDoc(collection(db, "support_logs"), {
        ...formData,
        asset: selectedAsset ? { name: selectedAsset.name, serialNumber: selectedAsset.serialNumber } : { name: "Unknown", serialNumber: "N/A" },
        createdAt: serverTimestamp(),
      });
      
      setIsModalOpen(false);
      setFormData({
        assetId: "",
        employeeName: "",
        sisterConcern: defaultCompany,
        issue: "",
        solution: "",
        status: "Open"
      });
      setAutoFilledNotice(null);
    } catch (error) {
      try {
        handleFirestoreError(error, OperationType.CREATE, "support_logs");
      } catch {}
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpdateStatus = async (logId: string, newStatus: string) => {
    try {
      await updateDoc(doc(db, "support_logs", logId), {
        status: newStatus,
        updatedAt: serverTimestamp()
      });
      if (activeLog && activeLog.id === logId) {
        setActiveLog(prev => prev ? { ...prev, status: newStatus } : null);
      }
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.UPDATE, "support_logs");
      } catch {}
    }
  };

  const handleDeleteLog = async () => {
    if (!logToDelete) return;
    setIsDeleting(true);
    try {
      await deleteDoc(doc(db, "support_logs", logToDelete.id));
      setLogToDelete(null);
      if (activeLog?.id === logToDelete.id) {
        setActiveLog(null);
      }
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.DELETE, "support_logs");
      } catch {}
    } finally {
      setIsDeleting(false);
    }
  };

  const fetchReport = (period: "daily" | "weekly" | "monthly") => {
    setGeneratingReport(true);
    setReportPeriod(period);
    
    const now = new Date();
    let filteredReportLogs = logs;
    
    if (selectedCompany !== "All") {
      filteredReportLogs = filteredReportLogs.filter(l => matchesSisterConcern(l.sisterConcern, selectedCompany, defaultCompany));
    }

    if (period === "daily") {
      filteredReportLogs = filteredReportLogs.filter(l => new Date(l.createdAt).toDateString() === now.toDateString());
    } else if (period === "weekly") {
      const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
      filteredReportLogs = filteredReportLogs.filter(l => new Date(l.createdAt) >= weekAgo);
    } else if (period === "monthly") {
      filteredReportLogs = filteredReportLogs.filter(l => {
        const d = new Date(l.createdAt);
        return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
      });
    }

    const statusBreakdown = filteredReportLogs.reduce((acc: any, log) => {
      acc[log.status] = (acc[log.status] || 0) + 1;
      return acc;
    }, {});

    const resolvedLogs = filteredReportLogs.filter(l => l.status === "Resolved").length;
    
    setReportData({
      totalLogs: filteredReportLogs.length,
      resolvedLogs,
      resolutionRate: filteredReportLogs.length > 0 ? (resolvedLogs / filteredReportLogs.length) * 100 : 0,
      statusBreakdown,
      logs: filteredReportLogs,
      period,
      company: selectedCompany
    });
    
    setIsReportModalOpen(true);
    setGeneratingReport(false);
  };

  const exportToCSV = (data: any) => {
    if (!data || !data.logs) return;

    const headers = ["Date", "Company", "Employee", "Asset", "Serial", "Issue", "Solution", "Status"];
    const rows = data.logs.map((log: any) => [
      formatDate(log.createdAt),
      log.sisterConcern || "N/A",
      log.employeeName,
      log.asset?.name || "",
      log.asset?.serialNumber || "",
      (log.issue || "").replace(/,/g, ";"),
      (log.solution || "").replace(/,/g, ";"),
      log.status
    ]);

    const csvContent = [
      headers.join(","),
      ...rows.map((row: any) => row.join(","))
    ].join("\n");

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const link = document.createElement("a");
    const url = URL.createObjectURL(blob);
    link.setAttribute("href", url);
    link.setAttribute("download", `support_report_${data.period}_${new Date().toISOString().split('T')[0]}.csv`);
    link.style.visibility = "hidden";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const COLORS = ["#851435", "#ea580c", "#10b981", "#6366f1"];

  const chartData = reportData ? Object.entries(reportData.statusBreakdown).map(([name, value]) => ({
    name,
    value
  })) : [];

  // Filter logs by sister concern and search query
  const filteredLogs = logs.filter(log => {
    const matchesSearch = 
      log.issue.toLowerCase().includes(search.toLowerCase()) ||
      log.employeeName.toLowerCase().includes(search.toLowerCase()) ||
      (log.asset?.name || "").toLowerCase().includes(search.toLowerCase()) ||
      (log.asset?.serialNumber || "").toLowerCase().includes(search.toLowerCase());

    const matchesCompany = matchesSisterConcern(log.sisterConcern, selectedCompany, defaultCompany);

    return matchesSearch && matchesCompany;
  });

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "Resolved": return <Badge variant="success">{status}</Badge>;
      case "In Progress": return <Badge variant="warning">{status}</Badge>;
      case "Open": return <Badge variant="danger">{status}</Badge>;
      default: return <Badge variant="info">{status}</Badge>;
    }
  };

  const now = new Date();
  const supportsThisMonth = filteredLogs.filter(l => {
    const d = new Date(l.createdAt);
    return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
  }).length;

  return (
    <div className="space-y-10 pb-20">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div>
          <div className="flex items-center gap-3 mb-1">
            <span className="p-2.5 bg-mainetti-50 text-mainetti-800 rounded-2xl">
              <LifeBuoy size={26} />
            </span>
            <h1 className="text-4xl font-black text-gray-900 tracking-tight">Support Desk</h1>
          </div>
          <p className="text-gray-500 font-bold tracking-tight text-sm">
            Fast resolution of hardware faults, software inquiries, and IT incident logs.
          </p>
        </div>
        
        <div className="flex flex-wrap items-center gap-3">
          {/* Report period trigger */}
          <div className="flex bg-white p-1 rounded-2xl border border-gray-100 shadow-sm">
            {(["daily", "weekly", "monthly"] as const).map((p) => (
              <button
                key={p}
                onClick={() => fetchReport(p)}
                disabled={generatingReport}
                className={cn(
                  "px-3.5 py-2 rounded-xl text-xs font-black uppercase tracking-widest transition-all",
                  reportPeriod === p && isReportModalOpen
                    ? "bg-mainetti-800 text-white shadow-md shadow-mainetti-950/20"
                    : "text-gray-400 hover:text-gray-700 hover:bg-gray-50"
                )}
              >
                {p}
              </button>
            ))}
          </div>

          <Link
            href="/tickets"
            className="flex items-center gap-2 px-5 py-3.5 bg-gray-900 text-white rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-black transition-all shadow-md"
          >
            <Ticket size={16} />
            Full Tickets
          </Link>

          <button 
            onClick={() => setIsModalOpen(true)}
            className="flex items-center gap-2 px-5 py-3.5 bg-mainetti-800 text-white rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-mainetti-900 transition-all shadow-lg shadow-mainetti-950/20 cursor-pointer"
          >
            <Plus size={16} />
            Quick Log
          </button>
        </div>
      </div>

      {/* Sister Concern Filter Pills */}
      <div className="bg-white p-4 rounded-3xl border border-gray-100 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <Building2 size={18} className="text-mainetti-800" />
          <span className="text-xs font-black uppercase tracking-widest text-gray-700">Company / Sister Concern:</span>
        </div>
        <div className="flex items-center gap-2 overflow-x-auto pb-1 sm:pb-0 scrollbar-none">
          <button
            onClick={() => setSelectedCompany("All")}
            className={cn(
              "px-4 py-2 rounded-xl text-xs font-black transition-all shrink-0 cursor-pointer",
              selectedCompany === "All"
                ? "bg-mainetti-800 text-white shadow-md shadow-mainetti-950/20"
                : "bg-gray-50 text-gray-600 hover:bg-gray-100"
            )}
          >
            All Companies ({logs.length})
          </button>
          {(settings.sisterConcerns || []).map((sc) => {
            const count = logs.filter(l => matchesSisterConcern(l.sisterConcern, sc.name, defaultCompany)).length;
            return (
              <button
                key={sc.id}
                onClick={() => setSelectedCompany(sc.name)}
                className={cn(
                  "px-4 py-2 rounded-xl text-xs font-black transition-all shrink-0 cursor-pointer flex items-center gap-2",
                  selectedCompany === sc.name
                    ? "bg-mainetti-800 text-white shadow-md shadow-mainetti-950/20"
                    : "bg-gray-50 text-gray-600 hover:bg-gray-100"
                )}
              >
                <span>{sc.name}</span>
                <span className={cn(
                  "text-[10px] px-1.5 py-0.5 rounded-full",
                  selectedCompany === sc.name ? "bg-white/20 text-white" : "bg-gray-200 text-gray-700"
                )}>
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="p-7 border-none shadow-sm bg-white rounded-3xl flex items-center gap-5">
          <div className="w-14 h-14 bg-mainetti-50 text-mainetti-800 rounded-2xl flex items-center justify-center shrink-0">
            <TrendingUp size={28} />
          </div>
          <div>
            <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Logs This Month</p>
            <h3 className="text-3xl font-black text-gray-900 tracking-tight">{supportsThisMonth}</h3>
            <p className="text-xs text-gray-400 font-bold mt-0.5">{selectedCompany === "All" ? "Across all concerns" : selectedCompany}</p>
          </div>
        </Card>
        
        <Card className="p-7 border-none shadow-sm bg-white rounded-3xl flex items-center gap-5">
          <div className="w-14 h-14 bg-orange-50 text-orange-600 rounded-2xl flex items-center justify-center shrink-0">
            <Clock size={28} />
          </div>
          <div>
            <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Active Unresolved</p>
            <h3 className="text-3xl font-black text-orange-600 tracking-tight">
              {filteredLogs.filter(l => l.status !== "Resolved").length}
            </h3>
            <p className="text-xs text-gray-400 font-bold mt-0.5">Open or in-progress</p>
          </div>
        </Card>

        <Card className="p-7 border-none shadow-sm bg-white rounded-3xl flex items-center gap-5">
          <div className="w-14 h-14 bg-emerald-50 text-emerald-600 rounded-2xl flex items-center justify-center shrink-0">
            <CheckCircle2 size={28} />
          </div>
          <div>
            <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Resolution Rate</p>
            <h3 className="text-3xl font-black text-emerald-600 tracking-tight">
              {filteredLogs.length > 0 ? Math.round((filteredLogs.filter(l => l.status === "Resolved").length / filteredLogs.length) * 100) : 0}%
            </h3>
            <p className="text-xs text-gray-400 font-bold mt-0.5">{filteredLogs.filter(l => l.status === "Resolved").length} of {filteredLogs.length} resolved</p>
          </div>
        </Card>
      </div>

      {/* Search Bar */}
      <div className="bg-white p-4 rounded-3xl border border-gray-100 shadow-sm flex items-center gap-3">
        <Search className="text-gray-400 ml-2" size={20} />
        <input
          type="text"
          placeholder="Search by issue description, employee name, asset model or serial number..."
          className="flex-1 bg-transparent border-none focus:ring-0 text-sm font-bold text-gray-800 placeholder:text-gray-300 outline-none"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        {search && (
          <button 
            onClick={() => setSearch("")}
            className="p-1.5 hover:bg-gray-100 rounded-lg text-gray-400"
          >
            <X size={16} />
          </button>
        )}
      </div>

      {/* Support Logs Table */}
      <Card className="border-none shadow-sm bg-white rounded-3xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-gray-50/70 border-b border-gray-100">
                <th className="px-6 py-4 text-[10px] font-black text-gray-400 uppercase tracking-widest">Date</th>
                <th className="px-6 py-4 text-[10px] font-black text-gray-400 uppercase tracking-widest">Company</th>
                <th className="px-6 py-4 text-[10px] font-black text-gray-400 uppercase tracking-widest">Employee</th>
                <th className="px-6 py-4 text-[10px] font-black text-gray-400 uppercase tracking-widest">Hardware / Asset</th>
                <th className="px-6 py-4 text-[10px] font-black text-gray-400 uppercase tracking-widest">Issue Reported</th>
                <th className="px-6 py-4 text-[10px] font-black text-gray-400 uppercase tracking-widest">Status</th>
                <th className="px-6 py-4 text-[10px] font-black text-gray-400 uppercase tracking-widest text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {loading ? (
                [1, 2, 3].map((i) => (
                  <tr key={i} className="animate-pulse">
                    <td colSpan={7} className="px-6 py-5"><div className="h-4 bg-gray-100 rounded w-full"></div></td>
                  </tr>
                ))
              ) : filteredLogs.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-6 py-16 text-center">
                    <div className="w-14 h-14 bg-gray-50 rounded-2xl flex items-center justify-center text-gray-300 mx-auto mb-3">
                      <History size={28} />
                    </div>
                    <p className="text-gray-500 font-bold text-sm">No support logs found.</p>
                    <p className="text-xs text-gray-400 mt-1">Click &quot;Quick Log&quot; to log a new support incident.</p>
                  </td>
                </tr>
              ) : (
                filteredLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-gray-50/50 transition-colors">
                    <td className="px-6 py-4 text-xs font-bold text-gray-500 whitespace-nowrap">
                      {formatDate(log.createdAt)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className="text-xs font-black text-mainetti-800 bg-mainetti-50 px-2.5 py-1 rounded-lg">
                        {log.sisterConcern || defaultCompany}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2.5">
                        <div className="w-7 h-7 bg-gray-100 rounded-full flex items-center justify-center text-gray-500 shrink-0">
                          <User size={13} />
                        </div>
                        <span className="text-xs font-black text-gray-900">{log.employeeName}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex flex-col">
                        <span className="text-xs font-black text-gray-900">{log.asset?.name}</span>
                        <span className="text-[10px] font-bold text-gray-400 tracking-wider">SN: {log.asset?.serialNumber}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4 max-w-xs">
                      <p className="text-xs font-bold text-gray-700 truncate" title={log.issue}>
                        {log.issue}
                      </p>
                      {log.solution && (
                        <p className="text-[10px] text-emerald-600 font-bold truncate mt-0.5">
                          ✓ Fix: {log.solution}
                        </p>
                      )}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      {getStatusBadge(log.status)}
                    </td>
                    <td className="px-6 py-4 text-right whitespace-nowrap">
                      <div className="flex items-center justify-end gap-1.5">
                        <button 
                          onClick={() => setActiveLog(log)}
                          className="p-2 text-gray-400 hover:text-mainetti-800 hover:bg-mainetti-50 rounded-lg transition-colors cursor-pointer"
                          title="View Details"
                        >
                          <FileText size={16} />
                        </button>
                        <button 
                          onClick={() => setLogToDelete(log)}
                          className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors cursor-pointer"
                          title="Delete Log"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Quick Log Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setAutoFilledNotice(null);
        }}
        title="Quick Support Incident Log"
      >
        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Select Asset */}
          <div className="space-y-1.5">
            <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest">
              Hardware Asset (Device Under Issue)
            </label>
            <div className="relative">
              <Package className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" size={17} />
              <select 
                required
                value={formData.assetId}
                onChange={(e) => handleSelectAsset(e.target.value)}
                className="w-full pl-10 pr-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-xs font-bold focus:ring-2 focus:ring-mainetti-800 focus:border-mainetti-800 outline-none transition-all appearance-none"
              >
                <option value="">Select asset with issue...</option>
                {assets.map(asset => {
                  const owner = asset.employee?.name || asset.assignedEmployeeName || "In Stock";
                  return (
                    <option key={asset.id} value={asset.id}>
                      {asset.name} ({asset.serialNumber}) — Assigned: {owner} [{asset.sisterConcern || defaultCompany}]
                    </option>
                  );
                })}
              </select>
            </div>
          </div>

          {/* Auto-populated notice */}
          {autoFilledNotice && (
            <div className="p-3 bg-mainetti-50 border border-mainetti-200 rounded-xl flex items-start gap-2.5 text-xs text-mainetti-900 font-bold">
              <Info size={16} className="text-mainetti-800 shrink-0 mt-0.5" />
              <span>{autoFilledNotice}</span>
            </div>
          )}

          {/* Company & Requester Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Sister Concern</label>
              <div className="relative">
                <Building2 className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" size={17} />
                <select
                  value={formData.sisterConcern}
                  onChange={(e) => setFormData({ ...formData, sisterConcern: e.target.value })}
                  className="w-full pl-10 pr-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-xs font-bold focus:ring-2 focus:ring-mainetti-800 outline-none"
                >
                  {(settings.sisterConcerns || []).map((sc) => (
                    <option key={sc.id} value={sc.name}>{sc.name}</option>
                  ))}
                  {(!settings.sisterConcerns || settings.sisterConcerns.length === 0) && (
                    <option value={defaultCompany}>{defaultCompany}</option>
                  )}
                </select>
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Employee Name</label>
              <div className="relative">
                <User className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" size={17} />
                <input 
                  required
                  type="text"
                  value={formData.employeeName}
                  onChange={(e) => setFormData({ ...formData, employeeName: e.target.value })}
                  className="w-full pl-10 pr-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-xs font-bold focus:ring-2 focus:ring-mainetti-800 outline-none transition-all"
                  placeholder="Who reported this issue?"
                />
              </div>
            </div>
          </div>

          {/* Issue Description */}
          <div className="space-y-1.5">
            <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Issue / Fault Description</label>
            <div className="relative">
              <AlertCircle className="absolute left-3.5 top-3.5 text-gray-400" size={17} />
              <textarea 
                required
                rows={3}
                value={formData.issue}
                onChange={(e) => setFormData({ ...formData, issue: e.target.value })}
                className="w-full pl-10 pr-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-xs font-bold focus:ring-2 focus:ring-mainetti-800 outline-none transition-all resize-none"
                placeholder="Describe what went wrong with the equipment..."
              />
            </div>
          </div>

          {/* Status & Initial Solution */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Status</label>
              <div className="relative">
                <Clock className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" size={17} />
                <select 
                  value={formData.status}
                  onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                  className="w-full pl-10 pr-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-xs font-bold focus:ring-2 focus:ring-mainetti-800 outline-none"
                >
                  <option value="Open">Open</option>
                  <option value="In Progress">In Progress</option>
                  <option value="Resolved">Resolved</option>
                </select>
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Solution (Optional)</label>
              <div className="relative">
                <CheckCircle2 className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" size={17} />
                <input 
                  type="text"
                  value={formData.solution}
                  onChange={(e) => setFormData({ ...formData, solution: e.target.value })}
                  className="w-full pl-10 pr-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-xs font-bold focus:ring-2 focus:ring-mainetti-800 outline-none"
                  placeholder="Initial action taken..."
                />
              </div>
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-3">
            <button 
              type="button"
              onClick={() => {
                setIsModalOpen(false);
                setAutoFilledNotice(null);
              }}
              className="px-5 py-2.5 text-xs font-bold text-gray-500 hover:bg-gray-50 rounded-xl transition-all cursor-pointer"
            >
              Cancel
            </button>
            <button 
              type="submit"
              disabled={submitting}
              className="px-7 py-2.5 bg-mainetti-800 text-white rounded-xl font-black text-xs uppercase tracking-widest hover:bg-mainetti-900 transition-all shadow-md shadow-mainetti-950/20 disabled:opacity-50 cursor-pointer"
            >
              {submitting ? "Saving..." : "Save Log"}
            </button>
          </div>
        </form>
      </Modal>

      {/* Detail / View Log Modal */}
      {activeLog && (
        <Modal
          isOpen={!!activeLog}
          onClose={() => setActiveLog(null)}
          title="Support Log Details"
        >
          <div className="space-y-6">
            <div className="p-4 bg-gray-50 rounded-2xl border border-gray-100 flex items-center justify-between">
              <div>
                <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Status</span>
                <div className="mt-1">{getStatusBadge(activeLog.status)}</div>
              </div>
              <div className="text-right">
                <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Company</span>
                <p className="text-xs font-black text-mainetti-800 mt-1">{activeLog.sisterConcern || defaultCompany}</p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="p-4 bg-white border border-gray-100 rounded-2xl">
                <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Reported By</span>
                <p className="text-sm font-black text-gray-900 mt-1">{activeLog.employeeName}</p>
                <span className="text-[10px] text-gray-400">{formatDate(activeLog.createdAt)}</span>
              </div>
              <div className="p-4 bg-white border border-gray-100 rounded-2xl">
                <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Asset Details</span>
                <p className="text-sm font-black text-gray-900 mt-1">{activeLog.asset?.name}</p>
                <span className="text-[10px] font-bold text-gray-500">SN: {activeLog.asset?.serialNumber}</span>
              </div>
            </div>

            <div className="space-y-1">
              <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Issue Description</span>
              <div className="p-4 bg-gray-50 rounded-2xl text-xs font-bold text-gray-800 whitespace-pre-wrap">
                {activeLog.issue}
              </div>
            </div>

            <div className="space-y-1">
              <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Fix / Resolution Notes</span>
              <div className="p-4 bg-emerald-50/60 border border-emerald-100 rounded-2xl text-xs font-bold text-emerald-900">
                {activeLog.solution || "No resolution details logged yet."}
              </div>
            </div>

            {/* Quick Status Update Buttons */}
            <div className="pt-2 border-t border-gray-100">
              <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest block mb-2">Change Status</span>
              <div className="flex gap-2">
                {["Open", "In Progress", "Resolved"].map((st) => (
                  <button
                    key={st}
                    onClick={() => handleUpdateStatus(activeLog.id, st)}
                    className={cn(
                      "flex-1 py-2 rounded-xl text-xs font-black transition-all cursor-pointer",
                      activeLog.status === st
                        ? "bg-mainetti-800 text-white shadow-md shadow-mainetti-950/20"
                        : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                    )}
                  >
                    Mark {st}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <button
                onClick={() => setActiveLog(null)}
                className="px-6 py-2.5 bg-gray-100 text-gray-700 rounded-xl font-bold text-xs hover:bg-gray-200 transition-all cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </Modal>
      )}

      {/* Safe In-App Delete Confirmation Modal */}
      {logToDelete && (
        <Modal
          isOpen={!!logToDelete}
          onClose={() => setLogToDelete(null)}
          title="Delete Support Log"
        >
          <div className="space-y-6">
            <div className="p-4 bg-red-50 border border-red-200 rounded-2xl flex items-start gap-3">
              <AlertCircle size={22} className="text-red-600 shrink-0 mt-0.5" />
              <div className="text-xs text-red-900 space-y-1">
                <p className="font-black text-sm">Are you sure you want to delete this support log?</p>
                <p>This action cannot be undone. All notes and history for this support entry will be removed.</p>
                <div className="mt-2 pt-2 border-t border-red-200 font-bold">
                  <p>Issue: <span className="font-semibold">{logToDelete.issue}</span></p>
                  <p>Reported by: <span className="font-semibold">{logToDelete.employeeName}</span> ({logToDelete.asset?.name})</p>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setLogToDelete(null)}
                disabled={isDeleting}
                className="px-5 py-2.5 text-xs font-bold text-gray-600 hover:bg-gray-100 rounded-xl transition-all cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDeleteLog}
                disabled={isDeleting}
                className="px-6 py-2.5 bg-red-600 text-white rounded-xl font-black text-xs uppercase tracking-wider hover:bg-red-700 transition-all shadow-lg shadow-red-600/20 disabled:opacity-50 cursor-pointer"
              >
                {isDeleting ? "Deleting..." : "Confirm Delete"}
              </button>
            </div>
          </div>
        </Modal>
      )}

      {/* Report Modal */}
      <Modal
        isOpen={isReportModalOpen}
        onClose={() => setIsReportModalOpen(false)}
        title={`${reportPeriod.charAt(0).toUpperCase() + reportPeriod.slice(1)} Support Desk Report`}
      >
        {reportData && (
          <div className="space-y-6 max-h-[75vh] overflow-y-auto pr-1">
            <div className="p-3 bg-gray-50 rounded-2xl border border-gray-100 flex items-center justify-between text-xs font-bold text-gray-600">
              <span>Scope: <strong className="text-gray-900">{reportData.company}</strong></span>
              <span>Generated: <strong className="text-gray-900">{formatDate(new Date())}</strong></span>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              <div className="p-4 bg-mainetti-50 rounded-2xl border border-mainetti-200">
                <p className="text-[10px] font-black text-mainetti-800 uppercase tracking-widest mb-1">Total Logs</p>
                <h4 className="text-2xl font-black text-mainetti-900">{reportData.totalLogs}</h4>
              </div>
              <div className="p-4 bg-emerald-50 rounded-2xl border border-emerald-100">
                <p className="text-[10px] font-black text-emerald-600 uppercase tracking-widest mb-1">Resolved</p>
                <h4 className="text-2xl font-black text-emerald-700">{reportData.resolvedLogs}</h4>
              </div>
              <div className="p-4 bg-orange-50 rounded-2xl border border-orange-100">
                <p className="text-[10px] font-black text-orange-600 uppercase tracking-widest mb-1">Resolution Rate</p>
                <h4 className="text-2xl font-black text-orange-700">{Math.round(reportData.resolutionRate)}%</h4>
              </div>
              <div className="p-4 bg-purple-50 rounded-2xl border border-purple-100">
                <p className="text-[10px] font-black text-purple-600 uppercase tracking-widest mb-1">Period</p>
                <h4 className="text-xs font-black text-purple-700 uppercase tracking-widest">{reportPeriod}</h4>
              </div>
            </div>

            {/* Breakdown chart & list */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-center">
              <div>
                <h5 className="text-xs font-black text-gray-400 uppercase tracking-widest mb-2">Status Breakdown</h5>
                <div className="h-[200px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={chartData}
                        cx="50%"
                        cy="50%"
                        innerRadius={50}
                        outerRadius={70}
                        paddingAngle={4}
                        dataKey="value"
                      >
                        {chartData.map((_, index) => (
                          <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 8px 16px -2px rgb(0 0 0 / 0.1)' }} />
                      <Legend verticalAlign="bottom" height={32}/>
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="space-y-2">
                <h5 className="text-xs font-black text-gray-400 uppercase tracking-widest mb-2">Summary Count</h5>
                {Object.entries(reportData.statusBreakdown).map(([status, count]: [string, any]) => (
                  <div key={status} className="flex items-center justify-between p-3 bg-gray-50 rounded-xl">
                    <span className="text-xs font-bold text-gray-700">{status}</span>
                    <span className="px-2.5 py-0.5 bg-white border border-gray-200 rounded-lg text-xs font-black text-gray-900">{count}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex items-center gap-3 pt-3">
              <button 
                onClick={() => setIsReportModalOpen(false)}
                className="px-5 py-3 text-xs font-bold text-gray-500 hover:bg-gray-100 rounded-xl transition-all"
              >
                Close
              </button>
              <button 
                onClick={() => exportToCSV(reportData)}
                className="flex-1 flex items-center justify-center gap-2 px-5 py-3 bg-mainetti-800 text-white rounded-xl font-black text-xs uppercase tracking-widest hover:bg-mainetti-900 transition-all shadow-md shadow-mainetti-950/20 cursor-pointer"
              >
                <Download size={16} />
                Export CSV Report
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
