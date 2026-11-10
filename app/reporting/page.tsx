"use client";

import { useState, useEffect } from "react";
import { 
  BarChart3, 
  PieChart, 
  TrendingUp, 
  Download,
  Calendar,
  Filter,
  MoreVertical
} from "lucide-react";
import Card from "@/components/Card";
import { useAuth } from "@/context/AuthContext";

import { collection, onSnapshot, query } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { handleFirestoreError, OperationType } from "@/lib/firestore-errors";

export default function Reporting() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState<any>(null);

  useEffect(() => {
    if (!user) {
      setLoading(false);
      return;
    }
    const unsubscribeAssets = onSnapshot(collection(db, "assets"), (snapshot) => {
      const assets = snapshot.docs.map(doc => doc.data());
      const assetCount = assets.length;
      const assignedCount = assets.filter(a => a.employeeId).length;
      
      const categoryMap = assets.reduce((acc: any, a: any) => {
        acc[a.category] = (acc[a.category] || 0) + 1;
        return acc;
      }, {});

      const categoryDistribution = Object.entries(categoryMap).map(([label, count]) => ({
        label,
        count
      }));

      setStats({
        assetCount,
        assignedCount,
        categoryDistribution
      });
      setLoading(false);
    }, (err) => {
      handleFirestoreError(err, OperationType.GET, "assets");
      setLoading(false);
    });

    return () => unsubscribeAssets();
  }, [user]);

  const reports = [
    { title: "Asset Lifecycle Report", type: "Bar Chart", date: new Date().toLocaleDateString("en-US"), status: "Ready" },
    { title: "Software Compliance Audit", type: "Pie Chart", date: new Date().toLocaleDateString("en-US"), status: "Ready" },
    { title: "Inventory Valuation", type: "Line Chart", date: new Date().toLocaleDateString("en-US"), status: "Ready" },
    { title: "Employee Asset Assignment", type: "Table", date: new Date().toLocaleDateString("en-US"), status: "Ready" },
  ];

  const categoryColors: Record<string, string> = {
    "Laptops": "bg-mainetti-800",
    "Monitors": "bg-purple-500",
    "Mobile": "bg-green-500",
    "Peripherals": "bg-yellow-500",
    "Servers": "bg-red-500",
  };

  const getCompliancePercentage = () => {
    if (!stats) return 0;
    const total = stats.assetCount || 1;
    const deployed = stats.assignedCount || 0;
    return Math.round((deployed / total) * 100);
  };

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Reporting</h2>
          <p className="text-gray-500">Generate and view inventory reports.</p>
        </div>
        <div className="flex items-center gap-4">
          <button className="flex items-center gap-2 px-4 py-2 bg-white text-gray-600 rounded-xl font-semibold border border-gray-100 shadow-sm hover:bg-gray-50 transition-all">
            <Filter size={18} />
            Filters
          </button>
          <button className="flex items-center gap-2 px-4 py-2 bg-mainetti-800 text-white rounded-xl font-semibold hover:bg-mainetti-900 transition-all shadow-sm active:scale-95 cursor-pointer">
            <Download size={18} />
            Export All
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <Card className="p-6 lg:col-span-2">
          <h3 className="text-lg font-bold text-gray-900 mb-6">Asset Distribution by Category</h3>
          <div className="flex items-end justify-between h-64 gap-4 px-4">
            {loading ? (
              Array(5).fill(0).map((_, i) => (
                <div key={i} className="flex-1 bg-gray-50 rounded-t-xl animate-pulse" style={{ height: '40%' }} />
              ))
            ) : stats?.categoryDistribution?.length > 0 ? (
              stats.categoryDistribution.map((bar: any) => {
                const maxCount = Math.max(...stats.categoryDistribution.map((c: any) => c.count));
                const height = (bar.count / maxCount) * 100;
                return (
                  <div key={bar.label} className="flex-1 flex flex-col items-center gap-4 group">
                    <div 
                      className={`w-full ${categoryColors[bar.label] || "bg-gray-400"} rounded-t-xl transition-all duration-500 hover:opacity-80 relative`}
                      style={{ height: `${height}%` }}
                    >
                      <div className="absolute -top-8 left-1/2 -translate-x-1/2 bg-gray-900 text-white text-[10px] px-2 py-1 rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap">
                        {bar.count} units
                      </div>
                    </div>
                    <span className="text-xs font-bold text-gray-500 uppercase tracking-wider truncate w-full text-center">{bar.label}</span>
                  </div>
                );
              })
            ) : (
              <div className="w-full h-full flex items-center justify-center text-gray-400 font-bold">
                No data available
              </div>
            )}
          </div>
        </Card>

        <Card className="p-6">
          <h3 className="text-lg font-bold text-gray-900 mb-6">Deployment Status</h3>
          <div className="flex items-center justify-center h-64">
            <div className="relative w-48 h-48 rounded-full border-[16px] border-gray-100 flex items-center justify-center">
              <div 
                className="absolute inset-0 rounded-full border-[16px] border-green-500 border-t-transparent border-r-transparent transform transition-transform duration-1000"
                style={{ transform: `rotate(${getCompliancePercentage() * 3.6 - 45}deg)` }}
              ></div>
              <div className="text-center">
                <p className="text-3xl font-bold text-gray-900">{getCompliancePercentage()}%</p>
                <p className="text-[10px] font-bold text-gray-500 uppercase tracking-wider">Deployed</p>
              </div>
            </div>
          </div>
        </Card>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {reports.map((report) => (
          <Card key={report.title} className="p-6 hover:shadow-md transition-shadow">
            <div className="flex items-start justify-between mb-4">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-gray-100 text-gray-400 rounded-2xl flex items-center justify-center">
                  <BarChart3 size={24} />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-gray-900">{report.title}</h3>
                  <p className="text-xs text-gray-500">{report.type} • {report.date}</p>
                </div>
              </div>
              <button className="p-2 text-gray-400 hover:text-gray-900 hover:bg-gray-100 rounded-xl transition-all">
                <MoreVertical size={18} />
              </button>
            </div>
            <div className="flex items-center justify-between mt-6">
              <div className="flex items-center gap-2 text-green-600 text-xs font-bold bg-green-50 px-2 py-1 rounded-lg">
                <TrendingUp size={14} />
                <span>{report.status}</span>
              </div>
              <button className="text-sm font-bold text-mainetti-800 hover:text-mainetti-950 transition-colors flex items-center gap-2 cursor-pointer">
                <Download size={16} />
                Download PDF
              </button>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
