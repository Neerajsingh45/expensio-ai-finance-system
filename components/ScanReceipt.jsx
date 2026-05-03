"use client";
import React, { useState, useRef } from "react";
import { useUser } from "@clerk/nextjs";
import { api } from "@/convex/_generated/api";
import { useConvex } from "convex/react";
import { Loader2 } from "lucide-react";
import { mapGeminiCategoryToAppCategory } from "@/lib/category-mapper"; //  IMPORT MAPPER

export default function ScanReceipt({ onParsed, inputId = "scan-file-input" }) {
  const convex = useConvex();
  const { user } = useUser();
  const [file, setFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const inputRef = useRef(null);

  const handleFileChange = (e) => {
    const selected = e.target.files[0];
    if (selected) {
      setFile(selected);
      handleScan(selected);
    }
  };

  const handleScan = async (selectedFile = file) => {
    try {
      if (!selectedFile) return;
      setLoading(true);
      setError("");

      // 1️ Generate upload URL
      const uploadUrl = await convex.mutation(api.receipts.generateUploadUrl);

      // 2️ Upload to Convex
      const uploadRes = await fetch(uploadUrl, {
        method: "POST",
        headers: { "Content-Type": selectedFile.type },
        body: selectedFile,
      });
      const { storageId } = await uploadRes.json();

      // 3️ Create a receipt record
      const receiptId = await convex.mutation(api.receipts.createReceipt, {
        storageId,
        userId: user.id,
      });

      // 4️ Process with Gemini
      const res = await fetch("/api/process-receipt", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ storageId, userId: user.id, receiptId }),
      });

      const result = await res.json();
      if (!res.ok) throw new Error(result.error || "AI extraction failed");

      //  MAP THE CATEGORY FROM GEMINI TO YOUR APP'S CATEGORY
      const mappedCategory = mapGeminiCategoryToAppCategory(
        result.data.category
      );

      console.log("🔍 Original Gemini category:", result.data.category);
      console.log("Mapped to app category:", mappedCategory);

      // Create data object with mapped category
      const dataWithMappedCategory = {
        ...result.data,
        category: mappedCategory, // Override with mapped category
      };

      setData(dataWithMappedCategory);
      
      // Pass mapped data to parent component
      onParsed?.({ ...dataWithMappedCategory, receiptId });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-3 border rounded-md p-4 bg-white shadow-sm">
      <label className="block font-semibold text-sm">Upload Receipt</label>
      <input
        id={inputId}
        type="file"
        ref={inputRef}
        hidden
        accept="image/*,application/pdf"
        onChange={handleFileChange}
      />
      <button
        onClick={() => inputRef.current?.click()}
        className="bg-emerald-600 text-white px-4 py-2 rounded-md flex items-center gap-2"
        disabled={loading}
      >
        {loading && <Loader2 className="animate-spin h-4 w-4" />}
        {loading ? "Scanning..." : "Scan Receipt"}
      </button>

      {error && <p className="text-red-500 text-sm">{error}</p>}
      {data && (
        <div className="mt-3 border-t pt-3 text-sm space-y-1">
          <p><b>Merchant:</b> {data.merchantName}</p>
          <p><b>Total:</b> ₹{data.totalAmount}</p>
          <p><b>Date:</b> {data.transactionDate}</p>
          <p><b>Category:</b> {data.category}</p>
        </div>
      )}
    </div>
  );
}
