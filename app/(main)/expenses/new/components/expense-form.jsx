"use client";

import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { api } from "@/convex/_generated/api";
import { useConvexMutation, useConvexQuery } from "@/hooks/use-convex-query";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "sonner";
import { ParticipantSelector } from "./participant-selector";
import { GroupSelector } from "./group-selector";
import { CategorySelector } from "./category-selector";
import { SplitSelector } from "./split-selector";
import { Calendar } from "@/components/ui/calendar";
import { format } from "date-fns";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import { CalendarIcon } from "lucide-react";
import { getAllCategories } from "@/lib/expense-categories";
import { getCurrencySymbol } from "@/lib/currency";

// Form schema validation
const expenseSchema = z.object({
  description: z.string().min(1, "Description is required"),
  amount: z
    .string()
    .min(1, "Amount is required")
    .refine((val) => !isNaN(parseFloat(val)) && parseFloat(val) > 0, {
      message: "Amount must be a positive number",
    }),
  category: z.string().optional(),
  date: z.date(),
  paidByUserId: z.string().min(1, "Payer is required"),
  splitType: z.enum(["equal", "percentage", "exact"]),
  groupId: z.string().optional(),
});

export function ExpenseForm({ type = "individual", onSuccess, scannedData }) {
  const [participants, setParticipants] = useState([]);
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [selectedGroup, setSelectedGroup] = useState(null);
  const [splits, setSplits] = useState([]);
  const [linkedReceiptId, setLinkedReceiptId] = useState(null);

  // Mutations and queries
  const { data: currentUser } = useConvexQuery(api.users.getCurrentUser);
  const createExpense = useConvexMutation(api.expenses.createExpense);
  const categories = getAllCategories();

  // Set up form with validation
  const {
    register,
    handleSubmit,
    setValue,
    watch,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(expenseSchema),
    defaultValues: {
      description: "",
      amount: "",
      category: "other", // Set default category
      date: new Date(),
      paidByUserId: currentUser?._id || "",
      splitType: "equal",
      groupId: undefined,
    },
  });

  // watch for changes (add category to watched values)
  const [amountValue, paidByUserId, categoryValue] = watch([
    "amount",
    "paidByUserId",
    "category",
  ]);

  // Auto-fill when scannedData changes
  useEffect(() => {
    if (scannedData) {
      toast.success("AI receipt data detected — form auto-filled!");

      if (scannedData.merchantName) {
        setValue("description", scannedData.merchantName);
      }

      if (scannedData.totalAmount) {
        setValue("amount", scannedData.totalAmount.toString());
      }

      //  CRITICAL: Set category with validation and dirty flag
      if (scannedData.category) {
        console.log("🎯 Setting category to:", scannedData.category);
        setValue("category", scannedData.category, {
          shouldValidate: true,
          shouldDirty: true,
        });
      }

      if (scannedData.transactionDate) {
        const parsedDate = new Date(scannedData.transactionDate);
        if (!isNaN(parsedDate)) {
          setSelectedDate(parsedDate);
          setValue("date", parsedDate);
        }
      }

      if (scannedData.receiptId) {
        setLinkedReceiptId(scannedData.receiptId);
      }
    }
  }, [scannedData, setValue]);

//   useEffect(() => {
//   if (scannedData) {
//     toast.success("AI receipt data detected — form auto-filled!");

//     // Prepare updates to batch setValue calls
//     const updates = {};
//     if (scannedData.merchantName) updates.description = scannedData.merchantName;
//     if (scannedData.totalAmount) updates.amount = scannedData.totalAmount.toString();
//     if (scannedData.category) updates.category = scannedData.category;
//     if (scannedData.transactionDate) {
//       const parsedDate = new Date(scannedData.transactionDate);
//       if (!isNaN(parsedDate)) {
//         setSelectedDate(parsedDate);
//         updates.date = parsedDate;
//       }
//     }

//     // Batch setting values to reduce multiple renders
//     Object.entries(updates).forEach(([key, value]) => {
//       setValue(key, value, {
//         shouldValidate: true,
//         shouldDirty: true,
//       });
//     });

//     if (scannedData.receiptId) {
//       setLinkedReceiptId(scannedData.receiptId);
//     }
//   }
// }, [scannedData, setValue]);

