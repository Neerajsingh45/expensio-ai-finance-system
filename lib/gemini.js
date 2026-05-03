
import { GoogleGenerativeAI } from '@google/generative-ai';

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

export async function extractReceiptData(base64Image, mimeType) {
  try {
    const model = genAI.getGenerativeModel({
      model: 'gemini-2.5-flash-lite',
      generationConfig: {
        responseMimeType: 'application/json',
        temperature: 0.2,
      },
    });

    const prompt = `You are an expert receipt analyzer. Carefully analyze this receipt image and extract ALL information.

Return ONLY valid JSON in this exact format (no markdown, no comments, just JSON):
{
  "merchantName": "full store name",
  "address": "complete address or empty string",
  "contact": "phone/email or empty string",
  "totalAmount": number,
  "subtotal": number,
  "taxAmount": number,
  "discountAmount": number,
  "paymentMethod": "cash/card/upi/online/unknown",
  "category": "Grocery/Food/Electronics/Clothing/Pharmacy/Education/Fuel/Other",
  "items": [
    {
      "name": "item name",
      "quantity": number,
      "price": number,
      "totalPrice": number
    }
  ],
  "receiptNumber": "receipt ID or empty string",
  "transactionDate": "YYYY-MM-DD format or empty string"
}

CRITICAL RULES:
- items MUST be an array (can be empty [])
- All amounts must be numbers
- If field is not visible, use empty string for strings, 0 for numbers, "unknown" for payment method
- Extract ALL items, don't summarize
- Be accurate with quantities and prices
- Return ONLY the JSON object, nothing else`;

    const response = await model.generateContent([
      { inlineData: { data: base64Image, mimeType } },
      { text: prompt },
    ]);

    const text = response.response.text();
    console.log('Raw response:', text);
    
    // Clean and parse JSON
    const cleanedText = text.replace(/``````/g, '').trim();
    const parsedData = JSON.parse(cleanedText);

    // Validate and set defaults
    parsedData.merchantName = parsedData.merchantName || 'Unknown Store';
    parsedData.address = parsedData.address || '';
    parsedData.contact = parsedData.contact || '';
    parsedData.totalAmount = Number(parsedData.totalAmount) || 0;
    parsedData.subtotal = Number(parsedData.subtotal) || 0;
    parsedData.taxAmount = Number(parsedData.taxAmount) || 0;
    parsedData.discountAmount = Number(parsedData.discountAmount) || 0;
    parsedData.paymentMethod = parsedData.paymentMethod || 'unknown';
    parsedData.category = parsedData.category || 'Other';
    parsedData.receiptNumber = parsedData.receiptNumber || '';
    parsedData.transactionDate = parsedData.transactionDate || '';
    
    // Ensure items is always an array
    if (!Array.isArray(parsedData.items)) {
      parsedData.items = [];
    }

    // Validate items
    parsedData.items = parsedData.items.map(item => ({
      name: item.name || 'Item',
      quantity: Number(item.quantity) || 1,
      price: Number(item.price) || 0,
      totalPrice: Number(item.totalPrice) || 0,
    }));

    // Calculate totalAmount if not set correctly
    if (parsedData.totalAmount === 0 && parsedData.items.length > 0) {
      parsedData.totalAmount = parsedData.items.reduce((sum, item) => sum + (item.totalPrice || 0), 0);
    }

    console.log('Extracted data:', parsedData);
    return parsedData;
  } catch (error) {
    console.error('Gemini extraction error:', error);
    throw new Error(`Failed to extract receipt: ${error.message}`);
  }
}

export async function generateReceiptSummary(merchantName, totalAmount, items) {
  try {
    const model = genAI.getGenerativeModel({
      model: 'gemini-2.5-flash-lite',
      generationConfig: {
        temperature: 0.8,
        maxOutputTokens: 300,
      },
    });

    // Ensure items is an array
    const itemArray = Array.isArray(items) ? items : [];
    
    const itemsText = itemArray
      .slice(0, 10) // Show first 10 items
      .map((item) => `• ${item.name} (${item.quantity}x @ ₹${item.price})`)
      .join('\n');

    const extraItems = itemArray.length > 10 ? `\n... and ${itemArray.length - 10} more items` : '';
    
    // Calculate spending level
    const spendingLevel = totalAmount > 5000 ? 'high-value' : totalAmount > 2000 ? 'moderate' : 'budget-friendly';

    const prompt = `You are a witty and insightful shopping assistant. Create an engaging receipt summary that feels personal and helpful.

RECEIPT DETAILS:
Store: ${merchantName}
Total Spent: ₹${totalAmount}
Item Count: ${itemArray.length}
Spending Level: ${spendingLevel}

ITEMS PURCHASED:
${itemsText}${extraItems}

YOUR TASK:
Write a 3-4 sentence summary that:
1. Opens with a fun observation about the shopping (e.g., "Great grocery haul!" or "Tech gadget shopping day!")
2. Mentions the total amount spent and what main categories were bought
3. Provides ONE practical money-saving tip relevant to their purchase
4. Ends with an encouraging note

TONE: Friendly, conversational, slightly humorous, helpful
STYLE: Natural and personal, like a friend commenting on your shopping

IMPORTANT: 
- Keep it SHORT and punchy (3-4 sentences maximum)
- Don't be preachy or annoying
- Use relevant emojis sparingly (max 2)
- Be specific to their purchase, not generic

Generate the summary now:`;

    const result = await model.generateContent(prompt);
    const summary = result.response.text().trim();
    
    console.log('Generated summary:', summary);
    return summary;
  } catch (error) {
    console.error('Summary generation error:', error);
    
    // Smart fallback summary
    const itemCount = (Array.isArray(items) ? items.length : 0) || 0;
    const fallback = `You shopped at ${merchantName} and spent ₹${totalAmount} on ${itemCount} items. Awesome job tracking your expenses! 💳`;
    
    console.log('Using fallback:', fallback);
    return fallback;
  }
}

