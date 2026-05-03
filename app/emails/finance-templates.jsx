import {
  Body,
  Container,
  Head,
  Heading,
  Html,
  Preview,
  Section,
  Text,
  Hr,
} from "@react-email/components";

// Monthly Report Email
export function MonthlyReportEmail({ userName, month, stats, insights }) {
  return (
    <Html>
      <Head />
      <Preview>Your Monthly Financial Report - {month}</Preview>
      <Body style={styles.body}>
        <Container style={styles.container}>
          <Heading style={styles.title}>
             Monthly Financial Report
          </Heading>

          <Text style={styles.greeting}>Hello {userName},</Text>
          <Text style={styles.text}>
            Here&apos;s your financial summary for <strong>{month}</strong>:
          </Text>

          {/* Main Stats */}
          <Section style={styles.statsGrid}>
            <div style={styles.statCard}>
              <Text style={styles.statLabel}>Total Income</Text>
              <Text style={styles.statValue}>
                ${stats.totalIncome.toFixed(2)}
              </Text>
            </div>
            <div style={styles.statCard}>
              <Text style={styles.statLabel}>Total Expenses</Text>
              <Text style={styles.statValue}>
                ${stats.totalExpenses.toFixed(2)}
              </Text>
            </div>
            <div style={styles.statCard}>
              <Text style={styles.statLabel}>Net Savings</Text>
              <Text
                style={{
                  ...styles.statValue,
                  color:
                    stats.totalIncome - stats.totalExpenses >= 0
                      ? "#10b981"
                      : "#ef4444",
                }}
              >
                ${(stats.totalIncome - stats.totalExpenses).toFixed(2)}
              </Text>
            </div>
          </Section>

          {/* Category Breakdown */}
          {stats.byCategory && Object.keys(stats.byCategory).length > 0 && (
            <>
              <Hr style={styles.divider} />
              <Section style={styles.section}>
                <Heading style={styles.sectionTitle}>
                  Expenses by Category
                </Heading>
                {Object.entries(stats.byCategory)
                  .sort((a, b) => b[1] - a[1])
                  .map(([category, amount]) => (
                    <div key={category} style={styles.categoryRow}>
                      <Text style={styles.categoryName}>
                        {category.charAt(0).toUpperCase() + category.slice(1)}
                      </Text>
                      <Text style={styles.categoryAmount}>
                        ${amount.toFixed(2)}
                      </Text>
                    </div>
                  ))}
              </Section>
            </>
          )}

          {/* AI Insights */}
          {insights && insights.length > 0 && (
            <>
              <Hr style={styles.divider} />
              <Section style={styles.insightsSection}>
                <Heading style={styles.sectionTitle}>
                  💡 AI-Powered Insights
                </Heading>
                {insights.map((insight, index) => (
                  <div key={index} style={styles.insightCard}>
                    <Text style={styles.insightText}>
                      <span style={styles.bullet}>•</span> {insight}
                    </Text>
                  </div>
                ))}
              </Section>
            </>
          )}

          <Hr style={styles.divider} />
          <Text style={styles.footer}>
            Keep tracking your finances for better financial health! 🚀
            <br />
            <span style={styles.footerSmall}>
              Powered by Expensio Finance
            </span>
          </Text>
        </Container>
      </Body>
    </Html>
  );
}

// Budget Alert Email
export function BudgetAlertEmail({
  userName,
  accountName,
  percentageUsed,
  budgetAmount,
  totalExpenses,
}) {
  const remaining = budgetAmount - totalExpenses;
  const isOverBudget = percentageUsed > 100;
  const isWarning = percentageUsed >= 90;

  return (
    <Html>
      <Head />
      <Preview>
        Budget Alert - {percentageUsed.toFixed(0)}% of budget used
      </Preview>
      <Body style={styles.body}>
        <Container style={styles.container}>
          <Heading style={styles.title}>
            {isOverBudget ? "🚨" : isWarning ? "⚠️" : "📊"} Budget Alert
          </Heading>

          <Text style={styles.greeting}>Hello {userName},</Text>
          <Text style={styles.text}>
            {isOverBudget
              ? "You've exceeded your monthly budget for "
              : "Your budget usage is approaching the limit for "}
            <strong>{accountName}</strong>.
          </Text>

          {/* Progress Bar */}
          <Section style={styles.progressSection}>
            <div style={styles.progressBar}>
              <div
                style={{
                  ...styles.progressFill,
                  width: `${Math.min(percentageUsed, 100)}%`,
                  backgroundColor: isOverBudget
                    ? "#ef4444"
                    : isWarning
                    ? "#f59e0b"
                    : "#10b981",
                }}
              />
            </div>
            <Text style={styles.progressText}>
              <strong>{percentageUsed.toFixed(1)}%</strong> of budget used
            </Text>
          </Section>

          {/* Budget Stats */}
          <Section style={styles.statsGrid}>
            <div style={styles.statCard}>
              <Text style={styles.statLabel}>Budget Amount</Text>
              <Text style={styles.statValue}>${budgetAmount.toFixed(2)}</Text>
            </div>
            <div style={styles.statCard}>
              <Text style={styles.statLabel}>Spent So Far</Text>
              <Text style={styles.statValue}>
                ${totalExpenses.toFixed(2)}
              </Text>
            </div>
            <div style={styles.statCard}>
              <Text style={styles.statLabel}>
                {isOverBudget ? "Over by" : "Remaining"}
              </Text>
              <Text
                style={{
                  ...styles.statValue,
                  color: isOverBudget ? "#ef4444" : "#10b981",
                }}
              >
                ${Math.abs(remaining).toFixed(2)}
              </Text>
            </div>
          </Section>

          <Hr style={styles.divider} />

          {/* Recommendations */}
          <Section style={styles.section}>
            <Heading style={styles.sectionTitle}> Recommendations</Heading>
            {isOverBudget ? (
              <>
                <Text style={styles.text}>
                  • Review your recent expenses and identify non-essential
                  spending
                </Text>
                <Text style={styles.text}>
                  • Consider increasing your budget if expenses are necessary
                </Text>
                <Text style={styles.text}>
                  • Set up spending alerts to catch this earlier next month
                </Text>
              </>
            ) : (
              <>
                <Text style={styles.text}>
                  • Try to limit discretionary spending for the rest of the
                  month
                </Text>
                <Text style={styles.text}>
                  • Review your budget categories and adjust if needed
                </Text>
                <Text style={styles.text}>
                  • Great job tracking your expenses!
                </Text>
              </>
            )}
          </Section>

          <Hr style={styles.divider} />
          <Text style={styles.footer}>
            Stay on track with your financial goals! 
            <br />
            <span style={styles.footerSmall}>
              Powered by Expensio Finance
            </span>
          </Text>
        </Container>
      </Body>
    </Html>
  );
}

