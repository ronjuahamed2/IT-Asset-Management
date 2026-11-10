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
  Filter,
  Download,
  FileBarChart,
  Printer,
  ChevronRight,
  Calendar,
  Ticket
} from "lucide-react";
import Card from "@/components/Card";
import Badge from "@/components/Badge";
import Modal from "@/components/Modal";
import { useSettings } from "@/context/SettingsContext";
import { useAuth } from "@/context/AuthContext";
import { cn } from "@/lib/utils";
import { 
  PieChart, 
  Pie, 
  Cell, 
  ResponsiveContainer, 
  Tooltip, 
  Legend,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid
} from "recharts";

interface Asset {
  id: string;
  name: string;
  serialNumber: string;
  employee?: { name: string };
}

interface SupportLog {
  id: string;
  assetId: string;
  asset: { name: string; serialNumber: string };
  employeeName: string;
  issue: string;
  solution: string | null;
  status: string;
  createdAt: string;
}

import { collection, onSnapshot, query, orderBy, addDoc, serverTimestamp, getDocs } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { handleFirestoreError, OperationType } from "@/lib/firestore-errors";

export default function SupportDeskPage() {
  const { formatDate } = useSettings();
  const { user } = useAuth();
  const [logs, setLogs] = useState<SupportLog[]>([]);
  const [assets, setAssets] = useState<Asset[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [reportPeriod, setReportPeriod] = useState<"daily" | "weekly" | "monthly">("monthly");
  const [reportData, setReportData] = useState<any>(null);
  const [isReportModalOpen, setIsReportModalOpen] = useState(false);
  const [generatingReport, setGeneratingReport] = useState(false);
  
  const [formData, setFormData] = useState({
    assetId: "",
    employeeName: "",
    issue: "",
    solution: "",
    status: "Open"
  });

  useEffect(() => {
    if (!user) {
      setLoading(false);
      return;
    }
    const qLogs = query(collection(db, "support_logs"), orderBy("createdAt", "desc"));
    const unsubscribeLogs = onSnapshot(qLogs, (snapshot) => {
      const data = snapshot.docs.map(doc => {
        const logData = doc.data();
        return {
          id: doc.id,
          ...logData,
          createdAt: logData.createdAt?.toDate?.()?.toISOString() || new Date().toISOString(),
          asset: logData.asset || { name: "Unknown Asset", serialNumber: "N/A" }
        } as SupportLog;
      });
      setLogs(data);
      setLoading(false);
    }, (err) => {
      handleFirestoreError(err, OperationType.GET, "support_logs");
      setLoading(false);
    });

    const qAssets = query(collection(db, "assets"), orderBy("name", "asc"));
    const unsubscribeAssets = onSnapshot(qAssets, (snapshot) => {
      const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as any));
      setAssets(data);
    }, (err) => {
      handleFirestoreError(err, OperationType.GET, "assets");
    });

    return () => {
      unsubscribeLogs();
      unsubscribeAssets();
    };
  }, [user]);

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
        issue: "",
        solution: "",
        status: "Open"
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, "support_logs");
    } finally {
      setSubmitting(false);
    }
  };

  const fetchReport = async (period: "daily" | "weekly" | "monthly") => {
    setGeneratingReport(true);
    setReportPeriod(period);
    
    // Client-side report generation
    const now = new Date();
    let filteredReportLogs = logs;
    
    if (period === "daily") {
      filteredReportLogs = logs.filter(l => new Date(l.createdAt).toDateString() === now.toDateString());
    } else if (period === "weekly") {
      const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
      filteredReportLogs = logs.filter(l => new Date(l.createdAt) >= weekAgo);
    } else if (period === "monthly") {
      filteredReportLogs = logs.filter(l => {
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
      period
    });
    
    setIsReportModalOpen(true);
    setGeneratingReport(false);
  };

  const exportToCSV = (data: any) => {
    if (!data || !data.logs) return;

    const headers = ["Date", "Employee", "Asset", "Serial", "Issue", "Solution", "Status"];
    const rows = data.logs.map((log: any) => [
      formatDate(log.createdAt),
      log.employeeName,
      log.asset.name,
      log.asset.serialNumber,
      log.issue.replace(/,/g, ";"),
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

  const handlePrint = () => {
    window.print();
  };

  const COLORS = ["#3b82f6", "#f97316", "#ef4444", "#10b981"];

  const chartData = reportData ? Object.entries(reportData.statusBreakdown).map(([name, value]) => ({
    name,
    value
  })) : [];

  const filteredLogs = logs.filter(log => 
    log.issue.toLowerCase().includes(search.toLowerCase()) ||
    log.employeeName.toLowerCase().includes(search.toLowerCase()) ||
    log.asset.name.toLowerCase().includes(search.toLowerCase()) ||
    log.asset.serialNumber.toLowerCase().includes(search.toLowerCase())
  );

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "Resolved": return <Badge variant="success">{status}</Badge>;
      case "In Progress": return <Badge variant="warning">{status}</Badge>;
      case "Open": return <Badge variant="danger">{status}</Badge>;
      default: return <Badge variant="info">{status}</Badge>;
    }
  };

  const now = new Date();
  const supportsThisMonth = logs.filter(l => {
    const d = new Date(l.createdAt);
    return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
  }).length;

  return (
    <div className="space-y-10 pb-20">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <h1 className="text-4xl font-black text-gray-900 tracking-tight">Support Desk</h1>
          <p className="text-gray-500 font-bold tracking-tight mt-1">Manage technical issues and service requests.</p>
        </div>
        <div className="flex flex-wrap items-center gap-4">
          <div className="flex flex-col gap-2">
            <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1">Generate Reports</span>
            <div className="flex bg-white p-1.5 rounded-2xl border border-gray-100 shadow-sm">
              {(["daily", "weekly", "monthly"] as const).map((p) => (
                <button
                  key={p}
                  onClick={() => fetchReport(p)}
                  disabled={generatingReport}
                  className={cn(
                    "px-4 py-2 rounded-xl text-xs font-black uppercase tracking-widest transition-all",
                    reportPeriod === p && isReportModalOpen
                      ? "bg-mainetti-800 text-white shadow-lg shadow-mainetti-950/20"
                      : "text-gray-400 hover:text-gray-600"
                  )}
                >
                  {generatingReport && reportPeriod === p ? "..." : p}
                </button>
              ))}
            </div>
          </div>
          <div className="flex flex-col gap-2">
            <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1">Actions</span>
            <div className="flex items-center gap-2">
              <Link
                href="/tickets"
                className="flex items-center justify-center gap-2 px-6 py-4 bg-mainetti-900 text-white rounded-2xl font-black text-sm uppercase tracking-widest hover:bg-mainetti-950 transition-all shadow-xl shadow-mainetti-950/20"
              >
                <Ticket size={20} />
                Ticketing System
              </Link>
              <button 
                onClick={() => setIsModalOpen(true)}
                className="flex items-center justify-center gap-2 px-6 py-4 bg-mainetti-800 text-white rounded-2xl font-black text-sm uppercase tracking-widest hover:bg-mainetti-900 transition-all shadow-xl shadow-mainetti-950/20 cursor-pointer"
              >
                <Plus size={20} />
                Quick Log
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        <Card className="p-8 border-none shadow-sm bg-white rounded-[40px] flex items-center gap-6">
          <div className="w-16 h-16 bg-mainetti-50 text-mainetti-800 rounded-[24px] flex items-center justify-center">
            <TrendingUp size={32} />
          </div>
          <div>
            <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Supports This Month</p>
            <h3 className="text-3xl font-black text-gray-900 tracking-tight">{supportsThisMonth}</h3>
          </div>
        </Card>
        
        <Card className="p-8 border-none shadow-sm bg-white rounded-[40px] flex items-center gap-6">
          <div className="w-16 h-16 bg-orange-50 text-orange-600 rounded-[24px] flex items-center justify-center">
            <Clock size={32} />
          </div>
          <div>
            <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Pending Issues</p>
            <h3 className="text-3xl font-black text-gray-900 tracking-tight">
              {logs.filter(l => l.status !== "Resolved").length}
            </h3>
          </div>
        </Card>

        <Card className="p-8 border-none shadow-sm bg-white rounded-[40px] flex items-center gap-6">
          <div className="w-16 h-16 bg-green-50 text-green-600 rounded-[24px] flex items-center justify-center">
            <CheckCircle2 size={32} />
          </div>
          <div>
            <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Resolution Rate</p>
            <h3 className="text-3xl font-black text-gray-900 tracking-tight">
              {logs.length > 0 ? Math.round((logs.filter(l => l.status === "Resolved").length / logs.length) * 100) : 0}%
            </h3>
          </div>
        </Card>
      </div>

      <div className="flex flex-col md:flex-row gap-4">
        <div className="flex-1 flex items-center gap-4 bg-white p-5 rounded-3xl border border-gray-100 shadow-sm">
          <Search className="text-gray-400" size={22} />
          <input
            type="text"
            placeholder="Search by issue, employee, or asset..."
            className="flex-1 bg-transparent border-none focus:ring-0 text-sm font-bold placeholder:text-gray-300"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <button className="px-6 py-5 bg-white border border-gray-100 rounded-3xl text-gray-400 hover:text-gray-600 transition-colors shadow-sm flex items-center gap-2 font-bold text-sm">
          <Filter size={18} />
          Filters
        </button>
      </div>

      <Card className="border-none shadow-sm bg-white rounded-[40px] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-gray-50/50">
                <th className="px-8 py-6 text-[10px] font-black text-gray-400 uppercase tracking-widest border-b border-gray-50">Date</th>
                <th className="px-8 py-6 text-[10px] font-black text-gray-400 uppercase tracking-widest border-b border-gray-50">Employee</th>
                <th className="px-8 py-6 text-[10px] font-black text-gray-400 uppercase tracking-widest border-b border-gray-50">Asset</th>
                <th className="px-8 py-6 text-[10px] font-black text-gray-400 uppercase tracking-widest border-b border-gray-50">Issue</th>
                <th className="px-8 py-6 text-[10px] font-black text-gray-400 uppercase tracking-widest border-b border-gray-50">Status</th>
                <th className="px-8 py-6 text-[10px] font-black text-gray-400 uppercase tracking-widest border-b border-gray-50">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {loading ? (
                [1, 2, 3].map((i) => (
                  <tr key={i} className="animate-pulse">
                    <td colSpan={6} className="px-8 py-6"><div className="h-4 bg-gray-100 rounded w-full"></div></td>
                  </tr>
                ))
              ) : filteredLogs.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-8 py-20 text-center">
                    <div className="w-16 h-16 bg-gray-50 rounded-2xl flex items-center justify-center text-gray-300 mx-auto mb-4">
                      <History size={32} />
                    </div>
                    <p className="text-gray-400 font-bold">No support logs found.</p>
                  </td>
                </tr>
              ) : (
                filteredLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-gray-50/50 transition-colors group">
                    <td className="px-8 py-6 text-sm font-bold text-gray-500">{formatDate(log.createdAt)}</td>
                    <td className="px-8 py-6">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 bg-gray-100 rounded-full flex items-center justify-center text-gray-400">
                          <User size={14} />
                        </div>
                        <span className="text-sm font-black text-gray-900">{log.employeeName}</span>
                      </div>
                    </td>
                    <td className="px-8 py-6">
                      <div className="flex flex-col">
                        <span className="text-sm font-black text-gray-900">{log.asset.name}</span>
                        <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">{log.asset.serialNumber}</span>
                      </div>
                    </td>
                    <td className="px-8 py-6">
                      <p className="text-sm font-bold text-gray-600 line-clamp-1 max-w-xs">{log.issue}</p>
                    </td>
                    <td className="px-8 py-6">{getStatusBadge(log.status)}</td>
                    <td className="px-8 py-6">
                      <button className="p-2 text-gray-300 hover:text-mainetti-800 transition-colors cursor-pointer">
                        <FileText size={18} />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>

      <Modal
        isOpen={isReportModalOpen}
        onClose={() => setIsReportModalOpen(false)}
        title={`${reportPeriod.charAt(0).toUpperCase() + reportPeriod.slice(1)} Support Report`}
      >
        {reportData && (
          <div className="space-y-8 max-h-[80vh] overflow-y-auto pr-2 print:max-h-none print:overflow-visible">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="p-6 bg-mainetti-50 rounded-[32px] border border-mainetti-200">
                <p className="text-[10px] font-black text-mainetti-800 uppercase tracking-widest mb-1">Total Logs</p>
                <h4 className="text-2xl font-black text-mainetti-900">{reportData.totalLogs}</h4>
              </div>
              <div className="p-6 bg-green-50 rounded-[32px] border border-green-100">
                <p className="text-[10px] font-black text-green-400 uppercase tracking-widest mb-1">Resolved</p>
                <h4 className="text-2xl font-black text-green-600">{reportData.resolvedLogs}</h4>
              </div>
              <div className="p-6 bg-orange-50 rounded-[32px] border border-orange-100">
                <p className="text-[10px] font-black text-orange-400 uppercase tracking-widest mb-1">Resolution Rate</p>
                <h4 className="text-2xl font-black text-orange-600">{Math.round(reportData.resolutionRate)}%</h4>
              </div>
              <div className="p-6 bg-purple-50 rounded-[32px] border border-purple-100">
                <p className="text-[10px] font-black text-purple-400 uppercase tracking-widest mb-1">Period</p>
                <h4 className="text-sm font-black text-purple-600 uppercase tracking-widest">{reportPeriod}</h4>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              <div className="space-y-4">
                <h5 className="text-xs font-black text-gray-400 uppercase tracking-widest">Status Breakdown</h5>
                <div className="h-[250px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={chartData}
                        cx="50%"
                        cy="50%"
                        innerRadius={60}
                        outerRadius={80}
                        paddingAngle={5}
                        dataKey="value"
                      >
                        {chartData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip 
                        contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                      />
                      <Legend verticalAlign="bottom" height={36}/>
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="space-y-4">
                <h5 className="text-xs font-black text-gray-400 uppercase tracking-widest">Summary List</h5>
                <div className="space-y-3">
                  {Object.entries(reportData.statusBreakdown).map(([status, count]: [string, any]) => (
                    <div key={status} className="flex items-center justify-between p-4 bg-gray-50 rounded-2xl">
                      <span className="text-sm font-bold text-gray-600">{status}</span>
                      <span className="px-3 py-1 bg-white border border-gray-100 rounded-lg text-xs font-black text-gray-900">{count}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="space-y-4">
              <h5 className="text-xs font-black text-gray-400 uppercase tracking-widest">Detailed Logs</h5>
              <div className="border border-gray-100 rounded-3xl overflow-hidden">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-gray-50">
                      <th className="px-4 py-3 text-[10px] font-black text-gray-400 uppercase tracking-widest">Date</th>
                      <th className="px-4 py-3 text-[10px] font-black text-gray-400 uppercase tracking-widest">Employee</th>
                      <th className="px-4 py-3 text-[10px] font-black text-gray-400 uppercase tracking-widest">Issue</th>
                      <th className="px-4 py-3 text-[10px] font-black text-gray-400 uppercase tracking-widest">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-50">
                    {reportData.logs.slice(0, 10).map((log: any) => (
                      <tr key={log.id}>
                        <td className="px-4 py-3 text-xs font-bold text-gray-500">{formatDate(log.createdAt)}</td>
                        <td className="px-4 py-3 text-xs font-black text-gray-900">{log.employeeName}</td>
                        <td className="px-4 py-3 text-xs font-bold text-gray-600 truncate max-w-[150px]">{log.issue}</td>
                        <td className="px-4 py-3">{getStatusBadge(log.status)}</td>
                      </tr>
                    ))}
                    {reportData.logs.length > 10 && (
                      <tr>
                        <td colSpan={4} className="px-4 py-3 text-center text-[10px] font-black text-gray-400 uppercase tracking-widest">
                          + {reportData.logs.length - 10} more logs (Export to see all)
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="flex items-center gap-3 pt-4 print:hidden">
              <button 
                onClick={() => setIsReportModalOpen(false)}
                className="px-6 py-4 text-sm font-bold text-gray-500 hover:bg-gray-50 rounded-2xl transition-all"
              >
                Close
              </button>
              <button 
                onClick={handlePrint}
                className="flex items-center justify-center gap-2 px-6 py-4 bg-gray-100 text-gray-600 rounded-2xl font-black text-sm uppercase tracking-widest hover:bg-gray-200 transition-all"
              >
                <Printer size={18} />
                Print
              </button>
              <button 
                onClick={() => exportToCSV(reportData)}
                className="flex-1 flex items-center justify-center gap-2 px-6 py-4 bg-mainetti-800 text-white rounded-2xl font-black text-sm uppercase tracking-widest hover:bg-mainetti-900 transition-all shadow-xl shadow-mainetti-950/20 cursor-pointer"
              >
                <Download size={18} />
                Export CSV
              </button>
            </div>
          </div>
        )}
      </Modal>

      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="Quick Support Log"
      >
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="space-y-2">
            <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Select Asset</label>
            <div className="relative">
              <Package className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
              <select 
                required
                value={formData.assetId}
                onChange={(e) => {
                  const assetId = e.target.value;
                  const selectedAsset = assets.find(a => a.id === assetId);
                  setFormData({ 
                    ...formData, 
                    assetId,
                    employeeName: selectedAsset?.employee?.name || formData.employeeName 
                  });
                }}
                className="w-full pl-12 pr-4 py-3 bg-gray-50 border border-gray-100 rounded-xl text-sm font-bold focus:ring-4 focus:ring-blue-50 focus:border-blue-200 outline-none transition-all appearance-none"
              >
                <option value="">Choose an asset...</option>
                {assets.map(asset => (
                  <option key={asset.id} value={asset.id}>{asset.name} ({asset.serialNumber})</option>
                ))}
              </select>
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Employee Name</label>
            <div className="relative">
              <User className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
              <input 
                required
                type="text"
                value={formData.employeeName}
                onChange={(e) => setFormData({ ...formData, employeeName: e.target.value })}
                className="w-full pl-12 pr-4 py-3 bg-gray-50 border border-gray-100 rounded-xl text-sm font-bold focus:ring-4 focus:ring-blue-50 focus:border-blue-200 outline-none transition-all"
                placeholder="Who requested support?"
              />
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Issue Description</label>
            <div className="relative">
              <AlertCircle className="absolute left-4 top-4 text-gray-400" size={18} />
              <textarea 
                required
                value={formData.issue}
                onChange={(e) => setFormData({ ...formData, issue: e.target.value })}
                className="w-full pl-12 pr-4 py-3 bg-gray-50 border border-gray-100 rounded-xl text-sm font-bold focus:ring-4 focus:ring-blue-50 focus:border-blue-200 outline-none transition-all min-h-[100px]"
                placeholder="Describe the technical problem..."
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Status</label>
              <div className="relative">
                <Clock className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                <select 
                  value={formData.status}
                  onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                  className="w-full pl-12 pr-4 py-3 bg-gray-50 border border-gray-100 rounded-xl text-sm font-bold focus:ring-4 focus:ring-blue-50 focus:border-blue-200 outline-none transition-all appearance-none"
                >
                  <option value="Open">Open</option>
                  <option value="In Progress">In Progress</option>
                  <option value="Resolved">Resolved</option>
                </select>
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Solution (Optional)</label>
            <div className="relative">
              <CheckCircle2 className="absolute left-4 top-4 text-gray-400" size={18} />
              <textarea 
                value={formData.solution}
                onChange={(e) => setFormData({ ...formData, solution: e.target.value })}
                className="w-full pl-12 pr-4 py-3 bg-gray-50 border border-gray-100 rounded-xl text-sm font-bold focus:ring-4 focus:ring-mainetti-100 focus:border-mainetti-300 outline-none transition-all min-h-[80px]"
                placeholder="How was it fixed?"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-4">
            <button 
              type="button"
              onClick={() => setIsModalOpen(false)}
              className="px-6 py-3 text-sm font-bold text-gray-500 hover:bg-gray-50 rounded-xl transition-all cursor-pointer"
            >
              Cancel
            </button>
            <button 
              type="submit"
              disabled={submitting}
              className="px-8 py-3 bg-mainetti-800 text-white rounded-xl font-bold text-sm hover:bg-mainetti-900 transition-all shadow-lg shadow-mainetti-950/20 disabled:opacity-50 cursor-pointer"
            >
              {submitting ? "Logging..." : "Save Log"}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
