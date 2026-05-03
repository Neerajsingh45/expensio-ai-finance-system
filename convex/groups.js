import { query } from "./_generated/server";
import { v } from "convex/values";
import { internal } from "./_generated/api";

export const getGroupOrMembers = query({
  args: {
    groupId: v.optional(v.id("groups")), // Optional - if provided, will return details for just this group
  },
  handler: async (ctx, args) => {
    // Use centralized getCurrentUser function
    const currentUser = await ctx.runQuery(internal.users.getCurrentUser);

    // Get all groups where the user is a member
    const allGroups = await ctx.db.query("groups").collect();
    const userGroups = allGroups.filter((group) =>
      group.members.some((member) => member.userId === currentUser._id)
    );

    // If a specific group ID is provided, only return details for that group
    if (args.groupId) {
      const selectedGroup = userGroups.find(
        (group) => group._id === args.groupId
      );

      if (!selectedGroup) {
        throw new Error("Group not found or you're not a member");
      }

      // Get all user details for this group's members
      const memberDetails = await Promise.all(
        selectedGroup.members.map(async (member) => {
          const user = await ctx.db.get(member.userId);
          if (!user) return null;

          return {
            id: user._id,
            name: user.name,
            email: user.email,
            imageUrl: user.imageUrl,
            role: member.role,
          };
        })
      );

      // Filter out any null values (in case a user was deleted)
      const validMembers = memberDetails.filter((member) => member !== null);

      // Return selected group with member details
      return {
        selectedGroup: {
          id: selectedGroup._id,
          name: selectedGroup.name,
          description: selectedGroup.description,
          createdBy: selectedGroup.createdBy,
          members: validMembers,
        },
        groups: userGroups.map((group) => ({
          id: group._id,
          name: group.name,
          description: group.description,
          memberCount: group.members.length,
        })),
      };
    } else {
      // Just return the list of groups without member details
      return {
        selectedGroup: null,
        groups: userGroups.map((group) => ({
          id: group._id,
          name: group.name,
          description: group.description,
          memberCount: group.members.length,
        })),
      };
    }
  },
});

// Get expenses for a specific group
export const getGroupExpenses = query({
  args: { groupId: v.id("groups") },
  handler: async (ctx, { groupId }) => {
    // Use centralized getCurrentUser function
    const currentUser = await ctx.runQuery(internal.users.getCurrentUser);

    const group = await ctx.db.get(groupId);
    if (!group) throw new Error("Group not found");

    if (!group.members.some((m) => m.userId === currentUser._id))
      throw new Error("You are not a member of this group");

    const expenses = await ctx.db
      .query("expenses")
      .withIndex("by_group", (q) => q.eq("groupId", groupId))
      .collect();

    const settlements = await ctx.db
      .query("settlements")
      .filter((q) => q.eq(q.field("groupId"), groupId))
      .collect();

    /* ----------  member map ---------- */
    const memberDetails = await Promise.all(
      group.members.map(async (m) => {
        const u = await ctx.db.get(m.userId);
        return { id: u._id, name: u.name, imageUrl: u.imageUrl, role: m.role };
      })
    );
    const ids = memberDetails.map((m) => m.id);

    /* ----------  ledgers ---------- */
    // total net balance (old behaviour)
    const totals = Object.fromEntries(ids.map((id) => [id, 0]));
    // pair‑wise ledger  debtor -> creditor -> amount
    const ledger = {};
    ids.forEach((a) => {
      ledger[a] = {};
      ids.forEach((b) => {
        if (a !== b) ledger[a][b] = 0;
      });
    });

    /* ----------  apply expenses ---------- */
    for (const exp of expenses) {
      const payer = exp.paidByUserId;
      for (const split of exp.splits) {
        if (split.userId === payer || split.paid) continue; // skip payer & settled
        const debtor = split.userId;
        const amt = split.amount;

        totals[payer] += amt;
        totals[debtor] -= amt;

        ledger[debtor][payer] += amt; // debtor owes payer
      }
    }

    /* ----------  apply settlements ---------- */
    for (const s of settlements) {
      // When someone pays a settlement, their total balance DECREASES (debt reduction)
      totals[s.paidByUserId] -= s.amount;        // payer's net balance decreases
      totals[s.receivedByUserId] += s.amount;    // receiver's net balance increases

      ledger[s.paidByUserId][s.receivedByUserId] -= s.amount; // they paid back
    }

    /* ----------  net the pair‑wise ledger ---------- */
    ids.forEach((a) => {
      ids.forEach((b) => {
        if (a >= b) return; // visit each unordered pair once
        const diff = ledger[a][b] - ledger[b][a];
        if (diff > 0) {
          ledger[a][b] = diff;
          ledger[b][a] = 0;
        } else if (diff < 0) {
          ledger[b][a] = -diff;
          ledger[a][b] = 0;
        } else {
          ledger[a][b] = ledger[b][a] = 0;
        }
      });
    });

    /* ----------  shape the response ---------- */
    const balances = memberDetails.map((m) => ({
      ...m,
      totalBalance: totals[m.id],
      owes: Object.entries(ledger[m.id])
        .filter(([, v]) => v > 0)
        .map(([to, amount]) => ({ to, amount })),
      owedBy: ids
        .filter((other) => ledger[other][m.id] > 0)
        .map((other) => ({ from: other, amount: ledger[other][m.id] })),
    }));

    const userLookupMap = {};
    memberDetails.forEach((member) => {
      userLookupMap[member.id] = member;
    });

    return {
      group: {
        id: group._id,
        name: group.name,
        description: group.description,
      },
      members: memberDetails,
      expenses,
      settlements,
      balances,
      userLookupMap,
    };
  },
});

