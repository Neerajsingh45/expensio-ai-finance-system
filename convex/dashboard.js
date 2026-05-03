import { query, mutation } from "./_generated/server";
import { internal } from "./_generated/api";
import { v } from "convex/values";


export const getUserBalances = query({
  handler: async (ctx) => {
    const user = await ctx.runQuery(internal.users.getCurrentUser);

    // Get all expenses (1-to-1 AND groups)
    const allExpenses = await ctx.db.query("expenses").collect();
    const expenses = allExpenses.filter(
      (e) =>
        e.paidByUserId === user._id ||
        e.splits.some((s) => s.userId === user._id)
    );

    // Get all settlements (1-to-1 AND groups)
    const allSettlements = await ctx.db.query("settlements").collect();
    const settlements = allSettlements.filter(
      (s) =>
        s.paidByUserId === user._id || s.receivedByUserId === user._id
    );

    // Track balance with EVERY person
    const balanceByUser = {};
    let youOwe = 0;
    let youAreOwed = 0;

    // Initialize: Add all people from expenses
    for (const exp of expenses) {
      if (exp.paidByUserId === user._id) {
        for (const split of exp.splits) {
          if (split.userId !== user._id) {
            balanceByUser[split.userId] = balanceByUser[split.userId] ?? 0;
          }
        }
      } else {
        balanceByUser[exp.paidByUserId] = balanceByUser[exp.paidByUserId] ?? 0;
      }
    }

    // Initialize: Add all people from settlements
    for (const s of settlements) {
      if (s.paidByUserId === user._id) {
        balanceByUser[s.receivedByUserId] = balanceByUser[s.receivedByUserId] ?? 0;
      } else {
        balanceByUser[s.paidByUserId] = balanceByUser[s.paidByUserId] ?? 0;
      }
    }

    // Apply expenses - SAME logic as groups.js
    for (const exp of expenses) {
      const payer = exp.paidByUserId;
      for (const split of exp.splits) {
        if (split.userId === payer || split.paid) continue; // skip payer & settled
        const debtor = split.userId;
        const amt = split.amount;

        if (payer === user._id) {
          // User paid, others owe them
          balanceByUser[debtor] -= amt; // negative = they owe me
          youAreOwed += amt;
        } else if (debtor === user._id) {
          // User owes someone
          balanceByUser[payer] += amt; // positive = I owe them
          youOwe += amt;
        }
      }
    }

    // Apply settlements - settlements REDUCE the debt, not increase it
    for (const s of settlements) {
      if (s.paidByUserId === user._id) {
        // I paid them back - their debt to me DECREASES (becomes less negative)
        balanceByUser[s.receivedByUserId] -= s.amount;
      } else {
        // They paid me back - my debt to them DECREASES (becomes less positive)
        balanceByUser[s.paidByUserId] += s.amount;
      }
    }

    // RECALCULATE youOwe and youAreOwed from balanceByUser (most accurate)
    youOwe = 0;
    youAreOwed = 0;
    for (const [, balance] of Object.entries(balanceByUser)) {
      if (balance > 0) {
        youOwe += balance;  // positive = I owe them
      } else if (balance < 0) {
        youAreOwed += Math.abs(balance);  // negative = they owe me
      }
    }

    // Build lists for UI
    const youOweList = [];
    const youAreOwedByList = [];

    for (const [uid, balance] of Object.entries(balanceByUser)) {
      // Skip near-zero balances
      if (Math.abs(balance) < 0.01) continue;

      const counterpart = await ctx.db.get(uid);
      if (!counterpart) continue;

      const person = {
        userId: uid,
        name: counterpart.name ?? "Unknown",
        imageUrl: counterpart.imageUrl,
        amount: Math.abs(balance),
      };

      if (balance > 0) {
        youOweList.push(person);
      } else {
        youAreOwedByList.push(person);
      }
    }

    youOweList.sort((a, b) => b.amount - a.amount);
    youAreOwedByList.sort((a, b) => b.amount - a.amount);

    // Ensure non-negative values
    youOwe = Math.max(0, youOwe);
    youAreOwed = Math.max(0, youAreOwed);

    return {
      youOwe,
      youAreOwed,
      totalBalance: youAreOwed - youOwe,
      oweDetails: { youOwe: youOweList, youAreOwedBy: youAreOwedByList },
    };
  },
});

// Get total spent in the current year
export const getTotalSpent = query({
  handler: async (ctx) => {
    const user = await ctx.runQuery(internal.users.getCurrentUser);

    const currentYear = new Date().getFullYear();
    const startOfYear = new Date(currentYear, 0, 1).getTime();

    const expenses = await ctx.db
      .query("expenses")
      .withIndex("by_date", (q) => q.gte("date", startOfYear))
      .collect();

    const userExpenses = expenses.filter(
      (expense) =>
        expense.paidByUserId === user._id ||
        expense.splits.some((split) => split.userId === user._id)
    );

    let totalSpent = 0;
    userExpenses.forEach((expense) => {
      const userSplit = expense.splits.find(
        (split) => split.userId === user._id
      );
      if (userSplit) {
        totalSpent += userSplit.amount;
      }
    });

    return totalSpent;
  },
});

