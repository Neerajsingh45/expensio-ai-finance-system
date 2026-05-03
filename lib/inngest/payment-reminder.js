import { ConvexHttpClient } from "convex/browser";
import { api } from "@/convex/_generated/api";
import { inngest } from "./client";

const convex = new ConvexHttpClient(process.env.NEXT_PUBLIC_CONVEX_URL);

export const paymentReminders = inngest.createFunction(
  { id: "send-payment-reminders", name: "Send Payment Reminders" }, //  Add name like spending insights
  { cron: "0 10 * * *" },
  async ({ step }) => {
    const users = await step.run("Fetch users with debts", async () => {
      return await convex.query(api.inngest.getUsersWithOutstandingDebts);
    });

    console.log(` Found ${users.length} users with debts`);

    const results = [];

    for (const user of users) {
      const expenses = user.debts; // Already have debts from query

      if (!expenses?.length || expenses.length === 0) {
        console.log(`⏭️ Skipping ${user.name} - no debts`);
        continue;
      }

      console.log(`👤 Processing: ${user.name} (${user.email})`);

      const totalOwed = user.debts.reduce((sum, d) => sum + d.amount, 0);

      const rows = user.debts
        .map(
          (d) => `
            <tr>
              <td style="padding:8px; border:1px solid #ddd;">${d.name}</td>
              <td style="padding:8px; border:1px solid #ddd; text-align:right;">₹${d.amount.toFixed(2)}</td>
            </tr>
          `
        )
        .join("");

      const html = `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h1 style="color:#dc2626;">💰 Payment Reminder</h1>
          <p>Hi <strong>${user.name}</strong>,</p>
          <p>You have the following outstanding balances totaling <strong>₹${totalOwed.toFixed(2)}</strong>:</p>
          
          <table style="width:100%; border-collapse: collapse; margin: 20px 0;">
            <thead>
              <tr style="background-color: #f3f4f6;">
                <th style="padding:8px; border:1px solid #ddd; text-align:left;">To</th>
                <th style="padding:8px; border:1px solid #ddd; text-align:right;">Amount</th>
              </tr>
            </thead>
            <tbody>${rows}</tbody>
          </table>
          
          <p>Please settle up soon. Thanks!</p>
          <p style="margin-top:16px; color:#666;">This is an automated reminder from Expensio.</p>
        </div>
      `;

      try {
        //  MATCH THE SPENDING INSIGHTS PATTERN EXACTLY
        await step.run(`Email · ${user._id}`, () =>
          convex.action(api.email.sendEmail, {
            to: user.email,
            subject: "Payment Reminder from Expensio (₹)",
            html: html,
            apiKey: process.env.RESEND_API_KEY,
          })
        );

        console.log(` Email sent to ${user.email}`);
        results.push({ userId: user._id, success: true });
      } catch (err) {
        console.error("Email failed for user:", user.email, err);
        results.push({
          userId: user._id,
          success: false,
          error: err.message,
        });
      }
    }

    return {
      processed: results.length,
      success: results.filter((r) => r.success).length,
      failed: results.filter((r) => !r.success).length,
    };
  }
);
