"use client";

import React, { createContext, useContext, useState, useEffect } from "react";
import { db } from "@/lib/firebase";
import { doc, onSnapshot, setDoc, updateDoc } from "@/lib/data-client";
import { useAuth } from "@/context/AuthContext";
import { formatPortalSubtitle } from "@/lib/utils";

export interface SisterConcernItem {
  id: string;
  name: string;
  code: string;
  location: string;
  industry?: string;
  isDefault?: boolean;
}

export interface CategoryItem {
  id: string;
  name: string;
  code?: string;
  description?: string;
}

export interface Settings {
  companyName: string;
  portalSubtitle?: string;
  divisionName?: string;
  logoDataUrl?: string;
  sidebarTheme?: "light" | "slate" | "burgundy";
  showDemoLoginHelper?: boolean;
  currency: string;
  dateFormat: string;
  timezone: string;
  emailNotifications: boolean;
  lowStockAlerts: boolean;
  maintenanceMode: boolean;
  autoBackup: boolean;
  sisterConcerns: SisterConcernItem[];
  categories: CategoryItem[];
  updatedAt?: string;
}

interface SettingsContextType {
  settings: Settings;
  loading: boolean;
  activeSisterConcern: string; // "All" or specific name
  setActiveSisterConcern: (company: string) => void;
  updateSettings: (newSettings: Partial<Settings>) => Promise<void>;
  addSisterConcern: (item: Omit<SisterConcernItem, "id">) => Promise<void>;
  updateSisterConcern: (id: string, item: Partial<SisterConcernItem>) => Promise<void>;
  deleteSisterConcern: (id: string) => Promise<void>;
  addCategory: (item: Omit<CategoryItem, "id">) => Promise<void>;
  updateCategory: (id: string, item: Partial<CategoryItem>) => Promise<void>;
  deleteCategory: (id: string) => Promise<void>;
  refreshSettings: () => Promise<void>;
  formatCurrency: (amount: number) => string;
  formatDate: (date: string | Date) => string;
}

export const DEFAULT_SISTER_CONCERNS: SisterConcernItem[] = [
  { id: "sc_1", name: "Mainetti Bangladesh Ltd.", code: "MBD", location: "Dhaka HQ", industry: "Garment Accessories", isDefault: true },
  { id: "sc_2", name: "Mainetti Packaging & Retail Solutions", code: "MPL", location: "Gazipur Unit", industry: "Packaging & Boxes" },
  { id: "sc_3", name: "Mainetti Care & Logistics", code: "MCL", location: "Chittagong Hub", industry: "Supply Chain & Logistics" },
];

export const DEFAULT_CATEGORIES: CategoryItem[] = [
  { id: "cat_1", name: "Laptop", code: "LPT", description: "Portable laptops & business notebooks" },
  { id: "cat_2", name: "Desktop", code: "DSK", description: "Workstations & desktop computers" },
  { id: "cat_3", name: "Monitor", code: "MON", description: "Displays & external monitors" },
  { id: "cat_4", name: "Mobile", code: "MOB", description: "Company cellphones & smartphones" },
  { id: "cat_5", name: "Tablet", code: "TAB", description: "iPads & Android tablets" },
  { id: "cat_6", name: "Printer", code: "PRT", description: "Office & label printers" },
  { id: "cat_7", name: "Scanner", code: "SCN", description: "Barcode & document scanners" },
  { id: "cat_8", name: "Server", code: "SRV", description: "Rack servers & storage nodes" },
  { id: "cat_9", name: "Network Equipment", code: "NET", description: "Routers, switches & access points" },
  { id: "cat_10", name: "Peripheral", code: "PER", description: "Keyboards, mice & headsets" },
  { id: "cat_11", name: "Other", code: "OTH", description: "Miscellaneous IT hardware" },
];

const defaultSettings: Settings = {
  companyName: "Mainetti IT",
  portalSubtitle: "IT Portal",
  divisionName: "Enterprise Technology & Infrastructure",
  logoDataUrl: "",
  sidebarTheme: "slate",
  showDemoLoginHelper: false,
  currency: "BDT",
  dateFormat: "MM/DD/YYYY",
  timezone: "UTC",
  emailNotifications: true,
  lowStockAlerts: true,
  maintenanceMode: false,
  autoBackup: true,
  sisterConcerns: DEFAULT_SISTER_CONCERNS,
  categories: DEFAULT_CATEGORIES,
};

const SettingsContext = createContext<SettingsContextType | undefined>(undefined);

