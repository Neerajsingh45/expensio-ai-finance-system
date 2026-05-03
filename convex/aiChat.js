import { v } from "convex/values";
import { action, query, mutation } from "./_generated/server";
import { GoogleGenerativeAI } from "@google/generative-ai";
import { api } from "./_generated/api";

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

export const getChatHistory = query({
  args: { userId: v.id("users") },
  handler: async (ctx, args) => {
    const messages = await ctx.db
      .query("chatMessages")
      .withIndex("by_user", (q) => q.eq("userId", args.userId))
      .order("desc")
      .take(50);
    
    return messages.reverse();
  },
});

export const saveChatMessage = mutation({
  args: {
    userId: v.id("users"),
    message: v.string(),
    role: v.string(),
  },
  handler: async (ctx, args) => {
    await ctx.db.insert("chatMessages", {
      userId: args.userId,
      message: args.message,
      role: args.role,
      timestamp: Date.now(),
    });
  },
});

function formatCurrency(amount, currency = "INR") {
  const symbol = currency === "INR" ? "₹" : "$";
  return `${symbol}${Math.abs(amount).toFixed(2)}`;
}

export const askFinanceBot = action({
  args: {
    question: v.string(),
  },
  handler: async (ctx, args) => {
    try {
      console.log(`🤖 Processing: ${args.question}`);
      
      const currentUser = await ctx.runQuery(api.users.getCurrentUser);
      if (!currentUser) {
        return { success: false, response: "Please login first! 🔐" };
      }

      const currency = currentUser.currency || "INR";

      //  FETCH ALL FINANCIAL DATA (for complete context)
      const balances = await ctx.runQuery(api.dashboard.getUserBalances);
      const groups = await ctx.runQuery(api.dashboard.getUserGroups);
      const totalSpent = await ctx.runQuery(api.dashboard.getTotalSpent);
      const monthlySpending = await ctx.runQuery(api.dashboard.getMonthlySpending);

      //  Build comprehensive context
      let fullContext = `USER: ${currentUser.name}\nCURRENCY: ${currency}\n\n`;
      
      // Balance summary
      fullContext += `=== BALANCE SUMMARY ===\n`;
      fullContext += `Net Balance: ${formatCurrency(balances?.totalBalance || 0, currency)}\n`;
      fullContext += `You Owe: ${formatCurrency(balances?.youOwe || 0, currency)}\n`;
      fullContext += `You'll Receive: ${formatCurrency(balances?.youAreOwed || 0, currency)}\n\n`;

      // Who owes you
      if (balances?.oweDetails?.youAreOwedBy && balances.oweDetails.youAreOwedBy.length > 0) {
        fullContext += `WHO OWES YOU:\n`;
        balances.oweDetails.youAreOwedBy.forEach((p, i) => {
          fullContext += `${i+1}. ${p.name}: ${formatCurrency(p.amount, currency)}\n`;
        });
        fullContext += `\n`;
      }

      // Who you owe
      if (balances?.oweDetails?.youOwe && balances.oweDetails.youOwe.length > 0) {
        fullContext += `WHO YOU OWE:\n`;
        balances.oweDetails.youOwe.forEach((p, i) => {
          fullContext += `${i+1}. ${p.name}: ${formatCurrency(p.amount, currency)}\n`;
        });
        fullContext += `\n`;
      }

      // Spending stats
      fullContext += `=== SPENDING ===\n`;
      fullContext += `Total Spent: ${formatCurrency(totalSpent || 0, currency)}\n`;
      fullContext += `This Month: ${formatCurrency(monthlySpending || 0, currency)}\n\n`;

      //  Group details with category breakdown
      const allCategories = {};
      
      for (const group of (groups || [])) {
        try {
          const groupData = await ctx.runQuery(api.groups.getGroupExpenses, {
            groupId: group.id,
          });
          
          const details = await ctx.runQuery(api.groups.getGroupExpenseDetails, {
            groupId: group.id,
          });

          const userBalance = groupData.balances.find(b => b.id === currentUser._id);

          fullContext += `=== ${group.name.toUpperCase()} ===\n`;
          fullContext += `Members: ${group.memberCount}\n`;
          fullContext += `Your Balance: ${formatCurrency(group.balance, currency)} ${group.balance > 0 ? "(receive)" : "(owe)"}\n\n`;

          // Expenses
          fullContext += `Expenses:\n`;
          groupData.expenses.forEach((exp, i) => {
            const payer = groupData.userLookupMap[exp.paidByUserId];
            const userSplit = exp.splits.find(s => s.userId === currentUser._id);
            const yourShare = userSplit ? userSplit.amount : 0;
            const youPaid = exp.paidByUserId === currentUser._id;
            
            fullContext += `${i+1}. ${exp.description} - ${formatCurrency(exp.amount, currency)}\n`;
            fullContext += `   Paid by: ${payer?.name}${youPaid ? " (YOU)" : ""}\n`;
            fullContext += `   Your share: ${formatCurrency(yourShare, currency)}\n`;
            fullContext += `   Category: ${exp.category || "Other"}\n`;
          });

          // Category breakdown
          if (details.categoryBreakdown) {
            fullContext += `\nCategories:\n`;
            Object.entries(details.categoryBreakdown).forEach(([cat, amt]) => {
              const pct = ((amt / details.userTotalSpent) * 100).toFixed(1);
              fullContext += `• ${cat}: ${formatCurrency(amt, currency)} (${pct}%)\n`;
              allCategories[cat] = (allCategories[cat] || 0) + amt;
            });
          }

          // Who you owe in this group
          if (userBalance?.owes && userBalance.owes.length > 0) {
            fullContext += `\nYou owe in this group:\n`;
            userBalance.owes.forEach(debt => {
              const person = groupData.balances.find(b => b.id === debt.to);
              fullContext += `• ${person?.name}: ${formatCurrency(debt.amount, currency)}\n`;
            });
          }

          // Who owes you in this group
          if (userBalance?.owedBy && userBalance.owedBy.length > 0) {
            fullContext += `\nOwed to you in this group:\n`;
            userBalance.owedBy.forEach(credit => {
              const person = groupData.balances.find(b => b.id === credit.from);
              fullContext += `• ${person?.name}: ${formatCurrency(credit.amount, currency)}\n`;
            });
          }

          fullContext += `\n`;
        } catch (error) {
          console.log(`Error fetching ${group.name}:`, error);
        }
      }

      // Overall category summary
      if (Object.keys(allCategories).length > 0) {
        fullContext += `=== OVERALL CATEGORY SPENDING ===\n`;
        const sorted = Object.entries(allCategories).sort((a, b) => b[1] - a[1]);
        sorted.forEach(([cat, amt], i) => {
          fullContext += `${i+1}. ${cat}: ${formatCurrency(amt, currency)}\n`;
        });
      }

      //  SEND TO GEMINI with smart instructions
      const prompt = `You are Expensio AI - a friendly finance assistant.

${fullContext}

User Question: "${args.question}"

INSTRUCTIONS:
- Answer in natural Hinglish (Hindi + English mix)
- Be conversational, friendly, use emojis
- If asking about calculations, explain step-by-step with numbers
- If asking about categories, show breakdown
- If asking about people, mention specific amounts
- If asking about groups, explain their expenses
- Keep under 250 words
- Always cite actual numbers from the data above

Answer the user's question:`;

      let response = "";
      
      try {
        const model = genAI.getGenerativeModel({ 
          model: "gemini-2.5-flash-lite",
          generationConfig: { 
            temperature: 0.8, 
            maxOutputTokens: 800,
          },
        });

        const result = await model.generateContent(prompt);
        response = result.response?.text() || "";
      } catch (error) {
        console.error("Gemini error:", error);
        response = "Gemini temporarily unavailable. Try: 'balance summary' or 'kitna dena hai'";
      }

      //  Fallback if empty
      if (!response.trim()) {
        response = `Hey ${currentUser.name}! 👋 Main yeh samjha sakta hoon:\n\n`;
        response += `💡 Try:\n`;
        response += `• "Top spending category?"\n`;
        response += `• "Weekend Trip calculation?"\n`;
        response += `• "Kitna milega?"\n`;
        response += `• "Balance summary"\n`;
        response += `• "Alec ko kitna dena hai?"\n\n`;
        response += `Kuch aur specific puchho! 😊`;
      }

      // Save messages
      await ctx.runMutation(api.aiChat.saveChatMessage, {
        userId: currentUser._id,
        message: args.question,
        role: "user",
      });

      await ctx.runMutation(api.aiChat.saveChatMessage, {
        userId: currentUser._id,
        message: response,
        role: "assistant",
      });

      return { success: true, response };

    } catch (error) {
      console.error("❌ Error:", error);
      return { 
        success: false, 
        response: "Technical issue! Try again! 🔧" 
      };
    }
  },
});

export const clearChatHistory = mutation({
  args: { userId: v.id("users") },
  handler: async (ctx, args) => {
    const messages = await ctx.db
      .query("chatMessages")
      .withIndex("by_user", (q) => q.eq("userId", args.userId))
      .collect();

    for (const msg of messages) {
      await ctx.db.delete(msg._id);
    }

    return { success: true, deleted: messages.length };
  },
});
