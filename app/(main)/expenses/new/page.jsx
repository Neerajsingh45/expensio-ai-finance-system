"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { motion } from "framer-motion";
import { ExpenseForm } from "./components/expense-form";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ReceiptIcon, ArrowLeft, Loader2 } from "lucide-react"; 
import ScanReceipt from "@/components/ScanReceipt";

export default function NewExpensePage() {
  const router = useRouter();
  const [scannedData, setScannedData] = useState(null);
  const [activeTab, setActiveTab] = useState("individual");
  const [isScanning, setIsScanning] = useState(false); 

  //  Opens the file input inside ScanReceipt automatically
  const handleScanClick = () => {
    const input = document.querySelector("#scan-file-input");
    if (input) {
      input.click();
      // ADD THIS BLOCK
      const handleFileChange = () => {
        setIsScanning(true);
        input.removeEventListener('change', handleFileChange);
      };
      input.addEventListener('change', handleFileChange);
    }
  };

  return (
    <motion.div
      className="container max-w-3xl mx-auto py-6"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
    >
      {/* ---------- Header ---------- */}
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-5xl font-extrabold bg-gradient-to-r from-teal-600 to-cyan-500 text-transparent bg-clip-text">
            Add a new expense
          </h1>
          <p className="text-muted-foreground mt-1">
            Record an expense or scan a receipt to auto-fill details
          </p>
        </div>

        <div className="flex gap-2">
          <Button
            variant="outline"
            onClick={() => router.back()}
            className="flex items-center"
          >
            <ArrowLeft className="w-4 h-4 mr-1" />
            Back
          </Button>
        </div>
      </div>

      {/* ---------- AI Receipt Scanner ---------- */}
      <motion.div
        className="mb-6 relative bg-linear-to-br from-teal-50 via-cyan-50 to-blue-50 border-2 border-teal-200/60 rounded-xl p-6 shadow-lg hover:shadow-xl transition-all duration-300"
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: 0.1 }}
      >
        {/* Decorative background */}
        <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-br from-teal-200/30 to-cyan-200/30 rounded-full blur-3xl"></div>
        
        <div className="relative z-10">
          {/* Header */}
          <div className="flex items-center gap-3 mb-3">
            <div className="p-2.5 bg-gradient-to-br from-teal-500 to-cyan-500 rounded-xl shadow-md">
              <ReceiptIcon className="w-6 h-6 text-white" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-gray-800 flex items-center gap-2">
                AI Receipt Scanner
             
              </h2>
             
            </div>
          </div>

          <p className="text-sm text-gray-700 mb-5 leading-relaxed">
            Upload a photo or PDF of your receipt — AI will automatically extract merchant name, total amount, date, and category.
          </p>

          {/* Hide the ScanReceipt component's UI */}
          <div className="hidden-scan-receipt">
            <ScanReceipt 
              id="scanner"
              inputId="scan-file-input"
              onParsed={(data) => {
                setScannedData(data);
                setIsScanning(false); // ADD THIS LINE
                setTimeout(() => {
                  document
                    .getElementById("expense-form-section")
                    ?.scrollIntoView({ behavior: "smooth" });
                }, 400);
              }}
            />
          </div>

          {/* Custom Beautiful Button - UPDATED */}
          <Button
            onClick={handleScanClick}
            disabled={isScanning} // ADD THIS
            className="bg-gradient-to-r from-teal-500 via-cyan-500 to-blue-500 hover:from-teal-600 hover:via-cyan-600 hover:to-blue-600 text-white font-semibold shadow-lg hover:shadow-xl transition-all duration-300 transform hover:scale-[1.02] active:scale-[0.98] px-6 py-3 rounded-xl disabled:opacity-80 disabled:cursor-not-allowed disabled:transform-none" // ADD disabled classes
          >
            {isScanning ? ( // ADD THIS CONDITIONAL
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Scanning Receipt...
              </>
            ) : (
              <>
                <ReceiptIcon className="w-4 h-4 mr-2" />
                Scan Receipt
              </>
            )}
          </Button>

          {/* Show extracted data only once */}
          {scannedData && (
            <motion.div
              className="mt-6 pt-6 border-t-2 border-teal-200/60"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
            >
              <div className="flex items-center gap-2 mb-4">
                <div className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse"></div>
                <h4 className="text-base font-bold text-emerald-700">
                  Successfully Extracted
                </h4>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {scannedData.merchantName && (
                  <div className="bg-white/80 backdrop-blur-sm rounded-xl p-4 border border-teal-100 shadow-sm hover:shadow-md transition-all">
                    <p className="text-xs text-teal-600 font-semibold mb-2 uppercase">
                      Merchant
                    </p>
                    <p className="font-bold text-gray-800">
                      {scannedData.merchantName}
                    </p>
                  </div>
                )}

                {scannedData.totalAmount && (
                  <div className="bg-white/80 backdrop-blur-sm rounded-xl p-4 border border-teal-100 shadow-sm hover:shadow-md transition-all">
                    <p className="text-xs text-teal-600 font-semibold mb-2 uppercase">
                      Total Amount
                    </p>
                    <p className="font-bold text-gray-800">
                      ₹{scannedData.totalAmount}
                    </p>
                  </div>
                )}

                {scannedData.transactionDate && (
                  <div className="bg-white/80 backdrop-blur-sm rounded-xl p-4 border border-teal-100 shadow-sm hover:shadow-md transition-all">
                    <p className="text-xs text-teal-600 font-semibold mb-2 uppercase">
                      Date
                    </p>
                    <p className="font-bold text-gray-800">
                      {scannedData.transactionDate}
                    </p>
                  </div>
                )}

                {scannedData.category && (
                  <div className="bg-white/80 backdrop-blur-sm rounded-xl p-4 border border-teal-100 shadow-sm hover:shadow-md transition-all">
                    <p className="text-xs text-teal-600 font-semibold mb-2 uppercase">
                      Category
                    </p>
                    <p className="font-bold text-gray-800">
                      {scannedData.category}
                    </p>
                  </div>
                )}
              </div>
            </motion.div>
          )}
        </div>
      </motion.div>

      {/* ---------- Expense Form ---------- */}
      <Card id="expense-form-section" className="shadow-md">
        <CardContent>
          <Tabs
            defaultValue="individual"
            value={activeTab}
            onValueChange={setActiveTab}
            className="pb-3"
          >
            <TabsList className="grid w-full grid-cols-2 mb-4">
              <TabsTrigger value="individual">Individual Expense</TabsTrigger>
              <TabsTrigger value="group">Group Expense</TabsTrigger>
            </TabsList>

            {/* Individual */}
            <TabsContent value="individual" className="mt-0">
              <ExpenseForm
                type="individual"
                scannedData={scannedData}
                onSuccess={(id) => router.push(`/person/${id}`)}
              />
            </TabsContent>

            {/* Group */}
            <TabsContent value="group" className="mt-0">
              <ExpenseForm
                type="group"
                scannedData={scannedData}
                onSuccess={(id) => router.push(`/groups/${id}`)}
              />
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </motion.div>
  );
}
