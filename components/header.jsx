'use client';

import React from 'react'
import { SignInButton, SignUpButton, UserButton } from '@clerk/nextjs';
import { useStoreUser } from '@/hooks/user-store';

import { 
  Shield, 
  LayoutDashboardIcon, 
  FileText, 
  Users,
  Wallet  //  Added for Personal Finance
} from 'lucide-react';
import Link from "next/link";
import { Button } from "./ui/button";
import { Authenticated, Unauthenticated } from "convex/react";
import { usePathname } from "next/navigation";
import { BarLoader } from "react-spinners";

const Header = () => {
    const { isLoading } = useStoreUser();
    const path = usePathname();
  return (
    <header className="fixed top-0 w-full border-b bg-white/95 backdrop-blur z-50 supports-backdrop-filter:bg-white/60">
        <nav className="container mx-auto px-4 h-16 flex items-center justify-between">
            <Link href="/dashboard" className="flex items-center gap-2 group">
            <Shield className="h-7 w-7 text-green-600" />
            <span className="font-semibold text-xl hover:text-green-700">
                Expensio
            </span>
            </Link>

            {/* {middle navigation link} */}
            {path === "/" && (
          <div className="hidden md:flex items-center gap-6">
            <Link
              href="#features"
              className="text-sm font-medium hover:text-blue-600 transition"
            >
              Features
            </Link>
            <Link
              href="#how-it-works"
              className="text-sm font-medium hover:text-blue-600 transition"
            >
              How It Works
            </Link>
          </div>
        )}

        {/* Right Side — Auth Controls */}
        <div className="flex items-center gap-4">
          <Authenticated>
            {/* Dashboard Link */}
            <Link href="/dashboard">
              <Button
                variant="outline"
                className="hidden md:inline-flex items-center gap-2 hover:text-blue-600 hover:border-blue-600 transition"
              >
                <LayoutDashboardIcon className="h-4 w-4" />
                Dashboard
              </Button>
              <Button variant="ghost" className="md:hidden w-10 h-10 p-0">
                <LayoutDashboardIcon className="h-5 w-5" />
              </Button>
            </Link>

            {/* Receipts Link */}
            <Link href="/receipts">
              <Button
                variant="outline"
                className="hidden md:inline-flex items-center gap-2 hover:text-blue-600 hover:border-blue-600 transition"
              >
                <FileText className="h-4 w-4" />
                Receipts
              </Button>
              <Button variant="ghost" className="md:hidden w-10 h-10 p-0">
                <FileText className="h-5 w-5" />
              </Button>
            </Link>

            {/* Contacts Link */}
            <Link href="/contacts">
              <Button
                variant="outline"
                className="hidden md:inline-flex items-center gap-2 hover:text-blue-600 hover:border-blue-600 transition"
              >
                <Users className="h-4 w-4" />
                Contacts
              </Button>
              <Button variant="ghost" className="md:hidden w-10 h-10 p-0">
                <Users className="h-5 w-5" />
              </Button>
            </Link>

            {/* Personal Finance Link */}
            <Link href="/finance/dashboard">
              <Button
                variant="outline"
                className="hidden md:inline-flex items-center gap-2 hover:text-green-600 hover:border-green-600 transition"
              >
                <Wallet className="h-4 w-4" />
                Finance
              </Button>
              <Button variant="ghost" className="md:hidden w-10 h-10 p-0">
                <Wallet className="h-5 w-5" />
              </Button>
            </Link>

            <UserButton
              appearance={{
                elements: {
                  avatarBox: "w-10 h-10",
                  userButtonPopoverCard: "shadow-xl",
                  userPreviewMainIdentifier: "font-semibold",
                },
              }}
              redirectUrl="/"
            />
          </Authenticated>

          <Unauthenticated>
            <SignInButton>
              <Button variant="ghost" className="hover:text-blue-600">
                Sign In
              </Button>
            </SignInButton>

            <SignUpButton>
              <Button className="bg-green-600 hover:bg-green-700 border-none">
                Get Started
              </Button>
            </SignUpButton>
          </Unauthenticated>
        </div>
      </nav>
       {isLoading && <BarLoader width={"100%"} color="#36d7b7" />}
    </header>
  )
}

export default Header;
