import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { ApiError, apiHandler, readJson, requireAdmin } from "@/lib/api";
import { serializeQuestionType } from "@/lib/serializers";
import { questionTypeInputSchema } from "@/lib/validations";

type Params = { id: string };

export const PATCH = apiHandler<Params>(async (req: NextRequest, ctx, user) => {
  requireAdmin(user);
  const { id } = await ctx.params;
  const existing = await prisma.questionType.findUnique({
    where: { id },
    include: { _count: { select: { questions: true } } },
  });
  if (!existing) throw new ApiError(404, "Question type not found");
  const input = questionTypeInputSchema.parse(await readJson(req));

  if (existing._count.questions > 0 && existing.isMcq !== input.isMcq) {
    throw new ApiError(
      409,
      "This question type is already used by questions, so its format (MCQ or written) cannot be changed."
    );
  }
  const duplicate = await prisma.questionType.findFirst({
    where: { name: { equals: input.name, mode: "insensitive" }, NOT: { id } },
  });
  if (duplicate) throw new ApiError(409, "A question type with this name already exists");

  const type = await prisma.questionType.update({
    where: { id },
    data: { name: input.name, isMcq: input.isMcq },
    include: { _count: { select: { questions: true } } },
  });
  return NextResponse.json(serializeQuestionType(type));
});

export const DELETE = apiHandler<Params>(async (_req, ctx, user) => {
  requireAdmin(user);
  const { id } = await ctx.params;
  const existing = await prisma.questionType.findUnique({
    where: { id },
    include: { _count: { select: { questions: true } } },
  });
  if (!existing) throw new ApiError(404, "Question type not found");
  if (existing._count.questions > 0) {
    throw new ApiError(
      409,
      `This question type is used by ${existing._count.questions} question(s) and cannot be deleted.`
    );
  }
  await prisma.questionType.delete({ where: { id } });
  return NextResponse.json({ ok: true });
});