export async function generateAdvancedAnalysis(receiptData) {
  try {
    if (!receiptData) {
      return 'No receipt data to analyze.';
    }

    const model = genAI.getGenerativeModel({
      model: 'gemini-2.5-flash-lite',
      generationConfig: {
        temperature: 0.7,
        maxOutputTokens: 250,
      },
    });

    const items = Array.isArray(receiptData.items) ? receiptData.items : [];
    
    // Analyze spending patterns
    const totalItems = items.length;
    const avgItemPrice = totalItems > 0 ? (receiptData.totalAmount / totalItems).toFixed(2) : 0;
    const highestItem = items.length > 0 ? Math.max(...items.map(i => i.totalPrice || 0)) : 0;
    const lowestItem = items.length > 0 ? Math.min(...items.map(i => i.totalPrice || 0).filter(p => p > 0)) : 0;

    const prompt = `You are a financial insights expert. Analyze this shopping receipt and provide insightful observations.

RECEIPT ANALYSIS:
Store: ${receiptData.merchantName}
Category: ${receiptData.category}
Total: ₹${receiptData.totalAmount}
Items: ${totalItems}
Average per Item: ₹${avgItemPrice}
Highest Item: ₹${highestItem}
Lowest Item: ₹${lowestItem}

Provide a 2-3 sentence insight that:
1. Analyzes the shopping pattern (e.g., balanced shopping, bulk purchase, targeted buy)
2. Comments on spending efficiency
3. Suggests one specific optimization tip

Make it constructive and non-judgmental. Be specific and actionable.`;

    const result = await model.generateContent(prompt);
    return result.response.text().trim();
  } catch (error) {
    console.error('Advanced analysis error:', error);
    return 'Analysis coming soon!';
  }
}

export async function generateBudgetInsight(receipts) {
  try {
    if (!receipts || receipts.length === 0) {
      return 'Upload more receipts to get budget insights!';
    }

    const model = genAI.getGenerativeModel({
      model: 'gemini-2.5-flash-lite',
      generationConfig: {
        temperature: 0.6,
        maxOutputTokens: 150,
      },
    });

    // Calculate spending stats
    const totalSpent = receipts.reduce((sum, r) => sum + (r.totalAmount || 0), 0);
    const avgPerReceipt = Math.round(totalSpent / receipts.length);
    const maxSpend = Math.max(...receipts.map(r => r.totalAmount || 0));
    const minSpend = Math.min(...receipts.map(r => r.totalAmount || 0).filter(a => a > 0));

    // Category analysis
    const categories = {};
    receipts.forEach(r => {
      if (r.category) {
        categories[r.category] = (categories[r.category] || 0) + 1;
      }
    });
    const topCategory = Object.entries(categories).sort((a, b) => b[1] - a[1])[0]?.[0] || 'Shopping';

    const prompt = `Analyze this spending data and provide an encouraging budget insight.

SPENDING DATA:
Total Receipts: ${receipts.length}
Total Spent: ₹${totalSpent}
Average Per Receipt: ₹${avgPerReceipt}
Highest: ₹${maxSpend}
Lowest: ₹${minSpend}
Top Category: ${topCategory}

Provide 2-3 sentences that:
1. Summarize their spending pattern
2. Identify a positive trend or area for optimization
3. Suggest ONE actionable budget tip

Be encouraging and supportive. Avoid judgment.`;

    const result = await model.generateContent(prompt);
    return result.response.text().trim();
  } catch (error) {
    console.error('Budget insight error:', error);
    return 'Keep tracking your expenses!';
  }
}