//  SINGLE AUTO-FILL EFFECT - Replace all three useEffect blocks with this
useEffect(() => {
  if (scannedData) {
    console.log("🎯 Received scanned data:", scannedData);
    
    toast.success("AI receipt data detected — form auto-filled!");

    // Batch all updates
    if (scannedData.merchantName) {
      setValue("description", scannedData.merchantName, {
        shouldValidate: true,
        shouldDirty: true,
      });
    }
    
    if (scannedData.totalAmount) {
      setValue("amount", scannedData.totalAmount.toString(), {
        shouldValidate: true,
        shouldDirty: true,
      });
    }
    
    //  CATEGORY - already mapped from server action
    if (scannedData.category) {
      console.log("📋 Setting category:", scannedData.category);
      setValue("category", scannedData.category, {
        shouldValidate: true,
        shouldDirty: true,
      });
    }
    
    if (scannedData.transactionDate) {
      const parsedDate = new Date(scannedData.transactionDate);
      if (!isNaN(parsedDate.getTime())) {
        setSelectedDate(parsedDate);
        setValue("date", parsedDate, {
          shouldValidate: true,
          shouldDirty: true,
        });
      }
    }

    if (scannedData.receiptId) {
      setLinkedReceiptId(scannedData.receiptId);
    }

    console.log("Form auto-filled successfully");
  }
}, [scannedData, setValue]);


// useEffect(() => {
//   if (scannedData) {
//     toast.success("AI receipt data detected — form auto-filled!");

//     const updates = {};
//     if (scannedData.merchantName) updates.description = scannedData.merchantName;
//     if (scannedData.totalAmount) updates.amount = scannedData.totalAmount.toString();

//     if (scannedData.category) {
//       const mapped = mapGeminiCategoryToAppCategory(scannedData.category);
//       updates.category = mapped;
//     }

//     if (scannedData.transactionDate) {
//       const parsedDate = new Date(scannedData.transactionDate);
//       if (!isNaN(parsedDate)) {
//         setSelectedDate(parsedDate);
//         updates.date = parsedDate;
//       }
//     }

//     Object.entries(updates).forEach(([key, value]) => {
//       setValue(key, value, {
//         shouldValidate: true,
//         shouldDirty: true,
//       });
//     });

