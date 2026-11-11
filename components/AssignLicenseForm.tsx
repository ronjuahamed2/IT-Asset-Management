"use client";

import { useState, useEffect } from "react";
import { 
  Users, 
  UserPlus, 
  UserMinus, 
  Search, 
  CheckCircle, 
  AlertCircle, 
  Loader2, 
  FileText, 
  Building2, 
  Mail, 
  Calendar,
  Layers,
  X,
  Filter
} from "lucide-react";
import { 
  collection, 
  getDocs, 
  updateDoc, 
  doc, 
  serverTimestamp, 
  getDoc,
  onSnapshot 
} from "firebase/firestore";
import { db } from "@/lib/firebase";
import { handleFirestoreError, OperationType } from "@/lib/firestore-errors";
import { useAuth } from "@/context/AuthContext";
import { useSettings } from "@/context/SettingsContext";

export interface AssignedUserRecord {
  employeeId: string;
  name: string;
  email?: string;
  department?: string;
  assignedAt: string;
}

interface AssignLicenseFormProps {
  licenseId: string;
  onSuccess: () => void;
  onCancel: () => void;
}

interface EmployeeOption {
  id: string;
  employeeId?: string;
  name: string;
  email: string;
  department: string;
  designation?: string;
  sisterConcern?: string;
}

