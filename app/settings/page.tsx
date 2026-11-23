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
  RotateCcw,
  Smartphone,
  KeyRound,
  Copy,
  Check,
  Download,
  FileText,
  Eye,
  EyeOff,
  ChevronDown
} from "lucide-react";
import Link from "next/link";
import QRCode from "qrcode";
import BrandLogo from "@/components/BrandLogo";
import { formatPortalSubtitle } from "@/lib/utils";
import Card from "@/components/Card";
import { useSettings } from "@/context/SettingsContext";
import UserManagement from "@/components/UserManagement";
import LocationManagement from "@/components/LocationManagement";
import DepartmentManagement from "@/components/DepartmentManagement";
import SisterConcernManagement from "@/components/SisterConcernManagement";
import CategoryManagement from "@/components/CategoryManagement";
import { useSearchParams } from "next/navigation";
import { useAuth, UserSecuritySummary } from "@/context/AuthContext";
import {
  generateBase32Secret,
  buildOtpAuthUri,
  generateBackupCodes,
  formatSecretGrouped,
} from "@/lib/totp";

import { handleFirestoreError, OperationType } from "@/lib/firestore-errors";

function SettingsContent() {
  const { settings: ctxSettings, updateSettings, refreshSettings } = useSettings();
  const {
    user,
    isAdmin,
    changePasswordSelfService,
    getUserSecuritySummary,
    enableTwoFactor,
    disableTwoFactor,
  } = useAuth();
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

  // Security Password Update & 2FA State
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showSecurityPasswords, setShowSecurityPasswords] = useState(false);
  const [updatingPassword, setUpdatingPassword] = useState(false);
  const [securityMessage, setSecurityMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  // 2FA State
  const [securitySummary, setSecuritySummary] = useState<UserSecuritySummary | null>(null);
  const [loading2FA, setLoading2FA] = useState(false);
  const [setup2FASecret, setSetup2FASecret] = useState<string | null>(null);
  const [setup2FAQrUrl, setSetup2FAQrUrl] = useState<string>("");
  const [setup2FABackupCodes, setSetup2FABackupCodes] = useState<string[]>([]);
  const [setup2FACode, setSetup2FACode] = useState("");
  const [activating2FA, setActivating2FA] = useState(false);
  const [newlyEnabledBackupCodes, setNewlyEnabledBackupCodes] = useState<string[] | null>(null);
  const [copied2FASecret, setCopied2FASecret] = useState(false);
  const [copiedBackupAll, setCopiedBackupAll] = useState(false);
  const [showDisable2FA, setShowDisable2FA] = useState(false);
  const [disable2FAInput, setDisable2FAInput] = useState("");
  const [disabling2FA, setDisabling2FA] = useState(false);
  const [twoFactorMessage, setTwoFactorMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const [dbHealth, setDbHealth] = useState<{
    mode: "mssql" | "firestore";
    provider: string;
    connected: boolean;
    counts?: Record<string, number>;
    error?: string;
  } | null>(null);
  const [importingBackup, setImportingBackup] = useState(false);
  const [importResult, setImportResult] = useState<{ type: "success" | "error"; text: string } | null>(null);

  useEffect(() => {
    fetch("/api/database/health", { cache: "no-store" })
      .then((res) => res.json())
      .then((json) => setDbHealth(json))
      .catch(() => {});
  }, [activeTab]);

  useEffect(() => {
    let active = true;
    if (activeTab === "security" && user) {
      setLoading2FA(true);
      getUserSecuritySummary()
        .then((summary) => {
          if (active) setSecuritySummary(summary);
        })
        .finally(() => {
          if (active) setLoading2FA(false);
        });
    }
    return () => {
      active = false;
    };
  }, [activeTab, user, getUserSecuritySummary]);

  const handleStart2FASetup = async () => {
    setTwoFactorMessage(null);
    setNewlyEnabledBackupCodes(null);
    const secret = generateBase32Secret(20);
    const backup = generateBackupCodes(6);
    const accountLabel = securitySummary?.email || securitySummary?.username || user?.email || "user";
    const issuer = ctxSettings.companyName || "Mainetti IT";
    const otpUri = buildOtpAuthUri({ secret, accountName: accountLabel, issuer });

    try {
      const qrDataUrl = await QRCode.toDataURL(otpUri, {
        width: 220,
        margin: 1,
        color: { dark: "#111827", light: "#ffffff" },
      });
      setSetup2FASecret(secret);
      setSetup2FAQrUrl(qrDataUrl);
      setSetup2FABackupCodes(backup);
      setSetup2FACode("");
    } catch {
      setTwoFactorMessage({ type: "error", text: "Failed to generate 2FA QR code." });
    }
  };

  const handleConfirm2FASetup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!setup2FASecret) return;
    setTwoFactorMessage(null);
    setActivating2FA(true);
    try {
      const res = await enableTwoFactor({
        secret: setup2FASecret,
        verificationCode: setup2FACode,
        backupCodes: setup2FABackupCodes,
      });
      if (res.ok) {
        setNewlyEnabledBackupCodes(setup2FABackupCodes);
        setSetup2FASecret(null);
        setSetup2FAQrUrl("");
        setSetup2FACode("");
        setTwoFactorMessage({
          type: "success",
          text: "Two-Factor Authentication (2FA) is now ACTIVE! Save your backup recovery codes safely.",
        });
        const refreshed = await getUserSecuritySummary();
        setSecuritySummary(refreshed);
      } else {
        setTwoFactorMessage({ type: "error", text: res.error || "Invalid verification code." });
      }
    } finally {
      setActivating2FA(false);
    }
  };

  const handleDisable2FA = async (e: React.FormEvent) => {
    e.preventDefault();
    setTwoFactorMessage(null);
    setDisabling2FA(true);
    try {
      const res = await disableTwoFactor(disable2FAInput);
      if (res.ok) {
        setShowDisable2FA(false);
        setDisable2FAInput("");
        setNewlyEnabledBackupCodes(null);
        setTwoFactorMessage({
          type: "success",
          text: "Two-Factor Authentication has been disabled for your account.",
        });
        const refreshed = await getUserSecuritySummary();
        setSecuritySummary(refreshed);
      } else {
        setTwoFactorMessage({ type: "error", text: res.error || "Could not disable 2FA." });
      }
    } finally {
      setDisabling2FA(false);
    }
  };

  const downloadBackupCodesTxt = (codes: string[]) => {
    const content = `${ctxSettings.companyName || "Mainetti IT"} - 2FA Backup Recovery Codes\nAccount: ${securitySummary?.email || securitySummary?.username || ""}\nGenerated: ${new Date().toLocaleString()}\n\nEach code can be used once if you lose access to your Authenticator app:\n\n${codes.join("\n")}\n`;
    const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "itam-2fa-backup-codes.txt";
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleDownloadIisPdf = async () => {
    setDownloadingPdf(true);
    try {
      const res = await fetch("/api/guides/iis-pdf");
      if (!res.ok) throw new Error("Failed to download PDF");
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "Mainetti-Windows-Server-IIS-Tutorial.pdf";
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch {
      setMessage({ type: "error", text: "Could not download the Windows Server IIS PDF guide." });
    } finally {
      setDownloadingPdf(false);
    }
  };

  const handleImportBackupJson = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImportResult(null);
    setImportingBackup(true);
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const res = await fetch("/api/database/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          backup: parsed,
          requesterEmail: user?.email || "",
          requesterUid: user?.uid || "",
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setImportResult({ type: "error", text: json?.error || "Import failed." });
      } else {
        const total = Object.values(json.imported || {}).reduce(
          (sum: number, n: any) => sum + Number(n || 0),
          0
        );
        setImportResult({
          type: "success",
          text: `Imported ${total} records into MS SQL Server successfully!${json.totalErrors ? ` (${json.totalErrors} warnings)` : ""}`,
        });
        fetch("/api/database/health", { cache: "no-store" })
          .then((r) => r.json())
          .then(setDbHealth)
          .catch(() => {});
      }
    } catch (err: any) {
      setImportResult({ type: "error", text: err?.message || "Invalid JSON backup file." });
    } finally {
      setImportingBackup(false);
      e.target.value = "";
    }
  };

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
      const res = await changePasswordSelfService({
        currentPassword: currentPassword.trim(),
        newPassword: newPassword.trim(),
      });
      if (res.ok) {
        setCurrentPassword("");
        setNewPassword("");
        setConfirmPassword("");
        setSecurityMessage({
          type: "success",
          text: "Password updated successfully! Use your new password on your next sign-in.",
        });
      } else {
        setSecurityMessage({
          type: "error",
          text: res.error || "Failed to update security credentials.",
        });
      }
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

  const handleLogoFile = (file: File) => {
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
          setMessage({ type: "success", text: "Logo loaded! Click 'Save Organization & Branding' to apply across the portal." });
        }
      };
      img.src = String(reader.result || "");
    };
    reader.readAsDataURL(file);
  };

  const handleDiscardGeneral = () => {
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
    }));
    setMessage(null);
  };

  const handleSave = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const trimmedName = settings.companyName.trim() || "Mainetti IT";
    setSaving(true);
    setMessage(null);
    try {
      await updateSettings({
        companyName: trimmedName,
        portalSubtitle: formatPortalSubtitle(settings.portalSubtitle),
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
    <div className="max-w-6xl mx-auto space-y-6 pb-20">
      <div className="space-y-4">
        <div className="px-1">
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 dark:text-white tracking-tight">
            Settings
          </h1>
          <p className="text-xs sm:text-sm text-gray-500 dark:text-slate-400 font-medium mt-1">
            Manage your workspace preferences and system configuration.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 p-1.5 bg-white dark:bg-slate-900 border border-gray-200/80 dark:border-slate-800 rounded-2xl shadow-xs">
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
              type="button"
              onClick={() => setActiveTab(tab.id as any)}
              className={`flex items-center gap-2 px-3.5 py-2 rounded-xl font-semibold text-xs whitespace-nowrap shrink-0 transition-all cursor-pointer ${
                activeTab === tab.id
                  ? "bg-mainetti-800 text-white shadow-sm"
                  : "text-gray-600 dark:text-slate-300 hover:bg-gray-100 dark:hover:bg-slate-800 hover:text-gray-900 dark:hover:text-white"
              }`}
            >
              <tab.icon size={15} className="shrink-0" />
              <span>{tab.label}</span>
            </button>
          ))}
        </div>
      </div>

      {message && (
        <div
          className={`p-4 rounded-2xl border flex items-center gap-3 text-sm font-semibold ${
            message.type === "success"
              ? "bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800/70 text-emerald-800 dark:text-emerald-300"
              : "bg-red-50 dark:bg-rose-950/40 border-red-200 dark:border-rose-800/70 text-red-800 dark:text-rose-300"
          }`}
        >
          {message.type === "success" ? <CheckCircle2 size={18} className="shrink-0" /> : <AlertCircle size={18} className="shrink-0" />}
          <span>{message.text}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-8 space-y-8">
          {activeTab === "general" && (
            <div className="space-y-8">
              <Card className="p-6 sm:p-8 rounded-2xl">
                <div className="flex items-center gap-4 mb-6">
                  <div className="p-3.5 bg-mainetti-50 dark:bg-rose-950/50 text-mainetti-800 dark:text-rose-400 rounded-xl shadow-2xs">
                    <Building2 size={22} />
                  </div>
                  <div>
                    <h2 className="text-xl font-bold text-gray-900 dark:text-white tracking-tight">Organization Details &amp; Branding</h2>
                    <p className="text-xs sm:text-sm text-gray-500 dark:text-slate-400 font-medium">Customize the portal company name, subtitle, and currency.</p>
                  </div>
                </div>

                {/* Live Brand Preview + Logo Uploader */}
                <div className="mb-8 p-4 bg-gray-50 dark:bg-slate-800/60 rounded-2xl border border-gray-200/70 dark:border-slate-700 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-center gap-3.5">
                    <div className="w-12 h-12 rounded-xl flex items-center justify-center overflow-hidden shrink-0 bg-transparent">
                      {settings.logoDataUrl ? (
                        /* eslint-disable-next-line @next/next/no-img-element */
                        <img src={settings.logoDataUrl} alt="Custom Logo Preview" className="w-full h-full object-contain bg-transparent" />
                      ) : (
                        <BrandLogo size={44} tone="auto" />
                      )}
                    </div>
                    <div>
                      <p className="text-base font-black text-gray-900 dark:text-white leading-tight">
                        {settings.companyName || "Mainetti IT"}
                      </p>
                      <p className="text-[10px] font-medium tracking-[0.04em] text-mainetti-800/80 dark:text-rose-300/90 mt-0.5">
                        {formatPortalSubtitle(settings.portalSubtitle)}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <label className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-white dark:bg-slate-900 hover:bg-mainetti-50 dark:hover:bg-slate-800 border border-gray-200 dark:border-slate-700 hover:border-mainetti-300 text-xs font-bold text-gray-800 dark:text-slate-100 rounded-xl cursor-pointer transition-colors shadow-2xs">
                      <Upload size={14} className="text-mainetti-800 dark:text-rose-400" />
                      <span>Upload Logo</span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) handleLogoFile(file);
                          e.target.value = "";
                        }}
                        className="hidden"
                      />
                    </label>
                    {settings.logoDataUrl && (
                      <button
                        type="button"
                        onClick={() => setSettings((prev) => ({ ...prev, logoDataUrl: "" }))}
                        className="inline-flex items-center gap-1 px-3 py-2 bg-white dark:bg-slate-900 hover:bg-rose-50 dark:hover:bg-rose-950/50 border border-gray-200 dark:border-slate-700 hover:border-rose-200 text-xs font-bold text-rose-700 dark:text-rose-300 rounded-xl cursor-pointer transition-colors"
                      >
                        <RotateCcw size={13} />
                        <span>Reset Logo</span>
                      </button>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">Company / Brand Name *</label>
                    <input 
                      type="text"
                      value={settings.companyName}
                      onChange={(e) => setSettings({ ...settings, companyName: e.target.value })}
                      className="w-full h-11 px-4 bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-xl text-sm font-semibold text-slate-900 dark:text-slate-100 focus:bg-white dark:focus:bg-slate-900 focus:ring-2 focus:ring-mainetti-800/15 focus:border-mainetti-800 outline-none transition-all"
                      placeholder="e.g. Mainetti IT or Your Company"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">Portal Subtitle (Sidebar)</label>
                    <input 
                      type="text"
                      value={settings.portalSubtitle}
                      onChange={(e) => setSettings({ ...settings, portalSubtitle: e.target.value })}
                      className="w-full h-11 px-4 bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-xl text-sm font-semibold text-slate-900 dark:text-slate-100 focus:bg-white dark:focus:bg-slate-900 focus:ring-2 focus:ring-mainetti-800/15 focus:border-mainetti-800 outline-none transition-all"
                      placeholder="e.g. IT Portal"
                    />
                  </div>
                  <div className="space-y-1.5 md:col-span-2">
                    <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">Division / Dashboard Tagline</label>
                    <input 
                      type="text"
                      value={settings.divisionName}
                      onChange={(e) => setSettings({ ...settings, divisionName: e.target.value })}
                      className="w-full h-11 px-4 bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-xl text-sm font-medium text-slate-900 dark:text-slate-100 focus:bg-white dark:focus:bg-slate-900 focus:ring-2 focus:ring-mainetti-800/15 focus:border-mainetti-800 outline-none transition-all"
                      placeholder="e.g. Enterprise Technology & Infrastructure"
                    />
                  </div>

                  {/* Sidebar Theme Picker */}
                  <div className="space-y-2 md:col-span-2">
                    <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                      <Palette size={13} /> Sidebar Navigation Theme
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
                          className={`p-3 rounded-xl border text-left transition-all cursor-pointer flex items-center gap-3 ${
                            settings.sidebarTheme === opt.id
                              ? "border-mainetti-800 ring-2 ring-mainetti-800/15 bg-mainetti-50/40 dark:bg-rose-950/30 dark:border-rose-500"
                              : "border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600 bg-white dark:bg-slate-800/50"
                          }`}
                        >
                          <span className={`w-7 h-7 rounded-lg border shrink-0 ${opt.preview}`} />
                          <div>
                            <p className="text-xs font-bold text-slate-900 dark:text-slate-100">{opt.label}</p>
                            <p className="text-[11px] text-slate-500 dark:text-slate-400">
                              {settings.sidebarTheme === opt.id ? "Selected" : "Click to apply"}
                            </p>
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Login Helper Toggle */}
                  <div className="md:col-span-2 flex items-center justify-between p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700">
                    <div>
                      <p className="text-xs font-bold text-slate-900 dark:text-slate-100">Show Quick Admin Helper on Login Screen</p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">Keep disabled in live production so default credentials aren&apos;t shown publicly.</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSettings({ ...settings, showDemoLoginHelper: !settings.showDemoLoginHelper })}
                      className={`w-11 h-6 rounded-full transition-colors p-0.5 cursor-pointer shrink-0 ${
                        settings.showDemoLoginHelper ? "bg-mainetti-800" : "bg-slate-300 dark:bg-slate-700"
                      }`}
                    >
                      <span
                        className={`block w-5 h-5 rounded-full bg-white shadow-xs transition-transform ${
                          settings.showDemoLoginHelper ? "translate-x-5" : "translate-x-0"
                        }`}
                      />
                    </button>
                  </div>

                  <div className="space-y-1.5 md:col-span-2">
                    <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">Currency</label>
                    <div className="relative">
                      <Banknote className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" size={17} />
                      <select 
                        value={settings.currency}
                        onChange={(e) => setSettings({ ...settings, currency: e.target.value })}
                        className="w-full h-11 pl-10 pr-10 bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-xl text-sm font-semibold text-slate-900 dark:text-slate-100 focus:bg-white dark:focus:bg-slate-900 focus:ring-2 focus:ring-mainetti-800/15 focus:border-mainetti-800 outline-none transition-all appearance-none cursor-pointer"
                      >
                        <option value="BDT">BDT - Bangladeshi Taka</option>
                        <option value="USD">USD - US Dollar</option>
                        <option value="EUR">EUR - Euro</option>
                        <option value="GBP">GBP - British Pound</option>
                        <option value="JPY">JPY - Japanese Yen</option>
                      </select>
                      <ChevronDown size={16} className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                    </div>
                  </div>
                </div>

                <div className="mt-6 pt-5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-end gap-3">
                  <button
                    type="button"
                    onClick={handleDiscardGeneral}
                    disabled={saving}
                    className="px-4 py-2.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-xl text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50"
                  >
                    Reset
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSave()}
                    disabled={saving}
                    className="inline-flex items-center gap-2 px-5 py-2.5 bg-mainetti-800 hover:bg-mainetti-900 text-white rounded-xl text-xs font-semibold shadow-sm cursor-pointer disabled:opacity-50"
                  >
                    <Save size={15} />
                    <span>{saving ? "Saving..." : "Save Branding & Theme"}</span>
                  </button>
                </div>
              </Card>

              <Card className="p-6 sm:p-8 rounded-2xl">
                <div className="flex items-center gap-4 mb-6">
                  <div className="p-3.5 bg-sky-50 dark:bg-sky-950/50 text-sky-600 dark:text-sky-400 rounded-xl shadow-2xs">
                    <Globe size={22} />
                  </div>
                  <div>
                    <h2 className="text-xl font-bold text-gray-900 dark:text-white tracking-tight">Localization</h2>
                    <p className="text-xs sm:text-sm text-gray-500 dark:text-slate-400 font-medium">Time and date preferences.</p>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">Date Format</label>
                    <div className="relative">
                      <Calendar className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" size={17} />
                      <select 
                        value={settings.dateFormat}
                        onChange={(e) => setSettings({ ...settings, dateFormat: e.target.value })}
                        className="w-full h-11 pl-10 pr-10 bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-xl text-sm font-semibold text-slate-900 dark:text-slate-100 focus:bg-white dark:focus:bg-slate-900 focus:ring-2 focus:ring-mainetti-800/15 focus:border-mainetti-800 outline-none transition-all appearance-none cursor-pointer"
                      >
                        <option value="MM/DD/YYYY">MM/DD/YYYY</option>
                        <option value="DD/MM/YYYY">DD/MM/YYYY</option>
                        <option value="YYYY-MM-DD">YYYY-MM-DD</option>
                      </select>
                      <ChevronDown size={16} className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">Timezone</label>
                    <div className="relative">
                      <Globe className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" size={17} />
                      <select 
                        value={settings.timezone}
                        onChange={(e) => setSettings({ ...settings, timezone: e.target.value })}
                        className="w-full h-11 pl-10 pr-10 bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-xl text-sm font-semibold text-slate-900 dark:text-slate-100 focus:bg-white dark:focus:bg-slate-900 focus:ring-2 focus:ring-mainetti-800/15 focus:border-mainetti-800 outline-none transition-all appearance-none cursor-pointer"
                      >
                        <option value="Asia/Dhaka">Asia/Dhaka (BST · UTC+6)</option>
                        <option value="UTC">UTC (Universal Time Coordinated)</option>
                        <option value="EST">EST (Eastern Standard Time)</option>
                        <option value="PST">PST (Pacific Standard Time)</option>
                      </select>
                      <ChevronDown size={16} className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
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
              <Card className="p-6 sm:p-8 rounded-2xl">
                <div className="flex items-center gap-4 mb-6">
                  <div className="p-3.5 bg-orange-50 dark:bg-orange-950/50 text-orange-600 dark:text-orange-400 rounded-xl shadow-2xs">
                    <Bell size={22} />
                  </div>
                  <div>
                    <h2 className="text-xl font-bold text-gray-900 dark:text-white tracking-tight">Notification Preferences</h2>
                    <p className="text-xs sm:text-sm text-gray-500 dark:text-slate-400 font-medium">Control how you receive system alerts.</p>
                  </div>
                </div>

                <div className="space-y-4">
                  {[
                    { id: 'emailNotifications', label: 'Email Notifications', desc: 'Receive daily summaries and critical alerts via email.' },
                    { id: 'lowStockAlerts', label: 'Low Stock Alerts', desc: 'Get notified when asset inventory falls below threshold.' },
                    { id: 'autoBackup', label: 'Automatic Backups', desc: 'System will automatically backup data every 24 hours.' },
                  ].map((item) => (
                    <div key={item.id} className="flex items-center justify-between p-5 bg-gray-50 dark:bg-slate-800/70 rounded-2xl border border-gray-100 dark:border-slate-800">
                      <div>
                        <p className="text-sm font-bold text-gray-900 dark:text-white tracking-tight">{item.label}</p>
                        <p className="text-xs text-gray-500 dark:text-slate-400 font-medium mt-0.5">{item.desc}</p>
                      </div>
                      <button 
                        onClick={() => setSettings({ ...settings, [item.id]: !settings[item.id as keyof typeof settings] })}
                        className={`w-12 h-7 rounded-full transition-all relative cursor-pointer shrink-0 ${settings[item.id as keyof typeof settings] ? 'bg-mainetti-800' : 'bg-gray-300 dark:bg-slate-700'}`}
                      >
                        <div className={`absolute top-1 w-5 h-5 bg-white rounded-full transition-all ${settings[item.id as keyof typeof settings] ? 'left-6' : 'left-1'}`}></div>
                      </button>
                    </div>
                  ))}
                </div>
              </Card>
            </div>
          )}

          {activeTab === "security" && (
            <div className="space-y-6">
              {/* 1. Self-Service Password Change Card */}
              <Card className="p-6 sm:p-8 rounded-2xl">
                <div className="flex items-start justify-between gap-4 mb-6">
                  <div className="flex items-center gap-4">
                    <div className="p-3.5 bg-red-50 dark:bg-rose-950/50 text-red-600 dark:text-rose-400 rounded-xl shadow-2xs">
                      <KeyRound size={22} />
                    </div>
                    <div>
                      <h2 className="text-xl font-bold text-gray-900 dark:text-white tracking-tight">Change Account Password</h2>
                      <p className="text-xs sm:text-sm text-gray-500 dark:text-slate-400 font-medium">
                        Update your personal portal password anytime.
                        {securitySummary?.username && (
                          <span className="ml-1.5 font-mono text-xs text-gray-600 dark:text-slate-300">
                            (@{securitySummary.username})
                          </span>
                        )}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowSecurityPasswords((prev) => !prev)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl text-xs font-bold cursor-pointer shrink-0"
                  >
                    {showSecurityPasswords ? <EyeOff size={14} /> : <Eye size={14} />}
                    <span>{showSecurityPasswords ? "Hide" : "Show"}</span>
                  </button>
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

                <form onSubmit={handleUpdatePassword} className="space-y-5">
                  <div className="space-y-2">
                    <label className="text-[10px] font-black text-gray-400 uppercase tracking-[0.2em]">Current Password</label>
                    <input
                      type={showSecurityPasswords ? "text" : "password"}
                      value={currentPassword}
                      onChange={(e) => setCurrentPassword(e.target.value)}
                      required
                      className="w-full px-5 py-3.5 bg-gray-50 border border-gray-200/70 rounded-2xl text-sm font-black focus:bg-white focus:ring-4 focus:ring-mainetti-100 focus:border-mainetti-300 outline-none transition-all"
                      placeholder="••••••••"
                    />
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    <div className="space-y-2">
                      <label className="text-[10px] font-black text-gray-400 uppercase tracking-[0.2em]">New Password</label>
                      <input
                        type={showSecurityPasswords ? "text" : "password"}
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        required
                        minLength={6}
                        className="w-full px-5 py-3.5 bg-gray-50 border border-gray-200/70 rounded-2xl text-sm font-black focus:bg-white focus:ring-4 focus:ring-mainetti-100 focus:border-mainetti-300 outline-none transition-all"
                        placeholder="Minimum 6 characters"
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-[10px] font-black text-gray-400 uppercase tracking-[0.2em]">Confirm New Password</label>
                      <input
                        type={showSecurityPasswords ? "text" : "password"}
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        required
                        minLength={6}
                        className="w-full px-5 py-3.5 bg-gray-50 border border-gray-200/70 rounded-2xl text-sm font-black focus:bg-white focus:ring-4 focus:ring-mainetti-100 focus:border-mainetti-300 outline-none transition-all"
                        placeholder="Re-enter new password"
                      />
                    </div>
                  </div>
                  <button
                    type="submit"
                    disabled={updatingPassword}
                    className="w-full py-4 bg-mainetti-800 text-white rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-mainetti-900 transition-all shadow-lg shadow-mainetti-950/20 cursor-pointer disabled:opacity-50"
                  >
                    {updatingPassword ? "Updating Password..." : "Save New Password"}
                  </button>
                </form>
              </Card>

              {/* 2. Two-Factor Authentication (2FA) Card */}
              <Card className="p-6 sm:p-8 rounded-2xl space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-center gap-4">
                    <div className="p-3.5 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-400 rounded-xl shadow-2xs">
                      <Smartphone size={22} />
                    </div>
                    <div>
                      <div className="flex items-center gap-2.5 flex-wrap">
                        <h2 className="text-xl font-bold text-gray-900 dark:text-white tracking-tight">Two-Factor Authentication (2FA)</h2>
                        {loading2FA ? (
                          <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-gray-100 text-gray-500">
                            Checking...
                          </span>
                        ) : securitySummary?.twoFactorEnabled ? (
                          <span className="text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200">
                            Active
                          </span>
                        ) : (
                          <span className="text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200">
                            Not Enabled
                          </span>
                        )}
                      </div>
                      <p className="text-sm text-gray-400 font-bold mt-0.5">
                        Protect your login with Google Authenticator, Microsoft Authenticator, or Duo Mobile.
                      </p>
                    </div>
                  </div>
                </div>

                {twoFactorMessage && (
                  <div
                    className={`p-4 rounded-2xl border flex items-center gap-3 text-xs font-bold ${
                      twoFactorMessage.type === "success"
                        ? "bg-emerald-50 border-emerald-200 text-emerald-800"
                        : "bg-red-50 border-red-200 text-red-800"
                    }`}
                  >
                    {twoFactorMessage.type === "success" ? (
                      <CheckCircle2 size={16} className="shrink-0" />
                    ) : (
                      <AlertCircle size={16} className="shrink-0" />
                    )}
                    <span>{twoFactorMessage.text}</span>
                  </div>
                )}

                {/* Newly Generated Backup Recovery Codes Banner */}
                {newlyEnabledBackupCodes && newlyEnabledBackupCodes.length > 0 && (
                  <div className="p-5 bg-amber-50/90 border border-amber-200 rounded-3xl space-y-3">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div>
                        <p className="text-xs font-black text-amber-950 uppercase tracking-wider">
                          Save Your Single-Use Backup Recovery Codes
                        </p>
                        <p className="text-xs text-amber-800 font-medium">
                          Store these codes safely. You can use any code if you lose your phone.
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            navigator.clipboard.writeText(newlyEnabledBackupCodes.join("\n"));
                            setCopiedBackupAll(true);
                            setTimeout(() => setCopiedBackupAll(false), 2000);
                          }}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white border border-amber-300 text-amber-900 rounded-xl text-xs font-bold cursor-pointer hover:bg-amber-100/50"
                        >
                          {copiedBackupAll ? <Check size={13} /> : <Copy size={13} />}
                          <span>{copiedBackupAll ? "Copied" : "Copy All"}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => downloadBackupCodesTxt(newlyEnabledBackupCodes)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-amber-900 text-white rounded-xl text-xs font-bold cursor-pointer hover:bg-amber-950"
                        >
                          <Download size={13} />
                          <span>Download .txt</span>
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                      {newlyEnabledBackupCodes.map((code) => (
                        <div
                          key={code}
                          className="px-3 py-2 bg-white border border-amber-200 rounded-xl font-mono text-xs font-black text-center text-gray-900"
                        >
                          {code}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {securitySummary?.twoFactorEnabled ? (
                  <div className="space-y-4">
                    <div className="p-5 bg-emerald-50/70 border border-emerald-200 rounded-3xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div className="space-y-1">
                        <p className="text-sm font-black text-emerald-950 flex items-center gap-2">
                          <ShieldCheck size={17} className="text-emerald-700" />
                          <span>Authenticator App 2FA is Active</span>
                        </p>
                        <p className="text-xs text-emerald-800 font-medium">
                          Method: TOTP (RFC 6238) · Remaining Backup Codes:{" "}
                          <span className="font-black tabular-nums">{securitySummary.backupCodesRemaining}</span>
                          {securitySummary.twoFactorEnabledAt && (
                            <> · Activated {new Date(securitySummary.twoFactorEnabledAt).toLocaleDateString()}</>
                          )}
                        </p>
                      </div>
                      {!showDisable2FA && (
                        <button
                          type="button"
                          onClick={() => {
                            setShowDisable2FA(true);
                            setDisable2FAInput("");
                            setTwoFactorMessage(null);
                          }}
                          className="px-4 py-2.5 bg-white hover:bg-red-50 text-red-700 border border-red-200 rounded-xl text-xs font-bold cursor-pointer shrink-0 transition-colors"
                        >
                          Turn Off 2FA
                        </button>
                      )}
                    </div>

                    {showDisable2FA && (
                      <form onSubmit={handleDisable2FA} className="p-5 bg-red-50/60 border border-red-200 rounded-3xl space-y-3">
                        <p className="text-xs font-bold text-red-900">
                          Confirm with your 6-digit Authenticator code or current password to disable 2FA:
                        </p>
                        <div className="flex flex-col sm:flex-row gap-2.5">
                          <input
                            type="password"
                            required
                            value={disable2FAInput}
                            onChange={(e) => setDisable2FAInput(e.target.value)}
                            placeholder="6-digit code or password"
                            className="flex-1 px-4 py-2.5 bg-white border border-red-200 rounded-xl text-xs font-bold text-gray-900 outline-none focus:ring-2 focus:ring-red-500"
                          />
                          <button
                            type="submit"
                            disabled={disabling2FA}
                            className="px-5 py-2.5 bg-red-600 hover:bg-red-700 text-white rounded-xl text-xs font-black uppercase tracking-wider cursor-pointer disabled:opacity-50"
                          >
                            {disabling2FA ? "Disabling..." : "Confirm Turn Off"}
                          </button>
                          <button
                            type="button"
                            onClick={() => setShowDisable2FA(false)}
                            className="px-4 py-2.5 bg-white border border-gray-200 text-gray-700 rounded-xl text-xs font-bold cursor-pointer"
                          >
                            Cancel
                          </button>
                        </div>
                      </form>
                    )}
                  </div>
                ) : !setup2FASecret ? (
                  <div className="p-6 bg-gray-50 rounded-3xl border border-gray-200/70 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="space-y-1">
                      <p className="text-sm font-black text-gray-900">Enable Authenticator App Verification</p>
                      <p className="text-xs text-gray-500 font-medium">
                        When active, signing in requires a 6-digit rotating code from your mobile Authenticator app in addition to your password.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={handleStart2FASetup}
                      className="px-5 py-3 bg-emerald-700 hover:bg-emerald-800 text-white rounded-2xl font-black text-xs uppercase tracking-wider shadow-md shadow-emerald-950/15 cursor-pointer shrink-0 transition-all active:scale-95"
                    >
                      Activate 2FA Now
                    </button>
                  </div>
                ) : (
                  /* 2FA QR Enrollment Step */
                  <div className="p-6 bg-gray-50 rounded-3xl border border-gray-200 space-y-5">
                    <div className="flex items-center justify-between">
                      <h3 className="text-sm font-black text-gray-900 uppercase tracking-wider">
                        Step 1: Scan QR Code in Authenticator App
                      </h3>
                      <button
                        type="button"
                        onClick={() => {
                          setSetup2FASecret(null);
                          setSetup2FAQrUrl("");
                        }}
                        className="text-xs font-bold text-gray-500 hover:text-gray-800 cursor-pointer"
                      >
                        Cancel Setup
                      </button>
                    </div>

                    <div className="flex flex-col md:flex-row items-center gap-6">
                      <div className="p-3 bg-white rounded-2xl border border-gray-200 shadow-xs shrink-0">
                        {setup2FAQrUrl && (
                          /* eslint-disable-next-line @next/next/no-img-element */
                          <img src={setup2FAQrUrl} alt="2FA TOTP QR Code" className="w-44 h-44" />
                        )}
                      </div>

                      <div className="flex-1 space-y-4 w-full">
                        <div className="space-y-1.5">
                          <p className="text-xs font-bold text-gray-700">
                            Scan using Google Authenticator, Microsoft Authenticator, or Duo Mobile — or enter this manual setup key:
                          </p>
                          <div className="flex items-center justify-between gap-2 bg-white px-3.5 py-2.5 rounded-xl border border-gray-200">
                            <code className="font-mono text-xs font-bold text-gray-900 break-all">
                              {formatSecretGrouped(setup2FASecret)}
                            </code>
                            <button
                              type="button"
                              onClick={() => {
                                navigator.clipboard.writeText(setup2FASecret);
                                setCopied2FASecret(true);
                                setTimeout(() => setCopied2FASecret(false), 2000);
                              }}
                              className="p-1.5 text-gray-500 hover:text-mainetti-800 rounded-lg hover:bg-gray-50 cursor-pointer shrink-0"
                              title="Copy Secret Key"
                            >
                              {copied2FASecret ? <Check size={14} className="text-emerald-600" /> : <Copy size={14} />}
                            </button>
                          </div>
                        </div>

                        <form onSubmit={handleConfirm2FASetup} className="space-y-2.5">
                          <label className="text-[10.5px] font-black text-gray-600 uppercase tracking-wider block">
                            Step 2: Enter 6-Digit Code from App to Activate
                          </label>
                          <div className="flex flex-col sm:flex-row gap-2.5">
                            <input
                              type="text"
                              required
                              maxLength={6}
                              value={setup2FACode}
                              onChange={(e) => setSetup2FACode(e.target.value.replace(/\D/g, ""))}
                              placeholder="123456"
                              className="flex-1 px-4 py-3 bg-white border border-gray-200 rounded-xl font-mono text-sm font-black tracking-[0.25em] text-center text-gray-900 outline-none focus:ring-2 focus:ring-emerald-600"
                            />
                            <button
                              type="submit"
                              disabled={activating2FA || setup2FACode.length !== 6}
                              className="px-6 py-3 bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 text-white rounded-xl font-black text-xs uppercase tracking-wider cursor-pointer transition-all"
                            >
                              {activating2FA ? "Verifying..." : "Verify & Enable 2FA"}
                            </button>
                          </div>
                        </form>
                      </div>
                    </div>
                  </div>
                )}
              </Card>
            </div>
          )}

          {activeTab === "advanced" && (
            <div className="space-y-6">
              {/* Database Management Card */}
              <Card className="p-6 sm:p-8 rounded-2xl space-y-6">
                <div className="flex items-center gap-4">
                  <div className="p-3.5 bg-red-50 dark:bg-rose-950/50 text-red-600 dark:text-rose-400 rounded-xl shadow-2xs">
                    <Database size={22} />
                  </div>
                  <div>
                    <h2 className="text-xl font-bold text-gray-900 dark:text-white tracking-tight">Database &amp; Storage Engine</h2>
                    <p className="text-xs sm:text-sm text-gray-500 dark:text-slate-400 font-medium">
                      {dbHealth?.mode === "mssql"
                        ? "Connected directly to local Microsoft SQL Server via Prisma ORM."
                        : "Manage your database records, MS SQL migration, and system reset."}
                    </p>
                  </div>
                </div>

                <div className="p-5 bg-gray-50 dark:bg-slate-800/70 rounded-2xl border border-gray-100 dark:border-slate-800 space-y-3">
                  <div className="flex items-center justify-between text-xs font-bold gap-2">
                    <span className="text-gray-500 dark:text-slate-400">Active Database Engine:</span>
                    <span className="font-mono bg-white dark:bg-slate-900 px-2.5 py-1 rounded-lg border border-gray-200 dark:border-slate-700 text-gray-800 dark:text-slate-200">
                      {dbHealth?.provider || "Checking..."}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-xs font-bold gap-2">
                    <span className="text-gray-500 dark:text-slate-400">Connection Status:</span>
                    {dbHealth?.connected === false ? (
                      <span className="text-red-700 dark:text-rose-300 font-bold flex items-center gap-1.5 bg-red-50 dark:bg-rose-950/50 px-2.5 py-0.5 rounded-full border border-red-200 dark:border-rose-900">
                        <AlertCircle size={12} />
                        {dbHealth.error || "Connection Error"}
                      </span>
                    ) : (
                      <span className="text-emerald-700 dark:text-emerald-300 font-bold flex items-center gap-1.5 bg-emerald-50 dark:bg-emerald-950/50 px-2.5 py-0.5 rounded-full border border-emerald-200 dark:border-emerald-900">
                        <CheckCircle2 size={12} />
                        {dbHealth?.mode === "mssql" ? "MS SQL Connected & Ready" : "Active & Ready"}
                      </span>
                    )}
                  </div>
                  {dbHealth?.counts && (
                    <div className="pt-2 border-t border-gray-200/70 grid grid-cols-3 sm:grid-cols-6 gap-2 text-center">
                      <div className="bg-white rounded-xl p-2 border border-gray-100">
                        <p className="text-[10px] text-gray-400 font-bold uppercase">Assets</p>
                        <p className="text-sm font-black text-gray-900">{dbHealth.counts.assets}</p>
                      </div>
                      <div className="bg-white rounded-xl p-2 border border-gray-100">
                        <p className="text-[10px] text-gray-400 font-bold uppercase">Staff</p>
                        <p className="text-sm font-black text-gray-900">{dbHealth.counts.employees}</p>
                      </div>
                      <div className="bg-white rounded-xl p-2 border border-gray-100">
                        <p className="text-[10px] text-gray-400 font-bold uppercase">Tickets</p>
                        <p className="text-sm font-black text-gray-900">{dbHealth.counts.tickets}</p>
                      </div>
                      <div className="bg-white rounded-xl p-2 border border-gray-100">
                        <p className="text-[10px] text-gray-400 font-bold uppercase">Emails</p>
                        <p className="text-sm font-black text-gray-900">{dbHealth.counts.emailAccounts}</p>
                      </div>
                      <div className="bg-white rounded-xl p-2 border border-gray-100">
                        <p className="text-[10px] text-gray-400 font-bold uppercase">ISPs</p>
                        <p className="text-sm font-black text-gray-900">{dbHealth.counts.ispConnections}</p>
                      </div>
                      <div className="bg-white rounded-xl p-2 border border-gray-100">
                        <p className="text-[10px] text-gray-400 font-bold uppercase">Users</p>
                        <p className="text-sm font-black text-gray-900">{dbHealth.counts.users}</p>
                      </div>
                    </div>
                  )}
                </div>

                {/* JSON Backup Export & MS SQL Migration Importer */}
                <div className="p-6 bg-slate-50 rounded-3xl border border-slate-200/80 space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <h4 className="text-sm font-black text-gray-900">Backup Export &amp; MS SQL Data Migration</h4>
                      <p className="text-xs text-gray-500 font-medium mt-0.5">
                        Export a full JSON snapshot or import your Firebase backup JSON directly into MS SQL Server tables.
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <a
                        href="/api/database/export"
                        className="inline-flex items-center gap-2 px-4 py-2.5 bg-white hover:bg-gray-100 border border-gray-200 text-gray-800 rounded-xl font-black text-xs transition-all"
                      >
                        <Download size={14} />
                        <span>Export JSON</span>
                      </a>
                      {dbHealth?.mode === "mssql" && isAdmin && (
                        <label className="inline-flex items-center gap-2 px-4 py-2.5 bg-mainetti-800 hover:bg-mainetti-900 text-white rounded-xl font-black text-xs transition-all cursor-pointer shadow-sm">
                          <Upload size={14} />
                          <span>{importingBackup ? "Importing..." : "Import JSON to MS SQL"}</span>
                          <input
                            type="file"
                            accept=".json,application/json"
                            disabled={importingBackup}
                            onChange={handleImportBackupJson}
                            className="hidden"
                          />
                        </label>
                      )}
                    </div>
                  </div>
                  {importResult && (
                    <div
                      className={`p-3 rounded-xl text-xs font-bold flex items-center gap-2 ${
                        importResult.type === "success"
                          ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
                          : "bg-red-50 text-red-800 border border-red-200"
                      }`}
                    >
                      {importResult.type === "success" ? <CheckCircle2 size={15} /> : <AlertCircle size={15} />}
                      <span>{importResult.text}</span>
                    </div>
                  )}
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
              <Card className="p-6 sm:p-8 rounded-2xl space-y-5">
                <div className="flex items-center gap-3">
                  <div className="p-3 bg-blue-50 dark:bg-sky-950/50 text-blue-700 dark:text-sky-400 rounded-xl">
                    <Globe size={20} />
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-gray-900 dark:text-white tracking-tight">API &amp; Webhook Endpoints</h3>
                    <p className="text-xs text-gray-500 dark:text-slate-400 font-medium">Available integration routes for Google Sheets and external systems.</p>
                  </div>
                </div>

                <div className="space-y-2 text-xs font-mono text-gray-700 dark:text-slate-200">
                  <div className="p-3 bg-gray-50 dark:bg-slate-800/70 rounded-xl flex items-center justify-between">
                    <span>GET/POST /api/sheets/sync</span>
                    <span className="text-[10px] font-sans font-bold bg-blue-50 dark:bg-sky-950/60 text-blue-700 dark:text-sky-300 px-2 py-0.5 rounded-md">Google Sheets Sync</span>
                  </div>
                  <div className="p-3 bg-gray-50 dark:bg-slate-800/70 rounded-xl flex items-center justify-between">
                    <span>POST /api/sheets/fetch</span>
                    <span className="text-[10px] font-sans font-bold bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 px-2 py-0.5 rounded-md">Sheet URL Parser</span>
                  </div>
                </div>
              </Card>
            </div>
          )}
        </div>

        <div className="lg:col-span-4 space-y-6">
          <Card className="p-6 sm:p-7 border-slate-800 shadow-sm bg-slate-900 text-white rounded-2xl">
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
              <div className="flex items-start gap-4">
                <div className="w-10 h-10 bg-white/10 rounded-xl flex items-center justify-center shrink-0">
                  <FileText size={20} className="text-amber-300" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-black">Server Deployment Manual</p>
                  <p className="text-xs text-gray-400 font-bold mt-1">
                    Full Bengali &amp; English step-by-step IIS setup PDF guide.
                  </p>
                  <button
                    type="button"
                    onClick={handleDownloadIisPdf}
                    disabled={downloadingPdf}
                    className="mt-2.5 inline-flex items-center gap-2 px-3.5 py-2 bg-mainetti-700 hover:bg-mainetti-600 disabled:opacity-60 text-white rounded-xl text-xs font-black tracking-wide transition-all cursor-pointer"
                  >
                    <Download size={14} />
                    <span>{downloadingPdf ? "Preparing PDF..." : "Download IIS Guide (PDF)"}</span>
                  </button>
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
          <Card className="p-6 sm:p-7 border-emerald-800/60 shadow-sm bg-emerald-950 text-white rounded-2xl space-y-5">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-emerald-800/80 rounded-xl flex items-center justify-center text-emerald-200 shadow-sm">
                <FileSpreadsheet size={20} />
              </div>
              <div>
                <h4 className="text-base font-bold tracking-tight text-white">Google Sheets Hub</h4>
                <p className="text-xs text-emerald-300/80 font-medium">Live 2-Way Sync &amp; Backups</p>
              </div>
            </div>
            <p className="text-xs text-emerald-100/70 leading-relaxed font-medium">
              Synchronize hardware assets, staff lists, and support tickets with Google Spreadsheets on your Google Drive.
            </p>
            <Link
              href="/sheets"
              className="w-full py-3 px-4 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl font-bold text-xs uppercase tracking-wider transition-all flex items-center justify-center gap-2 shadow-lg shadow-emerald-950/30"
            >
              <span>Manage Google Sheets</span>
              <ExternalLink size={14} />
            </Link>
          </Card>

          {activeTab === "notifications" && (
            <div className="sticky top-24">
              <button
                type="button"
                onClick={handleSave}
                disabled={saving}
                className="w-full py-3.5 bg-mainetti-800 text-white rounded-xl font-semibold text-sm hover:bg-mainetti-900 transition-all shadow-sm active:scale-[0.99] disabled:opacity-50 cursor-pointer"
              >
                {saving ? "Saving Alert Preferences..." : "Save Alert Preferences"}
              </button>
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
