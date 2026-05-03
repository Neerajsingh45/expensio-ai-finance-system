// import { inngest } from "./client";
// import { api } from "@/convex/_generated/api";
// import { ConvexHttpClient } from "convex/browser";
// import { GoogleGenerativeAI } from "@google/generative-ai";

// // import { MonthlyReportEmail, BudgetAlertEmail } from "@/app/emails/finance-templates";
// import { monthlyReportEmailHTML, budgetAlertEmailHTML } from "@/lib/email-templates";

// import { Resend } from "resend";

// const convex = new ConvexHttpClient(process.env.NEXT_PUBLIC_CONVEX_URL);
// const resend = new Resend(process.env.RESEND_API_KEY);
// const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

// // ────────────────────────────────────────────────────────────
// // 1. RECURRING TRANSACTIONS
// // ────────────────────────────────────────────────────────────

// export const processRecurringTransaction = inngest.createFunction(
//   {
//     id: "finance-process-recurring-transaction",
//     name: "Finance: Process Recurring Transaction",
//     throttle: {
//       limit: 10,
//       period: "1m",
//       key: "event.data.userId",
//     },
//   },
//   { event: "finance.transaction.recurring.process" },
//   async ({ event, step }) => {
//     if (!event?.data?.transactionId || !event?.data?.userId) {
//       console.error("Invalid event data:", event);
//       return { error: "Missing required event data" };
//     }

//     return await step.run("process-transaction", async () => {
//       try {
//         // Get transaction from Convex
//         const transaction = await convex.query(
//           api.finance.transactions.getTransaction,
//           { id: event.data.transactionId }
//         );

//         if (!transaction || !isTransactionDue(transaction)) {
//           return { skipped: true };
//         }

//         // Create new recurring transaction
//         await convex.mutation(api.finance.transactions.createRecurringInstance, {
//           originalTransactionId: transaction._id,
//         });

//         return { success: true, transactionId: transaction._id };
//       } catch (error) {
//         console.error("Error processing recurring transaction:", error);
//         throw error;
//       }
//     });
//   }
// );

// export const triggerRecurringTransactions = inngest.createFunction(
//   {
//     id: "finance-trigger-recurring-transactions",
//     name: "Finance: Trigger Recurring Transactions",
//   },
//   { cron: "0 0 * * *" }, // Daily at midnight
//   async ({ step }) => {
//     const transactions = await step.run(
//       "fetch-recurring-transactions",
//       async () => {
//         return await convex.query(
//           api.finance.transactions.getDueRecurringTransactions
//         );
//       }
//     );

//     if (transactions.length > 0) {
//       const events = transactions.map((transaction) => ({
//         name: "finance.transaction.recurring.process",
//         data: {
//           transactionId: transaction._id,
//           userId: transaction.userId,
//         },
//       }));

//       await inngest.send(events);
//     }

//     return { triggered: transactions.length };
//   }
// );

// // ────────────────────────────────────────────────────────────
// // 2. MONTHLY REPORTS
// // ────────────────────────────────────────────────────────────

// async function generateFinancialInsights(stats, month) {
//   const model = genAI.getGenerativeModel({
//     model: "gemini-2.5-flash-lite",
//     generationConfig: {
//       temperature: 0.7,
//       maxOutputTokens: 500,
//     },
//   });

//   const prompt = `You are a friendly financial advisor. Analyze this financial data and provide 3-4 concise, actionable insights.

// Financial Data for ${month}:
// - Total Income: $${stats.totalIncome}
// - Total Expenses: $${stats.totalExpenses}
// - Net Savings: $${stats.totalIncome - stats.totalExpenses}
// - Top Expense Categories: ${Object.entries(stats.byCategory)
//     .sort((a, b) => b[1] - a[1])
//     .slice(0, 3)
//     .map(([cat, amt]) => `${cat}: $${amt}`)
//     .join(", ")}

// Provide insights that:
// 1. Analyze spending patterns and habits
// 2. Identify potential savings opportunities
// 3. Give practical, specific recommendations
// 4. Be encouraging and supportive

// Return ONLY a JSON array of insight strings:
// ["insight 1", "insight 2", "insight 3"]`;

//   try {
//     const result = await model.generateContent(prompt);
//     const text = result.response.text().replace(/```(?:json)?\n?/g, "").trim();
//     return JSON.parse(text);
//   } catch (error) {
//     console.error("Error generating insights:", error);
//     return [
//       "Your highest expense category deserves attention this month.",
//       "Consider reviewing recurring expenses for potential savings.",
//       "Great job tracking your finances - keep it up!",
//     ];
//   }
// }
// // ────────────────────────────────────────────────────────────
// // 2. MONTHLY REPORTS
// // ────────────────────────────────────────────────────────────

