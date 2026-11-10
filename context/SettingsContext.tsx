"use client";

import React, { createContext, useContext, useState, useEffect } from "react";
import { db } from "@/lib/firebase";
import { doc, onSnapshot, setDoc } from "firebase/firestore";
import { useAuth } from "@/context/AuthContext";

interface Settings {
  companyName: string;
  currency: string;
  dateFormat: string;
  timezone: string;
  emailNotifications: boolean;
  lowStockAlerts: boolean;
  maintenanceMode: boolean;
  autoBackup: boolean;
}

interface SettingsContextType {
  settings: Settings;
  loading: boolean;
  refreshSettings: () => Promise<void>;
  formatCurrency: (amount: number) => string;
  formatDate: (date: string | Date) => string;
}

const defaultSettings: Settings = {
  companyName: "Mainetti IT",
  currency: "BDT",
  dateFormat: "MM/DD/YYYY",
  timezone: "UTC",
  emailNotifications: true,
  lowStockAlerts: true,
  maintenanceMode: false,
  autoBackup: true,
};

const SettingsContext = createContext<SettingsContextType | undefined>(undefined);

export function SettingsProvider({ children }: { children: React.ReactNode }) {
  const [settings, setSettings] = useState<Settings>(defaultSettings);
  const [loading, setLoading] = useState(true);
  const { user } = useAuth();

  useEffect(() => {
    const settingsDoc = doc(db, "settings", "default");
    const unsubscribe = onSnapshot(settingsDoc, (snapshot) => {
      if (snapshot.exists()) {
        const data = snapshot.data() as Settings;
        if (data.companyName === "ITAM Pro" || !data.companyName) {
          data.companyName = "Mainetti IT";
        }
        setSettings(data);
      } else if (user) {
        // Initialize default settings if they don't exist and user is logged in
        setDoc(settingsDoc, defaultSettings).catch(() => {});
      }
      setLoading(false);
    }, (error) => {
      console.warn("Firestore Warning (Settings):", error);
      setLoading(false);
    });

    return () => unsubscribe();
  }, [user]);

  const fetchSettings = async () => {
    // With onSnapshot, we don't strictly need a fetch function, 
    // but we keep it for compatibility or manual refresh if needed.
    setLoading(true);
    // The onSnapshot will handle the update
    setLoading(false);
  };

  const formatCurrency = (amount: number) => {
    if (settings.currency === "BDT") {
      return `৳${amount.toLocaleString("en-US", { minimumFractionDigits: 2 })}`;
    }
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: settings.currency,
      minimumFractionDigits: 2,
    }).format(amount);
  };

  const formatDate = (date: string | Date) => {
    const d = new Date(date);
    if (isNaN(d.getTime())) return "Invalid Date";

    const day = String(d.getDate()).padStart(2, "0");
    const month = String(d.getMonth() + 1).padStart(2, "0");
    const year = d.getFullYear();

    switch (settings.dateFormat) {
      case "DD/MM/YYYY":
        return `${day}/${month}/${year}`;
      case "YYYY-MM-DD":
        return `${year}-${month}-${day}`;
      case "MM/DD/YYYY":
      default:
        return `${month}/${day}/${year}`;
    }
  };

  return (
    <SettingsContext.Provider 
      value={{ 
        settings, 
        loading, 
        refreshSettings: fetchSettings,
        formatCurrency,
        formatDate
      }}
    >
      {children}
    </SettingsContext.Provider>
  );
}

export function useSettings() {
  const context = useContext(SettingsContext);
  if (context === undefined) {
    throw new Error("useSettings must be used within a SettingsProvider");
  }
  return context;
}
