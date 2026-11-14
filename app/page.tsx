"use client";

import { useState, useEffect } from "react";
import Image from "next/image";
import { 
  Package, 
  Users, 
  FileText, 
  AlertCircle,
  TrendingUp,
  Plus,
  Settings as SettingsIcon,
  Activity,
  Cpu,
  Database,
  ShieldCheck,
  LifeBuoy,
  CheckCircle2,
  FileSpreadsheet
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
  Cell
} from "recharts";

const chartData = [
  { name: 'Jan', assets: 400, licenses: 240 },
  { name: 'Feb', assets: 450, licenses: 260 },
  { name: 'Mar', assets: 520, licenses: 300 },
  { name: 'Apr', assets: 600, licenses: 320 },
  { name: 'May', assets: 750, licenses: 400 },
  { name: 'Jun', assets: 820, licenses: 450 },
];

const distributionData = [
  { name: 'Laptops', value: 400, color: '#851435' },
  { name: 'Desktops', value: 300, color: '#7c3aed' },
  { name: 'Monitors', value: 300, color: '#db2777' },
  { name: 'Other', value: 200, color: '#ea580c' },
];

import { collection, onSnapshot, query, orderBy, limit, getCountFromServer, where, Timestamp } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { handleFirestoreError, OperationType } from "@/lib/firestore-errors";

