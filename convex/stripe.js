"use node";

import { action, internalAction } from "./_generated/server";
import { v } from "convex/values";
import { internal } from "./_generated/api";
import Stripe from "stripe";

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY, {
  apiVersion: "2024-11-20.acacia",
});

if (!process.env.STRIPE_SECRET_KEY) {
  console.warn("Warning: STRIPE_SECRET_KEY is not set in environment variables");
}

// Create Stripe customer for user
export const createCustomer = internalAction({
  args: {
    userId: v.id("users"),
    email: v.string(),
    name: v.string(),
  },
  handler: async (ctx, args) => {
    try {
      const customer = await stripe.customers.create({
        email: args.email,
        name: args.name,
        metadata: {
          convexUserId: args.userId,
        },
      });

      // Update user with Stripe customer ID
      await ctx.runMutation(internal.users.updateStripeCustomerId, {
        userId: args.userId,
        stripeCustomerId: customer.id,
      });

      return { customerId: customer.id };
    } catch (error) {
      console.error("Error creating Stripe customer:", error);
      throw new Error("Failed to create Stripe customer");
    }
  },
});

// Create checkout session for settlement payment
export const createSettlementCheckout = action({
  args: {
    settlementId: v.id("settlements"),
    amount: v.number(),
    receiverEmail: v.string(),
    receiverName: v.string(),
  },
  handler: async (ctx, args) => {
    const user = await ctx.runQuery(internal.users.getCurrentUser);

    try {
      // Get or create Stripe customer
      let stripeCustomerId = user.stripeCustomerId;
      
      if (!stripeCustomerId) {
        const result = await ctx.runAction(internal.stripe.createCustomer, {
          userId: user._id,
          email: user.email,
          name: user.name,
        });
        stripeCustomerId = result.customerId;
      }

      // Convert amount to USD for Stripe (Stripe only supports certain currencies for checkout)
      let amountInUSD = args.amount;
      const userCurrency = user.currency || "usd";
      
      // Simple currency conversion rates 
      const conversionRates = {
        usd: 1,
        inr: 0.012, // 1 INR ≈ 0.012 USD
        eur: 1.1,
        gbp: 1.27,
        cad: 0.73,
        aud: 0.65,
      };
      
      const rate = conversionRates[userCurrency.toLowerCase()] || 1;
      amountInUSD = args.amount * rate;
      
      // Stripe minimum is $0.50 (50 cents)
      if (amountInUSD < 0.5) {
        throw new Error(`Amount is too small. Minimum is $0.50 USD. Your amount converts to approximately $${amountInUSD.toFixed(2)}.`);
      }

      // Create checkout session
      const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
      const session = await stripe.checkout.sessions.create({
        customer: stripeCustomerId,
        payment_method_types: ["card"],
        line_items: [
          {
            price_data: {
              currency: "usd", // Always use USD for Stripe checkout
              product_data: {
                name: `Settlement Payment to ${args.receiverName}`,
                description: `Settling balance (${userCurrency.toUpperCase()} ${args.amount.toFixed(2)} ≈ USD ${amountInUSD.toFixed(2)})`,
              },
              unit_amount: Math.round(amountInUSD * 100), // Convert to cents
            },
            quantity: 1,
          },
        ],
        mode: "payment",
        success_url: `${appUrl}/settlements/success?session_id={CHECKOUT_SESSION_ID}`,
        cancel_url: `${appUrl}/settlements/cancel`,
        metadata: {
          settlementId: args.settlementId,
          payerId: user._id,
          originalAmount: args.amount.toString(),
          originalCurrency: userCurrency,
        },
      });

      // Update settlement with session ID
      await ctx.runMutation(internal.settlement.updateStripeSession, {
        settlementId: args.settlementId,
        sessionId: session.id,
        status: "pending",
      });

      return { url: session.url, sessionId: session.id };
    } catch (error) {
      console.error("Error creating checkout session:", error.message, error);
      throw new Error(`Failed to create payment session: ${error.message}`);
    }
  },
});

// Verify payment and update settlement
export const verifyPayment = action({
  args: {
    sessionId: v.string(),
  },
  handler: async (ctx, args) => {
    try {
      const session = await stripe.checkout.sessions.retrieve(args.sessionId);

      if (session.payment_status === "paid") {
        // Update settlement status
        await ctx.runMutation(internal.settlement.completeStripePayment, {
          sessionId: args.sessionId,
          paymentIntentId: session.payment_intent,
        });

        return { success: true, status: "paid" };
      }

      return { success: false, status: session.payment_status };
    } catch (error) {
      console.error("Error verifying payment:", error);
      throw new Error("Failed to verify payment");
    }
  },
});