export default function AssignLicenseForm({ licenseId, onSuccess, onCancel }: AssignLicenseFormProps) {
  const { user } = useAuth();
  const { settings } = useSettings();
  const [license, setLicense] = useState<any>(null);
  const [employees, setEmployees] = useState<EmployeeOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  const [activeSubTab, setActiveSubTab] = useState<"assign" | "view">("assign");
  const [selectedEmployeeId, setSelectedEmployeeId] = useState<string>("");
  const [searchEmployeeQuery, setSearchEmployeeQuery] = useState("");
  const [filterByCompanyOnly, setFilterByCompanyOnly] = useState(true);

  const defaultCompany = settings.sisterConcerns?.[0]?.name || settings.companyName || "Mainetti Bangladesh Ltd.";

  useEffect(() => {
    if (!licenseId) return;

    // Listen to real-time license data
    const licenseRef = doc(db, "licenses", licenseId);
    const unsubscribeLicense = onSnapshot(licenseRef, (snap) => {
      if (snap.exists()) {
        const data = snap.data();
        setLicense({ id: snap.id, ...data });
      }
      setLoading(false);
    }, (err) => {
      handleFirestoreError(err, OperationType.GET, `licenses/${licenseId}`);
      setLoading(false);
    });

    // Fetch all employees for assignment
    const fetchEmployees = async () => {
      try {
        const snap = await getDocs(collection(db, "employees"));
        const emps = snap.docs.map(d => ({ id: d.id, ...d.data() } as EmployeeOption));
        setEmployees(emps);
      } catch (err) {
        console.error("Error fetching employees:", err);
      }
    };
    fetchEmployees();

    return () => unsubscribeLicense();
  }, [licenseId]);

  const assignedUsers: AssignedUserRecord[] = Array.isArray(license?.assignedUsers) 
    ? license.assignedUsers 
    : [];

  const maxInstallations = Number(license?.maxInstallations) || 1;
  const currentInstallations = assignedUsers.length > 0 
    ? assignedUsers.length 
    : (Number(license?.installations) || 0);

  const availableSeats = Math.max(0, maxInstallations - currentInstallations);
  const isSeatExhausted = currentInstallations >= maxInstallations;

  const licenseCompany = license?.sisterConcern || defaultCompany;
  const isEnterpriseShared = licenseCompany === "Enterprise Shared";

  // Filter employees who are NOT yet assigned
  const assignedEmployeeIds = new Set(assignedUsers.map(u => u.employeeId));
  const unassignedEmployees = employees.filter(e => !assignedEmployeeIds.has(e.id));

  const filteredCandidates = unassignedEmployees.filter(e => {
    const empCompany = e.sisterConcern || defaultCompany;
    if (filterByCompanyOnly && !isEnterpriseShared && empCompany !== licenseCompany) {
      return false;
    }

    const q = searchEmployeeQuery.toLowerCase();
    if (!q) return true;
    return (
      e.name?.toLowerCase().includes(q) ||
      e.email?.toLowerCase().includes(q) ||
      e.department?.toLowerCase().includes(q) ||
      e.employeeId?.toLowerCase().includes(q) ||
      empCompany.toLowerCase().includes(q)
    );
  });

  const handleAssignUser = async () => {
    if (!user) {
      setError("You must be logged in to assign software licenses.");
      return;
    }
    if (!selectedEmployeeId) {
      setError("Please select an employee to assign this license.");
      return;
    }
    if (isSeatExhausted) {
      setError("Cannot assign license: Maximum seat limit has been reached.");
      return;
    }

    const targetEmp = employees.find(e => e.id === selectedEmployeeId);
    if (!targetEmp) {
      setError("Selected employee could not be found.");
      return;
    }

    setSubmitting(true);
    setError("");
    setSuccessMsg("");

    try {
      const newRecord: AssignedUserRecord = {
        employeeId: targetEmp.id,
        name: targetEmp.name,
        email: targetEmp.email,
        department: targetEmp.department,
        assignedAt: new Date().toISOString(),
      };

      const updatedAssigned = [...assignedUsers, newRecord];
      const newInstallations = updatedAssigned.length;
      const newStatus = newInstallations > maxInstallations ? "Non-Compliant" : "Compliant";

      const licenseRef = doc(db, "licenses", licenseId);
      await updateDoc(licenseRef, {
        assignedUsers: updatedAssigned,
        installations: newInstallations,
        complianceStatus: newStatus,
        updatedAt: serverTimestamp(),
      });

      // Update employee doc with assigned license
      try {
        const empRef = doc(db, "employees", targetEmp.id);
        const empSnap = await getDoc(empRef);
        if (empSnap.exists()) {
          const empData = empSnap.data();
          const existingLicenses = Array.isArray(empData.licenses) ? empData.licenses : [];
          const updatedLicenses = [
            ...existingLicenses.filter((l: any) => l.licenseId !== licenseId),
            {
              licenseId,
              name: license?.name,
              licenseKey: license?.licenseKey,
              sisterConcern: licenseCompany,
              assignedAt: newRecord.assignedAt
            }
          ];
          await updateDoc(empRef, {
            licenses: updatedLicenses,
            updatedAt: serverTimestamp(),
          });
        }
      } catch (e) {
        console.warn("Notice updating employee license list:", e);
      }

      setSelectedEmployeeId("");
      setSuccessMsg(`Successfully allocated license seat to ${targetEmp.name} (${targetEmp.sisterConcern || defaultCompany}).`);
    } catch (err: any) {
      handleFirestoreError(err, OperationType.UPDATE, `licenses/${licenseId}`);
      setError(err?.message || "Failed to assign software license seat.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleRevokeUser = async (empId: string, empName: string) => {
    if (!user) {
      setError("You must be logged in to revoke software license seats.");
      return;
    }

    setSubmitting(true);
    setError("");
    setSuccessMsg("");

    try {
      const updatedAssigned = assignedUsers.filter(u => u.employeeId !== empId);
      const newInstallations = updatedAssigned.length;
      const newStatus = newInstallations > maxInstallations ? "Non-Compliant" : "Compliant";

      const licenseRef = doc(db, "licenses", licenseId);
      await updateDoc(licenseRef, {
        assignedUsers: updatedAssigned,
        installations: newInstallations,
        complianceStatus: newStatus,
        updatedAt: serverTimestamp(),
      });

      // Remove from employee doc if present
      try {
        const empRef = doc(db, "employees", empId);
        const empSnap = await getDoc(empRef);
        if (empSnap.exists()) {
          const empData = empSnap.data();
          const existingLicenses = Array.isArray(empData.licenses) ? empData.licenses : [];
          const filteredLicenses = existingLicenses.filter((l: any) => l.licenseId !== licenseId);
          await updateDoc(empRef, {
            licenses: filteredLicenses,
            updatedAt: serverTimestamp(),
          });
        }
      } catch (e) {
        console.warn("Notice updating employee license list on revoke:", e);
      }

      setSuccessMsg(`Revoked license assignment for ${empName}.`);
    } catch (err: any) {
      setError(err?.message || "Failed to revoke user assignment.");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="py-12 flex flex-col items-center justify-center gap-2 text-gray-400">
        <Loader2 size={24} className="animate-spin text-mainetti-800" />
        <span className="text-xs font-semibold">Loading license details...</span>
      </div>
    );
  }

  return (
    <div className="space-y-5 max-h-[75vh] overflow-y-auto pr-1">
      {/* License Summary Banner */}
      <div className="p-4 bg-gray-50 border border-gray-100 rounded-2xl space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-purple-100 text-purple-700 flex items-center justify-center font-bold">
              <FileText size={18} />
            </div>
            <div>
              <h3 className="text-sm font-black text-gray-900 leading-tight">{license?.name}</h3>
              <p className="text-[10px] font-mono text-gray-400 uppercase tracking-widest">{license?.licenseKey}</p>
            </div>
          </div>

          <div className="text-right flex flex-col items-end gap-1">
            <span className="px-2 py-0.5 bg-mainetti-50 text-mainetti-900 text-[10px] font-bold rounded-lg border border-mainetti-100 inline-flex items-center gap-1">
              <Building2 size={11} className="text-mainetti-800" />
              <span>{licenseCompany}</span>
            </span>
            <span className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-md border ${
              isSeatExhausted 
                ? "bg-red-50 text-red-700 border-red-200" 
                : "bg-emerald-50 text-emerald-700 border-emerald-200"
            }`}>
              {isSeatExhausted ? "All Seats Assigned" : `${availableSeats} Seats Left`}
            </span>
          </div>
        </div>

        {/* Seat Usage Bar */}
        <div className="space-y-1">
          <div className="flex items-center justify-between text-[11px] font-bold text-gray-500">
            <span>Allocated Users: {currentInstallations} of {maxInstallations} maximum seats</span>
            <span>{Math.round((currentInstallations / maxInstallations) * 100)}%</span>
          </div>
          <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
            <div 
              className={`h-full transition-all duration-300 rounded-full ${
                currentInstallations > maxInstallations ? "bg-red-600" : "bg-mainetti-800"
              }`}
              style={{ width: `${Math.min(100, (currentInstallations / maxInstallations) * 100)}%` }}
            />
          </div>
        </div>
      </div>

      {/* Messages */}
      {error && (
        <div className="p-3.5 bg-red-50 border border-red-200 text-red-700 text-xs font-bold rounded-xl flex items-center gap-2">
          <AlertCircle size={15} className="shrink-0" />
          <span>{error}</span>
        </div>
      )}
      {successMsg && (
        <div className="p-3.5 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold rounded-xl flex items-center gap-2">
          <CheckCircle size={15} className="shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {/* Navigation Sub-Tabs */}
      <div className="flex items-center gap-1.5 p-1 bg-gray-100 rounded-xl">
        <button
          type="button"
          onClick={() => setActiveSubTab("assign")}
          className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
            activeSubTab === "assign" 
              ? "bg-white text-gray-900 shadow-xs" 
              : "text-gray-500 hover:text-gray-800"
          }`}
        >
          <UserPlus size={14} />
          <span>Assign New User</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveSubTab("view")}
          className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
            activeSubTab === "view" 
              ? "bg-white text-gray-900 shadow-xs" 
              : "text-gray-500 hover:text-gray-800"
          }`}
        >
          <Users size={14} />
          <span>Active Users ({assignedUsers.length})</span>
        </button>
      </div>

      {/* Tab 1: Assign New User */}
      {activeSubTab === "assign" && (
        <div className="space-y-4">
          <div className="space-y-2">
            {!isEnterpriseShared && (
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-black uppercase text-gray-400 tracking-wider">
                  Select Employee Candidates
                </span>
                <button
                  type="button"
                  onClick={() => setFilterByCompanyOnly(!filterByCompanyOnly)}
                  className="text-[11px] font-bold text-mainetti-800 hover:text-mainetti-950 flex items-center gap-1 cursor-pointer"
                >
                  <Filter size={12} />
                  <span>
                    {filterByCompanyOnly 
                      ? `Showing only "${licenseCompany}" staff`
                      : "Showing staff from ALL companies"}
                  </span>
                </button>
              </div>
            )}

            <div className="relative">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
              <input
                type="text"
                placeholder="Search employee by name, ID, or department..."
                value={searchEmployeeQuery}
                onChange={(e) => setSearchEmployeeQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs font-semibold focus:bg-white focus:ring-2 focus:ring-mainetti-800 focus:border-mainetti-800 outline-none transition-all"
              />
            </div>
          </div>

          <div className="max-h-[260px] overflow-y-auto space-y-2 pr-1">
            {filteredCandidates.length === 0 ? (
              <div className="py-8 text-center text-xs text-gray-400 font-medium space-y-1">
                <p>
                  {unassignedEmployees.length === 0 
                    ? "All employees have already been assigned to this software license."
                    : "No unassigned employees matching your search."}
                </p>
                {filterByCompanyOnly && !isEnterpriseShared && (
                  <button
                    type="button"
                    onClick={() => setFilterByCompanyOnly(false)}
                    className="text-mainetti-800 font-bold underline"
                  >
                    Click to show staff from other sister concerns
                  </button>
                )}
              </div>
            ) : (
              filteredCandidates.map((emp) => {
                const isSelected = selectedEmployeeId === emp.id;
                const empCompany = emp.sisterConcern || defaultCompany;
                return (
                  <button
                    key={emp.id}
                    type="button"
                    onClick={() => setSelectedEmployeeId(emp.id)}
                    className={`w-full flex items-center justify-between p-3 rounded-xl border text-left transition-all cursor-pointer ${
                      isSelected 
                        ? "bg-mainetti-50 border-mainetti-800 shadow-xs ring-1 ring-mainetti-800" 
                        : "bg-white border-gray-100 hover:border-gray-200 hover:bg-gray-50"
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div className={`w-8 h-8 rounded-lg flex items-center justify-center font-bold text-xs shrink-0 ${
                        isSelected ? "bg-mainetti-800 text-white" : "bg-gray-100 text-gray-600"
                      }`}>
                        {emp.name.charAt(0)}
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <p className="text-xs font-bold text-gray-900">{emp.name}</p>
                          <span className="text-[10px] text-gray-400 font-mono">({emp.employeeId || "Staff"})</span>
                        </div>
                        <div className="flex items-center gap-2 text-[10px] text-gray-400 font-medium">
                          <span>{emp.department}</span>
                          <span>•</span>
                          <span className="text-mainetti-900 font-bold">{empCompany}</span>
                        </div>
                      </div>
                    </div>

                    {isSelected && (
                      <CheckCircle className="text-mainetti-800 shrink-0" size={17} />
                    )}
                  </button>
                );
              })
            )}
          </div>

          <div className="pt-2 flex items-center justify-end gap-2 border-t border-gray-100">
            <button
              type="button"
              onClick={onCancel}
              className="px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 text-xs font-bold rounded-xl transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleAssignUser}
              disabled={submitting || !selectedEmployeeId || isSeatExhausted}
              className="px-5 py-2 bg-mainetti-800 hover:bg-mainetti-900 text-white text-xs font-bold rounded-xl transition-all shadow-sm shadow-mainetti-950/20 disabled:opacity-50 flex items-center gap-1.5 cursor-pointer"
            >
              {submitting && <Loader2 size={13} className="animate-spin" />}
              <span>{submitting ? "Assigning..." : "Assign Seat to User"}</span>
            </button>
          </div>
        </div>
      )}

      {/* Tab 2: View Active Users & Revoke */}
      {activeSubTab === "view" && (
        <div className="space-y-3">
          {assignedUsers.length === 0 ? (
            <div className="py-12 text-center text-gray-400 text-xs">
              No employees are currently allocated to this software license.
            </div>
          ) : (
            <div className="max-h-[300px] overflow-y-auto space-y-2 pr-1">
              {assignedUsers.map((userRecord) => (
                <div 
                  key={userRecord.employeeId}
                  className="flex items-center justify-between p-3 bg-white border border-gray-100 rounded-xl hover:border-gray-200 transition-all"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-mainetti-50 text-mainetti-800 flex items-center justify-center font-bold text-xs">
                      {userRecord.name.charAt(0)}
                    </div>
                    <div>
                      <p className="text-xs font-bold text-gray-900">{userRecord.name}</p>
                      <div className="flex items-center gap-2 text-[10px] text-gray-400">
                        {userRecord.email && <span>{userRecord.email}</span>}
                        {userRecord.department && (
                          <>
                            <span>•</span>
                            <span>{userRecord.department}</span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleRevokeUser(userRecord.employeeId, userRecord.name)}
                    disabled={submitting}
                    className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all cursor-pointer"
                    title={`Revoke seat from ${userRecord.name}`}
                  >
                    <UserMinus size={16} />
                  </button>
                </div>
              ))}
            </div>
          )}

          <div className="pt-2 text-right border-t border-gray-100">
            <button
              type="button"
              onClick={onCancel}
              className="px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 text-xs font-bold rounded-xl transition-colors cursor-pointer"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
