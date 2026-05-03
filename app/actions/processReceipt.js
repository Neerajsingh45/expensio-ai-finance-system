'use server';

import { extractReceiptData, generateReceiptSummary } from '@/lib/gemini';
import { mapGeminiCategoryToAppCategory } from '@/lib/category-mapper';

export async function processReceiptAction(fileUrl, receiptId) {
  console.log(`[${receiptId}] Starting Server Action processing`);

  try {
    if (!fileUrl) {
      throw new Error('fileUrl is required');
    }

    const fullUrl = fileUrl.startsWith('http') 
      ? fileUrl 
      : `${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}${fileUrl}`;

    console.log(`[${receiptId}] Fetching from: ${fullUrl}`);

    const response = await fetch(fullUrl, {
      headers: {
        'User-Agent': 'Mozilla/5.0',
      },
    });

    if (!response.ok) {
      throw new Error(`Failed to fetch file: HTTP ${response.status}`);
    }

    const buffer = await response.arrayBuffer();
    const base64Image = Buffer.from(buffer).toString('base64');
    const mimeType = response.headers.get('content-type') || 'image/jpeg';

    // Extract with Gemini
    console.log(`[${receiptId}] Calling Gemini...`);
    const extractedData = await extractReceiptData(base64Image, mimeType);

    //  MAP CATEGORY HERE (pass both category and merchant name)
    const mappedCategory = mapGeminiCategoryToAppCategory(
      extractedData?.category,
      extractedData?.merchantName
    );

    console.log(`[${receiptId}]  Original: "${extractedData?.category}" → Mapped: "${mappedCategory}"`);

    // Generate summary
    const smartSummary = await generateReceiptSummary(
      extractedData?.merchantName,
      extractedData?.totalAmount,
      extractedData?.items || []
    );

    return {
      success: true,
      data: {
        ...extractedData,
        category: mappedCategory, //  Use mapped category
        summary: smartSummary,
      },
    };
  } catch (error) {
    console.error(`[${receiptId}] Error processing receipt:`, error.message);
    throw error;
  }
}
