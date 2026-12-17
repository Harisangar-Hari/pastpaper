import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { ApiError, apiHandler, readJson, requireAdmin } from "@/lib/api";
import { serializeQuestionType } from "@/lib/serializers";
import { questionTypeInputSchema } from "@/lib/validations";

export const GET = apiHandler(async () => {
  const types = await prisma.questionType.findMany({
    orderBy: [{ isMcq: "desc" }, { name: "asc" }],
    include: { _count: { select: { questions: true } } },
  });
  return NextResponse.json(types.map(serializeQuestionType));
});

export const POST = apiHandler(async (req: NextRequest, _ctx, user) => {
  requireAdmin(user);
  const input = questionTypeInputSchema.parse(await readJson(req));
  const existing = await prisma.questionType.findFirst({
    where: { name: { equals: input.name, mode: "insensitive" } },
  });
  if (existing) throw new ApiError(409, "A question type with this name already exists");
  const type = await prisma.questionType.create({
    data: { name: input.name, isMcq: input.isMcq, createdBy: user.id },
    include: { _count: { select: { questions: true } } },
  });
  return NextResponse.json(serializeQuestionType(type), { status: 201 });
});
