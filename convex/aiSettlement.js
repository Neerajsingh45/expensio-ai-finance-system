import { query, action } from "./_generated/server";
import { v } from "convex/values";
import { internal } from "./_generated/api";

// Calculate optimal settlements using debt simplification algorithm
export const calculateOptimalSettlements = query({
  args: {
    groupId: v.optional(v.id("groups")),
    userId: v.optional(v.id("users")),
  },
  handler: async (ctx, args) => {
    const me = await ctx.runQuery(internal.users.getCurrentUser);

    let balances = {};
    let expenses = [];
    let settlements = [];
    let context = {};

    if (args.groupId) {
      // Group settlement calculation
      const group = await ctx.db.get(args.groupId);
      if (!group) throw new Error("Group not found");

      const isMember = group.members.some((m) => m.userId === me._id);
      if (!isMember) throw new Error("Not a group member");

      expenses = await ctx.db
        .query("expenses")
        .withIndex("by_group", (q) => q.eq("groupId", args.groupId))
        .collect();

      settlements = await ctx.db
        .query("settlements")
        .filter((q) => q.eq(q.field("groupId"), args.groupId))
        .collect();

      // Initialize balances for all members
      for (const member of group.members) {
        balances[member.userId] = 0;
      }

      context.type = "group";
      context.group = group;
    } else if (args.userId) {
      // 1-on-1 settlement calculation
      const other = await ctx.db.get(args.userId);
      if (!other) throw new Error("User not found");

      const myExpenses = await ctx.db
        .query("expenses")
        .withIndex("by_user_and_group", (q) =>
          q.eq("paidByUserId", me._id).eq("groupId", undefined)
        )
        .collect();

      const theirExpenses = await ctx.db
        .query("expenses")
        .withIndex("by_user_and_group", (q) =>
          q.eq("paidByUserId", other._id).eq("groupId", undefined)
        )
        .collect();

      expenses = [...myExpenses, ...theirExpenses].filter((exp) => {
        const involvesMe =
          exp.paidByUserId === me._id ||
          exp.splits.some((s) => s.userId === me._id);
        const involvesThem =
          exp.paidByUserId === other._id ||
          exp.splits.some((s) => s.userId === other._id);
        return involvesMe && involvesThem;
      });

      settlements = await ctx.db
        .query("settlements")
        .filter((q) =>
          q.and(
            q.eq(q.field("groupId"), undefined),
            q.or(
              q.and(
                q.eq(q.field("paidByUserId"), me._id),
                q.eq(q.field("receivedByUserId"), args.userId)
              ),
              q.and(
                q.eq(q.field("paidByUserId"), args.userId),
                q.eq(q.field("receivedByUserId"), me._id)
              )
            )
          )
        )
        .collect();

      balances[me._id] = 0;
      balances[args.userId] = 0;

      context.type = "user";
      context.otherUser = other;
    } else {
      throw new Error("Must provide either groupId or userId");
    }

    // Calculate balances from expenses
    for (const exp of expenses) {
      const payer = exp.paidByUserId;
      for (const split of exp.splits) {
        if (split.userId === payer || split.paid) continue;
        balances[payer] = (balances[payer] || 0) + split.amount;
        balances[split.userId] = (balances[split.userId] || 0) - split.amount;
      }
    }

    // Apply existing settlements
    for (const settlement of settlements) {
      balances[settlement.paidByUserId] -= settlement.amount;
      balances[settlement.receivedByUserId] += settlement.amount;
    }

    // Debt simplification algorithm
    const optimalTransactions = simplifyDebts(balances);

    // Get user details
    const userIds = new Set([
      ...Object.keys(balances),
      ...optimalTransactions.flatMap((t) => [t.from, t.to]),
    ]);

    const userDetails = {};
    for (const userId of userIds) {
      const user = await ctx.db.get(userId);
      if (user) {
        userDetails[userId] = {
          id: user._id,
          name: user.name,
          email: user.email,
          imageUrl: user.imageUrl,
        };
      }
    }

    return {
      optimalTransactions: optimalTransactions.map((t) => ({
        ...t,
        fromUser: userDetails[t.from],
        toUser: userDetails[t.to],
      })),
      currentBalances: balances,
      userDetails,
      context,
      savingsInfo: {
        originalTransactionCount: countOriginalTransactions(balances),
        optimizedTransactionCount: optimalTransactions.length,
      },
    };
  },
});