// Handle Stripe webhook events
export const handleWebhook = internalAction({
  args: {
    signature: v.string(),
    payload: v.string(),
  },
  handler: async (ctx, args) => {
    try {
      const event = stripe.webhooks.constructEvent(
        args.payload,
        args.signature,
        process.env.STRIPE_WEBHOOK_SECRET
      );

      switch (event.type) {
        case "checkout.session.completed": {
          const session = event.data.object;
          
          if (session.metadata?.settlementId) {
            await ctx.runMutation(internal.settlement.updateStripeSession, {
              settlementId: session.metadata.settlementId,
              sessionId: session.id,
              status: "processing",
            });
          }
          break;
        }

        case "payment_intent.succeeded": {
          const paymentIntent = event.data.object;
          
          // Find settlement by payment intent
          const settlement = await ctx.runQuery(
            internal.settlement.getByPaymentIntent,
            { paymentIntentId: paymentIntent.id }
          );

          if (settlement) {
            await ctx.runMutation(internal.settlement.completeStripePayment, {
              sessionId: settlement.stripeSessionId,
              paymentIntentId: paymentIntent.id,
            });
          }
          break;
        }

        case "payment_intent.payment_failed": {
          const paymentIntent = event.data.object;
          
          const settlement = await ctx.runQuery(
            internal.settlement.getByPaymentIntent,
            { paymentIntentId: paymentIntent.id }
          );

          if (settlement) {
            await ctx.runMutation(internal.settlement.failStripePayment, {
              settlementId: settlement._id,
            });
          }
          break;
        }
      }

      return { success: true };
    } catch (error) {
      console.error("Webhook error:", error);
      return { success: false, error: error.message };
    }
  },
});



// Add this to your existing stripe.js file this is for the finance

// Create checkout session for transaction payment
// export const createTransactionCheckout = action({
//   args: {
//     amount: v.number(),
//     description: v.string(),
//     category: v.string(),
//     accountId: v.id("financeAccounts"),
//      // ✅ ADD: Payment method details
//     paymentMethodType: v.optional(v.string()), // "card" | "upi" | "bank"
//     paymentDetails: v.optional(v.any()),
    
    
//   },
//   handler: async (ctx, args) => {
//     const user = await ctx.runQuery(internal.users.getCurrentUser);

//     try {
//       // Get or create Stripe customer
//       let stripeCustomerId = user.stripeCustomerId;
      
//       if (!stripeCustomerId) {
//         const result = await ctx.runAction(internal.stripe.createCustomer, {
//           userId: user._id,
//           email: user.email,
//           name: user.name,
//         });
//         stripeCustomerId = result.customerId;
//       }

//         // ✅ Get user currency (default to INR for India)
//       const userCurrency = (user.currency || "inr").toLowerCase();
//       const amount = args.amount;
      
//       // ✅ Minimum amounts by currency (in main unit)
//       const minimumAmounts = {
//         usd: 0.50,
//         inr: 50,      // ₹50 minimum
//         eur: 0.50,
//         gbp: 0.30,
//         cad: 0.50,
//         aud: 0.50,
//       };
      
//       const minAmount = minimumAmounts[userCurrency] || 50;
      
//       if (amount < minAmount) {
//         const symbols = { usd: "$", inr: "₹", eur: "€", gbp: "£", cad: "$", aud: "$" };
//         const symbol = symbols[userCurrency] || "₹";
//         throw new Error(`Amount too small. Minimum is ${symbol}${minAmount}`);
//       }

//       const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
      
//       // ✅ Convert to smallest currency unit (paise for INR, cents for USD)
//       const amountInSmallestUnit = Math.round(amount * 100);
      
//       console.log(`Creating Stripe session: ${userCurrency.toUpperCase()} ${amount} (${amountInSmallestUnit} smallest unit)`);
      
//       const session = await stripe.checkout.sessions.create({
//         customer: stripeCustomerId,
//         payment_method_types: ["card"],
//         line_items: [
//           {
//             price_data: {
//               currency: userCurrency, // ✅ Use INR for India
//               product_data: {
//                 name: `${args.category} - ${args.description}`,
//                 description: `Transaction Payment`,
//               },
//               unit_amount: amountInSmallestUnit, // ✅ Amount in paise (for INR)
//             },
//             quantity: 1,
//           },
//         ],
//         mode: "payment",
//         success_url: `${appUrl}/finance/transactions/success?session_id={CHECKOUT_SESSION_ID}`,
//         cancel_url: `${appUrl}/finance/transactions/create`,
//         metadata: {
//           userId: user._id,
//           accountId: args.accountId,
//           category: args.category,
//           description: args.description,
//           originalAmount: amount.toString(),
//           originalCurrency: userCurrency,
//         },
//       });