// Styles
const styles = {
  body: {
    backgroundColor: "#f3f4f6",
    fontFamily:
      '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", sans-serif',
    padding: "20px",
  },
  container: {
    backgroundColor: "#ffffff",
    margin: "0 auto",
    padding: "40px 32px",
    borderRadius: "12px",
    boxShadow: "0 4px 6px rgba(0, 0, 0, 0.1)",
    maxWidth: "600px",
  },
  title: {
    color: "#111827",
    fontSize: "28px",
    fontWeight: "700",
    textAlign: "center",
    margin: "0 0 24px",
    lineHeight: "1.3",
  },
  greeting: {
    color: "#374151",
    fontSize: "16px",
    margin: "0 0 12px",
    fontWeight: "500",
  },
  text: {
    color: "#6b7280",
    fontSize: "15px",
    lineHeight: "1.6",
    margin: "0 0 12px",
  },
  statsGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(3, 1fr)",
    gap: "12px",
    margin: "24px 0",
  },
  statCard: {
    backgroundColor: "#f9fafb",
    padding: "16px",
    borderRadius: "8px",
    border: "1px solid #e5e7eb",
    textAlign: "center",
  },
  statLabel: {
    color: "#9ca3af",
    fontSize: "12px",
    fontWeight: "500",
    textTransform: "uppercase",
    letterSpacing: "0.5px",
    margin: "0 0 8px",
  },
  statValue: {
    color: "#111827",
    fontSize: "24px",
    fontWeight: "700",
    margin: "0",
  },
  divider: {
    borderColor: "#e5e7eb",
    margin: "32px 0",
  },
  section: {
    margin: "24px 0",
  },
  sectionTitle: {
    color: "#111827",
    fontSize: "18px",
    fontWeight: "600",
    margin: "0 0 16px",
  },
  categoryRow: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    padding: "12px 16px",
    backgroundColor: "#f9fafb",
    borderRadius: "6px",
    marginBottom: "8px",
  },
  categoryName: {
    color: "#374151",
    fontSize: "14px",
    margin: "0",
    fontWeight: "500",
  },
  categoryAmount: {
    color: "#111827",
    fontSize: "14px",
    margin: "0",
    fontWeight: "600",
  },
  insightsSection: {
    backgroundColor: "#eff6ff",
    padding: "20px",
    borderRadius: "8px",
    border: "1px solid #dbeafe",
  },
  insightCard: {
    marginBottom: "12px",
  },
  insightText: {
    color: "#1e40af",
    fontSize: "14px",
    lineHeight: "1.6",
    margin: "0",
  },
  bullet: {
    color: "#3b82f6",
    fontWeight: "700",
    marginRight: "8px",
  },
  progressSection: {
    margin: "24px 0",
  },
  progressBar: {
    width: "100%",
    height: "12px",
    backgroundColor: "#e5e7eb",
    borderRadius: "6px",
    overflow: "hidden",
    marginBottom: "8px",
  },
  progressFill: {
    height: "100%",
    transition: "width 0.3s ease",
  },
  progressText: {
    color: "#6b7280",
    fontSize: "14px",
    textAlign: "center",
    margin: "0",
  },
  footer: {
    color: "#9ca3af",
    fontSize: "14px",
    textAlign: "center",
    margin: "32px 0 0",
    lineHeight: "1.6",
  },
  footerSmall: {
    fontSize: "12px",
    color: "#d1d5db",
  },
};
