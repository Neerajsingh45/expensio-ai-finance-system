"use client";

import { useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { api } from "@/convex/_generated/api";
import { useConvexQuery } from "@/hooks/use-convex-query";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { PlusCircle, ArrowLeftRight, ArrowLeft } from "lucide-react";
import { ExpenseList } from "@/components/expense-list";
import { formatCurrency } from "@/lib/currency";

import { SettlementList } from "@/components/settlements-list";
import { motion } from "framer-motion";

export default function PersonExpensesPage() {
  const params = useParams();
  const router = useRouter();
  const [activeTab, setActiveTab] = useState("expenses");

  const { data: userData, isLoading: userLoading } = useConvexQuery(
    api.users.getCurrentUser
  );

  const { data, isLoading } = useConvexQuery(
    api.expenses.getExpensesBetweenUsers,
    { userId: params.id }
  );

  // ---------- Loading skeleton (Framer Motion + Tailwind) ----------
  if (isLoading || userLoading) {
    return (
      <div className="container mx-auto py-12 max-w-4xl space-y-8">
        {/* Header skeleton */}
        <motion.div
          initial={{ opacity: 0, y: -6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35 }}
          className="flex justify-between items-center gap-4"
        >
          <div className="flex items-center gap-4">
            <div className="rounded-full bg-gray-200 h-16 w-16 animate-pulse" />
            <div className="space-y-2">
              <div className="h-6 w-64 bg-gray-200 rounded animate-pulse" />
              <div className="h-4 w-40 bg-gray-200 rounded animate-pulse" />
            </div>
          </div>

          <div className="flex gap-2">
            <div className="h-10 w-28 bg-gray-200 rounded-md animate-pulse" />
            <div className="h-10 w-28 bg-gray-200 rounded-md animate-pulse" />
          </div>
        </motion.div>

        {/* Balance card skeletons */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.05 }}
            className="lg:col-span-1"
          >
            <div className="h-28 rounded-2xl bg-gray-100 border border-gray-200 animate-pulse" />
          </motion.div>
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="lg:col-span-1"
          >
            <div className="h-28 rounded-2xl bg-gray-100 border border-gray-200 animate-pulse" />
          </motion.div>
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.15 }}
            className="lg:col-span-1"
          >
            <div className="h-28 rounded-2xl bg-gray-100 border border-gray-200 animate-pulse" />
          </motion.div>
        </div>

        {/* Tabs skeleton */}
        <div className="space-y-4">
          <div className="h-12 w-full bg-gray-100 rounded-xl animate-pulse" />
          <div className="space-y-4">
            {[...Array(4)].map((_, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 + i * 0.03 }}
                className="h-24 bg-gray-100 rounded-xl border border-gray-200 animate-pulse"
              />
            ))}
          </div>
        </div>
      </div>
    );
  }

  // ---------- Data after loaded ----------
  const otherUser = data?.otherUser;
  const expenses = data?.expenses || [];
  const settlements = data?.settlements || [];
  const balance = data?.balance || 0;

  return (
    <div className="container mx-auto py-6 max-w-4xl">
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
        className="mb-6"
      >
        <Button
          variant="outline"
          size="sm"
          className="mb-4"
          onClick={() => router.back()}
        >
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back
        </Button>

        <div className="flex flex-col sm:flex-row sm:items-center gap-4 justify-between">
          <div className="flex items-center gap-4">
            <motion.div
              layout
              whileHover={{ scale: 1.02 }}
              className="p-1 rounded-full bg-gradient-to-tr from-white to-slate-50"
            >
              <Avatar className="h-16 w-16">
                <AvatarImage src={otherUser?.imageUrl} />
                <AvatarFallback>
                  {otherUser?.name?.charAt(0) || "?"}
                </AvatarFallback>
              </Avatar>
            </motion.div>

            <div>
              <h1 className="text-4xl gradient-title">{otherUser?.name}</h1>
              <p className="text-muted-foreground">{otherUser?.email}</p>
            </div>
          </div>

          <div className="flex gap-2">
            <Button asChild variant="outline" className="shadow-sm hover:shadow">
              <Link href={`/settlements/user/${params.id}`}>
                <ArrowLeftRight className="mr-2 h-4 w-4" />
                Settle up
              </Link>
            </Button>
            <Button asChild className="shadow-sm hover:shadow">
              <Link href={`/expenses/new`}>
                <PlusCircle className="mr-2 h-4 w-4" />
                Add expense
              </Link>
            </Button>
          </div>
        </div>
      </motion.div>

      {/* Balance card */}
      <motion.div
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.05 }}
      >
        <Card className="mb-6 rounded-2xl border border-gray-200 shadow-sm hover:shadow-md transition-all bg-gradient-to-br from-white to-slate-50">
          <CardHeader className="pb-2">
            <CardTitle className="text-xl">Balance</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex justify-between items-center">
              <div>
                {balance === 0 ? (
                  <p className="text-gray-700">You are all settled up</p>
                ) : balance > 0 ? (
                  <p className="text-gray-700">
                    <span className="font-medium">{otherUser?.name}</span> owes you
                  </p>
                ) : (
                  <p className="text-gray-700">
                    You owe <span className="font-medium">{otherUser?.name}</span>
                  </p>
                )}
              </div>
              <div
                className={`text-2xl font-bold ${balance > 0 ? "text-green-600" : balance < 0 ? "text-red-600" : "text-gray-800"}`}
              >
                {formatCurrency(Math.abs(balance), userData?.currency)}
              </div>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* Tabs and content */}
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.08 }}>
        <Tabs
          defaultValue="expenses"
          value={activeTab}
          onValueChange={setActiveTab}
          className="space-y-4"
        >
          <TabsList className="grid w-full grid-cols-2 rounded-xl bg-muted/10 p-1 gap-2">
            <TabsTrigger value="expenses" className="data-[state=active]:bg-white data-[state=active]:shadow-sm">
              Expenses ({expenses.length})
            </TabsTrigger>
            <TabsTrigger value="settlements" className="data-[state=active]:bg-white data-[state=active]:shadow-sm">
              Settlements ({settlements.length})
            </TabsTrigger>
          </TabsList>

          <TabsContent value="expenses" className="space-y-4">
            <motion.div
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.12 }}
            >
              <ExpenseList
                expenses={expenses}
                showOtherPerson={false}
                otherPersonId={params.id}
                userLookupMap={{ [otherUser.id]: otherUser }}
                currency={userData?.currency}
              />
            </motion.div>
          </TabsContent>

          <TabsContent value="settlements" className="space-y-4">
            <motion.div
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.14 }}
            >
              <SettlementList
                settlements={settlements}
                userLookupMap={{ [otherUser.id]: otherUser }}
                currency={userData?.currency}
              />
            </motion.div>
          </TabsContent>
        </Tabs>
      </motion.div>
    </div>
  );
}