// Get monthly spending
export const getMonthlySpending = query({
  handler: async (ctx) => {
    const user = await ctx.runQuery(internal.users.getCurrentUser);

    const currentYear = new Date().getFullYear();
    const startOfYear = new Date(currentYear, 0, 1).getTime();

    const allExpenses = await ctx.db
      .query("expenses")
      .withIndex("by_date", (q) => q.gte("date", startOfYear))
      .collect();

    const userExpenses = allExpenses.filter(
      (expense) =>
        expense.paidByUserId === user._id ||
        expense.splits.some((split) => split.userId === user._id)
    );

    const monthlyTotals = {};

    for (let i = 0; i < 12; i++) {
      const monthDate = new Date(currentYear, i, 1);
      monthlyTotals[monthDate.getTime()] = 0;
    }

    userExpenses.forEach((expense) => {
      const date = new Date(expense.date);
      const monthStart = new Date(
        date.getFullYear(),
        date.getMonth(),
        1
      ).getTime();

      const userSplit = expense.splits.find(
        (split) => split.userId === user._id
      );
      if (userSplit) {
        monthlyTotals[monthStart] =
          (monthlyTotals[monthStart] || 0) + userSplit.amount;
      }
    });

    const result = Object.entries(monthlyTotals).map(([month, total]) => ({
      month: parseInt(month),
      total,
    }));

    result.sort((a, b) => a.month - b.month);

    return result;
  },
});

// Get groups for the current user
export const getUserGroups = query({
  handler: async (ctx) => {
    const user = await ctx.runQuery(internal.users.getCurrentUser);

    const allGroups = await ctx.db.query("groups").collect();

    const groups = allGroups.filter((group) =>
      group.members.some((member) => member.userId === user._id)
    );

    const enhancedGroups = await Promise.all(
      groups.map(async (group) => {
        const expenses = await ctx.db
          .query("expenses")
          .withIndex("by_group", (q) => q.eq("groupId", group._id))
          .collect();

        let balance = 0;

        expenses.forEach((expense) => {
          if (expense.paidByUserId === user._id) {
            expense.splits.forEach((split) => {
              if (split.userId !== user._id && !split.paid) {
                balance += split.amount;
              }
            });
          } else {
            const userSplit = expense.splits.find(
              (split) => split.userId === user._id
            );
            if (userSplit && !userSplit.paid) {
              balance -= userSplit.amount;
            }
          }
        });

        const settlements = await ctx.db
          .query("settlements")
          .filter((q) =>
            q.and(
              q.eq(q.field("groupId"), group._id),
              q.or(
                q.eq(q.field("paidByUserId"), user._id),
                q.eq(q.field("receivedByUserId"), user._id)
              )
            )
          )
          .collect();

        settlements.forEach((settlement) => {
          if (settlement.paidByUserId === user._id) {
            balance += settlement.amount;
          } else {
            balance -= settlement.amount;
          }
        });

        
        // ✅ CORRECTED: Calculate who user owes (ONLY if user owes in this group)
        const owes = [];
        
        // Only calculate individual debts if user has negative balance
        if (balance < 0) {
          const debtsMap = new Map();

          // Track who paid for expenses where user owes
          for (const exp of expenses) {
            if (exp.paidByUserId !== user._id) {
              const mySplit = exp.splits.find(
                (s) => s.userId === user._id && !s.paid
              );
              
              if (mySplit && mySplit.amount > 0) {
                const current = debtsMap.get(exp.paidByUserId) || 0;
                debtsMap.set(exp.paidByUserId, current + mySplit.amount);
              }
            }
          }

          // Subtract any settlements user made
          for (const s of settlements) {
            if (s.paidByUserId === user._id) {
              const current = debtsMap.get(s.receivedByUserId) || 0;
              debtsMap.set(s.receivedByUserId, Math.max(0, current - s.amount));
            }
          }

          // Convert to array
          for (const [userId, amount] of debtsMap.entries()) {
            if (amount > 0.01) {
              const owedUser = await ctx.db.get(userId);
              if (owedUser) {
                owes.push({
                  userId,
                  name: owedUser.name || "Unknown",
                  amount: parseFloat(amount.toFixed(2)),
                });
              }
            }
          }

          owes.sort((a, b) => b.amount - a.amount);
        }

        return {
          ...group,
          id: group._id,
          balance: parseFloat(balance.toFixed(2)),
          memberCount: group.members.length,
          owes,
        };
      })
    );

    return enhancedGroups;
  },
});

