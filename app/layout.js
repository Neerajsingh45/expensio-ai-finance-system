import { Inter } from "next/font/google";
import "./globals.css";
import { ClerkProvider, SignedIn } from "@clerk/nextjs";
import ConvexClientProvider from "@/components/ConvexClientProvider"; // ensure named export
import Header from "@/components/header"; // correct casing
import { Toaster } from "sonner";
import { FinanceAIChatbot } from "@/components/FinanceAIChatbt";

const inter = Inter({ subsets: ["latin"] });

export const metadata = {
  title: "Expensio",
  description: "The smartest way to split expenses with friends",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <head>
        <link rel="icon" href="/logos/logo-s.png" sizes="any" />
      </head>
      <body className={inter.className}>
        <ClerkProvider publishableKey={process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY}>
          <ConvexClientProvider>
            <Header />
            <main className="min-h-screen">
              <Toaster richColors />
              {children}
                {/*  Only render chatbot when user is signed in */}
              {/* <SignedIn>
                <FinanceAIChatbot />
              </SignedIn> */}
            </main>
          </ConvexClientProvider>
        </ClerkProvider>
      </body>
    </html>
  );
}
