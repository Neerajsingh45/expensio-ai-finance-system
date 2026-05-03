"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { api } from "@/convex/_generated/api";
import { useConvexMutation, useConvexQuery } from "@/hooks/use-convex-query";
import { useAction } from "convex/react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { toast } from "sonner";
import { getCurrencySymbol } from "@/lib/currency";

// Form schema validation
const settlementSchema = z.object({
  amount: z
    .string()
    .min(1, "Amount is required")
    .refine((val) => !isNaN(parseFloat(val)) && parseFloat(val) > 0, {
      message: "Amount must be a positive number",
    }),
  note: z.string().optional(),
  paymentType: z.enum(["youPaid", "theyPaid"]),
  paymentMethod: z.enum(["cash", "stripe"]),
  receiverPaymentId: z.string().optional(), // UPI ID or Bank Account
});

export default function SettlementForm({ entityType, entityData, onSuccess }) {
  const { data: currentUser } = useConvexQuery(api.users.getCurrentUser);
  const currencySymbol = getCurrencySymbol(currentUser?.currency || "INR");

  const createSettlement = useConvexMutation(api.settlement.createSettlement);
  const createStripeCheckout = useAction(api.stripe.createSettlementCheckout);
  const [paymentIdType, setPaymentIdType] = useState("upi"); // "upi" or "bank"
  const [paymentMethod, setPaymentMethod] = useState("cash");
  const {
    register,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(settlementSchema),
    defaultValues: {
      amount: "",
      note: "",
      paymentType: "youPaid",
      paymentMethod: "cash",
    },
  });

  // Get selected payment direction
  const paymentType = watch("paymentType");

  // Single user settlement
  const handleUserSettlement = async (data) => {
    const amount = parseFloat(data.amount);

    try {
      // Determine payer and receiver based on the selected payment type
      const paidByUserId =
        data.paymentType === "youPaid"
          ? currentUser._id
          : entityData.counterpart.userId;

      const receivedByUserId =
        data.paymentType === "youPaid"
          ? entityData.counterpart.userId
          : currentUser._id;

      const settlementId = await createSettlement.mutate({
        amount,
        note: data.note,
        paidByUserId,
        receivedByUserId,
        paymentMethod: paymentMethod,
      });

      // If Stripe payment, redirect to checkout
      if (paymentMethod === "stripe" && data.paymentType === "youPaid") {
        const checkout = await createStripeCheckout({
          settlementId,
          amount,
          receiverEmail: entityData.counterpart.email,
          receiverName: entityData.counterpart.name,
        });
        window.location.href = checkout.url;
      } else {
        toast.success("Settlement recorded successfully!");
        if (onSuccess) onSuccess();
      }
    } catch (error) {
      toast.error("Failed to record settlement: " + error.message);
    }
  };

  // Group settlement
  const handleGroupSettlement = async (data, selectedUserId) => {
    if (!selectedUserId) {
      toast.error("Please select a group member to settle with");
      return;
    }

    const amount = parseFloat(data.amount);

    try {
      // Get the selected user from the group balances
      const selectedUser = entityData.balances.find(
        (balance) => balance.userId === selectedUserId
      );

      if (!selectedUser) {
        toast.error("Selected user not found in group");
        return;
      }

      // Determine payer and receiver based on the selected payment type and balances
      const paidByUserId =
        data.paymentType === "youPaid" ? currentUser._id : selectedUser.userId;

      const receivedByUserId =
        data.paymentType === "youPaid" ? selectedUser.userId : currentUser._id;

      const settlementId = await createSettlement.mutate({
        amount,
        note: data.note,
        paidByUserId,
        receivedByUserId,
        groupId: entityData.group.id,
        paymentMethod: paymentMethod,
      });

      // If Stripe payment, redirect to checkout
      if (paymentMethod === "stripe" && data.paymentType === "youPaid") {
        const checkout = await createStripeCheckout({
          settlementId,
          amount,
          receiverEmail: selectedUser.email || "user@example.com",
          receiverName: selectedUser.name,
        });
        window.location.href = checkout.url;
      } else {
        toast.success("Settlement recorded successfully!");
        if (onSuccess) onSuccess();
      }
    } catch (error) {
      toast.error("Failed to record settlement: " + error.message);
    }
  };

  // Handle form submission
  const onSubmit = async (data) => {
    if (entityType === "user") {
      await handleUserSettlement(data);
    } else if (entityType === "group" && selectedGroupMemberId) {
      await handleGroupSettlement(data, selectedGroupMemberId);
    }
  };

  // For group settlements, we need to select a member
  const [selectedGroupMemberId, setSelectedGroupMemberId] = useState(null);

  if (!currentUser) return null;

  // Render the form for individual settlement
  if (entityType === "user") {
    const otherUser = entityData.counterpart;
    const netBalance = entityData.netBalance;

    return (
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        {/* Balance information */}
        <div className="bg-muted p-4 rounded-lg">
          <h3 className="font-medium mb-2">Current balance</h3>
          {netBalance === 0 ? (
            <p>You are all settled up with {otherUser.name}</p>
          ) : netBalance > 0 ? (
            <div className="flex justify-between items-center">
              <p>
                <span className="font-medium">{otherUser.name}</span> owes you
              </p>
             <span className="text-xl font-bold text-green-600">
                {currencySymbol}
                {netBalance.toFixed(2)}
              </span>

            </div>
          ) : (
            <div className="flex justify-between items-center">
              <p>
                You owe <span className="font-medium">{otherUser.name}</span>
              </p>
              <span className="text-xl font-bold text-red-600">
                {currencySymbol}
                {Math.abs(netBalance).toFixed(2)}
              </span>
            </div>
          )}
        </div>

        {/* Payment direction */}
        <div className="space-y-2">
          <Label>Who paid?</Label>
          <RadioGroup
            defaultValue="youPaid"
            {...register("paymentType")}
            className="flex flex-col space-y-2"
            onValueChange={(value) => {
              // This manual approach is needed because RadioGroup doesn't work directly with react-hook-form
              register("paymentType").onChange({
                target: { name: "paymentType", value },
              });
            }}
          >
            <div className="flex items-center space-x-2 border rounded-md p-3">
              <RadioGroupItem value="youPaid" id="youPaid" />
              <Label htmlFor="youPaid" className="flex-grow cursor-pointer">
                <div className="flex items-center">
                  <Avatar className="h-6 w-6 mr-2">
                    <AvatarImage src={currentUser.imageUrl} />
                    <AvatarFallback>
                      {currentUser.name.charAt(0)}
                    </AvatarFallback>
                  </Avatar>
                  <span>You paid {otherUser.name}</span>
                </div>
              </Label>
            </div>

            <div className="flex items-center space-x-2 border rounded-md p-3">
              <RadioGroupItem value="theyPaid" id="theyPaid" />
              <Label htmlFor="theyPaid" className="flex-grow cursor-pointer">
                <div className="flex items-center">
                  <Avatar className="h-6 w-6 mr-2">
                    <AvatarImage src={otherUser.imageUrl} />
                    <AvatarFallback>{otherUser.name.charAt(0)}</AvatarFallback>
                  </Avatar>
                  <span>{otherUser.name} paid you</span>
                </div>
              </Label>
            </div>
          </RadioGroup>
        </div>
{/* Payment method */}
{paymentType === "youPaid" && (
  <div className="space-y-3">
    <Label className="text-base font-semibold text-gray-800">
      Select payment method
    </Label>

    <RadioGroup
      value={paymentMethod}
      onValueChange={setPaymentMethod}
      className="grid sm:grid-cols-2 gap-3"
    >
      {/* Cash Payment Option */}
      <div className="relative group">
        <RadioGroupItem
          value="cash"
          id="cash"
          className="peer hidden"
        />
        <Label
          htmlFor="cash"
          className="flex items-center justify-between border rounded-xl bg-white p-4 cursor-pointer transition-all duration-200 peer-checked:border-green-500 peer-checked:ring-2 peer-checked:ring-green-200 hover:shadow-md hover:border-green-300"
        >
          <div className="flex items-center gap-3">
            <div className="p-3 rounded-lg bg-green-100 text-green-600">
              💵
            </div>
            <div>
              <p className="font-semibold text-gray-900">Cash Payment</p>
              <p className="text-sm text-gray-500">
                Record a manual payment
              </p>
            </div>
          </div>
          <svg
            xmlns="http://www.w3.org/2000/svg"
            className="h-5 w-5 text-green-500 opacity-0 peer-checked:opacity-100 transition-opacity duration-150"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={3}
              d="M5 13l4 4L19 7"
            />
          </svg>
        </Label>
      </div>

      {/* Stripe Payment Option */}
      <div className="relative group">
        <RadioGroupItem
          value="stripe"
          id="stripe"
          className="peer hidden"
        />
        <Label
          htmlFor="stripe"
          className="flex items-center justify-between border rounded-xl bg-white p-4 cursor-pointer transition-all duration-200 peer-checked:border-blue-500 peer-checked:ring-2 peer-checked:ring-blue-200 hover:shadow-md hover:border-blue-300"
        >
          <div className="flex items-center gap-3">
            <div className="p-3 rounded-lg bg-blue-100 text-blue-600">
              💳
            </div>
            <div>
              <p className="font-semibold text-gray-900">Pay with Stripe</p>
              <p className="text-sm text-gray-500">
                Use card, wallet, or bank transfer
              </p>
            </div>
          </div>
          <svg
            xmlns="http://www.w3.org/2000/svg"
            className="h-5 w-5 text-blue-500 opacity-0 peer-checked:opacity-100 transition-opacity duration-150"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={3}
              d="M5 13l4 4L19 7"
            />
          </svg>
        </Label>
      </div>
    </RadioGroup>
  </div>
)}


        {/* Amount */}
        <div className="space-y-2">
          <Label htmlFor="amount">Amount</Label>
          <div className="relative">
            <span className="absolute left-3 top-2">{currencySymbol}</span>
            <Input
              id="amount"
              placeholder="0.00"
              type="number"
              step="0.01"
              min="0.01"
              className="pl-7"
              {...register("amount")}
            />
          </div>
          {errors.amount && (
            <p className="text-sm text-red-500">{errors.amount.message}</p>
          )}
        </div>

        {/* Note */}
        <div className="space-y-2">
          <Label htmlFor="note">Note (optional)</Label>
          <Textarea
            id="note"
            placeholder="Dinner, rent, etc."
            {...register("note")}
          />
        </div>

        {/* Receiver Payment Details (Mock) - Show when Stripe is selected */}
{paymentMethod === "stripe" && paymentType === "youPaid" && (
  <div className="space-y-5 bg-gradient-to-br from-green-50 to-indigo-50 border border-blue-200 rounded-xl p-6 shadow-sm animate-in fade-in-50 duration-300">
    {/* Header */}
    <div className="flex items-center gap-3">
      <div className="bg-blue-100 text-blue-600 p-2 rounded-lg">
        💳
      </div>
      <div>
        <Label className="font-semibold text-blue-800 text-lg">
          Receiver Payment Details
        </Label>
        <p className="text-sm text-gray-600">
          Test Mode – securely send to {entityData.counterpart.name}
        </p>
      </div>
    </div>

    {/* Divider */}
    <div className="border-t border-blue-200 my-2" />

    {/* Payment ID Type Selection */}
    <div>
      <Label className="text-sm font-medium text-gray-700 mb-2 block">
        Select Payment Type
      </Label>

      <RadioGroup
        value={paymentIdType}
        onValueChange={setPaymentIdType}
        className="flex gap-4 mt-2"
      >
        {/* UPI Option */}
        <div className="relative group flex-1">
          <RadioGroupItem
            value="upi"
            id="upi-type"
            className="peer hidden"
          />
          <Label
            htmlFor="upi-type"
            className="flex flex-col items-center justify-center gap-2 border rounded-lg p-4 cursor-pointer transition-all duration-200 text-center bg-white hover:border-blue-300 peer-checked:border-blue-500 peer-checked:ring-2 peer-checked:ring-blue-200"
          >
            <div className="text-xl">📱</div>
            <p className="font-medium text-gray-800">UPI ID</p>
          </Label>
        </div>

        {/* Bank Option */}
        <div className="relative group flex-1">
          <RadioGroupItem
            value="bank"
            id="bank-type"
            className="peer hidden"
          />
          <Label
            htmlFor="bank-type"
            className="flex flex-col items-center justify-center gap-2 border rounded-lg p-4 cursor-pointer transition-all duration-200 text-center bg-white hover:border-blue-300 peer-checked:border-blue-500 peer-checked:ring-2 peer-checked:ring-blue-200"
          >
            <div className="text-xl">🏦</div>
            <p className="font-medium text-gray-800">Bank Account</p>
          </Label>
        </div>
      </RadioGroup>
    </div>

    {/* UPI ID Input */}
    {paymentIdType === "upi" && (
      <div className="space-y-2 animate-in fade-in-50 duration-300">
        <Label htmlFor="upi" className="text-sm font-medium text-gray-700">
          Enter UPI ID
        </Label>
        <Input
          id="upi"
          placeholder="e.g., username@upi"
          {...register("receiverPaymentId")}
          defaultValue="test@upi"
          className="border-blue-200 focus-visible:ring-blue-400"
        />
        <p className="text-xs text-blue-600 italic">
          💡 This is a mock UPI ID for testing only.
        </p>
      </div>
    )}

    {/* Bank Account Details */}
    {paymentIdType === "bank" && (
      <div className="space-y-3 animate-in fade-in-50 duration-300">
        <div>
          <Label className="text-sm font-medium text-gray-700">
            Account Holder Name
          </Label>
          <Input
            placeholder="Account Holder Name"
            {...register("receiverPaymentId")}
            defaultValue="Test Account Holder"
            className="border-blue-200 focus-visible:ring-blue-400"
          />
        </div>
        <div>
          <Label className="text-sm font-medium text-gray-700">
            Account Number
          </Label>
          <Input
            placeholder="Account Number"
            type="password"
            defaultValue="1234567890"
            className="border-blue-200 focus-visible:ring-blue-400"
          />
        </div>
        <div>
          <Label className="text-sm font-medium text-gray-700">
            IFSC Code
          </Label>
          <Input
            placeholder="IFSC Code"
            defaultValue="TESTBANK01"
            className="border-blue-200 focus-visible:ring-blue-400"
          />
        </div>
        <p className="text-xs text-blue-600 italic">
          🧪 This is a simulated bank account for Stripe test mode.
        </p>
      </div>
    )}

    {/* Stripe Badge */}
    <div className="flex items-center justify-end mt-4">
      <div className="flex items-center gap-1 text-xs text-gray-500">
        <svg
          xmlns="http://www.w3.org/2000/svg"
          width="14"
          height="14"
          viewBox="0 0 24 24"
          fill="none"
          stroke="#6772E5"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M3 12v-2a9 9 0 0118 0v2"></path>
          <path d="M21 12a9 9 0 01-18 0"></path>
        </svg>
        <span>Powered by Stripe (Test Mode)</span>
      </div>
    </div>
  </div>
)}


        <Button type="submit" className="w-full" disabled={isSubmitting}>
          {isSubmitting ? "Recording..." : "Record settlement"}
        </Button>
      </form>
    );
  }


