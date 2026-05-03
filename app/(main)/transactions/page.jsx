"use client";

import { api } from "@/convex/_generated/api";
import { useConvexQuery } from "@/hooks/use-convex-query";
import { BarLoader } from "react-spinners";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { formatDistanceToNow } from "date-fns";
import { formatCurrency } from "@/lib/currency";

export default function TransactionsPage() {
  const { data: transactions, isLoading: transactionsLoading } = useConvexQuery(
    api.dashboard.getAllTransactions
  );

  const { data: user, isLoading: userLoading } = useConvexQuery(
    api.users.getCurrentUser
  );

  const isLoading = transactionsLoading || userLoading;

  const getCategoryIcon = (category) => {
    const icons = {
      Food: "🍔",
      Grocery: "🛒",
      Transport: "🚗",
      Entertainment: "🎬",
      Shopping: "🛍️",
      Bills: "💡",
      Travel: "✈️",
      Other: "📝",
    };
    return icons[category] || "📝";
  };

  return (
    <div className="container mx-auto py-6 space-y-6">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" asChild>
          <Link href="/dashboard">
            <ArrowLeft className="h-4 w-4" />
          </Link>
        </Button>
        <h1 className="text-5xl gradient-title">All Transactions</h1>
      </div>

      {isLoading ? (
        <div className="w-full py-12 flex justify-center">
          <BarLoader width={"100%"} color="#36d7b7" />
        </div>
      ) : (
        <Card>
          <CardHeader>
            <CardTitle>
              {transactions?.length || 0} Total Transactions
            </CardTitle>
          </CardHeader>
          <CardContent>
            {!transactions || transactions.length === 0 ? (
              <div className="text-center py-12 text-muted-foreground">
                <p>No transactions yet</p>
                <p className="text-sm mt-2">Start by adding your first expense</p>
              </div>
            ) : (
              <div className="space-y-3">
                {transactions.map((txn) => (
                  <div
                    key={txn.id}
                    className="flex items-center justify-between p-3 rounded-lg hover:bg-muted/50 transition-colors border"
                  >
                    <div className="flex items-center gap-3">
                      {/* Icon */}
                      <div
                        className={`w-10 h-10 rounded-full flex items-center justify-center text-lg ${
                          txn.type === "expense"
                            ? "bg-orange-100"
                            : "bg-green-100"
                        }`}
                      >
                        {txn.type === "expense"
                          ? getCategoryIcon(txn.category)
                          : "💸"}
                      </div>

                      {/* Details */}
                      <div>
                        <h3 className="font-semibold text-sm">
                          {txn.type === "expense"
                            ? txn.description
                            : "Settlement"}
                        </h3>
                        <p className="text-xs text-muted-foreground">
                          {txn.groupName || "Personal"} •{" "}
                          {txn.type === "expense"
                            ? `Split ${txn.splitType}`
                            : txn.note || "Payment"}
                        </p>
                        {txn.type === "expense" && (
                          <p className="text-xs text-muted-foreground mt-0.5">
                            {txn.youPaid
                              ? `You paid`
                              : `${txn.paidBy?.name || "Someone"} paid`}
                          </p>
                        )}
                        {txn.type === "settlement" && (
                          <p className="text-xs text-muted-foreground mt-0.5">
                            {txn.youPaid
                              ? `You sent to ${txn.receivedBy?.name}`
                              : `${txn.paidBy?.name} sent to you`}
                          </p>
                        )}
                      </div>
                    </div>

                    {/* Amount */}
                    <div className="text-right">
                      <p className="font-bold text-sm">
                        {formatCurrency(txn.amount, user?.currency)}
                      </p>
                      {txn.type === "expense" && (
                        <>
                          {txn.youOwe > 0 && (
                            <p className="text-xs text-red-600">
                              You owe {formatCurrency(txn.youOwe, user?.currency)}
                            </p>
                          )}
                          {txn.youLent > 0 && (
                            <p className="text-xs text-green-600">
                              You lent {formatCurrency(txn.youLent, user?.currency)}
                            </p>
                          )}
                        </>
                      )}
                      <p className="text-xs text-muted-foreground mt-0.5">
                        {formatDistanceToNow(txn.date, { addSuffix: true })}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
