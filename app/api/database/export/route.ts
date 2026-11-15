import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/firebase";
import { collection, getDocs } from "firebase/firestore";

export const dynamic = "force-dynamic";

const collectionsToExport = [
  "sister_concerns",
  "categories",
  "departments",
  "locations",
  "vendors",
  "users",
  "employees",
  "assets",
  "software_licenses",
  "licenses",
  "maintenance",
  "support_logs",
  "tickets",
  "asset_history",
  "asset_audits",
  "handover_slips",
  "email_accounts",
  "accessories",
  "accessory_logs",
  "isp_connections",
  "isp_downtime_logs",
  "settings"
];

export async function GET(req: NextRequest) {
  try {
    const backup: Record<string, any[]> = {};

    for (const colName of collectionsToExport) {
      try {
        const snap = await getDocs(collection(db, colName));
        backup[colName] = snap.docs.map(doc => {
          const data = doc.data();
          // Convert Firestore timestamps to standard ISO strings
          const serializedData: Record<string, any> = { id: doc.id };
          for (const [key, value] of Object.entries(data)) {
            if (value && typeof value === "object" && typeof (value as any).toDate === "function") {
              serializedData[key] = (value as any).toDate().toISOString();
            } else {
              serializedData[key] = value;
            }
          }
          return serializedData;
        });
      } catch (colErr) {
        console.warn(`Export warning for ${colName}:`, colErr);
        backup[colName] = [];
      }
    }

    const jsonString = JSON.stringify({
      version: "1.0",
      exportedAt: new Date().toISOString(),
      system: "Mainetti IT Asset Management System",
      data: backup
    }, null, 2);

    return new NextResponse(jsonString, {
      status: 200,
      headers: {
        "Content-Type": "application/json",
        "Content-Disposition": `attachment; filename="mainetti_backup_${new Date().toISOString().split('T')[0]}.json"`
      }
    });
  } catch (err: any) {
    console.error("Backup export error:", err);
    return NextResponse.json({ error: err?.message || "Failed to export database backup" }, { status: 500 });
  }
}