// Get recent transactions (expenses + settlements)
export const getRecentTransactions = query({
  handler: async (ctx) => {
    const user = await ctx.runQuery(internal.users.getCurrentUser);

    const expenses = (await ctx.db.query("expenses").collect()).filter(
      (e) =>
        e.paidByUserId === user._id ||
        e.splits.some((s) => s.userId === user._id)
    );

    const settlements = (await ctx.db.query("settlements").collect()).filter(
      (s) =>
        s.paidByUserId === user._id || s.receivedByUserId === user._id
    );

    // Get all users involved for names
    const userIds = new Set();
    expenses.forEach((e) => userIds.add(e.paidByUserId));
    settlements.forEach((s) => {
      userIds.add(s.paidByUserId);
      userIds.add(s.receivedByUserId);
    });

    const usersMap = {};
    for (const uid of userIds) {
      const userData = await ctx.db.get(uid);
      if (userData) usersMap[uid] = userData;
    }

    const expenseItems = expenses.map((e) => {
      const userSplit = e.splits.find((s) => s.userId === user._id);
      const paidByUser = usersMap[e.paidByUserId];
      return {
        id: e._id,
        type: "expense",
        description: e.description,
        category: e.category || "Other",
        amount: e.amount,
        date: e.date,
        paidByUserId: e.paidByUserId,
        paidBy: paidByUser
          ? { name: paidByUser.name, imageUrl: paidByUser.imageUrl }
          : null,
        youPaid: e.paidByUserId === user._id,
        youOwe: userSplit?.amount || 0,
        youLent: e.paidByUserId === user._id ? userSplit?.amount || 0 : 0,
        splitType: e.splitType,
      };
    });

    const settlementItems = settlements.map((s) => {
      const paidByUser = s.paidByUserId === user._id;
      const paidByUserData = usersMap[s.paidByUserId];
      const receivedByUserData = usersMap[s.receivedByUserId];
      return {
        id: s._id,
        type: "settlement",
        amount: s.amount,
        date: s.date,
        paidByUserId: s.paidByUserId,
        paidBy: paidByUserData
          ? { name: paidByUserData.name, imageUrl: paidByUserData.imageUrl }
          : null,
        receivedByUserId: s.receivedByUserId,
        receivedBy: receivedByUserData
          ? { name: receivedByUserData.name, imageUrl: receivedByUserData.imageUrl }
          : null,
        youPaid: paidByUser,
        note: s.note || "Payment",
      };
    });

    const combined = [...expenseItems, ...settlementItems];
    combined.sort((a, b) => b.date - a.date);

    return combined.slice(0, 9);
  },
});


// Get ALL transactions (not limited to 10)
export const getAllTransactions = query({
  handler: async (ctx) => {
    const user = await ctx.runQuery(internal.users.getCurrentUser);

    const expenses = (await ctx.db.query("expenses").collect()).filter(
      (e) =>
        e.paidByUserId === user._id ||
        e.splits.some((s) => s.userId === user._id)
    );

    const settlements = (await ctx.db.query("settlements").collect()).filter(
      (s) =>
        s.paidByUserId === user._id || s.receivedByUserId === user._id
    );

    // Get all users involved for names
    const userIds = new Set();
    expenses.forEach((e) => userIds.add(e.paidByUserId));
    settlements.forEach((s) => {
      userIds.add(s.paidByUserId);
      userIds.add(s.receivedByUserId);
    });

    const usersMap = {};
    for (const uid of userIds) {
      const userData = await ctx.db.get(uid);
      if (userData) usersMap[uid] = userData;
    }

    const expenseItems = expenses.map((e) => {
      const userSplit = e.splits.find((s) => s.userId === user._id);
      const paidByUser = usersMap[e.paidByUserId];
      return {
        id: e._id,
        type: "expense",
        description: e.description,
        category: e.category || "Other",
        amount: e.amount,
        date: e.date,
        paidByUserId: e.paidByUserId,
        paidBy: paidByUser
          ? { name: paidByUser.name, imageUrl: paidByUser.imageUrl }
          : null,
        youPaid: e.paidByUserId === user._id,
        youOwe: userSplit?.amount || 0,
        youLent: e.paidByUserId === user._id ? userSplit?.amount || 0 : 0,
        splitType: e.splitType,
      };
    });

    const settlementItems = settlements.map((s) => {
      const paidByUser = s.paidByUserId === user._id;
      const paidByUserData = usersMap[s.paidByUserId];
      const receivedByUserData = usersMap[s.receivedByUserId];
      return {
        id: s._id,
        type: "settlement",
        amount: s.amount,
        date: s.date,
        paidByUserId: s.paidByUserId,
        paidBy: paidByUserData
          ? { name: paidByUserData.name, imageUrl: paidByUserData.imageUrl }
          : null,
        receivedByUserId: s.receivedByUserId,
        receivedBy: receivedByUserData
          ? { name: receivedByUserData.name, imageUrl: receivedByUserData.imageUrl }
          : null,
        youPaid: paidByUser,
        note: s.note || "Payment",
      };
    });

    const combined = [...expenseItems, ...settlementItems];
    combined.sort((a, b) => b.date - a.date);

    return combined; // Return ALL transactions, not just first 10
  },
});



