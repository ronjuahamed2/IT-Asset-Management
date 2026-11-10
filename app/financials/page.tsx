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
  LogIn
} from "lucide-react";
import Card from "@/components/Card";
import { useSettings } from "@/context/SettingsContext";
import { useAuth } from "@/context/AuthContext";

import { collection, onSnapshot, query } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { handleFirestoreError, OperationType } from "@/lib/firestore-errors";

export default function Financials() {
  const { formatCurrency } = useSettings();
  const { user, signIn } = useAuth();
  const [stats, setStats] = useState({
    totalAssetValue: 0,
    totalLicenseCost: 0,
    monthlySpend: 0,
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) {
      setLoading(false);
      return;
    }

    setLoading(true);

    const unsubscribeAssets = onSnapshot(collection(db, "assets"), (snapshot) => {
      const totalAssetValue = snapshot.docs.reduce((acc, doc) => acc + (Number(doc.data().purchaseCost) || 0), 0);
      setStats(prev => ({ ...prev, totalAssetValue }));
      setLoading(false);
    }, (err) => {
      try {
        handleFirestoreError(err, OperationType.GET, "assets");
      } catch {
        // Prevent fatal crash
      }
      setLoading(false);
    });

    const unsubscribeLicenses = onSnapshot(collection(db, "licenses"), (snapshot) => {
      const totalLicenseCost = snapshot.docs.reduce((acc, doc) => acc + (Number(doc.data().cost) || 0), 0);
      setStats(prev => ({ ...prev, totalLicenseCost, monthlySpend: totalLicenseCost / 12 }));
      setLoading(false);
    }, (err) => {
      try {
        handleFirestoreError(err, OperationType.GET, "licenses");
      } catch {
        // Prevent fatal crash
      }
      setLoading(false);
    });

    return () => {
      unsubscribeAssets();
      unsubscribeLicenses();
    };
  }, [user]);

  const cards = [
    { label: "Total Asset Value", value: stats.totalAssetValue, icon: Banknote, color: "text-mainetti-800", bg: "bg-mainetti-50" },
    { label: "Total License Cost", value: stats.totalLicenseCost, icon: CreditCard, color: "text-purple-600", bg: "bg-purple-50" },
    { label: "Monthly Est. Spend", value: stats.monthlySpend, icon: TrendingUp, color: "text-green-600", bg: "bg-green-50" },
  ];

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Financials</h2>
          <p className="text-gray-500">Track asset valuation and software spending.</p>
        </div>
      </div>

      {!user && (
        <Card className="p-8 text-center bg-mainetti-50/50 border border-mainetti-200 rounded-3xl space-y-4">
          <div className="w-12 h-12 bg-mainetti-100 text-mainetti-800 rounded-2xl flex items-center justify-center mx-auto shadow-sm">
            <Lock size={24} />
          </div>
          <div className="space-y-1">
            <h3 className="text-lg font-bold text-gray-900">Sign in to view financial valuation</h3>
            <p className="text-xs text-gray-500 max-w-md mx-auto">
              Hardware asset valuation and software license expenditures are protected. Sign in with your authorized account to load live data.
            </p>
          </div>
          <button
            onClick={signIn}
            className="inline-flex items-center gap-2 px-6 py-2.5 bg-mainetti-800 hover:bg-mainetti-900 text-white rounded-xl text-xs font-bold transition-all shadow-md shadow-mainetti-950/20 cursor-pointer"
          >
            <LogIn size={16} /> Sign In With Google
          </button>
        </Card>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {cards.map((card) => (
          <Card key={card.label} className="p-6">
            <div className="flex items-center justify-between mb-4">
              <div className={`p-3 rounded-xl ${card.bg} ${card.color}`}>
                <card.icon size={24} />
              </div>
            </div>
            <p className="text-sm text-gray-500 font-medium">{card.label}</p>
            <h3 className="text-3xl font-bold text-gray-900 mt-1">
              {loading ? "..." : formatCurrency(card.value)}
            </h3>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <Card className="p-6">
          <h3 className="text-lg font-bold text-gray-900 mb-6">Spending Breakdown</h3>
          <div className="space-y-6">
            <div className="space-y-2">
              <div className="flex justify-between text-sm font-bold">
                <span className="text-gray-600">Hardware Assets</span>
                <span className="text-gray-900">{formatCurrency(stats.totalAssetValue)}</span>
              </div>
              <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                <div className="h-full bg-mainetti-800 w-[70%]"></div>
              </div>
            </div>
            <div className="space-y-2">
              <div className="flex justify-between text-sm font-bold">
                <span className="text-gray-600">Software Licenses</span>
                <span className="text-gray-900">{formatCurrency(stats.totalLicenseCost)}</span>
              </div>
              <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                <div className="h-full bg-purple-500 w-[30%]"></div>
              </div>
            </div>
          </div>
        </Card>

        <Card className="p-6">
          <h3 className="text-lg font-bold text-gray-900 mb-6">Upcoming Renewals</h3>
          <div className="space-y-4">
            {[1, 2].map((i) => (
              <div key={i} className="flex items-center gap-4 p-3 rounded-xl hover:bg-gray-50 transition-colors">
                <div className="w-10 h-10 bg-purple-100 text-purple-600 rounded-full flex items-center justify-center">
                  <Calendar size={20} />
                </div>
                <div className="flex-1">
                  <p className="text-sm font-bold text-gray-900">Adobe Creative Cloud</p>
                  <p className="text-xs text-gray-500">Renews in 15 days • {formatCurrency(600.00)}</p>
                </div>
                <button className="text-xs font-bold text-mainetti-800 hover:text-mainetti-950 transition-colors cursor-pointer">
                  Review
                </button>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}
