import { ConvexHttpClient } from "convex/browser";
import { api } from "@/convex/_generated/api";
import { GoogleGenerativeAI } from "@google/generative-ai";
import { inngest } from "./client";

const convex = new ConvexHttpClient(process.env.NEXT_PUBLIC_CONVEX_URL);

/* Gemini model */
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });

export const spendingInsights = inngest.createFunction(
  { name: "Generate Spending Insights", id: "generate-spending-insights" },
  { cron: "0 8 1 * *" }, // 1st of every month at 08:00
  async ({ step }) => {
    /* ─── 1. Fetch users with expenses ───────────────────── */
    const users = await step.run("Fetch users with expenses", async () => {
      return await convex.query(api.inngest.getUsersWithExpenses);
    });

    const results = [];

    for (const user of users) {
      const expenses = await step.run(`Expenses · ${user._id}`, () =>
        convex.query(api.inngest.getUserMonthlyExpenses, { userId: user._id })
      );

      if (!expenses?.length) continue;

      /* Convert to numeric INR values safely */
      const numericExpenses = expenses.map((e) => ({
        ...e,
        amount: typeof e.amount === "number"
          ? e.amount
          : parseFloat(e.amount?.replace(/[₹,]/g, "") || "0"),
      }));

      const totalSpent = numericExpenses.reduce((sum, e) => sum + e.amount, 0);

      const categories = numericExpenses.reduce((cats, e) => {
        cats[e.category ?? "uncategorised"] =
          (cats[e.category] ?? 0) + e.amount;
        return cats;
      }, {});

      const expenseData = JSON.stringify({
        expenses: numericExpenses,
        totalSpent,
        categories,
        currency: "INR",
      });

      /* ─── 2. AI prompt ───────────────────── */
      const prompt = `
Act as a friendly financial advisor. Analyze the following user spending data (in Indian Rupees, ₹) for the past month.
Identify key spending patterns, top categories, saving opportunities, and financial advice. 
Be concise, friendly, and include currency formatting in INR (₹).

User data:
${expenseData}

Return your response in HTML with these sections:
1. Monthly Overview
2. Top Spending Categories
3. Notable Spending Patterns
4. Saving Opportunities
5. Actionable Recommendations
      `.trim();

      try {
        const aiResponse = await step.ai.wrap(
          "gemini",
          async (p) => model.generateContent(p),
          prompt
        );

        const htmlBody =
          aiResponse.response.candidates[0]?.content.parts[0]?.text ?? "";

        /* ─── 3. Send email ───────────────────── */
        await step.run(`Email · ${user._id}`, () =>
          convex.action(api.email.sendEmail, {
            to: user.email,
            subject: "Your Monthly Spending Insights (₹)",
            html: `
              <h1 style="color:#2563eb;">Your Monthly Financial Insights</h1>
              <p>Hi ${user.name},</p>
              <p>Here's your personalized spending analysis for last month (values in ₹):</p>
              ${htmlBody}
              <p style="margin-top:16px;">Keep managing your money wisely 💰</p>
            `,
            apiKey: process.env.RESEND_API_KEY,
          })
        );

        results.push({ userId: user._id, success: true });
      } catch (err) {
        console.error("Gemini/Email failed for user:", user.email, err);
        results.push({
          userId: user._id,
          success: false,
          error: err.message,
        });
      }
    }

    /* ─── 4. Summary log ───────────────────── */
    return {
      processed: results.length,
      success: results.filter((r) => r.success).length,
      failed: results.filter((r) => !r.success).length,
    };
  }
);
