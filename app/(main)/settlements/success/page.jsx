"use client";

import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { api } from "@/convex/_generated/api";
import { useAction } from "convex/react";
import { toast } from "sonner";
import { motion } from "framer-motion";
import { CheckCircle } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

export default function PaymentSuccess() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const sessionId = searchParams.get("session_id");

  const verifyPayment = useAction(api.stripe.verifyPayment);
  const [verifying, setVerifying] = useState(false);
  const [countdown, setCountdown] = useState(null); // success countdown

  useEffect(() => {
    async function verify() {
      if (!sessionId) {
        toast.error("Missing session ID");
        router.push("/");
        return;
      }

      setVerifying(true);

      try {
        const result = await verifyPayment({ sessionId });

        if (result.success) {
          toast.success("✅ Payment successful! Settlement recorded.");
          setCountdown(5);
        } else {
          toast.error(`Payment not completed: ${result.status}`);
          router.push("/cancel");
        }
      } catch (error) {
        toast.error("Payment verification failed: " + error.message);
        router.push("/");
      } finally {
        setVerifying(false);
      }
    }

    verify();
  }, [sessionId, verifyPayment, router]);

  useEffect(() => {
    if (countdown === null) return;
    if (countdown === 0) {
      router.push("/dashboard");
      return;
    }

    const timer = setTimeout(() => {
      setCountdown((prev) => (prev !== null ? prev - 1 : prev));
    }, 1000);

    return () => clearTimeout(timer);
  }, [countdown, router]);

  if (verifying) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
        <motion.div
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.3 }}
          className="w-14 h-14 border-4 border-t-blue-500 border-blue-200 rounded-full animate-spin"
        />
        <motion.p
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="text-gray-700 text-lg mt-6"
        >
          Verifying your payment...
        </motion.p>
      </div>
    );
  }

  return (
    <div className="flex items-center justify-center min-h-screen p-6 bg-gradient-to-br from-green-50 via-white to-blue-50">
      <motion.div
        initial={{ opacity: 0, scale: 0.9, y: 25 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.5, ease: "easeOut" }}
        className="w-full max-w-md"
      >
        <Card className="w-full border-none shadow-lg bg-white/90 backdrop-blur-sm rounded-2xl transition-transform duration-500 hover:scale-[1.01]">
          <CardHeader className="text-center">
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ type: "spring", stiffness: 120, damping: 10 }}
              className="flex justify-center mb-3"
            >
              <div className="bg-green-100 rounded-full p-3 flex items-center justify-center">
                <CheckCircle className="h-8 w-8 text-green-600" />
              </div>
            </motion.div>

            <CardTitle className="text-2xl font-bold text-green-700">
              Payment Successful
            </CardTitle>
          </CardHeader>

          <CardContent className="space-y-4 text-center">
            <motion.p
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="text-gray-700 text-base"
            >
              Your payment has been processed successfully.
            </motion.p>

            {countdown !== null && (
              <motion.p
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 }}
                className="text-sm text-gray-500"
              >
                Redirecting to your dashboard in{" "}
                <span className="font-semibold text-green-600 text-base">
                  {countdown}s
                </span>
                ...
              </motion.p>
            )}

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4 }}
              className="pt-3"
            >
              <Button
                onClick={() => router.push("/dashboard")}
                className="bg-gradient-to-r from-green-500 to-green-600 hover:from-green-600 hover:to-green-700 text-white font-semibold px-6 py-2 rounded-lg shadow-md hover:shadow-lg transition-all duration-300"
              >
                Go to Dashboard Now
              </Button>
            </motion.div>
          </CardContent>
        </Card>
      </motion.div>
    </div>
  );
}
