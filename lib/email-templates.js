export function monthlyReportEmailHTML({ userName, month, stats, insights }) {
  return `
    <!DOCTYPE html>
    <html>
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Monthly Financial Report</title>
      </head>
      <body style="margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; background-color: #f3f4f6;">
        <table width="100%" cellpadding="0" cellspacing="0" style="background-color: #f3f4f6; padding: 20px;">
          <tr>
            <td align="center">
              <table width="600" cellpadding="0" cellspacing="0" style="background-color: #ffffff; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);">
                
                <!-- Header -->
                <tr>
                  <td style="padding: 40px 32px 24px; text-align: center;">
                    <h1 style="margin: 0; color: #111827; font-size: 28px; font-weight: 700;">
                      💰 Monthly Financial Report
                    </h1>
                  </td>
                </tr>

                <!-- Greeting -->
                <tr>
                  <td style="padding: 0 32px 12px;">
                    <p style="margin: 0 0 12px; color: #374151; font-size: 16px; font-weight: 500;">
                      Hello ${userName},
                    </p>
                    <p style="margin: 0; color: #6b7280; font-size: 15px; line-height: 1.6;">
                      Here's your financial summary for <strong>${month}</strong>:
                    </p>
                  </td>
                </tr>

                <!-- Stats Grid -->
                <tr>
                  <td style="padding: 24px 32px;">
                    <table width="100%" cellpadding="0" cellspacing="0">
                      <tr>
                        <td width="33%" style="padding: 16px; background-color: #f9fafb; border-radius: 8px; border: 1px solid #e5e7eb; text-align: center;">
                          <p style="margin: 0 0 8px; color: #9ca3af; font-size: 12px; font-weight: 500; text-transform: uppercase; letter-spacing: 0.5px;">TOTAL INCOME</p>
                          <p style="margin: 0; color: #111827; font-size: 24px; font-weight: 700;">$${stats.totalIncome.toFixed(2)}</p>
                        </td>
                        <td width="2%"></td>
                        <td width="33%" style="padding: 16px; background-color: #f9fafb; border-radius: 8px; border: 1px solid #e5e7eb; text-align: center;">
                          <p style="margin: 0 0 8px; color: #9ca3af; font-size: 12px; font-weight: 500; text-transform: uppercase; letter-spacing: 0.5px;">TOTAL EXPENSES</p>
                          <p style="margin: 0; color: #111827; font-size: 24px; font-weight: 700;">$${stats.totalExpenses.toFixed(2)}</p>
                        </td>
                        <td width="2%"></td>
                        <td width="33%" style="padding: 16px; background-color: #f9fafb; border-radius: 8px; border: 1px solid #e5e7eb; text-align: center;">
                          <p style="margin: 0 0 8px; color: #9ca3af; font-size: 12px; font-weight: 500; text-transform: uppercase; letter-spacing: 0.5px;">NET SAVINGS</p>
                          <p style="margin: 0; color: ${stats.totalIncome - stats.totalExpenses >= 0 ? '#10b981' : '#ef4444'}; font-size: 24px; font-weight: 700;">
                            $${(stats.totalIncome - stats.totalExpenses).toFixed(2)}
                          </p>
                        </td>
                      </tr>
                    </table>
                  </td>
                </tr>

                <!-- Divider -->
                <tr>
                  <td style="padding: 0 32px;">
                    <hr style="border: none; border-top: 1px solid #e5e7eb; margin: 32px 0;">
                  </td>
                </tr>

                <!-- Category Breakdown -->
                ${Object.keys(stats.byCategory || {}).length > 0 ? `
                <tr>
                  <td style="padding: 0 32px 24px;">
                    <h2 style="margin: 0 0 16px; color: #111827; font-size: 18px; font-weight: 600;">📊 Expenses by Category</h2>
                    ${Object.entries(stats.byCategory)
                      .sort((a, b) => b[1] - a[1])
                      .map(([category, amount]) => `
                        <div style="display: flex; justify-content: space-between; padding: 12px 16px; background-color: #f9fafb; border-radius: 6px; margin-bottom: 8px;">
                          <span style="color: #374151; font-size: 14px; font-weight: 500;">${category.charAt(0).toUpperCase() + category.slice(1)}</span>
                          <span style="color: #111827; font-size: 14px; font-weight: 600;">$${amount.toFixed(2)}</span>
                        </div>
                      `).join('')}
                  </td>
                </tr>

                <!-- Divider -->
                <tr>
                  <td style="padding: 0 32px;">
                    <hr style="border: none; border-top: 1px solid #e5e7eb; margin: 32px 0;">
                  </td>
                </tr>
                ` : ''}

                <!-- AI Insights -->
                ${insights && insights.length > 0 ? `
                <tr>
                  <td style="padding: 0 32px 24px;">
                    <div style="background-color: #eff6ff; padding: 20px; border-radius: 8px; border: 1px solid #dbeafe;">
                      <h2 style="margin: 0 0 16px; color: #111827; font-size: 18px; font-weight: 600;">💡 AI-Powered Insights</h2>
                      ${insights.map(insight => `
                        <p style="color: #1e40af; font-size: 14px; line-height: 1.6; margin: 0 0 12px;">
                          <span style="color: #3b82f6; font-weight: 700; margin-right: 8px;">•</span>${insight}
                        </p>
                      `).join('')}
                    </div>
                  </td>
                </tr>

                <!-- Divider -->
                <tr>
                  <td style="padding: 0 32px;">
                    <hr style="border: none; border-top: 1px solid #e5e7eb; margin: 32px 0;">
                  </td>
                </tr>
                ` : ''}

                <!-- Footer -->
                <tr>
                  <td style="padding: 0 32px 40px; text-align: center;">
                    <p style="color: #9ca3af; font-size: 14px; line-height: 1.6; margin: 0;">
                      Keep tracking your finances for better financial health! 🚀<br>
                      <span style="font-size: 12px; color: #d1d5db;">Powered by Expensio Finance</span>
                    </p>
                  </td>
                </tr>

              </table>
            </td>
          </tr>
        </table>
      </body>
    </html>
  `;
}