//       console.log(`Stripe session created: ${session.id}`);
//       return { url: session.url, sessionId: session.id };
//     } catch (error) {
//       console.error("Error creating transaction checkout:", error.message);
//       throw new Error(`Failed to create payment: ${error.message}`);
//     }
//   },
// });

      // Convert amount to USD for Stripe
//       let amountInUSD = args.amount;
//       const userCurrency = user.currency || "usd";
      
//       const conversionRates = {
//         usd: 1,
//         inr: 0.012, // 1 INR ≈ 0.012 USD
//         eur: 1.1,
//         gbp: 1.27,
//         cad: 0.73,
//         aud: 0.65,
//       };
      
//       const rate = conversionRates[userCurrency.toLowerCase()] || 1;
//       amountInUSD = args.amount * rate;
      
//       // Stripe minimum is $0.50 (50 cents)
//       if (amountInUSD < 0.5) {
//         throw new Error(`Amount is too small. Minimum is $0.50 USD. Your amount converts to approximately $${amountInUSD.toFixed(2)}.`);
//       }

//       // Create checkout session
//       const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
//       const session = await stripe.checkout.sessions.create({
//         customer: stripeCustomerId,
//         payment_method_types: ["card"],
//         line_items: [
//           {
//             price_data: {
//               currency: "usd",
//               product_data: {
//                 name: `${args.category} - ${args.description}`,
//                 description: `Transaction payment (${userCurrency.toUpperCase()} ${args.amount.toFixed(2)} ≈ USD ${amountInUSD.toFixed(2)})`,
//               },
//               unit_amount: Math.round(amountInUSD * 100), // Convert to cents
//             },
//             quantity: 1,
//           },
//         ],
//         mode: "payment",
//         success_url: `${appUrl}/finance/transactions/success?session_id={CHECKOUT_SESSION_ID}`,
//         cancel_url: `${appUrl}/finance/transactions/create`,
//         metadata: {
//           userId: user._id,
//           accountId: args.accountId,
//           category: args.category,
//           description: args.description,
//           originalAmount: args.amount.toString(),
//           originalCurrency: userCurrency,
//         },
//       });

//       return { url: session.url, sessionId: session.id };
//     } catch (error) {
//       console.error("Error creating transaction checkout:", error.message);
//       throw new Error(`Failed to create payment session: ${error.message}`);
//     }
//   },
// });


// Create checkout session for transaction payment
export const createTransactionCheckout = action({
  args: {
    amount: v.number(),
    description: v.string(),
    category: v.string(),
    accountId: v.id("financeAccounts"),
    //  Payment method details
    paymentMethodType: v.optional(v.string()), // "card" | "upi" | "bank"
    paymentDetails: v.optional(v.any()),
    //  ADD
    isRecurring: v.optional(v.boolean()),
    recurringInterval: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const user = await ctx.runQuery(internal.users.getCurrentUser);

    try {
      // Get or create Stripe customer
      let stripeCustomerId = user.stripeCustomerId;
      
      if (!stripeCustomerId) {
        const result = await ctx.runAction(internal.stripe.createCustomer, {
          userId: user._id,
          email: user.email,
          name: user.name,
        });
        stripeCustomerId = result.customerId;
      }

      //  Get user currency (default to INR for India)
      const userCurrency = (user.currency || "inr").toLowerCase();
      const amount = args.amount;
      
      //  Minimum amounts by currency (in main unit)
      const minimumAmounts = {
        usd: 0.50,
        inr: 50,      // ₹50 minimum
        eur: 0.50,
        gbp: 0.30,
        cad: 0.50,
        aud: 0.50,
      };
      
      const minAmount = minimumAmounts[userCurrency] || 50;
      
      if (amount < minAmount) {
        const symbols = { usd: "$", inr: "₹", eur: "€", gbp: "£", cad: "$", aud: "$" };
        const symbol = symbols[userCurrency] || "₹";
        throw new Error(`Amount too small. Minimum is ${symbol}${minAmount}`);
      }

      const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
      
      //  Convert to smallest currency unit (paise for INR, cents for USD)
      const amountInSmallestUnit = Math.round(amount * 100);
      
      //  Determine payment method types
      let paymentMethodTypes = ["card"];
      const paymentMethodType = args.paymentMethodType || "card";
      
      // Note: UPI and NetBanking are not available in Stripe test mode
      // In production, you can enable these:
      // if (userCurrency === "inr") {
      //   if (paymentMethodType === "upi") {
      //     paymentMethodTypes = ["card", "upi"];
      //   } else if (paymentMethodType === "bank") {
      //     paymentMethodTypes = ["card", "netbanking"];
      //   }
      // }
      
      // ✅ Build product description with payment method info
      let productDescription = "Transaction Payment";
      if (args.paymentDetails) {
        if (paymentMethodType === "card" && args.paymentDetails.cardName) {
          productDescription += ` (Card: **** ${args.paymentDetails.cardLast4})`;
        } else if (paymentMethodType === "upi" && args.paymentDetails.upiId) {
          productDescription += ` (UPI: ${args.paymentDetails.upiId})`;
        } else if (paymentMethodType === "bank" && args.paymentDetails.accountHolder) {
          productDescription += ` (Bank: ${args.paymentDetails.ifscCode})`;
        }
      }
      
      console.log(`Creating Stripe session: ${userCurrency.toUpperCase()} ${amount} (${amountInSmallestUnit} smallest unit) - Payment Method: ${paymentMethodType}`);
      
      const session = await stripe.checkout.sessions.create({
        customer: stripeCustomerId,
        payment_method_types: paymentMethodTypes,
        line_items: [
          {
            price_data: {
              currency: userCurrency,
              product_data: {
                name: `${args.category} - ${args.description}`,
                description: productDescription,
              },
              unit_amount: amountInSmallestUnit,
            },
            quantity: 1,
          },
        ],
        mode: "payment",
        success_url: `${appUrl}/finance/transactions/success?session_id={CHECKOUT_SESSION_ID}`,
        cancel_url: `${appUrl}/finance/transactions/create`,
        metadata: {
          userId: user._id,
          accountId: args.accountId,
          category: args.category,
          description: args.description,
          originalAmount: amount.toString(),
          originalCurrency: userCurrency,
          // Store payment method info in metadata
          isRecurring: args.isRecurring ? "true" : "false",
          recurringInterval: args.recurringInterval || "",
          paymentMethodType: paymentMethodType,
          paymentDetails: args.paymentDetails ? JSON.stringify(args.paymentDetails) : undefined,
        },
      });

      console.log(`Stripe session created: ${session.id} (${paymentMethodType})`);
      return { url: session.url, sessionId: session.id };
    } catch (error) {
      console.error("Error creating transaction checkout:", error.message);
      throw new Error(`Failed to create payment: ${error.message}`);
    }
  },
});

