// app/api/inngest/route.js (or route.ts)
import { serve } from "inngest/next";
import { inngest } from "@/lib/inngest/client";
// import { extractAndSaveReceipt } from "@/lib/inngest/agent";

// Import all Inngest event handlers
import { spendingInsights } from "@/lib/inngest/spending-insights";
import { paymentReminders } from "@/lib/inngest/payment-reminder";
// import { smartPaymentReminders } from "@/lib/inngest/payment-reminder";


import {
  processRecurringTransaction,
  triggerRecurringTransactions,
  generateMonthlyReports,
  checkBudgetAlerts,
} from "@/lib/inngest/finance-functions";

// Serve all registered Inngest functions
export const { GET, POST, PUT } = serve({
  client: inngest,
  functions: [
    spendingInsights,
    paymentReminders,
    // smartPaymentReminders,


    
    // Finance functions
    processRecurringTransaction,
    triggerRecurringTransactions,
    generateMonthlyReports,
    checkBudgetAlerts
  ],
});
