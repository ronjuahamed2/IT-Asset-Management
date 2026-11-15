import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/firebase";
import {
  collection,
  getDocs,
  addDoc,
  updateDoc,
  doc,
  query,
  where,
  limit,
  serverTimestamp,
} from "firebase/firestore";

export const dynamic = "force-dynamic";

/**
 * GET /api/isp/webhook
 * Returns webhook integration instructions for UptimeRobot / MikroTik Netwatch / Ping scripts.
 */
export async function GET() {
  return NextResponse.json({
    endpoint: "/api/isp/webhook",
    method: "POST",
    description:
      "Automated ISP outage & recovery webhook for MikroTik Netwatch, UptimeRobot, or monitoring scripts.",
    payloadExample: {
      connectionId: "optional-firestore-doc-id",
      publicIp: "103.145.22.10",
      circuitId: "MBD-HQ-0041",
      event: "down",
      cause: "ISP Upstream Issue",
      notes: "Triggered automatically by MikroTik Netwatch ping loss",
    },
  });
}

/**
 * POST /api/isp/webhook
 * Body: { connectionId?: string, publicIp?: string, circuitId?: string, event: "down" | "up", cause?: string, notes?: string, ispTicketNo?: string }
 */
export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const event = String(body.event || "").toLowerCase().trim();
    if (event !== "down" && event !== "up") {
      return NextResponse.json(
        { error: "Invalid 'event'. Must be 'down' or 'up'." },
        { status: 400 }
      );
    }

    const expectedSecret = process.env.ISP_WEBHOOK_SECRET;
    if (expectedSecret && body.secret !== expectedSecret) {
      return NextResponse.json({ error: "Unauthorized webhook secret." }, { status: 401 });
    }

    // Locate ISP connection document by ID, publicIp, or circuitId
    let targetConn: { id: string; data: Record<string, any> } | null = null;
    const allSnap = await getDocs(query(collection(db, "isp_connections"), limit(250)));

    for (const d of allSnap.docs) {
      const data = d.data();
      if (
        (body.connectionId && d.id === body.connectionId) ||
        (body.publicIp && String(data.publicIp || "").trim() === String(body.publicIp).trim()) ||
        (body.circuitId && String(data.circuitId || "").trim() === String(body.circuitId).trim())
      ) {
        targetConn = { id: d.id, data };
        break;
      }
    }

    if (!targetConn) {
      return NextResponse.json(
        { error: "No matching ISP connection found for connectionId / publicIp / circuitId." },
        { status: 404 }
      );
    }

    const nowIso = new Date().toISOString();

    if (event === "down") {
      // Prevent duplicate Ongoing log if already marked Down
      if (targetConn.data.status === "Down" && targetConn.data.activeOutageId) {
        return NextResponse.json({
          success: true,
          message: "Connection already has an ongoing outage logged.",
          connectionId: targetConn.id,
          outageId: targetConn.data.activeOutageId,
        });
      }

      const added = await addDoc(collection(db, "isp_downtime_logs"), {
        connectionId: targetConn.id,
        providerName: targetConn.data.providerName || "",
        connectionLabel: targetConn.data.connectionLabel || "",
        sisterConcern: targetConn.data.sisterConcern || "",
        location: targetConn.data.location || "",
        startedAt: nowIso,
        restoredAt: "",
        durationMinutes: 0,
        status: "Ongoing",
        cause: body.cause || "ISP Upstream Issue",
        ispTicketNo: body.ispTicketNo || "",
        notes: body.notes || "Triggered via Automated Ping Webhook",
        loggedBy: "Automated Monitor Webhook",
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      await updateDoc(doc(db, "isp_connections", targetConn.id), {
        status: "Down",
        activeOutageId: added.id,
        updatedAt: serverTimestamp(),
      });

      return NextResponse.json({
        success: true,
        status: "Down",
        connectionId: targetConn.id,
        outageId: added.id,
      });
    } else {
      // Resolve ongoing outage(s)
      const ongoingSnap = await getDocs(
        query(
          collection(db, "isp_downtime_logs"),
          where("connectionId", "==", targetConn.id),
          where("status", "==", "Ongoing"),
          limit(5)
        )
      );

      let resolvedCount = 0;
      for (const logDoc of ongoingSnap.docs) {
        const logData = logDoc.data();
        const startMs = new Date(logData.startedAt || nowIso).getTime();
        const endMs = Date.now();
        const durationMinutes = Math.max(1, Math.round((endMs - startMs) / 60000));

        await updateDoc(doc(db, "isp_downtime_logs", logDoc.id), {
          restoredAt: nowIso,
          durationMinutes,
          status: "Resolved",
          restoredBy: "Automated Monitor Webhook",
          notes: body.notes
            ? `${logData.notes ? `${logData.notes} | ` : ""}${body.notes}`
            : logData.notes || "",
          updatedAt: serverTimestamp(),
        });
        resolvedCount++;
      }

      await updateDoc(doc(db, "isp_connections", targetConn.id), {
        status: "Active",
        activeOutageId: "",
        updatedAt: serverTimestamp(),
      });

      return NextResponse.json({
        success: true,
        status: "Active",
        connectionId: targetConn.id,
        resolvedIncidents: resolvedCount,
      });
    }
  } catch (err: any) {
    console.error("ISP Webhook Error:", err);
    return NextResponse.json({ error: err?.message || "Webhook processing failed" }, { status: 500 });
  }
}
