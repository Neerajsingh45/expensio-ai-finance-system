"use client";

import { Authenticated } from "convex/react";
import { usePathname } from "next/navigation";
import React from "react";

const MainLayout = ({ children }) => {
  const pathname = usePathname();
  
  // Check if current route is finance-related
  const isFinancePage = pathname.startsWith("/finance");

  return (
    <Authenticated>
      {isFinancePage ? (
        // Full-screen layout for finance
        <div className="h-screen  mx-auto mt-16 mb-2 px-4">{children}</div>
      ) : (
        // Container layout for other pages
        <div className="container mx-auto mt-24 mb-20 px-4">{children}</div>
      )}
    </Authenticated>
  );
};

export default MainLayout;