// Verify transaction payment
// export const verifyTransactionPayment = action({
//   args: {
//     sessionId: v.string(),
//   },
//   handler: async (ctx, args) => {
//     try {
//       const session = await stripe.checkout.sessions.retrieve(args.sessionId);

//       if (session.payment_status === "paid") {
//         // Create the transaction
//         const metadata = session.metadata;
        
//         await ctx.runMutation(internal.finance.transactions.createPaidTransaction, {
//           accountId: metadata.accountId,
//           amount: parseFloat(metadata.originalAmount),
//           category: metadata.category,
//           description: metadata.description,
//           stripeSessionId: session.id,
//           stripePaymentIntentId: session.payment_intent,
//         });

//         return { success: true, status: "paid" };
//       }

//       return { success: false, status: session.payment_status };
//     } catch (error) {
//       console.error("Error verifying transaction payment:", error);
//       throw new Error("Failed to verify payment");
//     }
//   },
// });


// Verify transaction payment
export const verifyTransactionPayment = action({
  args: {
    sessionId: v.string(),
  },
  handler: async (ctx, args) => {
    try {
      const session = await stripe.checkout.sessions.retrieve(args.sessionId);

      if (session.payment_status === "paid") {
        // Create the transaction
        const metadata = session.metadata;

         
      const isRecurring = metadata.isRecurring === "true";
      const recurringInterval =
        metadata.recurringInterval && metadata.recurringInterval !== ""
          ? metadata.recurringInterval
          : undefined;
        
        // Parse payment details from metadata
        let paymentDetails = null;
        if (metadata.paymentDetails) {
          try {
            paymentDetails = JSON.parse(metadata.paymentDetails);
          } catch (e) {
            console.error("Error parsing payment details:", e);
          }
        }
        
        
        await ctx.runMutation(internal.finance.transactions.createPaidTransaction, {
          accountId: metadata.accountId,
          amount: parseFloat(metadata.originalAmount),
          category: metadata.category,
          description: metadata.description,
          stripeSessionId: session.id,
          stripePaymentIntentId: session.payment_intent,
           //  PASS recurring info
        isRecurring,
        recurringInterval,
          paymentMethod: metadata.paymentMethodType || "card", //  Changed field name
          upiId: paymentDetails?.upiId,
          upiTransactionId: session.payment_intent,
        });

        return { success: true, status: "paid" };
      }

      return { success: false, status: session.payment_status };
    } catch (error) {
      console.error("Error verifying transaction payment:", error);
      throw new Error("Failed to verify payment");
    }
  },
});


