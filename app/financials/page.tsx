"use client";

import { useState, useEffect } from "react";
import { 
  CreditCard, 
  TrendingUp, 
  TrendingDown, 
  Banknote, 
  BarChart3, 
  Calendar, 
  Lock, 
  LogIn,
  Building2,
  Package,
  FileText,
  Clock,
  AlertTriangle,
  Download,
  Calculator,
  ShieldCheck,
  CheckCircle2
} from "lucide-react";
import Card from "@/components/Card";
import { useSettings } from "@/context/SettingsContext";
import { useAuth } from "@/context/AuthContext";
import { collection, onSnapshot } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { handleFirestoreError, OperationType } from "@/lib/firestore-errors";
import { cn } from "@/lib/utils";

interface Asset {
  id: string;
  name: string;
  serialNumber: string;
  category: string;
  sisterConcern?: string;
  purchaseCost: number;
  purchaseDate: string;
  depreciationLife?: number; // In years (default 5)
  status: string;
  location?: string;
}

interface License {
  id: string;
  name: string;
  licenseKey: string;
  sisterConcern?: string;
  cost: number;
  expiryDate: string;
  complianceStatus: string;
  maxInstallations: number;
  installations: number;
}

export default function Financials() {
  const { formatCurrency, formatDate, settings, activeSisterConcern, setActiveSisterConcern } = useSettings();
  const { user, signIn } = useAuth();
  
  const [assets, setAssets] = useState<Asset[]>([]);
  const [licenses, setLicenses] = useState<License[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<"overview" | "depreciation" | "renewals">("overview");

  const defaultCompany = settings.sisterConcerns?.[0]?.name || settings.companyName || "Mainetti Bangladesh Ltd.";

  useEffect(() => {
    if (!user) {
      setLoading(false);
      return;
    }

    setLoading(true);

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

    const unsubLicenses = onSnapshot(collection(db, "licenses"), (snapshot) => {
      const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as License));
      setLicenses(data);
      setLoading(false);
    }, (err) => {
      try {
        handleFirestoreError(err, OperationType.GET, "licenses");
      } catch {}
      setLoading(false);
    });

    return () => {
      unsubAssets();
      unsubLicenses();
    };
  }, [user]);

  // Filter items by active Sister Concern
  const companyAssets = assets.filter(a => {
    const comp = a.sisterConcern || defaultCompany;
    return activeSisterConcern === "All" || comp === activeSisterConcern;
  });

  const companyLicenses = licenses.filter(l => {
    const comp = l.sisterConcern || defaultCompany;
    return activeSisterConcern === "All" || comp === activeSisterConcern || comp === "Enterprise Shared";
  });

  // Calculate Asset Financials & Straight-Line Depreciation
  const now = new Date();
  let totalOriginalCost = 0;
  let totalAccumulatedDepreciation = 0;
  let totalNetBookValue = 0;
  let totalAnnualDepreciation = 0;

  const depreciatedAssets = companyAssets.map(asset => {
    const cost = Number(asset.purchaseCost) || 0;
    const usefulLife = Number(asset.depreciationLife) || 5; // default 5 years
    const purchaseTime = asset.purchaseDate ? new Date(asset.purchaseDate).getTime() : now.getTime();
    const ageInYears = Math.max(0, (now.getTime() - purchaseTime) / (365.25 * 24 * 3600 * 1000));
    
    // Straight-line depreciation calculation
    const annualDepreciation = cost / usefulLife;
    const accumulatedDepreciation = Math.min(cost, annualDepreciation * ageInYears);
    const netBookValue = Math.max(0, cost - accumulatedDepreciation);

    totalOriginalCost += cost;
    totalAccumulatedDepreciation += accumulatedDepreciation;
    totalNetBookValue += netBookValue;
    totalAnnualDepreciation += annualDepreciation;

    return {
      ...asset,
      cost,
      usefulLife,
      ageInYears: Number(ageInYears.toFixed(1)),
      annualDepreciation,
      accumulatedDepreciation,
      netBookValue,
      depreciationPercent: cost > 0 ? Math.min(100, Math.round((accumulatedDepreciation / cost) * 100)) : 0
    };
  });

  // Software License Spending & Renewals
  const totalLicenseCost = companyLicenses.reduce((acc, l) => acc + (Number(l.cost) || 0), 0);
  const monthlySpend = totalLicenseCost / 12;

  // Real upcoming renewals sorted by closest expiry
  const upcomingRenewals = [...companyLicenses].map(l => {
    const expDate = l.expiryDate ? new Date(l.expiryDate) : new Date(now.getTime() + 90 * 24 * 3600 * 1000);
    const daysUntil = Math.ceil((expDate.getTime() - now.getTime()) / (24 * 3600 * 1000));
    return {
      ...l,
      daysUntil,
      isExpired: daysUntil <= 0,
      isCritical: daysUntil > 0 && daysUntil <= 30
    };
  }).sort((a, b) => a.daysUntil - b.daysUntil);

  // Dynamic percentage calculations for spending breakdown
  const grandTotalExpenditure = totalOriginalCost + totalLicenseCost;
  const hardwareSpendPercent = grandTotalExpenditure > 0 ? Math.round((totalOriginalCost / grandTotalExpenditure) * 100) : 50;
  const softwareSpendPercent = 100 - hardwareSpendPercent;

  // Company count mapping for filter tabs
  const getCompanyCount = (companyName: string) => {
    if (companyName === "All") return assets.length;
    return assets.filter(a => (a.sisterConcern || defaultCompany) === companyName).length;
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black text-gray-900 tracking-tight flex items-center gap-2.5">
            <Banknote className="text-mainetti-800" size={28} />
            <span>Financials & Asset Depreciation</span>
          </h1>
          <p className="text-xs sm:text-sm text-gray-500 font-medium mt-1">
            Track hardware capital expenditure (CapEx), straight-line asset depreciation, Net Book Value (NBV), and software OpEx.
          </p>
        </div>
      </div>

      {!user && (
        <Card className="p-8 text-center bg-mainetti-50/50 border border-mainetti-200 rounded-3xl space-y-4">
          <div className="w-12 h-12 bg-mainetti-100 text-mainetti-800 rounded-2xl flex items-center justify-center mx-auto shadow-sm">
            <Lock size={24} />
          </div>
          <div className="space-y-1">
            <h3 className="text-base font-bold text-gray-900">Sign in to view financial valuation</h3>
            <p className="text-xs text-gray-500 max-w-md mx-auto">
              Hardware asset valuation, straight-line depreciation, and software expenditures are protected. Sign in with your account to view live data.
            </p>
          </div>
          <button
            onClick={signIn}
            className="inline-flex items-center gap-2 px-6 py-2.5 bg-mainetti-800 hover:bg-mainetti-900 text-white rounded-xl text-xs font-bold transition-all shadow-md shadow-mainetti-950/20 cursor-pointer"
          >
            <LogIn size={16} /> Sign In
          </button>
        </Card>
      )}

      {/* Sister Concern / Company Filter Pills */}
      <div className="bg-white p-3.5 sm:p-4 rounded-3xl border border-gray-100 shadow-xs space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-black uppercase text-gray-400 tracking-wider flex items-center gap-1.5">
            <Building2 size={13} className="text-mainetti-800" />
            Filter Financial Ledger by Sister Concern
          </span>
          <span className="text-xs font-bold text-gray-500">
            Active: {activeSisterConcern}
          </span>
        </div>

        <div className="flex items-center gap-2 overflow-x-auto pb-1 pt-0.5 no-scrollbar">
          <button
            onClick={() => setActiveSisterConcern("All")}
            className={cn(
              "px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all shrink-0 flex items-center gap-2 cursor-pointer",
              activeSisterConcern === "All"
                ? "bg-mainetti-800 text-white shadow-sm shadow-mainetti-950/20"
                : "bg-gray-100 text-gray-700 hover:bg-gray-200"
            )}
          >
            <span>All Companies</span>
            <span className={cn(
              "px-1.5 py-0.5 rounded-md text-[10px] font-black",
              activeSisterConcern === "All" ? "bg-white/20 text-white" : "bg-white text-gray-700"
            )}>
              {assets.length}
            </span>
          </button>

          {(settings.sisterConcerns || []).map((sc) => {
            const count = getCompanyCount(sc.name);
            const isSelected = activeSisterConcern === sc.name;
            return (
              <button
                key={sc.id}
                onClick={() => setActiveSisterConcern(sc.name)}
                className={cn(
                  "px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all shrink-0 flex items-center gap-2 cursor-pointer",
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

      {/* Financial Metrics Cards Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="p-5 border-l-4 border-l-mainetti-800">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-black uppercase text-gray-400 tracking-wider">Original Asset CapEx</span>
            <Package size={17} className="text-mainetti-800" />
          </div>
          <p className="text-xl sm:text-2xl font-black text-gray-900 mt-2 truncate">
            {loading ? "..." : formatCurrency(totalOriginalCost)}
          </p>
          <p className="text-xs text-gray-500 mt-0.5">{companyAssets.length} hardware units</p>
        </Card>

        <Card className="p-5 border-l-4 border-l-emerald-600">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-black uppercase text-gray-400 tracking-wider">Net Book Value (NBV)</span>
            <TrendingUp size={17} className="text-emerald-600" />
          </div>
          <p className="text-xl sm:text-2xl font-black text-emerald-700 mt-2 truncate">
            {loading ? "..." : formatCurrency(totalNetBookValue)}
          </p>
          <p className="text-xs text-emerald-600 font-semibold mt-0.5">Current depreciated value</p>
        </Card>

        <Card className="p-5 border-l-4 border-l-amber-600">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-black uppercase text-gray-400 tracking-wider">Accumulated Depreciation</span>
            <TrendingDown size={17} className="text-amber-600" />
          </div>
          <p className="text-xl sm:text-2xl font-black text-amber-700 mt-2 truncate">
            {loading ? "..." : formatCurrency(totalAccumulatedDepreciation)}
          </p>
          <p className="text-xs text-amber-600 font-medium mt-0.5">Written-off asset value</p>
        </Card>

        <Card className="p-5 border-l-4 border-l-purple-600">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-black uppercase text-gray-400 tracking-wider">Software OpEx / Subscriptions</span>
            <CreditCard size={17} className="text-purple-600" />
          </div>
          <p className="text-xl sm:text-2xl font-black text-purple-700 mt-2 truncate">
            {loading ? "..." : formatCurrency(totalLicenseCost)}
          </p>
          <p className="text-xs text-purple-600 font-medium mt-0.5">~{formatCurrency(monthlySpend)}/month</p>
        </Card>
      </div>

      {/* Navigation View Tabs: Spending Overview vs Depreciation Ledger vs License Renewals */}
      <div className="flex items-center gap-2 p-1.5 bg-gray-100 rounded-2xl w-fit">
        <button
          onClick={() => setActiveTab("overview")}
          className={cn(
            "px-4 py-2 text-xs font-bold rounded-xl transition-all flex items-center gap-2 cursor-pointer",
            activeTab === "overview" ? "bg-white text-mainetti-900 shadow-xs" : "text-gray-600 hover:text-gray-900"
          )}
        >
          <BarChart3 size={14} />
          <span>Spending Breakdown</span>
        </button>

        <button
          onClick={() => setActiveTab("depreciation")}
          className={cn(
            "px-4 py-2 text-xs font-bold rounded-xl transition-all flex items-center gap-2 cursor-pointer",
            activeTab === "depreciation" ? "bg-white text-mainetti-900 shadow-xs" : "text-gray-600 hover:text-gray-900"
          )}
        >
          <Calculator size={14} />
          <span>Depreciation Schedule Ledger ({companyAssets.length})</span>
        </button>

        <button
          onClick={() => setActiveTab("renewals")}
          className={cn(
            "px-4 py-2 text-xs font-bold rounded-xl transition-all flex items-center gap-2 cursor-pointer",
            activeTab === "renewals" ? "bg-white text-mainetti-900 shadow-xs" : "text-gray-600 hover:text-gray-900"
          )}
        >
          <Calendar size={14} />
          <span>License Renewals ({upcomingRenewals.length})</span>
        </button>
      </div>

      {/* Tab 1: Spending Overview & Real Renewals */}
      {activeTab === "overview" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card className="p-6 space-y-6">
            <div>
              <h3 className="text-base font-black text-gray-900">Capital (CapEx) vs Operating (OpEx) Allocation</h3>
              <p className="text-xs text-gray-400 mt-0.5">Real-time breakdown of hardware investments vs software subscriptions</p>
            </div>

            <div className="space-y-5">
              <div className="space-y-1.5">
                <div className="flex justify-between text-xs font-bold">
                  <span className="text-gray-700 flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-mainetti-800" />
                    Hardware Assets (CapEx)
                  </span>
                  <span className="text-gray-900">{formatCurrency(totalOriginalCost)} ({hardwareSpendPercent}%)</span>
                </div>
                <div className="h-3 bg-gray-100 rounded-full overflow-hidden">
                  <div 
                    className="h-full bg-mainetti-800 rounded-full transition-all duration-700" 
                    style={{ width: `${hardwareSpendPercent}%` }}
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex justify-between text-xs font-bold">
                  <span className="text-gray-700 flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-purple-600" />
                    Software & SaaS Subscriptions (OpEx)
                  </span>
                  <span className="text-gray-900">{formatCurrency(totalLicenseCost)} ({softwareSpendPercent}%)</span>
                </div>
                <div className="h-3 bg-gray-100 rounded-full overflow-hidden">
                  <div 
                    className="h-full bg-purple-600 rounded-full transition-all duration-700" 
                    style={{ width: `${softwareSpendPercent}%` }}
                  />
                </div>
              </div>
            </div>

            <div className="pt-4 border-t border-gray-100 grid grid-cols-2 gap-4 text-xs">
              <div className="p-3 bg-gray-50 rounded-xl">
                <p className="text-[10px] font-black uppercase text-gray-400">Total Combined Spend</p>
                <p className="text-base font-black text-gray-900 mt-1">{formatCurrency(grandTotalExpenditure)}</p>
              </div>
              <div className="p-3 bg-emerald-50 rounded-xl">
                <p className="text-[10px] font-black uppercase text-emerald-800">Remaining Equity (NBV)</p>
                <p className="text-base font-black text-emerald-700 mt-1">{formatCurrency(totalNetBookValue)}</p>
              </div>
            </div>
          </Card>

          {/* Real Upcoming Software License Renewals */}
          <Card className="p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-black text-gray-900">Upcoming License Renewals</h3>
                <p className="text-xs text-gray-400 mt-0.5">Real renewal dates tracked in Firestore database</p>
              </div>
              <span className="text-xs font-bold text-mainetti-800 bg-mainetti-50 px-2.5 py-1 rounded-lg">
                {upcomingRenewals.length} Licenses
              </span>
            </div>

            <div className="space-y-3 max-h-[300px] overflow-y-auto pr-1">
              {upcomingRenewals.length === 0 ? (
                <div className="py-12 text-center text-gray-400 text-xs">
                  No software license subscriptions found for this company.
                </div>
              ) : (
                upcomingRenewals.map((lic) => {
                  return (
                    <div 
                      key={lic.id} 
                      className={cn(
                        "flex items-center justify-between p-3.5 rounded-2xl border transition-all text-xs",
                        lic.isCritical ? "bg-amber-50/70 border-amber-200" : "bg-gray-50 border-gray-100 hover:border-gray-200"
                      )}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className={cn(
                          "w-9 h-9 rounded-xl flex items-center justify-center shrink-0 font-bold",
                          lic.isCritical ? "bg-amber-200 text-amber-900" : "bg-purple-100 text-purple-700"
                        )}>
                          <FileText size={18} />
                        </div>
                        <div className="min-w-0">
                          <p className="font-bold text-gray-900 truncate">{lic.name}</p>
                          <p className="text-[11px] text-gray-500 font-medium">
                            {lic.daysUntil < 0 ? (
                              <span className="text-red-600 font-bold">Expired {Math.abs(lic.daysUntil)} days ago</span>
                            ) : lic.daysUntil === 0 ? (
                              <span className="text-amber-700 font-bold">Expires Today</span>
                            ) : (
                              <span>Expires in <strong className="text-gray-900">{lic.daysUntil} days</strong> ({formatDate(lic.expiryDate)})</span>
                            )}
                          </p>
                        </div>
                      </div>

                      <div className="text-right shrink-0">
                        <p className="font-black text-gray-900">{formatCurrency(lic.cost || 0)}</p>
                        <span className="text-[10px] font-bold text-gray-400 uppercase">Annual</span>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </Card>
        </div>
      )}

      {/* Tab 2: Straight-Line Depreciation Schedule Ledger */}
      {activeTab === "depreciation" && (
        <Card className="p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-black text-gray-900">Straight-Line Depreciation Ledger</h3>
              <p className="text-xs text-gray-400 mt-0.5">
                Accounting formula: Annual Depreciation = Cost / Useful Life. Net Book Value = Cost - Accumulated Depreciation.
              </p>
            </div>
          </div>

          <div className="overflow-x-auto rounded-2xl border border-gray-100">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-gray-50/80 border-b border-gray-100 text-[10px] font-black text-gray-400 uppercase tracking-wider">
                  <th className="px-4 py-3">Asset Details</th>
                  <th className="px-4 py-3">Purchase Date</th>
                  <th className="px-4 py-3">Useful Life</th>
                  <th className="px-4 py-3">Asset Age</th>
                  <th className="px-4 py-3 text-right">Original Cost</th>
                  <th className="px-4 py-3 text-right">Annual Depr.</th>
                  <th className="px-4 py-3 text-right">Acc. Depr.</th>
                  <th className="px-4 py-3 text-right">Net Book Value</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {depreciatedAssets.map((asset) => (
                  <tr key={asset.id} className="hover:bg-gray-50/50 transition-colors">
                    <td className="px-4 py-3">
                      <p className="font-bold text-gray-900">{asset.name}</p>
                      <p className="text-[10px] font-mono font-medium text-gray-400 uppercase">{asset.serialNumber}</p>
                    </td>
                    <td className="px-4 py-3 text-gray-600 font-medium">
                      {asset.purchaseDate ? formatDate(asset.purchaseDate) : "N/A"}
                    </td>
                    <td className="px-4 py-3 text-gray-700 font-semibold">
                      {asset.usefulLife} Years
                    </td>
                    <td className="px-4 py-3 text-gray-600 font-medium">
                      {asset.ageInYears} yrs
                    </td>
                    <td className="px-4 py-3 text-right font-bold text-gray-900">
                      {formatCurrency(asset.cost)}
                    </td>
                    <td className="px-4 py-3 text-right text-amber-700 font-semibold">
                      {formatCurrency(asset.annualDepreciation)}/yr
                    </td>
                    <td className="px-4 py-3 text-right text-gray-600 font-medium">
                      {formatCurrency(asset.accumulatedDepreciation)}
                      <span className="text-[10px] text-gray-400 ml-1">({asset.depreciationPercent}%)</span>
                    </td>
                    <td className="px-4 py-3 text-right font-black text-emerald-700">
                      {formatCurrency(asset.netBookValue)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {depreciatedAssets.length === 0 && (
            <div className="py-12 text-center text-gray-400 text-xs">
              No hardware assets found for this company to calculate depreciation.
            </div>
          )}
        </Card>
      )}

      {/* Tab 3: Detailed Software License Renewals Table */}
      {activeTab === "renewals" && (
        <Card className="p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-black text-gray-900">Software License Subscriptions & Contract Renewals</h3>
              <p className="text-xs text-gray-400 mt-0.5">Manage software license commitments, expiration calendars, and cost liabilities</p>
            </div>
          </div>

          <div className="overflow-x-auto rounded-2xl border border-gray-100">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-gray-50/80 border-b border-gray-100 text-[10px] font-black text-gray-400 uppercase tracking-wider">
                  <th className="px-4 py-3">Software / SaaS</th>
                  <th className="px-4 py-3">License Key</th>
                  <th className="px-4 py-3">Company</th>
                  <th className="px-4 py-3">Renewal Date</th>
                  <th className="px-4 py-3">Time Remaining</th>
                  <th className="px-4 py-3">Seat Compliance</th>
                  <th className="px-4 py-3 text-right">Subscription Cost</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {upcomingRenewals.map((lic) => (
                  <tr key={lic.id} className="hover:bg-gray-50/50 transition-colors">
                    <td className="px-4 py-3 font-bold text-gray-900">{lic.name}</td>
                    <td className="px-4 py-3 font-mono text-gray-500">{lic.licenseKey}</td>
                    <td className="px-4 py-3">
                      <span className="px-2 py-0.5 bg-gray-100 text-mainetti-900 rounded font-bold text-[10px]">
                        {lic.sisterConcern || defaultCompany}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-gray-700 font-semibold">{formatDate(lic.expiryDate)}</td>
                    <td className="px-4 py-3">
                      {lic.isExpired ? (
                        <span className="px-2 py-0.5 rounded-full text-[9px] font-black uppercase bg-red-50 text-red-700">
                          Expired
                        </span>
                      ) : lic.isCritical ? (
                        <span className="px-2 py-0.5 rounded-full text-[9px] font-black uppercase bg-amber-50 text-amber-700">
                          {lic.daysUntil} days left
                        </span>
                      ) : (
                        <span className="text-gray-600 font-medium">{lic.daysUntil} days left</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <span className="px-2 py-0.5 rounded-full text-[9px] font-black uppercase bg-emerald-50 text-emerald-700">
                        {lic.complianceStatus || "Compliant"}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right font-black text-gray-900">
                      {formatCurrency(lic.cost || 0)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </div>
  );
}