// export const generateMonthlyReports = inngest.createFunction(
//   {
//     id: "finance-generate-monthly-reports",
//     name: "Finance: Generate Monthly Reports",
//   },
//   { cron: "0 8 1 * *" },
//   async ({ step }) => {
//     const users = await step.run("fetch-users", async () => {
//       return await convex.query(api.finance.reports.getUsersForMonthlyReport);
//     });

//     const results = [];

//     for (const user of users) {
//       const result = await step.run(`generate-report-${user._id}`, async () => {
//         try {
//           const lastMonth = new Date();
//           lastMonth.setMonth(lastMonth.getMonth() - 1);
//           const monthName = lastMonth.toLocaleString("default", {
//             month: "long",
//             year: "numeric",
//           });

//           const stats = await convex.query(
//             api.finance.reports.getMonthlyStats,
//             {
//               userId: user._id,
//               month: lastMonth.getMonth(),
//               year: lastMonth.getFullYear(),
//             }
//           );

//           if (stats.transactionCount === 0) {
//             return { skipped: true, reason: "No transactions" };
//           }

//           const insights = await generateFinancialInsights(stats, monthName);

//           // ✅ FIXED: Use html parameter with HTML function
//           await resend.emails.send({
//             from: "Expensio Finance <onboarding@resend.dev>",
//             to: user.email,
//             subject: `Your Monthly Financial Report - ${monthName}`,
//             html: monthlyReportEmailHTML({
//               userName: user.name,
//               month: monthName,
//               stats,
//               insights,
//             }),
//           });

//           return { success: true };
//         } catch (error) {
//           console.error(`Error for user ${user._id}:`, error);
//           return { error: error.message };
//         }
//       });

//       results.push({ userId: user._id, ...result });
//     }

//     return {
//       processed: results.length,
//       success: results.filter((r) => r.success).length,
//       skipped: results.filter((r) => r.skipped).length,
//       failed: results.filter((r) => r.error).length,
//     };
//   }
// );

// // ────────────────────────────────────────────────────────────
// // 3. BUDGET ALERTS
// // ────────────────────────────────────────────────────────────

// export const checkBudgetAlerts = inngest.createFunction(
//   {
//     id: "finance-check-budget-alerts",
//     name: "Finance: Check Budget Alerts",
//   },
//   { cron: "0 */6 * * *" },
//   async ({ step }) => {
//     const budgets = await step.run("fetch-budgets", async () => {
//       return await convex.query(api.finance.budgets.getBudgetsForAlerts);
//     });

//     const results = [];

//     for (const budget of budgets) {
//       const result = await step.run(`check-budget-${budget._id}`, async () => {
//         try {
//           const percentageUsed = (budget.currentExpenses / budget.amount) * 100;

//           if (percentageUsed >= 80 && !budget.alertSentThisMonth) {
//             // ✅ FIXED: Use html parameter with HTML function
//             await resend.emails.send({
//               from: "Expensio Finance <onboarding@resend.dev>",
//               to: budget.userEmail,
//               subject: `Budget Alert - ${percentageUsed.toFixed(0)}% Used`,
//               html: budgetAlertEmailHTML({
//                 userName: budget.userName,
//                 accountName: budget.accountName,
//                 percentageUsed,
//                 budgetAmount: budget.amount,
//                 totalExpenses: budget.currentExpenses,
//               }),
//             });

//             await convex.mutation(api.finance.budgets.markAlertSent, {
//               budgetId: budget._id,
//             });

//             return { success: true, percentageUsed };
//           }

//           return { skipped: true, percentageUsed };
//         } catch (error) {
//           console.error(`Error for budget ${budget._id}:`, error);
//           return { error: error.message };
//         }
//       });

//       results.push({ budgetId: budget._id, ...result });
//     }

//     return {
//       processed: results.length,
//       alerts: results.filter((r) => r.success).length,
//       skipped: results.filter((r) => r.skipped).length,
//       failed: results.filter((r) => r.error).length,
//     };
//   }
// );


// // ────────────────────────────────────────────────────────────
// // UTILITY FUNCTIONS
// // ────────────────────────────────────────────────────────────

// function isTransactionDue(transaction) {
//   if (!transaction.lastProcessed) return true;
//   if (!transaction.nextRecurringDate) return false;
//   return new Date(transaction.nextRecurringDate) <= new Date();
// }
