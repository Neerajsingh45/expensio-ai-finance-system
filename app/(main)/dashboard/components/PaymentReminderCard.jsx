"use client";

import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { AlertCircle, DollarSign, User, Clock, CheckCircle } from "lucide-react";
import { formatCurrency } from "@/lib/currency";
import { formatDistanceToNow } from "date-fns";
import { motion } from "framer-motion";
import Link from "next/link";

export function PaymentReminderCard({ currency = "INR" }) {
  const currentUser = useQuery(api.users.getCurrentUser);
  const allUsersWithDebts = useQuery(api.inngest.getUsersWithOutstandingDebts);

  // Loading skeleton
  if (!currentUser || !allUsersWithDebts) {
    return (
      <Card className="h-full border border-orange-100 bg-orange-50/60">
        <CardHeader className="flex items-center justify-between">
          <div className="space-y-2">
            <div className="h-4 w-32 rounded-full bg-orange-200/80 animate-pulse" />
            <div className="h-3 w-52 rounded-full bg-orange-100/80 animate-pulse" />
          </div>
          <div className="h-8 w-20 rounded-full bg-orange-200/80 animate-pulse" />
        </CardHeader>
        <CardContent className="space-y-3">
          {[1, 2].map((i) => (
            <div
              key={i}
              className="rounded-2xl border border-orange-100 bg-white/80 p-4 animate-pulse"
            >
              <div className="mb-3 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <div className="h-8 w-8 rounded-full bg-orange-100" />
                  <div className="space-y-2">
                    <div className="h-3 w-24 rounded-full bg-slate-200" />
                    <div className="h-3 w-20 rounded-full bg-slate-100" />
                  </div>
                </div>
                <div className="h-4 w-16 rounded-full bg-orange-100" />
              </div>
              <div className="h-7 w-full rounded-lg bg-orange-50" />
            </div>
          ))}
        </CardContent>
      </Card>
    );
  }

  const myDebts = allUsersWithDebts.find((u) => u._id === currentUser._id);

  // All-settled state
  if (!myDebts || !myDebts.debts || myDebts.debts.length === 0) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25 }}
      >
        <Card className="h-full border border-emerald-100 bg-emerald-50/70">
          <CardHeader className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-emerald-600 shadow-sm">
                <CheckCircle className="h-5 w-5" />
              </div>
              <div>
                <CardTitle className="text-base md:text-lg text-emerald-900">
                  All 1-to-1 payments settled
                </CardTitle>
                <p className="mt-1 text-xs md:text-sm text-emerald-800/90">
                  No pending individual payments. 🎉
                </p>
              </div>
            </div>
            <Badge className="border border-emerald-200 bg-white/90 text-[11px] font-semibold text-emerald-800">
              Clear
            </Badge>
          </CardHeader>
          <CardContent>
            <div className="rounded-lg border border-emerald-100 bg-white/80 px-4 py-3 text-xs md:text-sm text-emerald-800">
              Individual payment reminders will appear here when new 1-to-1 debts are created.
            </div>
          </CardContent>
        </Card>
      </motion.div>
    );
  }

  const totalOwed = myDebts.debts.reduce((sum, debt) => sum + debt.amount, 0);
  const totalPeople = myDebts.debts.length;

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
    >
      <Card className="h-full flex flex-col border border-orange-100 bg-orange-50/70">
        <CardHeader className="space-y-3">
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-start gap-2">
              <span className="mt-0.5 flex h-9 w-9 items-center justify-center rounded-full bg-white text-orange-600 shadow-sm">
                <AlertCircle className="h-4 w-4" />
              </span>
              <div>
                <CardTitle className="text-base md:text-lg font-semibold text-slate-900">
                  💰 Individual Payments
                </CardTitle>
                <p className="mt-1 text-xs md:text-sm text-slate-700">
                  1-to-1 debts with{" "}
                  <span className="font-semibold">
                    {totalPeople} friend{totalPeople > 1 ? "s" : ""}
                  </span>
                </p>
              </div>
            </div>

            <div className="flex flex-col items-end gap-1">
              <Badge className="rounded-full bg-orange-500 px-4 py-1 text-xs md:text-sm font-semibold text-white shadow-sm">
                {formatCurrency(totalOwed, currency)}
              </Badge>
              <span className="text-[10px] md:text-[11px] text-orange-800/80">
                Total due
              </span>
            </div>
          </div>
        </CardHeader>

        <CardContent className="flex-1 flex flex-col space-y-4">
          <div className="space-y-3">
            {myDebts.debts.map((debt, index) => {
              const sinceDate = new Date(debt.since);

              return (
                <motion.div
                  key={debt.userId}
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.05 }}
                  className="rounded-2xl border border-orange-100 bg-white p-4 shadow-sm hover:shadow-md hover:border-orange-200 transition-all"
                >
                  <div className="mb-3 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="flex h-9 w-9 items-center justify-center rounded-full bg-orange-50 text-orange-600">
                        <User className="h-4 w-4" />
                      </div>
                      <div>
                        <p className="text-sm md:text-base font-semibold text-slate-900">
                          {debt.name}
                        </p>
                        <p className="text-[11px] text-slate-500">
                          Friend · 1-to-1 expense
                        </p>
                      </div>
                    </div>

                    <div className="text-right">
                      <p className="text-[13px] md:text-sm font-semibold text-orange-600">
                        {formatCurrency(debt.amount, currency)}
                      </p>
                      <p className="text-[10px] text-slate-500">
                        Outstanding
                      </p>
                    </div>
                  </div>

                  <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-slate-100 bg-slate-50 px-3 py-1.5 text-[11px] text-slate-700">
                    <Clock className="h-3 w-3" />
                    <span>
                      Pending since{" "}
                      {formatDistanceToNow(sinceDate, { addSuffix: true })}
                    </span>
                  </div>

                  <Button
                    size="sm"
                    className="w-full rounded-full bg-orange-500 text-xs md:text-sm font-semibold text-white shadow-sm hover:bg-orange-600"
                    asChild
                  >
                    <Link href={`/person/${debt.userId}`}>
                       Settle Payment
                    </Link>
                  </Button>
                </motion.div>
              );
            })}
          </div>

          <div className="mt-auto border-t border-orange-100 pt-3">
            <p className="flex items-center justify-center gap-2 text-[11px] md:text-[12px] text-slate-600">
              <DollarSign className="h-4 w-4 text-orange-500" />
              <span>
                These are 1-to-1 debts only. Group expenses are shown separately below.
              </span>
            </p>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}
