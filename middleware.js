import { clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";

const isProtectedRoute = createRouteMatcher([
  // "/dashboard(.*)",
  // "/expenses(.*)",
  // "/contacts(.*)",
  // "/groups(.*)",
  // "/person(.*)",
  // "/settlements(.*)",
  // "/finance(.*)",
  // "/finance/ai-insights(.*)",

 
]);

export default clerkMiddleware(async (auth, req) => {
  // auth is a function you can call to get the auth context
  const { userId } = await auth();

  if (isProtectedRoute(req) && !userId) {
    // redirect to Clerk's sign-in page and preserve original URL to return after sign-in
    const signInUrl = new URL("/sign-in", req.url);
    signInUrl.searchParams.set("redirect_url", req.url);
    return NextResponse.redirect(signInUrl);
  }

  return NextResponse.next();
});

export const config = {
  matcher: [
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    "/(api|trpc)(.*)",
  ],
};
