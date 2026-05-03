"use client";

import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Users, DollarSign, CheckCircle, User } from "lucide-react";
import { formatCurrency } from "@/lib/currency";
import { motion } from "framer-motion";
import Link from "next/link";

export function GroupPaymentReminderCard({ currency = "INR" }) {
  const currentUser = useQuery(api.users.getCurrentUser);
  const groupDebts = useQuery(api.groups.getUserGroupDebts);

  // Loading state
  if (!currentUser || !groupDebts) {
    return (
      <Card className="h-full border border-purple-100 bg-purple-50/60">
        <CardHeader className="flex items-center justify-between">
          <div className="space-y-2">
            <div className="h-4 w-32 rounded-full bg-purple-200/80 animate-pulse" />
            <div className="h-3 w-52 rounded-full bg-purple-100/80 animate-pulse" />
          </div>
          <div className="h-8 w-20 rounded-full bg-purple-200/80 animate-pulse" />
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="rounded-2xl border border-purple-100 bg-white/80 p-4 animate-pulse">
            <div className="mb-3 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <div className="h-8 w-8 rounded-full bg-purple-100" />
                <div className="space-y-2">
                  <div className="h-3 w-24 rounded-full bg-slate-200" />
                </div>
              </div>
              <div className="h-4 w-16 rounded-full bg-purple-100" />
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  const groupsWithDebts = groupDebts || [];

  // All-settled state
  if (groupsWithDebts.length === 0) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25 }}
      >
        <Card className="h-full border border-purple-100 bg-purple-50/70">
          <CardHeader className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-purple-600 shadow-sm">
                <CheckCircle className="h-5 w-5" />
              </div>
              <div>
                <CardTitle className="text-base md:text-lg text-purple-900">
                  All group payments settled
                </CardTitle>
                <p className="mt-1 text-xs md:text-sm text-purple-800/90">
                  No pending group expenses. 🎉
                </p>
              </div>
            </div>
            <Badge className="border border-purple-200 bg-white/90 text-[11px] font-semibold text-purple-800">
              Clear
            </Badge>
          </CardHeader>
          <CardContent>
            <div className="rounded-lg border border-purple-100 bg-white/80 px-4 py-3 text-xs md:text-sm text-purple-800">
              Group expense reminders will appear here when you have unsettled group payments.
            </div>
          </CardContent>
        </Card>
      </motion.div>
    );
  }

  // Calculate total debt across all groups
  const totalGroupDebt = groupsWithDebts.reduce((sum, group) => {
    return sum + group.totalOwed;
  }, 0);

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
    >
      <Card className="h-full flex flex-col border border-purple-100 bg-purple-50/70">
        <CardHeader className="space-y-3">
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-start gap-2">
              <span className="mt-0.5 flex h-9 w-9 items-center justify-center rounded-full bg-white text-purple-600 shadow-sm">
                <Users className="h-4 w-4" />
              </span>
              <div>
                <CardTitle className="text-base md:text-lg font-semibold text-slate-900">
                  Group Expenses
                </CardTitle>
                <p className="mt-1 text-xs md:text-sm text-slate-700">
                  Unsettled payments in{" "}
                  <span className="font-semibold">
                    {groupsWithDebts.length} group{groupsWithDebts.length > 1 ? "s" : ""}
                  </span>
                </p>
              </div>
            </div>

            <div className="flex flex-col items-end gap-1">
              <Badge className="rounded-full bg-purple-500 px-4 py-1 text-xs md:text-sm font-semibold text-white shadow-sm">
                {formatCurrency(totalGroupDebt, currency)}
              </Badge>
              <span className="text-[10px] md:text-[11px] text-purple-800/80">
                Total due
              </span>
            </div>
          </div>
        </CardHeader>

        <CardContent className="flex-1 flex flex-col space-y-4">
          <div className="space-y-3">
            {groupsWithDebts.map((group, index) => (
              <motion.div
                key={group.groupId}
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.05 }}
                className="rounded-2xl border border-purple-100 bg-white p-4 shadow-sm hover:shadow-md hover:border-purple-200 transition-all"
              >
                {/* Group Header */}
                <div className="mb-3 pb-3 border-b border-purple-50">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="flex h-8 w-8 items-center justify-center rounded-full bg-purple-50 text-purple-600">
                        <Users className="h-4 w-4" />
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-slate-900">
                          {group.groupName}
                        </p>
                        <p className="text-[10px] text-slate-500">
                          {group.memberCount} members
                        </p>
                      </div>
                    </div>
                    <p className="text-sm font-bold text-purple-600">
                      {formatCurrency(group.totalOwed, currency)}
                    </p>
                  </div>
                </div>

                {/* Who You Owe in This Group */}
                <div className="mb-3 space-y-2">
                  <p className="text-[11px] font-semibold text-slate-600 mb-2">
                    You owe:
                  </p>
                  {group.owes.map((debt, i) => (
                    <div
                      key={i}
                      className="flex items-center justify-between bg-purple-50 rounded-lg px-3 py-2"
                    >
                      <div className="flex items-center gap-2">
                        <User className="h-3 w-3 text-purple-600" />
                        <span className="text-xs text-slate-700">
                          {debt.name || "Member"}
                        </span>
                      </div>
                      <span className="text-xs font-semibold text-purple-600">
                        {formatCurrency(debt.amount, currency)}
                      </span>
                    </div>
                  ))}
                </div>

                <Button
                  size="sm"
                  className="w-full rounded-full bg-purple-500 text-xs md:text-sm font-semibold text-white shadow-sm hover:bg-purple-600"
                  asChild
                >
                  <Link href={`/groups/${group.groupId}`}>
                     Settle Group Payments
                  </Link>
                </Button>
              </motion.div>
            ))}
          </div>

          <div className="mt-auto border-t border-purple-100 pt-3">
            <p className="flex items-center justify-center gap-2 text-[11px] md:text-[12px] text-slate-600">
              <DollarSign className="h-4 w-4 text-purple-500" />
              <span>
                Settle group expenses through each group&apos;s settlement page.
              </span>
            </p>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}
