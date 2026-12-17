import { NextResponse } from "next/server";
import { withAuth } from "next-auth/middleware";

const ADMIN_PREFIXES = ["/subjects", "/topics", "/question-types", "/users"];

export default withAuth(
  function middleware(req) {
    const path = req.nextUrl.pathname;
    const isAdminPath = ADMIN_PREFIXES.some((prefix) => path === prefix || path.startsWith(`${prefix}/`));
    // Signed-in non-admins who open an admin page go straight to their dashboard.
    if (isAdminPath && req.nextauth.token?.role !== "ADMIN") {
      return NextResponse.redirect(new URL("/dashboard", req.url));
    }
    return NextResponse.next();
  },
  {
    pages: { signIn: "/login" },
    callbacks: {
      // Unauthenticated visitors are sent to /login by withAuth; role checks happen in middleware().
      authorized: ({ token }) => Boolean(token),
    },
  }
);

export const config = {
  // Protect every page route. API routes do their own JSON 401/403 checks; /login and assets stay public.
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico|fonts|login|.*\\..*).*)"],
};
