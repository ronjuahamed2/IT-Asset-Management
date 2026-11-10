"use client";

import { useState, useEffect } from "react";
import { User, Building2, Mail, CheckCircle } from "lucide-react";

import { collection, getDocs, updateDoc, doc, serverTimestamp, arrayUnion, arrayRemove, addDoc, getDoc } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { handleFirestoreError, OperationType } from "@/lib/firestore-errors";

import { useAuth } from "@/context/AuthContext";

interface Employee {
  id: string;
  name: string;
  email: string;
  department: string;
}

interface AssignAssetFormProps {
  assetId: string;
  onSuccess: () => void;
  onCancel: () => void;
}

export default function AssignAssetForm({ assetId, onSuccess, onCancel }: AssignAssetFormProps) {
  const { user } = useAuth();
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [selectedEmployeeId, setSelectedEmployeeId] = useState<string>("");

  useEffect(() => {
    if (!user) {
      setLoading(false);
      return;
    }
    const fetchEmployees = async () => {
      try {
        const snapshot = await getDocs(collection(db, "employees"));
        const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as any));
        setEmployees(data);
      } catch (err) {
        handleFirestoreError(err, OperationType.GET, "employees");
      } finally {
        setLoading(false);
      }
    };
    fetchEmployees();
  }, [user]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      setError("You must be signed in to perform this action.");
      return;
    }
    if (!selectedEmployeeId) return;
    
    setSubmitting(true);
    setError("");

    try {
      const assetRef = doc(db, "assets", assetId);
      const employeeRef = doc(db, "employees", selectedEmployeeId);
      
      const assetSnap = await getDoc(assetRef);
      const employeeSnap = await getDoc(employeeRef);
      
      if (!assetSnap.exists() || !employeeSnap.exists()) {
        throw new Error("Asset or Employee not found");
      }

      const assetData = assetSnap.data();
      const employeeData = employeeSnap.data();

      // Update asset
      await updateDoc(assetRef, {
        employeeId: selectedEmployeeId,
        status: "Deployed",
        updatedAt: serverTimestamp()
      });

      // Update employee's assets array
      await updateDoc(employeeRef, {
        assets: arrayUnion(assetId),
        updatedAt: serverTimestamp()
      });

      // Log history
      await addDoc(collection(db, "asset_history"), {
        assetId,
        asset: {
          name: assetData.name,
          serialNumber: assetData.serialNumber
        },
        employeeId: selectedEmployeeId,
        employee: {
          name: employeeData.name
        },
        action: "Check-out",
        timestamp: serverTimestamp()
      });

      onSuccess();
    } catch (err: any) {
      handleFirestoreError(err, OperationType.WRITE, `assets/${assetId}/assign`);
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleUnassign = async () => {
    setSubmitting(true);
    setError("");

    try {
      const assetRef = doc(db, "assets", assetId);
      const assetSnap = await getDoc(assetRef);
      
      if (!assetSnap.exists()) {
        throw new Error("Asset not found");
      }

      const assetData = assetSnap.data();
      const currentEmployeeId = assetData.employeeId;

      if (currentEmployeeId) {
        const employeeRef = doc(db, "employees", currentEmployeeId);
        const employeeSnap = await getDoc(employeeRef);
        
        if (employeeSnap.exists()) {
          const employeeData = employeeSnap.data();
          
          // Log history
          await addDoc(collection(db, "asset_history"), {
            assetId,
            asset: {
              name: assetData.name,
              serialNumber: assetData.serialNumber
            },
            employeeId: currentEmployeeId,
            employee: {
              name: employeeData.name
            },
            action: "Check-in",
            timestamp: serverTimestamp()
          });

          // Update employee's assets array
          await updateDoc(employeeRef, {
            assets: arrayRemove(assetId),
            updatedAt: serverTimestamp()
          });
        }
      }
      
      await updateDoc(assetRef, {
        employeeId: null,
        status: "Purchased",
        updatedAt: serverTimestamp()
      });

      onSuccess();
    } catch (err: any) {
      handleFirestoreError(err, OperationType.WRITE, `assets/${assetId}/unassign`);
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {!user && (
        <div className="p-4 bg-amber-50 text-amber-800 rounded-xl text-xs font-semibold border border-amber-200">
          You are currently signed out. Please sign in to assign or check out equipment.
        </div>
      )}
      {error && (
        <div className="p-4 bg-red-50 text-red-600 rounded-xl text-sm font-medium border border-red-100">
          {error}
        </div>
      )}

      {loading ? (
        <div className="text-center py-8 text-gray-500">Loading employees...</div>
      ) : (
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-3 max-h-[300px] overflow-y-auto p-1">
            {employees.map((employee) => (
              <button
                key={employee.id}
                onClick={() => setSelectedEmployeeId(employee.id)}
                className={`flex items-center gap-4 p-4 rounded-2xl border transition-all text-left ${
                  selectedEmployeeId === employee.id
                    ? "border-mainetti-600 bg-mainetti-50 shadow-sm"
                    : "border-gray-100 hover:border-gray-200 hover:bg-gray-50"
                }`}
              >
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center font-bold ${
                  selectedEmployeeId === employee.id ? "bg-mainetti-800 text-white" : "bg-gray-100 text-gray-500"
                }`}>
                  {employee.name.charAt(0)}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-bold text-gray-900 truncate">{employee.name}</p>
                  <p className="text-xs text-gray-500 truncate">{employee.department}</p>
                </div>
                {selectedEmployeeId === employee.id && (
                  <CheckCircle className="text-mainetti-800" size={20} />
                )}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-4 pt-4 border-t border-gray-100">
            <button
              onClick={handleUnassign}
              disabled={submitting || !user}
              className="px-6 py-3 bg-gray-100 text-gray-600 rounded-xl font-bold hover:bg-gray-200 transition-all disabled:opacity-50 cursor-pointer"
            >
              Unassign
            </button>
            <button
              onClick={handleSubmit}
              disabled={submitting || !selectedEmployeeId || !user}
              className="flex-1 px-6 py-3 bg-mainetti-800 text-white rounded-xl font-bold hover:bg-mainetti-900 transition-all shadow-lg shadow-mainetti-950/20 disabled:opacity-50 cursor-pointer"
            >
              {submitting ? "Assigning..." : "Confirm Assignment"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
