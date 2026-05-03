"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "convex/react";
import { api } from "@/convex/_generated/api";
import { Loader2, Building2, CreditCard } from "lucide-react";
import { toast } from "sonner";
import * as z from "zod";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

const accountSchema = z.object({
  name: z.string().min(1, "Name is required"),
  type: z.enum(["CURRENT", "SAVINGS"]),
  balance: z.string().min(1, "Initial balance is required"),
  isDefault: z.boolean(),
  // Bank details
  bankName: z.string().optional(),
  branchName: z.string().optional(),
  // Card details (required for bank mode)
  cardNumber: z.string().optional(),
  cardExpiry: z.string().optional(),
  cardCvc: z.string().optional(),
  cardholderName: z.string().optional(),
});

// Indian Banks List
const INDIAN_BANKS = [
  { id: "sbi", name: "State Bank of India" },
  { id: "hdfc", name: "HDFC Bank" },
  { id: "icici", name: "ICICI Bank" },
  { id: "axis", name: "Axis Bank" },
  { id: "kotak", name: "Kotak Mahindra Bank" },
  { id: "pnb", name: "Punjab National Bank" },
  { id: "boi", name: "Bank of India" },
  { id: "bob", name: "Bank of Baroda" },
  { id: "unionbank", name: "Union Bank of India" },
  { id: "canara", name: "Canara Bank" },
  { id: "idbi", name: "IDBI Bank" },
  { id: "yes", name: "Yes Bank" },
  { id: "indusind", name: "IndusInd Bank" },
  { id: "other", name: "Other Bank" },
];