//new smart settle suggestion 
export const getSmartSettlementSuggestion = query({
  args: { groupId: v.id("groups") },
  handler: async (ctx, { groupId }) => {
    const group = await ctx.db.get(groupId);
    if (!group) throw new Error("Group not found");

    const me = await ctx.runQuery(internal.users.getCurrentUser);
    if (!group.members.some((m) => m.userId === me._id))
      throw new Error("You are not a member of this group");

    const expenses = await ctx.db.query("expenses").withIndex("by_group", (q) =>
      q.eq("groupId", groupId)
    ).collect();

    const settlements = await ctx.db.query("settlements").filter((q) =>
      q.eq(q.field("groupId"), groupId)
    ).collect();

    // Initialize balances with zero for each member
    const balances = {};
    group.members.forEach((m) => {
      balances[m.userId] = 0;
    });

    // Calculate net balances
    expenses.forEach(exp => {
      const payer = exp.paidByUserId;
      exp.splits.forEach(split => {
        if (!split.paid && split.userId !== payer) {
          balances[payer] += split.amount;
          balances[split.userId] -= split.amount;
        }
      });
    });

    settlements.forEach(s => {
      balances[s.paidByUserId] -= s.amount;
      balances[s.receivedByUserId] += s.amount;
    });

    // Separate creditors and debtors
    const creditors = [];
    const debtors = [];

    Object.entries(balances).forEach(([userId, balance]) => {
      if (Math.abs(balance) < 0.01) return; // Ignore near-zero balances
      if (balance > 0) creditors.push({ userId, amount: balance });
      else debtors.push({ userId, amount: -balance });
    });

    // Return empty if no debts
    if (creditors.length === 0 || debtors.length === 0) return [];

    // Sort descending for consistent pairing
    creditors.sort((a, b) => b.amount - a.amount);
    debtors.sort((a, b) => b.amount - a.amount);

    const transactions = [];
    let i = 0;
    let j = 0;

    // Minimize transactions by matching largest debtor/creditor
    while (i < debtors.length && j < creditors.length) {
      const debtor = debtors[i];
      const creditor = creditors[j];
      const settledAmount = Math.min(debtor.amount, creditor.amount);

      transactions.push({
        from: debtor.userId,
        to: creditor.userId,
        amount: settledAmount
      });

      debtor.amount -= settledAmount;
      creditor.amount -= settledAmount;

      if (debtor.amount < 0.01) i++;
      if (creditor.amount < 0.01) j++;
    }

    // Fetch user names for display
    const userIds = Array.from(new Set(transactions.flatMap(t => [t.from, t.to])));
    const users = await Promise.all(userIds.map(uid => ctx.db.get(uid)));
    const userMap = {};
    users.forEach(u => { if (u) userMap[u._id] = u.name; });

    return transactions.map(t => ({
      fromName: userMap[t.from] || "Unknown",
      toName: userMap[t.to] || "Unknown",
      amount: parseFloat(t.amount.toFixed(2)),
    }));
  },
});

