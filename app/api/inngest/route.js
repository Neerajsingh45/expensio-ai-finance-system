// app/api/inngest/route.js

import { serve } from "inngest/next";
import { inngest } from "@/lib/inngest/client";

// Import Inngest event handlers
import { spendingInsights } from "@/lib/inngest/spending-insights";
import { paymentReminders } from "@/lib/inngest/payment-reminder";

// Serve all registered Inngest functions
export const { GET, POST, PUT } = serve({
  client: inngest,
  functions: [
    spendingInsights,
    paymentReminders,
  ],
});