//     if (scannedData.receiptId) {
//       setLinkedReceiptId(scannedData.receiptId);
//     }
//   }
// }, [scannedData, setValue]);


  // When a user is added or removed, update the participant list
  useEffect(() => {
    if (participants.length === 0 && currentUser) {
      setParticipants([
        {
          id: currentUser._id,
          name: currentUser.name,
          email: currentUser.email,
          imageUrl: currentUser.imageUrl,
        },
      ]);
    }
  }, [currentUser, participants]);

  // Handle form submission
  const onSubmit = async (data) => {
    try {
      const amount = parseFloat(data.amount);

      const formattedSplits = splits.map((split) => ({
        userId: split.userId,
        amount: split.amount,
        paid: split.userId === data.paidByUserId,
      }));

      const totalSplitAmount = formattedSplits.reduce(
        (sum, split) => sum + split.amount,
        0
      );
      const tolerance = 0.01;

      if (Math.abs(totalSplitAmount - amount) > tolerance) {
        toast.error(
          `Split amounts don't add up to the total. Please adjust your splits.`
        );
        return;
      }

      const groupId = type === "individual" ? undefined : data.groupId;

      const payload = {
        description: data.description,
        amount: amount,
        category: data.category || "other",
        date: data.date.getTime(),
        paidByUserId: data.paidByUserId,
        splitType: data.splitType,
        splits: formattedSplits,
        groupId,
      };

      if (linkedReceiptId) {
        payload.receiptId = linkedReceiptId;
      }

      await createExpense.mutate(payload);

      toast.success("Expense created successfully!");
      reset();
      setLinkedReceiptId(null);

      const otherParticipant = participants.find(
        (p) => p.id !== currentUser._id
      );
      const otherUserId = otherParticipant?.id;

      if (onSuccess) onSuccess(type === "individual" ? otherUserId : groupId);
    } catch (error) {
      toast.error("Failed to create expense: " + error.message);
    }
  };

  if (!currentUser) return null;

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
      <div className="space-y-4">
        {/*  Display linked receipt info if present */}
        {linkedReceiptId && (
          <div className="border border-emerald-200 bg-emerald-50 text-emerald-700 text-sm rounded-md p-2">
            Linked to Receipt ID:{" "}
            <span className="font-semibold">{linkedReceiptId}</span>
          </div>
        )}

        {/* Description and amount */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="description">Description</Label>
            <Input
              id="description"
              placeholder="Lunch, movie tickets, etc."
              {...register("description")}
            />
            {errors.description && (
              <p className="text-sm text-red-500">
                {errors.description.message}
              </p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="amount">
              Amount ({getCurrencySymbol(currentUser?.currency)})
            </Label>
            <Input
              id="amount"
              placeholder="0.00"
              type="number"
              step="0.01"
              min="0.01"
              {...register("amount")}
            />
            {errors.amount && (
              <p className="text-sm text-red-500">{errors.amount.message}</p>
            )}
          </div>
        </div>

        {/* Category and date */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* UPDATED CATEGORY SELECTOR */}
          <div className="space-y-2">
            <Label htmlFor="category">Category</Label>
            <CategorySelector
              categories={categories || []}
              value={categoryValue} // ✅ Pass watched value
              onChange={(categoryId) => {
                if (categoryId) {
                  setValue("category", categoryId, {
                    shouldValidate: true,
                    shouldDirty: true,
                  });
                }
              }}
            />
          </div>

          <div className="space-y-2">
            <Label>Date</Label>
            <Popover>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  className={cn(
                    "w-full justify-start text-left font-normal",
                    !selectedDate && "text-muted-foreground"
                  )}
                >
                  <CalendarIcon className="mr-2 h-4 w-4" />
                  {selectedDate ? (
                    format(selectedDate, "PPP")
                  ) : (
                    <span>Pick a date</span>
                  )}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0">
                <Calendar
                  mode="single"
                  selected={selectedDate}
                  onSelect={(date) => {
                    setSelectedDate(date);
                    setValue("date", date);
                  }}
                  initialFocus
                />
              </PopoverContent>
            </Popover>
          </div>
        </div>

        {/* Rest of your form remains the same... */}
        {/* Group selector, Participants, Paid by, Split type, etc. */}

        {/* Group selector (for group expenses) */}
        {type === "group" && (
          <div className="space-y-2">
            <Label>Group</Label>
            <GroupSelector
              onChange={(group) => {
                if (!selectedGroup || selectedGroup.id !== group.id) {
                  setSelectedGroup(group);
                  setValue("groupId", group.id);
                  if (group.members && Array.isArray(group.members)) {
                    setParticipants(group.members);
                  }
                }
              }}
            />
            {!selectedGroup && (
              <p className="text-xs text-amber-600">
                Please select a group to continue
              </p>
            )}
          </div>
        )}

        {/* Participants (for individual expenses) */}
        {type === "individual" && (
          <div className="space-y-2">
            <Label>Participants</Label>
            <ParticipantSelector
              participants={participants}
              onParticipantsChange={setParticipants}
            />
            {participants.length <= 1 && (
              <p className="text-xs text-amber-600">
                Please add at least one other participant
              </p>
            )}
          </div>
        )}

        {/* Paid by selector */}
        <div className="space-y-2">
          <Label>Paid by</Label>
          <select
            className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
            {...register("paidByUserId")}
          >
            <option value="">Select who paid</option>
            {participants.map((participant) => (
              <option key={participant.id} value={participant.id}>
                {participant.id === currentUser._id ? "You" : participant.name}
              </option>
            ))}
          </select>
          {errors.paidByUserId && (
            <p className="text-sm text-red-500">
              {errors.paidByUserId.message}
            </p>
          )}
        </div>

        {/* Split type */}
        <div className="space-y-2">
          <Label>Split type</Label>
          <Tabs
            defaultValue="equal"
            onValueChange={(value) => setValue("splitType", value)}
          >
            <TabsList className="grid w-full grid-cols-3">
              <TabsTrigger value="equal">Equal</TabsTrigger>
              <TabsTrigger value="percentage">Percentage</TabsTrigger>
              <TabsTrigger value="exact">Exact Amounts</TabsTrigger>
            </TabsList>
            <TabsContent value="equal" className="pt-4">
              <p className="text-sm text-muted-foreground">
                Split equally among all participants
              </p>
              <SplitSelector
                type="equal"
                amount={parseFloat(amountValue) || 0}
                participants={participants}
                paidByUserId={paidByUserId}
                onSplitsChange={setSplits}
                currency={currentUser?.currency}
              />
            </TabsContent>
            <TabsContent value="percentage" className="pt-4">
              <p className="text-sm text-muted-foreground">
                Split by percentage
              </p>
              <SplitSelector
                type="percentage"
                amount={parseFloat(amountValue) || 0}
                participants={participants}
                paidByUserId={paidByUserId}
                onSplitsChange={setSplits}
                currency={currentUser?.currency}
              />
            </TabsContent>
            <TabsContent value="exact" className="pt-4">
              <p className="text-sm text-muted-foreground">
                Enter exact amounts
              </p>
              <SplitSelector
                type="exact"
                amount={parseFloat(amountValue) || 0}
                participants={participants}
                paidByUserId={paidByUserId}
                onSplitsChange={setSplits}
                currency={currentUser?.currency}
              />
            </TabsContent>
          </Tabs>
        </div>
      </div>

      <div className="flex justify-end">
        <Button
          type="submit"
          disabled={isSubmitting || participants.length <= 1}
        >
          {isSubmitting ? "Creating..." : "Create Expense"}
        </Button>
      </div>
    </form>
  );
}
