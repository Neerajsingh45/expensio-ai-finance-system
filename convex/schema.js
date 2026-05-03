import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export default defineSchema({
  users: defineTable({
    name: v.string(),
    email: v.string(),
    tokenIdentifier: v.string(),
    imageUrl: v.optional(v.string()),
    currency: v.optional(v.string()), // "USD", "INR", etc. Default: "USD"
     stripeCustomerId: v.optional(v.string()), //  NEW: Stripe customer ID
  })
    .index("by_token", ["tokenIdentifier"])
    .index("by_email", ["email"])
    .index("by_stripe_customer", ["stripeCustomerId"]) // new stripe 
    .searchIndex("search_name", { searchField: "name" })
    .searchIndex("search_email", { searchField: "email" }),

  // Receipts - AI powered receipt scanning and storage
  receipts: defineTable({
    userId: v.string(),                // Clerk user ID
    storageId: v.string(),                 // File storage ID
    imageUrl: v.optional(v.string()),      // URL to uploaded file
    
    // Merchant Information
    merchantName: v.optional(v.string()),
    address: v.optional(v.string()),
    contact: v.optional(v.string()),
    category: v.optional(v.string()),      // Grocery, Electronics, etc
    
    // Amount Details
    totalAmount: v.optional(v.number()),
    subtotal: v.optional(v.number()),
    taxAmount: v.optional(v.number()),
    discountAmount: v.optional(v.number()),
    paymentMethod: v.optional(v.string()), // cash, card, upi, etc
    
    // Items with optional totalPrice
    items: v.optional(v.array(v.object({
      name: v.string(),
      quantity: v.number(),
      price: v.number(),
      totalPrice: v.optional(v.number()),
    }))),

    // Receipt Meta
    receiptNumber: v.optional(v.string()),
    transactionDate: v.optional(v.string()),
    
    // AI Generated
    summary: v.optional(v.string()),       // AI-generated summary

    // Status Tracking
    processingStatus: v.string(),          // pending | processing | completed | failed
    errorMessage: v.optional(v.string()),

    // Timestamps
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_user", ["userId"])
    .index("by_status", ["processingStatus"]),

  // Expenses
  expenses: defineTable({
    description: v.string(),
    amount: v.number(),
    category: v.optional(v.string()),
    date: v.number(), // timestamp
    paidByUserId: v.id("users"), // Reference to users table
    splitType: v.string(), // "equal", "percentage", "exact"
    splits: v.array(
      v.object({
        userId: v.id("users"), // Reference to users table
        amount: v.number(), // amount owed by this user
        paid: v.boolean(),
      })
    ),
    groupId: v.optional(v.id("groups")), // null for one-on-one expenses
    receiptId: v.optional(v.id("receipts")), // Link to receipt if scanned
    createdBy: v.id("users"), // Reference to users table
  })
    .index("by_group", ["groupId"])
    .index("by_user_and_group", ["paidByUserId", "groupId"])
    .index("by_date", ["date"]),

  // Settlements
  settlements: defineTable({
    amount: v.number(),
    note: v.optional(v.string()),
    date: v.number(), // timestamp
    paidByUserId: v.id("users"), // Reference to users table
    receivedByUserId: v.id("users"), // Reference to users table
    groupId: v.optional(v.id("groups")), // null for one-on-one settlements
    relatedExpenseIds: v.optional(v.array(v.id("expenses"))), // Which expenses this settlement covers
    createdBy: v.id("users"), // Reference to users table
        
    // NEW: Stripe payment fields
    paymentMethod: v.optional(v.string()), // "stripe" | "cash" | "other"
    stripePaymentIntentId: v.optional(v.string()),
    stripePaymentStatus: v.optional(v.string()), // "pending" | "processing" | "succeeded" | "failed"
    stripeSessionId: v.optional(v.string()),
  })
    .index("by_group", ["groupId"])
    .index("by_user_and_group", ["paidByUserId", "groupId"])
    .index("by_receiver_and_group", ["receivedByUserId", "groupId"])
    .index("by_date", ["date"])
    .index("by_stripe_session", ["stripeSessionId"]), // NEW stripe

  // Groups
  groups: defineTable({
    name: v.string(),
    description: v.optional(v.string()),
    createdBy: v.id("users"), // Reference to users table
    members: v.array(
      v.object({
        userId: v.id("users"), // Reference to users table
        role: v.string(), // "admin" or "member"
        joinedAt: v.number(),
      })
    ),
  }),

  // // Payouts (payment attempts via Cashfree)
  // payouts: defineTable({
  //   amount: v.number(),
  //   currency: v.string(), // e.g. "INR"
  //   status: v.string(), // "initiated" | "received" | "success" | "failed" | "pending" | "reversed"
  //   method: v.string(), // "BANK" | "UPI" | "WALLET"
  //   beneficiary: v.object({
  //     name: v.optional(v.string()),
  //     bankAccount: v.optional(v.string()),
  //     ifsc: v.optional(v.string()),
  //     vpa: v.optional(v.string()),
  //     phone: v.optional(v.string()),
  //     beneficiaryId: v.optional(v.string()),
  //   }),
  //   cfTransferId: v.optional(v.string()), // cashfree transfer id
  //   cfResponseRaw: v.optional(v.string()), // stringified response for debugging
  //   initiatedBy: v.id("users"),
  //   receivedBy: v.optional(v.id("users")), // optional — the receiving user id in your app
  //   relatedSettlementId: v.optional(v.id("settlements")),
  //   createdAt: v.number(),
  //   updatedAt: v.number(),
  // })
  //   .index("by_status", ["status"])
  //   .index("by_cfTransferId", ["cfTransferId"]),


   // NEW: payments table for incoming payment links
  payments: defineTable({
    amount: v.number(),
    currency: v.string(),
    purposeType: v.string(), // "settlement" | "expense"
    // purposeId can be a settlement id OR an expense id OR undefined (optional)
    purposeId: v.optional(v.union(v.id("settlements"), v.id("expenses"))),
    createdBy: v.id("users"),
    status: v.string(), // "CREATED" | "PAID" | "FAILED"
    cf_link_id: v.optional(v.string()),
    link_id: v.optional(v.string()),
    link_url: v.optional(v.string()),
    cf_response_raw: v.optional(v.string()),
    createdAt: v.number(),
    updatedAt: v.number(),
  }).index("by_status", ["status"]),

  
//chatbot
chatMessages: defineTable({
  userId: v.id("users"),
  message: v.string(),
  role: v.string(), // "user" or "assistant"
  timestamp: v.number(),
})
  .index("by_user", ["userId"])
  .index("by_timestamp", ["timestamp"]),


 // Personal Finance Tables
  financeAccounts: defineTable({
    name: v.string(),
    type: v.string(), // "CURRENT" | "SAVINGS"
    balance: v.number(), // Use number for monetary values in Convex
    isDefault: v.boolean(),
    userId: v.id("users"),
     // Bank details
    bankName: v.optional(v.string()),
    branchName: v.optional(v.string()),
    cardLast4: v.optional(v.string()),
  cardExpiry: v.optional(v.string()),
  cardholderName: v.optional(v.string()),
  
    createdAt: v.number(),
    updatedAt: v.number(),

  })
    .index("by_user", ["userId"])
    .index("by_user_default", ["userId", "isDefault"]),

  financeTransactions: defineTable({
    type: v.string(), // "INCOME" | "EXPENSE"
    amount: v.number(),
    description: v.optional(v.string()),
    date: v.number(), // timestamp
    category: v.string(),
    receiptUrl: v.optional(v.string()),
    isRecurring: v.boolean(),
    recurringInterval: v.optional(v.string()), // "DAILY" | "WEEKLY" | "MONTHLY" | "YEARLY"
    nextRecurringDate: v.optional(v.number()),
    lastProcessed: v.optional(v.number()),
    status: v.string(), // "PENDING" | "COMPLETED" | "FAILED"
    userId: v.id("users"),
    accountId: v.id("financeAccounts"),
    stripeSessionId: v.optional(v.string()),
    stripePaymentIntentId: v.optional(v.string()),
    paymentMethod: v.optional(v.string()), 
    
  upiId: v.optional(v.string()),
  upiTransactionId: v.optional(v.string()),
  createdAt: v.number(),
  updatedAt: v.number(),
  
  })
    .index("by_user", ["userId"])
    .index("by_account", ["accountId"])
    .index("by_user_date", ["userId", "date"])
    .index("by_recurring", ["isRecurring", "nextRecurringDate"])
    .index("by_stripe_session", ["stripeSessionId"]),

  financeBudgets: defineTable({
    amount: v.number(),
    lastAlertSent: v.optional(v.number()),
    userId: v.id("users"),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_user", ["userId"]),

     // ADD: AI Insights table
  aiInsights: defineTable({
    userId: v.string(),
    month: v.string(), // e.g., "January 2026"
    insights: v.any(), // Financial insights data
    anomalies: v.any(), // Anomalies data
    forecast: v.any(), // Budget forecast data
    generatedAt: v.number(), // Timestamp
  })
    .index("by_user", ["userId"])
    .index("by_user_month", ["userId", "month"]),
  
});


