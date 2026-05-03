import { v } from "convex/values";
import { mutation, query } from "./_generated/server";

// Generate upload URL for file storage
export const generateUploadUrl = mutation({
  args: {},
  handler: async (ctx) => {
    return await ctx.storage.generateUploadUrl();
  },
});

// Create new receipt
export const createReceipt = mutation({
  args: {
    storageId: v.string(),
    userId: v.string(),
  },
  handler: async (ctx, { storageId, userId }) => {
    console.log('Creating receipt:', { storageId, userId });

    const receiptId = await ctx.db.insert("receipts", {
      userId,
      storageId,
      processingStatus: "pending",
      createdAt: Date.now(),
      updatedAt: Date.now(),
    });

    console.log('Receipt created:', receiptId);
    return receiptId;
  },
});

// Get all user receipts
export const getReceipts = query({
  args: { userId: v.string() },
  handler: async (ctx, { userId }) => {
    return await ctx.db
      .query("receipts")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .order("desc")
      .collect();
  },
});

// Get single receipt by ID
export const getReceiptById = query({
  args: { receiptId: v.id("receipts") },
  handler: async (ctx, { receiptId }) => {
    return await ctx.db.get(receiptId);
  },
});

// Get storage URL for file
export const getStorageUrl = query({
  args: { storageId: v.string() },
  handler: async (ctx, { storageId }) => {
    console.log('Getting storage URL for:', storageId);

    if (!storageId) {
      throw new Error('storageId is required');
    }

    try {
      const url = await ctx.storage.getUrl(storageId);
      console.log('Storage URL obtained:', !!url);

      if (!url) {
        throw new Error('Could not generate URL for storageId: ' + storageId);
      }

      return url;
    } catch (error) {
      console.error('Error getting storage URL:', error);
      throw error;
    }
  },
});

// Update receipt with extracted data
export const updateReceipt = mutation({
  args: {
    receiptId: v.id("receipts"),
    merchantName: v.optional(v.string()),
    address: v.optional(v.string()),
    contact: v.optional(v.string()),
    totalAmount: v.optional(v.number()),
    subtotal: v.optional(v.number()),
    taxAmount: v.optional(v.number()),
    discountAmount: v.optional(v.number()),
    paymentMethod: v.optional(v.string()),
    category: v.optional(v.string()),
    receiptNumber: v.optional(v.string()),
    transactionDate: v.optional(v.string()),
    items: v.optional(
      v.array(
        v.object({
          name: v.string(),
          price: v.number(),
          quantity: v.number(),
          totalPrice: v.number(),
        })
      )
    ),
    summary: v.optional(v.string()),
    processingStatus: v.optional(v.string()),
    errorMessage: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const { receiptId, ...updateData } = args;

    console.log("Updating receipt:", { receiptId, updates: Object.keys(updateData) });

    await ctx.db.patch(receiptId, {
      ...updateData,
      updatedAt: Date.now(),
    });

    return receiptId;
  },
});


// Delete receipt
export const deleteReceipt = mutation({
  args: { receiptId: v.id("receipts") },
  handler: async (ctx, { receiptId }) => {
    const receipt = await ctx.db.get(receiptId);

    if (receipt?.storageId) {
      await ctx.storage.delete(receipt.storageId);
    }

    await ctx.db.delete(receiptId);
  },
});
