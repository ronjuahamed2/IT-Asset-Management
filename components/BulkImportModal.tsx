"use client";

import { useState, useRef } from "react";
import { 
  Upload, 
  FileSpreadsheet, 
  CheckCircle2, 
  AlertTriangle, 
  X, 
  Loader2, 
  Download, 
  Package, 
  Users, 
  ArrowRight,
  RefreshCw,
  Building2
} from "lucide-react";
import Papa from "papaparse";
import { collection, writeBatch, doc, serverTimestamp } from "@/lib/data-client";
import { db } from "@/lib/firebase";
import { useAuth } from "@/context/AuthContext";
import { useSettings } from "@/context/SettingsContext";
import { cn } from "@/lib/utils";

interface BulkImportModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultType?: "assets" | "employees";
  onSuccess?: () => void;
}

export default function BulkImportModal({
  isOpen,
  onClose,
  defaultType = "assets",
  onSuccess
}: BulkImportModalProps) {
  const { user } = useAuth();
  const { settings, activeSisterConcern } = useSettings();
  const [importType, setImportType] = useState<"assets" | "employees">(defaultType);
  const [parsedData, setParsedData] = useState<any[]>([]);
  const [headers, setHeaders] = useState<string[]>([]);
  const [columnMap, setColumnMap] = useState<Record<string, string>>({});
  const [isProcessing, setIsProcessing] = useState(false);
  const [importResults, setImportResults] = useState<{ success: number; failed: number } | null>(null);
  const [pasteText, setPasteText] = useState("");
  const [inputMode, setInputMode] = useState<"file" | "paste">("file");
  const [step, setStep] = useState<"upload" | "map" | "preview" | "done">("upload");
  const [errorMessage, setErrorMessage] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  const defaultCompany = settings.sisterConcerns?.[0]?.name || settings.companyName || "Mainetti Bangladesh Ltd.";

  if (!isOpen) return null;

  // Expected fields for mapping
  const assetFields = [
    { key: "name", label: "Asset Name / Model *", required: true },
    { key: "serialNumber", label: "Serial Number (S/N) *", required: true },
    { key: "category", label: "Category (Laptop, Desktop, etc.)", required: false },
    { key: "sisterConcern", label: "Sister Concern / Company", required: false },
    { key: "location", label: "Location / Branch", required: false },
    { key: "status", label: "Status (Deployed, Purchased, etc.)", required: false },
    { key: "purchaseCost", label: "Purchase Cost (BDT)", required: false },
    { key: "purchaseDate", label: "Purchase Date (YYYY-MM-DD)", required: false },
    { key: "warrantyExpiry", label: "Warranty Expiry (YYYY-MM-DD)", required: false },
    { key: "vendor", label: "Vendor / Supplier", required: false },
    { key: "hostName", label: "Host Name / Computer Name", required: false },
    { key: "ipAddress", label: "IP Address", required: false },
    { key: "macAddress", label: "MAC Address", required: false },
    { key: "rackPort", label: "Rack / Uplink Port", required: false },
    { key: "notes", label: "Notes / Fault Details", required: false },
    { key: "assignedEmployee", label: "Assigned Staff Name", required: false }
  ];

  const employeeFields = [
    { key: "name", label: "Full Name *", required: true },
    { key: "email", label: "Email Address *", required: true },
    { key: "employeeId", label: "Employee ID (e.g. MBD-1024)", required: false },
    { key: "department", label: "Department *", required: true },
    { key: "designation", label: "Designation / Role", required: false },
    { key: "sisterConcern", label: "Sister Concern / Company", required: false },
    { key: "location", label: "Office Location", required: false },
    { key: "phone", label: "Phone Number", required: false },
    { key: "status", label: "Status (Active, On Leave)", required: false }
  ];

  const activeFields = importType === "assets" ? assetFields : employeeFields;

  // Auto-map headers
  const autoMapHeaders = (detectedHeaders: string[], type: "assets" | "employees") => {
    const mapping: Record<string, string> = {};
    const targetFields = type === "assets" ? assetFields : employeeFields;

    detectedHeaders.forEach(header => {
      const cleanHeader = header.toLowerCase().replace(/[^a-z0-9]/g, "");
      targetFields.forEach(field => {
        const cleanField = field.key.toLowerCase();
        if (cleanHeader.includes(cleanField) || cleanField.includes(cleanHeader)) {
          if (!mapping[field.key]) {
            mapping[field.key] = header;
          }
        }
        // Aliases
        if (cleanHeader.includes("serial") || cleanHeader.includes("sn")) mapping["serialNumber"] = header;
        if (cleanHeader.includes("model") || cleanHeader.includes("asset")) mapping["name"] = header;
        if (cleanHeader.includes("company") || cleanHeader.includes("sister")) mapping["sisterConcern"] = header;
        if (cleanHeader.includes("cost") || cleanHeader.includes("price")) mapping["purchaseCost"] = header;
        if (cleanHeader.includes("empid") || cleanHeader.includes("staffid")) mapping["employeeId"] = header;
        if (cleanHeader === "hostname" || cleanHeader === "host" || cleanHeader.includes("computername") || cleanHeader.includes("pcname")) mapping["hostName"] = header;
        if (cleanHeader === "ip" || cleanHeader.includes("ipaddress")) mapping["ipAddress"] = header;
        if (cleanHeader === "mac" || cleanHeader.includes("macaddress")) mapping["macAddress"] = header;
        if (cleanHeader.includes("rack") || cleanHeader.includes("port")) mapping["rackPort"] = header;
      });
    });

    setColumnMap(mapping);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      complete: (results) => {
        if (results.meta.fields && results.meta.fields.length > 0) {
          setHeaders(results.meta.fields);
          setParsedData(results.data);
          autoMapHeaders(results.meta.fields, importType);
          setStep("map");
          setErrorMessage("");
        }
      },
      error: (error: any) => {
        setErrorMessage("Error parsing CSV file: " + (error?.message || "Invalid file format"));
      }
    });
  };

  const handlePasteData = () => {
    if (!pasteText.trim()) return;
    Papa.parse(pasteText, {
      header: true,
      skipEmptyLines: true,
      complete: (results) => {
        if (results.meta.fields && results.meta.fields.length > 0) {
          setHeaders(results.meta.fields);
          setParsedData(results.data);
          autoMapHeaders(results.meta.fields, importType);
          setStep("map");
          setErrorMessage("");
        }
      },
      error: (error: any) => {
        setErrorMessage("Error parsing pasted data: " + (error?.message || "Invalid format"));
      }
    });
  };

  const downloadSampleTemplate = () => {
    let csvContent = "";
    if (importType === "assets") {
      csvContent = "Asset Name,Serial Number,Category,Sister Concern,Location,Status,Host Name,IP Address,MAC Address,Rack Port,Purchase Cost,Purchase Date,Warranty Expiry,Vendor,Notes\n" +
        "ThinkPad T14s,PF3X9021,Laptop,MAINETTI PACKAGING BANGLADESH PVT LTD,Dhaka HQ,Purchased,MNT-BD-LTP042,,74:AC:B9:11:22:33,,125000,2024-01-15,2027-01-15,Lenovo BD,\n" +
        "Cisco Catalyst 2960X,FOC2112X0A,Network Equipment,MAINETTI PACKAGING BANGLADESH PVT LTD,Server Room,Deployed,MNT-CORE-SW01,192.168.10.2,00:1B:44:11:3A:B7,Rack 1 • Gi0/24,185000,2024-02-10,2027-02-10,Cisco Partner,Core Distribution Switch";
    } else {
      csvContent = "Full Name,Email,Employee ID,Department,Designation,Sister Concern,Location,Phone,Status\n" +
        "Md. Karim Ahmed,karim@mainetti.com,MBD-1045,IT Systems,System Admin,MAINETTI PACKAGING BANGLADESH PVT LTD,Dhaka HQ,+8801700000000,Active\n" +
        "Nusrat Jahan,nusrat@mainetti.com,MBD-1046,Human Resources,HR Executive,MAINETTI PACKAGING BANGLADESH PVT LTD,Dhaka HQ,+8801800000000,Active";
    }

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", `Mainetti_${importType}_import_template.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Perform Firestore Batch insertion
  const handleExecuteImport = async () => {
    if (!user) return;
    setIsProcessing(true);

    try {
      const collectionName = importType === "assets" ? "assets" : "employees";
      const targetCompany = activeSisterConcern !== "All" ? activeSisterConcern : defaultCompany;

      // Firestore batches allow up to 500 operations per batch
      const chunkSize = 400;
      let totalSuccess = 0;
      let totalFailed = 0;

      for (let i = 0; i < parsedData.length; i += chunkSize) {
        const batch = writeBatch(db);
        const chunk = parsedData.slice(i, i + chunkSize);

        chunk.forEach((row) => {
          const docRef = doc(collection(db, collectionName));
          
          if (importType === "assets") {
            const assetName = row[columnMap["name"] || ""] || "Unnamed Asset";
            const serialNumber = row[columnMap["serialNumber"] || ""] || `GEN-${Date.now().toString(36).toUpperCase()}`;
            const category = row[columnMap["category"] || ""] || "Laptop";
            const cost = Number(row[columnMap["purchaseCost"] || ""]) || 0;
            const sisterConcern = row[columnMap["sisterConcern"] || ""] || targetCompany;
            const location = row[columnMap["location"] || ""] || "Dhaka Head Office";
            const status = row[columnMap["status"] || ""] || "Purchased";

            batch.set(docRef, {
              name: String(assetName).trim(),
              serialNumber: String(serialNumber).trim(),
              category: String(category).trim(),
              sisterConcern: String(sisterConcern).trim(),
              location: String(location).trim(),
              status: String(status).trim(),
              purchaseCost: cost,
              purchaseDate: row[columnMap["purchaseDate"] || ""] || new Date().toISOString().split("T")[0],
              warrantyExpiry: row[columnMap["warrantyExpiry"] || ""] || "",
              vendor: row[columnMap["vendor"] || ""] || "Local Supplier",
              hostName: String(row[columnMap["hostName"] || ""] || "").trim(),
              ipAddress: String(row[columnMap["ipAddress"] || ""] || "").trim(),
              macAddress: String(row[columnMap["macAddress"] || ""] || "").replace(/[^0-9a-fA-F]/g, "").toUpperCase().slice(0, 12).match(/.{1,2}/g)?.join(":") || "",
              rackPort: String(row[columnMap["rackPort"] || ""] || "").trim(),
              notes: String(row[columnMap["notes"] || ""] || "").trim(),
              employeeId: null,
              employee: null,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
              importedBy: user.email || "Admin"
            });
            totalSuccess++;
          } else {
            // Employee import
            const name = row[columnMap["name"] || ""] || "Unnamed Staff";
            const email = row[columnMap["email"] || ""] || `${Date.now()}@mainetti.com`;
            const employeeId = row[columnMap["employeeId"] || ""] || `EMP-${Date.now().toString(36).toUpperCase()}`;
            const department = row[columnMap["department"] || ""] || "Operations";
            const designation = row[columnMap["designation"] || ""] || "Staff";
            const sisterConcern = row[columnMap["sisterConcern"] || ""] || targetCompany;
            const location = row[columnMap["location"] || ""] || "Dhaka Office";
            const status = row[columnMap["status"] || ""] || "Active";

            batch.set(docRef, {
              name: String(name).trim(),
              email: String(email).trim().toLowerCase(),
              employeeId: String(employeeId).trim(),
              department: String(department).trim(),
              designation: String(designation).trim(),
              sisterConcern: String(sisterConcern).trim(),
              location: String(location).trim(),
              phone: row[columnMap["phone"] || ""] || "",
              status: String(status).trim(),
              assets: [],
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
              importedBy: user.email || "Admin"
            });
            totalSuccess++;
          }
        });

        await batch.commit();
      }

      setImportResults({ success: totalSuccess, failed: totalFailed });
      setStep("done");
      if (onSuccess) onSuccess();
    } catch (err: any) {
      setErrorMessage(err?.message || "Failed to commit batch import.");
    } finally {
      setIsProcessing(false);
    }
  };

  const resetWizard = () => {
    setParsedData([]);
    setHeaders([]);
    setColumnMap({});
    setPasteText("");
    setStep("upload");
    setImportResults(null);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs animate-in fade-in">
      <div className="bg-white rounded-3xl max-w-3xl w-full p-6 sm:p-7 shadow-2xl border border-gray-100 space-y-6 max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-gray-100">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-mainetti-50 text-mainetti-800 flex items-center justify-center font-bold">
              <FileSpreadsheet size={22} />
            </div>
            <div>
              <h3 className="text-lg font-black text-gray-900 tracking-tight">
                Bulk Import Wizard
              </h3>
              <p className="text-xs text-gray-500 font-medium">
                Batch upload equipment or employee records from Excel or CSV
              </p>
            </div>
          </div>
          <button 
            onClick={onClose}
            className="p-2 text-gray-400 hover:text-gray-700 rounded-xl hover:bg-gray-100 transition-colors cursor-pointer"
          >
            <X size={20} />
          </button>
        </div>

        {/* Step 1: Upload / Paste */}
        {step === "upload" && (
          <div className="space-y-6">
            {/* Target Select: Assets vs Employees */}
            <div className="flex p-1 bg-gray-100 rounded-2xl">
              <button
                type="button"
                onClick={() => setImportType("assets")}
                className={cn(
                  "flex-1 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 cursor-pointer",
                  importType === "assets" 
                    ? "bg-white text-mainetti-800 shadow-sm" 
                    : "text-gray-600 hover:text-gray-900"
                )}
              >
                <Package size={16} />
                <span>Import Hardware Assets</span>
              </button>
              <button
                type="button"
                onClick={() => setImportType("employees")}
                className={cn(
                  "flex-1 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 cursor-pointer",
                  importType === "employees" 
                    ? "bg-white text-mainetti-800 shadow-sm" 
                    : "text-gray-600 hover:text-gray-900"
                )}
              >
                <Users size={16} />
                <span>Import Employees / Staff</span>
              </button>
            </div>

            {/* Input Mode Selector: File or Direct Paste */}
            <div className="flex items-center justify-between text-xs font-bold">
              <span className="text-gray-600">Choose Input Method:</span>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setInputMode("file")}
                  className={cn(
                    "px-3 py-1 rounded-lg transition-colors cursor-pointer",
                    inputMode === "file" ? "bg-mainetti-800 text-white" : "bg-gray-100 text-gray-700"
                  )}
                >
                  Upload CSV File
                </button>
                <button
                  type="button"
                  onClick={() => setInputMode("paste")}
                  className={cn(
                    "px-3 py-1 rounded-lg transition-colors cursor-pointer",
                    inputMode === "paste" ? "bg-mainetti-800 text-white" : "bg-gray-100 text-gray-700"
                  )}
                >
                  Paste from Excel / Sheets
                </button>
              </div>
            </div>

            {/* File Upload Zone */}
            {inputMode === "file" ? (
              <div 
                onClick={() => fileInputRef.current?.click()}
                className="border-2 border-dashed border-gray-200 hover:border-mainetti-400 bg-gray-50/70 hover:bg-mainetti-50/30 rounded-3xl p-8 text-center cursor-pointer transition-all space-y-3"
              >
                <input 
                  ref={fileInputRef}
                  type="file" 
                  accept=".csv" 
                  onChange={handleFileUpload} 
                  className="hidden" 
                />
                <div className="w-14 h-14 rounded-2xl bg-white border border-gray-200 flex items-center justify-center text-mainetti-800 mx-auto shadow-sm">
                  <Upload size={24} />
                </div>
                <div>
                  <p className="text-sm font-bold text-gray-900">Click to upload your CSV spreadsheet</p>
                  <p className="text-xs text-gray-500 mt-0.5">Compatible with Excel, Google Sheets, or any CSV export</p>
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                <label className="text-xs font-bold text-gray-700">
                  Copy rows from Excel or Google Sheets and paste below:
                </label>
                <textarea
                  rows={6}
                  value={pasteText}
                  onChange={(e) => setPasteText(e.target.value)}
                  placeholder={`Asset Name\tSerial Number\tCategory\tCost\nDell XPS 15\tDL-88231\tLaptop\t145000`}
                  className="w-full p-3 font-mono text-xs bg-gray-50 border border-gray-200 rounded-2xl outline-none focus:ring-2 focus:ring-mainetti-800"
                />
                <button
                  type="button"
                  onClick={handlePasteData}
                  disabled={!pasteText.trim()}
                  className="w-full py-2.5 bg-mainetti-800 text-white rounded-xl text-xs font-bold hover:bg-mainetti-900 transition-all disabled:opacity-50 cursor-pointer"
                >
                  Parse Pasted Data
                </button>
              </div>
            )}

            {/* Template Download Help */}
            <div className="flex items-center justify-between p-3.5 bg-mainetti-50/60 rounded-2xl border border-mainetti-100 text-xs">
              <span className="text-mainetti-950 font-bold">
                Need a pre-formatted Excel template?
              </span>
              <button
                type="button"
                onClick={downloadSampleTemplate}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-white border border-mainetti-200 text-mainetti-800 hover:bg-mainetti-100 rounded-xl font-bold transition-all shadow-2xs cursor-pointer"
              >
                <Download size={13} />
                <span>Download Sample CSV</span>
              </button>
            </div>
          </div>
        )}

        {/* Step 2: Column Mapping */}
        {step === "map" && (
          <div className="space-y-5">
            <div className="flex items-center justify-between">
              <div>
                <h4 className="text-sm font-black text-gray-900">Map Spreadsheet Columns</h4>
                <p className="text-xs text-gray-500">
                  Found {parsedData.length} rows. Match each system field to your spreadsheet columns.
                </p>
              </div>
              <button
                onClick={resetWizard}
                className="text-xs font-bold text-gray-500 hover:text-gray-800 underline cursor-pointer"
              >
                Upload different file
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 max-h-[360px] overflow-y-auto p-1">
              {activeFields.map((field) => (
                <div key={field.key} className="p-3 bg-gray-50 rounded-2xl border border-gray-100 space-y-1.5">
                  <label className="text-xs font-bold text-gray-800 flex items-center justify-between">
                    <span>{field.label}</span>
                    {field.required && (
                      <span className="text-[10px] text-red-600 font-bold">Required</span>
                    )}
                  </label>
                  <select
                    value={columnMap[field.key] || ""}
                    onChange={(e) => setColumnMap({ ...columnMap, [field.key]: e.target.value })}
                    className="w-full bg-white border border-gray-200 rounded-xl px-2.5 py-1.5 text-xs font-medium outline-none focus:ring-2 focus:ring-mainetti-800"
                  >
                    <option value="">-- Do not map --</option>
                    {headers.map(h => (
                      <option key={h} value={h}>{h}</option>
                    ))}
                  </select>
                </div>
              ))}
            </div>

            <div className="flex items-center justify-end gap-3 pt-4 border-t border-gray-100">
              <button
                type="button"
                onClick={() => setStep("upload")}
                className="px-4 py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl text-xs font-bold transition-colors cursor-pointer"
              >
                Back
              </button>
              <button
                type="button"
                onClick={() => setStep("preview")}
                disabled={!columnMap["name"]}
                className="px-6 py-2.5 bg-mainetti-800 hover:bg-mainetti-900 text-white rounded-xl text-xs font-bold transition-all shadow-md shadow-mainetti-950/20 disabled:opacity-50 flex items-center gap-2 cursor-pointer"
              >
                <span>Preview {parsedData.length} Rows</span>
                <ArrowRight size={15} />
              </button>
            </div>
          </div>
        )}

        {/* Step 3: Preview */}
        {step === "preview" && (
          <div className="space-y-5">
            <div className="flex items-center justify-between">
              <div>
                <h4 className="text-sm font-black text-gray-900">Review Data Before Importing</h4>
                <p className="text-xs text-gray-500">
                  Ready to add {parsedData.length} records into {importType === "assets" ? "Assets Inventory" : "Employees"}.
                </p>
              </div>
              <span className="text-xs font-bold bg-mainetti-50 text-mainetti-800 px-3 py-1 rounded-xl border border-mainetti-200">
                {parsedData.length} Items
              </span>
            </div>

            <div className="border border-gray-200 rounded-2xl overflow-hidden max-h-[300px] overflow-y-auto text-xs">
              <table className="w-full text-left">
                <thead className="bg-gray-50 border-b border-gray-200 sticky top-0">
                  <tr>
                    <th className="p-2.5 font-bold text-gray-600">#</th>
                    <th className="p-2.5 font-bold text-gray-600">Name / Model</th>
                    <th className="p-2.5 font-bold text-gray-600">
                      {importType === "assets" ? "Serial Number" : "Email"}
                    </th>
                    <th className="p-2.5 font-bold text-gray-600">
                      {importType === "assets" ? "Category" : "Department"}
                    </th>
                    <th className="p-2.5 font-bold text-gray-600">Company</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {parsedData.slice(0, 10).map((row, idx) => (
                    <tr key={idx} className="hover:bg-gray-50">
                      <td className="p-2.5 text-gray-400 font-mono">{idx + 1}</td>
                      <td className="p-2.5 font-bold text-gray-900">
                        {row[columnMap["name"] || ""] || "—"}
                      </td>
                      <td className="p-2.5 font-mono text-gray-700">
                        {importType === "assets" 
                          ? (row[columnMap["serialNumber"] || ""] || "Auto")
                          : (row[columnMap["email"] || ""] || "—")}
                      </td>
                      <td className="p-2.5 text-gray-700">
                        {importType === "assets" 
                          ? (row[columnMap["category"] || ""] || "Laptop")
                          : (row[columnMap["department"] || ""] || "Operations")}
                      </td>
                      <td className="p-2.5 text-mainetti-900 font-medium">
                        {row[columnMap["sisterConcern"] || ""] || defaultCompany}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {parsedData.length > 10 && (
                <div className="p-2 text-center text-gray-400 bg-gray-50 border-t border-gray-100 font-bold text-[11px]">
                  + {parsedData.length - 10} more rows will be imported
                </div>
              )}
            </div>

            <div className="flex items-center justify-end gap-3 pt-3 border-t border-gray-100">
              <button
                type="button"
                onClick={() => setStep("map")}
                disabled={isProcessing}
                className="px-4 py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl text-xs font-bold transition-colors cursor-pointer"
              >
                Back to Mapping
              </button>
              <button
                type="button"
                onClick={handleExecuteImport}
                disabled={isProcessing}
                className="px-6 py-2.5 bg-mainetti-800 hover:bg-mainetti-900 text-white rounded-xl text-xs font-bold transition-all shadow-md shadow-mainetti-950/20 disabled:opacity-50 flex items-center gap-2 cursor-pointer"
              >
                {isProcessing ? (
                  <>
                    <Loader2 size={15} className="animate-spin" />
                    <span>Importing {parsedData.length} Records...</span>
                  </>
                ) : (
                  <>
                    <CheckCircle2 size={15} />
                    <span>Start Bulk Import ({parsedData.length})</span>
                  </>
                )}
              </button>
            </div>
          </div>
        )}

        {/* Step 4: Done */}
        {step === "done" && (
          <div className="py-8 text-center space-y-4">
            <div className="w-16 h-16 bg-emerald-50 text-emerald-600 rounded-3xl flex items-center justify-center mx-auto shadow-sm">
              <CheckCircle2 size={32} />
            </div>
            <div>
              <h4 className="text-xl font-black text-gray-900">Bulk Import Succeeded!</h4>
              <p className="text-xs text-gray-600 font-medium mt-1">
                Successfully imported <strong>{importResults?.success || 0}</strong> {importType} into the system.
              </p>
            </div>
            <div className="pt-4 flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={resetWizard}
                className="px-5 py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl text-xs font-bold transition-colors cursor-pointer"
              >
                Import More
              </button>
              <button
                type="button"
                onClick={onClose}
                className="px-6 py-2.5 bg-mainetti-800 hover:bg-mainetti-900 text-white rounded-xl text-xs font-bold transition-all shadow-md cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
