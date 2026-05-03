"use server";

import { ConvexHttpClient } from "convex/browser";
import { api } from "@/convex/_generated/api";

const convex = new ConvexHttpClient(process.env.NEXT_PUBLIC_CONVEX_URL);

export async function createTransactionCheckout(transactionData) {
  try {
    const result = await convex.action(api.stripe.createTransactionCheckout, {
      amount: transactionData.amount,
      description: transactionData.description,
      category: transactionData.category,
      accountId: transactionData.accountId,
    });

    return result;
  } catch (error) {
    console.error("Error creating transaction checkout:", error);
    throw error;
  }
}
