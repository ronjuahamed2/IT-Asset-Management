"use client";

import { useState, useEffect } from "react";
import { User, Mail, Building2, Phone, Briefcase, MapPin, Calendar, Activity, Hash, Loader2, AlertCircle } from "lucide-react";

import { collection, addDoc, updateDoc, doc, getDocs, serverTimestamp } from "@/lib/data-client";
import { db } from "@/lib/firebase";
import { handleFirestoreError, OperationType } from "@/lib/firestore-errors";
import { useAuth } from "@/context/AuthContext";
import { useSettings } from "@/context/SettingsContext";
import { DEFAULT_DEPARTMENTS } from "./DepartmentManagement";
import { DEFAULT_LOCATIONS } from "./LocationManagement";

export interface SavedEmployeeSummary {
  name: string;
  sisterConcern: string;
  status: string;
  isEdit: boolean;
}

interface EmployeeFormProps {
  onSuccess: (saved?: SavedEmployeeSummary) => void;
  onCancel: () => void;
  initialData?: any;
  employeeId?: string;
}

export default function EmployeeForm({ onSuccess, onCancel, initialData, employeeId }: EmployeeFormProps) {
  const { user } = useAuth();
  const { settings, activeSisterConcern } = useSettings();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [locations, setLocations] = useState<{ id: string; name: string }[]>([]);
  const [departments, setDepartments] = useState<{ id: string; name: string }[]>([]);
  const [statusValue, setStatusValue] = useState<string>(initialData?.status || "Active");

  const defaultCompany =
    settings.sisterConcerns?.find((sc) => sc.isDefault)?.name ||
    settings.sisterConcerns?.[0]?.name ||
    settings.companyName ||
    "Mainetti Bangladesh Ltd.";

  const [selectedConcern, setSelectedConcern] = useState<string>(
    initialData?.sisterConcern || (activeSisterConcern !== "All" ? activeSisterConcern : defaultCompany)
  );

  useEffect(() => {
    if (!employeeId && !initialData?.sisterConcern) {
      setSelectedConcern(activeSisterConcern !== "All" ? activeSisterConcern : defaultCompany);
    }
  }, [employeeId, initialData?.sisterConcern, activeSisterConcern, defaultCompany]);

  useEffect(() => {
    const fetchDropdownData = async () => {
      try {
        const [locSnap, deptSnap] = await Promise.all([
          getDocs(collection(db, "locations")),
          getDocs(collection(db, "departments"))
        ]);
        setLocations(locSnap.docs.map(doc => ({ id: doc.id, ...doc.data() } as any)));
        setDepartments(deptSnap.docs.map(doc => ({ id: doc.id, ...doc.data() } as any)));
      } catch (err) {
        try {
          handleFirestoreError(err, OperationType.GET, "locations");
        } catch {
          // Graceful fallback
        }
      }
    };

    fetchDropdownData();
  }, []);

  // Compute available choices, falling back to standard Mainetti departments & locations if collections are empty
  const availableDepartments = departments.length > 0
    ? Array.from(new Set([...departments.map(d => d.name), ...(initialData?.department ? [initialData.department] : [])]))
    : DEFAULT_DEPARTMENTS;

  const availableLocations = locations.length > 0
    ? Array.from(new Set([...locations.map(l => l.name), ...(initialData?.location ? [initialData.location] : [])]))
    : DEFAULT_LOCATIONS;

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!user) {
      setError("You are currently signed out. Please sign in to save employee records.");
      return;
    }

    setLoading(true);
    setError("");

    const formData = new FormData(e.currentTarget);
    const data = Object.fromEntries(formData.entries());

    const trimmedEmployeeId = ((data.employeeId as string) || "").trim();
    const trimmedName = ((data.name as string) || "").trim();
    const trimmedEmail = ((data.email as string) || "").trim();

    if (!trimmedEmployeeId || !trimmedName || !trimmedEmail) {
      setError("Employee ID, Full Name, and Work Email are required.");
      setLoading(false);
      return;
    }

    try {
      const resolvedConcern =
        selectedConcern ||
        (data.sisterConcern as string) ||
        initialData?.sisterConcern ||
        (activeSisterConcern !== "All" ? activeSisterConcern : defaultCompany);

      const employeeData = {
        employeeId: trimmedEmployeeId,
        name: trimmedName,
        email: trimmedEmail,
        phone: (data.phone as string)?.trim() || "",
        designation: (data.designation as string)?.trim() || "Staff Member",
        sisterConcern: resolvedConcern,
        department: (data.department as string) || availableDepartments[0] || "Information Technology (IT)",
        location: (data.location as string) || availableLocations[0] || "Mainetti Dhaka HQ",
        status: (data.status as string) || "Active",
        joiningDate: data.joiningDate ? new Date(data.joiningDate as string).toISOString() : new Date().toISOString(),
        inactiveDate: data.status === "Inactive" ? (data.inactiveDate ? new Date(data.inactiveDate as string).toISOString() : (initialData?.inactiveDate || new Date().toISOString())) : null,
        offboardingNote: data.status === "Inactive" ? ((data.offboardingNote as string)?.trim() || "") : "",
        updatedAt: serverTimestamp(),
      };

      if (employeeId) {
        await updateDoc(doc(db, "employees", employeeId), employeeData);
      } else {
        await addDoc(collection(db, "employees"), {
          ...employeeData,
          assets: [],
          createdAt: serverTimestamp(),
        });
      }

      onSuccess({
        name: employeeData.name,
        sisterConcern: employeeData.sisterConcern,
        status: employeeData.status,
        isEdit: Boolean(employeeId),
      });
    } catch (err: any) {
      try {
        handleFirestoreError(err, employeeId ? OperationType.UPDATE : OperationType.CREATE, employeeId ? `employees/${employeeId}` : "employees");
      } catch {
        // Continue
      }
      const msg = String(err?.message || "");
      if (msg.toLowerCase().includes("unique constraint") || msg.toLowerCase().includes("duplicate")) {
        setError("An employee with this Work Email already exists. Please use a unique email address.");
      } else {
        setError(msg || "Failed to save employee profile. Please check all fields.");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6 max-h-[75vh] overflow-y-auto pr-1">
      {!user && (
        <div className="p-4 bg-amber-50 text-amber-800 rounded-xl text-xs font-semibold border border-amber-200">
          You are currently signed out. Please sign in to create or update employees.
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
            <span className="text-[10px] text-gray-400 font-semibold lowercase">Select employee&apos;s company / operating unit</span>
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

        <div className="space-y-1.5">
          <label className="text-[11px] font-black text-gray-500 uppercase tracking-wider">Employee ID / Badge *</label>
          <div className="relative">
            <Hash className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" size={17} />
            <input
              required
              name="employeeId"
              defaultValue={initialData?.employeeId}
              placeholder="e.g. MBD-10492"
              className="w-full pl-10 pr-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm font-semibold text-gray-900 focus:bg-white focus:ring-2 focus:ring-mainetti-800 focus:border-mainetti-800 outline-none transition-all placeholder:text-gray-400"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="text-[11px] font-black text-gray-500 uppercase tracking-wider">Full Name *</label>
          <div className="relative">
            <User className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" size={17} />
            <input
              required
              name="name"
              defaultValue={initialData?.name}
              placeholder="e.g. Ronju Ahamed"
              className="w-full pl-10 pr-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm font-semibold text-gray-900 focus:bg-white focus:ring-2 focus:ring-mainetti-800 focus:border-mainetti-800 outline-none transition-all placeholder:text-gray-400"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="text-[11px] font-black text-gray-500 uppercase tracking-wider">Work Email *</label>
          <div className="relative">
            <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" size={17} />
            <input
              required
              name="email"
              type="email"
              defaultValue={initialData?.email}
              placeholder="e.g. employee@mainetti.com"
              className="w-full pl-10 pr-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm font-semibold text-gray-900 focus:bg-white focus:ring-2 focus:ring-mainetti-800 focus:border-mainetti-800 outline-none transition-all placeholder:text-gray-400"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="text-[11px] font-black text-gray-500 uppercase tracking-wider">Contact Phone</label>
          <div className="relative">
            <Phone className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" size={17} />
            <input
              name="phone"
              defaultValue={initialData?.phone}
              placeholder="e.g. +880 1712-345678"
              className="w-full pl-10 pr-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm font-semibold text-gray-900 focus:bg-white focus:ring-2 focus:ring-mainetti-800 focus:border-mainetti-800 outline-none transition-all placeholder:text-gray-400"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="text-[11px] font-black text-gray-500 uppercase tracking-wider">Designation / Role</label>
          <div className="relative">
            <Briefcase className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" size={17} />
            <input
              name="designation"
              defaultValue={initialData?.designation}
              placeholder="e.g. Senior IT Support Specialist"
              className="w-full pl-10 pr-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm font-semibold text-gray-900 focus:bg-white focus:ring-2 focus:ring-mainetti-800 focus:border-mainetti-800 outline-none transition-all placeholder:text-gray-400"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="text-[11px] font-black text-gray-500 uppercase tracking-wider">Department *</label>
          <div className="relative">
            <Building2 className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" size={17} />
            <select
              required
              name="department"
              defaultValue={initialData?.department || availableDepartments[0]}
              className="w-full pl-10 pr-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm font-semibold text-gray-900 focus:bg-white focus:ring-2 focus:ring-mainetti-800 focus:border-mainetti-800 outline-none transition-all appearance-none cursor-pointer"
            >
              {availableDepartments.map((dept) => (
                <option key={dept} value={dept}>{dept}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="text-[11px] font-black text-gray-500 uppercase tracking-wider">Location / Plant *</label>
          <div className="relative">
            <MapPin className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" size={17} />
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
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="text-[11px] font-black text-gray-500 uppercase tracking-wider">Employment Status *</label>
          <div className="relative">
            <Activity className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" size={17} />
            <select
              required
              name="status"
              value={statusValue}
              onChange={(e) => setStatusValue(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm font-semibold text-gray-900 focus:bg-white focus:ring-2 focus:ring-mainetti-800 focus:border-mainetti-800 outline-none transition-all appearance-none cursor-pointer"
            >
              <option value="Active">Active Employee</option>
              <option value="On Leave">On Leave</option>
              <option value="Inactive">Inactive / Resigned</option>
            </select>
          </div>
        </div>

        <div className="space-y-1.5 md:col-span-2">
          <label className="text-[11px] font-black text-gray-500 uppercase tracking-wider">Joining Date</label>
          <div className="relative">
            <Calendar className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" size={17} />
            <input
              name="joiningDate"
              type="date"
              defaultValue={initialData?.joiningDate ? new Date(initialData.joiningDate).toISOString().split('T')[0] : new Date().toISOString().split('T')[0]}
              className="w-full pl-10 pr-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm font-semibold text-gray-900 focus:bg-white focus:ring-2 focus:ring-mainetti-800 focus:border-mainetti-800 outline-none transition-all"
            />
          </div>
        </div>

        {statusValue === "Inactive" && (
          <div className="md:col-span-2 p-4 bg-rose-50/70 border border-rose-200 rounded-2xl grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-[10px] font-black text-rose-800 uppercase tracking-wider">Inactive / Leaving Date</label>
              <input
                name="inactiveDate"
                type="date"
                defaultValue={initialData?.inactiveDate ? new Date(initialData.inactiveDate).toISOString().split('T')[0] : new Date().toISOString().split('T')[0]}
                className="w-full px-3 py-2 bg-white border border-rose-200 rounded-xl text-xs font-semibold text-gray-900 focus:ring-2 focus:ring-mainetti-800 outline-none"
              />
            </div>
            <div className="space-y-1">
              <label className="text-[10px] font-black text-rose-800 uppercase tracking-wider">Exit / Offboarding Note</label>
              <input
                name="offboardingNote"
                type="text"
                defaultValue={initialData?.offboardingNote || ""}
                placeholder="e.g. Resigned — Laptop & ID returned"
                className="w-full px-3 py-2 bg-white border border-rose-200 rounded-xl text-xs font-semibold text-gray-900 focus:ring-2 focus:ring-mainetti-800 outline-none"
              />
            </div>
          </div>
        )}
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
          <span>{loading ? (employeeId ? "Updating..." : "Adding...") : (employeeId ? "Update Employee" : "Add Employee")}</span>
        </button>
      </div>
    </form>
  );
}
