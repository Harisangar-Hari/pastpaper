import { NextRequest, NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { ZodError } from "zod";
import { getSessionUser } from "@/lib/auth";

export interface SessionUser {
  id: string;
  role: "ADMIN" | "TEACHER";
  name?: string | null;
  email?: string | null;
}

export class ApiError extends Error {
  status: number;
  details?: unknown;

  constructor(status: number, message: string, details?: unknown) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.details = details;
  }
}

export function requireAdmin(user: SessionUser) {
  if (user.role !== "ADMIN") {
    throw new ApiError(403, "Admin access is required for this action");
  }
}

export function errorResponse(error: unknown): NextResponse {
  if (error instanceof ApiError) {
    return NextResponse.json({ error: error.message, details: error.details ?? null }, { status: error.status });
  }
  if (error instanceof ZodError) {
    const issues = error.issues.map((issue) => ({
      path: issue.path.join("."),
      message: issue.message,
    }));
    return NextResponse.json(
      { error: issues[0]?.message ?? "Validation failed", details: issues },
      { status: 422 }
    );
  }
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === "P2002") {
      const target = Array.isArray(error.meta?.target) ? (error.meta?.target as string[]).join(", ") : "value";
      return NextResponse.json({ error: `A record with this ${target} already exists` }, { status: 409 });
    }
    if (error.code === "P2003") {
      return NextResponse.json(
        { error: "This record is still in use by other records and cannot be removed" },
        { status: 409 }
      );
    }
    if (error.code === "P2025") {
      return NextResponse.json({ error: "The requested record was not found" }, { status: 404 });
    }
  }
  console.error("[api] Unhandled error:", error);
  return NextResponse.json({ error: "Something went wrong. Please try again." }, { status: 500 });
}

type RouteContext<P> = { params: Promise<P> };

/**
 * Wraps an authenticated API route. Unauthenticated calls return 401 JSON
 * (never an HTML redirect), and known errors become consistent JSON responses.
 */
export function apiHandler<P = Record<string, never>>(
  handler: (req: NextRequest, ctx: RouteContext<P>, user: SessionUser) => Promise<Response>
) {
  return async (req: NextRequest, ctx: RouteContext<P>) => {
    try {
      const sessionUser = await getSessionUser();
      if (!sessionUser?.id) throw new ApiError(401, "You must sign in to continue");
      const user: SessionUser = {
        id: sessionUser.id,
        role: sessionUser.role,
        name: sessionUser.name,
        email: sessionUser.email,
      };
      return await handler(req, ctx, user);
    } catch (error) {
      return errorResponse(error);
    }
  };
}

export async function readJson(req: NextRequest): Promise<unknown> {
  try {
    return await req.json();
  } catch {
    throw new ApiError(400, "Request body must be valid JSON");
  }
}

export function canManage(ownerId: string, user: SessionUser): boolean {
  return user.role === "ADMIN" || ownerId === user.id;
}
