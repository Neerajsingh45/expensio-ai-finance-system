"use server";

import { GoogleGenerativeAI } from "@google/generative-ai";

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

/* ============================================================
   HELPER: Build AI-SAFE Payload
   ------------------------------------------------------------
   - Prevents Gemini from using all-time totals incorrectly
   - Keeps structure predictable
============================================================ */
function buildAIPayload(data) {
  return {
    currency: data.currency || "INR",
    month: data.month,

    current_period: {
      income: data.income?.total ?? 0,
      expenses: data.expenses?.total ?? 0,
      categories: data.expenses?.categories ?? [],
    },

    budget: {
      monthly_limit: data.budget?.monthly_limit ?? 0,
      used: data.budget?.used ?? 0,
      remaining: data.budget?.remaining ?? 0,
    },

    // Optional but powerful
    historical_averages: data.historical_averages ?? {},
    recurring_patterns: data.recurring_patterns ?? {},
  };
}

/* 
   1️ GENERATE FINANCIAL INSIGHTS (CORE)
 */
export async function generateFinancialInsightsAction(rawData) {
  const data = buildAIPayload(rawData);

  const model = genAI.getGenerativeModel({
    model: "gemini-2.5-flash-lite",
    generationConfig: {
      responseMimeType: "application/json",
      temperature: 0.55,
      maxOutputTokens: 1800,
    },
  });

  const prompt = `
You are a Senior Financial Analyst inside a Personal Finance App.

 ABSOLUTE RULES (DO NOT BREAK):
- Use ONLY "current_period" numbers
- NEVER use lifetime or all-time totals
- If data is missing, say "insufficient data"
- Do NOT invent numbers
- Use Indian Rupees (₹)
- Be practical, realistic, and user-friendly

 INPUT DATA:
${JSON.stringify(data, null, 2)}

 YOUR TASKS:

1 Monthly Summary
- 2–3 sentences
- Mention income, expenses, and savings

2 Budget Health
- Compare expenses vs monthly_limit
- Alert if overspending or budget is unrealistic

3 Category Insights (3–5 insights)
- Focus on highest spending categories
- Mention ₹ amounts
- Highlight habits or patterns

4 Habitual & Subscription Detection
- Identify recurring or fixed expenses
- Mention likely subscriptions (WiFi, OTT, EMI, etc.)

5 Smart Saving Suggestions (3)
- Actionable
- Mention exact ₹ amounts

6 Recommended Monthly Budget
- Suggest a realistic budget based on spending behavior

7 Financial Health Score
- Score 0–100
- Short reasoning

8 Motivation Message
- 1 encouraging line

STRICT JSON OUTPUT:
{
  "monthly_summary": "",
  "budget_health": "",
  "category_insights": [],
  "habitual_expenses": [],
  "subscriptions_detected": [],
  "saving_tips": [],
  "recommended_budget": 0,
  "financial_health_score": {
    "score": 0,
    "reason": ""
  },
  "motivation": ""
}
`;

  try {
    const result = await model.generateContent(prompt);
    return {
      success: true,
      data: JSON.parse(result.response.text()),
    };
  } catch (error) {
    console.error("AI Insight Error:", error);
    return {
      success: false,
      data: {
        monthly_summary: "Unable to generate insights for this period.",
        budget_health: "",
        category_insights: [],
        habitual_expenses: [],
        subscriptions_detected: [],
        saving_tips: [],
        recommended_budget: 0,
        financial_health_score: {
          score: 0,
          reason: "Insufficient data",
        },
        motivation: "Keep tracking your expenses ",
      },
    };
  }
}

/* 
   2️ DETECT ANOMALIES
*/
export async function detectAnomaliesAction(rawData) {
  const data = buildAIPayload(rawData);

  const model = genAI.getGenerativeModel({
    model: "gemini-2.5-flash-lite",
    generationConfig: {
      responseMimeType: "application/json",
      temperature: 0.4,
      maxOutputTokens: 900,
    },
  });

  const prompt = `
You are a Financial Anomaly Detection Engine.

RULES:
- Use ONLY current_period
- Compare with historical_averages if present
- Ignore differences < ₹500
- Do NOT assume fraud
- Keep tone friendly

 INPUT:
${JSON.stringify(data, null, 2)}

 OUTPUT (STRICT JSON):
{
  "anomalies_detected": true/false,
  "anomalies": [
    {
      "category": "",
      "severity": "low/medium/high",
      "message": ""
    }
  ]
}
`;

  try {
    const result = await model.generateContent(prompt);
    return { success: true, data: JSON.parse(result.response.text()) };
  } catch (error) {
    console.error("Anomaly Error:", error);
    return {
      success: false,
      data: { anomalies_detected: false, anomalies: [] },
    };
  }
}

/* ============================================================
   3 PREDICT & RECOMMEND BUDGET
============================================================ */
export async function predictBudgetAction(rawData) {
  const data = buildAIPayload(rawData);

  const model = genAI.getGenerativeModel({
    model: "gemini-2.5-flash-lite",
    generationConfig: {
      responseMimeType: "application/json",
      temperature: 0.5,
      maxOutputTokens: 700,
    },
  });

  const prompt = `
You are a Budget Planning AI for Indian users.

RULES:
- Base prediction on current spending habits
- Compare with existing monthly budget
- If budget is unrealistic, explain politely
- Suggest a better monthly budget

 INPUT:
${JSON.stringify(data, null, 2)}

STRICT JSON OUTPUT:
// {
//   "predicted_spending": 0,
//   "current_budget": 0,
//   "recommended_budget": 0,
//   "risk_level": "safe/warning/high_risk",
//   "explanation": "",
//   "preventive_tips": []
// }
{
  "predicted_spending": 25000,
  "budget_limit": 2500,
  "risk_level": "safe/warning/high_risk",
  "explanation": "Next month you'll likely spend around ₹25,000. Your current monthly budget is ₹2,500, which seems quite low for your spending pattern. Let's work together to set a realistic budget and control expenses! 💪",
  "preventive_tips": [
    "Save ₹3,000 on groceries by buying from wholesale markets",
    "Cut dining out by ₹2,000 - home cooking is healthier too!"
  ]
}
`;

  try {
    const result = await model.generateContent(prompt);
    return { success: true, data: JSON.parse(result.response.text()) };
  } catch (error) {
    console.error("Budget Prediction Error:", error);
    return {
      success: false,
      data: {
        predicted_spending: 0,
        current_budget: data.budget.monthly_limit,
        recommended_budget: data.budget.monthly_limit,
        risk_level: "unknown",
        explanation: "Unable to predict budget",
        preventive_tips: [],
      },
    };
  }
}
