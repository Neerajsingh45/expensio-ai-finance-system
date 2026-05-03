"use client";

import { api } from "@/convex/_generated/api";
import { useConvexQuery } from "@/hooks/use-convex-query";
import { useMutation } from "convex/react";

import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { PlusCircle, Users, ChevronRight } from "lucide-react";
import Link from "next/link";
import { ExpenseSummary } from "./components/expense-summary";
import { BalanceSummary } from "./components/balance-summary";
import { GroupList } from "./components/group-list";
import { RecentTransactions } from "./components/recent-transactions";
import { ArrowDownCircle, ArrowUpCircle, Scale } from "lucide-react";
import { motion } from "framer-motion";
import { PaymentReminderCard } from "./components/PaymentReminderCard";
import { GroupPaymentReminderCard } from "./components/GroupPaymentReminderCard";



import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { formatCurrency, formatCurrencyWithSign } from "@/lib/currency";

export default function Dashboard() {
  const { data: balances, isLoading: balancesLoading } = useConvexQuery(
    api.dashboard.getUserBalances
  );

  const { data: user, isLoading: userLoading } = useConvexQuery(
    api.users.getCurrentUser
  );

  const updateCurrencyMutation = useMutation(api.users.updateCurrency);

  const { data: groups, isLoading: groupsLoading } = useConvexQuery(
    api.dashboard.getUserGroups
  );

  const { data: totalSpent, isLoading: totalSpentLoading } = useConvexQuery(
    api.dashboard.getTotalSpent
  );

  const { data: monthlySpending, isLoading: monthlySpendingLoading } =
    useConvexQuery(api.dashboard.getMonthlySpending);

  const { data: recentTransactions, isLoading: recentTransactionsLoading } =
    useConvexQuery(api.dashboard.getRecentTransactions);



  const isLoading =
    balancesLoading ||
    groupsLoading ||
    totalSpentLoading ||
    monthlySpendingLoading ||
    recentTransactionsLoading ||
    userLoading;

  const handleCurrencyChange = async (newCurrency) => {
    try {
      await updateCurrencyMutation({ currency: newCurrency });
    } catch (error) {
      console.error("Failed to update currency:", error);
    }
  };


  return (
    <div className="container mx-auto py-6 space-y-6">
      {isLoading ? (
  <div className="space-y-6">
    {/* Animated Dashboard Header Skeleton */}
    <motion.div
      className="flex justify-between flex-col sm:flex-row sm:items-center gap-4"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.3 }}
    >
      <div className="h-10 w-48 bg-gray-200 rounded-lg animate-pulse" />
      <div className="flex items-center gap-3">
        <div className="h-10 w-32 bg-gray-200 rounded-lg animate-pulse" />
        <div className="h-10 w-32 bg-gray-200 rounded-lg animate-pulse" />
      </div>
    </motion.div>

    {/* Animated Skeleton Cards for Balance Overview */}
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
      {[1, 2, 3].map((i) => (
        <motion.div
          key={i}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: i * 0.1, duration: 0.4 }}
        >
          <div className="rounded-2xl border border-gray-100 bg-gradient-to-br from-gray-50 to-gray-100 shadow-sm h-32 overflow-hidden relative">
            <div className="absolute inset-0 bg-gradient-to-r from-gray-50 via-gray-200 to-gray-50 animate-[shimmer_2s_infinite]" />
          </div>
        </motion.div>
      ))}
    </div>

    {/* Lower Section Placeholder */}
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mt-6">
      <div className="lg:col-span-2 space-y-6">
        <div className="h-48 bg-gray-100 rounded-xl animate-pulse" />
        <div className="h-48 bg-gray-100 rounded-xl animate-pulse" />
      </div>
      <div className="space-y-6">
        <div className="h-48 bg-gray-100 rounded-xl animate-pulse" />
        <div className="h-64 bg-gray-100 rounded-xl animate-pulse" />
      </div>
    </div>
  </div>
) : (
  <>

    
         
          <div className="flex justify-between flex-col sm:flex-row sm:items-center gap-4">
            <h1 className="text-5xl gradient-title">Dashboard</h1>
            <div className="flex items-center gap-3">
              <Select
                value={user?.currency || "USD"}
                onValueChange={handleCurrencyChange}
              >
                <SelectTrigger className="w-32">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="USD">🇺🇸 USD</SelectItem>
                  <SelectItem value="INR">🇮🇳 INR</SelectItem>
                  <SelectItem value="EUR">🇪🇺 EUR</SelectItem>
                  <SelectItem value="GBP">🇬🇧 GBP</SelectItem>
                  <SelectItem value="JPY">🇯🇵 JPY</SelectItem>
                  <SelectItem value="AUD">🇦🇺 AUD</SelectItem>
                  <SelectItem value="CAD">🇨🇦 CAD</SelectItem>
                </SelectContent>
              </Select>
              <Button asChild>
                <Link href="/expenses/new">
                  <PlusCircle className="mr-2 h-4 w-4" />
                  Add expense
                </Link>
              </Button>
            </div>
          </div>


          

      {/* Balance Overview Cards */}
<div className="grid grid-cols-1 md:grid-cols-3 gap-4">
  {/* Net Balance Card */}
  <motion.div
    initial={{ opacity: 0, y: 10 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ duration: 0.4 }}
  >
    <Card className="rounded-2xl border border-gray-200 shadow-sm hover:shadow-md transition-all bg-gradient-to-br from-white to-green-50">
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-semibold text-gray-700">
          Net Balance (After Split)
          <p className="text-xs text-muted-foreground font-normal mt-1">
            Positive means you’ll receive, negative means you owe.
          </p>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="flex items-center gap-3 mt-1">
          <div
            className={`p-3 rounded-full ${
              balances?.totalBalance > 0
                ? "bg-green-100 text-green-600"
                : balances?.totalBalance < 0
                ? "bg-red-100 text-red-600"
                : "bg-gray-100 text-gray-600"
            }`}
          >
            <Scale className="h-5 w-5" />
          </div>
          <div>
            <div
              className={`text-2xl font-bold ${
                balances?.totalBalance > 0
                  ? "text-green-600"
                  : balances?.totalBalance < 0
                  ? "text-red-600"
                  : "text-gray-700"
              }`}
            >
              {formatCurrencyWithSign(balances?.totalBalance || 0, user?.currency)}
            </div>
            <p className="text-xs text-gray-500 mt-1">
              {balances?.totalBalance > 0
                ? "You are owed money"
                : balances?.totalBalance < 0
                ? "You owe money"
                : "All settled up"}
            </p>
          </div>
        </div>
      </CardContent>
    </Card>
  </motion.div>

  {/* Amount You’ll Receive */}
  <motion.div
    initial={{ opacity: 0, y: 10 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ delay: 0.1, duration: 0.4 }}
  >
    <Card className="rounded-2xl border border-gray-200 shadow-sm hover:shadow-md transition-all bg-gradient-to-br from-white to-emerald-50">
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-semibold text-gray-700">
          Amount You’ll Receive
          <p className="text-xs text-muted-foreground font-normal mt-1">
            Friends who owe you money
          </p>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="flex items-center gap-3 mt-1">
          <div className="p-3 rounded-full bg-green-100 text-green-600">
            <ArrowDownCircle className="h-5 w-5" />
          </div>
          <div>
            <div className="text-2xl font-bold text-green-600">
              {formatCurrency(balances?.youAreOwed || 0, user?.currency)}
            </div>
            <p className="text-xs text-gray-500 mt-1">
              From {balances?.oweDetails?.youAreOwedBy?.length || 0} friend(s)
            </p>
          </div>
        </div>
      </CardContent>
    </Card>
  </motion.div>

  {/* Amount You’ll Pay */}
  

  <motion.div
    initial={{ opacity: 0, y: 10 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ delay: 0.2, duration: 0.4 }}
  >
    <Card className="rounded-2xl border border-gray-200 shadow-sm hover:shadow-md transition-all bg-gradient-to-br from-white to-rose-50">
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-semibold text-gray-700">
          Amount You`ll Pay
          <p className="text-xs text-muted-foreground font-normal mt-1">
            What you owe to friends
          </p>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="flex items-center gap-3 mt-1">
          <div className="p-3 rounded-full bg-red-100 text-red-600">
            <ArrowUpCircle className="h-5 w-5" />
          </div>
          <div>
            <div className="text-2xl font-bold text-red-600">
              {formatCurrency(balances?.youOwe || 0, user?.currency)}
            </div>
            <p className="text-xs text-gray-500 mt-1">
              To {balances?.oweDetails?.youOwe?.length || 0} friend(s)
            </p>
          </div>
        </div>
      </CardContent>
    </Card>
  </motion.div>
</div>

          {/* Main dashboard content */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Left column */}
            <div className="lg:col-span-2 space-y-6">
              {/* Expense summary */}
              <ExpenseSummary
                monthlySpending={monthlySpending}
                totalSpent={totalSpent}
              />

              
   {/* Recent transactions */}
    <Card>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle>Recent Transactions</CardTitle>
          <Button variant="link" asChild className="p-0">
            <Link href="/transactions">
              See all
              <ChevronRight className="ml-1 h-4 w-4" />
            </Link>
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        <RecentTransactions
          transactions={recentTransactions}
          currency={user?.currency}
        />
      </CardContent>
    </Card>
  </div>

            {/* Right column */}
            <div className="space-y-6">
              
{/* Payment Reminder Cards - Side by side or stacked */}
<div >
  <PaymentReminderCard currency={user?.currency} />
  
</div>
<GroupPaymentReminderCard currency={user?.currency} />
              {/* Balance details */}
              <Card>
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between">
                    <CardTitle>Balance Details</CardTitle>
                    <Button variant="link" asChild className="p-0">
                      <Link href="/contacts">
                        View all
                        <ChevronRight className="ml-1 h-4 w-4" />
                      </Link>
                    </Button>
                  </div>
                </CardHeader>
                <CardContent>
                  <BalanceSummary
                    balances={balances}
                    currency={user?.currency}
                  />
                </CardContent>
              </Card>

              {/* Groups */}
              <Card>
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between">
                    <CardTitle>Your Groups</CardTitle>
                    <Button variant="link" asChild className="p-0">
                      <Link href="/contacts">
                        View all
                        <ChevronRight className="ml-1 h-4 w-4" />
                      </Link>
                    </Button>
                  </div>
                </CardHeader>
                <CardContent>
                  <GroupList groups={groups} currency={user?.currency} />
                </CardContent>
                <CardFooter>
                  <Button variant="outline" asChild className="w-full">
                    <Link href="/contacts?createGroup=true">
                      <Users className="mr-2 h-4 w-4" />
                      Create new group
                    </Link>
                  </Button>
                </CardFooter>
              </Card>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
