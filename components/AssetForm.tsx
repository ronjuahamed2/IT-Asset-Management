"use client";

import { useState, useEffect } from "react";
import { Package, Hash, MapPin, Banknote, Calendar, Building2, Tag, Loader2, AlertCircle, Network, Wifi, Wand2 } from "lucide-react";

import { collection, addDoc, updateDoc, doc, getDocs, serverTimestamp, getDoc } from "@/lib/data-client";
import { db } from "@/lib/firebase";
import { handleFirestoreError, OperationType } from "@/lib/firestore-errors";
import { useAuth } from "@/context/AuthContext";
import { useSettings, DEFAULT_CATEGORIES } from "@/context/SettingsContext";
import { isValidAssetSerialNumber } from "@/lib/utils";

export interface SavedAssetSummary {
  name: string;
  sisterConcern: string;
  status: string;
  category: string;
  isEdit: boolean;
}

interface AssetFormProps {
  onSuccess: (saved?: SavedAssetSummary) => void;
  onCancel: () => void;
  initialData?: any;
  assetId?: string;
}

const formatMacAddress = (value: string, isDeleting = false): string => {
  const cleanHex = value.replace(/[^0-9a-fA-F]/g, "").toUpperCase().slice(0, 12);
  if (!cleanHex) return "";
  const pairs = cleanHex.match(/.{1,2}/g) || [];
  let formatted = pairs.join(":");
  if (!isDeleting && cleanHex.length < 12 && cleanHex.length % 2 === 0) {
    formatted += ":";
  }
  return formatted;
};

const getCategoryPrefix = (category: string): string => {
  const c = (category || "").toLowerCase();
  if (c.includes("laptop")) return "LPT";
  if (c.includes("desktop")) return "DSK";
  if (c.includes("monitor")) return "MON";
  if (c.includes("server")) return "SRV";
  if (c.includes("network") || c.includes("switch") || c.includes("router")) return "NET";
  if (c.includes("printer") || c.includes("scanner")) return "PRT";
  if (c.includes("mobile") || c.includes("phone") || c.includes("tablet")) return "MOB";
  if (c.includes("peripheral")) return "PRP";
  return "AST";
};

