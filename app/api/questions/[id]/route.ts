import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { ApiError, apiHandler, canManage, readJson } from "@/lib/api";
import { getQuestionRow } from "@/lib/questions-server";
import { updateQuestion } from "@/lib/question-write";
import { serializeQuestion } from "@/lib/serializers";
import { questionInputSchema } from "@/lib/validations";

type Params = { id: string };

export const GET = apiHandler<Params>(async (_req, ctx) => {
  const { id } = await ctx.params;
  const row = await getQuestionRow(id);
  if (!row) throw new ApiError(404, "Question not found");
  return NextResponse.json(serializeQuestion(row));
});

export const PUT = apiHandler<Params>(async (req: NextRequest, ctx, user) => {
  const { id } = await ctx.params;
  const input = questionInputSchema.parse(await readJson(req));
  const question = await updateQuestion(id, input, user);
  return NextResponse.json(question);
});

/** Soft delete: the question leaves the bank but generated paper snapshots stay untouched. */
export const DELETE = apiHandler<Params>(async (_req, ctx, user) => {
  const { id } = await ctx.params;
  const existing = await prisma.question.findFirst({ where: { id, deletedAt: null } });
  if (!existing) throw new ApiError(404, "Question not found");
  if (!canManage(existing.createdBy, user)) {
    throw new ApiError(403, "You can only delete questions that you created");
  }
  await prisma.question.update({ where: { id }, data: { deletedAt: new Date() } });
  return NextResponse.json({ ok: true });
});