// Debt simplification - minimizes transactions
function simplifyDebts(balances) {
  const creditors = [];
  const debtors = [];

  for (const [userId, balance] of Object.entries(balances)) {
    if (balance > 0.01) {
      creditors.push({ userId, amount: balance });
    } else if (balance < -0.01) {
      debtors.push({ userId, amount: -balance });
    }
  }

  creditors.sort((a, b) => b.amount - a.amount);
  debtors.sort((a, b) => b.amount - a.amount);

  const transactions = [];
  let i = 0,
    j = 0;

  while (i < creditors.length && j < debtors.length) {
    const creditor = creditors[i];
    const debtor = debtors[j];
    const settleAmount = Math.min(creditor.amount, debtor.amount);

    if (settleAmount > 0.01) {
      transactions.push({
        from: debtor.userId,
        to: creditor.userId,
        amount: Math.round(settleAmount * 100) / 100,
      });
    }

    creditor.amount -= settleAmount;
    debtor.amount -= settleAmount;

    if (creditor.amount < 0.01) i++;
    if (debtor.amount < 0.01) j++;
  }

  return transactions;
}

function countOriginalTransactions(balances) {
  let count = 0;
  for (const balance of Object.values(balances)) {
    if (Math.abs(balance) > 0.01) count++;
  }
  return Math.max(1, Math.floor(count / 2));
}

// Get AI settlement advice using Gemini - CHANGED TO ACTION
export const getSettlementAdvice = action({
  args: {
    optimalTransactions: v.array(
      v.object({
        from: v.string(),
        to: v.string(),
        amount: v.number(),
        fromUser: v.object({
          id: v.string(),
          name: v.string(),
          email: v.string(),
          imageUrl: v.optional(v.string()),
        }),
        toUser: v.object({
          id: v.string(),
          name: v.string(),
          email: v.string(),
          imageUrl: v.optional(v.string()),
        }),
      })
    ),
    savingsInfo: v.object({
      originalTransactionCount: v.number(),
      optimizedTransactionCount: v.number(),
    }),
  },
  handler: async (ctx, args) => {
    const prompt = `You are a financial advisor helping users settle expenses efficiently.

Current Situation:
- Original transactions needed: ${args.savingsInfo.originalTransactionCount}
- Optimized transactions needed: ${args.savingsInfo.optimizedTransactionCount}
- Transactions saved: ${args.savingsInfo.originalTransactionCount - args.savingsInfo.optimizedTransactionCount}

Optimal Settlement Plan:
${args.optimalTransactions
  .map(
    (t, idx) =>
      `${idx + 1}. ${t.fromUser.name} pays ${t.toUser.name}: $${t.amount.toFixed(2)}`
  )
  .join("\n")}

Provide:
1. A brief explanation (2-3 sentences) of why this is optimal
2. One practical tip for smooth settlement

Format as JSON:
{
  "explanation": "your explanation",
  "tip": "your tip"
}`;

    try {
      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${process.env.GEMINI_API_KEY}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: {
              temperature: 0.7,
              maxOutputTokens: 500,
            },
          }),
        }
      );

      const data = await response.json();
      const aiText = data.candidates?.[0]?.content?.parts?.[0]?.text || "{}";

      const jsonMatch = aiText.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        const advice = JSON.parse(jsonMatch[0]);
        return {
          explanation:
            advice.explanation || "This is the optimal settlement plan.",
          tip:
            advice.tip ||
            "Use digital payment apps for quick transfers.",
          timestamp: Date.now(),
        };
      }

      return {
        explanation:
          "We've optimized your settlements to minimize transactions.",
        tip: "Consider settling larger amounts first.",
        timestamp: Date.now(),
      };
    } catch (error) {
      console.error("Gemini API error:", error);
      return {
        explanation:
          "This settlement plan minimizes the number of transactions needed.",
        tip: "Use UPI or payment apps for instant transfers.",
        timestamp: Date.now(),
      };
    }
  },
});