export function budgetAlertEmailHTML({
  userName,
  accountName,
  percentageUsed,
  budgetAmount,
  totalExpenses,
}) {
  const remaining = budgetAmount - totalExpenses;
  const isOverBudget = percentageUsed > 100;
  const isWarning = percentageUsed >= 90;

  return `
    <!DOCTYPE html>
    <html>
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Budget Alert</title>
      </head>
      <body style="margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; background-color: #f3f4f6;">
        <table width="100%" cellpadding="0" cellspacing="0" style="background-color: #f3f4f6; padding: 20px;">
          <tr>
            <td align="center">
              <table width="600" cellpadding="0" cellspacing="0" style="background-color: #ffffff; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);">
                
                <!-- Header -->
                <tr>
                  <td style="padding: 40px 32px 24px; text-align: center;">
                    <h1 style="margin: 0; color: #111827; font-size: 28px; font-weight: 700;">
                      ${isOverBudget ? '🚨' : isWarning ? '⚠️' : '📊'} Budget Alert
                    </h1>
                  </td>
                </tr>

                <!-- Greeting -->
                <tr>
                  <td style="padding: 0 32px 12px;">
                    <p style="margin: 0 0 12px; color: #374151; font-size: 16px; font-weight: 500;">
                      Hello ${userName},
                    </p>
                    <p style="margin: 0; color: #6b7280; font-size: 15px; line-height: 1.6;">
                      ${isOverBudget ? "You've exceeded your monthly budget for " : "Your budget usage is approaching the limit for "}
                      <strong>${accountName}</strong>.
                    </p>
                  </td>
                </tr>

                <!-- Progress Bar -->
                <tr>
                  <td style="padding: 24px 32px;">
                    <div style="width: 100%; height: 12px; background-color: #e5e7eb; border-radius: 6px; overflow: hidden; margin-bottom: 8px;">
                      <div style="height: 100%; width: ${Math.min(percentageUsed, 100)}%; background-color: ${isOverBudget ? '#ef4444' : isWarning ? '#f59e0b' : '#10b981'}; transition: width 0.3s ease;"></div>
                    </div>
                    <p style="color: #6b7280; font-size: 14px; text-align: center; margin: 0;">
                      <strong>${percentageUsed.toFixed(1)}%</strong> of budget used
                    </p>
                  </td>
                </tr>

                <!-- Stats Grid -->
                <tr>
                  <td style="padding: 0 32px 24px;">
                    <table width="100%" cellpadding="0" cellspacing="0">
                      <tr>
                        <td width="33%" style="padding: 16px; background-color: #f9fafb; border-radius: 8px; border: 1px solid #e5e7eb; text-align: center;">
                          <p style="margin: 0 0 8px; color: #9ca3af; font-size: 12px; font-weight: 500; text-transform: uppercase;">BUDGET AMOUNT</p>
                          <p style="margin: 0; color: #111827; font-size: 24px; font-weight: 700;">$${budgetAmount.toFixed(2)}</p>
                        </td>
                        <td width="2%"></td>
                        <td width="33%" style="padding: 16px; background-color: #f9fafb; border-radius: 8px; border: 1px solid #e5e7eb; text-align: center;">
                          <p style="margin: 0 0 8px; color: #9ca3af; font-size: 12px; font-weight: 500; text-transform: uppercase;">SPENT SO FAR</p>
                          <p style="margin: 0; color: #111827; font-size: 24px; font-weight: 700;">$${totalExpenses.toFixed(2)}</p>
                        </td>
                        <td width="2%"></td>
                        <td width="33%" style="padding: 16px; background-color: #f9fafb; border-radius: 8px; border: 1px solid #e5e7eb; text-align: center;">
                          <p style="margin: 0 0 8px; color: #9ca3af; font-size: 12px; font-weight: 500; text-transform: uppercase;">${isOverBudget ? 'OVER BY' : 'REMAINING'}</p>
                          <p style="margin: 0; color: ${isOverBudget ? '#ef4444' : '#10b981'}; font-size: 24px; font-weight: 700;">
                            $${Math.abs(remaining).toFixed(2)}
                          </p>
                        </td>
                      </tr>
                    </table>
                  </td>
                </tr>

                <!-- Divider -->
                <tr>
                  <td style="padding: 0 32px;">
                    <hr style="border: none; border-top: 1px solid #e5e7eb; margin: 32px 0;">
                  </td>
                </tr>

                <!-- Recommendations -->
                <tr>
                  <td style="padding: 0 32px 24px;">
                    <h2 style="margin: 0 0 16px; color: #111827; font-size: 18px; font-weight: 600;">💡 Recommendations</h2>
                    ${isOverBudget ? `
                      <p style="color: #6b7280; font-size: 15px; line-height: 1.6; margin: 0 0 12px;">• Review your recent expenses and identify non-essential spending</p>
                      <p style="color: #6b7280; font-size: 15px; line-height: 1.6; margin: 0 0 12px;">• Consider increasing your budget if expenses are necessary</p>
                      <p style="color: #6b7280; font-size: 15px; line-height: 1.6; margin: 0;">• Set up spending alerts to catch this earlier next month</p>
                    ` : `
                      <p style="color: #6b7280; font-size: 15px; line-height: 1.6; margin: 0 0 12px;">• Try to limit discretionary spending for the rest of the month</p>
                      <p style="color: #6b7280; font-size: 15px; line-height: 1.6; margin: 0 0 12px;">• Review your budget categories and adjust if needed</p>
                      <p style="color: #6b7280; font-size: 15px; line-height: 1.6; margin: 0;">• Great job tracking your expenses!</p>
                    `}
                  </td>
                </tr>

                <!-- Divider -->
                <tr>
                  <td style="padding: 0 32px;">
                    <hr style="border: none; border-top: 1px solid #e5e7eb; margin: 32px 0;">
                  </td>
                </tr>

                <!-- Footer -->
                <tr>
                  <td style="padding: 0 32px 40px; text-align: center;">
                    <p style="color: #9ca3af; font-size: 14px; line-height: 1.6; margin: 0;">
                      Stay on track with your financial goals! 💪<br>
                      <span style="font-size: 12px; color: #d1d5db;">Powered by Expensio Finance</span>
                    </p>
                  </td>
                </tr>

              </table>
            </td>
          </tr>
        </table>
      </body>
    </html>
  `;
}
