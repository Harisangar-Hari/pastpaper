import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { ApiError, apiHandler, readJson, requireAdmin } from "@/lib/api";
import { serializeUser } from "@/lib/serializers";
import { userCreateSchema } from "@/lib/validations";

const userInclude = {
  _count: { select: { papers: true, questions: true, generatedPapers: true } },
};

export const GET = apiHandler(async (_req, _ctx, user) => {
  requireAdmin(user);
  const users = await prisma.user.findMany({ orderBy: { createdAt: "desc" }, include: userInclude });
  return NextResponse.json(users.map(serializeUser));
});

export const POST = apiHandler(async (req: NextRequest, _ctx, user) => {
  requireAdmin(user);
  const input = userCreateSchema.parse(await readJson(req));
  const email = input.email.toLowerCase();
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) throw new ApiError(409, "An account with this email already exists");
  const passwordHash = await bcrypt.hash(input.password, 12);
  const created = await prisma.user.create({
    data: { name: input.name, email, passwordHash, role: input.role },
    include: userInclude,
  });
  return NextResponse.json(serializeUser(created), { status: 201 });
});
