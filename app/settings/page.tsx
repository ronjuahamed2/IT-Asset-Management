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
  ExternalLink,
  Database,
  Trash2,
  RefreshCw,
  Tag,
  Upload,
  Palette,
  RotateCcw
} from "lucide-react";
import Link from "next/link";
import BrandLogo from "@/components/BrandLogo";
import Card from "@/components/Card";
import { useSettings } from "@/context/SettingsContext";
import UserManagement from "@/components/UserManagement";
import LocationManagement from "@/components/LocationManagement";
import DepartmentManagement from "@/components/DepartmentManagement";
import SisterConcernManagement from "@/components/SisterConcernManagement";
import CategoryManagement from "@/components/CategoryManagement";
import { useSearchParams } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { db } from "@/lib/firebase";
import { doc, getDoc, updateDoc, setDoc, serverTimestamp } from "firebase/firestore";

import { handleFirestoreError, OperationType } from "@/lib/firestore-errors";

function SettingsContent() {
  const { settings: ctxSettings, updateSettings, refreshSettings } = useSettings();
  const { user, isAdmin } = useAuth();
  const searchParams = useSearchParams();
  const initialTab = searchParams.get("tab") as any;
  
  const [activeTab, setActiveTab] = useState<"general" | "companies" | "categories" | "users" | "security" | "notifications" | "advanced" | "locations" | "departments">(
    initialTab && ["general", "companies", "categories", "users", "security", "notifications", "advanced", "locations", "departments"].includes(initialTab) 
      ? initialTab 
      : "general"
  );

  useEffect(() => {
    const tab = searchParams.get("tab");
    if (tab && ["general", "companies", "categories", "users", "security", "notifications", "advanced", "locations", "departments"].includes(tab)) {
      setActiveTab(tab as any);
    }
  }, [searchParams]);

  const [settings, setSettings] = useState({
    companyName: "Mainetti IT",
    portalSubtitle: "IT Portal",
    divisionName: "Enterprise Technology & Infrastructure",
    logoDataUrl: "",
    sidebarTheme: "light" as "light" | "slate" | "burgundy",
    showDemoLoginHelper: false,
    currency: "BDT",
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

  // Database Reset State
  const [showClearModal, setShowClearModal] = useState(false);
  const [clearConfirmText, setClearConfirmText] = useState("");
  const [clearingDb, setClearingDb] = useState(false);

  // Security Password Update State
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [updatingPassword, setUpdatingPassword] = useState(false);
  const [securityMessage, setSecurityMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const handleUpdatePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setSecurityMessage(null);

    if (!user) {
      setSecurityMessage({ type: "error", text: "You must be signed in to update credentials." });
      return;
    }
    if (!currentPassword.trim() || !newPassword.trim() || !confirmPassword.trim()) {
      setSecurityMessage({ type: "error", text: "Please fill in current password, new password, and confirmation." });
      return;
    }
    if (newPassword.trim().length < 6) {
      setSecurityMessage({ type: "error", text: "New password must be at least 6 characters long." });
      return;
    }
    if (newPassword.trim() !== confirmPassword.trim()) {
      setSecurityMessage({ type: "error", text: "New password and confirmation do not match." });
      return;
    }

    setUpdatingPassword(true);
    try {
      const targetUid = user.uid === "super_admin_ronju" ? "admin_super" : user.uid;
      const userRef = doc(db, "users", targetUid);
      const userSnap = await getDoc(userRef);

      if (userSnap.exists()) {
        const uData = userSnap.data();
        const storedPass = uData.password;
        if (!storedPass && !isAdmin) {
          setSecurityMessage({
            type: "error",
            text: "Your account uses Google SSO. Update your password via your Google Account security settings.",
          });
          return;
        }
        const expectedPass = storedPass || "admin123456";
        const isCurrentValid =
          currentPassword.trim() === expectedPass ||
          (targetUid === "admin_super" && expectedPass === "admin123456" && currentPassword.trim() === "mainetti@2026");

        if (!isCurrentValid) {
          setSecurityMessage({ type: "error", text: "Current password is incorrect." });
          return;
        }

        await updateDoc(userRef, {
          password: newPassword.trim(),
          updatedAt: serverTimestamp(),
        });
      } else if (isAdmin) {
        if (currentPassword.trim() !== "admin123456" && currentPassword.trim() !== "mainetti@2026") {
          setSecurityMessage({ type: "error", text: "Current password is incorrect." });
          return;
        }
        await setDoc(doc(db, "users", "admin_super"), {
          name: user.displayName || "Administrator",
          username: "admin",
          email: user.email || "ronjuahamed24@gmail.com",
          role: "Admin",
          status: "Active",
          password: newPassword.trim(),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        }, { merge: true });
      } else {
        setSecurityMessage({
          type: "error",
          text: "No local password record found for this account. Contact Administrator in Users tab.",
        });
        return;
      }

      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setSecurityMessage({
        type: "success",
        text: "Security credentials updated! Use your new password on your next sign-in.",
      });
    } catch (err: any) {
      setSecurityMessage({ type: "error", text: err?.message || "Failed to update security credentials." });
    } finally {
      setUpdatingPassword(false);
    }
  };

  const handleClearDatabase = async () => {
    if (!isAdmin) {
      setMessage({ type: "error", text: "Permission Denied: Only administrators can reset the database." });
      return;
    }
    if (clearConfirmText !== "CLEAR_DATABASE") return;
    setClearingDb(true);
    try {
      const res = await fetch("/api/database/clear", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ 
          confirmation: "CLEAR_DATABASE",
          requesterEmail: user?.email || "ronjuahamed24@gmail.com",
          requesterUid: user?.uid
        }),
      });
      if (res.ok) {
        setShowClearModal(false);
        setClearConfirmText("");
        setMessage({ type: "success", text: "Database has been completely cleared by Administrator! You can now start fresh." });
        await refreshSettings();
      } else {
        const err = await res.json();
        setMessage({ type: "error", text: err?.error || "Failed to clear database." });
      }
    } catch {
      setMessage({ type: "error", text: "Error connecting to server to clear database." });
    } finally {
      setClearingDb(false);
    }
  };

  useEffect(() => {
    setSettings((prev) => ({
      ...prev,
      companyName: ctxSettings.companyName || "Mainetti IT",
      portalSubtitle: ctxSettings.portalSubtitle || "IT Portal",
      divisionName: ctxSettings.divisionName || "Enterprise Technology & Infrastructure",
      logoDataUrl: ctxSettings.logoDataUrl || "",
      sidebarTheme: ctxSettings.sidebarTheme || "light",
      showDemoLoginHelper: ctxSettings.showDemoLoginHelper ?? false,
      currency: ctxSettings.currency || "BDT",
      dateFormat: ctxSettings.dateFormat || "MM/DD/YYYY",
      timezone: ctxSettings.timezone || "UTC",
      emailNotifications: ctxSettings.emailNotifications ?? true,
      lowStockAlerts: ctxSettings.lowStockAlerts ?? true,
      maintenanceMode: ctxSettings.maintenanceMode ?? false,
      autoBackup: ctxSettings.autoBackup ?? true,
    }));
    setLoading(false);
  }, [ctxSettings]);

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setMessage({ type: "error", text: "Please select a valid image file (PNG, JPG, WebP, or SVG)." });
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const img = new window.Image();
      img.onload = () => {
        const maxDim = 256;
        let w = img.width || maxDim;
        let h = img.height || maxDim;
        if (w > maxDim || h > maxDim) {
          const ratio = Math.min(maxDim / w, maxDim / h);
          w = Math.round(w * ratio);
          h = Math.round(h * ratio);
        }
        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d");
        if (ctx) {
          ctx.drawImage(img, 0, 0, w, h);
          const resizedUrl = canvas.toDataURL("image/png");
          setSettings((prev) => ({ ...prev, logoDataUrl: resizedUrl }));
          setMessage({ type: "success", text: "Logo loaded! Click 'Save Configuration' to apply across the portal." });
        }
      };
      img.src = String(reader.result || "");
    };
    reader.readAsDataURL(file);
  };

  const handleSave = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const trimmedName = settings.companyName.trim() || "Mainetti IT";
    setSaving(true);
    setMessage(null);
    try {
      await updateSettings({
        companyName: trimmedName,
        portalSubtitle: settings.portalSubtitle.trim() || "IT Portal",
        divisionName: settings.divisionName.trim() || "Enterprise Technology & Infrastructure",
        logoDataUrl: settings.logoDataUrl || "",
        sidebarTheme: settings.sidebarTheme,
        showDemoLoginHelper: settings.showDemoLoginHelper,
        currency: settings.currency,
        dateFormat: settings.dateFormat,
        timezone: settings.timezone,
        emailNotifications: settings.emailNotifications,
        lowStockAlerts: settings.lowStockAlerts,
        maintenanceMode: settings.maintenanceMode,
        autoBackup: settings.autoBackup,
      });
      setMessage({ type: "success", text: `Company brand "${trimmedName}" & settings saved across the portal!` });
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
            { id: "companies", icon: Building2, label: "Sister Concerns" },
            { id: "categories", icon: Tag, label: "Asset Categories" },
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

      {message && (
        <div
          className={`p-4 rounded-2xl border flex items-center gap-3 text-sm font-bold ${
            message.type === "success"
              ? "bg-emerald-50 border-emerald-200 text-emerald-800"
              : "bg-red-50 border-red-200 text-red-800"
          }`}
        >
          {message.type === "success" ? <CheckCircle2 size={18} className="shrink-0" /> : <AlertCircle size={18} className="shrink-0" />}
          <span>{message.text}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
        <div className="lg:col-span-8 space-y-8">
          {activeTab === "general" && (
            <div 
              className="space-y-8"
            >
              <Card className="p-10 border-none shadow-sm bg-white rounded-[40px]">
                <div className="flex items-center gap-4 mb-8">
                  <div className="p-4 bg-mainetti-50 text-mainetti-800 rounded-2xl shadow-sm">
                    <Building2 size={24} />
                  </div>
                  <div>
                    <h2 className="text-2xl font-black text-gray-900 tracking-tight">Organization Details &amp; Branding</h2>
                    <p className="text-sm text-gray-400 font-bold">Customize the portal company name, subtitle, and currency.</p>
                  </div>
                </div>

                {/* Live Brand Preview + Logo Uploader */}
                <div className="mb-8 p-4 bg-gray-50 rounded-2xl border border-gray-200/70 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-center gap-3.5">
                    <div className="w-12 h-12 rounded-xl bg-white border border-gray-200 p-1 flex items-center justify-center shadow-xs overflow-hidden shrink-0">
                      {settings.logoDataUrl ? (
                        /* eslint-disable-next-line @next/next/no-img-element */
                        <img src={settings.logoDataUrl} alt="Custom Logo Preview" className="w-full h-full object-contain" />
                      ) : (
                        <BrandLogo size={40} />
                      )}
                    </div>
                    <div>
                      <p className="text-base font-black text-gray-900 leading-tight">
                        {settings.companyName || "Mainetti IT"}
                      </p>
                      <p className="text-[10px] font-black uppercase tracking-widest text-mainetti-800">
                        {settings.portalSubtitle || "IT Portal"}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <label className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-white hover:bg-mainetti-50 border border-gray-200 hover:border-mainetti-300 text-xs font-bold text-gray-800 rounded-xl cursor-pointer transition-colors shadow-2xs">
                      <Upload size={14} className="text-mainetti-800" />
                      <span>Upload Logo</span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleLogoUpload}
                        className="hidden"
                      />
                    </label>
                    {settings.logoDataUrl && (
                      <button
                        type="button"
                        onClick={() => setSettings((prev) => ({ ...prev, logoDataUrl: "" }))}
                        className="inline-flex items-center gap-1 px-3 py-2 bg-white hover:bg-rose-50 border border-gray-200 hover:border-rose-200 text-xs font-bold text-rose-700 rounded-xl cursor-pointer transition-colors"
                      >
                        <RotateCcw size={13} />
                        <span>Reset Logo</span>
                      </button>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <label className="text-[10px] font-black text-gray-400 uppercase tracking-[0.2em]">Company / Brand Name *</label>
                    <input 
                      type="text"
                      value={settings.companyName}
                      onChange={(e) => setSettings({ ...settings, companyName: e.target.value })}
                      className="w-full px-5 py-3.5 bg-gray-50 border border-gray-200/60 rounded-2xl text-sm font-black focus:bg-white focus:ring-4 focus:ring-mainetti-50 focus:border-mainetti-300 outline-none transition-all"
                      placeholder="e.g. Mainetti IT or Your Company"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-black text-gray-400 uppercase tracking-[0.2em]">Portal Subtitle (Sidebar)</label>
                    <input 
                      type="text"
                      value={settings.portalSubtitle}
                      onChange={(e) => setSettings({ ...settings, portalSubtitle: e.target.value })}
                      className="w-full px-5 py-3.5 bg-gray-50 border border-gray-200/60 rounded-2xl text-sm font-black focus:bg-white focus:ring-4 focus:ring-mainetti-50 focus:border-mainetti-300 outline-none transition-all"
                      placeholder="e.g. IT Portal"
                    />
                  </div>
                  <div className="space-y-2 md:col-span-2">
                    <label className="text-[10px] font-black text-gray-400 uppercase tracking-[0.2em]">Division / Dashboard Tagline</label>
                    <input 
                      type="text"
                      value={settings.divisionName}
                      onChange={(e) => setSettings({ ...settings, divisionName: e.target.value })}
                      className="w-full px-5 py-3.5 bg-gray-50 border border-gray-200/60 rounded-2xl text-sm font-semibold focus:bg-white focus:ring-4 focus:ring-mainetti-50 focus:border-mainetti-300 outline-none transition-all"
                      placeholder="e.g. Enterprise Technology & Infrastructure"
                    />
                  </div>

                  {/* Sidebar Theme Picker */}
                  <div className="space-y-2 md:col-span-2">
                    <label className="text-[10px] font-black text-gray-400 uppercase tracking-[0.2em] flex items-center gap-1.5">
                      <Palette size={12} /> Sidebar Navigation Theme
                    </label>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      {[
                        { id: "light", label: "Classic Light", preview: "bg-white border-gray-200 text-gray-900" },
                        { id: "slate", label: "Dark Slate", preview: "bg-slate-950 border-slate-800 text-white" },
                        { id: "burgundy", label: "Brand Burgundy", preview: "bg-[#450719] border-rose-900 text-white" },
                      ].map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setSettings({ ...settings, sidebarTheme: opt.id as any })}
                          className={`p-3 rounded-2xl border-2 text-left transition-all cursor-pointer flex items-center gap-3 ${
                            settings.sidebarTheme === opt.id
                              ? "border-mainetti-800 ring-2 ring-mainetti-100 bg-mainetti-50/40"
                              : "border-gray-200 hover:border-gray-300 bg-white"
                          }`}
                        >
                          <span className={`w-7 h-7 rounded-lg border shrink-0 ${opt.preview}`} />
                          <div>
                            <p className="text-xs font-bold text-gray-900">{opt.label}</p>
                            <p className="text-[10px] text-gray-500">
                              {settings.sidebarTheme === opt.id ? "Selected" : "Click to apply"}
                            </p>
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Login Helper Toggle */}
                  <div className="md:col-span-2 flex items-center justify-between p-4 rounded-2xl bg-gray-50 border border-gray-200/60">
                    <div>
                      <p className="text-xs font-bold text-gray-900">Show Quick Admin Helper on Login Screen</p>
                      <p className="text-[11px] text-gray-500">Keep disabled in live production so default credentials aren&apos;t shown publicly.</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSettings({ ...settings, showDemoLoginHelper: !settings.showDemoLoginHelper })}
                      className={`w-11 h-6 rounded-full transition-colors p-0.5 cursor-pointer shrink-0 ${
                        settings.showDemoLoginHelper ? "bg-mainetti-800" : "bg-gray-300"
                      }`}
                    >
                      <span
                        className={`block w-5 h-5 rounded-full bg-white shadow-xs transition-transform ${
                          settings.showDemoLoginHelper ? "translate-x-5" : "translate-x-0"
                        }`}
                      />
                    </button>
                  </div>

                  <div className="space-y-2 md:col-span-2">
                    <label className="text-[10px] font-black text-gray-400 uppercase tracking-[0.2em]">Currency</label>
                    <div className="relative">
                      <Banknote className="absolute left-5 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                      <select 
                        value={settings.currency}
                        onChange={(e) => setSettings({ ...settings, currency: e.target.value })}
                        className="w-full pl-12 pr-6 py-3.5 bg-gray-50 border border-gray-200/60 rounded-2xl text-sm font-black focus:bg-white focus:ring-4 focus:ring-mainetti-50 focus:border-mainetti-300 outline-none transition-all appearance-none"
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

                <div className="mt-6 pt-6 border-t border-gray-100 flex justify-end">
                  <button
                    type="button"
                    onClick={() => handleSave()}
                    disabled={saving}
                    className="inline-flex items-center gap-2 px-6 py-3 bg-mainetti-800 hover:bg-mainetti-900 text-white rounded-2xl text-xs font-black uppercase tracking-wider shadow-md cursor-pointer disabled:opacity-50"
                  >
                    <Save size={15} />
                    <span>{saving ? "Saving..." : "Save Branding & Theme"}</span>
                  </button>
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

          {activeTab === "companies" && (
            <div>
              <SisterConcernManagement />
            </div>
          )}

          {activeTab === "categories" && (
            <div>
              <CategoryManagement />
            </div>
          )}

          {activeTab === "users" && (
            <div>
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
                <div className="flex items-center gap-4 mb-8">
                  <div className="p-4 bg-red-50 text-red-600 rounded-2xl shadow-sm">
                    <Lock size={24} />
                  </div>
                  <div>
                    <h2 className="text-2xl font-black text-gray-900 tracking-tight">Security Center</h2>
                    <p className="text-sm text-gray-400 font-bold">Update your portal login password and security credentials.</p>
                  </div>
                </div>

                {securityMessage && (
                  <div
                    className={`mb-6 p-4 rounded-2xl border flex items-center gap-3 text-xs font-bold ${
                      securityMessage.type === "success"
                        ? "bg-emerald-50 border-emerald-200 text-emerald-800"
                        : "bg-red-50 border-red-200 text-red-800"
                    }`}
                  >
                    {securityMessage.type === "success" ? (
                      <CheckCircle2 size={16} className="shrink-0" />
                    ) : (
                      <AlertCircle size={16} className="shrink-0" />
                    )}
                    <span>{securityMessage.text}</span>
                  </div>
                )}

                <form onSubmit={handleUpdatePassword} className="space-y-6">
                  <div className="space-y-3">
                    <label className="text-[10px] font-black text-gray-400 uppercase tracking-[0.2em]">Current Password</label>
                    <input 
                      type="password"
                      value={currentPassword}
                      onChange={(e) => setCurrentPassword(e.target.value)}
                      required
                      className="w-full px-6 py-4 bg-gray-50 border border-transparent rounded-2xl text-sm font-black focus:bg-white focus:ring-4 focus:ring-mainetti-100 focus:border-mainetti-300 outline-none transition-all"
                      placeholder="••••••••"
                    />
                  </div>
                  <div className="space-y-3">
                    <label className="text-[10px] font-black text-gray-400 uppercase tracking-[0.2em]">New Password</label>
                    <input 
                      type="password"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      required
                      minLength={6}
                      className="w-full px-6 py-4 bg-gray-50 border border-transparent rounded-2xl text-sm font-black focus:bg-white focus:ring-4 focus:ring-mainetti-100 focus:border-mainetti-300 outline-none transition-all"
                      placeholder="Minimum 6 characters"
                    />
                  </div>
                  <div className="space-y-3">
                    <label className="text-[10px] font-black text-gray-400 uppercase tracking-[0.2em]">Confirm New Password</label>
                    <input 
                      type="password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      required
                      minLength={6}
                      className="w-full px-6 py-4 bg-gray-50 border border-transparent rounded-2xl text-sm font-black focus:bg-white focus:ring-4 focus:ring-mainetti-100 focus:border-mainetti-300 outline-none transition-all"
                      placeholder="Re-enter new password"
                    />
                  </div>
                  <button 
                    type="submit"
                    disabled={updatingPassword}
                    className="w-full py-5 bg-mainetti-800 text-white rounded-2xl font-black text-sm uppercase tracking-widest hover:bg-mainetti-900 transition-all shadow-xl shadow-mainetti-950/20 mt-4 cursor-pointer disabled:opacity-50"
                  >
                    {updatingPassword ? "Updating Credentials..." : "Update Security Credentials"}
                  </button>
                </form>
              </Card>
            </div>
          )}

          {activeTab === "advanced" && (
            <div className="space-y-8">
              {/* Database Management Card */}
              <Card className="p-8 md:p-10 border-none shadow-sm bg-white rounded-[40px] space-y-6">
                <div className="flex items-center gap-4">
                  <div className="p-4 bg-red-50 text-red-600 rounded-2xl shadow-sm">
                    <Database size={24} />
                  </div>
                  <div>
                    <h2 className="text-2xl font-black text-gray-900 tracking-tight">Database & Cloud Storage</h2>
                    <p className="text-sm text-gray-400 font-bold">Manage your Firestore database records and system reset.</p>
                  </div>
                </div>

                <div className="p-5 bg-gray-50 rounded-3xl border border-gray-100 space-y-3">
                  <div className="flex items-center justify-between text-xs font-bold">
                    <span className="text-gray-500">Firebase Firestore Database ID:</span>
                    <span className="font-mono bg-white px-2.5 py-1 rounded-lg border border-gray-200 text-gray-800">
                      ai-studio-fc44a554-2dd7-43de-805b-673035d0cbac
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-xs font-bold">
                    <span className="text-gray-500">Current Status:</span>
                    <span className="text-emerald-700 font-bold flex items-center gap-1.5 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
                      <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                      Clean / Ready for Production Data
                    </span>
                  </div>
                </div>

                {/* Danger Zone (Admin Only) */}
                <div className="p-6 bg-red-50/70 rounded-3xl border border-red-100 space-y-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 text-red-800">
                      <Trash2 size={20} className="shrink-0" />
                      <div>
                        <div className="flex items-center gap-2">
                          <h4 className="text-sm font-black tracking-tight">Danger Zone: Empty & Reset Entire Database</h4>
                          <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 bg-red-200 text-red-800 rounded-md">
                            Admin Only
                          </span>
                        </div>
                        <p className="text-xs text-red-600 font-medium mt-0.5">
                          Permanently wipes all assets, employees, tickets, departments, and locations to start from scratch.
                        </p>
                      </div>
                    </div>

                    {isAdmin && (
                      <span className="text-[10px] font-bold text-emerald-800 bg-emerald-100/80 px-2.5 py-1 rounded-lg border border-emerald-200 shrink-0 hidden sm:inline-block">
                        Admin Verified ({user?.email || "Super Admin"})
                      </span>
                    )}
                  </div>

                  {isAdmin ? (
                    <button
                      type="button"
                      onClick={() => {
                        setClearConfirmText("");
                        setShowClearModal(true);
                      }}
                      className="py-3 px-5 bg-red-600 hover:bg-red-700 text-white rounded-2xl font-black text-xs uppercase tracking-wider transition-all shadow-md shadow-red-900/10 cursor-pointer active:scale-95"
                    >
                      Clear Database & Start Fresh
                    </button>
                  ) : (
                    <div className="flex items-center gap-2.5 p-3.5 bg-white/80 rounded-2xl border border-red-200 text-red-700 text-xs font-bold">
                      <Lock size={16} className="shrink-0" />
                      <span>Permission Restricted: Only system administrators can reset or clear the database.</span>
                    </div>
                  )}
                </div>
              </Card>

              {/* Developer APIs & Webhooks Card */}
              <Card className="p-8 md:p-10 border-none shadow-sm bg-white rounded-[40px] space-y-5">
                <div className="flex items-center gap-3">
                  <div className="p-3 bg-blue-50 text-blue-700 rounded-xl">
                    <Globe size={20} />
                  </div>
                  <div>
                    <h3 className="text-lg font-black text-gray-900 tracking-tight">API & Webhook Endpoints</h3>
                    <p className="text-xs text-gray-400 font-bold">Available integration routes for Google Sheets and external systems.</p>
                  </div>
                </div>

                <div className="space-y-2 text-xs font-mono text-gray-700">
                  <div className="p-3 bg-gray-50 rounded-xl flex items-center justify-between">
                    <span>GET/POST /api/sheets/sync</span>
                    <span className="text-[10px] font-sans font-bold bg-blue-50 text-blue-700 px-2 py-0.5 rounded-md">Google Sheets Sync</span>
                  </div>
                  <div className="p-3 bg-gray-50 rounded-xl flex items-center justify-between">
                    <span>POST /api/sheets/fetch</span>
                    <span className="text-[10px] font-sans font-bold bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded-md">Sheet URL Parser</span>
                  </div>
                </div>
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
                  <p className="text-sm font-black">System Health &amp; Backups</p>
                  <p className="text-xs text-gray-400 font-bold mt-1">
                    Cloud Firestore real-time sync active.{" "}
                    <a href="/api/database/export" className="text-emerald-300 underline hover:text-emerald-200">
                      Download JSON Backup
                    </a>
                  </p>
                </div>
              </div>
            </div>
            <Link
              href="/audit"
              className="w-full mt-8 py-4 bg-white/10 hover:bg-white/20 rounded-2xl text-sm font-black transition-all flex items-center justify-center"
            >
              View Physical Audit Logs
            </Link>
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
                {ctxSettings.updatedAt
                  ? `Last saved: ${new Date(ctxSettings.updatedAt).toLocaleString()}`
                  : "Synced with Cloud Firestore"}
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Clear Database Modal (Admin Only) */}
      {showClearModal && isAdmin && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 sm:p-8 shadow-2xl border border-gray-100 space-y-5">
            <div className="w-12 h-12 rounded-2xl bg-red-100 text-red-600 flex items-center justify-center font-bold">
              <Trash2 size={24} />
            </div>

            <div className="space-y-2">
              <h3 className="text-lg font-black text-gray-900">Confirm Database Reset</h3>
              <p className="text-xs text-gray-600 font-medium leading-relaxed">
                This will permanently delete all records across Assets, Employees, Tickets, Departments, and Locations. This action cannot be undone.
              </p>
            </div>

            <div className="space-y-2">
              <label className="text-[11px] font-black text-gray-500 uppercase tracking-wider block">
                Type <span className="text-red-600 font-bold">CLEAR_DATABASE</span> to confirm:
              </label>
              <input
                type="text"
                value={clearConfirmText}
                onChange={(e) => setClearConfirmText(e.target.value)}
                placeholder="CLEAR_DATABASE"
                className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-xs font-mono font-bold text-gray-900 focus:bg-white focus:ring-2 focus:ring-red-600 focus:border-red-600 outline-none transition-all placeholder:text-gray-400"
              />
            </div>

            <div className="flex gap-3 pt-2">
              <button
                type="button"
                onClick={() => {
                  setShowClearModal(false);
                  setClearConfirmText("");
                }}
                className="flex-1 py-3 px-4 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl font-bold text-xs uppercase tracking-wider transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleClearDatabase}
                disabled={clearConfirmText !== "CLEAR_DATABASE" || clearingDb}
                className="flex-1 py-3 px-4 bg-red-600 hover:bg-red-700 disabled:opacity-40 text-white rounded-xl font-bold text-xs uppercase tracking-wider transition-all shadow-sm cursor-pointer disabled:cursor-not-allowed"
              >
                {clearingDb ? "Clearing..." : "Reset Database"}
              </button>
            </div>
          </div>
        </div>
      )}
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