export function SettingsProvider({ children }: { children: React.ReactNode }) {
  const [settings, setSettings] = useState<Settings>(defaultSettings);
  const [loading, setLoading] = useState(true);
  const [activeSisterConcern, setActiveSisterConcernState] = useState<string>("All");
  const { user } = useAuth();

  useEffect(() => {
    // Read saved active sister concern & cached brand name from localStorage
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem("mainetti_active_sister_concern");
      if (saved) {
        setActiveSisterConcernState(saved);
      }
      try {
        const cachedBrand = localStorage.getItem("itam_brand_cache");
        if (cachedBrand) {
          const parsed = JSON.parse(cachedBrand);
          setSettings(prev => ({
            ...prev,
            companyName: parsed.companyName || prev.companyName,
            portalSubtitle: formatPortalSubtitle(parsed.portalSubtitle || prev.portalSubtitle),
            divisionName: parsed.divisionName || prev.divisionName,
            logoDataUrl: parsed.logoDataUrl ?? prev.logoDataUrl,
            sidebarTheme: parsed.sidebarTheme || prev.sidebarTheme,
          }));
        }
      } catch {}
    }

    const settingsDoc = doc(db, "settings", "default");
    const unsubscribe = onSnapshot(settingsDoc, (snapshot) => {
      if (snapshot.exists()) {
        const data = snapshot.data() as any;
        const normalized: Settings = {
          ...defaultSettings,
          ...data,
          companyName: data.companyName && data.companyName !== "ITAM Pro" ? data.companyName : "Mainetti IT",
          portalSubtitle: formatPortalSubtitle(data.portalSubtitle || "IT Portal"),
          sisterConcerns: Array.isArray(data.sisterConcerns) && data.sisterConcerns.length > 0 
            ? data.sisterConcerns 
            : DEFAULT_SISTER_CONCERNS,
          categories: Array.isArray(data.categories) && data.categories.length > 0
            ? data.categories
            : DEFAULT_CATEGORIES,
        };
        setSettings(normalized);
        if (typeof window !== "undefined") {
          try {
            localStorage.setItem("itam_brand_cache", JSON.stringify({
              companyName: normalized.companyName,
              portalSubtitle: normalized.portalSubtitle,
              divisionName: normalized.divisionName,
              logoDataUrl: normalized.logoDataUrl || "",
              sidebarTheme: normalized.sidebarTheme || "light",
            }));
          } catch {}
        }
      } else if (user) {
        // Initialize default settings if they don't exist
        setDoc(settingsDoc, defaultSettings).catch(() => {});
      }
      setLoading(false);
    }, (error) => {
      console.warn("Firestore Warning (Settings):", error);
      setLoading(false);
    });

    return () => unsubscribe();
  }, [user]);

  useEffect(() => {
    if (typeof document !== "undefined" && settings.companyName) {
      document.title = `${settings.companyName} - Asset & Service Management Portal`;
    }
  }, [settings.companyName]);

  const setActiveSisterConcern = (company: string) => {
    setActiveSisterConcernState(company);
    if (typeof window !== "undefined") {
      localStorage.setItem("mainetti_active_sister_concern", company);
    }
  };

  const updateSettings = async (newSettings: Partial<Settings>) => {
    const normalizedPatch: Partial<Settings> = {
      ...newSettings,
      ...(newSettings.portalSubtitle !== undefined
        ? { portalSubtitle: formatPortalSubtitle(newSettings.portalSubtitle) }
        : {}),
    };
    const updated = { ...settings, ...normalizedPatch, updatedAt: new Date().toISOString() };
    setSettings(updated);
    if (typeof window !== "undefined") {
      try {
        localStorage.setItem("itam_brand_cache", JSON.stringify({
          companyName: updated.companyName,
          portalSubtitle: updated.portalSubtitle,
          divisionName: updated.divisionName,
          logoDataUrl: updated.logoDataUrl || "",
          sidebarTheme: updated.sidebarTheme || "light",
        }));
      } catch {}
    }
    try {
      await setDoc(doc(db, "settings", "default"), updated);
    } catch (e) {
      console.error("Error updating settings:", e);
      throw e;
    }
  };

  const addSisterConcern = async (item: Omit<SisterConcernItem, "id">) => {
    const newItem: SisterConcernItem = {
      ...item,
      id: `sc_${Date.now()}`,
    };
    const updatedList = [...(settings.sisterConcerns || []), newItem];
    await updateSettings({ sisterConcerns: updatedList });
  };

  const updateSisterConcern = async (id: string, updatedFields: Partial<SisterConcernItem>) => {
    const updatedList = (settings.sisterConcerns || []).map(sc => 
      sc.id === id ? { ...sc, ...updatedFields } : sc
    );
    await updateSettings({ sisterConcerns: updatedList });
  };

  const deleteSisterConcern = async (idOrName: string) => {
    const currentList = settings.sisterConcerns || [];
    const updatedList = currentList.filter(sc => sc.id !== idOrName && sc.name !== idOrName);
    
    // If the deleted sister concern was active or default, update cleanly
    let newCompanyName = settings.companyName;
    const deletedItem = currentList.find(sc => sc.id === idOrName || sc.name === idOrName);
    if (deletedItem) {
      if (settings.companyName === deletedItem.name || deletedItem.isDefault) {
        newCompanyName = updatedList[0]?.name || "Mainetti IT";
        if (updatedList[0]) {
          updatedList[0].isDefault = true;
        }
      }
      if (activeSisterConcern === deletedItem.name || activeSisterConcern === idOrName) {
        setActiveSisterConcern("All");
      }
    }

    await updateSettings({ 
      companyName: newCompanyName,
      sisterConcerns: updatedList 
    });
  };

  const addCategory = async (item: Omit<CategoryItem, "id">) => {
    const newItem: CategoryItem = {
      ...item,
      id: `cat_${Date.now()}`,
    };
    const updatedList = [...(settings.categories || []), newItem];
    await updateSettings({ categories: updatedList });
  };

  const updateCategory = async (id: string, updatedFields: Partial<CategoryItem>) => {
    const updatedList = (settings.categories || []).map(cat => 
      cat.id === id ? { ...cat, ...updatedFields } : cat
    );
    await updateSettings({ categories: updatedList });
  };

  const deleteCategory = async (idOrName: string) => {
    const currentList = settings.categories || [];
    const updatedList = currentList.filter(cat => cat.id !== idOrName && cat.name !== idOrName);
    await updateSettings({ categories: updatedList });
  };

  const fetchSettings = async () => {
    setLoading(true);
    setLoading(false);
  };

  const formatCurrency = (amount: number) => {
    if (settings.currency === "BDT") {
      return `৳${amount.toLocaleString("en-US", { minimumFractionDigits: 2 })}`;
    }
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: settings.currency || "USD",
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
        activeSisterConcern,
        setActiveSisterConcern,
        updateSettings,
        addSisterConcern,
        updateSisterConcern,
        deleteSisterConcern,
        addCategory,
        updateCategory,
        deleteCategory,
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
