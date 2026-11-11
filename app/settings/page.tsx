"use client";

import { useState, useEffect, Suspense } from "react";
import { 
  Settings as SettingsIcon, 
  Save, 
  Building2, 
  Globe, 
  Calendar, 
  Banknote,
  CheckCircle2,
  AlertCircle,
  Users as UsersIcon,
  Lock,
  Bell,
  ShieldCheck,
  Activity,
  MapPin,
  Briefcase,
  FileSpreadsheet,
  ExternalLink
} from "lucide-react";
import Link from "next/link";
import Card from "@/components/Card";
import { useSettings } from "@/context/SettingsContext";
import UserManagement from "@/components/UserManagement";
import LocationManagement from "@/components/LocationManagement";
import DepartmentManagement from "@/components/DepartmentManagement";
import { useSearchParams } from "next/navigation";
import { useAuth } from "@/context/AuthContext";

import { doc, getDoc, setDoc } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { handleFirestoreError, OperationType } from "@/lib/firestore-errors";

function SettingsContent() {
  const { refreshSettings } = useSettings();
  const { user } = useAuth();
  const searchParams = useSearchParams();
  const initialTab = searchParams.get("tab") as any;
  
  const [activeTab, setActiveTab] = useState<"general" | "users" | "security" | "notifications" | "advanced" | "locations" | "departments">(
    initialTab && ["general", "users", "security", "notifications", "advanced", "locations", "departments"].includes(initialTab) 
      ? initialTab 
      : "general"
  );

  useEffect(() => {
    const tab = searchParams.get("tab");
    if (tab && ["general", "users", "security", "notifications", "advanced", "locations", "departments"].includes(tab)) {
      setActiveTab(tab as any);
    }
  }, [searchParams]);

  const [settings, setSettings] = useState({
    companyName: "Mainetti IT",
    currency: "USD",
    dateFormat: "MM/DD/YYYY",
    timezone: "UTC",
    emailNotifications: true,
    lowStockAlerts: true,
    maintenanceMode: false,
    autoBackup: true,
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ type: "success" | "error", text: string } | null>(null);

  useEffect(() => {
    const fetchSettings = async () => {
      if (!user) {
        setLoading(false);
        return;
      }
      try {
        const docRef = doc(db, "settings", "default");
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
          const data = docSnap.data() as any;
          if (data.companyName === "ITAM Pro" || !data.companyName) {
            data.companyName = "Mainetti IT";
          }
          setSettings(data);
        }
      } catch (error) {
        handleFirestoreError(error, OperationType.GET, "settings/default");
      } finally {
        setLoading(false);
      }
    };
    fetchSettings();
  }, [user]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMessage(null);
    try {
      const docRef = doc(db, "settings", "default");
      await setDoc(docRef, {
        ...settings,
        updatedAt: new Date().toISOString()
      });
      setMessage({ type: "success", text: "Settings saved successfully!" });
      await refreshSettings();
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, "settings/default");
      setMessage({ type: "error", text: "An error occurred while saving." });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-mainetti-800"></div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto space-y-10 pb-20">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 px-2">
        <div>
          <h1 className="text-5xl font-black text-gray-900 tracking-tighter">Settings</h1>
          <p className="text-gray-500 font-bold tracking-tight mt-2 text-lg">Manage your workspace preferences and system configuration.</p>
        </div>
        <div className="flex items-center gap-2 p-1.5 bg-white border border-gray-100 rounded-[24px] shadow-sm overflow-x-auto no-scrollbar">
          {[
            { id: "general", icon: SettingsIcon, label: "General" },
            { id: "users", icon: UsersIcon, label: "Users" },
            { id: "locations", icon: MapPin, label: "Locations" },
            { id: "departments", icon: Briefcase, label: "Departments" },
            { id: "security", icon: Lock, label: "Security" },
            { id: "notifications", icon: Bell, label: "Alerts" },
            { id: "advanced", icon: Globe, label: "Advanced" },
          ].map((tab) => (
            <button 
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`flex items-center gap-2 px-6 py-3.5 rounded-[18px] font-black text-xs uppercase tracking-widest transition-all shrink-0 cursor-pointer ${
                activeTab === tab.id ? "bg-mainetti-800 text-white shadow-xl shadow-mainetti-950/20" : "text-gray-400 hover:bg-gray-50 hover:text-gray-600"
              }`}
            >
              <tab.icon size={16} />
              <span>{tab.label}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
        <div className="lg:col-span-8 space-y-8">
          {activeTab === "general" && (
            <div 
              className="space-y-8"
            >
              <Card className="p-10 border-none shadow-sm bg-white rounded-[40px]">
                <div className="flex items-center gap-4 mb-10">
                  <div className="p-4 bg-mainetti-50 text-mainetti-800 rounded-2xl shadow-sm">
                    <Building2 size={24} />
                  </div>
                  <div>
                    <h2 className="text-2xl font-black text-gray-900 tracking-tight">Organization Details</h2>
                    <p className="text-sm text-gray-400 font-bold">Basic information about your company.</p>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
                  <div className="space-y-3">
                    <label className="text-[10px] font-black text-gray-400 uppercase tracking-[0.2em]">Company Name</label>
                    <input 
                      type="text"
                      value={settings.companyName}
                      onChange={(e) => setSettings({ ...settings, companyName: e.target.value })}
                      className="w-full px-6 py-4 bg-gray-50 border border-transparent rounded-2xl text-sm font-black focus:bg-white focus:ring-4 focus:ring-blue-50 focus:border-blue-200 outline-none transition-all"
                      placeholder="Enter company name"
                    />
                  </div>
                  <div className="space-y-3">
                    <label className="text-[10px] font-black text-gray-400 uppercase tracking-[0.2em]">Currency</label>
                    <div className="relative">
                      <Banknote className="absolute left-6 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                      <select 
                        value={settings.currency}
                        onChange={(e) => setSettings({ ...settings, currency: e.target.value })}
                        className="w-full pl-14 pr-6 py-4 bg-gray-50 border border-transparent rounded-2xl text-sm font-black focus:bg-white focus:ring-4 focus:ring-blue-50 focus:border-blue-200 outline-none transition-all appearance-none"
                      >
                        <option value="BDT">BDT - Bangladeshi Taka</option>
                        <option value="USD">USD - US Dollar</option>
                        <option value="EUR">EUR - Euro</option>
                        <option value="GBP">GBP - British Pound</option>
                        <option value="JPY">JPY - Japanese Yen</option>
                      </select>
                    </div>
                  </div>
                </div>
              </Card>

              <Card className="p-10 border-none shadow-sm bg-white rounded-[40px]">
                <div className="flex items-center gap-4 mb-10">
                  <div className="p-4 bg-purple-50 text-purple-600 rounded-2xl shadow-sm">
                    <Globe size={24} />
                  </div>
                  <div>
                    <h2 className="text-2xl font-black text-gray-900 tracking-tight">Localization</h2>
                    <p className="text-sm text-gray-400 font-bold">Time and date preferences.</p>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
                  <div className="space-y-3">
                    <label className="text-[10px] font-black text-gray-400 uppercase tracking-[0.2em]">Date Format</label>
                    <div className="relative">
                      <Calendar className="absolute left-6 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                      <select 
                        value={settings.dateFormat}
                        onChange={(e) => setSettings({ ...settings, dateFormat: e.target.value })}
                        className="w-full pl-14 pr-6 py-4 bg-gray-50 border border-transparent rounded-2xl text-sm font-black focus:bg-white focus:ring-4 focus:ring-blue-50 focus:border-blue-200 outline-none transition-all appearance-none"
                      >
                        <option value="MM/DD/YYYY">MM/DD/YYYY</option>
                        <option value="DD/MM/YYYY">DD/MM/YYYY</option>
                        <option value="YYYY-MM-DD">YYYY-MM-DD</option>
                      </select>
                    </div>
                  </div>
                  <div className="space-y-3">
                    <label className="text-[10px] font-black text-gray-400 uppercase tracking-[0.2em]">Timezone</label>
                    <div className="relative">
                      <Globe className="absolute left-6 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                      <select 
                        value={settings.timezone}
                        onChange={(e) => setSettings({ ...settings, timezone: e.target.value })}
                        className="w-full pl-14 pr-6 py-4 bg-gray-50 border border-transparent rounded-2xl text-sm font-black focus:bg-white focus:ring-4 focus:ring-blue-50 focus:border-blue-200 outline-none transition-all appearance-none"
                      >
                        <option value="UTC">UTC (Universal Time Coordinated)</option>
                        <option value="EST">EST (Eastern Standard Time)</option>
                        <option value="PST">PST (Pacific Standard Time)</option>
                      </select>
                    </div>
                  </div>
                </div>
              </Card>
            </div>
          )}

          {activeTab === "users" && (
            <div 
            >
              <UserManagement />
            </div>
          )}

          {activeTab === "locations" && (
            <div 
            >
              <LocationManagement />
            </div>
          )}

          {activeTab === "departments" && (
            <div 
            >
              <DepartmentManagement />
            </div>
          )}

          {activeTab === "notifications" && (
            <div 
              className="space-y-8"
            >
              <Card className="p-10 border-none shadow-sm bg-white rounded-[40px]">
                <div className="flex items-center gap-4 mb-10">
                  <div className="p-4 bg-orange-50 text-orange-600 rounded-2xl shadow-sm">
                    <Bell size={24} />
                  </div>
                  <div>
                    <h2 className="text-2xl font-black text-gray-900 tracking-tight">Notification Preferences</h2>
                    <p className="text-sm text-gray-400 font-bold">Control how you receive system alerts.</p>
                  </div>
                </div>

                <div className="space-y-6">
                  {[
                    { id: 'emailNotifications', label: 'Email Notifications', desc: 'Receive daily summaries and critical alerts via email.' },
                    { id: 'lowStockAlerts', label: 'Low Stock Alerts', desc: 'Get notified when asset inventory falls below threshold.' },
                    { id: 'autoBackup', label: 'Automatic Backups', desc: 'System will automatically backup data every 24 hours.' },
                  ].map((item) => (
                    <div key={item.id} className="flex items-center justify-between p-6 bg-gray-50 rounded-3xl">
                      <div>
                        <p className="text-base font-black text-gray-900 tracking-tight">{item.label}</p>
                        <p className="text-xs text-gray-400 font-bold mt-1">{item.desc}</p>
                      </div>
                      <button 
                        onClick={() => setSettings({ ...settings, [item.id]: !settings[item.id as keyof typeof settings] })}
                        className={`w-14 h-8 rounded-full transition-all relative ${settings[item.id as keyof typeof settings] ? 'bg-mainetti-800' : 'bg-gray-200'}`}
                      >
                        <div className={`absolute top-1 w-6 h-6 bg-white rounded-full transition-all ${settings[item.id as keyof typeof settings] ? 'left-7' : 'left-1'}`}></div>
                      </button>
                    </div>
                  ))}
                </div>
              </Card>
            </div>
          )}

          {activeTab === "security" && (
            <div 
              className="max-w-2xl mx-auto"
            >
              <Card className="p-10 border-none shadow-sm bg-white rounded-[40px]">
                <div className="flex items-center gap-4 mb-10">
                  <div className="p-4 bg-red-50 text-red-600 rounded-2xl shadow-sm">
                    <Lock size={24} />
                  </div>
                  <div>
                    <h2 className="text-2xl font-black text-gray-900 tracking-tight">Security Center</h2>
                    <p className="text-sm text-gray-400 font-bold">Update your credentials and security settings.</p>
                  </div>
                </div>

                <form className="space-y-8">
                  <div className="space-y-3">
                    <label className="text-[10px] font-black text-gray-400 uppercase tracking-[0.2em]">Current Password</label>
                    <input 
                      type="password"
                      className="w-full px-6 py-4 bg-gray-50 border border-transparent rounded-2xl text-sm font-black focus:bg-white focus:ring-4 focus:ring-mainetti-100 focus:border-mainetti-300 outline-none transition-all"
                      placeholder="••••••••"
                    />
                  </div>
                  <div className="space-y-3">
                    <label className="text-[10px] font-black text-gray-400 uppercase tracking-[0.2em]">New Password</label>
                    <input 
                      type="password"
                      className="w-full px-6 py-4 bg-gray-50 border border-transparent rounded-2xl text-sm font-black focus:bg-white focus:ring-4 focus:ring-mainetti-100 focus:border-mainetti-300 outline-none transition-all"
                      placeholder="••••••••"
                    />
                  </div>
                  <div className="space-y-3">
                    <label className="text-[10px] font-black text-gray-400 uppercase tracking-[0.2em]">Confirm New Password</label>
                    <input 
                      type="password"
                      className="w-full px-6 py-4 bg-gray-50 border border-transparent rounded-2xl text-sm font-black focus:bg-white focus:ring-4 focus:ring-mainetti-100 focus:border-mainetti-300 outline-none transition-all"
                      placeholder="••••••••"
                    />
                  </div>
                  <button className="w-full py-5 bg-mainetti-800 text-white rounded-2xl font-black text-sm uppercase tracking-widest hover:bg-mainetti-900 transition-all shadow-xl shadow-mainetti-950/20 mt-4 cursor-pointer">
                    Update Security Credentials
                  </button>
                </form>
              </Card>
            </div>
          )}
        </div>

        <div className="lg:col-span-4 space-y-8">
          <Card className="p-8 border-none shadow-sm bg-gray-900 text-white rounded-[40px]">
            <h3 className="text-xl font-black tracking-tight mb-6">Quick Help</h3>
            <div className="space-y-6">
              <div className="flex items-start gap-4">
                <div className="w-10 h-10 bg-white/10 rounded-xl flex items-center justify-center shrink-0">
                  <ShieldCheck size={20} className="text-rose-300" />
                </div>
                <div>
                  <p className="text-sm font-black">Data Encryption</p>
                  <p className="text-xs text-gray-400 font-bold mt-1">Your data is secured with AES-256 encryption.</p>
                </div>
              </div>
              <div className="flex items-start gap-4">
                <div className="w-10 h-10 bg-white/10 rounded-xl flex items-center justify-center shrink-0">
                  <Activity size={20} className="text-green-400" />
                </div>
                <div>
                  <p className="text-sm font-black">System Health</p>
                  <p className="text-xs text-gray-400 font-bold mt-1">All systems operational. Last backup 2h ago.</p>
                </div>
              </div>
            </div>
            <button className="w-full mt-8 py-4 bg-white/10 hover:bg-white/20 rounded-2xl text-sm font-black transition-all">
              View Audit Logs
            </button>
          </Card>

          {/* Google Sheets Integration Card */}
          <Card className="p-8 border-none shadow-sm bg-emerald-950 text-white rounded-[40px] space-y-5">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-emerald-800/80 rounded-2xl flex items-center justify-center text-emerald-200 shadow-sm">
                <FileSpreadsheet size={20} />
              </div>
              <div>
                <h4 className="text-base font-black tracking-tight text-white">Google Sheets Hub</h4>
                <p className="text-xs text-emerald-300/80 font-medium">Live 2-Way Sync & Backups</p>
              </div>
            </div>
            <p className="text-xs text-emerald-100/70 leading-relaxed font-medium">
              Synchronize hardware assets, staff lists, and support tickets with Google Spreadsheets on your Google Drive.
            </p>
            <Link
              href="/sheets"
              className="w-full py-3.5 px-4 bg-emerald-600 hover:bg-emerald-500 text-white rounded-2xl font-black text-xs uppercase tracking-wider transition-all flex items-center justify-center gap-2 shadow-lg shadow-emerald-950/30"
            >
              <span>Manage Google Sheets</span>
              <ExternalLink size={14} />
            </Link>
          </Card>

          {activeTab === "general" && (
            <div className="sticky top-24">
              <button 
                onClick={handleSave}
                disabled={saving}
                className="w-full py-6 bg-mainetti-800 text-white rounded-[32px] font-black text-lg tracking-tight hover:bg-mainetti-900 transition-all shadow-2xl shadow-mainetti-950/25 active:scale-95 disabled:opacity-50 cursor-pointer"
              >
                {saving ? "Saving Changes..." : "Save All Settings"}
              </button>
              <p className="text-center text-[10px] font-black text-gray-400 uppercase tracking-widest mt-4">
                Last saved: Today at 10:45 AM
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function SettingsPage() {
  return (
    <Suspense fallback={<div>Loading...</div>}>
      <SettingsContent />
    </Suspense>
  );
}