// Render form for group settlement
if (entityType === "group") {
  const groupMembers = entityData.balances;

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
      {/* Select group member */}
      <div className="space-y-2">
        <Label className="text-base font-semibold text-gray-800">
          Select group member
        </Label>
        <div className="space-y-3">
          {groupMembers.map((member) => {
            const isSelected = selectedGroupMemberId === member.userId;
            const isOwing = member.netBalance < 0;
            const isOwed = member.netBalance > 0;

            return (
              <div
                key={member.userId}
                onClick={() => setSelectedGroupMemberId(member.userId)}
                className={`flex items-center justify-between border rounded-xl p-4 cursor-pointer transition-all duration-200 ${
                  isSelected
                    ? "border-blue-500 ring-2 ring-blue-200 bg-blue-50"
                    : "hover:border-blue-300 hover:bg-blue-50/50"
                }`}
              >
                <div className="flex items-center gap-3">
                  <Avatar className="h-9 w-9">
                    <AvatarImage src={member.imageUrl} />
                    <AvatarFallback>{member.name.charAt(0)}</AvatarFallback>
                  </Avatar>
                  <div>
                    <p className="font-semibold text-gray-900">{member.name}</p>
                    <p className="text-sm text-gray-500">
                      {isOwing
                        ? "They owe you"
                        : isOwed
                        ? "You owe them"
                        : "All settled"}
                    </p>
                  </div>
                </div>
                <span
                  className={`text-base font-bold ${
                    isOwing
                      ? "text-green-600"
                      : isOwed
                      ? "text-red-600"
                      : "text-gray-500"
                  }`}
                > {currencySymbol}
                  {Math.abs(member.netBalance).toFixed(2)}
                </span>
              </div>
            );
          })}
        </div>
        {!selectedGroupMemberId && (
          <p className="text-sm text-amber-600">
            Please select a member to settle with
          </p>
        )}
      </div>

      {selectedGroupMemberId && (
        <>
          {/* Payment direction */}
          <div className="space-y-2">
            <Label className="text-base font-semibold text-gray-800">
              Who paid?
            </Label>
            <RadioGroup
              defaultValue="youPaid"
              {...register("paymentType")}
              className="flex flex-col space-y-2"
              onValueChange={(value) => {
                register("paymentType").onChange({
                  target: { name: "paymentType", value },
                });
              }}
            >
              {/* You Paid */}
              <div className="flex items-center space-x-2 border rounded-md p-3">
                <RadioGroupItem value="youPaid" id="youPaid-group" />
                <Label htmlFor="youPaid-group" className="flex-grow cursor-pointer">
                  <div className="flex items-center">
                    <Avatar className="h-6 w-6 mr-2">
                      <AvatarImage src={currentUser.imageUrl} />
                      <AvatarFallback>{currentUser.name.charAt(0)}</AvatarFallback>
                    </Avatar>
                    <span>
                      You paid{" "}
                      {
                        groupMembers.find(
                          (m) => m.userId === selectedGroupMemberId
                        )?.name
                      }
                    </span>
                  </div>
                </Label>
              </div>

              {/* They Paid */}
              <div className="flex items-center space-x-2 border rounded-md p-3">
                <RadioGroupItem value="theyPaid" id="theyPaid-group" />
                <Label htmlFor="theyPaid-group" className="flex-grow cursor-pointer">
                  <div className="flex items-center">
                    <Avatar className="h-6 w-6 mr-2">
                      <AvatarImage
                        src={
                          groupMembers.find(
                            (m) => m.userId === selectedGroupMemberId
                          )?.imageUrl
                        }
                      />
                      <AvatarFallback>
                        {
                          groupMembers
                            .find((m) => m.userId === selectedGroupMemberId)
                            ?.name.charAt(0)
                        }
                      </AvatarFallback>
                    </Avatar>
                    <span>
                      {
                        groupMembers.find(
                          (m) => m.userId === selectedGroupMemberId
                        )?.name
                      }{" "}
                      paid you
                    </span>
                  </div>
                </Label>
              </div>
            </RadioGroup>
          </div>

          {/* Payment method */}
          {paymentType === "youPaid" && (
            <div className="space-y-3">
              <Label className="text-base font-semibold text-gray-800">
                Select payment method
              </Label>

              <RadioGroup
                value={paymentMethod}
                onValueChange={setPaymentMethod}
                className="grid sm:grid-cols-2 gap-3"
              >
                {/* Cash Payment Option */}
                <div className="relative group">
                  <RadioGroupItem
                    value="cash"
                    id="cash-group"
                    className="peer hidden"
                  />
                  <Label
                    htmlFor="cash-group"
                    className="flex items-center justify-between border rounded-xl bg-white p-4 cursor-pointer transition-all duration-200 peer-checked:border-green-500 peer-checked:ring-2 peer-checked:ring-green-200 hover:shadow-md hover:border-green-300"
                  >
                    <div className="flex items-center gap-3">
                      <div className="p-3 rounded-lg bg-green-100 text-green-600">
                        💵
                      </div>
                      <div>
                        <p className="font-semibold text-gray-900">Cash Payment</p>
                        <p className="text-sm text-gray-500">
                          Record a manual payment
                        </p>
                      </div>
                    </div>
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      className="h-5 w-5 text-green-500 opacity-0 peer-checked:opacity-100 transition-opacity duration-150"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={3}
                        d="M5 13l4 4L19 7"
                      />
                    </svg>
                  </Label>
                </div>

                {/* Stripe Payment Option */}
                <div className="relative group">
                  <RadioGroupItem
                    value="stripe"
                    id="stripe-group"
                    className="peer hidden"
                  />
                  <Label
                    htmlFor="stripe-group"
                    className="flex items-center justify-between border rounded-xl bg-white p-4 cursor-pointer transition-all duration-200 peer-checked:border-blue-500 peer-checked:ring-2 peer-checked:ring-blue-200 hover:shadow-md hover:border-blue-300"
                  >
                    <div className="flex items-center gap-3">
                      <div className="p-3 rounded-lg bg-blue-100 text-blue-600">
                        💳
                      </div>
                      <div>
                        <p className="font-semibold text-gray-900">Pay with Stripe</p>
                        <p className="text-sm text-gray-500">
                          Use card, wallet, or bank transfer
                        </p>
                      </div>
                    </div>
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      className="h-5 w-5 text-blue-500 opacity-0 peer-checked:opacity-100 transition-opacity duration-150"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={3}
                        d="M5 13l4 4L19 7"
                      />
                    </svg>
                  </Label>
                </div>
              </RadioGroup>
            </div>
          )}

          {/* Amount */}
          <div className="space-y-2">
            <Label htmlFor="amount">Amount</Label>
            <div className="relative">
              <span className="absolute left-3 top-2">{currencySymbol}</span>
              <Input
                id="amount"
                placeholder="0.00"
                type="number"
                step="0.01"
                min="0.01"
                className="pl-7"
                {...register("amount")}
              />
            </div>
            {errors.amount && (
              <p className="text-sm text-red-500">{errors.amount.message}</p>
            )}
          </div>

          {/* Note */}
          <div className="space-y-2">
            <Label htmlFor="note">Note (optional)</Label>
            <Textarea
              id="note"
              placeholder="Dinner, rent, etc."
              {...register("note")}
            />
          </div>

          {/* Receiver Payment Details (Stripe Mock Section) */}
          {paymentMethod === "stripe" && paymentType === "youPaid" && (
            <div className="space-y-5 bg-gradient-to-br from-green-50 to-indigo-50 border border-blue-200 rounded-xl p-6 shadow-sm animate-in fade-in-50 duration-300">
              <div className="flex items-center gap-3">
                <div className="bg-blue-100 text-blue-600 p-2 rounded-lg">
                  💳
                </div>
                <div>
                  <Label className="font-semibold text-blue-800 text-lg">
                    Receiver Payment Details
                  </Label>
                  <p className="text-sm text-gray-600">
                    Test Mode – securely send to{" "}
                    {
                      groupMembers.find(
                        (m) => m.userId === selectedGroupMemberId
                      )?.name
                    }
                  </p>
                </div>
              </div>

              <div className="border-t border-blue-200 my-2" />

              <Label className="text-sm font-medium text-gray-700 mb-2 block">
                Select Payment Type
              </Label>
              <RadioGroup
                value={paymentIdType}
                onValueChange={setPaymentIdType}
                className="flex gap-4 mt-2"
              >
                <div className="relative group flex-1">
                  <RadioGroupItem value="upi" id="upi-type-group" className="peer hidden" />
                  <Label
                    htmlFor="upi-type-group"
                    className="flex flex-col items-center justify-center gap-2 border rounded-lg p-4 cursor-pointer transition-all duration-200 text-center bg-white hover:border-blue-300 peer-checked:border-blue-500 peer-checked:ring-2 peer-checked:ring-blue-200"
                  >
                    <div className="text-xl">📱</div>
                    <p className="font-medium text-gray-800">UPI ID</p>
                  </Label>
                </div>

                <div className="relative group flex-1">
                  <RadioGroupItem value="bank" id="bank-type-group" className="peer hidden" />
                  <Label
                    htmlFor="bank-type-group"
                    className="flex flex-col items-center justify-center gap-2 border rounded-lg p-4 cursor-pointer transition-all duration-200 text-center bg-white hover:border-blue-300 peer-checked:border-blue-500 peer-checked:ring-2 peer-checked:ring-blue-200"
                  >
                    <div className="text-xl">🏦</div>
                    <p className="font-medium text-gray-800">Bank Account</p>
                  </Label>
                </div>
              </RadioGroup>

              {paymentIdType === "upi" && (
                <div className="space-y-2 animate-in fade-in-50 duration-300">
                  <Label htmlFor="upi" className="text-sm font-medium text-gray-700">
                    Enter UPI ID
                  </Label>
                  <Input
                    id="upi"
                    placeholder="e.g., username@upi"
                    {...register("receiverPaymentId")}
                    defaultValue="test@upi"
                    className="border-blue-200 focus-visible:ring-blue-400"
                  />
                  <p className="text-xs text-blue-600 italic">
                    💡 This is a mock UPI ID for testing only.
                  </p>
                </div>
              )}

              {paymentIdType === "bank" && (
                <div className="space-y-3 animate-in fade-in-50 duration-300">
                  <div>
                    <Label className="text-sm font-medium text-gray-700">
                      Account Holder Name
                    </Label>
                    <Input
                      placeholder="Account Holder Name"
                      {...register("receiverPaymentId")}
                      defaultValue="Test Account Holder"
                      className="border-blue-200 focus-visible:ring-blue-400"
                    />
                  </div>
                  <div>
                    <Label className="text-sm font-medium text-gray-700">
                      Account Number
                    </Label>
                    <Input
                      placeholder="Account Number"
                      type="password"
                      defaultValue="1234567890"
                      className="border-blue-200 focus-visible:ring-blue-400"
                    />
                  </div>
                  <div>
                    <Label className="text-sm font-medium text-gray-700">
                      IFSC Code
                    </Label>
                    <Input
                      placeholder="IFSC Code"
                      defaultValue="TESTBANK01"
                      className="border-blue-200 focus-visible:ring-blue-400"
                    />
                  </div>
                  <p className="text-xs text-blue-600 italic">
                    🧪 This is a simulated bank account for Stripe test mode.
                  </p>
                </div>
              )}

              <div className="flex items-center justify-end mt-4">
                <div className="flex items-center gap-1 text-xs text-gray-500">
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    width="14"
                    height="14"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="#6772E5"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M3 12v-2a9 9 0 0118 0v2"></path>
                    <path d="M21 12a9 9 0 01-18 0"></path>
                  </svg>
                  <span>Powered by Stripe (Test Mode)</span>
                </div>
              </div>
            </div>
          )}
        </>
      )}

      <Button
        type="submit"
        className="w-full"
        disabled={isSubmitting || !selectedGroupMemberId}
      >
        {isSubmitting ? "Recording..." : "Record settlement"}
      </Button>
    </form>
  );
}

  return null;
}