export default function AssetForm({ onSuccess, onCancel, initialData, assetId }: AssetFormProps) {
  const { user } = useAuth();
  const { settings, activeSisterConcern } = useSettings();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [locations, setLocations] = useState<{ id: string; name: string }[]>([]);
  const [loadingLocations, setLoadingLocations] = useState(true);

  const defaultCompany =
    settings.sisterConcerns?.find((sc) => sc.isDefault)?.name ||
    settings.sisterConcerns?.[0]?.name ||
    settings.companyName ||
    "Mainetti Bangladesh Ltd.";

  const [selectedConcern, setSelectedConcern] = useState<string>(
    initialData?.sisterConcern || (activeSisterConcern !== "All" ? activeSisterConcern : defaultCompany)
  );

  useEffect(() => {
    if (!assetId && !initialData?.sisterConcern) {
      setSelectedConcern(activeSisterConcern !== "All" ? activeSisterConcern : defaultCompany);
    }
  }, [assetId, initialData?.sisterConcern, activeSisterConcern, defaultCompany]);

  const [selectedCategory, setSelectedCategory] = useState<string>(initialData?.category || "Laptop");
  const [assetTag, setAssetTag] = useState<string>(initialData?.assetTag || "");
  const [generatingTag, setGeneratingTag] = useState(false);
  const [macAddress, setMacAddress] = useState<string>(
    initialData?.macAddress ? formatMacAddress(String(initialData.macAddress), true) : ""
  );

  const handleMacChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const rawValue = e.target.value;
    const isDeleting = rawValue.length < macAddress.length;
    setMacAddress(formatMacAddress(rawValue, isDeleting));
  };

  const handleAutoGenerateTag = async () => {
    setGeneratingTag(true);
    try {
      const matchedConcern = (settings.sisterConcerns || []).find((sc) => sc.name === selectedConcern);
      const companyCode = (matchedConcern?.code || "MBD").replace(/[^A-Za-z0-9]/g, "").toUpperCase().slice(0, 4) || "MBD";
      const catCode = getCategoryPrefix(selectedCategory);
      const prefix = `${companyCode}-${catCode}-`;

      const snap = await getDocs(collection(db, "assets"));
      let maxNum = 0;
      snap.docs.forEach((d) => {
        const existingTag = String((d.data() as any)?.assetTag || "").toUpperCase();
        if (existingTag.startsWith(prefix)) {
          const suffix = parseInt(existingTag.slice(prefix.length), 10);
          if (!isNaN(suffix) && suffix > maxNum) {
            maxNum = suffix;
          }
        }
      });

      const nextNum = Math.max(maxNum + 1, 1);
      setAssetTag(`${prefix}${String(nextNum).padStart(4, "0")}`);
    } catch {
      const catCode = getCategoryPrefix(selectedCategory);
      setAssetTag(`MBD-${catCode}-${String(Math.floor(100 + Math.random() * 900)).padStart(4, "0")}`);
    } finally {
      setGeneratingTag(false);
    }
  };

  useEffect(() => {
    const fetchLocations = async () => {
      try {
        const snapshot = await getDocs(collection(db, "locations"));
        const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as any));
        setLocations(data);
      } catch (err) {
        try {
          handleFirestoreError(err, OperationType.GET, "locations");
        } catch {
          // Graceful fallback
        }
      } finally {
        setLoadingLocations(false);
      }
    };
    fetchLocations();
  }, []);

  // Use only user-configured locations from the database
  const availableLocations = Array.from(
    new Set([
      ...locations.map((l) => l.name),
      ...(initialData?.location ? [initialData.location] : []),
    ])
  ).filter(Boolean);

  // Compute dynamic categories from settings
  const availableCategories = (settings.categories && settings.categories.length > 0)
    ? settings.categories.map(c => c.name)
    : DEFAULT_CATEGORIES.map(c => c.name);

  const categoryOptions = Array.from(new Set([
    ...availableCategories, 
    ...(initialData?.category ? [initialData.category] : [])
  ]));

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!user) {
      setError("You are currently signed out. Please sign in to save hardware assets.");
      return;
    }

    setLoading(true);
    setError("");

    const formData = new FormData(e.currentTarget);
    const data = Object.fromEntries(formData.entries());

    const trimmedName = ((data.name as string) || "").trim();
    const trimmedSerial = ((data.serialNumber as string) || "").trim();
    if (!trimmedName) {
      setError("Asset Name is required.");
      setLoading(false);
      return;
    }
    if (!isValidAssetSerialNumber(trimmedSerial)) {
      setError("Serial Number (S/N) is compulsory. Blank or placeholder values like 'N/A' or '-' are not allowed.");
      setLoading(false);
      return;
    }

    const trimmedMac = macAddress.replace(/:+$/, "").trim();
    if (trimmedMac && !/^([0-9A-F]{2}:){5}[0-9A-F]{2}$/.test(trimmedMac)) {
      setError("Invalid MAC Address. Please enter 12 hex characters (e.g. 74:AC:B9:11:22:33) or leave blank.");
      setLoading(false);
      return;
    }

    try {
      // Verify Serial Number uniqueness across both Firestore and MS SQL
      const existingAssetsSnap = await getDocs(collection(db, "assets"));
      const duplicateAsset = existingAssetsSnap.docs.find((d) => {
        if (assetId && d.id === assetId) return false;
        const existingSn = String((d.data() as any)?.serialNumber || "").trim().toLowerCase();
        return existingSn !== "" && existingSn === trimmedSerial.toLowerCase();
      });
      if (duplicateAsset) {
        const dupName = (duplicateAsset.data() as any)?.name || "another asset";
        setError(`Serial Number "${trimmedSerial}" is already assigned to "${dupName}". Every asset must have a unique Serial Number.`);
        setLoading(false);
        return;
      }
      const assetData = {
        name: trimmedName,
        serialNumber: trimmedSerial,
        assetTag: assetTag.trim().toUpperCase(),
        category: (data.category as string) || categoryOptions[0] || "Laptop",
        sisterConcern: selectedConcern || (data.sisterConcern as string) || initialData?.sisterConcern || (activeSisterConcern !== "All" ? activeSisterConcern : defaultCompany),
        status: (data.status as string) || "Purchased",
        location: ((data.location as string) || "").trim() || availableLocations[0] || "",
        purchaseCost: parseFloat(data.purchaseCost as string) || 0,
        purchaseDate: (data.purchaseDate as string) || new Date().toISOString().split('T')[0],
        warrantyExpiry: (data.warrantyExpiry as string) || new Date(Date.now() + 365*24*3600*1000).toISOString().split('T')[0],
        vendor: (data.vendor as string)?.trim() || "Mainetti IT Sourcing",
        depreciationLife: parseInt(data.depreciationLife as string) || 5,
        hostName: (data.hostName as string)?.trim() || "",
        ipAddress: (data.ipAddress as string)?.trim() || "",
        macAddress: trimmedMac,
        rackPort: (data.rackPort as string)?.trim() || "",
        notes: (data.notes as string)?.trim() || "",
        updatedAt: serverTimestamp(),
      };

      if (assetId) {
        const assetRef = doc(db, "assets", assetId);
        const assetSnap = await getDoc(assetRef);
        const oldData = assetSnap.data() as any;

        await updateDoc(assetRef, assetData);

        // Log history if status changed
        if (oldData && oldData.status !== (assetData as any).status) {
          try {
            await addDoc(collection(db, "asset_history"), {
              assetId,
              asset: {
                name: (assetData as any).name,
                serialNumber: (assetData as any).serialNumber
              },
              action: `Status changed: ${oldData.status} -> ${(assetData as any).status}`,
              timestamp: serverTimestamp()
            });
          } catch {
            // Non-blocking
          }
        }
      } else {
        const docRef = await addDoc(collection(db, "assets"), {
          ...assetData,
          createdAt: serverTimestamp(),
        });

        // Log initial history
        try {
          await addDoc(collection(db, "asset_history"), {
            assetId: docRef.id,
            asset: {
              name: (assetData as any).name,
              serialNumber: (assetData as any).serialNumber
            },
            action: "Asset Created",
            timestamp: serverTimestamp()
          });
        } catch {
          // Non-blocking
        }
      }

      onSuccess({
        name: assetData.name,
        sisterConcern: assetData.sisterConcern,
        status: assetData.status,
        category: assetData.category,
        isEdit: Boolean(assetId),
      });
    } catch (err: any) {
      try {
        handleFirestoreError(err, assetId ? OperationType.UPDATE : OperationType.CREATE, assetId ? `assets/${assetId}` : "assets");
      } catch {
        // Continue
      }
      const msg = String(err?.message || "");
      if (msg.toLowerCase().includes("unique constraint") || msg.toLowerCase().includes("duplicate")) {
        setError("An asset with this Serial Number already exists. Please use a unique S/N.");
      } else {
        setError(msg || "Failed to save asset. Please check required fields and network connection.");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6 max-h-[75vh] overflow-y-auto pr-1">
      {!user && (
        <div className="p-4 bg-amber-50 text-amber-800 rounded-xl text-xs font-semibold border border-amber-200">
          You are currently signed out. Please sign in to create or update assets.
        </div>
      )}
      {error && (
        <div className="p-4 bg-red-50 text-red-700 rounded-xl text-xs font-bold border border-red-200 flex items-center gap-2">
          <AlertCircle size={16} className="text-red-600 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="space-y-1.5 md:col-span-2">
          <label className="text-[11px] font-black text-gray-500 uppercase tracking-wider flex items-center justify-between">
            <span className="flex items-center gap-1.5">
              <Building2 size={13} className="text-mainetti-800" />
              Sister Concern / Company *
            </span>
            <span className="text-[10px] text-gray-400 font-semibold lowercase">Select which unit owns this hardware</span>
          </label>
          <div className="relative">
            <Building2 className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" size={17} />
            <select
              required
              name="sisterConcern"
              value={selectedConcern}
              onChange={(e) => setSelectedConcern(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm font-semibold text-gray-900 focus:bg-white focus:ring-2 focus:ring-mainetti-800 focus:border-mainetti-800 outline-none transition-all appearance-none cursor-pointer"
            >
              {(settings.sisterConcerns && settings.sisterConcerns.length > 0
                ? settings.sisterConcerns
                : [{ id: "def", name: settings.companyName || "Mainetti IT", code: "DEF", location: "HQ" }]
              ).map((sc) => (
                <option key={sc.id} value={sc.name}>
                  {sc.name} ({sc.code}) - {sc.location}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="space-y-1.5 md:col-span-2">
          <label className="text-[11px] font-black text-gray-500 uppercase tracking-wider">Asset Name *</label>
          <div className="relative">
            <Package className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" size={17} />
            <input
              required
              name="name"
              defaultValue={initialData?.name}
              placeholder="e.g. Dell Latitude 5420 / MacBook Pro 16"
              className="w-full pl-10 pr-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm font-semibold text-gray-900 focus:bg-white focus:ring-2 focus:ring-mainetti-800 focus:border-mainetti-800 outline-none transition-all placeholder:text-gray-400"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="text-[11px] font-black text-gray-500 uppercase tracking-wider flex items-center justify-between">
            <span>Serial Number (S/N) *</span>
            <span className="text-[10px] font-bold text-red-600 normal-case">Compulsory &amp; Unique</span>
          </label>
          <div className="relative">
            <Hash className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" size={17} />
            <input
              required
              name="serialNumber"
              defaultValue={initialData?.serialNumber}
              placeholder="e.g. 5CD2418KLP (Required)"
              className="w-full pl-10 pr-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm font-mono font-semibold text-gray-900 focus:bg-white focus:ring-2 focus:ring-mainetti-800 focus:border-mainetti-800 outline-none transition-all placeholder:text-gray-400"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="text-[11px] font-black text-gray-500 uppercase tracking-wider flex items-center justify-between">
            <span>Corporate Asset Tag</span>
            <button
              type="button"
              onClick={handleAutoGenerateTag}
              disabled={generatingTag}
              className="inline-flex items-center gap-1 text-[10px] font-bold text-mainetti-800 hover:underline cursor-pointer disabled:opacity-50"
            >
              {generatingTag ? <Loader2 size={11} className="animate-spin" /> : <Wand2 size={11} />}
              <span>Auto-Generate</span>
            </button>
          </label>
          <div className="relative">
            <Tag className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" size={17} />
            <input
              name="assetTag"
              value={assetTag}
              onChange={(e) => setAssetTag(e.target.value.toUpperCase())}
              placeholder="e.g. MBD-LPT-0001"
              className="w-full pl-10 pr-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm font-mono font-bold uppercase text-gray-900 focus:bg-white focus:ring-2 focus:ring-mainetti-800 focus:border-mainetti-800 outline-none transition-all placeholder:text-gray-400"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="text-[11px] font-black text-gray-500 uppercase tracking-wider">Category *</label>
          <div className="relative">
            <Tag className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" size={17} />
            <select
              required
              name="category"
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm font-semibold text-gray-900 focus:bg-white focus:ring-2 focus:ring-mainetti-800 focus:border-mainetti-800 outline-none transition-all appearance-none cursor-pointer"
            >
              {categoryOptions.map(cat => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="text-[11px] font-black text-gray-500 uppercase tracking-wider">Status *</label>
          <div className="relative">
            <Building2 className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" size={17} />
            <select
              required
              name="status"
              defaultValue={initialData?.status || "Purchased"}
              className="w-full pl-10 pr-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm font-semibold text-gray-900 focus:bg-white focus:ring-2 focus:ring-mainetti-800 focus:border-mainetti-800 outline-none transition-all appearance-none cursor-pointer"
            >
              <option value="Purchased">Purchased / In Stock</option>
              <option value="Deployed">Deployed / Assigned</option>
              <option value="In Repair">In Repair / Maintenance</option>
              <option value="Damaged / Store">Damaged / Kept in Store</option>
              <option value="Archived">Archived / Retired</option>
            </select>
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="text-[11px] font-black text-gray-500 uppercase tracking-wider">Location *</label>
          <div className="relative">
            <MapPin className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" size={17} />
            {availableLocations.length > 0 ? (
              <select
                required
                name="location"
                defaultValue={initialData?.location || availableLocations[0]}
                className="w-full pl-10 pr-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm font-semibold text-gray-900 focus:bg-white focus:ring-2 focus:ring-mainetti-800 focus:border-mainetti-800 outline-none transition-all appearance-none cursor-pointer"
              >
                {availableLocations.map((loc) => (
                  <option key={loc} value={loc}>{loc}</option>
                ))}
              </select>
            ) : (
              <input
                required
                name="location"
                defaultValue={initialData?.location || ""}
                placeholder={loadingLocations ? "Loading locations..." : "Enter location name"}
                className="w-full pl-10 pr-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm font-semibold text-gray-900 focus:bg-white focus:ring-2 focus:ring-mainetti-800 focus:border-mainetti-800 outline-none transition-all placeholder:text-gray-400"
              />
            )}
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="text-[11px] font-black text-gray-500 uppercase tracking-wider">Purchase Cost</label>
          <div className="relative">
            <Banknote className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" size={17} />
            <input
              name="purchaseCost"
              type="number"
              step="0.01"
              defaultValue={initialData?.purchaseCost ?? 0}
              placeholder="0.00"
              className="w-full pl-10 pr-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm font-semibold text-gray-900 focus:bg-white focus:ring-2 focus:ring-mainetti-800 focus:border-mainetti-800 outline-none transition-all placeholder:text-gray-400"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="text-[11px] font-black text-gray-500 uppercase tracking-wider">Purchase Date</label>
          <div className="relative">
            <Calendar className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" size={17} />
            <input
              name="purchaseDate"
              type="date"
              defaultValue={initialData?.purchaseDate ? new Date(initialData.purchaseDate).toISOString().split('T')[0] : new Date().toISOString().split('T')[0]}
              className="w-full pl-10 pr-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm font-semibold text-gray-900 focus:bg-white focus:ring-2 focus:ring-mainetti-800 focus:border-mainetti-800 outline-none transition-all"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="text-[11px] font-black text-gray-500 uppercase tracking-wider">Warranty Expiry</label>
          <div className="relative">
            <Calendar className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" size={17} />
            <input
              name="warrantyExpiry"
              type="date"
              defaultValue={initialData?.warrantyExpiry ? new Date(initialData.warrantyExpiry).toISOString().split('T')[0] : ""}
              className="w-full pl-10 pr-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm font-semibold text-gray-900 focus:bg-white focus:ring-2 focus:ring-mainetti-800 focus:border-mainetti-800 outline-none transition-all"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="text-[11px] font-black text-gray-500 uppercase tracking-wider">Vendor / Supplier</label>
          <div className="relative">
            <Building2 className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" size={17} />
            <input
              name="vendor"
              defaultValue={initialData?.vendor || "Mainetti IT Approved"}
              placeholder="e.g. Dell Technologies / Star Tech"
              className="w-full pl-10 pr-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm font-semibold text-gray-900 focus:bg-white focus:ring-2 focus:ring-mainetti-800 focus:border-mainetti-800 outline-none transition-all placeholder:text-gray-400"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="text-[11px] font-black text-gray-500 uppercase tracking-wider">Depreciation Life (Years)</label>
          <div className="relative">
            <Calendar className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" size={17} />
            <input
              name="depreciationLife"
              type="number"
              defaultValue={initialData?.depreciationLife || "5"}
              className="w-full pl-10 pr-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm font-semibold text-gray-900 focus:bg-white focus:ring-2 focus:ring-mainetti-800 focus:border-mainetti-800 outline-none transition-all"
            />
          </div>
        </div>

        {/* Network & Infrastructure Technical Specs (Cisco Switch, UniFi AP, Server, Firewall) */}
        <div className={`md:col-span-2 p-4 rounded-2xl border space-y-3 transition-colors ${
          selectedCategory === "Network Equipment" || selectedCategory === "Server"
            ? "bg-sky-50/70 border-sky-200"
            : "bg-gray-50/70 border-gray-200"
        }`}>
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-black uppercase tracking-wider text-sky-900 flex items-center gap-1.5">
              <Network size={14} className="text-sky-700" />
              Network &amp; Infrastructure Specs (Host Name / IP / MAC / Switch Port)
            </span>
            <span className="text-[10px] text-gray-500 font-bold">Optional for peripherals</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[10px] font-black text-gray-500 uppercase mb-1">Host Name / Computer Name</label>
              <input
                name="hostName"
                defaultValue={initialData?.hostName || ""}
                placeholder="e.g. MNT-BD-LTP042"
                className="w-full px-3 py-2 bg-white border border-gray-200 rounded-xl text-xs font-mono font-bold text-gray-900 outline-none focus:ring-2 focus:ring-mainetti-800"
              />
            </div>
            <div>
              <label className="block text-[10px] font-black text-gray-500 uppercase mb-1">IP Address / Mgmt IP</label>
              <input
                name="ipAddress"
                defaultValue={initialData?.ipAddress || ""}
                placeholder="e.g. 192.168.10.2"
                className="w-full px-3 py-2 bg-white border border-gray-200 rounded-xl text-xs font-mono font-bold text-gray-900 outline-none focus:ring-2 focus:ring-mainetti-800"
              />
            </div>
            <div>
              <label className="block text-[10px] font-black text-gray-500 uppercase mb-1">MAC Address</label>
              <input
                name="macAddress"
                type="text"
                inputMode="text"
                autoComplete="off"
                spellCheck={false}
                maxLength={17}
                value={macAddress}
                onChange={handleMacChange}
                placeholder="AA:BB:CC:DD:EE:FF"
                className="w-full px-3 py-2 bg-white border border-gray-200 rounded-xl text-xs font-mono font-bold uppercase tracking-wider text-gray-900 outline-none focus:ring-2 focus:ring-mainetti-800"
              />
              <p className="text-[10px] text-gray-400 font-medium mt-1">
                Hex only (0-9, A-F) — auto-formats XX:XX:XX:XX:XX:XX
              </p>
            </div>
            <div>
              <label className="block text-[10px] font-black text-gray-500 uppercase mb-1">Rack / Floor / Uplink Port</label>
              <div className="relative">
                <Wifi size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400" />
                <input
                  name="rackPort"
                  defaultValue={initialData?.rackPort || ""}
                  placeholder="e.g. Server Rack 1 • Port Gi0/24"
                  className="w-full pl-8 pr-3 py-2 bg-white border border-gray-200 rounded-xl text-xs font-bold text-gray-900 outline-none focus:ring-2 focus:ring-mainetti-800"
                />
              </div>
            </div>
          </div>
        </div>

        <div className="space-y-1.5 md:col-span-2">
          <label className="text-[11px] font-black text-gray-500 uppercase tracking-wider">Store / Condition / Fault Notes (Optional)</label>
          <textarea
            name="notes"
            rows={2}
            defaultValue={initialData?.notes || ""}
            placeholder="e.g. Stored in Dead-Stock Shelf B2 after 5 years use (Motherboard faulty)"
            className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs sm:text-sm font-medium text-gray-900 focus:bg-white focus:ring-2 focus:ring-mainetti-800 focus:border-mainetti-800 outline-none transition-all placeholder:text-gray-400"
          />
        </div>
      </div>

      <div className="flex items-center gap-3 pt-3 border-t border-gray-100">
        <button
          type="button"
          onClick={onCancel}
          className="flex-1 px-5 py-3 bg-gray-100 text-gray-700 rounded-xl font-bold hover:bg-gray-200 transition-all text-sm cursor-pointer"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={loading}
          className="flex-1 px-5 py-3 bg-mainetti-800 text-white rounded-xl font-bold hover:bg-mainetti-900 transition-all shadow-md shadow-mainetti-950/20 disabled:opacity-50 text-sm flex items-center justify-center gap-2 cursor-pointer"
        >
          {loading && <Loader2 size={16} className="animate-spin" />}
          <span>{loading ? (assetId ? "Updating..." : "Adding...") : (assetId ? "Update Asset" : "Add Asset")}</span>
        </button>
      </div>
    </form>
  );
}
