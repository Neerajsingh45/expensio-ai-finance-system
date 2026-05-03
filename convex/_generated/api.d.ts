/* eslint-disable */
/**
 * Generated `api` utility.
 *
 * THIS CODE IS AUTOMATICALLY GENERATED.
 *
 * To regenerate, run `npx convex dev`.
 * @module
 */

import type * as aiChat from "../aiChat.js";
import type * as aiSettlement from "../aiSettlement.js";
import type * as contacts from "../contacts.js";
import type * as dashboard from "../dashboard.js";
import type * as email from "../email.js";
import type * as expenses from "../expenses.js";
import type * as finance_accounts from "../finance/accounts.js";
import type * as finance_aiInsights from "../finance/aiInsights.js";
import type * as finance_budgets from "../finance/budgets.js";
import type * as finance_dashboard from "../finance/dashboard.js";
import type * as finance_insights from "../finance/insights.js";
import type * as finance_receipt from "../finance/receipt.js";
import type * as finance_reports from "../finance/reports.js";
import type * as finance_seed from "../finance/seed.js";
import type * as finance_transactions from "../finance/transactions.js";
import type * as finance_upi from "../finance/upi.js";
import type * as groups from "../groups.js";
import type * as http from "../http.js";
import type * as inngest from "../inngest.js";
import type * as receipts from "../receipts.js";
import type * as seed from "../seed.js";
import type * as settlement from "../settlement.js";
import type * as stripe from "../stripe.js";
import type * as users from "../users.js";

import type {
  ApiFromModules,
  FilterApi,
  FunctionReference,
} from "convex/server";

/**
 * A utility for referencing Convex functions in your app's API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = api.myModule.myFunction;
 * ```
 */
declare const fullApi: ApiFromModules<{
  aiChat: typeof aiChat;
  aiSettlement: typeof aiSettlement;
  contacts: typeof contacts;
  dashboard: typeof dashboard;
  email: typeof email;
  expenses: typeof expenses;
  "finance/accounts": typeof finance_accounts;
  "finance/aiInsights": typeof finance_aiInsights;
  "finance/budgets": typeof finance_budgets;
  "finance/dashboard": typeof finance_dashboard;
  "finance/insights": typeof finance_insights;
  "finance/receipt": typeof finance_receipt;
  "finance/reports": typeof finance_reports;
  "finance/seed": typeof finance_seed;
  "finance/transactions": typeof finance_transactions;
  "finance/upi": typeof finance_upi;
  groups: typeof groups;
  http: typeof http;
  inngest: typeof inngest;
  receipts: typeof receipts;
  seed: typeof seed;
  settlement: typeof settlement;
  stripe: typeof stripe;
  users: typeof users;
}>;
declare const fullApiWithMounts: typeof fullApi;

export declare const api: FilterApi<
  typeof fullApiWithMounts,
  FunctionReference<any, "public">
>;
export declare const internal: FilterApi<
  typeof fullApiWithMounts,
  FunctionReference<any, "internal">
>;

export declare const components: {};
