import { GoogleGenerativeAI } from "@google/generative-ai";

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

// 1️ Generate Financial Insights
export async function generateFinancialInsights(data) {
  const model = genAI.getGenerativeModel({
    model: "gemini-2.5-flash-lite",
    generationConfig: {
      responseMimeType: "application/json",
      temperature: 0.7,
      maxOutputTokens: 1500,
    },
  });

  const prompt = `You are an expert Financial Analyst AI embedded inside a Personal Finance Management Web Application.

 INPUT DATA:
${JSON.stringify(data, null, 2)}

 YOUR OBJECTIVES:
Analyze the data and generate insights with these sections:

1 Monthly Financial Summary (2-3 sentences)
2 Budget & Overspending Alerts (array of alert messages)
3 Category-Level Insights (array of category insights)
4 Month-over-Month Trend Analysis (1-2 sentences)
5 Smart Saving Suggestions (3 actionable tips)
6 Financial Health Score (0-100 with reason)
7 Motivation Message (1 short line)

 OUTPUT FORMAT (STRICT JSON):
{
  "monthly_summary": "",
  "alerts": [],
  "category_insights": [],
  "trend_analysis": "",
  "saving_tips": [],
  "financial_health_score": {
    "score": 0,
    "reason": ""
  },
  "motivation": ""
}

 RULES:
- Do NOT mention that you are an AI
- Keep tone professional, friendly, and concise
- Use INR currency symbol ₹
- Be specific and actionable`;

  try {
    const result = await model.generateContent(prompt);
    const text = result.response.text();
    return JSON.parse(text);
  } catch (error) {
    console.error("Error generating insights:", error);
    return {
      monthly_summary: "Unable to generate insights at this time.",
      alerts: [],
      category_insights: [],
      trend_analysis: "",
      saving_tips: [],
      financial_health_score: { score: 0, reason: "Insufficient data" },
      motivation: "Keep tracking your expenses!",
    };
  }
}

// 2️ Detect Anomalies
export async function detectAnomalies(data) {
  const model = genAI.getGenerativeModel({
    model: "gemini-2.5-flash-lite",
    generationConfig: {
      responseMimeType: "application/json",
      temperature: 0.5,
      maxOutputTokens: 800,
    },
  });

  const anomalyData = {
    currency: data.currency,
    current_month: {
      month: data.month,
      total_spent: data.expenses.total,
      transactions: data.current_month_transactions,
    },
    historical_averages: data.historical_averages,
  };

  const prompt = `You are a Financial Anomaly Detection Engine.
Identify abnormal spending behavior using historical comparison.

 INPUT DATA:
${JSON.stringify(anomalyData, null, 2)}

 TASKS:
1 Flag transactions or categories if:
   - Transaction amount > 2× category average, OR
   - Category total deviates significantly from historical average

2 Severity levels: low, medium, high

 OUTPUT FORMAT (STRICT JSON):
{
  "anomalies_detected": true/false,
  "anomalies": [
    {
      "type": "category" or "transaction",
      "category": "",
      "severity": "low/medium/high",
      "message": ""
    }
  ]
}

 RULES:
- Do NOT assume fraud
- Keep language neutral and informative`;

  try {
    const result = await model.generateContent(prompt);
    const text = result.response.text();
    return JSON.parse(text);
  } catch (error) {
    console.error("Error detecting anomalies:", error);
    return {
      anomalies_detected: false,
      anomalies: [],
    };
  }
}

// 3️ Predict Budget
export async function predictBudget(data) {
  const model = genAI.getGenerativeModel({
    model: "gemini-2.5-flash-lite",
    generationConfig: {
      responseMimeType: "application/json",
      temperature: 0.6,
      maxOutputTokens: 600,
    },
  });

  const budgetData = {
    currency: data.currency,
    historical_monthly_spending: data.previous_months_summary,
    current_budget_limit: data.budget.monthly_limit,
  };

  const prompt = `You are an AI Budget Forecasting Engine.
Predict next month's spending and assess budget overrun risk.

 INPUT DATA:
${JSON.stringify(budgetData, null, 2)}

 TASKS:
1 Predict next month spending using trend logic
2 Classify risk: safe, warning, high_risk
3 Give 2 preventive tips if needed

 OUTPUT FORMAT (STRICT JSON):
{
  "predicted_spending": 0,
  "budget_limit": 0,
  "risk_level": "",
  "explanation": "",
  "preventive_tips": []
}

 RULES:
- Use simple language
- Be realistic, not over-promising`;

  try {
    const result = await model.generateContent(prompt);
    const text = result.response.text();
    return JSON.parse(text);
  } catch (error) {
    console.error("Error predicting budget:", error);
    return {
      predicted_spending: 0,
      budget_limit: budgetData.current_budget_limit,
      risk_level: "unknown",
      explanation: "Unable to generate prediction",
      preventive_tips: [],
    };
  }
}