export function CreateAccountDrawer({ children }) {
  const [open, setOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [accountMode, setAccountMode] = useState("simple");

  const createAccountMutation = useMutation(api.finance.accounts.createAccount);

  const {
    register,
    handleSubmit,
    formState: { errors },
    setValue,
    watch,
    reset,
  } = useForm({
    resolver: zodResolver(accountSchema),
    defaultValues: {
      name: "",
      type: "SAVINGS",
      balance: "",
      isDefault: false,
      bankName: "",
      branchName: "",
      cardNumber: "",
      cardExpiry: "",
      cardCvc: "",
      cardholderName: "",
    },
  });

  const onSubmit = async (data) => {
    try {
      // Validate card info for bank mode
      if (accountMode === "bank") {
        if (!data.cardNumber?.trim() || !data.cardExpiry?.trim() || !data.cardCvc?.trim() || !data.cardholderName?.trim()) {
          toast.error("Please fill all card details");
          return;
        }
      }

      setIsSubmitting(true);

      const accountData = {
        name: data.name,
        type: data.type,
        balance: parseFloat(data.balance),
        isDefault: data.isDefault,
      };

      if (accountMode === "bank" && data.bankName) {
        accountData.bankName = data.bankName;
        accountData.branchName = data.branchName;
        // Store card details (last 4 digits only for security)
        accountData.cardLast4 = data.cardNumber?.replace(/\s/g, "").slice(-4);
        accountData.cardExpiry = data.cardExpiry;
        accountData.cardholderName = data.cardholderName;
      }

      await createAccountMutation(accountData);
      toast.success("Account created successfully");
      reset();
      setOpen(false);
    } catch (error) {
      toast.error(error.message || "Failed to create account");
    } finally {
      setIsSubmitting(false);
    }
  };

  const isDefault = watch("isDefault");
  const selectedBank = watch("bankName");
  const accountType = watch("type");
  const cardNumber = watch("cardNumber");

  const handleBankSelect = (bankId) => {
    const bank = INDIAN_BANKS.find((b) => b.id === bankId);
    if (bank) {
      setValue("bankName", bank.name);
      setValue("name", `${bank.name} ${accountType}`);
    }
  };

  const handleAccountTypeChange = (type) => {
    setValue("type", type);
    if (selectedBank && accountMode === "bank") {
      setValue("name", `${selectedBank} ${type}`);
    }
  };

  // Card formatting functions
  const formatCardNumber = (value) => {
    const v = value.replace(/\s+/g, "").replace(/[^0-9]/gi, "");
    const matches = v.match(/\d{4,16}/g);
    const match = (matches && matches[0]) || "";
    const parts = [];

    for (let i = 0, len = match.length; i < len; i += 4) {
      parts.push(match.substring(i, i + 4));
    }

    return parts.length ? parts.join(" ") : value;
  };

  const formatExpiry = (value) => {
    const v = value.replace(/\s+/g, "").replace(/[^0-9]/gi, "");
    if (v.length >= 2) {
      return v.slice(0, 2) + " / " + v.slice(2, 4);
    }
    return v;
  };

  const getCardType = (number) => {
    const cleaned = number.replace(/\s/g, "");
    if (cleaned.startsWith("4")) return "visa";
    if (cleaned.startsWith("5")) return "mastercard";
    if (cleaned.startsWith("3")) return "amex";
    return null;
  };

  const cardType = getCardType(cardNumber || "");

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent className="sm:max-w-[500px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Create New Account</DialogTitle>
          <DialogDescription>
            Add a new financial account to track your transactions
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <Tabs value={accountMode} onValueChange={setAccountMode}>
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="simple">Simple Account</TabsTrigger>
              <TabsTrigger value="bank">
                <Building2 className="w-4 h-4 mr-1.5" />
                Bank Account
              </TabsTrigger>
            </TabsList>

            {/* Simple Account */}
            <TabsContent value="simple" className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="name">Account Name *</Label>
                <Input
                  id="name"
                  placeholder="e.g., Cash Wallet, Main Account"
                  {...register("name")}
                />
                {errors.name && (
                  <p className="text-xs text-red-500">{errors.name.message}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label>Account Type *</Label>
                <Select
                  onValueChange={handleAccountTypeChange}
                  defaultValue="SAVINGS"
                >
                  <SelectTrigger  className="h-10 w-full">
                    <SelectValue placeholder="Select type" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="SAVINGS">Savings</SelectItem>
                    <SelectItem value="CURRENT">Current</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="balance">Initial Balance *</Label>
                <Input
                  id="balance"
                  type="number"
                  step="0.01"
                  placeholder="0.00"
                  {...register("balance")}
                />
                {errors.balance && (
                  <p className="text-xs text-red-500">{errors.balance.message}</p>
                )}
              </div>
            </TabsContent>

            {/* Bank Account */}
            <TabsContent value="bank" className="space-y-4">
              <div className="space-y-2">
                <Label>Select Bank *</Label>
                <Select onValueChange={handleBankSelect}>
                  <SelectTrigger className="h-10 w-full">
                    <SelectValue placeholder="Choose your bank" />
                  </SelectTrigger>
                  <SelectContent>
                    {INDIAN_BANKS.map((bank) => (
                      <SelectItem key={bank.id} value={bank.id}>
                        {bank.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="bank-name">Account Name *</Label>
                <Input
                  id="bank-name"
                  placeholder="e.g., SBI Savings"
                  {...register("name")}
                />
                {errors.name && (
                  <p className="text-xs text-red-500">{errors.name.message}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label>Account Type *</Label>
                <Select
                  onValueChange={handleAccountTypeChange}
                  defaultValue="SAVINGS"
                >
                  <SelectTrigger  className="h-10 w-full">
                    <SelectValue placeholder="Select type" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="SAVINGS">Savings</SelectItem>
                    <SelectItem value="CURRENT">Current</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="branchName">Branch Name</Label>
                <Input
                  id="branchName"
                  placeholder="e.g., Ajmer Main Branch"
                  {...register("branchName")}
                />
              </div>

              {/* CARD INFORMATION - REQUIRED */}
              <div className="pt-4 border-t">
                <div className="text-sm font-medium mb-3">
                  Card information (Required)
                </div>

                {/* Card Number */}
                <div className="space-y-2 mb-3">
                  <div className="relative">
                    <Input
                      placeholder="1234 1234 1234 1234"
                      value={watch("cardNumber") || ""}
                      onChange={(e) =>
                        setValue("cardNumber", formatCardNumber(e.target.value))
                      }
                      maxLength={19}
                      className="pr-24 h-11"
                    />
                    {/* Card Logos */}
                    <div className="absolute right-3 top-1/2 -translate-y-1/2 flex gap-1">
                      <div
                        className={`w-8 h-6 rounded border flex items-center justify-center text-[10px] font-bold ${
                          cardType === "visa"
                            ? "bg-blue-600 text-white border-blue-600"
                            : "bg-gray-50 text-gray-400 border-gray-200"
                        }`}
                      >
                        VISA
                      </div>
                      <div
                        className={`w-8 h-6 rounded border flex items-center justify-center text-[10px] font-bold ${
                          cardType === "mastercard"
                            ? "bg-red-600 text-white border-red-600"
                            : "bg-gray-50 text-gray-400 border-gray-200"
                        }`}
                      >
                        MC
                      </div>
                      <div
                        className={`w-8 h-6 rounded border flex items-center justify-center text-[10px] font-bold ${
                          cardType === "amex"
                            ? "bg-blue-500 text-white border-blue-500"
                            : "bg-gray-50 text-gray-400 border-gray-200"
                        }`}
                      >
                        AE
                      </div>
                    </div>
                  </div>
                </div>

                {/* Expiry and CVC */}
                <div className="grid grid-cols-2 gap-3 mb-3">
                  <Input
                    placeholder="MM / YY"
                    value={watch("cardExpiry") || ""}
                    onChange={(e) =>
                      setValue("cardExpiry", formatExpiry(e.target.value))
                    }
                    maxLength={7}
                    className="h-11"
                  />
                  <div className="relative">
                    <Input
                      placeholder="CVC"
                      value={watch("cardCvc") || ""}
                      onChange={(e) =>
                        setValue(
                          "cardCvc",
                          e.target.value.replace(/[^0-9]/g, "")
                        )
                      }
                      maxLength={3}
                      className="h-11 pr-10"
                    />
                    <div className="absolute right-3 top-1/2 -translate-y-1/2">
                      <CreditCard className="w-4 h-4 text-gray-400" />
                    </div>
                  </div>
                </div>

                {/* Cardholder Name */}
                <div className="space-y-2">
                  <Input
                    placeholder="Cardholder name"
                    {...register("cardholderName")}
                    className="h-11"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="bank-balance">Initial Balance *</Label>
                <Input
                  id="bank-balance"
                  type="number"
                  step="0.01"
                  placeholder="0.00"
                  {...register("balance")}
                />
                {errors.balance && (
                  <p className="text-xs text-red-500">{errors.balance.message}</p>
                )}
              </div>
            </TabsContent>
          </Tabs>

          {/* Set as Default */}
          <div className="flex items-center justify-between rounded-lg border p-3">
            <div className="space-y-0.5">
              <Label className="text-sm font-medium">Default Account</Label>
              <p className="text-xs text-muted-foreground">
                Set as your primary account
              </p>
            </div>
            <Switch
              checked={isDefault}
              onCheckedChange={(checked) => setValue("isDefault", checked)}
            />
          </div>

          {/* Actions */}
          <div className="flex gap-3 pt-2">
            <Button
              type="button"
              variant="outline"
              className="flex-1"
              onClick={() => setOpen(false)}
              disabled={isSubmitting}
            >
              Cancel
            </Button>
            <Button type="submit" className="flex-1" disabled={isSubmitting}>
              {isSubmitting ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Creating...
                </>
              ) : (
                "Create Account"
              )}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
