// app/api/process-receipt/route.js
import { NextResponse } from "next/server";
import { processReceiptAction } from "@/app/actions/processReceipt";
import { ConvexHttpClient } from "convex/browser";
import { api } from "@/convex/_generated/api";

const convex = new ConvexHttpClient(process.env.NEXT_PUBLIC_CONVEX_URL);

export async function POST(req) {
  try {
    const { storageId, userId, receiptId } = await req.json();

    if (!storageId || !userId || !receiptId) {
      return NextResponse.json({ error: "Missing storageId, userId or receiptId" }, { status: 400 });
    }

    console.log(`[${receiptId}] Fetching from /storage/${storageId}`);

    // Build full storage file URL
    const fileUrl = `${process.env.NEXT_PUBLIC_APP_URL}/api/storage/${storageId}`;

    // Run Gemini extraction
    const { data } = await processReceiptAction(fileUrl, receiptId);

    console.log(`[${receiptId}] Updating Convex receipt...`);

    // Update the receipt with extracted data
    await convex.mutation(api.receipts.updateReceipt, {
      receiptId,
      ...data,
      processingStatus: "completed",
    });

    console.log(`[${receiptId}] Completed processing`);

    return NextResponse.json({ success: true, data });
  } catch (error) {
    console.error("process-receipt error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