// NEW: Get detailed group expenses with categories
export const getGroupExpenseDetails = query({
  args: { groupId: v.id("groups") },
  handler: async (ctx, { groupId }) => {
    const currentUser = await ctx.runQuery(internal.users.getCurrentUser);
    
    const group = await ctx.db.get(groupId);
    if (!group) throw new Error("Group not found");

    const isMember = group.members.some(m => m.userId === currentUser._id);
    if (!isMember) throw new Error("Not a member of this group");

    const expenses = await ctx.db
      .query("expenses")
      .withIndex("by_group", (q) => q.eq("groupId", groupId))
      .collect();

    let userTotalSpent = 0;
    const categoryBreakdown = {};
    const userExpenses = [];

    for (const expense of expenses) {
      const userSplit = expense.splits.find(s => s.userId === currentUser._id);
      
      if (userSplit || expense.paidByUserId === currentUser._id) {
        const userAmount = userSplit ? userSplit.amount : 0;
        
        userTotalSpent += userAmount;
        
        const category = expense.category || "Other";
        categoryBreakdown[category] = (categoryBreakdown[category] || 0) + userAmount;
        
        userExpenses.push({
          description: expense.description,
          amount: userAmount,
          totalAmount: expense.amount,
          category: category,
          date: expense.date,
          paidBy: expense.paidByUserId,
          isPaidByUser: expense.paidByUserId === currentUser._id,
        });
      }
    }

    const sortedCategories = Object.entries(categoryBreakdown)
      .sort(([, a], [, b]) => b - a);
    
    const topCategory = sortedCategories[0];

    return {
      groupName: group.name,
      groupId: group._id,
      userTotalSpent,
      categoryBreakdown,
      topCategory: topCategory ? {
        name: topCategory[0],
        amount: topCategory[1],
        percentage: ((topCategory[1] / userTotalSpent) * 100).toFixed(1),
      } : null,
      userExpenses: userExpenses.sort((a, b) => b.date - a.date),
      totalExpenses: expenses.length,
      totalGroupSpending: expenses.reduce((sum, e) => sum + e.amount, 0),
    };
  },
});

// Get WHO current user owes in each group (CORRECT VERSION)
export const getUserGroupDebts = query({
  handler: async (ctx) => {
    try {
      const currentUser = await ctx.runQuery(internal.users.getCurrentUser);
      
      const allGroups = await ctx.db.query("groups").collect();
      const userGroups = allGroups.filter((group) =>
        group.members.some((member) => member.userId === currentUser._id)
      );

      const groupDebts = [];

      for (const group of userGroups) {
        const expenses = await ctx.db
          .query("expenses")
          .withIndex("by_group", (q) => q.eq("groupId", group._id))
          .collect();

        const settlements = await ctx.db
          .query("settlements")
          .filter((q) => q.eq(q.field("groupId"), group._id))
          .collect();

        const memberIds = group.members.map(m => m.userId);
        
        //  Build PAIRWISE ledger (same as getGroupExpenses)
        const ledger = {};
        memberIds.forEach((a) => {
          ledger[a] = {};
          memberIds.forEach((b) => {
            if (a !== b) ledger[a][b] = 0;
          });
        });

        // Apply expenses to pairwise ledger
        for (const exp of expenses) {
          const payer = exp.paidByUserId;
          for (const split of exp.splits) {
            if (split.userId === payer || split.paid) continue;
            const debtor = split.userId;
            ledger[debtor][payer] += split.amount; // debtor owes payer
          }
        }

        // Apply settlements
        for (const s of settlements) {
          ledger[s.paidByUserId][s.receivedByUserId] -= s.amount;
        }

        // Net the pairwise ledger
        memberIds.forEach((a) => {
          memberIds.forEach((b) => {
            if (a >= b) return;
            const diff = ledger[a][b] - ledger[b][a];
            if (diff > 0) {
              ledger[a][b] = diff;
              ledger[b][a] = 0;
            } else if (diff < 0) {
              ledger[b][a] = -diff;
              ledger[a][b] = 0;
            } else {
              ledger[a][b] = ledger[b][a] = 0;
            }
          });
        });

        //  Get who current user owes (from pairwise ledger)
        const owes = [];
        for (const [otherId, amount] of Object.entries(ledger[currentUser._id])) {
          if (amount > 0.01) {
            const owedUser = await ctx.db.get(otherId);
            owes.push({
              userId: otherId,
              name: owedUser?.name || "Unknown",
              amount: parseFloat(amount.toFixed(2)),
            });
          }
        }

        if (owes.length > 0) {
          const totalOwed = owes.reduce((sum, o) => sum + o.amount, 0);
          
          groupDebts.push({
            groupId: group._id,
            groupName: group.name,
            memberCount: group.members.length,
            totalOwed: parseFloat(totalOwed.toFixed(2)),
            owes,
          });
        }
      }

      return groupDebts;
    } catch (error) {
      console.log("Auth error in getUserGroupDebts:", error.message);
      return [];
    }
  },
});