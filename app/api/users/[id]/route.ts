import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { ApiError, apiHandler, readJson, requireAdmin } from "@/lib/api";
import { serializeUser } from "@/lib/serializers";
import { userUpdateSchema } from "@/lib/validations";

type Params = { id: string };

const userInclude = {
  _count: { select: { papers: true, questions: true, generatedPapers: true } },
};

export const PATCH = apiHandler<Params>(async (req: NextRequest, ctx, user) => {
  requireAdmin(user);
  const { id } = await ctx.params;
  const existing = await prisma.user.findUnique({ where: { id } });
  if (!existing) throw new ApiError(404, "User not found");
  const input = userUpdateSchema.parse(await readJson(req));

  if (input.role && input.role !== "ADMIN" && existing.role === "ADMIN") {
    if (existing.id === user.id) throw new ApiError(409, "You cannot remove your own admin role");
    const adminCount = await prisma.user.count({ where: { role: "ADMIN" } });
    if (adminCount <= 1) throw new ApiError(409, "At least one admin account is required");
  }

  if (input.email) {
    const email = input.email.toLowerCase();
    const duplicate = await prisma.user.findFirst({ where: { email, NOT: { id } } });
    if (duplicate) throw new ApiError(409, "An account with this email already exists");
  }

  const data: {
    name?: string;
    email?: string;
    role?: "ADMIN" | "TEACHER";
    passwordHash?: string;
  } = {};
  if (input.name !== undefined) data.name = input.name;
  if (input.email !== undefined) data.email = input.email.toLowerCase();
  if (input.role !== undefined) data.role = input.role;
  if (input.password) data.passwordHash = await bcrypt.hash(input.password, 12);

  const updated = await prisma.user.update({ where: { id }, data, include: userInclude });
  return NextResponse.json(serializeUser(updated));
});

export const DELETE = apiHandler<Params>(async (_req, ctx, user) => {
  requireAdmin(user);
  const { id } = await ctx.params;
  if (id === user.id) throw new ApiError(409, "You cannot delete your own account");
  const existing = await prisma.user.findUnique({
    where: { id },
    include: { _count: { select: { papers: true, questions: true, generatedPapers: true } } },
  });
  if (!existing) throw new ApiError(404, "User not found");
  if (existing.role === "ADMIN") {
    const adminCount = await prisma.user.count({ where: { role: "ADMIN" } });
    if (adminCount <= 1) throw new ApiError(409, "At least one admin account is required");
  }
  const total = existing._count.papers + existing._count.questions + existing._count.generatedPapers;
  if (total > 0) {
    throw new ApiError(409, "This user still owns papers, questions or generated papers and cannot be deleted");
  }
  await prisma.user.delete({ where: { id } });
  return NextResponse.json({ ok: true });
});