export default function Dashboard() {
  const router = useRouter();
  const { settings, formatDate, activeSisterConcern } = useSettings();
  const { user, signIn } = useAuth();
  const [stats, setStats] = useState({
    assetCount: 0,
    assignedCount: 0,
    repairCount: 0,
    licenseCount: 0,
    supportCount: 0,
  });
  const [activities, setActivities] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalType, setModalType] = useState<"asset" | "license" | null>(null);

  useEffect(() => {
    if (!user) {
      setLoading(false);
      return;
    }

    setLoading(true);
    
    // Real-time listener for activities
    const activityQuery = query(
      collection(db, "asset_history"),
      orderBy("timestamp", "desc"),
      limit(10)
    );

    const unsubscribeActivities = onSnapshot(activityQuery, (snapshot) => {
      const activityData = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      setActivities(activityData);
    }, (error) => {
      handleFirestoreError(error, OperationType.GET, "asset_history");
    });

    // Real-time listener for stats (simplified for now, ideally use cloud functions or a stats doc)
    // For now we'll just fetch them once and then listen to changes if needed, 
    // but a simple approach is to listen to the collections.
    
    const defaultCompany = settings.sisterConcerns?.[0]?.name || settings.companyName || "Mainetti Bangladesh Ltd.";
    const unsubscribeAssets = onSnapshot(collection(db, "assets"), (snapshot) => {
      try {
        const allAssets = snapshot.docs.map(doc => doc.data() as any);
        const filtered = activeSisterConcern === "All"
          ? allAssets
          : allAssets.filter(a => (a.sisterConcern || defaultCompany) === activeSisterConcern);

        setStats(prev => ({
          ...prev,
          assetCount: filtered.length,
          assignedCount: filtered.filter(a => a.status === "Deployed").length,
          repairCount: filtered.filter(a => a.status === "In Repair").length
        }));
      } catch (error) {
        handleFirestoreError(error, OperationType.GET, "assets");
      }
    });

    const unsubscribeLicenses = onSnapshot(collection(db, "licenses"), async () => {
      try {
        const licenseCount = await getCountFromServer(collection(db, "licenses"));
        setStats(prev => ({
          ...prev,
          licenseCount: licenseCount.data().count
        }));
      } catch (error) {
        handleFirestoreError(error, OperationType.GET, "licenses");
      }
    });

    const unsubscribeSupport = onSnapshot(collection(db, "support_logs"), async () => {
      try {
        const now = new Date();
        const firstDayOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
        const supportCount = await getCountFromServer(query(
          collection(db, "support_logs"), 
          where("createdAt", ">=", Timestamp.fromDate(firstDayOfMonth))
        ));
        setStats(prev => ({
          ...prev,
          supportCount: supportCount.data().count
        }));
      } catch (error) {
        handleFirestoreError(error, OperationType.GET, "support_logs");
      }
    });

    setLoading(false);

    return () => {
      unsubscribeActivities();
      unsubscribeAssets();
      unsubscribeLicenses();
      unsubscribeSupport();
    };
  }, [user, activeSisterConcern, settings]);

  const fetchData = async () => {
    // With onSnapshot, manual refresh is less necessary but we can keep the button
    // for force re-sync or just UI feedback.
  };

  const statCards = [
    { label: "Total Assets", value: stats.assetCount, icon: Package, color: "text-mainetti-800", bg: "bg-mainetti-50" },
    { label: "Assigned", value: stats.assignedCount, icon: Users, color: "text-green-600", bg: "bg-green-50" },
    { label: "In Repair", value: stats.repairCount, icon: AlertCircle, color: "text-yellow-600", bg: "bg-yellow-50" },
    { label: "Software Licenses", value: stats.licenseCount, icon: FileText, color: "text-purple-600", bg: "bg-purple-50" },
    { label: "Supports (Month)", value: stats.supportCount, icon: LifeBuoy, color: "text-orange-600", bg: "bg-orange-50" },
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
            <div className="flex items-center gap-2">
              <h2 className="text-2xl sm:text-4xl font-black text-gray-900 tracking-tighter">
                {activeSisterConcern !== "All" ? activeSisterConcern : (settings.companyName || "Mainetti IT")}
              </h2>
              <span className="text-[10px] font-black uppercase tracking-wider bg-mainetti-50 text-mainetti-800 border border-mainetti-200 px-2.5 py-0.5 rounded-full shrink-0">
                {activeSisterConcern !== "All" ? "Sister Concern" : "Enterprise Portal"}
              </span>
            </div>
            <p className="text-gray-500 font-bold tracking-tight text-xs sm:text-sm">
              {settings.divisionName || "Real-time IT asset performance, inventory & distribution."}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 bg-white px-4 py-2 rounded-2xl border border-gray-100 shadow-sm">
            <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
            <span className="text-xs font-black text-gray-600 uppercase tracking-widest">System Online</span>
          </div>
          <button 
            onClick={() => fetchData()}
            className="p-2.5 bg-white border border-gray-100 rounded-2xl text-gray-500 hover:text-mainetti-800 hover:bg-mainetti-50 transition-all shadow-sm"
          >
            <Activity size={20} />
          </button>
        </div>
      </div>

      {!user && (
        <Card className="p-6 bg-gradient-to-r from-[#450719] via-[#70132E] to-[#851435] text-white rounded-3xl shadow-xl flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="space-y-1 text-center md:text-left">
            <h3 className="text-lg font-black tracking-tight">Sign In to Synchronize Company Assets</h3>
            <p className="text-xs text-rose-100/80 font-medium">
              You are currently viewing in guest mode. Sign in to view live inventory, assign equipment, manage software licenses, and create support tickets.
            </p>
          </div>
          <button
            onClick={signIn}
            className="px-6 py-3 bg-white hover:bg-rose-50 text-mainetti-900 rounded-2xl font-bold text-xs uppercase tracking-wider transition-all shadow-lg shadow-mainetti-950/20 shrink-0"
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
          onSuccess={() => {
            setModalType(null);
            fetchData();
          }}
          onCancel={() => setModalType(null)}
        />
      </Modal>

      <Modal
        isOpen={modalType === "license"}
        onClose={() => setModalType(null)}
        title="Add New License"
      >
        <LicenseForm 
          onSuccess={() => {
            setModalType(null);
            fetchData();
          }}
          onCancel={() => setModalType(null)}
        />
      </Modal>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6">
        {statCards.map((stat) => (
          <Card key={stat.label} className="p-8 hover:shadow-2xl hover:shadow-mainetti-100/50 transition-all duration-500 border-none shadow-sm bg-white rounded-[32px] group overflow-hidden relative">
            <div className="absolute -right-4 -top-4 w-24 h-24 bg-gray-50 rounded-full group-hover:scale-150 transition-transform duration-700 opacity-50"></div>
            <div className="relative z-10">
              <div className="flex items-center justify-between mb-6">
                <div className={`p-4 rounded-2xl ${stat.bg} ${stat.color} shadow-lg shadow-current/10`}>
                  <stat.icon size={28} />
                </div>
                <div className="flex items-center gap-1 text-green-600 text-[10px] font-black bg-green-50 px-2 py-1 rounded-lg uppercase tracking-widest">
                  <TrendingUp size={12} />
                  <span>+12%</span>
                </div>
              </div>
              <p className="text-xs text-gray-400 font-black uppercase tracking-[0.2em]">{stat.label}</p>
              <h3 className="text-5xl font-black text-gray-900 mt-2 tracking-tighter">
                {loading ? "..." : (stat.value?.toLocaleString("en-US") || "0")}
              </h3>
            </div>
          </Card>
        ))}
      </div>

      {/* Rapid Operational Action Hub & Alerts Banner */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div 
          onClick={() => router.push("/audit")}
          className="p-6 bg-gradient-to-r from-emerald-900 to-emerald-950 text-white rounded-3xl cursor-pointer hover:shadow-xl transition-all group border border-emerald-800 space-y-2"
        >
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-black uppercase tracking-widest text-emerald-300">Floor Verification</span>
            <span className="p-1.5 rounded-xl bg-white/10 group-hover:scale-110 transition-transform">
              <CheckCircle2 size={16} />
            </span>
          </div>
          <h4 className="text-base font-black">Rapid Physical Audit Mode</h4>
          <p className="text-xs text-emerald-100/70 font-medium">Scan physical asset tags, verify location, & generate variance reports.</p>
        </div>

        <div 
          onClick={() => router.push("/assets")}
          className="p-6 bg-gradient-to-r from-purple-900 to-purple-950 text-white rounded-3xl cursor-pointer hover:shadow-xl transition-all group border border-purple-800 space-y-2"
        >
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-black uppercase tracking-widest text-purple-300">Spreadsheet Batching</span>
            <span className="p-1.5 rounded-xl bg-white/10 group-hover:scale-110 transition-transform">
              <FileSpreadsheet size={16} />
            </span>
          </div>
          <h4 className="text-base font-black">Bulk Excel/CSV Importer</h4>
          <p className="text-xs text-purple-100/70 font-medium">Drag & drop or paste tabular records to batch-create inventory & staff.</p>
        </div>

        <div 
          onClick={() => router.push("/software")}
          className="p-6 bg-gradient-to-r from-[#450719] to-[#70132E] text-white rounded-3xl cursor-pointer hover:shadow-xl transition-all group border border-rose-900/60 space-y-2"
        >
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-black uppercase tracking-widest text-rose-300">Compliance & Expiry</span>
            <span className="p-1.5 rounded-xl bg-white/10 group-hover:scale-110 transition-transform">
              <ShieldCheck size={16} />
            </span>
          </div>
          <h4 className="text-base font-black">License & Warranty Tracker</h4>
          <p className="text-xs text-rose-100/70 font-medium">Monitor seat quotas, expiring software, & OEM warranty coverage.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <Card className="lg:col-span-2 p-8 border-none shadow-sm bg-white rounded-[40px] overflow-hidden">
          <div className="flex items-center justify-between mb-8">
            <div>
              <h3 className="text-2xl font-black text-gray-900 tracking-tight">Growth Analytics</h3>
              <p className="text-sm text-gray-400 font-bold">Asset & License acquisition over time.</p>
            </div>
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 bg-mainetti-800 rounded-full"></div>
                <span className="text-xs font-bold text-gray-600">Assets</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 bg-purple-600 rounded-full"></div>
                <span className="text-xs font-bold text-gray-600">Licenses</span>
              </div>
            </div>
          </div>
          <div className="h-[350px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData}>
                <defs>
                  <linearGradient id="colorAssets" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#851435" stopOpacity={0.2}/>
                    <stop offset="95%" stopColor="#851435" stopOpacity={0}/>
                  </linearGradient>
                  <linearGradient id="colorLicenses" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#7c3aed" stopOpacity={0.1}/>
                    <stop offset="95%" stopColor="#7c3aed" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis 
                  dataKey="name" 
                  axisLine={false} 
                  tickLine={false} 
                  tick={{ fill: '#94a3b8', fontSize: 12, fontWeight: 700 }}
                  dy={10}
                />
                <YAxis 
                  axisLine={false} 
                  tickLine={false} 
                  tick={{ fill: '#94a3b8', fontSize: 12, fontWeight: 700 }}
                />
                <Tooltip 
                  contentStyle={{ 
                    backgroundColor: '#fff', 
                    borderRadius: '20px', 
                    border: 'none', 
                    boxShadow: '0 20px 25px -5px rgb(0 0 0 / 0.1)' 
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
          <h3 className="text-2xl font-black text-gray-900 tracking-tight mb-2">Distribution</h3>
          <p className="text-sm text-gray-400 font-bold mb-8">Asset categories breakdown.</p>
          <div className="h-[250px] w-full relative">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={distributionData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={100}
                  paddingAngle={8}
                  dataKey="value"
                >
                  {distributionData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-center pointer-events-none">
              <p className="text-3xl font-black text-gray-900">1.2k</p>
              <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Total</p>
            </div>
          </div>
          <div className="mt-8 space-y-3">
            {distributionData.map((item) => (
              <div key={item.name} className="flex items-center justify-between p-3 bg-gray-50 rounded-2xl">
                <div className="flex items-center gap-3">
                  <div className="w-3 h-3 rounded-full" style={{ backgroundColor: item.color }}></div>
                  <span className="text-sm font-bold text-gray-700">{item.name}</span>
                </div>
                <span className="text-sm font-black text-gray-900">{item.value}</span>
              </div>
            ))}
          </div>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <Card className="lg:col-span-2 p-8 border-none shadow-sm bg-white rounded-[40px]">
          <div className="flex items-center justify-between mb-8">
            <div>
              <h3 className="text-2xl font-black text-gray-900 tracking-tight">Recent Activity</h3>
              <p className="text-sm text-gray-400 font-bold">Latest check-ins and check-outs.</p>
            </div>
            <button 
              onClick={() => router.push("/reporting")}
              className="px-6 py-2.5 bg-gray-50 text-gray-900 rounded-2xl text-sm font-black hover:bg-gray-100 transition-all"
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
              activities.map((activity) => (
                <div key={activity.id} className="flex items-center gap-5 p-5 rounded-[24px] hover:bg-gray-50 transition-all border border-transparent hover:border-gray-100 group">
                  <div className={`w-14 h-14 rounded-2xl flex items-center justify-center transition-all shadow-sm ${
                    activity.action === "Check-out" ? "bg-mainetti-50 text-mainetti-800" : "bg-green-50 text-green-600"
                  }`}>
                    <Package size={28} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-base font-black text-gray-900 truncate tracking-tight">
                      {activity.asset?.name || "Unknown Asset"}
                    </p>
                    <p className="text-xs text-gray-500 font-bold mt-1">
                      {activity.action} by <span className="text-mainetti-800 font-black">{activity.employee?.name || "Unknown Employee"}</span> • <span className="text-gray-400">{activity.asset?.serialNumber || "N/A"}</span>
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-xs font-black text-gray-900 tracking-tight">
                      {formatDate(activity.timestamp)}
                    </p>
                    <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mt-1">
                      {new Date(activity.timestamp).toLocaleTimeString("en-US", { hour: '2-digit', minute: '2-digit' })}
                    </p>
                  </div>
                </div>
              ))
            ) : (
              <div className="py-20 text-center border-4 border-dashed border-gray-50 rounded-[40px]">
                <Package size={48} className="mx-auto text-gray-200 mb-4" />
                <p className="text-gray-400 font-black uppercase tracking-widest">No activity recorded yet</p>
              </div>
            )}
          </div>
        </Card>

        <div className="space-y-8">
          <Card className="p-8 border-none shadow-sm bg-white rounded-[40px]">
            <h3 className="text-2xl font-black text-gray-900 tracking-tight mb-6">System Status</h3>
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-mainetti-50 text-mainetti-800 rounded-2xl flex items-center justify-center">
                    <Cpu size={24} />
                  </div>
                  <div>
                    <p className="text-sm font-black text-gray-900">CPU Load</p>
                    <p className="text-xs text-gray-400 font-bold">Stable</p>
                  </div>
                </div>
                <span className="text-sm font-black text-mainetti-800">24%</span>
              </div>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-purple-50 text-purple-600 rounded-2xl flex items-center justify-center">
                    <Database size={24} />
                  </div>
                  <div>
                    <p className="text-sm font-black text-gray-900">Database</p>
                    <p className="text-xs text-gray-400 font-bold">Healthy</p>
                  </div>
                </div>
                <span className="text-sm font-black text-purple-600">1.2ms</span>
              </div>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-green-50 text-green-600 rounded-2xl flex items-center justify-center">
                    <ShieldCheck size={24} />
                  </div>
                  <div>
                    <p className="text-sm font-black text-gray-900">Security</p>
                    <p className="text-xs text-gray-400 font-bold">Encrypted</p>
                  </div>
                </div>
                <span className="text-sm font-black text-green-600">Active</span>
              </div>
            </div>
          </Card>

          <Card className="p-8 border-none shadow-sm bg-gradient-to-br from-[#851435] via-[#70132E] to-[#450719] rounded-[40px] text-white relative overflow-hidden group">
            <div className="absolute -right-10 -bottom-10 w-40 h-40 bg-white/10 rounded-full group-hover:scale-150 transition-transform duration-700"></div>
            <div className="relative z-10">
              <h3 className="text-2xl font-black tracking-tight mb-2">Need Help?</h3>
              <p className="text-rose-100/90 text-sm font-bold mb-6">Check our knowledge base or contact the IT Help Desk.</p>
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
